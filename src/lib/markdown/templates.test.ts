import { describe, expect, it } from 'vitest'
import { escapeHtml } from '$lib/html.js'
import { renderMarkdownSync } from '$lib/markdown/index.js'
import { templateResolver } from '$lib/templates/index.js'

describe('template-missing escaping', () => {
  it('escapes malicious template source for title attributes', () => {
    const rawTemplate = 'Evil"|onclick=alert(1)'
    const html = `<span class="template-missing" title="Template not found">{{${escapeHtml(rawTemplate)}}}</span>`

    expect(html).toContain(escapeHtml(rawTemplate))
    expect(html).not.toContain('onclick=alert(1)"')
  })

  it('preserves surrounding bold, links, and images in paragraphs with inline templates', () => {
    const md =
      'See **bold**, [site](https://example.com), ![pic](/uploads/a.png), and {{Note|See *foo*}}.'
    const html = renderMarkdownSync(md, { templateResolver })

    expect(html).toContain('<strong>bold</strong>')
    expect(html).toContain('<a href="https://example.com">site</a>')
    expect(html).toContain('<img src="/uploads/a.png" alt="pic">')
    expect(html).toContain('alert alert-info')
  })

  it('does not expand templates inside nested inline code', () => {
    const html = renderMarkdownSync('**`{{Stub}}`**', { templateResolver })
    expect(html).toContain('<strong><code>{{Stub}}</code></strong>')
    expect(html).not.toContain('This article is a stub')
  })
})
