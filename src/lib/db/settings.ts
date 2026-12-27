import { openDatabase } from './connection.js'

export const REVISION_RETENTION_META_KEY = 'revision_retention_limit'
export const HOME_PAGE_SLUG_META_KEY = 'home_page_slug'
export const DEFAULT_HOME_PAGE_SLUG = 'home'

/** Returns the configured revision retention limit, or null for unlimited. */
export function getRevisionRetentionLimit(): number | null {
  const raw = openDatabase().statements.getAppMeta.get(REVISION_RETENTION_META_KEY)?.value
  if (raw == null || raw === '') return null

  const limit = Number(raw)
  if (!Number.isInteger(limit) || limit < 1) return null

  return limit
}

/** Sets the revision retention limit. Pass null to keep unlimited history. */
export function setRevisionRetentionLimit(limit: number | null): void {
  const { statements } = openDatabase()

  if (limit == null) {
    statements.deleteAppMeta.run(REVISION_RETENTION_META_KEY)
    return
  }

  if (!Number.isInteger(limit) || limit < 1) {
    throw new Error('Revision retention limit must be a positive integer')
  }

  statements.setAppMeta.run(REVISION_RETENTION_META_KEY, String(limit))
}

/**
 * Returns the slug of the configured wiki homepage.
 * Falls back to `home` when unset or if the configured page no longer exists.
 */
export function getHomePageSlug(): string {
  const { statements } = openDatabase()
  const raw = statements.getAppMeta.get(HOME_PAGE_SLUG_META_KEY)?.value?.trim()
  if (!raw || raw === DEFAULT_HOME_PAGE_SLUG) return DEFAULT_HOME_PAGE_SLUG

  const page = statements.getPage.get(raw)
  if (!page || page.namespace === 'template') return DEFAULT_HOME_PAGE_SLUG

  return page.slug
}

/**
 * Sets which content page opens at `/`. Pass `null`, `''`, or `'home'` to restore the default.
 */
export function setHomePageSlug(slug: string | null): string {
  const { statements } = openDatabase()
  const normalized = slug?.trim() ?? ''

  if (!normalized || normalized === DEFAULT_HOME_PAGE_SLUG) {
    statements.deleteAppMeta.run(HOME_PAGE_SLUG_META_KEY)
    return DEFAULT_HOME_PAGE_SLUG
  }

  const page = statements.getPage.get(normalized)
  if (!page) {
    throw new Error('Selected homepage does not exist')
  }
  if (page.namespace === 'template') {
    throw new Error('Template pages cannot be set as the homepage')
  }

  statements.setAppMeta.run(HOME_PAGE_SLUG_META_KEY, page.slug)
  return page.slug
}
