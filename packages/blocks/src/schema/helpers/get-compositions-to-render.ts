import { isDefined } from '@scalar/helpers/array/is-defined'
import { unescapeJsonPointerSegment } from '@scalar/helpers/json/unescape-json-pointer-segment'
import { REGEX } from '@scalar/helpers/regex/regex-helpers'
import { resolveOpenApiDocument } from '@scalar/workspace-store/plugins/bundler'
import { resolve } from '@scalar/workspace-store/resolve'
import type { OpenApiDocument, SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { isArraySchema } from '@scalar/workspace-store/schemas/v3.2/strict/type-guards'

import { getDiscriminatorMappingRef } from './get-discriminator-values'
import { getRefNameFromPointer, getRefPointer, getSchemaNameFromPointer } from './get-ref-name'
import { type CompositionKeyword, compositions } from './schema-composition'
import { hasArrayItemComposition, shouldRenderArrayItemComposition } from './should-render-array-item-composition'
import { unwrapForRead } from './unwrap-for-read'

type CompositionToRender = {
  composition: CompositionKeyword
  value: SchemaObject
}

type DocumentSchemaLookup = Pick<OpenApiDocument, 'components'> &
  Partial<Pick<OpenApiDocument, 'openapi' | '$self' | 'x-scalar-original-source-url'>>

/** Resolve a resource URI for comparison with the document identity. */
const getResourceUri = (resource: string, base?: string): string => {
  const resolved = URL.canParse(resource, base) ? new URL(resource, base).href : resource
  return resolved.split('#', 1)[0] ?? ''
}

/**
 * Builds a synthetic `oneOf` composition from a `discriminator.mapping` when the
 * schema declares a mapping but no explicit `oneOf`/`anyOf`. This is the shape
 * NSwag emits for polymorphic types, where the base type is a plain object with
 * a discriminator mapping pointing at the concrete variants.
 *
 * Returns `null` when there is nothing to infer (an explicit composition is
 * already present, no document to resolve refs against, or no resolvable refs).
 */
export const inferDiscriminatorMappingComposition = (
  value: SchemaObject,
  documentProp?: DocumentSchemaLookup,
  /** Inheritance can supply ordered variants, including schemas that share a mapped value. */
  variantRefs?: readonly string[],
): SchemaObject | null => {
  if (value.oneOf || value.anyOf) {
    return null
  }

  // A schema without a mapping can never infer anything, so it is checked before the document is
  // touched at all: the document read below is by far the more expensive of the two.
  const mapping = value.discriminator?.mapping

  if (!mapping) {
    return null
  }

  // Reading `components.schemas` per row through the reactive and detect-changes layers is the
  // dominant cost of this helper, so the document is unwrapped once here. See `unwrapForRead`.
  const document = unwrapForRead(documentProp)

  const schemas = document?.components?.schemas
  if (!document || !schemas) {
    return null
  }

  const source = document['x-scalar-original-source-url']
  const baseUri = resolveOpenApiDocument(document, source ?? '/')?.baseUri ?? source
  const documentUri = baseUri === undefined ? undefined : getResourceUri(baseUri)
  const schemaUri = typeof value.$id === 'string' ? getResourceUri(value.$id, documentUri) : documentUri

  const refs = (variantRefs ?? Object.values(mapping))
    .filter((mappingValue): mappingValue is string => typeof mappingValue === 'string')
    .map((mappingValue) => {
      const ref = getDiscriminatorMappingRef(mappingValue)
      const pointer = getRefPointer(ref)
      const componentName = getSchemaNameFromPointer(pointer)
      const resource = ref.split('#', 1)[0] ?? ''
      const referenceUri = resource ? getResourceUri(resource, schemaUri) : schemaUri
      const localName = ref !== mappingValue || referenceUri === documentUri ? componentName : null

      // Retain legacy lookup only when it agrees with the name readers see.
      const legacyName = unescapeJsonPointerSegment(ref.match(REGEX.REF_NAME)?.[1] ?? '')
      const displayName = getRefNameFromPointer(ref, pointer)
      const schemaName = localName ?? (displayName === legacyName || !pointer?.length ? legacyName : null)
      const refValue = schemaName ? resolve.schema(schemas[schemaName]) : undefined

      if (!refValue) {
        return undefined
      }

      return {
        $ref: ref,
        '$ref-value': refValue,
      }
    })
    .filter(isDefined)

  if (refs.length === 0) {
    return null
  }

  return {
    ...resolve.schema(value),
    oneOf: refs,
  }
}

/**
 * Computes which compositions should be rendered and with which values
 *
 * @param value - The schema object to check for compositions
 * @returns Array of compositions to render with their values
 */
export const getCompositionsToRender = (
  value: SchemaObject | undefined,
  document?: DocumentSchemaLookup,
  /**
   * The `oneOf` inferred from a bare `discriminator.mapping`, when the caller has
   * already computed it. `SchemaProperty` needs the same value to decide whether
   * to suppress the duplicate base object block, so it passes it here to avoid
   * inferring twice. Omit it and it is inferred from `value`.
   */
  inferredDiscriminatorComposition: SchemaObject | null = value
    ? inferDiscriminatorMappingComposition(value, document)
    : null,
): CompositionToRender[] => {
  if (!value) {
    return []
  }

  return compositions
    .map((composition) => {
      if (composition === 'oneOf' && inferredDiscriminatorComposition) {
        return {
          composition,
          value: inferredDiscriminatorComposition,
        }
      }

      // Check for array item-level composition first (more specific case)
      if (shouldRenderArrayItemComposition(value, composition) && isArraySchema(value) && value.items) {
        return {
          composition,
          value: resolve.schema(value.items),
        }
      }

      // Check for property-level composition
      if (value[composition] && !hasArrayItemComposition(value, composition)) {
        return {
          composition,
          value: resolve.schema(value),
        }
      }

      return null
    })
    .filter(isDefined)
}
