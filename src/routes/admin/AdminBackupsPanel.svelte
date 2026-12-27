<script lang="ts">
import { refreshAll } from '$app/navigation'
import { AlertTriangle, Download, FileText, Upload } from 'lucide-svelte'
import { formatDateTime } from '$lib/format.js'
import ConfirmDialog from '$lib/components/ConfirmDialog.svelte'
import UiCheckbox from '$lib/components/UiCheckbox.svelte'

let {
  wikiName,
  appVersion,
  uploadCount,
  uploadsTotalBytes = 0,
  pageCount
}: {
  wikiName: string
  appVersion: string
  uploadCount: number
  uploadsTotalBytes?: number
  pageCount: number
} = $props()

let includeUploadsInBackup = $state(false)

const LARGE_UPLOADS_BYTES = 50 * 1024 * 1024
const uploadsSizeLabel = $derived.by(() => {
  if (uploadsTotalBytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(uploadsTotalBytes / 1024))} KB`
  }
  return `${(uploadsTotalBytes / (1024 * 1024)).toFixed(1)} MB`
})
const warnLargeUploads = $derived(
  includeUploadsInBackup && uploadsTotalBytes >= LARGE_UPLOADS_BYTES
)
let includeMarkdownInBackup = $state(false)
let restoreUploadsOnImport = $state(false)
let acknowledgedOverwrite = $state(false)
let selectedFile = $state<File | null>(null)
let confirmModalOpen = $state(false)
let confirmPhrase = $state('')
let importLoading = $state(false)
let importError = $state('')
let dialogError = $state('')

const CONFIRM_PHRASE = 'I understand'
const isConfirmPhraseValid = $derived(
  confirmPhrase.trim().toLowerCase() === CONFIRM_PHRASE.toLowerCase()
)
let importSuccess = $state<{
  wikiName: string
  wikiVersion: string
  createdAt: string
  includesUploads: boolean
  includesMarkdown: boolean
} | null>(null)
let importWarnings = $state<string[]>([])
let importInput = $state<HTMLInputElement | null>(null)

const backupDownloadUrl = $derived.by(() => {
  const params = new URLSearchParams()
  if (includeUploadsInBackup) params.set('includeUploads', '1')
  if (includeMarkdownInBackup) params.set('includeMarkdown', '1')
  const query = params.toString()
  return query ? `/api/admin/backup?${query}` : '/api/admin/backup'
})

function handleFileChange(event: Event) {
  const input = event.currentTarget as HTMLInputElement
  selectedFile = input.files?.[0] ?? null
  importError = ''
}

function openConfirmDialog() {
  importError = ''
  dialogError = ''
  importSuccess = null
  importWarnings = []
  const file = selectedFile ?? importInput?.files?.[0] ?? null
  if (!file) {
    importError = 'Choose a backup zip file first'
    return
  }
  if (!acknowledgedOverwrite) {
    importError = 'Confirm that you understand importing will replace the current database'
    return
  }
  selectedFile = file
  confirmPhrase = ''
  confirmModalOpen = true
}

function closeConfirmDialog() {
  if (importLoading) return
  confirmModalOpen = false
  confirmPhrase = ''
  dialogError = ''
}

async function submitImport() {
  dialogError = ''
  importError = ''
  importSuccess = null
  importWarnings = []
  const file = selectedFile ?? importInput?.files?.[0] ?? null
  if (!file) {
    dialogError = 'Choose a backup zip file first'
    return
  }
  if (!acknowledgedOverwrite || !isConfirmPhraseValid) {
    dialogError = `Type “${CONFIRM_PHRASE}” to confirm replacing the database`
    return
  }

  importLoading = true
  try {
    const body = new FormData()
    body.set('backup', file)
    body.set('overwriteDatabase', 'on')
    if (restoreUploadsOnImport) body.set('restoreUploads', 'on')
    const res = await fetch('/api/admin/backup', { method: 'POST', body })
    const contentType = res.headers.get('content-type') ?? ''
    const payload = contentType.includes('application/json')
      ? await res.json().catch(() => ({}))
      : { message: await res.text().catch(() => '') }
    if (!res.ok) {
      const raw = payload.error ?? payload.message ?? 'Import failed'
      dialogError =
        res.status === 413 ||
        (typeof raw === 'string' &&
          (raw.includes('BODY_SIZE_LIMIT') || raw.includes('Content-length')))
          ? 'Backup file is too large for the server upload limit. Increase BODY_SIZE_LIMIT (default 512M in Docker) and restart the container.'
          : typeof raw === 'string'
            ? raw
            : 'Import failed'
      return
    }
    importSuccess = payload.manifest
    importWarnings = Array.isArray(payload.warnings) ? payload.warnings : []
    acknowledgedOverwrite = false
    selectedFile = null
    confirmModalOpen = false
    confirmPhrase = ''
    if (importInput) importInput.value = ''
    await refreshAll()
  } catch {
    dialogError = 'Network error while uploading backup'
  } finally {
    importLoading = false
  }
}
</script>

<div class="grid gap-6 lg:grid-cols-2">
  <section class="rounded-xl border border-base-200 p-5">
    <div class="flex items-start gap-3 mb-4">
      <div class="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
        <Download size={16} class="text-primary" />
      </div>
      <div>
        <h2 class="font-semibold text-base-content">Download backup</h2>
        <p class="text-sm text-base-content/60 mt-1">
          Creates a zip with <code class="text-xs bg-base-200 px-1 py-0.5 rounded">wiki.db</code>,
          <code class="text-xs bg-base-200 px-1 py-0.5 rounded">manifest.txt</code>, and optional
          uploads or raw markdown exports.
        </p>
      </div>
    </div>
    <dl class="text-sm grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 mb-5">
      <dt class="text-base-content/50">Wiki</dt>
      <dd class="font-medium">{wikiName}</dd>
      <dt class="text-base-content/50">App version</dt>
      <dd class="font-medium">{appVersion}</dd>
    </dl>
    <div class="space-y-3 mb-5">
      <label class="flex items-start gap-2.5 text-sm cursor-pointer">
        <UiCheckbox bind:checked={includeUploadsInBackup} />
        <span class="text-base-content/70">
          Include uploaded files ({uploadCount} on disk{uploadCount > 0
            ? `, ${uploadsSizeLabel}`
            : ''})
        </span>
      </label>
      {#if warnLargeUploads}
        <p class="text-xs text-warning rounded-lg border border-warning/30 bg-warning/10 px-3 py-2">
          Uploads are large ({uploadsSizeLabel}). Export loads them into memory and may briefly make
          the wiki unavailable — prefer exporting without uploads if you only need the database.
        </p>
      {/if}
      <label class="flex items-start gap-2.5 text-sm cursor-pointer">
        <UiCheckbox bind:checked={includeMarkdownInBackup} />
        <span class="text-base-content/70">
          <span class="inline-flex items-center gap-1.5">
            <FileText size={13} class="text-base-content/45" />
            Include markdown folder ({pageCount} pages)
          </span>
          <span class="block text-xs text-base-content/45 mt-0.5">
            Exports raw page content under <code class="font-mono bg-base-200 px-1 rounded">
              markdown/
            </code> with YAML frontmatter.
          </span>
        </span>
      </label>
    </div>
    <a
      href={backupDownloadUrl}
      class="inline-flex items-center gap-2 h-9 px-4 rounded-lg text-sm font-medium
             bg-primary text-primary-content hover:bg-primary/90 transition-colors"
    >
      <Download size={14} />
      Download backup
    </a>
  </section>

  <section class="rounded-xl border border-base-200 p-5">
    <div class="flex items-start gap-3 mb-4">
      <div class="w-9 h-9 rounded-lg bg-warning/10 flex items-center justify-center shrink-0">
        <Upload size={16} class="text-warning" />
      </div>
      <div>
        <h2 class="font-semibold text-base-content">Import backup</h2>
        <p class="text-sm text-base-content/60 mt-1">
          Restores your wiki from a backup zip, replacing the live database. Uploaded files can be
          merged optionally.
        </p>
      </div>
    </div>

    {#if importSuccess}
      <div
        class="rounded-lg border border-success/35 bg-success/10 px-3.5 py-2.5 mb-4 text-sm text-base-content"
      >
        <p>
          Backup imported from <strong>{importSuccess.wikiName}</strong> (app {importSuccess.wikiVersion}).
        </p>
        <p class="text-xs mt-1 opacity-80">
          Created {formatDateTime(importSuccess.createdAt)}
          {#if importSuccess.includesUploads}
            · backup included uploads
          {/if}
          {#if importSuccess.includesMarkdown}
            · backup included markdown export
          {/if}
        </p>
      </div>
    {/if}

    {#if importWarnings.length > 0}
      <div
        class="rounded-lg border border-warning/35 bg-warning/10 px-3.5 py-2.5 mb-4 text-sm text-base-content"
      >
        {#each importWarnings as warning}
          <p>{warning}</p>
        {/each}
      </div>
    {/if}

    {#if importError}
      <p class="text-error text-sm mb-4" role="alert">{importError}</p>
    {/if}

    <div class="space-y-4">
      <label class="flex flex-col gap-1.5 text-sm">
        <span class="font-medium text-base-content/70">Backup zip</span>
        <input
          bind:this={importInput}
          onchange={handleFileChange}
          type="file"
          accept=".zip,application/zip"
          class="block w-full max-w-md rounded-lg border border-base-300 bg-base-100 text-sm text-base-content
                 file:mr-3 file:h-9 file:border-0 file:border-r file:border-base-300 file:bg-base-200
                 file:px-3 file:text-xs file:font-medium file:text-base-content file:cursor-pointer
                 hover:file:bg-base-300/70 focus:outline-none focus:ring-2 focus:ring-primary/20
                 focus:border-primary transition-colors"
        />
      </label>
      <label class="flex items-start gap-2.5 text-sm cursor-pointer">
        <UiCheckbox bind:checked={restoreUploadsOnImport} />
        <span class="text-base-content/70">
          <span>Restore uploaded files from backup</span>
          <span class="block text-xs text-base-content/45 mt-0.5">
            Overwrites matching files; keeps uploads not in the zip.
          </span>
        </span>
      </label>
      <div class="rounded-lg border border-warning/35 bg-warning/10 p-3.5 space-y-2.5">
        <div class="flex items-start gap-2.5 text-xs text-base-content/80 leading-relaxed">
          <AlertTriangle size={15} class="text-warning shrink-0 mt-0.5" />
          <p>
            Importing replaces the entire live <code
              class="font-mono bg-base-100/70 px-1 py-0.5 rounded"
            >
              wiki.db
            </code>, permanently overwriting all current pages, users, revisions, and settings.
          </p>
        </div>
        <label
          class="flex items-start gap-2.5 text-sm cursor-pointer border-t border-warning/20 pt-2.5"
        >
          <UiCheckbox bind:checked={acknowledgedOverwrite} variant="warning" />
          <span class="font-medium text-base-content">
            I understand this will permanently replace the current database
          </span>
        </label>
      </div>
      <button
        type="button"
        onclick={openConfirmDialog}
        disabled={importLoading || !selectedFile || !acknowledgedOverwrite}
        class="inline-flex items-center gap-2 h-9 px-4 rounded-lg text-sm font-medium
               bg-error text-error-content hover:bg-error/90 transition-colors disabled:opacity-45"
      >
        <Upload size={14} />
        {importLoading ? 'Importing…' : 'Import backup'}
      </button>
    </div>
  </section>
</div>

<ConfirmDialog
  open={confirmModalOpen}
  title="Have you made a backup first?"
  titleId="confirm-backup-import-title"
  maxWidthClass="max-w-md"
  error={dialogError}
  loading={importLoading}
  onClose={closeConfirmDialog}
>
  <div class="space-y-3">
    <p>
      Restoring <strong class="text-base-content break-all">{selectedFile?.name}</strong> will
      permanently wipe and replace the current wiki database.{#if restoreUploadsOnImport}
        Matching uploaded files will also be overwritten.{/if}
    </p>
    <div
      class="flex items-center justify-between gap-2 rounded-lg border border-base-300 bg-base-200/60 px-3 py-2 text-xs"
    >
      <span class="text-base-content/75">Need a safety copy first?</span>
      <a
        href="/api/admin/backup"
        class="inline-flex items-center gap-1 font-medium text-primary hover:underline shrink-0"
      >
        <Download size={12} />
        Download backup
      </a>
    </div>
    <label class="block space-y-1.5 pt-1">
      <span class="block text-xs font-medium text-base-content/75">
        Type <code class="font-mono bg-base-200 px-1.5 py-0.5 rounded text-base-content">
          {CONFIRM_PHRASE}
        </code> to confirm
      </span>
      <input
        type="text"
        bind:value={confirmPhrase}
        placeholder={CONFIRM_PHRASE}
        autocomplete="off"
        spellcheck="false"
        disabled={importLoading}
        onkeydown={(event) => {
          if (event.key === 'Enter' && isConfirmPhraseValid && !importLoading) {
            event.preventDefault()
            void submitImport()
          }
        }}
        class="w-full h-9 px-3 rounded-lg border border-base-300 bg-base-100 text-sm text-base-content
               focus:outline-none focus:ring-2 focus:ring-error/25 focus:border-error
               placeholder:text-base-content/35 disabled:opacity-50"
      />
    </label>
  </div>

  {#snippet actions()}
    <button
      type="button"
      onclick={submitImport}
      disabled={importLoading || !isConfirmPhraseValid}
      class="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-sm font-medium
             bg-error text-error-content hover:bg-error/90 transition-colors disabled:opacity-45"
    >
      {importLoading ? 'Importing…' : 'Replace database'}
    </button>
  {/snippet}
</ConfirmDialog>
