import { HTTP_TOKEN } from '@scalar/helpers/http/http-token'

/** Keep authored media types with a valid type and subtype, preserving casing and parameters. */
export const filterDeclaredMediaTypes = (values: readonly unknown[]): string[] =>
  values.filter((value): value is string => {
    if (typeof value !== 'string') {
      return false
    }
    const [essence = ''] = value.split(';', 1)
    const [type = '', subtype = '', extra] = essence.trim().split('/')
    return extra === undefined && HTTP_TOKEN.test(type) && HTTP_TOKEN.test(subtype)
  })
