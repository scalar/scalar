/** Keep structural separators and URL-normalized characters out of authored segments. */
export const encodeSchemaAnchorSegment = (name: string): string =>
  name.replace(/[.~/%\\\t\n\r]/g, (character) => `~${character.charCodeAt(0).toString(16).padStart(2, '0')}`)
