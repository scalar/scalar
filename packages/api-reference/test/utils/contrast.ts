import type { Locator } from '@playwright/test'

/** Computed CSS colours to compare. Translucent layers are painted over the ones before them. */
export type ContrastColors = {
  foreground: string
  background: string
  /** What shows through a translucent `background`, such as the surface under a selection */
  backdrop?: string
}

/**
 * Measures the WCAG 2 contrast ratio of the colours `read` picks off the element.
 *
 * The maths runs in the page, so the browser parses whatever the styles resolve to (relative OKLab,
 * `color-mix()`, translucent hex) and composites the layers the way they are painted.
 */
export const measureContrast = async (
  locator: Locator,
  read: (element: Element) => ContrastColors,
): Promise<number> => {
  const colors = await locator.evaluate(read)

  return locator.page().evaluate(({ foreground, background, backdrop }) => {
    const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!

    /** Paints the layers in order and returns the relative luminance of the result */
    const luminance = (layers: string[]): number => {
      canvas.clearRect(0, 0, 1, 1)
      for (const layer of layers) {
        canvas.fillStyle = layer
        canvas.fillRect(0, 0, 1, 1)
      }
      const [red, green, blue] = Array.from(canvas.getImageData(0, 0, 1, 1).data, (channel) => {
        const value = channel / 255
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!
    }

    const surface = backdrop ? [backdrop, background] : [background]
    const back = luminance(surface)
    const front = luminance([...surface, foreground])
    return (Math.max(front, back) + 0.05) / (Math.min(front, back) + 0.05)
  }, colors)
}
