import type { ErrorResponse } from '@scalar/helpers/errors/normalize-error'
import { type ClientId, type PluginConfiguration, type TargetId, snippetz } from '@scalar/snippetz'
import type { Request as HarRequest } from 'har-format'

/** Key used to hack around the invalid urls */
const INVALID_URLS_PREFIX = 'ws://replace.me'

/**
 * Returns a code example for given operation
 */
export const getSnippet = <T extends TargetId>(
  target: T,
  client: ClientId<T>,
  harRequest: HarRequest,
  configuration?: PluginConfiguration,
): ErrorResponse<string> => {
  try {
    if (!harRequest.url) {
      return [new Error('Please enter a URL to see a code snippet'), null]
    }

    let url = harRequest.url
    const separator = url.startsWith('/') ? '' : '/'

    // Hack to get around invalid URLS until we update the snippets lib
    try {
      new URL(url)
    } catch {
      url = `${INVALID_URLS_PREFIX}${separator}${url}`
    }

    // Ensure we have valid JSON
    if (harRequest.postData?.mimeType === 'application/json') {
      try {
        JSON.parse(harRequest.postData.text || '{}')
      } catch (error) {
        console.error('[getSnippet] Invalid JSON body', error)
        return [new Error('Invalid JSON body'), null]
      }
    }
    if (snippetz().hasPlugin(target, client)) {
      const payload = snippetz().print(target, client, { ...harRequest, url }, configuration)
      if (!payload) {
        return [new Error('Error generating snippet'), null]
      }

      return [null, payload.replace(`${INVALID_URLS_PREFIX}${separator}`, '')]
    }
  } catch (error) {
    console.error('[getSnippet] Error generating snippet', error)
    return [new Error('Error generating snippet'), null]
  }

  return [new Error('No snippet found'), null]
}
