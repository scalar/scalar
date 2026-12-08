import { isObject } from '@scalar/helpers/object/is-object'
import type { SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

/** Keep resolved wrappers for dynamic scope while skipping unresolved sparse references. */
export const isDisplaySchemaObject = (value: unknown): value is SchemaObject =>
  isObject(value) && (!('$ref' in value) || value['$ref-value'] !== undefined)
