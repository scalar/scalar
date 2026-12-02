import { describe, expect, it } from 'vitest'

import { type HeaderInsetSurface, selectRegisteredHeaderInset } from './select-registered-header-inset'

const surface = (overrides: Partial<HeaderInsetSurface> = {}): HeaderInsetSurface => ({
  actions: [],
  headers: [],
  measuredTop: 0,
  naturalTop: 0,
  chromeHeight: 0,
  visibleTop: 0,
  visibleBottom: 800,
  minimum: 0,
  ...overrides,
})

describe('select-registered-header-inset', () => {
  it('uses the final position after an intermediate bar covers a control', () => {
    const navigation = surface({
      actions: [new DOMRect(12, 12, 164, 16), new DOMRect(12, 40, 164, 32)],
      headers: [new DOMRect(0, 42, 1280, 54), new DOMRect(0, 102, 1280, 34)],
      visibleBottom: 182,
    })

    expect(selectRegisteredHeaderInset([96, 136], navigation)).toEqual({ navigationBottom: 136 })
  })

  it('keeps the existing inset when another bar would cover the projected visible control', () => {
    const navigation = surface({
      actions: [new DOMRect(8, 104, 32, 32), new DOMRect(12, 158, 300, 32)],
      headers: [new DOMRect(0, 182, 390, 38), new DOMRect(0, 248, 390, 52)],
      measuredTop: 96,
      minimum: 96,
      visibleBottom: 300,
    })

    expect(selectRegisteredHeaderInset([220, 300], navigation)).toEqual({ navigationBottom: 96 })
  })

  it.each([
    { top: 96, bottom: 275, overlap: 'the whole action' },
    { top: 115, bottom: 280, overlap: 'the action center' },
  ])('keeps the toolbar inset when a shared position would cover $overlap', ({ top, bottom }) => {
    const headers = [new DOMRect(0, 0, 126, 96), new DOMRect(300, top, 980, bottom - top)]
    const navigation = surface({
      actions: [new DOMRect(12, 60, 164, 32)],
      headers,
      measuredTop: 48,
      chromeHeight: 48,
      visibleBottom: 300,
    })
    const toolbar = {
      ...surface({ actions: [new DOMRect(400, 8, 96, 32)], headers, visibleBottom: 300 }),
      bounds: new DOMRect(0, 0, 1280, 48),
    }

    expect(selectRegisteredHeaderInset([96, bottom], navigation, toolbar)).toEqual({ navigationBottom: 96 })
  })

  it('keeps the full sidebar action visible when a shared inset would clip it', () => {
    const headers = [new DOMRect(0, 0, 126, 96), new DOMRect(300, 96, 980, 179)]
    const navigation = surface({
      actions: [new DOMRect(12, 60, 164, 32)],
      headers,
      measuredTop: 48,
      chromeHeight: 48,
      visibleBottom: 350,
    })
    const toolbar = {
      ...surface({ actions: [new DOMRect(400, 12, 96, 24)], headers, visibleBottom: 350 }),
      bounds: new DOMRect(0, 0, 1280, 48),
    }

    expect(selectRegisteredHeaderInset([96, 275], navigation, toolbar)).toEqual({ navigationBottom: 96 })
    expect(selectRegisteredHeaderInset([275], navigation, toolbar)).toEqual({
      navigationBottom: 275,
      toolbarBottom: 275,
    })
  })

  it.each([
    { toolbarMinimum: 150, navigationBottom: 150, toolbarBottom: 150 },
    { toolbarMinimum: 250, navigationBottom: 96, toolbarBottom: undefined },
  ])('accounts for the toolbar itself at an independent $toolbarMinimum px reservation', (testCase) => {
    const { toolbarMinimum, navigationBottom, toolbarBottom } = testCase
    const headers = [new DOMRect(0, 0, 1280, 96)]
    const navigation = surface({
      actions: [new DOMRect(12, 60, 164, 32)],
      headers,
      measuredTop: 48,
      chromeHeight: 48,
      visibleBottom: 300,
    })
    const toolbar = {
      ...surface({
        actions: [new DOMRect(400, toolbarMinimum + 8, 96, 32)],
        headers,
        measuredTop: toolbarMinimum,
        minimum: toolbarMinimum,
        visibleBottom: 300,
      }),
      bounds: new DOMRect(0, toolbarMinimum, 1280, 48),
    }

    const insets = selectRegisteredHeaderInset([96, toolbarMinimum], navigation, toolbar)
    expect(insets.navigationBottom).toBe(navigationBottom)
    expect(insets.toolbarBottom).toBe(toolbarBottom)
  })
})
