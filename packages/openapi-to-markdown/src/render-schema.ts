import { isObject, isObjectLike } from '@scalar/helpers/object/is-object'
import {
  type EnumDisplay,
  type EnumEntry,
  getEnumEntries,
  readEnum,
} from '@scalar/workspace-store/helpers/get-enum-entries'
import {
  followReferenceChain,
  getResolvedRef,
  mergeSiblingReferences,
} from '@scalar/workspace-store/helpers/get-resolved-ref'
import type { MaybeRefSchemaObject, SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/schema'
import type { List, ListItem, PhrasingContent, RootContent } from 'mdast'

import { createReferenceEnumResolver, enumAnnotationKeys, mergeEnumAnnotations } from './enum-annotations'
import {
  describe,
  emphasis,
  inlineCode,
  item,
  link,
  list,
  paragraph,
  safeUrl,
  strong,
  text,
  withBadges,
} from './markdown-nodes'
import {
  createPatternPropertyScopeResolver,
  type resolvePatternPropertyScopes,
} from './resolve-pattern-property-scopes'
import type { SchemaReferenceOptions } from './select-document'

/** Boolean schemas must survive rendering without being coerced into empty objects. */
type MarkdownSchema = MaybeRefSchemaObject | boolean

/** A normalized schema with sorted properties and annotations used throughout Markdown rendering. */
export type SchemaView = EnumDisplay & {
  schema: SchemaObject | boolean
  title?: string
  description?: string
  type?: string | string[]
  format?: string
  contentMediaType?: string
  contentEncoding?: string
  const?: unknown
  default?: unknown
  readOnly?: boolean
  writeOnly?: boolean
  deprecated?: boolean
  allOf?: MarkdownSchema[]
  anyOf?: MarkdownSchema[]
  oneOf?: MarkdownSchema[]
  not?: MarkdownSchema
  properties: [string, MarkdownSchema][]
  required: ReadonlySet<string>
  items?: MarkdownSchema
  prefixItems?: MarkdownSchema[]
  contains?: MarkdownSchema
  minContains?: number
  maxContains?: number
  minItems?: number
  maxItems?: number
  uniqueItems?: boolean
  minimum?: number
  maximum?: number
  exclusiveMinimum?: number
  exclusiveMaximum?: number
  multipleOf?: number
  minLength?: number
  maxLength?: number
  pattern?: string
  minProperties?: number
  maxProperties?: number
  additionalProperties?: MarkdownSchema
  propertyNames?: MarkdownSchema
  patternProperties: [string, MarkdownSchema][]
  'x-additionalPropertiesName'?: string
  'x-badges'?: SchemaObject['x-badges']
  discriminator?: { propertyName: string; mapping?: Record<string, string> }
  /** Set for references to a structured schema that is rendered once per document and referred to afterwards. */
  name?: string
  /**
   * The schema that carries the structure when this one only annotates it: a single-branch `allOf`,
   * or a union of one schema and `null`. Annotations here are merged over the core schema's.
   */
  core?: MarkdownSchema
  /** Whether a union with `null` wrapped the core schema. */
  nullable?: boolean
  /** Properties that become required when another property is present. */
  dependentRequired?: Record<string, string[]>
}

type MultipartContext =
  { encodedParts: ReadonlySet<string>; part?: never } | { encodedParts?: never; part: 'property' | 'item' }

type RenderOptions = {
  /** The parts with an explicit Content-Type, or the current schema's position within one of them. */
  multipart?: MultipartContext
  hideDescription?: boolean
  hideDetails?: boolean
  /** Replace the enum display, or omit it when the caller already printed the values. */
  enumOverride?: EnumDisplay | false
  property?: boolean
  /** Print the type even when properties or items imply it, for example as the first line of a union branch. */
  showType?: boolean
  /** Record this root under the given name, for example in its own model section, even if it is not a reference. */
  name?: string
}

type SchemaSummary = { line: PhrasingContent[]; description?: string; enumList?: List }

/**
 * Schema normalization is cached separately from ancestry-dependent expansion.
 *
 * A renderer also tracks which shared schemas one output document already shows, so each one is
 * expanded once and referred to afterwards. Use `forDocument` for every document: renders can
 * run concurrently, and each needs its own record.
 */
export type SchemaRenderer = {
  linked: boolean
  view: (schema: MarkdownSchema) => SchemaView
  render: (
    schema: MarkdownSchema,
    depth?: number,
    ancestors?: readonly unknown[],
    options?: RenderOptions,
  ) => RootContent[]
  /** Restore the node budget, for example for each operation or model section. */
  beginSection: () => void
  /**
   * The schema to generate a model page's example from. In linked mode, nested references that the
   * page links become empty stubs, so the example shows this model's own fields and stays small.
   */
  exampleSchema: (schema: MarkdownSchema) => unknown
  /** Summarize the schema and provide a separate list for annotated enum values. */
  summarize: (schema: MarkdownSchema) => SchemaSummary
  /** Report whether this document already expanded a schema, and how it labelled that expansion. */
  shownAs: (schema: MarkdownSchema) => ShownSchema | undefined
  /** Start a document that shares normalized views, given the models it renders in its own sections. */
  forDocument: (
    models?: Record<string, MarkdownSchema>,
    options?: SchemaReferenceOptions,
    destinations?: ReadonlyMap<string, string>,
  ) => SchemaRenderer
}

/** The first expansion of a shared schema, which later occurrences refer back to. */
export type ShownSchema = {
  /** The name later references use, usually the component name. */
  name: string
  /** The description printed with the expansion, which reference siblings can replace. */
  description?: string
}

type SchemaRendererOptions = {
  /** Upper bound on expanded schema nodes per section, so no description can make a page unbounded. */
  maxNodes?: number
  /** Models omitted from navigation must not link to a missing page. */
  hiddenSchemas?: ReadonlySet<string>
  openapiVersion?: string
  getSchemaDialect?: (schema: object) => string | undefined
}

/** Guards against stack exhaustion. Past it, references to models point to their own section instead. */
const MAX_DEPTH = 64

/**
 * Deduplicated output is proportional to the schema graph, so only a pathological description
 * (for example a YAML alias graph without references) reaches this.
 */
const MAX_NODES = 100_000

/** Keywords that `render` expands, as opposed to annotations that `details` prints on one line. */
const structuralKeywords = new Set([
  'allOf',
  'anyOf',
  'oneOf',
  'not',
  'properties',
  'required',
  'items',
  'prefixItems',
  'contains',
  'additionalProperties',
  'propertyNames',
  'patternProperties',
  'discriminator',
  'minItems',
  'maxItems',
  'uniqueItems',
  'minContains',
  'maxContains',
])

/** Link bookkeeping that is not a sibling keyword of a reference. */
const referenceKeys = new Set(['$ref', '$ref-value', '$global', '$status'])

/** Keywords kept alongside a reference, excluding the store's bookkeeping. */
const referenceSiblings = (input: MarkdownSchema): Record<string, unknown> =>
  isObject(input) ? Object.fromEntries(Object.entries(input).filter(([key]) => !referenceKeys.has(key))) : {}

/** The reference string of a Reference Object, if the schema is one. */
const getRef = (input: unknown): string | undefined =>
  isObject(input) && typeof input.$ref === 'string' ? input.$ref : undefined

/** Prefer the component name, which is how model sections and other references identify the schema. */
const getReferenceName = (ref: string): string => {
  try {
    // URI fragments are decoded before JSON Pointer segments and escapes, exactly once.
    const match = /^#\/components\/schemas\/([^/]+)$/.exec(decodeURIComponent(ref))
    return match ? match[1]!.replaceAll('~1', '/').replaceAll('~0', '~') : ref
  } catch {
    return ref
  }
}

/** Schema maps may contain boolean schemas as well as schema objects. */
const schemaEntries = (schemas: Record<string, MarkdownSchema> = {}): [string, MarkdownSchema][] =>
  Object.entries(schemas).filter(([, child]) => typeof child === 'boolean' || isObjectLike(child))

/** Only references that add nothing structural can be replaced by the schema they point to. */
const getSharedName = (input: MarkdownSchema, view: Omit<SchemaView, 'name'>): string | undefined => {
  const ref = isObject(input) ? (input as { $ref?: unknown }).$ref : undefined
  if (typeof ref !== 'string' || typeof view.schema !== 'object') {
    return undefined
  }
  if (Object.keys(input).some((key) => structuralKeywords.has(key))) {
    return undefined
  }
  const structured =
    Boolean(view.allOf?.length || view.anyOf?.length || view.oneOf?.length || view.properties.length) ||
    view.not !== undefined ||
    view.items !== undefined ||
    Boolean(view.prefixItems?.length) ||
    view.contains !== undefined ||
    view.additionalProperties !== undefined ||
    view.patternProperties.length > 0
  // Leaf schemas are as short as a reference to them, so they stay in place.
  return structured ? getReferenceName(ref) : undefined
}

/**
 * A named model with structural reference siblings is its own schema, not another
 * occurrence of its target. Otherwise either rendering order can hide properties.
 * Follow the original target otherwise: merging reference siblings creates fresh objects.
 */
const getSharedIdentity = (input: MarkdownSchema): object | undefined => {
  const identity =
    isObject(input) && '$ref' in input && Object.keys(input).some((key) => structuralKeywords.has(key))
      ? input
      : (getResolvedRef(input) ?? input)
  return typeof identity === 'object' && identity !== null ? identity : undefined
}

type ArrayItems = { items?: unknown; prefixItems?: unknown }
type Containment = { contains: MarkdownSchema; minContains?: number; maxContains?: number; $schema?: string }

const allowsArray = (type: unknown): boolean =>
  type === undefined || type === 'array' || (Array.isArray(type) && type.includes('array'))

const hasContainment = (schema: Record<string, unknown>): boolean =>
  'contains' in schema || 'minContains' in schema || 'maxContains' in schema

/** Leave each matching schema and its bounds in the same schema object. */
const withContainment = (schema: Record<string, unknown>, rules: readonly Containment[]): Record<string, unknown> => {
  if (!rules.length && !hasContainment(schema)) {
    return schema
  }
  const { contains: _contains, minContains: _min, maxContains: _max, ...rest } = schema
  if (!allowsArray(schema.type)) {
    return rest
  }
  if (rules.length > 1) {
    return { ...rest, allOf: [...(Array.isArray(rest.allOf) ? rest.allOf : []), ...rules] }
  }
  const rule = rules[0]
  return rule
    ? { ...rest, contains: rule.contains, minContains: rule.minContains, maxContains: rule.maxContains }
    : rest
}

const hasPrefixItems = ({ prefixItems }: ArrayItems): boolean => Array.isArray(prefixItems) && prefixItems.length > 0

/** Whether the schema forbids items beyond its own positional schemas. */
const isClosedTuple = (schema: ArrayItems): boolean => schema.items === false && hasPrefixItems(schema)

/** Collect the array constraints from each schema in the reference chain. */
const getReferenceArrayItems = (input: MarkdownSchema): ArrayItems[] => {
  const constraints: ArrayItems[] = []
  const collect = (schema: unknown): void => {
    if (isObject(schema) && (schema.items !== undefined || hasPrefixItems(schema))) {
      constraints.push({ items: schema.items, prefixItems: schema.prefixItems })
    }
  }
  const { value } = followReferenceChain(input, collect)
  // A cycle returns a reference that the visitor already collected.
  if (getRef(value) === undefined) {
    collect(value)
  }
  return constraints
}

/** Keep reference siblings and boolean targets from changing the scope of schema keywords. */
const resolveMarkdownSchema = (
  input: MarkdownSchema,
  getContainmentRules: (schema: MarkdownSchema) => readonly Containment[],
  resolvePatternScopes: typeof resolvePatternPropertyScopes,
): unknown => {
  const target = getResolvedRef(input)
  const resolved = getResolvedRef(input, mergeSiblingReferences)
  const merged = isObject(resolved) ? withContainment(resolved, getContainmentRules(input)) : resolved
  if (typeof target !== 'boolean') {
    if (getRef(input) === undefined || !isObject(merged)) {
      return merged
    }
    const scoped = resolvePatternScopes(input, merged) ?? merged
    if (scoped.items !== undefined || hasPrefixItems(scoped)) {
      const constraints = getReferenceArrayItems(input)
      if (constraints.length > 1 && constraints.some(hasPrefixItems)) {
        // The items keyword can see only the prefixItems in its own schema object.
        const { items: _items, prefixItems: _prefixItems, allOf, ...rest } = scoped
        return { ...rest, allOf: [...(Array.isArray(allOf) ? allOf : []), ...constraints] }
      }
    }
    return scoped
  }
  if (
    !isObject(merged) ||
    !Object.keys(merged).some((key) => !['$ref', '$ref-value', '$global', '$status'].includes(key))
  ) {
    return target
  }
  if (target) {
    return merged
  }
  // A false target remains impossible, even when siblings describe a type or annotations.
  return { ...merged, allOf: [false, ...(Array.isArray(merged.allOf) ? merged.allOf : [])] }
}

/** Annotations that a wrapper schema contributes on top of the schema it wraps. */
const annotationKeys = [
  'title',
  'description',
  'default',
  'readOnly',
  'writeOnly',
  'deprecated',
  'x-badges',
  'x-additionalPropertiesName',
] as const

/** Only annotation-only wrappers can be replaced without losing independent constraints. */
const wrapperKeys = new Set<string>([
  ...annotationKeys,
  ...enumAnnotationKeys,
  ...referenceKeys,
  '__scalar_',
  'allOf',
  'anyOf',
  'oneOf',
])

/** Types that never need their own page: their whole definition fits on one line. */
const primitiveTypes = new Set(['string', 'number', 'integer', 'boolean', 'null'])

/** Infer the JSON type of a literal, for `const` and `enum` schemas that do not declare one. */
const getJsonType = (value: unknown): string => {
  if (value === null) {
    return 'null'
  }
  if (Array.isArray(value)) {
    return 'array'
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) ? 'integer' : 'number'
  }
  return typeof value
}

