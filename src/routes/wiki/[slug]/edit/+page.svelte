<script lang="ts">
import { beforeNavigate, refreshAll } from '$app/navigation'
import { onMount, untrack } from 'svelte'
import {
  findInfoboxInContent,
  replaceInfoboxInContent,
  removeInfoboxFromContent,
  createDefaultInfobox
} from '$lib/templates/infobox-editor.js'
import type { InfoboxData } from '$lib/templates/infobox-editor.js'
import {
  findAllImageBoxesInContent,
  replaceImageBoxInContent,
  removeImageBoxFromContent,
  createDefaultImageBox,
  serializeImageBox
} from '$lib/templates/imagebox-editor.js'
import type { ImageBoxData } from '$lib/templates/imagebox-editor.js'
import { renderEditorPreview, type EditorPreviewBundle } from '$lib/wiki-edit/client-preview.js'
import { createMarkdownToolbarActions } from '$lib/wiki-edit/toolbar-actions.js'
import { wrapSelection, insertAtSelection, handleTabKey } from '$lib/wiki-edit/text-editing.js'
import { insertReference } from '$lib/wiki-edit/references.js'
import { uploadFileToWiki, markdownForUpload } from '$lib/wiki-edit/upload.js'
import type { PageData, ActionData } from './$types'
import WikiEditHeader from './WikiEditHeader.svelte'
import WikiEditToolbar from './WikiEditToolbar.svelte'
import WikiEditMarkdownPane from './WikiEditMarkdownPane.svelte'
import WikiEditPreviewPane from './WikiEditPreviewPane.svelte'
import WikiEditSaveBar from './WikiEditSaveBar.svelte'

let { data, form }: { data: PageData; form: ActionData } = $props()

const editKey = $derived(
  data.isNew
    ? data.slug === 'new'
      ? `new:${data.defaultNamespace}:${data.defaultTitle}`
      : data.slug
    : `${data.page?.slug ?? ''}:${data.page?.updated_at ?? ''}`
)
const baseline = $derived({
  title: data.page?.title ?? data.defaultTitle ?? '',
  content: data.page?.content ?? '',
  namespace: data.page?.namespace ?? data.defaultNamespace ?? 'article'
})

let title = $state('')
let content = $state('')
let summary = $state('')
let namespace = $state('article')
let previewHtml = $state('')
let showPreview = $state(false)
let infoboxEditorActive = $state(false)
let showInfoboxAddMenu = $state(false)
let previewLoading = $state(false)
let previewError = $state('')

let textarea = $state<HTMLTextAreaElement | undefined>(undefined)
let fileInput = $state<HTMLInputElement | null>(null)
let uploadError = $state('')
let uploading = $state(false)
let dragOver = $state(false)
let infoboxUploading = $state(false)
let infoboxUploadingEntryIndex = $state<number | null>(null)
let imageBoxDataById = $state<Record<string, ImageBoxData>>({})
let imageBoxSyncPaused = $state(false)
let imageBoxUploading = $state(false)
let imageBoxUploadingBoxId = $state<string | null>(null)
let imageBoxUploadingItemIndex = $state<number | null>(null)
let saving = $state(false)
let allowNavigation = $state(false)
let previewEnabled = $state(false)
let expectedUpdatedAt = $state('')
/** Server revision from a 409 — kept separate so Save cannot silently overwrite. */
let conflictServerUpdatedAt = $state<string | null>(null)
let lastEditKey = $state<string | null>(null)
let previewRequestId = 0
let saveFormEl = $state<HTMLFormElement | null>(null)
let previewBundle = $state<EditorPreviewBundle>({
  existingSlugs: [],
  templatePages: {},
  extensionData: {},
  enabledExtensionIds: [],
  disabledExtensions: []
})

let infoboxData = $state<InfoboxData | null>(null)
let infoboxSyncPaused = $state(false)

onMount(() => {
  const desktop = window.matchMedia('(min-width: 768px)').matches
  const savedPreview = localStorage.getItem('wiki-preview-pane')
  showPreview = savedPreview !== null ? savedPreview === '1' : desktop
  previewEnabled = true

  return () => {
    clearTimeout(debounceTimer)
  }
})

