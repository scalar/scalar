import { isDefined } from '@scalar/helpers/array/is-defined'
import { isJsonMediaType } from '@scalar/helpers/http/is-json-media-type'
import { escapeJsonPointer } from '@scalar/helpers/json/escape-json-pointer'
import { unescapeJsonPointer } from '@scalar/helpers/json/unescape-json-pointer'
import { isObject, isObjectLike } from '@scalar/helpers/object/is-object'

import {
  type DynamicScope,
  createSchemaDynamicRefResolver,
  isDynamicRef,
  pushDynamicScope,
} from '@/helpers/dynamic-ref'
import { getResolvedRef } from '@/helpers/get-resolved-ref'
import { isFileSchema } from '@/helpers/is-file-schema'
import { resolveFormSchema } from '@/helpers/resolve-form-schema'
import { unpackProxyShallow } from '@/helpers/unpack-proxy'
import { getLiteralPropertyPatternNames, matchPropertyPattern } from '@/request-example/match-property-pattern'
import { resolve } from '@/resolve'
import type { SchemaObject } from '@/schemas/v3.2/strict/openapi-document'

import {
  applyObjectExampleNegation,
  getScalarExampleNegation,
  hasObjectExampleNegation,
  resetObjectExampleNegationCache,
} from './apply-example-negation'
import { generateContainsArray, getArrayDialect, getUniqueArrayItemCandidates } from './array-contains'
import { type ExampleIntersection, composeExampleAllOf } from './compose-example-all-of'
import { EXAMPLE_EVALUATION, type ExampleEvaluation, type ExampleEvaluationState } from './example-evaluation'
import { getNumericExample } from './get-numeric-example'
import { getNumericOneOfExample } from './get-numeric-one-of-example'
import { getNumericEnumOneOfMatcher, getNumericOneOfConstraints } from './get-numeric-one-of-matcher'
import { type SchemaPrimitiveType, matchesSchemaType } from './schema-value-type'

/** Maximum recursion depth to prevent infinite loops in circular references */
const MAX_LEVELS_DEEP = 10

/** Keep an impossible required value distinct from an ordinarily omitted value. */
const UNSATISFIABLE_EXAMPLE = Symbol('UNSATISFIABLE_EXAMPLE')

/**
 * How many schemas one example may visit at full depth. An example that fits is rendered exactly as the
 * depth cap alone would render it.
 *
 * The depth cap bounds how deep the walk goes, not how wide. References to schemas that reference each
 * other branch at every level, so a handful of them per schema is enough for the walk to never finish.
 * The largest examples in big real-world documents (Stripe, GitHub, Kubernetes) stay just below this.
 */
const MAX_EXAMPLE_VISITS = 10_000

/**
 * How many schemas each shallower attempt may visit once an example does not fit at full depth. An example
 * this large is already long to read, and up to nine of these attempts can run for a single example.
 */
const MAX_REDUCED_EXAMPLE_VISITS = 2_000

/** Default name used for additional properties when no custom name is provided */
const DEFAULT_ADDITIONAL_PROPERTIES_NAME = 'additionalProperty'

/** Bound dictionary padding and retries when keys do not yield a renderable value. */
const MAX_ADDITIONAL_PROPERTIES = 1_000

/** Bound the number of property pattern comparisons used to pad one dictionary. */
const MAX_PROPERTY_PATTERN_CHECKS = 1_000

/** A representative key search is best-effort, even for patterns that match no candidate. */
const MAX_PATTERN_PROPERTY_CANDIDATES = 32

/** Limit new padding when an API description asks for an unusually large example. */
const MAX_STRING_PADDING = 4_096

/** Ignore malformed bounds from unvalidated descriptions. */
const readLengthBound = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : fallback

/**
 * Base64 of the bytes "scalar". Six bytes encode without `=` padding and the output avoids `+`, `/`,
 * `-` and `_`, so strict decoders accept it under both the standard and URL-safe alphabets (RFC 4648).
 */
const BASE64_EXAMPLE = 'c2NhbGFy'

/** Content encodings whose example is the base64 placeholder (compared case-insensitively, as in RFC 2045). */
const BASE64_CONTENT_ENCODINGS = new Set(['base64', 'base64url'])

/**
 * Mapping of OpenAPI string formats to example values.
 * Used to generate realistic examples for different string formats.
 */
const genericExampleValues: Record<string, string> = {
  'duration': 'P1D',
  'email': 'hello@example.com',
  'hostname': 'example.com',
  // https://tools.ietf.org/html/rfc6531#section-3.3
  'idn-email': 'jane.doe@example.com',
  // https://tools.ietf.org/html/rfc5890#section-2.3.2.3
  'idn-hostname': 'example.com',
  'ipv4': '192.0.2.1',
  'ipv6': '2001:db8::1',
  'iri-reference': '/entity/1',
  // https://tools.ietf.org/html/rfc3987
  'iri': 'https://example.com/entity/123',
  'json-pointer': '/nested/objects',
  'password': 'super-secret',
  'regex': '[a-z]',
  // https://tools.ietf.org/html/draft-handrews-relative-json-pointer-01
  'relative-json-pointer': '1/nested/objects',
  // either a URI or relative-reference https://tools.ietf.org/html/rfc3986#section-4.1
  'uri-reference': '../folder',
  'uri-template': 'https://example.com/{id}',
  'uri': 'https://example.com',
  'uuid': '123e4567-e89b-12d3-a456-426614174000',
  // Keep the version and variant bits consistent with each requested UUID format.
  'uuid1': 'c232ab00-9414-11ec-b3c8-9f6bdeced846',
  'uuid2': '000003e8-9414-21ec-b300-9f6bdeced846',
  'uuid3': '5df41881-3aed-3515-88a7-2f4a814cf09e',
  'uuid4': '919108f7-52d1-4320-9bac-f847db4148a8',
  'uuid5': '2ed6657d-e927-568b-95e1-2665a8aea6a2',
  'uuid6': '1ec9414c-232a-6b00-b3c8-9f6bdeced846',
  'uuid7': '017f22e2-79b0-7cc3-98c4-dc0c0c07398f',
  'uuid8': '2489e9ad-2ee2-8e00-8ec9-32d5f69181c0',
  'object-id': '6592008029c8c3e4dc76256c',
}

/** Fit a free-form placeholder using JSON Schema character counts. */
const fitPlainStringExample = (value: string, minLength: number, maxLength: number): string => {
  if (minLength === 0 && maxLength === Number.POSITIVE_INFINITY) {
    return value
  }

  const characters = Array.from(value)
  if (characters.length > maxLength) {
    return characters.slice(0, maxLength).join('')
  }

  const padding = Math.min(minLength, maxLength) - characters.length
  return padding > 0 ? value + 'a'.repeat(Math.min(padding, MAX_STRING_PADDING)) : value
}

/** Distribute characters and separators evenly so no label exceeds its format's limit. */
const buildLabels = (
  length: number,
  maxLabelLength: number,
  separator: string,
  character: string,
  labelCount = Math.ceil((length + 1) / (maxLabelLength + 1)),
): string => {
  const labelCharacterCount = length - labelCount + 1
  const size = Math.floor(labelCharacterCount / labelCount)
  const remainder = labelCharacterCount % labelCount
  return Array.from({ length: labelCount }, (_, index) => character.repeat(size + Number(index < remainder))).join(
    separator,
  )
}

/** The four octets and three separators take at least seven characters. */
const buildIpv4Example = (length: number): string => {
  const extraCharacters = length - 7
  const octets = ['0', '10', '192']
  const extraPerOctet = octets.length - 1
  return Array.from({ length: 4 }, (_, index) => {
    const padding = Math.max(0, Math.min(extraPerOctet, extraCharacters - index * extraPerOctet))
    return octets[padding]
  }).join('.')
}

/** Generate a length-compatible address without cutting through the local part or domain. */
const fitEmailExample = (value: string, minLength: number, maxLength: number): string => {
  if (value.length >= minLength && value.length <= maxLength) {
    return value
  }

  const length = Math.max(minLength, Math.min(maxLength, 'a@b.co'.length))
  // SMTP allows up to 254 characters for a mailbox and up to 64 in its local part.
  if (length < 3 || length > 254 || length > maxLength) {
    return value
  }
  if (length < 5) {
    return `${'a'.repeat(length - 2)}@b`
  }

  const suffix = length >= 8 ? '.test' : '.co'.slice(0, length - 3)
  const localLength = Math.min(64, length - suffix.length - 2)
  const domainPrefixLength = length - localLength - suffix.length - 1
  return `${'a'.repeat(localLength)}@${buildLabels(domainPrefixLength, 63, '.', 'b')}${suffix}`
}

/** Choose an RFC 4648 quantum that fits, retaining the existing encoding when no quantum fits. */
const fitBase64Example = (minLength: number, maxLength: number): string => {
  if (BASE64_EXAMPLE.length >= minLength && BASE64_EXAMPLE.length <= maxLength) {
    return BASE64_EXAMPLE
  }

  // Complete quanta work with strict decoders for both alphabets.
  const shortestLength = Math.ceil(minLength / 4) * 4
  const preferredLength = Math.floor(Math.min(maxLength, BASE64_EXAMPLE.length) / 4) * 4
  const length = Math.max(shortestLength, preferredLength)
  return length <= maxLength && length <= MAX_STRING_PADDING ? 'A'.repeat(length) : BASE64_EXAMPLE
}

/** Vary the optional fractional seconds of an ISO timestamp without changing its timezone. */
const fitTimeExample = (value: string, minLength: number, maxLength: number): string => {
  if (value.length >= minLength && value.length <= maxLength) {
    return value
  }
  const seconds = value.slice(0, -'.000Z'.length)
  const milliseconds = value.slice(-4, -1)
  const wholeLength = seconds.length + 1
  if (wholeLength >= minLength && maxLength < wholeLength + 2 && wholeLength <= maxLength) {
    return `${seconds}Z`
  }
  const length = Math.max(minLength, Math.min(maxLength, value.length), wholeLength + 2)
  if (length > maxLength || length > MAX_STRING_PADDING) {
    return value
  }
  const precision = length - wholeLength - 1
  return `${seconds}.${milliseconds.slice(0, precision).padEnd(precision, '0')}Z`
}

/** Fit length bounds where possible, keeping the original formatted value when no suitable example can be generated. */
const fitFormattedStringExample = (format: string, value: string, minLength: number, maxLength: number): string => {
  if (value.length >= minLength && value.length <= maxLength) {
    return value
  }

  const length = Math.max(minLength, Math.min(maxLength, value.length))
  if (length > maxLength || length > MAX_STRING_PADDING) {
    return value
  }

  switch (format) {
    case 'hostname':
    case 'idn-hostname':
      return length >= 1 && length <= 253 ? buildLabels(length, 63, '.', 'b') : value
    case 'ipv4':
      return length >= 7 && length <= 15 ? buildIpv4Example(length) : value
    case 'ipv6': {
      if (length < 2 || length > 45) {
        return value
      }
      if (length > 39) {
        // RFC 4291 permits an IPv4 tail after six hextets, which can take up to 45 characters.
        const prefix = '1111:1111:1111:1111:1111:1111:'
        return prefix + buildIpv4Example(length - prefix.length)
      }
      if (length < 15) {
        return length === 2 ? '::' : `::${buildLabels(length - 2, 4, ':', '1')}`
      }
      return buildLabels(length, 4, ':', '1', 8)
    }
    case 'uri':
    case 'iri': {
      const prefix = 'https://example.com/'
      if (length >= prefix.length) {
        return fitPlainStringExample(prefix, length, length)
      }
      return length >= 2 ? `x:${'a'.repeat(length - 2)}` : value
    }
    case 'uri-reference':
    case 'iri-reference':
    case 'uri-template':
    case 'regex':
      return 'a'.repeat(length)
    case 'json-pointer':
      return length === 0 ? '' : `/${'a'.repeat(length - 1)}`
    case 'relative-json-pointer':
      if (length < 2) {
        return length === 1 ? '0' : value
      }
      return `0/${'a'.repeat(length - 2)}`
    case 'duration':
      return length >= 3 ? `P${'0'.repeat(length - 3)}1D` : value
    default:
      // Fixed-width formats such as UUID cannot fit a range that excludes their width.
      return value
  }
}

/**
 * Generate a string placeholder, honoring length bounds where the format allows it.
 * Binary examples use filename placeholders unless the caller requests File objects.
 */
const getStringExample = (
  schema: SchemaObject,
  options: GetExampleFromSchemaOptions | undefined,
  schemaPath: readonly string[],
): string | File => {
  const fallback = options?.emptyString ?? ''
  if (isFileSchema(schema, false)) {
    if (isGeneratedBinaryFilePath(options, schemaPath)) {
      return new File([], 'filename', { lastModified: 0 })
    }
    return '@filename'
  }

  const minLength = readLengthBound('minLength' in schema ? schema.minLength : undefined, 0)
  const maxLength = readLengthBound('maxLength' in schema ? schema.maxLength : undefined, Number.POSITIVE_INFINITY)
  const format = 'format' in schema ? schema.format : undefined
  const encoding = typeof schema.contentEncoding === 'string' ? schema.contentEncoding.toLowerCase() : undefined

  // Encoding takes precedence over overlapping format hints and the legacy OpenAPI 3.0 byte format.
  if ((encoding && BASE64_CONTENT_ENCODINGS.has(encoding)) || format === 'byte') {
    return fitBase64Example(minLength, maxLength)
  }

  if (format === 'date' || format === 'date-time' || format === 'time') {
    // Do not persist enclosing objects or arrays with generated clock-dependent values.
    generatedCurrentTime = true
    const iso = new Date().toISOString()
    if (format === 'date') {
      return iso.split('T')[0]!
    }
    return fitTimeExample(format === 'time' ? iso.split('T')[1]! : iso, minLength, maxLength)
  }

  if (format && Object.hasOwn(genericExampleValues, format)) {
    const value = genericExampleValues[format]!
    if (format === 'email' || format === 'idn-email') {
      return fitEmailExample(value, minLength, maxLength)
    }
    if (format === 'password') {
      return fitPlainStringExample(fallback ? value : '', minLength, maxLength)
    }
    if (format !== 'object-id' || fallback || minLength > 0) {
      return fitFormattedStringExample(format, value, minLength, maxLength)
    }
  }

  return options?.preserveStringFallback ? fallback : fitPlainStringExample(fallback, minLength, maxLength)
}

/**
 * WeakMap cache for memoizing resolved example results.
 * Uses the resolved schema object as the key for efficient lookups.
 */
const resultCache = new WeakMap<object, Map<string, unknown>>()

/**
 * Set once the depth cap has truncated something in the current attempt, or the attempt ran out of visits.
 *
 * A truncated value only holds at the level it was produced at, but `resultCache` keys carry no level,
 * so a value assembled around one must not be stored. Composition reaches that case: an `allOf` member
 * climbs a level without growing `schemaPath`, so a schema rendered just above the cap in one chain
 * shares its key with the same schema used at the top of a document, and the shallow use is served the
 * truncated result. Widening the key would cost the cache its hits everywhere, so storing simply stops
 * for the rest of the attempt instead. The walk is synchronous, so resetting at level 0 scopes this to one
 * attempt.
 */
let truncated = false

