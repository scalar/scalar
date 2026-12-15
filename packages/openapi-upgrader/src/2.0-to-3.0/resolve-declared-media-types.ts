import { HTTP_TOKEN } from '@scalar/helpers/http/http-token'

/** The upgrader's default when a Swagger description has no usable media type declaration. */
export const DEFAULT_MEDIA_TYPE = 'application/json'

/** Give a migrated schema a content entry even when no media types are declared. */
export const getSchemaMediaTypes = (mediaTypes: readonly string[]): readonly string[] =>
  mediaTypes.length > 0 ? mediaTypes : [DEFAULT_MEDIA_TYPE]

/** Preserve valid declarations as written and fall back when a declaration is missing or malformed. */
export const resolveDeclaredMediaTypes = (
  values: unknown,
  fallback: readonly string[] = [DEFAULT_MEDIA_TYPE],
): readonly string[] => {
  if (!Array.isArray(values)) {
    return fallback
  }
  // Swagger 2.0 allows an explicit empty array to clear inherited media types.
  if (values.length === 0) {
    return []
  }
  const mediaTypes = values.filter((value: unknown): value is string => {
    if (typeof value !== 'string') {
      return false
    }
    const [essence = ''] = value.split(';', 1)
    const [type = '', subtype = '', extra] = essence.trim().split('/')
    return extra === undefined && HTTP_TOKEN.test(type) && HTTP_TOKEN.test(subtype)
  })
  return mediaTypes.length > 0 ? mediaTypes : fallback
}
