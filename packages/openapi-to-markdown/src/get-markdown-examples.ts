import { isXmlMediaType } from '@scalar/helpers/http/is-xml-media-type'
import { isObject } from '@scalar/helpers/object/is-object'
import { getExampleValue } from '@scalar/workspace-store/helpers/get-example-value'
import { getResolvedRef, mergeSiblingReferences } from '@scalar/workspace-store/helpers/get-resolved-ref'
import { getExampleFromSchema, getXmlBodyExample } from '@scalar/workspace-store/request-example'
import type {
  ExampleObject,
  MediaTypeObject,
  ReferenceType,
  SchemaObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

import { type LinkedExample, type LinkedExampleSettings, getLinkedExample } from './linked-examples'

/** Example-bearing media types, parameters, and headers share the same precedence rules. */
export type ExampleSource = {
  schema?: unknown
  /** The schema of each item in sequential media, such as JSON Lines. */
  itemSchema?: unknown
  example?: unknown
  examples?: Record<string, unknown>
}

/** Named examples can contain a literal value or point to an external value. */
type MarkdownExample = {
  name?: string
  summary?: string
  description?: string
  /** Authored examples stay local; only synthesized fallbacks can be deduplicated. */
  generated?: boolean
} & (
  | { value: unknown; schemaExample?: true }
  | { externalValue: string }
  | { serializedValue: string }
  | { omitted: true }
  | { dataValue: unknown }
  | { error: string }
  | { linked: LinkedExample }
)

/** Mirrors the depth at which `getExampleFromSchema` stops following nested schemas. */
const EXAMPLE_DEPTH = 10

/**
 * Generated examples repeat every shared schema at each place it is used, up to ten levels deep.
 * A densely shared schema graph therefore produces billions of values, so larger examples are skipped.
 * The largest generated examples in the Stripe, GitHub, and Cloudflare descriptions have about 7,600 values.
 */
const MAX_GENERATED_EXAMPLE_VALUES = 10_000

/** Counts per schema and level. Share one across a page so each schema is counted once. */
export type ExampleValueCounts = WeakMap<object, Map<number, number>>

/**
 * Estimate how many values an example generated from this schema contains, stopping just past the limit.
 * Counts are cached per schema and level, so this is linear in the size of the schema graph.
 */
export const countGeneratedExampleValues = (
  root: unknown,
  limit = MAX_GENERATED_EXAMPLE_VALUES,
  counts: ExampleValueCounts = new WeakMap(),
): number => {
  const count = (input: unknown, level: number): number => {
    if (level > EXAMPLE_DEPTH || !isObject(input)) {
      return 1
    }
    const cached = counts.get(input)?.get(level)
    if (cached !== undefined) {
      return cached
    }
    const schema: unknown = getResolvedRef(input as SchemaObject, mergeSiblingReferences)
    if (!isObject(schema)) {
      return 1
    }
    // Supplied examples bypass schema expansion in the generator too.
    if (schema.example !== undefined || (Array.isArray(schema.examples) && schema.examples.length > 0)) {
      return 1
    }
    let total = 1
    const add = (child: unknown): void => {
      if (total <= limit) {
        total += count(child, level + 1)
      }
    }
    if (isObject(schema.properties)) {
      Object.values(schema.properties).forEach(add)
    }
    if (isObject(schema.patternProperties)) {
      Object.values(schema.patternProperties).forEach(add)
    }
    if (isObject(schema.additionalProperties)) {
      add(schema.additionalProperties)
    }
    if (schema.items !== undefined) {
      add(schema.items)
    }
    if (Array.isArray(schema.prefixItems)) {
      schema.prefixItems.forEach(add)
    }
    if (Array.isArray(schema.allOf)) {
      schema.allOf.forEach(add)
    }
    const anyOf = Array.isArray(schema.anyOf) ? schema.anyOf : []
    const variants = Array.isArray(schema.oneOf) ? schema.oneOf : anyOf
    // Object and array generation can use the first variant, while other unions skip null.
    // A discriminator can choose any variant, so bound the largest candidate in that case.
    const nonNull = variants.find((variant) => {
      const resolved = getResolvedRef(variant, mergeSiblingReferences)
      return isObject(resolved) && resolved.type !== 'null'
    })
    const candidates =
      isObject(schema.discriminator) && schema.discriminator.defaultMapping !== undefined
        ? variants
        : [variants[0], nonNull]
    let variantCount = 0
    for (const candidate of candidates) {
      if (candidate !== undefined && total <= limit && variantCount <= limit) {
        variantCount = Math.max(variantCount, count(candidate, level + 1))
      }
    }
    total += variantCount
    const levels = counts.get(input) ?? new Map<number, number>()
    levels.set(level, total)
    counts.set(input, levels)
    return total
  }
  return count(root, 0)
}

/** Preserve supplied values; generate a fallback only when examples are not supplied. */
export const getMarkdownExamples = (
  source: ExampleSource,
  mediaType: string,
  mode?: 'read' | 'write',
  openapiVersion = '3.2.0',
  // Schema metadata can be upgraded while example fields still follow the original version.
  schemaOpenapiVersion = openapiVersion,
  linked = false,
  /** Generate the example the HTML shows, even in linked mode. */
  linkedExample?: LinkedExampleSettings & { counts?: ExampleValueCounts },
): MarkdownExample[] => {
  if (source.example !== undefined) {
    return [{ value: source.example }]
  }
  const examples = Object.entries(source.examples ?? {})
  if (examples.length) {
    const authored = examples.flatMap(([name, reference]): MarkdownExample[] => {
      const example = getResolvedRef<unknown>(reference)
      if (!isObject(example)) {
        return []
      }
      const metadata = {
        name,
        summary: typeof example.summary === 'string' ? example.summary : undefined,
        description: typeof example.description === 'string' ? example.description : undefined,
      }
      if (example.value !== undefined) {
        return [{ ...metadata, value: example.value }]
      }
      if (/^3\.2\./.test(openapiVersion) && typeof example.serializedValue === 'string') {
        return [{ ...metadata, serializedValue: example.serializedValue }]
      }
      if (typeof example.externalValue === 'string') {
        return [{ ...metadata, externalValue: example.externalValue }]
      }
      if (/^3\.2\./.test(openapiVersion) && example.dataValue !== undefined) {
        return [{ ...metadata, dataValue: example.dataValue }]
      }
      return []
    })
    if (linkedExample) {
      const firstExample = getResolvedRef(examples[0]![1] as ReferenceType<ExampleObject>)
      // XML responses and webhook payloads can generate from the schema when the selected
      // Example Object has metadata but no value. A selected XML example still hides the variant picker.
      const needsValue =
        (linkedExample.kind === 'payload' || isXmlMediaType(mediaType)) &&
        firstExample?.externalValue === undefined &&
        getExampleValue(firstExample) === undefined
      if (firstExample === undefined || needsValue) {
        return [
          ...getGeneratedLinkedExample(source, mediaType, {
            ...linkedExample,
            selectResponseVariant: firstExample === undefined,
          }),
          ...authored,
        ]
      }
    }
    return authored
  }
  const schema = getResolvedRef(source.schema as SchemaObject, mergeSiblingReferences)
  if (isObject(schema) && schema.example !== undefined) {
    return [{ value: schema.example, schemaExample: true }]
  }
  if (isObject(schema) && Array.isArray(schema.examples) && schema.examples.length) {
    return schema.examples.map((value) => ({ value, schemaExample: true }))
  }
  if (linked) {
    return linkedExample ? getGeneratedLinkedExample(source, mediaType, linkedExample) : []
  }
  if (!isObject(schema)) {
    return []
  }
  if (countGeneratedExampleValues(source.schema) > MAX_GENERATED_EXAMPLE_VALUES) {
    return [{ omitted: true }]
  }
  if (isXmlMediaType(mediaType)) {
    const result = getXmlBodyExample(source.schema as SchemaObject, undefined, {
      mode,
      openapiVersion: schemaOpenapiVersion,
    })
    return [
      result.xml === undefined
        ? { error: 'Unable to generate an XML example.', generated: true }
        : { serializedValue: result.xml, generated: true },
    ]
  }
  const value = getExampleFromSchema(getResolvedRef(source.schema as SchemaObject, mergeSiblingReferences), {
    mode,
  })
  return value === undefined ? [] : [{ value, generated: true }]
}

/** Generate an opted-in linked-mode example, leaving it out quietly when it is too large or fails. */
const getGeneratedLinkedExample = (
  source: ExampleSource,
  mediaType: string,
  { counts, ...settings }: LinkedExampleSettings & { counts?: ExampleValueCounts },
): MarkdownExample[] => {
  const schema = source.schema ?? source.itemSchema
  if (countGeneratedExampleValues(schema, MAX_GENERATED_EXAMPLE_VALUES, counts) > MAX_GENERATED_EXAMPLE_VALUES) {
    return []
  }
  try {
    const example = getLinkedExample(source as MediaTypeObject, mediaType, settings)
    return example ? [{ linked: example, generated: true }] : []
  } catch {
    // One schema the generator cannot handle must not stop the rest of the page.
    return []
  }
}
