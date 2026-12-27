<script lang="ts">
import { AlertDialog } from 'bits-ui'
import type { Snippet } from 'svelte'

let {
  open,
  title,
  titleId,
  error = '',
  loading = false,
  confirmLabel = 'Confirm',
  loadingLabel = 'Working…',
  confirmClass = 'bg-error text-error-content hover:bg-error/90',
  maxWidthClass = 'max-w-sm',
  dialogEl = $bindable<HTMLDivElement | null>(null),
  cancelBtn = $bindable<HTMLButtonElement | null>(null),
  onClose,
  onConfirm,
  children,
  actions
}: {
  open: boolean
  title: string
  titleId: string
  error?: string
  loading?: boolean
  confirmLabel?: string
  loadingLabel?: string
  confirmClass?: string
  maxWidthClass?: string
  dialogEl?: HTMLDivElement | null
  cancelBtn?: HTMLButtonElement | null
  onClose: () => void
  onConfirm?: () => void
  children?: Snippet
  actions?: Snippet
} = $props()
</script>

<AlertDialog.Root
  {open}
  onOpenChange={(next) => {
    if (!next) onClose()
  }}
>
  <AlertDialog.Portal>
    <AlertDialog.Overlay class="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm" />
    <AlertDialog.Content
      bind:ref={dialogEl}
      onOpenAutoFocus={(event) => {
        if (cancelBtn) {
          event.preventDefault()
          cancelBtn.focus()
        }
      }}
      class="fixed left-1/2 top-1/2 z-[101] w-[calc(100%-2rem)] {maxWidthClass} -translate-x-1/2 -translate-y-1/2
             rounded-2xl border border-base-300 bg-base-100 p-6 shadow-xl focus:outline-none"
    >
      <AlertDialog.Title id={titleId} class="font-bold text-base-content mb-1">
        {title}
      </AlertDialog.Title>
      {#if children}
        <div class="text-sm text-base-content/60 mb-5">
          {@render children()}
        </div>
      {/if}
      {#if error}
        <p class="text-error text-sm mb-3" role="alert">{error}</p>
      {/if}
      <div class="flex gap-2 justify-end">
        <AlertDialog.Cancel
          bind:ref={cancelBtn}
          type="button"
          class="h-9 px-4 rounded-lg text-sm font-medium text-base-content/70
                 hover:bg-base-200 border border-base-300 transition-all"
        >
          Cancel
        </AlertDialog.Cancel>
        {#if actions}
          {@render actions()}
        {:else if onConfirm}
          <button
            type="button"
            onclick={onConfirm}
            disabled={loading}
            class="h-9 px-4 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 {confirmClass}"
          >
            {loading ? loadingLabel : confirmLabel}
          </button>
        {/if}
      </div>
    </AlertDialog.Content>
  </AlertDialog.Portal>
</AlertDialog.Root>
