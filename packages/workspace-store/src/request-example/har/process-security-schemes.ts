import { formatTokenPrefix } from '@scalar/helpers/http/format-token-prefix'
import type { HarRequest } from '@scalar/types/snippetz'
import { encode } from 'js-base64'

import type { SecuritySchemeObjectSecret } from '@/request-example/builder'

type ProcessedSecuritySchemesReturn = {
  headers: HarRequest['headers']
  queryString: HarRequest['queryString']
  cookies: HarRequest['cookies']
}

/**
 * Process security schemes into whichever parameters they are applicable to
 *
 * TODO: we probably want to be able to disable YOUR_SECRET_TOKEN placeholder text + or allow it to be customzied
 */
export const processSecuritySchemes = (
  securitySchemes: SecuritySchemeObjectSecret[],
): ProcessedSecuritySchemesReturn => {
  const result: ProcessedSecuritySchemesReturn = {
    headers: [],
    queryString: [],
    cookies: [],
  }

  for (const scheme of securitySchemes) {
    // Handle apiKey type
    if (scheme.type === 'apiKey') {
      const value = scheme['x-scalar-secret-token'] || 'YOUR_SECRET_TOKEN'
      if (!scheme.name) {
        continue
      }

      const param = { name: scheme.name, value }

      switch (scheme.in) {
        case 'header':
          result.headers.push({ ...param, value: formatTokenPrefix(value, scheme['x-scalar-token-prefix']) })
          break
        case 'query':
          result.queryString.push(param)
          break
        case 'cookie':
          result.cookies.push(param)
          break
      }
      continue
    }

    // Handle http type
    if (scheme.type === 'http') {
      if (scheme.scheme === 'basic') {
        const username = scheme['x-scalar-secret-username'] || ''
        const password = scheme['x-scalar-secret-password'] || ''

        // The snippet is documentation, so we always show an Authorization header. When both
        // fields are empty we render a readable `username:password` placeholder, mirroring the
        // `YOUR_SECRET_TOKEN` placeholder used by the other schemes. (The real request omits the
        // header entirely in that case — see buildRequestSecurity.)
        const value = `${username}:${password}`
        const auth = value === ':' ? 'username:password' : encode(value)

        result.headers.push({
          name: 'Authorization',
          value: `Basic ${auth}`,
        })
      } else if (scheme.scheme === 'bearer') {
        const token = scheme['x-scalar-secret-token'] || 'YOUR_SECRET_TOKEN'

        result.headers.push({
          name: 'Authorization',
          value: `Bearer ${token}`,
        })
      }
      continue
    }

    // Handle oauth2 and openIdConnect types, which both send the access token as a bearer token
    if (scheme.type === 'oauth2' || scheme.type === 'openIdConnect') {
      const flows = Object.values(scheme.flows ?? {})

      // Find the first flow with a token
      const flow = flows.find((f) => f?.['x-scalar-secret-token'])
      const token = flow?.['x-scalar-secret-token'] || 'YOUR_SECRET_TOKEN'

      result.headers.push({
        name: 'Authorization',
        value: `Bearer ${token}`,
      })
    }
  }

  return result
}
