// import { replaceEnvVariables } from '@scalar/helpers/regex/replace-variables'
import { parseMimeType } from '@scalar/helpers/http/mime-type'
import { isObject } from '@scalar/helpers/object/is-object'
import { setValueAtPath } from '@scalar/helpers/object/set-value-at-path'
import type { MultipartNaming } from '@scalar/types/api-reference'
import { unpackProxyObject } from '@scalar/workspace-store/helpers/unpack-proxy'
import type { SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { RequestBodyObject } from '@scalar/workspace-store/schemas/v3.2/strict/request-body'
import { isObjectSchema } from '@scalar/workspace-store/schemas/v3.2/strict/type-guards'

import { getExampleValue, getExplicitExampleText } from '@/helpers/get-example-value'
import { resolveFormSchema } from '@/helpers/resolve-form-schema'

import { getExample } from '../helpers/get-example'
import {
  getAspNetFormFields,
  getAspNetFormIndexFields,
  usesAspNetFormNaming,
  withAspNetMultipartFilePlaceholder,
} from './aspnet-form-fields'
import {
  type MultipartPart,
  buildMultipart,
  getMultipartItemSchema,
  isPositionalMultipart,
  needsMultipartEncoding,
} from './build-multipart'
import { getExampleFromBody } from './get-request-body-example'
import { getSelectedBodyContentType } from './get-selected-body-content-type'
import { buildDottedNestedRowPredicate, coerceLeafValueToSchemaType, resolveLeafSchema } from './schema-value-coercion'
import { serializeFormPropertyWithEncoding, serializeUrlEncodedProperty } from './serialize-form-property'
import { type MultipartArrayPart, serializeMultipartArray } from './serialize-multipart-array'

type FormData = {
  mode: 'formdata'
  value: (
    | {
        type: 'text'
        key: string
        value: string
        contentType?: string
      }
    | {
        type: 'file'
        key: string
        value: File
        contentType?: string
      }
    | {
        type: 'blob'
        key: string
        value: Blob
        contentType?: string
      }
  )[]
}

/** Preserve per-item media types while keeping uploaded file bytes and names intact. */
const toMultipartPart = (part: MultipartArrayPart): FormData['value'][number] => {
  if (part.value instanceof File) {
    const file = part.value
    return {
      type: 'file',
      key: part.key,
      value:
        part.contentType && part.contentType !== file.type
          ? new File([file], file.name, { type: part.contentType, lastModified: file.lastModified })
          : file,
      contentType: part.contentType,
    }
  }
  return {
    type: 'text',
    key: part.key,
    value: part.value,
    ...(part.contentType ? { contentType: part.contentType } : {}),
  }
}

type UrlEncoded = {
  mode: 'urlencoded'
  value: {
    key: string
    value: string
  }[]
}

type Raw = {
  mode: 'raw'
  value: string | File | Blob
  contentType?: string
}

export type RequestBody =
  FormData | UrlEncoded | Raw | { mode: 'multipart'; contentType: string; value: MultipartPart[] }

const getMultipartEncodingContentType = (requestBody: RequestBodyObject, bodyContentType: string, fieldName: string) =>
  requestBody.content[bodyContentType]?.encoding?.[fieldName]?.contentType

/** Preserve schema-backed nested objects and repeated flat fields from form editor rows. */
const regroupMultipartRows = (
  rows: { name: string; value: unknown }[],
  multipartSchema: SchemaObject | undefined,
): { name: string; value: unknown }[] => {
  const isDottedNestedRow = buildDottedNestedRowPredicate(multipartSchema)

  const entries: { name: string; value: unknown }[] = []
  const regroupedByTopKey = new Map<string, Record<string, unknown>>()

  for (const row of rows) {
    if (!isDottedNestedRow(row.name, row.value)) {
      entries.push(row)
      continue
    }
    const segments = row.name.split('.')
    const topKey = segments[0]
    if (!topKey) {
      continue
    }
    let target = regroupedByTopKey.get(topKey)
    if (!target) {
      target = {}
      regroupedByTopKey.set(topKey, target)
      entries.push({ name: topKey, value: target })
    }
    // The form table stringifies leaf values; restore the schema-declared type so the
    // regrouped JSON part keeps booleans/numbers/arrays instead of string-typing them.
    setValueAtPath(
      target,
      segments.slice(1),
      coerceLeafValueToSchemaType(row.value, resolveLeafSchema(multipartSchema, segments)),
    )
  }

  return entries
}

/**
 * Create the fetch request body
 */
export const buildRequestBody = (
  requestBody: RequestBodyObject | undefined,
  /** The key of the current example */
  exampleName = 'default',
  /** Selected anyOf/oneOf request-body variants keyed by schema path */
  requestBodyCompositionSelection?: Record<string, number>,
  openapiVersion?: string,
  jsonSchemaDialect?: string,
  options?: { multipartNaming?: MultipartNaming; aspNetFilePlaceholders?: boolean },
): RequestBody | null => {
  if (!requestBody) {
    return null
  }

  /** Selected content type for the body from the dropdown, stored as x-scalar-selected-content-type */
  const bodyContentType = getSelectedBodyContentType(requestBody, exampleName)
  if (!bodyContentType) {
    return null
  }

  /** An example value */
  const example = getExampleFromBody(
    requestBody,
    bodyContentType,
    exampleName,
    requestBodyCompositionSelection,
    openapiVersion,
    jsonSchemaDialect,
  )
  if (!example) {
    return null
  }

  const explicitText = getExplicitExampleText(getExampleValue(example), bodyContentType)
  if (explicitText !== undefined) {
    return { mode: 'raw', value: explicitText, contentType: bodyContentType }
  }

  // Optional body properties default to "not sent", matching how optional parameters are
  // dropped by `isParamDisabled`. We only know a property is optional when the body has an
  // object schema that declares it outside `required`, so undeclared and required keys are
  // always kept. This mirrors the unchecked-by-default checkbox in the Test Request panel.
  // The array (edited) form path is unaffected: it carries its own per-row `isDisabled`.
  const resolvedBodySchema: SchemaObject | undefined = resolveFormSchema(
    requestBody.content[bodyContentType]?.schema,
    requestBodyCompositionSelection,
  )
  const objectBodySchema = resolvedBodySchema && isObjectSchema(resolvedBodySchema) ? resolvedBodySchema : undefined
  // Composition (allOf/oneOf/anyOf) can mark a property required inside a subschema we do not
  // merge here, so skip dropping entirely for composed schemas rather than risk removing an
  // effectively-required field.
  const isComposed = Boolean(objectBodySchema?.allOf || objectBodySchema?.oneOf || objectBodySchema?.anyOf)
  const bodyProperties = objectBodySchema && !isComposed ? objectBodySchema.properties : undefined
  const requiredBodyProperties = new Set(objectBodySchema && !isComposed ? (objectBodySchema.required ?? []) : [])
  // `Object.hasOwn` (not `in`) so an undeclared key named like an `Object.prototype` member
  // (`toString`, `constructor`, …) is not misread as declared-and-optional and dropped.
  const isOptionalBodyProperty = (key: string) =>
    Boolean(bodyProperties && Object.hasOwn(bodyProperties, key) && !requiredBodyProperties.has(key))

  const media = requestBody.content[bodyContentType]
  const aspNetNaming = usesAspNetFormNaming(bodyContentType, media, options?.multipartNaming)
  if (media && needsMultipartEncoding(bodyContentType, media)) {
    // Raw editors store JSON text, while form editors store named rows.
    const value: unknown = (() => {
      if (typeof example.value !== 'string') {
        return example.value
      }
      try {
        return JSON.parse(example.value)
      } catch {
        return example.value
      }
    })()
    // Already serialized payloads and uploaded bodies retain their bytes.
    if (typeof value === 'string' || value instanceof Blob) {
      return { mode: 'raw', value, contentType: bodyContentType }
    }
    const positional = isPositionalMultipart(bodyContentType, media)
    const orderedValue =
      positional && parseMimeType(bodyContentType).essence === 'multipart/form-data' && Array.isArray(value)
        ? value
            .filter((item) => !(isObject(item) && typeof item.name === 'string' && 'value' in item && item.isDisabled))
            .map((item, index) => {
              if (!isObject(item) || typeof item.name !== 'string' || !('value' in item)) {
                return item
              }
              const itemSchema = getMultipartItemSchema(resolvedBodySchema, index, media.itemSchema)
              return {
                [item.name]: coerceLeafValueToSchemaType(item.value, resolveLeafSchema(itemSchema, [item.name])),
              }
            })
        : value
    const multipartParts =
      !positional && Array.isArray(value)
        ? regroupMultipartRows(
            value.filter((row) => !row.isDisabled),
            resolvedBodySchema,
          ).flatMap((row) =>
            buildMultipart(
              {
                [row.name]: coerceLeafValueToSchemaType(row.value, resolveLeafSchema(resolvedBodySchema, [row.name])),
              },
              bodyContentType,
              media,
              resolvedBodySchema,
            ),
          )
        : buildMultipart(
            !positional && isObject(value)
              ? Object.fromEntries(Object.entries(value).filter(([key]) => !isOptionalBodyProperty(key)))
              : orderedValue,
            bodyContentType,
            media,
            resolvedBodySchema,
          )
    return {
      mode: 'multipart',
      contentType: bodyContentType,
      value: multipartParts,
    }
  }

  const formRows = (() => {
    if (!aspNetNaming || (!isObject(example.value) && !Array.isArray(example.value))) {
      return example.value
    }
    const includeMissing =
      options?.aspNetFilePlaceholders === true &&
      !getExampleValue(getExample(requestBody, exampleName, bodyContentType))
    const fields = getAspNetFormFields(
      example.value,
      resolvedBodySchema,
      requestBodyCompositionSelection,
      includeMissing,
    )
    return options?.aspNetFilePlaceholders
      ? fields.map((field) =>
          withAspNetMultipartFilePlaceholder(field, includeMissing, media?.encoding?.[field.rootName]?.contentType),
        )
      : fields
  })()

  if (aspNetNaming && bodyContentType === 'application/x-www-form-urlencoded' && Array.isArray(formRows)) {
    const value = formRows
      .filter((field) => !field.isDisabled && field.name)
      .flatMap((field): UrlEncoded['value'] => {
        const encoded = serializeFormPropertyWithEncoding(field.name, field.value, media?.encoding?.[field.rootName])
        const values: unknown[] = Array.isArray(field.value) ? field.value : [field.value]
        return (
          encoded ??
          values
            .filter((value) => value !== undefined && value !== null)
            .map((value) => ({ key: field.name, value: String(value) }))
        )
      })
    return { mode: 'urlencoded', value: [...value, ...getAspNetFormIndexFields(value.map(({ key }) => key))] }
  }

  // Form data - array format (from UI editor or flattened for ASP.NET Core)
  if (
    (bodyContentType === 'multipart/form-data' || bodyContentType === 'application/x-www-form-urlencoded') &&
    Array.isArray(formRows)
  ) {
    const exampleValue = formRows.filter((item) => !item.isDisabled) as {
      name: string
      rootName?: string
      value: unknown
    }[]

    const result: FormData | UrlEncoded =
      bodyContentType === 'multipart/form-data'
        ? {
            mode: 'formdata',
            value: [],
          }
        : {
            mode: 'urlencoded',
            value: [],
          }

    // When a multipart form was built from a nested object schema the UI emits leaf
    // rows with dotted names (e.g. `props.name`). Regroup them so the wire still gets
    // one JSON multipart part per top-level object property — matching the
    // OpenAPI 3.x multipart-as-JSON default. Url-encoded forms do not nest, so we
    // skip this for them. The predicate is schema-driven, so a user-named row like
    // `user.email` whose top-level prefix is not a nested object stays flat.
    //
    // Single pass: flat rows go into `entries` as-is; for each dotted-nested row, we
    // lazily allocate the regrouped object for its top-level key and push it into
    // `entries` at the position of the *first* matching row, then keep folding leaves
    // into the same live object reference so interleaved flat rows keep their order.
    const multipartSchema = result.mode === 'formdata' ? resolvedBodySchema : undefined
    const entries: typeof exampleValue =
      result.mode === 'formdata' && !aspNetNaming ? regroupMultipartRows(exampleValue, multipartSchema) : exampleValue

    // Loop over all entries and add them to the form
    entries.forEach(({ name, value, rootName }) => {
      if (!name) {
        return
      }
      const partEncoding = media?.encoding?.[aspNetNaming ? (rootName ?? name) : name]

      if (result.mode === 'formdata') {
        // Older saved form rows store JSON text. Only restore arrays declared by the schema.
        const schema = resolveLeafSchema(multipartSchema, [name])
        const restored = coerceLeafValueToSchemaType(value, schema)
        const arrayParts = serializeMultipartArray(name, Array.isArray(restored) ? restored : value, partEncoding)
        if (arrayParts) {
          result.value.push(...arrayParts.map(toMultipartPart))
          return
        }
      } else {
        // Edited rows store arrays and objects as JSON text, so restore them from the schema first.
        const restored = coerceLeafValueToSchemaType(value, resolveLeafSchema(resolvedBodySchema, [name]))
        const fields = serializeUrlEncodedProperty(name, restored, partEncoding)
        if (fields) {
          result.value.push(...fields)
          return
        }
      }

      // When the encoding sets style/explode, serialize objects/arrays RFC6570-style
      // (bracket or exploded notation) instead of JSON, so the wire request matches the
      // generated code snippet.
      const styleParts = serializeFormPropertyWithEncoding(name, value, partEncoding)
      if (styleParts) {
        for (const part of styleParts) {
          result.value.push({ type: 'text', key: part.key, value: part.value })
        }
        return
      }

      const partContentType = result.mode === 'formdata' ? partEncoding?.contentType : undefined

      // Handle file uploads
      if (value instanceof File && result.mode === 'formdata') {
        /**
         * We need to unwrap the proxies to get the file name due to the
         * "this" context in the proxy causing an illegal invocation error
         */
        const unwrappedValue = unpackProxyObject(value)
        const encodedValue =
          partContentType && partContentType !== unwrappedValue.type
            ? new File([unwrappedValue], unwrappedValue.name, {
                type: partContentType,
                lastModified: unwrappedValue.lastModified,
              })
            : unwrappedValue

        return result.value.push({
          type: 'file',
          key: name,
          value: encodedValue,
          contentType: partContentType,
        })
      }

      // Text and structured inputs
      if (value !== undefined && value !== null) {
        const serializedValue =
          typeof value === 'object' && value !== null ? JSON.stringify(unpackProxyObject(value)) : String(value)

        if (result.mode === 'formdata' && partContentType) {
          return result.value.push({
            type: 'text',
            key: name,
            value: serializedValue,
            contentType: partContentType,
          })
        }

        return result.value.push({
          type: 'text',
          key: name,
          value: serializedValue,
        })
      }

      return
    })

    if (aspNetNaming && result.mode === 'formdata') {
      const indices = getAspNetFormIndexFields(result.value.map(({ key }) => key))
      result.value.push(...indices.map(({ key, value }) => ({ type: 'text' as const, key, value })))
    }
    return result
  }

  // Form data - object format (from schema examples)
  // When the example value is a plain object and content type is form-urlencoded,
  // convert to URLSearchParams instead of JSON stringifying
  if (bodyContentType === 'application/x-www-form-urlencoded' && isObject(example.value)) {
    const result: UrlEncoded = {
      mode: 'urlencoded',
      value: [],
    }

    // Convert object properties to form fields
    for (const [key, value] of Object.entries(example.value)) {
      // Optional properties are left out unless the user enabled them (edited form path).
      if (isOptionalBodyProperty(key)) {
        continue
      }
      if (key && value !== undefined && value !== null) {
        const partEncoding = requestBody.content[bodyContentType]?.encoding?.[key]

        // Arrays repeat the field name. Encoding style/explode turns objects into bracket or exploded notation.
        const styleParts = serializeUrlEncodedProperty(key, value, partEncoding)
        if (styleParts) {
          for (const part of styleParts) {
            result.value.push({ key: part.key, value: part.value })
          }
          continue
        }

        const stringValue =
          typeof value === 'object' && value !== null ? JSON.stringify(unpackProxyObject(value)) : String(value)
        result.value.push({
          key,
          value: stringValue,
        })
      }
    }

    return result
  }

  // Form data - object format (from schema examples)
  if (bodyContentType === 'multipart/form-data' && isObject(example.value)) {
    const result: FormData = {
      mode: 'formdata',
      value: [],
    }

    for (const [key, value] of Object.entries(example.value)) {
      if (!key || value === undefined || value === null) {
        continue
      }

      // Optional properties are left out unless the user enabled them (edited form path).
      if (isOptionalBodyProperty(key)) {
        continue
      }

      const partEncoding = requestBody.content[bodyContentType]?.encoding?.[key]
      const arrayParts = serializeMultipartArray(key, value, partEncoding)
      if (arrayParts) {
        result.value.push(...arrayParts.map(toMultipartPart))
        continue
      }

      // Encoding style/explode turns objects into bracket or exploded notation instead of
      // the default single JSON part.
      const styleParts = serializeFormPropertyWithEncoding(key, value, partEncoding)
      if (styleParts) {
        for (const part of styleParts) {
          result.value.push({ type: 'text', key: part.key, value: part.value })
        }
        continue
      }

      const partContentType = getMultipartEncodingContentType(requestBody, bodyContentType, key)

      if (value instanceof File) {
        const unwrappedValue = unpackProxyObject(value)
        const encodedValue =
          partContentType && partContentType !== unwrappedValue.type
            ? new File([unwrappedValue], unwrappedValue.name, {
                type: partContentType,
                lastModified: unwrappedValue.lastModified,
              })
            : unwrappedValue

        result.value.push({
          type: 'file',
          key,
          value: encodedValue,
          contentType: partContentType,
        })
        continue
      }

      const serializedValue =
        typeof value === 'object' && value !== null ? JSON.stringify(unpackProxyObject(value)) : String(value)

      if (partContentType) {
        result.value.push({
          type: 'text',
          key,
          value: serializedValue,
          contentType: partContentType,
        })
        continue
      }

      result.value.push({
        type: 'text',
        key,
        value: serializedValue,
      })
    }

    return result
  }

  // Any other type
  const exampleValue =
    example.value !== null && typeof example.value === 'object' ? unpackProxyObject(example.value) : example.value

  // File type
  if (exampleValue instanceof File) {
    return {
      mode: 'raw',
      value: exampleValue,
      contentType: exampleValue.type,
    }
  }

  // Object type
  if (typeof exampleValue === 'object') {
    return {
      mode: 'raw',
      value: JSON.stringify(exampleValue),
      contentType: 'application/json',
    }
  }

  // Return binary or string values
  return {
    mode: 'raw',
    value: exampleValue,
  }
}
