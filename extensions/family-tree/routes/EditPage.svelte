<script lang="ts">
import { beforeNavigate } from '$app/navigation'
import { onMount, untrack } from 'svelte'
import EditConflictBanner from '$lib/components/EditConflictBanner.svelte'
import UiTooltip from '$lib/components/UiTooltip.svelte'
import { platformStore } from '$lib/stores/platform.svelte.js'
import FamilyTreeCanvas from '../components/FamilyTreeCanvas.svelte'
import FamilyTreeEditor from '../components/FamilyTreeEditor.svelte'
import type { FamilyTreeData } from '../lib/types.js'
import type { FamilyTreeRecord } from '../db.js'
import type { EditPageData } from './types.js'
import { ArrowLeft, Save } from 'lucide-svelte'

const SIDEBAR_WIDTH_KEY = 'wiki-family-tree-sidebar-width'
const SIDEBAR_MIN = 260
const SIDEBAR_MAX = 480
const SIDEBAR_DEFAULT = 320

let { data }: { data: EditPageData } = $props()

let title = $state('')
let treeData = $state<FamilyTreeData>({ rootId: '', people: {} })
let treeUpdatedAt = $state('')
let conflictUpdatedAt = $state<string | null>(null)
let selectedId = $state<string | null>(null)
let saving = $state(false)
let dirty = $state(false)
let saveError = $state('')
let sidebarWidth = $state(SIDEBAR_DEFAULT)
let resizing = $state(false)
let workspaceEl = $state<HTMLDivElement | null>(null)
let resizeMoveHandler: ((event: PointerEvent) => void) | null = null
let resizeUpHandler: (() => void) | null = null
let loadedSlug = $state<string | null>(null)
let lastAppliedServerKey = ''

function cleanupResizeListeners() {
  if (resizeMoveHandler) {
    window.removeEventListener('pointermove', resizeMoveHandler)
    resizeMoveHandler = null
  }
  if (resizeUpHandler) {
    window.removeEventListener('pointerup', resizeUpHandler)
    resizeUpHandler = null
  }
  resizing = false
}

onMount(() => {
  try {
    const stored = localStorage.getItem(SIDEBAR_WIDTH_KEY)
    const parsed = stored ? Number(stored) : NaN
    if (Number.isFinite(parsed)) sidebarWidth = clampSidebarWidth(parsed)
  } catch {
    // localStorage may be unavailable
  }
  const onKeydown = (event: KeyboardEvent) => {
    if (!(event.metaKey || event.ctrlKey) || event.altKey) return
    if (event.key.toLowerCase() !== 's') return
    event.preventDefault()
    if (data.canEdit && dirty && !saving && !conflictUpdatedAt) {
      void saveTree()
    }
  }
  window.addEventListener('keydown', onKeydown)
  return () => {
    window.removeEventListener('keydown', onKeydown)
    cleanupResizeListeners()
  }
})

function startSidebarResize(event: PointerEvent) {
  event.preventDefault()
  cleanupResizeListeners()
  resizing = true
  const startX = event.clientX
  const startWidth = sidebarWidth

  resizeMoveHandler = (moveEvent: PointerEvent) => {
    sidebarWidth = clampSidebarWidth(startWidth + (startX - moveEvent.clientX))
  }
  resizeUpHandler = () => {
    try {
      localStorage.setItem(SIDEBAR_WIDTH_KEY, String(sidebarWidth))
    } catch {
      // ignore quota / private mode
    }
    cleanupResizeListeners()
  }

  window.addEventListener('pointermove', resizeMoveHandler)
  window.addEventListener('pointerup', resizeUpHandler)
}

function clampSidebarWidth(width: number): number {
  const workspaceWidth = workspaceEl?.clientWidth ?? 0
  const max =
    workspaceWidth > 0 ? Math.min(SIDEBAR_MAX, Math.round(workspaceWidth * 0.55)) : SIDEBAR_MAX
  return Math.min(max, Math.max(SIDEBAR_MIN, Math.round(width)))
}

function applyTree(tree: FamilyTreeRecord) {
  title = tree.title
  treeData = structuredClone(tree.data)
  treeUpdatedAt = tree.updated_at
  conflictUpdatedAt = null
  selectedId = tree.data.rootId
  dirty = false
  saveError = ''
  loadedSlug = tree.slug
}

$effect.pre(() => {
  const tree = data.tree
  const serverKey = `${tree.slug}:${tree.updated_at}`
  if (serverKey === lastAppliedServerKey) return
  if (untrack(() => loadedSlug === tree.slug && dirty)) return
  lastAppliedServerKey = serverKey
  applyTree(tree)
})

function markDirty(next: FamilyTreeData) {
  treeData = next
  dirty = true
  saveError = ''
  conflictUpdatedAt = null
}

