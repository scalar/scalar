import { getTagKind } from '@/helpers/get-tag-kind'
import type { TagsMap } from '@/navigation/types'
import type { OpenApiDocument } from '@/schemas/v3.2/strict/openapi-document'

/** Return each navigation tag once, including undeclared tags. */
export const getNavigationTagNames = (
  document: OpenApiDocument,
  names: string[] | undefined,
  tagsMap: TagsMap,
): string[] =>
  names?.length ? [...new Set(names)].filter((name) => getTagKind(document, tagsMap.get(name)?.tag) === 'nav') : []
