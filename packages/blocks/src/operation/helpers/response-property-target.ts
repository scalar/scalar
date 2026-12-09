import type { ApiReferenceEvents, WorkspaceEventBus } from '@scalar/workspace-store/events'
import type { InjectionKey, ShallowRef } from 'vue'

/** The schema displayed when an operation property link was copied. */
export type OperationPropertyLink = NonNullable<ApiReferenceEvents['copy-url:nav-item']['responseProperty']> & {
  requestBody?: true
}

/** The active operation property navigation for one reference or embedded operation. */
export const RESPONSE_PROPERTY_TARGET: InjectionKey<ShallowRef<OperationPropertyLink | undefined>> =
  Symbol('response-property-target')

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
      const { operationId, mediaType, requestBody } = property()
      const context = { operationId, mediaType }
      bus.emit(
        event,
        {
          ...payload,
          ...(requestBody ? { requestBodyProperty: context } : { responseProperty: context }),
        },
        emitOptions,
      )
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
  for (const [kind, { operation, mediaType: mediaTypeParam }] of Object.entries(OPERATION_PROPERTY_PARAMS)) {
    const operationId = url.searchParams.get(operation)
    const mediaType = url.searchParams.get(mediaTypeParam)
    if (operationId && mediaType) {
      return {
        operationId,
        mediaType,
        ...(kind === 'request' ? { requestBody: true } : {}),
      }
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
    const { operation, mediaType } = OPERATION_PROPERTY_PARAMS[property.requestBody ? 'request' : 'response']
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

/** Find a legacy schema alias without reusing a canonical DOM ID. */
export const findLegacySchemaAnchor = (root: ParentNode, id: string): HTMLElement | undefined =>
  Array.from(root.querySelectorAll<HTMLElement>('[data-scalar-schema-legacy-anchor]')).find(
    (element) => element.dataset.scalarSchemaLegacyAnchor === id,
  )

/** Resolve a variant bookmark that uses an alternate key to its canonical field. */
export const findAlternateSchemaAnchor = (root: ParentNode, id: string): HTMLElement | undefined =>
  /(?:^|\.)~(?:oneOf|anyOf)-/.test(id)
    ? Array.from(root.querySelectorAll<HTMLElement>('[data-scalar-schema-alternate-anchor]')).find(
        (element) => element.dataset.scalarSchemaAlternateAnchor === id,
      )
    : undefined
