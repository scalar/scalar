import { getSelectedServer, getServerSelectionKeys } from '@scalar/workspace-store/request-example'
import type { OpenApiDocument, PathItemObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { describe, expect, it } from 'vitest'

import { getRestoredServerSelection, restoreScopedServerSelections } from './restore-scoped-server-selections'

describe('restore-scoped-server-selections', () => {
  it('keeps the selected named server when shared templates are reordered or a sibling is removed', () => {
    const url = 'https://{region}.example.test'
    const us = { name: 'US', url, variables: { region: { default: 'us' } } }
    const eu = { name: 'EU', url, variables: { region: { default: 'eu' } } }
    const servers = [us, eu]
    const before = { servers, 'x-scalar-selected-server': getServerSelectionKeys(servers)[1] }

    for (const current of [[{ url: '/another-region' }, eu, us], [eu]]) {
      const key = getRestoredServerSelection(before, current, {})
      expect(key).toBe(getServerSelectionKeys(current)[current.indexOf(eu)])
      expect(getSelectedServer(null, { 'x-scalar-selected-server': key }, null, current)).toBe(eu)
    }

    expect(getRestoredServerSelection(before, [us], {})).toBeUndefined()
  })

  it('keeps an unnamed server when its template becomes shared, moves, or becomes unique again', () => {
    const url = 'https://{region}.example.test'
    const elsewhere = { url: 'https://us.example.test' }
    const eu = { url, variables: { region: { default: 'eu' } } }
    const apac = { url, variables: { region: { default: 'apac' } } }
    const unique = [elsewhere, eu]
    const shared = [elsewhere, apac, eu]
    const reordered = [elsewhere, eu, apac]
    const saved = { servers: unique, 'x-scalar-selected-server': url }

    const sharedKey = getRestoredServerSelection(saved, structuredClone(shared), {})
    expect(sharedKey).toBe(getServerSelectionKeys(shared)[2])

    const before = { servers: shared, 'x-scalar-selected-server': sharedKey }
    expect(getRestoredServerSelection(before, structuredClone(reordered), {})).toBe(
      getServerSelectionKeys(reordered)[1],
    )
    expect(getRestoredServerSelection(before, structuredClone(unique), {})).toBe(url)
  })

  it.each(['constructor', 'toString'])('does not restore a selection from an inherited webhook named %s', (name) => {
    const info = { title: 'Webhooks', version: '1' }
    const webhook: PathItemObject = { servers: [{ url: '/one' }, { url: '/two' }], post: { responses: {} } }
    const previous: OpenApiDocument = {
      openapi: '3.1.0',
      info,
      'x-scalar-original-document-hash': '',
      webhooks: Object.create({ [name]: { ...webhook, 'x-scalar-selected-server': '/two' } }),
    }
    const current: OpenApiDocument = { ...previous, webhooks: { [name]: webhook } }

    restoreScopedServerSelections(previous, current)

    expect(webhook['x-scalar-selected-server']).toBeUndefined()
  })
})
