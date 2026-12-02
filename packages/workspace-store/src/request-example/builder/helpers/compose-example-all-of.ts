import type { MaybeRefSchemaObject, SchemaObject } from '@/schemas/v3.2/strict/schema'

import { type AllOfCollectionOptions, type AllOfCollector, createAllOfCollector } from './collect-example-all-of'
import { type SchemaPrimitiveType, getSchemaValueMatcher, isSchemaValueEqual } from './schema-value-type'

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

type Replacement = SchemaObject | false

/** Values and properties where the original branches provide enough information to generate together. */
export type ExampleIntersection =
  | { kind: 'value'; value: unknown; values: unknown[] }
  | { kind: 'object'; properties: ReadonlyMap<string, Replacement>; required: ReadonlySet<string> }
  | false

const getType = (schema: SchemaObject): SchemaPrimitiveType | readonly SchemaPrimitiveType[] | undefined =>
  'type' in schema ? schema.type : undefined
const intersectEnum = (
  schemas: SchemaObject[],
  root: boolean,
): (SchemaObject & { enum: unknown[] }) | false | undefined => {
  const first = schemas.find((schema) => Array.isArray(schema.enum) || schema.const !== undefined)
  if (
    !first ||
    !schemas.every((schema) =>
      Object.keys(schema).every((key) => enumKeywords.has(key) || (key.startsWith('x-') && key !== 'x-variable')),
    )
  ) {
    return undefined
  }

  const matchers = schemas.map((schema) => getSchemaValueMatcher(schema, ['allOf']))
  if (!matchers.every((match) => match !== undefined)) {
    return undefined
  }
  const candidates = Array.isArray(first.enum) ? first.enum : [first.const]
  const remaining = candidates.filter((value) => matchers.every((match) => match(value)))
  if (!remaining.length) {
    return false
  }

  const latestFirst = [...schemas].reverse()
  const preferred = root ? [schemas[0]!, ...latestFirst] : latestFirst
  const declared = preferred
    .flatMap((schema) => [schema.examples?.[0], schema.example, schema.default])
    .find((value) => remaining.some((candidate) => isSchemaValueEqual(value, candidate)))
  return {
    __scalar_: '',
    enum: remaining,
    example: declared === undefined ? remaining[0] : declared,
    xml: latestFirst.find((schema) => schema.xml)?.xml,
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
const projectProperty = (
  inputs: MaybeRefSchemaObject[],
  collect: AllOfCollector,
  depth: number,
): Replacement | undefined => {
  const schemas: SchemaObject[] = []
  if (!inputs.every((schema) => collect(schema, schemas, depth)) || schemas.length < 2) {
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
    const child = members.length === 1 ? members[0]! : projectProperty(members, collect, depth + 1)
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
  options: AllOfCollectionOptions | undefined,
): ExampleIntersection | undefined => {
  const collect = createAllOfCollector(options)
  const schemas: SchemaObject[] = []
  if (!collect(raw, schemas) || schemas.length < 2) {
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
      const child = projectProperty(members, collect, 1)
      if (child !== undefined) {
        replacements.set(name, child)
      }
    }
  }
  return replacements.size ? { kind: 'object', properties: replacements, required } : undefined
}
