import { getStreamFormat } from '@scalar/helpers/http/is-streaming-content-type'
import { isXmlMediaType } from '@scalar/helpers/http/is-xml-media-type'
import { isYamlMediaType } from '@scalar/helpers/http/is-yaml-media-type'
import { parseMimeType } from '@scalar/helpers/http/mime-type'
import type { HarRequest, FormDataParam as Param } from '@scalar/types/snippetz'

import { getExampleValue, getExplicitExampleText } from '@/helpers/get-example-value'
import { getResolvedRef, mergeSiblingReferences } from '@/helpers/get-resolved-ref'
import { isFileSchema } from '@/helpers/is-file-schema'
import { serializeStreamExample } from '@/helpers/serialize-stream-example'
import { snapshotSchemaForExample } from '@/helpers/snapshot-schema'
import { unpackProxyObject } from '@/helpers/unpack-proxy'
import {
  coerceLeafValueToSchemaType,
  getExample,
  getExampleFromBody,
  getExampleFromSchema,
  resolveLeafSchema,
  serializeFormPropertyWithEncoding,
  serializeMultipartArray,
} from '@/request-example/builder'
import { usesAspNetFormNaming } from '@/request-example/builder/body/aspnet-form-fields'
import { needsMultipartEncoding } from '@/request-example/builder/body/build-multipart'
import { buildRequestBody } from '@/request-example/builder/body/build-request-body'
import { serializeMultipartBody } from '@/request-example/builder/body/encode-multipart-body'
import { serializeUrlEncodedProperty } from '@/request-example/builder/body/serialize-form-property'
import { resolve } from '@/resolve'
import type { MediaTypeObject, RequestBodyObject, SchemaObject } from '@/schemas/v3.2/strict/openapi-document'
import { isArraySchema, isObjectSchema } from '@/schemas/v3.2/strict/type-guards'

import type { OperationToHarProps } from './operation-to-har'

// These fields describe or identify a schema without applying assertions to the body.
const binarySchemaMetadata = new Set([
  '__scalar_',
  '$schema',
  '$id',
  '$anchor',
  '$dynamicAnchor',
  '$comment',
  '$defs',
  '$vocabulary',
  'definitions',
  'title',
  'description',
  'deprecated',
  'readOnly',
  'writeOnly',
  'externalDocs',
  'xml',
])

type ProcessBodyProps = Pick<
  OperationToHarProps,
  | 'multipartNaming'
  | 'contentType'
  | 'example'
  | 'requestBodyCompositionSelection'
  | 'openapiVersion'
  | 'jsonSchemaDialect'
> & {
  requestBody: RequestBodyObject
}

type MultipartEncodingMap = MediaTypeObject['encoding']

/**
 * Builds a HAR param for an uploaded file. `fileName` is what snippet generators read to emit real
 * file handling (for example `files=` in Python or `new Blob` in fetch). `value` keeps the
 * `@filename` placeholder for consumers that only read the text value.
 */
const buildFileParam = (name: string, fileName: string, contentType?: string): Param => ({
  name,
  value: `@${fileName}`,
  fileName,
  ...(contentType ? { contentType } : {}),
})

/** True when the schema describes a binary file (`type: string, format: binary`). */
const isBinarySchema = (schema: SchemaObject | undefined): boolean =>
  !!schema && 'type' in schema && schema.type === 'string' && 'format' in schema && schema.format === 'binary'

/**
 * Example generation turns a binary property into the `@filename` placeholder string.
 * Use the schema to tell that apart from a normal text field that happens to start with `@`.
 */
const getBinaryPlaceholderFileName = (value: unknown, schema: SchemaObject | undefined): string | undefined =>
  typeof value === 'string' && value.startsWith('@') && isBinarySchema(schema) ? value.slice(1) : undefined

/**
 * Converts a form-data body into HAR `Param[]` entries for `multipart/form-data`
 * and `application/x-www-form-urlencoded` requests.
 *
 * Per OpenAPI 3.1.x Encoding Object, each property's serialization is governed
 * by an optional Encoding entry. When `style` / `explode` / `allowReserved` is
 * set, the value is serialized RFC6570-style and `contentType` is ignored.
 * Multipart arrays apply the encoding to each item and repeat the property name.
 * Object items default to JSON, and uploaded files retain their filename references.
 *
 * @param obj - The form-data payload, either an object keyed by property name
 *   or a HAR-style `{ name, value, isDisabled }[]` array.
 * @param encoding - The `encoding` map from the Media Type Object, if any.
 *   Used only at the top level (`parentKey` undefined).
 * @param parentKey - When set, we are flattening a nested object inside another
 *   property; encoding is ignored and keys are joined with `.` (legacy default).
 * @param isMultipart - True for `multipart/form-data`. Gates the spec defaults
 *   for object properties and array items. Urlencoded bodies retain their existing
 *   serialization and flattening behavior.
 */
