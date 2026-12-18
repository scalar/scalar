import { describe, expect, it } from 'vitest'

import {
  formatSchemaFieldFragment,
  getSchemaFieldPath,
  matchesSchemaField,
  parseSchemaFieldFragment,
} from './schema-field-link'

describe('schema-field-link', () => {
  it('keeps literal property dots separate from property separators', () => {
    expect(getSchemaFieldPath(['models/Order', '~p-shipping~2eaddress'])).toBe('shipping%2Eaddress')
    expect(getSchemaFieldPath(['models/Order', 'shipping', '~p-address'])).toBe('shipping.address')
  })

  it('follows array items and keeps a stable variant selector in the path', () => {
    const path = ['models/Team', 'members', '~items', '~oneOf-d-staff~2fadmin~2ev2', '~p-profile', '~p-email']
    const field = { ownerId: 'models/Team', path: 'members(oneOf=staff%2Fadmin%2Ev2).profile.email' }
    expect(getSchemaFieldPath(path)).toBe(field.path)
    expect(matchesSchemaField(field, path.slice(0, 2))).toBe(true)
    expect(matchesSchemaField(field, path, true)).toBe(true)
    expect(matchesSchemaField(field, ['models/Team', 'members', '~items', '~oneOf-d-guest'])).toBe(false)
  })

  it('escapes separators in the owner, field and media type', () => {
    const field = {
      ownerId: 'GET/files::latest/%2F',
      path: getSchemaFieldPath(['GET/files::latest/%2F', 'responses', '200', '~p-foo@bar(baz)']),
      mediaType: 'application/xml; profile="https://example.com/a@b"',
    }
    const formatted = formatSchemaFieldFragment(field)
    expect(formatted).toBe(
      'GET/files%3A%3Alatest/%252F::responses.200.foo%40bar%28baz%29@application/xml%3B%20profile%3D%22https%3A//example.com/a%40b%22',
    )
    expect(parseSchemaFieldFragment(formatted)).toStrictEqual(field)
  })
})
