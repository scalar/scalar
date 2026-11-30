import type { XBadge } from '@scalar/workspace-store/schemas/extensions/operation'

/**
 * Picks the `x-badges` for one position around an operation title.
 *
 * Badges without a position count as `after`, which is the documented default.
 */
export const filterXBadges = (badges: unknown, position: 'before' | 'after'): XBadge[] => {
  if (!Array.isArray(badges)) {
    return []
  }

  return badges.filter((badge) => badge.position === position || (position === 'after' && !badge.position))
}
