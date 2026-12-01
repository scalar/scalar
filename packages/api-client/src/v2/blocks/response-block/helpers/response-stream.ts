import { isStreamingContentType } from '@scalar/helpers/http/is-streaming-content-type'
import { parseMimeType } from '@scalar/helpers/http/mime-type'
import { getUtf8ByteLength } from '@scalar/helpers/string/get-utf8-byte-length'

import { createMultipartParser } from './response-stream-multipart'

/** Formats with record framing that can be displayed before the response finishes. */
type ResponseStreamFormat = 'text' | 'json-lines' | 'json-seq' | 'multipart'

/** Only opt recognized streaming media types into the reader path. */
export const getResponseStreamFormat = (contentType: string): ResponseStreamFormat | undefined => {
  // Aggregate multipart/form-data and multipart/related bodies keep the buffered viewer.
  if (!isStreamingContentType(contentType)) {
    return undefined
  }
  const { essence, type, subtype } = parseMimeType(contentType)
  if (essence === 'text/event-stream') {
    return 'text'
  }
  if (['application/jsonl', 'application/x-ndjson', 'application/json-lines'].includes(essence)) {
    return 'json-lines'
  }
  if (subtype === 'json-seq' || subtype.endsWith('+json-seq')) {
    return 'json-seq'
  }
  return type === 'multipart' ? 'multipart' : undefined
}

/** A push parser keeps transport cancellation and UI updates outside the framing logic. */
export type ResponseStreamParser = {
  push: (chunk: Uint8Array) => void
  finish: () => void
}

/** Bound unfinished records, including servers that never send a delimiter. */
const MAX_STREAM_RECORD_SIZE = 8 * 1024 * 1024

/** Decode complete records while retaining partial UTF-8 characters across network chunks. */
export const createResponseStreamParser = (contentType: string, emit: (text: string) => void): ResponseStreamParser => {
  const format = getResponseStreamFormat(contentType)
  if (format === 'multipart') {
    return createMultipartParser(contentType, emit)
  }
  const decoderOptions = {
    fatal: format !== 'text' && format !== undefined,
    // Resetting the decoder at a separator must not strip a BOM inside a record.
    ignoreBOM: format === 'json-seq',
  }
  let decoder = new TextDecoder('utf-8', decoderOptions)
  let sequenceState: 'preamble' | 'record' | 'discard' = 'preamble'
  let buffer = ''
  let recordBytes = 0
  let collectingRecordText = false
  let depth = 0
  let quoted = false
  let escaped = false

  const flush = (): void => {
    const record = buffer
    buffer = ''
    recordBytes = 0
    depth = 0
    quoted = false
    escaped = false
    if (!record.trim()) {
      return
    }
    let formatted: string
    try {
      const value: unknown = JSON.parse(record)
      // RFC 7464 requires trailing whitespace for non-self-delimiting primitive values.
      if (format === 'json-seq' && typeof value !== 'object' && typeof value !== 'string' && !/\s$/.test(record)) {
        throw new Error('Truncated primitive')
      }
      if (format === 'json-seq' && value === null && !/\s$/.test(record)) {
        throw new Error('Truncated null')
      }
      formatted = `${JSON.stringify(value, null, 2)}\n`
    } catch {
      formatted = `[Invalid JSON record]\n${record.trim()}\n`
    }
    emit(formatted)
  }

  const consume = (text: string): void => {
    if (format !== 'json-lines' && format !== 'json-seq') {
      emit(text)
      return
    }
    for (const char of text) {
      if (format === 'json-seq' && !collectingRecordText) {
        if (char.trim()) {
          throw new Error('JSON sequence record is missing its record separator.')
        }
        continue
      }
      buffer += char
      recordBytes += getUtf8ByteLength(char)
      if (recordBytes > MAX_STREAM_RECORD_SIZE) {
        throw new Error('Stream record exceeds the 8 MiB display limit.')
      }
      if (format === 'json-lines') {
        if (char === '\n') {
          flush()
        }
        continue
      }
      if (quoted) {
        if (escaped) {
          escaped = false
        } else if (char === '\\') {
          escaped = true
        } else if (char === '"') {
          quoted = false
        }
      } else if (char === '"') {
        quoted = true
      } else if (char === '{' || char === '[') {
        depth++
      } else if (char === '}' || char === ']') {
        depth--
      }
      if (char === '\n' && !quoted && depth === 0 && buffer.trim()) {
        flush()
        // Even after rendering, UTF-8 recovery is scoped to the next record separator.
        collectingRecordText = false
      }
    }
  }

  const decodeSequenceChunk = (bytes: Uint8Array | undefined, stream: boolean): void => {
    if (sequenceState === 'discard') {
      return
    }

    let text: string
    try {
      text = decoder.decode(bytes, { stream })
    } catch (error) {
      if (sequenceState === 'preamble') {
        throw error
      }
      sequenceState = 'discard'
      decoder = new TextDecoder('utf-8', decoderOptions)
      buffer = ''
      emit('[Invalid UTF-8 record]\n')
      return
    }
    consume(text)
  }

  const pushJsonSequence = (chunk: Uint8Array): void => {
    let offset = 0
    while (offset < chunk.length) {
      // RFC 7464 frames records with a raw byte that cannot be part of a multibyte character.
      const separator = chunk.indexOf(0x1e, offset)
      if (separator === -1) {
        decodeSequenceChunk(chunk.subarray(offset), true)
        return
      }
      decodeSequenceChunk(chunk.subarray(offset, separator), false)
      flush()
      collectingRecordText = true
      sequenceState = 'record'
      offset = separator + 1
    }
  }

  return {
    push: format === 'json-seq' ? pushJsonSequence : (chunk) => consume(decoder.decode(chunk, { stream: true })),
    finish: () => {
      if (format === 'json-seq') {
        decodeSequenceChunk(undefined, false)
      } else {
        consume(decoder.decode())
      }
      flush()
    },
  }
}
