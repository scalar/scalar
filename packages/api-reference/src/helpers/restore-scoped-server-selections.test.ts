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
