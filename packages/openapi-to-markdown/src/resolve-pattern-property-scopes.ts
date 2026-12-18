import { isObject } from '@scalar/helpers/object/is-object'
import { followReferenceChain } from '@scalar/workspace-store/helpers/get-resolved-ref'

/** Keep pattern constraints in their own schema objects so additionalProperties sees only local keys. */
export const resolvePatternPropertyScopes = (
  input: unknown,
  merged: Record<string, unknown>,
): Record<string, unknown> | undefined => {
  if (!isObject(input) || typeof input.$ref !== 'string') {
    return undefined
  }

  const scopes: Record<string, unknown>[] = []
  const requiredNames = new Set<string>()
  const collect = (schema: unknown): void => {
    if (!isObject(schema)) {
      return
    }
    const { properties, patternProperties, additionalProperties, propertyNames, required } = schema
    if (Array.isArray(required)) {
      required.filter((name): name is string => typeof name === 'string').forEach((name) => requiredNames.add(name))
    }
    const constraints = Object.entries({ properties, patternProperties, additionalProperties }).filter(
      ([, constraint]) => constraint !== undefined,
    )
    if (constraints.length) {
      // The title of the key schema labels the map in this branch.
      if (additionalProperties !== undefined && propertyNames !== undefined) {
        constraints.push(['propertyNames', propertyNames])
      }
      scopes.push(Object.fromEntries(constraints))
    }
  }
  const { value } = followReferenceChain(input, collect)
  // The visitor has already seen the final node when a reference chain cycles.
  if (!isObject(value) || typeof value.$ref !== 'string') {
    collect(value)
  }
  if (scopes.length < 2 || !scopes.some(({ patternProperties }) => isObject(patternProperties))) {
    return undefined
  }

  const {
    $ref: _ref,
    properties: _properties,
    patternProperties: _patterns,
    additionalProperties: _additional,
    allOf,
    ...rest
  } = merged
  const required = [...requiredNames]
  return {
    ...rest,
    allOf: [
      ...(Array.isArray(allOf) ? allOf : []),
      ...(value === false ? [false] : []),
      // A required name applies across the intersection, even when another branch declares it.
      ...scopes.reverse().map((scope) => ({ ...scope, required })),
    ],
  }
}

type ScopeSummary = { count: number; hasPatterns: boolean }
const emptySummary: ScopeSummary = { count: 0, hasPatterns: false }

/** Share the scope check across aliases in an immutable document. */
export const createPatternPropertyScopeResolver = (): typeof resolvePatternPropertyScopes => {
  const summaries = new WeakMap<object, ScopeSummary>()
  return (input, merged) => {
    if (!isObject(input) || typeof input.$ref !== 'string') {
      return undefined
    }

    const chain = new Set<Record<string, unknown>>()
    let current: unknown = input
    while (isObject(current) && !summaries.has(current) && !chain.has(current)) {
      chain.add(current)
      current = typeof current.$ref === 'string' ? current['$ref-value'] : undefined
    }
    const cyclic = isObject(current) && chain.has(current)
    let summary = (isObject(current) ? summaries.get(current) : undefined) ?? emptySummary
    for (const schema of [...chain].reverse()) {
      const { properties, patternProperties, additionalProperties } = schema
      const hasScope = properties !== undefined || patternProperties !== undefined || additionalProperties !== undefined
      summary = {
        count: summary.count + Number(hasScope),
        hasPatterns: summary.hasPatterns || isObject(patternProperties),
      }
      if (!cyclic) {
        summaries.set(schema, summary)
      }
    }
    return summary.count > 1 && summary.hasPatterns ? resolvePatternPropertyScopes(input, merged) : undefined
  }
}
