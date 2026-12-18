import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { TagObject } from '@scalar/workspace-store/schemas/v3.2/strict/tag'

type TagSection = { tag: TagObject; title: string }

/** Match by name so aliases are only used for display. Keep ungrouped tags in document order. */
const groupedSections = (
  tags: TagObject[],
  groups: OpenApiDocument['x-tagGroups'],
  label: (tag: TagObject) => string,
  operationTags: () => Set<string>,
): TagSection[] => {
  const sections: TagSection[] = []
  const byName = new Map(tags.map((tag) => [tag.name, tag]))
  const implicit = groups?.length ? operationTags() : undefined
  const grouped = new Set<string>()
  for (const group of groups ?? []) {
    // The upgrader can already have inserted a navigation tag for this group.
    if (byName.get(group.name)?.kind === 'nav') {
      grouped.add(group.name)
    }
    const members = group.tags.flatMap((name) => byName.get(name) ?? (implicit?.has(name) ? { name } : []))
    if (members.length) {
      sections.push({ tag: { name: group.name }, title: group.name })
      for (const tag of members) {
        grouped.add(tag.name)
        sections.push({ tag, title: `${group.name} › ${label(tag)}` })
      }
    }
  }
  for (const tag of tags) {
    if (!grouped.has(tag.name)) {
      sections.push({ tag, title: label(tag) })
    }
  }
  return sections
}

/** Keep tag ancestry visible without exceeding Markdown's six heading levels. */
export const getTagSections = (
  tags: TagObject[],
  openapiVersion: string,
  groups?: OpenApiDocument['x-tagGroups'],
  operationTags: () => Set<string> = () => new Set(),
): TagSection[] => {
  const nested = /^3\.2\./.test(openapiVersion)
  const label = (tag: TagObject): string =>
    tag['x-displayName']?.trim() || (nested ? (tag.summary ?? tag.name) : tag.name)
  const byName = new Map(tags.map((tag) => [tag.name, tag]))
  // Duplicate names cannot identify a parent unambiguously. Preserve every declaration.
  if (!nested || byName.size !== tags.length) {
    return groupedSections(tags, groups, label, operationTags)
  }

  const titles = new Map<string, string>()
  const parents = new Map<string, string>()
  const invalid = new Set<string>()
  for (const tag of tags) {
    const chain: TagObject[] = []
    const seen = new Set<string>()
    const pending = [tag]
    while (pending.length) {
      const current = pending.pop()!
      if (seen.has(current.name) || invalid.has(current.name)) {
        // Invalid cycles and chains leading into them stay flat, like reference navigation.
        for (const member of chain) {
          titles.set(member.name, label(member))
          invalid.add(member.name)
        }
        break
      }
      if (titles.has(current.name)) {
        break
      }
      seen.add(current.name)
      chain.push(current)
      const parent = current.parent === undefined ? undefined : byName.get(current.parent)
      if (parent) {
        pending.push(parent)
      }
    }
    for (const current of chain.reverse()) {
      if (titles.has(current.name)) {
        continue
      }
      const parentTitle = current.parent === undefined ? undefined : titles.get(current.parent)
      titles.set(current.name, parentTitle === undefined ? label(current) : `${parentTitle} › ${label(current)}`)
      if (parentTitle !== undefined && current.parent !== undefined) {
        parents.set(current.name, current.parent)
      }
    }
  }

  if (!parents.size && groups?.length) {
    return groupedSections(tags, groups, label, operationTags)
  }
  const children = new Map<string, TagObject[]>()
  const roots: TagObject[] = []
  for (const tag of tags) {
    const parent = parents.get(tag.name)
    if (parent === undefined) {
      roots.push(tag)
    } else {
      const siblings = children.get(parent) ?? []
      siblings.push(tag)
      children.set(parent, siblings)
    }
  }
  const sections: TagSection[] = []
  const pending = roots.reverse()
  while (pending.length) {
    const tag = pending.pop()!
    sections.push({ tag, title: titles.get(tag.name)! })
    // Use a stack instead of recursion so deeply nested descriptions cannot exhaust the call stack.
    const siblings = children.get(tag.name) ?? []
    for (const child of [...siblings].reverse()) {
      pending.push(child)
    }
  }
  return sections
}
