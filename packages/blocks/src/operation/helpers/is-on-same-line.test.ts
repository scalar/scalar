import { describe, expect, it } from 'vitest'

import { isOnSameLine } from './is-on-same-line'

describe('is-on-same-line', () => {
  it('matches items of different heights centered on one line', () => {
    expect(isOnSameLine({ top: 0, bottom: 26 }, { top: 3, bottom: 23 })).toBe(true)
  })

  it('does not match an item that wrapped onto the next line', () => {
    expect(isOnSameLine({ top: 0, bottom: 26 }, { top: 34, bottom: 54 })).toBe(false)
  })

  it('does not match items that only touch at an edge', () => {
    expect(isOnSameLine({ top: 0, bottom: 26 }, { top: 26, bottom: 46 })).toBe(false)
  })
})
