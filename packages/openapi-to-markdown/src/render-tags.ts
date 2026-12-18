import { getTagKind } from '@scalar/workspace-store/helpers/get-tag-kind'
import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { TagObject } from '@scalar/workspace-store/schemas/v3.2/strict/tag'

type TagSection = { tag: TagObject; title: string }

/**
 * Selectors and parent relationships use the name even when readers see a different label.
 */
export const getTagLabel = (tag: TagObject, version: string): string =>
  tag['x-displayName']?.trim() || (version.startsWith('3.2.') ? (tag.summary ?? tag.name) : tag.name)

/** Keep tag ancestry visible without exceeding Markdown's six heading levels. */
export const getTagSections = (
  tags: TagObject[],
  openapiVersion: string,
  groups?: OpenApiDocument['x-tagGroups'],
  operationTags: () => Set<string> = () => new Set(),
): TagSection[] => {
  const label = (tag: TagObject): string => getTagLabel(tag, openapiVersion)
  const isNavigation = (tag: TagObject): boolean => getTagKind({ openapi: openapiVersion }, tag) === 'nav'
  const byName = new Map(tags.map((tag) => [tag.name, tag]))
  const groupedSections = (): TagSection[] => {
    if (!groups) {
      return tags.map((tag) => ({ tag, title: label(tag) }))
    }
    // Like reference navigation, only group members get sections, including implicit operation tags.
    const sections: TagSection[] = []
    const implicit = operationTags()
    for (const group of groups) {
      const members = group.tags
        .flatMap((name) => byName.get(name) ?? (implicit.has(name) ? { name } : []))
        .filter(isNavigation)
      if (members.length) {
        sections.push({ tag: { name: group.name }, title: group.name })
        for (const tag of members) {
          sections.push({ tag, title: `${group.name} › ${label(tag)}` })
        }
      }
    }
    return sections
  }

  // Duplicate names cannot identify a parent unambiguously. Preserve every declaration.
  if (!openapiVersion.startsWith('3.2.') || byName.size !== tags.length) {
    return groupedSections()
  }

  const navigationParent = (tag: TagObject): TagObject | undefined => {
    const parent = tag.parent === undefined ? undefined : byName.get(tag.parent)
    return parent && isNavigation(tag) && isNavigation(parent) ? parent : undefined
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
      const parent = navigationParent(current)
      if (parent) {
        pending.push(parent)
      }
    }
    for (const current of chain.reverse()) {
      if (titles.has(current.name)) {
        continue
      }
      const parent = navigationParent(current)
      const parentTitle = parent && titles.get(parent.name)
      titles.set(current.name, parentTitle === undefined ? label(current) : `${parentTitle} › ${label(current)}`)
      if (parent && parentTitle !== undefined) {
        parents.set(current.name, parent.name)
      }
    }
  }

  if (!parents.size && groups) {
    return groupedSections()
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
