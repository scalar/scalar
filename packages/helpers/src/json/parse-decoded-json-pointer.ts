import { unescapeJsonPointerSegment } from './unescape-json-pointer-segment'

/** Parse a JSON Pointer into literal keys after any URI fragment decoding. */
export const parseDecodedJsonPointer = (pointer: string): string[] | undefined => {
  if (pointer === '') {
    return []
  }
  return pointer.startsWith('/') ? pointer.slice(1).split('/').map(unescapeJsonPointerSegment) : undefined
}
