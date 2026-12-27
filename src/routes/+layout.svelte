<script lang="ts">
import '../app.css'
import.meta.glob('../../extensions/*/styles/*.css', { eager: true })
import { onMount } from 'svelte'
import Header from '$lib/components/Header.svelte'
import Sidebar from '$lib/components/Sidebar.svelte'
import { theme } from '$lib/stores/theme.svelte.js'
import { settingsStore } from '$lib/stores/settings.svelte.js'
import { platformStore } from '$lib/stores/platform.svelte.js'
import { tocStore } from '$lib/stores/toc.svelte.js'
import { sidebarStore } from '$lib/stores/sidebar.svelte.js'
import {
  shouldShowReaderSidebar,
  isReaderViewPath,
  readerTocEntryCount,
  tocEntriesFromPageData
} from '$lib/reader-view.js'
import { page } from '$app/state'
import { browser } from '$app/env'
import { Tooltip } from 'bits-ui'
import AboutDialog from '$lib/components/AboutDialog.svelte'
import CommandPalette from '$lib/components/CommandPalette.svelte'
import { aboutDialogStore } from '$lib/stores/about-dialog.svelte.js'
import type { LayoutData } from './$types'

interface Props {
  data: LayoutData
  children: import('svelte').Snippet
}

let { data, children }: Props = $props()

onMount(() => {
  theme.init()
  settingsStore.init()
  platformStore.init()
})

$effect(() => {
  if (!browser) return
  settingsStore.fontId
  settingsStore.sizeId
  settingsStore.readingWidth
  settingsStore.applyToDocument()
})

const isReaderView = $derived(isReaderViewPath(page.url.pathname))
const pageTocEntries = $derived(isReaderView ? (tocEntriesFromPageData(page.data) ?? []) : [])
const extensionNavCount = $derived(data.sidebarItems.length + 1)
const tocEntryCount = $derived(
  readerTocEntryCount(page.url.pathname, page.data, tocStore.entries.length)
)
const showSidebar = $derived(
  shouldShowReaderSidebar(page.url.pathname, tocEntryCount, extensionNavCount)
)

$effect.pre(() => {
  sidebarStore.setEnabled(isReaderView)
  if (!isReaderView) {
    tocStore.clear()
    return
  }
  const toc = tocEntriesFromPageData(page.data)
  if (toc) tocStore.set(toc)
})
</script>

<Tooltip.Provider delayDuration={300} ignoreNonKeyboardFocus>
  <div class="min-h-screen flex flex-col bg-base-200">
    <a href="#main-content" class="skip-link">Skip to content</a>
    <Header user={data.user} initialTheme={data.theme} />

    <div class="flex flex-1 min-h-0 w-full">
      {#if showSidebar}
        <Sidebar
          extensionNavItems={data.sidebarItems}
          initialTocEntries={pageTocEntries}
          homePageSlug={data.homePageSlug}
        />
      {/if}

      <main id="main-content" class="flex-1 min-w-0 bg-base-100">
        {@render children()}
      </main>
    </div>
  </div>

  <CommandPalette
    user={data.user}
    extensionNavItems={data.sidebarItems}
    homePageSlug={data.homePageSlug}
  />
  <AboutDialog open={aboutDialogStore.isOpen} onClose={() => aboutDialogStore.close()} />
</Tooltip.Provider>
