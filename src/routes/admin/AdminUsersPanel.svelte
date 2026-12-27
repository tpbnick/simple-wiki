<script lang="ts">
import { enhance } from '$app/forms'
import { Check, Copy, KeyRound, Search, Shield, Trash2, UserPlus, Users } from 'lucide-svelte'
import { copyTextToClipboard } from '$lib/clipboard.js'
import { formatDateTime, formatTimeAgo, toDatetimeAttr } from '$lib/format.js'
import ConfirmDialog from '$lib/components/ConfirmDialog.svelte'
import UiCheckbox from '$lib/components/UiCheckbox.svelte'
import type { ActionData } from './$types'

let {
  users,
  currentUserId = null,
  form,
  onOpenChangePassword
}: {
  users: Array<{
    id: number
    username: string
    is_admin: number
    must_change_pw: number
    created_at: string
  }>
  currentUserId?: number | null
  form: ActionData
  onOpenChangePassword: () => void
} = $props()

let filter = $state('')
let newUserIsAdmin = $state(false)
let deleteUserTarget = $state<{ id: number; username: string } | null>(null)
let resetPasswordTarget = $state<{ id: number; username: string } | null>(null)
let copiedKey = $state<'created' | 'reset' | null>(null)
let copyFailed = $state(false)

const filtered = $derived(
  users.filter((user) => !filter || user.username.toLowerCase().includes(filter.toLowerCase()))
)

const adminCount = $derived(users.filter((user) => user.is_admin).length)
const editorCount = $derived(users.length - adminCount)

function userInitial(username: string): string {
  return username.slice(0, 1).toUpperCase()
}

async function copyPassword(password: string, key: 'created' | 'reset') {
  copyFailed = false
  const ok = await copyTextToClipboard(password)
  if (!ok) {
    copyFailed = true
    return
  }
  copiedKey = key
  setTimeout(() => {
    if (copiedKey === key) copiedKey = null
  }, 2000)
}
</script>

