export interface PageTreeEntry {
  slug: string
  title: string
  updated_at: string
}

export interface PageTreeNode {
  key: string
  label: string
  page: PageTreeEntry | null
  children: PageTreeNode[]
}

/** Splits a page title into hierarchy segments using `/` or `: ` separators. */
function titleSegments(title: string): string[] {
  const parts = title
    .split(/\s*\/\s*|\s*:\s+/)
    .map((part) => part.trim())
    .filter(Boolean)
  return parts.length > 0 ? parts : [title.trim() || 'Untitled']
}

function sortNodes(nodes: PageTreeNode[]): PageTreeNode[] {
  nodes.sort((a, b) => {
    const aFolder = a.children.length > 0 && !a.page ? 0 : 1
    const bFolder = b.children.length > 0 && !b.page ? 0 : 1
    if (aFolder !== bFolder) return aFolder - bFolder
    return a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })
  })
  for (const node of nodes) {
    if (node.children.length > 0) sortNodes(node.children)
  }
  return nodes
}

/**
 * Organizes flat wiki pages into a nested hierarchical tree based on title paths
 * such as `Homelab / Docker` or `Guides: Backups`. Pages without separators remain at the root.
 */
export function buildPageTree(pages: PageTreeEntry[]): PageTreeNode[] {
  const roots: PageTreeNode[] = []

  for (const page of pages) {
    const segments = titleSegments(page.title)
    let level = roots
    let prefix = ''

    for (let i = 0; i < segments.length; i++) {
      const label = segments[i]
      const isLeaf = i === segments.length - 1
      prefix = prefix ? `${prefix}/${label.toLowerCase()}` : label.toLowerCase()

      let node = level.find((item) => item.key === prefix)
      if (!node) {
        node = { key: prefix, label, page: null, children: [] }
        level.push(node)
      }

      if (isLeaf) {
        if (!node.page) {
          node.page = page
        } else {
          // Two distinct pages share the exact same title path — keep both visible.
          level.push({
            key: `${prefix}#${page.slug}`,
            label,
            page,
            children: []
          })
        }
      } else {
        level = node.children
      }
    }
  }

  return sortNodes(roots)
}

/** Returns true when the tree contains at least one nested folder branch. */
export function hasHierarchy(nodes: PageTreeNode[]): boolean {
  return nodes.some((node) => node.children.length > 0)
}
