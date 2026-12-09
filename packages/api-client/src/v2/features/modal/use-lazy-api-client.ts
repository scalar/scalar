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
   * and can defer calling it, for example until a view transition captures its starting state.
   * The function does nothing after another open, a close, or disposal.
   */
  present?: (open: () => void, payload: OpenPayload) => void
}): ShallowRef<ApiClientModal | null> => {
  const scope = getCurrentScope()
  const client = shallowRef<ApiClientModal | null>(null)
  let disposed = false
  let loading = false
  let pending: { payload: OpenPayload } | null = null

  const stopListening = (): void => {
    pending = null
    unsubscribeOpen()
    unsubscribeClose()
  }

  const unsubscribeOpen = eventBus.on('ui:open:client-modal', (payload) => {
    if (client.value) {
      // The mounted client handles this newer request. The delayed opening is obsolete.
      stopListening()
      return
    }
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
        const request = pending
        if (!request) {
          stopListening()
          return
        }

        const { payload } = request
        const open = (): void => {
          if (pending !== request) {
            return
          }
          stopListening()
          // Replay the full event, including example and composition selection.
          eventBus.emit('ui:open:client-modal', payload)
        }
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
        if (client.value) {
          stopListening()
        }
        console.error('[@scalar/api-client] Could not load the API client modal.', error)
      })
      .finally(() => {
        if (!client.value) {
          pending = null
        }
        loading = false
        if (status.value === 'loading') {
          status.value = 'idle'
        }
      })
  })
  const unsubscribeClose = eventBus.on('ui:close:client-modal', () => {
    pending = null
    if (client.value) {
      stopListening()
    }
    status.value = 'idle'
  })

  onScopeDispose(() => {
    disposed = true
    status.value = 'idle'
    stopListening()
    client.value?.app.unmount()
  }, true)
  return client
}
