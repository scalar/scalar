import { getResolvedRef } from '@/helpers/get-resolved-ref'
import type { OperationObject } from '@/schemas/v3.2/strict/operation'

/** Applies the selected request example's query parameter visibility to requests and snippets. */
export const filterHiddenQueryParameters = (
  operation: OperationObject,
  exampleName: string,
): OperationObject['parameters'] => {
  const hidden = operation['x-scalar-disable-parameters']?.['hidden-query-parameters']?.[exampleName]
  if (!hidden) {
    return operation.parameters
  }
  return operation.parameters?.filter((reference) => {
    const parameter = getResolvedRef(reference)
    return parameter?.in !== 'query' || parameter.required || hidden[parameter.name] !== true
  })
}
