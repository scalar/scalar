/** Builds a link to a DOM anchor for content rendered without an API Reference router. */
export const getNavigationAnchorHref = (id: string): string => `#${encodeURIComponent(id)}`
