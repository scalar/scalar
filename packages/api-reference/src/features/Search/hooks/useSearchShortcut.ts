import type { ModalState } from '@scalar/components/modal'
import { isMacOS } from '@scalar/helpers/general/is-mac-os'
import { onBeforeUnmount, onMounted } from 'vue'

/** Default key shown on Search buttons and used by the shortcut listener. */
export const DEFAULT_SEARCH_HOT_KEY = 'k'

/** Toggle Search from its owning DOM root, or from the window for a standalone reference. */
export const useSearchShortcut = (
  target: ShadowRoot | Window | undefined,
  getHotKey: () => string | undefined,
  modalState: ModalState,
  canHandleHotKey: () => boolean = () => true,
): void => {
  const handleHotKey = (event: Event): void => {
    if (
      event instanceof KeyboardEvent &&
      (isMacOS() ? event.metaKey : event.ctrlKey) &&
      event.key === getHotKey() &&
      canHandleHotKey()
    ) {
      event.preventDefault()
      event.stopPropagation()

      if (modalState.open) {
        modalState.hide()
      } else {
        modalState.show()
      }
    }
  }

  onMounted(() => target?.addEventListener('keydown', handleHotKey))
  onBeforeUnmount(() => target?.removeEventListener('keydown', handleHotKey))
}
