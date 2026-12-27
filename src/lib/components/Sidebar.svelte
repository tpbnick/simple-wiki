<script lang="ts">
import { Dialog } from 'bits-ui'
import { afterNavigate, goto } from '$app/navigation'
import { page } from '$app/state'
import { onMount } from 'svelte'
import { Home, FileText, Clock, Compass } from 'lucide-svelte'
import { tocStore } from '$lib/stores/toc.svelte.js'
import { sidebarStore } from '$lib/stores/sidebar.svelte.js'
import type { SidebarItem } from '$lib/extensions/types.js'
import type { TocEntry } from '$lib/markdown/index.js'

interface Props {
  extensionNavItems?: SidebarItem[]
  initialTocEntries?: TocEntry[]
  homePageSlug?: string
}

let { extensionNavItems = [], initialTocEntries = [], homePageSlug = 'home' }: Props = $props()

const tocEntries = $derived(tocStore.entries.length > 0 ? tocStore.entries : initialTocEntries)

function getActiveHeadingOffset(): number {
  return Math.round(Math.min(180, Math.max(120, window.innerHeight * 0.22)))
}

let activeId = $state<string | null>(null)
let retryTimer: ReturnType<typeof setTimeout> | null = null
let detachScrollSpy: (() => void) | null = null
let pinnedId: string | null = null
let pinnedUntil = 0

function clearPinnedHeading() {
  pinnedId = null
  pinnedUntil = 0
}

function resolveActiveHeadingId(headings: HTMLElement[]): string | null {
  if (headings.length === 0) return null

  const maxScroll = document.documentElement.scrollHeight - window.innerHeight
  if (window.scrollY <= 8) return headings[0].id
  if (maxScroll > 8 && window.scrollY >= maxScroll - 4) {
    return headings[headings.length - 1].id
  }

  const activeOffset = getActiveHeadingOffset()
  let current = headings[0].id
  for (const heading of headings) {
    if (heading.getBoundingClientRect().top <= activeOffset) {
      current = heading.id
    } else {
      break
    }
  }
  return current
}

function setupScrollSpy(entries: typeof tocStore.entries, attempt = 0) {
  detachScrollSpy?.()
  detachScrollSpy = null
  if (retryTimer) {
    clearTimeout(retryTimer)
    retryTimer = null
  }
  if (entries.length === 0) {
    activeId = null
    return
  }

  const ids = entries.map((entry) => entry.id)
  const headings = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[]

  if (headings.length === 0) {
    activeId = null
    if (attempt < 5) {
      retryTimer = setTimeout(() => setupScrollSpy(entries, attempt + 1), 100)
    }
    return
  }

  let scrollRafId: number | null = null

  const update = () => {
    scrollRafId = null
    if (pinnedId) {
      if (Date.now() < pinnedUntil) {
        activeId = pinnedId
        return
      }
      pinnedId = null
    }
    activeId = resolveActiveHeadingId(headings)
  }

  const scheduleUpdate = () => {
    if (scrollRafId === null) {
      scrollRafId = requestAnimationFrame(update)
    }
  }

  const onUserScrollIntent = () => {
    if (pinnedId) {
      clearPinnedHeading()
      scheduleUpdate()
    }
  }

  const onKeyIntent = (event: KeyboardEvent) => {
    if (
      pinnedId &&
      (event.key === 'ArrowDown' ||
        event.key === 'ArrowUp' ||
        event.key === 'PageDown' ||
        event.key === 'PageUp' ||
        event.key === 'Home' ||
        event.key === 'End' ||
        event.key === ' ')
    ) {
      clearPinnedHeading()
      scheduleUpdate()
    }
  }

  update()
  window.addEventListener('scroll', scheduleUpdate, { passive: true })
  window.addEventListener('resize', scheduleUpdate, { passive: true })
  window.addEventListener('wheel', onUserScrollIntent, { passive: true })
  window.addEventListener('touchmove', onUserScrollIntent, { passive: true })
  window.addEventListener('keydown', onKeyIntent)

  detachScrollSpy = () => {
    if (scrollRafId !== null) cancelAnimationFrame(scrollRafId)
    window.removeEventListener('scroll', scheduleUpdate)
    window.removeEventListener('resize', scheduleUpdate)
    window.removeEventListener('wheel', onUserScrollIntent)
    window.removeEventListener('touchmove', onUserScrollIntent)
    window.removeEventListener('keydown', onKeyIntent)
  }
}

