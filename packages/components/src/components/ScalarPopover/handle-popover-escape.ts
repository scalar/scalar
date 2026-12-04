/**
 * Closes an open popover on Escape and returns focus to its button
 *
 * Headless UI only handles Escape when `document.activeElement` is inside the popover. In a shadow
 * root that is the shadow host, so it ignores the key and a dialog around the popover closes instead.
 *
 * Use it for `keydown` on the `PopoverButton`, and {@link handlePopoverPanelKeydown} on the
 * `PopoverPanel`. It runs before the Headless UI handler, which skips events that are already handled.
 */
export const handlePopoverEscape = (event: KeyboardEvent, open: boolean, close: () => void): void => {
  // Escape also cancels an IME composition, which should not close the popover
  if (event.key !== 'Escape' || !open || event.defaultPrevented || event.isComposing) {
    return
  }
  event.preventDefault()
  event.stopPropagation()
  close()
}

/**
 * Calls any `keydown` listeners a consumer passed to the popover, then closes it on Escape
 *
 * Bind this as the only `onKeydown` on the `PopoverPanel`. Vue merges two listeners into an array, and
 * Headless UI silently drops arrays, so adding ours next to the one in `$attrs` would lose both.
 */
export const handlePopoverPanelKeydown = (
  event: KeyboardEvent,
  open: boolean,
  close: () => void,
  listener: unknown,
): void => {
  // Vue passes an array when the consumer adds more than one listener
  for (const callback of [listener].flat()) {
    if (typeof callback === 'function') {
      callback(event)
    }
  }
  handlePopoverEscape(event, open, close)
}