/** The depth cap of the attempt in progress. */
let levelsDeep = MAX_LEVELS_DEEP

/** Schemas the attempt in progress may still visit. Below zero, the attempt has been abandoned. */
let visitsLeft = MAX_EXAMPLE_VISITS

/** Whether an attempt is in progress, so that the calls it makes join it instead of starting another. */
let resolveExampleDynamicRef: ReturnType<typeof createSchemaDynamicRefResolver> | undefined

/**
 * What the attempt in progress has cached. An abandoned attempt removes its entries: they would make the
 * next call for the same schema cheaper, and so give it a different example than this one.
 */
let attemptCacheEntries: [entries: Map<string, unknown>, key: string][] = []

/** Prevent cached containers from retaining generated dates and times across calls. */
let generatedCurrentTime = false

/** Cache required property names per parent schema for O(1) membership checks */
const requiredNamesCache = new WeakMap<object, ReadonlySet<string>>()

/** Normalize schema identity for cache and cycle tracking */
const getSchemaCacheTarget = (schema: object): object => unpackProxyShallow(schema)

/**
 * Retrieves the set of required property names from a schema.
 * Caches the result in a WeakMap for efficient lookups.
 */
const getRequiredNames = (parentSchema: SchemaObject | undefined): ReadonlySet<string> | undefined => {
  if (!parentSchema) {
    return undefined
  }

  const cached = requiredNamesCache.get(parentSchema)
  if (cached) {
    return cached
  }

  if ('required' in parentSchema) {
    const required = parentSchema.required
    if (Array.isArray(required) && required.length > 0) {
      const set = new Set<string>(required)
      requiredNamesCache.set(parentSchema, set)
      return set
    }
  }

  return undefined
}

/**
 * Cache the result for a schema if it is an object type.
 * Primitive values are not cached to avoid unnecessary WeakMap operations.
 * Stores a map of cacheKey strings which is made up of the options object.
 *
 * Skips the cache while a dynamic scope is active: the same shared schema node can resolve to
 * different examples depending on the dynamic scope it was reached through, so caching it by object
 * identity would leak one scope's result into another.
 */
const cache = (schema: SchemaObject, result: unknown, cacheKey: string, skip = false) => {
  if (skip || truncated || generatedCurrentTime || typeof result !== 'object' || result === null) {
    return result
  }
  const cacheMap = resultCache.get(schema) ?? new Map()
  if (cacheMap) {
    cacheMap.set(cacheKey, result)
    attemptCacheEntries.push([cacheMap, cacheKey])
  }
  resultCache.set(schema, cacheMap)
  return result
}

/**
 * Check if a schema uses composition keywords (allOf, oneOf, anyOf).
 * These require special handling for merging or selecting schemas.
 */
const isComposed = (schema: SchemaObject): boolean => !!(schema.allOf || schema.oneOf || schema.anyOf)

/**
 * Determine if a property should be omitted based on the options.
 * Properties are omitted if they are not required and the option is enabled.
 */
const shouldOmitProperty = (
  schema: SchemaObject,
  parentSchema: SchemaObject | undefined,
  propertyName: string | undefined,
  options:
    | Pick<GetExampleFromSchemaOptions, 'omitEmptyAndOptionalProperties' | 'mode' | 'ignoreSchemaConst'>
    | undefined,
  isRequiredProperty = false,
): boolean => {
  // Early exits for schemas that should not be included (readOnly, writeOnly)
  if ((options?.mode === 'write' && schema.readOnly) || (options?.mode === 'read' && schema.writeOnly)) {
    return true
  }

  if (isRequiredProperty || options?.omitEmptyAndOptionalProperties !== true) {
    return false
  }

  // Never omit container types (objects/arrays) or composed schemas
  const isContainer = ('type' in schema && (schema.type === 'object' || schema.type === 'array')) || isComposed(schema)
  if (isContainer) {
    return false
  }

  // Do not omit if explicit example-like values are present
  if (
    ('examples' in schema && Array.isArray(schema.examples) && schema.examples.length > 0) ||
    ('example' in schema && schema.example !== undefined) ||
    ('default' in schema && schema.default !== undefined) ||
    (!options?.ignoreSchemaConst && 'const' in schema && schema.const !== undefined) ||
    ('enum' in schema && Array.isArray(schema.enum) && schema.enum.length > 0)
  ) {
    return false
  }

  // Check if the property is required
  const name = propertyName ?? schema.title ?? ''
  const requiredNames = getRequiredNames(parentSchema)
  const isRequired = requiredNames ? requiredNames.has(name) : false

  return !isRequired
}

/**
 * Merge two example values with predictable semantics.
 * Arrays are concatenated, objects are merged, otherwise the new value wins.
 */
const mergeExamples = (baseValue: unknown, newValue: unknown): unknown => {
  // A null/undefined contribution (e.g. a constraint-only allOf member such as
  // `not` or `if/then/else`, which produce no example) must not wipe what we have.
  if (newValue === undefined || newValue === null) {
    return baseValue
  }
  if (baseValue === undefined || baseValue === null) {
    return newValue
  }
  if (Array.isArray(baseValue) && Array.isArray(newValue)) {
    return [...baseValue, ...newValue]
  }
  // Files are scalar payloads; spreading them would erase their filename and bytes.
  if (baseValue instanceof File || newValue instanceof File) {
    return newValue
  }
  if (baseValue && typeof baseValue === 'object' && newValue && typeof newValue === 'object') {
    return { ...baseValue, ...newValue }
  }
  return newValue
}

type CompositionKeyword = 'anyOf' | 'oneOf'
const MAX_SCHEMA_VALIDATION_DEPTH = MAX_LEVELS_DEEP * 5

/** Cache composed schema resolution to preserve identity across recursion checks. */
const composedSchemaResolutionCache = new WeakMap<object, SchemaObject | undefined>()

const resolveComposedSchemaMember = (schema: SchemaObject): SchemaObject | undefined => {
  const rawSchema = getSchemaCacheTarget(schema)
  if (composedSchemaResolutionCache.has(rawSchema)) {
    return composedSchemaResolutionCache.get(rawSchema)
  }

  const resolved = '$ref' in schema ? resolve.schema(schema) : schema
  composedSchemaResolutionCache.set(rawSchema, resolved)
  return resolved
}

const schemaAllowsValue = (
  schema: SchemaObject,
  value: unknown,
  seen: Set<object> = new Set(),
  level: number = 0,
): boolean => {
  // Depth guard prevents stack overflows when composed schemas loop through wrapped resolver objects.
  if (level > MAX_SCHEMA_VALIDATION_DEPTH) {
    return true
  }

  const rawSchema = getSchemaCacheTarget(schema)

  if (seen.has(rawSchema)) {
    return true
  }
  seen.add(rawSchema)

  if ('type' in schema && !matchesSchemaType(schema.type, value)) {
    seen.delete(rawSchema)
    return false
  }

  const anyOf = schema.anyOf
  if (Array.isArray(anyOf) && anyOf.length > 0) {
    const matchesAnyOf = anyOf.some((item) => {
      const resolved = resolveComposedSchemaMember(item as SchemaObject)
      return !!resolved && schemaAllowsValue(resolved, value, seen, level + 1)
    })

    if (!matchesAnyOf) {
      seen.delete(rawSchema)
      return false
    }
  }

  const oneOf = schema.oneOf
  if (Array.isArray(oneOf) && oneOf.length > 0) {
    const matchesOneOf = oneOf.some((item) => {
      const resolved = resolveComposedSchemaMember(item as SchemaObject)
      return !!resolved && schemaAllowsValue(resolved, value, seen, level + 1)
    })

    if (!matchesOneOf) {
      seen.delete(rawSchema)
      return false
    }
  }

  const allOf = schema.allOf
  if (Array.isArray(allOf) && allOf.length > 0) {
    const matchesAllOf = allOf.every((item) => {
      const resolved = resolveComposedSchemaMember(item as SchemaObject)
      return !resolved || schemaAllowsValue(resolved, value, seen, level + 1)
    })

    if (!matchesAllOf) {
      seen.delete(rawSchema)
      return false
    }
  }

  seen.delete(rawSchema)
  return true
}

const pickEnumValue = (schema: SchemaObject, accept: (value: unknown) => boolean): unknown =>
  schema.enum?.find((value) => accept(value) && schemaAllowsValue(schema, value))

const INVALID_DEFAULT = Symbol('INVALID_DEFAULT')

type EnumExampleConstraints = {
  matchesNumericEnum?: (value: unknown) => boolean
  rejectsEnumValue?: (value: unknown) => boolean
}

const getEnumExampleConstraints = (schema: SchemaObject): EnumExampleConstraints => {
  const matchesNumericEnum = getNumericEnumOneOfMatcher(schema)
  const rejectsEnumValue =
    schema.not !== undefined && Array.isArray(schema.enum)
      ? getScalarExampleNegation(schema, matchesNumericEnum !== undefined)
      : undefined
  return { matchesNumericEnum, rejectsEnumValue }
}

const normalizeSchemaDefault = (
  schema: SchemaObject,
  { matchesNumericEnum, rejectsEnumValue } = getEnumExampleConstraints(schema),
): unknown | typeof INVALID_DEFAULT => {
  const defaultValue = schema.default
  const matchesOneOf =
    matchesNumericEnum ?? (typeof defaultValue === 'number' ? getNumericOneOfConstraints(schema)?.matches : undefined)
  if (!rejectsEnumValue?.(defaultValue) && (matchesOneOf?.(defaultValue) ?? schemaAllowsValue(schema, defaultValue))) {
    return defaultValue
  }

  return INVALID_DEFAULT
}

const getCompositionSelectionKey = (schemaPath: string[], composition: CompositionKeyword): string =>
  [...schemaPath, composition].join('.')

const getCompositionSelectionIndex = (
  schemaPath: string[],
  composition: CompositionKeyword,
  options: GetExampleFromSchemaOptions | undefined,
  length: number,
): number | undefined => {
  const rawIndex = options?.compositionSelection?.[getCompositionSelectionKey(schemaPath, composition)]

  if (typeof rawIndex !== 'number' || Number.isNaN(rawIndex)) {
    return undefined
  }

  return Math.max(0, Math.min(rawIndex, length - 1))
}

/** A choice applies once at its path; a union inside the chosen branch makes its own choice. */
const consumeCompositionSelection = (
  options: GetExampleFromSchemaOptions | undefined,
  schemaPath: string[],
  composition: CompositionKeyword,
): GetExampleFromSchemaOptions | undefined => {
  const key = getCompositionSelectionKey(schemaPath, composition)
  if (options?.compositionSelection?.[key] === undefined) {
    return options
  }
  const { [key]: _selection, ...compositionSelection } = options.compositionSelection
  return { ...options, compositionSelection }
}

/** Select a composition branch once for both generated values and supplied example metadata. */
export const selectExampleComposition = (
  schema: SchemaObject,
  schemaPath: string[],
  options?: GetExampleFromSchemaOptions,
  arrayItem = false,
  value?: Record<string, unknown>,
): SchemaObject | undefined => {
  const anyOfKeyword = schema.anyOf ? 'anyOf' : undefined
  const keyword = schema.oneOf ? 'oneOf' : anyOfKeyword
  const members = keyword ? schema[keyword] : undefined
  if (!keyword || !members?.length) {
    return undefined
  }
  const index =
    getCompositionSelectionIndex(schemaPath, keyword, options, members.length) ??
    getDiscriminatorSelectionIndex(schema, members, options, value)
  const isObject = 'properties' in schema || ('type' in schema && schema.type === 'object')
  const candidate =
    index !== undefined || isObject || arrayItem
      ? members[index ?? 0]
      : members.find((item) => {
          const resolved = resolve.schema(item)
          return resolved && (!('type' in resolved) || resolved.type !== 'null')
        })
  // The generator resolves the value at its entry point; serializers also need the reference site.
  return candidate as SchemaObject | undefined
}

/**
 * Use the discriminator as a generation hint. Only referenced variants have
 * implicit names; inline titles are display labels, not discriminator mappings.
 */
const getDiscriminatorSelectionIndex = (
  schema: SchemaObject,
  variants: NonNullable<SchemaObject['oneOf']>,
  options: GetExampleFromSchemaOptions | undefined,
  value?: Record<string, unknown>,
): number | undefined => {
  const discriminator = schema.discriminator
  if (discriminator?.defaultMapping === undefined) {
    return undefined
  }

  const property = 'properties' in schema ? schema.properties?.[discriminator.propertyName] : undefined
  const resolvedProperty = property ? resolve.schema(property) : undefined
  const propertyName =
    options?.xml && resolvedProperty && 'xml' in resolvedProperty
      ? (resolvedProperty.xml?.name ?? discriminator.propertyName)
      : discriminator.propertyName
  const variableValue = resolvedProperty?.['x-variable']
    ? options?.variables?.[resolvedProperty['x-variable']]
    : undefined
  const declaredValue = resolvedProperty ? getDeclaredValue(resolvedProperty, options) : undefined
  const schemaValue = variableValue !== undefined ? variableValue : declaredValue
  const tag = value ? value[propertyName] : schemaValue
  const findReference = (reference: string): number =>
    variants.findIndex((variant) => '$ref' in variant && variant.$ref === reference)
  const findComponent = (name: string): number => findReference(`#/components/schemas/${escapeJsonPointer(name)}`)
  const findTarget = (target: string): number => {
    // Prefer a component name when the same string could also be a relative URI.
    const componentIndex = findComponent(target)
    return componentIndex >= 0 ? componentIndex : findReference(target)
  }

  if (typeof tag === 'string') {
    const explicit =
      discriminator.mapping && Object.hasOwn(discriminator.mapping, tag) ? discriminator.mapping[tag] : undefined
    const mappedIndex = explicit === undefined ? findComponent(tag) : findTarget(explicit)
    // A broken explicit mapping must not silently select the fallback.
    if (explicit !== undefined || mappedIndex >= 0) {
      return mappedIndex >= 0 ? mappedIndex : undefined
    }
  }

  const fallbackIndex = findTarget(discriminator.defaultMapping)
  return fallbackIndex >= 0 ? fallbackIndex : undefined
}

const COMPONENT_SCHEMA_PREFIX = '#/components/schemas/'

/**
 * Find the discriminator value that selects `variant`: the explicit mapping key that targets it,
 * or the component name, which is the implicit mapping.
 */
const getDiscriminatorTag = (
  discriminator: NonNullable<SchemaObject['discriminator']>,
  variant: NonNullable<SchemaObject['oneOf']>[number],
): string | undefined => {
  if (!('$ref' in variant) || typeof variant.$ref !== 'string') {
    return undefined
  }
  const reference = variant.$ref
  const componentName = reference.startsWith(COMPONENT_SCHEMA_PREFIX)
    ? unescapeJsonPointer(reference.slice(COMPONENT_SCHEMA_PREFIX.length))
    : undefined
  const mapped = Object.entries(discriminator.mapping ?? {}).find(
    ([, target]) => target === reference || target === componentName,
  )
  return mapped?.[0] ?? componentName
}

