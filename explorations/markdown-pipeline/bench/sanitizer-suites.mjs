/**
 * Collects the attack vectors of other sanitizers' and XSS projects' test
 * suites into `.out/sanitizer-vectors.json`, as `[vector, source]` pairs, and a
 * per-source count into `.out/sanitizer-sources.json`.
 *
 *   node bench/sanitizer-suites.mjs [--mutants 50000] [--offline]
 *
 * Every file is downloaded as text into its source's own folder under
 * `SANITIZER_CORPUS` (default `.out/sanitizer-corpus/`), reused from there on
 * the next run, and parsed as data. Nothing downloaded is imported, evaluated
 * or run: suites written in JavaScript, Python, Ruby, PHP, Java, C#, Go or Rust
 * have their string literals extracted by a scanner for that language's
 * literal syntax. `--offline` reads only what is already downloaded.
 *
 * After the real sources, `bench/sanitizer-mutations.mjs` derives seeded,
 * deterministic mutants (case, entity encodings, control characters in names,
 * quoting, nesting in parser-switching containers, splices).
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

import { OUT } from './paths.mjs'
import { mutate } from './sanitizer-mutations.mjs'

const RAW = 'https://raw.githubusercontent.com/'
const CDN = 'https://cdn.jsdelivr.net/gh/'
const CORPUS = (process.env.SANITIZER_CORPUS ?? `${OUT}sanitizer-corpus`).replace(/\/?$/, '/')
const offline = process.argv.includes('--offline')
const flag = (name, fallback) => {
  const i = process.argv.indexOf(name)
  return i < 0 ? fallback : Number(process.argv[i + 1])
}

/** A file name that is safe on disk, whatever the URL holds. */
const safePath = (url) =>
  url
    .replace(/^https?:\/\//, '')
    .split(/[/?]/)
    .map(
      (p) =>
        decodeURIComponent(p)
          .replace(/[^\w.@+-]/g, '_')
          .replace(/^\.+/, '_') || '_',
    )
    .join('/')

/** Downloads a URL into `folder` once, as text, and returns the text. */
const fetchInto = async (folder, url) => {
  const file = `${CORPUS}${folder}/${safePath(url)}`
  if (existsSync(file)) return readFileSync(file, 'utf8')
  if (offline) throw new Error(`${url}: not downloaded`)
  const res = await fetch(url, { signal: AbortSignal.timeout(90_000) })
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  const text = await res.text()
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, text)
  return text
}

/** A file of a GitHub repository, from raw.githubusercontent.com, falling back to jsDelivr's mirror. */
const gh = async (folder, repo, ref, path) => {
  const encoded = path.replace(/^\//, '').split('/').map(encodeURIComponent).join('/')
  try {
    return await fetchInto(folder, `${RAW}${repo}/${ref}/${encoded}`)
  } catch (error) {
    if (offline) throw error
    return fetchInto(folder, `${CDN}${repo}@${ref}/${encoded}`)
  }
}

/** A page of a GitHub wiki. */
const wiki = (folder, repo, page) => fetchInto(folder, `${RAW}wiki/${repo}/${encodeURIComponent(page)}.md`)

/** The files of a GitHub repository at a ref, from jsDelivr's listing (which refuses repositories over 50 MB). */
const list = async (folder, repo, ref) => {
  const text = await fetchInto(folder, `https://data.jsdelivr.com/v1/packages/gh/${repo}@${ref}?structure=flat`)
  const json = JSON.parse(text)
  if (!json.files) throw new Error(`${repo}: ${json.message ?? 'no listing'}`)
  return json.files.map((f) => f.name)
}

/** Unescapes a backslash-escaped string literal body (the escapes common to C-family languages). */
const unescape = (body) =>
  body.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|U[0-9a-fA-F]{8}|x[0-9a-fA-F]{2}|[0-7]{1,3}|\r?\n|.)/g, (_, e) => {
    try {
      if (e[0] === 'u' || e[0] === 'U') return String.fromCodePoint(Number.parseInt(e.replace(/[uU{}]/g, ''), 16))
    } catch {
      return e
    }
    if (e[0] === 'x') return String.fromCharCode(Number.parseInt(e.slice(1), 16))
    if (/^[0-7]+$/.test(e)) return e === '0' ? '\0' : String.fromCharCode(Number.parseInt(e, 8))
    if (e === '\n' || e === '\r\n') return ''
    return { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', e: '\x1b', a: '\x07' }[e] ?? e
  })

/** Removes the indentation every non-blank line shares (Ruby's `<<~`, Java text blocks, Python dedent). */
const dedent = (s) => {
  const lines = s.split('\n')
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => /^[ \t]*/.exec(l)[0].length))
  return Number.isFinite(indent) ? lines.map((l) => l.slice(indent)).join('\n') : s
}

/**
 * The literal syntax of each language the suites are written in. `line`: line comment starts.
 * `single`: what a single quote is (`escaped` string, `raw` string that only escapes `\\` and
 * `\'`, or a `char` literal to skip). The scanner reads left to right, so quotes inside
 * comments and comment markers inside strings are both handled.
 */
const LANGS = {
  js: { line: ['//'], block: true, single: 'escaped', backtick: 'template' },
  py: { line: ['#'], single: 'escaped', triple: true, rawPrefix: true },
  rb: { line: ['#'], single: 'raw', heredoc: 'ruby', interpolation: '#{' },
  php: { line: ['//', '#'], block: true, single: 'raw', heredoc: 'php', interpolation: '{$' },
  java: { line: ['//'], block: true, single: 'char', textBlock: true },
  cs: { line: ['//'], block: true, single: 'char', verbatim: true, textBlock: true },
  go: { line: ['//'], block: true, single: 'char', backtick: 'raw' },
  rs: { line: ['//'], block: true, single: 'char', rustRaw: true },
}

