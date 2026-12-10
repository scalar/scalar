import type { ApiReferenceEvents, WorkspaceEventBus } from '@scalar/workspace-store/events'
import type { InjectionKey, ShallowRef } from 'vue'

/** The schema displayed when an operation property link was copied. */
export type OperationPropertyLink = NonNullable<ApiReferenceEvents['copy-url:nav-item']['operationProperty']>

/** The active operation property navigation for one reference or embedded operation. */
export const OPERATION_PROPERTY_TARGET: InjectionKey<ShallowRef<OperationPropertyLink | undefined>> =
  Symbol('operation-property-target')

/** Carry the current media type only on copy events for the schema that owns it. */
export const withPropertyLinkMediaType = (
  bus: WorkspaceEventBus,
  anchor: string,
  property: () => OperationPropertyLink,
): WorkspaceEventBus => ({
  ...bus,
  emit: (...[event, payload, emitOptions]) => {
    if (
      event === 'copy-url:nav-item' &&
      payload &&
      typeof payload === 'object' &&
      'id' in payload &&
      typeof payload.id === 'string' &&
      payload.id.startsWith(`${anchor}.`)
    ) {
      bus.emit(event, { ...payload, operationProperty: property() }, emitOptions)
      return
    }

    bus.emit<keyof ApiReferenceEvents>(event, payload, emitOptions)
  },
})

/** Distinguishes copied schema links from legacy bookmarks with the same spelling. */
export const SCHEMA_ANCHOR_PARAM = 'scalar-schema-anchor'

const OPERATION_PROPERTY_PARAMS = {
  response: { operation: 'scalar-response-operation', mediaType: 'scalar-response-media-type' },
  request: { operation: 'scalar-request-body-operation', mediaType: 'scalar-request-body-media-type' },
}

/** Read the owning operation and selected media type independently of the property anchor. */
export const getOperationPropertyFromUrl = (url: URL): OperationPropertyLink | undefined => {
  // A complete response pair takes precedence if a hand-edited URL contains both pairs.
  for (const kind of ['response', 'request'] as const) {
    const { operation, mediaType: mediaTypeParam } = OPERATION_PROPERTY_PARAMS[kind]
    const operationId = url.searchParams.get(operation)
    const mediaType = url.searchParams.get(mediaTypeParam)
    if (operationId && mediaType) {
      return { kind, operationId, mediaType }
    }
  }
  return undefined
}

/** Apply the URL-relative owner and media type for a copied operation property. */
export const setOperationPropertyInUrl = (url: URL, property: OperationPropertyLink | undefined): void => {
  for (const { operation, mediaType } of Object.values(OPERATION_PROPERTY_PARAMS)) {
    if (url.searchParams.has(operation)) {
      url.searchParams.delete(operation)
    }
    if (url.searchParams.has(mediaType)) {
      url.searchParams.delete(mediaType)
    }
  }

  if (property) {
    const { operation, mediaType } = OPERATION_PROPERTY_PARAMS[property.kind]
    url.searchParams.set(operation, property.operationId)
    url.searchParams.set(mediaType, property.mediaType)
  }
}

/** Keep percent escapes in a schema ID literal through URL decoding. */
export const encodeSchemaAnchorForUrl = (anchor: string): string => anchor.replaceAll('%', '%25')

/** Preserve older fragments that contained a literal percent sign. */
export const decodeSchemaAnchor = (anchor: string): string => {
  try {
    return decodeURIComponent(anchor)
  } catch {
    return anchor
  }
}

/** Find an exact attribute match without enumerating other aliases during scroll settling. */
const findSchemaAnchorAlias = (
  root: ParentNode,
  attribute: 'data-scalar-schema-legacy-anchor' | 'data-scalar-schema-alternate-anchor',
  id: string,
): HTMLElement | undefined => {
  // CSS.escape replaces NUL, so use the raw DOM value for that legacy spelling.
  if (id.includes('\0')) {
    return Array.from(root.querySelectorAll<HTMLElement>(`[${attribute}]`)).find(
      (element) => element.getAttribute(attribute) === id,
    )
  }
  return root.querySelector<HTMLElement>(`[${attribute}="${CSS.escape(id)}"]`) ?? undefined
}

/** Find a legacy schema alias without reusing a canonical DOM ID. */
export const findLegacySchemaAnchor = (root: ParentNode, id: string): HTMLElement | undefined =>
  findSchemaAnchorAlias(root, 'data-scalar-schema-legacy-anchor', id)

/** Resolve a variant bookmark that uses an alternate key to its canonical field. */
export const findAlternateSchemaAnchor = (root: ParentNode, id: string): HTMLElement | undefined =>
  /(?:^|\.)~(?:oneOf|anyOf)-/.test(id)
    ? findSchemaAnchorAlias(root, 'data-scalar-schema-alternate-anchor', id)
    : undefined
