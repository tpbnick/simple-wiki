import type { FamilyTreeData, FamilyTreePerson } from './types.js'

export type FamilyTreeValidationResult =
  { ok: true; data: FamilyTreeData } | { ok: false; message: string }

function isSafeImageUrl(url: string): boolean {
  const trimmed = url.trim()
  if (!trimmed) return false
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//')
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

function isPerson(value: unknown): value is FamilyTreePerson {
  if (!value || typeof value !== 'object') return false
  const person = value as Partial<FamilyTreePerson>
  return (
    typeof person.id === 'string' &&
    typeof person.name === 'string' &&
    Array.isArray(person.parentIds)
  )
}

function hasParentCycle(people: Record<string, FamilyTreePerson>): boolean {
  // 0 = unvisited, 1 = visiting, 2 = visited
  const state = new Map<string, number>()

  const dfs = (id: string): boolean => {
    const current = state.get(id) ?? 0
    if (current === 1) return true
    if (current === 2) return false

    state.set(id, 1)
    const person = people[id]
    if (person) {
      for (const parentId of person.parentIds) {
        if (dfs(parentId)) return true
      }
    }
    state.set(id, 2)
    return false
  }

  for (const id of Object.keys(people)) {
    if (dfs(id)) return true
  }
  return false
}

function isAncestorOf(
  people: Record<string, FamilyTreePerson>,
  ancestorId: string,
  descendantId: string
): boolean {
  const stack = [...(people[descendantId]?.parentIds ?? [])]
  const visited = new Set<string>()
  while (stack.length > 0) {
    const id = stack.pop()!
    if (id === ancestorId) return true
    if (visited.has(id)) continue
    visited.add(id)
    for (const parentId of people[id]?.parentIds ?? []) {
      stack.push(parentId)
    }
  }
  return false
}

/** Validates parsed tree JSON before rendering or saving. */
export function validateFamilyTreeData(data: unknown): FamilyTreeValidationResult {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, message: 'Tree data is missing or not a valid object.' }
  }

  const record = data as Partial<FamilyTreeData>
  if (typeof record.rootId !== 'string' || !record.rootId.trim()) {
    return { ok: false, message: 'Tree data is corrupt: missing root person id.' }
  }

  if (!record.people || typeof record.people !== 'object' || Array.isArray(record.people)) {
    return { ok: false, message: 'Tree data is corrupt: missing people records.' }
  }

  const people = record.people
  const root = Object.hasOwn(people, record.rootId) ? people[record.rootId] : undefined
  if (!isPerson(root)) {
    return { ok: false, message: 'Tree data is corrupt: root person is missing or invalid.' }
  }

  for (const [id, person] of Object.entries(people)) {
    if (!isPerson(person)) {
      return { ok: false, message: `Tree data is corrupt: person "${id}" is invalid.` }
    }
    if (person.id !== id) {
      return { ok: false, message: `Tree data is corrupt: person "${id}" has a mismatched id.` }
    }
    if (person.birthYear !== undefined && typeof person.birthYear !== 'string') {
      return { ok: false, message: `Tree data is corrupt: person "${id}" has invalid birthYear.` }
    }
    if (person.deathYear !== undefined && typeof person.deathYear !== 'string') {
      return { ok: false, message: `Tree data is corrupt: person "${id}" has invalid deathYear.` }
    }
    if (person.parentIds.length > 2) {
      return { ok: false, message: `Tree data is corrupt: person "${id}" has too many parents.` }
    }
    for (const parentId of person.parentIds) {
      if (typeof parentId !== 'string' || !Object.hasOwn(people, parentId) || parentId === id) {
        return {
          ok: false,
          message: `Tree data is corrupt: person "${id}" references a missing parent.`
        }
      }
    }
    if (person.spouseId !== undefined && person.spouseId !== '') {
      if (
        typeof person.spouseId !== 'string' ||
        person.spouseId === id ||
        !Object.hasOwn(people, person.spouseId)
      ) {
        return {
          ok: false,
          message: `Tree data is corrupt: person "${id}" references a missing spouse.`
        }
      }
    }
    if (person.imageUrl !== undefined && person.imageUrl !== '') {
      if (typeof person.imageUrl !== 'string' || !isSafeImageUrl(person.imageUrl)) {
        return {
          ok: false,
          message: `Tree data is corrupt: person "${id}" has an unsafe image URL.`
        }
      }
    }
  }

  if (hasParentCycle(people)) {
    return { ok: false, message: 'Tree data is corrupt: parent links contain a cycle.' }
  }

  for (const [id, person] of Object.entries(people)) {
    if (
      person.spouseId &&
      (isAncestorOf(people, id, person.spouseId) || isAncestorOf(people, person.spouseId, id))
    ) {
      return {
        ok: false,
        message: `Tree data is corrupt: person "${id}" cannot be spouse of an ancestor or descendant.`
      }
    }
  }

  return { ok: true, data: record as FamilyTreeData }
}
