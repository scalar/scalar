/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from 'vitest'

import { getRenderRoot } from './get-render-root'

describe('get-render-root', () => {
  it('returns the shadow root an element is in', () => {
    const root = document.createElement('div').attachShadow({ mode: 'open' })
    const element = document.createElement('div')
    root.append(element)

    expect(getRenderRoot(element)).toBe(root)
  })

  it('returns the document for an element on the page', () => {
    expect(getRenderRoot(document.body)).toBe(document)
  })

  it('returns the document for a detached element', () => {
    expect(getRenderRoot(document.createElement('div'))).toBe(document)
  })
})
