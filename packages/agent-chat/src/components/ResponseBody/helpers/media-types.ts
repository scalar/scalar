import {
  type MediaConfig as ClientMediaConfig,
  type MediaPreview as ClientMediaPreview,
  getMediaTypeConfig as getClientMediaTypeConfig,
} from '@scalar/api-client/v2/blocks/response-block'

/** Preview modes supported by the agent chat renderer. */
export type MediaPreview = Exclude<ClientMediaPreview, 'json' | 'ndjson'>

/** Display options for a response in agent chat. */
export type MediaConfig = Omit<ClientMediaConfig, 'preview'> & { preview?: MediaPreview }

/** Use the shared media types while displaying JSON and NDJSON as code. */
export const getMediaTypeConfig = (type: string): MediaConfig | undefined => {
  const config = getClientMediaTypeConfig(type)
  if (!config) {
    return undefined
  }

  const { preview, ...options } = config
  return {
    ...options,
    preview: preview === 'json' || preview === 'ndjson' ? undefined : preview,
  }
}