/** Preserve authored or intentionally omitted values while following the same composition choices as generation. */
const hasPreservedDiscriminatorValue = (
  schema: NonNullable<SchemaObject['oneOf']>[number] | undefined,
  propertyName: string | undefined,
  options: GetExampleFromSchemaOptions | undefined,
  schemaPath: string[],
  seen: Set<object> = new Set(),
  level: number = 0,
): boolean => {
  const resolved = schema && resolve.schema(schema)
  if (!resolved || level > MAX_LEVELS_DEEP) {
    return false
  }
  if (propertyName === undefined && shouldOmitProperty(resolved, undefined, undefined, { mode: options?.mode })) {
    return true
  }
  const target = getSchemaCacheTarget(resolved)
  if (seen.has(target)) {
    return false
  }
  const nextSeen = new Set(seen).add(target)
  const variable = resolved['x-variable']
  const value =
    variable && options?.variables?.[variable] !== undefined
      ? options.variables[variable]
      : getDeclaredValue(resolved, options)
  if (value !== undefined) {
    return (
      propertyName === undefined || (value !== null && typeof value === 'object' && Object.hasOwn(value, propertyName))
    )
  }
  if (propertyName !== undefined && 'properties' in resolved) {
    const property = resolved.properties?.[propertyName]
    const resolvedProperty = property && resolve.schema(property)
    if (resolvedProperty && shouldOmitProperty(resolvedProperty, resolved, propertyName, options)) {
      return true
    }
    if (
      hasPreservedDiscriminatorValue(property, undefined, options, [...schemaPath, propertyName], nextSeen, level + 1)
    ) {
      return true
    }
  }
  const anyOfKeyword = resolved.anyOf ? 'anyOf' : undefined
  const keyword = resolved.oneOf ? 'oneOf' : anyOfKeyword
  if (keyword) {
    const selected = selectExampleComposition(resolved, schemaPath, options)
    return hasPreservedDiscriminatorValue(
      selected,
      propertyName,
      consumeCompositionSelection(options, schemaPath, keyword),
      schemaPath,
      nextSeen,
      level + 1,
    )
  }
  let choiceIndex = 0
  return (
    resolved.allOf?.some((member) => {
      const resolvedMember = resolve.schema(member)
      const isChoice = !!resolvedMember && !!(resolvedMember.oneOf || resolvedMember.anyOf)
      const memberPath = isChoice ? [...schemaPath, String(choiceIndex++)] : schemaPath
      return hasPreservedDiscriminatorValue(member, propertyName, options, memberPath, nextSeen, level + 1)
    }) ?? false
  )
}

/**
 * Write the selected variant's discriminator value into the example. Without it the example
 * carries an empty tag and a server cannot tell which variant it is. Declared values win, and a
 * `defaultMapping` means the property may be omitted, so selection alone decides the variant there.
 */
const withDiscriminatorTag = (
  schema: SchemaObject,
  variant: NonNullable<SchemaObject['oneOf']>[number] | undefined,
  example: unknown,
  options: GetExampleFromSchemaOptions | undefined,
  schemaPath: string[],
): unknown => {
  const discriminator = schema.discriminator
  if (
    !discriminator ||
    discriminator.defaultMapping !== undefined ||
    !variant ||
    options?.xml ||
    !example ||
    typeof example !== 'object' ||
    Array.isArray(example)
  ) {
    return example
  }
  if (hasPreservedDiscriminatorValue(schema, discriminator.propertyName, options, schemaPath)) {
    return example
  }
  const tag = getDiscriminatorTag(discriminator, variant)
  return tag === undefined ? example : { ...example, [discriminator.propertyName]: tag }
}

/**
 * Read the numeric `x-order` extension value from a raw property entry, if present.
 * The entry may be a schema or a `$ref` object, so we check membership before reading.
 */
const getXOrder = (property: unknown): number | undefined => {
  if (property && typeof property === 'object' && 'x-order' in property) {
    const order = Number(property['x-order'])
    return Number.isNaN(order) ? undefined : order
  }
  return undefined
}

/**
 * Sort property names by the `x-order` extension.
 * Properties with `x-order` come first, ascending by value; the rest keep their
 * original insertion order thanks to a stable sort.
 */
const sortPropertyNamesByXOrder = (properties: Record<string, unknown>): string[] =>
  Object.keys(properties).sort((a, b) => {
    const aOrder = getXOrder(properties[a])
    const bOrder = getXOrder(properties[b])

    if (aOrder !== undefined && bOrder !== undefined) {
      return aOrder - bOrder
    }
    if (aOrder !== undefined) {
      return -1
    }
    if (bOrder !== undefined) {
      return 1
    }
    return 0
  })

type PropertyNameConstraints = {
  names: readonly string[] | undefined
  title: string | undefined
  hasEnum: boolean
  pattern: string | undefined
  minLength: number
  maxLength: number
}

/** Resolve the constraints once so every candidate can be checked against the same schema. */
const getPropertyNameConstraints = (schema: SchemaObject): PropertyNameConstraints => {
  const propertyNames = 'propertyNames' in schema ? schema.propertyNames : undefined
  const rawNames: unknown = propertyNames
  const resolved = propertyNames ? resolve.schema(propertyNames) : undefined
  const enumValues = resolved?.enum
  const values = Array.isArray(enumValues) ? enumValues : undefined
  const constant = resolved?.const
  const pattern =
    resolved && 'pattern' in resolved && typeof resolved.pattern === 'string' ? resolved.pattern : undefined
  let names: readonly string[] | undefined
  if (rawNames === false) {
    names = []
  } else if (constant !== undefined) {
    names = typeof constant === 'string' && (!values || values.includes(constant)) ? [constant] : []
  } else if (values) {
    names = values.filter((value): value is string => typeof value === 'string')
  } else if (pattern) {
    names = getLiteralPropertyPatternNames(pattern)
  }
  return {
    names,
    title: resolved?.title,
    hasEnum: constant === undefined && values !== undefined,
    pattern,
    minLength: readLengthBound(resolved && 'minLength' in resolved ? resolved.minLength : undefined, 0),
    maxLength: readLengthBound(
      resolved && 'maxLength' in resolved ? resolved.maxLength : undefined,
      Number.POSITIVE_INFINITY,
    ),
  }
}

const matchesPropertyName = (key: string, { pattern, minLength, maxLength }: PropertyNameConstraints): boolean => {
  const length = Array.from(key).length
  return (
    length >= minLength && length <= maxLength && (pattern === undefined || matchPropertyPattern(pattern, key) === true)
  )
}

/** A leading literal gives useful candidates for common prefix patterns. The matcher verifies each candidate. */
const getPropertyPatternStem = (pattern: string | undefined): string | undefined => pattern?.match(/^\^?([\w-]+)/)?.[1]

/** Leave room for a suffix so names can stay distinct even when the schema limits their length. */
const getPropertyNameCandidate = (
  stem: string,
  index: number,
  { minLength, maxLength, pattern }: PropertyNameConstraints,
): string | undefined => {
  let suffix = index === 0 ? '' : String(index + 1)
  if (pattern !== undefined && index > 0) {
    const sequence = Math.floor((index - 1) / 3)
    const letters = (sequence + 10).toString(36)
    suffix = [String(sequence + 1), letters, letters.toUpperCase()][(index - 1) % 3]!
  }
  if (suffix.length > maxLength) {
    return undefined
  }
  return fitPlainStringExample(stem, Math.max(0, minLength - suffix.length), maxLength - suffix.length) + suffix
}

/** Find a concrete key while keeping the regex as the composition path for its schema row. */
const getPatternPropertyKey = (
  pattern: string,
  constraints: PropertyNameConstraints,
  response: Record<string, unknown>,
  declared: Record<string, unknown>,
): string | undefined => {
  const stem = getPropertyPatternStem(pattern) ?? getPropertyPatternStem(constraints.pattern)
  const candidateConstraints = { ...constraints, pattern }
  const names = constraints.names ?? getLiteralPropertyPatternNames(pattern)
  const limit = Math.min(names?.length ?? Number.POSITIVE_INFINITY, MAX_PATTERN_PROPERTY_CANDIDATES)
  for (let index = 0; index < limit; index++) {
    const key = names
      ? names[index]
      : getPropertyNameCandidate(stem ?? (index === 0 ? 'property' : ''), index, candidateConstraints)
    if (
      key === undefined ||
      Object.hasOwn(response, key) ||
      Object.hasOwn(declared, key) ||
      !matchesPropertyName(key, constraints)
    ) {
      continue
    }
    const matches = matchPropertyPattern(pattern, key)
    if (matches !== false) {
      return matches ? key : undefined
    }
  }
  return undefined
}

/** Add dictionary entries within the available property count and traversal budget. */
const padDictionaryExample = (
  response: Record<string, unknown>,
  schema: SchemaObject,
  options: GetExampleFromSchemaOptions | undefined,
  {
    level,
    schemaPath,
    seen,
    dynamicScope,
  }: {
    level: number
    schemaPath: string[]
    seen: WeakSet<object>
    dynamicScope: DynamicScope
  },
): void => {
  const minProperties = readLengthBound('minProperties' in schema ? schema.minProperties : undefined, 0)
  const additionalProperties = 'additionalProperties' in schema ? schema.additionalProperties : undefined
  if (additionalProperties === false || (additionalProperties === undefined && minProperties === 0)) {
    return
  }
  const maxProperties = readLengthBound(
    'maxProperties' in schema ? schema.maxProperties : undefined,
    Number.POSITIVE_INFINITY,
  )
  const propertyCount = Object.values(response).filter((value) => value !== undefined).length
  const missingProperties = minProperties - propertyCount
  // A sibling schema may restrict names that are locally allowed by an omitted keyword.
  if (
    additionalProperties === undefined &&
    (missingProperties <= 0 ||
      isComposed(schema) ||
      ('unevaluatedProperties' in schema &&
        schema.unevaluatedProperties !== undefined &&
        schema.unevaluatedProperties !== true))
  ) {
    return
  }
  // Keep the usual single placeholder when the schema leaves room for one.
  const additionalCount = Math.min(
    Math.max(1, missingProperties),
    maxProperties - propertyCount,
    MAX_ADDITIONAL_PROPERTIES,
  )

  if (additionalCount <= 0) {
    return
  }

  const additionalSchema =
    additionalProperties && typeof additionalProperties === 'object' && Object.keys(additionalProperties).length > 0
      ? resolve.schema(additionalProperties)
      : undefined
  const customName = additionalSchema?.['x-additionalPropertiesName']
  const preferredName = typeof customName === 'string' ? customName.trim() : ''
  const nameConstraints = getPropertyNameConstraints(schema)
  const allowedNames = nameConstraints.names
  // Keep the existing custom-name override for unpadded examples with an enum.
  const legacyNameOverride = missingProperties <= 0 && nameConstraints.hasEnum
  const usePreferredName =
    preferredName !== '' &&
    (!allowedNames || allowedNames.includes(preferredName) || (allowedNames.length > 0 && legacyNameOverride))
  const baseName = usePreferredName ? preferredName : DEFAULT_ADDITIONAL_PROPERTIES_NAME
  const enumOffset = Number(usePreferredName)
  const candidateCount = allowedNames ? allowedNames.length + enumOffset : Number.POSITIVE_INFINITY
  const stem = getPropertyPatternStem(nameConstraints.pattern)
  const selections = Object.keys(options?.compositionSelection ?? {})
  const hasSelectionAt = (path: string[]): boolean => {
    const prefix = `${path.join('.')}.`
    return selections.some((selection) => selection.startsWith(prefix))
  }
  const rowPath = [...schemaPath, preferredName || nameConstraints.title || 'propertyName']
  const dictionaryPath = hasSelectionAt(rowPath) ? rowPath : [...schemaPath, baseName]
  const declaredProperties = ('properties' in schema && schema.properties) || {}
  const patternProperties = ('patternProperties' in schema && schema.patternProperties) || {}
  const propertyPatterns = Object.keys(patternProperties)
  // A pattern-only dictionary may cover every possible key. Generate matching values from its schema.
  const implicitPattern =
    additionalProperties === undefined && propertyPatterns.length === 1 ? propertyPatterns[0] : undefined
  const implicitPatternSchema =
    implicitPattern === undefined ? undefined : resolve.schema(patternProperties[implicitPattern])

  let added = 0
  let paddingNodesLeft = MAX_PADDING_NODES
  let patternChecksLeft = MAX_PROPERTY_PATTERN_CHECKS
  let oversizedValues: WeakSet<object> | undefined
  for (
    let index = 0;
    index < candidateCount && added < additionalCount && index < MAX_ADDITIONAL_PROPERTIES && paddingNodesLeft > 0;
    index++
  ) {
    const enumIndex = index - enumOffset
    let key: string | undefined
    if (allowedNames && enumIndex >= 0) {
      key = allowedNames[enumIndex]
    } else if (index === 0 && usePreferredName) {
      key = preferredName
    } else {
      const fallbackName = nameConstraints.pattern && index > 0 ? '' : baseName
      key = getPropertyNameCandidate(stem ?? fallbackName, index, nameConstraints)
    }
    if (
      key === undefined ||
      Object.hasOwn(response, key) ||
      Object.hasOwn(declaredProperties, key) ||
      !matchesPropertyName(key, nameConstraints)
    ) {
      continue
    }
    let valueSchema = additionalSchema
    let matchedPattern: string | undefined
    if (implicitPattern !== undefined) {
      const matches = matchPropertyPattern(implicitPattern, key)
      if (matches === undefined || (matches && !implicitPatternSchema)) {
        continue
      }
      if (matches) {
        matchedPattern = implicitPattern
        valueSchema = implicitPatternSchema
      }
    } else if (propertyPatterns.length > 0) {
      if (patternChecksLeft < propertyPatterns.length) {
        break
      }
      patternChecksLeft -= propertyPatterns.length
      if (propertyPatterns.some((pattern) => matchPropertyPattern(pattern, key) !== false)) {
        continue
      }
    }
    // The picker targets the schema row. A caller may also explicitly select a variant for a specific key.
    const keyPath = [...schemaPath, key]
    const additionalPath = key !== baseName && hasSelectionAt(keyPath) ? keyPath : dictionaryPath
    const path = matchedPattern === undefined ? additionalPath : [...schemaPath, matchedPattern]
    const value = valueSchema
      ? getExampleFromSchema(valueSchema, options, {
          level,
          schemaPath: path,
          name: key,
          seen,
          dynamicScope,
        })
      : 'anything'
    if (added > 0 && value !== undefined) {
      const objectValue = isObjectLike(value) ? value : undefined
      if (objectValue && oversizedValues?.has(objectValue)) {
        continue
      }
      const size = countExampleNodes(value, paddingNodesLeft + 1)
      if (size > paddingNodesLeft) {
        // The remaining budget can only shrink, so this same explicit value will never fit.
        if (objectValue) {
          oversizedValues ??= new WeakSet()
          oversizedValues.add(objectValue)
        }
        continue
      }
      paddingNodesLeft -= size
      // An explicit value can contain many nodes even when generation visited just one schema.
      visitsLeft -= size - Number(!!valueSchema)
    }
    if (visitsLeft < 0) {
      truncated = true
      break
    }
    if (value === undefined && added < missingProperties) {
      continue
    }
    // A dictionary key can have the same name as a property on Object.prototype.
    Object.defineProperty(response, key, { value, enumerable: true, configurable: true, writable: true })
    added++
  }
}

// A reference can appear many times in one walk, including in attempts at different depth caps.
// Cache only within that walk so reloading or editing a document still recomputes its constraints.
let intersections = new WeakMap<object, ExampleIntersection | undefined>()

