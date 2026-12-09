import type { OperationEvents } from '@/events/definitions/operation'
import { getPathItemOperation } from '@/helpers/for-each-path-item-operation'
import { getParameterExample } from '@/helpers/get-parameter-example'
import { type NodeInput, getResolvedRef } from '@/helpers/get-resolved-ref'
import { getQuerystringParameter, serializeQuerystringParameter } from '@/helpers/querystring-parameter'
import { unpackProxyObject } from '@/helpers/unpack-proxy'
import { isParamDisabled } from '@/request-example/builder/header/is-param-disabled'
import type { WorkspaceDocument } from '@/schemas'
import type { DisableParametersConfig } from '@/schemas/extensions/operation/x-scalar-disable-parameters'
import { isOpenApiDocument } from '@/schemas/type-guards'
import type { ParameterObject } from '@/schemas/v3.2/strict/parameter'
import type { PathItemObject } from '@/schemas/v3.2/strict/path-item'
import type { ReferenceType } from '@/schemas/v3.2/strict/reference'
import { isContentTypeParameterObject } from '@/schemas/v3.2/strict/type-guards'

const getPathItemsForParameterMutation = (pathItemRef: NodeInput<PathItemObject> | undefined): PathItemObject[] => {
  if (!pathItemRef || typeof pathItemRef !== 'object') {
    return []
  }

  if ('$ref' in pathItemRef) {
    const targets: PathItemObject[] = []
    const refWrapper = pathItemRef as PathItemObject & {
      $ref: string
      '$ref-value': PathItemObject
    }

    if (refWrapper.parameters !== undefined) {
      targets.push(refWrapper)
    }

    const resolved = getResolvedRef(pathItemRef)
    if (resolved) {
      targets.push(resolved)
    }

    return targets
  }

  return [pathItemRef]
}

/**
 * Updates an existing parameter of a given `type` by its index within that
 * type subset (e.g. the N-th query parameter). Supports updating name, value,
 * and enabled state for the targeted example.
 * Safely no-ops if the document, operation, or parameter does not exist.
 *
 * Example:
 * ```ts
 * updateOperationParameter({
 *   document,
 *   type: 'query',
 *   index: 0,
 *   meta: { method: 'get', path: '/search', exampleKey: 'default' },
 *   payload: { value: 'alice', isDisabled: false },
 * })
 * ```
 */
