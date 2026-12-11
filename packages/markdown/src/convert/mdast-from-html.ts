/**
 * HTML to mdast, ported from `hast-util-to-mdast` (what `rehype-remark` runs, with its `document`
 * option on) for the elements the sanitizer allows. Other elements cannot reach it: `parseHtml`
 * removes them, as `rehype-sanitize` did.
 */
import type {
  Blockquote,
  Code,
  Delete,
  Emphasis,
  Heading,
  Image,
  InlineCode,
  Link,
  List,
  ListItem,
  Nodes,
  Paragraph,
  Parents,
  PhrasingContent,
  Root,
  RootContent,
  Strong,
  Table,
  TableCell,
  TableRow,
  Text,
} from 'mdast'

import { htmlFromMarkdown } from '../pipeline/pipeline'
import { trimEnd, trimStart } from '../pipeline/text'
import {
  type HastElement,
  type HastNode,
  type HastParent,
  isPhrasingElement,
  isWhitespace,
  minifyWhitespace,
  parseHtml,
  toText,
} from './hast'

type State = { inTable: boolean; qNesting: number; remainingTableCells: number }
type Result = Nodes | Nodes[] | undefined
type Handler = (state: State, node: HastElement) => Result

/** `mdast-util-phrasing`. */
const PHRASING = new Set([
  'break',
  'delete',
  'emphasis',
  'footnote',
  'footnoteReference',
  'image',
  'imageReference',
  'inlineCode',
  'inlineMath',
  'link',
  'linkReference',
  'strong',
  'text',
])
const isPhrasing = (node: Nodes): boolean => PHRASING.has(node.type)

const all = (state: State, parent: HastParent): Nodes[] => {
  const results: Nodes[] = []
  for (const child of parent.children) {
    const result = one(state, child)
    if (Array.isArray(result)) {
      for (const node of result) results.push(node)
    } else if (result) results.push(result)
  }
  return results
}

const one = (state: State, node: HastNode): Result => {
  if (node.type === 'text') return { type: 'text', value: node.value }
  const handler = Object.hasOwn(HANDLERS, node.tagName) ? HANDLERS[node.tagName] : undefined
  return handler ? handler(state, node) || undefined : all(state, node)
}

/** Without the hard breaks at either end, which would serialize as stray backslashes. */
const dropSurroundingBreaks = <T extends Nodes>(nodes: T[]): T[] => {
  let start = 0
  let end = nodes.length
  while (start < end && nodes[start]!.type === 'break') start++
  while (end > start && nodes[end - 1]!.type === 'break') end--
  return start === 0 && end === nodes.length ? nodes : nodes.slice(start, end)
}

const wrapNeeded = (nodes: Nodes[]): boolean =>
  nodes.some((node) => !isPhrasing(node) || ('children' in node && wrapNeeded(node.children)))

/** Splits a link or deletion around the blocks inside it, so each block gets its own copy of it. */
const split = (node: Link | Delete): Nodes[] =>
  runs(
    node.children,
    (nodes) => [{ ...node, children: nodes as PhrasingContent[] }],
    (child) => {
      if ('children' in child) {
        const inner = { ...node, children: child.children as PhrasingContent[] }
        return { ...child, children: [inner] } as Nodes
      }
      return { ...child }
    },
  )

const flatten = (nodes: Nodes[]): Nodes[] => {
  const flattened: Nodes[] = []
  for (const node of nodes) {
    if ((node.type === 'delete' || node.type === 'link') && wrapNeeded(node.children)) {
      for (const part of split(node)) flattened.push(part)
    } else flattened.push(node)
  }
  return flattened
}

const runs = (
  nodes: Nodes[],
  onPhrasing: (nodes: Nodes[]) => Nodes[],
  onNonPhrasing: (node: Nodes) => Nodes,
): Nodes[] => {
  const result: Nodes[] = []
  let queue: Nodes[] = []
  for (const node of flatten(nodes)) {
    if (isPhrasing(node)) queue.push(node)
    else {
      if (queue.length > 0) {
        for (const part of onPhrasing(queue)) result.push(part)
        queue = []
      }
      result.push(onNonPhrasing(node))
    }
  }
  if (queue.length > 0) for (const part of onPhrasing(queue)) result.push(part)
  return result
}

