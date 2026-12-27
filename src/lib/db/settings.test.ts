import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  DEFAULT_HOME_PAGE_SLUG,
  deletePage,
  getHomePageSlug,
  resetDatabaseConnection,
  savePage,
  setHomePageSlug
} from './index.js'

describe('homepage setting', () => {
  let tempDir: string
  const previousDbPath = process.env.DATABASE_PATH

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'wiki-home-setting-'))
    process.env.DATABASE_PATH = join(tempDir, 'wiki.db')
    resetDatabaseConnection()
  })

  afterEach(() => {
    resetDatabaseConnection()
    if (previousDbPath === undefined) delete process.env.DATABASE_PATH
    else process.env.DATABASE_PATH = previousDbPath
    rmSync(tempDir, { recursive: true, force: true })
  })

  it('defaults to home', () => {
    expect(getHomePageSlug()).toBe(DEFAULT_HOME_PAGE_SLUG)
  })

  it('sets and reads a custom article or help page', () => {
    savePage('dashboard', 'Dashboard', '# Dashboard', 'article')
    expect(setHomePageSlug('dashboard')).toBe('dashboard')
    expect(getHomePageSlug()).toBe('dashboard')

    expect(setHomePageSlug('help')).toBe('help')
    expect(getHomePageSlug()).toBe('help')

    expect(setHomePageSlug('home')).toBe('home')
    expect(getHomePageSlug()).toBe('home')
  })

  it('rejects nonexistent or template pages', () => {
    savePage('infobox-tpl', 'Infobox Tpl', 'Template body', 'template')
    expect(() => setHomePageSlug('missing-page')).toThrow(/does not exist/i)
    expect(() => setHomePageSlug('infobox-tpl')).toThrow(/template/i)
    expect(getHomePageSlug()).toBe('home')
  })

  it('falls back to home when the configured homepage is deleted', () => {
    savePage('start-here', 'Start Here', 'Hello', 'article')
    setHomePageSlug('start-here')
    expect(getHomePageSlug()).toBe('start-here')

    deletePage('start-here')
    expect(getHomePageSlug()).toBe('home')
  })
})
