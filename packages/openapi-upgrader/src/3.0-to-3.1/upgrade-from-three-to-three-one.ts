import { escapeJsonPointer } from '@scalar/helpers/json/escape-json-pointer'
import { parseJsonPointerSegments } from '@scalar/helpers/json/parse-json-pointer-segments'
import { isObject, isObjectLike } from '@scalar/helpers/object/is-object'
import { isSchemaPath } from '@scalar/helpers/openapi/is-schema-path'
import type { OpenAPIV3_1 } from '@scalar/openapi-types'
import type { UnknownObject } from '@scalar/types/utils'

import { isInsideDataValue, isInsideExtension, isNamedSchemaMap } from '@/helpers/is-inside-data-value'
import { traverse } from '@/helpers/traverse'

import { type UpgradePosition, enterPosition, rootPosition } from './upgrade-position'

// Keywords that only describe a schema. An arm made of these and `nullable` constrains nothing else.
const ANNOTATION_KEYWORDS = new Set([
  'title',
  'description',
  'deprecated',
  'default',
  'example',
  'examples',
  'externalDocs',
  'readOnly',
  'writeOnly',
])

/** Keep schema keywords separate from author-chosen names. */
const isSchemaObjectPath = (path: string[] | undefined): boolean =>
  !!path && isSchemaPath(path) && !isNamedSchemaMap(path) && !isInsideExtension(path)

type BundleContext = {
  preserved: ReadonlySet<string>
  fragments: ReadonlyMap<string, readonly string[]>
}

/** Interpret referenced fragments at their consuming location and leave unrecognized extension data opaque. */
const getResourcePath = (path: string[] | undefined, bundle: BundleContext): string[] | undefined => {
  if (path?.[0] !== 'x-ext') {
    return path
  }
  for (let length = path.length; length >= 1; length--) {
    const context = bundle.fragments.get(JSON.stringify(path.slice(0, length)))
    if (context) {
      return [...context, ...path.slice(length)]
    }
  }
  return undefined
}

/** Decode the URI fragment before parsing pointer tokens, without decoding literal percent signs twice. */
const parseLocalReference = (ref: string): string[] | undefined => {
  if (!ref.startsWith('#')) {
    return undefined
  }
  try {
    const pointer = decodeURIComponent(ref.slice(1))
    return pointer.startsWith('/') ? parseJsonPointerSegments(pointer.replaceAll('%', '%25')) : undefined
  } catch {
    // Invalid URI escapes must not make an otherwise unrelated migration fail.
    return undefined
  }
}

/** Establish fragment contexts from real references, never from an extension's field names. */
const getBundleContext = (content: UnknownObject): BundleContext => {
  const preserved = new Set<string>()
  const resources = content['x-ext']
  if (isObject(resources)) {
    for (const [key, resource] of Object.entries(resources)) {
      if (!isObject(resource)) {
        continue
      }
      if (
        (typeof resource.openapi === 'string' && !resource.openapi.startsWith('3.0')) ||
        typeof resource.swagger === 'string' ||
        typeof resource.$schema === 'string'
      ) {
        preserved.add(key)
      }
    }
  }
  const fragments = new Map<string, readonly string[]>()
  const bundle: BundleContext = { preserved, fragments }
  const references: { path: string[]; target: string[] }[] = []
  traverse(content, (node, path = []) => {
    if (path[0] === 'x-ext' && preserved.has(path[1] ?? '')) {
      return node
    }
    const target = typeof node.$ref === 'string' ? parseLocalReference(node.$ref) : undefined
    if (target?.[0] === 'x-ext') {
      references.push({ path, target })
    }
    return node
  })

  // A referenced fragment can itself contain references to more fragments.
  while (references.length > 0) {
    const pending = references.splice(0)
    for (const reference of pending) {
      const path = getResourcePath(reference.path, bundle)
      if (path && !isInsideDataValue(path, '3.0') && !isInsideExtension(path)) {
        const key = JSON.stringify(reference.target)
        if (!fragments.has(key)) {
          fragments.set(key, isSchemaObjectPath(path) ? ['schema'] : path)
        }
      } else {
        references.push(reference)
      }
    }
    if (references.length === pending.length) {
      break
    }
  }
  return bundle
}

