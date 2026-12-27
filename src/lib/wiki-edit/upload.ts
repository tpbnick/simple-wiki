/** Upload a file to the wiki and return its public URL, or an error message. */
export async function uploadFileToWiki(file: File): Promise<{ url: string } | { error: string }> {
  const formData = new FormData()
  formData.append('file', file)

  let response: Response
  try {
    response = await fetch('/api/upload', { method: 'POST', body: formData })
  } catch {
    return { error: 'Network error while uploading file' }
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    return { error: body?.error ?? body?.message ?? `Upload failed (${response.status})` }
  }

  const payload = await response.json().catch(() => null)
  if (!payload || typeof payload.url !== 'string') {
    return { error: 'Unexpected upload response from server' }
  }
  return { url: payload.url }
}

/** Build markdown for an uploaded file link or image. */
export function markdownForUpload(file: File, url: string): string {
  const safeLabel = file.name.replace(/([[\]])/g, '\\$1')
  const isImage = file.type.startsWith('image/')
  return isImage ? `![${safeLabel}](${url})` : `[${safeLabel}](${url})`
}
