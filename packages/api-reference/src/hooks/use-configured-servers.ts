import { isObjectEqual } from '@scalar/helpers/object/is-object-equal'
import type { WorkspaceStore } from '@scalar/workspace-store/client'
import { deepClone } from '@scalar/workspace-store/helpers/deep-clone'
import { isOpenApiDocument } from '@scalar/workspace-store/schemas/type-guards'
import { type MaybeRefOrGetter, toValue, watch } from 'vue'

import type { NormalizedConfiguration } from '@/helpers/normalize-configurations'
import { getRestoredServerSelection } from '@/helpers/restore-scoped-server-selections'

/** Keep configured servers in the client document so variable edits target the displayed servers. */
export const useConfiguredServers = ({
  configurations,
  sourceStore,
  clientStore,
}: {
  configurations: MaybeRefOrGetter<Record<string, NormalizedConfiguration>>
  sourceStore: WorkspaceStore
  clientStore: WorkspaceStore
}): void => {
  watch(
    () =>
      Object.values(toValue(configurations)).map(({ slug, config }) => ({
        slug,
        // Snapshot the input so in-place config updates can be compared without tracking user edits.
        // Every getter run synchronously clones all configured servers across documents; keep this cost in mind
        // for workspaces with many documents, even though typical configurations contain only a few servers.
        servers: deepClone(config.servers),
        baseServerUrl: config.baseServerURL,
        document: clientStore.workspace.documents[slug],
      })),
    (entries, previousEntries = []) => {
      for (const { slug, servers, document } of entries) {
        if (!isOpenApiDocument(document)) {
          continue
        }
        const previous = previousEntries.find((entry) => entry.slug === slug)
        if (previous?.document === document && isObjectEqual(previous.servers, servers)) {
          continue
        }
        if (servers === undefined && previous?.servers === undefined) {
          continue
        }

        const source = servers === undefined ? sourceStore.workspace.documents[slug] : undefined
        const nextServers = servers ?? (isOpenApiDocument(source) ? source.servers : undefined)
        // A configuration-only update can replace the list without reloading the document.
        // Resolve the saved choice against the old list before the new list can claim its key.
        if (previous?.document === document && document['x-scalar-selected-server'] !== undefined) {
          document['x-scalar-selected-server'] = getRestoredServerSelection(document, nextServers, {
            allowSchemelessHost: previous.servers !== undefined,
            baseServerUrl: previous.baseServerUrl,
            documentUrl: document['x-scalar-original-source-url'],
          })
        }

        // Do not share variables with the caller's configuration or the comparison snapshot.
        document.servers = deepClone(nextServers)
      }
    },
    // ApiReference.vue's addDocument reconciles the selection immediately after adding the client document.
    // Apply overrides synchronously so initial loads and live updates select from the configured servers.
    { immediate: true, flush: 'sync' },
  )
}