/** Determine if the node at `position` is one arm of a schema's `oneOf` or `anyOf`. */
function isUnionArm(position: UpgradePosition): boolean {
  if (position.depth < 2) {
    return false
  }

  const keyword = position.parent!.path.segment
  if (keyword !== 'oneOf' && keyword !== 'anyOf') {
    return false
  }

  const index = position.path.segment
  if (index === undefined || !/^\d+$/.test(index)) {
    return false
  }

  const owner = position.parent!.parent!
  return owner.path.schemaState.schema && !owner.path.namedSchemaMap && !owner.extension
}

/** Determine if `position` points at the schema of a media type (`content/<media>/schema`). */
function isMediaTypeSchema(position: UpgradePosition): boolean {
  return (
    position.depth >= 3 && position.path.segment === 'schema' && position.parent!.parent!.path.segment === 'content'
  )
}

/**
 * Determine if a schema carries `nullable: true` and nothing else but annotations and extensions.
 */
function isNullableOnly(schema: UnknownObject): boolean {
  return Object.keys(schema).every((key) => key === 'nullable' || ANNOTATION_KEYWORDS.has(key) || key.startsWith('x-'))
}

type NullableComposition = { base: unknown; keywords: string[]; unwrapAllOf: boolean }

/** Plan nullable composition wrapping consistently for migrations and reference locations. */
export const getNullableComposition = (schema: UnknownObject): NullableComposition | undefined => {
  if (schema.nullable !== true || schema.type !== undefined || typeof schema.$ref === 'string') {
    return undefined
  }
  const keywords = ['allOf', 'anyOf', 'oneOf'].filter((keyword) => Array.isArray(schema[keyword]))
  if (keywords.length === 0) {
    return undefined
  }
  const { allOf, anyOf, oneOf } = schema
  const composition = {
    ...(allOf === undefined ? {} : { allOf }),
    ...(anyOf === undefined ? {} : { anyOf }),
    ...(oneOf === undefined ? {} : { oneOf }),
  }
  const unwrapAllOf = Object.keys(composition).length === 1 && Array.isArray(allOf) && allOf.length === 1
  return { base: unwrapAllOf && Array.isArray(allOf) ? allOf[0] : composition, keywords, unwrapAllOf }
}

/** Keep local references pointing at the same subschema when composition members move. */
const relocateReference = (ref: string, compositions: ReadonlyMap<string, NullableComposition>): string => {
  const segments = parseLocalReference(ref)
  if (!segments) {
    return ref
  }
  const output: string[] = []
  for (let index = 0; index < segments.length; index++) {
    const keyword = segments[index]!
    const composition = compositions.get(JSON.stringify(segments.slice(0, index)))
    if (composition?.keywords.includes(keyword)) {
      output.push('anyOf', '0')
      if (keyword === 'allOf' && composition.unwrapAllOf && segments[index + 1] === '0') {
        index++
      } else {
        output.push(keyword)
      }
    } else {
      output.push(keyword)
    }
  }
  return output.every((segment, index) => segment === segments[index]) && output.length === segments.length
    ? ref
    : `#/${output.map((segment) => encodeURIComponent(escapeJsonPointer(segment))).join('/')}`
}

