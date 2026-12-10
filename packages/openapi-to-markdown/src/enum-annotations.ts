import { isObject, isObjectLike } from '@scalar/helpers/object/is-object'
import { isObjectEqual } from '@scalar/helpers/object/is-object-equal'
import { type EnumDisplay, readEnum } from '@scalar/workspace-store/helpers/get-enum-entries'

export const enumAnnotationKeys = [
  'x-enum-varnames',
  'x-enumNames',
  'x-enumDescriptions',
  'x-enum-descriptions',
] as const

/** Keep the target's values and apply annotations supplied by the outer schema. */
export const mergeEnumAnnotations = (outer: EnumDisplay, inner: EnumDisplay): EnumDisplay => ({
  enum: inner.enum,
  names: outer.names ?? inner.names,
  descriptions: outer.descriptions ?? inner.descriptions,
})

type ReferenceEnum = EnumDisplay & { nullable?: boolean }
type AnnotationSource = { annotation: unknown; values: readonly unknown[] | undefined }
type EnumProjection = {
  values?: readonly unknown[]
  names?: AnnotationSource
  descriptions?: AnnotationSource
  nullable?: boolean
  display?: ReferenceEnum
}

/** Each positional annotation belongs to the values visible from the schema that supplied it. */
const addEnumSource = (
  { enum: localValues, names, descriptions }: EnumDisplay,
  inherited?: EnumProjection,
  nullable?: boolean,
): EnumProjection | undefined => {
  if (
    localValues === undefined &&
    names === undefined &&
    descriptions === undefined &&
    nullable === inherited?.nullable
  ) {
    return inherited
  }
  const values = localValues ?? inherited?.values
  return {
    values,
    names: names === undefined ? inherited?.names : { annotation: names, values },
    descriptions: descriptions === undefined ? inherited?.descriptions : { annotation: descriptions, values },
    nullable,
  }
}

/** A sibling assertion can narrow the null alternative of the target. */
const preservesNull = (schema: Record<string, unknown>): boolean => {
  const { type, enum: values } = schema
  return (
    (type === undefined || type === 'null' || (Array.isArray(type) && type.includes('null'))) &&
    (!Array.isArray(values) || values.includes(null)) &&
    (schema.const === undefined || schema.const === null) &&
    ['allOf', 'anyOf', 'oneOf', 'not', 'if', '$dynamicRef'].every((key) => schema[key] === undefined)
  )
}

/** Match scalar values by identity and structured values by JSON value equality. */
const getEnumIndices = (values: readonly unknown[], source: readonly unknown[]): number[] => {
  // Map groups signed zeros, but the existing equality distinguishes them.
  const negativeZero = Symbol()
  const scalarKey = (value: unknown): unknown => (Object.is(value, -0) ? negativeZero : value)
  const indices = new Map<unknown, number>()
  for (const [index, value] of source.entries()) {
    if (isObjectLike(value)) {
      continue
    }
    const key = scalarKey(value)
    if (!indices.has(key)) {
      indices.set(key, index)
    }
  }
  return values.map((value) =>
    isObjectLike(value)
      ? source.findIndex((candidate) => isObjectEqual(candidate, value))
      : (indices.get(scalarKey(value)) ?? -1),
  )
}

/** Remap annotation arrays only when their original enum differs from the displayed one. */
const materialize = (source: EnumProjection, values: readonly unknown[]): ReferenceEnum => {
  const indicesByEnum = new Map<readonly unknown[], number[]>()
  const annotationFor = (owner: AnnotationSource | undefined): unknown => {
    if (owner === undefined || !Array.isArray(owner.annotation) || owner.values === values) {
      return owner?.annotation
    }
    if (owner.values === undefined) {
      return undefined
    }
    const indices = indicesByEnum.get(owner.values) ?? getEnumIndices(values, owner.values)
    indicesByEnum.set(owner.values, indices)
    const annotation: readonly unknown[] = owner.annotation
    return indices.map((index) => annotation[index])
  }
  return {
    enum: values,
    names: annotationFor(source.names),
    descriptions: annotationFor(source.descriptions),
    ...(source.nullable === undefined ? {} : { nullable: source.nullable }),
  }
}

/** Resolve only enum metadata so the renderer can retain the original schema boundaries. */
export const createReferenceEnumResolver = (
  resolveTarget: (target: Record<string, unknown>) => ReferenceEnum,
): ((input: unknown) => ReferenceEnum | undefined) => {
  const projections = new WeakMap<object, EnumProjection | undefined>()
  const resolving = new WeakSet<object>()
  return (input) => {
    if (!isObject(input) || typeof input.$ref !== 'string') {
      return undefined
    }

    // Visit each hop once across the document, including chains that contain no enums.
    const chain: Record<string, unknown>[] = []
    let result: EnumProjection | undefined
    try {
      let current: unknown = input
      while (
        isObject(current) &&
        typeof current.$ref === 'string' &&
        !projections.has(current) &&
        !resolving.has(current)
      ) {
        chain.push(current)
        resolving.add(current)
        current = current['$ref-value']
      }
      const cyclic = isObject(current) && resolving.has(current)
      if (isObject(current)) {
        if (typeof current.$ref === 'string') {
          result = projections.get(current)
        } else {
          const terminal = resolveTarget(current)
          result = addEnumSource(terminal, undefined, terminal.nullable)
        }
      }

      // Each suffix is the starting point for the annotation owner at its preceding hop.
      for (let index = chain.length - 1; index >= 0; index--) {
        const node = chain[index]!
        const nullable = result?.nullable === true ? preservesNull(node) : result?.nullable
        result = addEnumSource(readEnum(node), result, nullable)
        if (!cyclic) {
          projections.set(node, result)
        }
      }
    } finally {
      for (const node of chain) {
        resolving.delete(node)
      }
    }

    if (result?.values === undefined) {
      return undefined
    }
    return (result.display ??= materialize(result, result.values))
  }
}
