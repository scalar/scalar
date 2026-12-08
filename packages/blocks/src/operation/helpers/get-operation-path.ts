import { getOwnEntry } from '@scalar/helpers/object/get-own-entry'
import { getPathItemOperation } from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import { isOpenApiDocument } from '@scalar/workspace-store/schemas/type-guards'
import type { WorkspaceDocument } from '@scalar/workspace-store/schemas/workspace'

/** Finds the path item only when it contains the requested OpenAPI operation. */
export const getOperationPath = (document: WorkspaceDocument | undefined, path: string, method: string) => {
  if (!isOpenApiDocument(document)) {
    return undefined
  }

  const pathValue = getOwnEntry(document.paths, path)
  if (getResolvedRef(getPathItemOperation(pathValue, method))) {
    return { document, pathValue }
  }

  return undefined
}
