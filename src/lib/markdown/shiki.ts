import {
  createHighlighterCore,
  type HighlighterCore,
  type LanguageRegistration
} from '@shikijs/core'
import { createJavaScriptRegexEngine } from '@shikijs/engine-javascript'
import githubDark from '@shikijs/themes/github-dark'
import githubLight from '@shikijs/themes/github-light'
import { visit } from 'unist-util-visit'
import type { Element, ElementContent, Root as HastRoot } from 'hast'

const LANGUAGE_PREFIX = /^language-/

type LangLoader = () => Promise<{ default: LanguageRegistration[] }>

/** Curated wiki languages loaded lazily on demand (keeps client & server bundles tiny). */
const LANG_LOADERS: Record<string, LangLoader> = {
  bash: () => import('@shikijs/langs/bash'),
  c: () => import('@shikijs/langs/c'),
  cpp: () => import('@shikijs/langs/cpp'),
  csharp: () => import('@shikijs/langs/csharp'),
  css: () => import('@shikijs/langs/css'),
  diff: () => import('@shikijs/langs/diff'),
  docker: () => import('@shikijs/langs/docker'),
  go: () => import('@shikijs/langs/go'),
  graphql: () => import('@shikijs/langs/graphql'),
  html: () => import('@shikijs/langs/html'),
  ini: () => import('@shikijs/langs/ini'),
  java: () => import('@shikijs/langs/java'),
  javascript: () => import('@shikijs/langs/javascript'),
  json: () => import('@shikijs/langs/json'),
  jsx: () => import('@shikijs/langs/jsx'),
  kotlin: () => import('@shikijs/langs/kotlin'),
  lua: () => import('@shikijs/langs/lua'),
  makefile: () => import('@shikijs/langs/makefile'),
  markdown: () => import('@shikijs/langs/markdown'),
  php: () => import('@shikijs/langs/php'),
  python: () => import('@shikijs/langs/python'),
  ruby: () => import('@shikijs/langs/ruby'),
  rust: () => import('@shikijs/langs/rust'),
  scss: () => import('@shikijs/langs/scss'),
  sql: () => import('@shikijs/langs/sql'),
  svelte: () => import('@shikijs/langs/svelte'),
  toml: () => import('@shikijs/langs/toml'),
  tsx: () => import('@shikijs/langs/tsx'),
  typescript: () => import('@shikijs/langs/typescript'),
  xml: () => import('@shikijs/langs/xml'),
  yaml: () => import('@shikijs/langs/yaml')
}

const LANG_ALIASES: Record<string, string> = {
  sh: 'bash',
  shell: 'bash',
  shellscript: 'bash',
  zsh: 'bash',
  'c++': 'cpp',
  cc: 'cpp',
  cxx: 'cpp',
  cs: 'csharp',
  'c#': 'csharp',
  dockerfile: 'docker',
  golang: 'go',
  gql: 'graphql',
  htm: 'html',
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  jsonc: 'json',
  kt: 'kotlin',
  make: 'makefile',
  md: 'markdown',
  py: 'python',
  rb: 'ruby',
  rs: 'rust',
  ts: 'typescript',
  mts: 'typescript',
  cts: 'typescript',
  yml: 'yaml'
}

let highlighterPromise: Promise<HighlighterCore> | null = null
const loadedLangs = new Set<string>()
const loadingLangs = new Map<string, Promise<void>>()

function getHighlighter(): Promise<HighlighterCore> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighterCore({
      themes: [githubLight, githubDark],
      langs: [],
      engine: createJavaScriptRegexEngine({ forgiving: true })
    })
  }
  return highlighterPromise
}

async function ensureLanguageLoaded(
  highlighter: HighlighterCore,
  rawLang: string
): Promise<string> {
  const canonical = LANG_ALIASES[rawLang] ?? rawLang
  const loader = LANG_LOADERS[canonical]
  if (!loader) return 'text'

  if (!loadedLangs.has(canonical)) {
    let pending = loadingLangs.get(canonical)
    if (!pending) {
      pending = loader()
        .then(async (mod) => {
          await highlighter.loadLanguage(mod.default)
          loadedLangs.add(canonical)
        })
        .finally(() => {
          loadingLangs.delete(canonical)
        })
      loadingLangs.set(canonical, pending)
    }
    await pending
  }

  return canonical
}

function extractText(node: ElementContent): string {
  if (node.type === 'text') return node.value
  if (node.type === 'element') return node.children.map(extractText).join('')
  return ''
}

function extractLanguage(codeEl: Element): string | null {
  const classes: unknown = codeEl.properties?.className
  const list = Array.isArray(classes)
    ? classes
    : typeof classes === 'string'
      ? classes.split(/\s+/)
      : []

  for (const cls of list) {
    if (typeof cls === 'string' && LANGUAGE_PREFIX.test(cls)) {
      const lang = cls.replace(LANGUAGE_PREFIX, '').trim().toLowerCase()
      if (lang) return lang
    }
  }
  return null
}

/**
 * Lightweight async rehype plugin backed by Shiki's pure-JS regex engine (no Oniguruma WASM).
 * Loads only the languages actually present in a document on demand, and falls back to plain
 * text for unrecognized languages.
 */
export function rehypeWikiShiki() {
  return async (tree: HastRoot) => {
    const blocks: Array<{
      parent: { children: ElementContent[] }
      index: number
      rawLang: string
      code: string
    }> = []

    visit(tree, 'element', (node: Element, index, parent) => {
      if (node.tagName !== 'pre' || !parent || typeof index !== 'number') return
      const codeEl = node.children.find(
        (child): child is Element => child.type === 'element' && child.tagName === 'code'
      )
      if (!codeEl) return

      const rawLang = extractLanguage(codeEl)
      if (!rawLang) return

      const rawCode = codeEl.children.map(extractText).join('')
      const code = rawCode.endsWith('\n') ? rawCode.slice(0, -1) : rawCode
      blocks.push({
        parent: parent as { children: ElementContent[] },
        index,
        rawLang,
        code
      })
    })

    if (blocks.length === 0) return

    const highlighter = await getHighlighter()
    const uniqueRawLangs = [...new Set(blocks.map((b) => b.rawLang))]
    const resolvedEntries = await Promise.all(
      uniqueRawLangs.map(
        async (raw) => [raw, await ensureLanguageLoaded(highlighter, raw)] as const
      )
    )
    const resolvedMap = new Map(resolvedEntries)

    for (const block of blocks) {
      const lang = resolvedMap.get(block.rawLang) ?? 'text'
      const hast = highlighter.codeToHast(block.code, {
        lang,
        themes: { light: 'github-light', dark: 'github-dark' },
        cssVariablePrefix: '--shiki-',
        defaultColor: false
      })

      const replacement = hast.children.find(
        (child): child is Element => child.type === 'element' && child.tagName === 'pre'
      )
      if (replacement) {
        block.parent.children[block.index] = replacement
      }
    }
  }
}
