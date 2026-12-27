<script lang="ts">
import { enhance, type SubmitFunction } from '$app/forms'
import { Loader2 } from 'lucide-svelte'
import EditConflictBanner from '$lib/components/EditConflictBanner.svelte'
import UiTooltip from '$lib/components/UiTooltip.svelte'
import { platformStore } from '$lib/stores/platform.svelte.js'

let {
  summary = $bindable(),
  formError,
  conflictServerUpdatedAt = null,
  cancelHref,
  isNew,
  saving = $bindable(),
  formEl = $bindable(null),
  onEnhance,
  onDiscardConflict,
  onOverwriteConflict
}: {
  summary: string
  formError?: string
  conflictServerUpdatedAt?: string | null
  cancelHref: string
  isNew: boolean
  saving: boolean
  formEl?: HTMLFormElement | null
  onEnhance: SubmitFunction
  onDiscardConflict?: () => void
  onOverwriteConflict?: () => void
} = $props()
</script>

<form
  method="POST"
  action="?/save"
  bind:this={formEl}
  {@attach enhance(onEnhance)}
  class="flex items-center gap-3 px-4 py-2 border-t border-base-300 bg-base-100 shrink-0 flex-wrap"
>
  {#if conflictServerUpdatedAt && onDiscardConflict && onOverwriteConflict}
    <EditConflictBanner {saving} onReload={onDiscardConflict} onOverwrite={onOverwriteConflict} />
  {:else if formError}
    <p class="w-full text-xs text-error -mb-1" role="alert">{formError}</p>
  {/if}
  <input
    id="edit-summary"
    type="text"
    name="summary"
    bind:value={summary}
    placeholder="Edit summary (optional)"
    class="h-8 px-3 rounded-lg border border-base-300 bg-base-100 flex-1 max-w-xs text-sm
           text-base-content placeholder:text-base-content/40
           focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
  />
  <div class="flex gap-2 ml-auto">
    <a
      href={cancelHref}
      class="inline-flex items-center h-8 px-3 rounded-lg text-sm font-medium text-base-content/70
             hover:bg-base-200 hover:text-base-content transition-colors"
    >
      Cancel
    </a>
    <UiTooltip
      label={isNew ? 'Create page' : 'Save changes'}
      shortcut={platformStore.shortcut('S')}
    >
      {#snippet children({ props })}
        <button
          {...props}
          type="submit"
          class="inline-flex items-center justify-center gap-1.5 h-8 px-3.5 rounded-lg text-sm font-medium
                 bg-primary text-primary-content hover:bg-primary/90 transition-colors shadow-sm
                 disabled:opacity-50 disabled:pointer-events-none"
          disabled={saving || !!conflictServerUpdatedAt}
        >
          {#if saving}
            <Loader2 size={14} class="animate-spin" />
          {/if}
          {isNew ? 'Create page' : 'Save changes'}
        </button>
      {/snippet}
    </UiTooltip>
  </div>
</form>
