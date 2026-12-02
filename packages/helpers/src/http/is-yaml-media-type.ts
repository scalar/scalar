import { parseMimeType } from './mime-type'

/** Match YAML media types and structured YAML suffixes, ignoring case and parameters. */
export const isYamlMediaType = (value: string | undefined): boolean => {
  const { type, subtype } = parseMimeType(value)
  return (
    ((type === 'application' || type === 'text') && (subtype === 'yaml' || subtype === 'x-yaml')) ||
    subtype.endsWith('+yaml')
  )
}