export const upsertOperationParameter = (
  document: WorkspaceDocument | null,
  { meta, type, payload, originalParameter }: OperationEvents['operation:upsert:parameter'],
) => {
  // We are editing an existing parameter
  if (originalParameter) {
    const querystring = getQuerystringParameter(originalParameter, meta.exampleKey, {
      includeDisabled: true,
      ...(isOpenApiDocument(document)
        ? {
            openapiVersion: document['x-original-oas-version'] || document.openapi,
            jsonSchemaDialect: document.jsonSchemaDialect,
          }
        : {}),
    })
    const preserveQuerystringValue = querystring && payload.value === serializeQuerystringParameter(querystring)
    const param = originalParameter
    const selected = getParameterExample(param, meta.exampleKey)
    const inheritedDisabled = isParamDisabled(param, selected.example)
    const target =
      param.in !== 'querystring' && !selected.serialized && isContentTypeParameterObject(param)
        ? Object.values(param.content ?? {})[0]
        : param
    if (!target) {
      return
    }

    if (target !== param) {
      // Keep authored examples and migrate edits saved by older clients. Those edits
      // already take precedence when reading, so they must also win during migration.
      target.examples = {
        ...(target.example !== undefined ? { default: { value: target.example } } : {}),
        ...target.examples,
        ...('example' in param && param.example !== undefined ? { default: { value: param.example } } : {}),
        ...('examples' in param ? param.examples : {}),
      }
      // A media type cannot carry both the singular example and the examples map.
      delete target.example
      if ('examples' in param) {
        delete param.examples
      }
      if ('example' in param) {
        delete param.example
      }
    }
    // Only update the name when the payload carries a non-empty value — an
    // empty name in the payload means the key input blurred before rendering
    // its initial value and should not overwrite the existing parameter name.
    if (payload.name || !param.name) {
      param.name = payload.name
    }
    target.examples ??= {}
    target.examples[meta.exampleKey] ??= {}
    const example = getResolvedRef(target.examples[meta.exampleKey])
    if (!example) {
      return
    }

    // Update the example value and disabled state
    if (param.in === 'querystring') {
      // The whole-query editor displays the URI-ready value, including percent encoding.
      delete example.value
      delete example.dataValue
      // Inline edits replace the external example source as well as its cached representation.
      delete example.externalValue
      delete example.serializedValue
      // Toggling an unchanged preview must preserve data and environment placeholders
      // so future environment changes still happen before serialization.
      if (preserveQuerystringValue && querystring.kind !== 'uri-ready') {
        if (querystring.kind === 'serialized') {
          example.value = querystring.value
        } else {
          example.dataValue = querystring.value
        }
      } else {
        example.serializedValue = String(payload.value)
      }
    } else {
      delete example.dataValue
      delete example.serializedValue
      delete example.externalValue
      if (selected.serialized || selected.mediaSerialized) {
        delete example.value
        example.serializedValue = String(payload.value)
      } else {
        example.value = payload.value
      }
    }
    if (payload.propertyState) {
      // Freeze the inherited state before changing values: adding the first populated field
      // must not implicitly enable every untouched sibling.
      const states: Record<string, boolean> = { '[]': inheritedDisabled, ...example['x-scalar-disabled-properties'] }
      const { path, previousPath, isDisabled } = payload.propertyState
      if (previousPath) {
        delete states[JSON.stringify(previousPath)]
      }
      const key = JSON.stringify(path)
      if (isDisabled === undefined) {
        delete states[key]
      } else {
        states[key] = isDisabled
      }
      example['x-scalar-disabled-properties'] = states
    } else {
      example['x-disabled'] = payload.isDisabled
      delete example['x-scalar-disabled-properties']
    }
    return
  }

  // We are adding a new parameter
  if (!isOpenApiDocument(document)) {
    return
  }
  const operation = getResolvedRef(getPathItemOperation(document.paths?.[meta.path], meta.method))
  if (!operation) {
    console.error('Operation not found', { meta, document })
    return
  }

  operation.parameters ||= []
  operation.parameters.push({
    name: payload.name,
    in: type,
    required: type === 'path' ? true : false,
    examples: {
      [meta.exampleKey]: {
        value: payload.value,
        // We always want a new parameter to be enabled by default
        'x-disabled': false,
      },
    },
  })
  return
}

/**
 * Updates the disabled state of a global, default, or documented parameter for an operation.
 * Default parameters are inherited from higher-level configurations (like collection or server defaults)
 * and this allows individual operations to selectively disable them without removing them entirely.
 *
 * The disabled state is stored in the `x-scalar-disable-parameters` extension object, organized by
 * parameter type and example key. Missing objects are initialized automatically.
 *
 * @param document - The current workspace document
 * @param type - The parameter type (e.g., 'header'). Determines the storage key ('default-headers' for headers)
 * @param meta.path - Path of the operation (e.g., '/users')
 * @param meta.method - HTTP method of the operation (e.g., 'get')
 * @param meta.exampleKey - Key identifying the relevant example
 * @param meta.key - The specific parameter key being updated
 * @param payload.isDisabled - Whether the parameter should be disabled
 */
