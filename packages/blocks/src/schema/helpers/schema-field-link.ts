import type { InjectionKey, ShallowRef } from 'vue'

import { type OperationPropertyLink, decodeSchemaAnchor } from '../../operation/helpers/operation-property-target'

/** A field within a known model or operation, with an optional media selection. */
export type SchemaFieldLink = {
  ownerId: string
  path: string
  mediaType?: string
}

/** The fragment field being revealed in this reference or embedded operation. */
export const SCHEMA_FIELD_TARGET: InjectionKey<ShallowRef<SchemaFieldLink | undefined>> = Symbol('schema-field-target')

const escapeFieldPart = (value: string): string =>
  encodeURIComponent(value).replace(/[.()]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`)

const decodeBreadcrumbSegment = (part: string): string =>
  part.replace(/~([0-9a-f]{2})/g, (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)))

/** Project an internal breadcrumb onto the fragment grammar without changing DOM IDs. */
export const getSchemaFieldPath = (breadcrumb: readonly string[]): string => {
  let path = ''
  for (const part of breadcrumb.slice(1)) {
    if (part === '~items') {
      continue
    }

    const variant = /^~(oneOf|anyOf|allOf)-(.*)$/.exec(part)
    if (variant) {
      const [, keyword, key = ''] = variant
      const value = decodeBreadcrumbSegment(key.slice(2))
      if (key.startsWith('d-')) {
        path += `(${keyword}=${escapeFieldPart(value)})`
      } else if (key.startsWith('r-')) {
        const localName = /^#\/components\/schemas\/([^/]+)$/.exec(value)?.[1]
        path += localName
          ? `(${keyword}-ref=${escapeFieldPart(localName)})`
          : `(${keyword}-ref-url=${escapeFieldPart(value)})`
      } else {
        path += `(${keyword}-index=${key})`
      }
      continue
    }

    if (part === '~pattern' || part === '~additional') {
      path += `(${part.slice(1)})`
      continue
    }

    const name = part.startsWith('~p-') ? decodeBreadcrumbSegment(part.slice(3)) : part
    path += `${path ? '.' : ''}${escapeFieldPart(name)}`
  }
  return path
}

/** Check a complete field path or one of its visible ancestors. */
export const matchesSchemaField = (
  field: SchemaFieldLink | undefined,
  breadcrumb: readonly string[] | undefined,
  exact = false,
): boolean => {
  if (!field || !breadcrumb || field.ownerId !== breadcrumb[0]) {
    return false
  }

  const path = getSchemaFieldPath(breadcrumb)
  return (
    field.path === path || (!exact && (!path || field.path.startsWith(`${path}.`) || field.path.startsWith(`${path}(`)))
  )
}

/** Serialize a field fragment. Path routing already carries the owner in the pathname. */
export const formatSchemaFieldFragment = ({ ownerId, path, mediaType }: SchemaFieldLink): string => {
  const owner = encodeURI(ownerId).replaceAll(':', '%3A').replaceAll('#', '%23').replaceAll('?', '%3F')
  const media = mediaType ? `@${encodeURIComponent(mediaType).replaceAll('%2F', '/')}` : ''
  return `${owner}::${path}${media}`
}

/** Split the raw fragment before decoding so escaped separators stay literal. */
export const parseSchemaFieldFragment = (fragment: string): SchemaFieldLink | undefined => {
  const separator = fragment.indexOf('::')
  if (separator === -1) {
    return undefined
  }

  const ownerId = decodeSchemaAnchor(fragment.slice(0, separator))
  const suffix = fragment.slice(separator + 2)
  const mediaSeparator = suffix.indexOf('@')
  const path = (mediaSeparator === -1 ? suffix : suffix.slice(0, mediaSeparator)).replace(/%[\da-f]{2}/gi, (part) =>
    part.toUpperCase(),
  )
  if (!path) {
    return undefined
  }

  const mediaType = mediaSeparator === -1 ? undefined : decodeSchemaAnchor(suffix.slice(mediaSeparator + 1))
  return { ownerId, path, mediaType }
}

/** Give existing disclosure checks a dot boundary before root-level variant selectors. */
export const getSchemaFieldScrollTarget = (field: SchemaFieldLink): string =>
  `${field.ownerId}.${field.path.replaceAll('(', '.(')}`

/** Restore media on the body or response named by the field path. */
export const getSchemaFieldOperationProperty = (field: SchemaFieldLink): OperationPropertyLink | undefined => {
  if (!field.mediaType) {
    return undefined
  }
  const kind = field.path.startsWith('body.') || field.path.startsWith('body(') ? 'request' : 'response'
  return { kind, operationId: field.ownerId, mediaType: field.mediaType }
}

/** Query within the owning reference so an identical field in another embed cannot take focus. */
export const findSchemaFieldTarget = (root: ParentNode): HTMLElement | null =>
  root.querySelector<HTMLElement>('[data-scalar-schema-field-target]')
