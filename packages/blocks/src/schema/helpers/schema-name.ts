import { isObject } from '@scalar/helpers/object/is-object'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import { unpackProxyShallow } from '@scalar/workspace-store/helpers/unpack-proxy'
import { resolve } from '@scalar/workspace-store/resolve'
import type {
  OpenApiDocument,
  SchemaObject,
  SchemaReferenceType,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { isArraySchema } from '@scalar/workspace-store/schemas/v3.2/strict/type-guards'

import {
  COMPONENT_SCHEMAS_REF_PREFIX,
  getRefNameFromPointer,
  getRefPointer,
  getSchemaNameFromPointer,
  getSchemaRefName,
} from './get-ref-name'

/** Display label and optional navigation key for a named schema. */
export type SchemaModelName = {
  /**
   * The key in `components.schemas` (extracted from `$ref`), used for sidebar
   * navigation. Only set when the `$ref` actually targets
   * `#/components/schemas/`; `null` for refs into other component buckets or
   * external files, so those never render a dead link.
   */
  schemaKey: string | null
  /** The human-readable name to display (schema.title, schema.name, or ref key). */
  label: string
}

/** Display the authored reference name and link it to a model when the target is local. */
export const getModelNameFromRef = (
  reference: Extract<SchemaReferenceType<SchemaObject>, { $ref: string }>,
  document?: Pick<OpenApiDocument, 'components'>,
): SchemaModelName | null => {
  const ref = reference.$ref
  const pointer = getRefPointer(ref)
  const label = getRefNameFromPointer(ref, pointer)
  if (!label) {
    return null
  }

  const schemaKey = getSchemaNameFromPointer(pointer)
  const fragmentKey = ref.startsWith(COMPONENT_SCHEMAS_REF_PREFIX) ? schemaKey : null
  if (!schemaKey || !document) {
    return { label, schemaKey: fragmentKey }
  }

  const component = document.components?.schemas?.[schemaKey]
  if (component === undefined) {
    return { label, schemaKey: null }
  }

  // A fragment can resolve inside a schema resource, and an absolute URI can resolve in this document.
  const target = getResolvedRef(reference)
  if (isObject(target)) {
    const identity = unpackProxyShallow(target)
    // Sibling annotations make the alias itself the response target.
    if (identity === unpackProxyShallow(component)) {
      return { label, schemaKey }
    }

    const model = getResolvedRef(component)
    if (isObject(model)) {
      return { label, schemaKey: identity === unpackProxyShallow(model) ? schemaKey : null }
    }
  }

  // A direct fragment keeps its model link while the target is loaded on demand.
  return { label, schemaKey: fragmentKey }
}

/**
 * Extract schema name from various schema formats
 *
 * Handles $ref, title, name, type, and schema dictionary lookup
 */
export const getModelNameFromSchema = (
  schemaOrRef: SchemaObject | SchemaReferenceType<SchemaObject>,
): SchemaModelName | null => {
  if (!schemaOrRef || typeof schemaOrRef !== 'object') {
    return null
  }

  const schema = resolve.schema(schemaOrRef)
  const label = schema.title || schema.name
  if (label) {
    const schemaKey = '$ref' in schemaOrRef ? getSchemaRefName(schemaOrRef.$ref) : null
    return { schemaKey, label }
  }

  return '$ref' in schemaOrRef ? getModelNameFromRef(schemaOrRef) : null
}

/**
 * Model name for a schema, resolving array branches too: an inline
 * `{ type: 'array', items: { $ref: Model } }` becomes `Model[]` instead of the
 * structural `array object[]`. Returns `null` when no model name applies (for
 * example an array of primitives), so callers can fall back to `getSchemaType`.
 */
export const getModelNameWithArray = (
  schemaOrRef: SchemaObject | SchemaReferenceType<SchemaObject>,
): SchemaModelName | null => {
  const direct = getModelNameFromSchema(schemaOrRef)
  if (direct) {
    return direct
  }

  const schema = resolve.schema(schemaOrRef)
  if (isArraySchema(schema) && schema.items && typeof schema.items === 'object') {
    const itemName = getModelNameFromSchema(schema.items)
    if (itemName) {
      return { schemaKey: itemName.schemaKey, label: `${itemName.label}[]` }
    }
  }

  return null
}
