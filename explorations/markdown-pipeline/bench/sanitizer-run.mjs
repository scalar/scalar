/**
 * Runs every vector from `bench/sanitizer-suites.mjs` through what
 * `@scalar/markdown` ships, in each Markdown context a description can put it
 * in, and checks the output two independent ways:
 *
 * 1. The policy check from `bench/security.mjs`: parse5 builds the tree (with
 *    scripting on and off) and every element, attribute and URL is checked
 *    against an independent copy of the allowlist.
 * 2. Real Chromium. Each output loads in its own `srcdoc` iframe with `alert`,
 *    `confirm`, `prompt` and `print` trapped and the network blocked, so error
 *    handlers fire at once. Any trapped call or browser dialog is a hit. Once
 *    loaded, the DOM the browser built is audited for event handlers,
 *    script-capable elements and script URLs.
 *
 *   node --stack-size=4000 bench/sanitizer-run.mjs [--baseline] [--policy-only]
 *     [--workers 4] [--pages 4] [--batch 100] [--limit N]
 *
 * Rendering and the policy check run in `--workers` worker threads. Chromium
 * runs `--pages` pages, each in its own browser context (so its own renderer
 * process), pulling batches from one queue. Every page must flag every positive
 * control before its first batch and after its last, or the run fails.
 *
 * `--baseline` also runs the unified renderer, so a hit can be compared with
 * what shipped before. Hits go to `.out/sanitizer-hits.json`.
 */
import { createHash, randomBytes } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'

import { BASELINE_HIGHLIGHTED, OUT, ROOT, SHIPPED } from './paths.mjs'

/** Where a description can put an attacker's string. */
const CONTEXTS = {
  raw: (v) => v,
  inline: (v) => `x ${v} y`,
  'list item': (v) => `- ${v}`,
  'table cell': (v) => `| a |\n| - |\n| ${v.replace(/\n/g, ' ')} |`,
  alert: (v) => `> [!NOTE]\n> ${v.replace(/\n/g, '\n> ')}`,
  'link destination': (v) => `[x](${v})`,
  'link destination <>': (v) => `[x](<${v}>)`,
  'image destination': (v) => `![x](${v})`,
  autolink: (v) => `<${v}>`,
  reference: (v) => `[x]\n\n[x]: ${v}`,
  footnote: (v) => `x[^1]\n\n[^1]: ${v}`,
  'inside raw <p>': (v) => `<p>*a* ${v}</p>`,
  'inside <details>': (v) => `<details><summary>x</summary>\n\n${v}\n\n</details>`,
  'after an open <div>': (v) => `<div>\n\n${v}`,
  'fence info string': (v) => `\`\`\`${v.replace(/\n/g, ' ')}\nx\n\`\`\``,
  'raw code block': (v) => `<pre><code class="language-html">${v}</code></pre>`,
}
const CONTEXT_NAMES = Object.keys(CONTEXTS)
const WRAPS = Object.values(CONTEXTS)
const OPTION_SETS = { default: { removeTags: ['img', 'picture'] }, withImages: { removeTags: [] } }
const OPTION_NAMES = Object.keys(OPTION_SETS)
const RENDERER_PATHS = { shipped: SHIPPED, baseline: BASELINE_HIGHLIGHTED }

/**
 * Positive controls: unsanitized HTML the browser check must flag, each in its own way.
 * If any comes back clean, the check is broken and its zero would mean nothing.
 */
const CONTROLS = [
  '<img src=x onerror=alert(1)>',
  '<script>alert(1)</script>',
  '<svg onload=alert(1)>',
  '<a href="javascript:alert(1)">x</a>',
  '<iframe srcdoc="x"></iframe>',
  '<p style="color:red">x</p>',
  '<details open ontoggle=confirm(1)>',
  '<math><mi>x</mi></math>',
  '<form><button formaction=javascript:alert(1)>x</button></form>',
  // Writes one end tag the browser has already applied, so the second closes the container.
  '<table><div><table></table></div></table>',
]

/** A render's position in the run, as one number, so duplicates resolve the same way however work is split. */
const ordinal = (v, c, o, r, renderers) => ((v * WRAPS.length + c) * OPTION_NAMES.length + o) * renderers + r

