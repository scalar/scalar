/**
 * Whether two items of a wrapping flex row sit on the same line.
 *
 * Items on one line share some vertical space even when they have different
 * heights and are centered, while items on different lines do not overlap.
 */
export const isOnSameLine = (a: Pick<DOMRect, 'top' | 'bottom'>, b: Pick<DOMRect, 'top' | 'bottom'>): boolean =>
  a.top < b.bottom && b.top < a.bottom
