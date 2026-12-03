import { isObjectLike } from '@scalar/helpers/object/is-object'

/** Read the message from a sandbox error, including errors from another frame. */
export const getSandboxErrorMessage = (error: unknown): string =>
  isObjectLike(error) && typeof error.message === 'string' ? error.message : String(error)
