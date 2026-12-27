import bcrypt from 'bcryptjs'
import { describe, expect, it, vi } from 'vitest'
import {
  clearSessionCookie,
  generatePassword,
  hashPassword,
  hashPasswordAsync,
  needsPasswordRehash,
  usesSecureCookies,
  verifyPasswordAsync
} from '$lib/auth.js'

describe('password hashing (scrypt + legacy bcrypt)', () => {
  it('hashes and verifies with Node scrypt including passphrases > 72 bytes', async () => {
    const passphrase = 'correct-horse-battery-staple-'.repeat(4)
    const syncHash = hashPassword(passphrase)
    const asyncHash = await hashPasswordAsync(passphrase)

    expect(syncHash.startsWith('scrypt$')).toBe(true)
    expect(asyncHash.startsWith('scrypt$')).toBe(true)
    expect(syncHash).not.toBe(asyncHash)
    expect(needsPasswordRehash(syncHash)).toBe(false)
    expect(await verifyPasswordAsync(passphrase, syncHash)).toBe(true)
    expect(await verifyPasswordAsync(passphrase, asyncHash)).toBe(true)
    expect(await verifyPasswordAsync(`${passphrase}!`, asyncHash)).toBe(false)
  })

  it('verifies legacy bcrypt hashes (including >72-byte v0.1.x passphrases) and flags them for rehash', async () => {
    const legacyHash = bcrypt.hashSync('legacy-password', 6)
    expect(needsPasswordRehash(legacyHash)).toBe(true)
    expect(await verifyPasswordAsync('legacy-password', legacyHash)).toBe(true)
    expect(await verifyPasswordAsync('wrong-password', legacyHash)).toBe(false)

    const longPassphrase = 'legacy-passphrase-exceeding-72-bytes-'.repeat(3)
    const longLegacyHash = bcrypt.hashSync(longPassphrase, 6)
    expect(needsPasswordRehash(longLegacyHash)).toBe(true)
    expect(await verifyPasswordAsync(longPassphrase, longLegacyHash)).toBe(true)
  })

  it('rejects malformed or tampered hashes cleanly', async () => {
    expect(await verifyPasswordAsync('test', '')).toBe(false)
    expect(await verifyPasswordAsync('test', 'scrypt$bad$8$1$abc$def')).toBe(false)
    expect(await verifyPasswordAsync('test', 'scrypt$16384$8$1$short$short')).toBe(false)
  })
})

describe('generatePassword', () => {
  it('returns passwords of the requested length', () => {
    expect(generatePassword(14)).toHaveLength(14)
  })

  it('uses only characters from the configured alphabet', () => {
    const allowed = /^[abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789]+$/
    expect(generatePassword(32)).toMatch(allowed)
  })
})

describe('usesSecureCookies', () => {
  it('honors explicit COOKIE_SECURE=false', () => {
    const originalNodeEnv = process.env.NODE_ENV
    const originalCookieSecure = process.env.COOKIE_SECURE

    try {
      process.env.NODE_ENV = 'production'
      process.env.COOKIE_SECURE = 'false'
      expect(usesSecureCookies()).toBe(false)
    } finally {
      process.env.NODE_ENV = originalNodeEnv
      process.env.COOKIE_SECURE = originalCookieSecure
    }
  })

  it('defaults to secure cookies in production', () => {
    const originalNodeEnv = process.env.NODE_ENV
    const originalCookieSecure = process.env.COOKIE_SECURE

    try {
      process.env.NODE_ENV = 'production'
      delete process.env.COOKIE_SECURE
      expect(usesSecureCookies()).toBe(true)
    } finally {
      process.env.NODE_ENV = originalNodeEnv
      process.env.COOKIE_SECURE = originalCookieSecure
    }
  })

  it('passes matching secure flag when clearing session cookie over HTTP', () => {
    const originalCookieSecure = process.env.COOKIE_SECURE
    process.env.COOKIE_SECURE = 'false'
    const del = vi.fn()
    try {
      clearSessionCookie({ delete: del } as unknown as Parameters<typeof clearSessionCookie>[0])
      expect(del).toHaveBeenCalledWith(
        'wiki-session',
        expect.objectContaining({ path: '/', secure: false, httpOnly: true, sameSite: 'lax' })
      )
    } finally {
      if (originalCookieSecure === undefined) delete process.env.COOKIE_SECURE
      else process.env.COOKIE_SECURE = originalCookieSecure
    }
  })
})