$effect(() => {
  if (lastEditKey === editKey) return
  lastEditKey = editKey
  title = baseline.title
  content = baseline.content
  namespace = baseline.namespace
  summary = ''
  expectedUpdatedAt = data.page?.updated_at ?? ''
  conflictServerUpdatedAt = null
  previewBundle = data.previewBundle
  allowNavigation = false

  const match = findInfoboxInContent(baseline.content)
  infoboxData = match?.data ?? null
  infoboxEditorActive = match !== null
  infoboxSyncPaused = false

  imageBoxDataById = Object.fromEntries(
    findAllImageBoxesInContent(baseline.content).map((box) => [box.data.id, box.data])
  )
  imageBoxSyncPaused = false

  previewHtml = ''
  previewError = ''
  schedulePreview()
})

const isDirty = $derived(
  title !== baseline.title || content !== baseline.content || namespace !== baseline.namespace
)

const infoboxMatch = $derived(findInfoboxInContent(content))
const hasInfoboxInContent = $derived(infoboxMatch !== null)
const imageBoxMatches = $derived(findAllImageBoxesInContent(content))
const hasImageBoxEditors = $derived(imageBoxMatches.length > 0)

$effect(() => {
  if (!form?.error) return
  const payload = form as Record<string, unknown>
  if (payload.title !== undefined) title = String(payload.title)
  if (payload.content !== undefined) content = String(payload.content)
  if (payload.namespace !== undefined) namespace = String(payload.namespace)
  if (payload.summary !== undefined) summary = String(payload.summary)
  // Conflict: keep local draft and stash server timestamp separately (no silent overwrite).
  if (typeof payload.expectedUpdatedAt === 'string' && payload.expectedUpdatedAt) {
    conflictServerUpdatedAt = payload.expectedUpdatedAt
  }
  untrack(() => schedulePreview())
})

beforeNavigate(({ cancel, shallow, type, from, to }) => {
  if (allowNavigation || saving || shallow || type === 'leave') return
  if (to && from && to.url.pathname === from.url.pathname && to.url.search === from.url.search) {
    return
  }
  if (isDirty && !confirm('You have unsaved changes. Leave anyway?')) {
    cancel()
  }
})

async function discardConflictAndReload() {
  if (!confirm('Discard your unsaved changes and load the latest version?')) return
  const previousEditKey = editKey
  conflictServerUpdatedAt = null
  allowNavigation = true
  try {
    await refreshAll()
    if (editKey === previousEditKey) {
      lastEditKey = null
    }
  } finally {
    allowNavigation = false
  }
}

function overwriteWithMyChanges() {
  if (!conflictServerUpdatedAt) return
  expectedUpdatedAt = conflictServerUpdatedAt
  conflictServerUpdatedAt = null
  queueMicrotask(() => saveFormEl?.requestSubmit())
}

$effect(() => {
  if (!isDirty) return
  const handler = (event: BeforeUnloadEvent) => {
    event.preventDefault()
  }
  window.addEventListener('beforeunload', handler)
  return () => window.removeEventListener('beforeunload', handler)
})

$effect(() => {
  if (!infoboxEditorActive) return

  if (!infoboxMatch) {
    infoboxData = null
    infoboxEditorActive = false
    infoboxSyncPaused = false
    return
  }

  if (infoboxSyncPaused) return

  infoboxData = infoboxMatch.data
})

$effect(() => {
  if (imageBoxSyncPaused) return

  const next: Record<string, ImageBoxData> = {}
  for (const match of findAllImageBoxesInContent(content)) {
    next[match.data.id] = match.data
  }
  imageBoxDataById = next
})

const editorPlaceholder =
  'Start writing… use [[links]], {{Infobox|…}}, {{ImageBox|…}}, and standard Markdown'

let debounceTimer: ReturnType<typeof setTimeout>

function schedulePreview() {
  if (!previewEnabled || !showPreview) return
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(updatePreview, 300)
}

function setContent(next: string) {
  content = next
  schedulePreview()
}

async function updatePreview() {
  if (!showPreview) return
  const requestId = ++previewRequestId

  previewLoading = true
  previewError = ''
  try {
    const html = await renderEditorPreview(content, previewBundle, {
      stripInfobox: infoboxEditorActive,
      stripImageBoxes: hasImageBoxEditors
    })
    if (requestId !== previewRequestId) return
    previewHtml = html
  } catch (error) {
    if (requestId !== previewRequestId) return
    console.error(error)
    previewError = 'Preview failed'
  } finally {
    if (requestId === previewRequestId) {
      previewLoading = false
    }
  }
}

$effect(() => {
  if (previewEnabled && showPreview) schedulePreview()
})

async function uploadFile(file: File): Promise<string | null> {
  const result = await uploadFileToWiki(file)
  if ('error' in result) {
    uploadError = result.error
    return null
  }
  return result.url
}