const getAllOfIntersection = (
  schema: SchemaObject,
  options: GetExampleFromSchemaOptions | undefined,
): ExampleIntersection | undefined => {
  if (intersections.has(schema)) {
    return intersections.get(schema)
  }
  const intersection = composeExampleAllOf(schema, options)
  intersections.set(schema, intersection)
  return intersection
}

type ObjectIntersection = Extract<ExampleIntersection, { kind: 'object' }>

/** An allOf projection changes only fields for which we can reconcile the constraints. */
const applyObjectIntersection = (
  response: Record<string, unknown>,
  intersection: ObjectIntersection,
  options: GetExampleFromSchemaOptions | undefined,
  context: Parameters<typeof getExampleFromSchema>[2] = {},
): boolean => {
  const { level = 0, schemaPath = [] } = context
  for (const [name, schema] of intersection.properties) {
    const required = intersection.required.has(name)
    if (level > levelsDeep && !required) {
      continue
    }
    if (schema === false) {
      if (required) {
        return false
      }
      delete response[name]
      continue
    }
    const key = options?.xml ? (schema.xml?.name ?? name) : name
    if (!Object.hasOwn(response, key)) {
      continue
    }
    let unsatisfiable = false
    const value = getExampleFromSchema(schema, options, {
      ...context,
      level: level + 1,
      schemaPath: [...schemaPath, name],
      name,
      isRequiredProperty: required,
      onUnsatisfiable: () => {
        unsatisfiable = true
      },
    })
    if (unsatisfiable && required) {
      return false
    }
    if (value !== undefined) {
      Object.defineProperty(response, key, { value, enumerable: true, writable: true, configurable: true })
    }
  }
  return true
}

/**
 * Build an example for an object schema, including properties, patternProperties,
 * additionalProperties, and composition (allOf/oneOf/anyOf) merging.
 */
const handleObjectSchema = (
  schema: SchemaObject,
  options: Parameters<typeof getExampleFromSchema>[1],
  level: number,
  seen: WeakSet<object>,
  cacheKey: string,
  schemaPath: string[],
  dynamicScope: DynamicScope,
  requiredScope: ReadonlySet<string> | undefined,
  intersection: ObjectIntersection | undefined,
  deferObjectNegation: boolean,
): unknown => {
  const response: Record<string, unknown> = {}
  // Children are evaluated with this schema added to the dynamic scope so nested `$dynamicRef`s bind here.
  const childScope = pushDynamicScope(dynamicScope, schema)
  const skipCache = dynamicScope.length > 0 || !!options?.[EXAMPLE_EVALUATION]
  // Carry requirements through composition wrappers before they cross the cap. Property children
  // start their own scope, since their required names belong to a different object.
  const memberRequiredScope =
    requiredScope ??
    (isComposed(schema)
      ? getCompositionRequiredNames(schema, options, schemaPath, level, seen, dynamicScope)
      : undefined)
  // Past the cap only the properties the object requires are rendered: optional ones are what the cap
  // exists to stop descending into. Composition members share the names of the object they belong to.
  const required =
    level > levelsDeep
      ? (memberRequiredScope ?? getCompositionRequiredNames(schema, options, schemaPath, level, seen, dynamicScope))
      : undefined

  if ('properties' in schema && schema.properties) {
    const properties = schema.properties
    const requiredNames = getRequiredNames(schema)
    const propertyNames = sortPropertyNamesByXOrder(properties)
    const limit = propertyNames.length
    let unsatisfiable = false
    const onUnsatisfiable = (): void => {
      unsatisfiable = true
    }

    for (let i = 0; i < limit; i++) {
      const propertyName = propertyNames[i]!
      const propertySchema = resolve.schema(properties[propertyName])
      if (!propertySchema || (required && !required.has(propertyName))) {
        continue
      }

      const propertyXmlName = options?.xml && 'xml' in propertySchema ? propertySchema.xml?.name : undefined
      const discriminatorExample =
        schema.discriminator?.defaultMapping !== undefined && schema.discriminator.propertyName === propertyName
          ? evaluateDiscriminator(schema, options, {
              level,
              schemaPath,
              seen,
              dynamicScope,
              isRequiredProperty: !!required,
            })
          : undefined
      if (discriminatorExample?.evaluation) {
        options?.[EXAMPLE_EVALUATION]?.stack.at(-1)?.children.push(discriminatorExample.evaluation)
      }
      const isRequired = requiredNames?.has(propertyName) || memberRequiredScope?.has(propertyName)
      const value = discriminatorExample
        ? discriminatorExample.value
        : getExampleFromSchema(propertySchema, options, {
            level: level + 1,
            parentSchema: schema,
            name: propertyName,
            isRequiredProperty: !!required,
            schemaPath: [...schemaPath, propertyName],
            seen,
            dynamicScope: childScope,
            onUnsatisfiable: isRequired ? onUnsatisfiable : undefined,
          })

      if (unsatisfiable) {
        return UNSATISFIABLE_EXAMPLE
      }
      if (typeof value !== 'undefined') {
        response[propertyXmlName ?? propertyName] = value
      }
    }
  }

  if (!required && 'patternProperties' in schema && schema.patternProperties) {
    const nameConstraints = getPropertyNameConstraints(schema)
    const declared = ('properties' in schema && schema.properties) || {}
    let remaining =
      readLengthBound('maxProperties' in schema ? schema.maxProperties : undefined, Number.POSITIVE_INFINITY) -
      Object.keys(response).length
    for (const pattern of Object.keys(schema.patternProperties)) {
      if (remaining <= 0) {
        break
      }
      const propertySchema = resolve.schema(schema.patternProperties[pattern])
      if (!propertySchema) {
        continue
      }
      const key = getPatternPropertyKey(pattern, nameConstraints, response, declared)
      if (key === undefined) {
        continue
      }
      const value = getExampleFromSchema(propertySchema, options, {
        level: level + 1,
        parentSchema: schema,
        name: key,
        schemaPath: [...schemaPath, pattern],
        seen,
        dynamicScope: childScope,
      })
      if (value !== undefined) {
        Object.defineProperty(response, key, { value, enumerable: true, configurable: true, writable: true })
        remaining--
      }
    }
  }

  // Bounded dictionaries need the composed property count before adding placeholders.
  // Keep the existing generation order for dictionaries without bounds.
  const padAfterComposition =
    ('minProperties' in schema && schema.minProperties !== undefined) ||
    ('maxProperties' in schema && schema.maxProperties !== undefined)
  const dictionaryContext = { level: level + 1, schemaPath, seen, dynamicScope: childScope }
  if (!required && !padAfterComposition) {
    padDictionaryExample(response, schema, options, dictionaryContext)
  }

  const anyOfKeyword = schema.anyOf ? 'anyOf' : undefined

  const compositionKeyword = schema.oneOf ? 'oneOf' : anyOfKeyword
  const oneOfAnyOf = compositionKeyword ? schema[compositionKeyword] : undefined
  if (compositionKeyword && oneOfAnyOf?.length) {
    const chosen = selectExampleComposition(schema, schemaPath, options, false, response)
    if (chosen) {
      Object.assign(
        response,
        getExampleFromSchema(chosen, consumeCompositionSelection(options, schemaPath, compositionKeyword), {
          level: level + 1,
          schemaPath,
          seen,
          dynamicScope: childScope,
          requiredScope: memberRequiredScope,
        }),
      )
      Object.assign(response, withDiscriminatorTag(schema, chosen, response, options, schemaPath))
    }
  }
  // allOf — thread a choice-ordinal into schemaPath for each direct oneOf/anyOf
  // member so multiple mutually-exclusive groups get distinct composition-selection
  // keys that match the per-group pickers. Object members keep the parent path so
  // their property-nested compositions still resolve by property name.
  else if (Array.isArray(schema.allOf) && schema.allOf.length > 0) {
    let merged: unknown = response
    let choiceIndex = 0
    for (const item of schema.allOf) {
      const resolvedItem = resolve.schema(item)
      const isChoiceMember = !!resolvedItem && (Array.isArray(resolvedItem.oneOf) || Array.isArray(resolvedItem.anyOf))
      const memberSchemaPath = isChoiceMember ? [...schemaPath, String(choiceIndex++)] : schemaPath
      let unsatisfiable = false
      const ex = getExampleFromSchema(resolvedItem, options, {
        level: level + 1,
        parentSchema: schema,
        seen,
        dynamicScope: childScope,
        schemaPath: memberSchemaPath,
        requiredScope: memberRequiredScope,
        deferObjectNegation: true,
        onUnsatisfiable: () => {
          unsatisfiable = true
        },
      })
      if (unsatisfiable) {
        return UNSATISFIABLE_EXAMPLE
      }
      merged = mergeExamples(merged, ex)
    }
    if (merged && typeof merged === 'object') {
      Object.assign(response, merged)
    }
  }

  if (memberRequiredScope) {
    omitExcludedNames(response, memberRequiredScope, schema, options, schemaPath, level, seen, dynamicScope)
  }

  if (
    intersection &&
    !applyObjectIntersection(response, intersection, options, { level, seen, schemaPath, dynamicScope: childScope })
  ) {
    return UNSATISFIABLE_EXAMPLE
  }

  if (!required && padAfterComposition) {
    padDictionaryExample(response, schema, options, dictionaryContext)
  }

  const value = deferObjectNegation || options?.xml ? response : applyObjectExampleNegation(schema, response, options)
  if (value === undefined) {
    return UNSATISFIABLE_EXAMPLE
  }

  if (options?.xml && 'xml' in schema && schema.xml?.name && level === 0) {
    const wrapped: Record<string, unknown> = {}
    wrapped[schema.xml.name] = value
    return cache(schema, wrapped, cacheKey, skipCache)
  }

  return cache(schema, value, cacheKey, skipCache)
}

/** Bound padding per collection by the size of the values it would serialize. */
const MAX_PADDING_NODES = 1_000

const countExampleNodes = (value: unknown, limit: number): number => {
  if (limit <= 1 || value === null || typeof value !== 'object') {
    return 1
  }

  let count = 1
  for (const child of Array.isArray(value) ? value : Object.values(value)) {
    count += countExampleNodes(child, limit - count)
    if (count >= limit) {
      break
    }
  }
  return count
}

/** Recognize an array described by its item keywords when no type was declared. */
const inferArrayType = (schema: SchemaObject): 'array' | undefined =>
  !('properties' in schema) && ('items' in schema || 'prefixItems' in schema) ? 'array' : undefined

/** Apply the same explicit-type and inference precedence at either union selection site. */
const getSelectedType = (variant: SchemaObject | undefined, holder: SchemaObject): string | string[] | undefined => {
  const explicitSchema = variant && 'type' in variant && variant.type !== undefined ? variant : holder
  const type = 'type' in explicitSchema ? explicitSchema.type : undefined

  if (Array.isArray(type)) {
    const named = type.filter((name) => name !== 'null')
    // Only normalize containers whose own keywords can generate a value; unconstrained lists keep their fallback.
    if (
      named.length === 1 &&
      ((named[0] === 'object' && 'properties' in explicitSchema) ||
        (named[0] === 'array' && ('items' in explicitSchema || 'prefixItems' in explicitSchema)))
    ) {
      return named[0]
    }
  }

  return (
    type ??
    (hasUnencodedJsonContent(holder) ? 'string' : ((variant && inferArrayType(variant)) ?? inferArrayType(holder)))
  )
}

/** These keywords describe values without restricting which values the schema accepts. */
const ITEM_ANNOTATIONS = new Set([
  '$ref',
  '$id',
  '$schema',
  '$anchor',
  '$comment',
  '$defs',
  'definitions',
  'title',
  'description',
  'deprecated',
  'readOnly',
  'writeOnly',
  'examples',
  'default',
  'example',
  'xml',
  'externalDocs',
])

/** Intersect the parent's length bounds with those of a newly copied selected schema. */
const applyParentStringBounds = (parent: SchemaObject, selected: SchemaObject): void => {
  if ('minLength' in parent) {
    Object.assign(selected, {
      minLength: Math.max(
        readLengthBound(parent.minLength, 0),
        readLengthBound('minLength' in selected ? selected.minLength : undefined, 0),
      ),
    })
  }
  if ('maxLength' in parent) {
    const unbounded = Number.POSITIVE_INFINITY
    Object.assign(selected, {
      maxLength: Math.min(
        readLengthBound(parent.maxLength, unbounded),
        readLengthBound('maxLength' in selected ? selected.maxLength : undefined, unbounded),
      ),
    })
  }
}

/** Preserve authored examples and supplied variable values when repairing numeric samples. */
const repairNumericComposition = (
  schema: SchemaObject,
  selected: SchemaObject | undefined,
  sample: unknown,
  options: GetExampleFromSchemaOptions | undefined,
): unknown => {
  if (
    !schema.oneOf ||
    !selected ||
    typeof sample !== 'number' ||
    selected.example !== undefined ||
    selected.examples?.[0] !== undefined ||
    (options?.ignoreSchemaConst && (schema.const !== undefined || selected.const !== undefined))
  ) {
    return sample
  }
  const variable = 'x-variable' in selected ? selected['x-variable'] : undefined
  return variable && options?.variables?.[variable] !== undefined
    ? sample
    : getNumericOneOfExample(schema, selected, sample)
}

/** Keep surrounding constraints when selecting a composition branch. */
const mergeSelectedSchema = (
  schema: SchemaObject,
  variant: SchemaObject,
  selectedType: string | string[],
  inherit: 'all' | 'string-keywords' = 'all',
): SchemaObject => {
  const { oneOf: _oneOf, anyOf: _anyOf, ...base } = schema
  // A generated string item inherits just the keywords needed to produce its value.
  const format = 'format' in schema && !('format' in variant) ? { format: schema.format } : {}
  const merged = { ...(inherit === 'all' ? base : format), ...variant } as SchemaObject
  if (inherit === 'string-keywords') {
    Object.assign(merged, { type: selectedType })
    if (variant.contentEncoding === undefined && schema.contentEncoding !== undefined) {
      merged.contentEncoding = schema.contentEncoding
    }
  } else if ('properties' in merged) {
    // Object properties would otherwise take precedence in non-object schema dispatch.
    delete merged.properties
  }
  applyParentStringBounds(schema, merged)
  if (selectedType === 'array') {
    if ('minItems' in schema) {
      Object.assign(merged, {
        minItems: Math.max(
          readLengthBound(schema.minItems, 0),
          readLengthBound('minItems' in variant ? variant.minItems : undefined, 0),
        ),
      })
    }
    if ('maxItems' in schema) {
      Object.assign(merged, {
        maxItems: Math.min(
          readLengthBound(schema.maxItems, Number.POSITIVE_INFINITY),
          readLengthBound('maxItems' in variant ? variant.maxItems : undefined, Number.POSITIVE_INFINITY),
        ),
      })
    }
    if ('uniqueItems' in schema && schema.uniqueItems) {
      Object.assign(merged, { uniqueItems: true })
    }
  }
  return merged
}

