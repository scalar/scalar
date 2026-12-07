import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'

/** Elements that can take focus, without the hidden guards Headless UI adds around the panel */
const FOCUSABLE = [
  'a[href]',
  'area[href]',
  'button',
  'iframe',
  'input',
  'select',
  'textarea',
  '[tabindex]',
  '[contenteditable="true"]',
]
  .map((selector) => `${selector}:not(:disabled, [data-headlessui-focus-guard])`)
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
 * Moves focus to the first tabbable control unless focus is already inside the panel.
 */
export const focusFirstInPanel = (panel: HTMLElement): void => {
  const node = panel.getRootNode()
  const root = isShadowRoot(node) ? node : panel.ownerDocument
  if (panel.contains(root.activeElement)) {
    return
  }

  // Positive tabindex values take precedence over controls in the default tab order.
  const tabOrder = (element: HTMLElement): number => (element.tabIndex > 0 ? element.tabIndex : Number.MAX_SAFE_INTEGER)
  const candidates = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE))
    .filter((element) => !element.hasAttribute('tabindex') || element.tabIndex >= 0)
    .sort((first, second) => tabOrder(first) - tabOrder(second))
  for (const element of candidates) {
    element.focus()
    // Hidden elements ignore focus, so continue until one takes it
    if (root.activeElement === element) {
      return
    }
  }
}
