import { slugify } from '@scalar/helpers/string/slugify'
import { type Node, getHeadings, isHeading, textFromNode } from '@scalar/markdown'

const legacySlug = (text: string): string => text.toLowerCase().replace(/\s+/g, '-')

/** Generate unique heading IDs and resolve both old and normalized Markdown fragments. */
export const createMarkdownHeadingLinks = (
  markdown: string,
  anchorPrefix: string | undefined,
  transform: ((node: Node) => Node) | undefined,
): {
  transformHeading: (node: Node) => Node
  resolveHeadingLink: (fragment: string) => string | undefined
} => {
  const legacyLinks = new Map<string, string>()
  const normalizedLinks = new Map<string, string>()
  const legacyOccurrences = new Map<string, number>()
  const normalizedOccurrences = new Map<string, number>()

  let reservedSlugs: Set<string> | undefined
  const nextSlug = (slug: string, occurrences: Map<string, number>): string => {
    const previous = occurrences.get(slug)
    if (previous === undefined) {
      occurrences.set(slug, 0)
      return slug
    }

    // Keep an existing heading such as "Setup-1" at its original URL, even if it appears later.
    reservedSlugs ??= new Set(getHeadings(markdown).flatMap(({ value }) => [legacySlug(value), slugify(value)]))
    let occurrence = previous + 1
    while (reservedSlugs.has(`${slug}-${occurrence}`)) {
      occurrence++
    }
    occurrences.set(slug, occurrence)
    return `${slug}-${occurrence}`
  }

  return {
    transformHeading: (node): Node => {
      if (!isHeading(node)) {
        return node
      }

      const text = textFromNode(node)
      const slug = nextSlug(legacySlug(text), legacyOccurrences)
      const normalizedSlug = slugify(text)
      const id = anchorPrefix ? `${anchorPrefix}/description/${slug}` : slug
      node.data = { hProperties: { id } }

      const heading = transform?.(node) ?? node
      // The transform may supply a custom ID. Resolve links to the ID that will actually render.
      const data = node.data
      const properties = data && 'hProperties' in data ? data.hProperties : undefined
      const headingId = typeof properties === 'object' && properties && 'id' in properties ? properties.id : undefined
      if (typeof headingId === 'string') {
        legacyLinks.set(slug, headingId)
        if (normalizedSlug) {
          normalizedLinks.set(nextSlug(normalizedSlug, normalizedOccurrences), headingId)
        }
      }
      return heading
    },
    resolveHeadingLink: (fragment): string | undefined => legacyLinks.get(fragment) ?? normalizedLinks.get(fragment),
  }
}
