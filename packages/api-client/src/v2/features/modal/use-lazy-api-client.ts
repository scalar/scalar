import type { AnyEvent, WorkspaceEventBus } from '@scalar/workspace-store/events'
import { type ShallowRef, getCurrentScope, onScopeDispose, shallowRef } from 'vue'

import type { ApiClientModal } from './helpers/create-api-client-modal'

type OpenPayload = Extract<AnyEvent, { event: 'ui:open:client-modal' }>['payload']

/** Load and mount the client only when requested, retaining the latest open intent during loading. */
export const useLazyApiClient = ({
  eventBus,
  load,
  status = shallowRef('idle'),
  present,
}: {
  eventBus: WorkspaceEventBus
  load: () => Promise<() => ApiClientModal | null>
  /** Optional visitor-facing state for the initial download. */
  status?: ShallowRef<'idle' | 'loading' | 'error'>
  /**
   * Optional hook around the delayed opening.
   *
   * It receives the function that opens the freshly mounted client and the payload it opens with,
   * and must call that function. A caller can use it to animate the opening, for example inside a
   * view transition, which it could not do from the click that only started the download.
   */
  present?: (open: () => void, payload: OpenPayload) => void
}): ShallowRef<ApiClientModal | null> => {
  const scope = getCurrentScope()
  const client = shallowRef<ApiClientModal | null>(null)
  let disposed = false
  let loading = false
  let pending: { payload: OpenPayload } | null = null

  const unsubscribeOpen = eventBus.on('ui:open:client-modal', (payload) => {
    pending = { payload }
    status.value = 'loading'
    if (loading) {
      return
    }
    loading = true
    void load()
      .then((createClient) => {
        if (disposed || !pending) {
          return
        }
        client.value = (scope ? scope.run(createClient) : createClient()) ?? null
        if (!client.value) {
          return
        }
        unsubscribeOpen()
        unsubscribeClose()
        // Replay the full event after the modal subscribes, including example and composition selection.
        const { payload } = pending
        const open = (): void => eventBus.emit('ui:open:client-modal', payload)
        if (present) {
          present(open, payload)
        } else {
          open()
        }
      })
      .catch((error: unknown) => {
        if (!disposed && pending) {
          status.value = 'error'
        }
        console.error('[@scalar/api-client] Could not load the API client modal.', error)
      })
      .finally(() => {
        pending = null
        loading = false
        if (status.value === 'loading') {
          status.value = 'idle'
        }
      })
  })
  const unsubscribeClose = eventBus.on('ui:close:client-modal', () => {
    pending = null
    status.value = 'idle'
  })

  onScopeDispose(() => {
    disposed = true
    status.value = 'idle'
    pending = null
    unsubscribeOpen()
    unsubscribeClose()
    client.value?.app.unmount()
  }, true)
  return client
}
