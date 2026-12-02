import { assert, beforeAll, describe, expect, it, vi } from 'vitest'

import { processResponseBody } from './process-response-body'

describe('processResponseBody', () => {
  beforeAll(() => {
    global.URL.createObjectURL = vi.fn(() => 'mockedBlobURL')
  })

  it('extracts the correct MimeType from headers', () => {
    const props = {
      data: null,
      headers: [{ name: 'Content-Type', value: 'application/json', required: true }],
    }
    const { mimeType } = processResponseBody(props)
    expect(mimeType?.essence).toBe('application/json')
  })

  it('defaults the MimeType to text/plain when Content-Type is missing', () => {
    const props = {
      data: null,
      headers: [],
    }
    const { mimeType } = processResponseBody(props)
    expect(mimeType.essence).toBe('text/plain')
  })

  it('extracts the correct attachment filename from headers', () => {
    const props = {
      data: null,
      headers: [
        {
          name: 'Content-Disposition',
          value: 'attachment; filename="test.txt"',
          required: true,
        },
      ],
    }
    const { attachmentFilename } = processResponseBody(props)
    expect(attachmentFilename).toBe('test.txt')
  })

  it('generates a data URL for a Blob', () => {
    const blob = new Blob(['test'], { type: 'text/plain' })
    const props = {
      data: blob,
      headers: [{ name: 'Content-Type', value: 'text/plain', required: true }],
    }
    const { dataUrl } = processResponseBody(props)
    expect(dataUrl).toBe('mockedBlobURL')
  })

  it('generates a data URL for a string', () => {
    const props = {
      data: 'test string',
      headers: [{ name: 'Content-Type', value: 'text/plain', required: true }],
    }
    const { dataUrl } = processResponseBody(props)
    expect(dataUrl).toBe('mockedBlobURL')
  })

  it('skips object URL creation for empty plain text', () => {
    const { dataUrl } = processResponseBody({
      data: '',
      headers: [{ name: 'Content-Type', value: 'text/plain' }],
    })
    expect(dataUrl).toBe('')
    expect(URL.createObjectURL).not.toHaveBeenCalled()
  })

  it('labels text from saved history with the encoding used for the download', () => {
    const { mimeType } = processResponseBody({
      data: 'café',
      headers: [{ name: 'Content-Type', value: 'text/plain; charset=windows-1252' }],
    })

    expect(mimeType.parameters.get('charset')).toBe('windows-1252')
    const [download] = vi.mocked(URL.createObjectURL).mock.lastCall ?? []
    assert(download instanceof Blob)
    expect(download.type).toBe('text/plain; charset=utf-8')
  })

  it('generates a data URL for an object', () => {
    const props = {
      data: { key: 'value' },
      headers: [{ name: 'Content-Type', value: 'application/json', required: true }],
    }
    const { dataUrl } = processResponseBody(props)
    expect(dataUrl).toBe('mockedBlobURL')
  })

  it('returns an empty string for unsupported data types', () => {
    const props = {
      data: null,
      headers: [{ name: 'Content-Type', value: 'application/json', required: true }],
    }
    const { dataUrl } = processResponseBody(props)
    expect(dataUrl).toBe('')
  })
})
