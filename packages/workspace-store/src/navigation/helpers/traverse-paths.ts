import { escapeJsonPointer } from '@scalar/json-magic/helpers/escape-json-pointer'

import {
  forEachPathItemOperation,
  getPathItemOperationKey,
  getResolvedPathItem,
} from '@/helpers/for-each-path-item-operation'
import { getPathEntries } from '@/helpers/get-path-entries'
import { getResolvedRef, mergeSiblingReferences } from '@/helpers/get-resolved-ref'
import { isHidden } from '@/helpers/is-hidden'
import { traverseOperationExamples } from '@/navigation/helpers/traverse-examples'
import type { OperationTitleSource, TagsMap, TraverseSpecOptions } from '@/navigation/types'
import { combineParams } from '@/request-example/context/helpers/combine-params'
import { getXBadges } from '@/schemas/extensions/get-x-badges'
import { XScalarStabilityValues } from '@/schemas/extensions/operation'
import type { ParentTag, TraversedExample, TraversedOperation } from '@/schemas/navigation'
import type { OpenApiDocument, OperationObject } from '@/schemas/v3.2/strict/openapi-document'

import { getNavigationTagNames } from './get-navigation-tag-names'
import { getTag } from './get-tag'

export const isDeprecatedOperation = (operation: OperationObject) => {
  return operation.deprecated || operation['x-scalar-stability'] === XScalarStabilityValues.Deprecated
}

/**
 * Creates a traversed operation entry from an OpenAPI operation object.
 *
 * @param ref - JSON pointer reference to the operation in the OpenAPI document
 * @param operation - The OpenAPI operation object
 * @param method - HTTP method of the operation
 * @param path - API path of the operation, defaults to 'Unknown'
 * @param tag - Tag object associated with the operation
 * @param entitiesMap - Map to store operation IDs and titles for mobile header navigation
 * @param getOperationId - Function to generate unique IDs for operations
 * @returns A traversed operation entry with ID, title, path, method and reference
 */
const createOperationEntry = ({
  ref,
  operation,
  method,
  path,
  generateId,
  parentId,
  parentTag,
  operationTitleSource,
  exampleKeys,
}: {
  ref: string
  operation: OperationObject
  method: string
  path: string
  parentTag?: ParentTag
  generateId: TraverseSpecOptions['generateId']
  parentId: string
  operationTitleSource?: OperationTitleSource
  exampleKeys: ReadonlySet<string>
}): TraversedOperation => {
  const id = generateId({
    type: 'operation',
    operation,
    parentTag,
    method: method,
    path: path,
    parentId: parentId,
  })
  const title = operationTitleSource !== 'path' && operation.summary?.trim() ? operation.summary : path

  const isDeprecated = isDeprecatedOperation(operation)
  const badges = getXBadges(operation)

  const examples: TraversedExample[] = [...exampleKeys].map((example) => ({
    type: 'example',
    id: generateId({
      type: 'example',
      parentId: id,
      name: example,
    }),
    title: example,
    name: example,
  }))

  const entry = {
    id,
    title,
    path,
    method,
    ref,
    type: 'operation',
    ...(operation.operationId ? { operationId: operation.operationId } : {}),
    isDeprecated,
    ...(badges ? { badges } : {}),
    children: examples.length ? examples : undefined,
  } satisfies TraversedOperation

  return entry
}

/**
 * Traverses the paths in an OpenAPI document to build a map of operations organized by tags.
 *
 * This function processes each path and its operations to:
 * - Filter out internal operations (marked with x-internal) and operations to ignore (marked with x-scalar-ignore)
 * - Group operations by their tags
 * - Collect operations without tags to be added at the document level
 * - Generate unique references and IDs for each operation
 *
 * TODO: filter out internal and scalar-ignore tags
 *
 * @param content - The OpenAPI document to traverse
 * @param tagsDict - Dictionary mapping tag names to their OpenAPI tag objects
 * @param entitiesMap - Map to store operation IDs and titles for mobile header navigation
 * @param getOperationId - Function to generate unique IDs for operations
 * @returns Object containing the tagsMap and an array of untagged operations
 */
export const traversePaths = ({
  document,
  tagsMap,
  generateId,
  documentId,
  operationTitleSource,
}: {
  document: OpenApiDocument
  /** Map of tags and their entries */
  tagsMap: TagsMap
  /** Function used to generate unique IDs for operations */
  generateId: TraverseSpecOptions['generateId']
  /** Document ID */
  documentId: string
  /** Whether to use the operation summary or the operation path for sidebar titles */
  operationTitleSource?: OperationTitleSource
}): { untaggedOperations: TraversedOperation[] } => {
  const untaggedOperations: TraversedOperation[] = []

  // Traverse paths
  getPathEntries(document.paths).forEach(([path, pathItemRef]) => {
    const pathItem = getResolvedPathItem(pathItemRef)
    const pathParameters = pathItem?.parameters
    forEachPathItemOperation(pathItem, (method, operationRef) => {
      const operation = getResolvedRef(operationRef, mergeSiblingReferences)
      if (!operation) {
        return
      }

      // Skip if the operation is internal or scalar-ignore
      if (isHidden(operation)) {
        return
      }

      const ref = `#/paths/${escapeJsonPointer(path)}/${getPathItemOperationKey(method)}`
      const exampleKeys = new Set(traverseOperationExamples(operation))
      if (pathParameters?.length) {
        const parameters = combineParams(pathParameters, operation.parameters)
        // Keep the existing default example when inherited examples add new choices.
        for (const key of traverseOperationExamples({ parameters })) {
          exampleKeys.add(key)
        }
      }

      // Traverse tags
      const navigationTags = getNavigationTagNames(document, operation.tags, tagsMap)
      if (navigationTags.length) {
        navigationTags.forEach((tagName: string) => {
          const { tag, id: tagId } = getTag({
            tagsMap,
            name: tagName,
            documentId,
            generateId,
          })
          tagsMap.get(tagName)?.entries.push(
            createOperationEntry({
              ref,
              operation,
              method,
              path,
              parentTag: { tag, id: tagId },
              generateId,
              parentId: tagId,
              operationTitleSource,
              exampleKeys,
            }),
          )
        })
      } else {
        // Collect operations without tags (no parentTag)
        untaggedOperations.push(
          createOperationEntry({
            ref,
            operation,
            method,
            path,
            generateId,
            parentId: documentId,
            operationTitleSource,
            exampleKeys,
          }),
        )
      }
    })
  })

  return { untaggedOperations }
}
