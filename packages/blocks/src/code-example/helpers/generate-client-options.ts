import { AVAILABLE_CLIENTS, type AvailableClients, snippetz } from '@scalar/snippetz'
import { getLinkedCodeSampleKey } from '@scalar/workspace-store/helpers/get-custom-code-samples'
import type { XCodeSample } from '@scalar/workspace-store/schemas/extensions/operation'
import { capitalize } from 'vue'

import type { ClientOption, ClientOptionGroup } from '../types'
import { getBuiltInClientLanguage } from './get-client-language'

/** Type of custom code sample IDs */
export type CustomCodeSampleId = `custom/${string}`

/**
 * Build stable, language-keyed ids for an operation's custom code samples.
 *
 * Custom samples are defined per operation, but a selection (e.g. the Python SDK
 * example) should sync across every operation that ships the same language. So we
 * key the id by language rather than by position: the first sample of a language
 * becomes `custom/<lang>`, and any further samples that repeat a language fall back
 * to `custom/<lang>/<n>` so they stay individually selectable within the operation.
 * Linked request examples with the same language, label, and group share an id.
 *
 * The language is lower-cased so a selection still matches when operations (or
 * extensions) spell the same language with different casing (e.g. `Python` vs
 * `python`).
 *
 * @param samples - The custom code samples for a single operation
 * @returns A list of ids aligned by index with the input samples
 */
export const getCustomClientIds = (samples: XCodeSample[]): CustomCodeSampleId[] => {
  const countByLang = new Map<string, number>()
  const linkedGroups = new Map<string, CustomCodeSampleId>()

  return samples.map((sample): CustomCodeSampleId => {
    const lang = (sample.lang || 'plaintext').toLowerCase()
    const group = getLinkedCodeSampleKey(sample)
    const existing = sample.example !== undefined ? linkedGroups.get(group) : undefined
    if (existing) {
      return existing
    }

    const seen = countByLang.get(lang) ?? 0
    countByLang.set(lang, seen + 1)

    const id: CustomCodeSampleId = seen === 0 ? `custom/${lang}` : `custom/${lang}/${seen}`
    // Named request examples share one language option; legacy samples remain separate.
    if (sample.example !== undefined) {
      linkedGroups.set(group, id)
    }
    return id
  })
}

/**
 * Generate client options for the request example block by filtering by allowed clients
 *
 * @param allowedClients - The list of allowed clients to include in the options
 * @returns A list of client option groups
 */
export const generateClientOptions = (allowedClients: AvailableClients = AVAILABLE_CLIENTS): ClientOptionGroup[] => {
  /** Create set of allowlist for quicker lookups */
  const allowedClientsSet = new Set(allowedClients)

  const options = snippetz()
    .clients()
    .flatMap((group) => {
      const options = group.clients.flatMap<ClientOption>((plugin) => {
        const id: AvailableClients[number] = `${group.key}/${plugin.client}`

        // If the client is not allowed, skip it
        if (!allowedClientsSet.has(id)) {
          return []
        }

        return {
          id,
          lang: getBuiltInClientLanguage(group.language ?? group.key, plugin.client),
          title: `${capitalize(group.title)} ${plugin.title}`,
          label: plugin.title,
          targetKey: group.key,
          targetTitle: group.title,
          clientKey: plugin.client,
        }
      })

      // If no clients are allowed, skip this group
      if (options.length === 0) {
        return []
      }

      return {
        label: group.title,
        key: group.key,
        options,
      }
    })

  return options
}
