import { describe, expect, it } from 'vitest'
import { createWikiTemplateResolver } from './create-resolver.js'

describe('createWikiTemplateResolver', () => {
  it('does not special-case extension templates in core', () => {
    const resolver = createWikiTemplateResolver()
    expect(resolver('FamilyTree', { family: 'demo' })).toBeNull()
  })

  it('uses onExtensionTemplate when an extension handles the name', () => {
    const resolver = createWikiTemplateResolver({
      onExtensionTemplate: (name) => (name === 'FamilyTree' ? '<div>tree</div>' : null)
    })
    expect(resolver('FamilyTree', { family: 'demo' })).toBe('<div>tree</div>')
  })

  it('substitutes caller arguments over MediaWiki default values without cross-substitution', () => {
    const resolver = createWikiTemplateResolver({
      templatePagesBySlug: {
        badge: 'Color: {{{color|blue}}}, Extra: {{{extra|none}}}'
      }
    })
    const html = resolver('Badge', { color: 'red {{{extra}}}', extra: 'gold' })
    expect(html).toContain('Color: red {{{extra}}}, Extra: gold')
  })
})