/** Apply one migration step to a node at its semantic OpenAPI location. */
const applyChanges = (schema: UnknownObject, position: UpgradePosition): UnknownObject => {
  // Data values and extension payloads are opaque, even when their keys look like schema keywords.
  if (position.dataValue || position.extension) {
    return schema
  }

  const schemaPath = position.path.schemaState.schema
  const namedSchemaMap = position.path.namedSchemaMap
  const namedOpenApiMap = position.path.nameLevels > 0

  // Only schema keywords migrate: a property named `nullable` or an extension payload is data.
  if (schemaPath && !namedSchemaMap) {
    const composition = getNullableComposition(schema)
    if (schema.type !== undefined && schema.nullable === true) {
      schema.type = [schema.type, 'null']
    } else if (schema.nullable === true) {
      // Preserve the legacy nullable-reference spelling used by OpenAPI 3.0 exporters.
      if (typeof schema.$ref === 'string') {
        schema.anyOf = [{ $ref: schema.$ref }, { type: 'null' }]
        delete schema.$ref
      } else if (composition) {
        // Keep sibling constraints and annotations outside the union, as for nullable references.
        schema.anyOf = [composition.base, { type: 'null' }]
        delete schema.allOf
        delete schema.oneOf
      } else if (isUnionArm(position) && isNullableOnly(schema)) {
        // Some exporters use a nullable-only alternative to mean "or null".
        schema.type = 'null'
      }
    }

    // `nullable: false` and an untyped nullable without a union add no constraints in 3.1.
    delete schema.nullable
  }

  // 2. Handle exclusiveMinimum and exclusiveMaximum
  if (schema.exclusiveMinimum === true && schema.minimum !== undefined) {
    schema.exclusiveMinimum = schema.minimum
    delete schema.minimum
  } else if (typeof schema.exclusiveMinimum === 'boolean') {
    delete schema.exclusiveMinimum
  }

  if (schema.exclusiveMaximum === true && schema.maximum !== undefined) {
    schema.exclusiveMaximum = schema.maximum
    delete schema.maximum
  } else if (typeof schema.exclusiveMaximum === 'boolean') {
    delete schema.exclusiveMaximum
  }

  // 3. Handle examples
  // Skip conversion if we're already inside an examples map to avoid double nesting.
  // A key called 'example' inside a map of named objects (a property, a component name, an
  // examples map entry) is a member name, not the schema keyword.
  if (schema.example !== undefined && !position.examplesMap && !namedSchemaMap && !namedOpenApiMap) {
    if (schemaPath) {
      schema.examples = [schema.example]
    } else {
      schema.examples = {
        default: {
          value: schema.example,
        },
      }
    }

    delete schema.example
  }

  // 4. Handle older formats
  const { format: _, ...rest } = schema

  if (schema.type === 'string' || (Array.isArray(schema.type) && schema.type.includes('string'))) {
    if (schema.format === 'binary') {
      // Raw binary is outside JSON Schema's types, including nullable type unions.
      const { type: _type, ...binarySchema } = rest
      const hasMediaType = isMediaTypeSchema(position)

      // A whole-body schema already has its media type. Reusable schemas and multipart
      // properties need a fallback, while explicit Encoding Objects remain authoritative.
      return hasMediaType ? binarySchema : { contentMediaType: 'application/octet-stream', ...binarySchema }
    }

    if (schema.format === 'base64' || schema.format === 'byte') {
      // The surrounding media type describes the container, not necessarily the
      // encoded bytes. Preserve an explicit contentMediaType without guessing one.
      return {
        ...rest,
        contentEncoding: 'base64',
      }
    }
  }

  // 5. Handle x-webhooks
  // `x-webhooks` is a document-root extension, so only rename it there. Anywhere else (a schema
  // property, an example) a key named `x-webhooks` is unrelated and must be left alone.
  if (schema['x-webhooks'] !== undefined && position.depth === 0) {
    schema.webhooks = schema['x-webhooks']
    delete schema['x-webhooks']
  }

  return schema
}

/** Apply one migration step to a node at its semantic OpenAPI location. */
export const applyChangesToDocument = (schema: UnknownObject, path?: string[]) => {
  let position = rootPosition

  for (const segment of path ?? []) {
    position = enterPosition(position, segment)
  }

  return applyChanges(schema, position)
}

/**
 * Upgrade documents that carry no bundled resources below `x-ext`.
 *
 * Without `x-ext` every path predicate depends only on the path itself, so one walk can carry
 * the answers from parent to child. References into relocated nullable unions are rewritten
 * after the walk, once every composition is known.
 */
