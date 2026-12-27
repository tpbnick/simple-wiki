<script lang="ts">
import { Select } from 'bits-ui'
import { Check, ChevronDown, Eye, EyeOff } from 'lucide-svelte'
import UiTooltip from '$lib/components/UiTooltip.svelte'

const NAMESPACES = [
  { value: 'article', label: 'Article' },
  { value: 'template', label: 'Template' },
  { value: 'help', label: 'Help' }
] as const

let {
  title = $bindable(),
  namespace = $bindable(),
  showPreview,
  onTogglePreview
}: {
  title: string
  namespace: string
  showPreview: boolean
  onTogglePreview: () => void
} = $props()

const selectedNamespace = $derived(
  NAMESPACES.find((item) => item.value === namespace) ?? NAMESPACES[0]
)
</script>

<div class="flex items-center gap-3 px-4 py-2 border-b border-base-300 bg-base-100 shrink-0">
  <div class="flex-1 flex items-center gap-3 min-w-0">
    <label class="sr-only" for="page-title">Page title</label>
    <input
      id="page-title"
      type="text"
      bind:value={title}
      placeholder="Page title"
      class="text-lg font-semibold flex-1 min-w-0 bg-transparent border-0 border-b-2
             border-base-300 focus:border-primary focus:outline-none px-0 pb-0.5 transition-colors"
    />
    <Select.Root
      type="single"
      value={namespace}
      items={[...NAMESPACES]}
      onValueChange={(next) => {
        if (next) namespace = next
      }}
    >
      <Select.Trigger
        id="page-namespace"
        aria-label="Namespace"
        class="inline-flex h-8 min-w-28 items-center justify-between gap-2 rounded-lg border border-base-300
               bg-base-200/60 px-2.5 text-xs font-medium text-base-content transition-colors
               hover:border-base-content/25 focus:border-primary focus:outline-none focus:ring-2
               focus:ring-primary/20"
      >
        <span>{selectedNamespace.label}</span>
        <ChevronDown size={13} class="opacity-60 shrink-0" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          align="end"
          sideOffset={4}
          class="z-[90] min-w-[var(--bits-select-anchor-width)] rounded-xl border border-base-300
                 bg-base-100 p-1 shadow-xl focus:outline-none"
        >
          <Select.Viewport class="space-y-0.5">
            {#each NAMESPACES as item (item.value)}
              <Select.Item
                value={item.value}
                label={item.label}
                class="flex cursor-pointer select-none items-center justify-between gap-2 rounded-lg
                       px-2.5 py-1.5 text-xs text-base-content/80 outline-none
                       data-[highlighted]:bg-base-200 data-[highlighted]:text-base-content
                       data-[selected]:bg-primary/10 data-[selected]:text-primary data-[selected]:font-medium"
              >
                {#snippet children({ selected })}
                  <span>{item.label}</span>
                  {#if selected}
                    <Check size={12} class="shrink-0 text-primary" />
                  {/if}
                {/snippet}
              </Select.Item>
            {/each}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  </div>
  <UiTooltip label={showPreview ? 'Hide live preview' : 'Show live preview'}>
    {#snippet children({ props })}
      <button
        {...props}
        type="button"
        onclick={onTogglePreview}
        class="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-base-content/80
               hover:bg-base-200 hover:text-base-content transition-colors
               focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        {#if showPreview}
          <EyeOff size={15} /> Hide preview
        {:else}
          <Eye size={15} /> Preview
        {/if}
      </button>
    {/snippet}
  </UiTooltip>
</div>
