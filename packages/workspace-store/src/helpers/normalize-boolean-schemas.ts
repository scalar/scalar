import { parseJsonPointerSegments } from '@scalar/helpers/json/parse-json-pointer-segments'
import { isObject } from '@scalar/helpers/object/is-object'
import { isSchemaPath } from '@scalar/helpers/openapi/is-schema-path'
import { DYNAMIC_REF_VALUE } from '@scalar/json-magic/magic-proxy'

import type { SchemaObject, SchemaReferenceType } from '@/schemas/v3.2/strict/openapi-document'

const schemaMaps = new Set(['properties', 'patternProperties', '$defs', 'definitions', 'dependentSchemas'])
const schemaArrays = new Set(['allOf', 'anyOf', 'oneOf', 'prefixItems'])
const childSchemas = new Set(['items', 'not', 'if', 'then', 'else', 'contains', 'propertyNames', 'contentSchema'])
const openApiMaps = new Set([
  'paths',
  'webhooks',
  'responses',
  'content',
  'headers',
  'examples',
  'links',
  'encoding',
  'variables',
  'parameters',
  'requestBodies',
  'securitySchemes',
  'pathItems',
  'mediaTypes',
  'additionalOperations',
  'callbacks',
  'x-ext',
])
const opaqueValues = new Set(['example', 'examples', 'default', 'enum', 'const', 'value', 'dataValue'])

type Node = {
  source: object
  parent?: { node: Node; key: PropertyKey }
  otherParents?: Map<Node, Set<PropertyKey>>
  replacements?: Map<PropertyKey, unknown>
  copy?: object
}

type Task = { node: Node; kind: 'schema' } | { node: Node; kind: 'document'; path: string[]; mapDepth: number }

const asObjectSchema = (value: boolean): SchemaObject =>
  (value ? { __scalar_: '' } : { __scalar_: '', not: { __scalar_: '' } }) as SchemaObject

