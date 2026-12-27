<script lang="ts">
import { Tooltip } from 'bits-ui'
import type { Snippet } from 'svelte'
import { platformStore } from '$lib/stores/platform.svelte.js'

let {
  label,
  shortcut,
  side = 'bottom',
  align = 'center',
  disabled = false,
  children
}: {
  label: string
  shortcut?: string
  side?: 'top' | 'right' | 'bottom' | 'left'
  align?: 'start' | 'center' | 'end'
  disabled?: boolean
  children: Snippet<[{ props: Record<string, unknown> }]>
} = $props()
</script>

<Tooltip.Root {disabled}>
  <Tooltip.Trigger>
    {#snippet child({ props })}
      {@render children({ props })}
    {/snippet}
  </Tooltip.Trigger>
  <Tooltip.Portal>
    <Tooltip.Content
      {side}
      {align}
      sideOffset={6}
      class="z-[120] inline-flex items-center gap-1.5 rounded-md border border-base-300/80
             bg-base-100/95 backdrop-blur-sm px-2 py-1 text-xs font-medium text-base-content
             shadow-sm pointer-events-none select-none"
    >
      <span>{label}</span>
      {#if shortcut && !platformStore.isTouch}
        <kbd
          class="hidden md:inline-block rounded border border-base-300 bg-base-200 px-1 py-0.5 font-mono text-[0.65rem]
                 leading-none text-base-content/70"
        >
          {shortcut}
        </kbd>
      {/if}
    </Tooltip.Content>
  </Tooltip.Portal>
</Tooltip.Root>