/** Build an example for an array schema, including items, allOf, oneOf/anyOf, and XML wrapping */
const handleArraySchema = (
  schema: SchemaObject,
  options: Parameters<typeof getExampleFromSchema>[1],
  level: number,
  seen: WeakSet<object>,
  cacheKey: string,
  schemaPath: string[],
  dynamicScope: DynamicScope,
) => {
  const childScope = pushDynamicScope(dynamicScope, schema)
  const skipCache = dynamicScope.length > 0 || !!options?.[EXAMPLE_EVALUATION]

  const maxItems = readLengthBound('maxItems' in schema ? schema.maxItems : undefined, Number.POSITIVE_INFINITY)
  const minItems = Math.min(
    readLengthBound('minItems' in schema ? schema.minItems : undefined, 0),
    maxItems,
    MAX_PADDING_NODES,
  )

  if (maxItems === 0) {
    return cache(schema, [], cacheKey, skipCache)
  }

  const prefixes = 'prefixItems' in schema && Array.isArray(schema.prefixItems) ? schema.prefixItems : undefined
  const values =
    prefixes?.slice(0, maxItems).map((item, index) =>
      getExampleFromSchema(item as SchemaObject, options, {
        level: level + 1,
        schemaPath: [...schemaPath, 'prefixItems', String(index)],
        seen,
        dynamicScope: childScope,
      }),
    ) ?? []

  const counted = generateContainsArray(
    schema,
    values,
    (item) =>
      getExampleFromSchema(item as SchemaObject, options, {
        level: level + 1,
        schemaPath: [...schemaPath, 'items'],
        seen,
        dynamicScope: childScope,
      }),
    getArrayDialect(options?.jsonSchemaDialect, options?.originalOpenapiVersion ?? options?.openapiVersion),
  )
  if (counted) {
    const items = 'items' in schema ? resolve.schema(schema.items) : undefined
    const tag = items && 'xml' in items ? items.xml?.name : undefined
    const result =
      options?.xml && 'xml' in schema && schema.xml?.wrapped && tag
        ? counted.map((item, index) => (index < (prefixes?.length ?? 0) ? item : { [tag]: item }))
        : counted
    return cache(schema, result, cacheKey, skipCache)
  }

  if (prefixes && values.length >= minItems) {
    return cache(schema, values, cacheKey, skipCache)
  }

  const itemSchema = 'items' in schema ? (schema.items as typeof schema.items | boolean) : undefined
  if (itemSchema === false) {
    return cache(schema, values, cacheKey, skipCache)
  }

  let items = resolve.schema(itemSchema)
  // Bind a dynamic item type (e.g. the generic `PaginatedResponse<T>` pattern) before inspecting it.
  // Crossing a `$dynamicRef` leaves the static schema graph, so the cycle guard built up by the outer
  // walk no longer applies to the bound type. Restart `seen` for the item recursion so recursive trees
  // (e.g. a category whose children reference the same anchor) render their nested levels instead of
  // tripping the shared guard. Depth stays bounded by `MAX_LEVELS_DEEP`.
  let itemsSeen = seen
  let itemsScope = childScope
  if (items && isDynamicRef(items) && itemSchema && typeof itemSchema === 'object') {
    const referenceScope = pushDynamicScope(childScope, items)
    const resolvedDynamic = resolveExampleDynamicRef?.(itemSchema, referenceScope, items)
    if (resolvedDynamic) {
      // An anchor can specialize the item through a $ref wrapper.
      items = resolve.schema(resolvedDynamic)
      itemsSeen = new WeakSet()
      itemsScope = referenceScope
    }
  }
  const itemsSchemaPath = [...schemaPath, 'items']
  let unsatisfiableItem = false
  const onUnsatisfiable = (): void => {
    unsatisfiableItem = true
  }
  const itemsXmlTagName = items && typeof items === 'object' && 'xml' in items ? items.xml?.name : undefined
  const wrapItems = !!(options?.xml && 'xml' in schema && schema.xml?.wrapped && itemsXmlTagName)

  if (schema.example !== undefined) {
    return cache(schema, wrapItems ? { [itemsXmlTagName]: schema.example } : schema.example, cacheKey, skipCache)
  }

  const uniqueItems = 'uniqueItems' in schema && schema.uniqueItems
  const itemVariable = items?.['x-variable']
  const completeArrayExample = (
    examples: unknown[],
    sample: unknown = examples[0],
    uniqueItemSchema: Record<string, unknown> | undefined = items,
  ): unknown => {
    // Compare the data values before adding XML wrappers, which only represent serialization.
    const candidates =
      uniqueItems &&
      sample !== undefined &&
      values.length < minItems &&
      !('contains' in schema) &&
      !(itemVariable && options?.variables?.[itemVariable] !== undefined)
        ? getUniqueArrayItemCandidates(uniqueItemSchema, sample, minItems)
        : undefined
    if (candidates) {
      const used = new Set(values)
      const itemNodeCount = wrapItems ? 2 : 1
      let budget = MAX_PADDING_NODES - countExampleNodes(values, MAX_PADDING_NODES)
      for (const candidate of candidates) {
        if (values.length >= minItems || budget < itemNodeCount) {
          break
        }
        if (!used.has(candidate)) {
          values.push(wrapItems ? { [itemsXmlTagName]: candidate } : candidate)
          budget -= itemNodeCount
        }
      }
      return cache(schema, values, cacheKey, skipCache)
    }

    for (const example of examples) {
      if (values.length >= maxItems || (prefixes && values.length >= minItems)) {
        break
      }
      values.push(wrapItems ? { [itemsXmlTagName]: example } : example)
    }

    if (sample !== undefined && values.length < minItems && !uniqueItems) {
      const value = wrapItems ? { [itemsXmlTagName]: sample } : sample
      const remaining = MAX_PADDING_NODES - countExampleNodes(values, MAX_PADDING_NODES)
      const size = countExampleNodes(value, MAX_PADDING_NODES)
      const copies = Math.min(minItems - values.length, Math.floor(remaining / size))
      for (let index = 0; index < copies; index++) {
        values.push(value)
      }
    }

    return cache(schema, values, cacheKey, skipCache)
  }

  const hasNumericOneOfDeclaration =
    items &&
    (getNumericEnumOneOfMatcher(items) ||
      (!options?.ignoreSchemaConst && typeof items.const === 'number' && getNumericOneOfConstraints(items)))

  if (items && typeof items === 'object') {
    if (Array.isArray(items.allOf) && items.allOf.length > 0) {
      const projected = getAllOfIntersection(
        (itemSchema && typeof itemSchema === 'object' ? itemSchema : items) as SchemaObject,
        options,
      )
      if (projected !== undefined) {
        let unsatisfiable = false
        const example = getExampleFromSchema(items, options, {
          level: level + 1,
          parentSchema: schema,
          schemaPath: itemsSchemaPath,
          seen: itemsSeen,
          dynamicScope: itemsScope,
          projectedAllOf: projected,
          onUnsatisfiable: () => {
            unsatisfiable = true
          },
        })
        if (unsatisfiable && values.length < minItems) {
          return UNSATISFIABLE_EXAMPLE
        }
        // Fill unique arrays from the values that satisfy every member. Authored item examples stay fixed.
        const uniqueItemSchema =
          projected && projected.kind === 'value' && items.example === undefined && !items.examples?.length
            ? { enum: projected.values }
            : items
        return completeArrayExample(example === undefined ? [] : [example], example, uniqueItemSchema)
      }

      const allOf = items.allOf.filter(isDefined)
      const first = resolve.schema(allOf[0])

      const hasNegation = !options?.xml && hasObjectExampleNegation(items, options)
      if (hasNegation || (first && typeof first === 'object' && 'type' in first && first.type === 'object')) {
        const combined: SchemaObject = hasNegation ? { ...items, type: 'object', allOf } : { type: 'object', allOf }
        const merged = getExampleFromSchema(combined, options, {
          level: level + 1,
          parentSchema: schema,
          schemaPath: itemsSchemaPath,
          seen: itemsSeen,
          dynamicScope: itemsScope,
          onUnsatisfiable,
        })
        if (unsatisfiableItem && values.length < minItems) {
          return UNSATISFIABLE_EXAMPLE
        }
        return completeArrayExample(isDefined(merged) ? [merged] : [])
      }

      const examples = allOf
        .map((s) =>
          getExampleFromSchema(resolve.schema(s), options, {
            level: level + 1,
            parentSchema: schema,
            schemaPath: itemsSchemaPath,
            seen: itemsSeen,
            dynamicScope: itemsScope,
            onUnsatisfiable,
          }),
        )
        .filter(isDefined)
      if (unsatisfiableItem) {
        return values.length < minItems ? UNSATISFIABLE_EXAMPLE : completeArrayExample([])
      }
      // Let generation resolve references, declarations and union selections before deciding whether
      // the members describe one object. A primitive contribution keeps the existing per-member result.
      const result =
        examples.length > 0 && examples.every(isObject) ? [examples.reduce<unknown>(mergeExamples, {})] : examples
      return completeArrayExample(result)
    }

    const anyOfKeyword = items.anyOf ? 'anyOf' : undefined

    const compositionKeyword = items.oneOf ? 'oneOf' : anyOfKeyword
    const union = compositionKeyword ? items[compositionKeyword] : undefined
    if (compositionKeyword && union && union.length > 0 && !hasNumericOneOfDeclaration) {
      const selectedIndex =
        getCompositionSelectionIndex(itemsSchemaPath, compositionKeyword, options, union.length) ??
        getDiscriminatorSelectionIndex(items, union, options) ??
        0
      const selected = union[selectedIndex]!
      const selectedTarget = getResolvedRef(selected)
      const variant = resolve.schema(selected)
      // Merging creates a new identity, so check the original branch before losing its cycle marker.
      if (
        (selectedTarget && typeof selectedTarget === 'object' && itemsSeen.has(getSchemaCacheTarget(selectedTarget))) ||
        (variant && itemsSeen.has(getSchemaCacheTarget(variant)))
      ) {
        return values.length > 0 || level === 0 ? cache(schema, values, cacheKey, skipCache) : undefined
      }
      const selectedType = getSelectedType(variant, items)
      let selectedSchema = variant
      if (variant && selectedType === 'array') {
        selectedSchema = mergeSelectedSchema(items, variant, selectedType)
      } else if (
        variant &&
        ('minLength' in items || 'maxLength' in items || 'minLength' in variant || 'maxLength' in variant) &&
        (selectedType === 'string' || (Array.isArray(selectedType) && selectedType[0] === 'string')) &&
        getDeclaredValue(variant, options) === undefined
      ) {
        // Type inheritance can change default validation, so use it only for generated examples.
        selectedSchema = mergeSelectedSchema(items, variant, selectedType, 'string-keywords')
      }
      const sample = getExampleFromSchema(
        selectedSchema,
        consumeCompositionSelection(options, itemsSchemaPath, compositionKeyword),
        {
          level: level + 1,
          parentSchema: schema,
          schemaPath: itemsSchemaPath,
          seen: itemsSeen,
          dynamicScope: itemsScope,
        },
      )
      const ex = repairNumericComposition(items, variant, sample, options)
      if (ex === undefined) {
        return values.length > 0 ? cache(schema, values, cacheKey, skipCache) : undefined
      }
      const tagged = withDiscriminatorTag(items, selected, ex, options, itemsSchemaPath)
      return completeArrayExample([tagged])
    }
  }

  const isObjectItems =
    items && typeof items === 'object' && (('type' in items && items.type === 'object') || 'properties' in items)
  const isArray =
    items &&
    typeof items === 'object' &&
    (('type' in items && items.type === 'array') || 'items' in items || 'prefixItems' in items)

  const hasDeclaredItem =
    (values.length < minItems || hasNumericOneOfDeclaration) && items && getDeclaredValue(items, options) !== undefined
  if (items && (('type' in items && items.type) || isObjectItems || isArray || hasDeclaredItem)) {
    const ex = getExampleFromSchema(items, options, {
      level: level + 1,
      schemaPath: itemsSchemaPath,
      seen: itemsSeen,
      dynamicScope: itemsScope,
      onUnsatisfiable,
    })
    if (unsatisfiableItem) {
      return values.length < minItems ? UNSATISFIABLE_EXAMPLE : completeArrayExample([])
    }
    // Propagate an omitted recursive item so optional arrays do not serialize it as null.
    if (ex === undefined) {
      return values.length > 0 ? cache(schema, values, cacheKey, skipCache) : undefined
    }
    return completeArrayExample([ex])
  }

  const target = getResolvedRef(itemSchema)
  const unrestricted =
    itemSchema === undefined ||
    target === true ||
    (target !== undefined && items && Object.keys(items).every((key) => ITEM_ANNOTATIONS.has(key)))
  // Preserve best-effort sampling for complex contains schemas in recognized dialects.
  // This fallback does not grade matches or enforce minContains/maxContains.
  const contains =
    'contains' in schema && schema.contains && typeof schema.contains === 'object' && !Array.isArray(schema.contains)
      ? resolve.schema(schema.contains as SchemaObject)
      : undefined
  if (
    unrestricted &&
    contains &&
    getArrayDialect(options?.jsonSchemaDialect, options?.originalOpenapiVersion ?? options?.openapiVersion) !==
      'unsupported'
  ) {
    const sample = getExampleFromSchema(contains, options, {
      level: level + 1,
      schemaPath: [...schemaPath, 'contains'],
      seen: itemsSeen,
      dynamicScope: childScope,
    })
    return completeArrayExample(sample === undefined ? [] : [sample])
  }
  return completeArrayExample([], unrestricted ? null : undefined)
}

/** Return primitive example value for single-type schemas, or undefined if not primitive */
const getPrimitiveValue = (
  schema: SchemaObject,
  options: GetExampleFromSchemaOptions | undefined,
  schemaPath: readonly string[],
): string | number | boolean | File | [] | undefined => {
  if ('type' in schema && schema.type && !Array.isArray(schema.type)) {
    switch (schema.type) {
      case 'string':
        return getStringExample(schema, options, schemaPath)
      case 'boolean':
        return true
      case 'integer':
      case 'number':
        return getNumericExample(schema, schema.type === 'integer')
      case 'array':
        return []
      default:
        return undefined
    }
  }
  return undefined
}

/** Return primitive example value for union-type schemas (type: string[]) */
const getUnionPrimitiveValue = (
  schema: SchemaObject,
  options: GetExampleFromSchemaOptions | undefined,
  schemaPath: readonly string[],
): string | number | boolean | File | null | undefined => {
  if ('type' in schema && Array.isArray(schema.type)) {
    if (schema.type.includes('null')) {
      return null
    }

    const first = schema.type[0]
    if (first) {
      switch (first) {
        case 'string':
          return getStringExample(schema, options, schemaPath)
        case 'boolean':
          return true
        case 'integer':
        case 'number':
          return getNumericExample(schema, first === 'integer' && !schema.type.includes('number'))
        case 'null':
          return null
        default:
          return undefined
      }
    }
  }
  return undefined
}

