import { describe, expect, it } from 'vitest'

import { createDescriptionParser } from './parse-description'
import { renderExamples } from './render-examples'

const description = createDescriptionParser()()

describe('render-examples', () => {
  it('preserves named XML metadata and external links while serializing structured values with schema attributes', async () => {
    const nodes = await renderExamples(
      {
        schema: {
          type: 'object',
          xml: { name: 'pet' },
          properties: { id: { type: 'integer', xml: { attribute: true } } },
        },
        examples: {
          structured: { dataValue: { id: 7 }, summary: 'Structured pet', description: 'Pet description' },
          wire: { serializedValue: '<pet id="8" />' },
          remote: { externalValue: 'https://example.com/pet.xml' },
        },
      },
      description,
      'Text/XML; charset=UTF-8',
    )
    expect(nodes.filter((node) => node.type === 'code')).toStrictEqual([
      { type: 'code', lang: 'xml', value: '<?xml version="1.0" encoding="UTF-8"?>\n<pet id="7"/>' },
      { type: 'code', lang: 'xml', value: '<pet id="8" />' },
    ])
    expect(nodes[1]).toStrictEqual({ type: 'paragraph', children: [{ type: 'text', value: 'Structured pet' }] })
    expect(nodes[2]).toStrictEqual({ type: 'paragraph', children: [{ type: 'text', value: 'Pet description' }] })
    expect(nodes.at(-1)).toStrictEqual({
      type: 'paragraph',
      children: [
        { type: 'strong', children: [{ type: 'text', value: 'External value:' }] },
        { type: 'text', value: ' ' },
        {
          type: 'link',
          url: 'https://example.com/pet.xml',
          children: [{ type: 'text', value: 'https://example.com/pet.xml' }],
        },
      ],
    })
  })

  it.each([null, false, 0, ''])('preserves a supplied %j XML example', async (value) => {
    const nodes = await renderExamples({ example: value }, description, 'application/xml')
    expect(nodes.filter((node) => node.type === 'code')).toStrictEqual([
      { type: 'code', lang: 'xml', value: String(value) },
    ])
  })

  it.each(['application/xml', 'text/xml', 'image/svg+xml'])(
    'renders literal XML without turning its characters into element names for %s',
    async (mediaType) => {
      const xml = '<Pet id="42"><name>A &amp; B</name></Pet>'
      const nodes = await renderExamples({ example: xml }, description, mediaType)
      expect(nodes.filter((node) => node.type === 'code')).toStrictEqual([{ type: 'code', lang: 'xml', value: xml }])
    },
  )

  it('renders named examples in order and exposes external values as links', async () => {
    const nodes = await renderExamples(
      {
        examples: {
          first: { value: { id: 42 }, summary: 'First pet' },
          second: { value: null },
          remote: { externalValue: 'https://example.com/pet.json' },
        },
      },
      description,
    )
    expect(nodes.filter((node) => node.type === 'code').map((node) => JSON.parse(node.value))).toStrictEqual([
      { id: 42 },
      null,
    ])
    expect(nodes[1]).toStrictEqual({ type: 'paragraph', children: [{ type: 'text', value: 'First pet' }] })
    const links = nodes.flatMap((node) =>
      node.type === 'paragraph' ? node.children.filter((child) => child.type === 'link') : [],
    )
    expect(links).toStrictEqual([
      {
        type: 'link',
        url: 'https://example.com/pet.json',
        children: [{ type: 'text', value: 'https://example.com/pet.json' }],
      },
    ])
  })

  it('does not leave an empty example label without a schema or example', async () => {
    expect(await renderExamples({}, description)).toStrictEqual([])
  })

  it.each([
    ['text/plain', 'status: ready\nrecords: 12'],
    ['Text/Plain; charset=UTF-8', ''],
    ['Text/CSV; charset=UTF-8', 'status,records\nready,12'],
    ['text/*', 'status: ready\nrecords: 12'],
    ['text/html', '<p>Ready</p>\n<p>12 records</p>'],
    ['text/event-stream', 'data: ready\n\n'],
    ['application/yaml', 'status: ready\nrecords: 12'],
    ['application/openapi+yaml', 'openapi: 3.1.1\npaths: {}'],
    ['application/x-www-form-urlencoded', 'name=A%20B&count=12'],
  ])('keeps literal string examples for %s', async (mediaType, value) => {
    const nodes = await renderExamples({ example: value }, description, mediaType)
    expect(nodes.filter((node) => node.type === 'code')).toStrictEqual([{ type: 'code', lang: 'text', value }])
  })

  it.each([
    ['application/x-ndjson', '{"status":"ready"}\n{"records":12}\n'],
    ['application/jsonl', '{"status":"ready"}\n{"records":12}\n'],
    ['application/json-seq', '\x1e{"status":"ready"}\n\x1e{"records":12}\n'],
  ])('preserves record boundaries in authored %s strings', async (mediaType, value) => {
    const nodes = await renderExamples({ examples: { stream: { value } } }, description, mediaType)
    expect(nodes.filter((node) => node.type === 'code')).toStrictEqual([{ type: 'code', lang: 'json', value }])
  })

  it.each(['application/json', 'Text/JSON; charset=UTF-8', 'application/vnd.example+json'])(
    'quotes and escapes a JSON string example for %s',
    async (mediaType) => {
      const nodes = await renderExamples({ example: 'line 1\nline 2' }, description, mediaType)
      expect(nodes.filter((node) => node.type === 'code')).toStrictEqual([
        { type: 'code', lang: 'json', value: '"line 1\\nline 2"' },
      ])
    },
  )

  it('renders structured data as JSON when a text format has no object serializer', async () => {
    const nodes = await renderExamples({ example: { status: 'ready' } }, description, 'text/csv')
    expect(nodes.filter((node) => node.type === 'code')).toStrictEqual([
      { type: 'code', lang: 'json', value: '{\n  "status": "ready"\n}' },
    ])
  })

  it.each(['', 'name=A%20B'])('keeps serialized text %j unchanged', async (value) => {
    const nodes = await renderExamples({ examples: { wire: { serializedValue: value } } }, description, 'text/plain')
    expect(nodes.filter((node) => node.type === 'code')).toStrictEqual([{ type: 'code', lang: 'text', value }])
  })
})
