<script lang="ts">
import { DropdownMenu } from 'bits-ui'
import { ChevronDown, Images, LayoutList, Loader2, Upload } from 'lucide-svelte'
import type { Component } from 'svelte'
import type { ToolbarAction } from '$lib/wiki-edit/toolbar-actions.js'
import type { EditorToolbarItem } from '$lib/extensions/types.js'
import type { EditorToolbarPanelProps } from '$lib/extensions/editor-panels.js'
import { extensionIdFromGlobPath } from '$lib/extensions/client-id.js'
import { platformStore } from '$lib/stores/platform.svelte.js'
import UiTooltip from '$lib/components/UiTooltip.svelte'

const panelModules = import.meta.glob<{ default: Component<EditorToolbarPanelProps> }>(
  '../../../../../extensions/*/components/EditorToolbarPanel.svelte',
  { eager: true }
)

const editorToolbarPanels: Record<string, Component<EditorToolbarPanelProps>> = Object.fromEntries(
  Object.entries(panelModules).flatMap(([path, module]) => {
    const id = extensionIdFromGlobPath(path)
    return id ? [[id, module.default]] : []
  })
)

const iconBtnClass =
  'h-8 w-8 inline-flex items-center justify-center rounded-lg text-base-content/75 ' +
  'hover:bg-base-300/75 hover:text-base-content active:bg-base-300 transition-colors ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40'

const labelBtnClass =
  'h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-base-content/80 ' +
  'hover:bg-base-300/75 hover:text-base-content active:bg-base-300 transition-colors ' +
  'disabled:opacity-40 disabled:pointer-events-none ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40'

let {
  toolbarActions,
  editorTools,
  editorExtensionData,
  previewData,
  hasInfoboxInContent,
  showInfoboxAddMenu = $bindable(),
  uploading,
  uploadError,
  onInsertInfobox,
  onInsertImageBox,
  onUploadClick,
  insertAt,
  patchPreviewData
}: {
  toolbarActions: ToolbarAction[]
  editorTools: EditorToolbarItem[]
  editorExtensionData: Record<string, unknown>
  previewData: Record<string, unknown>
  hasInfoboxInContent: boolean
  showInfoboxAddMenu: boolean
  uploading: boolean
  uploadError: string
  onInsertInfobox: (variant?: string) => void
  onInsertImageBox: () => void
  onUploadClick: () => void
  insertAt: (text: string) => void
  patchPreviewData: (patch: Record<string, unknown>) => void
} = $props()

let openExtensionMenu = $state<string | null>(null)
</script>

<div
  class="flex items-center gap-1 px-3 py-1.5 border-b border-base-300 bg-base-200 shrink-0 flex-wrap"
>
  {#each toolbarActions as { icon: Icon, label, shortcutKey, action }}
    <UiTooltip {label} shortcut={shortcutKey ? platformStore.shortcut(shortcutKey) : undefined}>
      {#snippet children({ props })}
        <button {...props} type="button" onclick={action} aria-label={label} class={iconBtnClass}>
          <Icon size={17} />
        </button>
      {/snippet}
    </UiTooltip>
  {/each}

  <div class="h-4 w-px bg-base-300 mx-1.5 shrink-0" aria-hidden="true"></div>

  <DropdownMenu.Root
    open={showInfoboxAddMenu && !hasInfoboxInContent}
    onOpenChange={(next) => {
      showInfoboxAddMenu = next
      if (next) openExtensionMenu = null
    }}
  >
    <UiTooltip
      label={hasInfoboxInContent ? 'Page already has an infobox' : 'Add infobox'}
      disabled={showInfoboxAddMenu}
    >
      {#snippet children({ props: tooltipProps })}
        <DropdownMenu.Trigger
          {...tooltipProps}
          aria-label="Add infobox"
          disabled={hasInfoboxInContent}
          class={labelBtnClass}
        >
          <LayoutList size={16} />
          <span class="hidden sm:inline">Infobox</span>
          <ChevronDown
            size={13}
            class="opacity-60 transition-transform {showInfoboxAddMenu ? 'rotate-180' : ''}"
          />
        </DropdownMenu.Trigger>
      {/snippet}
    </UiTooltip>

    <DropdownMenu.Portal>
      <DropdownMenu.Content
        align="start"
        sideOffset={4}
        class="z-[90] min-w-44 rounded-xl border border-base-300 bg-base-100 p-1 shadow-xl focus:outline-none"
      >
        <DropdownMenu.Item
          onSelect={() => onInsertInfobox()}
          class="flex w-full cursor-pointer select-none items-center rounded-lg px-2.5 py-1.5 text-xs
                 text-base-content/80 outline-none data-[highlighted]:bg-base-200 data-[highlighted]:text-base-content"
        >
          Basic infobox
        </DropdownMenu.Item>
        <DropdownMenu.Item
          onSelect={() => onInsertInfobox('Person')}
          class="flex w-full cursor-pointer select-none items-center rounded-lg px-2.5 py-1.5 text-xs
                 text-base-content/80 outline-none data-[highlighted]:bg-base-200 data-[highlighted]:text-base-content"
        >
          Person infobox
        </DropdownMenu.Item>
        <DropdownMenu.Item
          onSelect={() => onInsertInfobox('Country')}
          class="flex w-full cursor-pointer select-none items-center rounded-lg px-2.5 py-1.5 text-xs
                 text-base-content/80 outline-none data-[highlighted]:bg-base-200 data-[highlighted]:text-base-content"
        >
          Country infobox
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  </DropdownMenu.Root>

  <UiTooltip label="Add image box">
    {#snippet children({ props })}
      <button
        {...props}
        type="button"
        aria-label="Add image box"
        class={labelBtnClass}
        onclick={onInsertImageBox}
      >
        <Images size={16} />
        <span class="hidden sm:inline">Image box</span>
      </button>
    {/snippet}
  </UiTooltip>

  {#each editorTools as tool}
    {const Panel = $derived(editorToolbarPanels[tool.extensionId ?? tool.id])}
    {#if Panel}
      <Panel
        {tool}
        open={openExtensionMenu === tool.id}
        editorData={editorExtensionData}
        {previewData}
        {insertAt}
        onOpenChange={(next) => {
          openExtensionMenu = next ? tool.id : null
          if (next) showInfoboxAddMenu = false
        }}
        {patchPreviewData}
      />
    {/if}
  {/each}

  <UiTooltip label="Upload file or image">
    {#snippet children({ props })}
      <button
        {...props}
        type="button"
        onclick={onUploadClick}
        aria-label="Upload file or image"
        class={labelBtnClass}
        disabled={uploading}
      >
        {#if uploading}
          <Loader2 size={16} class="animate-spin" />
        {:else}
          <Upload size={16} />
        {/if}
        <span class="hidden sm:inline">Upload</span>
      </button>
    {/snippet}
  </UiTooltip>

  {#if uploadError}
    <span class="text-error text-xs ml-1">{uploadError}</span>
  {/if}

  <span class="text-xs text-base-content/40 ml-auto hidden md:inline">
    Markdown + [[wiki links]] + references
  </span>
</div>
