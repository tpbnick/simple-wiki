import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { hashPasswordAsync, verifyPasswordAsync } from '$lib/auth.js'
import {
  createSession,
  createWikiUser,
  getUserByName,
  resetDatabaseConnection,
  resetWikiUserPassword,
  resolveSession
} from './index.js'

describe('resetWikiUserPassword', () => {
  let tempDir: string
  const previousDbPath = process.env.DATABASE_PATH

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'wiki-reset-pw-'))
    process.env.DATABASE_PATH = join(tempDir, 'wiki.db')
    resetDatabaseConnection()
  })

  afterEach(() => {
    resetDatabaseConnection()
    if (previousDbPath === undefined) delete process.env.DATABASE_PATH
    else process.env.DATABASE_PATH = previousDbPath
    rmSync(tempDir, { recursive: true, force: true })
  })

  it('replaces password hash, sets must_change_pw, and revokes sessions', async () => {
    const initialHash = await hashPasswordAsync('initial-pass-123')
    const created = createWikiUser('bob', initialHash, { mustChangePw: 0, isAdmin: 0 })
    const sessionId = createSession(created.id)
    expect(resolveSession(sessionId)?.username).toBe('bob')

    const nextHash = await hashPasswordAsync('one-time-pass-456')
    const resetUser = resetWikiUserPassword(created.id, nextHash)
    expect(resetUser.username).toBe('bob')

    const updated = getUserByName('bob')
    expect(updated?.must_change_pw).toBe(1)
    expect(await verifyPasswordAsync('one-time-pass-456', updated!.password_hash)).toBe(true)
    expect(await verifyPasswordAsync('initial-pass-123', updated!.password_hash)).toBe(false)
    expect(resolveSession(sessionId)).toBeNull()
  })
})
