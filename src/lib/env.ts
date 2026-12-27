import { accessSync, constants, mkdirSync } from 'fs'
import { dirname } from 'path'
import { resolveDatabasePath } from '$lib/db/connection.js'
import { uploadsDirectory } from '$lib/uploads.server.js'

let validated = false

function assertWritableDirectory(label: string, directory: string): void {
  try {
    mkdirSync(directory, { recursive: true })
    accessSync(directory, constants.W_OK)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(`${label} is not writable: ${message}`)
  }
}

function assertWritableFilePath(label: string, filePath: string): void {
  try {
    mkdirSync(dirname(filePath), { recursive: true })
    accessSync(dirname(filePath), constants.W_OK)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(`${label} is not writable: ${message}`)
  }
}

const DEFAULT_BACKUP_LIMIT_BYTES = 512 * 1024 * 1024
const MIN_BACKUP_LIMIT_BYTES = 16 * 1024 * 1024
const MAX_BACKUP_LIMIT_BYTES = 2 * 1024 * 1024 * 1024

/**
 * Parses adapter-node's BODY_SIZE_LIMIT env var (e.g. `512M`, `1G`, or byte integer)
 * and returns the effective backup upload limit in bytes (clamped to 16 MB – 2 GB).
 */
export function getConfiguredBackupLimitBytes(): number {
  const raw = process.env.BODY_SIZE_LIMIT?.trim()
  if (!raw) return DEFAULT_BACKUP_LIMIT_BYTES

  const match = raw.match(/^(\d+)\s*([kmg])?$/i)
  if (!match) return DEFAULT_BACKUP_LIMIT_BYTES

  const value = Number(match[1])
  const unit = match[2]?.toLowerCase()
  const multiplier =
    unit === 'g' ? 1024 * 1024 * 1024 : unit === 'm' ? 1024 * 1024 : unit === 'k' ? 1024 : 1
  const bytes = value * multiplier
  if (!Number.isFinite(bytes) || bytes <= 0) return DEFAULT_BACKUP_LIMIT_BYTES

  return Math.min(MAX_BACKUP_LIMIT_BYTES, Math.max(MIN_BACKUP_LIMIT_BYTES, Math.floor(bytes)))
}

/** Returns false when PUBLIC_READ is `false` or `0` (private wiki). Default: public read. */
export function isPublicReadEnabled(): boolean {
  const value = process.env.PUBLIC_READ?.trim().toLowerCase()
  if (value === 'false' || value === '0') return false
  return true
}

/** Validates environment configuration once at server startup. */
export function validateServerEnv(): void {
  if (validated) return
  validated = true

  if (process.env.NODE_ENV === 'production' && process.env.COOKIE_SECURE === 'false') {
    console.warn(
      '[env] COOKIE_SECURE=false — sessions work over plain HTTP. Use HTTPS (and COOKIE_SECURE=true) when exposed beyond localhost.'
    )
  }

  if (!isPublicReadEnabled()) {
    console.log('[env] PUBLIC_READ=false — wiki content and read APIs require login')
  }

  try {
    assertWritableFilePath('DATABASE_PATH', resolveDatabasePath())
    const uploadsDir = uploadsDirectory()
    assertWritableDirectory('UPLOADS_DIR', uploadsDir)
    console.log(`[env] UPLOADS_DIR=${uploadsDir}`)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    throw new Error(`[env] ${message}`)
  }
}

/** Clears the one-time validation flag. Intended for tests. */
export function resetServerEnvValidationForTests(): void {
  validated = false
}
