<script lang="ts">
import { Tabs, ToggleGroup } from 'bits-ui'
import { goto } from '$app/navigation'
import {
  BookOpen,
  Layers,
  Clock,
  FileText,
  Folder,
  FolderOpen,
  ChevronRight,
  Search,
  ListTree,
  List
} from 'lucide-svelte'
import type { PageData } from './$types'
import { formatTimeAgo, toDatetimeAttr, formatDateTime } from '$lib/format.js'
import { buildPageTree, hasHierarchy, type PageTreeNode } from '$lib/page-tree.js'

let { data }: { data: PageData } = $props()

const nsLabels: Record<string, string> = {
  article: 'All Pages',
  template: 'Templates'
}

let filterQuery = $state('')
let viewMode = $state<'tree' | 'alpha'>('tree')
let collapsed = $state<Record<string, boolean>>({})

const filteredPages = $derived.by(() => {
  const q = filterQuery.trim().toLowerCase()
  if (!q) return data.pages
  return data.pages.filter(
    (p) => p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q)
  )
})

const treeNodes = $derived(buildPageTree(filteredPages))
const treeHasFolders = $derived(hasHierarchy(treeNodes))

const alphabetical = $derived(
  [...filteredPages].sort((a, b) =>
    a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
  )
)

const grouped = $derived.by(() => {
  const map = new Map<string, typeof filteredPages>()
  for (const page of alphabetical) {
    const letter = page.title[0]?.toUpperCase() ?? '#'
    const key = /[A-Z]/.test(letter) ? letter : '#'
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(page)
  }
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b))
})

function isExpanded(key: string): boolean {
  if (filterQuery.trim()) return true
  return !collapsed[key]
}

function toggleFolder(key: string) {
  collapsed[key] = !collapsed[key]
}
</script>

<svelte:head>
  <title>{nsLabels[data.ns] ?? 'Pages'} — Wiki</title>
</svelte:head>