const normalize = <T extends object>(document: T, linked: boolean, limit = Number.POSITIVE_INFINITY): T | undefined => {
  let remaining = limit
  const nodes = new WeakMap<object, Node>()
  const changed = new Set<Node>()
  const schemas = new WeakSet<object>()
  const documents = new WeakSet<object>()
  const tasks: Task[] = []
  const getNode = (source: object): Node => {
    const existing = nodes.get(source)
    if (existing) {
      return existing
    }
    const node: Node = { source }
    nodes.set(source, node)
    return node
  }
  const root = getNode(document)
  const link = (parent: Node, key: PropertyKey, child: object): Node => {
    const node = getNode(child)
    if (!node.parent) {
      node.parent = { node: parent, key }
    } else if (node.parent.node !== parent || node.parent.key !== key) {
      const parents = (node.otherParents ??= new Map())
      const keys = parents.get(parent) ?? new Set<PropertyKey>()
      keys.add(key)
      parents.set(parent, keys)
    }
    return node
  }
  const schema = (parent: Node, key: PropertyKey, value: unknown): void => {
    if (remaining-- <= 0) {
      return
    }
    if (typeof value === 'boolean') {
      ;(parent.replacements ??= new Map()).set(key, asObjectSchema(value))
      changed.add(parent)
    } else if (isObject(value)) {
      tasks.push({ node: link(parent, key, value), kind: 'schema' })
    }
  }
  const reference = (pointer: string): void => {
    const segments = parseJsonPointerSegments(pointer)
    let parent = root
    for (const [index, key] of segments.entries()) {
      // A local reference cannot reach inherited properties or prototype setters.
      if (!Object.hasOwn(parent.source, key)) {
        return
      }
      const value: unknown = Reflect.get(parent.source, key)
      if (index === segments.length - 1) {
        schema(parent, key, value)
      } else if (value !== null && typeof value === 'object') {
        parent = link(parent, key, value)
      } else {
        return
      }
    }
  }

  tasks.push(linked ? { node: root, kind: 'schema' } : { node: root, kind: 'document', path: [], mapDepth: 0 })
  while (tasks.length > 0) {
    const task = tasks.pop()
    if (!task) {
      break
    }
    const { node } = task
    const visited = task.kind === 'schema' ? schemas : documents
    if (visited.has(node.source)) {
      continue
    }
    visited.add(node.source)
    if (task.kind === 'schema') {
      const value = node.source as Record<string, unknown>
      if (!linked && typeof value.$ref === 'string' && value.$ref.startsWith('#/')) {
        reference(value.$ref.slice(1))
      }
      // Prepared descriptions keep reference targets out of the enumerable schema fields.
      if (
        Object.hasOwn(value, '$ref-value') &&
        ('$ref' in value || Object.prototype.propertyIsEnumerable.call(value, '$ref-value'))
      ) {
        schema(node, '$ref-value', value['$ref-value'])
      }
      if (Object.hasOwn(value, DYNAMIC_REF_VALUE)) {
        schema(node, DYNAMIC_REF_VALUE, Reflect.get(value, DYNAMIC_REF_VALUE))
      }
      for (const [key, child] of Object.entries(value)) {
        if (remaining < 0) {
          return undefined
        }
        if ((schemaMaps.has(key) && isObject(child)) || (schemaArrays.has(key) && Array.isArray(child))) {
          if (Array.isArray(child) && child.length > remaining) {
            return undefined
          }
          const container = link(node, key, child)
          for (const [name, nested] of Object.entries(child)) {
            schema(container, name, nested)
            if (remaining < 0) {
              return undefined
            }
          }
        } else if (childSchemas.has(key)) {
          schema(node, key, child)
        } else if (
          ['additionalProperties', 'unevaluatedProperties', 'unevaluatedItems'].includes(key) &&
          isObject(child)
        ) {
          schema(node, key, child)
        }
      }
      continue
    }
    const { path } = task
    for (const [key, child] of Object.entries(node.source)) {
      const childPath = [...path, key]
      const isMapEntry = task.mapDepth > 0
      if (key === 'schemas' && path.at(-1) === 'components' && isObject(child)) {
        const container = link(node, key, child)
        for (const [name, nested] of Object.entries(child)) {
          schema(container, name, nested)
        }
      } else if ((key === 'schema' || key === 'itemSchema') && !isMapEntry && isSchemaPath(childPath)) {
        schema(node, key, child)
      } else if (isMapEntry || (!opaqueValues.has(key) && (!key.startsWith('x-') || key === 'x-ext'))) {
        // Vendor extensions are opaque. x-ext additionally contains bundled documents
        // and schema targets whose context can be supplied by a local reference.
        if (child !== null && typeof child === 'object') {
          let mapDepth = task.mapDepth - 1
          if (!isMapEntry) {
            const mapLevels = openApiMaps.has(key) ? 1 : 0
            mapDepth = key === 'callbacks' ? 2 : mapLevels
          }
          tasks.push({
            node: link(node, key, child),
            kind: 'document',
            path: childPath,
            mapDepth,
          })
        }
      }
    }
  }

  if (remaining < 0) {
    return undefined
  }

  const forEachParent = (node: Node, callback: (parent: { node: Node; key: PropertyKey }) => void): void => {
    if (node.parent) {
      callback(node.parent)
    }
    for (const [parent, keys] of node.otherParents ?? []) {
      for (const key of keys) {
        callback({ node: parent, key })
      }
    }
  }
  // Set iteration also visits newly added ancestors, including shared/cyclic parents.
  for (const node of changed) {
    forEachParent(node, (parent) => changed.add(parent.node))
  }
  for (const node of changed) {
    node.copy = Array.isArray(node.source) ? new Array(node.source.length) : {}
  }
  for (const node of changed) {
    forEachParent(node, (parent) => (parent.node.replacements ??= new Map()).set(parent.key, node.copy))
  }
  for (const node of changed) {
    for (const key of Reflect.ownKeys(node.source)) {
      if (key === 'length' && Array.isArray(node.source)) {
        continue
      }
      const value: unknown = Reflect.get(node.source, key)
      // Define an own data property so authored keys such as __proto__ remain data.
      Object.defineProperty(node.copy, key, {
        value: node.replacements?.has(key) ? node.replacements.get(key) : value,
        enumerable: Object.prototype.propertyIsEnumerable.call(node.source, key),
        writable: true,
        configurable: true,
      })
    }
  }
  return (root.copy ?? document) as T
}

/**
 * Normalize boolean schemas without mutating caller-owned data.
 * Only changed schema containers and their ancestors are copied. Unchanged bundled
 * documents and opaque example/extension payloads retain their identity. Iterative
 * discovery and copy propagation preserve cycles without recursive cloning.
 * The marker represents an untyped schema; false is its negation. additionalProperties
 * already accepts booleans and therefore retains its authored representation.
 */
export const normalizeBooleanSchemas = <T extends Record<string, unknown>>(document: T): T =>
  normalize(document, false) ?? document

/**
 * Normalize a linked schema graph, retaining reference sites and leaving literal data intact.
 * An exhausted traversal returns undefined so callers can skip example generation.
 */
export const normalizeLinkedBooleanSchema = (
  schema: SchemaReferenceType<SchemaObject> | boolean | undefined,
  limit: number,
): SchemaReferenceType<SchemaObject> | undefined =>
  typeof schema === 'boolean' ? asObjectSchema(schema) : schema && normalize(schema, true, limit)
