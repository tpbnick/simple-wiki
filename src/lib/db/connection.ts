import BetterSqlite3 from 'better-sqlite3'
import { randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync } from 'fs'
import { dirname, resolve } from 'path'
import { hashPassword } from '$lib/auth.js'
import { resolveUploadPath, uploadContentHash } from '$lib/uploads.server.js'
import type { WikiExtension } from '$lib/extensions/types.js'
import { SCHEMA } from './schema.js'
import { buildStatements, type Database, type Statements } from './statements.js'
import { HOME_CONTENT, HELP_CONTENT } from './defaults.js'
import { migrateLegacyFtsMeta, runCoreMigrations, runExtensionMigrations } from './migrations.js'
import { invalidatePageSlugCache } from './slug-cache.js'
import { assertDatabaseAvailable, isDatabaseOperationInProgress } from './swap-lock.js'

const UPLOAD_HASH_BATCH_SIZE = 25

let database: Database | null = null
let statements: Statements | null = null
let extensionSchemasApplied = false
let backfillTimer: ReturnType<typeof setImmediate> | null = null

/** Resolved SQLite database file path. */
export function resolveDatabasePath(): string {
  return resolve(process.env.DATABASE_PATH ?? './wiki.db')
}

function ensureDatabaseDirectory(): void {
  mkdirSync(dirname(resolveDatabasePath()), { recursive: true })
}

/**
 * Closes and clears the database singleton. Intended for tests and backup swaps.
 */
export function resetDatabaseConnection(): void {
  if (backfillTimer) {
    clearImmediate(backfillTimer)
    backfillTimer = null
  }
  database?.close()
  database = null
  statements = null
  extensionSchemasApplied = false
  invalidatePageSlugCache()
}

/** Flushes WAL pages into the main db file before a backup restore swap or shutdown. */
export function checkpointDatabaseConnection(): void {
  if (!database?.open) return
  database.pragma('wal_checkpoint(TRUNCATE)')
}

/** Checkpoints WAL and closes SQLite cleanly on graceful process shutdown. */
export function closeDatabaseConnection(): void {
  try {
    checkpointDatabaseConnection()
  } catch (error) {
    console.warn('[db] WAL checkpoint failed on shutdown:', error)
  } finally {
    resetDatabaseConnection()
  }
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'SQLITE_CONSTRAINT_UNIQUE'
  )
}

function scheduleUploadHashBackfill(db: Database): void {
  const pending = db
    .prepare("SELECT filename FROM uploads WHERE content_hash IS NULL OR content_hash = ''")
    .all() as Array<{ filename: string }>

  if (pending.length === 0) return

  const updateHash = db.prepare('UPDATE uploads SET content_hash = ? WHERE filename = ?')

  let index = 0

  const processBatch = () => {
    backfillTimer = null
    if (db !== database || !db.open || isDatabaseOperationInProgress()) return

    const batch = pending.slice(index, index + UPLOAD_HASH_BATCH_SIZE)
    index += UPLOAD_HASH_BATCH_SIZE

    for (const { filename } of batch) {
      if (db !== database || !db.open || isDatabaseOperationInProgress()) return

      const filePath = resolveUploadPath(filename)
      if (!filePath) continue

      let buffer: Buffer
      try {
        buffer = readFileSync(filePath)
      } catch {
        continue
      }

      const hash = uploadContentHash(buffer)
      try {
        updateHash.run(hash, filename)
      } catch (error) {
        if (isUniqueConstraintError(error) || !db.open) continue
        throw error
      }
    }

    if (index < pending.length && db === database && db.open) {
      backfillTimer = setImmediate(processBatch)
    }
  }

  backfillTimer = setImmediate(processBatch)
}

function ensureHelpPage(preparedStatements: Statements) {
  if (preparedStatements.getPage.get('help')) return

  preparedStatements.insertPage.run({
    slug: 'help',
    title: 'Help',
    content: HELP_CONTENT,
    namespace: 'help'
  })
}

function ensureAdminUser(preparedStatements: Statements) {
  if (preparedStatements.getUserByName.get('admin')) return

  const envPassword = process.env.ADMIN_PASSWORD?.trim()
  let password: string

  if (envPassword && envPassword.length >= 8) {
    password = envPassword
  } else {
    if (envPassword) {
      console.warn('[auth] ADMIN_PASSWORD must be at least 8 characters; using a random password.')
    }
    password = randomBytes(18).toString('base64url')
    console.warn(
      '[auth] Created initial admin user.\n' +
        '[auth]   Username: admin\n' +
        `[auth]   One-time password: ${password}\n` +
        '[auth] Save this password — it will not be shown again. You must change it on first login.'
    )
  }

  preparedStatements.createUser.run('admin', hashPassword(password), 1, 1)
}

function ensureHomePage(preparedStatements: Statements) {
  if (preparedStatements.getPage.get('home')) return

  preparedStatements.insertPage.run({
    slug: 'home',
    title: 'Welcome',
    content: HOME_CONTENT,
    namespace: 'article'
  })
}

/** Applies extension SQL schemas once per process after extensions are loaded. */
export function applyExtensionSchemas(
  extensions: WikiExtension[],
  options?: { duringImport?: boolean }
) {
  if (extensionSchemasApplied) return

  const { db } = openDatabase(options)
  for (const extension of extensions) {
    if (extension.schema) {
      // Extension authors must use IF NOT EXISTS — schemas may run again after restore.
      db.exec(extension.schema)
    }
  }
  runExtensionMigrations(db, extensions)
  extensionSchemasApplied = true
}

/** Returns the shared database connection, opening it on first use. */
export function openDatabase(options?: { duringImport?: boolean }) {
  if (!options?.duringImport) {
    assertDatabaseAvailable()
  }

  if (database && statements) return { db: database, statements }

  ensureDatabaseDirectory()
  const dbPath = resolveDatabasePath()
  let db: BetterSqlite3.Database
  try {
    db = new BetterSqlite3(dbPath)
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    throw new Error(
      `Failed to open SQLite database at ${dbPath}: ${detail}. ` +
        'Check DATABASE_PATH and that /data is writable by the container.'
    )
  }
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.exec(SCHEMA)

  migrateLegacyFtsMeta(db)
  runCoreMigrations(db)

  const preparedStatements = buildStatements(db)
  database = db
  statements = preparedStatements

  scheduleUploadHashBackfill(db)
  ensureAdminUser(preparedStatements)
  ensureHomePage(preparedStatements)
  ensureHelpPage(preparedStatements)

  return { db, statements: preparedStatements }
}

/** Returns the shared SQLite handle (opens the database if needed). */
export function getDatabase(): Database {
  return openDatabase().db
}