/** Options shared by data generation and schema-aware serializers. */
export type GetExampleFromSchemaOptions = {
  /** Declared document version; absent means a standalone modern schema. */
  openapiVersion?: string
  /** Original version when a loader upgraded the document. */
  originalOpenapiVersion?: string
  /** Default dialect, overridden by a schema resource's $schema. */
  jsonSchemaDialect?: string
  /** Internal provenance capture, excluded from persistent result caches. */
  [EXAMPLE_EVALUATION]?: ExampleEvaluationState
  /** Preserve binary filename examples as File objects for multipart serializers. */
  binaryAsFile?: boolean
  /** Keep a generated binary placeholder at this schema path distinct from an authored string. */
  generatedBinaryFilePath?: readonly string[]
  /** Fallback string for empty string values. */
  emptyString?: string
  /** Keep the fallback unchanged when it represents a placeholder such as a path parameter. */
  preserveStringFallback?: boolean
  /** Skip schema constants when generating path examples for OpenAPI versions before 3.1. */
  ignoreSchemaConst?: boolean
  /** @deprecated Use getXmlExampleFromSchema for schema-aware XML serialization. */
  xml?: boolean
  /** Whether to show read-only/write-only properties. */
  mode?: 'read' | 'write'
  /** Dynamic variables which can replace values via x-variable. */
  variables?: Record<string, unknown>
  /** Whether to omit empty and optional properties. */
  omitEmptyAndOptionalProperties?: boolean
  /** Selected oneOf/anyOf variants keyed by schema path. */
  compositionSelection?: Record<string, number>
}

const isGeneratedBinaryFilePath = (
  options: GetExampleFromSchemaOptions | undefined,
  schemaPath: readonly string[],
): boolean => {
  const filePath = options?.generatedBinaryFilePath
  return filePath?.length === schemaPath.length && filePath.every((segment, index) => segment === schemaPath[index])
}

/** An allOf choice adds a selection key while still describing the same value. */
const preserveGeneratedBinaryFilePath = (
  options: GetExampleFromSchemaOptions | undefined,
  schemaPath: readonly string[],
  memberPath: readonly string[],
  isChoiceMember: boolean,
): GetExampleFromSchemaOptions | undefined =>
  isChoiceMember && isGeneratedBinaryFilePath(options, schemaPath)
    ? { ...options, generatedBinaryFilePath: memberPath }
    : options

/** Create stable cache key from the options object */
const createOptionsCacheKey = (options: GetExampleFromSchemaOptions | undefined) =>
  JSON.stringify({
    openapiVersion: options?.openapiVersion,
    originalOpenapiVersion: options?.originalOpenapiVersion,
    jsonSchemaDialect: options?.jsonSchemaDialect,
    binaryAsFile: options?.binaryAsFile,
    generatedBinaryFilePath: options?.generatedBinaryFilePath,
    emptyString: options?.emptyString,
    preserveStringFallback: options?.preserveStringFallback,
    ignoreSchemaConst: options?.ignoreSchemaConst,
    xml: options?.xml,
    mode: options?.mode,
    variables: options?.variables,
    omitEmptyAndOptionalProperties: options?.omitEmptyAndOptionalProperties,
    compositionSelection: options?.compositionSelection
      ? Object.entries(options.compositionSelection).sort(([a], [b]) => a.localeCompare(b))
      : undefined,
  })

/** Sentinel for "nothing memoized yet", since `undefined` is itself a valid options value. */
const NO_OPTIONS = Symbol('NO_OPTIONS')

/** The options object `lastOptionsKey` was built from. */
let lastOptions: GetExampleFromSchemaOptions | undefined | typeof NO_OPTIONS = NO_OPTIONS
let lastOptionsKey = ''

/**
 * The options half of the result-cache key, built once per top-level call instead of once per node.
 *
 * `createOptionsCacheKey` serializes the whole options object, and every schema the walk enters needs
 * the same string. The walk is synchronous and passes the same `options` object down, so rebuilding at
 * level 0, or whenever the identity changes, is enough: a caller that mutates its options object in
 * place still gets a fresh key on its next top-level call, exactly as before.
 */
const getOptionsCacheKey = (options: GetExampleFromSchemaOptions | undefined, level: number): string => {
  if (level === 0 || options !== lastOptions) {
    lastOptionsKey = createOptionsCacheKey(options)
    lastOptions = options
  }

  return lastOptionsKey
}

/** Stand-in for a truncated schema whose shape cannot be read off the document. */
const MAX_DEPTH_EXCEEDED = '[Max Depth Exceeded]'

/** How long a chain of composition wrappers may be unwrapped before the stack becomes the concern. */
const MAX_COMPOSITION_DEPTH = MAX_LEVELS_DEEP * 5

/**
 * How deep the walk goes to fill what a truncated object requires, as a multiple of the depth cap.
 *
 * Past the cap the walk still renders objects, but only their required properties, so a strict decoder
 * reading the example finds every key it insists on. At full depth this stops at level 20, well below the
 * XML serializer's depth limit of 50 (which discards the whole body when crossed), and past it objects
 * stand in empty again.
 */
const REQUIRED_LEVELS_FACTOR = 2

/**
 * How many schemas the walk may enter past the depth cap in one attempt.
 *
 * Cycle guards stop a schema that requires itself, but not a chain of distinct schemas that each point
 * at the next one twice, through two required properties or an `allOf` that lists the same member
 * twice: the work doubles with every link. Once the budget is spent, objects stand in empty.
 */
const MAX_REQUIRED_STEPS = 10_000

/** Schemas the walk may still enter past the depth cap in the current attempt. */
let requiredSteps = MAX_REQUIRED_STEPS

/**
 * How many steps of the search for required properties cost an attempt one visit. Ordinary compositions
 * take a few steps and cost nothing; one that keeps exhausting the search soon uses up the attempt.
 */
const REQUIRED_STEPS_PER_VISIT = 25

/**
 * The names a composition requires, and the names only an unselected `oneOf` alternative requires.
 * Leaving the second group out keeps the example from matching more than one alternative.
 */
type CompositionNames = { required: ReadonlySet<string>; excluded: ReadonlySet<string> }

/** Cache requirements within one walk; generated discriminator values may select a new branch next time. */
let compositionRequiredNamesCache = new WeakMap<object, Map<string, CompositionNames>>()

/** The value and optional XML provenance of a discriminator evaluated during requirement collection. */
type DiscriminatorExample = { value: unknown; evaluation?: ExampleEvaluation }

/** Values are reused only within one call; generated dates and traversal contexts must not leak across calls. */
let discriminatorExamples = new WeakMap<object, Map<string, DiscriminatorExample>>()

/** Evaluate the discriminator through the same path as any other property, before choosing its branch. */
const evaluateDiscriminator = (
  schema: SchemaObject,
  options: GetExampleFromSchemaOptions | undefined,
  context: {
    level: number
    schemaPath: string[]
    seen: WeakSet<object>
    dynamicScope: DynamicScope
    isRequiredProperty: boolean
  },
): DiscriminatorExample => {
  const { level, schemaPath, seen, dynamicScope, isRequiredProperty } = context
  const name = schema.discriminator?.propertyName
  const property = name !== undefined && 'properties' in schema ? resolve.schema(schema.properties?.[name]) : undefined
  if (name === undefined || !property) {
    return { value: undefined }
  }
  const target = getSchemaCacheTarget(schema)
  const key = JSON.stringify([schemaPath, createOptionsCacheKey(options), level, isRequiredProperty])
  const cached = discriminatorExamples.get(target)?.get(key)
  if (cached && dynamicScope.length === 0) {
    return cached
  }
  const capture: ExampleEvaluationState | undefined = options?.[EXAMPLE_EVALUATION] ? { stack: [] } : undefined
  // A composition member may not yet be on the main walk's path when collecting its requirements.
  const alreadySeen = seen.has(target)
  seen.add(target)
  try {
    const value = getExampleFromSchema(
      property,
      { ...options, [EXAMPLE_EVALUATION]: capture },
      {
        level: level + 1,
        parentSchema: schema,
        name,
        schemaPath: [...schemaPath, name],
        seen,
        dynamicScope: pushDynamicScope(dynamicScope, schema),
        isRequiredProperty,
      },
    )
    const example: DiscriminatorExample = { value, evaluation: capture?.root }
    if (dynamicScope.length === 0) {
      const entries = discriminatorExamples.get(target) ?? new Map<string, DiscriminatorExample>()
      entries.set(key, example)
      discriminatorExamples.set(target, entries)
    }
    return example
  } finally {
    if (!alreadySeen) {
      seen.delete(target)
    }
  }
}

/**
 * Gather requirements across allOf members and the selected alternatives only. A name required by an
 * unselected alternative may be optional in the chosen one, and emitting it can match both oneOf branches.
 * The names that only an unselected `oneOf` alternative requires are collected as `excluded`.
 */
const collectCompositionNames = (
  schema: SchemaObject,
  options: GetExampleFromSchemaOptions | undefined,
  schemaPath: string[],
  level: number,
  seen: WeakSet<object>,
  dynamicScope: DynamicScope,
): CompositionNames => {
  const root = getSchemaCacheTarget(schema)
  const cacheKey = JSON.stringify([schemaPath, createOptionsCacheKey(options), level])
  const cached = compositionRequiredNamesCache.get(root)?.get(cacheKey)
  if (cached && dynamicScope.length === 0) {
    return cached
  }

  const names = new Set<string>()
  const excluded = new Set<string>()
  const visited = new Map<object, Set<string>>()
  const scopeResourceIds = new Map<object, number>()
  const pending = [{ schema, options, schemaPath, dynamicScope, depth: 0 }]
  // A cycle can change its selection path, so identity and path caching alone cannot bound this walk.
  let steps = MAX_REQUIRED_STEPS
  while (pending.length > 0 && steps-- > 0) {
    const current = pending.pop()!
    const target = getSchemaCacheTarget(current.schema)
    // A shared template can require different fields under each binding. Include the ordered scope
    // identities so visiting it in one branch does not suppress another branch's requirements.
    const scopeKey = current.dynamicScope.map((resource): number => {
      const identity = getSchemaCacheTarget(resource)
      const existing = scopeResourceIds.get(identity)
      if (existing !== undefined) {
        return existing
      }
      const id = scopeResourceIds.size
      scopeResourceIds.set(identity, id)
      return id
    })
    const key = JSON.stringify([current.schemaPath, createOptionsCacheKey(current.options), current.depth, scopeKey])
    const contexts = visited.get(target) ?? new Set<string>()
    if (contexts.has(key) || current.depth > MAX_COMPOSITION_DEPTH) {
      continue
    }
    contexts.add(key)
    visited.set(target, contexts)

    // Requirements behind a dynamic reference constrain the same instance as its composition siblings.
    // Follow the same binding as the example walk, within this collector's existing depth and step bounds.
    const childScope = pushDynamicScope(current.dynamicScope, current.schema)
    if (isDynamicRef(current.schema)) {
      const resolved = resolveExampleDynamicRef?.(current.schema, childScope)
      if (resolved) {
        pending.push({ ...current, schema: resolved, dynamicScope: childScope, depth: current.depth + 1 })
        continue
      }
    }

    // An omitted member cannot make a sibling's otherwise optional fields required for this example.
    if (shouldOmitProperty(current.schema, undefined, undefined, { mode: current.options?.mode })) {
      continue
    }

    if ('required' in current.schema && Array.isArray(current.schema.required)) {
      for (const name of current.schema.required) {
        names.add(name)
      }
    }

    const keyword = current.schema.oneOf ? 'oneOf' : current.schema.anyOf ? 'anyOf' : undefined
    if (keyword) {
      const discriminator = current.schema.discriminator
      const requiredOnly = level + current.depth > levelsDeep
      const omittedDiscriminator =
        requiredOnly &&
        discriminator?.defaultMapping !== undefined &&
        // The negative level gathers shared requirements without evaluating discriminator values.
        !getCompositionRequiredNames(schema, options, schemaPath, -MAX_COMPOSITION_DEPTH, seen, dynamicScope).has(
          discriminator.propertyName,
        )
      // Evaluate once using the ordinary property walk. Rendering reuses both the value and its XML
      // provenance, so mode omissions, generated strings and composed tags cannot change branches.
      const evaluated =
        level >= 0 && discriminator?.defaultMapping !== undefined && !omittedDiscriminator
          ? evaluateDiscriminator(current.schema, current.options, {
              level: level + current.depth,
              schemaPath: current.schemaPath,
              seen,
              dynamicScope: current.dynamicScope,
              isRequiredProperty: requiredOnly,
            })
          : undefined
      const property =
        discriminator && 'properties' in current.schema
          ? resolve.schema(current.schema.properties?.[discriminator.propertyName])
          : undefined
      const propertyName =
        current.options?.xml && property && 'xml' in property
          ? (property.xml?.name ?? discriminator?.propertyName)
          : discriminator?.propertyName
      const discriminatorValue =
        evaluated && propertyName !== undefined ? { [propertyName]: evaluated.value } : undefined
      const selected = selectExampleComposition(
        current.schema,
        current.schemaPath,
        current.options,
        false,
        omittedDiscriminator ? {} : discriminatorValue,
      )
      const resolved = selected ? resolve.schema(selected) : undefined
      if (keyword === 'oneOf') {
        for (const member of current.schema.oneOf ?? []) {
          const alternative = member === selected ? undefined : resolve.schema(member)
          // An alternative that only lists required names stops matching once one of them is left out.
          if (
            alternative &&
            !('properties' in alternative) &&
            'required' in alternative &&
            Array.isArray(alternative.required)
          ) {
            for (const name of alternative.required) {
              excluded.add(name)
            }
          }
        }
      }
      if (resolved) {
        pending.push({
          schema: resolved,
          options: consumeCompositionSelection(current.options, current.schemaPath, keyword),
          schemaPath: current.schemaPath,
          dynamicScope: childScope,
          depth: current.depth + 1,
        })
      }
      continue
    }

    let choiceIndex = 0
    for (const member of current.schema.allOf ?? []) {
      const resolved = resolve.schema(member)
      if (resolved) {
        const isChoiceMember = Array.isArray(resolved.oneOf) || Array.isArray(resolved.anyOf)
        pending.push({
          schema: resolved,
          options: current.options,
          schemaPath: isChoiceMember ? [...current.schemaPath, String(choiceIndex++)] : current.schemaPath,
          dynamicScope: childScope,
          depth: current.depth + 1,
        })
      }
    }
  }

  // A long search does the work of many visits, so the attempt pays for it.
  visitsLeft -= Math.floor(Math.min(MAX_REQUIRED_STEPS, MAX_REQUIRED_STEPS - steps) / REQUIRED_STEPS_PER_VISIT)

  // A name the selected path requires is not left out, whichever alternative also asks for it.
  for (const name of names) {
    excluded.delete(name)
  }

  const result = { required: names, excluded }
  if (dynamicScope.length === 0) {
    const contexts = compositionRequiredNamesCache.get(root) ?? new Map<string, CompositionNames>()
    contexts.set(cacheKey, result)
    compositionRequiredNamesCache.set(root, contexts)
  }
  return result
}

/** The names the selected composition requires. */
const getCompositionRequiredNames = (...args: Parameters<typeof collectCompositionNames>): ReadonlySet<string> =>
  collectCompositionNames(...args).required

/** Remove the properties that only an unselected `oneOf` alternative requires, so one alternative matches. */
const omitExcludedNames = (
  example: Record<string, unknown>,
  required: ReadonlySet<string>,
  ...composition: Parameters<typeof collectCompositionNames>
): void => {
  for (const name of collectCompositionNames(...composition).excluded) {
    // A requirement handed down from a parent composition still wins over this one.
    if (!required.has(name)) {
      delete example[name]
    }
  }
}

