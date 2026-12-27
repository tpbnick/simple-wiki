import { json, error } from '@sveltejs/kit'
import {
  getUploadByName,
  renameUpload,
  removeUpload,
  findPagesReferencingUpload
} from '$lib/db/index.js'
import { existsSync, linkSync, renameSync, unlinkSync } from 'fs'
import { extname } from 'path'
import {
  isRegularUploadFile,
  resolveUploadPath,
  normalizeUploadFilename
} from '$lib/uploads.server.js'
import { readJsonBody } from '$lib/http.js'
import { requireAdmin } from '$lib/admin-access.js'
import { enforceAuthenticatedWriteRateLimit } from '$lib/api-rate-limit.js'
import type { RequestHandler } from './$types'

const MAX_RENAME_BODY_BYTES = 4096

function linkWithoutOverwrite(oldPath: string, newPath: string): 'linked' | 'renamed' {
  try {
    linkSync(oldPath, newPath)
    return 'linked'
  } catch (linkError) {
    const code = (linkError as NodeJS.ErrnoException).code
    if (code === 'EEXIST') {
      error(409, 'A file with that name already exists')
    }
    if (code === 'EPERM' || code === 'ENOTSUP' || code === 'EXDEV') {
      if (existsSync(newPath)) {
        error(409, 'A file with that name already exists')
      }
      renameSync(oldPath, newPath)
      return 'renamed'
    }
    throw linkError
  }
}

export const PATCH: RequestHandler = async ({ params, request, locals, getClientAddress }) => {
  requireAdmin(locals)
  enforceAuthenticatedWriteRateLimit(locals, getClientAddress, 'admin-file-write')

  const rawBody = await readJsonBody(request, MAX_RENAME_BODY_BYTES)
  if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    error(400, 'Request body must be a JSON object')
  }

  const newName = (rawBody as { newName?: unknown }).newName
  const oldName = params.name

  if (typeof newName !== 'string' || !newName.trim()) error(400, 'newName is required')

  const cleanNew = normalizeUploadFilename(newName)
  const oldExt = extname(oldName)
  const newExt = extname(cleanNew)
  if (newExt && newExt.toLowerCase() !== oldExt.toLowerCase()) {
    error(400, 'File extension cannot be changed when renaming')
  }

  const finalName = newExt ? cleanNew : cleanNew + oldExt
  if (finalName === oldName) return json({ ok: true, newName: finalName })

  const oldPath = resolveUploadPath(oldName)
  const newPath = resolveUploadPath(finalName)
  if (!oldPath || !newPath) error(400, 'Invalid path')
  if (!existsSync(oldPath) || !isRegularUploadFile(oldPath)) error(404, 'File not found')
  if (existsSync(newPath) || getUploadByName(finalName)) {
    error(409, 'A file with that name already exists')
  }

  const moveMode = linkWithoutOverwrite(oldPath, newPath)

  try {
    renameUpload(oldName, finalName)
  } catch (dbError) {
    if (moveMode === 'linked') {
      if (existsSync(newPath)) unlinkSync(newPath)
    } else if (existsSync(newPath) && !existsSync(oldPath)) {
      renameSync(newPath, oldPath)
    }
    throw dbError
  }

  if (moveMode === 'linked' && existsSync(oldPath)) {
    unlinkSync(oldPath)
  }

  return json({ ok: true, newName: finalName })
}

export const DELETE: RequestHandler = ({ params, locals, getClientAddress }) => {
  requireAdmin(locals)
  enforceAuthenticatedWriteRateLimit(locals, getClientAddress, 'admin-file-write')

  const filePath = resolveUploadPath(params.name)
  if (!filePath) error(400, 'Invalid path')

  const references = findPagesReferencingUpload(params.name)
  if (references.length > 0) {
    return json(
      {
        error: 'File is referenced by wiki pages. Remove links before deleting.',
        references: references.map((page) => ({ slug: page.slug, title: page.title }))
      },
      { status: 409 }
    )
  }

  if (existsSync(filePath)) {
    if (!isRegularUploadFile(filePath)) error(400, 'Invalid path')
    unlinkSync(filePath)
  }

  removeUpload(params.name)

  return json({ ok: true })
}
