import { DYNAMIC_REF_VALUE, getRaw } from '@scalar/json-magic/magic-proxy'

import { isDynamicRef, readDynamicRefTarget } from '@/helpers/dynamic-ref'
import { unpackProxyShallow } from '@/helpers/unpack-proxy'

const copySchema = <T>(source: T, seen: WeakMap<object, object>, deferReferences: boolean): T => {
  if (typeof source !== 'object' || source === null) {
    return source
  }

  const raw = unpackProxyShallow(source)
  const isProxied = getRaw(source) !== source
  const identity = isProxied ? source : raw
  const existing = seen.get(identity)
  if (existing) {
    return existing as T
  }

  const snapshot = Array.isArray(source) ? [] : {}
  seen.set(identity, snapshot)
  for (const key of Object.keys(source)) {
    const enumerable = key !== '$ref-value' || Object.hasOwn(raw, key)
    if (deferReferences && !enumerable) {
      copyHiddenReference(snapshot, key, () => Reflect.get(source, key), seen, true, true)
      continue
    }
    // Data descriptors also preserve literal __proto__ and inherited accessor names.
    Object.defineProperty(snapshot, key, {
      value: copySchema(Reflect.get(source, key), seen, deferReferences),
      enumerable,
      configurable: true,
      writable: true,
    })
  }
  // Static document loaders can keep reference targets non-enumerable.
  if ('$ref' in source && '$ref-value' in source && !Object.hasOwn(snapshot, '$ref-value')) {
    copyHiddenReference(snapshot, '$ref-value', () => Reflect.get(source, '$ref-value'), seen, deferReferences, true)
  }
  if (isDynamicRef(source) && (isProxied || Object.hasOwn(source, DYNAMIC_REF_VALUE))) {
    copyHiddenReference(snapshot, DYNAMIC_REF_VALUE, () => readDynamicRefTarget(source), seen, deferReferences, false)
  }
  return snapshot as T
}

/** Preserve hidden links while leaving their graph unvisited until the generator follows a link. */
const copyHiddenReference = (
  snapshot: object,
  key: string,
  readTarget: () => unknown,
  seen: WeakMap<object, object>,
  deferReferences: boolean,
  writable: boolean,
): void => {
  const copyTarget = (): unknown => {
    const value = copySchema(readTarget(), seen, deferReferences)
    Object.defineProperty(snapshot, key, { value, configurable: true, enumerable: false, writable })
    return value
  }
  if (deferReferences) {
    Object.defineProperty(snapshot, key, { get: copyTarget, configurable: true, enumerable: false })
  } else {
    copyTarget()
  }
}

/**
 * Snapshot each schema object once, retaining shared and recursive references.
 * Read through the proxy so reactive edits remain tracked and references resolve.
 * Scoped proxies have distinct bindings even when they wrap the same raw schema.
 * Synthetic reference targets stay accessible to the generator but are omitted
 * when literal example data is serialized.
 */
export const snapshotSchema = <T>(source: T, seen = new WeakMap<object, object>()): T => copySchema(source, seen, false)

/**
 * Snapshot for a synchronous generation pass. Defer hidden targets so an example can read only
 * the parts of the reference graph it needs.
 */
export const snapshotSchemaForExample = <T>(source: T): T => copySchema(source, new WeakMap<object, object>(), true)
