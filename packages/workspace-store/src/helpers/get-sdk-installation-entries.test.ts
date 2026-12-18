import { describe, expect, it } from 'vitest'

import { getSdkInstallationEntries } from './get-sdk-installation-entries'

describe('get-sdk-installation-entries', () => {
  it('normalizes names and commands while preserving Markdown indentation and order', () => {
    expect(
      getSdkInstallationEntries([
        { lang: ' Go ', label: ' ', description: '    go get widgets' },
        { lang: 'JS', label: ' JavaScript ', source: ' npm install widgets ' },
      ]),
    ).toEqual([
      { lang: 'Go', label: 'Go', description: '    go get widgets', source: '' },
      { lang: 'JS', label: 'JavaScript', description: '', source: 'npm install widgets' },
    ])
  })

  it('skips malformed entries and entries without a language or instructions', () => {
    expect(
      getSdkInstallationEntries([
        // @ts-expect-error An extension can contain malformed entries.
        null,
        { lang: ' ', source: 'install' },
        { lang: 'Go', description: ' ', source: ' ' },
      ]),
    ).toEqual([])
  })
})
