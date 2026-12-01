import { isObjectLike } from '@scalar/helpers/object/is-object'

/** Use compact JSON for structured schema literals and their enum description keys. */
export const formatStructuredValue = (value: unknown): string | undefined =>
  isObjectLike(value) ? JSON.stringify(value) : undefined
