import { describe, expect, it } from 'vitest'

import { getPathSegments } from './get-path-segments'

describe('get-path-segments', () => {
  it('splits a path into separators and text', () => {
    expect(getPathSegments('/auth/token')).toStrictEqual([
      { type: 'separator', value: '/' },
      { type: 'text', value: 'auth' },
      { type: 'separator', value: '/' },
      { type: 'text', value: 'token' },
    ])
  })

  it('marks path variables', () => {
    expect(getPathSegments('/planets/{planetId}')).toStrictEqual([
      { type: 'separator', value: '/' },
      { type: 'text', value: 'planets' },
      { type: 'separator', value: '/' },
      { type: 'variable', value: '{planetId}' },
    ])
  })

  it('keeps text that shares a segment with a variable', () => {
    expect(getPathSegments('/files/{name}.{extension}:download')).toStrictEqual([
      { type: 'separator', value: '/' },
      { type: 'text', value: 'files' },
      { type: 'separator', value: '/' },
      { type: 'variable', value: '{name}' },
      { type: 'text', value: '.' },
      { type: 'variable', value: '{extension}' },
      { type: 'text', value: ':download' },
    ])
  })

  it('keeps a slash inside a variable name with the variable', () => {
    expect(getPathSegments('/{a/b}')).toStrictEqual([
      { type: 'separator', value: '/' },
      { type: 'variable', value: '{a/b}' },
    ])
  })

  it('treats a name without slashes as one piece of text', () => {
    expect(getPathSegments('newPlanet')).toStrictEqual([{ type: 'text', value: 'newPlanet' }])
  })

  it('leaves an unclosed brace as text', () => {
    expect(getPathSegments('/a/{b')).toStrictEqual([
      { type: 'separator', value: '/' },
      { type: 'text', value: 'a' },
      { type: 'separator', value: '/' },
      { type: 'text', value: '{b' },
    ])
  })

  it('joins back to the original path', () => {
    const path = '//v1/{org}/projects/{project_id}/'

    expect(
      getPathSegments(path)
        .map(({ value }) => value)
        .join(''),
    ).toBe(path)
  })

  it('returns nothing for an empty path', () => {
    expect(getPathSegments('')).toStrictEqual([])
  })
})
