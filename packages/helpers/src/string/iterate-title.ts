/**
 * Check for duplicate titles, and iterate title
 */
export const iterateTitle = (title: string, checkDuplicates: (title: string) => boolean, separator = ' #'): string => {
  // If the title is not a duplicate return
  if (!checkDuplicates(title)) {
    return title
  }

  const separatorIndex = title.lastIndexOf(separator)
  const suffix = separatorIndex === -1 ? '' : title.slice(separatorIndex + separator.length)
  const newTitle = /^[+-]?\d+$/.test(suffix)
    ? `${title.slice(0, separatorIndex)}${separator}${BigInt(suffix) + 1n}`
    : `${title}${separator}2`

  return iterateTitle(newTitle, checkDuplicates, separator)
}
