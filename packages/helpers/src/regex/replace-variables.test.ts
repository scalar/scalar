import { describe, expect, it } from 'vitest'

import { replaceEnvVariables, replacePathVariables, replaceVariables } from './replace-variables'

describe('replace-variables', () => {
  it('keeps the placeholder for an empty value in replaceVariables', () => {
    expect(replaceVariables('a{part}b', { part: '' })).toBe('a{part}b')
  })

  it('keeps placeholders for names inherited from Object.prototype', () => {
    expect(replacePathVariables('/{constructor}')).toBe('/{constructor}')
  })

  it('replaces single curly brace variables {id}', () => {
    const path = '/users/{userId}/posts/{postId}'
    const variables = { userId: '123', postId: '456' }

    expect(replacePathVariables(path, variables)).toBe('/users/123/posts/456')
  })

  it('keeps unmatched variables unchanged when no value provided', () => {
    const path = '/api/{version}/users/{userId}/comments/{commentId}'
    const variables = { version: 'v1', userId: '42' }

    expect(replacePathVariables(path, variables)).toBe('/api/v1/users/42/comments/{commentId}')
  })

  it('replaces double curly brace environment variables', () => {
    const path = '{{baseUrl}}/api/users'
    const variables = { baseUrl: 'https://api.example.com' }

    expect(replaceEnvVariables(path, variables)).toBe('https://api.example.com/api/users')
  })

  it('replaces multiple environment variables in a single string', () => {
    const path = '{{protocol}}://{{host}}:{{port}}/api'
    const variables = { protocol: 'https', host: 'localhost', port: '3000' }

    expect(replaceEnvVariables(path, variables)).toBe('https://localhost:3000/api')
  })

  it('keeps unmatched variables unchanged when no value provided', () => {
    const path = '{{baseUrl}}/api/{{version}}/users'
    const variables = { baseUrl: 'https://api.example.com' }

    expect(replaceEnvVariables(path, variables)).toBe('https://api.example.com/api/{{version}}/users')
  })

  it('does not replace single curly brace variables', () => {
    const path = '{{baseUrl}}/users/{userId}'
    const variables = { baseUrl: 'https://api.example.com', userId: '123' }

    expect(replaceEnvVariables(path, variables)).toBe('https://api.example.com/users/{userId}')
  })

  it('replaces placeholders using a callback that maps keys to values', () => {
    const path = '{{$guid}}/{{name}}'
    const replace = (key: string): string | null => {
      if (key === '$guid') {
        return '550e8400-e29b-41d4-a716-446655440000'
      }
      return key === 'name' ? 'Ada' : null
    }

    expect(replaceEnvVariables(path, replace)).toBe('550e8400-e29b-41d4-a716-446655440000/Ada')
  })

  it('leaves the original placeholder when the callback returns null', () => {
    const path = 'before {{missing}} after'
    expect(replaceEnvVariables(path, () => null)).toBe('before {{missing}} after')
  })

  it('passes the inner key to the callback for each match', () => {
    const keys: string[] = []
    replaceEnvVariables('{{a}}-{{b.c}}', (key) => {
      keys.push(key)
      return key
    })
    expect(keys).toEqual(['a', 'b.c'])
  })

  it('replaces environment variables with whitespace inside the braces', () => {
    expect(replaceEnvVariables('{{ baseUrl }}/users', { baseUrl: 'https://api.example.com' })).toBe(
      'https://api.example.com/users',
    )
    expect(replaceEnvVariables('{{ name }}', (key) => (key === 'name' ? 'Ada' : null))).toBe('Ada')
  })

  it.each(['exact value', ''])('prefers the exact environment variable name with value %j', (value) => {
    const variables = { ' token ': value, token: 'trimmed value' }
    const lookup = new Map(Object.entries(variables))

    expect(replaceEnvVariables('{{ token }}', variables)).toBe(value)
    expect(replaceEnvVariables('{{ token }}', (key) => lookup.get(key) ?? null)).toBe(value)
  })

  it('preserves placeholders for missing and inherited environment variable names', () => {
    const template = '{{ missing }}/{{ toString }}/{{toString}}'

    expect(replaceEnvVariables(template, {})).toBe(template)
    expect(replaceEnvVariables(template, () => null)).toBe(template)
    expect(replaceEnvVariables('{{ toString }}', { toString: 'own value' })).toBe('own value')
  })
})
