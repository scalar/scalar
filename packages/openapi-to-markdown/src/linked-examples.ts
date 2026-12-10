import { isJsonMediaType } from '@scalar/helpers/http/is-json-media-type'
import { getStreamFormat } from '@scalar/helpers/http/is-streaming-content-type'
import { isXmlMediaType } from '@scalar/helpers/http/is-xml-media-type'
import { isYamlMediaType } from '@scalar/helpers/http/is-yaml-media-type'
import { parseMimeType } from '@scalar/helpers/http/mime-type'
import { prettyPrintJson } from '@scalar/helpers/json/pretty-print-json'
import { isObject } from '@scalar/helpers/object/is-object'
import { getResolvedRef, mergeSchemaReferenceChain } from '@scalar/workspace-store/helpers/get-resolved-ref'
import { isFileSchema } from '@scalar/workspace-store/helpers/is-file-schema'
import { isTypeObject } from '@scalar/workspace-store/helpers/is-type-object'
import { normalizeLinkedBooleanSchema } from '@scalar/workspace-store/helpers/normalize-boolean-schemas'
import { serializeStreamExample } from '@scalar/workspace-store/helpers/serialize-stream-example'
import {
  DEFAULT_VISIBLE_REQUEST_BODY_PROPERTIES,
  sortPropertyNames,
} from '@scalar/workspace-store/helpers/sort-property-names'
import { getExampleFromSchema, getXmlBodyExample } from '@scalar/workspace-store/request-example'
import type {
  MediaTypeObject,
  SchemaObject,
  SchemaReferenceType,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

/**
 * Which example the HTML reference generates for a media type that has no authored one.
 *
 * - `response`: the response card (blocks `getExampleContent`).
 * - `payload`: a webhook's request payload (blocks `operationToHar`, through `processBody`).
 */
type LinkedExampleKind = 'response' | 'payload'

/** Settings the HTML reference reads from the document when it generates an example. */
export type LinkedExampleSettings = {
  kind: LinkedExampleKind
  /** The version the document declared before any upgrade, as the HTML passes it. */
  openapiVersion: string
  jsonSchemaDialect?: string
  /** The XML response card suppresses its variant picker while a named example is selected. */
  selectResponseVariant?: boolean
}

/** A generated example as the HTML server-renders it, cut to the rows it shows. */
export type LinkedExample = {
  value: string
  lang: string
  /** The size the HTML's own limits measure, when it differs from the printed value's. */
  size?: number
  /** The number of lines kept, when the HTML only renders the start of a long example. */
  truncatedTo?: number
}

/**
 * ScalarCodeBlock virtualizes a response example over 100 lines (`sourceLines.length > 100`)
 * or over 8,192 characters (`MAX_HIGHLIGHTED_LINE_LENGTH`).
 */
const MAX_UNVIRTUALIZED_LINES = 100
const MAX_UNVIRTUALIZED_CHARACTERS = 8_192

/**
 * A virtualized block server-renders the rows in its first viewport: use-code-viewport's
 * 480 px initial height over 24 px rows is 20 rows, plus its overscan of 8 and the partial row.
 */
const SERVER_RENDERED_LINES = 480 / 24 + 8 + 1

/**
 * CodeExample switches a webhook payload to plain virtual text over 20,000 characters
 * (`VIRTUALIZATION_THRESHOLD`), which shows the compact HAR text instead of the formatted
 * payload. Such a payload is left out rather than printed as one enormous line.
 */
const MAX_PAYLOAD_CHARACTERS = 20_000

/**
 * The HTML always renders the example it opens on, but a few very long lines can still be
 * larger than a whole page. Past this size, that example counts against the page budget too.
 */
const MAX_DEFAULT_EXAMPLE_CHARACTERS = 20_000

/** The grammar blocks `getExampleLanguage` picks for a response example. */
const getResponseLanguage = (mediaType: string): string => {
  const streamFormat = getStreamFormat(mediaType)
  if (isJsonMediaType(mediaType) || streamFormat === 'json-lines' || streamFormat === 'json-seq') {
    return 'json'
  }
  if (isXmlMediaType(mediaType)) {
    return 'xml'
  }
  const { subtype } = parseMimeType(mediaType)
  if (subtype === 'yaml' || subtype === 'x-yaml' || subtype.endsWith('+yaml')) {
    return 'yaml'
  }
  return subtype === 'html' ? 'html' : 'text'
}

/** The grammar blocks CodeExample's `webhookLanguage` picks for a payload. */
const getPayloadLanguage = (mediaType: string): string => {
  if (mediaType.includes('json')) {
    return 'json'
  }
  if (mediaType.includes('xml')) {
    return 'xml'
  }
  if (mediaType.includes('yaml') || mediaType.includes('yml')) {
    return 'yaml'
  }
  return mediaType.includes('text/plain') ? 'text' : 'json'
}

/** Schema keywords that describe a body without constraining it; blocks `processBody`. */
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

type CompositionSchema = SchemaReferenceType<SchemaObject> | boolean

/** Read composition keywords across aliases without expanding the referenced schema graph. */
const resolveCompositionSchema = (schema: CompositionSchema | undefined): SchemaObject | boolean | undefined =>
  getResolvedRef(schema as SchemaObject | boolean | undefined, mergeSchemaReferenceChain)

/**
 * The root union the response card picks a variant from, and its default variant.
 * Mirrors blocks `getResponseVariants`, which uses the first variant that is not `null`.
 */
const getResponseCompositionSelection = (media: MediaTypeObject): Record<string, number> | undefined => {
  const schema = resolveCompositionSchema(media.schema ?? media.itemSchema)
  if (
    !isObject(schema) ||
    (Array.isArray(schema.examples) && schema.examples[0] !== undefined) ||
    schema.example !== undefined ||
    schema.default !== undefined ||
    schema.const !== undefined ||
    schema.enum !== undefined
  ) {
    return undefined
  }
  const composition = schema.oneOf ? 'oneOf' : 'anyOf'
  const variants = schema[composition]
  if (!Array.isArray(variants) || variants.length < 2) {
    return undefined
  }
  // Boolean schemas are variants too; the HTML resolves them to schema objects.
  const options = variants.flatMap((variant, index) => {
    if (getResolvedRef(variant) === undefined) {
      return []
    }
    const resolved = resolveCompositionSchema(variant)
    return isObject(resolved) || typeof resolved === 'boolean' ? [{ index, resolved }] : []
  })
  if (options.length < 2) {
    return undefined
  }
  const selected =
    options.find(({ resolved }) => !isObject(resolved) || !('type' in resolved) || resolved.type !== 'null') ??
    options[0]!
  return { [composition]: selected.index }
}

/** Picker traversal must stay bounded independently of schema example generation. */
const MAX_PAYLOAD_PICKER_VISITS = 10_000
const MAX_PAYLOAD_PICKER_DEPTH = 50

type ObjectRun = { type?: unknown } & Partial<Record<'properties' | 'patternProperties' | 'additionalProperties', true>>

type AllOfPickers = {
  index: number
  selection: Record<string, number>
  hasObjectBody: boolean
  objectRun: ObjectRun
}

/** Like the reference's allOf display, consecutive object members share one segment. */
const appendObjectRun = (group: AllOfPickers, schema: SchemaObject): void => {
  if ('type' in schema && schema.type !== undefined) {
    group.objectRun.type ??= schema.type
  }
  for (const key of ['properties', 'patternProperties', 'additionalProperties'] as const) {
    if (key in schema) {
      group.objectRun[key] = true
    }
  }
}

const finishObjectRun = (group: AllOfPickers): void => {
  group.hasObjectBody ||= isTypeObject(group.objectRun)
  group.objectRun = {}
}

/** Match the initial selections published by visible request body schema pickers. */
const getPayloadCompositionSelection = (schema: CompositionSchema | undefined): Record<string, number> | undefined => {
  const selection: Record<string, number> = {}
  const ancestors = new Set<CompositionSchema>()
  const ancestorReferences = new Set<string>()
  let visitsLeft = MAX_PAYLOAD_PICKER_VISITS
  const isNonNull = (input: CompositionSchema): boolean => {
    const resolved = resolveCompositionSchema(input)
    return !isObject(resolved) || !('type' in resolved) || resolved.type !== 'null'
  }
  const seed = (
    input: CompositionSchema,
    path: string,
    depth: number,
    showProperties: boolean,
    group?: AllOfPickers,
  ): boolean => {
    if (depth > MAX_PAYLOAD_PICKER_DEPTH || visitsLeft-- <= 0) {
      return false
    }

    const reference = isObject(input) && '$ref' in input && typeof input.$ref === 'string' ? input.$ref : undefined
    if (ancestors.has(input) || (reference !== undefined && ancestorReferences.has(reference))) {
      return true
    }
    const target = resolveCompositionSchema(input)
    if (!isObject(target)) {
      if (group && typeof target === 'boolean') {
        finishObjectRun(group)
      }
      return true
    }

    ancestors.add(input)
    if (reference !== undefined) {
      ancestorReferences.add(reference)
    }
    if (group) {
      appendObjectRun(group, target)
    }

    for (const keyword of ['oneOf', 'anyOf'] as const) {
      const branches = target[keyword]
      if (!branches?.length) {
        continue
      }
      let inherited = false
      let nonNull = 0
      for (const branch of branches) {
        if (visitsLeft-- <= 0) {
          return false
        }
        if (group) {
          inherited =
            isObject(branch) &&
            '$ref' in branch &&
            typeof branch.$ref === 'string' &&
            ancestorReferences.has(branch.$ref)
          if (inherited) {
            break
          }
        } else if (isNonNull(branch) && ++nonNull === 2) {
          // A direct nullable union with one remaining branch has no picker.
          selection[`${path}.${keyword}`] = 0
          break
        }
      }

      if (group) {
        // Hidden inherited choices still occupy their ordinal and do not split the object run.
        const index = group.index++
        if (!inherited) {
          finishObjectRun(group)
          group.selection[`${path}.${index}.${keyword}`] = 0
        }
      }
    }

    if (showProperties && 'properties' in target) {
      const properties = target.properties ?? {}
      const names = Object.keys(properties)
      if (names.length > visitsLeft) {
        return false
      }
      // The reference partitions plain request bodies after sorting and hiding read-only fields.
      // Discriminator selectors stay whole, as do the members of an inline composition.
      const visibleNames =
        depth === 0 &&
        names.length > DEFAULT_VISIBLE_REQUEST_BODY_PROPERTIES &&
        isTypeObject(target) &&
        !target.discriminator?.mapping
          ? sortPropertyNames(target, target.discriminator, { hideReadOnly: true, linked: true }).slice(
              0,
              DEFAULT_VISIBLE_REQUEST_BODY_PROPERTIES,
            )
          : names
      for (const name of visibleNames) {
        if (!seed(properties[name]!, `${path}.${name}`, depth + 1, false)) {
          return false
        }
      }
    }

    const allOf = target.allOf ?? []
    if (allOf.length > visitsLeft) {
      return false
    }
    if (!group) {
      visitsLeft -= allOf.length
    }
    const members = group ? allOf : allOf.filter(isNonNull)
    // The HTML flattens a lone allOf member before mounting its pickers.
    const nextGroup: AllOfPickers | undefined =
      group ?? (members.length > 1 ? { index: 0, selection: {}, hasObjectBody: false, objectRun: {} } : undefined)
    if (!group && nextGroup) {
      appendObjectRun(nextGroup, target)
    }
    for (const member of members) {
      if (!seed(member, path, depth + 1, showProperties, nextGroup)) {
        return false
      }
    }

    // A named field that mixes an object body and pickers keeps them in a collapsed panel.
    // Choice-only groups still render inline and seed their indexed selections.
    if (!group && nextGroup) {
      finishObjectRun(nextGroup)
      if (showProperties || !nextGroup.hasObjectBody) {
        Object.assign(selection, nextGroup.selection)
      }
    }
    ancestors.delete(input)
    if (reference !== undefined) {
      ancestorReferences.delete(reference)
    }
    return true
  }

  return schema === undefined || seed(schema, 'requestBody', 0, true) ? selection : undefined
}

/** Cut a long response example to the rows the HTML renders before it hydrates. */
const toServerRenderedRows = (value: string, lang: string): LinkedExample => {
  const lines = value.split('\n')
  if (lines.length <= MAX_UNVIRTUALIZED_LINES && value.length <= MAX_UNVIRTUALIZED_CHARACTERS) {
    return { value, lang }
  }
  // A few very long lines are virtualized too, but every one of them is rendered.
  if (lines.length <= SERVER_RENDERED_LINES) {
    return { value, lang }
  }
  return { value: lines.slice(0, SERVER_RENDERED_LINES).join('\n'), lang, truncatedTo: SERVER_RENDERED_LINES }
}

/** Generate the response card's example the way blocks `getExampleContent` does. */
const getResponseExample = (
  media: MediaTypeObject,
  mediaType: string,
  { openapiVersion, jsonSchemaDialect, selectResponseVariant = true }: LinkedExampleSettings,
): LinkedExample | undefined => {
  const compositionSelection = selectResponseVariant ? getResponseCompositionSelection(media) : undefined
  if (isXmlMediaType(mediaType)) {
    const { xml } = getXmlBodyExample(media.schema as SchemaObject | undefined, undefined, {
      mode: 'read',
      compositionSelection,
      emptyString: 'string',
      openapiVersion,
      jsonSchemaDialect,
      onDiagnostic: ignoreDiagnostic,
    })
    return xml === undefined ? undefined : toServerRenderedRows(xml, 'xml')
  }
  const schema = media.schema ?? media.itemSchema
  if (schema === undefined || getResolvedRef(schema) === undefined) {
    return undefined
  }
  // The generator resolves references itself, so recursive schemas keep their type information.
  const content = getExampleFromSchema(schema as SchemaObject, {
    emptyString: 'string',
    mode: 'read',
    compositionSelection,
    openapiVersion,
    jsonSchemaDialect,
  })
  if (content === undefined) {
    return undefined
  }
  const language = getResponseLanguage(mediaType)
  const stream = serializeStreamExample(content, mediaType, media.schema === undefined)
  if (stream !== undefined) {
    return toServerRenderedRows(stream, language)
  }
  if (typeof content === 'string' && language !== 'json') {
    return toServerRenderedRows(content, language)
  }
  // Structured values the HTML formats as JSON take the JSON label.
  const value = prettyPrintJson(content as Parameters<typeof prettyPrintJson>[0])
  return toServerRenderedRows(value, typeof content === 'object' && content !== null ? 'json' : language)
}

/** A build has no reader for XML diagnostics, and an example that fails is left out quietly. */
const ignoreDiagnostic = (): void => undefined

/** A webhook payload that is a file, which the HTML shows as a `@filename` reference. */
const filePayload = (mediaType: string, name = 'filename'): LinkedExample => ({
  value: `@${name}`,
  lang: getPayloadLanguage(mediaType),
})

/** OpenAPI 3.1 and later can describe a raw binary body; blocks `supportsRawBinaryMediaType`. */
const supportsRawBinary = (openapiVersion: string): boolean => /^3\.[1-9]\d*(?:\.|$)/.test(openapiVersion)

/**
 * Generate a webhook's payload the way blocks `processBody` writes the HAR `postData.text`,
 * then format it the way ScalarCodeBlock displays it.
 */
const getPayloadExample = (
  media: MediaTypeObject,
  mediaType: string,
  { openapiVersion, jsonSchemaDialect }: LinkedExampleSettings,
): LinkedExample | undefined => {
  // Form bodies become HAR params rather than text, so the HTML shows no payload for them.
  // Other multipart bodies are serialized with a random boundary, which no build can reproduce.
  const { essence, type } = parseMimeType(mediaType)
  if (type === 'multipart' || mediaType === 'application/x-www-form-urlencoded') {
    return undefined
  }
  const schema = media.schema ?? media.itemSchema
  const compositionSelection = getPayloadCompositionSelection(schema)
  if (!compositionSelection) {
    return undefined
  }
  if (isXmlMediaType(mediaType)) {
    const { xml } = getXmlBodyExample(media.schema as SchemaObject | undefined, undefined, {
      mode: 'write',
      compositionSelection,
      openapiVersion,
      jsonSchemaDialect,
      schemaPath: ['requestBody'],
      onDiagnostic: ignoreDiagnostic,
    })
    return xml === undefined || xml.length > MAX_PAYLOAD_CHARACTERS ? undefined : { value: xml, lang: 'xml' }
  }
  const streamFormat = getStreamFormat(mediaType)
  const isNonFormWholeBody =
    !streamFormat &&
    !isYamlMediaType(essence) &&
    !['application/x-www-form-urlencoded', 'application/edn', 'application/graphql', 'application/javascript'].includes(
      essence,
    )
  // OpenAPI 3.1 and later can describe a raw binary body with its media type alone.
  if (
    schema === undefined &&
    isNonFormWholeBody &&
    supportsRawBinary(openapiVersion) &&
    !essence.includes('*') &&
    isFileSchema({ __scalar_: '' } as SchemaObject, false, mediaType)
  ) {
    return filePayload(mediaType)
  }
  // Siblings of a reference are dropped, as in the HTML.
  const resolved = getResolvedRef(schema as SchemaObject | undefined)
  if (!isObject(resolved)) {
    return undefined
  }
  if (
    isNonFormWholeBody &&
    media.schema !== undefined &&
    !('readOnly' in resolved && resolved.readOnly) &&
    Object.keys(resolved).every(
      (key) => binarySchemaMetadata.has(key) || (supportsRawBinary(openapiVersion) && key === 'contentMediaType'),
    ) &&
    isFileSchema(resolved, false, mediaType)
  ) {
    return filePayload(mediaType)
  }
  const content = getExampleFromSchema(
    resolved,
    {
      compositionSelection,
      mode: 'write',
      openapiVersion,
      jsonSchemaDialect,
      // A legacy mixed multipart schema can describe a file containing the complete payload.
      generatedBinaryFilePath:
        !streamFormat || (streamFormat === 'multipart' && media.schema !== undefined) ? ['requestBody'] : undefined,
    },
    { schemaPath: ['requestBody'] },
  )
  if (content === undefined) {
    return undefined
  }
  if (content instanceof File) {
    return filePayload(mediaType, content.name || 'filename')
  }
  const text =
    serializeStreamExample(content, mediaType, media.schema === undefined) ??
    (typeof content === 'string' ? content : JSON.stringify(content))
  if (text === undefined || text.length > MAX_PAYLOAD_CHARACTERS) {
    return undefined
  }
  // ScalarCodeBlock re-indents any payload that parses as a JSON object or array.
  return { value: prettyPrintJson(text), lang: getPayloadLanguage(mediaType), size: text.length }
}

/** Cap the linked schema positions inspected before generation. */
const MAX_LINKED_SCHEMA_POSITIONS = 50_000

/**
 * Generate the example the HTML reference shows for a media type without authored examples,
 * with the HTML's own generator options, cut to what it server-renders.
 */
export const getLinkedExample = (
  media: MediaTypeObject,
  mediaType: string,
  settings: LinkedExampleSettings,
): LinkedExample | undefined => {
  const normalized = { ...media }
  // Match workspace normalization at every schema position without expanding shared references.
  for (const key of ['schema', 'itemSchema'] as const) {
    const schema = media[key]
    if (schema === undefined) {
      continue
    }
    const result = normalizeLinkedBooleanSchema(schema, MAX_LINKED_SCHEMA_POSITIONS)
    if (result === undefined) {
      return undefined
    }
    normalized[key] = result as MediaTypeObject[typeof key]
  }
  return settings.kind === 'response'
    ? getResponseExample(normalized, mediaType, settings)
    : getPayloadExample(normalized, mediaType, settings)
}

/**
 * The generated characters one page may add beyond the examples the HTML shows by default.
 * afdocs' page-size check passes a Markdown page under 50,000 characters.
 */
const PAGE_BUDGET = 25_000

/** Track one page's generated examples, so a page with many responses stays within its size check. */
export type LinkedExampleBudget = {
  /** Reserve room for an example. Examples the HTML shows by default fit unless they are huge. */
  take: (characters: number, shownByDefault: boolean) => boolean
  /** Return room an example reserved but did not use, such as one printed as a link instead. */
  refund: (characters: number, shownByDefault: boolean) => void
}

export const createLinkedExampleBudget = (limit = PAGE_BUDGET): LinkedExampleBudget => {
  let remaining = limit
  return {
    take: (characters, shownByDefault) => {
      if (shownByDefault && characters <= MAX_DEFAULT_EXAMPLE_CHARACTERS) {
        return true
      }
      if (characters > remaining) {
        return false
      }
      remaining -= characters
      return true
    },
    refund: (characters, shownByDefault) => {
      if (!shownByDefault || characters > MAX_DEFAULT_EXAMPLE_CHARACTERS) {
        remaining += characters
      }
    },
  }
}
