/** Resolve a block's mount target before creating its Vue app. */
export const resolveMountElement = (el: HTMLElement | string): Element => {
  const element = typeof el === 'string' ? document.querySelector(el) : el
  if (!element) {
    throw new Error(`Element not found: ${el}`)
  }
  return element
}

/**
 * Scope the block's styles and optionally force a color mode.
 * Omitting darkMode lets the block inherit the host theme.
 */
export const getWrapperClass = (darkMode: boolean | undefined): string => {
  if (darkMode === true) {
    return 'scalar-app dark-mode'
  }
  if (darkMode === false) {
    return 'scalar-app light-mode'
  }
  return 'scalar-app'
}
