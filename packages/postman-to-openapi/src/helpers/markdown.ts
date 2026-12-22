import type { TableCell } from '@/types'

const supHeaders = ['object', 'name', 'description', 'example', 'type', 'required']

/** Splits a table row into its trimmed, non-empty cells. */
const getCells = (line: string): string[] =>
  line
    .split('|')
    .map((cell) => cell.trim())
    .filter(Boolean)

/** Only tables with an `object` and a `name` column describe parameters. */
export const isParameterTableHeader = (line: string): boolean => {
  const cells = getCells(line)
  return cells.includes('object') && cells.includes('name')
}

/** Matches the row between the header and the body of a table, such as `| --- | :---: |`. */
export const isTableDelimiter = (line: string | undefined): boolean =>
  line !== undefined && line.includes('|') && line.includes('-') && /^[\s|:-]+$/.test(line)

/**
 * Preserves rows in order so callers can distinguish parameters by location.
 */
export function parseMdTable(md: string): TableCell[] {
  const lines = md.split('\n').filter((line) => line.trim() !== '')
  if (typeof lines[0] === 'undefined' || lines.length < 3 || !isParameterTableHeader(lines[0])) {
    return []
  }

  const headers = getCells(lines[0]).map((h) => (supHeaders.includes(h) ? h : false))

  return lines.slice(2).flatMap((line) => {
    const row: TableCell = {}
    getCells(line).forEach((value, index) => {
      const headerName = headers[index]
      if (headerName) {
        row[headerName] = value
      }
    })
    return row.name ? [row] : []
  })
}
