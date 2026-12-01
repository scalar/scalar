import type { HarRequest, PluginConfiguration } from '@scalar/types/snippetz'
import { Base64 } from 'js-base64'

type BasicAuth = NonNullable<PluginConfiguration['auth']>

/** An authored Authorization header takes precedence over configured credentials. */
export const getBasicAuth = (
  request: Partial<HarRequest> | undefined,
  configuration?: PluginConfiguration,
): BasicAuth | undefined => {
  const auth = configuration?.auth
  if (
    typeof auth?.username !== 'string' ||
    typeof auth.password !== 'string' ||
    request?.headers?.some(({ name }) => name.toLowerCase() === 'authorization')
  ) {
    return undefined
  }
  return auth
}

/** Use UTF-8 when a client needs an explicit Basic Authorization header. */
export const basicAuthHeader = ({ username, password }: BasicAuth): HarRequest['headers'][number] => ({
  name: 'Authorization',
  value: `Basic ${Base64.encode(`${username}:${password}`)}`,
})

/** Preserve the original headers for callers that reuse the same request across generators. */
export const withBasicAuthHeader = (
  headers: HarRequest['headers'],
  configuration?: PluginConfiguration,
): HarRequest['headers'] => {
  const auth = getBasicAuth({ headers }, configuration)
  return auth ? [...headers, basicAuthHeader(auth)] : headers
}
