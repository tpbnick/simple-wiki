<script lang="ts">
import { enhance } from '$app/forms'
import { goto } from '$app/navigation'
import { Select } from 'bits-ui'
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  Home,
  Pencil,
  Plus,
  Search,
  Trash2
} from 'lucide-svelte'
import { formatTimeAgo, toDatetimeAttr, formatDateTime } from '$lib/format.js'
import type { ActionData } from './$types'
import type { AdminDeleteTarget } from './admin-types.js'

let {
  pages,
  pagesTotal,
  pagesQuery,
  pagesPage,
  pagesPageSize,
  homePageSlug,
  homepageOptions,
  form,
  onDelete
}: {
  pages: Array<{
    slug: string
    title: string
    namespace: string
    updated_at: string
  }>
  pagesTotal: number
  pagesQuery: string
  pagesPage: number
  pagesPageSize: number
  homePageSlug: string
  homepageOptions: Array<{
    slug: string
    title: string
    namespace: string
  }>
  form: ActionData
  onDelete: (target: AdminDeleteTarget) => void
} = $props()

let searchInput = $state('')
let selectedHomeSlug = $state('home')
let savingHome = $state(false)
let homeFormEl = $state<HTMLFormElement | null>(null)

$effect.pre(() => {
  searchInput = pagesQuery
})

$effect.pre(() => {
  selectedHomeSlug = homePageSlug
})

const PROTECTED_SLUGS = new Set(['home', 'help'])

const totalPages = $derived(Math.max(1, Math.ceil(pagesTotal / pagesPageSize)))
const rangeStart = $derived(pagesTotal === 0 ? 0 : (pagesPage - 1) * pagesPageSize + 1)
const rangeEnd = $derived(Math.min(pagesPage * pagesPageSize, pagesTotal))

const selectedHomeOption = $derived(
  homepageOptions.find((option) => option.slug === selectedHomeSlug) ?? {
    slug: selectedHomeSlug,
    title: selectedHomeSlug,
    namespace: 'article'
  }
)

const selectItems = $derived(
  homepageOptions.map((option) => ({ value: option.slug, label: option.title }))
)

const homePageError = $derived(
  form && 'homePageError' in form && typeof form.homePageError === 'string'
    ? form.homePageError
    : ''
)

const homePageSaved = $derived(
  form && 'homePageSaved' in form && typeof form.homePageSaved === 'string'
    ? form.homePageSaved
    : ''
)

const setHomeActionUrl = $derived.by(() => {
  const params = new URLSearchParams({ tab: 'pages' })
  if (pagesQuery.trim()) params.set('pagesQ', pagesQuery.trim())
  if (pagesPage > 1) params.set('pagesPage', String(pagesPage))
  return `?/setHomePage&${params}`
})

function pagesUrl(page: number, query = pagesQuery): string {
  const params = new URLSearchParams({ tab: 'pages' })
  if (query.trim()) params.set('pagesQ', query.trim())
  if (page > 1) params.set('pagesPage', String(page))
  return `/admin?${params}`
}

function submitSearch(event: Event) {
  event.preventDefault()
  void goto(pagesUrl(1, searchInput), { reset: false, replace: true })
}

function handleHomeSelectChange(next: string | undefined) {
  if (!next || next === homePageSlug) return
  selectedHomeSlug = next
  queueMicrotask(() => homeFormEl?.requestSubmit())
}
</script>