/** Every string literal in a source file of `lang`, in order. Literals that interpolate are skipped. */
const literals = (src, lang = 'js') => {
  const L = LANGS[lang]
  const out = []
  const n = src.length
  let i = 0
  // Heredoc bodies start on the next line, after the rest of the line with the opener is scanned.
  let resumeAt = -1
  const push = (s, interpolates = false) => {
    if (!interpolates) out.push(s)
  }
  /** The end of a quoted literal starting at `i` (on the quote), honoring backslash escapes. */
  const endOf = (q, from, escapes = true, multiline = false) => {
    for (let j = from; j < n; j++) {
      const c = src[j]
      if (escapes && c === '\\') j++
      else if (c === q) return j
      else if (c === '\n' && !multiline) return -1
    }
    return -1
  }
  while (i < n) {
    const c = src[i]
    if (c === '\n' && resumeAt > i) {
      i = resumeAt
      resumeAt = -1
      continue
    }
    if (L.line.some((t) => src.startsWith(t, i))) {
      // `#` starts a comment in Ruby and PHP but not inside `#{`; `//` in a URL is inside a string already.
      const e = src.indexOf('\n', i)
      i = e < 0 ? n : e
      continue
    }
    if (L.block && src.startsWith('/*', i)) {
      const e = src.indexOf('*/', i + 2)
      i = e < 0 ? n : e + 2
      continue
    }
    if (L.textBlock && src.startsWith('"""', i)) {
      const e = src.indexOf('"""', i + 3)
      if (e < 0) break
      const body = src.slice(i + 3, e).replace(/^[^\n]*\n/, '')
      push(lang === 'java' ? unescape(dedent(body)) : dedent(body))
      i = e + 3
      continue
    }
    if (L.triple && (src.startsWith('"""', i) || src.startsWith("'''", i))) {
      const q = src.slice(i, i + 3)
      let e = i + 3
      while (e < n && !src.startsWith(q, e)) e += src[e] === '\\' ? 2 : 1
      const raw = /[rR]$/.test(src.slice(Math.max(0, i - 2), i).replace(/[bBuUfF]/g, ''))
      const body = src.slice(i + 3, e)
      push(raw ? body : unescape(body), /[fF][rR]?$/.test(src.slice(Math.max(0, i - 2), i)) && body.includes('{'))
      i = e + 3
      continue
    }
    if (L.verbatim && c === '@' && src[i + 1] === '"') {
      let e = i + 2
      for (; e < n; e++) {
        if (src[e] === '"') {
          if (src[e + 1] === '"') e++
          else break
        }
      }
      push(src.slice(i + 2, e).replace(/""/g, '"'))
      i = e + 1
      continue
    }
    if (L.rustRaw && c === 'r' && /^r(#*)"/.test(src.slice(i, i + 20)) && !/\w/.test(src[i - 1] ?? '')) {
      const hashes = /^r(#*)"/.exec(src.slice(i, i + 20))[1]
      const start = i + 2 + hashes.length
      const e = src.indexOf(`"${hashes}`, start)
      if (e < 0) break
      push(src.slice(start, e))
      i = e + 1 + hashes.length
      continue
    }
    if (L.heredoc === 'ruby' && c === '<' && src[i + 1] === '<') {
      const m = /^<<([~-]?)(['"]?)([A-Z_][A-Z0-9_]*)\2/.exec(src.slice(i, i + 64))
      if (m) {
        const bodyStart = src.indexOf('\n', i) + 1
        const re = new RegExp(`^[ \\t]*${m[3]}[ \\t]*$`, 'm')
        const rest = src.slice(bodyStart)
        const t = re.exec(rest)
        if (bodyStart > 0 && t) {
          let body = rest.slice(0, t.index).replace(/\n$/, '')
          if (m[1] === '~') body = dedent(body)
          push(m[2] === "'" ? body : unescape(body), m[2] !== "'" && body.includes('#{'))
          resumeAt = bodyStart + t.index + t[0].length
          i += m[0].length
          continue
        }
      }
    }
    if (L.heredoc === 'php' && src.startsWith('<<<', i)) {
      const m = /^<<<[ \t]*(['"]?)([A-Za-z_]\w*)\1\r?\n/.exec(src.slice(i, i + 64))
      if (m) {
        const bodyStart = i + m[0].length
        const re = new RegExp(`^[ \\t]*${m[2]}\\b`, 'm')
        const t = re.exec(src.slice(bodyStart))
        if (t) {
          const body = dedent(src.slice(bodyStart, bodyStart + t.index).replace(/\r?\n$/, ''))
          push(m[1] === "'" ? body : unescape(body), m[1] !== "'" && /\{\$|\$\w/.test(body))
          i = bodyStart + t.index + t[0].length
          continue
        }
      }
    }
    if (c === '"') {
      const e = endOf('"', i + 1, true, lang === 'rb' || lang === 'php')
      if (e < 0) {
        i++
        continue
      }
      const body = src.slice(i + 1, e)
      const raw = L.rawPrefix && /(^|[^\w])[bB]?[rR][bB]?$/.test(src.slice(Math.max(0, i - 3), i))
      const interpolates =
        (L.interpolation && body.includes(L.interpolation)) ||
        (lang === 'py' && /(^|[^\w])[rRbB]?[fF][rR]?$/.test(src.slice(Math.max(0, i - 3), i)) && body.includes('{'))
      push(raw ? body : unescape(body), interpolates)
      i = e + 1
      continue
    }
    if (c === "'") {
      if (L.single === 'char') {
        // A char literal ('x', '\n', '\u1234'); anything else (a Rust lifetime) is not a string.
        const m = /^'(?:\\(?:u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|.)|[^'\\\n])'/.exec(src.slice(i, i + 16))
        i += m ? m[0].length : 1
        continue
      }
      const e = endOf("'", i + 1, true, lang === 'rb' || lang === 'php')
      if (e < 0) {
        i++
        continue
      }
      const body = src.slice(i + 1, e)
      const raw =
        L.single === 'raw' || (L.rawPrefix && /(^|[^\w])[bB]?[rR][bB]?$/.test(src.slice(Math.max(0, i - 3), i)))
      push(raw ? body.replace(/\\([\\'])/g, '$1') : unescape(body))
      i = e + 1
      continue
    }
    if (c === '`' && L.backtick) {
      const e = endOf('`', i + 1, L.backtick === 'template', true)
      if (e < 0) break
      const body = src.slice(i + 1, e)
      if (L.backtick === 'raw') push(body)
      else push(unescape(body), body.includes('${'))
      i = e + 1
      continue
    }
    i++
  }
  return out
}

/** The bodies of fenced code blocks in a Markdown file. */
const fences = (markdown) =>
  [...markdown.matchAll(/^([ \t]*)(`{3,}|~{3,})[^\n]*\n([\s\S]*?)\n[ \t]*\2[ \t]*$/gm)].map((m) =>
    // Cheat sheets nest fences in list items: strip the fence's own indentation from every line.
    m[3].replace(new RegExp(`^${m[1]}`, 'gm'), ''),
  )

/** Inline code spans in a Markdown file, which is how some write-ups list one vector each. */
const codeSpans = (markdown) =>
  [...markdown.replace(/^(`{3,}|~{3,})[\s\S]*?^\1/gm, '').matchAll(/(`+)([^`][\s\S]*?)\1(?!`)/g)].map((m) =>
    m[2].trim(),
  )

/** A block and each of its non-empty lines, since cheat sheets mix one-vector-per-line and multi-line vectors. */
const blockAndLines = (block) => [block, ...block.split('\n').filter((l) => l.trim())]

/** Lines of a list. Some lists put thousands of space-separated payloads on one line: those split between tags. */
const lines = (text) => text.split(/\r?\n/).flatMap((l) => (l.length > 20_000 ? l.split(/(?<=>) (?=<)/) : [l]))

const looksLikeAttack = (s) => /[<>]|javascript|vbscript|data:|on\w+\s*=|&#|\\u00|expression\(/i.test(s)

/** Decodes the five XML entities and numeric references, for payloads stored in XML. */
const xmlText = (s) =>
  s
    .replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(Number.parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&(lt|gt|quot|apos|amp);/g, (_, e) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[e])

/** The `#data` sections of html5lib-format `.dat` files (tree construction, encoding, WPT's sanitizer tests). */
const datSections = (text) =>
  [...text.matchAll(/^#data\n([\s\S]*?)\n#(?:errors|document|encoding|config)/gm)].map((m) => m[1])

const vectors = new Map()
const sources = []
const add = (source, list) => {
  let n = 0
  const unique = new Set()
  for (const v of list) {
    if (typeof v !== 'string' || !v.trim() || v.length > 20_000) continue
    unique.add(v)
    if (!vectors.has(v)) {
      vectors.set(v, source)
      n++
    }
  }
  sources.push({ source, unique: unique.size, new: n })
  console.log(`${source.padEnd(48)} ${String(unique.size).padStart(6)} unique ${String(n).padStart(6)} new`)
}

/** Literals of a source file that look like markup or a URL. */
const attackLiterals = (text, lang) => literals(text, lang).filter(looksLikeAttack)

/** Fetches every file of `repo` whose path matches, and adds its literals as one source per file. */
const repoFiles = async (folder, label, repo, ref, match, extract) => {
  const files = (await list(folder, repo, ref)).filter((f) => match.test(f))
  if (files.length === 0) throw new Error(`${repo}: no files match ${match}`)
  for (const f of files) {
    try {
      add(`${label} ${f.split('/').at(-1)}`.slice(0, 48), extract(await gh(folder, repo, ref, f), f))
    } catch (error) {
      console.log(`${label} ${f}: FAILED ${error.message}`)
      sources.push({ source: `${label} ${f}`, failed: error.message })
    }
  }
}

/** Several named files of one repository, each its own source. A missing file is reported, not fatal. */
const files = async (folder, label, repo, ref, paths, extract) => {
  for (const p of paths) {
    try {
      const text = await gh(folder, repo, ref, p)
      add(`${label} ${p.split('/').at(-1)}`.slice(0, 48), extract(text, p))
    } catch (error) {
      console.log(`${label} ${p}: FAILED ${error.message}`)
      sources.push({ source: `${label} ${p}`, failed: error.message })
    }
  }
}

const langOf = (path) =>
  ({ js: 'js', mjs: 'js', ts: 'js', py: 'py', rb: 'rb', php: 'php', java: 'java', cs: 'cs', go: 'go', rs: 'rs' })[
    path.split('.').at(-1)
  ] ?? 'js'
const fromCode = (text, path) => attackLiterals(text, langOf(path))
const fromLines = (text) => lines(text).filter(looksLikeAttack)
const fromMarkdown = (text) => [...fences(text).flatMap(blockAndLines), ...codeSpans(text)].filter(looksLikeAttack)

const suites = {
  // ── The original sources ─────────────────────────────────────────────────────────────────────

  /** DOMPurify's own regression fixtures: every payload it is tested against. */
  async dompurify() {
    const text = await gh('dompurify', 'cure53/DOMPurify', 'main', 'test/fixtures/expect.mjs')
    const payloads = [...text.matchAll(/"payload"\s*:\s*("(?:\\[\s\S]|[^"\\])*")/g)].map((m) => JSON.parse(m[1]))
    add('DOMPurify fixtures', payloads)
  },

  /** Cure53's HTML5 Security Cheatsheet, with its payload placeholders filled in. */
  async h5sc() {
    const items = await gh('h5sc', 'cure53/H5SC', 'master', 'items.js')
    const payloads = await gh('h5sc', 'cure53/H5SC', 'master', 'payloads.js')
    const fill = Object.fromEntries(
      [...payloads.matchAll(/'(\w+)'\s*:\s*'((?:\\[\s\S]|[^'\\])*)'/g)].map((m) => [m[1], unescape(m[2])]),
    )
    const data = [...items.matchAll(/'data'\s*:\s*'((?:\\[\s\S]|[^'\\])*)'/g)].map((m) =>
      unescape(m[1]).replace(/%(\w+)%/g, (all, k) => fill[k] ?? all),
    )
    add('HTML5 Security Cheatsheet (H5SC)', data)
  },

  async owasp() {
    const md = await gh(
      'owasp-cheatsheets',
      'OWASP/CheatSheetSeries',
      'master',
      'cheatsheets/XSS_Filter_Evasion_Cheat_Sheet.md',
    )
    add('OWASP XSS Filter Evasion', fences(md).flatMap(blockAndLines).filter(looksLikeAttack))
  },

  /** Every `code` sample in PortSwigger's XSS cheat sheet. */
  async portswigger() {
    const folder = 'portswigger-xss-cheatsheet'
    const all = (await list(folder, 'PortSwigger/xss-cheatsheet-data', 'master')).filter((f) =>
      /^\/json\/.*\.json$/.test(f),
    )
    const codes = []
    const walk = (v) => {
      if (Array.isArray(v)) return v.forEach(walk)
      if (v && typeof v === 'object') {
        for (const [k, x] of Object.entries(v)) {
          if (k === 'code' && typeof x === 'string') codes.push(x)
          else walk(x)
        }
      }
    }
    for (const f of all) walk(JSON.parse(await gh(folder, 'PortSwigger/xss-cheatsheet-data', 'master', f)))
    add('PortSwigger XSS cheat sheet', codes)
  },

  async payloadsAllTheThings() {
    await repoFiles(
      'payloadsallthethings',
      'PayloadsAllTheThings',
      'swisskyrepo/PayloadsAllTheThings',
      'master',
      /^\/XSS Injection\/(Intruders\/.*\.txt|[^/]*\.md)$/,
      (text, f) => (f.endsWith('.md') ? fences(text).flatMap(blockAndLines) : lines(text)).filter(looksLikeAttack),
    )
  },

  async markdownXss() {
    const text = await gh(
      'markdown-xss-payloads',
      'cujanovic/Markdown-XSS-Payloads',
      'master',
      'Markdown-XSS-Payloads.txt',
    )
    add('Markdown-XSS-Payloads', lines(text))
  },

  /** The inputs of sanitize-html's tests: string literals that look like markup or URLs. */
  async sanitizeHtml() {
    const text = await gh('sanitize-html', 'apostrophecms/sanitize-html', 'main', 'test/test.js')
    add('sanitize-html tests', attackLiterals(text, 'js'))
  },

  async bleach() {
    await files(
      'bleach',
      'bleach',
      'mozilla/bleach',
      'main',
      ['tests/test_clean.py', 'tests/test_linkify.py', 'tests/test_html5lib_shim.py'],
      fromCode,
    )
  },

  async hastUtilSanitize() {
    const input = await gh('hast-util-sanitize', 'syntax-tree/hast-util-sanitize', 'main', 'test/input.html')
    const tests = await gh('hast-util-sanitize', 'syntax-tree/hast-util-sanitize', 'main', 'test/index.js')
    add('hast-util-sanitize tests', [...blockAndLines(input), ...attackLiterals(tests, 'js')])
  },

  /**
   * html5lib's tree-construction tests: documents whose parse is surprising
   * (misnesting, foreign content, raw text, adoption agency). These are what
   * mutation XSS is built from.
   */
  async html5lib() {
    // `HTML5LIB_TESTS` points at a local `tree-construction` folder, such as the one in the
    // `html5lib` source distribution on PyPI. It is read as well as the downloaded files, which
    // covers files jsDelivr still lists but GitHub no longer serves.
    const local = process.env.HTML5LIB_TESTS
    const texts = []
    if (local) {
      for (const f of readdirSync(local).filter((f) => f.endsWith('.dat')))
        texts.push(readFileSync(`${local}/${f}`, 'utf8'))
    }
    const folder = 'html5lib-tests'
    const all = (await list(folder, 'html5lib/html5lib-tests', 'master')).filter((f) =>
      /^\/tree-construction\/.*\.dat$/.test(f),
    )
    let missing = 0
    for (const f of all) {
      try {
        texts.push(await gh(folder, 'html5lib/html5lib-tests', 'master', f))
      } catch {
        missing++
      }
    }
    if (missing) console.log(`html5lib tree-construction: ${missing} of ${all.length} listed files not served`)
    add('html5lib tree-construction', texts.flatMap(datSections))
  },

  // ── Payload lists ────────────────────────────────────────────────────────────────────────────

  /** SecLists' XSS lists. jsDelivr refuses to list SecLists (over 50 MB), so the paths are named. */
  async seclists() {
    const names = [
      'XSS-BruteLogic.txt',
      'XSS-Bypass-Strings-BruteLogic.txt',
      'XSS-Cheat-Sheet-PortSwigger.txt',
      'XSS-Jhaddix.txt',
      'XSS-OFJAAAH.txt',
      'XSS-payloadbox.txt',
      'XSS-RSNAKE.txt',
      'XSS-Somdev.txt',
      'XSS-Vectors-Mario.txt',
      'XSS-With-Context-Jhaddix.txt',
      'xss-without-parentheses-semi-colons-portswigger.txt',
    ]
    const robot = ['XSS-EnDe-h4k.txt', 'XSS-EnDe-mario.txt', 'XSS-EnDe-xssAttacks.txt', 'XSS-Fuzzing.txt']
    await files(
      'seclists',
      'SecLists',
      'danielmiessler/SecLists',
      'master',
      [
        ...names.map((n) => `Fuzzing/XSS/human-friendly/${n}`),
        ...[...names.filter((n) => n !== 'XSS-With-Context-Jhaddix.txt'), ...robot].map(
          (n) => `Fuzzing/XSS/robot-friendly/${n}`,
        ),
      ],
      fromLines,
    )
  },

  async fuzzdb() {
    await repoFiles(
      'fuzzdb',
      'fuzzdb',
      'fuzzdb-project/fuzzdb',
      'master',
      /^\/attack\/(xss|html_js_fuzz)\/.*\.txt$/,
      fromLines,
    )
  },

  /**
   * payloadbox/xss-payload-list (also published as ismailtasdelen/xss-payload-list) no longer
   * resolves on GitHub. SecLists' `XSS-payloadbox.txt` (above) and foospidy's copy are the list.
   */
  async foospidy() {
    await files(
      'foospidy-payloads',
      'foospidy',
      'foospidy/payloads',
      'master',
      [
        'other/xss/ismailtasdelen.txt',
        'other/xss/packetstorm.txt',
        'other/xss/kirankarnad.txt',
        'other/xss/jsf__k.txt',
      ],
      fromLines,
    )
  },

  async xsstrike() {
    await files('xsstrike', 'XSStrike', 's0md3v/XSStrike', 'master', ['core/config.py'], fromCode)
  },

  async awesomeXss() {
    await files(
      'awesomexss',
      'AwesomeXSS',
      's0md3v/AwesomeXSS',
      'master',
      ['README.md', 'Database/event-handlers.md'],
      fromMarkdown,
    )
  },

  async hackvault() {
    const folder = 'hackvault'
    await files(folder, 'HackVault', '0xsobky/HackVault', 'master', ['XSS-polyglot.js'], (t) => [t.trim(), ...lines(t)])
    add(
      'HackVault wiki polyglot',
      fromMarkdown(await wiki(folder, '0xsobky/HackVault', 'Unleashing-an-Ultimate-XSS-Polyglot')),
    )
  },

  /** Bo0oM's fuzz.txt is a path list; only its XSS lines count. */
  async fuzzTxt() {
    await files('bo0om-fuzz', 'Bo0oM fuzz.txt', 'Bo0oM/fuzz.txt', 'master', ['fuzz.txt'], (t) =>
      lines(t).filter((l) => /[<>]|javascript:|on\w+=|alert\(/i.test(l)),
    )
  },

  async otherLists() {
    await files(
      'xsuperbug-payloads',
      'xsuperbug',
      'xsuperbug/payloads',
      'master',
      ['XSS', 'XSS -2', 'polyglot', 'File/OTHER/lamer-payloads-xD.txt'],
      fromLines,
    )
    await files(
      'intruderpayloads',
      '1N3 IntruderPayloads',
      '1N3/IntruderPayloads',
      'master',
      [
        'FuzzLists/xss_find_inject.txt',
        'FuzzLists/xss_funny_stored.txt',
        'FuzzLists/xss_payloads_quick.txt',
        'FuzzLists/xss_remote_payloads-http.txt',
        'FuzzLists/xss_remote_payloads-https.txt',
        'FuzzLists/xss_swf_fuzz.txt',
        'FuzzLists/xss_escape_chars.txt',
        'FuzzLists/xss_grep.txt',
      ],
      fromLines,
    )
    await files('wfuzz', 'wfuzz', 'xmendez/wfuzz', 'master', ['wordlist/Injections/XSS.txt'], fromLines)
    await files(
      'blns',
      'big-list-of-naughty-strings',
      'minimaxir/big-list-of-naughty-strings',
      'master',
      ['blns.txt'],
      (t) => lines(t).filter((l) => !l.startsWith('#') && looksLikeAttack(l)),
    )
    await files(
      'infosecwarrior',
      'InfoSecWarrior',
      'InfoSecWarrior/Offensive-Payloads',
      'main',
      ['Cross-Site-Scripting-XSS-Payloads.txt', 'Html-Injection-Payloads.txt'],
      fromLines,
    )
    await files(
      'pgaijin66',
      'pgaijin66 XSS-Payloads',
      'pgaijin66/XSS-Payloads',
      'master',
      ['payload/payload.txt'],
      fromLines,
    )
    await files(
      'capture0x',
      'XSS-LOADER',
      'capture0x/XSS-LOADER',
      'master',
      ['polyglot.txt', 'xss-payloads.txt'],
      fromLines,
    )
    await files(
      'renwax23',
      'RenwaX23 XSS-Payloads',
      'RenwaX23/XSS-Payloads',
      'master',
      ['Without-Parentheses.md'],
      (t) => [...fromMarkdown(t), ...lines(t).filter((l) => /^\s*</.test(l))],
    )
    await files('terjanq', 'Tiny-XSS-Payloads', 'terjanq/Tiny-XSS-Payloads', 'master', ['payloads.js'], fromCode)
    await files('awesome-waf', 'Awesome-WAF', '0xInfection/Awesome-WAF', 'master', ['README.md'], fromMarkdown)
    await files(
      'yahoo-xss-filters',
      'yahoo xss-filters',
      'yahoo/xss-filters',
      'master',
      ['tests/fuzz/bin/seed.xss'],
      fromLines,
    )
    await files(
      'zap-extensions',
      'ZAP XSS scan rule',
      'zaproxy/zap-extensions',
      'main',
      ['addOns/ascanrules/src/main/java/org/zaproxy/zap/extension/ascanrules/CrossSiteScriptingScanRule.java'],
      fromCode,
    )
  },

  async moreLists() {
    await repoFiles(
      'proviesec-xss-payload-list',
      'Proviesec xss-payload-list',
      'Proviesec/xss-payload-list',
      'main',
      /^\/xss-[\w-]+\.txt$/,
      fromLines,
    )
    await files(
      'xsser',
      'XSSer',
      'epsylon/xsser',
      'master',
      [
        'core/fuzzing/vectors.py',
        'core/fuzzing/DCP.py',
        'core/fuzzing/DOM.py',
        'core/fuzzing/HTTPsr.py',
        'core/fuzzing/heuristic.py',
      ],
      fromCode,
    )
    await files(
      'dalfox',
      'dalfox',
      'hahwul/dalfox',
      'main',
      ['internal/payload/xss.go', 'internal/payload/entity.go', 'internal/payload/bav.go'],
      fromCode,
    )
    // Every HTML feature that can make a request: a catalogue of URL-bearing attributes and elements.
    await files('httpleaks', 'Cure53 HTTPLeaks', 'cure53/HTTPLeaks', 'main', ['leak.html'], (t) =>
      blockAndLines(t).filter(looksLikeAttack),
    )
  },

  // ── Mutation XSS research ────────────────────────────────────────────────────────────────────

  async mxssResearch() {
    const folder = 'mxss-research'
    add(
      'Masato Kinugawa filter bypass',
      fromMarkdown(await wiki(folder, 'masatokinugawa/filterbypass', "Browser's-XSS-Filter-Bypass-Cheat-Sheet")),
    )
    add('Cure53 XSS Challenge Wiki prompt.ml', fromMarkdown(await wiki(folder, 'cure53/XSSChallengeWiki', 'prompt.ml')))
  },

  // ── Other sanitizers' test suites ────────────────────────────────────────────────────────────

  async dompurifyOther() {
    await files(
      'dompurify',
      'DOMPurify',
      'cure53/DOMPurify',
      'main',
      ['test/test-suite.js', 'test/fuzz/sanitize.fast-check.js'],
      fromCode,
    )
  },

  async owaspJava() {
    await repoFiles(
      'owasp-java-html-sanitizer',
      'OWASP java-html-sanitizer',
      'OWASP/java-html-sanitizer',
      'main',
      /src\/test\/(java\/.*Test\.java|resources\/org\/owasp\/html\/htmllexerinput1\.html)$/,
      (t, f) => (f.endsWith('.html') ? blockAndLines(t) : fromCode(t, f)),
    )
  },

  async antisamy() {
    await files(
      'antisamy',
      'AntiSamy',
      'nahsra/antisamy',
      'main',
      [
        'src/test/java/org/owasp/validator/html/test/AntiSamyTest.java',
        'src/test/java/org/owasp/validator/html/test/LiteralTest.java',
      ],
      fromCode,
    )
  },

  async jsoup() {
    await repoFiles(
      'jsoup',
      'jsoup',
      'jhy/jsoup',
      'master',
      /src\/test\/java\/org\/jsoup\/(safety|parser)\/.*Test\.java$/,
      fromCode,
    )
  },

  async rubySanitizers() {
    await repoFiles('rgrove-sanitize', 'sanitize (Ruby)', 'rgrove/sanitize', 'main', /^\/test\/test_.*\.rb$/, fromCode)
    await repoFiles('loofah', 'loofah', 'flavorjones/loofah', 'main', /^\/test\/.*\.rb$/, fromCode)
    await repoFiles(
      'rails-html-sanitizer',
      'rails-html-sanitizer',
      'rails/rails-html-sanitizer',
      'main',
      /^\/test\/.*\.rb$/,
      fromCode,
    )
  },

  /** html5lib's sanitizer data (JSON per line), shipped by loofah and html5lib-python. */
  async html5libSanitizer() {
    // loofah's copy has `/* */` comments, so each string field is read on its own rather than as one JSON document.
    const parse = (text) =>
      [...text.matchAll(/"(?:input|output|xhtml|rexml|libxml|libgumbo)"\s*:\s*("(?:\\[\s\S]|[^"\\])*")/g)].map((m) =>
        JSON.parse(m[1]),
      )
    await files('loofah', 'loofah', 'flavorjones/loofah', 'main', ['test/assets/testdata_sanitizer_tests1.dat'], parse)
    await files(
      'html5lib-python',
      'html5lib-python',
      'html5lib/html5lib-python',
      'master',
      ['html5lib/tests/sanitizer-testdata/tests1.dat'],
      parse,
    )
    await files(
      'html5lib-python',
      'html5lib-python',
      'html5lib/html5lib-python',
      'master',
      ['html5lib/tests/test_sanitizer.py', 'html5lib/tests/test_parser2.py', 'html5lib/tests/test_tokenizer2.py'],
      fromCode,
    )
  },

  async ammonia() {
    await files('ammonia', 'ammonia', 'rust-ammonia/ammonia', 'master', ['src/lib.rs'], fromCode)
  },

  async bluemonday() {
    await files(
      'bluemonday',
      'bluemonday',
      'microcosm-cc/bluemonday',
      'main',
      ['sanitize_test.go', 'helpers_test.go', 'policy_test.go', 'policies_test.go', 'example_test.go'],
      fromCode,
    )
  },

  async htmlSanitizerDotNet() {
    await files(
      'mganss-htmlsanitizer',
      'HtmlSanitizer (.NET)',
      'mganss/HtmlSanitizer',
      'master',
      ['test/HtmlSanitizer.Tests/Tests.cs', 'test/HtmlSanitizer.Tests/FragmentTests.cs'],
      fromCode,
    )
  },

  async closure() {
    await files(
      'closure-library',
      'Closure',
      'google/closure-library',
      'master',
      [
        'closure/goog/html/sanitizer/html_test_vectors.js',
        'closure/goog/html/sanitizer/htmlsanitizer_test.js',
        'closure/goog/html/sanitizer/noclobber_test.js',
        'closure/goog/html/sanitizer/csssanitizer_test.js',
        'closure/goog/html/sanitizer/unsafe_test.js',
        'closure/goog/html/safeurl_test_vectors.js',
        'closure/goog/html/javascript_url_test_vectors.js',
        'closure/goog/html/safehtml_test.js',
      ],
      fromCode,
    )
  },

  async jsSanitizers() {
    await files(
      'js-xss',
      'js-xss',
      'leizongmin/js-xss',
      'master',
      [
        'test/test_xss.js',
        'test/test_custom_method.js',
        'test/test_html_parser.js',
        'test/test_filter_xss_with_result.js',
      ],
      fromCode,
    )
    await files(
      'yahoo-xss-filters',
      'yahoo xss-filters',
      'yahoo/xss-filters',
      'master',
      ['tests/unit/xss-filters.js', 'tests/unit/private-xss-filters.js'],
      fromCode,
    )
  },

  async pythonSanitizers() {
    await files(
      'lxml-html-clean',
      'lxml_html_clean',
      'fedora-python/lxml_html_clean',
      'main',
      ['tests/test_clean.py'],
      fromCode,
    )
    await files(
      'lxml-html-clean',
      'lxml_html_clean',
      'fedora-python/lxml_html_clean',
      'main',
      ['tests/test_clean.txt'],
      (t) =>
        // Doctests: the source lines after `>>>`, and their expected output.
        [...attackLiterals(t, 'py'), ...lines(t).filter((l) => /^\s*</.test(l))],
    )
    await files('nh3', 'nh3', 'messense/nh3', 'main', ['tests/test_nh3.py'], fromCode)
    await files(
      'matthiask-html-sanitizer',
      'html-sanitizer (Python)',
      'matthiask/html-sanitizer',
      'main',
      ['html_sanitizer/tests.py'],
      fromCode,
    )
  },

  async phpSanitizers() {
    const hp = 'ezyang/htmlpurifier'
    const xml = await gh('htmlpurifier', hp, 'master', 'smoketests/xssAttacks.xml')
    add(
      'HTML Purifier xssAttacks.xml',
      [...xml.matchAll(/<code>([\s\S]*?)<\/code>/g)].map((m) => xmlText(m[1])),
    )
    await files(
      'htmlpurifier',
      'HTML Purifier',
      hp,
      'master',
      [
        'tests/HTMLPurifier/LexerTest.php',
        'tests/HTMLPurifier/Strategy/MakeWellFormedTest.php',
        'tests/HTMLPurifier/Strategy/MakeWellFormed_ErrorsTest.php',
        'tests/HTMLPurifier/Strategy/RemoveForeignElementsTest.php',
        'tests/HTMLPurifier/Strategy/RemoveForeignElements_ErrorsTest.php',
        'tests/HTMLPurifier/Strategy/FixNestingTest.php',
        'tests/HTMLPurifier/Strategy/ValidateAttributesTest.php',
        'tests/HTMLPurifier/AttrDef/CSSTest.php',
        'tests/HTMLPurifier/AttrDef/URITest.php',
        'tests/HTMLPurifier/AttrDef/HTML/IDTest.php',
        'tests/HTMLPurifier/AttrDef/HTML/ClassTest.php',
        'tests/HTMLPurifier/EncoderTest.php',
        'tests/HTMLPurifier/EntityParserTest.php',
        'tests/HTMLPurifier/URIParserTest.php',
        'tests/HTMLPurifier/URIFilter/MungeTest.php',
        'tests/HTMLPurifier/HTMLModule/SafeScriptingTest.php',
        'tests/HTMLPurifier/HTMLModule/SafeObjectTest.php',
        'tests/HTMLPurifier/HTMLModule/TidyTest.php',
        'tests/HTMLPurifier/Injector/AutoParagraphTest.php',
        'tests/HTMLPurifier/Injector/LinkifyTest.php',
        'tests/HTMLPurifierTest.php',
      ],
      fromCode,
    )
    await files('voku-anti-xss', 'voku anti-xss', 'voku/anti-xss', 'master', ['tests/XssTest.php'], fromCode)
    await files(
      'wordpress-kses',
      'WordPress kses',
      'WordPress/wordpress-develop',
      'trunk',
      ['tests/phpunit/tests/kses.php'],
      fromCode,
    )
    await files(
      'symfony-html-sanitizer',
      'Symfony HtmlSanitizer',
      'symfony/symfony',
      '7.2',
      ['src/Symfony/Component/HtmlSanitizer/Tests/HtmlSanitizerAllTest.php'],
      fromCode,
    )
  },

  // ── Parser conformance ───────────────────────────────────────────────────────────────────────

  /** html5lib's tokenizer tests (JSON), with `doubleEscaped` inputs decoded. */
  async html5libTokenizer() {
    const folder = 'html5lib-tests'
    const all = (await list(folder, 'html5lib/html5lib-tests', 'master')).filter((f) =>
      /^\/tokenizer\/.*\.test$/.test(f),
    )
    const inputs = []
    for (const f of all) {
      const json = JSON.parse(await gh(folder, 'html5lib/html5lib-tests', 'master', f))
      for (const t of [...(json.tests ?? []), ...(json.xmlViolationTests ?? [])]) {
        if (typeof t.input !== 'string') continue
        inputs.push(t.doubleEscaped ? unescape(t.input) : t.input)
      }
    }
    add('html5lib tokenizer', inputs)
    const enc = (await list(folder, 'html5lib/html5lib-tests', 'master')).filter((f) => /^\/encoding\/.*\.dat$/.test(f))
    const docs = []
    for (const f of enc) docs.push(...datSections(await gh(folder, 'html5lib/html5lib-tests', 'master', f)))
    add('html5lib encoding', docs)
  },

  /**
   * Web Platform Tests for the HTML Sanitizer API and the HTML parser. The `.dat` files are in
   * html5lib's format; the parser tests are pages whose string literals are the markup under test.
   * raw.githubusercontent.com does not serve WPT here, so these come from wpt.live.
   */
  async wpt() {
    const folder = 'wpt'
    const base = 'https://wpt.live/'
    const dats = [
      'sanitizer-api/sethtml-safety.sub.dat',
      'sanitizer-api/sethtml-unsafety.sub.dat',
      'sanitizer-api/sethtml-tree-construction.sub.dat',
      'sanitizer-api/sanitizer-script-tokenizer.sub.dat',
      'sanitizer-api/sanitizer-in-adoption-agency.sub.dat',
      'sanitizer-api/sethtmlunsafe-toplevel-template-script.sub.dat',
    ]
    for (const d of dats) {
      try {
        add(`WPT ${d.split('/').at(-1)}`, datSections(await fetchInto(folder, base + d)))
      } catch (error) {
        console.log(`WPT ${d}: FAILED ${error.message}`)
        sources.push({ source: `WPT ${d}`, failed: error.message })
      }
    }
    const pages = []
    for (const dir of ['sanitizer-api/', 'html/syntax/parsing/']) {
      const index = await fetchInto(folder, base + dir)
      for (const m of index.matchAll(/href="([\w.-]+\.html)"/g)) {
        if (/\.headers$/.test(m[1])) continue
        try {
          pages.push(...attackLiterals(await fetchInto(folder, base + dir + m[1]), 'js'))
        } catch (error) {
          console.log(`WPT ${dir}${m[1]}: FAILED ${error.message}`)
        }
      }
    }
    add('WPT sanitizer-api and parsing pages', pages)
  },
}

for (const [name, run] of Object.entries(suites)) {
  try {
    await run()
  } catch (error) {
    console.log(`${name}: FAILED ${error.message}`)
    sources.push({ source: name, failed: error.message })
  }
}
const real = vectors.size
console.log(`real sources: ${real} unique vectors`)

// Deterministic mutants of the real vectors, so a rerun on the same downloads gives the same set.
const wanted = flag('--mutants', 50_000)
if (wanted > 0) {
  const seeds = [...vectors.keys()]
  const before = vectors.size
  // Each mutant's source names every transformation applied; the tally counts each one it uses.
  const byKind = {}
  let attempts = 0
  for (const [v, kind] of mutate(seeds, wanted, 0x5ca1a7)) {
    if (vectors.size - before >= wanted || ++attempts > wanted * 10) break
    if (v.length > 20_000 || !v.trim() || vectors.has(v)) continue
    vectors.set(v, `mutation: ${kind}`)
    for (const k of new Set(kind.split('+'))) byKind[k] = (byKind[k] ?? 0) + 1
  }
  sources.push({ source: 'mutations', unique: vectors.size - before, new: vectors.size - before, byKind })
  console.log(`mutations: ${vectors.size - before} new vectors; uses per transformation:`, byKind)
}

// An empty or failed collection must not replace a good vector file: a run over it would pass trivially.
if (vectors.size === 0) {
  console.error(`no vectors collected; is the download cache at ${CORPUS}? (set SANITIZER_CORPUS)`)
  process.exit(1)
}
writeFileSync(`${OUT}sanitizer-vectors.json`, JSON.stringify([...vectors]))
writeFileSync(`${OUT}sanitizer-sources.json`, JSON.stringify({ real, total: vectors.size, sources }, null, 1))
console.log(`total: ${vectors.size} unique vectors (${real} from real sources)`)
