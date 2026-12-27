import { visit } from 'unist-util-visit'
import type { Root, Text, HTML, Paragraph, PhrasingContent } from 'mdast'
import { toString } from 'mdast-util-to-string'
import { getRenderContext } from '$lib/markdown/render-context.js'
import { escapeHtml } from '$lib/html.js'
import { parseTemplateBody } from '$lib/templates/param-string.js'

export type TemplateResolver = (name: string, params: Record<string, string>) => string | null

/** Finds balanced `{{...}}` template spans, allowing single `{`/`}` and nested `{{...}}`. */
function findBalancedTemplates(text: string): Array<{ start: number; end: number; inner: string }> {
  const spans: Array<{ start: number; end: number; inner: string }> = []
  let i = 0

  while (i < text.length) {
    const open = text.indexOf('{{', i)
    if (open === -1) break

    // Skip triple-brace `{{{...}}}` template parameter syntax so literal placeholders
    // inside substituted values are not misparsed as missing `{{...}}` templates.
    if (text[open + 2] === '{') {
      let runEnd = open + 2
      while (text[runEnd] === '{') runEnd += 1
      i = runEnd
      continue
    }

    let depth = 1
    let j = open + 2
    while (j < text.length && depth > 0) {
      if (text[j] === '{' && text[j + 1] === '{') {
        depth += 1
        j += 2
      } else if (text[j] === '}' && text[j + 1] === '}') {
        depth -= 1
        if (depth === 0) {
          spans.push({ start: open, end: j + 2, inner: text.slice(open + 2, j) })
          i = j + 2
          break
        }
        j += 2
      } else {
        j += 1
      }
    }

    if (depth > 0) {
      i = open + 2
    }
  }

  return spans
}

function serializePhrasing(nodes: PhrasingContent[]): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case 'text':
          return node.value
        case 'link':
          return `[${serializePhrasing(node.children)}](${node.url})`
        case 'emphasis':
          return `*${serializePhrasing(node.children)}*`
        case 'strong':
          return `**${serializePhrasing(node.children)}**`
        case 'inlineCode':
          return `\`${node.value}\``
        default:
          return toString(node)
      }
    })
    .join('')
}

function paragraphToText(paragraph: Paragraph): string {
  return serializePhrasing(paragraph.children)
}

function parseTemplate(raw: string): { name: string; params: Record<string, string> } {
  return parseTemplateBody(raw)
}

function toTemplateHtml(
  name: string,
  params: Record<string, string>,
  rawTemplate: string,
  resolveTemplate: TemplateResolver
): HTML {
  const rendered = resolveTemplate(name, params)
  if (rendered != null) {
    return { type: 'html', value: rendered }
  }

  return {
    type: 'html',
    value: `<span class="template-missing" title="Template not found">{{${escapeHtml(rawTemplate)}}}</span>`
  }
}

function containsInlineCode(node: PhrasingContent): boolean {
  if (node.type === 'inlineCode') return true
  if ('children' in node && Array.isArray(node.children)) {
    return (node.children as PhrasingContent[]).some(containsInlineCode)
  }
  return false
}

/**
 * Replaces `{{Template|key=value}}` syntax with rendered HTML.
 */
export function remarkTemplates() {
  return (tree: Root) => {
    const { templateResolver = () => null } = getRenderContext()

    visit(tree, 'paragraph', (paragraph: Paragraph, index, parent) => {
      if (!parent || index == null) return

      const hasInlineCode = paragraph.children.some(containsInlineCode)
      const text = paragraphToText(paragraph)
      const trimmed = text.trim()

      if (!hasInlineCode && trimmed.startsWith('{{') && trimmed.endsWith('}}')) {
        const spans = findBalancedTemplates(trimmed)
        if (spans.length === 1 && spans[0].start === 0 && spans[0].end === trimmed.length) {
          const { name, params } = parseTemplate(spans[0].inner)
          parent.children.splice(
            index,
            1,
            toTemplateHtml(name, params, spans[0].inner, templateResolver)
          )
          return
        }
      }

      // Coalesce only contiguous child ranges that span a single split `{{...}}` template
      // (e.g. `{{Note|See *foo*}}`), leaving all surrounding AST nodes untouched.
      if (paragraph.children.length > 1 && text.includes('{{')) {
        const rebuilt: PhrasingContent[] = []
        const children = paragraph.children
        let idx = 0

        while (idx < children.length) {
          const child = children[idx]
          if (child.type === 'text' && child.value.includes('{{')) {
            // Check if there is an unclosed `{{` in this text node that closes in a later child.
            const spansInChild = findBalancedTemplates(child.value)
            const lastSpanEnd =
              spansInChild.length > 0 ? spansInChild[spansInChild.length - 1].end : 0
            const unclosedOpen = child.value.indexOf('{{', lastSpanEnd)

            if (unclosedOpen !== -1 && child.value[unclosedOpen + 2] !== '{') {
              let combined = child.value.slice(unclosedOpen)
              let endIdx = idx
              let matchedInner: string | null = null
              let trailingText = ''
              let hitCode = false

              for (let j = idx + 1; j < children.length; j++) {
                if (containsInlineCode(children[j])) {
                  hitCode = true
                  break
                }
                combined += serializePhrasing([children[j]])
                const found = findBalancedTemplates(combined)
                if (found.length > 0 && found[0].start === 0) {
                  matchedInner = found[0].inner
                  trailingText = combined.slice(found[0].end)
                  endIdx = j
                  break
                }
              }

              if (!hitCode && matchedInner !== null) {
                const prefix = child.value.slice(0, unclosedOpen)
                if (prefix) rebuilt.push({ type: 'text', value: prefix })
                const { name, params } = parseTemplate(matchedInner)
                rebuilt.push(toTemplateHtml(name, params, matchedInner, templateResolver))
                if (trailingText) rebuilt.push({ type: 'text', value: trailingText })
                idx = endIdx + 1
                continue
              }
            }
          }

          rebuilt.push(child)
          idx += 1
        }

        paragraph.children = rebuilt
      }
    })

    visit(tree, 'text', (node: Text, index, parent) => {
      if (!parent || index == null) return
      if (!node.value.includes('{{')) return

      const spans = findBalancedTemplates(node.value)
      if (spans.length === 0) return

      const children: Array<Text | HTML> = []
      let lastIndex = 0

      for (const span of spans) {
        if (span.start > lastIndex) {
          children.push({ type: 'text', value: node.value.slice(lastIndex, span.start) })
        }
        const { name, params } = parseTemplate(span.inner)
        children.push(toTemplateHtml(name, params, span.inner, templateResolver))
        lastIndex = span.end
      }

      if (lastIndex < node.value.length) {
        children.push({ type: 'text', value: node.value.slice(lastIndex) })
      }

      if (children.length > 0) {
        parent.children.splice(index, 1, ...children)
      }
    })
  }
}