async function handleFileUpload(files: FileList | null) {
  if (!files?.length || !textarea) return
  uploadError = ''
  uploading = true

  const snippets: string[] = []
  try {
    for (const file of Array.from(files)) {
      try {
        const url = await uploadFile(file)
        if (!url) continue
        snippets.push(markdownForUpload(file, url))
      } catch {
        uploadError = 'Upload failed — check the console'
      }
    }
    if (snippets.length > 0) {
      insertAt('\n' + snippets.join('\n') + '\n')
    }
  } finally {
    uploading = false
  }
}

async function handleInfoboxImageUpload(files: FileList | null, entryIndex: number) {
  const file = files?.[0]
  if (!file || !infoboxData) return

  const entry = infoboxData.entries[entryIndex]
  if (!entry || entry.type !== 'image') return

  infoboxUploading = true
  infoboxUploadingEntryIndex = entryIndex
  uploadError = ''

  try {
    const url = await uploadFile(file)
    if (!url || !infoboxData) return

    const entries = infoboxData.entries.map((existing, index) =>
      index === entryIndex && existing.type === 'image' ? { ...existing, image: url } : existing
    )
    updateInfobox({ ...infoboxData, entries })
  } catch {
    uploadError = 'Upload failed — check the console'
  } finally {
    infoboxUploading = false
    infoboxUploadingEntryIndex = null
  }
}

async function handleImageBoxUpload(boxId: string, itemIndex: number, files: FileList | null) {
  const file = files?.[0]
  const box = imageBoxDataById[boxId]
  if (!file || !box) return

  const item = box.images[itemIndex]
  if (!item) return

  imageBoxUploading = true
  imageBoxUploadingBoxId = boxId
  imageBoxUploadingItemIndex = itemIndex
  uploadError = ''

  try {
    const url = await uploadFile(file)
    const latestBox = imageBoxDataById[boxId]
    if (!url || !latestBox) return

    const images = latestBox.images.map((existing, index) =>
      index === itemIndex ? { ...existing, image: url } : existing
    )
    updateImageBox(boxId, { ...latestBox, images })
  } catch {
    uploadError = 'Upload failed — check the console'
  } finally {
    imageBoxUploading = false
    imageBoxUploadingBoxId = null
    imageBoxUploadingItemIndex = null
  }
}

function updateImageBox(id: string, next: ImageBoxData) {
  imageBoxSyncPaused = true
  imageBoxDataById = { ...imageBoxDataById, [id]: next }
  setContent(replaceImageBoxInContent(content, id, next))
}

function insertImageBox() {
  const box = createDefaultImageBox()
  imageBoxSyncPaused = true
  showPreview = true
  localStorage.setItem('wiki-preview-pane', '1')
  imageBoxDataById = { ...imageBoxDataById, [box.id]: box }
  insertAt(`\n${serializeImageBox(box)}\n`)
}

function removeImageBox(id: string) {
  imageBoxSyncPaused = true
  const { [id]: _removed, ...rest } = imageBoxDataById
  imageBoxDataById = rest
  setContent(removeImageBoxFromContent(content, id))
  imageBoxSyncPaused = false
}

function updateInfobox(next: InfoboxData) {
  infoboxSyncPaused = true
  infoboxData = next
  setContent(replaceInfoboxInContent(content, next))
}

function insertInfobox(variant?: string) {
  if (infoboxData) return
  infoboxSyncPaused = true
  infoboxData = createDefaultInfobox(variant)
  infoboxEditorActive = true
  showPreview = true
  localStorage.setItem('wiki-preview-pane', '1')
  setContent(replaceInfoboxInContent(content, infoboxData))
}

function removeInfobox() {
  infoboxSyncPaused = false
  infoboxData = null
  infoboxEditorActive = false
  setContent(removeInfoboxFromContent(content))
}

function patchPreviewData(patch: Record<string, unknown>) {
  previewBundle = {
    ...previewBundle,
    extensionData: { ...previewBundle.extensionData, ...patch }
  }
  schedulePreview()
}

function handleContentInput() {
  infoboxSyncPaused = false
  imageBoxSyncPaused = false
  schedulePreview()
}

function wrap(before: string, after = before, placeholder = 'text') {
  if (!textarea) return
  wrapSelection(textarea, content, setContent, before, after, placeholder)
}

function insertAt(text: string) {
  if (!textarea) return
  insertAtSelection(textarea, content, setContent, text)
}

function addReference() {
  if (!textarea) return
  insertReference(textarea, content, setContent)
}

function handleTab(e: KeyboardEvent) {
  if (!textarea) return
  handleTabKey(e, textarea, content, setContent)
}

