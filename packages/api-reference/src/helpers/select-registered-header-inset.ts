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

// Actions can be blocked, have only an uncovered edge, or have a clear center.
type ActionReachability = 0 | 1 | 2

const projectActions = (surface: HeaderInsetSurface): ((inset: number) => ActionReachability[]) => {
  const headers = [...surface.headers].sort((a, b) => a.top - b.top)
  const actions = surface.actions.map((action) => {
    const x = action.left + action.width / 2
    return { action, covering: headers.filter((header) => header.left <= x && x < header.right) }
  })

  return (inset) => {
    const surfaceTop = Math.max(surface.naturalTop, inset + surface.chromeHeight)
    return actions.map(({ action, covering }): ActionReachability => {
      const top = surfaceTop + action.top - surface.measuredTop
      let cursor = Math.max(surface.visibleTop, top)
      const end = Math.min(surface.visibleBottom, top + action.height)
      if (cursor >= end) {
        return 0
      }

      const center = (cursor + end) / 2
      if (!covering.some((header) => header.top <= center && center < header.bottom)) {
        return 2
      }

      // Advance the hit point past overlapping bars until a visible gap is available.
      for (const header of covering) {
        if (header.bottom <= cursor) {
          continue
        }
        if (header.top > cursor) {
          return 1
        }
        cursor = header.bottom
        if (cursor >= end) {
          return 0
        }
      }
      return 1
    })
  }
}

const keepsReachableActions = (initial: ActionReachability[], projected: ActionReachability[]): boolean =>
  initial.every((reachable, index) => (projected[index] ?? 0) >= reachable)

const reachabilityScore = (actions: ActionReachability[]): number =>
  actions.reduce<number>((score, action) => score + action, 0)

/** Prefer a shared inset with equivalent sidebar reachability that keeps toolbar actions usable. */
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
  let navigationScore = reachabilityScore(initialNavigation)
  let sharedBottom = navigation.minimum
  let sharedScore = -1
  for (const candidate of candidates) {
    if (candidate <= navigation.minimum || (toolbar && candidate < toolbar.minimum)) {
      continue
    }
    const actions = projectNavigation(candidate)
    if (!keepsReachableActions(initialNavigation, actions)) {
      continue
    }
    const score = reachabilityScore(actions)
    if (score > navigationScore || (score === navigationScore && candidate > navigationBottom)) {
      navigationScore = score
      navigationBottom = candidate
    }
    if (
      projectToolbar &&
      initialToolbar &&
      (score > sharedScore || (score === sharedScore && candidate > sharedBottom)) &&
      keepsReachableActions(initialToolbar, projectToolbar(candidate))
    ) {
      sharedScore = score
      sharedBottom = candidate
    }
  }

  if (sharedScore === navigationScore) {
    return { navigationBottom: sharedBottom, toolbarBottom: sharedBottom }
  }
  return { navigationBottom }
}