/**
 * Whether the walk keeps rendering a schema past the depth cap to fill its required properties.
 *
 * Only an object or composition with a property marked `required` qualifies, either somewhere in its
 * own compositions or, for a composition member, in the object it belongs to (`requiredScope`):
 * anything else has nothing a decoder insists on, and keeps its usual stand-in. Arrays always stand in
 * empty, because their items are what the cap exists to stop descending into.
 */
const fillsRequiredProperties = (
  schema: SchemaObject,
  requiredScope: ReadonlySet<string> | undefined,
  options: GetExampleFromSchemaOptions | undefined,
  schemaPath: string[],
  level: number,
  seen: WeakSet<object>,
  dynamicScope: DynamicScope,
): boolean =>
  !getDeclaredTypes(schema).includes('array') &&
  !Array.isArray(getEmptyContainer(schema)) &&
  ('properties' in schema || ('type' in schema && schema.type === 'object') || isComposed(schema)) &&
  (requiredScope ?? getCompositionRequiredNames(schema, options, schemaPath, level, seen, dynamicScope)).size > 0

/** Read a schema's declared types as a list, so `type: 'object'` and `type: ['object']` behave alike. */
const getDeclaredTypes = (schema: SchemaObject): readonly SchemaPrimitiveType[] => {
  if (!('type' in schema) || !schema.type) {
    return []
  }
  return Array.isArray(schema.type) ? schema.type : [schema.type]
}

/** Return the empty container a schema declares, or `undefined` when it declares neither. */
const getEmptyContainer = (schema: SchemaObject): Record<string, never> | never[] | undefined => {
  const types = getDeclaredTypes(schema)

  if ('properties' in schema || types.includes('object')) {
    return {}
  }
  if ('items' in schema || 'prefixItems' in schema || types.includes('array')) {
    return []
  }
  return undefined
}

/** Pick the `oneOf`/`anyOf` variant the walk itself would have rendered, honoring an explicit selection. */
const getSelectedVariant = (
  schema: SchemaObject,
  options: GetExampleFromSchemaOptions | undefined,
  schemaPath: string[],
): SchemaObject | undefined => {
  const anyOfKeyword = schema.anyOf ? 'anyOf' : undefined
  const compositionKeyword = schema.oneOf ? 'oneOf' : anyOfKeyword
  const variants = compositionKeyword ? schema[compositionKeyword] : undefined
  if (!compositionKeyword || !Array.isArray(variants) || variants.length === 0) {
    return undefined
  }

  const index =
    getCompositionSelectionIndex(schemaPath, compositionKeyword, options, variants.length) ??
    getDiscriminatorSelectionIndex(schema, variants, options)
  const candidate =
    index !== undefined
      ? variants[index]
      : variants.find((variant) => {
          const resolved = resolve.schema(variant)
          return resolved && (!('type' in resolved) || resolved.type !== 'null')
        })

  return candidate ? resolve.schema(candidate) : undefined
}

/**
 * Return the value a schema states outright, in the order the walk prefers them.
 *
 * The walk applies this before the cap, so a truncated schema has already had its turn — but a
 * composition member reached from below the cap has not, and answering an `allOf`-wrapped enum with an
 * empty string hands back a value that very schema forbids.
 */
const getDeclaredValue = (schema: SchemaObject, options: GetExampleFromSchemaOptions | undefined): unknown => {
  if (Array.isArray(schema.examples) && schema.examples.length > 0) {
    return schema.examples[0]
  }
  if (schema.example !== undefined) {
    return schema.example
  }
  if (schema.default !== undefined) {
    const normalizedDefault = normalizeSchemaDefault(schema)
    if (normalizedDefault !== INVALID_DEFAULT) {
      return normalizedDefault
    }
  }
  if (!options?.ignoreSchemaConst && schema.const !== undefined) {
    return schema.const
  }
  if (Array.isArray(schema.enum) && schema.enum.length > 0) {
    return schema.enum[0]
  }
  return undefined
}

/**
 * Describe a composed schema by the member the walk itself would have rendered.
 * Returns `undefined` when no member describes a shape.
 */
const describeComposition = (
  schema: SchemaObject,
  options: GetExampleFromSchemaOptions | undefined,
  schemaPath: string[],
  seen: Set<object>,
  emptySchemaValue: string | null,
): unknown => {
  const variant = getSelectedVariant(schema, options, schemaPath)
  if (variant) {
    return getMaxDepthValue(variant, options, schemaPath, seen, emptySchemaValue)
  }

  if (!Array.isArray(schema.allOf) || schema.allOf.length === 0) {
    return undefined
  }

  // `allOf` merges every member, so merge their truncated values the same way. Members that describe
  // nothing contribute nothing rather than clobbering the ones that do.
  let merged: unknown = undefined
  let choiceIndex = 0
  for (const member of schema.allOf) {
    const resolved = resolve.schema(member)
    // Each direct choice member gets its own ordinal in the path, the same way the walk keys them, so
    // an explicit selection on an `allOf`-wrapped `oneOf` still resolves here.
    const isChoiceMember = !!resolved && (Array.isArray(resolved.oneOf) || Array.isArray(resolved.anyOf))
    const memberSchemaPath = isChoiceMember ? [...schemaPath, String(choiceIndex++)] : schemaPath
    const memberOptions = preserveGeneratedBinaryFilePath(options, schemaPath, memberSchemaPath, isChoiceMember)
    const value = resolved ? getMaxDepthValue(resolved, memberOptions, memberSchemaPath, seen) : undefined
    if (value !== undefined && value !== MAX_DEPTH_EXCEEDED) {
      merged = mergeExamples(merged, value)
    }
  }

  return merged
}

/**
 * Build the value that stands in for a schema the recursion depth cap cut off.
 *
 * The stand-in is still read as an example of the schema it replaced, so a plain string makes the
 * example contradict its own type: a mock server answering a `type: object` field with
 * `[Max Depth Exceeded]` hands a strict SDK decoder a body it cannot parse. Describe the declared
 * type instead, dispatching in the order the walk does, so a truncated value differs from a full render
 * in having no children. A schema that describes no shape at all keeps the sentinel, which is then the
 * only signal that truncation happened.
 *
 * Two deliberate departures from the walk, both answering with the declared container where the walk
 * answers `null`: a container spelled as a list (`type: ['object']`, or `['object', 'null']`) is read
 * here as the container it names, where the walk's strict comparison misses it.
 *
 * The value is empty rather than complete: satisfying `required` or `minItems` means descending
 * again, which is exactly what the cap exists to prevent.
 */
const getMaxDepthValue = (
  schema: SchemaObject,
  options: GetExampleFromSchemaOptions | undefined,
  schemaPath: string[],
  seen: Set<object> = new Set(),
  emptySchemaValue: string | null = MAX_DEPTH_EXCEEDED,
): unknown => {
  // A stated value beats any stand-in, and matches what a full render would have produced.
  const declared = getDeclaredValue(schema, options)
  if (declared !== undefined) {
    return declared
  }

  const container = getEmptyContainer(schema)
  if (container !== undefined) {
    // Children were dropped here, so anything assembled around this value is level-bound too.
    truncated = true
    return container
  }

  // A schema with no children renders the same at every level, so nothing is lost and the cache stays
  // usable for the rest of the call.
  const primitive = getPrimitiveValue(schema, options, schemaPath)
  if (primitive !== undefined) {
    return primitive
  }

  // A wrapper such as `allOf: [$ref]` declares no type of its own, so describe its members instead.
  // Unwrapping runs outside the walk's own cycle guard, so it carries one: refusing to re-enter a
  // wrapper already on the path terminates a self-reference without capping how long a legitimate
  // inheritance chain may be. `seen` holds exactly the path, so its size bounds the stack against a
  // pathological chain, the way `schemaAllowsValue` bounds its own recursion.
  const target = getSchemaCacheTarget(schema)
  // The step budget bounds a wrapper whose members repeat one another (`allOf: [next, next]`), which
  // the path guard alone lets double with every link.
  if (!seen.has(target) && seen.size < MAX_COMPOSITION_DEPTH && requiredSteps-- > 0) {
    seen.add(target)
    const composed = describeComposition(schema, options, schemaPath, seen, emptySchemaValue)
    seen.delete(target)

    if (composed !== undefined) {
      return composed
    }
  } else {
    // A description declined is never the value a full render would have produced.
    truncated = true
  }

  const unionPrimitive = getUnionPrimitiveValue(schema, options, schemaPath)
  if (unionPrimitive !== undefined) {
    return unionPrimitive
  }

  // A schema that declares `null` has exactly one valid value, which is what the walk falls back to.
  if (getDeclaredTypes(schema).includes('null')) {
    return null
  }

  // A composition or a negative constraint none of the above could describe still says something about
  // the value, and the walk answers both with `null` rather than a value of no particular type.
  if (isComposed(schema) || 'not' in schema) {
    return null
  }

  truncated = true
  return emptySchemaValue
}

const hasUnencodedJsonContent = (schema: SchemaObject): boolean => {
  if (!('contentSchema' in schema) || !isJsonMediaType(schema.contentMediaType)) return false
  if ('contentEncoding' in schema) return false
  return !('type' in schema) || getDeclaredTypes(schema).includes('string')
}

/**
 * Generate an example value from a given OpenAPI SchemaObject.
 *
 * This function recursively processes OpenAPI schemas to create realistic example data.
 * It handles all OpenAPI schema types including primitives, objects, arrays, and
 * composition schemas (allOf, oneOf, anyOf).
 * Uses a tonne of caching for maximum performance.
 *
 * @param schema - The OpenAPI SchemaObject to generate an example from.
 * @param options - Options to customize example generation.
 * @param level - The current recursion depth.
 * @param parentSchema - The parent schema, if any.
 * @param name - The name of the property being processed.
 * @returns An example value for the given schema.
 */