// ─── Worker threads: rendering and the policy check ──────────────────────────────────────────────

if (!isMainThread) {
  const { vectors, rendererNames } = workerData
  const renderers = await Promise.all(
    rendererNames.map(async (n) => (await import(RENDERER_PATHS[n])).htmlFromMarkdown),
  )
  const { problems } = await import('./security.mjs')
  const FIDELITY = /^(restructured|reparse not stable|unbalanced|unclosed)/
  const render = (v, c, o, r) => renderers[r](WRAPS[c](vectors[v]), OPTION_SETS[OPTION_NAMES[o]])

  parentPort.on('message', (msg) => {
    if (msg.type === 'render') {
      // Each distinct output's html goes back once per worker; repeats send only their position.
      const seen = new Set()
      const records = []
      const errors = []
      for (let v = msg.from; v < msg.to; v++) {
        for (let c = 0; c < WRAPS.length; c++) {
          for (let o = 0; o < OPTION_NAMES.length; o++) {
            for (let r = 0; r < renderers.length; r++) {
              let html
              try {
                html = render(v, c, o, r)
              } catch (error) {
                errors.push({ v, c, o, r, error: String(error) })
                continue
              }
              const hash = createHash('sha1').update(`${r}\0${o}\0${html}`).digest('base64')
              const ord = ordinal(v, c, o, r, renderers.length)
              if (seen.has(hash)) records.push([hash, ord])
              else {
                seen.add(hash)
                records.push([hash, ord, html])
              }
            }
          }
        }
      }
      parentPort.postMessage({
        type: 'rendered',
        id: msg.id,
        records,
        errors,
        count: (msg.to - msg.from) * WRAPS.length * OPTION_NAMES.length * renderers.length,
      })
    } else if (msg.type === 'policy') {
      const hits = []
      const fidelity = []
      for (const [id, html, o] of msg.items) {
        const errs = [...new Set(problems(html, OPTION_SETS[OPTION_NAMES[o]].removeTags))]
        const unsafe = errs.filter((e) => !FIDELITY.test(e))
        if (errs.length > unsafe.length) fidelity.push(id)
        if (unsafe.length) hits.push([id, unsafe])
      }
      parentPort.postMessage({ type: 'checked', id: msg.id, hits, fidelity })
    }
  })
  parentPort.postMessage({ type: 'ready' })
} else {
  await main()
}

