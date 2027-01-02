import { isSchemaPath } from '@scalar/helpers/openapi/is-schema-path'
import { describe, expect, it } from 'vitest'

import { isInsideDataValue, isInsideExtension, isNamedOpenApiMap, isNamedSchemaMap } from '../helpers/is-inside-data-value'
import { type UpgradePosition, enterPosition, rootPosition } from './upgrade-position'

const segments = [
  'components',
  'schemas',
  'properties',
  'patternProperties',
  '$defs',
  'items',
  'allOf',
  'anyOf',
  'oneOf',
  'schema',
  'content',
  'examples',
  'example',
  'value',
  'default',
  'enum',
  'paths',
  'webhooks',
  'responses',
  'callbacks',
  'x-foo',
  'x-webhooks',
  'Foo',
  '200',
]

/** The path-based definition of "already inside an examples map" that `enterPosition` replaces. */
const isInsideExamplesMap = (path: string[]): boolean =>
  path.some((segment, index) => {
    if (segment === 'examples' && index > 0) {
      return !isNamedSchemaMap(path.slice(0, index)) && !isNamedOpenApiMap(path.slice(0, index))
    }
    return false
  })

/** Build every path up to `depth` segments, skipping the bundled `x-ext` wrapper handled separately. */
const pathsUpTo = (depth: number): string[][] => {
  const paths: string[][] = [[]]

  const extend = (prefix: string[]) => {
    if (prefix.length === depth) {
      return
    }
    for (const segment of segments) {
      const path = [...prefix, segment]
      if (path[0] === 'x-ext') {
        continue
      }
      paths.push(path)
      extend(path)
    }
  }

  extend([])
  return paths
}

describe('enterPosition', () => {
  it('carries the same answers as reading the whole path for every visited path', () => {
    for (const path of pathsUpTo(3)) {
      let position: UpgradePosition = rootPosition
      for (const segment of path) {
        position = enterPosition(position, segment)
      }

      expect(
        {
          schema: position.path.schemaState.schema,
          namedSchemaMap: position.path.namedSchemaMap,
          namedOpenApiMap: position.path.nameLevels > 0,
          dataValue: position.dataValue,
          extension: position.extension,
          examplesMap: position.examplesMap,
        },
        path.join('/'),
      ).toStrictEqual({
        schema: isSchemaPath(path),
        namedSchemaMap: isNamedSchemaMap(path),
        namedOpenApiMap: isNamedOpenApiMap(path),
        dataValue: isInsideDataValue(path, '3.0'),
        extension: isInsideExtension(path),
        examplesMap: isInsideExamplesMap(path),
      })
    }
  })

  it('treats a root x-webhooks map as webhooks but not as an extension', () => {
    const position = enterPosition(enterPosition(rootPosition, 'x-webhooks'), 'hook')

    expect(position.extension).toBe(false)
    expect(position.path.nameLevels).toBe(0)
  })
})
