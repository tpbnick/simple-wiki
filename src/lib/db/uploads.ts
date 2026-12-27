import { openDatabase } from './connection.js'
import { escapeLikePattern } from './pages.js'
import type { Upload } from './types.js'

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'SQLITE_CONSTRAINT_UNIQUE'
  )
}

/** Stores upload metadata after a file is written to disk. */
export function recordUpload(
  filename: string,
  originalName: string,
  size: number,
  mimeType: string,
  contentHash: string
): Upload {
  const { db, statements } = openDatabase()

  return db.transaction(() => {
    const existingByHash = statements.getUploadByContentHash.get(contentHash)
    if (existingByHash) return existingByHash

    try {
      statements.insertUpload.run(filename, originalName, size, mimeType, contentHash)
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        const raced = statements.getUploadByContentHash.get(contentHash)
        if (raced) return raced
      }
      throw error
    }

    const upload = statements.getUploadByName.get(filename)
    if (upload) return upload

    const raced = statements.getUploadByContentHash.get(contentHash)
    if (raced) return raced

    throw new Error(`Failed to record upload metadata for ${filename}`)
  })()
}

/** Returns all uploads ordered by newest first. */
export function getAllUploads(): Upload[] {
  return openDatabase().statements.getAllUploads.all()
}

/** Returns the number of upload records. */
export function countUploads(): number {
  return openDatabase().statements.countUploads.get()?.count ?? 0
}

/** Returns total stored upload bytes from metadata. */
export function getUploadsTotalBytes(): number {
  return openDatabase().statements.sumUploadBytes.get()?.total ?? 0
}

/** Returns upload metadata for a stored filename, if present. */
export function getUploadByName(filename: string): Upload | null {
  return openDatabase().statements.getUploadByName.get(filename) ?? null
}

/** Returns upload metadata for a content hash, if present. */
export function getUploadByContentHash(contentHash: string): Upload | null {
  return openDatabase().statements.getUploadByContentHash.get(contentHash) ?? null
}

/** Renames an upload in the database and updates page references. */
export function renameUpload(oldFilename: string, newFilename: string): void {
  const { db, statements } = openDatabase()

  db.transaction(() => {
    statements.renameUpload.run(newFilename, oldFilename)

    const rawFrom = `/uploads/${oldFilename}`
    const rawTo = `/uploads/${newFilename}`
    const encodedFrom = `/uploads/${encodeURIComponent(oldFilename)}`
    const encodedTo = `/uploads/${encodeURIComponent(newFilename)}`

    const replacements: Array<[RegExp, string]> = [
      [new RegExp(`${escapeRegExp(rawFrom)}(?![A-Za-z0-9._~%-])`, 'g'), rawTo]
    ]
    if (encodedFrom !== rawFrom) {
      replacements.push([
        new RegExp(`${escapeRegExp(encodedFrom)}(?![A-Za-z0-9._~%-])`, 'g'),
        encodedTo
      ])
    }

    const candidates = statements.getPagesReferencingUploadContent.all(
      `%${escapeLikePattern(rawFrom)}%`,
      `%${escapeLikePattern(encodedFrom)}%`
    )

    for (const page of candidates) {
      let updated = page.content
      for (const [pattern, replacement] of replacements) {
        updated = updated.replace(pattern, () => replacement)
      }
      if (updated !== page.content) {
        statements.updatePageContentById.run(updated, page.id)
      }
    }
  })()
}

/** Removes upload metadata from the database. */
export function removeUpload(filename: string): void {
  openDatabase().statements.deleteUpload.run(filename)
}
