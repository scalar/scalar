import type { ErrorResponse } from '@scalar/helpers/errors/normalize-error'
import { type ClientId, type PluginConfiguration, type TargetId, snippetz } from '@scalar/snippetz'
import type { HarRequest } from '@scalar/types/snippetz'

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

    // Hack to get around invalid URLS until we update the snippets lib
    const separator = harRequest.url.startsWith('/') ? '' : '/'
    const prefix = URL.canParse(harRequest.url) ? '' : `${INVALID_URLS_PREFIX}${separator}`
    const url = `${prefix}${harRequest.url}`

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

      return [null, prefix ? payload.replace(prefix, '') : payload]
    }
  } catch (error) {
    console.error('[getSnippet] Error generating snippet', error)
    return [new Error('Error generating snippet'), null]
  }

  return [new Error('No snippet found'), null]
}
