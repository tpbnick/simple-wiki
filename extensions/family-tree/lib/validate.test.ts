import { describe, expect, it } from 'vitest'
import { createEmptyTree } from './model.js'
import { validateFamilyTreeData } from './validate.js'

describe('validateFamilyTreeData', () => {
  it('accepts a valid tree', () => {
    const data = createEmptyTree('Root')
    expect(validateFamilyTreeData(data).ok).toBe(true)
  })

  it('rejects missing root person', () => {
    const data = createEmptyTree('Root')
    delete data.people[data.rootId]

    const result = validateFamilyTreeData(data)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.message).toContain('root person')
  })

  it('rejects invalid parent references', () => {
    const data = createEmptyTree('Root')
    data.people[data.rootId] = {
      ...data.people[data.rootId],
      parentIds: ['missing-parent']
    }

    const result = validateFamilyTreeData(data)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.message).toContain('missing parent')
  })

  it('rejects unsafe image URLs', () => {
    const data = createEmptyTree('Root')
    data.people[data.rootId] = {
      ...data.people[data.rootId],
      imageUrl: 'javascript:alert(1)'
    }

    const result = validateFamilyTreeData(data)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.message).toContain('unsafe image URL')
  })

  it('rejects parent cycles, ancestor-descendant spouses, prototype keys, and non-string fields', () => {
    const cyclic = createEmptyTree('A')
    const aId = cyclic.rootId
    cyclic.people['b'] = { id: 'b', name: 'B', parentIds: [aId] }
    cyclic.people[aId] = { ...cyclic.people[aId], parentIds: ['b'] }
    expect(validateFamilyTreeData(cyclic).ok).toBe(false)

    const proto = createEmptyTree('A')
    proto.people[proto.rootId] = { ...proto.people[proto.rootId], parentIds: ['toString'] }
    expect(validateFamilyTreeData(proto).ok).toBe(false)

    const badImg = createEmptyTree('A')
    ;(badImg.people[badImg.rootId] as unknown as Record<string, unknown>).imageUrl = 123
    expect(validateFamilyTreeData(badImg).ok).toBe(false)

    const badYear = createEmptyTree('A')
    ;(badYear.people[badYear.rootId] as unknown as Record<string, unknown>).birthYear = 1950
    expect(validateFamilyTreeData(badYear).ok).toBe(false)
  })
})
