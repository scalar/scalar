import type { Nodes } from 'mdast'

/** Node types recognized by `mdast-util-phrasing`. */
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

/** Identify mdast nodes that can share a paragraph during HTML conversion and serialization. */
export const isPhrasing = (node: Nodes): boolean => PHRASING.has(node.type)