const generateExampleFromSchema = (
  schema: SchemaObject,
  options?: GetExampleFromSchemaOptions,
  {
    level = 0,
    parentSchema,
    name,
    seen = new WeakSet(),
    schemaPath = [],
    dynamicScope = [],
    requiredScope,
    deferObjectNegation = false,
    isRequiredProperty = false,
    projectedAllOf,
    onUnsatisfiable,
  }: Partial<{
    level: number
    parentSchema: SchemaObject
    name: string
    seen: WeakSet<object>
    /** Internal traversal path used to resolve nested composition selections. */
    schemaPath: string[]
    /** Chain of schema resources entered so far, used to resolve `$dynamicRef` (JSON Schema 2020-12). */
    dynamicScope: DynamicScope
    /** Past the depth cap, the required names of the object a composition member belongs to. */
    requiredScope: ReadonlySet<string>
    /** allOf members contribute to one object, which is checked once all properties are present. */
    deferObjectNegation: boolean
    /** Use null for an unconstrained required property without confusing explicit values with the depth marker. */
    isRequiredProperty: boolean
    projectedAllOf: ExampleIntersection
    /** Distinguish an impossible child from a child omitted during generation. */
    onUnsatisfiable: () => void
  }> = {},
): unknown => {
  // Cache restrictions only apply to the current traversal, so every attempt starts clean.
  if (level === 0) {
    truncated = false
    generatedCurrentTime = false
    requiredSteps = MAX_REQUIRED_STEPS
    compositionRequiredNamesCache = new WeakMap()
    discriminatorExamples = new WeakMap()
  }

  // The attempt is over budget and will be discarded. Anything finished from here on is missing children,
  // so it must not reach the cache either.
  if (--visitsLeft < 0) {
    truncated = true
    return undefined
  }

  // Resolve any $ref references to get the actual schema
  const _schema = resolve.schema(schema)
  if (!isDefined(_schema)) {
    return undefined
  }

  if (typeof _schema.$schema === 'string') {
    options = { ...options, jsonSchemaDialect: _schema.$schema }
  }

  // Grow the scope with this schema so nested references can bind to its `$dynamicAnchor`s.
  const childScope = pushDynamicScope(dynamicScope, _schema)

  // Resolve a `$dynamicRef` against the scope including this schema, then continue with the bound schema.
  // A reference declared on a resource belongs to that resource, matching the magic proxy's
  // `$dynamicRef-value`. When nothing matches, fall through and render the reference as before.
  if (isDynamicRef(_schema)) {
    const resolvedDynamic = resolveExampleDynamicRef?.(schema, childScope, _schema)
    if (resolvedDynamic) {
      // The `seen` set guards against cycles in the static schema graph, but a `$dynamicRef` is resolved
      // per evaluation path and intentionally points outside that graph. Re-entering the bound type with a
      // fresh `seen` lets recursive examples (e.g. a category tree) render their nested levels instead of
      // bailing out on the shared cycle guard. Depth stays bounded by `MAX_LEVELS_DEEP`.
      return getExampleFromSchema(resolvedDynamic, options, {
        level: level + 1,
        parentSchema,
        name,
        seen: new WeakSet(),
        schemaPath,
        dynamicScope: childScope,
        requiredScope,
        deferObjectNegation,
        isRequiredProperty,
        onUnsatisfiable,
      })
    }
  }

  // The same shared node can resolve differently per scope, so skip the result cache under a scope.
  const skipCache = dynamicScope.length > 0 || !!options?.[EXAMPLE_EVALUATION]

  // Unpack from all proxies to get the raw schema object for cycle detection
  const targetValue = getSchemaCacheTarget(_schema)
  if (seen.has(targetValue)) {
    return undefined
  }
  seen.add(targetValue)

  /** Make the cache key unique per options and schema path */
  const cacheKey =
    getOptionsCacheKey(options, level) +
    (deferObjectNegation ? ':defer-object-negation' : '') +
    (levelsDeep === MAX_LEVELS_DEEP ? '' : `:depth:${levelsDeep}`) +
    (schemaPath.length > 0 ? `:path:${schemaPath.join('.')}` : '')

  // Check cache first for performance - avoid recomputing the same schema (skipped under a dynamic scope)
  if (!skipCache) {
    const cached = resultCache.get(_schema)?.get(cacheKey)
    if (typeof cached !== 'undefined') {
      seen.delete(targetValue)
      return cached
    }
  }

  // Early exits for schemas that should not be included (readOnly, writeOnly, omitEmptyAndOptionalProperties)
  if (shouldOmitProperty(_schema, parentSchema, name, options, isRequiredProperty)) {
    seen.delete(targetValue)
    return undefined
  }

  // Handle custom variables (x-variable extension)
  if ('x-variable' in _schema && _schema['x-variable']) {
    const value = options?.variables?.[_schema['x-variable']]
    if (value !== undefined) {
      // Type coercion for numeric types
      if ('type' in _schema && (_schema.type === 'number' || _schema.type === 'integer')) {
        seen.delete(targetValue)
        return cache(_schema, Number(value), cacheKey, skipCache)
      }
      seen.delete(targetValue)
      return cache(_schema, value, cacheKey, skipCache)
    }
  }

  // Priority order: examples > example > default > const > enum
  if (Array.isArray(_schema.examples) && _schema.examples.length > 0) {
    seen.delete(targetValue)
    return cache(_schema, _schema.examples[0], cacheKey, skipCache)
  }
  if (_schema.example !== undefined) {
    seen.delete(targetValue)
    return cache(_schema, _schema.example, cacheKey, skipCache)
  }
  const projected = _schema.allOf?.length ? (projectedAllOf ?? getAllOfIntersection(schema, options)) : undefined
  if (projected === false || projected?.kind === 'value') {
    seen.delete(targetValue)
    return projected === false ? UNSATISFIABLE_EXAMPLE : cache(_schema, projected.value, cacheKey, skipCache)
  }
  const enumConstraints = getEnumExampleConstraints(_schema)
  const { matchesNumericEnum, rejectsEnumValue } = enumConstraints
  if (_schema.default !== undefined) {
    const normalizedDefault = normalizeSchemaDefault(_schema, enumConstraints)

    if (normalizedDefault !== INVALID_DEFAULT) {
      seen.delete(targetValue)
      return cache(_schema, normalizedDefault, cacheKey, skipCache)
    }
  }
  if (!options?.ignoreSchemaConst && _schema.const !== undefined) {
    const value = _schema.const
    seen.delete(targetValue)
    if (typeof value === 'number' && getNumericOneOfConstraints(_schema)?.matches(value) === false) {
      return UNSATISFIABLE_EXAMPLE
    }
    return cache(_schema, value, cacheKey, skipCache)
  }
  if (Array.isArray(_schema.enum) && _schema.enum.length > 0) {
    seen.delete(targetValue)
    const value = pickEnumValue(_schema, (value) => !rejectsEnumValue?.(value) && (matchesNumericEnum?.(value) ?? true))
    return value === undefined ? UNSATISFIABLE_EXAMPLE : cache(_schema, value, cacheKey, skipCache)
  }

  // Stop descending once the walk is too deep to keep going, which also breaks circular references.
  // Everything above still applied, so an explicit example, `const` or `enum` wins here as it would at
  // any other level; only the children are given up on.
  //
  // An object still renders its required properties for a while past the cap, through this same walk, so
  // every rule that applies at a shallower level (read/write omission, composition selection, variables,
  // binary files) applies to them too. Required primitive compositions use the same walk so their
  // members retain those rules as well; arrays and anything past the bounds still stand in.
  if (level > levelsDeep) {
    if (
      level > levelsDeep * REQUIRED_LEVELS_FACTOR ||
      requiredSteps <= 0 ||
      (!(isRequiredProperty && getEmptyContainer(_schema) === undefined) &&
        !fillsRequiredProperties(_schema, requiredScope, options, schemaPath, level, seen, dynamicScope))
    ) {
      seen.delete(targetValue)

      // Deliberately not cached: the value holds only at this level, and the cache key carries none.
      // Constraint-only composition members must not replace a sibling's required fields with the depth marker.
      // Neither must a shallower attempt show it where a full walk would have rendered the schema.
      const fallback = isRequiredProperty || requiredScope?.size || level <= MAX_LEVELS_DEEP ? null : MAX_DEPTH_EXCEEDED
      return getMaxDepthValue(_schema, options, schemaPath, undefined, fallback)
    }
    requiredSteps--
    // The rendered value omits optional properties, so it holds only at this level and must not be cached.
    truncated = true
  }

  // A composition can start above the cap and cross it in a nested member. Keep the shared
  // requirements available throughout that descent, without filtering properties above the cap.
  const memberRequiredScope =
    requiredScope ??
    (isComposed(_schema)
      ? getCompositionRequiredNames(_schema, options, schemaPath, level, seen, dynamicScope)
      : undefined)

  // Resolve non-object unions before type dispatch so shared root keywords do not
  // hide the selected member. Use the same selection and discriminator rules as other unions.
  const selectedAnyOf = _schema.anyOf ? 'anyOf' : undefined
  const selectedComposition = _schema.oneOf ? 'oneOf' : selectedAnyOf
  const selectedVariant = getSelectedVariant(_schema, options, schemaPath)
  if (selectedComposition && selectedVariant) {
    const selectedType = getSelectedType(selectedVariant, _schema)
    // A declared null must be selected directly: merging it into shared object properties loses it.
    if (
      selectedType !== undefined &&
      (selectedType !== 'object' || getDeclaredValue(selectedVariant, options) === null)
    ) {
      if (seen.has(getSchemaCacheTarget(selectedVariant))) {
        seen.delete(targetValue)
        return undefined
      }
      const selectedSchema = mergeSelectedSchema(_schema, selectedVariant, selectedType)
      // These keywords only constrain their own types, but also drive our type inference.
      if (selectedType !== 'array' && 'items' in selectedSchema) {
        delete selectedSchema.items
      }
      const result = getExampleFromSchema(
        selectedSchema,
        consumeCompositionSelection(options, schemaPath, selectedComposition),
        {
          level: level + 1,
          parentSchema,
          name,
          schemaPath,
          seen,
          dynamicScope: childScope,
          isRequiredProperty,
        },
      )
      seen.delete(targetValue)
      return cache(_schema, repairNumericComposition(_schema, selectedVariant, result, options), cacheKey, skipCache)
    }
  }

  if (hasUnencodedJsonContent(_schema)) {
    const contentSchema = resolve.schema(_schema.contentSchema)
    if (contentSchema) {
      // JSON content preserves strings and property names regardless of the enclosing wire format.
      const content = getExampleFromSchema(
        contentSchema,
        { ...options, xml: false, binaryAsFile: false },
        {
          level: level + 1,
          // The decoded value inherits the field requirement, not the string wrapper as a parent.
          parentSchema,
          name,
          schemaPath: [...schemaPath, 'contentSchema'],
          seen,
          dynamicScope: childScope,
          isRequiredProperty,
        },
      )
      if (content !== undefined) {
        seen.delete(targetValue)
        return cache(_schema, JSON.stringify(content), cacheKey, skipCache)
      }
    }
  }

  // Handle object types - check for properties to identify objects
  if ('properties' in _schema || ('type' in _schema && _schema.type === 'object')) {
    const result = handleObjectSchema(
      _schema,
      options,
      level,
      seen,
      cacheKey,
      schemaPath,
      dynamicScope,
      requiredScope,
      projected,
      deferObjectNegation,
    )
    seen.delete(targetValue)
    return result
  }

  // Handle array types
  if (('type' in _schema && _schema.type === 'array') || 'items' in _schema || 'prefixItems' in _schema) {
    const result = handleArraySchema(_schema, options, level, seen, cacheKey, schemaPath, dynamicScope)
    seen.delete(targetValue)
    return result
  }

  // Handle primitive types without allocating temporary objects
  const primitive = getPrimitiveValue(_schema, options, schemaPath)
  if (primitive !== undefined) {
    seen.delete(targetValue)
    return cache(_schema, primitive, cacheKey, skipCache)
  }

  // Handle composition schemas (oneOf, anyOf)
  const anyOfKeyword = _schema.anyOf ? 'anyOf' : undefined
  const compositionKeyword = _schema.oneOf ? 'oneOf' : anyOfKeyword
  const discriminate = compositionKeyword ? _schema[compositionKeyword] : undefined
  if (compositionKeyword && Array.isArray(discriminate) && discriminate.length > 0) {
    const candidate = selectExampleComposition(_schema, schemaPath, options)
    if (candidate) {
      const resolved = resolve.schema(candidate)
      if (resolved) {
        seen.delete(targetValue)
        const sample = getExampleFromSchema(
          resolved,
          consumeCompositionSelection(options, schemaPath, compositionKeyword),
          {
            level: level + 1,
            schemaPath,
            seen,
            dynamicScope: childScope,
            requiredScope: memberRequiredScope,
            isRequiredProperty,
          },
        )
        return cache(
          _schema,
          withDiscriminatorTag(
            _schema,
            candidate,
            repairNumericComposition(_schema, resolved, sample, options),
            options,
            schemaPath,
          ),
          cacheKey,
          skipCache,
        )
      }
    }
    seen.delete(targetValue)
    return cache(_schema, null, cacheKey, skipCache)
  }

  // Handle allOf at root level (non-object/array schemas)
  if (Array.isArray(_schema.allOf) && _schema.allOf.length > 0) {
    let merged: unknown = undefined
    const items = _schema.allOf
    let choiceIndex = 0
    for (const item of items) {
      const resolvedItem = resolve.schema(item)
      const isChoiceMember = !!resolvedItem && (Array.isArray(resolvedItem.oneOf) || Array.isArray(resolvedItem.anyOf))
      const memberSchemaPath = isChoiceMember ? [...schemaPath, String(choiceIndex++)] : schemaPath
      let unsatisfiable = false
      const memberOptions = preserveGeneratedBinaryFilePath(options, schemaPath, memberSchemaPath, isChoiceMember)
      const ex = getExampleFromSchema(item as SchemaObject, memberOptions, {
        level: level + 1,
        parentSchema: _schema,
        schemaPath: memberSchemaPath,
        seen,
        dynamicScope: childScope,
        requiredScope: memberRequiredScope,
        deferObjectNegation: true,
        isRequiredProperty,
        onUnsatisfiable: () => {
          unsatisfiable = true
        },
      })
      if (unsatisfiable) {
        seen.delete(targetValue)
        return UNSATISFIABLE_EXAMPLE
      }
      if (merged === undefined) {
        merged = ex
      } else if (merged && typeof merged === 'object' && ex && typeof ex === 'object') {
        merged = mergeExamples(merged, ex)
      } else if (ex !== undefined && ex !== null) {
        // Prefer the latest defined primitive value (but a null contribution —
        // e.g. a constraint-only `not`/`if-then-else` member — must not clobber).
        merged = ex
      }
    }
    seen.delete(targetValue)
    if (memberRequiredScope && isObject(merged)) {
      // The merged value can be the cached example of a member, so the names come out of a copy.
      const copy = { ...merged }
      omitExcludedNames(copy, memberRequiredScope, _schema, options, schemaPath, level, seen, dynamicScope)
      merged = copy
    }
    if (projected && isObject(merged)) {
      const result = { ...merged }
      if (!applyObjectIntersection(result, projected, options, { level, seen, schemaPath, dynamicScope: childScope })) {
        return UNSATISFIABLE_EXAMPLE
      }
      merged = result
    }
    const value =
      !deferObjectNegation && !options?.xml && isObject(merged)
        ? applyObjectExampleNegation(_schema, merged, options)
        : (merged ?? null)
    return value === undefined ? UNSATISFIABLE_EXAMPLE : cache(_schema, value, cacheKey, skipCache)
  }

  // Handle union types (array of types)
  const unionPrimitive = getUnionPrimitiveValue(_schema, options, schemaPath)
  if (unionPrimitive !== undefined) {
    seen.delete(targetValue)
    return cache(_schema, unionPrimitive, cacheKey, skipCache)
  }

  // Default fallback
  seen.delete(targetValue)
  return cache(_schema, null, cacheKey, skipCache)
}

/** Keep binary provenance for multipart callers without resolving schemas on the default data path. */
const asBinaryFile = (
  schema: SchemaObject,
  value: unknown,
  options?: GetExampleFromSchemaOptions,
  schemaPath: string[] = [],
): unknown => {
  if (!options?.binaryAsFile || typeof value !== 'string' || !value.startsWith('@')) {
    return value
  }
  if (isFileSchema(resolveFormSchema(schema, options.compositionSelection, schemaPath) ?? schema)) {
    return new File([], value.slice(1), { lastModified: 0 })
  }
  return value
}

/** Keep the unsatisfiable marker internal to the generator. */
const generateExampleValue = (
  schema: SchemaObject,
  options: GetExampleFromSchemaOptions | undefined,
  context: NonNullable<Parameters<typeof generateExampleFromSchema>[2]>,
): unknown => {
  const value = generateExampleFromSchema(schema, options, context)
  if (value === UNSATISFIABLE_EXAMPLE) {
    context.onUnsatisfiable?.()
    return undefined
  }
  return asBinaryFile(schema, value, options, context.schemaPath)
}

/** Generate data for one schema within the attempt in progress. */
const generateWithCapture = (
  schema: SchemaObject,
  options: GetExampleFromSchemaOptions | undefined,
  context: Parameters<typeof generateExampleFromSchema>[2] = {},
): unknown => {
  if (schema && typeof schema === 'object' && '$schema' in schema && typeof schema.$schema === 'string') {
    options = { ...options, jsonSchemaDialect: schema.$schema }
  }
  const capture = options?.[EXAMPLE_EVALUATION]
  if (!capture) {
    return generateExampleValue(schema, options, context)
  }
  const node: ExampleEvaluation = {
    schema,
    value: undefined,
    path: context.schemaPath ?? [],
    name: context.name,
    dynamicScope: context.dynamicScope ?? [],
    children: [],
  }
  const parent = capture.stack.at(-1)
  if (parent) {
    parent.children.push(node)
  } else {
    capture.root = node
  }
  capture.stack.push(node)
  try {
    node.value = generateExampleValue(schema, options, context)
    return node.value
  } finally {
    capture.stack.pop()
  }
}

/** One complete walk at a fixed depth, with the evaluation it recorded for other output formats. */
type ExampleAttempt = { value: unknown; evaluation: ExampleEvaluation | undefined }

/** Walks at one depth cap, returning nothing when the walk does not fit in the given number of visits. */
const attemptExample = (
  schema: SchemaObject,
  options: GetExampleFromSchemaOptions | undefined,
  context: Parameters<typeof generateExampleFromSchema>[2],
  depth: number,
  visits: number,
): ExampleAttempt | undefined => {
  levelsDeep = depth
  visitsLeft = visits
  attemptCacheEntries = []
  const value = generateWithCapture(schema, options, context)
  if (visitsLeft < 0) {
    for (const [entries, key] of attemptCacheEntries) {
      entries.delete(key)
    }
    return undefined
  }
  return { value, evaluation: options?.[EXAMPLE_EVALUATION]?.root }
}

/**
 * Generate data, optionally retaining the exact schema decisions for another output format.
 * Treat returned values as read-only: cached results and padded items can share object references.
 *
 * An example too large to render at full depth is rendered at the deepest depth that fits instead, so
 * every branch is cut at the same level rather than the first ones using up the budget.
 */
export const getExampleFromSchema = (
  schema: SchemaObject,
  options?: GetExampleFromSchemaOptions,
  context: Parameters<typeof generateExampleFromSchema>[2] = {},
): unknown => {
  if (resolveExampleDynamicRef) {
    return generateWithCapture(schema, options, context)
  }

  resolveExampleDynamicRef = createSchemaDynamicRefResolver(schema)
  intersections = new WeakMap()
  try {
    const full = attemptExample(schema, options, context, MAX_LEVELS_DEEP, MAX_EXAMPLE_VISITS)
    if (full) {
      return full.value
    }

    // At depth zero every child stands in, so this walk is only as long as the root is wide.
    let kept = attemptExample(schema, options, context, 0, Number.POSITIVE_INFINITY)!
    for (let depth = 1; depth < MAX_LEVELS_DEEP; depth++) {
      const attempt = attemptExample(schema, options, context, depth, MAX_REDUCED_EXAMPLE_VISITS)
      if (!attempt) {
        break
      }
      kept = attempt
    }

    const capture = options?.[EXAMPLE_EVALUATION]
    if (capture) {
      // The last walk may be one that was abandoned.
      capture.root = kept.evaluation
    }
    return kept.value
  } finally {
    resolveExampleDynamicRef = undefined
    intersections = new WeakMap()
    resetObjectExampleNegationCache()
  }
}