async function saveTree(forceUpdatedAt?: string) {
  saving = true
  saveError = ''
  try {
    const response = await fetch(`/api/family-tree/${data.tree.slug}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        data: treeData,
        expectedUpdatedAt: forceUpdatedAt ?? treeUpdatedAt
      })
    })
    const payload = await response.json().catch(() => null)
    if (!response.ok) {
      if (response.status === 409 && payload?.expectedUpdatedAt) {
        conflictUpdatedAt = String(payload.expectedUpdatedAt)
      }
      throw new Error(payload?.error ?? payload?.message ?? 'Save failed')
    }
    treeUpdatedAt = payload.updated_at
    conflictUpdatedAt = null
    dirty = false
  } catch (err) {
    saveError = err instanceof Error ? err.message : 'Save failed'
  } finally {
    saving = false
  }
}

async function discardConflictAndReload() {
  if (!confirm('Discard your unsaved changes and load the latest version?')) return
  saving = true
  saveError = ''
  try {
    const response = await fetch(`/api/family-tree/${data.tree.slug}`)
    if (!response.ok) throw new Error('Could not reload tree')
    applyTree((await response.json()) as FamilyTreeRecord)
  } catch (err) {
    saveError = err instanceof Error ? err.message : 'Reload failed'
  } finally {
    saving = false
  }
}

function overwriteWithMyChanges() {
  if (!conflictUpdatedAt) return
  const stamp = conflictUpdatedAt
  conflictUpdatedAt = null
  void saveTree(stamp)
}

beforeNavigate(({ cancel, shallow, type, from, to }) => {
  if (!data.canEdit || saving || shallow || type === 'leave') return
  if (to && from && to.url.pathname === from.url.pathname && to.url.search === from.url.search) {
    return
  }
  if (dirty && !confirm('You have unsaved changes. Leave anyway?')) cancel()
})

$effect(() => {
  if (!dirty || !data.canEdit) return
  const handler = (event: BeforeUnloadEvent) => event.preventDefault()
  window.addEventListener('beforeunload', handler)
  return () => window.removeEventListener('beforeunload', handler)
})
</script>

<svelte:head>
  <title>{title} — Family tree</title>
</svelte:head>

<div class="ft-page">
  <header class="ft-toolbar">
    <a
      href="/family-tree"
      class="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-sm font-medium
             text-base-content/70 hover:bg-base-200 hover:text-base-content transition-colors"
    >
      <ArrowLeft size={14} />
      All trees
    </a>

    {#if data.canEdit}
      <input
        type="text"
        bind:value={title}
        oninput={() => (dirty = true)}
        class="ft-toolbar__title"
        aria-label="Tree title"
      />
      <UiTooltip label="Save tree" shortcut={platformStore.shortcut('S')}>
        {#snippet children({ props })}
          <button
            {...props}
            type="button"
            class="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg text-sm font-medium
                   bg-primary text-primary-content hover:bg-primary/90 transition-colors shadow-sm
                   disabled:opacity-50 disabled:pointer-events-none"
            disabled={!dirty || saving || !!conflictUpdatedAt}
            onclick={() => saveTree()}
          >
            <Save size={14} />
            {saving ? 'Saving…' : 'Save'}
          </button>
        {/snippet}
      </UiTooltip>
    {:else}
      <h1 class="text-lg font-semibold truncate">{title}</h1>
    {/if}
  </header>

  {#if conflictUpdatedAt}
    <div class="ft-conflict">
      <EditConflictBanner
        {saving}
        noun="tree"
        onReload={discardConflictAndReload}
        onOverwrite={overwriteWithMyChanges}
      />
    </div>
  {:else if saveError}
    <p class="ft-save-error" role="alert">{saveError}</p>
  {/if}

  <div class={['ft-workspace', resizing && 'ft-workspace--resizing']} bind:this={workspaceEl}>
    <div class="ft-workspace__canvas">
      <FamilyTreeCanvas
        data={treeData}
        existingPageSlugs={data.existingPageSlugs}
        fitOnLoad
        canEdit={data.canEdit}
        {selectedId}
        onselect={(id) => (selectedId = id)}
      />
    </div>

    {#if data.canEdit && selectedId}
      <div
        class={['ft-splitter', resizing && 'ft-splitter--active']}
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize sidebar"
        aria-valuemin={SIDEBAR_MIN}
        aria-valuemax={SIDEBAR_MAX}
        aria-valuenow={sidebarWidth}
        onpointerdown={startSidebarResize}
      ></div>

      <div class="ft-editor-panel" style:width="{sidebarWidth}px">
        <FamilyTreeEditor
          data={treeData}
          personId={selectedId}
          onchange={(next) => {
            markDirty(next)
            if (!selectedId || !next.people[selectedId]) selectedId = next.rootId
          }}
        />
      </div>
    {/if}
  </div>
</div>
