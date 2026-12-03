import type { DiscriminatorObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

import { COMPONENT_SCHEMAS_REF_PREFIX } from './get-ref-name'

/** Formats a discriminator mapping target for use as a reference. */
export const getDiscriminatorMappingRef = (target: string): string =>
  target.includes('/') ? target : `${COMPONENT_SCHEMAS_REF_PREFIX}${target.replaceAll('%', '%25')}`

/** Finds the payload values explicitly mapped to a referenced composition member. */
export const getDiscriminatorValues = (ref: string | undefined, mapping: DiscriminatorObject['mapping']): string[] => {
  if (!ref || !mapping) {
    return []
  }

  const entries = Object.entries(mapping).filter(([, target]) => typeof target === 'string')
  const matches = entries.filter(([, target]) => target === ref || getDiscriminatorMappingRef(target) === ref)

  // Match a legacy bare spelling only when there is no canonical match. A literal percent sequence
  // in another target can otherwise be mistaken for part of this reference's encoding.
  const resolved = matches.length
    ? matches
    : entries.filter(([, target]) => `${COMPONENT_SCHEMAS_REF_PREFIX}${target}` === ref)
  return resolved.map(([value]) => value)
}
