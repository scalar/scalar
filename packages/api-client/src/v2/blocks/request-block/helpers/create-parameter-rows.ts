import { isJsonMediaType } from '@scalar/helpers/http/is-json-media-type'
import { getValueAtPath } from '@scalar/helpers/object/get-value-at-path'
import { isObject } from '@scalar/helpers/object/is-object'
import { getParameterExample } from '@scalar/workspace-store/helpers/get-parameter-example'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import {
  getQuerystringParameter,
  serializeQuerystringParameter,
} from '@scalar/workspace-store/helpers/querystring-parameter'
import { deSerializeParameter, deSerializeSchemaValue, isParamDisabled } from '@scalar/workspace-store/request-example'
import type {
  ParameterObject,
  ParameterWithSchemaObject,
  ReferenceType,
  SchemaObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { isArraySchema, isObjectSchema } from '@scalar/workspace-store/schemas/v3.2/strict/type-guards'

import type { TableRow } from '../components/RequestTableRow.vue'
import { getParameterSchema } from './get-parameter-schema'

type ParameterWithRequiredSchema = ParameterWithSchemaObject & {
  schema: ReferenceType<SchemaObject>
}

/** Serialization mode for object-typed query parameters that we expand into multiple rows. */
type ExpansionMode = 'form' | 'deepObject'

const isParameterWithSchema = (parameter: ParameterObject): parameter is ParameterWithRequiredSchema =>
  'schema' in parameter && parameter.schema !== undefined

const resolveSchema = (schema: unknown): SchemaObject | undefined => {
  const resolvedSchema = getResolvedRef(schema as SchemaObject | { '$ref': string; '$ref-value': SchemaObject })

  return resolvedSchema
}

/**
 * Resolves the OpenAPI serialization style and explode flag for a parameter, falling back to the
 * spec defaults (style: 'form', explode: true when style is 'form').
 */
const getParameterStyleAndExplode = (parameter: ParameterObject): { style: string; explode: boolean } => {
  const style = 'style' in parameter && parameter.style ? parameter.style : 'form'
  const explode = 'explode' in parameter && parameter.explode !== undefined ? parameter.explode : style === 'form'

  return { style, explode }
}

/**
 * Decides whether an object-typed query parameter should be expanded into one row per property,
 * and which expansion mode to use. Returns null when the parameter should stay as a single row
 * (non-query, non-object schema, or a serialization style we do not expand).
 */
const getExpansionMode = (parameter: ParameterObject, schema: SchemaObject | undefined): ExpansionMode | null => {
  if (parameter.in !== 'query' || !isParameterWithSchema(parameter) || !schema || !isObjectSchema(schema)) {
    return null
  }

  const { style, explode } = getParameterStyleAndExplode(parameter)
  if (!explode) {
    return null
  }

  if (style === 'form') {
    return 'form'
  }
  if (style === 'deepObject') {
    return 'deepObject'
  }

  return null
}

const toTableValue = (value: unknown): string => {
  if (value === undefined || value === null) {
    return ''
  }

  if (Array.isArray(value)) {
    return value.join(',')
  }

  if (typeof value === 'object') {
    return JSON.stringify(value)
  }

  return String(value)
}

const toPathKey = (path: readonly string[]): string => path.join('\u0000')

const toTableRow = ({
  parameter,
  name,
  value,
  description,
  schema,
  isRequired,
  isDisabled,
  isDisabledByDefault,
  sourceParameterValuePath,
}: {
  parameter: ParameterObject
  name: string
  value: unknown
  description: string | undefined
  schema: SchemaObject | undefined
  isRequired: boolean | undefined
  isDisabled: boolean
  isDisabledByDefault?: boolean
  sourceParameterValuePath?: string[]
}): TableRow => {
  const itemOptions =
    parameter.in === 'query' &&
    (!('content' in parameter && parameter.content) || isJsonMediaType(Object.keys(parameter.content)[0])) &&
    (!sourceParameterValuePath || ('style' in parameter && parameter.style === 'deepObject')) &&
    schema &&
    isArraySchema(schema) &&
    !schema.enum
      ? resolveSchema(schema.items)?.enum
      : undefined

  // Keep the selection boundaries intact while still accepting historical comma-separated edits.
  const arrayValue = itemOptions?.length ? deSerializeSchemaValue(value, schema) : undefined
  const selections =
    Array.isArray(arrayValue) && itemOptions
      ? arrayValue.map((item) => {
          if (itemOptions.includes(item)) {
            return item
          }
          const index = itemOptions.findIndex((option) => String(option) === item)
          return index === -1 ? item : itemOptions[index]
        })
      : undefined

  return {
    name,
    value: selections?.length ? JSON.stringify(selections) : toTableValue(selections ?? value),
    description,
    schema,
    isRequired,
    isDisabled,
    ...(isDisabledByDefault ? { isDisabledByDefault: true } : {}),
    ...(itemOptions?.length ? { arrayEncoding: 'json' } : {}),
    originalParameter: parameter,
    sourceParameterValuePath,
  }
}

/**
 * Builds the row name for an expanded property at a given value path. deepObject rows mirror the
 * wire format (`parent[a][b]`); form-style explode uses the bare top-level key.
 */
const getExpandedRowName = (parameter: ParameterObject, path: string[], mode: ExpansionMode): string =>
  mode === 'deepObject' ? `${parameter.name}${path.map((segment) => `[${segment}]`).join('')}` : (path[0] ?? '')

/**
 * Appends the display-only trailing `[]` to deepObject array leaves so the name matches the
 * serialized `parent[ids][]=1&parent[ids][]=2` form. The bracket is display-only — the row's
 * `sourceParameterValuePath` stays bracket-free. It also lets write-back recognize the leaf as an
 * array even on renamed and unmapped rows, which carry no schema.
 */
const withArrayBracket = (name: string, mode: ExpansionMode, isArray: boolean): string =>
  mode === 'deepObject' && isArray ? `${name}[]` : name

/** Build the single-row representation used when a parameter is not expanded. */
const toSingleParameterRow = (
  parameter: ParameterObject,
  schema: SchemaObject | undefined,
  value: unknown,
  isDisabled: boolean,
  isDisabledByDefault: boolean,
): TableRow =>
  toTableRow({
    parameter,
    name: parameter.name,
    value,
    description: parameter.description,
    schema,
    isRequired: parameter.required,
    isDisabled,
    isDisabledByDefault,
  })

/**
 * Walks an object schema and produces one row per property.
 *
 * - In `form` mode (the OpenAPI default for query parameters) only the top-level properties are
 *   flattened, and each row is named after the property itself (`status`).
 * - In `deepObject` mode we recurse into nested objects and emit bracketed names that mirror the
 *   serialization on the wire (`filter[user][id]`).
 *
 * `pathPrefix` tracks the path inside the parent parameter value so the handler can later
 * reassemble all sibling rows back into a single object payload.
 */
const getExpandedPropertyRows = ({
  parameter,
  schema,
  value,
  pathPrefix,
  namePrefix,
  mode,
  isDisabled,
  isDisabledByDefault,
  hiddenValuePaths,
  renamedValuePaths,
  renameTargetPaths,
}: {
  parameter: ParameterObject
  schema: Extract<SchemaObject, { type: 'object' }>
  value: unknown
  pathPrefix: string[]
  namePrefix: string
  mode: ExpansionMode
  isDisabled: boolean
  isDisabledByDefault: boolean
  hiddenValuePaths: ReadonlySet<string>
  renamedValuePaths: ReadonlyMap<string, string[]>
  renameTargetPaths: ReadonlySet<string>
}): TableRow[] => {
  if (!schema.properties) {
    return []
  }

  const requiredProperties = new Set(schema.required ?? [])

  return Object.entries(schema.properties).flatMap(([propertyName, propertySchema]) => {
    const resolvedPropertySchema = resolveSchema(propertySchema)
    if (!resolvedPropertySchema) {
      return []
    }

    const path = [...pathPrefix, propertyName]
    const name = namePrefix ? `${namePrefix}[${propertyName}]` : propertyName

    // When this property was renamed, the value lives at the typed key instead of the schema path.
    // Keep the row in its original slot so it does not jump to the end of the table.
    const renamedTo = renamedValuePaths.get(toPathKey(path))
    const effectivePath = renamedTo ?? path

    if (hiddenValuePaths.has(toPathKey(effectivePath))) {
      return []
    }

    if (renamedTo) {
      // The value move is debounced, so until it lands the value still sits at the old schema path.
      // Fall back to it so the renamed row shows its value immediately instead of flickering empty.
      const renamedValue = getValueAtPath(value, renamedTo)
      const effectiveValue = renamedValue === undefined ? getValueAtPath(value, path) : renamedValue

      return [
        toTableRow({
          parameter,
          // The renamed key carries no schema, so the value's array-ness drives the `[]` marker.
          name: withArrayBracket(getExpandedRowName(parameter, renamedTo, mode), mode, Array.isArray(effectiveValue)),
          value: effectiveValue,
          description: parameter.description,
          // The renamed key no longer maps to the schema property, so it carries no schema.
          schema: undefined,
          isRequired: false,
          isDisabled,
          isDisabledByDefault,
          sourceParameterValuePath: renamedTo,
        }),
      ]
    }

    // Another property was renamed onto this path (for example "a" renamed to an existing "b").
    // The renamed row already occupies this slot, so skip the schema-derived row to avoid rendering
    // two rows for the same value path.
    if (renameTargetPaths.has(toPathKey(path))) {
      return []
    }

    // Only deepObject style recurses into nested objects. The OpenAPI 3.1 spec says form-style
    // explode flattens only the top-level properties.
    const shouldRecurse =
      mode === 'deepObject' && isObjectSchema(resolvedPropertySchema) && Boolean(resolvedPropertySchema.properties)

    if (shouldRecurse) {
      return getExpandedPropertyRows({
        parameter,
        schema: resolvedPropertySchema,
        value,
        pathPrefix: path,
        namePrefix: name,
        mode,
        isDisabled,
        isDisabledByDefault,
        hiddenValuePaths,
        renamedValuePaths,
        renameTargetPaths,
      })
    }

    const leafValue = getValueAtPath(value, path)

    // deepObject array values serialize with the trailing-bracket convention
    // (filter[ids][]=1&filter[ids][]=2), so mirror that in the displayed name. We base this on the
    // resolved value too, since the schema can be a composition (anyOf) that hides the array type.
    const displayName = withArrayBracket(name, mode, isArraySchema(resolvedPropertySchema) || Array.isArray(leafValue))

    return [
      toTableRow({
        parameter,
        name: displayName,
        value: leafValue,
        description: resolvedPropertySchema.description ?? parameter.description,
        schema: resolvedPropertySchema,
        isRequired: requiredProperties.has(propertyName),
        isDisabled,
        isDisabledByDefault,
        sourceParameterValuePath: path,
      }),
    ]
  })
}

/**
 * Collects the leaf paths of an object value. In `form` mode only the top-level keys are leaves
 * (form-style explode does not flatten nested objects); in `deepObject` mode we recurse into nested
 * objects, mirroring how the rows and serialization are built.
 */
const collectValueLeafPaths = (value: unknown, mode: ExpansionMode): string[][] => {
  if (!isObject(value)) {
    return []
  }

  const paths: string[][] = []

  const walk = (node: Record<string, unknown>, prefix: string[]): void => {
    for (const [key, val] of Object.entries(node)) {
      const path = [...prefix, key]

      if (mode === 'deepObject' && isObject(val)) {
        walk(val, path)
      } else {
        paths.push(path)
      }
    }
  }

  walk(value, [])

  return paths
}

/**
 * Builds rows for value paths that the schema does not describe. This keeps user-edited keys (for
 * example a property that was renamed in the table) visible instead of snapping back to the
 * schema-derived rows on the next render.
 */
const getUnmappedValueRows = ({
  parameter,
  value,
  schemaRows,
  mode,
  isDisabled,
  isDisabledByDefault,
  renamedValuePaths,
}: {
  parameter: ParameterObject
  value: unknown
  schemaRows: TableRow[]
  mode: ExpansionMode
  isDisabled: boolean
  isDisabledByDefault: boolean
  renamedValuePaths: ReadonlyMap<string, string[]>
}): TableRow[] => {
  // Skip the renamed-away source paths too: the value move is debounced, so the old key lingers in
  // the value for a moment and would otherwise flash as a duplicate row next to the renamed one.
  const seen = new Set([
    ...schemaRows.map((row) => toPathKey(row.sourceParameterValuePath ?? [])),
    ...renamedValuePaths.keys(),
  ])

  // These rows always render: a key that carries a value should stay visible. The hidden-path set
  // only suppresses empty schema suggestions, so it is intentionally not applied here.
  return collectValueLeafPaths(value, mode)
    .filter((path) => !seen.has(toPathKey(path)))
    .map((path) => {
      const leafValue = getValueAtPath(value, path)

      return toTableRow({
        parameter,
        // No schema describes these rows, so the value's array-ness drives the `[]` marker.
        name: withArrayBracket(getExpandedRowName(parameter, path, mode), mode, Array.isArray(leafValue)),
        value: leafValue,
        description: parameter.description,
        schema: undefined,
        isRequired: false,
        isDisabled,
        isDisabledByDefault,
        sourceParameterValuePath: path,
      })
    })
}

/**
 * Turns a single OpenAPI parameter into one or more table rows.
 *
 * For object-typed query parameters with `form`/`explode: true` (the default) or `deepObject`
 * serialization, each property becomes its own row so the user can edit them individually,
 * matching how tools like Postman present the same parameter. Every other parameter passes
 * through as a single row.
 */
export const createParameterRows = (
  parameter: ParameterObject,
  exampleKey: string,
  options: {
    openapiVersion?: string
    jsonSchemaDialect?: string
    hiddenValuePaths?: readonly string[][]
    renamedValuePaths?: readonly { from: string[]; to: string[] }[]
  } = {},
): TableRow[] => {
  const selected = getParameterExample(parameter, exampleKey, options.openapiVersion)
  const { example } = selected
  const displayValue = selected.value === null && example?.dataValue === null ? 'null' : selected.value
  const isDisabled = isParamDisabled(parameter, example)
  // Preserve type-to-enable behavior until the user explicitly chooses a checkbox state.
  const isDisabledByDefault = !parameter.required && parameter.in !== 'path' && example?.['x-disabled'] === undefined
  const schema = getParameterSchema(parameter)
  if (parameter.in === 'querystring') {
    const querystring = getQuerystringParameter(parameter, exampleKey, {
      includeDisabled: true,
      openapiVersion: options.openapiVersion,
      jsonSchemaDialect: options.jsonSchemaDialect,
    })
    return [
      toSingleParameterRow(
        parameter,
        // The editor accepts URI-ready text; decoded schema suggestions are not valid wire values.
        undefined,
        querystring ? serializeQuerystringParameter(querystring) : '',
        isDisabled,
        isDisabledByDefault,
      ),
    ]
  }
  const mode = selected.serialized ? null : getExpansionMode(parameter, schema)

  // Non-expandable parameters: render as a single row.
  if (mode === null || !schema || !isObjectSchema(schema)) {
    return [
      toSingleParameterRow(
        parameter,
        selected.serialized ? undefined : schema,
        displayValue,
        isDisabled,
        isDisabledByDefault,
      ),
    ]
  }

  // Expand into per-property rows. The deserialized value is used so existing per-property values
  // can be displayed in the table even when the example arrives as a serialized string.
  const value = selected.value === undefined ? undefined : deSerializeParameter(selected.value, parameter)

  // Fall back to a single row only when the schema has no properties to expand.
  if (!schema.properties) {
    return [
      toSingleParameterRow(
        parameter,
        selected.serialized ? undefined : schema,
        displayValue,
        isDisabled,
        isDisabledByDefault,
      ),
    ]
  }

  const hiddenValuePaths = new Set(options.hiddenValuePaths?.map(toPathKey) ?? [])
  const renamedValuePaths = new Map((options.renamedValuePaths ?? []).map(({ from, to }) => [toPathKey(from), to]))
  // Paths a property was renamed onto, used to suppress the colliding schema-derived row.
  const renameTargetPaths = new Set((options.renamedValuePaths ?? []).map(({ to }) => toPathKey(to)))

  const rows = getExpandedPropertyRows({
    parameter,
    schema,
    value,
    pathPrefix: [],
    // deepObject names every row with a `parent[child]` prefix; form-style names use bare property names.
    namePrefix: mode === 'deepObject' ? parameter.name : '',
    mode,
    isDisabled,
    isDisabledByDefault,
    hiddenValuePaths,
    renamedValuePaths,
    renameTargetPaths,
  })

  // Surface keys present in the value but not in the schema (for example a renamed property) so the
  // edited key keeps showing up instead of snapping back to the schema-derived rows.
  const unmappedRows = getUnmappedValueRows({
    parameter,
    value,
    schemaRows: rows,
    mode,
    isDisabled,
    isDisabledByDefault,
    renamedValuePaths,
  })

  return [...rows, ...unmappedRows].map((row) => {
    const states = example?.['x-scalar-disabled-properties']
    const path = row.sourceParameterValuePath ?? []
    // A saved object-level override also applies if the schema later expands its children.
    const disabled = path
      .map((_, index) => states?.[JSON.stringify(path.slice(0, index + 1))])
      .reverse()
      .find((state) => state !== undefined)
    return {
      ...row,
      isDisabled: disabled ?? states?.['[]'] ?? row.isDisabled,
      ...(disabled === undefined ? {} : { isDisabledByDefault: false }),
    }
  })
}
