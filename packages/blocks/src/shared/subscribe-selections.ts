import type { WorkspaceStore } from '@scalar/workspace-store/client'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import { generateClientMutators } from '@scalar/workspace-store/mutators'

/** Persist block selections in the workspace so other blocks can follow them. */
export const subscribeSelections = (eventBus: WorkspaceEventBus, getStore: () => WorkspaceStore): (() => void) => {
  const unsubscribeClient = eventBus.on('workspace:update:selected-client', (selection) =>
    generateClientMutators(getStore()).workspace().workspace.updateSelectedClient(selection),
  )
  const unsubscribeExample = eventBus.on('workspace:update:selected-example', (selection) =>
    generateClientMutators(getStore()).workspace().workspace.updateSelectedExample(selection),
  )

  return () => {
    unsubscribeClient()
    unsubscribeExample()
  }
}
