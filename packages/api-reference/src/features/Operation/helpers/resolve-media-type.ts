/** Keep the selected content key while it exists, otherwise use the first declared key. */
export const resolveMediaType = (
  content: Record<string, unknown> | null | undefined,
  selected: string | undefined,
): string | undefined => {
  const keys = Object.keys(content ?? {})
  return selected !== undefined && keys.includes(selected) ? selected : keys[0]
}
