import { getFirstMediaType } from '@scalar/helpers/http/get-first-media-type'
import { prettyPrintJson } from '@scalar/helpers/json/pretty-print-json'
import { getOwnEntry } from '@scalar/helpers/object/get-own-entry'
import { createAuthStore } from '@scalar/workspace-store/entities/auth'
import { getPathItemServerTarget } from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import { generateCodeSample } from '@scalar/workspace-store/helpers/generate-code-sample'
import {
  getCustomCodeSamples,
  getLinkedCodeSampleKey,
  selectLinkedCodeSample,
} from '@scalar/workspace-store/helpers/get-custom-code-samples'
import { type NodeInput, getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import { getOperationExamples } from '@scalar/workspace-store/helpers/operation-examples'
import {
  type SecuritySchemeObjectSecret,
  filterSelectedSecurity,
  getOperationServerScope,
  mergeSecurity,
  prepareServerSelection,
} from '@scalar/workspace-store/request-example'
import type { XCodeSample } from '@scalar/workspace-store/schemas/extensions/operation'
import type {
  OpenApiDocument,
  OperationObject,
  ParameterObject,
  PathItemObject,
  RequestBodyObject,
  ServerObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { Heading, RootContent } from 'mdast'

import { heading, paragraph, strong, text } from './markdown-nodes'
import { resolveMediaType } from './render-operation-details'
import { visibleRequirements } from './render-security'
import { type CodeSampleOptions, visibleParameters } from './select-document'

type Settings = NonNullable<CodeSampleOptions['codeSamples']>

/** The client the API reference shows when nothing else is configured. */
const DEFAULT_CLIENT = 'shell/curl'

/** The keys under which descriptions sometimes put credentials next to a security scheme. */
const credentialKeys = new Set(['token', 'value', 'username', 'password'])

/** Blank every secret slot, wherever it sits in the scheme (OAuth flows nest them). */
const withoutSecrets = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(withoutSecrets)
  }
  if (typeof value !== 'object' || value === null) {
    return value
  }
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [key, key.startsWith('x-scalar-secret-') ? '' : withoutSecrets(entry)]),
  )
}

/**
 * Security schemes as the reference merges them, with nothing secret left in them. A generated
 * sample then shows the placeholders (`YOUR_SECRET_TOKEN`, `username:password`) the reference shows
 * a reader who has not entered credentials. Markdown is published, so credentials typed into the
 * description must never reach it.
 */
const mergeSecuritySchemes = (document: OpenApiDocument): Record<string, SecuritySchemeObjectSecret> => {
  const authored = Object.fromEntries(
    Object.entries(document.components?.securitySchemes ?? {}).map(([name, reference]) => {
      const scheme: unknown = getResolvedRef(reference)
      return [
        name,
        typeof scheme === 'object' && scheme !== null
          ? Object.fromEntries(
              Object.entries(scheme).filter(([key]) => !credentialKeys.has(key) && !key.startsWith('x-scalar-secret-')),
            )
          : scheme,
      ]
    }),
  ) as NonNullable<OpenApiDocument['components']>['securitySchemes']
  const merged = mergeSecurity(authored, {}, createAuthStore(), document['x-scalar-navigation']?.name ?? '')
  return withoutSecrets(merged) as Record<string, SecuritySchemeObjectSecret>
}

const securitySchemesByDocument = new WeakMap<OpenApiDocument, Record<string, SecuritySchemeObjectSecret>>()

/** Merging clones every scheme, so it runs once per document rather than once per operation. */
const getSecuritySchemes = (document: OpenApiDocument): Record<string, SecuritySchemeObjectSecret> => {
  const cached = securitySchemesByDocument.get(document)
  if (cached) {
    return cached
  }
  const schemes = mergeSecuritySchemes(document)
  securitySchemesByDocument.set(document, schemes)
  return schemes
}

/** The server the reference's code example uses for this operation. */
const getServer = (
  document: OpenApiDocument,
  path: string,
  operation: OperationObject,
  { servers, baseServerUrl }: Settings,
): ServerObject | null => {
  const options = {
    baseServerUrl,
    documentUrl: document['x-scalar-original-source-url'],
    // Configured servers may be bare hosts, which the reference keeps rather than joining to the base.
    allowSchemelessHost: servers !== undefined,
  }
  // Configured servers replace the description's, so operation and path servers no longer apply.
  const scope = getOperationServerScope({
    configuredServers: servers,
    document,
    // The original reference chain identifies the owner of the list and its selection.
    pathItem: getPathItemServerTarget(getOwnEntry(document.paths, path)),
    operation,
  })
  return prepareServerSelection(
    { servers: scope.servers, 'x-scalar-selected-server': scope.target?.['x-scalar-selected-server'] },
    options,
  )
}

