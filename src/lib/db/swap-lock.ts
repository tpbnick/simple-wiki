/** Thrown when code tries to open the database during a backup or restore. */
export class DatabaseSwapInProgressError extends Error {
  constructor(message = 'Database operation in progress') {
    super(message)
    this.name = 'DatabaseSwapInProgressError'
  }
}

type OperationKind = 'backup' | 'import' | null

let operationKind: OperationKind = null

/** Returns true while a backup export or import is in progress. */
export function isDatabaseOperationInProgress(): boolean {
  return operationKind !== null
}

/** Returns true only while a database import/restore swap is in progress. */
export function isDatabaseSwapInProgress(): boolean {
  return operationKind === 'import'
}

/** Blocks database access while a restore swap is in progress. */
export function assertDatabaseAvailable(): void {
  if (operationKind === 'import') throw new DatabaseSwapInProgressError()
}

function beginOperation(kind: 'backup' | 'import'): void {
  if (operationKind !== null) {
    throw new Error(
      kind === 'import'
        ? 'Another backup import is already in progress'
        : 'Another database operation is already in progress'
    )
  }
  operationKind = kind
}

function endOperation(): void {
  operationKind = null
}

/** Marks the start of a backup export (mutually exclusive with import). */
export function beginDatabaseBackup(): void {
  beginOperation('backup')
}

/** Marks the end of a backup export. */
export function endDatabaseBackup(): void {
  if (operationKind === 'backup') endOperation()
}

/** Marks the start of a database file swap (only one operation at a time). */
export function beginDatabaseImport(): void {
  beginOperation('import')
}

/** Marks the end of a database file swap. */
export function endDatabaseImport(): void {
  if (operationKind === 'import') endOperation()
}

/** Clears the operation flag. Intended for tests. */
export function resetDatabaseSwapLockForTests(): void {
  operationKind = null
}
