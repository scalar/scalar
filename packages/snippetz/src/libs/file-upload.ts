import type { HarRequest } from '@scalar/types/snippetz'

/** Let clients size the file at runtime and retain the request media type. */
export const fileUploadHeaders = ({ headers = [], postData }: Partial<HarRequest>): HarRequest['headers'] => {
  if (postData?._fileName === undefined) {
    return headers
  }
  const uploadHeaders = headers.filter(({ name }) => name.toLowerCase() !== 'content-length')
  if (postData.mimeType && !uploadHeaders.some(({ name }) => name.toLowerCase() === 'content-type')) {
    uploadHeaders.push({ name: 'Content-Type', value: postData.mimeType })
  }
  return uploadHeaders
}