/** Wraps runs of inline content in paragraphs, so the result is flow content. */
const wrap = (nodes: Nodes[]): RootContent[] =>
  runs(
    nodes,
    (phrasing) =>
      phrasing.every((node) => node.type === 'text' && isWhitespace(node.value))
        ? []
        : [{ type: 'paragraph', children: dropSurroundingBreaks(phrasing) as PhrasingContent[] }],
    (node) => node,
  ) as RootContent[]

/** Puts every node that is not of the built type into one of that type, as tables and lists need. */
const toSpecificContent = <T extends ListItem | TableRow | TableCell>(nodes: Nodes[], build: () => T): T[] => {
  const type = build().type
  const results: T[] = []
  let queue: Nodes[] = []
  for (const node of nodes) {
    if (node.type === type) {
      const expected = node as T
      if (queue.length > 0) {
        expected.children = [...queue, ...expected.children] as T['children']
        queue = []
      }
      results.push(expected)
    } else queue.push(node)
  }
  if (queue.length > 0) {
    let node = results.at(-1)
    if (!node) {
      node = build()
      results.push(node)
    }
    for (const child of queue) (node.children as Nodes[]).push(child)
  }
  return results
}

const listItemsSpread = (children: ListItem[]): boolean => children.length > 1 && children.some((child) => child.spread)

const createListItem = (): ListItem => ({ type: 'listItem', spread: false, checked: null, children: [] })
const createRow = (): TableRow => ({ type: 'tableRow', children: [] })
const createCell = (): TableCell => ({ type: 'tableCell', children: [] })

/** A property as `hast-util-from-parse5` types it: numeric attributes become numbers when they are numbers. */
const numberProperty = (value: string | undefined): number | string | undefined =>
  value && !Number.isNaN(Number(value)) ? Number(value) : value

const flow: Handler = (state, node) => wrap(all(state, node))
const ignore: Handler = () => undefined
const children: Handler = (state, node) => all(state, node)

const a: Handler = (state, node): Link => ({
  type: 'link',
  url: node.properties.href || '',
  title: node.properties.title ? node.properties.title : null,
  children: all(state, node) as PhrasingContent[],
})

const blockquote: Handler = (state, node): Blockquote => ({
  type: 'blockquote',
  children: wrap(all(state, node)) as Blockquote['children'],
})

const code: Handler = (_, node): Code => {
  let lang: string | undefined
  if (node.tagName === 'pre') {
    const inner = node.children.find(
      (child): child is HastElement =>
        child.type === 'element' && child.tagName === 'code' && 'class' in child.properties,
    )
    lang = inner?.properties.class
      ?.split(/[ \t\n\f\r]+/)
      .find((name) => name.startsWith('language-'))
      ?.slice('language-'.length)
  }
  return { type: 'code', lang: lang || null, meta: null, value: trimEnd(toText(node), '\r\n') }
}

const inlineCode: Handler = (_, node): InlineCode => ({ type: 'inlineCode', value: toText(node) })

const del: Handler = (state, node): Delete => ({ type: 'delete', children: all(state, node) as PhrasingContent[] })
const em: Handler = (state, node): Emphasis => ({ type: 'emphasis', children: all(state, node) as PhrasingContent[] })
const strong: Handler = (state, node): Strong => ({ type: 'strong', children: all(state, node) as PhrasingContent[] })

const heading: Handler = (state, node): Heading => ({
  type: 'heading',
  depth: (Number(node.tagName.charAt(1)) || 1) as Heading['depth'],
  children: dropSurroundingBreaks(all(state, node)) as PhrasingContent[],
})

const img: Handler = (_, node): Image => ({
  type: 'image',
  url: node.properties.src || '',
  title: node.properties.title ? node.properties.title : null,
  alt: node.properties.alt ? node.properties.alt : '',
})

/** The sanitizer only lets disabled checkboxes through, which say nothing outside a task list item. */
const input: Handler = (_, node): Text | undefined => {
  const { properties } = node
  if ('disabled' in properties || properties.type === 'hidden' || properties.type === 'file') return undefined
  if (properties.type === 'checkbox' || properties.type === 'radio') {
    return { type: 'text', value: 'checked' in properties ? '[x]' : '[ ]' }
  }
  return undefined
}

