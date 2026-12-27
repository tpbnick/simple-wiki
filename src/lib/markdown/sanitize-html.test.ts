import { describe, expect, it } from 'vitest'
import { renderMarkdown } from '$lib/markdown/index.js'
import { sanitizeWikiHtml } from '$lib/markdown/sanitize-html.js'

describe('sanitizeWikiHtml', () => {
  it('strips script tags injected after the main render pipeline', () => {
    const html = '<p>Hello</p><script>alert(1)</script>'
    expect(sanitizeWikiHtml(html)).not.toContain('<script')
    expect(sanitizeWikiHtml(html)).toContain('Hello')
  })

  it('strips data-tree from arbitrary divs to block injected family-tree payloads', () => {
    const html = '<div class="not-a-tree" data-family="evil" data-tree="payload">Injected</div>'
    const sanitized = sanitizeWikiHtml(html)
    expect(sanitized).not.toContain('data-tree')
    expect(sanitized).not.toContain('dataTree')
  })

  it('keeps extension class prefixes from sanitize contributions', () => {
    expect(sanitizeWikiHtml('<div class="ft-node">x</div>')).toContain('ft-node')
  })

  it('preserves Shiki syntax highlighting styles and strips DOM-clobbering IDs', async () => {
    const highlighted = await renderMarkdown('```ts\nconst answer = 42\n```')
    expect(highlighted).toContain('--shiki-light:')
    expect(highlighted).toContain('class="line"')
    expect(sanitizeWikiHtml(highlighted)).toContain('--shiki-light:')

    const unknownLang = await renderMarkdown('```not-a-real-lang\nhello world\n```')
    expect(unknownLang).toContain('hello world')
    expect(unknownLang).toContain('<pre')

    const clobber = sanitizeWikiHtml(
      '<div id="main-content"><img name="location" src="/a.png" /></div>'
    )
    expect(clobber).not.toContain('id="main-content"')
    expect(clobber).not.toContain('name="location"')
  })
})