const objectToFormParams = (
  obj: object | { name: string; value: unknown; isDisabled: boolean }[],
  encoding?: MultipartEncodingMap,
  parentKey?: string,
  isMultipart = false,
  schema?: SchemaObject,
): Param[] => {
  const params: Param[] = []

  /** Ensure we do not include disabled items */
  const entries: [string, unknown][] = Array.isArray(obj)
    ? obj.filter((item) => !item.isDisabled).map((item) => [String(item.name), item.value])
    : Object.entries(obj)

  for (const [key, value] of entries) {
    if (value === undefined || value === null) {
      continue
    }

    const partEncoding = parentKey ? undefined : encoding?.[key]

    if (isMultipart && !parentKey) {
      const restored = Array.isArray(obj) ? coerceLeafValueToSchemaType(value, resolveLeafSchema(schema, [key])) : value
      const arrayParts = serializeMultipartArray(key, Array.isArray(restored) ? restored : value, partEncoding)
      if (arrayParts) {
        for (const part of arrayParts) {
          if (part.value instanceof File) {
            params.push(buildFileParam(part.key, part.value.name, part.contentType ?? part.value.type))
            continue
          }
          params.push({
            name: part.key,
            value: part.value,
            ...(part.contentType ? { contentType: part.contentType } : {}),
          })
        }
        continue
      }
    }
    /**
     * Per OpenAPI 3.1.1: when style, explode, or allowReserved is explicitly set on the
     * encoding entry, contentType (implicit or explicit) is ignored and the value is
     * serialized as if it were a query-style parameter.
     */
    const hasFormStyle =
      partEncoding &&
      (partEncoding.style !== undefined ||
        partEncoding.explode !== undefined ||
        partEncoding.allowReserved !== undefined)
    /**
     * Per OAS 3.1.x Encoding Object: `contentType` SHALL be ignored if the request body
     * media type is not a multipart. For `application/x-www-form-urlencoded` we still
     * honor `style`/`explode`/`allowReserved` (handled above), but a `contentType`-only
     * entry has no effect — values fall through to the dotted-key flattening default.
     */
    const explicitContentType = hasFormStyle || !isMultipart ? undefined : partEncoding?.contentType

    /**
     * When the encoding sets style/explode/allowReserved, serialize the value RFC6570-style
     * (bracket/exploded notation) and ignore contentType. See `serializeFormPropertyWithEncoding`
     * for the per-style rules; it returns null for primitives, Files, and arrays of Files, which
     * then fall through to the dedicated branches below. HAR represents multipart and urlencoded
     * the same way via `PostData.params`, so the resulting parts work for both.
     */
    const binaryPlaceholderFileName =
      isMultipart && !parentKey ? getBinaryPlaceholderFileName(value, resolveLeafSchema(schema, [key])) : undefined
    const styleParams = isMultipart
      ? serializeFormPropertyWithEncoding(key, value, partEncoding)
      : serializeUrlEncodedProperty(
          key,
          // Edited rows store arrays and objects as JSON text, so restore them like the request builder does.
          Array.isArray(obj) ? coerceLeafValueToSchemaType(value, resolveLeafSchema(schema, [key])) : value,
          partEncoding,
        )
    if (styleParams) {
      for (const param of styleParams) {
        params.push({ name: param.key, value: param.value })
      }
    } else if (value instanceof File) {
      /**
       * File values render as `@filename` references, the conventional cURL syntax for an
       * attached file. Picked up by snippet renderers downstream (e.g. `--form 'x=@file.png'`).
       */
      const file = unpackProxyObject(value)
      params.push(buildFileParam(key, file.name, explicitContentType ?? (isMultipart ? file.type : undefined)))
    } else if (binaryPlaceholderFileName !== undefined) {
      /** A binary property filled in by example generation, so it is a file and not a text field. */
      params.push(buildFileParam(key, binaryPlaceholderFileName, explicitContentType))
    } else if (explicitContentType && typeof value === 'object') {
      /**
       * Per OAS 3.1.x Encoding Object: an explicit `encoding[key].contentType` on a
       * complex value overrides the default and emits a single part containing the value
       * JSON-stringified into that media type. Only reachable when style/explode/allowReserved
       * are unset (otherwise contentType is ignored — see the style branch above).
       */
      params.push({
        name: key,
        value: JSON.stringify(unpackProxyObject(value)),
        contentType: explicitContentType,
      })
    } else if (isMultipart && !parentKey && !hasFormStyle && typeof value === 'object' && !Array.isArray(value)) {
      /**
       * Per OpenAPI 3.x: a top-level multipart property whose value is an object (and not a File)
       * defaults to a single part encoded as application/json, rather than being flattened
       * into multiple parts with dotted keys.
       */
      params.push({
        name: key,
        value: JSON.stringify(unpackProxyObject(value)),
        contentType: 'application/json',
      })
    } else if (Array.isArray(value)) {
      for (const item of value) {
        if (item instanceof File) {
          const file = unpackProxyObject(item)
          params.push(buildFileParam(key, file.name, isMultipart ? file.type : undefined))
        } else {
          params.push({ name: key, value: String(item) })
        }
      }
    } else if (typeof value === 'object') {
      /**
       * Legacy fallback: flatten nested objects into dotted-key parts. Reached when the
       * multipart JSON-default branches above don't apply — i.e. either inside a recursive
       * call (`parentKey` set) or on `application/x-www-form-urlencoded` bodies without an
       * explicit encoding entry. Strict OAS 3.1.x would use `style: form, explode: true` as
       * the urlencoded default (inner keys become top-level params); we keep dotted keys for
       * backwards compatibility with consumers that already parse this shape.
       */
      const nestedParams = objectToFormParams(value, undefined, key)

      for (const param of nestedParams) {
        params.push({ name: `${key}.${param.name}`, value: param.value })
      }
    } else {
      params.push({
        name: key,
        value: String(value),
        ...(explicitContentType ? { contentType: explicitContentType } : {}),
      })
    }
  }

  return params
}

