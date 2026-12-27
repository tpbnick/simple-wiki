<script lang="ts">
import { tick } from 'svelte'
import { goto, refreshAll } from '$app/navigation'
import { Check, X } from 'lucide-svelte'
import type { PageData, ActionData } from './$types'
import type { AdminDeleteTarget } from './admin-types.js'
import AdminHeader from './AdminHeader.svelte'
import AdminPagesPanel from './AdminPagesPanel.svelte'
import AdminFilesPanel from './AdminFilesPanel.svelte'
import AdminRecentPanel from './AdminRecentPanel.svelte'
import AdminTemplatesPanel from './AdminTemplatesPanel.svelte'
import AdminExtensionsPanel from './AdminExtensionsPanel.svelte'
import AdminUsersPanel from './AdminUsersPanel.svelte'
import AdminBackupsPanel from './AdminBackupsPanel.svelte'
import AdminDeleteDialog from './AdminDeleteDialog.svelte'
import AdminChangePasswordDialog from './AdminChangePasswordDialog.svelte'

let { data, form }: { data: PageData; form: ActionData } = $props()

const tab = $derived(data.tab)

let deleteTarget = $state<AdminDeleteTarget | null>(null)
let deleteLoading = $state(false)
let deleteError = $state('')
let dialogEl = $state<HTMLDivElement | null>(null)
let cancelBtn = $state<HTMLButtonElement | null>(null)
let deleteDialogTrigger: HTMLElement | null = null
let changePasswordOpen = $state(false)
let passwordChangedNotice = $state(false)
let passwordNoticeTimer: ReturnType<typeof setTimeout> | undefined

function openChangePassword() {
  changePasswordOpen = true
}

function handlePasswordChanged() {
  changePasswordOpen = false
  passwordChangedNotice = true
  clearTimeout(passwordNoticeTimer)
  passwordNoticeTimer = setTimeout(() => {
    passwordChangedNotice = false
  }, 5000)
}

$effect(() => {
  return () => clearTimeout(passwordNoticeTimer)
})

async function submitDelete() {
  if (!deleteTarget) return
  const targetTab =
    deleteTarget.type === 'file' ? 'files' : tab === 'templates' ? 'templates' : 'pages'
  deleteLoading = true
  deleteError = ''
  try {
    const url =
      deleteTarget.type === 'file'
        ? `/api/admin/files/${encodeURIComponent(deleteTarget.id)}`
        : `/api/pages/${encodeURIComponent(deleteTarget.id)}`
    const res = await fetch(url, { method: 'DELETE' })
    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      const msg = body.error ?? body.message ?? 'Delete failed'
      if (Array.isArray(body.references) && body.references.length > 0) {
        deleteError = `${msg}: ${body.references.map((ref: { title: string }) => ref.title).join(', ')}`
      } else {
        deleteError = msg
      }
      return
    }
    const trigger = deleteDialogTrigger
    deleteTarget = null
    await refreshAll()
    const params = new URLSearchParams({ tab: targetTab })
    if (targetTab === 'pages') {
      if (data.pagesQuery) params.set('pagesQ', data.pagesQuery)
      if (data.pagesPage > 1) params.set('pagesPage', String(data.pagesPage))
    }
    await goto(`/admin?${params}`, { reset: false, replace: true })
    trigger?.focus()
  } catch {
    deleteError = 'Network error — could not complete deletion'
  } finally {
    deleteLoading = false
  }
}

function openDeleteTarget(target: AdminDeleteTarget) {
  deleteTarget = target
  deleteError = ''
  deleteDialogTrigger = document.activeElement as HTMLElement
  tick().then(() => cancelBtn?.focus())
}

function closeDeleteModal() {
  deleteTarget = null
  deleteError = ''
  deleteDialogTrigger?.focus()
}
</script>

<svelte:head>
  <title>Admin — Wiki</title>
</svelte:head>

<div class="min-h-full bg-base-100">
  <AdminHeader
    {tab}
    pageCount={data.contentPageCount}
    fileCount={data.uploadCount}
    recentCount={data.recentCount}
    templateCount={data.templateCount}
    extensionCount={data.extensionCount}
    userCount={data.userCount}
    onOpenChangePassword={openChangePassword}
  />

  <div class="px-6 py-5 lg:px-8">
    {#if passwordChangedNotice}
      <div
        class="flex items-center justify-between gap-3 rounded-xl border border-success/35 bg-success/10 px-4 py-2.5 mb-5 text-sm text-base-content"
        role="status"
      >
        <span class="inline-flex items-center gap-2">
          <Check size={15} class="text-success shrink-0" />
          Password updated. Other active sessions were signed out.
        </span>
        <button
          type="button"
          onclick={() => (passwordChangedNotice = false)}
          aria-label="Dismiss notice"
          class="w-6 h-6 flex items-center justify-center rounded-md text-base-content/50 hover:bg-base-200 hover:text-base-content transition-colors"
        >
          <X size={13} />
        </button>
      </div>
    {/if}
    {#if tab === 'pages'}
      <AdminPagesPanel
        pages={data.pages}
        pagesTotal={data.pagesTotal}
        pagesQuery={data.pagesQuery}
        pagesPage={data.pagesPage}
        pagesPageSize={data.pagesPageSize}
        homePageSlug={data.homePageSlug}
        homepageOptions={data.homepageOptions}
        {form}
        onDelete={openDeleteTarget}
      />
    {:else if tab === 'files'}
      <AdminFilesPanel uploads={data.uploads} onDelete={openDeleteTarget} />
    {:else if tab === 'recent'}
      <AdminRecentPanel recent={data.recent} revisionRetention={data.revisionRetention} {form} />
    {:else if tab === 'templates'}
      <AdminTemplatesPanel templates={data.templates} onDelete={openDeleteTarget} />
    {:else if tab === 'extensions'}
      <AdminExtensionsPanel extensions={data.extensions} {form} />
    {:else if tab === 'users'}
      <AdminUsersPanel
        users={data.users}
        currentUserId={data.user?.id ?? null}
        {form}
        onOpenChangePassword={openChangePassword}
      />
    {:else if tab === 'backups'}
      <AdminBackupsPanel
        wikiName={data.wikiName}
        appVersion={data.appVersion}
        uploadCount={data.uploadCount}
        uploadsTotalBytes={data.uploadsTotalBytes}
        pageCount={data.contentPageCount}
      />
    {/if}
  </div>
</div>

<AdminDeleteDialog
  target={deleteTarget}
  error={deleteError}
  loading={deleteLoading}
  bind:dialogEl
  bind:cancelBtn
  onClose={closeDeleteModal}
  onConfirm={submitDelete}
/>

<AdminChangePasswordDialog
  open={changePasswordOpen}
  onClose={() => (changePasswordOpen = false)}
  onSuccess={handlePasswordChanged}
/>
