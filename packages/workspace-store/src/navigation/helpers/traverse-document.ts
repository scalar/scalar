import { unpackProxyObject } from '@/helpers/unpack-proxy'
import { type NavigationOptions, getNavigationOptions } from '@/navigation/get-navigation-options'
import type { TagsMap } from '@/navigation/types'
import type { TraversedDocument, TraversedEntry } from '@/schemas/navigation'
import type { OpenApiDocument } from '@/schemas/v3.2/strict/openapi-document'

import { disambiguateEndpointIds } from './disambiguate-endpoint-ids'
import { traverseDescription } from './traverse-description'
import { traversePaths } from './traverse-paths'
import { traverseSchemas } from './traverse-schemas'
import { getTagNavigation, traverseTags } from './traverse-tags'
import { traverseWebhooks } from './traverse-webhooks'

/**
 * Traverses an OpenAPI Document to generate navigation structure and metadata.
 *
 * This function processes the OpenAPI document to create:
 * - A hierarchical navigation structure for the sidebar
 * - A mapping of IDs to titles for mobile header navigation
 * - Tag-based organization of operations and webhooks
 * - Optional schema/model documentation
 */
export const traverseDocument = (documentName: string, document: OpenApiDocument, options?: NavigationOptions) => {
  const { hideModels, modelsSectionLabel, tagsSorter, operationsSorter, generateId, operationTitleSource } =
    getNavigationOptions(documentName, options)

  const documentId = generateId({
    type: 'document',
    info: document.info,
    name: documentName,
  })

  /** Map of tags and their entries */
  const tagsMap: TagsMap = new Map(
    document.tags?.map((tag) => [
      tag.name ?? 'Untitled Tag',
      { id: generateId({ type: 'tag', tag, parentId: documentId }), parentId: documentId, tag, entries: [] },
    ]) ?? [],
  )

  /** Generate entries for the document info description field */
  const entries: TraversedEntry[] = traverseDescription({
    generateId,
    parentId: documentId,
    info: document.info,
  })

  /** Traverse all the document path  */
  const { untaggedOperations } = traversePaths({
    document,
    tagsMap,
    generateId,
    documentId,
    operationTitleSource,
  })

  const untaggedWebhooksParentId = generateId({
    type: 'webhook',
    name: '',
    parentId: documentId,
  })

  const untaggedWebhooks = traverseWebhooks({
    document,
    generateId,
    tagsMap,
    untaggedWebhooksParentId,
    documentId,
  })

  // Collect the standalone models early so their actual IDs are available during allocation.
  const untaggedModels =
    !hideModels && document.components?.schemas
      ? traverseSchemas({
          documentId,
          document,
          generateId,
          tagsMap,
        })
      : []
  const modelsId = untaggedModels.length ? generateId({ type: 'model', parentId: documentId }) : undefined

  const tagNavigation = getTagNavigation({ document, tagsMap, documentId, generateId })
  disambiguateEndpointIds(
    [...untaggedOperations, ...untaggedWebhooks],
    tagNavigation.visibleTags,
    [
      documentId,
      ...entries.map((entry) => entry.id),
      ...tagNavigation.groupIds,
      ...(untaggedWebhooks.length ? [untaggedWebhooksParentId] : []),
      ...(modelsId ? [modelsId, ...untaggedModels.map((entry) => entry.id)] : []),
    ],
    generateId,
  )

  const tagsEntries = traverseTags({
    document,
    tagsMap,
    documentId,
    options: { tagsSorter, operationsSorter, generateId },
    tagNavigation,
  })

  // Add tagged operations, webhooks and tagGroups
  entries.push(...tagsEntries)
  // Add untagged operations
  entries.push(...untaggedOperations)

  // Add untagged webhooks
  if (untaggedWebhooks.length) {
    entries.push({
      type: 'tag',
      id: untaggedWebhooksParentId,
      title: 'Webhooks',
      name: 'Webhooks',
      children: untaggedWebhooks,
      isGroup: false,
      isWebhooks: true,
    })
  }

  if (modelsId) {
    entries.push({
      type: 'models',
      id: modelsId,
      title: modelsSectionLabel,
      name: modelsSectionLabel,
      children: untaggedModels,
    })
  }

  const sortOrder = document['x-scalar-order']

  if (sortOrder?.length && entries.length > 1) {
    // The first occurrence sets the rank, even when multiple entries share a custom slug.
    const rank = new Map<string, number>()
    for (const id of sortOrder) {
      if (!rank.has(id)) {
        rank.set(id, rank.size)
      }
    }

    const unlisted = rank.size
    entries.sort((a, b) => (rank.get(a.id) ?? unlisted) - (rank.get(b.id) ?? unlisted))
  }

  // Now update the sort order of the entries
  document['x-scalar-order'] = unpackProxyObject(entries.map((entry) => entry.id))

  const documentTitle = document.info?.title?.trim() || 'Untitled Document'

  return {
    id: documentId,
    type: 'document',
    title: documentTitle,
    name: documentName,
    children: entries,
    icon: document['x-scalar-icon'],
  } satisfies TraversedDocument
}
