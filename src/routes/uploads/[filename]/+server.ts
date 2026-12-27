import { error } from '@sveltejs/kit'
import { createReadStream, existsSync, statSync } from 'fs'
import { extname } from 'path'
import { Readable } from 'node:stream'
import { mimeTypeForExtension } from '$lib/uploads.js'
import { isRegularUploadFile, resolveUploadPath } from '$lib/uploads.server.js'
import { isPublicReadEnabled, requireReadAccess } from '$lib/read-access.js'
import type { RequestHandler } from './$types'

const ATTACHMENT_MIME_TYPES = new Set([
  'application/pdf',
  'application/zip',
  'application/json',
  'text/csv'
])

function safeDispositionFilename(filename: string): string {
  const asciiFallback = filename.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_')
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`
}

export const GET: RequestHandler = ({ params, locals, request }) => {
  requireReadAccess(locals)
  const filePath = resolveUploadPath(params.filename)
  if (!filePath) error(400, 'Invalid path')
  if (!existsSync(filePath) || !isRegularUploadFile(filePath)) error(404, 'File not found')

  const fileStat = statSync(filePath)
  const extension = extname(params.filename).toLowerCase()
  const contentType = mimeTypeForExtension(extension)
  const etag = `"${fileStat.size}-${fileStat.mtimeMs}"`
  const lastModified = fileStat.mtime.toUTCString()
  const mtimeSecondsMs = Math.floor(fileStat.mtimeMs / 1000) * 1000
  const cacheControl = isPublicReadEnabled()
    ? 'public, max-age=3600, must-revalidate'
    : 'private, no-cache'
  const cacheHeaders = {
    ETag: etag,
    'Last-Modified': lastModified,
    'Cache-Control': cacheControl
  }

  const ifNoneMatch = request.headers.get('if-none-match')
  if (ifNoneMatch && (ifNoneMatch === etag || ifNoneMatch === `W/${etag}`)) {
    return new Response(null, { status: 304, headers: cacheHeaders })
  }

  const ifModifiedSince = request.headers.get('if-modified-since')
  if (ifModifiedSince) {
    const sinceMs = Date.parse(ifModifiedSince)
    if (!Number.isNaN(sinceMs) && mtimeSecondsMs <= sinceMs) {
      return new Response(null, { status: 304, headers: cacheHeaders })
    }
  }

  const disposition = ATTACHMENT_MIME_TYPES.has(contentType)
    ? safeDispositionFilename(params.filename)
    : 'inline'

  const csp =
    contentType.startsWith('video/') || contentType.startsWith('audio/')
      ? "default-src 'none'; media-src 'self'; sandbox"
      : "default-src 'none'; sandbox"

  const stream = createReadStream(filePath)

  return new Response(Readable.toWeb(stream) as unknown as ReadableStream, {
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': disposition,
      'Content-Security-Policy': csp,
      'Content-Length': String(fileStat.size),
      ...cacheHeaders
    }
  })
}
