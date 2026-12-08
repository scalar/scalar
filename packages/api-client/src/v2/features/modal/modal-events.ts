import type { ModalState } from '@scalar/components/modal'
import type { AuthenticationConfiguration } from '@scalar/types/api-reference'
import type { WorkspaceStore } from '@scalar/workspace-store/client'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import type { TraversedEntry } from '@scalar/workspace-store/schemas/navigation'
import { isOpenApiDocument } from '@scalar/workspace-store/schemas/type-guards'
import { type Ref, ref, watch } from 'vue'

import type { UseModalSidebarReturn } from '@/v2/features/modal/hooks/use-modal-sidebar'
import { initializeWorkspaceEventHandlers } from '@/v2/workspace-events'

// Frozen so this shared fallback cannot be mutated in place, which would leak a stale selection into
// every future open that falls back to empty. Callers only ever reassign the ref, never mutate it.
const EMPTY_REQUEST_BODY_COMPOSITION_SELECTION: Record<string, number> = Object.freeze({})

/** The request an open modal shows, by which whoever opened it can recognize it */
export type ModalRequest = {
  /** The HTTP method, as the document spells it */
  method: string | undefined
  /** The path of the operation, or the name of a webhook */
  path: string | undefined
}

/**
 * A hook around closing the modal, for a page that animates the modal away itself.
 *
 * It runs when the open modal is asked to close (Escape, a click on the backdrop, its close buttons
 * or `ui:close:client-modal`), and receives the function that closes the modal and the request the
 * modal shows. It can defer calling the function, for example until a view transition has captured
 * the open client, and the modal stays open until then.
 *
 * - While the hook holds a close, asking again does not run it again. The event bus still announces
 *   each request, and it announces the first one before the modal has closed.
 * - The function closes the modal once. It does nothing after that, or once the modal has been
 *   closed or opened again in another way (`ui:open:client-modal`, `open()` or `modalState`): a
 *   close that waited never undoes a newer open, and never holds up the next close.
 * - A hook that throws closes the modal at once.
 * - `modalState.hide()` closes the modal without the hook.
 */
export type ModalDismissHook = (close: () => void, request: ModalRequest) => void

