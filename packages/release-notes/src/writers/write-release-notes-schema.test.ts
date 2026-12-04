import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { MAX_HIGHLIGHT_LENGTH_LIMIT } from '../types'
import {
  DEFAULT_RELEASE_NOTES_SCHEMA_ID,
  DEFAULT_RELEASE_NOTES_SCHEMA_PATH,
  buildReleaseNotesJsonSchema,
} from './write-release-notes-schema'

describe('write-release-notes-schema', () => {
  it('builds a draft 2020-12 array schema with the default id', () => {
    const schema = buildReleaseNotesJsonSchema()

    expect(schema.$schema).toBe('https://json-schema.org/draft/2020-12/schema')
    expect(schema.$id).toBe(DEFAULT_RELEASE_NOTES_SCHEMA_ID)
    expect(schema.type).toBe('array')
  })

  describe('published schema', () => {
    const readPublishedSchema = async (): Promise<z.core.JSONSchema.JSONSchema> =>
      JSON.parse(await readFile(join(import.meta.dirname, '../..', DEFAULT_RELEASE_NOTES_SCHEMA_PATH), 'utf-8'))

    const noteWithItem = (item: string): unknown => [
      { version: '1.0.0', date: '2026-06-19', title: 'A release', content: [{ type: 'list', items: [item] }] },
    ]

    it('matches the schema generated from the Zod types', async () => {
      expect(await readPublishedSchema()).toStrictEqual(buildReleaseNotesJsonSchema())
    })

    it('accepts a list item up to the highlight length ceiling and rejects a longer one', async () => {
      const schema = z.fromJSONSchema(await readPublishedSchema())

      expect(schema.safeParse(noteWithItem('x'.repeat(MAX_HIGHLIGHT_LENGTH_LIMIT))).success).toBe(true)
      expect(schema.safeParse(noteWithItem('x'.repeat(MAX_HIGHLIGHT_LENGTH_LIMIT + 1))).success).toBe(false)
    })
  })
})
