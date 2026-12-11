/** Describe a load location without exposing credentials, query strings, or fragments. */
export const formatLoadLocation = (location: string): string => {
  const hasAuthority = location.startsWith('//')
  try {
    const url = new URL(hasAuthority ? `https:${location}` : location)
    if (!url.host && url.protocol !== 'file:') {
      // Opaque URLs can carry inline data, so only log their scheme.
      return url.protocol
    }
    url.username = ''
    url.password = ''
    url.search = ''
    url.hash = ''
    return url.href
  } catch {
    return hasAuthority || location.includes('://') ? '[invalid URL]' : location.replace(/[?#].*$/s, '')
  }
}
