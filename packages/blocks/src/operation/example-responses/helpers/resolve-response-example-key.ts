/** Resolve the response example using the document preference, current choice, or first key. */
export const resolveResponseExampleKey = (
  keys: readonly string[],
  preferred: string | undefined,
  current?: string,
): string => {
  if (preferred && keys.includes(preferred)) {
    return preferred
  }
  if (current && keys.includes(current)) {
    return current
  }
  return keys[0] ?? ''
}
