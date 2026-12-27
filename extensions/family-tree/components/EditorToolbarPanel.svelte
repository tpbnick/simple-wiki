<script lang="ts">
import { Popover } from 'bits-ui'
import { ChevronDown, GitBranch } from 'lucide-svelte'
import { createFamilyTree } from '../lib/create-tree-client.js'
import type { EditorToolbarPanelProps } from '$lib/extensions/editor-panels.js'
import UiTooltip from '$lib/components/UiTooltip.svelte'

let {
  tool,
  open,
  editorData,
  previewData,
  insertAt,
  onOpenChange,
  patchPreviewData
}: EditorToolbarPanelProps = $props()

let newTitle = $state('')
let creating = $state(false)
let error = $state('')
let createdTrees = $state<Array<{ slug: string; title: string }>>([])

const trees = $derived.by(() => {
  const loaded = editorData.familyTrees
  const fromServer = Array.isArray(loaded)
    ? loaded.filter(
        (tree): tree is { slug: string; title: string } =>
          typeof tree === 'object' &&
          tree !== null &&
          typeof tree.slug === 'string' &&
          typeof tree.title === 'string'
      )
    : []
  const createdSlugs = new Set(createdTrees.map((tree) => tree.slug))
  return [...createdTrees, ...fromServer.filter((tree) => !createdSlugs.has(tree.slug))]
})

function closeMenu() {
  error = ''
  onOpenChange(false)
}

function insertEmbed(slug: string) {
  insertAt(`\n{{FamilyTree|family=${slug}}}\n`)
  closeMenu()
}

async function createAndInsert() {
  const trimmed = newTitle.trim()
  if (!trimmed) return

  creating = true
  error = ''

  try {
    const payload = await createFamilyTree(trimmed)
    newTitle = ''
    createdTrees = [{ slug: payload.slug, title: payload.title }, ...createdTrees]
    const existing =
      previewData.familyTrees && typeof previewData.familyTrees === 'object'
        ? previewData.familyTrees
        : {}
    patchPreviewData({
      familyTrees: {
        ...existing,
        [payload.slug]: { title: payload.title, data: payload.data }
      }
    })
    insertEmbed(payload.slug)
  } catch (err) {
    error = err instanceof Error ? err.message : 'Could not create family tree'
  } finally {
    creating = false
  }
}
</script>

<Popover.Root
  {open}
  onOpenChange={(next) => {
    if (!next) error = ''
    onOpenChange(next)
  }}
>
  <UiTooltip label={tool.description ?? tool.label} disabled={open}>
    {#snippet children({ props: tooltipProps })}
      <Popover.Trigger
        {...tooltipProps}
        aria-label={tool.label}
        class="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-base-content/80
               hover:bg-base-300/75 hover:text-base-content active:bg-base-300 transition-colors
               focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <GitBranch size={16} />
        <span class="hidden sm:inline">{tool.label}</span>
        <ChevronDown size={13} class="opacity-60 transition-transform {open ? 'rotate-180' : ''}" />
      </Popover.Trigger>
    {/snippet}
  </UiTooltip>

  <Popover.Portal>
    <Popover.Content
      align="start"
      sideOffset={4}
      collisionPadding={12}
      class="z-[90] w-60 rounded-xl border border-base-300 bg-base-100 p-1.5 shadow-xl focus:outline-none"
    >
      {#if trees.length > 0}
        <p
          class="px-2.5 pt-1 pb-1 text-[0.65rem] font-bold uppercase tracking-wider text-base-content/40"
        >
          Insert existing
        </p>
        <div class="max-h-40 overflow-y-auto space-y-0.5">
          {#each trees as tree (tree.slug)}
            <button
              type="button"
              onmousedown={(e) => e.preventDefault()}
              onclick={() => insertEmbed(tree.slug)}
              class="flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-xs text-base-content/80
                     hover:bg-base-200 hover:text-base-content transition-colors"
            >
              <span class="truncate">{tree.title}</span>
            </button>
          {/each}
        </div>
        <div class="border-t border-base-200 my-1.5"></div>
      {/if}
      <p
        class="px-2.5 pt-0.5 pb-1 text-[0.65rem] font-bold uppercase tracking-wider text-base-content/40"
      >
        Create new
      </p>
      <form
        class="flex flex-col gap-2 px-1.5 pb-1.5"
        onsubmit={(event) => {
          event.preventDefault()
          void createAndInsert()
        }}
      >
        <label class="sr-only" for="family-tree-new-title">New family tree name</label>
        <input
          id="family-tree-new-title"
          name="family-tree-new-title"
          type="text"
          bind:value={newTitle}
          placeholder="Tree name"
          class="h-8 px-2.5 rounded-lg border border-base-300 bg-base-200/60 text-xs text-base-content
                 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 w-full"
        />
        <button
          type="submit"
          class="h-7 rounded-lg bg-primary text-primary-content text-xs font-medium
                 hover:bg-primary/90 transition-colors disabled:opacity-50 w-full"
          disabled={creating || !newTitle.trim()}
        >
          {creating ? 'Creating…' : 'Create & insert'}
        </button>
      </form>
      {#if error}
        <p class="px-2.5 pb-1.5 text-xs text-error">{error}</p>
      {/if}
      <div class="border-t border-base-200 pt-1 mt-0.5">
        <a
          href="/family-tree"
          class="block rounded-lg px-2.5 py-1.5 text-xs text-base-content/60
                 hover:text-base-content hover:bg-base-200 transition-colors"
          onclick={closeMenu}
        >
          Manage all trees →
        </a>
      </div>
    </Popover.Content>
  </Popover.Portal>
</Popover.Root>
