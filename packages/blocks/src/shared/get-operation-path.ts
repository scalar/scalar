import { getOwnEntry } from '@scalar/helpers/object/get-own-entry'
import { getPathItemOperation } from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import { type NodeInput, getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import { isOpenApiDocument } from '@scalar/workspace-store/schemas/type-guards'
import type {
  OpenApiDocument,
  OperationObject,
  PathItemObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { WorkspaceDocument } from '@scalar/workspace-store/schemas/workspace'

/** Find the requested OpenAPI operation along with its path item and owning document. */
export const getOperationPath = (
  document: WorkspaceDocument | undefined,
  path: string,
  method: string,
): { document: OpenApiDocument; pathValue: NodeInput<PathItemObject>; operation: OperationObject } | undefined => {
  if (!isOpenApiDocument(document)) {
    return undefined
  }

  const pathValue = getOwnEntry(document.paths, path)
  const operation = getResolvedRef(getPathItemOperation(pathValue, method))
  if (!pathValue || !operation) {
    return undefined
  }

  return { document, pathValue, operation }
}
