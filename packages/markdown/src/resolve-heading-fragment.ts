import { decodeUriFragment } from '@scalar/helpers/json/decode-uri-fragment'

/** Resolve a decoded fragment without its leading hash to a heading ID in the description. */
export type HeadingLinkResolver = (fragment: string) => string | undefined

/** Preserve explicit anchors before resolving a local link to a generated heading ID. */
export const resolveHeadingFragment = (
  href: string,
  targets: ReadonlySet<string>,
  resolve: HeadingLinkResolver,
): string | undefined => {
  if (!href.startsWith('#')) return undefined

  const rawFragment = href.slice(1)
  const fragment = decodeUriFragment(rawFragment)
  if (!fragment || targets.has(rawFragment) || targets.has(fragment)) return undefined

  const lowerCase = fragment.toLowerCase()
  const id = resolve(fragment) ?? (fragment === lowerCase ? undefined : resolve(lowerCase))
  return id ? `#${encodeURIComponent(id)}` : undefined
}
