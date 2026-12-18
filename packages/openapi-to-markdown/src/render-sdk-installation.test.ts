import { describe, expect, it } from 'vitest'

import { createDescriptionParser } from './parse-description'
import { renderSdkInstallation } from './render-sdk-installation'

describe('render-sdk-installation', () => {
  const info = {
    title: 'Widgets',
    version: '1',
    'x-scalar-sdk-installation': [
      { lang: ' Go ', label: ' Go [SDK] ', description: 'Install **first**.', source: 'echo ```nested```' },
      { lang: 'Java', description: 'Install Java.' },
    ],
  }

  it('matches trimmed language names and keeps labels and legacy commands literal', async () => {
    expect(await renderSdkInstallation(info, createDescriptionParser()(), new Set(['go']))).toEqual([
      { type: 'heading', depth: 2, children: [{ type: 'text', value: 'SDK installation' }] },
      { type: 'heading', depth: 3, children: [{ type: 'text', value: 'Go [SDK]' }] },
      {
        type: 'paragraph',
        children: [
          { type: 'text', value: 'Install ' },
          { type: 'strong', children: [{ type: 'text', value: 'first' }] },
          { type: 'text', value: '.' },
        ],
      },
      { type: 'code', value: 'echo ```nested```' },
    ])
  })

  it('omits the heading when no language matches', async () => {
    expect(await renderSdkInstallation(info, createDescriptionParser()(), new Set())).toEqual([])
  })
})
