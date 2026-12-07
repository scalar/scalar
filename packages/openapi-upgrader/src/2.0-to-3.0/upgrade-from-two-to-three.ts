import { decodeUriFragment } from '@scalar/helpers/json/decode-uri-fragment'
import { escapeJsonPointer } from '@scalar/helpers/json/escape-json-pointer'
import { parseDecodedJsonPointer } from '@scalar/helpers/json/parse-decoded-json-pointer'
import { getOwnEntry } from '@scalar/helpers/object/get-own-entry'
import { isObject, isObjectLike } from '@scalar/helpers/object/is-object'
import { isObjectEqual } from '@scalar/helpers/object/is-object-equal'
import type { OpenAPIV2, OpenAPIV3 } from '@scalar/openapi-types'
import type { UnknownObject } from '@scalar/types/utils'

import { isInsideDataValue, isInsideExtension } from '@/helpers/is-inside-data-value'
import { traverse } from '@/helpers/traverse'

import { migrateDiscriminatorMappings } from './migrate-discriminator-mappings'

type XExampleExtensions = {
  xExample: unknown
  xExamples: unknown
}

const DEFAULT_MEDIA_TYPE = 'application/json'

/** Extracts and removes x-example and x-examples extensions from an object */
function extractXExampleExtensions(obj: Record<string, unknown>): XExampleExtensions {
  const xExample = obj['x-example']
  const xExamples = obj['x-examples']

  delete obj['x-example']
  delete obj['x-examples']

  return { xExample, xExamples }
}

/** Checks if a value is a non-null, non-array object with at least one entry */
function isNonEmptyObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) && Object.keys(value).length > 0
}

/**
 * Checks if a value looks like a collection of named examples (all values are objects).
 * This helps distinguish between:
 * - A single example: { message: 'OK', type: 'success' } - values are primitives
 * - Named examples: { 'my-example': { message: 'OK' } } - values are objects
 */
function isNamedExamplesCollection(value: unknown): value is Record<string, Record<string, unknown>> {
  return (
    isNonEmptyObject(value) &&
    Object.values(value).every((v) => typeof v === 'object' && v !== null && !Array.isArray(v))
  )
}

/** Checks if a schema is empty (no meaningful properties defined) */
function isEmptySchema(schema: unknown): boolean {
  if (!isObjectLike(schema)) {
    return true
  }

  const s = schema
  const substantiveValidationKeywords = [
    'enum',
    'const',
    'not',
    'format',
    'multipleOf',
    'maximum',
    'exclusiveMaximum',
    'minimum',
    'exclusiveMinimum',
    'maxLength',
    'minLength',
    'pattern',
    'maxItems',
    'minItems',
    'uniqueItems',
    'maxProperties',
    'minProperties',
    'required',
  ]

  // Has substantive schema keywords — not empty
  if (
    s.allOf ||
    s.oneOf ||
    s.anyOf ||
    s.items ||
    s.$ref ||
    'additionalProperties' in s ||
    substantiveValidationKeywords.some((key) => key in s)
  ) {
    return false
  }

  // Has properties with at least one defined property — not empty
  if (typeof s.properties === 'object' && s.properties !== null && Object.keys(s.properties).length > 0) {
    return false
  }

  return true
}

/**
 * Removes content entries that only have an empty schema (no example/examples)
 * when other entries with actual examples exist. This prevents the UI from
 * selecting a meaningless produces-based entry over one with a real example.
 */
function removeEmptySchemaOnlyContentEntries(content: Record<string, unknown>): void {
  const keys = Object.keys(content)
  const hasEntryWithExample = keys.some((key) => {
    const entry = content[key]
    return isObjectLike(entry) && (entry.example !== undefined || entry.examples !== undefined)
  })

  if (!hasEntryWithExample) {
    return
  }

  for (const key of keys) {
    const entry = content[key]
    if (!isObjectLike(entry)) {
      continue
    }

    const hasExample = entry.example !== undefined || entry.examples !== undefined
    const hasOnlySchema = entry.schema !== undefined && !hasExample && Object.keys(entry).length === 1

    if (hasOnlySchema && isEmptySchema(entry.schema)) {
      delete content[key]
    }
  }
}

/** The allowed properties for an OpenAPI 3.x ExampleObject */
const EXAMPLE_OBJECT_PROPERTIES = new Set(['summary', 'description', 'value', 'externalValue'])

/**
 * Checks if a value is a valid OpenAPI 3.x ExampleObject.
 *
 * An ExampleObject must have a `value` (or `externalValue`) property and can only contain
 * properties from the allowed set: `summary`, `description`, `value`, `externalValue`.
 *
 * This prevents false positives when user's example data happens to have a `value` property
 * (e.g., `{ value: "some data", count: 5 }` should NOT be treated as an ExampleObject).
 */
function isExampleObject(value: unknown): value is OpenAPIV3.ExampleObject {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const obj = value
  const hasValueOrExternalValue = 'value' in obj || 'externalValue' in obj
  const onlyHasAllowedProperties = Object.keys(obj).every((key) => EXAMPLE_OBJECT_PROPERTIES.has(key))

  return hasValueOrExternalValue && onlyHasAllowedProperties
}

/** Wraps a value as an ExampleObject, preserving existing structure if valid */
function wrapAsExampleObject(value: unknown): OpenAPIV3.ExampleObject {
  if (isExampleObject(value)) {
    return value
  }
  return { value }
}

/**
 * True if the key looks like a MIME media type (e.g. application/json, text/plain).
 * Used to distinguish media-type example keys from named example keys when migrating
 * Swagger 2.0 examples to OpenAPI 3.0 content. The type must be a registered top-level
 * type (or `*`) and the subtype a single token, so named keys that contain a slash
 * ("Error 404/Not Found", "Coupons/Promos") stay named examples. Matching is
 * case-sensitive for undeclared keys so "Image/Before" stays a name. Explicit
 * consumes/produces entries take precedence, including mixed-case or private types.
 */
