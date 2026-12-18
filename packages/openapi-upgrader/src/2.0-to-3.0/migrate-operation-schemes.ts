type ServerLocation = {
  host?: unknown
  basePath?: unknown
  /** The root schemes the document servers were built from */
  schemes: readonly string[]
}

const toSchemes = (schemes: unknown): string[] =>
  Array.isArray(schemes) ? schemes.filter((scheme): scheme is string => typeof scheme === 'string') : []

/** Keep the root server settings available after the document converter removes the 2.0 fields. */
export const getServerLocation = (document?: Record<string, unknown>): ServerLocation => {
  const schemes = toSchemes(document?.schemes)
  return {
    host: document?.host,
    basePath: document?.basePath,
    schemes: schemes.length ? schemes : ['http'],
  }
}

/**
 * OpenAPI 2.0 lets an operation override the global schemes. OpenAPI 3.x has no `schemes`,
 * so an override that differs from the root becomes operation-level servers.
 * Without a host there is no URL to build, so the override is only removed.
 */
export const migrateOperationSchemes = (operation: Record<string, unknown>, location: ServerLocation): void => {
  if (!Object.hasOwn(operation, 'schemes')) {
    return
  }

  const schemes = toSchemes(operation.schemes)
  delete operation.schemes

  if (typeof location.host !== 'string' || !location.host || !schemes.length || operation.servers !== undefined) {
    return
  }

  const sameAsRoot =
    new Set(schemes).size === new Set(location.schemes).size &&
    schemes.every((scheme) => location.schemes.includes(scheme))

  if (sameAsRoot) {
    return
  }

  const basePath = typeof location.basePath === 'string' ? location.basePath : ''
  operation.servers = [...new Set(schemes)].map((scheme) => ({
    url: `${scheme}://${location.host}${basePath}`,
  }))
}
