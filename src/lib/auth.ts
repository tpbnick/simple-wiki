import bcrypt from 'bcryptjs'
import { randomBytes, scrypt, scryptSync, timingSafeEqual } from 'node:crypto'
import type { Cookies } from '@sveltejs/kit'

const SCRYPT_PREFIX = 'scrypt'
const SCRYPT_N = 16_384
const SCRYPT_R = 8
const SCRYPT_P = 1
const SCRYPT_KEYLEN = 64
const SCRYPT_SALT_BYTES = 16
const SCRYPT_MAXMEM = 64 * 1024 * 1024

const SESSION_COOKIE_NAME = 'wiki-session'
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30
/** Maximum password length accepted to prevent excessive hashing work. */
export const MAX_PASSWORD_BYTES = 1024

function cookieSecure(): boolean {
  const raw = process.env.COOKIE_SECURE?.trim().toLowerCase()
  if (raw === 'true') return true
  if (raw === 'false') return false
  return process.env.NODE_ENV === 'production'
}

/** Returns true when a password exceeds the maximum accepted byte length. */
export function passwordExceedsMaxBytes(password: string): boolean {
  return Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES
}

/** True when session cookies require HTTPS (also controls HSTS). */
export function usesSecureCookies(): boolean {
  return cookieSecure()
}

function formatScryptHash(salt: Buffer, derived: Buffer): string {
  return [
    SCRYPT_PREFIX,
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    salt.toString('base64url'),
    derived.toString('base64url')
  ].join('$')
}

function scryptAsync(
  password: string,
  salt: Buffer,
  keylen: number,
  options: { N: number; r: number; p: number; maxmem: number }
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keylen, options, (err, derivedKey) => {
      if (err) reject(err)
      else resolve(derivedKey)
    })
  })
}

function isLegacyBcryptHash(hash: string): boolean {
  return hash.startsWith('$2a$') || hash.startsWith('$2b$') || hash.startsWith('$2y$')
}

/**
 * Returns true when a stored password hash should be rehashed to the current scrypt parameters
 * (for example, legacy bcrypt hashes upgraded transparently on login).
 */
export function needsPasswordRehash(hash: string): boolean {
  return !hash.startsWith(`${SCRYPT_PREFIX}$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$`)
}

/**
 * Hashes a plaintext password synchronously using Node's built-in scrypt.
 * @param password - Plaintext password to hash.
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(SCRYPT_SALT_BYTES)
  const derived = scryptSync(password, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: SCRYPT_MAXMEM
  })
  return formatScryptHash(salt, derived)
}

/**
 * Hashes a plaintext password asynchronously using Node's built-in scrypt.
 * @param password - Plaintext password to hash.
 */
export async function hashPasswordAsync(password: string): Promise<string> {
  const salt = randomBytes(SCRYPT_SALT_BYTES)
  const derived = await scryptAsync(password, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: SCRYPT_MAXMEM
  })
  return formatScryptHash(salt, derived)
}

/**
 * Checks a plaintext password against a stored scrypt (or legacy bcrypt) hash without blocking.
 * @param password - Plaintext password to verify.
 * @param hash - Stored password hash.
 */
export async function verifyPasswordAsync(password: string, hash: string): Promise<boolean> {
  if (hash.startsWith(`${SCRYPT_PREFIX}$`)) {
    const parts = hash.split('$')
    if (parts.length !== 6) return false
    const [, nStr, rStr, pStr, saltB64, expectedB64] = parts
    const N = Number(nStr)
    const r = Number(rStr)
    const p = Number(pStr)
    if (
      !Number.isInteger(N) ||
      !Number.isInteger(r) ||
      !Number.isInteger(p) ||
      N < 1024 ||
      N > 131_072 ||
      (N & (N - 1)) !== 0 ||
      r < 1 ||
      r > 32 ||
      p < 1 ||
      p > 16
    ) {
      return false
    }

    const salt = Buffer.from(saltB64, 'base64url')
    const expected = Buffer.from(expectedB64, 'base64url')
    if (salt.length < 8 || expected.length < 16 || expected.length > 128) return false

    try {
      const derived = await scryptAsync(password, salt, expected.length, {
        N,
        r,
        p,
        maxmem: SCRYPT_MAXMEM
      })
      return derived.length === expected.length && timingSafeEqual(derived, expected)
    } catch {
      return false
    }
  }

  if (isLegacyBcryptHash(hash)) {
    if (passwordExceedsMaxBytes(password)) return false
    return bcrypt.compare(password, hash)
  }

  return false
}

/**
 * Generates a random password using URL-safe characters without modulo bias.
 * @param length - Number of characters to generate.
 */
export function generatePassword(length = 16): string {
  const characters = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const maxUnbiased = Math.floor(256 / characters.length) * characters.length
  const result: string[] = []

  while (result.length < length) {
    for (const byte of randomBytes(length - result.length)) {
      if (byte >= maxUnbiased) continue
      result.push(characters[byte % characters.length])
      if (result.length >= length) break
    }
  }

  return result.join('')
}

/**
 * Generates a random session identifier.
 */
export function generateSessionId(): string {
  return randomBytes(32).toString('hex')
}

/**
 * Stores the session cookie after a successful login.
 * @param cookies - SvelteKit cookie helper from the request event.
 * @param sessionId - Session ID returned by createSession.
 */
export function setSessionCookie(cookies: Cookies, sessionId: string): void {
  cookies.set(SESSION_COOKIE_NAME, sessionId, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: cookieSecure(),
    maxAge: SESSION_MAX_AGE_SECONDS
  })
}

/**
 * Clears the session cookie on logout.
 * Matches the cookie attributes used by setSessionCookie so HTTP LAN deployments clear it.
 * @param cookies - SvelteKit cookie helper from the request event.
 */
export function clearSessionCookie(cookies: Cookies): void {
  cookies.delete(SESSION_COOKIE_NAME, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: cookieSecure()
  })
}

export { SESSION_COOKIE_NAME }