$effect(() => {
  const entries = tocEntries
  let rafId: number | null = null
  if (typeof window !== 'undefined') {
    rafId = requestAnimationFrame(() => {
      rafId = null
      setupScrollSpy(entries)
    })
  }
  return () => {
    if (rafId !== null) cancelAnimationFrame(rafId)
    detachScrollSpy?.()
    detachScrollSpy = null
    if (retryTimer) {
      clearTimeout(retryTimer)
      retryTimer = null
    }
  }
})

function getActiveParentId(entries: typeof tocStore.entries, active: string | null) {
  if (!active) return null
  const idx = entries.findIndex((entry) => entry.id === active)
  if (idx < 0) return null
  if (entries[idx].level <= 2) return null
  for (let i = idx - 1; i >= 0; i--) {
    if (entries[i].level <= 2) return entries[i].id
  }
  return null
}

function closeMobileToc() {
  sidebarStore.closeMobile()
}

function scrollToHeading(id: string, mobile: boolean, event: MouseEvent) {
  event.preventDefault()
  scrollToId(id)
  if (mobile) {
    requestAnimationFrame(() => closeMobileToc())
  }
}

function scrollToId(id: string, updateHash = true) {
  const scroll = () => {
    const heading = document.getElementById(id)
    if (!heading) return false
    pinnedId = id
    pinnedUntil = Date.now() + 700
    activeId = id
    heading.scrollIntoView({ behavior: 'smooth', block: 'start' })
    const targetHash = `#${encodeURIComponent(id)}`
    if (updateHash && window.location.hash !== targetHash) {
      void goto(targetHash, { shallow: true, replace: true, reset: false })
    }
    return true
  }
  if (scroll()) return
  requestAnimationFrame(() => {
    scroll()
  })
}

function scrollToLocationHash() {
  const raw = window.location.hash.slice(1)
  if (!raw) return
  let id: string
  try {
    id = decodeURIComponent(raw)
  } catch {
    id = raw
  }
  if (id) scrollToId(id, false)
}

onMount(() => {
  sidebarStore.init()
  scrollToLocationHash()
})

afterNavigate((navigation) => {
  if (navigation.shallow) return
  clearPinnedHeading()
  sidebarStore.closeMobile()
  scrollToLocationHash()
})

const hasToc = $derived(tocEntries.length > 0)
const hasExtensionNav = $derived(extensionNavItems.length > 0)
const mobileOpen = $derived(sidebarStore.isMobileOpen)
</script>

