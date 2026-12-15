import { createMagicProxy } from '@scalar/json-magic/magic-proxy'
import { describe, expect, it } from 'vitest'
import { computed, reactive } from 'vue'

import { readDynamicRefTarget } from './dynamic-ref'
import { snapshotSchema, snapshotSchemaForExample } from './snapshot-schema'

describe('snapshot-schema', () => {
  it('preserves shared and recursive nodes without retaining the original objects', () => {
    const source: { name: string; parent?: unknown } = { name: 'Earth' }
    source.parent = source
    const snapshot = snapshotSchema({ first: source, second: source })
    expect(snapshot.first).not.toBe(source)
    expect(snapshot.first).toBe(snapshot.second)
    expect(snapshot.first.parent).toBe(snapshot.first)
  })

  it('preserves non-enumerable reference targets used by static documents', () => {
    const target = { type: 'string', example: 'Earth' }
    const reference = { $ref: '#/components/schemas/Name' }
    Object.defineProperty(reference, '$ref-value', { value: target })
    const snapshot = snapshotSchema(reference)
    expect(Reflect.get(snapshot, '$ref-value')).toStrictEqual(target)
    expect(Reflect.get(snapshot, '$ref-value')).not.toBe(target)
    expect(JSON.stringify(snapshot)).toBe('{"$ref":"#/components/schemas/Name"}')
  })

  it.each([snapshotSchema, snapshotSchemaForExample])('preserves scoped dynamic targets with %s', (snapshotSchema) => {
    const bind = (name: string) => ({
      $id: `urn:${name}`,
      $ref: 'urn:template',
      $defs: { item: { $dynamicAnchor: 'item', title: name } },
    })
    const source = createMagicProxy({
      first: bind('first'),
      second: bind('second'),
      template: {
        $id: 'urn:template',
        $defs: { item: { $dynamicAnchor: 'item' } },
        items: { $dynamicRef: '#item' },
      },
    })
    const first = Reflect.get(source.first, '$ref-value').items
    const second = Reflect.get(source.second, '$ref-value').items
    const snapshot = snapshotSchema({ first, second, repeated: first })

    expect(snapshot.first).toBe(snapshot.repeated)
    expect(readDynamicRefTarget(snapshot.first)).toStrictEqual({ $dynamicAnchor: 'item', title: 'first' })
    expect(readDynamicRefTarget(snapshot.second)).toStrictEqual({ $dynamicAnchor: 'item', title: 'second' })
    expect(JSON.stringify(snapshot.first)).toBe('{"$dynamicRef":"#item"}')
  })

  it.each([snapshotSchema, snapshotSchemaForExample])(
    'keeps boolean dynamic targets and unresolved references distinct in snapshots with %s',
    (snapshotSchema) => {
      const source = createMagicProxy({
        $id: 'https://example.test/booleans',
        $defs: { allowed: true, denied: false },
        properties: {
          allowed: { $dynamicRef: '#/$defs/allowed' },
          denied: { $dynamicRef: '#/$defs/denied' },
          missing: { $dynamicRef: '#/$defs/missing' },
        },
      })
      const snapshot = snapshotSchema(source.properties)

      expect(readDynamicRefTarget(snapshot.allowed)).toBe(true)
      expect(readDynamicRefTarget(snapshot.denied)).toBe(false)
      expect(readDynamicRefTarget(snapshot.missing)).toBeUndefined()
      expect(readDynamicRefTarget(source.$defs)).toBeUndefined()
    },
  )

  it('walks only the requested reference targets and preserves cycles', () => {
    const root = { $ref: '#/node' }
    const unused = { $ref: '#/unused' }
    const node = { next: root, unused }
    let reads = 0
    Object.defineProperty(root, '$ref-value', { value: node })
    Object.defineProperty(unused, '$ref-value', {
      get: () => {
        reads += 1
        return { type: 'string' }
      },
    })

    const snapshot = snapshotSchemaForExample(root)
    const target = Reflect.get(snapshot, '$ref-value')
    expect(Reflect.get(target.next, '$ref-value')).toBe(target)
    expect(JSON.stringify(snapshot)).toBe('{"$ref":"#/node"}')
    expect(reads).toBe(0)
    expect(Reflect.get(target.unused, '$ref-value')).toStrictEqual({ type: 'string' })
    expect(reads).toBe(1)
  })

  it('tracks reactive reads through a deferred target', () => {
    const source = reactive({ $ref: '#/name', '$ref-value': { example: 'Earth', type: 'string' } })
    Object.defineProperty(source, '$ref-value', { enumerable: false })
    const name = computed(() => snapshotSchemaForExample(source)['$ref-value'].example)
    expect(name.value).toBe('Earth')
    source['$ref-value'].example = 'Mars'
    expect(name.value).toBe('Mars')
  })

  it('captures reactive edits without changing earlier snapshots', () => {
    const source = reactive({ type: 'string', example: 'Earth' })
    const before = snapshotSchema(source)
    source.example = 'Mars'
    expect(before).toStrictEqual({ type: 'string', example: 'Earth' })
    expect(snapshotSchema(source)).toStrictEqual({ type: 'string', example: 'Mars' })
  })
})