/** Resolve the media type used by the sample, copying the body or parameter only when needed. */
const resolveSampleContent = <T extends ParameterObject | RequestBodyObject>(
  reference: NodeInput<T>,
  openapiVersion: string,
): NodeInput<T> => {
  const part = getResolvedRef<T>(reference)
  if (!part || !('content' in part)) {
    return reference
  }
  const media = getFirstMediaType(part.content)
  if (!media) {
    return reference
  }
  const [type, original] = media
  const resolved = resolveMediaType(original, openapiVersion)
  return resolved === original ? reference : { ...part, content: { ...part.content, [type]: resolved } }
}

/** Include inherited parameters and resolve reusable media types before matching examples. */
const resolveSampleRequest = (
  operation: OperationObject,
  pathItem: PathItemObject,
  openapiVersion: string,
): OperationObject => ({
  ...operation,
  parameters: visibleParameters(pathItem.parameters, operation.parameters).map((parameter) =>
    resolveSampleContent(parameter, openapiVersion),
  ),
  requestBody: operation.requestBody && resolveSampleContent(operation.requestBody, openapiVersion),
})

/** Status codes and `default`, the keys the reference lists responses under. */
const isResponseKey = (key: string): boolean => key === 'default' || /^[1-5](?:\d{2}|XX)$/.test(key)

/**
 * The request example the reference starts with: the first response example's key when the
 * request shares it, otherwise the first request body example.
 */
const getExampleKey = (operation: OperationObject, openapiVersion: string): string => {
  const body = getFirstMediaType(getResolvedRef(operation.requestBody)?.content)?.[1]
  const bodyExamples = Object.keys(body?.examples ?? {})
  const keys = new Set(bodyExamples)
  for (const reference of operation.parameters ?? []) {
    const parameter = getResolvedRef(reference)
    if (!parameter) {
      continue
    }
    const media = 'content' in parameter ? getFirstMediaType(parameter.content)?.[1] : undefined
    for (const key of Object.keys({ ...media?.examples, ...parameter.examples })) {
      keys.add(key)
    }
  }
  const responses = operation.responses ?? {}
  const status = Object.keys(responses)
    .filter(isResponseKey)
    .sort()
    .find((code) => getResolvedRef(responses[code]))
  const response = status ? getResolvedRef(responses[status]) : undefined
  const responseMedia = getFirstMediaType(response?.content)?.[1]
  const responseExamples = responseMedia ? resolveMediaType(responseMedia, openapiVersion).examples : undefined
  const responseExample = Object.keys(responseExamples ?? {})[0]
  if (responseExample && keys.has(responseExample)) {
    return responseExample
  }
  return bodyExamples[0] ?? ''
}

/**
 * The reference's picker lists samples under their `group` headings, each heading where it first
 * appears, so samples are printed in that order too.
 */
const groupSamples = ({ label, samples }: ReturnType<typeof getCustomCodeSamples>): XCodeSample[] => {
  // Samples without a heading join the default one ("Code Examples" or "SDK"), as in the picker.
  const heading = (sample: XCodeSample): string => (typeof sample.group === 'string' && sample.group.trim()) || label
  const order = [...new Set(samples.map(heading))]
  return order.flatMap((name) => samples.filter((sample) => heading(sample) === name))
}

/** Render each sample with the same label and code formatting as the reference. */
const sampleBlocks = (samples: XCodeSample[], depth?: Heading['depth'], sdkLanguages?: Set<string>): RootContent[] => {
  const nodes: RootContent[] = []
  // Unresolved code files and empty sources have nothing to show.
  const printable = samples.filter(
    (sample): sample is XCodeSample & { source: string } => typeof sample.source === 'string' && !!sample.source.trim(),
  )
  if (depth && printable.length) {
    nodes.push(heading(depth, text(printable.length > 1 ? 'Request examples' : 'Request example')))
  }
  for (const sample of printable) {
    if (sample.lang) {
      sdkLanguages?.add(sample.lang.trim().toLowerCase())
    }
    const label = sample.label || sample.lang
    if (label) {
      nodes.push(paragraph(strong(text(`${label}:`))))
    }
    nodes.push({ type: 'code', lang: sample.lang?.toLowerCase() || null, value: prettyPrintJson(sample.source) })
  }
  return nodes
}