{#snippet tocNav(mobile: boolean)}
  <nav aria-label="Table of contents">
    <ul class="space-y-0">
      {#each tocEntries as entry}
        {const isActive = $derived(activeId === entry.id)}
        {const parentId = $derived(getActiveParentId(tocEntries, activeId))}
        {const isActiveParent = $derived(entry.id === parentId)}
        {const showBullet = $derived(entry.level <= 2 || isActive || isActiveParent)}
        <li>
          <a
            href="#{entry.id}"
            onclick={(event) => scrollToHeading(entry.id, mobile, event)}
            class="w-full text-left leading-snug transition-colors duration-150 block
                   {entry.level === 1
              ? 'py-2 px-2 text-[1.05rem] font-semibold'
              : entry.level === 2
                ? 'py-1.5 px-2 text-[0.9375rem] font-medium flex items-start gap-2'
                : entry.level === 3
                  ? 'py-1 pl-5 pr-2 text-[0.875rem] flex items-start gap-2'
                  : 'py-0.5 pl-8 pr-2 text-[0.825rem] flex items-start gap-2'}
                   {isActive
              ? 'text-primary'
              : isActiveParent
                ? 'text-base-content/80'
                : 'text-base-content/60 hover:text-base-content/90'}"
          >
            {#if entry.level >= 2}
              <span
                aria-hidden="true"
                class="inline-flex items-center justify-center shrink-0 h-[1.375em] w-2 transition-opacity
                       {showBullet ? 'opacity-100' : 'opacity-0'}
                       {isActive ? 'text-primary' : 'text-base-content/45'}"
              >
                <span
                  class={[
                    'rounded-full bg-current',
                    entry.level === 2 ? 'w-[5px] h-[5px]' : 'w-1 h-1'
                  ]}
                ></span>
              </span>
            {/if}
            <span>{entry.text}</span>
          </a>
        </li>
      {/each}
    </ul>
  </nav>
{/snippet}

{#snippet sidebarContent(mobile: boolean)}
  <div class={hasToc ? 'mb-6 pb-5 border-b border-base-200' : ''}>
    <p
      class="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-base-content/40 mb-2.5 px-2"
    >
      Explore
    </p>
    <nav aria-label="Wiki navigation">
      <ul class="space-y-0.5">
        <li>
          <a
            href="/"
            class={[
              'nav-link',
              (page.url.pathname === '/' ||
                page.url.pathname === `/wiki/${encodeURIComponent(homePageSlug)}`) &&
                'active'
            ]}
            onclick={mobile ? () => closeMobileToc() : undefined}
          >
            <Home size={14} class="shrink-0 opacity-70" />
            <span>Home</span>
          </a>
        </li>
        <li>
          <a
            href="/pages"
            class={['nav-link', page.url.pathname === '/pages' && 'active']}
            onclick={mobile ? () => closeMobileToc() : undefined}
          >
            <FileText size={14} class="shrink-0 opacity-70" />
            <span>All pages</span>
          </a>
        </li>
        <li>
          <a
            href="/recent"
            class={['nav-link', page.url.pathname === '/recent' && 'active']}
            onclick={mobile ? () => closeMobileToc() : undefined}
          >
            <Clock size={14} class="shrink-0 opacity-70" />
            <span>Recent changes</span>
          </a>
        </li>
        {#if hasExtensionNav}
          {#each extensionNavItems as item (item.href)}
            <li>
              <a
                href={item.href}
                target={item.external ? '_blank' : undefined}
                rel={item.external ? 'noopener noreferrer' : undefined}
                class={[
                  'nav-link',
                  !item.external && page.url.pathname.startsWith(item.href) && 'active'
                ]}
                onclick={mobile ? () => closeMobileToc() : undefined}
              >
                <Compass size={14} class="shrink-0 opacity-70" />
                <span>{item.label}</span>
              </a>
            </li>
          {/each}
        {/if}
      </ul>
    </nav>
  </div>
  {#if hasToc}
    <div>
      <p
        class="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-base-content/40 mb-3 px-2"
      >
        On this page
      </p>
      {@render tocNav(mobile)}
    </div>
  {/if}
{/snippet}

<!-- Desktop sidebar -->
<aside
  class={[
    'wiki-sidebar shrink-0 hidden lg:block',
    !sidebarStore.isDesktopOpen && 'wiki-sidebar--collapsed'
  ]}
>
  <div
    class="sticky top-14 overflow-y-auto py-6 px-4"
    style="height: calc(100vh - 3.5rem); width: 15rem;"
  >
    {@render sidebarContent(false)}
  </div>
</aside>

<!-- Mobile sidebar drawer (Bits UI Dialog with focus trap & scroll lock) -->
<Dialog.Root
  open={mobileOpen}
  onOpenChange={(next) => {
    if (!next) closeMobileToc()
  }}
>
  <Dialog.Portal>
    <Dialog.Overlay class="lg:hidden fixed inset-0 z-[95] bg-base-content/20 backdrop-blur-sm" />
    <Dialog.Content
      class="lg:hidden fixed left-0 top-14 bottom-0 z-[96] w-72 max-w-[85vw] bg-base-100
             border-r border-base-300 shadow-xl overflow-y-auto py-6 px-4 focus:outline-none"
    >
      <Dialog.Title class="sr-only">Navigation</Dialog.Title>
      {@render sidebarContent(true)}
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
