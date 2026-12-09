import { describe, expect, it } from 'vitest'

import { getPathSegments, getVariableParts } from './get-path-segments'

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

  it('splits a variable around the places a line may break inside it', () => {
    expect(getVariableParts('{organization-id}')).toStrictEqual([
      { type: 'text', value: '{organization' },
      { type: 'joint', value: '-i' },
      { type: 'text', value: 'd}' },
    ])
  })

  it('keeps a run of such places together with the character after it', () => {
    expect(getVariableParts('{a--b}')).toStrictEqual([
      { type: 'text', value: '{a' },
      { type: 'joint', value: '--b' },
      { type: 'text', value: '}' },
    ])
  })

  it.each([
    ['a slash', '{a/b}', '/b'],
    ['a space', '{first name}', ' n'],
    ['a question mark', '{x?y}', '?y'],
    ['an en dash', '{a–b}', '–b'],
    ['a figure dash', '{a‒b}', '‒b'],
  ])('treats %s as a place a line may break', (_, variable, joint) => {
    expect(getVariableParts(variable).filter(({ type }) => type === 'joint')).toStrictEqual([
      { type: 'joint', value: joint },
    ])
  })

  it.each(['{planetId}', '{moon.id}', '{project_id}'])('keeps %s in one piece', (variable) => {
    expect(getVariableParts(variable)).toStrictEqual([{ type: 'text', value: variable }])
  })

  it('leaves out the empty text between two joints', () => {
    expect(getVariableParts('{a-b-c}')).toStrictEqual([
      { type: 'text', value: '{a' },
      { type: 'joint', value: '-b' },
      { type: 'joint', value: '-c' },
      { type: 'text', value: '}' },
    ])
  })

  it.each(['{organization-id}', '{first name}', '{a-}', '{-a}', '{x?y}', '{a-b-c}', '{a–b}'])(
    'joins the parts of %s back to the variable',
    (variable) => {
      expect(
        getVariableParts(variable)
          .map(({ value }) => value)
          .join(''),
      ).toBe(variable)
    },
  )
})
