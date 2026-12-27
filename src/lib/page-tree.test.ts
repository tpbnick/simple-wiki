import { describe, expect, it } from 'vitest'
import { buildPageTree, hasHierarchy } from './page-tree.js'

describe('buildPageTree', () => {
  it('groups slash- and colon-delimited titles into nested folders', () => {
    const tree = buildPageTree([
      { slug: 'homelab-docker', title: 'Homelab / Docker', updated_at: '2026-01-01' },
      { slug: 'homelab-network', title: 'Homelab / Networking', updated_at: '2026-01-02' },
      { slug: 'guides-backups', title: 'Guides: Backups', updated_at: '2026-01-03' },
      { slug: 'home', title: 'Welcome', updated_at: '2026-01-04' }
    ])

    expect(hasHierarchy(tree)).toBe(true)
    expect(tree.map((node) => node.label)).toEqual(['Guides', 'Homelab', 'Welcome'])
    expect(tree[0].children.map((node) => node.label)).toEqual(['Backups'])
    expect(tree[1].children.map((node) => node.label)).toEqual(['Docker', 'Networking'])
    expect(tree[2].page?.slug).toBe('home')
  })

  it('keeps flat pages sorted alphabetically at the root', () => {
    const tree = buildPageTree([
      { slug: 'zebra', title: 'Zebra', updated_at: '2026-01-01' },
      { slug: 'alpha', title: 'Alpha', updated_at: '2026-01-02' }
    ])

    expect(hasHierarchy(tree)).toBe(false)
    expect(tree.map((node) => node.label)).toEqual(['Alpha', 'Zebra'])
  })

  it('attaches a parent page when its title matches a folder prefix', () => {
    const tree = buildPageTree([
      { slug: 'homelab', title: 'Homelab', updated_at: '2026-01-01' },
      { slug: 'homelab-dns', title: 'Homelab / DNS', updated_at: '2026-01-02' }
    ])

    expect(tree).toHaveLength(1)
    expect(tree[0].page?.slug).toBe('homelab')
    expect(tree[0].children).toHaveLength(1)
    expect(tree[0].children[0].page?.slug).toBe('homelab-dns')
  })
})
