<script lang="ts">
let {
  saving = false,
  noun = 'page',
  onReload,
  onOverwrite
}: {
  saving?: boolean
  noun?: string
  onReload: () => void
  onOverwrite: () => void
} = $props()
</script>

<div
  class="w-full flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2"
  role="alert"
>
  <p class="text-xs text-base-content/80 flex-1">
    This {noun} was modified elsewhere. Reload their version, or overwrite with your draft.
  </p>
  <div class="flex gap-2 shrink-0">
    <button
      type="button"
      class="inline-flex items-center h-7 px-2.5 rounded-md text-xs font-medium text-base-content/75
             hover:bg-base-200 hover:text-base-content transition-colors disabled:opacity-50"
      disabled={saving}
      onclick={onReload}
    >
      Reload latest
    </button>
    <button
      type="button"
      class="inline-flex items-center h-7 px-2.5 rounded-md text-xs font-medium bg-warning
             text-warning-content hover:bg-warning/90 transition-colors disabled:opacity-50"
      disabled={saving}
      onclick={onOverwrite}
    >
      Overwrite with mine
    </button>
  </div>
</div>