/** A schema that only allows `null`, as in `anyOf: [X, { type: 'null' }]`. */
const isNullSchema = (input: unknown): boolean => {
  const schema = getResolvedRef(input as MarkdownSchema)
  if (!isObject(schema)) {
    return false
  }
  const type = Array.isArray(schema.type) && schema.type.length === 1 ? schema.type[0] : schema.type
  return (
    type === 'null' &&
    Object.keys(schema).every(
      (key) => key === 'type' || key === 'title' || key === 'description' || referenceKeys.has(key),
    )
  )
}

/** Wrappers that only annotate one schema, or make it nullable, describe that schema. */
const getWrapped = (value: SchemaView): { core: MarkdownSchema; nullable: boolean } | undefined => {
  if (
    typeof value.schema !== 'object' ||
    Object.keys(value.schema).some((key) => !wrapperKeys.has(key)) ||
    value.type !== undefined ||
    value.properties.length ||
    value.required.size ||
    value.items !== undefined ||
    value.prefixItems !== undefined ||
    value.additionalProperties !== undefined ||
    value.patternProperties.length ||
    value.not !== undefined ||
    value.discriminator ||
    value.enum ||
    value.const !== undefined
  ) {
    return undefined
  }
  const allOf = value.allOf ?? []
  const anyOf = value.anyOf ?? []
  const oneOf = value.oneOf ?? []
  if (allOf.length === 1 && !anyOf.length && !oneOf.length) {
    return { core: allOf[0]!, nullable: false }
  }
  const union = anyOf.length ? anyOf : oneOf
  if (allOf.length || (anyOf.length && oneOf.length) || union.length !== 2) {
    return undefined
  }
  const core = union.filter((branch) => !isNullSchema(branch))
  return core.length === 1 ? { core: core[0]!, nullable: true } : undefined
}

