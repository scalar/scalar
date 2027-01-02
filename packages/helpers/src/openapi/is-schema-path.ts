/**
 * OpenAPI keywords whose values are (or contain) Schema Objects. When any of
 * these appears as a keyword segment in a document path, the node lives inside
 * a schema.
 */
const SCHEMA_SEGMENTS = new Set([
  'properties',
  'items',
  'allOf',
  'anyOf',
  'oneOf',
  'not',
  'additionalProperties',
  'schema',
  // Reusable schemas live under `components/schemas`, and `schemas` is not a
  // fixed keyword anywhere else in the document.
  'schemas',
])

/**
 * OpenAPI keywords whose value is a map with user-defined keys (component
 * names, path templates, media types, status codes, header names, …). A key
 * inside one of these maps is a *name*, never a keyword, so it must not be
 * matched against the schema keywords above — a parameter called `not` or a
 * response called `ErrorSchema` does not put us inside a schema.
 */
const USER_KEYED_MAPS = new Set([
  'paths',
  'webhooks',
  'responses',
  'content',
  'headers',
  'examples',
  'links',
  'encoding',
  'variables',
  'parameters',
  'requestBodies',
  'securitySchemes',
  'pathItems',
  'scopes',
])

/** Scanner state for {@link isSchemaPath}, carried from one path segment to the next. */
export type SchemaPathState = {
  /** Number of upcoming segments that are user-defined map keys rather than keywords. */
  userKeySegments: number
  /** Whether a schema keyword in keyword position has been seen. */
  schema: boolean
}

/** Fresh scanner state for an empty path. */
export const initialSchemaPathState = (): SchemaPathState => ({ userKeySegments: 0, schema: false })

/**
 * Advance the scanner by one segment of the path without its `x-ext/<hash>` wrapper.
 *
 * Callers walking a document depth-first can keep one state per depth instead of
 * re-scanning the whole path for every node.
 */
export const advanceSchemaPathState = (state: SchemaPathState, segment: string): void => {
  if (state.schema) {
    return
  }

  if (state.userKeySegments > 0) {
    state.userKeySegments--
    return
  }

  // A schema keyword in keyword position means everything below is a schema.
  if (SCHEMA_SEGMENTS.has(segment) || segment.endsWith('Schema')) {
    state.schema = true
    return
  }

  // Callbacks nest two user-defined levels: the callback name, then the runtime expression.
  if (segment === 'callbacks') {
    state.userKeySegments = 2
    return
  }

  if (USER_KEYED_MAPS.has(segment)) {
    state.userKeySegments = 1
  }
}

/**
 * Determine whether a document path points inside a JSON Schema.
 *
 * OpenAPI 3.1 schemas are reachable through a handful of well-known keywords
 * (`schema`, `properties`, `items`, the composition keywords, …), through any
 * `*Schema` keyword (such as `contentSchema`), or directly under
 * `components/schemas`. Knowing this lets callers treat schema `$ref`s — which
 * may legally carry sibling keywords in JSON Schema 2020-12 — differently from
 * plain OpenAPI Reference Objects, where only `summary` and `description` are
 * allowed next to `$ref`.
 *
 * The path is walked left to right so that segments in user-defined key
 * positions (component names, path templates, header names, …) are never
 * mistaken for schema keywords. Bundled external documents are stored below
 * `x-ext/<hash>`; that wrapper is skipped before evaluating the embedded path.
 */
export const isSchemaPath = (path: readonly string[] | undefined): boolean => {
  if (!path) {
    return false
  }

  const segments = path[0] === 'x-ext' && path[1] !== undefined ? path.slice(2) : path
  const state = initialSchemaPathState()

  for (const segment of segments) {
    advanceSchemaPathState(state, segment)
  }

  return state.schema
}
