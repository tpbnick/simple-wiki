import { escapeHtml } from '$lib/html.js'

/** Removes wiki template blocks so snippets show readable prose instead of raw markup. */
function stripWikiTemplates(text: string): string {
  return text
    .replace(/^[^{]*\}\}/, '')
    .replace(/\{\{[\s\S]*?\}\}/g, '')
    .replace(/\{\{[\s\S]*/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Escapes HTML in FTS snippets while preserving balanced SQLite highlight tags.
 * @param snippet - Raw snippet from the FTS `snippet()` function.
 */
export function sanitizeSearchSnippet(snippet: string): string {
  const cleaned = stripWikiTemplates(snippet)
  if (!cleaned) return ''

  let openMarks = 0
  const parts = cleaned.split(/(<\/?mark>)/gi).map((part) => {
    const lower = part.toLowerCase()
    if (lower === '<mark>') {
      if (openMarks > 0) return ''
      openMarks += 1
      return '<mark>'
    }
    if (lower === '</mark>') {
      if (openMarks === 0) return ''
      openMarks -= 1
      return '</mark>'
    }
    return escapeHtml(part)
  })

  if (openMarks > 0) parts.push('</mark>')
  return parts.join('')
}
