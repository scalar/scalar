import { isObject } from '@scalar/helpers/object/is-object'

import { type KindPosition, getChildKind } from './object-kinds'
import { type SchemaPosition, getChildPosition } from './restore-boolean-schemas'

/** Index dialects by schema identity so a reference uses its target's lexical dialect. */
export const indexSchemaDialects = (document: object, defaultDialect?: string): WeakMap<object, string> => {
  const dialects = new WeakMap<object, string>()
  const visited = new WeakSet<object>()
  const references = new Set<object>()
  const visit = (
    value: unknown,
    position: SchemaPosition,
    kind: KindPosition | undefined,
    inherited?: string,
  ): void => {
    if (typeof value !== 'object' || value === null || visited.has(value)) {
      return
    }
    visited.add(value)
    const schema = position === 'schema' && isObject(value) ? value : undefined
    const dialect = typeof schema?.$schema === 'string' ? schema.$schema : inherited
    if (schema) {
      if (dialect !== undefined) {
        dialects.set(schema, dialect)
      }
      if (typeof schema.$ref === 'string' && isObject(schema['$ref-value'])) {
        references.add(schema['$ref-value'])
      }
    }
    for (const [key, child] of Object.entries(value)) {
      if (key === '$ref-value') {
        continue
      }
      const childPosition = Array.isArray(value) ? position : getChildPosition(position, key, kind)
      if (childPosition !== undefined) {
        visit(child, childPosition, kind && getChildKind(kind, key), dialect)
      }
    }
  }
  visit(document, 'document', 'document', defaultDialect)
  // Browser documents can carry targets only on resolved reference links.
  for (const target of references) {
    visit(target, 'schema', undefined, defaultDialect)
  }
  return dialects
}