<div class="grid gap-6 lg:grid-cols-[minmax(0,22rem)_1fr]">
  <section class="rounded-xl border border-base-200 p-5 h-fit">
    <div class="flex items-start gap-3 mb-4">
      <div class="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
        <UserPlus size={16} class="text-primary" />
      </div>
      <div>
        <h2 class="font-semibold text-base-content">Create user</h2>
        <p class="text-sm text-base-content/60 mt-1">
          Add an editor or admin account. A one-time password is generated on creation.
        </p>
      </div>
    </div>

    {#if form?.userCreated}
      <div class="rounded-lg border border-success/35 bg-success/10 p-4 mb-4 text-sm">
        <p class="font-medium text-base-content">
          Created <strong>{form.userCreated.username}</strong> — one-time password:
        </p>
        <div class="mt-2 flex items-center gap-2">
          <code
            class="flex-1 font-mono text-xs bg-base-100/80 text-base-content px-2.5 py-1.5 rounded border border-base-300 break-all select-all"
          >
            {form.userCreated.password}
          </code>
          <button
            type="button"
            onclick={() => copyPassword(form!.userCreated!.password, 'created')}
            class="w-8 h-8 flex items-center justify-center rounded-md border border-base-200 bg-base-100
                   hover:bg-base-200 text-base-content/60 hover:text-base-content transition-colors shrink-0"
            title="Copy password"
          >
            {#if copiedKey === 'created'}
              <Check size={14} class="text-success" />
            {:else}
              <Copy size={14} />
            {/if}
          </button>
        </div>
        {#if copyFailed}
          <p class="text-xs mt-2 text-warning">
            Clipboard unavailable — select the password above and copy manually.
          </p>
        {/if}
        <p class="text-xs mt-2 text-base-content/55">
          Share securely — the user must change this password on first login.
        </p>
      </div>
    {/if}

    {#if form && 'userError' in form && form.userError}
      <p class="text-error text-sm mb-4" role="alert">{form.userError}</p>
    {/if}

    <form
      method="POST"
      action="?/createUser&tab=users"
      {@attach enhance(() => {
        return async ({ result, update }) => {
          await update({ navigate: false })
          if (result.type === 'success') newUserIsAdmin = false
        }
      })}
      class="space-y-4"
    >
      <label class="flex flex-col gap-1.5 text-sm">
        <span class="font-medium text-base-content/70">Username</span>
        <input
          type="text"
          name="username"
          required
          minlength="2"
          maxlength="32"
          pattern="[A-Za-z0-9_\-]+"
          class="h-9 px-3 rounded-lg border border-base-300 bg-base-100
                 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          placeholder="editor"
        />
      </label>
      <label class="flex items-start gap-2.5 text-sm cursor-pointer">
        <UiCheckbox name="isAdmin" bind:checked={newUserIsAdmin} />
        <span class="text-base-content/70">
          Grant admin access
          <span class="block text-xs text-base-content/45 mt-0.5">
            Can manage pages, files, users, and backups.
          </span>
        </span>
      </label>
      <button
        type="submit"
        class="inline-flex items-center gap-2 h-9 px-4 rounded-lg text-sm font-medium
               bg-primary text-primary-content hover:bg-primary/90 transition-colors w-full justify-center"
      >
        <UserPlus size={14} />
        Create user
      </button>
    </form>
  </section>

  <section>
    {#if form && 'passwordReset' in form && form.passwordReset}
      <div class="rounded-xl border border-success/35 bg-success/10 p-4 mb-4 text-sm">
        <p class="font-medium text-base-content">
          Reset password for <strong>{form.passwordReset.username}</strong> — new one-time password:
        </p>
        <div class="mt-2 flex items-center gap-2 max-w-md">
          <code
            class="flex-1 font-mono text-xs bg-base-100/80 text-base-content px-2.5 py-1.5 rounded border border-base-300 break-all select-all"
          >
            {form.passwordReset.password}
          </code>
          <button
            type="button"
            onclick={() => copyPassword(form!.passwordReset!.password, 'reset')}
            class="w-8 h-8 flex items-center justify-center rounded-md border border-base-200 bg-base-100
                   hover:bg-base-200 text-base-content/60 hover:text-base-content transition-colors shrink-0"
            title="Copy password"
          >
            {#if copiedKey === 'reset'}
              <Check size={14} class="text-success" />
            {:else}
              <Copy size={14} />
            {/if}
          </button>
        </div>
        {#if copyFailed}
          <p class="text-xs mt-2 text-warning">
            Clipboard unavailable — select the password above and copy manually.
          </p>
        {/if}
        <p class="text-xs mt-2 text-base-content/55">
          All active sessions for {form.passwordReset.username} were signed out. They must change this
          password on next login.
        </p>
      </div>
    {/if}

    <div class="flex flex-wrap items-center gap-3 mb-4">
      <div class="relative flex-1 min-w-[12rem] max-w-xs">
        <Search
          size={13}
          class="absolute left-2.5 top-1/2 -translate-y-1/2 text-base-content/40 pointer-events-none"
        />
        <input
          type="search"
          placeholder="Filter users…"
          bind:value={filter}
          class="w-full h-8 pl-8 pr-3 rounded-lg border border-base-300 bg-base-100
                 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
        />
      </div>
      <div class="flex items-center gap-2 ml-auto text-xs">
        <span
          class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-base-200 text-base-content/65 font-medium"
        >
          <Users size={12} />
          {users.length} total
        </span>
        <span
          class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-primary/10 text-primary font-medium"
        >
          <Shield size={12} />
          {adminCount} admin{adminCount === 1 ? '' : 's'}
        </span>
        <span
          class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-base-200 text-base-content/65 font-medium"
        >
          {editorCount} editor{editorCount === 1 ? '' : 's'}
        </span>
      </div>
    </div>

    <div class="rounded-xl border border-base-200 overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="bg-base-200/60 border-b border-base-200">
            <th
              class="text-left px-4 py-2.5 font-semibold text-base-content/60 text-xs uppercase tracking-wider"
            >
              User
            </th>
            <th
              class="text-left px-3 py-2.5 font-semibold text-base-content/60 text-xs uppercase tracking-wider"
            >
              Role
            </th>
            <th
              class="text-left px-3 py-2.5 font-semibold text-base-content/60 text-xs uppercase tracking-wider"
            >
              Status
            </th>
            <th
              class="text-left px-3 py-2.5 font-semibold text-base-content/60 text-xs uppercase tracking-wider"
            >
              Password
            </th>
            <th
              class="text-left px-3 py-2.5 font-semibold text-base-content/60 text-xs uppercase tracking-wider"
            >
              Created
            </th>
            <th
              class="text-right px-3 py-2.5 font-semibold text-base-content/60 text-xs uppercase tracking-wider"
            >
              Actions
            </th>
          </tr>
        </thead>
        <tbody class="divide-y divide-base-200">
          {#each filtered as user}
            <tr class="hover:bg-base-200/30 transition-colors">
              <td class="px-4 py-3">
                <div class="flex items-center gap-3">
                  <div
                    class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0
                           {user.is_admin
                      ? 'bg-primary/15 text-primary'
                      : 'bg-base-200 text-base-content/60'}"
                  >
                    {userInitial(user.username)}
                  </div>
                  <div>
                    <p class="font-medium text-base-content">{user.username}</p>
                    <p class="text-xs text-base-content/35 font-mono">@{user.username}</p>
                  </div>
                </div>
              </td>
              <td class="px-3 py-3">
                {#if user.is_admin}
                  <span
                    class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs bg-primary/10 text-primary font-medium"
                  >
                    <Shield size={11} />
                    Admin
                  </span>
                {:else}
                  <span
                    class="px-2 py-0.5 rounded-md text-xs bg-base-200 text-base-content/60 font-medium"
                  >
                    Editor
                  </span>
                {/if}
              </td>
              <td class="px-3 py-3">
                {#if user.must_change_pw}
                  <span
                    class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs bg-warning/10 text-warning font-medium"
                  >
                    <KeyRound size={11} />
                    Must change password
                  </span>
                {:else}
                  <span
                    class="px-2 py-0.5 rounded-md text-xs bg-success/10 text-success font-medium"
                  >
                    Active
                  </span>
                {/if}
              </td>
              <td class="px-3 py-3">
                {#if user.id === currentUserId}
                  <button
                    type="button"
                    onclick={onOpenChangePassword}
                    class="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-xs font-medium
                           text-base-content/75 hover:bg-base-200 hover:text-base-content transition-colors
                           whitespace-nowrap"
                  >
                    <KeyRound size={12} class="opacity-65" />
                    Change password
                  </button>
                {:else}
                  <button
                    type="button"
                    class="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-xs font-medium
                           text-base-content/75 hover:bg-base-200 hover:text-base-content transition-colors
                           whitespace-nowrap"
                    aria-label="Reset password for {user.username}"
                    onclick={() => (resetPasswordTarget = { id: user.id, username: user.username })}
                  >
                    <KeyRound size={12} class="opacity-65" />
                    Reset password
                  </button>
                {/if}
              </td>
              <td class="px-3 py-3 text-base-content/50 text-xs">
                <time
                  datetime={toDatetimeAttr(user.created_at)}
                  title={formatDateTime(user.created_at)}
                >
                  {formatTimeAgo(user.created_at, 'short')}
                </time>
              </td>
              <td class="px-3 py-3">
                <div class="flex items-center justify-end gap-1.5">
                  <form
                    method="POST"
                    action="?/setUserAdmin&tab=users"
                    {@attach enhance(() => {
                      return async ({ update }) => {
                        await update({ navigate: false })
                      }
                    })}
                  >
                    <input type="hidden" name="userId" value={user.id} />
                    <input type="hidden" name="isAdmin" value={user.is_admin ? '0' : '1'} />
                    <button
                      type="submit"
                      class="inline-flex items-center h-7 px-2.5 rounded-md text-xs font-medium
                             text-base-content/75 hover:bg-base-200 hover:text-base-content
                             transition-colors disabled:opacity-40 disabled:pointer-events-none"
                      disabled={user.is_admin === 1 && adminCount <= 1}
                      title={user.is_admin ? 'Demote to editor' : 'Promote to admin'}
                    >
                      {user.is_admin ? 'Demote' : 'Promote'}
                    </button>
                  </form>
                  <button
                    type="button"
                    class="inline-flex items-center justify-center h-7 w-7 rounded-md text-error/80
                           hover:bg-error/10 hover:text-error transition-colors
                           disabled:opacity-35 disabled:pointer-events-none"
                    disabled={user.id === currentUserId || (user.is_admin === 1 && adminCount <= 1)}
                    aria-label="Delete {user.username}"
                    title="Delete user"
                    onclick={() => (deleteUserTarget = { id: user.id, username: user.username })}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </td>
            </tr>
          {/each}
          {#if filtered.length === 0}
            <tr>
              <td colspan="6" class="text-center py-12 text-base-content/30 text-sm">
                No users found
              </td>
            </tr>
          {/if}
        </tbody>
      </table>
    </div>
  </section>
</div>

<ConfirmDialog
  open={resetPasswordTarget !== null}
  title="Reset password"
  titleId="reset-password-dialog-title"
  onClose={() => (resetPasswordTarget = null)}
>
  {#if resetPasswordTarget}
    <p>
      Reset the password for <strong class="text-base-content">
        {resetPasswordTarget.username}
      </strong>? Their active sessions will be signed out and a new one-time password will be
      generated.
    </p>
  {/if}
  {#snippet actions()}
    <form
      method="POST"
      action="?/resetUserPassword&tab=users"
      {@attach enhance(() => {
        return async ({ update }) => {
          await update({ navigate: false })
          resetPasswordTarget = null
        }
      })}
    >
      <input type="hidden" name="userId" value={resetPasswordTarget?.id ?? ''} />
      <button
        type="submit"
        class="h-9 px-4 rounded-lg text-sm font-medium bg-primary text-primary-content hover:bg-primary/90 transition-colors"
      >
        Reset password
      </button>
    </form>
  {/snippet}
</ConfirmDialog>

<ConfirmDialog
  open={deleteUserTarget !== null}
  title="Delete user"
  titleId="delete-user-dialog-title"
  onClose={() => (deleteUserTarget = null)}
>
  {#if deleteUserTarget}
    <p>
      Delete user <strong class="text-base-content">{deleteUserTarget.username}</strong>? Their
      sessions will end immediately.
    </p>
  {/if}
  {#snippet actions()}
    <form
      method="POST"
      action="?/deleteUser&tab=users"
      {@attach enhance(() => {
        return async ({ update }) => {
          await update({ navigate: false })
          deleteUserTarget = null
        }
      })}
    >
      <input type="hidden" name="userId" value={deleteUserTarget?.id ?? ''} />
      <button
        type="submit"
        class="h-9 px-4 rounded-lg text-sm font-medium bg-error text-error-content hover:bg-error/90 transition-colors"
      >
        Delete user
      </button>
    </form>
  {/snippet}
</ConfirmDialog>
