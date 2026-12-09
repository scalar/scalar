import type { Locator } from '@playwright/test'

/** Where the element starts, in whole pixels from the top of the window */
export const topOf = (locator: Locator): Promise<number> =>
  locator.evaluate((element) => Math.round(element.getBoundingClientRect().top))

/**
 * Whether a pointer reaches the element itself from its top edge to its bottom edge, with nothing drawn
 * over it. A deep link or a jump can scroll its target into the window and still leave it behind the
 * request bar, which stays at the top of the operation.
 */
export const isUncovered = (locator: Locator): Promise<boolean> =>
  locator.evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect()
    const x = left + width / 2

    return [top + 1, top + height / 2, top + height - 1].every((y) =>
      element.contains(element.ownerDocument.elementFromPoint(x, y)),
    )
  })
