<script lang="ts">
import { Command, Dialog } from 'bits-ui'
import { goto } from '$app/navigation'
import { page } from '$app/state'
import {
  Search,
  Home,
  FileText,
  Clock,
  FilePlus,
  Pencil,
  History,
  LayoutDashboard,
  KeyRound,
  Sun,
  Moon,
  HelpCircle,
  Info,
  LogIn,
  CornerDownLeft,
  Compass,
  Hash,
  Loader2
} from 'lucide-svelte'
import { commandPaletteStore } from '$lib/stores/command-palette.svelte.js'
import { aboutDialogStore } from '$lib/stores/about-dialog.svelte.js'
import { platformStore } from '$lib/stores/platform.svelte.js'
import { theme } from '$lib/stores/theme.svelte.js'
import { tocStore } from '$lib/stores/toc.svelte.js'
import { MIN_SEARCH_SUGGESTION_LENGTH } from '$lib/search-constants.js'
import type { SidebarItem } from '$lib/extensions/types.js'

interface PageSuggestion {
  slug: string
  title: string
}

let {
  user,
  extensionNavItems = [],
  homePageSlug = 'home'
}: {
  user?: App.Locals['user']
  extensionNavItems?: SidebarItem[]
  homePageSlug?: string
} = $props()

let query = $state('')
let suggestions = $state<PageSuggestion[]>([])
let loading = $state(false)
let fetchTimer: ReturnType<typeof setTimeout> | undefined
let abortController: AbortController | null = null
let requestId = 0

const currentWikiSlug = $derived.by(() => {
  if (page.url.pathname === '/') return homePageSlug
  const match = page.url.pathname.match(/^\/wiki\/([^/]+)$/)
  return match ? decodeURIComponent(match[1]) : null
})

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT' ||
    target.isContentEditable
  )
}

function handleGlobalKeydown(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    commandPaletteStore.toggle()
    return
  }

  if (
    event.key === 'e' &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    user &&
    currentWikiSlug &&
    !commandPaletteStore.isOpen &&
    !isTypingTarget(event.target) &&
    !document.querySelector('[role="dialog"], [role="alertdialog"]')
  ) {
    event.preventDefault()
    void goto(`/wiki/${encodeURIComponent(currentWikiSlug)}/edit`)
  }
}

function jumpToHeading(id: string) {
  runAndClose(() => {
    const heading = document.getElementById(id)
    if (!heading) return
    heading.scrollIntoView({ behavior: 'smooth', block: 'start' })
    const targetHash = `#${encodeURIComponent(id)}`
    if (window.location.hash !== targetHash) {
      void goto(targetHash, { shallow: true, replace: true, reset: false })
    }
  })
}

function resetSearch() {
  clearTimeout(fetchTimer)
  abortController?.abort()
  abortController = null
  query = ''
  suggestions = []
  loading = false
}

