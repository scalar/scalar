import { describe, expect, it } from 'vitest'

import { getResponseDescriptionPreview } from './get-response-description-preview'

describe('get-response-description-preview', () => {
  it.each([
    { description: 'Token created.', text: 'Token created.', hasFormatting: false },
    { description: '**Locked**<br>Try again', text: 'Locked Try again', hasFormatting: true },
    { description: '- First\n- Second', text: 'First Second', hasFormatting: true },
    { description: '```json\n{"id": 1}\n```', text: '', hasFormatting: true },
    { description: 'Keep `id`', text: 'Keep id', hasFormatting: true },
  ])('creates a preview for $description', ({ description, text, hasFormatting }) => {
    expect(getResponseDescriptionPreview(description)).toStrictEqual({ text, hasFormatting })
  })
})