/** Place linked samples beside their request body example and standalone samples at operation level. */
export const prepareCodeSamples = (
  operation: OperationObject,
  pathItem: PathItemObject,
  openapiVersion: string,
  depth: Heading['depth'],
  sdkLanguages?: Set<string>,
): { standalone: () => RootContent[]; linked: (example: string, mediaType: string) => RootContent[] } | undefined => {
  const custom = getCustomCodeSamples(operation)
  if (!custom.samples.length) {
    return undefined
  }
  const standalone: XCodeSample[] = []
  const byExample = new Map<string, Map<string, XCodeSample[]>>()
  for (const sample of groupSamples(custom)) {
    if (sample.example === undefined) {
      standalone.push(sample)
      continue
    }
    const groups = byExample.get(sample.example) ?? new Map<string, XCodeSample[]>()
    const key = getLinkedCodeSampleKey(sample)
    const variants = groups.get(key) ?? []
    variants.push(sample)
    groups.set(key, variants)
    byExample.set(sample.example, groups)
  }
  const matches = (example: string, mediaType: string | undefined): XCodeSample[] => {
    const samples: XCodeSample[] = []
    for (const variants of byExample.get(example)?.values() ?? []) {
      const match = selectLinkedCodeSample(variants, example, mediaType)
      if (match) {
        samples.push(match)
      }
    }
    return samples
  }
  // The reference can select a response example shared only with a request parameter. In that case
  // there is no body example to carry the snippet, so keep it with the standalone operation samples.
  if (byExample.size && (pathItem.parameters?.length || operation.parameters?.length)) {
    const request = resolveSampleRequest(operation, pathItem, openapiVersion)
    const key = getExampleKey(request, openapiVersion)
    const content = getResolvedRef(request.requestBody)?.content
    if (
      key &&
      !Object.values(content ?? {}).some((media) =>
        Object.hasOwn(resolveMediaType(media, openapiVersion).examples ?? {}, key),
      )
    ) {
      standalone.push(...matches(key, getFirstMediaType(content)?.[0]))
    }
  }
  return {
    standalone: () => sampleBlocks(standalone, depth, sdkLanguages),
    linked: (example, mediaType) => sampleBlocks(matches(example, mediaType), undefined, sdkLanguages),
  }
}

/** Print the request the reference's code example shows, or nothing when it cannot be generated. */
const generateSample = (
  document: OpenApiDocument,
  path: string,
  method: string,
  operation: OperationObject,
  settings: Settings,
  openapiVersion: string,
): string | undefined => {
  const example = getExampleKey(operation, openapiVersion)
  const [bodyExample, ...parameterExamples] = getOperationExamples(operation, example)
  // A disabled parameter stays out of the request even if its external example is available.
  const usedExamples = [bodyExample, ...parameterExamples.filter((selected) => selected?.['x-disabled'] !== true)]
  if (usedExamples.some((selected) => selected?.value === undefined && !!selected?.externalValue)) {
    return undefined
  }
  const requirements = operation.security ?? document.security ?? []
  const security = visibleRequirements(requirements, document.components?.securitySchemes)
  if (requirements.length && !security.length) {
    // A generated unauthenticated request would be misleading when all alternatives are hidden.
    return undefined
  }
  // Keep inherited security on the document so the client can leave optional authentication out.
  const securityDocument = operation.security === undefined ? { ...document, security } : document
  const securityOperation = operation.security === undefined ? operation : { ...operation, security }
  const result = generateCodeSample(
    {
      clientId: DEFAULT_CLIENT,
      operation,
      method,
      path,
      example,
      server: getServer(document, path, operation, settings),
      securitySchemes: filterSelectedSecurity(
        securityDocument,
        securityOperation,
        undefined,
        undefined,
        getSecuritySchemes(document),
      ),
      includeDefaultHeaders: false,
      // Optional parameters stay out of the sample unless the description turns them on.
      defaultDisabledParameters: true,
      openapiVersion,
      jsonSchemaDialect: document.jsonSchemaDialect,
    },
    true,
  )
  // The reference shows its error text in place of a sample; Markdown shows nothing instead.
  return result.ok ? (result.displayContent ?? result.content) : undefined
}

/** Generate a cURL request only for an operation without authored samples. */
export const renderGeneratedSample = (
  document: OpenApiDocument,
  path: string,
  method: string,
  pathItem: PathItemObject,
  operation: OperationObject,
  depth: Heading['depth'],
  codeSamples: Settings,
): RootContent[] => {
  const openapiVersion = document['x-original-oas-version'] ?? document.openapi
  const request = resolveSampleRequest(operation, pathItem, openapiVersion)
  try {
    const source = generateSample(document, path, method, request, codeSamples, openapiVersion)
    return source ? sampleBlocks([{ label: 'cURL', lang: 'shell', source }], depth) : []
  } catch {
    // One operation the generator cannot handle must not cost the rest of the page.
    return []
  }
}
