import { getOwnEntry } from '@scalar/helpers/object/get-own-entry'
import { getPathItemOperation } from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import { type NodeInput, getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import { isOpenApiDocument } from '@scalar/workspace-store/schemas/type-guards'
import type { OpenApiDocument, PathItemObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { WorkspaceDocument } from '@scalar/workspace-store/schemas/workspace'

/** Finds the path item only when it contains the requested OpenAPI operation. */
export const getOperationPath = (
  document: WorkspaceDocument | undefined,
  path: string,
  method: string,
): { document: OpenApiDocument; pathValue: NodeInput<PathItemObject> } | undefined => {
  if (!isOpenApiDocument(document)) {
    return undefined
  }

  const pathValue = getOwnEntry(document.paths, path)
  if (!pathValue || !getResolvedRef(getPathItemOperation(pathValue, method))) {
    return undefined
  }

  return { document, pathValue }
}
