import type { HarRequest } from '@scalar/types/snippetz'

import { fileUploadHeaders } from './file-upload'

/** Normalize file upload headers and merge cookies without re-encoding serialized values. */
export const prepareRequestHeaders = (request: Partial<HarRequest>): HarRequest['headers'] => {
  const headers = fileUploadHeaders(request)
  const cookieHeaders = headers.filter(({ name }) => name.toLowerCase() === 'cookie')
  const serializedCookies = (request.cookies ?? []).map(
    ({ name, value }) => `${encodeURIComponent(name)}=${encodeURIComponent(value)}`,
  )

  return [
    ...headers.filter(({ name }) => name.toLowerCase() !== 'cookie'),
    ...(cookieHeaders.length || serializedCookies.length
      ? [
          {
            name: 'Cookie',
            value: [...cookieHeaders.map(({ value }) => value), ...serializedCookies]
              .filter((value) => value !== '')
              .join('; '),
          },
        ]
      : []),
  ]
}
