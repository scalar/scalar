type HeaderBounds = Pick<DOMRectReadOnly, 'top' | 'right' | 'bottom' | 'left'>

/** The current and projected geometry of sticky controls, in viewport pixels. */
export type HeaderInsetSurface = {
  actions: readonly DOMRectReadOnly[]
  headers: readonly HeaderBounds[]
  measuredTop: number
  naturalTop: number
  chromeHeight: number
  visibleTop: number
  visibleBottom: number
  minimum: number
}

type ToolbarSurface = HeaderInsetSurface & { bounds: DOMRectReadOnly }

const projectTop = (surface: HeaderInsetSurface, inset: number): number =>
  Math.max(surface.naturalTop, inset + surface.chromeHeight)

// Prefer a fully visible action, then a clear center, then an uncovered edge.
type ActionReachability = 0 | 1 | 2 | 3

const projectActions = (surface: HeaderInsetSurface): ((inset: number) => ActionReachability[]) => {
  const headers = [...surface.headers].sort((a, b) => a.top - b.top)
  const actions = surface.actions.map((action) => {
    const x = action.left + action.width / 2
    return { action, covering: headers.filter((header) => header.left <= x && x < header.right) }
  })

  return (inset) => {
    const surfaceTop = projectTop(surface, inset)
    return actions.map(({ action, covering }): ActionReachability => {
      const top = surfaceTop + action.top - surface.measuredTop
      let cursor = Math.max(surface.visibleTop, top)
      const end = Math.min(surface.visibleBottom, top + action.height)
      if (cursor >= end) {
        return 0
      }

      const center = (cursor + end) / 2
      if (!covering.some((header) => header.top <= center && center < header.bottom)) {
        const fullyVisible = cursor === top && end === top + action.height
        const overlapsHeader = covering.some((header) => header.top < end && header.bottom > cursor)
        return fullyVisible && !overlapsHeader ? 3 : 2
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

const getToolbarObstacle = (toolbar: ToolbarSurface): HeaderBounds => {
  const top = projectTop(toolbar, toolbar.minimum)
  return {
    top: Math.max(toolbar.visibleTop, top),
    bottom: Math.min(toolbar.visibleBottom, top + toolbar.bounds.height),
    left: toolbar.bounds.left,
    right: toolbar.bounds.right,
  }
}

/** Prefer a shared inset with equivalent sidebar reachability that keeps toolbar actions usable. */
export const selectRegisteredHeaderInset = (
  candidates: Iterable<number>,
  navigation: HeaderInsetSurface,
  toolbar?: ToolbarSurface,
): { navigationBottom: number; toolbarBottom?: number } => {
  const projectSharedNavigation = projectActions(navigation)
  const projectIndependentNavigation = toolbar
    ? projectActions({ ...navigation, headers: [...navigation.headers, getToolbarObstacle(toolbar)] })
    : projectSharedNavigation
  const initialNavigation = projectIndependentNavigation(navigation.minimum)
  const projectToolbar = toolbar && projectActions(toolbar)
  const initialToolbar = toolbar && projectToolbar?.(toolbar.minimum)

  let navigationBottom = navigation.minimum
  let navigationScore = reachabilityScore(initialNavigation)
  let sharedBottom = navigation.minimum
  let sharedScore = -1
  for (const candidate of candidates) {
    if (candidate <= navigation.minimum) {
      continue
    }
    const independentActions = projectIndependentNavigation(candidate)
    const independentScore = reachabilityScore(independentActions)
    if (
      (independentScore > navigationScore || (independentScore === navigationScore && candidate > navigationBottom)) &&
      keepsReachableActions(initialNavigation, independentActions)
    ) {
      navigationScore = independentScore
      navigationBottom = candidate
    }
    if (!toolbar || !projectToolbar || !initialToolbar || candidate < toolbar.minimum) {
      continue
    }
    const sharedActions = projectSharedNavigation(candidate)
    const score = reachabilityScore(sharedActions)
    if (
      (score > sharedScore || (score === sharedScore && candidate > sharedBottom)) &&
      keepsReachableActions(initialNavigation, sharedActions) &&
      keepsReachableActions(initialToolbar, projectToolbar(candidate))
    ) {
      sharedScore = score
      sharedBottom = candidate
    }
  }

  if (sharedScore >= navigationScore) {
    return { navigationBottom: sharedBottom, toolbarBottom: sharedBottom }
  }
  return { navigationBottom }
}
