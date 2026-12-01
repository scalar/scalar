import { isObjectEqual } from '@scalar/helpers/object/is-object-equal'

import { getResolvedRef } from '@/helpers/get-resolved-ref'
import { unpackProxyShallow } from '@/helpers/unpack-proxy'
import { resolve } from '@/resolve'
import type { MaybeRefSchemaObject, SchemaObject } from '@/schemas/v3.2/strict/schema'

const annotations = new Set([
  '__scalar_',
  '$ref',
  '$comment',
  'description',
  'title',
  'deprecated',
  'readOnly',
  'writeOnly',
])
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
  'xml',
])

// Composition is a second walk over the schema. Bound it independently of the example walk so
// a reused or recursive schema graph cannot exhaust the stack or expand exponentially here.
const MAX_SCHEMAS = 256
const MAX_DEPTH = 20

type Projection = SchemaObject | false | undefined

type State = {
  remaining: number
  active: Set<unknown>
}

const matches = (left: unknown, right: unknown): boolean => left === right || isObjectEqual(left, right)

const matchesType = (type: unknown, value: unknown): boolean => {
  if (type === undefined) {
    return true
  }
  if (Array.isArray(type)) {
    return type.some((entry) => matchesType(entry, value))
  }
  if (type === 'integer') {
    return Number.isInteger(value)
  }
  const valueType = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value
  return type === valueType
}

const getType = (schema: SchemaObject): unknown => ('type' in schema ? schema.type : undefined)

const projectEnum = (schemas: SchemaObject[]): Projection => {
  const constraints = schemas.flatMap((schema) => [
    ...(Array.isArray(schema.enum) ? [schema.enum] : []),
    ...(schema.const !== undefined ? [[schema.const]] : []),
  ])
  const first = constraints[0]
  if (
    !first ||
    constraints.length < 2 ||
    !schemas.every((schema) => Object.keys(schema).every((key) => enumKeywords.has(key)))
  ) {
    return undefined
  }
  const additionalConstraints = constraints.slice(1)
  const remaining = first.filter(
    (value) =>
      additionalConstraints.every((values) => values.some((candidate) => matches(value, candidate))) &&
      schemas.every((schema) => matchesType(getType(schema), value)),
  )
  if (remaining.length === 0) {
    return false
  }
  // Retain a declared value only when it satisfies every member. A default is an annotation and
  // can be outside the intersection even when it is valid for the member where it is declared.
  const latestFirst = [...schemas].reverse()
  const declared = latestFirst
    .flatMap((schema) => [schema.examples?.[0], schema.example, schema.default])
    .find((value) => remaining.some((candidate) => matches(value, candidate)))
  return {
    __scalar_: '',
    enum: remaining,
    ...(declared !== undefined ? { example: declared } : {}),
    readOnly: schemas.some((schema) => schema.readOnly),
    writeOnly: schemas.some((schema) => schema.writeOnly),
    xml: latestFirst.find((schema) => schema.xml)?.xml,
  }
}

const projectObject = (schemas: SchemaObject[], root: boolean, state: State, depth: number): Projection => {
  const rootSchema = schemas[0]!
  if (
    !schemas.every(
      (schema, index) =>
        Object.keys(schema).every((key) => objectKeywords.has(key) || (index === 0 && root && key === 'xml')) &&
        (getType(schema) === undefined || getType(schema) === 'object'),
    )
  ) {
    return undefined
  }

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

  if (!properties.size || (root && ![...properties.values()].some((members) => members.length > 1))) {
    return undefined
  }

  const result = new Map<string, MaybeRefSchemaObject>()
  for (const [name, members] of properties) {
    if (members.length === 1) {
      result.set(name, members[0]!)
      continue
    }
    const child = project(members, false, state, depth + 1)
    if (child === undefined) {
      return undefined
    }
    if (child === false) {
      if (required.has(name)) {
        return false
      }
      continue
    }
    result.set(name, child)
  }

  return {
    type: 'object',
    properties: Object.fromEntries(result),
    required: [...required],
    readOnly: schemas.some((schema) => schema.readOnly),
    writeOnly: schemas.some((schema) => schema.writeOnly),
    xml: rootSchema.xml,
  }
}

const project = (inputs: MaybeRefSchemaObject[], root: boolean, state: State, depth: number): Projection => {
  if (depth > MAX_DEPTH) {
    return undefined
  }

  const schemas: SchemaObject[] = []
  const collect = (input: MaybeRefSchemaObject, level: number): boolean => {
    if (--state.remaining < 0 || level > MAX_DEPTH) {
      return false
    }
    const target = getResolvedRef(input, (ref) => ref['$ref-value'])
    if (!target || typeof target !== 'object') {
      return false
    }
    const identity = unpackProxyShallow(target)
    if (state.active.has(identity)) {
      return false
    }
    const schema = resolve.schema(input)
    if (!schema) {
      return false
    }
    schemas.push(schema)
    state.active.add(identity)
    try {
      return schema.allOf?.every((member) => collect(member, level + 1)) ?? true
    } finally {
      state.active.delete(identity)
    }
  }

  if (!inputs.every((schema) => collect(schema, depth)) || schemas.length < 2) {
    return undefined
  }

  return projectEnum(schemas) ?? projectObject(schemas, root, state, depth)
}

/** Combine supported intersections before choosing values. Undefined leaves other compositions to the normal generator. */
export const composeExampleAllOf = (schema: SchemaObject): Projection =>
  schema.allOf?.length ? project([schema], true, { remaining: MAX_SCHEMAS, active: new Set() }, 0) : undefined