{#snippet renderTree(nodes: PageTreeNode[], depth: number)}
  <ul class={depth > 0 ? 'ml-4 border-l border-base-200 pl-3 mt-0.5 space-y-0.5' : 'space-y-0.5'}>
    {#each nodes as node (node.key)}
      {const isFolder = $derived(node.children.length > 0)}
      {const open = $derived(isExpanded(node.key))}
      <li>
        {#if isFolder}
          <div
            class="flex items-center gap-1 rounded-lg px-2 py-1.5 hover:bg-base-200/70 transition-colors"
          >
            <button
              type="button"
              onclick={() => toggleFolder(node.key)}
              aria-expanded={open}
              aria-label="{open ? 'Collapse' : 'Expand'} {node.label}"
              class="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-base-content/50
                     hover:text-base-content transition-colors"
            >
              <ChevronRight
                size={14}
                class="transition-transform duration-150 {open ? 'rotate-90' : ''}"
              />
            </button>
            {#if open}
              <FolderOpen size={15} class="shrink-0 text-primary/70" />
            {:else}
              <Folder size={15} class="shrink-0 text-primary/70" />
            {/if}
            {#if node.page}
              <a
                href="/wiki/{encodeURIComponent(node.page.slug)}"
                class="ml-1 flex-1 min-w-0 truncate text-sm font-medium text-base-content hover:text-primary transition-colors"
              >
                {node.label}
              </a>
            {:else}
              <button
                type="button"
                onclick={() => toggleFolder(node.key)}
                class="ml-1 flex-1 min-w-0 truncate text-left text-sm font-semibold text-base-content/85"
              >
                {node.label}
              </button>
            {/if}
            <span class="text-xs text-base-content/40 font-mono shrink-0">
              {node.children.length}
            </span>
          </div>
          {#if open}
            {@render renderTree(node.children, depth + 1)}
          {/if}
        {:else if node.page}
          <a
            href="/wiki/{encodeURIComponent(node.page.slug)}"
            class="group flex items-center justify-between gap-3 rounded-lg px-2.5 py-1.5
                   hover:bg-base-200/70 transition-colors"
          >
            <span class="flex items-center gap-2 min-w-0">
              <FileText
                size={14}
                class="shrink-0 text-base-content/40 group-hover:text-primary transition-colors"
              />
              <span
                class="truncate text-sm text-base-content group-hover:text-primary transition-colors"
              >
                {node.label}
              </span>
            </span>
            <time
              datetime={toDatetimeAttr(node.page.updated_at)}
              title={formatDateTime(node.page.updated_at)}
              class="shrink-0 text-xs text-base-content/40 flex items-center gap-1"
            >
              <Clock size={10} />
              {formatTimeAgo(node.page.updated_at, 'short')}
            </time>
          </a>
        {/if}
      </li>
    {/each}
  </ul>
{/snippet}

<div class="mx-auto max-w-4xl px-6 py-8 lg:px-10">
  <!-- Header -->
  <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
    <div class="flex items-center gap-3">
      {#if data.ns === 'template'}
        <div
          class="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center"
        >
          <Layers size={18} class="text-indigo-600 dark:text-indigo-400" />
        </div>
      {:else}
        <div
          class="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"
        >
          <BookOpen size={18} class="text-blue-600 dark:text-blue-400" />
        </div>
      {/if}
      <div>
        <h1 class="text-2xl font-bold text-base-content tracking-tight">
          {nsLabels[data.ns] ?? 'Pages'}
        </h1>
        <p class="text-sm text-base-content/50">
          {filteredPages.length}
          {filteredPages.length === 1 ? 'page' : 'pages'}
          {#if filterQuery.trim()}
            matching “{filterQuery.trim()}”
          {/if}
        </p>
      </div>
    </div>

    <!-- Namespace tabs -->
    <Tabs.Root
      value={data.ns}
      onValueChange={(next) => {
        if (next && next !== data.ns) {
          void goto(next === 'article' ? '/pages' : `/pages?ns=${encodeURIComponent(next)}`, {
            reset: false,
            replace: true
          })
        }
      }}
    >
      <Tabs.List class="flex gap-1 p-1 bg-base-200 rounded-lg" aria-label="Page namespaces">
        <Tabs.Trigger
          value="article"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors
                 text-base-content/60 hover:text-base-content
                 data-[state=active]:bg-base-100 data-[state=active]:text-base-content data-[state=active]:shadow-sm"
        >
          <BookOpen size={13} />
          Articles
        </Tabs.Trigger>
        <Tabs.Trigger
          value="template"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors
                 text-base-content/60 hover:text-base-content
                 data-[state=active]:bg-base-100 data-[state=active]:text-base-content data-[state=active]:shadow-sm"
        >
          <Layers size={13} />
          Templates
        </Tabs.Trigger>
      </Tabs.List>
    </Tabs.Root>
  </div>

  <!-- Filter & view mode -->
  {#if data.pages.length > 0}
    <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
      <div class="relative flex-1 min-w-[12rem] max-w-sm">
        <Search
          size={14}
          class="absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40 pointer-events-none"
        />
        <input
          type="search"
          bind:value={filterQuery}
          placeholder="Filter pages…"
          aria-label="Filter pages"
          class="w-full h-9 pl-9 pr-3 rounded-lg border border-base-300 bg-base-200/60 text-sm
                 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      </div>

      <ToggleGroup.Root
        type="single"
        value={viewMode}
        aria-label="List view mode"
        onValueChange={(next) => {
          if (next === 'tree' || next === 'alpha') viewMode = next
        }}
        class="inline-flex gap-1 rounded-lg bg-base-200 p-1"
      >
        <ToggleGroup.Item
          value="tree"
          class="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium
                 text-base-content/60 transition-colors hover:text-base-content
                 data-[state=on]:bg-base-100 data-[state=on]:text-base-content data-[state=on]:shadow-sm"
        >
          <ListTree size={13} />
          Hierarchy
        </ToggleGroup.Item>
        <ToggleGroup.Item
          value="alpha"
          class="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium
                 text-base-content/60 transition-colors hover:text-base-content
                 data-[state=on]:bg-base-100 data-[state=on]:text-base-content data-[state=on]:shadow-sm"
        >
          <List size={13} />
          A–Z
        </ToggleGroup.Item>
      </ToggleGroup.Root>
    </div>
  {/if}

  {#if filteredPages.length === 0}
    <div class="text-center py-16">
      <div class="w-16 h-16 rounded-2xl bg-base-200 flex items-center justify-center mx-auto mb-4">
        <BookOpen size={24} class="text-base-content/30" />
      </div>
      <p class="text-base-content/50 text-sm">
        {#if filterQuery.trim()}
          No pages match “{filterQuery.trim()}”.
        {:else}
          No {data.ns === 'template' ? 'templates' : 'pages'} yet.
        {/if}
      </p>
    </div>
  {:else if viewMode === 'tree'}
    <div class="rounded-xl border border-base-200 bg-base-100 p-3 shadow-sm">
      {@render renderTree(treeNodes, 0)}
    </div>
    {#if !treeHasFolders && !filterQuery.trim()}
      <p class="mt-3 text-xs text-base-content/45">
        Tip: name pages like <code class="font-mono bg-base-200 px-1 py-0.5 rounded">
          Topic / Subpage
        </code>
        to automatically group them into collapsible folders.
      </p>
    {/if}
  {:else}
    <div class="space-y-6">
      {#each grouped as [letter, pages]}
        <div>
          <div class="flex items-center gap-3 mb-2">
            <span class="text-lg font-bold text-primary/70 w-6 shrink-0">{letter}</span>
            <div class="flex-1 border-t border-base-200"></div>
          </div>
          <ul class="divide-y divide-base-200 rounded-xl border border-base-200 bg-base-100">
            {#each pages as page (page.slug)}
              <li>
                <a
                  href="/wiki/{encodeURIComponent(page.slug)}"
                  class="group flex items-center justify-between gap-3 px-4 py-2.5
                         hover:bg-base-200/50 transition-colors"
                >
                  <span class="flex items-center gap-2.5 min-w-0">
                    <FileText
                      size={14}
                      class="shrink-0 text-base-content/40 group-hover:text-primary transition-colors"
                    />
                    <span
                      class="truncate text-sm font-medium text-base-content group-hover:text-primary transition-colors"
                    >
                      {page.title}
                    </span>
                  </span>
                  <time
                    datetime={toDatetimeAttr(page.updated_at)}
                    title={formatDateTime(page.updated_at)}
                    class="shrink-0 text-xs text-base-content/40 flex items-center gap-1"
                  >
                    <Clock size={10} />
                    {formatTimeAgo(page.updated_at, 'short')}
                  </time>
                </a>
              </li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>
  {/if}
</div>
