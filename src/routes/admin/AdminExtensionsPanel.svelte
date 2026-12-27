<script lang="ts">
import { Switch } from 'bits-ui'
import { enhance } from '$app/forms'
import { Puzzle } from 'lucide-svelte'
import type { ActionData } from './$types'

let {
  extensions,
  form
}: {
  extensions: Array<{
    id: string
    name: string
    version: string
    description?: string
    manageHref?: string | null
    enabled: boolean
  }>
  form: ActionData
} = $props()

let pendingState = $state<Record<string, boolean>>({})
const formEls: Record<string, HTMLFormElement | undefined> = {}
</script>

{#if extensions.length === 0}
  <div class="text-center py-16">
    <div class="w-14 h-14 rounded-2xl bg-base-200 flex items-center justify-center mx-auto mb-4">
      <Puzzle size={22} class="text-base-content/30" />
    </div>
    <p class="text-base-content/50 text-sm font-medium mb-1">No extensions loaded</p>
    <p class="text-base-content/35 text-xs">
      Add an extension as <code class="font-mono bg-base-200 px-1 rounded">
        extensions/&lt;name&gt;/index.ts
      </code> in the repo, then restart the server.
    </p>
  </div>
{:else}
  {#if form && 'extensionError' in form && form.tab === 'extensions'}
    <p class="text-error text-sm mb-4" role="alert">{form.extensionError}</p>
  {/if}

  <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
    {#each extensions as ext (ext.id)}
      {const checked = $derived(pendingState[ext.id] ?? ext.enabled)}
      <div
        class="rounded-xl border border-base-200 bg-base-100 p-4
               {checked ? '' : 'opacity-70'}"
      >
        <div class="flex items-start justify-between gap-3 mb-1">
          <div class="min-w-0">
            <p class="font-semibold text-sm text-base-content">{ext.name}</p>
            <span class="text-xs text-base-content/40 font-mono">v{ext.version}</span>
          </div>

          <form
            bind:this={formEls[ext.id]}
            method="POST"
            action="?/toggleExtension&tab=extensions"
            {@attach enhance(() => {
              return async ({ update }) => {
                await update({ refreshAll: true, navigate: false })
                delete pendingState[ext.id]
              }
            })}
            class="shrink-0 flex items-center gap-2"
          >
            <input type="hidden" name="extensionId" value={ext.id} />
            <input type="hidden" name="enabled" value={checked ? '1' : '0'} />
            <Switch.Root
              {checked}
              aria-label="{checked ? 'Disable' : 'Enable'} {ext.name}"
              onCheckedChange={(next) => {
                pendingState[ext.id] = next
                queueMicrotask(() => formEls[ext.id]?.requestSubmit())
              }}
              class="peer inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full
                     bg-base-300 p-0.5 transition-colors duration-200
                     data-[state=checked]:bg-primary
                     focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
            >
              <Switch.Thumb
                class="pointer-events-none block h-5 w-5 rounded-full bg-white shadow-sm
                       transition-transform duration-200 data-[state=checked]:translate-x-5"
              />
            </Switch.Root>
            <span class="text-xs font-medium text-base-content/60 select-none w-6">
              {checked ? 'On' : 'Off'}
            </span>
          </form>
        </div>

        {#if ext.description}
          <p class="text-xs text-base-content/55 mt-2">{ext.description}</p>
        {/if}

        {#if !checked}
          <p class="text-xs text-base-content/45 mt-2">Disabled — hooks and routes are inactive.</p>
        {/if}

        {#if ext.manageHref}
          <a
            href={ext.manageHref}
            class="inline-block text-xs text-primary/70 mt-3 font-medium hover:text-primary transition-colors
                   {checked ? '' : 'pointer-events-none opacity-50'}"
            aria-disabled={!checked}
            tabindex={checked ? 0 : -1}
          >
            Open →
          </a>
        {/if}
      </div>
    {/each}
  </div>
{/if}
