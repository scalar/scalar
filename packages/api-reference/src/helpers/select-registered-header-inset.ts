/** The current and projected geometry of sticky controls, in viewport pixels. */
export type HeaderInsetSurface = {
  actions: readonly DOMRectReadOnly[]
  headers: readonly DOMRectReadOnly[]
  measuredTop: number
  naturalTop: number
  chromeHeight: number
  visibleTop: number
  visibleBottom: number
  minimum: number
}

const projectActions = (surface: HeaderInsetSurface): ((inset: number) => boolean[]) => {
  const headers = [...surface.headers].sort((a, b) => a.top - b.top)

  return (inset) => {
    const surfaceTop = Math.max(surface.naturalTop, inset + surface.chromeHeight)
    return surface.actions.map((action) => {
      const top = surfaceTop + action.top - surface.measuredTop
      const x = action.left + action.width / 2
      let cursor = Math.max(surface.visibleTop, top)
      const end = Math.min(surface.visibleBottom, top + action.height)
      if (cursor >= end) {
        return false
      }

      // Advance the hit point past overlapping bars until a visible gap is available.
      for (const header of headers) {
        if (header.left > x || header.right <= x || header.bottom <= cursor) {
          continue
        }
        if (header.top > cursor) {
          return true
        }
        cursor = header.bottom
        if (cursor >= end) {
          return false
        }
      }
      return true
    })
  }
}

const keepsReachableActions = (initial: boolean[], projected: boolean[]): boolean =>
  initial.every((reachable, index) => !reachable || projected[index])

/** Prefer a shared inset when it makes as many sidebar actions reachable and keeps the toolbar usable. */
export const selectRegisteredHeaderInset = (
  candidates: Iterable<number>,
  navigation: HeaderInsetSurface,
  toolbar?: HeaderInsetSurface,
): { navigationBottom: number; toolbarBottom?: number } => {
  const projectNavigation = projectActions(navigation)
  const initialNavigation = projectNavigation(navigation.minimum)
  const projectToolbar = toolbar && projectActions(toolbar)
  const initialToolbar = toolbar && projectToolbar?.(toolbar.minimum)

  let navigationBottom = navigation.minimum
  let navigationCount = initialNavigation.filter(Boolean).length
  let sharedBottom = navigation.minimum
  let sharedCount = -1
  for (const candidate of candidates) {
    if (candidate <= navigation.minimum || (toolbar && candidate < toolbar.minimum)) {
      continue
    }
    const actions = projectNavigation(candidate)
    if (!keepsReachableActions(initialNavigation, actions)) {
      continue
    }
    const count = actions.filter(Boolean).length
    if (count > navigationCount || (count === navigationCount && candidate > navigationBottom)) {
      navigationCount = count
      navigationBottom = candidate
    }
    if (
      projectToolbar &&
      initialToolbar &&
      (count > sharedCount || (count === sharedCount && candidate > sharedBottom)) &&
      keepsReachableActions(initialToolbar, projectToolbar(candidate))
    ) {
      sharedCount = count
      sharedBottom = candidate
    }
  }

  if (sharedCount === navigationCount) {
    return { navigationBottom: sharedBottom, toolbarBottom: sharedBottom }
  }
  return { navigationBottom }
}
