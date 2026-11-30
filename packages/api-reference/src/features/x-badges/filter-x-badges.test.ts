import { describe, expect, it } from 'vitest'

import { filterXBadges } from './filter-x-badges'

describe('filter-x-badges', () => {
  const badges = [{ name: 'Alpha' }, { name: 'Beta', position: 'before' }, { name: 'Gamma', position: 'after' }]

  it('treats badges without a position as after', () => {
    expect(filterXBadges(badges, 'after').map((badge) => badge.name)).toEqual(['Alpha', 'Gamma'])
  })

  it('returns only explicit before badges for before', () => {
    expect(filterXBadges(badges, 'before').map((badge) => badge.name)).toEqual(['Beta'])
  })

  it('returns nothing when the extension is not a list', () => {
    expect(filterXBadges(undefined, 'after')).toEqual([])
    expect(filterXBadges({ name: 'Alpha' }, 'after')).toEqual([])
  })
})
