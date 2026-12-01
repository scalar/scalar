import { getFirstMediaType } from '@scalar/helpers/http/get-first-media-type'
import { isJsonMediaType } from '@scalar/helpers/http/is-json-media-type'

import { type ExampleValue, getExampleValue, getExplicitExampleText } from '@/helpers/get-example-value'
import { getExample } from '@/request-example/builder/helpers/get-example'
import type { ExampleObject, ParameterObject } from '@/schemas/v3.2/strict/openapi-document'

/** A parameter example with its wire representation kept distinct from data. */
type ParameterExample = {
  example: ExampleObject | undefined
  value: unknown
  /** Parameter-level serialized text already includes URI encoding and query/cookie names. */
  serialized: boolean
  /** Media-level text still needs the parameter name and URI encoding. */
  mediaSerialized: boolean
}

/** Resolve parameter examples and JSON schema fallbacks while preserving authored wire text. */
export const getParameterExample = (
  parameter: ParameterObject,
  exampleName?: string,
  openapiVersion?: string,
): ParameterExample => {
  const authored = getExample({ ...parameter, content: undefined, schema: undefined }, exampleName, undefined)
  const parameterExample = authored ?? getExample(parameter, exampleName, undefined, openapiVersion)
  const [contentType, media] = ('content' in parameter ? getFirstMediaType(parameter.content) : undefined) ?? []
  const schemaExample =
    !parameterExample && parameter.in !== 'querystring' && isJsonMediaType(contentType)
      ? getExample({ schema: media?.schema }, undefined, undefined)
      : undefined

  // Schema strings are data, and the original example tracks whether the value is only a suggestion.
  const selected: ExampleValue | undefined = schemaExample
    ? { source: 'data', value: schemaExample.value }
    : getExampleValue(parameterExample)
  const serialized = authored !== undefined && selected?.source === 'serialized'
  const mediaText = contentType && !serialized ? getExplicitExampleText(selected, contentType) : undefined
  return {
    example: parameterExample ?? schemaExample,
    value: mediaText ?? selected?.value,
    mediaSerialized: mediaText !== undefined,
    serialized,
  }
}
