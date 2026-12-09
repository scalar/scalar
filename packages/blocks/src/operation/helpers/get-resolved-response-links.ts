import { unescapeJsonPointerSegment } from '@scalar/helpers/json/unescape-json-pointer-segment'
import { getOwnEntry } from '@scalar/helpers/object/get-own-entry'
import { isObject } from '@scalar/helpers/object/is-object'
import { followReferenceChain } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type {
  LinkObject,
  OpenApiDocument,
  ResponseObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

/** A response link and the source of a reusable Link Object, when it was authored outside the current document. */
export type ResolvedResponseLink = {
  name: string
  link: LinkObject
  /** Null represents an external origin whose URI is unavailable. */
  externalSource?: string | null
}

const getExternalSource = (ref: string, document: OpenApiDocument | undefined): string | null | undefined => {
  const [uri, pointer] = ref.split('#', 2)
  if (uri) {
    return uri
  }
  if (!pointer?.startsWith('/x-ext/')) {
    return undefined
  }

  const key = pointer.split('/')[2]
  const sources =
    document && 'x-ext-urls' in document && Object.hasOwn(document, 'x-ext-urls') ? document['x-ext-urls'] : undefined
  const source = key && isObject(sources) ? getOwnEntry(sources, unescapeJsonPointerSegment(key)) : undefined
  return typeof source === 'string' ? source : null
}

/** Follow reusable links while preserving their URI context and the outermost description override. */
export const getResolvedResponseLinks = (
  links: ResponseObject['links'],
  document: OpenApiDocument | undefined,
): ResolvedResponseLink[] => {
  const version = document?.['x-original-oas-version'] ?? document?.openapi
  const canOverrideDescription = version === undefined || /^3\.[12]\./.test(version)

  return Object.entries(links ?? {}).flatMap(([name, reference]) => {
    let description: string | undefined
    let externalSource: string | null | undefined
    const { value } = followReferenceChain(reference, (wrapper) => {
      if (canOverrideDescription && description === undefined && typeof wrapper.description === 'string') {
        description = wrapper.description
      }
      // A server-side Reference chunk stores part of the current document at a separate transport URL.
      if (wrapper.$global !== true) {
        const source = getExternalSource(wrapper.$ref, document)
        if (source !== undefined) {
          externalSource = source
        }
      }
    })
    if (!isObject(value) || '$ref' in value) {
      return []
    }

    const link = value as LinkObject
    return [{ name, link: description === undefined ? link : { ...link, description }, externalSource }]
  })
}
