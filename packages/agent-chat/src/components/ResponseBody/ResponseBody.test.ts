import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import { getMediaTypeConfig } from './helpers/media-types'
import ResponseBody from './ResponseBody.vue'

describe('ResponseBody', () => {
  it.each(['text/markdown', 'text/x-markdown', 'text/plain', 'text/tab-separated-values'])(
    'renders %s as raw text without a syntax language',
    (type) => {
      const body = '# Getting started'
      const wrapper = mount(ResponseBody, {
        props: {
          data: body,
          display: 'raw',
          mediaConfig: getMediaTypeConfig(type),
          responseBody: { attachmentFilename: '', dataUrl: '' },
        },
      })
      try {
        expect(wrapper.get('code').text()).toBe(body)
      } finally {
        wrapper.unmount()
      }
    },
  )

  it.each(['application/vnd.example+json', 'application/x-ndjson'])('keeps %s in the code view', (type) => {
    expect(getMediaTypeConfig(type)?.preview).toBeUndefined()
    expect(getMediaTypeConfig(type)?.language).toBe('json')
  })
})