export function initializeModalEvents({
  eventBus,
  isSidebarOpen,
  requestBodyCompositionSelection,
  sidebarState,
  modalState,
  store,
  getConfiguredSecuritySchemes,
  dismiss,
  openRequests,
}: {
  eventBus: WorkspaceEventBus
  isSidebarOpen: Ref<boolean>
  requestBodyCompositionSelection: Ref<Record<string, number>>
  sidebarState: UseModalSidebarReturn
  modalState: ModalState
  store: WorkspaceStore
  getConfiguredSecuritySchemes?: () => AuthenticationConfiguration['securitySchemes']
  /**
   * Optional hook around closing, with the request the modal shows already bound (see
   * `ModalDismissHook` above, and `dismiss` in create-api-client-modal.ts).
   */
  dismiss?: (close: () => void) => void
  /** Counts the opens that do not come over the event bus (`open()` in create-api-client-modal.ts) */
  openRequests?: Ref<number>
}) {
  /*
   * A close the hook holds only goes through while no open has come since: the open is the newer
   * request. Opens are counted rather than flagged, so a close from before cannot be mistaken for
   * one from after.
   */
  let opens = 0
  /** The close the hook holds and has not used yet, which stands in for any request to close */
  let heldClose: (() => void) | undefined

  /** Lets go of the close the hook holds. Once the modal opens again, that close does nothing. */
  const releaseHeldClose = ({ isOpening }: { isOpening: boolean }): void => {
    heldClose = undefined
    if (isOpening) {
      opens += 1
    }
  }

  // The modal also opens and closes without the event bus, through `open()` and `modalState`, and a
  // close held across that would hold up every request to close the modal that comes after it
  watch(
    () => modalState.open,
    (isOpen) => releaseHeldClose({ isOpening: isOpen }),
    { flush: 'sync' },
  )
  if (openRequests) {
    watch(openRequests, () => releaseHeldClose({ isOpening: true }), { flush: 'sync' })
  }

  /** Initialize workspace event handlers */
  initializeWorkspaceEventHandlers({
    getConfiguredSecuritySchemes,
    eventBus,
    store: ref(store),
    hooks: {
      'operation:create:draft-example': {
        onAfterExecute: ({ documentName, meta: { path, method }, exampleName }): void => {
          // The new example must be in the sidebar before its location can be selected.
          store.buildSidebar(documentName)
          const entry = sidebarState.getEntryByLocation({
            document: documentName,
            path,
            method,
            example: exampleName,
          })
          if (entry) {
            sidebarState.handleSelectItem(entry.id)
          }
        },
      },
    },
  })

  //------------------------------------------------------------------------------------
  // Navigation Event Handlers
  //------------------------------------------------------------------------------------
  eventBus.on('scroll-to:nav-item', ({ id }) => sidebarState.handleSelectItem(id))

  //------------------------------------------------------------------------------------
  // UI Related Event Handlers
  //------------------------------------------------------------------------------------
  eventBus.on('ui:toggle:sidebar', () => (isSidebarOpen.value = !isSidebarOpen.value))
  eventBus.on('ui:close:client-modal', () => {
    // A modal that is closed already has nothing to hand over to the hook
    if (!dismiss || !modalState.open) {
      modalState.hide()
      return
    }

    // The close the hook holds already is the one this asks for
    if (heldClose) {
      return
    }

    const opensWhenAsked = opens
    let isUsed = false
    const close = (): void => {
      if (isUsed) {
        return
      }
      isUsed = true
      // A close from before a newer open must not let go of the one the hook holds now
      if (heldClose === close) {
        heldClose = undefined
      }

      if (opens === opensWhenAsked) {
        modalState.hide()
      }
    }

    heldClose = close

    try {
      dismiss(close)
    } catch (error) {
      // The dialog no longer closes by itself, and the event bus only logs what a listener throws
      close()
      throw error
    }
  })
  eventBus.on('ui:open:client-modal', (payload) => {
    // A close the hook still holds is called off: this open is the newer request
    releaseHeldClose({ isOpening: true })

    // Every open re-establishes the selection (falling back to empty), so the modal no longer needs
    // to reset it on close.
    const nextRequestBodyCompositionSelection: Record<string, number> =
      payload && 'requestBodyCompositionSelection' in payload && payload.requestBodyCompositionSelection
        ? payload.requestBodyCompositionSelection
        : EMPTY_REQUEST_BODY_COMPOSITION_SELECTION

    // Just open the modal
    if (!payload) {
      requestBodyCompositionSelection.value = nextRequestBodyCompositionSelection
      modalState.show()
      return
    }

    const previousSelectedId = sidebarState.state.selectedItem.value

    // We route to the exact ID
    if ('id' in payload && payload.id) {
      let targetId = payload.id

      // If exampleName is provided, try to find the specific example entry
      if ('exampleName' in payload && payload.exampleName) {
        const operationEntry = sidebarState.state.getEntryById(payload.id)

        // Try to find the specific example in the operation's children
        if (operationEntry && 'children' in operationEntry && operationEntry.children) {
          const exampleEntry = operationEntry.children.find(
            (child: TraversedEntry) => child.type === 'example' && child.name === payload.exampleName,
          )
          if (exampleEntry) {
            targetId = exampleEntry.id
          }
        }
      }

      sidebarState.handleSelectItem(targetId)
    }
    // We must find the ID first from the entries
    else if ('method' in payload && 'path' in payload) {
      const activeDoc = store.workspace.activeDocument
      sidebarState.handleSelectItem(
        sidebarState.getEntryByLocation({
          document: isOpenApiDocument(activeDoc) ? (activeDoc['x-scalar-navigation']?.id ?? '') : '',
          path: payload.path,
          method: payload.method,
          example: payload.exampleName,
        })?.id ?? '',
      )
    }

    // Apply the selection after routing so the request body compares it with the selection used
    // for this operation, rather than briefly resetting the operation that was previously open.
    // Reopening the entry already on screen routes nowhere, so a new selection would read as a
    // manual branch switch and discard the edited body.
    const isReopeningVisibleEntry = modalState.open && sidebarState.state.selectedItem.value === previousSelectedId

    if (!isReopeningVisibleEntry) {
      requestBodyCompositionSelection.value = nextRequestBodyCompositionSelection
    }

    modalState.show()
  })
}