const hasEnumAnnotations = (value: EnumDisplay): boolean =>
  value.names !== undefined || value.descriptions !== undefined

const annotatedEnumEntries = (value?: EnumDisplay): EnumEntry[] =>
  value !== undefined && hasEnumAnnotations(value) ? getEnumEntries(value) : []

/** Add a row per value when any value has a display name or description. */
const renderEnumEntries = (entries: EnumEntry[]): ListItem[] => {
  if (!entries.some(({ name, description }) => name?.trim() || description?.trim())) {
    return []
  }
  const labels = entries.map(({ value, label }) =>
    value === '' || /[\r\n]/.test(label) ? JSON.stringify(value) : label,
  )
  // Mixed JSON types can share a label, for example 1 and "1".
  const distinguishValues = new Set(labels).size < labels.length
  return entries.map(({ value, name, description }, index) =>
    item(
      paragraph(
        inlineCode(distinguishValues ? JSON.stringify(value) : labels[index]),
        ...(name?.trim() ? [text(' = '), inlineCode(name.replace(/\s+/g, ' '))] : []),
      ),
      ...describe(description, { inline: true }),
    ),
  )
}

/** A one-line type, and whether it says everything about the schema's structure. */
type TypeLabel = { nodes: PhrasingContent[]; complete: boolean }

/** Join alternatives with `|`, keeping neighbouring plain types in one code span. */
const joinAlternatives = (alternatives: PhrasingContent[][]): PhrasingContent[] => {
  // `array of string | null` would read as an array of nullable strings.
  const groupedAlternatives = alternatives.map((alternative) => {
    const only = alternative.length === 1 ? alternative[0] : undefined
    return alternatives.length > 1 && only?.type === 'inlineCode' && only.value.startsWith('array of ')
      ? [inlineCode(`(${only.value})`)]
      : alternative
  })
  const nodes: PhrasingContent[] = []
  let plain: string[] = []
  const flushPlain = (): void => {
    if (plain.length) {
      nodes.push(...(nodes.length ? [text(' | ')] : []), inlineCode(plain.join(' | ')))
    }
    plain = []
  }
  for (const alternative of groupedAlternatives) {
    const only = alternative.length === 1 ? alternative[0] : undefined
    if (only?.type === 'inlineCode') {
      plain.push(only.value)
      continue
    }
    flushPlain()
    nodes.push(...(nodes.length ? [text(' | ')] : []), ...alternative)
  }
  flushPlain()
  return nodes
}

