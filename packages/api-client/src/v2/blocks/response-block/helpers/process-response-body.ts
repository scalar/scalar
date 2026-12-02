import { extractFilename } from '@scalar/helpers/http/extract-filename'

import { resolveResponseMimeType } from '@/v2/blocks/response-block/helpers/resolve-response-content-type'

/**
 * Processes the response body of an HTTP request.
 * Extracts MIME type, attachment filename, and generates a data URL.
 */
export function processResponseBody({
  data,
  headers,
  rawBody,
}: {
  data: unknown
  headers: { name: string; value: string }[]
  rawBody?: ArrayBuffer
}) {
  const contentType = headers.find((header) => header.name.toLowerCase() === 'content-type')
  const mimeType = resolveResponseMimeType(contentType?.value)
  const contentDisposition = headers.find((header) => header.name.toLowerCase() === 'content-disposition')?.value ?? ''
  const attachmentFilename = extractFilename(contentDisposition)
  const isAttachment = /^\s*attachment\s*(?:;|$)/i.test(contentDisposition)

  const dataUrl = (() => {
    if (rawBody?.byteLength) {
      return URL.createObjectURL(new Blob([rawBody], { type: mimeType.toString() }))
    }
    if (data === '') {
      // An empty file can use a reusable URL without registering an object URL.
      return isAttachment ? 'data:application/octet-stream,' : ''
    }
    if (data instanceof Blob) {
      return URL.createObjectURL(data)
    }
    if (typeof data === 'string') {
      // Restored history and plugin strings are encoded as UTF-8 by Blob.
      const blobMimeType = resolveResponseMimeType(contentType?.value)
      if (blobMimeType.parameters.has('charset')) {
        blobMimeType.parameters.set('charset', 'utf-8')
      }
      return URL.createObjectURL(new Blob([data], { type: blobMimeType.toString() }))
    }
    if (data instanceof Object && Object.keys(data).length) {
      return URL.createObjectURL(
        new Blob([JSON.stringify(data)], {
          type: mimeType ? mimeType.toString() : undefined,
        }),
      )
    }
    return ''
  })()

  return { mimeType, attachmentFilename, isAttachment, dataUrl }
}
