<script lang="ts">
import { enhance } from '$app/forms'
import { page } from '$app/state'
import { Dialog } from 'bits-ui'
import { Eye, EyeOff, KeyRound, Loader2, X } from 'lucide-svelte'

let {
  open,
  onClose,
  onSuccess
}: {
  open: boolean
  onClose: () => void
  onSuccess: () => void
} = $props()

let currentPassword = $state('')
let newPassword = $state('')
let confirmPassword = $state('')
let showCurrent = $state(false)
let showNew = $state(false)
let showConfirm = $state(false)
let pending = $state(false)
let errorMessage = $state('')

const actionUrl = $derived.by(() => {
  const params = new URLSearchParams()
  for (const [key, value] of page.url.searchParams.entries()) {
    if (!key.startsWith('/')) params.append(key, value)
  }
  const suffix = params.toString()
  return suffix ? `?/changePassword&${suffix}` : '?/changePassword'
})

function resetState() {
  currentPassword = ''
  newPassword = ''
  confirmPassword = ''
  showCurrent = false
  showNew = false
  showConfirm = false
  errorMessage = ''
}

function handleClose() {
  if (pending) return
  resetState()
  onClose()
}
</script>

<Dialog.Root
  {open}
  onOpenChange={(next) => {
    if (!next) handleClose()
  }}
>
  <Dialog.Portal>
    <Dialog.Overlay class="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm" />
    <Dialog.Content
      class="fixed left-1/2 top-1/2 z-[101] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2
             rounded-2xl border border-base-300 bg-base-100 p-6 shadow-xl focus:outline-none"
    >
      <div class="flex items-start justify-between gap-3 mb-4">
        <div class="flex items-center gap-3">
          <div
            class="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0"
          >
            <KeyRound size={16} />
          </div>
          <div>
            <Dialog.Title class="text-base font-bold text-base-content">
              Change password
            </Dialog.Title>
            <Dialog.Description class="text-xs text-base-content/55 mt-0.5">
              Other active sessions will be signed out.
            </Dialog.Description>
          </div>
        </div>
        <button
          type="button"
          onclick={handleClose}
          disabled={pending}
          aria-label="Close"
          class="w-8 h-8 flex items-center justify-center rounded-lg text-base-content/50
                 hover:bg-base-200 hover:text-base-content transition-colors disabled:opacity-40"
        >
          <X size={15} />
        </button>
      </div>

      {#if errorMessage}
        <div
          class="px-3 py-2.5 rounded-lg bg-error/10 border border-error/25 text-error text-sm mb-4"
          role="alert"
        >
          {errorMessage}
        </div>
      {/if}

      <form
        method="POST"
        action={actionUrl}
        class="space-y-4"
        {@attach enhance(() => {
          pending = true
          errorMessage = ''
          return async ({ result, update }) => {
            try {
              if (result.type === 'failure') {
                const err = result.data?.passwordError
                errorMessage = typeof err === 'string' && err ? err : 'Could not update password'
                await update({ reset: false, navigate: false })
                return
              }
              if (result.type === 'success') {
                await update({ reset: false, navigate: false })
                resetState()
                onSuccess()
                return
              }
              if (result.type === 'error') {
                errorMessage = 'Could not update password'
                return
              }
              await update()
            } finally {
              pending = false
            }
          }
        })}
      >
        <div>
          <label
            for="admin-current-password"
            class="block text-xs font-semibold text-base-content/60 uppercase tracking-wider mb-1.5"
          >
            Current password
          </label>
          <div class="relative">
            <input
              id="admin-current-password"
              type={showCurrent ? 'text' : 'password'}
              name="current"
              bind:value={currentPassword}
              required
              autocomplete="current-password"
              disabled={pending}
              class="w-full h-9 px-3 pr-10 rounded-lg border border-base-300 bg-base-100
                     text-sm text-base-content focus:outline-none focus:ring-2
                     focus:ring-primary/25 focus:border-primary transition-all disabled:opacity-50"
            />
            <button
              type="button"
              onclick={() => (showCurrent = !showCurrent)}
              aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-base-content/40
                     hover:text-base-content transition-colors"
            >
              {#if showCurrent}<EyeOff size={15} />{:else}<Eye size={15} />{/if}
            </button>
          </div>
        </div>

        <div>
          <label
            for="admin-new-password"
            class="block text-xs font-semibold text-base-content/60 uppercase tracking-wider mb-1.5"
          >
            New password
          </label>
          <div class="relative">
            <input
              id="admin-new-password"
              type={showNew ? 'text' : 'password'}
              name="next_password"
              bind:value={newPassword}
              minlength="8"
              required
              autocomplete="new-password"
              disabled={pending}
              class="w-full h-9 px-3 pr-10 rounded-lg border border-base-300 bg-base-100
                     text-sm text-base-content focus:outline-none focus:ring-2
                     focus:ring-primary/25 focus:border-primary transition-all disabled:opacity-50"
            />
            <button
              type="button"
              onclick={() => (showNew = !showNew)}
              aria-label={showNew ? 'Hide new password' : 'Show new password'}
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-base-content/40
                     hover:text-base-content transition-colors"
            >
              {#if showNew}<EyeOff size={15} />{:else}<Eye size={15} />{/if}
            </button>
          </div>
          <p class="text-xs text-base-content/45 mt-1">Minimum 8 characters</p>
        </div>

        <div>
          <label
            for="admin-confirm-password"
            class="block text-xs font-semibold text-base-content/60 uppercase tracking-wider mb-1.5"
          >
            Confirm new password
          </label>
          <div class="relative">
            <input
              id="admin-confirm-password"
              type={showConfirm ? 'text' : 'password'}
              name="confirm"
              bind:value={confirmPassword}
              required
              autocomplete="new-password"
              disabled={pending}
              class="w-full h-9 px-3 pr-10 rounded-lg border border-base-300 bg-base-100
                     text-sm text-base-content focus:outline-none focus:ring-2
                     focus:ring-primary/25 focus:border-primary transition-all disabled:opacity-50"
            />
            <button
              type="button"
              onclick={() => (showConfirm = !showConfirm)}
              aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-base-content/40
                     hover:text-base-content transition-colors"
            >
              {#if showConfirm}<EyeOff size={15} />{:else}<Eye size={15} />{/if}
            </button>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onclick={handleClose}
            disabled={pending}
            class="h-9 px-4 rounded-lg border border-base-300 text-sm font-medium
                   text-base-content/70 hover:bg-base-200 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            class="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg
                   bg-primary text-primary-content text-sm font-medium hover:bg-primary/90
                   transition-colors disabled:opacity-60"
          >
            {#if pending}
              <Loader2 size={14} class="animate-spin" />
            {/if}
            Save password
          </button>
        </div>
      </form>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