/** Keep merged reference siblings and sorted properties stable throughout an export. */
export const createSchemaRenderer = ({
  maxNodes = MAX_NODES,
  hiddenSchemas,
  openapiVersion,
  getSchemaDialect,
}: SchemaRendererOptions = {}): SchemaRenderer => {
  const modernOpenApi = openapiVersion === undefined || /^3\.[1-9]\d*\./.test(openapiVersion)
  const getContainment = (schema: unknown): Containment | undefined => {
    if (!modernOpenApi || !isObject(schema) || !allowsArray(schema.type)) {
      return undefined
    }
    const { contains } = schema
    if (typeof contains !== 'boolean' && !isObject(contains)) {
      return undefined
    }
    const schemaDialect = typeof schema.$schema === 'string' ? schema.$schema : getSchemaDialect?.(schema)
    const dialect = schemaDialect?.replace(/#$/, '')
    const modern =
      dialect === undefined ||
      /^https:\/\/spec\.openapis\.org\/oas\/3\.[12]\/dialect\/(?:base|\d{4}-\d{2}-\d{2})$/.test(dialect) ||
      /^https:\/\/json-schema\.org\/draft\/(?:2019-09|2020-12)\/schema$/.test(dialect)
    if (!modern && !/^https?:\/\/json-schema\.org\/draft-0[67]\/schema$/.test(dialect ?? '')) {
      return undefined
    }
    return {
      contains: contains as MarkdownSchema,
      minContains: modern && typeof schema.minContains === 'number' ? schema.minContains : undefined,
      maxContains: modern && typeof schema.maxContains === 'number' ? schema.maxContains : undefined,
      $schema: schemaDialect,
    }
  }
  const referenceContainment = new WeakMap<object, readonly Containment[]>()
  const getContainmentRules = (input: MarkdownSchema): readonly Containment[] => {
    if (!modernOpenApi || !isObject(input)) {
      return []
    }
    const chain = new Set<Record<string, unknown>>()
    let node: unknown = input
    while (isObject(node) && getRef(node) !== undefined && !referenceContainment.has(node) && !chain.has(node)) {
      chain.add(node)
      node = node['$ref-value']
    }
    const cyclic = isObject(node) && chain.has(node)
    const terminal = getRef(node) === undefined ? getContainment(node) : undefined
    let rules = (isObject(node) && referenceContainment.get(node)) || (terminal ? [terminal] : [])
    // Cache each acyclic suffix, including empty ones, so shared alias chains are visited once.
    for (const reference of [...chain].reverse()) {
      const rule = getContainment(reference)
      if (rule) {
        rules = [rule, ...rules]
      }
      if (!cyclic) {
        referenceContainment.set(reference, rules)
      }
    }
    return rules
  }
  const views = new WeakMap<object, SchemaView>()
  const resolvePatternScopes = createPatternPropertyScopeResolver()
  /** Wrappers being unwrapped, so a wrapper that refers to itself stops unwrapping. */
  const unwrapping = new Set<object>()
  const getReferenceEnumSchema = createReferenceEnumResolver((target) => {
    const wrapsSchema =
      Object.keys(target).every((key) => wrapperKeys.has(key)) &&
      (Array.isArray(target.allOf) || Array.isArray(target.anyOf) || Array.isArray(target.oneOf))
    return wrapsSchema ? view(target as MarkdownSchema) : readEnum(target)
  })
  const view = (input: MarkdownSchema): SchemaView => {
    const cached = typeof input === 'object' ? views.get(input) : undefined
    if (cached) {
      return cached
    }
    // Keep the linked document's nested identities and boolean schemas. Coercing a
    // second time here would discard boolean children and copy recursive targets.
    const schema = resolveMarkdownSchema(input, getContainmentRules, resolvePatternScopes)
    const value = (typeof schema === 'object' ? schema : {}) as Omit<
      SchemaView,
      'schema' | 'properties' | 'patternProperties' | 'required'
    > & {
      properties?: Record<string, MarkdownSchema>
      patternProperties?: Record<string, MarkdownSchema>
      required?: string[]
    }
    const required = new Set(value.required ?? [])
    const properties = schemaEntries(value.properties ?? undefined).sort(
      ([a], [b]) => Number(required.has(b)) - Number(required.has(a)) || a.localeCompare(b),
    )
    const patternProperties = schemaEntries(isObject(value.patternProperties) ? value.patternProperties : undefined)
    const booleanType = schema ? 'any' : 'never'
    let result: SchemaView = {
      ...value,
      ...readEnum(isObject(schema) ? schema : undefined),
      type: typeof schema === 'boolean' ? booleanType : value.type,
      schema: schema as SchemaObject | boolean,
      required,
      properties,
      patternProperties,
    }
    result.name = getSharedName(input, result)
    const wrapped = typeof input === 'object' && !unwrapping.has(input) ? getWrapped(result) : undefined
    if (wrapped && typeof input === 'object') {
      unwrapping.add(input)
      const inner = view(wrapped.core)
      unwrapping.delete(input)
      const annotations = Object.fromEntries(
        annotationKeys.flatMap((key) => (result[key] === undefined ? [] : [[key, result[key]]])),
      )
      result = {
        ...inner,
        ...annotations,
        ...mergeEnumAnnotations(result, inner),
        core: wrapped.core,
        nullable: wrapped.nullable || inner.nullable,
      }
    }
    // Project enum annotations after choosing the layout so wrapping and nullability stay intact.
    const referenceEnum = getReferenceEnumSchema(input)
    if (referenceEnum !== undefined) {
      result = { ...result, ...referenceEnum }
    }
    if (typeof input === 'object') {
      views.set(input, result)
    }
    return result
  }
  const getPropertyNamesTitle = ({ propertyNames }: SchemaView): string | undefined => {
    const title =
      modernOpenApi && propertyNames && typeof propertyNames === 'object' ? view(propertyNames).title : undefined
    return typeof title === 'string' ? title.trim() : undefined
  }
  // Keep unrestricted maps compact unless their author supplied a key label.
  const hasMapEntries = (value: SchemaView): boolean =>
    isObject(value.additionalProperties) ||
    (value.additionalProperties === true && Boolean(getPropertyNamesTitle(value)))

  const primitives = new WeakMap<object, boolean>()
  /** Primitives, enums, consts and aliases of them, whose whole definition fits on one line. */
  const isPrimitive = (input: MarkdownSchema): boolean => {
    if (typeof input !== 'object') {
      return true
    }
    const cached = primitives.get(input)
    if (cached !== undefined) {
      return cached
    }
    // Assume a recursive alias is not primitive while it is being checked.
    primitives.set(input, false)
    const value = view(input)
    const types = value.type === undefined ? [] : [value.type].flat()
    const result =
      value.core !== undefined
        ? isPrimitive(value.core)
        : typeof value.schema === 'boolean' ||
          (!value.properties.length &&
            value.items === undefined &&
            !value.prefixItems?.length &&
            value.contains === undefined &&
            !hasMapEntries(value) &&
            !value.patternProperties.length &&
            !value.allOf?.length &&
            !value.anyOf?.length &&
            !value.oneOf?.length &&
            value.not === undefined &&
            !value.discriminator &&
            types.every((type) => primitiveTypes.has(type)))
    primitives.set(input, result)
    return result
  }
  /** Whether the one-line summary of a schema has anything besides its type. */
  const hasAnnotations = (value: SchemaView): boolean =>
    value.description !== undefined ||
    value.format !== undefined ||
    value.contentMediaType !== undefined ||
    value.contentEncoding !== undefined ||
    value.enum !== undefined ||
    value.const !== undefined ||
    value.default !== undefined ||
    value.readOnly === true ||
    value.writeOnly === true ||
    value.deprecated === true ||
    value.additionalProperties === false ||
    value.minContains !== undefined ||
    value.maxContains !== undefined ||
    numericAnnotations.some((key) => value[key] !== undefined)
  const numericAnnotations = [
    'minimum',
    'maximum',
    'exclusiveMinimum',
    'exclusiveMaximum',
    'multipleOf',
    'minLength',
    'maxLength',
    'pattern',
    'minProperties',
    'maxProperties',
    'minItems',
    'maxItems',
    'uniqueItems',
  ] as const
  /** The declared types, or the types implied by `const`, `enum`, properties or items. */
  const getTypes = (value: SchemaView): string[] => {
    if (value.type !== undefined) {
      return [value.type].flat()
    }
    if (value.const !== undefined) {
      return [getJsonType(value.const)]
    }
    if (value.enum?.length) {
      return [...new Set(value.enum.map(getJsonType))]
    }
    if (value.properties.length || hasMapEntries(value) || value.patternProperties.length) {
      return ['object']
    }
    if (value.items !== undefined || value.prefixItems?.length || value.contains !== undefined) {
      return ['array']
    }
    return []
  }

  const forDocument = (
    models: Record<string, MarkdownSchema> = {},
    settings: SchemaReferenceOptions = {},
    destinations?: ReadonlyMap<string, string>,
  ): SchemaRenderer => {
    const linked = settings.schemaReferences?.mode === 'linked'
    const inlinePrimitives = settings.schemaReferences?.inlinePrimitives !== false
    /** Shared schemas this document already expanded, with the name later references use. */
    const shown = new Map<object, ShownSchema>()
    /** Models that the document renders in their own sections after the operations. */
    const sections = new Set<unknown>(Object.values(models).map((model) => getResolvedRef(model) ?? model))
    let nodeCount = 0

    /** The reference a nested schema links to in linked mode, instead of expanding its target. */
    const getLink = (input: MarkdownSchema): string | undefined => {
      if ((!linked && !destinations) || !isObject(input)) {
        return undefined
      }
      const ref = getRef(input)
      if (ref !== undefined) {
        // A primitive alias is shorter than a link to it, and saves the reader a page.
        const resolved = getResolvedRef(input) !== undefined
        if (!linked && !destinations?.has(getReferenceName(ref))) {
          return undefined
        }
        return resolved && inlinePrimitives && isPrimitive(input) ? undefined : ref
      }
      const core = view(input).core
      return core === undefined ? undefined : getLink(core)
    }
    const referenceNode = (ref: string): PhrasingContent => {
      const name = getReferenceName(ref)
      if (hiddenSchemas?.has(name)) {
        return inlineCode(name)
      }
      const url = settings.schemaReferences?.resolveUrl
        ? settings.schemaReferences.resolveUrl({ ref, name })
        : destinations?.get(name)
      return url && safeUrl(url) ? link(url, name) : inlineCode(name)
    }
    /** Annotations written next to a linked reference; the linked page documents its target. */
    const getLinkAnnotations = (input: MarkdownSchema): SchemaView => {
      const own: Record<string, unknown> = {}
      const annotations: EnumDisplay = {}
      let current: unknown = input
      while (isObject(current)) {
        const containment = getContainment(current)
        if (containment) {
          Object.assign(own, containment)
        }
        const { names, descriptions } = readEnum(current)
        annotations.names ??= names
        annotations.descriptions ??= descriptions
        for (const [key, entry] of Object.entries(current)) {
          if (
            !referenceKeys.has(key) &&
            (!structuralKeywords.has(key) ||
              numericAnnotations.some((annotation) => annotation === key) ||
              (key === 'additionalProperties' && entry === false)) &&
            !(key in own)
          ) {
            own[key] = entry
          }
        }
        if (getRef(current) !== undefined) {
          if (isClosedTuple(current)) {
            own.prefixItems = current.prefixItems
            own.items = false
          }
          break
        }
        current = view(current as MarkdownSchema).core
      }
      // A linked page knows its own annotations, so attach local ones to its values here.
      if (own.enum === undefined && hasEnumAnnotations(annotations)) {
        own.enum = view(input).enum
      }
      return { ...view(own as MarkdownSchema), ...annotations }
    }

    /** The annotations a nested schema prints next to its type: for a link, only those beside the reference. */
    const getOwnView = (input: MarkdownSchema): SchemaView =>
      getLink(input) === undefined ? view(input) : getLinkAnnotations(input)

    const getLabel = (input: MarkdownSchema, nested: boolean, depth = 0): TypeLabel => {
      const value = view(input)
      const ref = nested || destinations ? getLink(input) : undefined
      if (ref !== undefined) {
        // A reference to a nullable model is already nullable; a nullable wrapper around one is not.
        const nullable = getRef(input) === undefined && value.nullable
        const structural = isObject(input) && Object.keys(input).some((key) => structuralKeywords.has(key))
        return {
          nodes: joinAlternatives([[referenceNode(ref)], ...(nullable ? [[inlineCode('null')]] : [])]),
          complete: !structural,
        }
      }
      if (typeof value.schema === 'boolean') {
        return { nodes: [], complete: true }
      }
      const types = getTypes(value)
      const alternatives: PhrasingContent[][] = []
      let complete =
        !value.properties.length &&
        !value.prefixItems?.length &&
        value.contains === undefined &&
        !hasMapEntries(value) &&
        !value.patternProperties.length &&
        value.not === undefined &&
        !value.discriminator &&
        !value.allOf?.length &&
        !(value.anyOf?.length && value.oneOf?.length)
      const union = value.anyOf?.length ? value.anyOf : value.oneOf
      if (union?.length) {
        const branches = depth < 8 ? union.map((branch) => getLabel(branch, true, depth + 1)) : []
        // A union of fully described branches reads as one type, for example `string | integer`.
        if (
          complete &&
          !types.length &&
          branches.length === union.length &&
          branches.every(
            (branch, index) => branch.complete && branch.nodes.length && !hasAnnotations(getOwnView(union[index]!)),
          )
        ) {
          alternatives.push(...branches.map((branch) => branch.nodes))
        } else {
          complete = false
        }
      }
      for (const type of types) {
        // A tuple lists its positions below, and `contains` its own section, so the label stays `array`.
        if (
          type !== 'array' ||
          value.items === undefined ||
          value.prefixItems?.length ||
          value.contains !== undefined
        ) {
          alternatives.push([inlineCode(type)])
          continue
        }
        const items = depth < 8 ? getLabel(value.items, true, depth + 1) : undefined
        if (!items?.complete || !items.nodes.length || hasAnnotations(getOwnView(value.items))) {
          complete = false
          alternatives.push([inlineCode('array')])
          continue
        }
        const only = items.nodes.length === 1 ? items.nodes[0] : undefined
        alternatives.push(
          only?.type === 'inlineCode'
            ? [inlineCode(only.value.includes(' | ') ? `array of (${only.value})` : `array of ${only.value}`)]
            : [text('array of '), ...(items.nodes.length > 1 ? [text('('), ...items.nodes, text(')')] : items.nodes)],
        )
      }
      if (!types.length && value.items !== undefined) {
        complete = false
      }
      // Without a type to name, a nullable schema says so and leaves its structure to the lines below.
      if (value.nullable && !types.includes('null')) {
        alternatives.push(alternatives.length || complete ? [inlineCode('null')] : [text('nullable')])
      }
      // A schema without types or structure accepts any value.
      if (!alternatives.length && complete) {
        alternatives.push([inlineCode('any')])
      }
      return { nodes: joinAlternatives(alternatives), complete }
    }

    /** The one-line summary of a schema: its type, then its annotations. */
    const summarize = (
      input: MarkdownSchema,
      {
        nested,
        label = getLabel(input, nested),
        showType = true,
        enumOverride,
        multipart,
      }: { nested: boolean; label?: TypeLabel } & Pick<RenderOptions, 'showType' | 'enumOverride' | 'multipart'>,
    ): SchemaSummary => {
      const linkedLabel = (nested || destinations !== undefined) && getLink(input) !== undefined
      const value = linkedLabel ? getLinkAnnotations(input) : view(input)
      if (typeof value.schema === 'boolean') {
        return { line: [text(value.schema ? 'any (true schema)' : 'never (false schema)')] }
      }
      const nodes: PhrasingContent[] = showType ? [...label.nodes] : []
      const add = (name: string, entry: unknown): void => {
        if (entry !== undefined) {
          nodes.push(text(`${nodes.length ? ', ' : ''}${name}: `), inlineCode(entry))
        }
      }
      const flag = (name: string, entry: unknown): void => {
        if (entry) {
          nodes.push(text(`${nodes.length ? ', ' : ''}${name}`))
        }
      }
      // Later references to a shared schema point back to this name.
      const ref = getRef(input)
      if (!linkedLabel && value.name !== undefined) {
        // In linked mode the expanded schema also has its own page.
        if (linked && ref !== undefined) {
          nodes.push(text(`${nodes.length ? ', ' : ''}schema: `), referenceNode(ref))
        } else {
          add('schema', value.name)
        }
      }
      if (linkedLabel && value.type !== undefined) {
        add('type', [value.type].flat().join(' | '))
      }
      add('format', value.format)
      if (!multipart?.part) {
        add('contentMediaType', value.contentMediaType)
      }
      add('contentEncoding', value.contentEncoding)
      const annotatedEnum = enumOverride === false ? undefined : (enumOverride ?? value)
      const values = renderEnumEntries(annotatedEnumEntries(annotatedEnum))
      if (annotatedEnum?.enum && !values.length) {
        add('possible values', annotatedEnum.enum.map((entry) => JSON.stringify(entry)).join(', '))
      }
      if (value.const !== undefined) {
        add('const', JSON.stringify(value.const))
      }
      if (value.default !== undefined) {
        add('default', JSON.stringify(value.default))
      }
      for (const key of numericAnnotations) {
        add(key, value[key])
      }
      add('minContains', value.minContains)
      add('maxContains', value.maxContains)
      for (const key of ['readOnly', 'writeOnly', 'deprecated'] as const) {
        flag(key, value[key])
      }
      flag('no additional properties', value.additionalProperties === false)
      flag('no additional items', isClosedTuple(value))
      // A reference without its own description still says what it is, from the schema it links to.
      return {
        line: nodes,
        description: value.description ?? (linkedLabel ? view(input).description : undefined),
        enumList: values.length ? list(values) : undefined,
      }
    }

    const summaryBlocks = (
      { line, description, enumList }: SchemaSummary,
      hideDescription?: boolean,
    ): RootContent[] => [
      ...(line.length ? [paragraph(...line)] : []),
      ...(hideDescription ? [] : describe(description)),
      ...(enumList ? [enumList] : []),
    ]

    /** Refer to a schema expanded elsewhere, keeping annotations the reference itself adds. */
    const reference = (
      input: MarkdownSchema,
      options: RenderOptions,
      name: string,
      location: string,
    ): RootContent[] => {
      const siblings = referenceSiblings(input)
      const blocks =
        options.hideDetails || !Object.keys(siblings).length
          ? []
          : summaryBlocks(
              summarize(siblings as MarkdownSchema, {
                nested: false,
                showType: false,
                enumOverride: options.enumOverride,
                multipart: options.multipart,
              }),
              options.hideDescription,
            )
      return [...blocks, paragraph(emphasis(text('Schema '), inlineCode(name), text(` is shown ${location}.`)))]
    }

    /** Print a schema's summary line and description, unless the caller already did. */
    const header = (input: MarkdownSchema, depth: number, options: RenderOptions, showType = true): RootContent[] =>
      options.hideDetails
        ? []
        : summaryBlocks(summarize(input, { ...options, nested: depth > 0, showType }), options.hideDescription)

    /** Linked root aliases keep the target and its sibling constraints visible. */
    const expandsAlias = (target: unknown, siblings: Record<string, unknown>): boolean =>
      linked &&
      !destinations &&
      target !== undefined &&
      (Object.keys(siblings).length > 0 || (isObject(target) && '$ref' in target))

    const callerSummary = (input: MarkdownSchema): SchemaSummary => {
      const summary = summarize(input, { nested: false })
      // An expanded reference with its own enum lists the target and sibling constraints separately.
      if (
        summary.enumList &&
        isObject(input) &&
        'enum' in input &&
        getRef(input) !== undefined &&
        expandsAlias(getResolvedRef(input), referenceSiblings(input))
      ) {
        return { ...summary, enumList: undefined }
      }
      return summary
    }

    /** Keep the first authored name and description for each mapped value. */
    const retainDiscriminatorEntry = (entries: Map<string, EnumEntry>, name: string, entry: EnumEntry): void => {
      const previous = entries.get(name)
      entries.set(
        name,
        previous === undefined
          ? entry
          : {
              ...previous,
              name: previous.name ?? entry.name,
              description: previous.description ?? entry.description,
            },
      )
    }

    const discriminatorEntries = new WeakMap<SchemaView, ReadonlyMap<string, EnumEntry>>()
    /** Index the enum once since multiple branches can inherit the same discriminator property. */
    const getDiscriminatorEntries = (property: MarkdownSchema): ReadonlyMap<string, EnumEntry> => {
      const schema = view(property)
      const cached = discriminatorEntries.get(schema)
      if (cached !== undefined) {
        return cached
      }
      const entries = new Map<string, EnumEntry>()
      for (const entry of annotatedEnumEntries(schema)) {
        if (typeof entry.value === 'string') {
          retainDiscriminatorEntry(entries, entry.value, entry)
        }
      }
      discriminatorEntries.set(schema, entries)
      return entries
    }

    /** A linked branch omits its properties, so show the mapped property's metadata beside the link. */
    const renderLinkedDiscriminatorValues = (
      branch: MarkdownSchema,
      propertyName: string,
      names: string[],
    ): ListItem[] => {
      if (getLink(branch) === undefined) {
        return []
      }
      const entries = new Map<string, EnumEntry>()
      const sources = new Set<MarkdownSchema>([branch])
      // A set visits each schema once, even when an allOf member references an earlier schema.
      for (const source of sources) {
        const value = view(source)
        const property = value.properties.find(([name]) => name === propertyName)?.[1]
        if (property !== undefined) {
          const indexed = getDiscriminatorEntries(property)
          for (const name of names) {
            const entry = indexed.get(name)
            if (entry === undefined) {
              continue
            }
            retainDiscriminatorEntry(entries, name, entry)
          }
        }
        const target = getResolvedRef<MarkdownSchema>(source)
        if (isObject(target)) {
          sources.add(target)
        }
        for (const member of value.allOf ?? []) {
          if (isObject(member)) {
            sources.add(member)
          }
        }
      }
      return renderEnumEntries(
        names.map((name) => entries.get(name) ?? { value: name, label: name, structured: false }),
      )
    }

    /** A constrained single-member allOf keeps its layout, while its branch displays the local annotations. */
    const getAllOfEnum = (value: SchemaView): EnumDisplay | undefined => {
      const child = value.allOf?.length === 1 ? value.allOf[0] : undefined
      if (value.enum !== undefined || child === undefined || !hasEnumAnnotations(value)) {
        return undefined
      }
      const target = view(child)
      return target.enum === undefined ? undefined : mergeEnumAnnotations(value, target)
    }

    const render: SchemaRenderer['render'] = (input, depth = 0, ancestors = [], options = {}) => {
      const { multipart } = options
      if ((linked || destinations) && isObject(input) && '$ref' in input && typeof input.$ref === 'string') {
        const target = getResolvedRef(input)
        // Reference siblings are independent constraints, not replacements for target keywords.
        const containment = getContainment(input)
        const siblings = withContainment(referenceSiblings(input), containment ? [containment] : [])
        if (containment?.$schema !== undefined) {
          siblings.$schema = containment.$schema
        }
        const hasSiblings = Object.keys(siblings).length > 0
        if (((depth > 0 || destinations) && getLink(input) !== undefined) || target === undefined) {
          // The summary links to the model page; only structural siblings still need rendering.
          const structural = Object.fromEntries(Object.entries(siblings).filter(([key]) => structuralKeywords.has(key)))
          if (containment?.$schema !== undefined) {
            structural.$schema = containment.$schema
          }
          return [
            ...header(input, Math.max(depth, 1), options),
            ...(Object.keys(structural).length
              ? render(structural as MarkdownSchema, depth, ancestors, { hideDetails: true, multipart })
              : []),
          ]
        }
        // An alias with siblings is another reference boundary. Keep its reference visible
        // instead of overwriting it with the outer reference during normalization.
        if (depth === 0 && expandsAlias(target, siblings)) {
          const schema = view(input)
          const sharesEnum = !('enum' in siblings)
          const override = sharesEnum && schema.enum && hasEnumAnnotations(readEnum(siblings)) ? schema : undefined
          // A model or parameter's summary already printed these values.
          const shown =
            sharesEnum && (options.enumOverride === false || (options.hideDetails && override !== undefined))
          return [
            ...(hasSiblings ? [paragraph(strong(text('All of:')))] : []),
            ...render(target as MarkdownSchema, depth + 1, ancestors, {
              enumOverride: shown ? false : override,
              multipart,
            }),
            ...(hasSiblings ? render(siblings as MarkdownSchema, depth, ancestors, { multipart }) : []),
          ]
        }
      }
      // Follow the original target: merging reference siblings creates fresh objects.
      const identity = getResolvedRef(input) ?? input
      if (typeof identity === 'object' && ancestors.includes(identity)) {
        return [paragraph(emphasis(text('[Circular Reference]')))]
      }
      const value = view(input)
      const label = getLabel(input, depth > 0)
      // A wrapper prints its merged summary, then its core schema's structure.
      if (value.core !== undefined) {
        const nodes = header(input, depth, options)
        if (label.complete) {
          return nodes
        }
        return [
          ...nodes,
          ...render(value.core, depth, ancestors, {
            hideDetails: true,
            hideDescription: true,
            property: options.property,
            multipart,
          }),
        ]
      }
      // A multipart encoding applies only to this request's use of a reusable schema.
      const shared = multipart ? undefined : getSharedIdentity(input)
      const name = options.name ?? value.name
      if (!destinations && shared && name !== undefined) {
        // Expanding every path through a shared schema grows exponentially, so expand it once.
        const previous = shown.get(shared)
        if (previous !== undefined) {
          // A model section already prints its own annotations above the schema.
          const referenceOptions = options.name === undefined ? options : { ...options, hideDetails: true }
          return reference(input, referenceOptions, previous.name, 'above')
        }
        if (value.name !== undefined && options.name === undefined && depth >= MAX_DEPTH && sections.has(shared)) {
          return reference(input, options, value.name, 'below under Schemas')
        }
      }
      if (depth >= MAX_DEPTH) {
        return [paragraph(text('[Maximum schema depth reached]'))]
      }
      if (nodeCount >= maxNodes) {
        return [paragraph(emphasis(text('[Schema output truncated]')))]
      }
      nodeCount++
      if (shared && name !== undefined && !shown.has(shared)) {
        shown.set(shared, { name, description: value.description })
      }
      if (typeof value.schema === 'boolean') {
        return header(input, depth, options)
      }
      const childAncestors = [...ancestors, identity]
      const nodes: RootContent[] = []
      // Discriminator values that name a branch are printed beside it instead of in a separate list.
      const mappings = Object.entries(value.discriminator?.mapping ?? {})
      const mapped = new Set<string>()
      let discriminatorShown = false
      if (!label.complete) {
        const allOfEnum = getAllOfEnum(value)
        for (const [key, title] of [
          ['allOf', 'All of:'],
          ['anyOf', 'Any of:'],
          ['oneOf', 'One of:'],
        ] as const) {
          if (!value[key]?.length) {
            continue
          }
          // One list item per branch keeps the boundary between branches visible.
          const branches = value[key].map((child) => {
            const blocks = render(child, depth + 1, childAncestors, {
              showType: true,
              enumOverride: key === 'allOf' ? allOfEnum : undefined,
              multipart,
            }) as ListItem['children']
            const ref = getRef(child)
            const values = key === 'allOf' || ref === undefined ? [] : mappings.filter(([, target]) => target === ref)
            const first = blocks[0]
            if (values.length && first?.type === 'paragraph') {
              for (const [name] of values) {
                mapped.add(name)
              }
              const { propertyName } = value.discriminator!
              const names = values.map(([name]) => name)
              const entries = renderLinkedDiscriminatorValues(child, propertyName, names)
              first.children.push(text(`${first.children.length ? ', ' : ''}${propertyName}:`))
              if (entries.length) {
                blocks.splice(1, 0, list(entries))
              } else {
                first.children.push(text(' '), inlineCode(names.join(', ')))
              }
            }
            return item(...blocks)
          })
          const discriminated = key !== 'allOf' && value.discriminator
          nodes.push(
            paragraph(
              strong(text(title)),
              ...(discriminated ? [text(' discriminated by '), inlineCode(value.discriminator!.propertyName)] : []),
            ),
            list(branches),
          )
          if (discriminated) {
            discriminatorShown = true
          }
        }
        if (value.not !== undefined) {
          nodes.push(paragraph(strong(text('Not:'))), ...render(value.not, depth + 1, childAncestors))
        }
      }
      // Child sections imply a single container type, but never its nullable alternatives.
      const impliedType =
        !options.showType &&
        !label.complete &&
        ((value.type === 'object' && value.properties.length > 0) ||
          (value.type === 'array' && value.items !== undefined))
      nodes.push(...header(input, depth, options, !impliedType))
      if (linked || destinations) {
        // A reference sibling may require a field declared only in the target schema.
        const declared = new Set(value.properties.map(([name]) => name))
        const required = [...value.required].filter((name) => !declared.has(name))
        if (required.length) {
          nodes.push(paragraph(strong(text('Required fields:')), text(' '), inlineCode(required.join(', '))))
        }
      }
      /** A list entry for a property or a tuple position: its summary, then its expanded schema. */
      const childItem = (
        title: PhrasingContent[],
        schema: MarkdownSchema,
        childMultipart?: MultipartContext,
      ): ListItem => {
        const childLabel = getLabel(schema, true)
        const { line, description, enumList } = summarize(schema, {
          nested: true,
          label: childLabel,
          multipart: childMultipart,
        })
        if (line.length) {
          title.push(text(': '), ...line)
        }
        const blocks: ListItem['children'] = [
          paragraph(...title),
          ...describe(description),
          ...(enumList ? [enumList] : []),
        ]
        if (!childLabel.complete) {
          blocks.push(
            ...(render(schema, depth + 1, childAncestors, {
              hideDetails: true,
              hideDescription: true,
              property: true,
              multipart: childMultipart,
            }) as ListItem['children']),
          )
        }
        return item(...blocks)
      }
      if (value.properties.length) {
        const properties = value.properties.map(([name, schema]) =>
          childItem(
            withBadges(
              strong(inlineCode(name), ...(value.required.has(name) ? [text(' (required)')] : [])),
              view(schema),
            ),
            schema,
            multipart?.encodedParts?.has(name) ? { part: 'property' } : undefined,
          ),
        )
        nodes.push(list(properties))
      }
      const itemMultipart: MultipartContext | undefined = multipart?.part === 'property' ? { part: 'item' } : undefined
      const tuple = Boolean(value.prefixItems?.length)
      if (tuple) {
        nodes.push(
          paragraph(strong(text('Prefix items:'))),
          list(
            value.prefixItems!.map((schema, index) =>
              childItem([strong(inlineCode(String(index)))], schema, itemMultipart),
            ),
          ),
        )
      }
      if (
        !label.complete &&
        value.items !== undefined &&
        // A closed tuple says so in its summary instead.
        !(tuple && value.items === false) &&
        allowsArray(value.type)
      ) {
        let heading = options.property ? 'Items:' : 'Array of:'
        if (tuple) {
          heading = 'Additional items:'
        }
        nodes.push(
          paragraph(strong(text(heading))),
          ...render(value.items, depth + 1, childAncestors, { multipart: itemMultipart }),
        )
      }
      if (value.contains !== undefined) {
        nodes.push(
          paragraph(strong(text('Contains:'))),
          ...render(value.contains, depth + 1, childAncestors, { multipart: itemMultipart }),
        )
      }
      if (value.additionalProperties !== undefined && hasMapEntries(value)) {
        const additional = view(value.additionalProperties)
        const custom = additional['x-additionalPropertiesName']
        const name = (typeof custom === 'string' && custom.trim()) || getPropertyNamesTitle(value)
        nodes.push(
          paragraph(...withBadges(strong(name ? inlineCode(`${name}*`) : text('Additional properties:')), additional)),
          ...render(value.additionalProperties, depth + 1, childAncestors),
        )
      }
      if (value.patternProperties.length) {
        nodes.push(
          paragraph(strong(text('Pattern properties:'))),
          list(
            value.patternProperties.map(([pattern, schema]) =>
              childItem(withBadges(strong(inlineCode(pattern)), view(schema)), schema),
            ),
          ),
        )
      }
      const unmapped = mappings.filter(([name]) => !mapped.has(name))
      if (value.discriminator && (!discriminatorShown || unmapped.length)) {
        nodes.push(paragraph(strong(text('Discriminator:')), text(' '), inlineCode(value.discriminator.propertyName)))
        if (unmapped.length) {
          nodes.push(
            list(
              unmapped.map(([name, target]) =>
                item(
                  paragraph(
                    inlineCode(name),
                    text(': '),
                    linked || destinations ? referenceNode(target) : inlineCode(target),
                  ),
                ),
              ),
            ),
          )
        }
      }
      const dependencies = Object.entries(isObject(value.dependentRequired) ? value.dependentRequired : {}).filter(
        ([, names]) => Array.isArray(names) && names.length,
      )
      if (dependencies.length) {
        nodes.push(
          paragraph(strong(text('Dependent required:'))),
          list(
            dependencies.map(([name, names]) =>
              item(
                paragraph(
                  text('If '),
                  inlineCode(name),
                  text(' is set, also requires '),
                  ...names.flatMap((required, index) => [...(index ? [text(', ')] : []), inlineCode(String(required))]),
                ),
              ),
            ),
          ),
        )
      }
      return nodes
    }
    // Keep contains schemas intact so a linked example can still generate an item that matches.
    /** Keywords whose values are schemas, and whether each holds a list or a map of them. */
    const schemaKeywords: Record<string, 'one' | 'list' | 'map'> = {
      items: 'one',
      additionalProperties: 'one',
      not: 'one',
      prefixItems: 'list',
      allOf: 'list',
      anyOf: 'list',
      oneOf: 'list',
      properties: 'map',
      patternProperties: 'map',
    }
    const getExampleSchema = (input: unknown, root: boolean): unknown => {
      if (!isObject(input)) {
        return input
      }
      if (!root && getLink(input as MarkdownSchema) !== undefined) {
        const types = getTypes(view(input as MarkdownSchema))
        return types.includes('array') && !types.includes('object') ? { type: 'array', items: {} } : { type: 'object' }
      }
      // Primitive references stay linked; a spread copy would lose the non-enumerable target.
      if (getRef(input) !== undefined) {
        if (!root) {
          return input
        }
        // Merging keeps the `$ref` key, which must not be followed again.
        const merged = getResolvedRef(input as MarkdownSchema, mergeSiblingReferences)
        if (!isObject(merged)) {
          return merged
        }
        const { $ref: _ref, ...target } = resolvePatternScopes(input, merged) ?? merged
        return getExampleSchema(target, true)
      }
      const copy: Record<string, unknown> = { ...input }
      for (const [key, kind] of Object.entries(schemaKeywords)) {
        const value = input[key]
        if (kind === 'one') {
          copy[key] = getExampleSchema(value, false)
        } else if (kind === 'list' && Array.isArray(value)) {
          copy[key] = value.map((entry) => getExampleSchema(entry, false))
        } else if (kind === 'map' && isObject(value)) {
          copy[key] = Object.fromEntries(
            Object.entries(value).map(([name, entry]) => [name, getExampleSchema(entry, false)]),
          )
        }
        if (copy[key] === undefined) {
          delete copy[key]
        }
      }
      return copy
    }
    return {
      linked,
      view,
      render,
      exampleSchema: (schema) => (linked ? getExampleSchema(schema, true) : schema),
      summarize: callerSummary,
      beginSection: () => {
        nodeCount = 0
      },
      shownAs: (schema) => {
        const shared = getSharedIdentity(schema)
        return shared ? shown.get(shared) : undefined
      },
      forDocument,
    }
  }
  return forDocument()
}
