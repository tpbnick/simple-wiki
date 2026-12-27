<script lang="ts">
import { tick } from 'svelte'
import { page } from '$app/state'
import { mountWikiLightbox, closeActiveWikiLightbox } from '$lib/actions/wikiLightbox.js'
import { mountArticleEnhancements } from '$lib/actions/articleEnhancements.js'
import { createExtensionArticleMountController } from '$lib/extensions/client-mount.js'

interface Props {
  html: string
  /** Preloaded slug list — skips /api/pages/slugs (editor preview). */
  existingPageSlugs?: string[]
  /** When true (editor live preview), omits `#` heading anchor links. */
  isPreview?: boolean
}

let { html, existingPageSlugs, isPreview = false }: Props = $props()
let container = $state<HTMLDivElement | null>(null)
let detachLightbox: (() => void) | undefined
let detachHighlights: (() => void) | undefined
let detachEnhancements: (() => void) | undefined
const extensionMounts = createExtensionArticleMountController()
const enabledExtensionIds = $derived(
  Array.isArray(page.data.enabledExtensionIds)
    ? page.data.enabledExtensionIds.filter((id): id is string => typeof id === 'string')
    : []
)

function attachFootnoteHighlights(root: HTMLElement): () => void {
  const links = root.querySelectorAll<HTMLAnchorElement>(
    'a[data-footnote-ref], a[data-footnote-backref]'
  )
  const handlers: Array<{ el: HTMLAnchorElement; fn: () => void }> = []

  for (const link of links) {
    const fn = () => {
      const targetId = link.getAttribute('href')?.slice(1)
      if (!targetId) return
      const target = root.querySelector<HTMLElement>(`#${CSS.escape(targetId)}`)
      if (!target) return
      target.classList.remove('wiki-fn-highlight')
      void target.offsetWidth // force reflow to restart animation
      target.classList.add('wiki-fn-highlight')
    }
    link.addEventListener('click', fn)
    handlers.push({ el: link, fn })
  }

  return () => {
    for (const { el, fn } of handlers) el.removeEventListener('click', fn)
  }
}

$effect.pre(() => {
  html
  enabledExtensionIds
  const root = container
  if (!root) return

  extensionMounts.detachForHtmlSwap(root)
})

$effect(() => {
  html
  enabledExtensionIds
  const root = container
  if (!root) return

  let cancelled = false

  void tick().then(() => {
    if (cancelled || !container) return

    detachLightbox?.()
    detachHighlights?.()
    detachEnhancements?.()

    detachLightbox = mountWikiLightbox(container)
    detachHighlights = attachFootnoteHighlights(container)
    detachEnhancements = mountArticleEnhancements(container, { headingAnchors: !isPreview })
    extensionMounts.sync(container, () => cancelled, enabledExtensionIds)
  })

  return () => {
    cancelled = true
    detachLightbox?.()
    detachHighlights?.()
    detachEnhancements?.()
    closeActiveWikiLightbox()
    detachLightbox = undefined
    detachHighlights = undefined
    detachEnhancements = undefined
  }
})

$effect(() => {
  return () => {
    extensionMounts.destroy()
  }
})
</script>

<div
  bind:this={container}
  data-wiki-page-slugs={existingPageSlugs ? JSON.stringify(existingPageSlugs) : undefined}
  class="wiki-content wiki-article-body
         prose prose-base max-w-none
         prose-headings:font-bold prose-headings:tracking-tight
         prose-headings:text-base-content
         prose-a:no-underline prose-a:text-primary
         prose-pre:bg-transparent prose-pre:p-0 prose-pre:m-0
         prose-code:text-base-content prose-code:text-sm"
>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html html}
</div>
