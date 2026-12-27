#!/usr/bin/env node
/**
 * Reset a wiki user's password from the shell (local dev or Docker exec).
 *
 *   node scripts/reset-password.mjs --list
 *   node scripts/reset-password.mjs admin
 *   node scripts/reset-password.mjs admin 'new-password-here'
 *
 * In Docker, run as the container runtime user so SQLite WAL files keep matching ownership:
 *   docker exec -u wiki simple-wiki node scripts/reset-password.mjs admin
 */
import { createRequire } from 'node:module'
import { randomBytes, scryptSync } from 'node:crypto'
import { statSync } from 'node:fs'
import { resolve } from 'node:path'

const require = createRequire(import.meta.url)
const Database = require('better-sqlite3')

const SCRYPT_N = 16_384
const SCRYPT_R = 8
const SCRYPT_P = 1
const SCRYPT_KEYLEN = 64
const SCRYPT_SALT_BYTES = 16
const SCRYPT_MAXMEM = 64 * 1024 * 1024
const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_BYTES = 1024

function hashPassword(password) {
  const salt = randomBytes(SCRYPT_SALT_BYTES)
  const derived = scryptSync(password, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: SCRYPT_MAXMEM
  })
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt.toString('base64url')}$${derived.toString('base64url')}`
}

function usage() {
  console.error(`Usage:
  node scripts/reset-password.mjs --list
  node scripts/reset-password.mjs <username> [password]

If password is omitted, a random one is generated and printed.
Uses DATABASE_PATH (default: ./wiki.db; Docker image sets /data/wiki.db).
In Docker, pass -u wiki so SQLite WAL files remain writable by the server.`)
}

function resolveDatabasePath() {
  return resolve(process.env.DATABASE_PATH ?? './wiki.db')
}

function generatePassword(length = 16) {
  const characters = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const maxUnbiased = Math.floor(256 / characters.length) * characters.length
  const result = []

  while (result.length < length) {
    for (const byte of randomBytes(length - result.length)) {
      if (byte >= maxUnbiased) continue
      result.push(characters[byte % characters.length])
      if (result.length >= length) break
    }
  }

  return result.join('')
}

function listUsers(db) {
  const users = db
    .prepare('SELECT username, is_admin, must_change_pw FROM users ORDER BY username ASC')
    .all()

  if (users.length === 0) {
    console.log('No users found.')
    return
  }

  console.log('Username\tAdmin\tMust change password')
  for (const user of users) {
    console.log(
      `${user.username}\t${user.is_admin ? 'yes' : 'no'}\t${user.must_change_pw ? 'yes' : 'no'}`
    )
  }
}

function resetPassword(db, username, password) {
  const user = db.prepare('SELECT id FROM users WHERE username = ?').get(username)
  if (!user) {
    console.error(`User not found: ${username}`)
    return false
  }

  const hash = hashPassword(password)
  db.transaction(() => {
    db.prepare('UPDATE users SET password_hash = ?, must_change_pw = 1 WHERE id = ?').run(
      hash,
      user.id
    )
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id)
  })()
  return true
}

function main() {
  const args = process.argv.slice(2)

  if (args.length === 0 || args.includes('-h') || args.includes('--help')) {
    usage()
    process.exitCode = args.length === 0 ? 1 : 0
    return
  }

  const dbPath = resolveDatabasePath()

  if (typeof process.getuid === 'function' && process.getuid() === 0) {
    try {
      const dbStat = statSync(dbPath)
      if (dbStat.uid !== 0) {
        console.warn(
          '[reset-password] Warning: running as root on a non-root database file. ' +
            'Prefer `docker exec -u wiki ...` to avoid root-owned WAL/SHM files.'
        )
      }
    } catch {
      // Handled when opening the database below.
    }
  }

  let db
  try {
    db = new Database(dbPath, { fileMustExist: true })
  } catch (error) {
    console.error(`Could not open database at ${dbPath}`)
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
    return
  }

  try {
    if (args[0] === '--list' || args[0] === '-l') {
      listUsers(db)
      return
    }

    const username = args[0]
    const password = args[1] ?? generatePassword(16)

    if (password.length < MIN_PASSWORD_LENGTH) {
      console.error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
      process.exitCode = 1
      return
    }

    if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
      console.error(`Password must be ${MAX_PASSWORD_BYTES} bytes or fewer.`)
      process.exitCode = 1
      return
    }

    if (!resetPassword(db, username, password)) {
      process.exitCode = 1
      return
    }

    console.log(`Password reset for: ${username}`)
    console.log(`Temporary password: ${password}`)
    console.log('Existing sessions were revoked. User must change password on next login.')
  } finally {
    db.close()
  }
}

main()
