# Markdown pipeline exploration

> [!NOTE]
> The pipeline has moved into the package: it lives in [`packages/markdown/src/pipeline`](../../packages/markdown/src/pipeline) and is what `htmlFromMarkdown`, `getHeadings` and `splitContent` from `@scalar/markdown` use. The unified renderer it replaced is still in the package behind `@scalar/markdown/renderer` (for `@scalar/code-highlight`), and this directory keeps the harness that compares the two. #10739, mentioned throughout, is the PR that created `@scalar/markdown` and has since merged, so its rows are what `main` was before the move.

Can a purpose-built Markdown pipeline beat the unified/remark/rehype stack behind `htmlFromMarkdown` (`@scalar/code-highlight`, moving to `@scalar/markdown` in #10739) on **bundle size and speed**, without giving up rendering parity or safety?

**Yes.** The prototype, now in [`packages/markdown/src/pipeline`](../../packages/markdown/src/pipeline), is **6.6× smaller** (gzipped) and **30–37× faster** on real API descriptions. It renders the **same DOM for 99.64% of 463,780 real API descriptions** (every description in APIs.guru), and **every** remaining difference is a bug in the current pipeline: a link that cannot be clicked, a lost space, a dropped alert, broken text. It passes **more** of the CommonMark spec, and survived 300,000 fuzzed inputs with no sanitizer violation. It is also linear on cmark's pathological inputs, where the current pipeline takes up to **two minutes**.

[Did anything change?](#rendering-parity-did-anything-change) covers every corpus and test suite this was checked against, including screenshots.

In the real API Reference bundle, an app that bundles the npm package loads **13% less JavaScript up front** than with #10739 (about 788 KB instead of 904 KB gzipped), and **18% less** than `main` today. The standalone CDN bundle only gets smaller once the "Copy as Markdown" packages stop using unified too: swapping the renderer alone makes `standalone.js` 1% **larger**, and migrating those packages as well makes it 11% smaller than #10739. See [In the real bundle](#in-the-real-api-reference-bundle).

This is a prototype, not a drop-in yet. [What it would take](#what-it-would-take-to-ship) lists the remaining work.

## Results

All numbers below come from the scripts in [`bench/`](./bench). Speed numbers are for comparing runs on one machine, not for quoting.

### Bundle size

Bundled and minified with Rolldown, as Vite builds this repo. The highlighter is stubbed out on both sides, because `@scalar/highlight` is shared with `ScalarCodeBlock` either way.

|                                                              |    minified |        gzip |      brotli |
| ------------------------------------------------------------ | ----------: | ----------: | ----------: |
| current: `htmlFromMarkdown`                                  |    331.9 KB |    102.7 KB |     85.0 KB |
| current: `htmlFromMarkdown` + `getHeadings` + `splitContent` |    339.5 KB |    104.8 KB |     86.8 KB |
| **prototype: same full API**                                 | **45.9 KB** | **15.9 KB** | **14.5 KB** |
| for reference: marked (no sanitizer, no raw-HTML handling)   |     34.3 KB |     10.5 KB |      9.6 KB |
| for reference: micromark + GFM, HTML out, no sanitizer       |     72.8 KB |     19.9 KB |     17.6 KB |
| for reference: markdown-it                                   |     90.2 KB |     44.9 KB |     36.5 KB |

Where the current 332 KB goes (`pnpm size:breakdown`): parse5 29%, micromark + GFM 24%, hast utilities and rehype plugins 16%, mdast utilities 16%, unified/vfile/unist 12%. parse5 is a complete HTML5 parser that is there only to handle raw HTML in descriptions.

### In the real API Reference bundle

The module-level numbers above do not translate one to one, because the unified stack has a second user: the "Copy as Markdown" buttons (`@scalar/openapi-to-markdown` and `@scalar/asyncapi-to-markdown`) use it to turn descriptions back into Markdown. A swap script (removed when the pipeline moved into the package, because the real build now measures it directly) built `@scalar/api-reference`'s real standalone config three ways, on `main` and on #10739's branch:

- **as shipped**
- **prototype**: rendering (`ScalarMarkdown`, the introduction's headings and sections) uses the prototype. Code blocks are highlighted with `@scalar/highlight`, which `ScalarCodeBlock` already ships, and the Copy as Markdown packages keep what they use today.
- **prototype, no copy**: the Copy as Markdown packages stubbed out as well. This is an upper bound for migrating them, minus whatever their replacement HTML-to-Markdown converter costs.

What an app that bundles the npm package **loads up front**. This is an `es` build of the same entry with code splitting, counting every chunk reachable from the entry by static imports. The Copy as Markdown packages are dynamic `import()`s, so they load only on click.

| up front, gzip | as shipped |                        prototype | prototype, no copy |
| -------------- | ---------: | -------------------------------: | -----------------: |
| `main`         |   957.9 KB | **788.8 KB** (−169.1 KB, −17.7%) |           783.4 KB |
| #10739         |   904.2 KB |  **≈788 KB** (≈ −116 KB, −12.8%) |            ≈783 KB |

The standalone CDN bundle, `standalone.js`. It is UMD, which cannot code-split, so the Copy as Markdown packages are inlined:

| `standalone.js`, gzip | as shipped |             prototype |  prototype, no copy |
| --------------------- | ---------: | --------------------: | ------------------: |
| `main`                | 1,372.3 KB |   1,213.8 KB (−11.6%) | 1,091.8 KB (−20.4%) |
| #10739                | 1,222.7 KB | ≈1,239 KB (**+1.3%**) |  ≈1,092 KB (−10.7%) |

The `main` rows are measured with the current prototype. #10739's branch was measured with an earlier version, 2.6 KB gzipped smaller (the parity work below added it), so its prototype columns are that measurement plus 2.6–3.1 KB.

How to read this:

- **For apps bundling the npm package, the saving is immediate.** Rendering is the only up-front user of the unified stack. Swapping it removes about 119 KB gzipped from the initial load relative to #10739. The stack does not disappear: it moves into the on-demand Copy as Markdown chunk.
- **For `standalone.js`, swapping the renderer alone is a regression** against #10739. #10739 already removed lowlight and the duplicate copy of the stack, and the Copy as Markdown packages keep the rest, so the prototype only adds its own 16 KB. The saving (134 KB gzipped against #10739) arrives only when those packages move off unified as well.
- Against `main`, part of every saving here is #10739's: dropping lowlight and highlight.js, and dropping the second copy of the stack (`main` has two copies of parse5 and micromark).

**Measured after the move, in the package.** The first CI size report for this PR showed the initial load 0.3% *larger*, not smaller. `@scalar/markdown` bundles its dependencies, and its build put all of them into one shared chunk that the root entry imported. The parser still needed one export from that chunk (`decode-named-character-reference`, shared with micromark), so every consumer of `htmlFromMarkdown` loaded the whole unified stack. Top-level `unified().use(…)` calls count as side effects, so no bundler could drop it. The estimates above swapped the source in directly, which bypassed the package's own build.

The package now emits one file per module, dependencies included, under `vendor/`. Consumers drop the files they never import, as its `sideEffects: false` allows. Built from the real `vite.standalone.esm.config.ts`, the parser, `decode-named-character-reference` and its entity table are all that load up front. The 90 unified, remark, rehype and parse5 modules moved into the lazy Copy as Markdown chunk:

| `standalone.esm.js` | shared chunk | one file per module |  change |
| ------------------- | -----------: | ------------------: | ------: |
| initial load, gzip  |     867.6 KB |            767.5 KB | −100.1 KB (−11.5%) |
| initial load, brotli |    731.9 KB |            651.0 KB |  −80.9 KB (−11.1%) |
| all chunks, gzip    |   1,365.2 KB |          1,364.2 KB |   −1.0 KB |

The entity table (24.8 KB minified) could go too. `decode-named-character-reference` has a browser build that asks the DOM instead, but the package forces the universal build so that its bundle runs in Node. Switching would need its own parity and sanitizer run, because that build writes the name into `innerHTML`.

#### Copy as Markdown without unified

The Copy as Markdown packages use `@scalar/markdown/convert`. Its `parseMarkdown` is the pipeline's parser, `mdastFromHtml` converts the pipeline's own HTML with its tokenizer, and `createMarkdownSerializer` ports `mdast-util-to-markdown` and the GFM extensions. The package root keeps the unified-based converters for existing callers. The benchmark checked the module list for every standalone chunk. Before and after, on the original #11256 head, with gzip level 9:

| `@scalar/api-reference` | before | after | change |
| --- | ---: | ---: | ---: |
| `standalone.js` (UMD), minified | 4,705.2 KB | 4,382.2 KB | −323.0 KB (−6.9%) |
| `standalone.js` (UMD), gzip | 1,368.0 KB | 1,272.3 KB | −95.6 KB (−7.0%) |
| `standalone.esm.js`, all 126 chunks, gzip | 1,448.5 KB | 1,358.1 KB | −90.4 KB (−6.2%) |
| `standalone.esm.js`, initial load (entry and its static imports, 32 files), gzip | 837.3 KB | 838.3 KB | +1.0 KB (+0.1%) |

The initial load does not change in content: the pipeline modules are now shared with the lazy Copy as Markdown chunk, so Rolldown splits them into a chunk of their own, which compresses slightly worse (256 bytes more before compression). Of the 243 dependency modules (84 packages) that `@scalar/markdown` bundled into the API Reference, only `decode-named-character-reference` and its entity table remain.

How the new converters compare with the unified ones is measured by [`bench/copy-parity.mjs`](./bench/copy-parity.mjs), [`bench/copy-documents.mjs`](./bench/copy-documents.mjs), [`bench/copy-roundtrip.mjs`](./bench/copy-roundtrip.mjs) and [`bench/copy-security.mjs`](./bench/copy-security.mjs). `bench/copy-build.mjs` builds the OpenAPI and AsyncAPI packages three times from the same source: with the unified converters as they shipped (vendored in `bench/copy-baseline.ts`, with the unified stack pinned to the shipped versions), with the new ones, and with the unified ones plus the intended changes (`bench/copy-explain.mjs`), which is how every difference gets a class.

**Every APIs.guru description** (463,780; `copy-parity.mjs`), through `createDescriptionParser`'s three paths (347,861 plain-text fast path, 76,415 Markdown, 39,504 HTML or alerts; both sides always take the same path) and serialized with the OpenAPI package's options: **462,079 identical (99.63%)**, and every one of the other 1,701 is one of the intended changes, none unexplained:

| class | descriptions | example (old → new) |
| --- | ---: | --- |
| CRLF line endings become LF (the parser splits lines) | 1,080 | `appropriate\r\nApiError` → `appropriate\nApiError` |
| emphasis encoded so it parses back (`mdast-util-to-markdown` 2.1.2 over the 2.1.0 that shipped) | 444 | `in the* AWS…*` → `in th&#x65;*&#x20;AWS…*` |
| reference-style links become inline links (the parser resolves references) | 72 | `[Checkbox tabs][description-0-checkbox]` + definition → `[Checkbox tabs](/docs/…)` |
| line endings in code spans become spaces (CommonMark; micromark keeps them in the tree) | 63 | `` `…decimal\nbest_offer…` `` → `` `…decimal best_offer…` `` |
| blocks inside inline content written inline (HTML `<td><pre>`, `<b>` around a list) | 30 | a fenced block inside a table row → a code span in the cell |
| empty code spans dropped, adjacent ones joined | 7 | ` `` ` → nothing |
| inline content in a list item written as a paragraph | 6 | `- **OR**\n  JSONPath…` → `- **OR**\n\n  JSONPath…`, as the HTML renders |
| table rows fit the header (padded, or extra cells dropped, as GFM renders them) | 3 | a row with an extra cell no longer adds an empty header column |
| upper case `HTTPS://` and `:/` escaped | 1 | `shareIP:/InstanceID` → `shareIP\:/InstanceID` |

The serializer was also checked directly against upstream, on all 927,560 trees (two option sets): **927,430 byte for byte the same** as `remark-stringify` with `mdast-util-to-markdown` 2.1.2, and the other 130 are exactly the fixes below.

**Whole documents** (`copy-documents.mjs`): 299 OpenAPI documents from APIs.guru (88.8 MB of Markdown) and the AsyncAPI specification's 19 examples. 277 OpenAPI and all 19 AsyncAPI outputs are identical; the other 22 differ only by the classes above. One document fails on both sides.

**Round trips** (`copy-roundtrip.mjs`). For 100,000 random trees, and the trees the description path makes from 24,216 random and 5,081 real Markdown files, `parse(serialize(tree))` is compared with the tree, with the pipeline's parser and with remark, ignoring `spread` and how text is split. Nothing came back with markup the tree did not have (raw HTML, or a link or image to a new URL): 0 for both parsers on every corpus. What does not round-trip is what upstream does not round-trip either, with the same counts for both parsers: text with a literal URL or email becomes an autolink to itself (GFM finds them in decoded text, so no escape stops them), emphasis that cannot open next to other emphasis stays text, and markup is lost or moved but none gained (1,100 trees, 2,044 descriptions), where the document's structure cannot be written as GFM.

**Security** (`copy-security.mjs`). The 6,582 sanitizer vectors in 21 description contexts (the 16 of `sanitizer-run.mjs` plus code blocks in table cells, emphasis, headings and paragraphs, and blocks in cells), and in 5 kinds of value the packages build nodes from directly (inline code, also with blank lines, text, headings, links). The Markdown is checked with `problems()` after `htmlFromMarkdown`, with `problems()` after rendering it with the sanitizer off, and as trees from both parsers (no `html` or image node, every URL allowed by `safeUrl`):

| | outputs | sanitized | unsanitized | pipeline tree | remark tree |
| --- | ---: | ---: | ---: | ---: | ---: |
| old, descriptions | 59,102 | 0 | 12,616 | 15,897 | 15,820 |
| **new, descriptions** | 57,798 | **0** | **0** | **0** | **0** |
| old, values | 32,910 | – | 5,011 | 6,286 | 6,270 |
| **new, values** | 32,910 | – | **0** | **0** | **0** |

The old pipeline's hits are all upstream serializer gaps, which the port closes where upstream's output does not parse back: blocks inside inline content are written inline (a code block in an HTML table cell came back as raw HTML), line endings in code spans are written as spaces (a blank line in an inline code value ended the paragraph), empty and adjacent code spans are dropped or joined, inline nodes in a list item or the root go into paragraphs (HTML list text got no inline escapes), blank lines in text and line endings in titles are character references, a URL starting with `<` gets angle brackets, `:` in an upper case `HTTPS://` is escaped, a pipe after a backslash in a code span in a table cell gets another backslash, and a table, an HTML block, or a list that cannot interrupt a paragraph gets a blank line in a tight list. Every one has a unit test in `packages/markdown/src/convert/to-markdown.test.ts`.

### Speed

Every `description` in the Stripe and GitHub API descriptions, rendered the way `ScalarMarkdown` does (`removeTags: ['img', 'picture']`). "Slow path" excludes the plain one-line strings that both implementations short-circuit with the same `PLAIN_PARAGRAPH` check (58–65% of descriptions).

| input                           |  current | prototype | marked |
| ------------------------------- | -------: | --------: | -----: |
| input                           |  current | prototype | marked |
| ---                             |     ---: |      ---: |   ---: |
| Stripe, all 12,805 descriptions | 2,084 ms |     65 ms |  99 ms |
| GitHub, all 14,826 descriptions | 1,987 ms |     54 ms | 107 ms |
| Stripe slow path, 2,337 unique  | 1,021 ms |     33 ms |  27 ms |
| GitHub slow path, 1,944 unique  | 1,518 ms |     48 ms |  44 ms |

Rendering every description of a Stripe-sized API costs about **2 s of main-thread time today**, and about **60 ms** with the prototype.

The parity work below first doubled the prototype's time: GFM email autolinks were looked for at every word, with a regular expression per character. Each inline string now checks once whether it contains an `@`, `http(s)://` or `www.` at all, which brought it back to the first version's speed.

### Adversarial input

CodeQL flagged two regular expressions that backtrack quadratically on a long run of tabs: the GFM delimiter row and the closing `#`s of an ATX heading. A search for the same shape found seven more: trims written as `/^[ \t]+|[ \t]+$/`, a trailing-backslash count, trailing spaces before a line break, trailing punctuation on autolink literals, and trailing whitespace of inline Markdown in raw HTML. Without a start anchor, `[ \t]+$` retries from every position inside a long run that is not at the end. A 40,000-tab heading took 3 seconds. All of them now scan instead (`pipeline/text.ts`), and the output is byte-identical to before on all 506,129 corpus documents.

cmark's pathological test cases, about 100 KB each (`pnpm pathological`):

| case                                     |        current | prototype |
| ---------------------------------------- | -------------: | --------: |
| mismatched `*a_` openers and closers     |     119,994 ms |     57 ms |
| `[ (](` repeated                         |      65,647 ms |     98 ms |
| `[ a_` link openers and emphasis closers |      53,754 ms |     61 ms |
| unclosed `<!--`                          |      48,587 ms |     47 ms |
| `*a` openers and closers, multiples of 3 |      20,163 ms |     27 ms |
| 1,000 nested lists (1 MB)                |      38,710 ms |    358 ms |
| 6,667 nested block quotes                | stack overflow |      3 ms |

An API description is untrusted input, so today a hostile or merely broken one can freeze the page, or the server when rendering server-side. The prototype bounds this with the limits cmark uses: link-destination parentheses nest at most 32 deep (the spec allows a limit), containers nest at most 100 deep, inlines at most 64 deep, and failed searches for closing backticks and `-->` are remembered so they are not repeated.

### Rendering parity: did anything change?

Every corpus and suite below renders through both pipelines. [`bench/differential.mjs`](./bench/differential.mjs) parses both outputs with parse5 and compares the DOM after collapsing whitespace the way CSS does (`white-space: normal`). [`bench/classify.mjs`](./bench/classify.mjs) then sorts each difference into a known cause, and [`bench/minimize.mjs`](./bench/minimize.mjs) shrinks anything unexplained to a minimal input.

| corpus                                                                                                                                             |    inputs |    identical DOM |                                                                  unexplained |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | ---------------: | ---------------------------------------------------------------------------: |
| APIs.guru: every `description` in 2,529 public APIs                                                                                                |   463,780 | 462,115 (99.64%) |                                                                        **0** |
| Stripe, GitHub and Galaxy descriptions                                                                                                             |    11,224 |  11,216 (99.93%) |                                                                        **0** |
| Markdown files: this repository and its `node_modules` (READMEs, changelogs, docs)                                                                 |     4,772 |   4,657 (97.59%) |                                                                        **0** |
| Test fixtures of markdown-it, marked, cmark, cmark-gfm, commonmark.js, remark-gfm and mdast utilities                                              |     1,419 |   1,381 (97.32%) |                                                                        **0** |
| CommonMark and GFM spec examples                                                                                                                   |       676 |              674 | **0**: neither pipeline passes the 2 that differ, or only the prototype does |
| Fuzzed documents from a grammar of every construct (`pnpm corpora`)                                                                                |    25,000 |   13,367 (53.5%) |                                                                     733 (3%) |
| [Kitchen sink](./test/kitchen-sink.test.ts): 42 sections × 5 option sets, `ScalarMarkdown`'s visual-test samples, headings, sections, highlighting | 276 tests |         all pass |                                                                        **0** |

Every difference in a real corpus is one of these, and each is a bug in the current pipeline that the prototype does not have:

| cause                                                                                                                                                         | APIs.guru | Markdown files | fixtures | what it looks like today                                               |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------: | -------------: | -------: | ---------------------------------------------------------------------- |
| **Emptied element.** A raw tag whose attributes contain a Markdown marker (`<a href="…_x…" target="_blank">`) is closed at once, and its text falls out of it |     1,485 |             83 |        4 | links that cannot be clicked, mostly AWS                               |
| **Lost space.** Re-parsing raw `<p>` text trims the space next to an inline element                                                                           |       135 |              1 |        7 | "OnboardingLink**object**"                                             |
| **Broken unquoted attributes.** micromark does not recognize `<a href=https://…>` as HTML                                                                     |        31 |                |          | the raw tag shown as text, with a second link inside it                |
| **Raw HTML re-parsed alone.** Each HTML block with a marker is re-parsed as its own fragment, which closes its open elements at the block's end               |        11 |             15 |       18 | `<details>` closed before its body; a panel's `<pre>` moved outside it |
| **Content after `<object>` or `<form>` lost**                                                                                                                 |         1 |              3 |          | the rest of the document disappears                                    |
| **Empty alert.** `> [!NOTE]` followed by a list                                                                                                               |           |             11 |          | the alert renders without content                                      |
| **Alert skips its first block**                                                                                                                               |           |              2 |          | the first sentence of a note is dropped                                |
| **Space before an image**, inserted by `rehype-format`                                                                                                        |         2 |                |        2 | invisible with images removed                                          |
| **The current pipeline throws**                                                                                                                               |           |                |        1 | a `TypeError`                                                          |
| micromark deviates from CommonMark on an edge case in another library's fixtures (`&#x20;` in an info string, `[link](url ((title))`)                         |           |                |        6 | the prototype follows the spec                                         |

Where micromark's behavior is a deliberate reading or a harmless quirk rather than broken output, the prototype copies it, so nothing changes. That covers list looseness with whitespace-only blank lines (an editor's indentation on an empty line keeps a list tight), a lone tag such as `<br>` on a lazy line ending a list item (Zoom's descriptions rely on it), emphasis next to another marker run (`**_x_**y`), an email after non-ASCII text (`联系support@example.com`), footnote calls inside definitions, trailing lines of spaces in indented code, and heading text with any named reference (`Caf&eacute;` is "Café" in the sidebar and slug).

**The screenshots agree.** [`bench/visual.mjs`](./bench/visual.mjs) renders both outputs as `ScalarMarkdown` does, with the real theme, component and code styles, in Chromium, and compares screenshots byte for byte. It checks the comparison above in both directions:

- **Identical DOM looks identical.** 9,028 documents whose DOM matched (3,000 from APIs.guru, 4,654 Markdown files, 1,374 fixtures) render the same. The first run found two that did not, both hidden by the normalizer, and both now fixed in the prototype and the normalizer. One was indented code ending in lines of spaces: micromark keeps one empty line, and the normalizer had collapsed newlines inside `<pre>`. The other was a raw `<th>` left holding only whitespace after its image was removed; Scalar's styles hide `th:empty`, so it showed as an empty header row. What remains is 6 pairs with identical layout: 4 differ by one pixel, which is sub-pixel rasterization of table borders that any whitespace text node triggers, and 2 differ only in PNG encoding.
- **Different DOM is visible.** Of the 1,817 documents whose DOM differs, 1,784 look different, every one in a bucket above. The other 33 do not render differently, such as a space before a removed image or an emptied element with no text. [`bench/visual-crop.mjs`](./bench/visual-crop.mjs) cuts each pair down to the rows that differ, side by side.

**The fuzz residue** (733 of 25,000 generated documents, minimized) is synthetic HTML that real descriptions do not contain: `<td>` outside any table, which the current pipeline's fragment re-parse still treats as a cell; a table right after a block quote that ends in a table; lists that a blockquote's paragraph "interrupts" in micromark. None reproduce in any real corpus.

#### After the move into `@scalar/markdown`, with highlighting

Every corpus was downloaded again and rerun once the pipeline moved into the package. Two more comparisons were added:

- **Nothing changed in parsing.** The prototype as it was before the move and the pipeline in the package give byte-identical output for every input: 506,129 documents under three option sets, plus `getHeadings` and `splitContent`.
- **What ships, with highlighting.** `SHIPPED=1 node bench/differential.mjs` compares `@scalar/markdown`'s `htmlFromMarkdown`, highlighter included, with the unified renderer and `rehypeHighlight`. It marks every difference that the unhighlighted pair does not show.

| corpus                 |  inputs | identical DOM, parser only | identical DOM, with highlighting | caused by highlighting |
| ---------------------- | ------: | -------------------------: | -------------------------------: | ---------------------: |
| APIs.guru              | 463,780 |           462,115 (99.64%) |                 462,114 (99.64%) |                      1 |
| Stripe, GitHub, Galaxy |  11,520 |           11,512 (99.93%) |                  11,512 (99.93%) |                      0 |
| Markdown files         |   5,082 |             4,964 (97.68%) |                   4,942 (97.25%) |                     22 |
| Library fixtures       |   1,425 |             1,387 (97.33%) |                   1,389 (97.47%) |                      0 |
| Fuzzed documents       |  25,000 |             13,367 (53.5%) |                   13,367 (53.5%) |                      0 |

The first highlighted run found two places where the pipeline did less than `rehypeHighlight`, which ran over the whole tree. Both are fixed in `html.ts`:

- **Raw `<pre><code>` in a description.** It now gets the `hljs` classes and is highlighted when it has a `language-*` class (24 of the APIs.guru descriptions).
- **Code spans inside a raw `<pre>`.** In GoDaddy's ``<pre>`savings` = `list` - `subtotal`</pre>``, each span gets the classes too, so `ScalarMarkdown` styles them as it did before.

Each of the 23 differences highlighting still causes is a bug in the unified renderer. **A CRLF source keeps `\r` inside a highlighted token**, such as a `// comment`. The browser reads the lone CR as a line break, so every comment line gets a blank line after it. The pipeline normalizes line endings, as commonmark.js does. Every one of them matches once the source's line endings are LF.

Screenshots with highlighting (`SHIPPED=1 node bench/visual.mjs`): of the 1,666 APIs.guru documents whose DOM differs, 1,664 look different, all in the buckets above. Of 3,000 whose DOM matches, one differs: a single row of 104 pixels at the bottom edge, off by 16/255, from sub-pixel rasterization. Of the 140 Markdown files whose DOM differs, 119 look different, each one a bug in the unified renderer listed above or the CRLF bug. The other 21 are invisible, such as an emptied element with no text. For the fixtures, 29 of 36 look different, and the other 7 are invisible. Of the 3,000 Markdown files and 1,382 fixtures whose DOM matches, 7 screenshots differ, each by 1 to 12 pixels and at most 16/255, along table borders and line edges: the same sub-pixel rasterization as above.

The 300,000-input security fuzz and 139 vectors (7 new, for raw code blocks) found no violation for the bare pipeline or for what ships. A separate 200,000-input fuzz of raw `<pre><code>` blocks with highlighting found none either: everything it flags is table restructuring or parse5's `<pre>` newline. On cmark's pathological inputs, the unified renderer took up to 22 minutes (360,000 characters of raw HTML tags) and threw a `RangeError` on deeply nested block quotes. The pipeline took at most 216 ms.

### CommonMark and GFM conformance

`pnpm spec` and `pnpm spec:compare`, comparing normalized DOM as the spec's own test runner does:

|                                  | current pipeline | prototype |
| -------------------------------- | ---------------: | --------: |
| CommonMark 0.31.2 (652 examples) |              629 |   **647** |
| GFM extension examples (24)      |               22 |        22 |

No example passes on the current pipeline and fails on the prototype. The five CommonMark examples the prototype fails are bare URLs, which GFM autolinks on purpose (remark-gfm does the same). URLs are compared after percent-decoding, because the prototype leaves character references in URLs for the browser to decode rather than percent-encoding them; see [Entities](#how-it-works).

### Security

The prototype replaces parse5 + rehype-sanitize with its own tokenizer and writer, so this got the most scrutiny. `pnpm security` renders 132 hand-written vectors and 300,000 randomly assembled inputs (a bag of tags, attributes, entity encodings, Markdown syntax, comments, CDATA, foreign content and raw-text elements). For each one it parses the output with parse5, with scripting both on and off, and checks it against an **independent copy** of the allowlist:

- only allowlisted tags, all in the HTML namespace
- only allowlisted attributes, and no `on*` or `style`
- every `href`/`src`/`cite`/`longdesc`/`srcset` URL, **as the browser decodes it**, is relative or uses an allowed scheme
- `<input>` is always a disabled checkbox
- tags balance strictly, so server-rendered output cannot close its container
- re-parsing is a fixed point

**Result: no violations.** Of the 132 vectors, 9 trip non-security checks: 7 are the table restructuring described below, and 2 are `<pre>\n\n</pre>`, whose "re-parse is a fixed point" check fails because parse5's serializer does not restore the newline the HTML parser drops after `<pre>` (a harness artifact). One gap was found and fixed during testing: `srcset` was not scheme-checked. Browsers never run script from image candidates, and the current pipeline passes `javascript:` through `srcset` too, so the prototype is now stricter than today.

The only remaining check that fails is "the browser builds exactly the tree the writer wrote". Raw `<table>` HTML with unexpected content (a `<div>` straight inside `<table>`, `<td>` without `<tr>`) gets foster-parented or gets implied `<tbody>`/`<tr>` from the browser's parser. Every element still passes the checks above. This is a fidelity gap, and it is safe because none of the allowlisted tags has a raw-text content model, so no rearrangement can turn text into markup.

An independent agent review of the sanitizer was cut off before it reproduced anything. Its leads (fast path, undecoded `href` in the external-link check, table parts, `noscript` under both scripting modes, `class` on generated elements) are covered by the vectors above. Before shipping, this still deserves a human security review and the existing XSS test suites (DOMPurify's, html5sec).

**Other projects' attack suites.** [`bench/sanitizer-suites.mjs`](./bench/sanitizer-suites.mjs) collects 87,869 unique vectors: 37,869 from public sources and 50,000 seeded mutants of them. It downloads every file once, into one folder per source, and parses it as data, never running it. Test suites written in JavaScript, Python, Ruby, PHP, Java, C#, Go and Rust have their string literals read by a scanner for each language's literal syntax. `.out/sanitizer-sources.json` has the count for every file. The sources:

- **Cheat sheets and payload lists:** DOMPurify's fixtures, Cure53's HTML5 Security Cheatsheet, OWASP's XSS Filter Evasion Cheat Sheet, PortSwigger's XSS cheat sheet, PayloadsAllTheThings, Markdown-XSS-Payloads, SecLists' XSS lists (20,323 lines, 6,672 new), fuzzdb, foospidy's payloads, which hold the payloadbox/ismailtasdelen list (that repository no longer resolves), Proviesec's xss-payload-list, xsuperbug, 1N3's IntruderPayloads, XSSer, XSStrike, AwesomeXSS, HackVault's polyglot, wfuzz, the big list of naughty strings, InfoSecWarrior, XSS-LOADER, Tiny-XSS-Payloads, RenwaX23, Awesome-WAF, pgaijin66, ZAP's XSS scan rule and Cure53's HTTPLeaks. Bo0oM's fuzz.txt has no XSS lines.
- **Mutation XSS research:** Masato Kinugawa's filter-bypass cheat sheet, Cure53's XSS Challenge Wiki (prompt.ml), and the mXSS entries of the cheat sheets above.
- **Other sanitizers' tests:** DOMPurify's test suite, OWASP java-html-sanitizer, AntiSamy, jsoup's cleaner and parser tests, Closure's sanitizer test vectors, mganss/HtmlSanitizer, bluemonday, ammonia, rgrove/sanitize, loofah, rails-html-sanitizer, sanitize-html, bleach, lxml_html_clean, nh3, html-sanitizer (Python), html5lib-python's sanitizer data, hast-util-sanitize, js-xss, yahoo/xss-filters, HTML Purifier (including its `xssAttacks.xml`), voku/anti-xss, WordPress kses and Symfony HtmlSanitizer.
- **Parser conformance:** html5lib's tokenizer (6,698), tree-construction (1,626) and encoding tests, and Web Platform Tests' HTML Sanitizer API data (`sethtml-safety`, `sethtml-tree-construction`, the script tokenizer and adoption agency `.dat` files) plus the string literals of its `sanitizer-api` and `html/syntax/parsing` pages.
- **Mutants** ([`bench/sanitizer-mutations.mjs`](./bench/sanitizer-mutations.mjs), seeded): each stacks one to three of case flips, character-reference encodings, control and invisible characters inside tags and URL schemes, requoting, nesting in parser-switching containers (`<svg>`, `<math><mtext><table><mglyph><style>`, `<noscript>`, `<template>`, `<select>`, raw-text elements, comments, CDATA), truncation, stray end tags, doubled names (`<scr<script>ipt>`) and Unicode letters that case-fold to ASCII, with occasional splices of two vectors.

Not reachable from here: the GitHub API, codeload and `github.com` (refused by the proxy), the html5lib tree-construction files (404 on both raw.githubusercontent.com and jsDelivr, so `HTML5LIB_TESTS` reads them from the PyPI sdist), and six listed files that 404 (three in dalfox, two in java-html-sanitizer, one in loofah). jsDelivr will not list repositories over 50 MB, so the SecLists, 1N3, HTML Purifier and WordPress paths are named in the script.

[`bench/sanitizer-run.mjs`](./bench/sanitizer-run.mjs) puts each vector in 16 places a description can hold it: raw, inline, a list item, a table cell, an alert, link and image destinations, an autolink, a reference, a footnote, inside raw `<p>` and `<details>`, after an open `<div>`, a fence info string and a raw code block. It renders each with images removed and kept, through what `@scalar/markdown` ships, highlighter included. That makes 2,811,808 renders and 1,426,332 distinct outputs. Each output is checked two ways:

- The policy check above finds **no violation**. 41,869 outputs get restructured by the browser (tables, misnesting) without breaking the policy. The first run reported 80 violations from three vectors, all with `id="z"`: the harness's host marked the page after the output with the same id, so it found the output's element first. The page was where it belonged. The host's ids now carry a per-run nonce, and the run checks that such ids stay clean.
- **Real Chromium finds nothing.** Outputs load in `srcdoc` iframes that run scripts, with `alert`, `confirm`, `prompt` and `print` trapped, browser dialogs recorded and the network blocked, so error handlers fire at once. After loading, the whole DOM the browser built is audited for any event handler, script-capable or foreign element, `style`, `srcdoc` or `formaction` attribute, or `javascript:`, `vbscript:` or `data:` URL, and every output must stay inside its own container. To make this fast, the first pass puts 32 outputs in each frame, each in its own host with nonce-marked ids, on 4 pages in separate browser contexts. Any frame with a finding or a timeout has each of its outputs rechecked alone, and only those solo audits count. Sharing a frame can add rechecks but cannot hide a finding: an output that changes how the next one parses moves that one's markers, which flags the frame. 10 positive controls (unsanitized `onerror`, `<script>`, `<svg onload>`, `javascript:` links, `srcdoc`, `style`, `ontoggle`, MathML, `formaction` and a container escape) are flagged alone and hidden among harmless outputs, on every page at its start and end. They also travel the queue, so each goes through the shared pass, a recheck and the report. The run fails if a control is missed, an output goes unaudited or a request gets through the network block. Chromium's own HSTS upgrades of `http:` URLs are not counted, since they never touch the network.
- The full run takes about 6 minutes on 4 cores (18 s rendering, 37 s policy check, 5 minutes in Chromium). Before this change, 165,900 outputs took about an hour.
- **Checking the check.** Pointed at a "sanitizer" that returns its input unchanged, the same run flags 27,223 of a 3,000-vector sample's 96,000 outputs in Chromium (3,392 of them call `alert`) and 68,498 in the policy check, so sharing frames hides nothing. That run also showed the policy check could crash on raw HTML that parse5 chokes on; a checker that cannot parse an output now counts it as a violation. The collector also refuses to replace the vector file with an empty one, which a misplaced download cache produced.
- **One finding.** A rerun built from the cached downloads makes different mutants, and three of them carried a `javascript:` URL in an `action` attribute, as in `<a title=<form action='javascript:…'>`, where the unquoted value hands `action` to the link. `action` only acts on a `<form>`, which is never allowed, so it was inert, and the unified renderer passed it through too (the schema allows `action` everywhere and never checks its protocol). It is now checked like `href`. Both vector sets, the 87,869 downloaded and the 86,303 rebuilt from the cache, then come back with no violation and no Chromium hit.

The earlier run over the first 6,582 vectors also checked the unified renderer (`--baseline`), which came back clean in both checks.

**Adversarial review.** Three independent reviewers read the code white-box, each with one target: the sanitizer and writer, the Markdown paths, and denial of service. Every finding was reproduced, fixed and pinned with a test:

- **Server-rendered output could close the page's own elements.** In a few places the browser pops elements without an end tag: table insertion modes, where a `<table>` start tag closes the current table and table parts clear back to it; ruby text with its implied end tags; a heading inside a heading; and a list item outside any list, whose search for an open item passes over `<div>` and reaches the page. The writer did not model these, so its later end tags closed elements outside the output. Client-side `v-html` was never affected, because it parses a fragment. The writer now models each case and writes the end tags itself, and it gives a stray list item a list of its own. The unified renderer had the list-item case too: 268 of the vectors above escape a list-item host through it, against 0 now.
- **Why the checks above missed it.** They filed it as "restructured" fidelity. The policy check and the Chromium run now render every output inside a host (a `div`, a table cell and a list item, each with a sibling after it) and fail when anything leaves the container. A deliberately escaping control proves the check fires. On the final build, all 165,900 distinct outputs (81,801 for what ships) are contained in both, and Chromium flags all 10 positive controls.
- **Smaller issues.** `srcset` was split on commas before decoding, so `&#44;` let a `data:` image through; candidates are now parsed after decoding, as the browser does. A named `<img>` clobbered `document` properties (`<img name="getElementById">` broke the page); images no longer keep `name`. An `id` can still shadow an undefined `window` global, as with DOMPurify's defaults.
- **Denial of service.** Twelve inputs of a few dozen kilobytes took seconds or produced hundreds of megabytes. The fixes:
  - raw HTML nests at most 512 deep, as in Chromium;
  - at most three identical formatting elements are reopened, the HTML parser's "Noah's Ark" rule;
  - table padding and reference expansion are capped by the input's length, as in cmark;
  - the URL literal, footnote, instruction, declaration, CDATA, comment and delimiter-row scans no longer repeat.

  A doubling sweep over 5,040 inputs (one character repeated after each Markdown construct) finds nothing super-linear.
- **No other output change.** Across every corpus, the only output differences besides the stray list items are a few unclosed `<a name>` anchors in old READMEs, which render the same, and 1,000,000 fuzzed inputs agree with the version before the review.

`HTML5LIB_TESTS=<dir>` also reads the html5lib tests from a local `tree-construction` folder, such as the one in the `html5lib` source distribution on PyPI, for when GitHub's raw files cannot be reached. `SANITIZER_CORPUS=<dir>` sets where downloads go (default `.out/sanitizer-corpus/`), and `--offline` rebuilds the vectors from them alone; a few listings are not cached, so it rebuilds 86,303 of the 87,869. `--mutants N` sets the number of mutants (default 50,000). The runner takes `--workers`, `--pages`, `--group` (outputs per shared frame), `--limit` and `--policy-only`.

### The existing test suites

The current pipeline's own tests (`markdown.test.ts`, `getHeadings.test.ts`, `splitContent.test.ts`) now run against the pipeline in the package, and `rehype-alert.test.ts` became `pipeline/alerts.test.ts`. Before the move, 84 of 92 passed unchanged. 5 failures compared exact `rehype-format` whitespace (a leading `\n`, indentation) or `&#x3C;` against `&lt;` with an identical DOM, and those expectations were updated. 3 expected `hljs` classes and pass now that `@scalar/highlight` is wired in.

Before the move, the test suites of the packages that render Markdown also ran unchanged with the prototype swapped in for `@scalar/code-highlight`'s Markdown functions, through a swap script that is now removed. A deliberately broken shim failed 16 api-reference tests, which showed the swap was live. Now that the package renders with the pipeline, those suites test it directly.

| package                       |                current |              prototype |
| ----------------------------- | ---------------------: | ---------------------: |
| `@scalar/components`          |             594 passed |             594 passed |
| `@scalar/api-reference`       | 2,079 passed, 1 failed | 2,079 passed, 1 failed |
| `@scalar/openapi-to-markdown` |             316 passed |   315 passed, 1 failed |

The api-reference failure is `dist.test.ts`, which needs a built `dist/` and fails either way. The openapi-to-markdown test pins the lost-space bug: it expects `<p>**Hello** <em>world</em></p>` to become `**Hello***world*`, and the prototype keeps the space (`**Hello** *world*`).

## How it works

Six files, and one dependency that micromark uses today too (`decode-named-character-reference`):

| file                               | what it does                                                                                                                            |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| [`blocks.ts`](../../packages/markdown/src/pipeline/blocks.ts)     | CommonMark's line-by-line block algorithm, ported from commonmark.js, plus GFM tables, task list items and footnote definitions         |
| [`inline.ts`](../../packages/markdown/src/pipeline/inline.ts)     | Delimiter-run emphasis and the bracket algorithm from commonmark.js, plus GFM strikethrough, autolink literals and footnote calls       |
| [`html.ts`](../../packages/markdown/src/pipeline/html.ts)         | A small HTML tokenizer, the `hast-util-sanitize` GitHub schema the current pipeline uses (plus Scalar's `class` rule), and the `Writer` |
| [`render.ts`](../../packages/markdown/src/pipeline/render.ts)     | The tree to HTML, including GitHub alerts and footnotes with the same markup as today                                                   |
| [`entities.ts`](../../packages/markdown/src/pipeline/entities.ts) | Character references: Markdown's rules for Markdown text, the HTML parser's rules for raw HTML                                          |
| [`pipeline.ts`](../../packages/markdown/src/pipeline/pipeline.ts) | `htmlFromMarkdown`, `getHeadings`, `splitContent`, `isHeading` and `textFromNode`, with today's signatures                              |

Four decisions account for most of the size and speed:

- **No intermediate HTML tree.** The parser produces mdast-shaped nodes, so `transform` callbacks such as heading anchors and `textFromNode` keep working. The renderer writes HTML straight from those nodes, with no hast, no parse5 and no unified/vfile.
- **Sanitizing is serialization.** Generated elements and raw HTML tokens all go through one `Writer`. It never copies markup through: it re-emits each tag from its own token, drops anything outside the allowlist, escapes text, and keeps **one open-element stack for the whole document**. That stack is what makes `<details>` opened in one HTML block and closed in another wrap the Markdown between them, and what guarantees balanced output. Safety does not depend on tokenizing input exactly like a browser, only on the output being unambiguous, which holds because none of the allowlisted tags has a raw-text content model.
- **Entities without the table.** The 2,125-name HTML entity table is most of markdown-it's size. Named references are decoded with `decode-named-character-reference`, which is what micromark uses today: in a browser it asks the DOM (a detached element's `innerHTML`, names restricted to letters and digits), so no table ships, and in Node it uses the table. Markdown text follows micromark's rules; raw HTML follows the HTML parser's, including legacy names without `;` (`&copy2024` is `©2024`), the attribute exception (`?a=1&copy=2` stays literal) and windows-1252 for `&#128;`–`&#159;`. URL checks decode exactly as the browser will before checking the scheme.
- **One HTML stream, as the browser builds it.** Generated and raw elements share one open-element stack, and end tags follow the parser's scope rules: an end tag closes the nearest element of that name in scope, a generated `</li>` is ignored while raw HTML left a `<table>` open inside it, text joins across tags that create no node, and table parts outside a table are dropped. This is what makes raw HTML spanning several blocks behave as written.
- **`splitContent` slices the source by line** instead of re-serializing an AST, so no Markdown stringifier ships.

## What it would take to ship

In rough order:

Items 1, 2, 4 and 6 are done: the pipeline renders `@scalar/markdown`'s output, and converts it for Copy as Markdown.

1. ~~**Wire in `@scalar/highlight`.**~~ Done. `packages/markdown/src/markdown/highlight.ts` highlights through `@scalar/highlight/compat`. `main` dropped language detection in the meantime, so there was nothing to port. Pass a `highlight(code, lang)` that returns the highlighted HTML, and port the "guess only when it can be confirmed" detection from #10739's `rehypeHighlight`. The rest of `render.ts` already emits the `hljs language-x custom-scroll` classes.
2. ~~**Decide on byte-for-byte compatibility.**~~ Done: DOM-equivalent, and the exact-string tests were updated. Output is DOM-equivalent, not string-equal: there is no `rehype-format` indentation and no leading `\n`. Tests that compare exact strings (in this package and in snapshot tests elsewhere) need to compare DOM or be updated, and visual snapshots need a review pass. The differences listed under [Did anything change?](#rendering-parity-did-anything-change) are intended fixes.
3. **Table insertion modes in the `Writer`.** Insert implied `<tbody>`/`<tr>` and move content that is not allowed inside a table out of it, so the browser builds exactly the written tree. This is fidelity only, about 50 lines.
4. ~~**Move the Copy as Markdown packages off unified, or `standalone.js` gets bigger.**~~ Done. `parseMarkdown`, `mdastFromHtml` and `createMarkdownSerializer` in `packages/markdown/src/convert` run on the pipeline's parser and tokenizer, with a port of `mdast-util-to-markdown` and its GFM extensions, so neither standalone build has any unified, remark, rehype, micromark, mdast or hast utility, vfile or parse5 module left, and `standalone.js` is 7.0% smaller gzipped. Parity, round-trip and security results are under [Copy as Markdown without unified](#copy-as-markdown-without-unified). The serializer also fixes the places where upstream's output let escaped text come back as raw HTML.
5. **Security sign-off.** A human review of `html.ts`, the DOMPurify and html5sec vector suites, and the invariant fuzzer from `bench/` kept in CI.
6. ~~**Packaging.**~~ Done, with the remark-based renderer kept as the reference in the kitchen-sink test. Make this the implementation inside `@scalar/markdown` (#10739) behind the same exports, and keep the remark-based version as the reference in its tests, the way `@scalar/highlight` freezes lowlight output. Then the usual: types, Knip, changesets.

### What is left

None of these appear in any real corpus above:

- **The fragment re-parse is not reproduced.** The current pipeline re-parses each raw HTML block that contains a Markdown marker on its own, which closes its open elements at the block's end. The prototype keeps one stream, as the author wrote it. That is the fix behind `<details>` and the documentation's SDK panel, but it means a raw `<td>` outside any table gets no inline Markdown, where the re-parse (which parses fragments as if inside a template) still gives it some.
- **micromark quirks not copied:** a GFM table directly after a block quote that ends in a table is not a table in micromark; an empty or non-`1.` list item at the start of a block quote that interrupts a paragraph is a paragraph in micromark (`|\n> 2) x`). The prototype follows the spec.
- **Table fidelity.** See [Security](#security): the writer does not insert implied `<tbody>`/`<tr>` or foster-parent, the browser does.
- A bare `ftp://` URL stays plain text in both renderers. [GFM's extended URL autolinks](https://github.github.com/gfm/#extended-url-autolink) cover `http://` and `https://`.

## Reproducing

From this directory (the repository root needs `pnpm install` and `pnpm --filter @scalar/highlight build` first, because both pipelines are built from `packages/markdown`):

```bash
pnpm install --ignore-workspace
pnpm setup             # download the corpora and the GFM spec, build both pipelines
pnpm test              # the kitchen sink: every kind of Markdown through both pipelines
pnpm spec              # CommonMark and GFM conformance
pnpm spec:compare      # the same, scored for both pipelines
pnpm parity            # DOM comparison over 11,224 real descriptions
pnpm corpora           # download APIs.guru and the library fixtures, collect Markdown files, generate the fuzz corpus
pnpm gamut             # differential run and classification over every corpus
SHIPPED=1 pnpm gamut   # the same with highlighting on both sides: what @scalar/markdown ships
pnpm minimize          # shrink unexplained fuzz differences to minimal inputs
pnpm visual            # screenshots of both pipelines' output, compared byte for byte
pnpm size              # bundle size, both pipelines and the alternatives
pnpm bench             # throughput
pnpm security          # vectors plus 300,000 fuzzed inputs
pnpm sanitizer         # 87,869 vectors from other projects' suites and mutants, 16 contexts, policy check and Chromium
pnpm pathological      # cmark's pathological inputs (the current pipeline takes minutes)
pnpm copy:build        # build the Copy as Markdown packages with the unified converters, the new ones, and the unified ones plus the intended changes
pnpm copy:parity .out/apis-guru.json apis-guru  # every description through the real description path, every difference classified
pnpm copy:documents    # whole OpenAPI (APIs.guru) and AsyncAPI (the specification's examples) documents
pnpm copy:roundtrip 100000 .out/fuzz.json 25000  # round-trip property fuzz: random trees, then random Markdown
pnpm copy:security     # the sanitizer vectors in every description context and every value the packages build nodes from
```

To measure the real API Reference bundle, build it on this branch and on `main` (`pnpm --filter "@scalar/api-reference^..." run build`, then `pnpm --filter @scalar/api-reference build:standalone`) and compare `packages/api-reference/dist/browser/standalone.js`.

This directory is outside the pnpm workspace, so it does not affect the build, CI or releases.