export const updateOperationExtraParameters = (
  document: WorkspaceDocument | null,
  { type, meta, payload, in: location }: OperationEvents['operation:update:extra-parameters'],
) => {
  type Type = OperationEvents['operation:update:extra-parameters']['type']
  type In = OperationEvents['operation:update:extra-parameters']['in']

  // Ensure there's a valid document
  if (!isOpenApiDocument(document)) {
    return
  }

  // Resolve the referenced operation from the document using the path and method
  const operation = getResolvedRef(getPathItemOperation(document.paths?.[meta.path], meta.method))
  if (!operation) {
    return
  }

  // Initialize the 'x-scalar-disable-parameters' object if it doesn't exist
  if (!operation['x-scalar-disable-parameters']) {
    operation['x-scalar-disable-parameters'] = {}
  }

  /**
   * Maps parameter type and location to the corresponding config key.
   * Only valid combinations are defined here.
   */
  const mapping: Partial<Record<Type, Partial<Record<In, keyof DisableParametersConfig>>>> = {
    global: { cookie: 'global-cookies' },
    default: { header: 'default-headers' },
    documented: { query: 'hidden-query-parameters' },
  }

  const key = mapping[type]?.[location]

  if (!key) {
    return
  }

  // Preserve other categories when initializing the state for this parameter.
  if (!operation['x-scalar-disable-parameters'][key]) {
    operation['x-scalar-disable-parameters'][key] = {}
  }

  // Update (or create) the entry for the specific example and key, preserving any existing settings
  operation['x-scalar-disable-parameters'][key][meta.exampleKey] = {
    ...(operation['x-scalar-disable-parameters'][key][meta.exampleKey] ?? {}),
    [meta.name]: payload.isDisabled ?? false,
  }
}

/**
 * Removes a parameter from the operation OR path
 *
 * Example:
 * ```ts
 * deleteOperationParameter({
 *   document,
 *   originalParameter,
 *   meta: { method: 'get', path: '/users', exampleKey: 'default' },
 * })
 * ```
 */
export const deleteOperationParameter = (
  document: WorkspaceDocument | null,
  { meta, originalParameter }: OperationEvents['operation:delete:parameter'],
) => {
  if (!isOpenApiDocument(document)) {
    return
  }
  const operation = getResolvedRef(getPathItemOperation(document.paths?.[meta.path], meta.method))

  // Lets check if its on the operation first as its more likely
  const operationIndex = operation?.parameters?.findIndex((it) => getResolvedRef(it) === originalParameter) ?? -1

  // We cannot call splice on a proxy object, so we unwrap the array and filter it
  if (operation && operationIndex >= 0) {
    operation.parameters = unpackProxyObject(
      operation.parameters?.filter((_, i) => i !== operationIndex),
      { depth: 1 },
    )
    return
  }

  // If it wasn't on the operation it might be on the path (wrapper siblings or $ref-value)
  for (const path of getPathItemsForParameterMutation(document.paths?.[meta.path])) {
    const pathIndex =
      path.parameters?.findIndex(
        (parameter: ReferenceType<ParameterObject>) => getResolvedRef(parameter) === originalParameter,
      ) ?? -1

    if (pathIndex >= 0) {
      path.parameters = unpackProxyObject(
        path.parameters?.filter((_, i) => i !== pathIndex),
        { depth: 1 },
      )
      return
    }
  }
}

/**
 * Deletes all parameters of a given `type` from the operation.
 * Safely no-ops if the document or operation does not exist.
 *
 * Example:
 * ```ts
 * deleteAllOperationParameters({
 *   document,
 *   type: 'cookie',
 *   meta: { method: 'get', path: '/users' },
 * })
 * ```
 */
export const deleteAllOperationParameters = (
  document: WorkspaceDocument | null,
  { meta, type }: OperationEvents['operation:delete-all:parameters'],
) => {
  if (!isOpenApiDocument(document)) {
    return
  }

  const operation = getResolvedRef(getPathItemOperation(document.paths?.[meta.path], meta.method))
  if (!operation) {
    return
  }

  // Filter out parameters of the specified type
  operation.parameters =
    operation.parameters?.filter(
      (it) => getResolvedRef(it)?.in !== type && !(type === 'query' && getResolvedRef(it)?.in === 'querystring'),
    ) ?? []
}