/** A checkbox at the start of an item, or of its first paragraph, makes it a task list item. */
const extractLeadingCheckbox = (node: HastElement): { checkbox: HastElement | undefined; rest: HastElement } => {
  const head = node.children[0]
  if (
    head?.type === 'element' &&
    head.tagName === 'input' &&
    (head.properties.type === 'checkbox' || head.properties.type === 'radio')
  ) {
    return { checkbox: head, rest: { ...node, children: node.children.slice(1) } }
  }
  if (head?.type === 'element' && head.tagName === 'p') {
    const { checkbox, rest } = extractLeadingCheckbox(head)
    if (checkbox) return { checkbox, rest: { ...node, children: [rest, ...node.children.slice(1)] } }
  }
  return { checkbox: undefined, rest: node }
}

/** An item is spread when it holds a paragraph, or two blocks. */
const spreadout = (node: HastElement): boolean => {
  let seenFlow = false
  for (const child of node.children) {
    if (child.type !== 'element' || isPhrasingElement(child)) continue
    if (child.tagName === 'p' || seenFlow || spreadout(child)) return true
    seenFlow = true
  }
  return false
}

const li: Handler = (state, node): ListItem => {
  const { rest, checkbox } = extractLeadingCheckbox(node)
  return {
    type: 'listItem',
    spread: spreadout(rest),
    checked: checkbox ? 'checked' in checkbox.properties : null,
    children: wrap(all(state, rest)) as ListItem['children'],
  }
}

const list: Handler = (state, node): List => {
  const ordered = node.tagName === 'ol'
  const items = toSpecificContent(all(state, node), createListItem)
  const start = numberProperty(node.properties.start)
  return {
    type: 'list',
    ordered,
    start: ordered ? (start ? Number.parseInt(String(start), 10) : 1) : null,
    spread: listItemsSpread(items),
    children: items,
  }
}

/** Groups of terms and their descriptions become one list item each. */
const dl: Handler = (state, node): List | undefined => {
  const clean: HastNode[] = []
  for (const child of node.children) {
    if (child.type === 'element' && child.tagName === 'div') {
      for (const content of child.children) clean.push(content)
    } else clean.push(child)
  }
  const groups: { titles: HastNode[]; definitions: HastNode[] }[] = []
  let group: { titles: HastNode[]; definitions: HastNode[] } = { titles: [], definitions: [] }
  clean.forEach((child, index) => {
    if (child.type === 'element' && child.tagName === 'dt') {
      const previous = clean[index - 1]
      if (previous?.type === 'element' && previous.tagName === 'dd') {
        groups.push(group)
        group = { titles: [], definitions: [] }
      }
      group.titles.push(child)
    } else group.definitions.push(child)
  })
  groups.push(group)
  const handle = (nodes: HastNode[]): Nodes[] => {
    const items = toSpecificContent(all(state, { type: 'root', children: nodes }), createListItem)
    if (items.length === 0) return []
    if (items.length === 1) return items[0]!.children
    return [{ type: 'list', ordered: false, start: null, spread: listItemsSpread(items), children: items }]
  }
  const content: ListItem[] = []
  for (const { titles, definitions } of groups) {
    const result = [...handle(titles), ...handle(definitions)]
    if (result.length > 0) {
      content.push({
        type: 'listItem',
        spread: result.length > 1,
        checked: null,
        children: result as ListItem['children'],
      })
    }
  }
  if (content.length === 0) return undefined
  return { type: 'list', ordered: false, start: null, spread: listItemsSpread(content), children: content }
}

const p: Handler = (state, node): Paragraph | undefined => {
  const nodes = dropSurroundingBreaks(all(state, node))
  return nodes.length > 0 ? { type: 'paragraph', children: nodes as PhrasingContent[] } : undefined
}

/** Quotation marks around the content, as the browser draws them. */
const q: Handler = (state, node): Nodes[] => {
  state.qNesting++
  const contents = all(state, node)
  state.qNesting--
  const head = contents[0]
  const tail = contents.at(-1)
  if (head?.type === 'text') head.value = `"${head.value}`
  else contents.unshift({ type: 'text', value: '"' })
  if (tail?.type === 'text') tail.value += '"'
  else contents.push({ type: 'text', value: '"' })
  return contents
}

// Limit the rectangular expansion before a compact source table can allocate a dense grid.
const MAX_TABLE_CELLS = 100_000

/** Read a positive HTML table span and apply the table model's attribute limit. */
const tableSpan = (value: string | undefined, limit: number): number => {
  const digits = /^[\t\n\f\r ]*\+?(\d+)/.exec(value ?? '')?.[1]
  return Math.min(Number(digits) || 1, limit)
}

