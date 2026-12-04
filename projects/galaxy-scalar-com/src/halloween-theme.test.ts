import { describe, expect, it } from 'vitest'

import { isHalloweenSeason } from './halloween-theme'

describe('halloween-theme', () => {
  it.each([
    ['2026-09-30T23:59:59Z', false],
    ['2026-10-01T00:00:00Z', true],
    ['2026-10-31T23:59:59Z', true],
    ['2026-11-01T00:00:00Z', false],
    ['2031-10-15T12:00:00Z', true],
  ])('checks whether %s falls in October', (isoDate, expected) => {
    expect(isHalloweenSeason(new Date(isoDate))).toBe(expected)
  })

  it('starts at local midnight in Tokyo', () => {
    const date = new Date('2026-09-30T15:00:00Z')

    expect(isHalloweenSeason(date)).toBe(false)
    expect(isHalloweenSeason(date, 'Asia/Tokyo')).toBe(true)
  })

  it('continues through the last evening of October in New York', () => {
    const date = new Date('2026-11-01T03:00:00Z')

    expect(isHalloweenSeason(date)).toBe(false)
    expect(isHalloweenSeason(date, 'America/New_York')).toBe(true)
  })

  it('falls back to UTC for an invalid time zone', () => {
    expect(isHalloweenSeason(new Date('2026-10-01T00:30:00Z'), 'Not/A_Zone')).toBe(true)
    expect(isHalloweenSeason(new Date('2026-09-30T23:30:00Z'), 'Not/A_Zone')).toBe(false)
  })
})
