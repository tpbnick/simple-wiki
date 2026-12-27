import { describe, expect, it } from 'vitest'
import { deletePage, savePage, searchPageSuggestions, searchPages } from '$lib/db/index.js'
import { openDatabase } from '$lib/db/connection.js'
import { buildFtsQuery, MIN_SEARCH_SUGGESTION_LENGTH } from '$lib/db/search.js'
import { installTempWikiEnv } from '$lib/test/db-env.js'

installTempWikiEnv('wiki-search-test-')

describe('buildFtsQuery', () => {
  it('prefixes each token and joins with AND', () => {
    expect(buildFtsQuery('apple pie')).toBe('apple* pie*')
  })

  it('strips FTS operators and special characters', () => {
    expect(buildFtsQuery('apple OR NOT pie')).toBe('apple* pie*')
    expect(buildFtsQuery('"quoted"')).toBe('quoted*')
  })

  it('returns empty when nothing searchable remains', () => {
    expect(buildFtsQuery('OR AND NOT')).toBe('')
    expect(buildFtsQuery('***')).toBe('')
    expect(buildFtsQuery('---')).toBe('')
    expect(buildFtsQuery('NOT! (AND) OR.')).toBe('')
  })

  it('quotes hyphenated tokens and strips leading/trailing hyphens', () => {
    expect(buildFtsQuery('foo-bar')).toBe('"foo-bar"*')
    expect(buildFtsQuery('-leading-')).toBe('leading*')
  })
})

describe('searchPages', () => {
  it('returns nothing before the minimum query length', () => {
    savePage('apple-pie', 'Apple Pie', 'A delicious dessert with apples', 'article', 'create')

    const short = 'a'.repeat(MIN_SEARCH_SUGGESTION_LENGTH - 1)
    expect(searchPages(short, 10)).toEqual([])
  })

  it('returns article pages but excludes templates', () => {
    savePage('apple-pie', 'Apple Pie', 'A delicious dessert with apples', 'article', 'create')
    savePage(
      'infobox',
      'Infobox Template',
      'Template for infoboxes {{param}}',
      'template',
      'create'
    )

    const results = searchPages('apple', 10)
    expect(results.some((r) => r.slug === 'apple-pie')).toBe(true)
    expect(results.some((r) => r.slug === 'infobox')).toBe(false)
  })

  it('keeps FTS5 index valid and removes old tokens on page update and delete', () => {
    savePage('fts-sync', 'FTS Sync', 'uniqueoldtoken in original body', 'article', 'create')
    expect(searchPages('uniqueoldtoken', 10).map((r) => r.slug)).toContain('fts-sync')

    savePage('fts-sync', 'FTS Sync', 'uniquenewtoken in updated body', 'article', 'edit')
    expect(searchPages('uniqueoldtoken', 10)).toEqual([])
    expect(searchPages('uniquenewtoken', 10).map((r) => r.slug)).toContain('fts-sync')

    deletePage('fts-sync')
    expect(searchPages('uniquenewtoken', 10)).toEqual([])

    const { db } = openDatabase()
    expect(() =>
      db.prepare("INSERT INTO pages_fts(pages_fts, rank) VALUES('integrity-check', 1)").run()
    ).not.toThrow()
  })

  it('handles hyphenated and punctuated operator queries without throwing', () => {
    savePage('hyphen-test', 'Hyphen Test', 'well-known subject matter', 'article', 'create')
    expect(searchPages('well-known', 10).map((r) => r.slug)).toContain('hyphen-test')
    expect(() => searchPages('-test', 10)).not.toThrow()
    expect(() => searchPages('---', 10)).not.toThrow()
    expect(() => searchPages('NOT! (AND) OR.', 10)).not.toThrow()
  })
})

describe('searchPageSuggestions', () => {
  it('returns nothing before the minimum query length', () => {
    savePage('banana-bread', 'Banana Bread', 'Quick bread recipe', 'article', 'create')

    const short = 'b'.repeat(MIN_SEARCH_SUGGESTION_LENGTH - 1)
    expect(searchPageSuggestions(short, 8)).toEqual([])
  })

  it('returns slug and title matches after the minimum query length', () => {
    savePage('banana-bread', 'Banana Bread', 'Quick bread recipe', 'article', 'create')
    savePage('sidebar', 'Sidebar Template', 'Navigation sidebar', 'template', 'create')

    const results = searchPageSuggestions('bana', 8)
    expect(results).toEqual([{ slug: 'banana-bread', title: 'Banana Bread' }])
  })
})
