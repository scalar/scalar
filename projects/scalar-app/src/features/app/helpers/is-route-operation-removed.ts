import { getOwnEntry } from '@scalar/helpers/object/get-own-entry'
import { getPathItemOperation } from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

/** Whether a request route lost its operation when the watched collection was rebased. */
export const isRouteOperationRemoved = (
  previousDocument: Pick<OpenApiDocument, 'paths'>,
  document: Pick<OpenApiDocument, 'paths'>,
  path: string,
  method: string,
): boolean => {
  const previousOperation = getResolvedRef(getPathItemOperation(getOwnEntry(previousDocument.paths, path), method))
  const operation = getResolvedRef(getPathItemOperation(getOwnEntry(document.paths, path), method))
  return Boolean(previousOperation && !operation)
}