<div class="rounded-xl border border-base-200 bg-base-200/30 px-4 py-3.5 mb-5">
  <div class="flex flex-wrap items-center justify-between gap-3">
    <div class="flex items-center gap-3 min-w-0">
      <div
        class="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0"
      >
        <Home size={15} />
      </div>
      <div class="min-w-0">
        <h2 id="admin-homepage-label" class="text-sm font-semibold text-base-content">Homepage</h2>
        <p class="text-xs text-base-content/55">
          Default page shown at <code class="font-mono">/</code> and when clicking the wiki logo.
        </p>
      </div>
    </div>

    <div class="flex items-center gap-2.5">
      {#if homePageSaved && !savingHome && !homePageError}
        <span class="inline-flex items-center gap-1 text-xs font-medium text-success">
          <Check size={13} />
          Saved
        </span>
      {/if}

      <form
        bind:this={homeFormEl}
        method="POST"
        action={setHomeActionUrl}
        {@attach enhance(() => {
          savingHome = true
          return async ({ update }) => {
            try {
              await update({ navigate: false, reset: false })
            } finally {
              savingHome = false
            }
          }
        })}
      >
        <input type="hidden" name="slug" value={selectedHomeSlug} />
        <Select.Root
          type="single"
          value={selectedHomeSlug}
          items={selectItems}
          disabled={savingHome || homepageOptions.length === 0}
          onValueChange={handleHomeSelectChange}
        >
          <Select.Trigger
            aria-labelledby="admin-homepage-label"
            class="inline-flex h-9 min-w-[14rem] max-w-[20rem] items-center justify-between gap-2 rounded-lg
                   border border-base-300 bg-base-100 px-3 text-sm text-base-content transition-colors
                   hover:border-base-content/25 focus:border-primary focus:outline-none focus:ring-2
                   focus:ring-primary/20 disabled:opacity-50"
          >
            <span class="truncate">{selectedHomeOption.title}</span>
            <ChevronDown size={14} class="shrink-0 text-base-content/50" />
          </Select.Trigger>
          <Select.Portal>
            <Select.Content
              align="end"
              sideOffset={6}
              collisionPadding={12}
              class="z-[90] w-[var(--bits-select-anchor-width)] min-w-[16rem] max-h-72 overflow-y-auto
                     rounded-xl border border-base-300 bg-base-100 p-1 shadow-xl focus:outline-none"
            >
              <Select.Viewport class="space-y-0.5">
                {#each homepageOptions as option (option.slug)}
                  <Select.Item
                    value={option.slug}
                    label={option.title}
                    class="flex cursor-pointer select-none items-center justify-between gap-2 rounded-lg
                           px-2.5 py-2 text-sm text-base-content/85 outline-none
                           data-[highlighted]:bg-base-200 data-[highlighted]:text-base-content
                           data-[selected]:bg-primary/10 data-[selected]:text-primary data-[selected]:font-medium"
                  >
                    {#snippet children({ selected })}
                      <span class="min-w-0 flex-1">
                        <span class="block truncate">{option.title}</span>
                        <span class="block truncate text-[0.7rem] font-mono opacity-55">
                          /wiki/{option.slug}
                        </span>
                      </span>
                      {#if selected}
                        <Check size={14} class="shrink-0 text-primary" />
                      {/if}
                    {/snippet}
                  </Select.Item>
                {/each}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      </form>
    </div>
  </div>
  {#if homePageError}
    <p class="text-error text-xs mt-2" role="alert">{homePageError}</p>
  {/if}
</div>

<form class="flex items-center gap-3 mb-4" onsubmit={submitSearch}>
  <div class="relative flex-1 max-w-xs">
    <Search
      size={13}
      class="absolute left-2.5 top-1/2 -translate-y-1/2 text-base-content/40 pointer-events-none"
    />
    <input
      type="search"
      name="pagesQ"
      placeholder="Search pages…"
      bind:value={searchInput}
      class="w-full h-8 pl-8 pr-3 rounded-lg border border-base-300 bg-base-100
             text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
    />
  </div>
  <button
    type="submit"
    class="h-8 px-3 rounded-lg text-sm font-medium border border-base-300 hover:bg-base-200 transition-colors"
  >
    Search
  </button>
  <a
    href="/wiki/new/edit"
    class="flex items-center gap-1.5 h-8 px-3 rounded-lg text-sm font-medium
           bg-primary text-primary-content hover:bg-primary/90 transition-colors ml-auto"
  >
    <Plus size={14} />
    New page
  </a>
</form>

{#if pagesTotal > 0}
  <p class="text-xs text-base-content/45 mb-3">
    Showing {rangeStart}–{rangeEnd} of {pagesTotal} pages
    {#if pagesQuery}(filtered){/if}
  </p>
{/if}

<div class="rounded-xl border border-base-200 overflow-x-auto">
  <table class="w-full text-sm">
    <thead>
      <tr class="bg-base-200/60 border-b border-base-200">
        <th
          class="text-left px-4 py-2.5 font-semibold text-base-content/60 text-xs uppercase tracking-wider"
        >
          Title
        </th>
        <th
          class="text-left px-3 py-2.5 font-semibold text-base-content/60 text-xs uppercase tracking-wider"
        >
          Namespace
        </th>
        <th
          class="text-left px-3 py-2.5 font-semibold text-base-content/60 text-xs uppercase tracking-wider"
        >
          Updated
        </th>
        <th
          class="text-right px-4 py-2.5 font-semibold text-base-content/60 text-xs uppercase tracking-wider"
        >
          Actions
        </th>
      </tr>
    </thead>
    <tbody class="divide-y divide-base-200">
      {#each pages as page}
        {const isHomepage = $derived(page.slug === homePageSlug)}
        <tr class="hover:bg-base-200/30 transition-colors group">
          <td class="px-4 py-3">
            <div class="flex items-center gap-2 flex-wrap">
              <a
                href="/wiki/{page.slug}"
                class="font-medium text-base-content hover:text-primary transition-colors"
              >
                {page.title}
              </a>
              {#if isHomepage}
                <span
                  class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[0.7rem] font-medium
                         bg-primary/10 text-primary"
                >
                  <Home size={10} />
                  Homepage
                </span>
              {/if}
            </div>
            <div class="text-xs text-base-content/35">/wiki/{page.slug}</div>
          </td>
          <td class="px-3 py-3">
            <span
              class="px-2 py-0.5 rounded-md text-xs bg-base-200 text-base-content/60 font-medium"
            >
              {page.namespace}
            </span>
          </td>
          <td class="px-3 py-3 text-base-content/50 text-xs">
            <time
              datetime={toDatetimeAttr(page.updated_at)}
              title={formatDateTime(page.updated_at)}
            >
              {formatTimeAgo(page.updated_at, 'short')}
            </time>
          </td>
          <td class="px-4 py-3">
            <div
              class="flex gap-1 justify-end opacity-100 lg:opacity-70 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100"
            >
              {#if !isHomepage}
                <form
                  method="POST"
                  action={setHomeActionUrl}
                  {@attach enhance(() => {
                    savingHome = true
                    return async ({ update }) => {
                      try {
                        await update({ navigate: false, reset: false })
                      } finally {
                        savingHome = false
                      }
                    }
                  })}
                >
                  <input type="hidden" name="slug" value={page.slug} />
                  <button
                    type="submit"
                    class="w-7 h-7 flex items-center justify-center rounded-md hover:bg-primary/10 text-base-content/50 hover:text-primary transition-all"
                    title="Set as homepage"
                    aria-label="Set {page.title} as homepage"
                  >
                    <Home size={13} />
                  </button>
                </form>
              {/if}
              <a
                href="/wiki/{page.slug}"
                class="w-7 h-7 flex items-center justify-center rounded-md hover:bg-base-200 text-base-content/50 hover:text-base-content transition-all"
                title="View"
              >
                <Eye size={13} />
              </a>
              <a
                href="/wiki/{page.slug}/edit"
                class="w-7 h-7 flex items-center justify-center rounded-md hover:bg-base-200 text-base-content/50 hover:text-base-content transition-all"
                title="Edit"
              >
                <Pencil size={13} />
              </a>
              <button
                type="button"
                onclick={() => onDelete({ type: 'page', id: page.slug, label: page.title })}
                disabled={PROTECTED_SLUGS.has(page.slug)}
                class="w-7 h-7 flex items-center justify-center rounded-md hover:bg-error/10 text-base-content/50 hover:text-error transition-all
                       disabled:opacity-30 disabled:pointer-events-none"
                title={PROTECTED_SLUGS.has(page.slug)
                  ? 'Protected page cannot be deleted'
                  : 'Delete'}
                aria-label="Delete {page.title}"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </td>
        </tr>
      {/each}
      {#if pages.length === 0}
        <tr>
          <td colspan="4" class="text-center py-12 text-base-content/30 text-sm">No pages found</td>
        </tr>
      {/if}
    </tbody>
  </table>
</div>

{#if totalPages > 1}
  <nav class="flex items-center justify-center gap-3 mt-4" aria-label="Pages pagination">
    {#if pagesPage > 1}
      <a
        href={pagesUrl(pagesPage - 1)}
        class="inline-flex items-center gap-1 h-8 px-3 rounded-lg text-sm font-medium text-base-content/70
               hover:bg-base-200 hover:text-base-content transition-colors"
      >
        <ChevronLeft size={14} />
        Previous
      </a>
    {/if}
    <span class="text-xs text-base-content/50">Page {pagesPage} of {totalPages}</span>
    {#if pagesPage < totalPages}
      <a
        href={pagesUrl(pagesPage + 1)}
        class="inline-flex items-center gap-1 h-8 px-3 rounded-lg text-sm font-medium text-base-content/70
               hover:bg-base-200 hover:text-base-content transition-colors"
      >
        Next
        <ChevronRight size={14} />
      </a>
    {/if}
  </nav>
{/if}