const MEDIA_TYPE_KEY_PATTERN =
  /^(\*|application|audio|example|font|haptics|image|message|model|multipart|text|video)\/[a-zA-Z0-9*+.-]+$/

const isMediaTypeKey = (key: string, declaredMediaTypes: readonly string[]): boolean => {
  return declaredMediaTypes.includes(key) || MEDIA_TYPE_KEY_PATTERN.test(key)
}

/** Transforms x-example entries to OpenAPI 3.x examples format */
function transformXExampleToExamples(xExample: Record<string, unknown>): Record<string, OpenAPIV3.ExampleObject> {
  return Object.entries(xExample).reduce<Record<string, OpenAPIV3.ExampleObject>>((acc, [key, value]) => {
    acc[key] = { value }
    return acc
  }, {})
}

/** Update the flow names to OpenAPI 3.1.0 format */
const upgradeFlow = (flow: string): 'implicit' | 'password' | 'clientCredentials' | 'authorizationCode' => {
  switch (flow) {
    case 'application':
      return 'clientCredentials'
    case 'accessCode':
      return 'authorizationCode'
    case 'implicit':
      return 'implicit'
    case 'password':
      return 'password'
    default:
      return flow as never
  }
}

/**
 * Upgrade Swagger 2.0 to OpenAPI 3.0
 *
 * https://swagger.io/blog/news/whats-new-in-openapi-3-0/
 */