const tableCell: Handler = (state, node): TableCell => {
  const result: TableCell = { type: 'tableCell', children: all(state, node) as PhrasingContent[] }
  const rowSpan = tableSpan(node.properties.rowspan, 65_534)
  const colSpan = tableSpan(node.properties.colspan, 1_000)
  if (rowSpan > 1 || colSpan > 1) result.data = { rowSpan, colSpan } as TableCell['data']
  return result
}

const tableRow: Handler = (state, node): TableRow => ({
  type: 'tableRow',
  children: toSpecificContent(all(state, node), createCell),
})

/** The alignment of each column, from its first cell that has one, and whether there is a header row. */
const inspect = (node: HastElement): { align: Table['align'] & unknown[]; headless: boolean } => {
  const info = { align: [null] as Table['align'] & unknown[], headless: true }
  let rowIndex = 0
  let cellIndex = 0
  const visit = (parent: HastElement): void => {
    for (const child of parent.children) {
      if (child.type !== 'element') continue
      // A nested table is not part of this one.
      if (child.tagName === 'table') continue
      if (child.tagName === 'th' || child.tagName === 'td') {
        if (!info.align[cellIndex]) {
          const value = child.properties.align || null
          if (value === 'center' || value === 'left' || value === 'right' || value === null)
            info.align[cellIndex] = value
        }
        if (info.headless && rowIndex < 2 && child.tagName === 'th') info.headless = false
        cellIndex++
      } else if (child.tagName === 'thead') {
        info.headless = false
      } else if (child.tagName === 'tr') {
        rowIndex++
        cellIndex = 0
      }
      visit(child)
    }
  }
  visit(node)
  return info
}

type CellInsertion = { column: number; count: number }

/** Replay insertions in reverse. A prefix-count tree locates each still-free column without shifting cells. */
const insertSpannedCells = (cells: TableCell[], insertions: CellInsertion[], width: number): TableCell[] => {
  if (insertions.length === 0) return cells

  const result = Array<TableCell>(width)
  const free = new Int32Array(width + 1)
  for (let index = 1; index <= width; index++) free[index] = index & -index
  const firstStep = 2 ** Math.floor(Math.log2(width))
  for (let index = insertions.length - 1; index >= 0; index--) {
    const { column, count } = insertions[index]!
    for (let cell = 0; cell < count; cell++) {
      let rank = column
      let position = 0
      for (let step = firstStep; step > 0; step >>= 1) {
        const next = position + step
        if (next <= width && free[next]! <= rank) {
          rank -= free[next]!
          position = next
        }
      }
      result[position] = createCell()
      for (let slot = position + 1; slot <= width; slot += slot & -slot) free[slot]!--
    }
  }

  let original = 0
  for (let index = 0; index < width; index++) result[index] ??= cells[original++]!
  return result
}

const table: Handler = (state, node): Table | Text | Code => {
  // GFM tables do not nest, so an inner table becomes its text.
  if (state.inTable) return { type: 'text', value: toText(node) }
  state.inTable = true
  const { align, headless } = inspect(node)
  const rows = toSpecificContent(all(state, node), createRow)
  state.inTable = false
  if (headless) rows.unshift(createRow())
  const maxColumns = Math.floor(state.remainingTableCells / Math.max(1, rows.length))
  let generatedCells = 0
  const asCode = (): Code => {
    state.remainingTableCells -= generatedCells
    return { type: 'code', lang: null, meta: null, value: toText(node) }
  }
  if (maxColumns < 1) return asCode()

  let columns = 1
  const widths: number[] = []
  const pending: CellInsertion[][] = []
  for (const row of rows) {
    row.children = toSpecificContent(row.children, createCell)
    if (row.children.length > maxColumns) return asCode()
    widths.push(row.children.length)
    pending.push([])
    columns = Math.max(columns, row.children.length)
  }
  for (const [rowIndex, row] of rows.entries()) {
    const cells = insertSpannedCells(row.children, pending[rowIndex]!, widths[rowIndex]!)
    const expanded: TableCell[] = []
    for (const cell of cells) {
      const column = expanded.length
      expanded.push(cell)
      const data = cell.data as { rowSpan: number; colSpan: number } | undefined
      if (!data) continue
      const endRow = Math.min(rowIndex + data.rowSpan, rows.length)
      for (let otherRow = rowIndex; otherRow < endRow; otherRow++) {
        const width = widths[otherRow]!
        const extra = data.colSpan - (otherRow === rowIndex ? 1 : 0)
        if (width + extra > maxColumns) return asCode()
        if (otherRow === rowIndex) {
          for (let copy = 0; copy < extra; copy++) expanded.push(createCell())
        } else {
          // A span beyond a short row used to append at its end.
          pending[otherRow]!.push({ column: Math.min(column, width), count: extra })
        }
        widths[otherRow] = width + extra
        generatedCells += extra
        columns = Math.max(columns, width + extra)
      }
      delete cell.data
    }
    row.children = expanded
  }
  for (const row of rows) {
    while (row.children.length < columns) row.children.push(createCell())
  }
  while (align.length < columns) align.push(null)
  state.remainingTableCells -= columns * rows.length
  return { type: 'table', align, children: rows }
}

