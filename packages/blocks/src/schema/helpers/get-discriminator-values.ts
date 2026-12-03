import type { DiscriminatorObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

const SCHEMA_REFERENCE_PREFIX = '#/components/schemas/'

/** Formats a discriminator mapping target for use as a reference. */
export const getDiscriminatorMappingRef = (target: string): string =>
  target.includes('/') ? target : `${SCHEMA_REFERENCE_PREFIX}${target.replaceAll('%', '%25')}`

/** Finds the payload values explicitly mapped to a referenced composition member. */
export const getDiscriminatorValues = (ref: string | undefined, mapping: DiscriminatorObject['mapping']): string[] => {
  if (!ref || !mapping) {
    return []
  }

  // A mapping can use either a URI reference or a local component name. Match
  // the whole reference so external schemas with the same name stay distinct.
  return Object.entries(mapping)
    .filter(
      ([, target]) =>
        typeof target === 'string' &&
        (target === ref || getDiscriminatorMappingRef(target) === ref || `${SCHEMA_REFERENCE_PREFIX}${target}` === ref),
    )
    .map(([value]) => value)
}
