const MINIMUM_CONTRAST = 4.5

type Rgb = readonly [number, number, number]

const luminance = ([red, green, blue]: Rgb): number => {
  const linear = (channel: number): number => {
    const value = channel / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * linear(red) + 0.7152 * linear(green) + 0.0722 * linear(blue)
}

const contrast = (foreground: number, background: number): number =>
  (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05)

let context: CanvasRenderingContext2D | null = null
let lastBackground: string | undefined
const palette = new Map<string, string>()

const readPixel = (canvas: CanvasRenderingContext2D): Rgb => {
  const [red = 0, green = 0, blue = 0] = canvas.getImageData(0, 0, 1, 1).data
  return [red, green, blue]
}

/**
 * Keep the theme's method shade if it is readable, or blend it toward the black or white endpoint
 * with more contrast. A single sRGB canvas pixel resolves CSS color formats and composites alpha.
 */
export const getReadableMethodColor = (preferred: string, background: string, backing: string): string | undefined => {
  if (!preferred || !background) {
    return undefined
  }

  if (!context) {
    const pixel = document.createElement('canvas')
    pixel.width = pixel.height = 1
    context = pixel.getContext('2d', { willReadFrequently: true })
  }
  const canvas = context
  if (!canvas) {
    return undefined
  }

  const backgroundKey = [background, backing].join('|')
  if (lastBackground !== backgroundKey) {
    palette.clear()
    lastBackground = backgroundKey
  }
  const cached = palette.get(preferred)
  if (cached) {
    return cached
  }

  canvas.fillStyle = '#fff'
  canvas.fillRect(0, 0, 1, 1)
  canvas.fillStyle = backing
  canvas.fillRect(0, 0, 1, 1)
  canvas.fillStyle = background
  canvas.fillRect(0, 0, 1, 1)
  const backgroundLuminance = luminance(readPixel(canvas))

  canvas.fillStyle = '#000'
  canvas.fillStyle = preferred
  const preferredColor = canvas.fillStyle
  canvas.fillRect(0, 0, 1, 1)
  const foreground = readPixel(canvas)
  if (contrast(luminance(foreground), backgroundLuminance) >= MINIMUM_CONTRAST) {
    palette.set(preferred, preferredColor)
    return preferredColor
  }

  const endpoint = contrast(0, backgroundLuminance) >= contrast(1, backgroundLuminance) ? 0 : 255
  const towardEndpoint = (amount: number): Rgb => [
    Math.round(foreground[0] + (endpoint - foreground[0]) * amount),
    Math.round(foreground[1] + (endpoint - foreground[1]) * amount),
    Math.round(foreground[2] + (endpoint - foreground[2]) * amount),
  ]
  let low = 0
  let high = 1
  // Keep the preferred hue as far as the 4.5:1 ratio allows.
  for (let step = 0; step < 8; step++) {
    const midpoint = (low + high) / 2
    if (contrast(luminance(towardEndpoint(midpoint)), backgroundLuminance) >= MINIMUM_CONTRAST) {
      high = midpoint
    } else {
      low = midpoint
    }
  }

  const readable = `rgb(${towardEndpoint(high).join(' ')})`
  palette.set(preferred, readable)
  return readable
}
