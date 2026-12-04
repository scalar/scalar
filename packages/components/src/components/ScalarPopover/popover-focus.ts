import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'

/** Elements that can take focus, without the hidden guards Headless UI adds around the panel */
const FOCUSABLE = ['a[href]', 'button', 'input', 'select', 'textarea', '[tabindex]', '[contenteditable="true"]']
  .map((selector) => `${selector}:not([tabindex="-1"], :disabled, [data-headlessui-focus-guard])`)
  .join(',')

/**
 * Focuses the popover button before a click opens the popover
 *
 * Headless UI opens the popover first and focuses the button second. When focus enters a shadow root,
 * the window only sees the shadow host receive it, so Headless UI treats that as focus leaving the
 * popover and closes it again.
 *
 * It does nothing while the popover is open. Moving focus out of the panel can close it, and the
 * click would then open it again.
 */
export const focusButtonBeforeOpening = (event: MouseEvent, open: boolean): void => {
  if (!open && event.currentTarget instanceof HTMLElement) {
    event.currentTarget.focus()
  }
}

/**
 * Moves focus to the first focusable element of a panel in a shadow root
 *
 * Headless UI focuses one element after the other until `document.activeElement` matches. In a shadow
 * root that is always the shadow host, so it ends up on the last element. Call this after it has run.
 */
export const focusFirstInShadowRoot = (panel: HTMLElement): void => {
  const root = panel.getRootNode()
  if (!isShadowRoot(root)) {
    return
  }

  for (const element of panel.querySelectorAll<HTMLElement>(FOCUSABLE)) {
    element.focus()
    // Hidden elements ignore focus, so continue until one takes it
    if (root.activeElement === element) {
      return
    }
  }
}
