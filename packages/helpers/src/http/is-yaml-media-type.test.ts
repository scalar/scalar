import { describe, expect, it } from 'vitest'

import { isYamlMediaType } from './is-yaml-media-type'

describe('is-yaml-media-type', () => {
  it.each([
    ['Application/YAML; charset=utf-8', true],
    ['application/x-yaml', true],
    ['text/x-yaml', true],
    ['application/vnd.example+yaml', true],
    ['application/json', false],
    ['application/yaml-example', false],
    [undefined, false],
  ])('classifies %s as YAML=%s', (value, expected) => {
    expect(isYamlMediaType(value)).toBe(expected)
  })
})
