import { parseJsonPointerSegments } from '@scalar/helpers/json/parse-json-pointer-segments'
import { isObject } from '@scalar/helpers/object/is-object'
import { retainDynamicRefTarget } from '@scalar/workspace-store/helpers/dynamic-ref'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type { OpenApiDocument, SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

import { type ConstraintSchema, constraintSiblingKeys, schemaDialect } from '../constraint-metadata'
import { unwrapForRead } from './unwrap-for-read'

type Dialect = NonNullable<ConstraintSchema[typeof schemaDialect]>

// Only published dialect IDs opt into 2020-12 semantics. The OAI lists them at https://spec.openapis.org/oas/.
const openApiDialectUris = new Set([
  'https://spec.openapis.org/oas/3.1/dialect/base',
  'https://spec.openapis.org/oas/3.1/dialect/2024-10-25',
  'https://spec.openapis.org/oas/3.1/dialect/2024-11-10',
  'https://spec.openapis.org/oas/3.2/dialect/base',
  'https://spec.openapis.org/oas/3.2/dialect/2025-09-17',
  'https://spec.openapis.org/oas/3.2/dialect/2026-02-26',
])

const draft07ReferenceDisplayKeys = new Set<PropertyKey>([
  '$ref',
  '$ref-value',
  'title',
  'description',
  'deprecated',
  'readOnly',
  'writeOnly',
  'examples',
])
const referenceWrapperKeys = new Set([...draft07ReferenceDisplayKeys, '$global', '$status', 'example', 'default'])

const dialectFromUri = (uri: unknown): Dialect => {
  if (typeof uri !== 'string') return 'unsupported'
  const normalized = uri.replace(/#$/, '')
  if (/^https?:\/\/json-schema.org\/draft-07\/schema$/.test(normalized)) return 'draft-07'
  if (normalized === 'https://json-schema.org/draft/2019-09/schema') return '2019-09'
  if (normalized === 'https://json-schema.org/draft/2020-12/schema' || openApiDialectUris.has(normalized))
    return '2020-12'
  return 'unsupported'
}

/** Store upgrades do not change which JSON Schema keywords the source document supports. */
export const supportsOpenApiSchemaDialect = (document: OpenApiDocument | undefined): boolean => {
  const version = document?.['x-original-oas-version'] ?? document?.openapi
  return typeof version === 'string' && /^3\.(?:[1-9]\d*)\./.test(version)
}

/**
 * Make read-only display views without annotating the document or its examples.
 * Children are lazy so collapsed trees do not eagerly traverse every referenced model.
 * Cache by source and inherited dialect to preserve cycles while allowing reused schemas
 * to appear under different resource dialects.
 */
const createAdapter = (document: OpenApiDocument): ((schema: SchemaObject) => SchemaObject) => {
  const defaultDialect =
    document.jsonSchemaDialect === undefined ? '2020-12' : dialectFromUri(document.jsonSchemaDialect)
  const cache = new WeakMap<object, Map<Dialect, Record<PropertyKey, unknown>>>()

  const referenceDialect = (ref: unknown): Dialect => {
    if (typeof ref !== 'string' || !ref.startsWith('#/')) return defaultDialect
    let current: unknown = document
    let dialect = defaultDialect
    for (const key of parseJsonPointerSegments(ref.slice(1))) {
      if (!isObject(current) && !Array.isArray(current)) break
      current = (current as Record<string, unknown>)[key]
      if (isObject(current) && '$schema' in current) dialect = dialectFromUri(current.$schema)
    }
    return dialect
  }

  const adapt = (input: unknown, inherited: Dialect): unknown => {
    if (!isObject(input)) return input
    const source = unwrapForRead(input) as Record<PropertyKey, unknown>
    if (schemaDialect in source) return source
    const dialect = '$schema' in source ? dialectFromUri(source.$schema) : inherited
    // The workspace proxy identity includes the active dynamic reference scope.
    const cached = cache.get(source)?.get(dialect)
    if (cached) return cached
    const view: Record<PropertyKey, unknown> = { ...source, [schemaDialect]: dialect }
    retainDynamicRefTarget(source, view)
    const entries = cache.get(source) ?? new Map<Dialect, Record<PropertyKey, unknown>>()
    entries.set(dialect, view)
    cache.set(source, entries)

    const child = (key: string, read: () => unknown): void => {
      if (!(key in source)) return
      let loaded = false
      let value: unknown
      Object.defineProperty(view, key, {
        enumerable: key !== '$ref-value',
        configurable: true,
        get: () => {
          if (!loaded) {
            value = read()
            loaded = true
          }
          return value
        },
      })
    }
    for (const key of ['properties', 'patternProperties', '$defs', 'definitions', 'dependentSchemas', 'dependencies']) {
      child(key, () =>
        isObject(source[key])
          ? Object.fromEntries(Object.entries(source[key]).map(([name, value]) => [name, adapt(value, dialect)]))
          : source[key],
      )
    }
    for (const key of [
      'items',
      'additionalItems',
      'additionalProperties',
      'unevaluatedProperties',
      'unevaluatedItems',
      'propertyNames',
      'not',
      'contains',
      'if',
      'then',
      'else',
      'contentSchema',
    ]) {
      child(key, () =>
        Array.isArray(source[key]) ? source[key].map((value) => adapt(value, dialect)) : adapt(source[key], dialect),
      )
    }
    for (const key of ['allOf', 'oneOf', 'anyOf', 'prefixItems']) {
      child(key, () => (Array.isArray(source[key]) ? source[key].map((value) => adapt(value, dialect)) : source[key]))
    }
    if ('$ref' in source) {
      // The target belongs to its own resource, not the resource containing the reference.
      child('$ref-value', () => adapt(source['$ref-value'], referenceDialect(source.$ref)))
      if (dialect === 'draft-07') {
        // Draft-07 ignores siblings during validation. Keep descriptive annotations
        // for the display while letting the target supply the constraints and dialect.
        for (const key of Reflect.ownKeys(view)) {
          if (!draft07ReferenceDisplayKeys.has(key)) delete view[key]
        }
        return view
      }
      // Pure reference wrappers must not override the target's dialect during resolution.
      if (Object.keys(source).every((key) => referenceWrapperKeys.has(key))) {
        delete view[schemaDialect]
      } else {
        const target = getResolvedRef(view['$ref-value']) as ConstraintSchema | undefined
        if (
          !constraintSiblingKeys.some((key) => key in source) &&
          (!target?.[schemaDialect] || target[schemaDialect] === dialect)
        )
          return view
        // $ref and its siblings both apply. Merging their conditional groups would
        // pair one resource's `if` with another resource's `then` or dialect.
        const reference = { $ref: source.$ref, '$ref-value': view['$ref-value'] }
        const members = Array.isArray(view.allOf) ? view.allOf : []
        delete view.$ref
        delete view['$ref-value']
        Object.defineProperty(view, 'allOf', { value: [reference, ...members], enumerable: true, configurable: true })
      }
    }
    return view
  }
  return (schema) => adapt(schema, defaultDialect) as SchemaObject
}

// Like unwrapForRead, these views rely on API descriptions being replaced rather than
// edited in place. Weak keys release both views and their caches when a document is removed.
const adapters = new WeakMap<OpenApiDocument, ReturnType<typeof createAdapter>>()

/** Opt OpenAPI 3.1+ into dialect-aware constraints while preserving native AsyncAPI views. */
export const openApiSchemaView = (
  schema: SchemaObject | undefined,
  document: OpenApiDocument | undefined,
): SchemaObject | undefined => {
  if (!schema || !document || schemaDialect in schema || !supportsOpenApiSchemaDialect(document)) return schema
  const source = unwrapForRead(document)
  const adapter = adapters.get(source) ?? createAdapter(source)
  adapters.set(source, adapter)
  return adapter(schema)
}
