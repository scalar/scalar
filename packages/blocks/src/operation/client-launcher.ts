import type { AnyEvent } from '@scalar/workspace-store/events'
import { type InjectionKey, type Ref, type ShallowRef, inject } from 'vue'

/** What `ui:open:client-modal` carries: the request to show, with its example and body selection */
export type ClientOpenPayload = Extract<AnyEvent, { event: 'ui:open:client-modal' }>['payload']

/** Download state of the API client, which only loads the first time it is asked for */
export type ClientLoadingStatus = 'idle' | 'loading' | 'error'

/**
 * Opens the API client for a request and tells the control that asked how the download is going.
 *
 * The API reference provides one to the Test Request buttons of its operations (see `client-launcher.ts` in
 * @scalar/api-reference). A block rendered on its own has none, and its buttons only emit
 * `ui:open:client-modal`.
 */
export type ClientLauncher = {
  /** Download state of the API client */
  status: Readonly<Ref<ClientLoadingStatus>>
  /** The control whose press the client is being downloaded for, so only that one shows the wait */
  origin: Readonly<ShallowRef<HTMLElement | null>>
  /**
   * Opens the client on a request. When `origin` sits in a request bar, the client's address bar
   * grows out of that bar.
   */
  open: (payload: ClientOpenPayload, origin?: HTMLElement | null) => void
}

export const CLIENT_LAUNCHER_SYMBOL: InjectionKey<ClientLauncher> = Symbol('scalar-client-launcher')

/** The launcher of the surrounding API reference, or null for a button rendered on its own */
export const useClientLauncher = (): ClientLauncher | null => inject(CLIENT_LAUNCHER_SYMBOL, null)