const upgradeDocument = (content: UnknownObject): UnknownObject => {
  const compositions = new Map<string, NullableComposition>()
  const refHolders: UnknownObject[] = []
  const segments: string[] = []

  const visit = (node: UnknownObject, position: UpgradePosition): UnknownObject => {
    // Define input keys as own properties before assignment, including literal __proto__ mapping keys.
    const result: UnknownObject = { ...node }

    for (const key of Object.keys(node)) {
      const value = node[key]

      if (Array.isArray(value)) {
        const items = new Array<unknown>(value.length)
        let childPosition: UpgradePosition | undefined

        for (let index = 0; index < value.length; index++) {
          const item = value[index]

          if (typeof item === 'object' && item !== null && !Array.isArray(item)) {
            childPosition ??= enterPosition(position, key)
            segments.push(key, String(index))
            items[index] = visit(item as UnknownObject, enterPosition(childPosition, String(index)))
            segments.pop()
            segments.pop()
          } else {
            items[index] = item
          }
        }

        result[key] = items
        continue
      }

      if (isObjectLike(value)) {
        segments.push(key)
        result[key] = visit(value as UnknownObject, enterPosition(position, key))
        segments.pop()
        continue
      }

      result[key] = value
    }

    if (
      !position.dataValue &&
      position.path.schemaState.schema &&
      !position.path.namedSchemaMap &&
      !position.extension &&
      result.nullable === true
    ) {
      const composition = getNullableComposition(result)
      if (composition) {
        compositions.set(JSON.stringify(segments), composition)
      }
    }

    const relocatesRef = typeof result.$ref === 'string' && !position.dataValue && !position.extension
    const converted = applyChanges(result, position)

    if (relocatesRef) {
      if (typeof converted.$ref === 'string') {
        refHolders.push(converted)
      } else {
        // A nullable reference moves into `anyOf[0]`; keep track of it there.
        const first = Array.isArray(converted.anyOf) ? converted.anyOf[0] : undefined
        if (isObject(first) && typeof first.$ref === 'string') {
          refHolders.push(first)
        }
      }
    }

    return converted
  }

  const upgraded = visit(content, rootPosition)

  if (compositions.size > 0) {
    for (const holder of refHolders) {
      holder.$ref = relocateReference(holder.$ref as string, compositions)
    }
  }

  return upgraded
}

/** Upgrade documents that bundle external resources below `x-ext`. */
const upgradeBundledDocument = (content: UnknownObject): UnknownObject => {
  const bundle = getBundleContext(content)
  const isPreservedResource = (path: string[] | undefined): boolean =>
    path?.[0] === 'x-ext' && bundle.preserved.has(path[1] ?? '')
  const compositions = new Map<string, NullableComposition>()
  // Record moves in the original tree before applying them, including nested compositions.
  traverse(content, (node, path = []) => {
    const schemaPath = getResourcePath(path, bundle)
    const composition = getNullableComposition(node)
    if (
      !isPreservedResource(path) &&
      composition &&
      isSchemaObjectPath(schemaPath) &&
      !isInsideDataValue(schemaPath, '3.0')
    ) {
      compositions.set(JSON.stringify(path), composition)
    }
    return node
  })
  return traverse(content, (node, path) => {
    const schemaPath = getResourcePath(path, bundle)
    if (isPreservedResource(path) || !schemaPath) {
      return node
    }
    if (typeof node.$ref === 'string' && !isInsideDataValue(schemaPath, '3.0') && !isInsideExtension(schemaPath)) {
      node.$ref = relocateReference(node.$ref, compositions)
    }
    return applyChangesToDocument(node, schemaPath)
  })
}

/**
 * Upgrade from OpenAPI 3.0.x to 3.1.1
 *
 * https://www.openapis.org/blog/2021/02/16/migrating-from-openapi-3-0-to-3-1-0
 */
export function upgradeFromThreeToThreeOne(originalContent: UnknownObject) {
  let content = originalContent

  // Version check - early return if not 3.0.x
  if (content === null || typeof content.openapi !== 'string' || !content.openapi.startsWith('3.0')) {
    return content
  }

  content.openapi = '3.1.1'

  content = content['x-ext'] === undefined ? upgradeDocument(content) : upgradeBundledDocument(content)

  return content as OpenAPIV3_1.Document
}