/**
 * Processes the request body and returns the processed data
 * Returns undefined if no example is found
 */
export const processBody = ({
  requestBody,
  contentType,
  example,
  openapiVersion,
  jsonSchemaDialect,
  requestBodyCompositionSelection,
  multipartNaming,
}: ProcessBodyProps): HarRequest['postData'] => {
  const _contentType = contentType || Object.keys(requestBody.content)[0] || ''
  /** Empty when "Other" is selected so snippets do not inject `Content-Type: other`. */
  const harMimeType = _contentType === 'other' ? '' : _contentType
  const getFileName = (file: File): string => unpackProxyObject(file).name || 'filename'
  const filePostData = (fileName: string): HarRequest['postData'] => ({
    mimeType: harMimeType,
    text: `@${fileName}`,
    _fileName: fileName,
  })
  const encoding = requestBody.content[_contentType]?.encoding

  const media = requestBody.content[_contentType]
  const aspNetNaming = usesAspNetFormNaming(_contentType, media, multipartNaming)
  if (media && (aspNetNaming || needsMultipartEncoding(_contentType, media))) {
    const exampleName = example ?? Object.keys(media.examples ?? {})[0] ?? 'default'
    const body = buildRequestBody(
      { ...requestBody, 'x-scalar-selected-content-type': { [exampleName]: _contentType } },
      exampleName,
      requestBodyCompositionSelection,
      openapiVersion,
      jsonSchemaDialect,
      { multipartNaming, aspNetFilePlaceholders: aspNetNaming && _contentType === 'multipart/form-data' },
    )
    if (aspNetNaming && body?.mode === 'urlencoded') {
      return { mimeType: harMimeType, params: body.value.map(({ key, value }) => ({ name: key, value })) }
    }
    if (aspNetNaming && body?.mode === 'formdata') {
      return {
        mimeType: harMimeType,
        params: body.value.flatMap((part): Param[] => {
          if (part.type === 'file') {
            return [buildFileParam(part.key, part.value.name, part.contentType ?? part.value.type)]
          }
          if (part.type !== 'text') {
            return []
          }
          return [{ name: part.key, value: part.value, ...(part.contentType ? { contentType: part.contentType } : {}) }]
        }),
      }
    }
    if (body?.mode === 'multipart') {
      const encoded = serializeMultipartBody(body.value, body.contentType)
      return {
        mimeType: encoded.contentType,
        // HAR text cannot embed file bytes synchronously. Keep visible file placeholders.
        text: encoded.chunks
          .map((chunk) => {
            if (chunk instanceof File) {
              return `@${getFileName(chunk)}`
            }
            return chunk instanceof Blob ? 'BINARY' : String(chunk)
          })
          .join(''),
      }
    }
  }

  // Check if this is a form data content type
  const isFormData = _contentType === 'multipart/form-data' || _contentType === 'application/x-www-form-urlencoded'

  // Check if this is an XML content type
  if (isXmlMediaType(_contentType)) {
    const xmlExample = getExampleFromBody(
      requestBody,
      _contentType,
      example ?? '',
      requestBodyCompositionSelection,
      openapiVersion,
      jsonSchemaDialect,
    )
    return xmlExample ? { mimeType: harMimeType, text: xmlExample.value as string } : undefined
  }

  // Get the example value
  const selected = getExampleValue(getExample(requestBody, example, contentType))
  const explicitText = getExplicitExampleText(selected, _contentType)
  if (explicitText !== undefined) {
    return { mimeType: harMimeType, text: explicitText }
  }
  const _example = selected?.value

  // Return the provided top level example
  if (typeof _example !== 'undefined') {
    const exampleValue = _example !== null && typeof _example === 'object' ? unpackProxyObject(_example) : _example

    if (isFormData && typeof exampleValue === 'object' && exampleValue !== null) {
      return {
        mimeType: harMimeType,
        params: objectToFormParams(
          exampleValue,
          encoding,
          undefined,
          _contentType === 'multipart/form-data',
          getResolvedRef(requestBody.content[_contentType]?.schema, mergeSiblingReferences),
        ),
      }
    }

    if (exampleValue instanceof File) {
      return filePostData(getFileName(exampleValue))
    }

    return {
      mimeType: harMimeType,
      text:
        typeof exampleValue === 'string'
          ? exampleValue
          : (serializeStreamExample(exampleValue, _contentType, false) ?? JSON.stringify(exampleValue)),
    }
  }

  // OpenAPI 3.1+ can describe a raw binary body using just its media type.
  const streamFormat = getStreamFormat(_contentType)
  const { essence } = parseMimeType(_contentType)
  const isNonFormWholeBody =
    !isFormData &&
    !streamFormat &&
    !isYamlMediaType(essence) &&
    !['application/x-www-form-urlencoded', 'application/edn', 'application/graphql', 'application/javascript'].includes(
      essence,
    )
  const supportsRawBinaryMediaType = openapiVersion === undefined || /^3\.[1-9]\d*(?:\.|$)/.test(openapiVersion)
  if (
    media &&
    media.schema === undefined &&
    media.itemSchema === undefined &&
    supportsRawBinaryMediaType &&
    isNonFormWholeBody &&
    !essence.includes('*') &&
    isFileSchema({ __scalar_: '' }, false, _contentType)
  ) {
    return filePostData('filename')
  }

  const contentSchema = getResolvedRef(media?.schema ?? media?.itemSchema)
  if (typeof contentSchema !== 'undefined') {
    const exampleSchema = snapshotSchemaForExample(contentSchema)
    if (_contentType === 'multipart/form-data' && isObjectSchema(exampleSchema)) {
      // Adapt upgraded upload fields only on the code example's private snapshot.
      // The generator already supports the legacy binary shape, including file arrays.
      for (const [name, property] of Object.entries(exampleSchema.properties ?? {})) {
        const resolved = resolve.schema(property)
        const file = resolved && isArraySchema(resolved) ? resolve.schema(resolved.items) : resolved
        if (
          file &&
          !('type' in file) &&
          !('properties' in file) &&
          !file.allOf &&
          !file.oneOf &&
          !file.anyOf &&
          !file.contentSchema &&
          isFileSchema(file, false)
        ) {
          const binary: SchemaObject = { ...file, type: 'string', format: 'binary' }
          exampleSchema.properties![name] =
            resolved && isArraySchema(resolved) ? { ...resolved, items: binary } : binary
        }
      }
    }
    // A raw binary schema can omit its type and carry only annotations.
    // Any constraints or authored examples still go through schema example generation.
    const isMetadataOnlyBinaryBody =
      isNonFormWholeBody &&
      media?.schema !== undefined &&
      !exampleSchema.readOnly &&
      Object.keys(exampleSchema).every(
        (key) => binarySchemaMetadata.has(key) || (supportsRawBinaryMediaType && key === 'contentMediaType'),
      ) &&
      isFileSchema(exampleSchema, false, _contentType)
    if (isMetadataOnlyBinaryBody) {
      return filePostData('filename')
    }
    const schemaPath = ['requestBody']
    // A legacy mixed multipart schema can describe a file containing the complete payload.
    const isWholeBody = !streamFormat || (streamFormat === 'multipart' && media?.schema !== undefined)
    const extractedExample = getExampleFromSchema(
      exampleSchema,
      {
        compositionSelection: requestBodyCompositionSelection,
        mode: 'write',
        openapiVersion,
        jsonSchemaDialect,
        binaryAsFile: _contentType === 'multipart/form-data',
        generatedBinaryFilePath: !isFormData && isWholeBody ? schemaPath : undefined,
      },
      {
        schemaPath,
      },
    )

    if (extractedExample !== undefined) {
      if (isFormData && typeof extractedExample === 'object' && extractedExample !== null) {
        return {
          mimeType: harMimeType,
          params: objectToFormParams(
            extractedExample,
            encoding,
            undefined,
            _contentType === 'multipart/form-data',
            contentSchema,
          ),
        }
      }

      if (extractedExample instanceof File) {
        return filePostData(getFileName(extractedExample))
      }

      return {
        mimeType: harMimeType,
        text:
          serializeStreamExample(extractedExample, _contentType, media?.schema === undefined) ??
          (typeof extractedExample === 'string' ? extractedExample : JSON.stringify(extractedExample)),
      }
    }
  }

  return undefined
}