$effect(() => {
  if (!commandPaletteStore.isOpen) {
    resetSearch()
    return
  }

  const trimmed = query.trim()
  clearTimeout(fetchTimer)
  abortController?.abort()

  if (trimmed.length < MIN_SEARCH_SUGGESTION_LENGTH) {
    suggestions = []
    loading = false
    return
  }

  loading = true
  const id = ++requestId
  fetchTimer = setTimeout(async () => {
    const controller = new AbortController()
    abortController = controller
    try {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(trimmed)}&limit=8&suggestions=1`,
        {
          signal: controller.signal
        }
      )
      if (id !== requestId) return
      if (!res.ok) {
        suggestions = []
        return
      }
      const data = await res.json()
      if (id !== requestId) return
      suggestions = Array.isArray(data) ? data : []
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      if (id === requestId) suggestions = []
    } finally {
      if (id === requestId) loading = false
    }
  }, 150)

  return () => {
    clearTimeout(fetchTimer)
    abortController?.abort()
  }
})

function runAndClose(action: () => void | Promise<void>) {
  commandPaletteStore.close()
  void action()
}

function navigate(href: string) {
  runAndClose(() => goto(href))
}
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

<Dialog.Root
  open={commandPaletteStore.isOpen}
  onOpenChange={(next) => {
    if (next) commandPaletteStore.open()
    else commandPaletteStore.close()
  }}
>
  <Dialog.Portal>
    <Dialog.Overlay class="fixed inset-0 z-[100] bg-base-content/25 backdrop-blur-sm" />
    <Dialog.Content
      data-command-palette
      class="fixed left-1/2 top-[15vh] z-[101] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2
             overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-2xl focus:outline-none"
    >
      <Dialog.Title class="sr-only">Quick jump and commands</Dialog.Title>
      <Dialog.Description class="sr-only">
        Search wiki pages or run navigation and theme commands
      </Dialog.Description>

      <Command.Root label="Quick jump and commands" loop class="flex flex-col">
        <div class="flex items-center gap-2.5 border-b border-base-200 px-4 py-3">
          <Search size={16} class="shrink-0 text-base-content/45" />
          <Command.Input
            bind:value={query}
            placeholder="Jump to a page or run a command…"
            class="w-full bg-transparent text-sm text-base-content placeholder:text-base-content/40
                   focus:outline-none"
          />
          {#if loading}
            <Loader2 size={14} class="animate-spin text-primary shrink-0" />
          {/if}
          <kbd
            class="hidden sm:inline-block shrink-0 rounded border border-base-300 bg-base-200 px-1.5 py-0.5
                   font-mono text-[0.65rem] text-base-content/50"
          >
            Esc
          </kbd>
        </div>

        <Command.List class="max-h-80 overflow-y-auto p-2">
          <Command.Viewport>
            {#if suggestions.length === 0 && query.trim().length === 0}
              <Command.Empty class="py-8 text-center text-sm text-base-content/50">
                No matching pages or commands.
              </Command.Empty>
            {/if}

            {#if suggestions.length > 0}
              <Command.Group forceMount>
                <Command.GroupHeading
                  class="px-2.5 py-1.5 text-[0.65rem] font-bold uppercase tracking-widest text-base-content/40"
                >
                  Pages
                </Command.GroupHeading>
                <Command.GroupItems class="space-y-0.5">
                  {#each suggestions as item (item.slug)}
                    <Command.Item
                      value={`page:${item.slug}`}
                      keywords={[item.title, item.slug]}
                      forceMount
                      onSelect={() => navigate(`/wiki/${encodeURIComponent(item.slug)}`)}
                      class="flex cursor-pointer select-none items-center justify-between gap-2 rounded-lg
                             px-2.5 py-2 text-sm text-base-content/85 outline-none
                             data-[selected]:bg-primary/10 data-[selected]:text-primary"
                    >
                      <span class="flex items-center gap-2.5 min-w-0">
                        <FileText size={14} class="shrink-0 opacity-65" />
                        <span class="truncate font-medium">{item.title}</span>
                      </span>
                      <span class="shrink-0 font-mono text-xs opacity-50">{item.slug}</span>
                    </Command.Item>
                  {/each}
                </Command.GroupItems>
              </Command.Group>
            {/if}

            {#if query.trim().length > 0}
              <Command.Group forceMount>
                <Command.GroupItems class="space-y-0.5 mb-1">
                  <Command.Item
                    value={`search:${query.trim()}`}
                    forceMount
                    onSelect={() => navigate(`/search?q=${encodeURIComponent(query.trim())}`)}
                    class="flex cursor-pointer select-none items-center justify-between gap-2 rounded-lg
                           px-2.5 py-2 text-sm text-primary outline-none
                           data-[selected]:bg-primary/10"
                  >
                    <span class="flex items-center gap-2.5 min-w-0">
                      <Search size={14} class="shrink-0" />
                      <span class="truncate">Full-text search for “{query.trim()}”</span>
                    </span>
                    <CornerDownLeft size={13} class="shrink-0 opacity-60" />
                  </Command.Item>
                </Command.GroupItems>
              </Command.Group>
            {/if}

            {#if tocStore.entries.length > 0}
              <Command.Group>
                <Command.GroupHeading
                  class="px-2.5 py-1.5 text-[0.65rem] font-bold uppercase tracking-widest text-base-content/40"
                >
                  On this page
                </Command.GroupHeading>
                <Command.GroupItems class="space-y-0.5">
                  {#each tocStore.entries as entry (entry.id)}
                    <Command.Item
                      value={`heading:${entry.id}:${entry.text}`}
                      keywords={[entry.text, entry.id, 'section', 'heading']}
                      onSelect={() => jumpToHeading(entry.id)}
                      class="flex cursor-pointer select-none items-center gap-2 rounded-lg py-1.5 pr-2.5
                             text-sm text-base-content/80 outline-none
                             data-[selected]:bg-primary/10 data-[selected]:text-primary"
                      style="padding-left: {0.625 + Math.max(0, entry.level - 2) * 0.75}rem"
                    >
                      <Hash size={13} class="shrink-0 opacity-50" />
                      <span class="truncate">{entry.text}</span>
                    </Command.Item>
                  {/each}
                </Command.GroupItems>
              </Command.Group>

              <Command.Separator class="my-1.5 h-px bg-base-200" />
            {/if}

            <Command.Group>
              <Command.GroupHeading
                class="px-2.5 py-1.5 text-[0.65rem] font-bold uppercase tracking-widest text-base-content/40"
              >
                Navigation
              </Command.GroupHeading>
              <Command.GroupItems class="space-y-0.5">
                <Command.Item
                  value="Home"
                  keywords={['start', 'main', 'welcome']}
                  onSelect={() => navigate('/')}
                  class="flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2
                         text-sm text-base-content/85 outline-none
                         data-[selected]:bg-primary/10 data-[selected]:text-primary"
                >
                  <Home size={14} class="shrink-0 opacity-65" />
                  <span>Home</span>
                </Command.Item>

                <Command.Item
                  value="All pages"
                  keywords={['index', 'directory', 'browse', 'articles']}
                  onSelect={() => navigate('/pages')}
                  class="flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2
                         text-sm text-base-content/85 outline-none
                         data-[selected]:bg-primary/10 data-[selected]:text-primary"
                >
                  <FileText size={14} class="shrink-0 opacity-65" />
                  <span>All pages</span>
                </Command.Item>

                <Command.Item
                  value="Recent changes"
                  keywords={['activity', 'updates', 'history', 'log']}
                  onSelect={() => navigate('/recent')}
                  class="flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2
                         text-sm text-base-content/85 outline-none
                         data-[selected]:bg-primary/10 data-[selected]:text-primary"
                >
                  <Clock size={14} class="shrink-0 opacity-65" />
                  <span>Recent changes</span>
                </Command.Item>

                {#each extensionNavItems as extItem (extItem.href)}
                  <Command.Item
                    value={extItem.label}
                    keywords={['extension', extItem.href]}
                    onSelect={() => {
                      if (extItem.external) {
                        runAndClose(() => {
                          window.open(extItem.href, '_blank', 'noopener,noreferrer')
                        })
                      } else {
                        navigate(extItem.href)
                      }
                    }}
                    class="flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2
                           text-sm text-base-content/85 outline-none
                           data-[selected]:bg-primary/10 data-[selected]:text-primary"
                  >
                    <Compass size={14} class="shrink-0 opacity-65" />
                    <span>{extItem.label}</span>
                  </Command.Item>
                {/each}
              </Command.GroupItems>
            </Command.Group>

            <Command.Separator class="my-1.5 h-px bg-base-200" />

            <Command.Group>
              <Command.GroupHeading
                class="px-2.5 py-1.5 text-[0.65rem] font-bold uppercase tracking-widest text-base-content/40"
              >
                Actions
              </Command.GroupHeading>
              <Command.GroupItems class="space-y-0.5">
                {#if user}
                  <Command.Item
                    value="Create new page"
                    keywords={['add', 'write', 'article', 'new']}
                    onSelect={() => navigate('/wiki/new/edit')}
                    class="flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2
                           text-sm text-base-content/85 outline-none
                           data-[selected]:bg-primary/10 data-[selected]:text-primary"
                  >
                    <FilePlus size={14} class="shrink-0 opacity-65" />
                    <span>Create new page</span>
                  </Command.Item>

                  {#if currentWikiSlug}
                    <Command.Item
                      value="Edit this page"
                      keywords={['modify', 'update', currentWikiSlug]}
                      onSelect={() => navigate(`/wiki/${encodeURIComponent(currentWikiSlug)}/edit`)}
                      class="flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2
                             text-sm text-base-content/85 outline-none
                             data-[selected]:bg-primary/10 data-[selected]:text-primary"
                    >
                      <Pencil size={14} class="shrink-0 opacity-65" />
                      <span>Edit this page</span>
                    </Command.Item>
                  {/if}

                  {#if user.isAdmin}
                    <Command.Item
                      value="Admin dashboard"
                      keywords={['settings', 'users', 'backups', 'extensions', 'files']}
                      onSelect={() => navigate('/admin')}
                      class="flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2
                             text-sm text-base-content/85 outline-none
                             data-[selected]:bg-primary/10 data-[selected]:text-primary"
                    >
                      <LayoutDashboard size={14} class="shrink-0 opacity-65" />
                      <span>Admin dashboard</span>
                    </Command.Item>
                  {/if}

                  <Command.Item
                    value="Change password"
                    keywords={['account', 'security', 'reset', 'password']}
                    onSelect={() => navigate('/admin/change-password')}
                    class="flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2
                           text-sm text-base-content/85 outline-none
                           data-[selected]:bg-primary/10 data-[selected]:text-primary"
                  >
                    <KeyRound size={14} class="shrink-0 opacity-65" />
                    <span>Change password</span>
                  </Command.Item>
                {:else}
                  <Command.Item
                    value="Sign in"
                    keywords={['login', 'account', 'authenticate']}
                    onSelect={() => navigate('/login')}
                    class="flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2
                           text-sm text-base-content/85 outline-none
                           data-[selected]:bg-primary/10 data-[selected]:text-primary"
                  >
                    <LogIn size={14} class="shrink-0 opacity-65" />
                    <span>Sign in</span>
                  </Command.Item>
                {/if}

                {#if currentWikiSlug}
                  <Command.Item
                    value="View page history"
                    keywords={['revisions', 'diff', 'versions', currentWikiSlug]}
                    onSelect={() =>
                      navigate(`/wiki/${encodeURIComponent(currentWikiSlug)}/history`)}
                    class="flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2
                           text-sm text-base-content/85 outline-none
                           data-[selected]:bg-primary/10 data-[selected]:text-primary"
                  >
                    <History size={14} class="shrink-0 opacity-65" />
                    <span>View page history</span>
                  </Command.Item>
                {/if}

                <Command.Item
                  value="Toggle dark / light theme"
                  keywords={['mode', 'appearance', 'dark', 'light', 'color']}
                  onSelect={() => runAndClose(() => theme.toggle())}
                  class="flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2
                         text-sm text-base-content/85 outline-none
                         data-[selected]:bg-primary/10 data-[selected]:text-primary"
                >
                  {#if theme.isDark}
                    <Sun size={14} class="shrink-0 opacity-65" />
                  {:else}
                    <Moon size={14} class="shrink-0 opacity-65" />
                  {/if}
                  <span>Toggle {theme.isDark ? 'light' : 'dark'} theme</span>
                </Command.Item>

                <Command.Item
                  value="Help"
                  keywords={['docs', 'markdown', 'guide', 'syntax']}
                  onSelect={() => navigate('/wiki/help')}
                  class="flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2
                         text-sm text-base-content/85 outline-none
                         data-[selected]:bg-primary/10 data-[selected]:text-primary"
                >
                  <HelpCircle size={14} class="shrink-0 opacity-65" />
                  <span>Help</span>
                </Command.Item>

                <Command.Item
                  value="About Simple-Wiki"
                  keywords={['version', 'build', 'info']}
                  onSelect={() => runAndClose(() => aboutDialogStore.show())}
                  class="flex cursor-pointer select-none items-center gap-2.5 rounded-lg px-2.5 py-2
                         text-sm text-base-content/85 outline-none
                         data-[selected]:bg-primary/10 data-[selected]:text-primary"
                >
                  <Info size={14} class="shrink-0 opacity-65" />
                  <span>About Simple-Wiki</span>
                </Command.Item>
              </Command.GroupItems>
            </Command.Group>
          </Command.Viewport>
        </Command.List>

        {#if !platformStore.isTouch}
          <div
            class="hidden sm:flex items-center justify-between border-t border-base-200 bg-base-200/40 px-4 py-2
                   text-[0.7rem] text-base-content/45"
          >
            <span>↑↓ Navigate · ↵ Select</span>
            <span>{platformStore.shortcut('K')}</span>
          </div>
        {/if}
      </Command.Root>
    </Dialog.Content>
  </Dialog.Portal>
</Dialog.Root>