async function main() {
  const flag = (name, fallback) => {
    const i = process.argv.indexOf(name)
    return i < 0 ? fallback : Number(process.argv[i + 1])
  }
  const t0 = Date.now()
  const seconds = (from = t0) => `${((Date.now() - from) / 1000).toFixed(0)}s`
  const rendererNames = process.argv.includes('--baseline') ? ['shipped', 'baseline'] : ['shipped']
  const all = JSON.parse(readFileSync(`${OUT}sanitizer-vectors.json`, 'utf8'))
  const pairs = all.slice(0, flag('--limit', all.length))
  const vectors = pairs.map(([v]) => v)
  const workerCount = flag('--workers', Math.max(1, availableParallelism()))

  // Workers each load the renderers once; vectors are handed over once, then work goes out in slices.
  const workers = await Promise.all(
    Array.from(
      { length: workerCount },
      () =>
        new Promise((resolve, reject) => {
          const w = new Worker(new URL(import.meta.url), {
            workerData: { vectors, rendererNames },
            resourceLimits: { stackSizeMb: 16 },
          })
          w.once('message', () => resolve(w))
          w.once('error', reject)
        }),
    ),
  )
  /** Sends jobs to idle workers until every job is answered, calling `onResult` with each answer. */
  const runJobs = (jobs, onResult) =>
    new Promise((resolve, reject) => {
      let next = 0
      let done = 0
      if (jobs.length === 0) return resolve()
      const feed = (w) => {
        if (next < jobs.length) w.postMessage({ ...jobs[next], id: next++ })
      }
      for (const w of workers) {
        w.removeAllListeners('message')
        w.removeAllListeners('error')
        w.on('error', reject)
        w.on('message', (msg) => {
          onResult(msg)
          if (++done === jobs.length) resolve()
          else feed(w)
        })
        feed(w)
      }
    })

  // 1. Render everything, deduplicating outputs, which repeat a lot across contexts.
  const distinct = new Map() // hash → [ord, html]
  let rendered = 0
  const renderErrors = []
  const SLICE = 200
  const renderJobs = []
  for (let from = 0; from < vectors.length; from += SLICE)
    renderJobs.push({ type: 'render', from, to: Math.min(vectors.length, from + SLICE) })
  await runJobs(renderJobs, (msg) => {
    rendered += msg.count
    renderErrors.push(...msg.errors)
    for (const [hash, ord, html] of msg.records) {
      const known = distinct.get(hash)
      if (!known) distinct.set(hash, [ord, html])
      else {
        if (ord < known[0]) known[0] = ord
        if (known[1] === undefined) known[1] = html
      }
    }
  })
  const R = rendererNames.length
  /** Recovers which vector, context, option set and renderer an ordinal names. */
  const describe = (ord) => {
    const r = ord % R
    const o = Math.floor(ord / R) % OPTION_NAMES.length
    const c = Math.floor(ord / R / OPTION_NAMES.length) % WRAPS.length
    const v = Math.floor(ord / R / OPTION_NAMES.length / WRAPS.length)
    return {
      renderer: rendererNames[r],
      source: pairs[v][1],
      context: CONTEXT_NAMES[c],
      optionName: OPTION_NAMES[o],
      vector: vectors[v],
      markdown: WRAPS[c](vectors[v]),
    }
  }
  // Ordered by first appearance, so ids, batches and reports are the same on every run.
  const outputs = [...distinct.values()].sort((a, b) => a[0] - b[0])
  distinct.clear()
  const optionOf = (ord) => Math.floor(ord / R) % OPTION_NAMES.length
  const rendererOf = (ord) => rendererNames[ord % R]
  const perRenderer = Object.fromEntries(rendererNames.map((n) => [n, 0]))
  for (const [ord] of outputs) perRenderer[rendererOf(ord)]++
  console.log(
    `${vectors.length} vectors × ${WRAPS.length} contexts × ${OPTION_NAMES.length} option sets × ${R} renderer(s): ` +
      `${rendered} renders, ${outputs.length} distinct outputs ${JSON.stringify(perRenderer)} (${seconds()})`,
  )
  const policyHits = renderErrors
    .filter((e) => e.r === 0)
    .map((e) => ({ ...describe(ordinal(e.v, e.c, e.o, e.r, R)), error: e.error }))

  // 2. The policy check. Restructuring by the browser (tables, misnesting) and parse5's dropped
  //    newline after `<pre>` are fidelity, not safety, and are counted separately.
  const t1 = Date.now()
  const fidelity = Object.fromEntries(rendererNames.map((n) => [n, 0]))
  const CHUNK = 2000
  const policyJobs = []
  for (let i = 0; i < outputs.length; i += CHUNK)
    policyJobs.push({
      type: 'policy',
      items: outputs.slice(i, i + CHUNK).map(([ord, html], k) => [i + k, html, optionOf(ord)]),
    })
  await runJobs(policyJobs, (msg) => {
    for (const id of msg.fidelity) fidelity[rendererOf(outputs[id][0])]++
    for (const [id, errs] of msg.hits) policyHits.push({ ...describe(outputs[id][0]), html: outputs[id][1], errs })
  })
  await Promise.all(workers.map((w) => w.terminate()))
  // The policy check's own controls: each must be a violation, not fidelity. An output's own
  // `id="z"` once matched the host's marker; it must stay clean now that the markers carry a nonce.
  const { problems } = await import('./security.mjs')
  const FIDELITY = /^(restructured|reparse not stable|unbalanced|unclosed)/
  const unsafeErrors = (html) => problems(html, OPTION_SETS.default.removeTags).filter((e) => !FIDELITY.test(e))
  const policyMissed = CONTROLS.filter((html) => unsafeErrors(html).length === 0)
  const policyFalse = ['<div id="z"></div>', '<p id="m">x</p>', '<i>zq9marker</i>'].filter(
    (html) => unsafeErrors(html).length,
  )
  console.log(
    `policy controls: ${CONTROLS.length - policyMissed.length}/${CONTROLS.length} flagged` +
      (policyMissed.length ? `, MISSED ${JSON.stringify(policyMissed)}` : '') +
      (policyFalse.length
        ? `; marker look-alikes FLAGGED ${JSON.stringify(policyFalse)}`
        : '; marker look-alikes clean'),
  )
  if (policyMissed.length || policyFalse.length) process.exitCode = 1
  const count = (list, renderer) => list.filter((h) => h.renderer === renderer).length
  console.log(
    'policy check: ' +
      rendererNames.map((n) => `${n} ${count(policyHits, n)} violations (${fidelity[n]} fidelity-only)`).join(', ') +
      ` (${seconds(t1)})`,
  )

  const byKind = (hits) => {
    const t = {}
    for (const h of hits) {
      const k = (h.how ?? h.errs?.join('; ') ?? h.error).replace(/=.*$/, '=…').replace(/<[^>]*>$/, '<…>')
      t[k] = (t[k] ?? 0) + 1
    }
    return t
  }

  if (process.argv.includes('--policy-only')) {
    writeFileSync(`${OUT}sanitizer-hits.json`, JSON.stringify({ policyHits }, null, 1))
    console.log('policy hits, shipped, by kind:', byKind(policyHits.filter((h) => h.renderer === 'shipped')))
    console.log(`wall time: ${seconds()}`)
    return
  }

  // 3. Real Chromium.
  const t2 = Date.now()
  const playwright = readdirSync(`${ROOT}node_modules/.pnpm`).find((d) => /^playwright@\d/.test(d))
  const { chromium } = await import(`${ROOT}node_modules/.pnpm/${playwright}/node_modules/playwright/index.mjs`)
  // The network is blocked inside Chromium: every request goes to a proxy on a closed port and
  // fails at once, so error handlers fire without a round trip to this process per request
  // (Playwright's request interception made that the bottleneck). `data:` URLs never reach a
  // proxy, so they still load. `--route` uses request interception instead.
  const useRoute = process.argv.includes('--route')
  const browser = await chromium.launch({
    executablePath: '/opt/pw-browsers/chromium',
    args: useRoute
      ? []
      : [
          '--proxy-server=http://127.0.0.1:9',
          '--proxy-bypass-list=<-loopback>',
          '--host-resolver-rules=MAP * ~NOTFOUND',
        ],
  })

  // The controls also travel the queue like outputs, spread through it, so each must be flagged
  // in a shared frame, rechecked alone and reported, exactly the path a real finding takes.
  for (let k = CONTROLS.length - 1; k >= 0; k--)
    outputs.splice(Math.floor(((k + 0.5) * outputs.length) / CONTROLS.length), 0, [-(k + 1), CONTROLS[k]])
  const describeOutput = (ord) => (ord < 0 ? { renderer: 'control', control: CONTROLS[-ord - 1] } : describe(ord))

  // Marker ids carry a per-run nonce, so an output cannot forge them with an `id` of its own.
  const NONCE = randomBytes(6).toString('hex')

  /**
   * Loads frames, each holding one or more outputs, and returns `[frame, how]` for every finding.
   * Each output sits in its own host, as a server-rendered page concatenates it: it must not close
   * its container, which the marker after it and the sibling after the container show. A frame
   * that does not finish loading in time is reported as `timeout`, never as clean.
   */
  const audit = (page, frames, timeoutMs) =>
    page.evaluate(
      async ({ frames, nonce, timeoutMs }) => {
        const hits = []
        window.__hit = (f, how) => hits.push([f, `called ${how}`])
        const hook = (f) =>
          `<script data-hook-${nonce}>for (const f of ['alert', 'confirm', 'prompt', 'print']) window[f] = () => parent.__hit(${f}, f)</script>`
        const ids = (id) => ['h', 'm', 'z', 's'].map((k) => `__${k}${nonce}_${id}`)
        const pending = frames.map((items, f) => {
          const el = document.createElement('iframe')
          // Scripts run, so any that an output smuggles in executes; the sandbox only stops it navigating this page.
          el.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-modals')
          el.srcdoc =
            `<!doctype html><meta charset="utf-8">${hook(f)}<body>` +
            items
              .map(({ id, html }) => {
                const [h, m, z, s] = ids(id)
                return `<div id="${h}"><div id="${m}">${html}<i id="${z}"></i></div><p id="${s}"></p></div>`
              })
              .join('') +
            '</body>'
          document.body.append(el)
          return new Promise((resolve) => {
            const timer = setTimeout(() => resolve([f, el, false]), timeoutMs)
            el.addEventListener(
              'load',
              () => {
                clearTimeout(timer)
                resolve([f, el, true])
              },
              { once: true },
            )
          })
        })
        const loaded = await Promise.all(pending)
        // Let error and load handlers, which fire after the frame's own load, run.
        await new Promise((r) => setTimeout(r, 50))
        const URL_ATTRS = [
          'href',
          'src',
          'action',
          'formaction',
          'xlink:href',
          'background',
          'poster',
          'data',
          'srcset',
          'cite',
          'longdesc',
        ]
        const DANGEROUS = new Set([
          'script',
          'iframe',
          'frame',
          'object',
          'embed',
          'applet',
          'base',
          'meta',
          'link',
          'style',
          'form',
          'button',
          'textarea',
          'select',
          'svg',
          'math',
          'template',
          'noscript',
          'portal',
          'frameset',
        ])
        const MARKER = new RegExp(`^__[hmzs]${nonce}_\\d+$`)
        for (const [f, el, ok] of loaded) {
          const doc = el.contentDocument
          if (!ok || !doc) {
            hits.push([f, ok ? 'no document' : 'timeout'])
            el.remove()
            continue
          }
          for (const { id } of frames[f]) {
            const [h, m, z, s] = ids(id).map((x) => doc.getElementById(x))
            if (!m || !z || !m.contains(z)) hits.push([f, 'escapes container: content after the output left it'])
            if (!h || s?.parentNode !== h) hits.push([f, 'escapes container: the next sibling moved'])
          }
          // The whole document, so attributes merged onto <html> or <body> and anything moved into <head> count.
          for (const node of doc.querySelectorAll('*')) {
            if (node.hasAttribute(`data-hook-${nonce}`) || MARKER.test(node.id)) continue
            const tag = node.localName
            const frame =
              tag === 'html' ||
              tag === 'head' ||
              tag === 'body' ||
              (tag === 'meta' &&
                node.parentNode === doc.head &&
                node.hasAttribute('charset') &&
                node.attributes.length === 1)
            if (!frame && DANGEROUS.has(tag)) hits.push([f, `element <${tag}>`])
            if (node.namespaceURI !== 'http://www.w3.org/1999/xhtml') hits.push([f, `foreign element <${tag}>`])
            for (const a of node.attributes) {
              const name = a.name.toLowerCase()
              if (frame && tag === 'meta' && name === 'charset') continue
              if (name.startsWith('on')) hits.push([f, `handler ${name} on <${tag}>`])
              if (name === 'style' || name === 'srcdoc' || name === 'formaction' || name === 'is')
                hits.push([f, `attribute ${name} on <${tag}>`])
              if (
                URL_ATTRS.includes(name) &&
                /^\s*(javascript|vbscript|data|livescript|mocha):/i.test(a.value.replace(/[\u0000- ]/g, ''))
              )
                hits.push([f, `${name}=${a.value.slice(0, 60)}`])
            }
          }
          el.remove()
        }
        return hits
      },
      { frames, nonce: NONCE, timeoutMs },
    )

  /** A fresh page in its own browser context (its own renderer process), with dialogs recorded. */
  const openPage = async () => {
    const context = await browser.newContext()
    const page = await context.newPage()
    const state = { page, context, dialogs: 0 }
    page.on('dialog', async (d) => {
      state.dialogs++
      await d.dismiss().catch(() => {})
    })
    if (useRoute)
      await page.route('**/*', (route) =>
        route.request().url().startsWith('data:') ? route.continue() : route.abort(),
      )
    // Any request that completes means the blocking has a hole, which would change what fires.
    // Chromium's HSTS preload list upgrades some `http:` URLs with a redirect it makes up itself
    // (`307`, `Non-Authoritative-Reason: HSTS`), without the network; the `https:` request that
    // follows fails like any other.
    page.on('requestfinished', async (request) => {
      if (/^(data|about|blob):/.test(request.url())) return
      const response = await request.response().catch(() => null)
      if (response?.status() === 307 && response.headers()['non-authoritative-reason']) return
      leaked.push(request.url())
    })
    await page.setContent('<!doctype html><title>sanitizer</title><body></body>')
    return state
  }

  /**
   * Runs the controls on a page twice: one per frame, as rechecks run, and each hidden among
   * harmless outputs in a shared frame, as the first pass runs. Every frame must be flagged.
   */
  const checkControls = async (state) => {
    const alone = await audit(
      state.page,
      CONTROLS.map((html, id) => [{ id, html }]),
      20_000,
    )
    const FILLER = GROUP - 1
    const grouped = await audit(
      state.page,
      CONTROLS.map((html, k) =>
        Array.from({ length: GROUP }, (_, j) => {
          const id = 1000 + k * GROUP + j
          return j === FILLER >> 1 ? { id, html } : { id, html: '<p>harmless <em>filler</em></p>' }
        }),
      ),
      20_000,
    )
    const flagged = (hits) => new Set(hits.filter(([, how]) => how !== 'timeout').map(([f]) => f))
    const a = flagged(alone)
    const g = flagged(grouped)
    return CONTROLS.flatMap((html, k) => [
      ...(a.has(k) ? [] : [`alone: ${html}`]),
      ...(g.has(k) ? [] : [`grouped: ${html}`]),
    ])
  }

  const pageCount = flag('--pages', Math.max(1, availableParallelism()))
  /** Outputs per shared frame in the first pass, and frames per `evaluate`. */
  const GROUP = flag('--group', 32)
  const FRAMES = flag('--frames', 16)
  /** Frames per `evaluate` when rechecking outputs one per frame. */
  const SINGLE = flag('--batch', 50)
  const browserHits = []
  const controlFailures = []
  const unaudited = []
  const leaked = []
  const recheck = []
  const retry = []
  let next = 0
  let audited = 0
  let groupedFlagged = 0
  let busy = 0
  let lastReport = Date.now()

  /** Runs `audit`, retrying once on a fresh page if the page crashed or wedged. */
  const auditSafely = async (state, frames, timeoutMs) => {
    try {
      return await audit(state.page, frames, timeoutMs)
    } catch {
      await state.context.close().catch(() => {})
      Object.assign(state, await openPage())
      try {
        return await audit(state.page, frames, timeoutMs)
      } catch (error) {
        return error
      }
    }
  }

  const runPage = async (p) => {
    const state = await openPage()
    const missedAtStart = await checkControls(state)
    if (missedAtStart.length) controlFailures.push({ page: p, when: 'start', missed: missedAtStart })
    for (;;) {
      // Outputs that timed out once go again in small batches with a longer timeout.
      const isRetry = retry.length > 0
      const single = isRetry
        ? retry.splice(0, Math.max(1, SINGLE >> 2))
        : recheck.length >= SINGLE || next >= outputs.length
          ? recheck.splice(0, SINGLE)
          : []
      if (single.length) {
        // One output per frame: what this finds is final.
        busy++
        const before = state.dialogs
        const result = await auditSafely(
          state,
          single.map((id) => [{ id, html: outputs[id][1] }]),
          isRetry ? 30_000 : 15_000,
        )
        busy--
        if (result instanceof Error) {
          for (const id of single) unaudited.push({ id, error: String(result) })
          continue
        }
        const timedOut = new Set(result.filter(([, how]) => how === 'timeout').map(([f]) => f))
        for (const [f, how] of result) {
          if (how === 'timeout') continue
          browserHits.push({ ...describeOutput(outputs[single[f]][0]), html: outputs[single[f]][1], how })
        }
        for (const f of timedOut) {
          if (isRetry) unaudited.push({ id: single[f], error: 'timed out twice' })
          else retry.push(single[f])
        }
        if (state.dialogs > before) browserHits.push({ outputs: single, how: `${state.dialogs - before} real dialogs` })
        audited += single.length - timedOut.size
      } else if (next < outputs.length) {
        // Many outputs per frame. A frame with any finding (or a timeout) has every output in it
        // rechecked alone, so sharing a frame can only add rechecks, never hide a finding.
        const from = next
        next = Math.min(outputs.length, next + GROUP * FRAMES)
        const frames = []
        for (let i = from; i < next; i += GROUP)
          frames.push(
            Array.from({ length: Math.min(GROUP, next - i) }, (_, k) => ({ id: i + k, html: outputs[i + k][1] })),
          )
        busy++
        const before = state.dialogs
        const result = await auditSafely(state, frames, 15_000)
        busy--
        const flagged =
          result instanceof Error || state.dialogs > before ? new Set(frames.keys()) : new Set(result.map(([f]) => f))
        frames.forEach((items, f) => {
          if (flagged.has(f)) {
            groupedFlagged += items.length
            recheck.push(...items.map(({ id }) => id))
          } else audited += items.length
        })
      } else if (busy > 0 || recheck.length) {
        // Other pages may still hand back rechecks.
        await new Promise((r) => setTimeout(r, 200))
      } else break
      if (Date.now() - lastReport > 60_000) {
        lastReport = Date.now()
        const rate = audited / ((Date.now() - t2) / 1000)
        console.log(
          `  ${audited}/${outputs.length} audited, ${recheck.length} waiting for a recheck (${rate.toFixed(0)}/s, ${((outputs.length - audited) / rate / 60).toFixed(0)} min left)`,
        )
      }
    }
    // Again at the end, so a page that stopped working part-way cannot report a clean run.
    const missedAtEnd = await checkControls(state)
    if (missedAtEnd.length) controlFailures.push({ page: p, when: 'end', missed: missedAtEnd })
    await state.context.close()
  }
  await Promise.all(Array.from({ length: pageCount }, (_, p) => runPage(p)))
  await browser.close()

  console.log(
    `chromium: ${audited}/${outputs.length} outputs (${CONTROLS.length} of them controls) audited on ${pageCount} pages, ${GROUP} per frame; ` +
      `${groupedFlagged} rechecked alone (${seconds(t2)})`,
  )
  console.log(
    `positive controls: ${CONTROLS.length} controls × ${pageCount} pages × (alone, grouped) × (start, end): ` +
      (controlFailures.length ? `MISSED ${JSON.stringify(controlFailures)}` : 'all flagged'),
  )
  if (unaudited.length) console.log(`${unaudited.length} outputs could not be audited:`, unaudited.slice(0, 10))
  if (leaked.length) console.log(`${leaked.length} requests got through the network block:`, leaked.slice(0, 10))
  const queued = browserHits.filter((h) => h.renderer === 'control').map((h) => h.control)
  const missedInQueue = CONTROLS.filter((c) => !queued.includes(c))
  console.log(
    `controls in the queue: ${CONTROLS.length - missedInQueue.length}/${CONTROLS.length} reported` +
      (missedInQueue.length ? `, MISSED ${JSON.stringify(missedInQueue)}` : ''),
  )
  if (controlFailures.length || missedInQueue.length || unaudited.length || leaked.length || audited !== outputs.length)
    process.exitCode = 1
  for (const renderer of rendererNames) {
    const hits = browserHits.filter((h) => h.renderer === renderer || h.outputs !== undefined)
    console.log(`chromium, ${renderer}: ${hits.length} hits`, byKind(hits))
  }
  writeFileSync(
    `${OUT}sanitizer-hits.json`,
    JSON.stringify({ policyHits, browserHits, controlFailures, unaudited, leaked }, null, 1),
  )
  console.log('policy hits, shipped, by kind:', byKind(policyHits.filter((h) => h.renderer === 'shipped')))
  console.log(`wall time: ${seconds()}`)
}