export function upgradeFromTwoToThree(originalSpecification: UnknownObject) {
  let document = originalSpecification

  // Version
  if (
    document !== null &&
    typeof document === 'object' &&
    typeof document.swagger === 'string' &&
    document.swagger?.startsWith('2.0')
  ) {
    document.openapi = '3.0.4'
    delete document.swagger
  } else {
    // Skip if it's something else than 3.0.x
    return document
  }

  // Servers
  if (document.host) {
    const schemes = Array.isArray(document.schemes) && document.schemes?.length ? document.schemes : ['http']

    document.servers = schemes.map((scheme: string[]) => ({
      url: `${scheme}://${document.host}${document.basePath ?? ''}`,
    }))

    delete document.basePath
    delete document.schemes
    delete document.host
  } else if (document.basePath) {
    document.servers = [{ url: document.basePath }]
    delete document.basePath
  }

  // Schemas
  if (document.definitions) {
    for (const schema of Object.values(document.definitions)) {
      migrateSchema(schema)
    }
    migrateDiscriminatorMappings(document.definitions)

    document.components = Object.assign({}, document.components, {
      schemas: document.definitions,
    })

    delete document.definitions

    // Rewrite $refs to definitions
    document = traverse(document, (schema) => {
      // Rewrite $refs to components
      if (typeof schema.$ref === 'string' && schema.$ref.startsWith('#/definitions/')) {
        schema.$ref = schema.$ref.replace(/^#\/definitions\//, '#/components/schemas/')
      }

      return schema
    })
  }

  // Transform file type to string with binary format
  document = traverse(document, (schema, path) => {
    if (schema.type === 'file' && !isInsideDataValue(path, '2.0')) {
      schema.type = 'string'
      schema.format = 'binary'
    }

    return schema
  })

  const globalConsumes = (document.consumes as string[] | undefined) ?? [DEFAULT_MEDIA_TYPE]
  const globalProduces = Array.isArray(document.produces) ? document.produces : [DEFAULT_MEDIA_TYPE]
  // Keep the source fields and examples for operation-specific media types and combined forms.
  const sharedBodyParameters = new Map<string, OpenAPIV2.ParameterObject>()

  if (Object.hasOwn(document, 'parameters')) {
    const sourceParameters = isObjectLike(document.parameters) ? document.parameters : {}
    const sharedBodyNames = new Map<string, string>()
    for (const name of Object.keys(sourceParameters)) {
      const targetName = resolveSharedBodyName(name, sourceParameters)
      if (targetName !== undefined) {
        sharedBodyNames.set(name, targetName)
      }
    }

    // Update references before transforming their targets, but leave literal payload data untouched.
    document = traverse(document, (schema, path) => {
      if (
        !isInsideDataValue(path, '2.0') &&
        typeof schema.$ref === 'string' &&
        schema.$ref.startsWith('#/parameters/')
      ) {
        const schemaName = parseLocalReference(schema.$ref)[1]

        if (schemaName === undefined) {
          return schema
        }

        if (sharedBodyNames.has(schemaName)) {
          schema.$ref = schema.$ref.replace(/^#\/parameters\//, '#/components/requestBodies/')
        } else {
          schema.$ref = schema.$ref.replace(/^#\/parameters\//, '#/components/parameters/')
        }
      }

      return schema
    })

    document.components ??= {}

    const params: Record<string, OpenAPIV3.ParameterObject | OpenAPIV3.ReferenceObject> = {}
    const bodyParams: Record<string, OpenAPIV3.RequestBodyObject | OpenAPIV3.ReferenceObject> = {}
    const parameters = isObjectLike(document.parameters) ? document.parameters : {}
    for (const [name, targetName] of sharedBodyNames) {
      sharedBodyParameters.set(name, structuredClone(parameters[targetName]) as OpenAPIV2.ParameterObject)
    }
    for (const [name, param] of Object.entries(parameters)) {
      if (param && typeof param === 'object') {
        // Handle reference objects
        if ('$ref' in param) {
          const convertedParam = transformParameterObject(param as OpenAPIV2.ReferenceObject)
          if (sharedBodyParameters.has(name)) {
            bodyParams[name] = param as OpenAPIV3.ReferenceObject
          } else {
            params[name] = convertedParam
          }
        } else if ('in' in param) {
          if (param.in === 'body') {
            bodyParams[name] = migrateBodyParameter(param as OpenAPIV2.ParameterObject, globalConsumes)
          } else if (param.in === 'formData') {
            bodyParams[name] = migrateFormDataParameter(
              [param as OpenAPIV2.ParameterObject],
              document.consumes as string[] | undefined,
            )
          } else {
            const convertedParam = transformParameterObject(param as OpenAPIV2.ParameterObject)
            params[name] = convertedParam
          }
        }
      }
    }

    if (Object.keys(params).length > 0) {
      ;(document.components as UnknownObject).parameters = params
    }

    if (Object.keys(bodyParams).length > 0) {
      ;(document.components as UnknownObject).requestBodies = bodyParams
    }

    delete document.parameters
  }

  // Relocation creates a new paths tree. Keep authored references for alias resolution.
  const sourcePaths = document.paths
  let sharedResponses: UnknownObject | undefined
  const migratedResponses: Record<string, OpenAPIV3.ResponseObject | OpenAPIV3.ReferenceObject> = {}

  // Handle global responses defined in #/responses
  if (Object.hasOwn(document, 'responses') && typeof document.responses === 'object' && document.responses !== null) {
    // Update all $refs from #/responses/ to #/components/responses/
    document = traverse(document, (schema, path) => {
      if (typeof schema.$ref === 'string' && !isInsideDataValue(path, '2.0') && !isInsideExtension(path, '2.0')) {
        if (schema.$ref.startsWith('#/responses/')) {
          schema.$ref = schema.$ref.replace(/^#\/responses\//, '#/components/responses/')
        } else {
          const [section, ...segments] = parseLocalReference(schema.$ref)
          if (section === 'responses' && segments.length) {
            schema.$ref = sharedResponseReference('components/responses', segments)
          }
        }
      }
      return schema
    })

    document.components ??= {}

    sharedResponses = document.responses as UnknownObject

    for (const [name, response] of Object.entries(sharedResponses)) {
      if (isObjectLike(response)) {
        // Handle reference objects
        if ('$ref' in response) {
          migratedResponses[name] = response as OpenAPIV3.ReferenceObject
        } else {
          // Transform the response object
          // Convert a copy so each operation can still use the original schema and examples.
          const responseObj = transformResponseObject(structuredClone(response), globalProduces)

          migratedResponses[name] = responseObj as OpenAPIV3.ResponseObject
        }
      }
    }

    if (Object.keys(migratedResponses).length > 0) {
      ;(document.components as UnknownObject).responses = migratedResponses
    }

    delete document.responses
  }

  const sharedResponseResolver = createSharedResponseResolver({
    responses: sharedResponses,
    paths: sourcePaths,
    globalProduces,
    section: 'components/responses',
  })

  // Paths
  if (typeof document.paths === 'object') {
    for (const path in document.paths) {
      if (Object.hasOwn(document.paths, path)) {
        const pathItem = isObjectLike(document.paths) && path in document.paths ? document.paths[path] : undefined

        if (!isObjectLike(pathItem)) {
          continue
        }

        // Path parameters apply to every operation, regardless of their position in the document.
        const pathParameters = (Array.isArray(pathItem.parameters) ? structuredClone(pathItem.parameters) : []).map(
          (original: SwaggerParameter) => ({
            original,
            resolved: resolveBodyParameter(original, sharedBodyParameters),
          }),
        )
        const inheritedBodyParameters = pathParameters.filter(({ resolved }) => isRequestBodyParameter(resolved))

        if (Array.isArray(pathItem.parameters)) {
          const parameters = pathParameters
            .filter(({ resolved }) => !isRequestBodyParameter(resolved))
            .map(({ original }) => transformParameterObject(original))
          if (parameters.length === 0) {
            delete pathItem.parameters
          } else {
            pathItem.parameters = parameters
          }
        }

        for (const methodOrParameters in pathItem) {
          if (methodOrParameters !== 'parameters' && Object.hasOwn(pathItem, methodOrParameters)) {
            if (!isObjectLike(pathItem[methodOrParameters]) || methodOrParameters.startsWith('x-')) {
              continue
            }

            const operationItem = (pathItem as any)[methodOrParameters]

            const operationParameters: SwaggerParameter[] = Array.isArray(operationItem.parameters)
              ? operationItem.parameters
              : []
            const operationBodies = operationParameters
              .map((parameter) => resolveBodyParameter(parameter, sharedBodyParameters))
              .filter(isRequestBodyParameter)
            const inheritedParameters = inheritedBodyParameters
              .filter(
                ({ resolved: inherited }) =>
                  !operationBodies.some(
                    (override) =>
                      // A body replaces the entire payload; form fields still combine by name.
                      override.in === 'body' || inherited.in === 'body' || inherited.name === override.name,
                  ),
              )
              .map(({ original }) => original)

            if (operationParameters.length || inheritedParameters.length) {
              const migrationResult = migrateParameters(
                [...structuredClone(inheritedParameters), ...operationParameters],
                (operationItem.consumes as string[] | undefined) ?? globalConsumes,
                sharedBodyParameters,
                globalConsumes,
              )

              operationItem.parameters = migrationResult.parameters

              if (migrationResult.requestBody) {
                operationItem.requestBody = migrationResult.requestBody
              }
            }

            delete operationItem.consumes

            // Responses
            if (operationItem.responses) {
              const produces = Array.isArray(operationItem.produces) ? operationItem.produces : globalProduces
              const sourceOperation = own(own(sourcePaths, path), methodOrParameters)
              const sourceResponses = own(sourceOperation, 'responses')
              for (const status in operationItem.responses) {
                if (Object.hasOwn(operationItem.responses, status) && !status.startsWith('x-')) {
                  const response = operationItem.responses[status]
                  const shared = sharedResponseResolver?.resolve(own(sourceResponses, status), produces)
                  operationItem.responses[status] = transformResponseObject(shared?.reference ?? response, produces)
                }
              }
            }

            delete operationItem.produces

            // Delete empty parameters
            if (operationItem.parameters?.length === 0) {
              delete operationItem.parameters
            }
          }
        }
      }
    }
  }

  for (const [name, variant] of sharedResponseResolver?.variants ?? []) {
    migratedResponses[name] = transformResponseObject(structuredClone(variant.response), [
      ...variant.produces,
    ]) as OpenAPIV3.ResponseObject
  }

  // Upgrade securityDefinitions
  if (document.securityDefinitions) {
    if (typeof document.components !== 'object' || document.components === null) {
      document.components = {}
    }

    if (document.components && typeof document.components === 'object') {
      Object.assign(document.components, { securitySchemes: {} })
    }

    for (const [key, securityScheme] of Object.entries(document.securityDefinitions)) {
      if (typeof securityScheme === 'object') {
        const metadata = Object.fromEntries(
          Object.entries(securityScheme).filter(([key]) => key === 'description' || key.startsWith('x-')),
        )

        if ('type' in securityScheme && securityScheme.type === 'oauth2') {
          const { flow, authorizationUrl, tokenUrl, scopes } = securityScheme as {
            type: 'oauth2'
            flow?: string
            authorizationUrl?: string
            tokenUrl?: string
            scopes?: Record<string, string>
          }

          // Convert flow values to OpenAPI 3.1.0 format

          if (
            document.components &&
            typeof document.components === 'object' &&
            'securitySchemes' in document.components &&
            document.components.securitySchemes
          ) {
            Object.assign(document.components.securitySchemes, {
              [key]: {
                ...metadata,
                type: 'oauth2',
                flows: {
                  [upgradeFlow(flow || 'implicit')]: Object.assign(
                    {},
                    authorizationUrl && { authorizationUrl },
                    tokenUrl && { tokenUrl },
                    scopes && { scopes },
                  ),
                },
              },
            })
          }
        } else if ('type' in securityScheme && securityScheme.type === 'basic') {
          if (
            document.components &&
            typeof document.components === 'object' &&
            'securitySchemes' in document.components &&
            document.components.securitySchemes
          ) {
            Object.assign(document.components.securitySchemes, {
              [key]: {
                ...metadata,
                type: 'http',
                scheme: 'basic',
              },
            })
          }
        } else {
          if (
            document.components &&
            typeof document.components === 'object' &&
            'securitySchemes' in document.components &&
            document.components.securitySchemes
          ) {
            Object.assign(document.components.securitySchemes, {
              [key]: securityScheme,
            })
          }
        }
      }
    }

    delete document.securityDefinitions
  }

  delete document.consumes
  delete document.produces

  return document as OpenAPIV3.Document
}

/**
 * Converts Swagger discriminator and nullability fields to their OpenAPI 3.0 forms.
 * Visit only OpenAPI 2.0 subschema keywords so example/default values and custom extensions remain user data.
 * Set recursive to false when the caller already owns schema traversal.
 */
export const migrateSchema = (schema: unknown, recursive = true): void => {
  if (!isObjectLike(schema)) {
    return
  }

  if (typeof schema.discriminator === 'string') {
    const propertyName = schema.discriminator
    schema.discriminator = { propertyName }
    // OpenAPI 2.0 requires the discriminating property, including an empty property name.
    if (schema.required === undefined) {
      schema.required = [propertyName]
    } else if (Array.isArray(schema.required) && !schema.required.includes(propertyName)) {
      schema.required.push(propertyName)
    }
  }

  if (typeof schema['x-nullable'] === 'boolean') {
    // False is already the default in OpenAPI 3.0 and needs no keyword in later versions.
    if (schema['x-nullable']) {
      schema.nullable = true
    }
    delete schema['x-nullable']
  }

  if (!recursive) {
    return
  }

  if (isObjectLike(schema.properties)) {
    for (const property of Object.values(schema.properties)) {
      migrateSchema(property)
    }
  }

  migrateSchema(schema.items)
  migrateSchema(schema.additionalProperties)

  if (Array.isArray(schema.allOf)) {
    for (const member of schema.allOf) {
      migrateSchema(member)
    }
  }
}

/** Schema-valued fields moved from a 2.0 non-body parameter or header into its schema. */
export const parameterSchemaFields = [
  'type',
  'format',
  'default',
  'items',
  'maximum',
  'exclusiveMaximum',
  'minimum',
  'exclusiveMinimum',
  'maxLength',
  'minLength',
  'pattern',
  'maxItems',
  'minItems',
  'uniqueItems',
  'enum',
  'multipleOf',
  'x-nullable',
] as const

/** Copy nested Items Objects so removing collectionFormat preserves data shared through YAML aliases. */
const copyItemsWithoutCollectionFormat = (value: unknown, visited = new WeakSet<object>()): unknown => {
  if (!isObject(value)) {
    return value
  }

  if (visited.has(value)) {
    throw new Error('Cannot upgrade OpenAPI 2.0 items with a cyclic reference.')
  }
  visited.add(value)

  const { collectionFormat: _collectionFormat, ...items } = value
  if (Object.hasOwn(items, 'items')) {
    items.items = copyItemsWithoutCollectionFormat(items.items, visited)
  }
  return items
}

function transformItemsObject<T extends Record<PropertyKey, unknown>>(obj: T): OpenAPIV3.SchemaObject {
  const schema = parameterSchemaFields.reduce<OpenAPIV3.SchemaObject>((acc, property) => {
    if (Object.hasOwn(obj, property)) {
      acc[property] = property === 'items' ? copyItemsWithoutCollectionFormat(obj[property]) : obj[property]
      delete obj[property]
    }

    return acc
  }, {})

  migrateSchema(schema)
  return schema
}

function getParameterLocation(location: OpenAPIV2.ParameterLocation): OpenAPIV3.ParameterLocation {
  if (location === 'formData') {
    throw new Error('Encountered a formData parameter which should have been filtered out by the caller')
  }
  if (location === 'body') {
    throw new Error('Encountered a body parameter which should have been filtered out by the caller')
  }
  return location
}

/** Convert a 2.0 non-body parameter in place, moving validation fields into its schema. */
export function transformParameterObject(
  parameter: OpenAPIV2.ParameterObject | OpenAPIV2.ReferenceObject,
): OpenAPIV3.ParameterObject | OpenAPIV3.ReferenceObject {
  if (Object.hasOwn(parameter, '$ref') && typeof parameter.$ref === 'string') {
    return {
      $ref: parameter.$ref,
    }
  }

  // it is important to call getParameterSerializationStyle first because transformItemsObject modifies properties on which getParameterSerializationStyle rely on
  const serializationStyle = getParameterSerializationStyle(parameter)
  const schema = transformItemsObject(parameter)

  const { xExample, xExamples } = extractXExampleExtensions(parameter)

  // Input:
  // x-example:
  //   application/json:
  //     message: OK
  //     type: success
  //   text/plain: 'OK'

  // Output:
  // examples:
  //   application/json:
  //     value:
  //       message: OK
  //       type: success
  //   text/plain:
  //     value: 'OK'

  // We need to transform the x-example to an examples object and add "value" to the structure
  if (isNonEmptyObject(xExample)) {
    parameter.examples = transformXExampleToExamples(xExample)
  } else if (isNonEmptyObject(xExamples)) {
    parameter.examples = Object.entries(xExamples).reduce<Record<string, OpenAPIV3.ExampleObject>>(
      (acc, [key, exampleValue]) => {
        acc[key] = wrapAsExampleObject(exampleValue)
        return acc
      },
      {},
    )
  }

  delete parameter.collectionFormat
  delete parameter.default

  if (!parameter.in) {
    throw new Error('Parameter object must have an "in" property')
  }

  return {
    schema,
    ...serializationStyle,
    ...parameter,
    in: getParameterLocation(parameter.in),
  }
}

/**
 * Transform OpenAPI 2.0 response header to OpenAPI 3.0 format.
 * Response headers do not have "in", "name", "style", or "explode" properties.
 */
export function transformResponseHeader(
  header: OpenAPIV2.HeaderObject | OpenAPIV2.ReferenceObject,
): OpenAPIV3.HeaderObject | OpenAPIV3.ReferenceObject {
  if (Object.hasOwn(header, '$ref') && typeof header.$ref === 'string') {
    return {
      $ref: header.$ref,
    }
  }

  const schema = transformItemsObject(header)
  const { xExample, xExamples } = extractXExampleExtensions(header)
  // OpenAPI 3.x headers always use the `simple` style, so there is no field to carry this over to.
  delete header.collectionFormat
  const examples = isNonEmptyObject(xExamples)
    ? Object.fromEntries(Object.entries(xExamples).map(([name, value]) => [name, wrapAsExampleObject(value)]))
    : undefined

  return {
    ...header,
    schema,
    ...(examples ? { examples } : {}),
    ...(!examples && xExample !== undefined ? { example: xExample } : {}),
  }
}

type CollectionFormat = 'csv' | 'ssv' | 'tsv' | 'pipes' | 'multi'

type ParameterSerializationStyle = { style?: OpenAPIV3.ParameterStyle; explode?: boolean }

const querySerialization: Record<CollectionFormat, ParameterSerializationStyle> = {
  ssv: {
    style: 'spaceDelimited',
    explode: false,
  },
  pipes: {
    style: 'pipeDelimited',
    explode: false,
  },
  multi: {
    style: 'form',
    explode: true,
  },
  csv: {
    style: 'form',
    explode: false,
  },
  tsv: {},
}

const pathAndHeaderSerialization: Record<CollectionFormat, ParameterSerializationStyle> = {
  ssv: {},
  pipes: {},
  multi: {},
  csv: {
    style: 'simple',
    explode: false,
  },
  tsv: {},
}

const serializationStyles = {
  header: pathAndHeaderSerialization,
  query: querySerialization,
  path: pathAndHeaderSerialization,
} as const

function getParameterSerializationStyle(parameter: OpenAPIV2.ParameterObject): ParameterSerializationStyle {
  if (
    parameter.type !== 'array' ||
    !(parameter.in === 'query' || parameter.in === 'path' || parameter.in === 'header')
  ) {
    return {}
  }

  const collectionFormat = parameter.collectionFormat ?? 'csv'

  if (parameter.in in serializationStyles && collectionFormat in serializationStyles[parameter.in]) {
    return serializationStyles[parameter.in][collectionFormat as CollectionFormat]
  }

  return {}
}

/**
 * Translate the Swagger 2.0 `collectionFormat` of a formData array parameter into an OpenAPI 3.0
 * encoding entry. Form bodies serialize arrays with the same styles as query parameters, so the
 * query serialization mapping is reused. Returns undefined when there is nothing to preserve, for
 * example a non-array parameter, one without a `collectionFormat`, or `tsv` which has no OpenAPI
 * 3.0 equivalent.
 */
function getFormDataEncoding(parameter: OpenAPIV2.ParameterObject): OpenAPIV3.EncodingObject | undefined {
  if (parameter.type !== 'array' || typeof parameter.collectionFormat !== 'string') {
    return undefined
  }

  const encoding: ParameterSerializationStyle | undefined =
    querySerialization[parameter.collectionFormat as CollectionFormat]

  if (!encoding || Object.keys(encoding).length === 0) {
    return undefined
  }

  return encoding
}

type ParameterMigrationResult = {
  parameters: (OpenAPIV3.ParameterObject | OpenAPIV3.ReferenceObject)[]
  requestBody?: OpenAPIV3.RequestBodyObject | OpenAPIV3.ReferenceObject
}

/** Convert a 2.0 body parameter in place using the owning operation's effective request media types. */
export function migrateBodyParameter(
  bodyParameter: OpenAPIV2.ParameterObject,
  consumes: string[],
): OpenAPIV3.RequestBodyObject {
  // Extract x-example and x-examples before deleting other properties
  // @see https://redocly.com/docs-legacy/api-reference-docs/specification-extensions/x-examples
  const { xExample, xExamples } = extractXExampleExtensions(bodyParameter)

  delete bodyParameter.name
  delete bodyParameter.in

  const { schema, ...requestBody } = bodyParameter
  migrateSchema(schema)

  const requestBodyObject: OpenAPIV3.RequestBodyObject = {
    content: {},
    ...requestBody,
  }

  if (requestBodyObject.content) {
    for (const type of consumes) {
      requestBodyObject.content[type] = {
        schema: schema,
      }

      // Handle x-examples (plural) first - Redocly extension for Swagger 2.0
      // Transforms to OpenAPI 3.x `examples` field (named examples with summary/value).
      // When both x-example and x-examples exist, we prefer x-examples so each media type
      // has only one of `example` or `examples` (OpenAPI 3 does not use both on the same type).
      if (isNonEmptyObject(xExamples) && type in xExamples) {
        const examples = xExamples[type]

        // Check if examples is already in proper OpenAPI 3.x format (object with entries that are valid ExampleObjects)
        const isExamplesCollection =
          isNonEmptyObject(examples) && Object.values(examples).every((example) => isExampleObject(example))

        if (isExamplesCollection) {
          requestBodyObject.content[type].examples = examples as Record<string, OpenAPIV3.ExampleObject>
        }
        // Named examples without value wrappers - wrap each individually
        else if (isNamedExamplesCollection(examples)) {
          requestBodyObject.content[type].examples = Object.entries(examples).reduce<
            Record<string, OpenAPIV3.ExampleObject>
          >((acc, [key, exampleValue]) => {
            acc[key] = wrapAsExampleObject(exampleValue)
            return acc
          }, {})
        }
        // Single example value - wrap as default
        else {
          requestBodyObject.content[type].examples = {
            default: wrapAsExampleObject(examples),
          }
        }
      }
      // Fallback: x-examples keyed by example name instead of media type
      // e.g. x-examples: { Request: { email: "test@example.com" } }
      // Decided per key, so a key that belongs to another media type never drops the named ones
      else if (isNonEmptyObject(xExamples)) {
        const namedExamples = Object.entries(xExamples).filter(([key]) => !isMediaTypeKey(key, consumes))

        if (namedExamples.length) {
          requestBodyObject.content[type].examples = namedExamples.reduce<Record<string, OpenAPIV3.ExampleObject>>(
            (acc, [key, exampleValue]) => {
              acc[key] = wrapAsExampleObject(exampleValue)
              return acc
            },
            {},
          )
        }
      }

      // Handle x-example (singular) only when we did not set examples for this type
      // (avoids having both example and examples on the same media type)
      if (!requestBodyObject.content[type].examples && isNonEmptyObject(xExample) && type in xExample) {
        requestBodyObject.content[type].example = xExample[type]
      }
    }
  }

  return requestBodyObject
}

/** Combine 2.0 form parameters without modifying them, using the effective request media types. */
export function migrateFormDataParameter(
  parameters: OpenAPIV2.ParameterObject[],
  consumes: string[] | undefined = ['multipart/form-data'],
): OpenAPIV3.RequestBodyObject {
  const requestBodyObject: OpenAPIV3.RequestBodyObject = {
    content: {},
  }

  // Ensure consumes contains a form data content type
  const filtered = consumes.filter(
    (type) => type === 'multipart/form-data' || type === 'application/x-www-form-urlencoded',
  )
  const contentTypes = filtered.length > 0 ? filtered : ['multipart/form-data']

  if (requestBodyObject.content) {
    for (const contentType of contentTypes) {
      requestBodyObject.content[contentType] = {
        schema: {
          type: 'object',
          properties: {},
          required: [], // Initialize required array
        },
      }

      const formContent = requestBodyObject.content?.[contentType]
      if (formContent?.schema && typeof formContent.schema === 'object' && 'properties' in formContent.schema) {
        for (const param of parameters) {
          if (param.name && formContent.schema.properties) {
            const remainingProperties = structuredClone(param)
            const schema = transformItemsObject(remainingProperties)

            formContent.schema.properties[param.name] = {
              ...schema,
              // Keep field extensions after consuming recognized schema keywords such as x-nullable.
              ...Object.fromEntries(Object.entries(remainingProperties).filter(([key]) => key.startsWith('x-'))),
              // Only carry the description over when it exists, so a parameter without one does not
              // end up with an explicit `description: undefined` on its schema.
              ...(param.description !== undefined ? { description: param.description } : {}),
            }

            // Preserve the array serialization hint (Swagger 2.0 `collectionFormat`) as an
            // OpenAPI 3.0 encoding entry on the media type, so it is not silently dropped.
            const encoding = getFormDataEncoding(param)
            if (encoding) {
              formContent.encoding ??= {}
              formContent.encoding[param.name] = encoding
            }

            // Add to required array if param is required
            if (param.required && Array.isArray(formContent.schema.required)) {
              formContent.schema.required.push(param.name)
            }
          }
        }
      }
    }
  }

  return requestBodyObject
}

type SwaggerParameter = OpenAPIV2.ParameterObject | OpenAPIV2.ReferenceObject

/** Resolve a resource path against the document's retrieval location. */
export type ResolveReferencePath = (base: string, path: string) => string

type ReferenceOrigin = {
  uri: string
  resolvePath: ResolveReferencePath
}

/** Parse a JSON Pointer after checking that the reference targets this document. */
const parseLocalReference = (reference: string, origin?: ReferenceOrigin): string[] => {
  const separator = reference.indexOf('#')
  if (separator === -1) {
    return []
  }

  if (separator > 0) {
    if (!origin) {
      return []
    }
    try {
      if (origin.resolvePath(origin.uri, reference.slice(0, separator)) !== origin.uri) {
        return []
      }
    } catch {
      // Leave unresolvable references for the caller to diagnose.
      return []
    }
  }

  return parseDecodedJsonPointer(decodeUriFragment(reference.slice(separator + 1))) ?? []
}

/** Follow local aliases without looping on cyclic or unresolved parameter references. */
const resolveSharedBodyName = (name: string, parameters: UnknownObject): string | undefined => {
  const seen = new Set<string>()
  let currentName = name
  while (!seen.has(currentName) && Object.hasOwn(parameters, currentName)) {
    seen.add(currentName)
    const parameter = parameters[currentName]
    if (!isObjectLike(parameter)) {
      return undefined
    }
    if (typeof parameter.$ref !== 'string') {
      return parameter.in === 'body' || parameter.in === 'formData' ? currentName : undefined
    }
    if (!parameter.$ref.startsWith('#/parameters/')) {
      return undefined
    }
    const segments = parseLocalReference(parameter.$ref)
    if (segments.length !== 2 || segments[1] === undefined) {
      return undefined
    }
    currentName = segments[1]
  }
  return undefined
}

/** Resolve only the shared parameters that were migrated to request body components. */
const resolveBodyParameter = (
  parameter: SwaggerParameter,
  sharedBodyParameters: ReadonlyMap<string, OpenAPIV2.ParameterObject>,
): SwaggerParameter => {
  if ('$ref' in parameter && parameter.$ref.startsWith('#/components/requestBodies/')) {
    const segments = parseLocalReference(parameter.$ref)
    const name = segments[2]
    return (segments.length === 3 && name !== undefined ? sharedBodyParameters.get(name) : undefined) ?? parameter
  }
  return parameter
}

const own = (value: unknown, name: string): unknown => (isObjectLike(value) ? getOwnEntry(value, name) : undefined)

type SharedResponseSection = 'responses' | 'components/responses'

/** Create a reference to a shared response or one of its descendants. */
export const sharedResponseReference = (section: SharedResponseSection, segments: readonly string[]): string =>
  `#/${section}/${segments.map((segment) => encodeURIComponent(escapeJsonPointer(segment))).join('/')}`

type SharedResponseContext = {
  responses: unknown
  paths: unknown
  globalProduces: readonly string[]
  /** The response section targeted by references returned to the caller. */
  section: SharedResponseSection
  referenceOrigin?: ReferenceOrigin
}

type SharedResponseTarget = {
  name: string
  response: UnknownObject
  passesThroughOverride: boolean
}

type SharedResponseResolver = {
  resolve: (
    response: unknown,
    produces: readonly string[],
  ) => { name: string; variantName?: string; reference?: OpenAPIV3.ReferenceObject } | undefined
  variants: ReadonlyMap<string, { response: UnknownObject; produces: readonly string[] }>
}

/** Resolve response aliases once per document, then apply each consuming operation's media types. */
export const createSharedResponseResolver = ({
  responses,
  paths,
  globalProduces,
  section,
  referenceOrigin,
}: SharedResponseContext): SharedResponseResolver | undefined => {
  if (!isObjectLike(responses)) {
    return undefined
  }

  const targets = new Map<string, SharedResponseTarget | null>()
  const variants = new Map<string, { response: UnknownObject; produces: readonly string[] }>()
  const variantNames = new Map<string, string>()
  let variantIndex = 0
  const resolveTarget = (reference: string): SharedResponseTarget | null => {
    const aliases = new Map<string, boolean>()
    let current = reference
    let target: SharedResponseTarget | null = null
    while (!aliases.has(current)) {
      const cached = targets.get(current)
      if (cached !== undefined) {
        target = cached
        break
      }

      const [root, name, method, field, status, ...rest] = parseLocalReference(current, referenceOrigin)
      if (root === 'responses' && name !== undefined && method === undefined) {
        const response = getOwnEntry(responses, name)
        if (isObjectLike(response) && typeof response.$ref !== 'string') {
          target = { name, response, passesThroughOverride: false }
        }
        targets.set(current, target)
        break
      }

      if (
        root !== 'paths' ||
        name === undefined ||
        method === undefined ||
        field !== 'responses' ||
        status === undefined ||
        status.startsWith('x-') ||
        rest.length > 0
      ) {
        targets.set(current, null)
        break
      }
      const operation = own(own(paths, name), method)
      const operationProduces = own(operation, 'produces')
      const response = own(own(operation, 'responses'), status)
      const next = own(response, '$ref')
      aliases.set(current, Array.isArray(operationProduces) && !isObjectEqual(operationProduces, globalProduces))
      if (typeof next !== 'string') {
        break
      }
      current = next
    }

    // Cache each suffix with only the overrides it crosses, including misses and cycles.
    for (const [alias, overridesProduces] of Array.from(aliases).reverse()) {
      if (target && overridesProduces && !target.passesThroughOverride) {
        target = { ...target, passesThroughOverride: true }
      }
      targets.set(alias, target)
    }
    return target
  }

  const resolve: SharedResponseResolver['resolve'] = (response, produces) => {
    const reference = own(response, '$ref')
    if (typeof reference !== 'string') {
      return undefined
    }
    const cached = targets.get(reference)
    const target = cached === undefined ? resolveTarget(reference) : cached
    if (!target) {
      return undefined
    }
    if (!isObjectEqual(produces, globalProduces)) {
      const key = JSON.stringify([target.name, produces])
      let name = variantNames.get(key)
      if (name === undefined) {
        const baseName = target.name.replace(/[^a-zA-Z0-9._-]/g, '_')
        do {
          variantIndex += 1
          name = `${baseName}-variant-${variantIndex}`
        } while (Object.hasOwn(responses, name))
        variantNames.set(key, name)
        variants.set(name, { response: target.response, produces })
      }
      return {
        name: target.name,
        variantName: name,
        reference: { $ref: sharedResponseReference('components/responses', [name]) },
      }
    }
    // An intermediate operation can point to a different variant than the consumer needs.
    const replacement = target.passesThroughOverride
      ? { $ref: sharedResponseReference(section, [target.name]) }
      : undefined
    return { name: target.name, reference: replacement }
  }
  return { resolve, variants }
}

const isRequestBodyParameter = (parameter: SwaggerParameter): parameter is OpenAPIV2.ParameterObject =>
  'in' in parameter && (parameter.in === 'body' || parameter.in === 'formData')

function migrateParameters(
  parameters: SwaggerParameter[],
  consumes: string[],
  sharedBodyParameters: ReadonlyMap<string, OpenAPIV2.ParameterObject>,
  globalConsumes: string[],
): ParameterMigrationResult {
  const resolvedParameters = parameters.map((parameter) => ({
    original: parameter,
    resolved: resolveBodyParameter(parameter, sharedBodyParameters),
  }))
  const requestBodyParameters = resolvedParameters.filter(
    (parameter): parameter is { original: SwaggerParameter; resolved: OpenAPIV2.ParameterObject } =>
      isRequestBodyParameter(parameter.resolved),
  )
  const result: ParameterMigrationResult = {
    parameters: resolvedParameters
      .filter(({ resolved }) => !isRequestBodyParameter(resolved))
      .map(({ original }) => transformParameterObject(original)),
  }

  // A component can be reused only when it represents the entire body with the same media types.
  const sharedParameter = requestBodyParameters.length === 1 ? requestBodyParameters[0]?.original : undefined
  if (
    sharedParameter &&
    '$ref' in sharedParameter &&
    new Set(consumes).size === new Set(globalConsumes).size &&
    consumes.every((type) => globalConsumes.includes(type))
  ) {
    result.requestBody = { $ref: sharedParameter.$ref }
    return result
  }

  const bodyParameter = requestBodyParameters.find(({ resolved }) => resolved.in === 'body')?.resolved
  if (bodyParameter) {
    result.requestBody = migrateBodyParameter(structuredClone(bodyParameter), consumes)
  }

  const formDataParameters = requestBodyParameters
    .filter(({ resolved }) => resolved.in === 'formData')
    .map(({ resolved }) => resolved)

  if (formDataParameters.length > 0) {
    const requestBodyObject = migrateFormDataParameter(formDataParameters, consumes)
    result.requestBody = {
      ...result.requestBody,
      content: {
        ...result.requestBody?.content,
        ...requestBodyObject.content,
      },
    }
  }

  return result
}

/** Convert a 2.0 response in place using the owning operation's effective response media types. */
export const transformResponseObject = (responseObj: UnknownObject, produces: string[]): UnknownObject => {
  if (typeof responseObj.$ref === 'string') {
    return responseObj
  }

  // Transform schema to content
  if (responseObj.schema) {
    migrateSchema(responseObj.schema)
    if (typeof responseObj.content !== 'object') {
      responseObj.content = {}
    }

    for (const type of produces) {
      ;(responseObj.content as Record<string, unknown>)[type] = {
        schema: responseObj.schema,
      }
    }

    delete responseObj.schema
  }

  // Transform examples from Swagger 2.0 to OpenAPI 3.0 format
  if (responseObj.examples && typeof responseObj.examples === 'object') {
    if (typeof responseObj.content !== 'object') {
      responseObj.content = {}
    }

    const defaultMediaType = produces[0] ?? DEFAULT_MEDIA_TYPE

    for (const [key, exampleValue] of Object.entries(responseObj.examples as Record<string, unknown>)) {
      // Media-type keys (e.g. application/json) go to content[key]; named example keys go to content[defaultMediaType].examples[key].
      if (isMediaTypeKey(key, produces)) {
        if (typeof (responseObj.content as Record<string, unknown>)[key] !== 'object') {
          ;(responseObj.content as Record<string, unknown>)[key] = {}
        }
        ;((responseObj.content as Record<string, unknown>)[key] as Record<string, unknown>).example = exampleValue
      } else {
        if (typeof (responseObj.content as Record<string, unknown>)[defaultMediaType] !== 'object') {
          ;(responseObj.content as Record<string, unknown>)[defaultMediaType] = {}
        }
        const mediaEntry = (responseObj.content as Record<string, unknown>)[defaultMediaType] as Record<string, unknown>
        if (typeof mediaEntry.examples !== 'object') {
          mediaEntry.examples = {}
        }
        ;(mediaEntry.examples as Record<string, OpenAPIV3.ExampleObject>)[key] = wrapAsExampleObject(exampleValue)
      }
    }

    delete responseObj.examples
  }

  // Clean up content entries that only have an empty schema when other entries have examples
  if (responseObj.content && typeof responseObj.content === 'object') {
    removeEmptySchemaOnlyContentEntries(responseObj.content as Record<string, unknown>)
  }

  // Transform headers if present
  if (isObjectLike(responseObj.headers)) {
    responseObj.headers = Object.entries(responseObj.headers).reduce<
      Record<string, OpenAPIV3.HeaderObject | OpenAPIV3.ReferenceObject>
    >((acc, [headerName, header]) => {
      if (header && typeof header === 'object') {
        return {
          [headerName]: transformResponseHeader(header),
          ...acc,
        }
      }
      return acc
    }, {})
  }

  return responseObj
}
