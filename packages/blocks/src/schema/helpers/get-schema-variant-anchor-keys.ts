import { resolve } from '@scalar/workspace-store/resolve'
import type {
  DiscriminatorObject,
  SchemaObject,
  SchemaReferenceType,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

import { type DiscriminatorMetadata, schemaDiscriminator } from '../discriminator-metadata'
import { encodeSchemaAnchorSegment } from './encode-schema-anchor-segment'
import { getDiscriminatorValues } from './get-discriminator-values'
import { getRefName, getRefPointer } from './get-ref-name'
import { getCycleKey } from './schema-cycle'

type ResolvedVariant = Readonly<SchemaObject & { $ref?: string }>

const getAllowedDiscriminatorValues = (schema: SchemaObject, propertyName: string): Set<string> | undefined => {
  let allowed: Set<unknown> | undefined
  type Branch = SchemaReferenceType<SchemaObject>
  const seen = new Set<Branch>()
  const pending: { branch: Branch; ancestors?: ReadonlySet<unknown> }[] = [{ branch: schema }]
  for (const { branch, ancestors } of pending) {
    if (seen.has(branch)) {
      continue
    }
    seen.add(branch)
    const key = getCycleKey(branch)

    const member = resolve.schema(branch)
    const property = 'properties' in member ? member.properties?.[propertyName] : undefined
    if (property) {
      const { const: fixed, enum: values } = resolve.schema(property)
      const candidates = fixed === undefined ? values : [fixed].filter((value) => values?.includes(value) ?? true)
      if (candidates) {
        allowed = new Set(allowed ? candidates.filter((value) => allowed?.has(value)) : candidates)
      }
    }
    if (member.allOf?.length && !ancestors?.has(key)) {
      // A repeated reference can still contribute local constraints before the walk stops.
      const nextAncestors = new Set(ancestors).add(key)
      for (const child of member.allOf) {
        pending.push({ branch: child, ancestors: nextAncestors })
      }
    }
  }
  return (
    allowed &&
    new Set(
      [...allowed].flatMap((value) =>
        typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? [String(value)] : [],
      ),
    )
  )
}

const getVariantDiscriminatorValues = (schema: ResolvedVariant, discriminator?: DiscriminatorObject): string[] => {
  const values = getDiscriminatorValues(schema.$ref, discriminator?.mapping).sort()
  const inherited = (schema.discriminator as DiscriminatorMetadata | undefined)?.[schemaDiscriminator]?.value
  if (inherited !== undefined) {
    values.push(inherited)
  }

  const allowed = discriminator && getAllowedDiscriminatorValues(schema, discriminator.propertyName)
  // Repeated references can have different sibling constraints. Only claim tags
  // the individual variant allows, including tags omitted from the mapping.
  return allowed
    ? [...new Set([...values.filter((value) => allowed.has(value)), ...[...allowed].sort()])]
    : [...new Set(values)]
}

const getNamedReference = (ref: string | undefined): string | undefined => {
  if (!ref || !getRefName(ref)) {
    return undefined
  }
  // A pointer into an array of alternatives is positional even if it ends in a name.
  const positional = getRefPointer(ref)?.some(
    (part, index, pointer) =>
      /^(?:oneOf|anyOf|allOf|prefixItems)$/.test(part) && /^\d+$/.test(pointer[index + 1] ?? ''),
  )
  return positional ? undefined : ref
}

/**
 * The first key for each variant is used when copying a link. Other unique keys
 * reopen existing links, and the variant's position remains valid for old bookmarks.
 */
export const getSchemaVariantAnchorKeys = (
  variants: readonly ResolvedVariant[],
  discriminator?: DiscriminatorObject,
): string[][] => {
  const candidateKeys = variants.map((schema) => {
    const keys = getVariantDiscriminatorValues(schema, discriminator).map(
      (value) => `d-${encodeSchemaAnchorSegment(value)}`,
    )
    const ref = getNamedReference(schema.$ref)
    return ref ? [...keys, `r-${encodeSchemaAnchorSegment(ref)}`] : keys
  })
  const counts = new Map<string, number>()
  for (const keys of candidateKeys) {
    for (const key of keys) {
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
  }
  return candidateKeys.map((keys, index) => [...keys.filter((key) => counts.get(key) === 1), String(index)])
}
