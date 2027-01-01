import { isObject } from '@scalar/helpers/object/is-object'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'

/**
 * Whether the schema rejects every value: `not: {}`, `not: true` or a `false` schema.
 *
 * `__scalar_` marks the schemas the workspace store creates from booleans.
 */
export const isNeverSchema = (schema: unknown): boolean => {
  if (!isObject(schema) || !('not' in schema)) {
    return false
  }

  const negated = getResolvedRef(schema.not)

  return negated === true || (isObject(negated) && Object.keys(negated).every((key) => key === '__scalar_'))
}
