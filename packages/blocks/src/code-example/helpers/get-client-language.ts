import { snippetz } from '@scalar/snippetz'

/** The language a built-in client's snippet is highlighted as: curl has its own grammar, the rest use their target's. */
export const getBuiltInClientLanguage = <Language extends string>(
  language: Language,
  client: string,
): Language | 'curl' => (client === 'curl' ? 'curl' : language)

/**
 * The language a client's code example is highlighted as, from its id.
 *
 * Built-in clients (`shell/curl`, `python/requests`) follow {@link getBuiltInClientLanguage}, and custom
 * code samples (`custom/python`, `custom/python/1`) are keyed by their own language. Lets a host start
 * loading the grammar for the selected client before any code example renders.
 *
 * @example
 * getClientLanguage('node/fetch') // 'node'
 * getClientLanguage('shell/curl') // 'curl'
 * getClientLanguage('custom/ruby') // 'ruby'
 */
export const getClientLanguage = (clientId: string): string => {
  const [target = '', client = ''] = clientId.split('/')

  if (target === 'custom') {
    return client || 'plaintext'
  }

  const language =
    snippetz()
      .clients()
      .find(({ key }) => key === target)?.language ?? target
  return getBuiltInClientLanguage(language, client)
}