function handleEditorKeydown(event: KeyboardEvent) {
  if (!(event.metaKey || event.ctrlKey) || event.altKey) return
  const key = event.key.toLowerCase()
  if (key === 's') {
    event.preventDefault()
    if (!saving) saveFormEl?.requestSubmit()
    return
  }
  if (document.activeElement !== textarea) return
  if (key === 'b') {
    event.preventDefault()
    wrap('**')
  } else if (key === 'i') {
    event.preventDefault()
    wrap('*')
  }
}

function togglePreview() {
  showPreview = !showPreview
  localStorage.setItem('wiki-preview-pane', showPreview ? '1' : '0')
}

const toolbarActions = createMarkdownToolbarActions({
  wrap,
  insertAt,
  insertReference: addReference
})

const cancelHref = $derived(
  data.isNew && data.slug === 'new' ? '/' : `/wiki/${encodeURIComponent(data.slug)}`
)

const saveEnhance = ({ formData }: { formData: FormData }) => {
  saving = true
  formData.set('title', title)
  formData.set('content', content)
  formData.set('namespace', namespace)
  formData.set('expectedUpdatedAt', expectedUpdatedAt)
  return async ({
    result,
    update
  }: {
    result: { type: string }
    update: (opts?: { reset?: boolean; refreshAll?: boolean; navigate?: boolean }) => Promise<void>
  }) => {
    try {
      if (result.type === 'redirect') {
        allowNavigation = true
        await update()
        return
      }
      // Keep local editor state on validation/conflict failures.
      await update({ reset: false, refreshAll: false, navigate: false })
    } finally {
      saving = false
    }
  }
}
</script>

<svelte:head>
  <title
    >{data.isNew ? data.defaultTitle || 'New page' : `Editing: ${data.page?.title}`} — Wiki</title
  >
</svelte:head>

<input
  id="wiki-edit-upload"
  name="wiki-edit-upload"
  bind:this={fileInput}
  type="file"
  class="hidden"
  multiple
  accept="image/*,application/pdf,text/plain,.csv,.zip,.json,video/*,audio/*"
  onchange={(e) => {
    const files = e.currentTarget.files
    void handleFileUpload(files)
    e.currentTarget.value = ''
  }}
/>

<svelte:window onkeydown={handleEditorKeydown} />

<div class="flex flex-col h-[calc(100vh-3.5rem)]">
  <WikiEditHeader bind:title bind:namespace {showPreview} onTogglePreview={togglePreview} />

  <WikiEditToolbar
    {toolbarActions}
    editorTools={data.editorTools}
    editorExtensionData={data.editorExtensionData}
    previewData={previewBundle.extensionData}
    {hasInfoboxInContent}
    bind:showInfoboxAddMenu
    {uploading}
    {uploadError}
    onInsertInfobox={insertInfobox}
    onInsertImageBox={insertImageBox}
    onUploadClick={() => fileInput?.click()}
    {insertAt}
    {patchPreviewData}
  />

  <div class="flex flex-1 min-h-0 flex-col md:flex-row">
    <WikiEditMarkdownPane
      bind:content
      bind:textarea
      bind:dragOver
      {showPreview}
      placeholder={editorPlaceholder}
      onInput={handleContentInput}
      onKeydown={handleTab}
      onFileDrop={handleFileUpload}
    />

    {#if showPreview}
      <WikiEditPreviewPane
        {previewLoading}
        {previewError}
        {previewHtml}
        {infoboxEditorActive}
        {infoboxData}
        {infoboxUploading}
        {infoboxUploadingEntryIndex}
        {imageBoxMatches}
        {imageBoxDataById}
        {imageBoxUploading}
        {imageBoxUploadingBoxId}
        {imageBoxUploadingItemIndex}
        existingPageSlugs={previewBundle.existingSlugs}
        onUpdateInfobox={updateInfobox}
        onRemoveInfobox={removeInfobox}
        onInfoboxUpload={handleInfoboxImageUpload}
        onUpdateImageBox={updateImageBox}
        onRemoveImageBox={removeImageBox}
        onImageBoxUpload={handleImageBoxUpload}
      />
    {/if}
  </div>

  <WikiEditSaveBar
    bind:summary
    bind:saving
    bind:formEl={saveFormEl}
    formError={form?.error}
    {conflictServerUpdatedAt}
    {cancelHref}
    isNew={data.isNew}
    onEnhance={saveEnhance}
    onDiscardConflict={discardConflictAndReload}
    onOverwriteConflict={overwriteWithMyChanges}
  />
</div>
