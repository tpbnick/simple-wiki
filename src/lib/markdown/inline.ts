import { escapeHtml } from '$lib/html.js'
import { slugify } from '$lib/slug.js'

const MARKDOWN_LINK_PATTERN = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/
const WIKI_LINK_PATTERN = /\[\[([^[\]|]+)(?:\|([^[\]]+))?\]\]/
const BOLD_PATTERN = /\*\*(.+?)\*\*/
const ITALIC_PATTERN = /\*(.+?)\*/
const BARE_URL_PATTERN = /https?:\/\/[^\s<>")\]]+/g
const TRAILING_URL_PUNCTUATION = /[.,;:!?]+$/

export interface WikiInlineOptions {
  existingPages?: Set<string>
  urlBase?: string
}

interface InternalInlineOptions extends WikiInlineOptions {
  insideLink?: boolean
}

type InlinePattern = {
  regex: RegExp
  allowInsideLink: boolean
  render: (match: RegExpExecArray, options: InternalInlineOptions) => string
}

const INLINE_PATTERNS: InlinePattern[] = [
  {
    regex: WIKI_LINK_PATTERN,
    allowInsideLink: false,
    render: (match, options) => {
      const target = match[1].trim()
      const label = match[2]?.trim() ?? target
      const pageSlug = slugify(target)
      if (!pageSlug) return escapeHtml(label)
      const urlBase = options.urlBase ?? '/wiki'
      const pageExists = options.existingPages ? options.existingPages.has(pageSlug) : true
      const href = pageExists
        ? `${urlBase}/${pageSlug}`
        : `${urlBase}/${pageSlug}?title=${encodeURIComponent(target)}`
      const classAttr = pageExists ? '' : ' class="redlink"'
      return `<a href="${escapeHtml(href)}"${classAttr}>${escapeHtml(label)}</a>`
    }
  },
  {
    regex: MARKDOWN_LINK_PATTERN,
    allowInsideLink: false,
    render: (match, options) =>
      `<a href="${escapeHtml(match[2])}" rel="noopener noreferrer">${renderInlineInternal(match[1], { ...options, insideLink: true })}</a>`
  },
  {
    regex: BOLD_PATTERN,
    allowInsideLink: true,
    render: (match, options) => `<strong>${renderInlineInternal(match[1], options)}</strong>`
  },
  {
    regex: ITALIC_PATTERN,
    allowInsideLink: true,
    render: (match, options) => `<em>${renderInlineInternal(match[1], options)}</em>`
  }
]

function nextInlineMatch(
  value: string,
  start: number,
  options: InternalInlineOptions
): { index: number; length: number; html: string } | null {
  let earliest: { index: number; length: number; html: string } | null = null

  for (const pattern of INLINE_PATTERNS) {
    if (options.insideLink && !pattern.allowInsideLink) continue
    const slice = value.slice(start)
    const match = pattern.regex.exec(slice)
    if (!match) continue

    const index = start + match.index
    if (!earliest || index < earliest.index) {
      earliest = {
        index,
        length: match[0].length,
        html: pattern.render(match, options)
      }
    }
  }

  return earliest
}

function renderInlineInternal(value: string, options: InternalInlineOptions): string {
  let result = ''
  let pos = 0

  while (pos < value.length) {
    const match = nextInlineMatch(value, pos, options)
    if (!match) {
      result += options.insideLink
        ? escapeHtml(value.slice(pos))
        : renderBareUrlsInText(value.slice(pos))
      break
    }

    const before = value.slice(pos, match.index)
    result += options.insideLink ? escapeHtml(before) : renderBareUrlsInText(before)
    result += match.html
    pos = match.index + match.length
  }

  return result
}

/** Renders inline wiki markdown: wiki links, markdown links, bold, italic, bare URLs. */
export function renderWikiInlineMarkdown(value: string, options: WikiInlineOptions = {}): string {
  return renderInlineInternal(value, options)
}

function renderBareUrlsInText(text: string): string {
  if (!text) return ''

  let result = ''
  let lastIndex = 0
  let match: RegExpExecArray | null

  BARE_URL_PATTERN.lastIndex = 0
  while ((match = BARE_URL_PATTERN.exec(text)) !== null) {
    result += escapeHtml(text.slice(lastIndex, match.index))
    const rawUrl = match[0]
    const url = rawUrl.replace(TRAILING_URL_PUNCTUATION, '')
    const trailing = rawUrl.slice(url.length)
    result += `<a href="${escapeHtml(url)}" rel="noopener noreferrer">${escapeHtml(url)}</a>${escapeHtml(trailing)}`
    lastIndex = match.index + rawUrl.length
  }

  result += escapeHtml(text.slice(lastIndex))
  return result
}
