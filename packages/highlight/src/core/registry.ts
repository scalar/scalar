import { compile } from './compile'
import type { CompiledGrammar, Grammar } from './types'

/**
 * Language registry.
 *
 * Registering is cheap — grammars are compiled on first use, not on import —
 * so a bundle that registers ten languages and highlights one only pays for
 * the one.
 */
const sources = new Map<string, Grammar>()

/**
 * Compiled forms, keyed by the grammar object. Compiling costs far more than
 * highlighting a snippet, so each grammar pays for it once, whether it is
 * passed directly or looked up by name. Weak keys let a grammar built on the
 * fly be collected with its compiled form.
 */
const compiledByGrammar = new WeakMap<Grammar, CompiledGrammar>()

/** Compiles a grammar on first use. Later calls reuse the result. */
const compileOnce = (grammar: Grammar): CompiledGrammar => {
  const hit = compiledByGrammar.get(grammar)
  if (hit) {
    return hit
  }
  const built = compile(grammar)
  compiledByGrammar.set(grammar, built)
  return built
}

/**
 * Registers grammars under their names and aliases, replacing any language that
 * already uses the name. A grammar that has been used before keeps its compiled
 * form, so register a new object to change a language.
 */
export const registerLanguage = (...grammars: Grammar[]): void => {
  for (const grammar of grammars) {
    const name = grammar.name.toLowerCase()
    const keys = [name, ...(grammar.aliases ?? [])].map((key) => key.toLowerCase())

    // Re-registering replaces a language outright, so retire every name the
    // previous grammar answered to before claiming the new one's. Retiring only
    // the canonical name would leave each alias pointing at the grammar this
    // call is replacing.
    const previous = sources.get(name)
    if (previous) {
      for (const key of [previous.name, ...(previous.aliases ?? [])]) {
        const lower = key.toLowerCase()
        if (sources.get(lower) === previous) {
          sources.delete(lower)
        }
      }
    }

    for (const key of keys) {
      sources.set(key, grammar)
    }
  }
}

export const isRegistered = (name: string): boolean => {
  return sources.has(name.toLowerCase())
}

/** Canonical names of registered languages, without aliases. */
export const listLanguages = (): string[] => {
  return [...new Set([...sources.values()].map((g) => g.name))].sort()
}

const isCompiled = (value: Grammar | CompiledGrammar): value is CompiledGrammar => {
  return 'root' in value
}

/** Looks up a language and compiles it on first use. */
export const getLanguage = (name: string): CompiledGrammar | undefined => {
  const grammar = sources.get(name.toLowerCase())
  return grammar && compileOnce(grammar)
}

/**
 * Accepts a registered language name, a grammar, or an already-compiled
 * grammar. Throws on an unknown name — silently rendering unhighlighted code
 * hides typos in a `lang` prop for a long time.
 *
 * A grammar is compiled the first time it is used, so do not change the object
 * after that: the change may be ignored. Pass a new object instead.
 */
export const resolveGrammar = (lang: string | Grammar | CompiledGrammar): CompiledGrammar => {
  if (typeof lang !== 'string') {
    return isCompiled(lang) ? lang : compileOnce(lang)
  }
  const found = getLanguage(lang)
  if (found) {
    return found
  }

  const known = listLanguages()
  throw new Error(
    `Language "${lang}" is not registered. ` +
      (known.length
        ? `Registered: ${known.join(', ')}.`
        : `Import it and call registerLanguage(), or use loadLanguage() from "@scalar/highlight/lazy".`),
  )
}
