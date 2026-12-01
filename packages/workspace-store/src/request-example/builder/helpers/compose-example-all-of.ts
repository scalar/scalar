import { isObjectEqual } from '@scalar/helpers/object/is-object-equal'

import { unpackProxyShallow } from '@/helpers/unpack-proxy'
import { resolve } from '@/resolve'
import type { MaybeRefSchemaObject, SchemaObject } from '@/schemas/v3.2/strict/schema'

import { type SchemaPrimitiveType, matchesSchemaType } from './schema-value-type'

const annotations = new Set(['__scalar_', '$comment', 'description', 'title', 'deprecated', 'readOnly', 'writeOnly'])
const objectKeywords = new Set([...annotations, 'allOf', 'type', 'properties', 'required'])
const enumKeywords = new Set([
  ...annotations,
  'allOf',
  'type',
  'enum',
  'const',
  'examples',
  'example',
  'default',
  'format',
  'minLength',
  'maxLength',
  'xml',
])

// The projection must not exhaust the example generator's recursion or work budgets.
const MAX_SCHEMAS = 256
const MAX_DEPTH = 20

type State = {
  remaining: number
  active: Set<object>
  excluded: 'readOnly' | 'writeOnly' | undefined
  ignoreRefSiblings: boolean
}
type Replacement = SchemaObject | false

/** Values and properties where the original branches provide enough information to generate together. */
export type ExampleIntersection =
  | { kind: 'value'; value: unknown; values: unknown[] }
  | { kind: 'object'; properties: ReadonlyMap<string, Replacement>; required: ReadonlySet<string> }
  | false

const getType = (schema: SchemaObject): SchemaPrimitiveType | readonly SchemaPrimitiveType[] | undefined =>
  'type' in schema ? schema.type : undefined
const equals = (left: unknown, right: unknown): boolean => left === right || isObjectEqual(left, right)

const enumMatchesSchema = (schema: SchemaObject, value: unknown): boolean => {
  if (!matchesSchemaType(getType(schema), value)) {
    return false
  }
  if (typeof value !== 'string' || (!('minLength' in schema) && !('maxLength' in schema))) {
    return true
  }
  const length = Array.from(value).length
  return (
    (!('minLength' in schema) || length >= (schema.minLength ?? 0)) &&
    (!('maxLength' in schema) || length <= (schema.maxLength ?? Number.POSITIVE_INFINITY))
  )
}

const intersectEnum = (
  schemas: SchemaObject[],
  root: boolean,
): (SchemaObject & { enum: unknown[] }) | false | undefined => {
  const constraints = schemas.flatMap((schema) => [
    ...(Array.isArray(schema.enum) ? [schema.enum] : []),
    ...(schema.const !== undefined ? [[schema.const]] : []),
  ])
  const [first, ...others] = constraints
  if (
    !first ||
    !schemas.every((schema) =>
      Object.keys(schema).every((key) => enumKeywords.has(key) || (key.startsWith('x-') && key !== 'x-variable')),
    )
  ) {
    return undefined
  }
  // Use set membership for primitive enum values, which are common in large API descriptions.
  const candidates = others.map((values) => ({
    exact: new Set(values),
    structured: values.filter((value) => value !== null && typeof value === 'object'),
  }))
  const remaining = first.filter(
    (value) =>
      candidates.every(
        ({ exact, structured }) =>
          exact.has(value) ||
          (value !== null && typeof value === 'object' && structured.some((candidate) => equals(value, candidate))),
      ) && schemas.every((schema) => enumMatchesSchema(schema, value)),
  )
  if (!remaining.length) {
    return false
  }

  const latestFirst = [...schemas].reverse()
  const preferred = root ? [schemas[0]!, ...latestFirst] : latestFirst
  const declared = preferred
    .flatMap((schema) => [schema.examples?.[0], schema.example, schema.default])
    .find((value) => remaining.some((candidate) => equals(value, candidate)))
  return {
    __scalar_: '',
    enum: remaining,
    example: declared === undefined ? remaining[0] : declared,
    xml: latestFirst.find((schema) => schema.xml)?.xml,
  }
}

