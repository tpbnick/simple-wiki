import {
  getPage,
  savePage,
  PageConflictError,
  PageDuplicateError,
  VALID_NAMESPACES,
  type Page
} from '$lib/db/index.js'
import { slugify } from '$lib/slug.js'

export const MAX_PAGE_CONTENT_BYTES = 2 * 1024 * 1024
const VALID_SLUG_PATTERN = /^[a-z0-9_-]{1,128}$/i

export type PageSaveFields = {
  title: string
  content: string
  namespace: string
  summary: string
  expectedUpdatedAt: string | null
}

export type PersistWikiPageResult =
  | { ok: true; slug: string; page: Page }
  | { ok: false; type: 'validation'; status: 400 | 413 | 422; message: string }
  | {
      ok: false
      type: 'duplicate'
      slug: string
      message: string
      fields: PageSaveFields
    }
  | {
      ok: false
      type: 'conflict'
      message: string
      fields: PageSaveFields
      expectedUpdatedAt: string | null
    }

/** Validates shared page save fields used by form and API handlers. */
export function validatePageSaveFields(
  fields: PageSaveFields
): { status: 400 | 413 | 422; message: string } | null {
  if (!fields.title.trim()) {
    return { status: 422, message: 'Title is required' }
  }

  if (typeof fields.content !== 'string') {
    return { status: 400, message: 'content is required' }
  }

  if (Buffer.byteLength(fields.content, 'utf8') > MAX_PAGE_CONTENT_BYTES) {
    return { status: 413, message: 'Page content exceeds 2 MB limit' }
  }

  if (!VALID_NAMESPACES.has(fields.namespace)) {
    return {
      status: 422,
      message: `namespace must be one of: ${[...VALID_NAMESPACES].join(', ')}`
    }
  }

  return null
}

/**
 * Creates or updates a wiki page from form or API input.
 * Resolves slug generation for new pages when `routeSlug` is `new`.
 */
export function persistWikiPage(options: {
  routeSlug: string
  fields: PageSaveFields
  requireExpectedUpdatedWhenExisting?: boolean
}): PersistWikiPageResult {
  const validationError = validatePageSaveFields(options.fields)
  if (validationError) {
    return {
      ok: false,
      type: 'validation',
      status: validationError.status,
      message: validationError.message
    }
  }

  const isCreateRoute = options.routeSlug === 'new'
  const rawSlug = isCreateRoute
    ? slugify(options.fields.title).slice(0, 128).replace(/-+$/, '')
    : options.routeSlug
  const slug = rawSlug

  if (!slug) {
    return {
      ok: false,
      type: 'validation',
      status: 422,
      message: 'Could not generate a valid slug from the title'
    }
  }

  if (slug.toLowerCase() === 'new') {
    return {
      ok: false,
      type: 'validation',
      status: 422,
      message: '"new" is a reserved page slug. Choose a different title.'
    }
  }

  const existing = getPage(slug)

  if (!existing && !VALID_SLUG_PATTERN.test(slug)) {
    return {
      ok: false,
      type: 'validation',
      status: 422,
      message:
        'Page slug must use only letters, numbers, hyphens, and underscores (1–128 characters)'
    }
  }

  if (isCreateRoute) {
    if (existing) {
      return {
        ok: false,
        type: 'duplicate',
        slug,
        message: `A page already exists at /wiki/${slug}. Edit it instead.`,
        fields: options.fields
      }
    }
  }

  if (existing && options.requireExpectedUpdatedWhenExisting && !options.fields.expectedUpdatedAt) {
    return {
      ok: false,
      type: 'validation',
      status: 400,
      message: 'expectedUpdatedAt is required when updating an existing page'
    }
  }

  try {
    const page = savePage(
      slug,
      options.fields.title.trim(),
      options.fields.content,
      options.fields.namespace,
      options.fields.summary,
      options.fields.expectedUpdatedAt,
      { createOnly: isCreateRoute }
    )
    return { ok: true, slug, page }
  } catch (error) {
    if (error instanceof PageDuplicateError) {
      return {
        ok: false,
        type: 'duplicate',
        slug,
        message: `A page already exists at /wiki/${slug}. Edit it instead.`,
        fields: options.fields
      }
    }
    if (error instanceof PageConflictError) {
      const current = getPage(slug)
      return {
        ok: false,
        type: 'conflict',
        message:
          'This page was modified elsewhere. Reload the latest version, or overwrite with your changes.',
        fields: options.fields,
        expectedUpdatedAt: current?.updated_at ?? null
      }
    }
    throw error
  }
}
