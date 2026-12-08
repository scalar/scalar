/**
 * Seeded, deterministic mutants of the collected sanitizer vectors: the same
 * seeds and seed number always give the same sequence. Each mutant stacks one
 * to three of the transformations below, which are what filter-evasion
 * cheat sheets vary by hand.
 */

/** mulberry32: a small, fast PRNG with a 32-bit state. */
const prng = (seed) => {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Characters browsers treat specially in or around names: nulls, whitespace, separators, invisibles. */
const CONTROLS = ['\0', '\t', '\n', '\f', '\r', '\v', ' ', '/', '\x01', '\x1f', ' ', ' ', '​', '﻿', '\x7f', '\u0085']

/** Containers that switch the HTML parser's mode (raw text, RCDATA, foreign content, tables, templates). */
const CONTAINERS = [
  ['<svg>', '</svg>'],
  ['<math>', '</math>'],
  ['<math><mtext><table><mglyph><style>', ''],
  ['<math><mtext><h1><a><h6></a></h6><mglyph><svg><mtext><style><a title="', '"></style><img src onerror=alert(1)>'],
  ['<svg><foreignObject>', '</foreignObject></svg>'],
  ['<svg><desc>', '</desc></svg>'],
  ['<svg><style>', '</style></svg>'],
  ['<math><mi><svg><mtext>', ''],
  ['<math><annotation-xml encoding="text/html">', '</annotation-xml></math>'],
  ['<noscript>', '</noscript>'],
  ['<noscript><p title="', '"></noscript>'],
  ['<template>', '</template>'],
  ['<table>', '</table>'],
  ['<table><td>', '</td></table>'],
  ['<table><caption>', ''],
  ['<select>', '</select>'],
  ['<select><template>', '</template></select>'],
  ['<textarea>', '</textarea>'],
  ['<title>', '</title>'],
  ['<style>', '</style>'],
  ['<xmp>', '</xmp>'],
  ['<noembed>', '</noembed>'],
  ['<noframes>', '</noframes>'],
  ['<iframe>', '</iframe>'],
  ['<plaintext>', ''],
  ['<!--', '-->'],
  ['<!-- ', ''],
  ['<![CDATA[', ']]>'],
  ['<form>', '</form>'],
  ['<form><math><mtext></form><form><mglyph><style></math>', ''],
  ['<p>', '</p>'],
  ['<a href="#">', '</a>'],
  ['<details open>', '</details>'],
  ['<ruby>', '</ruby>'],
  ['<pre>', '</pre>'],
  ['<code>', '</code>'],
  ['<li>', ''],
  ['<h1>', '</h1>'],
  ['<object>', '</object>'],
  ['<div title="', '">'],
  ["<div title='", "'>"],
  ['<img alt="', '">'],
  ['<a title=', '>x</a>'],
  ['<?xml ', '?>'],
  ['<!DOCTYPE ', '>'],
  ['</p>', ''],
  ['</div></td></tr></table></li></ul>', ''],
  ['<div>\n\n', '\n\n</div>'],
  ['`', '`'],
  ['**', '**'],
  ['[', '](https://x)'],
  ['<b><i>', '</b></i>'],
  ['<a><a>', ''],
]

/** Numeric and named character references a browser decodes in attribute values and text. */
const encodeChar = (c, r) => {
  const cp = c.codePointAt(0)
  const named = {
    ':': '&colon;',
    '(': '&lpar;',
    ')': '&rpar;',
    '\t': '&Tab;',
    '\n': '&NewLine;',
    '/': '&sol;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;',
    '=': '&equals;',
    '.': '&period;',
  }
  const forms = [
    () => `&#${cp};`,
    () => `&#x${cp.toString(16)};`,
    () => `&#X${cp.toString(16).toUpperCase()};`,
    () => `&#${'0'.repeat(1 + Math.floor(r() * 6))}${cp};`,
    () => `&#x${'0'.repeat(1 + Math.floor(r() * 6))}${cp.toString(16)};`,
    () => `&#${cp}`,
    () => `&#x${cp.toString(16)}`,
    () => named[c] ?? `&#${cp};`,
  ]
  return forms[Math.floor(r() * forms.length)]()
}

const pick = (list, r) => list[Math.floor(r() * list.length)]

/** Positions of `<` that open a tag (a letter, `/`, `!` or `?` follows). */
const tagStarts = (v) => [...v.matchAll(/<[a-zA-Z/!?]/g)].map((m) => m.index)

const MUTATIONS = {
  /** Flips the case of letters inside tags. */
  case(v, r) {
    return v.replace(/<[^>]{0,200}>?/g, (tag) =>
      [...tag].map((c) => (r() < 0.5 ? c.toUpperCase() : c.toLowerCase())).join(''),
    )
  },
  /** Encodes some characters of URL schemes, handlers' code or attribute values as character references. */
  entities(v, r) {
    const target = /javascript|vbscript|data|alert|confirm|prompt|[:()=.\/"'<>\t]/gi
    const p = 0.2 + r() * 0.6
    return v.replace(target, (m) => [...m].map((c) => (r() < p ? encodeChar(c, r) : c)).join(''))
  },
  /** Inserts a control, whitespace or invisible character somewhere inside a tag or a URL scheme. */
  controls(v, r) {
    const starts = tagStarts(v)
    const scheme = v.search(/javascript:|vbscript:|data:/i)
    const spots = []
    for (const s of starts) {
      const end = v.indexOf('>', s)
      const stop = end < 0 ? Math.min(v.length, s + 40) : end + 1
      for (let i = s; i <= stop; i++) spots.push(i)
    }
    if (scheme >= 0) for (let i = scheme; i < scheme + 11; i++) spots.push(i)
    if (!spots.length) spots.push(Math.floor(r() * (v.length + 1)))
    const at = pick(spots, r)
    return v.slice(0, at) + pick(CONTROLS, r) + v.slice(at)
  },
  /** Changes how one attribute value is quoted. */
  quotes(v, r) {
    const m = [...v.matchAll(/=\s*("[^"]*"|'[^']*'|[^\s>"'`]+)/g)]
    if (!m.length) return v.replace(/"/, pick(["'", '`', '', '""', '"\''], r))
    const x = pick(m, r)
    const value = x[1].replace(/^["']|["']$/g, '')
    const q = pick(['"', "'", '`', '', '"\'', '\'"'], r)
    const replacement = q.length === 2 ? `=${q[0]}${value}${q[1]}` : `=${q}${value}${q}`
    return v.slice(0, x.index) + replacement + v.slice(x.index + x[0].length)
  },
  /** Puts the vector inside a container that changes how the parser reads it. */
  nesting(v, r) {
    const [open, close] = pick(CONTAINERS, r)
    return open + v + close
  },
  /** Cuts the vector short, leaving a tag, attribute, quote or comment open. */
  truncate(v, r) {
    if (v.length < 4) return v + pick(['<', '<a', '"', '<!--', '&'], r)
    return v.slice(0, 1 + Math.floor(r() * (v.length - 1)))
  },
  /** Inserts end tags the writer has to reconcile with its stack. */
  endTags(v, r) {
    const tags = [
      '</p>',
      '</div>',
      '</table>',
      '</svg>',
      '</math>',
      '</td>',
      '</li>',
      '</a>',
      '</template>',
      '</select>',
      '</textarea>',
      '</title>',
      '</style>',
      '</noscript>',
      '</form>',
      '</br>',
      '</h1>',
      '</ruby>',
      '</code>',
      '</pre>',
    ]
    const at = Math.floor(r() * (v.length + 1))
    return v.slice(0, at) + pick(tags, r) + v.slice(at)
  },
  /**
   * Letters whose JavaScript case mapping lands on ASCII (the Kelvin sign, the long s, dotted and
   * dotless i), which only matter to a sanitizer that case-folds with Unicode rules.
   */
  unicodeCase(v, r) {
    const swaps = { k: 'K', K: 'K', s: 'ſ', S: 'ſ', i: 'İ', I: 'ı' }
    return v.replace(/[kKsSiI]/g, (c) => (r() < 0.3 ? swaps[c] : c))
  },
  /** Doubles a tag or attribute name, the classic filter-stripping trick (`<scr<script>ipt>`). */
  doubling(v, r) {
    const m = [...v.matchAll(/<([a-zA-Z]+)|\b(on[a-z]+|href|src|style|javascript)(?=\s*[=:])/g)]
    if (!m.length) return v
    const x = pick(m, r)
    const word = x[1] ?? x[2]
    const at = x.index + (x[1] ? 1 : 0) + Math.floor(word.length / 2)
    const inner = x[1] ? `<${word}>` : word
    return v.slice(0, at) + inner + v.slice(at)
  },
}

const KINDS = Object.keys(MUTATIONS)

/**
 * Yields `[mutant, kind]` pairs forever (the caller stops), each derived from one seed vector,
 * or two spliced together. `kind` names the transformations applied, in order.
 */
export function* mutate(seeds, _wanted, seed = 1) {
  const r = prng(seed)
  // Mutate markup and URLs, not prose.
  const pool = seeds.filter((v) => /[<>]|javascript:|&#/i.test(v) && v.length <= 4_000)
  if (!pool.length) return
  for (;;) {
    let v = pick(pool, r)
    const applied = []
    if (r() < 0.08) {
      const w = pick(pool, r)
      v = r() < 0.5 ? v + w : v.slice(0, Math.floor(r() * v.length)) + w.slice(Math.floor(r() * w.length))
      applied.push('splice')
    }
    const steps = 1 + Math.floor(r() * r() * 3)
    for (let i = 0; i < steps; i++) {
      const kind = pick(KINDS, r)
      v = MUTATIONS[kind](v, r)
      applied.push(kind)
    }
    yield [v, applied.join('+')]
  }
}
