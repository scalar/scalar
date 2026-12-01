import { isObject } from '@scalar/helpers/object/is-object'

import { getNumericExample } from './get-numeric-example'

/** Dialects whose direct array assertions this generator understands. */
type ArrayDialect = 'modern' | 'draft7' | 'unsupported'
type Primitive = string | number | boolean | null
type PrimitiveSchema = boolean | Record<string, unknown>

/** Unknown dialects and pre-3.1 OpenAPI must not acquire modern contains semantics. */
export const getArrayDialect = (dialect?: string, openapiVersion?: string): ArrayDialect => {
  if (openapiVersion && !/^3\.[1-9](?:\.|$)/.test(openapiVersion)) {
    return 'unsupported'
  }
  if (!dialect || /^https:\/\/spec\.openapis\.org\/oas\/3\.[12]\/dialect\/base#?$/.test(dialect)) {
    return 'modern'
  }
  const uri = dialect.replace(/#$/, '')
  if (uri === 'https://json-schema.org/draft/2020-12/schema') {
    return 'modern'
  }
  return uri === 'http://json-schema.org/draft-07/schema' ? 'draft7' : 'unsupported'
}

const MAX_ITEMS = 999
const MAX_CANDIDATES = 128
const NUMERIC_BOUNDS = ['minimum', 'maximum', 'exclusiveMinimum', 'exclusiveMaximum'] as const
const isPrimitive = (value: unknown): value is Primitive =>
  value === null ||
  typeof value === 'string' ||
  typeof value === 'boolean' ||
  (typeof value === 'number' && Number.isFinite(value))

const keywords = new Set([
  '__scalar_',
  '$status',
  '$global',
  'type',
  'const',
  'enum',
  'minimum',
  'maximum',
  'exclusiveMinimum',
  'exclusiveMaximum',
  'minLength',
  'maxLength',
  'title',
  'description',
  'default',
  'example',
  'examples',
  'deprecated',
  'readOnly',
  'writeOnly',
  'xml',
  'externalDocs',
])

/** Complex assertions are left to the existing best-effort generator, never treated as nonmatches. */
const isSimple = (schema: unknown): schema is PrimitiveSchema => {
  if (typeof schema === 'boolean') {
    return true
  }
  if (!isObject(schema) || Object.keys(schema).some((key) => !keywords.has(key) && !key.startsWith('x-'))) {
    return false
  }
  if (
    schema.type !== undefined &&
    (typeof schema.type !== 'string' || !['string', 'number', 'integer', 'boolean', 'null'].includes(schema.type))
  ) {
    return false
  }
  if ('const' in schema && !isPrimitive(schema.const)) {
    return false
  }
  return (
    !('enum' in schema) ||
    (Array.isArray(schema.enum) && schema.enum.length <= MAX_CANDIDATES && schema.enum.every(isPrimitive))
  )
}

const bound = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : fallback

const matches = (schema: PrimitiveSchema, value: Primitive): boolean => {
  if (typeof schema === 'boolean') {
    return schema
  }
  if ('const' in schema && value !== schema.const) {
    return false
  }
  if (Array.isArray(schema.enum) && !schema.enum.includes(value)) {
    return false
  }
  if (schema.type !== undefined) {
    const type = value === null ? 'null' : typeof value
    if (schema.type === 'integer' ? typeof value !== 'number' || !Number.isInteger(value) : schema.type !== type) {
      return false
    }
  }
  if (typeof value === 'number') {
    if (
      typeof schema.minimum === 'number' &&
      (value < schema.minimum || (schema.exclusiveMinimum === true && value === schema.minimum))
    ) {
      return false
    }
    if (
      typeof schema.maximum === 'number' &&
      (value > schema.maximum || (schema.exclusiveMaximum === true && value === schema.maximum))
    ) {
      return false
    }
    if (typeof schema.exclusiveMinimum === 'number' && value <= schema.exclusiveMinimum) {
      return false
    }
    if (typeof schema.exclusiveMaximum === 'number' && value >= schema.exclusiveMaximum) {
      return false
    }
  }
  if (typeof value === 'string') {
    const length = Array.from(value).length
    if (length < bound(schema.minLength, 0) || length > bound(schema.maxLength, Number.POSITIVE_INFINITY)) {
      return false
    }
  }
  return true
}

const hasItemExample = (schema: PrimitiveSchema): boolean =>
  isObject(schema) && (schema.example !== undefined || (Array.isArray(schema.examples) && schema.examples.length > 0))

/** Collect representative primitive values in the same order used for contains matching. */
const collectCandidates = (
  sample: unknown,
  sources: readonly PrimitiveSchema[],
  generate?: (schema: unknown) => unknown,
): Primitive[] => {
  const candidates: Primitive[] = []
  const add = (value: unknown): void => {
    if (isPrimitive(value) && candidates.length < MAX_CANDIDATES && !candidates.includes(value)) {
      candidates.push(value)
    }
  }
  add(sample)
  if (sources.length > 0) {
    for (const source of sources) {
      if (!isObject(source)) {
        continue
      }
      if ('const' in source) {
        add(source.const)
      }
      if (Array.isArray(source.enum)) {
        source.enum.forEach(add)
      }
      add(generate?.(source))
      for (const key of NUMERIC_BOUNDS) {
        const limit = source[key]
        if (typeof limit === 'number') {
          for (const offset of [0, 1, -1]) {
            add(limit + offset)
          }
        }
      }
    }
    for (const value of [null, 1, 2, 3, 0, -1, true, false, '', 'string', 'a']) {
      add(value)
    }
    for (let index = 4; index < 32; index++) {
      add(index)
      add(`string${index}`)
    }
  }
  return candidates
}

const collectEnumCandidates = (
  allowed: unknown[],
  schema: PrimitiveSchema,
  sample: Primitive,
  minimum: number,
): Primitive[] => {
  const values = new Set<Primitive>()
  if (allowed.includes(sample) && matches(schema, sample)) {
    values.add(sample)
  }
  for (const value of allowed) {
    // Limit the valid candidates, since earlier enum members can fail other item assertions.
    if (values.size >= minimum) {
      break
    }
    if (isPrimitive(value) && matches(schema, value)) {
      values.add(value)
    }
  }
  return [...values]
}

/** Subdivide bounded gaps when whole numbers cannot fill a fractional interval. */
const fillNumberGaps = (schema: Record<string, unknown>, values: Set<number>, minimum: number): void => {
  const bounds = NUMERIC_BOUNDS.map((key) => schema[key]).filter(
    (value): value is number => typeof value === 'number' && Number.isFinite(value),
  )
  const points = [...new Set([...values, ...bounds])].sort((left, right) => left - right)
  const gaps = points.slice(1).map((right, index) => [points[index]!, right] as const)
  for (const [left, right] of gaps) {
    if (values.size >= minimum) {
      break
    }
    const value = getNumericExample({ exclusiveMinimum: left, exclusiveMaximum: right }, false)
    if (value > left && value < right && matches(schema, value)) {
      values.add(value)
      gaps.push([left, value], [value, right])
    }
  }
}

const collectNumericCandidates = (schema: Record<string, unknown>, sample: number, minimum: number): number[] => {
  const values = new Set<number>()
  if (matches(schema, sample)) {
    values.add(sample)
  }
  // Start with simple whole numbers near the sample before trying the interval's edges.
  for (const [keyword, direction] of [
    ['exclusiveMinimum', 1],
    ['exclusiveMaximum', -1],
  ] as const) {
    let previous = sample
    while (values.size < minimum) {
      const value = getNumericExample({ ...schema, [keyword]: previous }, true)
      if (Math.sign(value - previous) !== direction || !matches(schema, value)) {
        break
      }
      values.add(value)
      previous = value
    }
  }
  if (values.size < minimum) {
    for (const candidate of collectCandidates(sample, [schema])) {
      if (typeof candidate === 'number' && matches(schema, candidate)) {
        values.add(candidate)
      }
    }
  }
  if (values.size < minimum && schema.type === 'number') {
    fillNumberGaps(schema, values, minimum)
  }

  const ordered = [...values].sort((left, right) => left - right)
  return [...ordered.filter((value) => value >= sample), ...ordered.filter((value) => value < sample).reverse()]
}

/** Find distinct candidates for ordinary arrays with simple primitive item constraints. */
export const getUniqueArrayItemCandidates = (
  items: PrimitiveSchema | undefined,
  sample: unknown,
  minimum: number,
): Primitive[] | undefined => {
  if (!isPrimitive(sample) || typeof items !== 'object') {
    return undefined
  }

  // Resolved items can retain the original $ref for display.
  const { $ref: _reference, enum: allowed, ...schema } = items
  if (!isSimple(schema) || hasItemExample(schema)) {
    return undefined
  }
  if (allowed !== undefined) {
    return Array.isArray(allowed) ? collectEnumCandidates(allowed, schema, sample, minimum) : undefined
  }
  // Untyped items have no preferred filler type unless the schema specifies allowed values.
  if (schema.type === undefined && !('const' in schema)) {
    return undefined
  }
  if (typeof sample === 'number' && (schema.type === 'integer' || schema.type === 'number') && !('const' in schema)) {
    return collectNumericCandidates(schema, sample, minimum)
  }

  const candidates = collectCandidates(sample, [schema]).filter((value) => matches(schema, value))
  return schema.type === 'string' && schema.default !== ''
    ? candidates.sort((left, right) => Number(left === '') - Number(right === ''))
    : candidates
}

/**
 * Fill direct primitive arrays with a single contains rule. Tuple values count toward the same
 * limits as tail values. Candidates are bounded and selected linearly; no composition traversal,
 * nested value synthesis, or XML branch selection is attempted. Unsupported schemas return undefined
 * for the existing generator. Contradictions or exhausted candidates return a partial example.
 * TODO: Handle independent contains rules across references and compositions in a follow-up.
 */
export const generateContainsArray = (
  schema: Record<string, unknown>,
  prefixes: unknown[],
  generate: (schema: unknown) => unknown,
  dialect: ArrayDialect,
): Primitive[] | undefined => {
  if (dialect === 'unsupported' || !('contains' in schema) || !isSimple(schema.contains)) {
    return undefined
  }
  if (schema.allOf || schema.anyOf || schema.oneOf || schema.$ref) {
    return undefined
  }
  const contains = schema.contains
  const items = schema.items ?? true
  const tuple = dialect === 'modern' && Array.isArray(schema.prefixItems) ? schema.prefixItems : []
  if (!isSimple(items) || !tuple.every(isSimple) || (dialect === 'draft7' && schema.prefixItems)) {
    return undefined
  }
  const minimum = dialect === 'modern' ? bound(schema.minContains, 1) : 1
  const maximum = dialect === 'modern' ? bound(schema.maxContains, Number.POSITIVE_INFINITY) : Number.POSITIVE_INFINITY
  const maxItems = Math.min(bound(schema.maxItems, MAX_ITEMS), MAX_ITEMS)
  const length = Math.min(maxItems, Math.max(bound(schema.minItems, 0), minimum, prefixes.length))
  const values: Primitive[] = []
  // Authored item examples remain fixed even when they cannot satisfy the array constraints.
  const unrestricted =
    items === true ||
    (isObject(items) && !['type', 'const', 'enum', 'example', 'examples', 'default'].some((key) => key in items))
  const sampleSchema = unrestricted ? contains : items
  const generatedSample = typeof sampleSchema === 'boolean' ? null : generate(sampleSchema)
  const sample = unrestricted ? (generatedSample ?? null) : generatedSample
  const authored = hasItemExample(items)
  const candidates = collectCandidates(sample, authored ? [] : [contains, items], generate)
  const available = authored ? candidates : candidates.filter((value) => matches(items, value))
  let count = 0
  const append = (value: Primitive): boolean => {
    const match = matches(contains, value)
    if ((!authored && match && count >= maximum) || (schema.uniqueItems === true && values.includes(value))) {
      return false
    }
    values.push(value)
    count += Number(match)
    return true
  }
  for (const [index, value] of prefixes.slice(0, maxItems).entries()) {
    if (!isPrimitive(value) || !matches(tuple[index] ?? true, value) || !append(value)) {
      return values
    }
  }
  if (items === false || (sample === undefined && typeof items !== 'boolean')) {
    return values
  }
  while (values.length < maxItems && (values.length < length || (!authored && count < minimum))) {
    const candidate = available.find(
      (value) =>
        (authored || count >= minimum || matches(contains, value)) &&
        (authored || !matches(contains, value) || count < maximum) &&
        (schema.uniqueItems !== true || !values.includes(value)),
    )
    if (candidate === undefined || !append(candidate)) {
      break
    }
  }
  return values
}
