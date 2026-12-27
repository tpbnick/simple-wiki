import { goto } from '$app/navigation'
import { copyTextToClipboard } from '$lib/clipboard.js'

const COPY_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>'

const CHECK_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>'

export interface ArticleEnhancementsOptions {
  /** Whether to inject hover `#` heading anchors that update/copy the URL hash. Defaults to `true`. */
  headingAnchors?: boolean
}

/**
 * Enhances rendered wiki article HTML with:
 * - Copy-to-clipboard buttons on fenced code blocks (`<pre><code>`)
 * - Subtle `#` anchor links on headings (`h2[id], h3[id], h4[id]`) that copy the direct section URL
 */
export function mountArticleEnhancements(
  root: HTMLElement,
  options: ArticleEnhancementsOptions = {}
): () => void {
  const { headingAnchors = true } = options
  const cleanups: Array<() => void> = []
  const timers = new Set<ReturnType<typeof setTimeout>>()

  // 1. Copy buttons on code blocks
  const preBlocks = root.querySelectorAll<HTMLPreElement>('pre')
  for (const pre of preBlocks) {
    const code = pre.querySelector('code')
    if (!code || pre.querySelector('.wiki-code-copy')) continue

    pre.classList.add('wiki-code-block')

    const btn = document.createElement('button')
    btn.type = 'button'
    btn.className = 'wiki-code-copy'
    btn.setAttribute('aria-label', 'Copy code')
    btn.innerHTML = `${COPY_ICON}<span>Copy</span>`

    const onClick = async () => {
      const text = code.textContent ?? ''
      const copied = await copyTextToClipboard(text)
      if (!copied) return

      btn.dataset.copied = 'true'
      btn.setAttribute('aria-label', 'Copied')
      btn.innerHTML = `${CHECK_ICON}<span>Copied</span>`

      const timer = setTimeout(() => {
        timers.delete(timer)
        delete btn.dataset.copied
        btn.setAttribute('aria-label', 'Copy code')
        btn.innerHTML = `${COPY_ICON}<span>Copy</span>`
      }, 1800)
      timers.add(timer)
    }

    btn.addEventListener('click', onClick)
    pre.appendChild(btn)

    cleanups.push(() => {
      btn.removeEventListener('click', onClick)
      btn.remove()
      pre.classList.remove('wiki-code-block')
    })
  }

  // 2. Hover `#` anchor links on headings (disabled in live editor preview)
  if (headingAnchors) {
    const headings = root.querySelectorAll<HTMLElement>('h2[id], h3[id], h4[id]')
    for (const heading of headings) {
      const id = heading.id
      if (!id || heading.querySelector('.wiki-heading-anchor')) continue

      heading.classList.add('wiki-heading-has-anchor')

      const anchor = document.createElement('a')
      anchor.className = 'wiki-heading-anchor'
      anchor.href = `#${encodeURIComponent(id)}`
      anchor.setAttribute('aria-label', `Copy link to section ${heading.textContent?.trim() ?? ''}`)
      anchor.textContent = '#'

      const onClick = async (event: MouseEvent) => {
        event.preventDefault()
        const targetHash = `#${encodeURIComponent(id)}`
        const url = `${window.location.origin}${window.location.pathname}${targetHash}`
        if (window.location.hash !== targetHash) {
          // eslint-disable-next-line svelte/no-navigation-without-resolve
          void goto(targetHash, { shallow: true, replace: true, reset: false })
        }
        heading.scrollIntoView({ behavior: 'smooth', block: 'start' })

        const copied = await copyTextToClipboard(url)
        if (!copied) return

        anchor.dataset.copied = 'true'
        anchor.textContent = '✓'
        const timer = setTimeout(() => {
          timers.delete(timer)
          delete anchor.dataset.copied
          anchor.textContent = '#'
        }, 1500)
        timers.add(timer)
      }

      anchor.addEventListener('click', onClick)
      heading.appendChild(anchor)

      cleanups.push(() => {
        anchor.removeEventListener('click', onClick)
        anchor.remove()
        heading.classList.remove('wiki-heading-has-anchor')
      })
    }
  }

  return () => {
    for (const timer of timers) clearTimeout(timer)
    timers.clear()
    for (const cleanup of cleanups) cleanup()
  }
}