const HANDLERS: Record<string, Handler> = {
  a,
  b: strong,
  blockquote,
  br: () => ({ type: 'break' }),
  code: inlineCode,
  dd: li,
  del,
  details: children,
  div: flow,
  dl,
  dt: li,
  em,
  h1: heading,
  h2: heading,
  h3: heading,
  h4: heading,
  h5: heading,
  h6: heading,
  hr: () => ({ type: 'thematicBreak' }),
  i: em,
  img,
  input,
  ins: children,
  kbd: inlineCode,
  li,
  ol: list,
  p,
  picture: flow,
  pre: code,
  q,
  rp: children,
  rt: children,
  ruby: children,
  s: del,
  samp: inlineCode,
  section: flow,
  source: ignore,
  span: children,
  strike: del,
  strong,
  sub: children,
  summary: p,
  sup: children,
  table,
  tbody: children,
  td: tableCell,
  tfoot: children,
  th: tableCell,
  thead: children,
  tr: tableRow,
  tt: inlineCode,
  ul: list,
  var: inlineCode,
}

/** The first line ending, with the spaces and tabs around it, becomes a bare line ending. */
const tidyLineEnding = (value: string): string => {
  const match = /\r?\n|\r/.exec(value)
  if (!match) return value
  const start = trimEnd(value.slice(0, match.index), '\t ').length
  const after = match.index + match[0].length
  const end = value.length - trimStart(value.slice(after), '\t ').length
  return value.slice(0, start) + match[0] + value.slice(end)
}

/** Merges adjacent text and trims it at the edges of paragraphs and headings, as `toMdast` does last. */
const tidy = (parent: Parents): void => {
  const nodes = parent.children as Nodes[]
  let kept = 0
  for (let index = 0; index < nodes.length; ) {
    const node = nodes[index++]!
    if (node.type !== 'text') {
      if ('children' in node) tidy(node)
      nodes[kept++] = node
      continue
    }

    const values = [node.value]
    while (true) {
      const next = nodes[index]
      if (next?.type !== 'text') break
      values.push(next.value)
      index++
    }
    node.value = tidyLineEnding(values.join(''))
    if (parent.type === 'heading' || parent.type === 'paragraph' || parent.type === 'root') {
      if (!kept) node.value = trimStart(node.value, '\t ')
      if (index === nodes.length) node.value = trimEnd(node.value, '\t ')
    }
    if (node.value) nodes[kept++] = node
  }
  nodes.length = kept
}

/**
 * Converts an HTML fragment into a sanitized mdast tree.
 *
 * Meant for `htmlFromMarkdown` output: the HTML is sanitized with the same allowlist first, so
 * other HTML is safe too, but it is only parsed as well as a stack of open elements can.
 */
export const mdastFromHtml = (html: string): Root => {
  const tree = parseHtml(html)
  minifyWhitespace(tree)
  const state: State = { inTable: false, qNesting: 0, remainingTableCells: MAX_TABLE_CELLS }
  const root: Root = { type: 'root', children: wrap(all(state, tree)) }
  tidy(root)
  return root
}

/** Convert Markdown with embedded HTML or Scalar alerts without highlighting the code first. */
export const mdastFromMarkdownWithHtml = (markdown: string, removeTags?: string[]): Root =>
  mdastFromHtml(htmlFromMarkdown(markdown, { removeTags }))