const collect = (input: unknown, schemas: SchemaObject[], state: State, depth: number): boolean => {
  if (--state.remaining < 0 || depth > MAX_DEPTH) {
    return false
  }
  if (input === true) {
    return true
  }
  if (!input || typeof input !== 'object') {
    return false
  }
  const identity = unpackProxyShallow(input)
  if (state.active.has(identity)) {
    return false
  }
  const schema = resolve.schema(input as MaybeRefSchemaObject)
  if (!schema) {
    return false
  }
  if (state.excluded && schema[state.excluded]) {
    return true
  }

  state.active.add(identity)
  try {
    if ('$ref' in input) {
      // A display view spreads siblings over the target. Validation in 3.1+ applies both.
      const {
        $ref: _ref,
        '$ref-value': target,
        $global: _global,
        $status: _status,
        ...siblings
      } = input as Record<string, unknown>
      const hasSiblings = !state.ignoreRefSiblings && Object.keys(siblings).length > 0
      if (!target || (hasSiblings && !collect(siblings, schemas, state, depth + 1))) {
        return false
      }
      return collect(target, schemas, state, depth + 1)
    }
    schemas.push(schema)
    return schema.allOf?.every((member) => collect(member, schemas, state, depth + 1)) ?? true
  } finally {
    state.active.delete(identity)
  }
}

const getObjectProperties = (
  schemas: SchemaObject[],
): { properties: Map<string, MaybeRefSchemaObject[]>; required: Set<string> } => {
  const required = new Set<string>()
  const properties = new Map<string, MaybeRefSchemaObject[]>()
  for (const schema of schemas) {
    if ('required' in schema) {
      schema.required?.forEach((name) => required.add(name))
    }
    if ('properties' in schema) {
      for (const [name, property] of Object.entries(schema.properties ?? {})) {
        const members = properties.get(name)
        if (members) {
          members.push(property)
        } else {
          properties.set(name, [property])
        }
      }
    }
  }
  return { properties, required }
}

/** Combine repeated fields inside a shared nested object when it has a plain property shape. */
const projectProperty = (inputs: MaybeRefSchemaObject[], state: State, depth: number): Replacement | undefined => {
  const schemas: SchemaObject[] = []
  if (!inputs.every((schema) => collect(schema, schemas, state, depth)) || schemas.length < 2) {
    return undefined
  }
  const enumSchema = intersectEnum(schemas, false)
  if (enumSchema !== undefined) {
    return enumSchema
  }
  // Nested projections need the schema to keep the field. The root merge already has its value.
  const last = schemas.at(-1)!
  const type = getType(last)
  if (
    typeof type === 'string' &&
    type !== 'object' &&
    type !== 'array' &&
    schemas.every(
      (schema) =>
        getType(schema) === type && Object.keys(schema).every((key) => key === 'type' || annotations.has(key)),
    )
  ) {
    return depth > 1 ? last : undefined
  }
  if (
    !schemas.every(
      (schema) =>
        (getType(schema) === undefined || getType(schema) === 'object') &&
        Object.keys(schema).every((key) => objectKeywords.has(key)),
    )
  ) {
    return undefined
  }

  const { properties, required } = getObjectProperties(schemas)
  if (!properties.size || [...required].some((name) => !properties.has(name))) {
    return undefined
  }
  const result = new Map<string, MaybeRefSchemaObject>()
  for (const [name, members] of properties) {
    const child = members.length === 1 ? members[0]! : projectProperty(members, state, depth + 1)
    if (child === undefined) {
      return undefined
    }
    if (child === false) {
      if (required.has(name)) {
        return false
      }
    } else {
      result.set(name, child)
    }
  }
  return { type: 'object', properties: Object.fromEntries(result), required: [...required] }
}

/** Keep unrelated fields and composition choices on the ordinary generation path. */
export const composeExampleAllOf = (
  raw: MaybeRefSchemaObject,
  options: { mode?: 'read' | 'write'; originalOpenapiVersion?: string; openapiVersion?: string } | undefined,
): ExampleIntersection | undefined => {
  const excluded = options?.mode && ({ read: 'writeOnly', write: 'readOnly' } as const)[options.mode]
  const version = options?.originalOpenapiVersion ?? options?.openapiVersion
  const state: State = {
    remaining: MAX_SCHEMAS,
    active: new Set(),
    excluded,
    ignoreRefSiblings: /^(?:2\.0|3\.0)(?:\.|$)/.test(version ?? ''),
  }
  const schemas: SchemaObject[] = []
  if (!collect(raw, schemas, state, 0) || schemas.length < 2) {
    return undefined
  }
  const enumSchema = intersectEnum(schemas, true)
  if (enumSchema !== undefined) {
    return enumSchema === false ? false : { kind: 'value', value: enumSchema.example, values: enumSchema.enum }
  }
  const { properties, required } = getObjectProperties(schemas)
  const replacements = new Map<string, Replacement>()
  for (const [name, members] of properties) {
    if (members.length > 1) {
      const child = projectProperty(members, state, 1)
      if (child !== undefined) {
        replacements.set(name, child)
      }
    }
  }
  return replacements.size ? { kind: 'object', properties: replacements, required } : undefined
}
