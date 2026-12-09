import { prettyPrintJson } from '@scalar/helpers/json/pretty-print-json'
import { createAuthStore } from '@scalar/workspace-store/entities/auth'
import { getPathItemServerTarget } from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import { generateCodeSample } from '@scalar/workspace-store/helpers/generate-code-sample'
import { getCustomCodeSamples } from '@scalar/workspace-store/helpers/get-custom-code-samples'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import { getOperationExamples } from '@scalar/workspace-store/helpers/operation-examples'
import {
  type SecuritySchemeObjectSecret,
  combineParams,
  filterSelectedSecurity,
  getOperationServerScope,
  getSelectedServer,
  getServers,
  mergeSecurity,
  prepareServerSelection,
} from '@scalar/workspace-store/request-example'
import type { XCodeSample } from '@scalar/workspace-store/schemas/extensions/operation'
import type {
  OpenApiDocument,
  OperationObject,
  PathItemObject,
  ServerObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { Heading, RootContent } from 'mdast'

import { heading, paragraph, strong, text } from './markdown-nodes'
import type { CodeSampleOptions } from './select-document'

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
  pathItem: PathItemObject,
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
    pathItem: getPathItemServerTarget(pathItem),
    operation,
  })
  if (scope.type === 'document') {
    return getSelectedServer(document, null, servers ?? null, getServers(servers ?? document.servers, options))
  }
  return prepareServerSelection(scope.target, options)
}

/** Status codes and `default`, the keys the reference lists responses under. */
const isResponseKey = (key: string): boolean => key === 'default' || /^[1-5](?:\d{2}|XX)$/.test(key)

/**
 * The request example the reference starts with: the first response example's key when the
 * request shares it, otherwise the first request body example.
 */
const getExampleKey = (operation: OperationObject): string => {
  const content = getResolvedRef(operation.requestBody)?.content ?? {}
  const bodyExamples = Object.keys(content[Object.keys(content)[0] ?? '']?.examples ?? {})
  const keys = new Set(bodyExamples)
  for (const reference of operation.parameters ?? []) {
    const parameter = getResolvedRef(reference)
    if (!parameter) {
      continue
    }
    const media = 'content' in parameter ? Object.values(parameter.content ?? {})[0] : undefined
    for (const key of Object.keys({ ...getResolvedRef(media)?.examples, ...parameter.examples })) {
      keys.add(key)
    }
  }
  const responses = operation.responses ?? {}
  const status = Object.keys(responses)
    .filter(isResponseKey)
    .sort()
    .find((code) => getResolvedRef(responses[code]))
  const responseContent = status ? (getResolvedRef(responses[status])?.content ?? {}) : {}
  const responseMedia = getResolvedRef(responseContent[Object.keys(responseContent)[0] ?? ''])
  const responseExample = Object.keys(responseMedia?.examples ?? {})[0]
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

/**
 * Samples tied to a request example (`example`) share one entry in the reference's picker, which
 * shows the sample for the example on display. Keep that one, in the position of the group's first
 * sample, and drop the group when none matches, as the reference shows no sample then.
 */
const pickLinkedSamples = (samples: XCodeSample[], operation: OperationObject): XCodeSample[] => {
  if (!samples.some((sample) => sample.example !== undefined)) {
    return samples
  }
  const content = getResolvedRef(operation.requestBody)?.content ?? {}
  const mediaType = Object.keys(content)[0]
  const exampleKey = getExampleKey(operation)
  const groups = new Map<string, XCodeSample[]>()
  const order: (XCodeSample | string)[] = []
  for (const sample of samples) {
    if (sample.example === undefined) {
      order.push(sample)
      continue
    }
    const group = JSON.stringify([
      (sample.lang || 'plaintext').toLowerCase(),
      sample.label ?? '',
      typeof sample.group === 'string' ? sample.group.trim() : '',
    ])
    if (!groups.has(group)) {
      groups.set(group, [])
      order.push(group)
    }
    groups.get(group)!.push(sample)
  }
  return order.flatMap((entry) => {
    if (typeof entry !== 'string') {
      return [entry]
    }
    const members = groups.get(entry) ?? []
    const match =
      members.find((sample) => sample.example === exampleKey && sample.contentType === mediaType) ??
      members.find((sample) => sample.example === exampleKey && sample.contentType === undefined)
    return match ? [match] : []
  })
}

/** Print the request the reference's code example shows, or nothing when it cannot be generated. */
const generateSample = (
  document: OpenApiDocument,
  path: string,
  method: string,
  pathItem: PathItemObject,
  operation: OperationObject,
  settings: Settings,
): string | undefined => {
  // The reference prints path item parameters together with the operation's own.
  const merged = { ...operation, parameters: combineParams(pathItem.parameters, operation.parameters) }
  const example = getExampleKey(merged)
  // The reference fetches external examples before printing them; Markdown cannot, so it shows
  // nothing rather than empty or generated values under that example's name.
  if (
    getOperationExamples(merged, example).some((selected) => selected?.value === undefined && !!selected?.externalValue)
  ) {
    return undefined
  }
  const result = generateCodeSample(
    {
      clientId: DEFAULT_CLIENT,
      operation: merged,
      method,
      path,
      example,
      server: getServer(document, pathItem, operation, settings),
      securitySchemes: filterSelectedSecurity(document, merged, undefined, undefined, getSecuritySchemes(document)),
      includeDefaultHeaders: false,
      // Optional parameters stay out of the sample unless the description turns them on.
      defaultDisabledParameters: true,
      openapiVersion: document['x-original-oas-version'] || document.openapi,
      jsonSchemaDialect: document.jsonSchemaDialect,
    },
    true,
  )
  // The reference shows its error text in place of a sample; Markdown shows nothing instead.
  return result.ok ? (result.displayContent ?? result.content) : undefined
}

/**
 * Render the request code samples the API reference shows for an operation: the samples the
 * description ships with, or, when `codeSamples` is set and it ships none, the request printed with
 * the reference's default client.
 *
 * Samples whose source is still a `$ref` point at a code file the bundler did not inline, so there
 * is nothing to print for them.
 */
export const renderCodeSamples = (
  document: OpenApiDocument,
  path: string,
  method: string,
  pathItem: PathItemObject,
  operation: OperationObject,
  depth: Heading['depth'],
  codeSamples?: CodeSampleOptions['codeSamples'],
): RootContent[] => {
  const custom = getCustomCodeSamples(operation)
  const authored = custom.samples
  const samples: { label?: string; lang?: string; source: string }[] = pickLinkedSamples(groupSamples(custom), {
    ...operation,
    parameters: combineParams(pathItem.parameters, operation.parameters),
  }).filter(
    // The loader coerces malformed entries to an empty source, which has nothing to show.
    (sample): sample is typeof sample & { source: string } =>
      typeof sample.source === 'string' && !!sample.source.trim(),
  )
  // The reference offers a description's own samples first, even when the one on display is empty or
  // unavailable, so a generated sample only stands in for an operation that has none.
  if (!authored.length && codeSamples) {
    let source: string | undefined
    try {
      source = generateSample(document, path, method, pathItem, operation, codeSamples)
    } catch {
      // One operation the generator cannot handle must not cost the rest of the page.
      source = undefined
    }
    if (source) {
      samples.push({ label: 'cURL', lang: 'shell', source })
    }
  }
  if (!samples.length) {
    return []
  }

  const nodes: RootContent[] = [heading(depth, text(samples.length > 1 ? 'Request examples' : 'Request example'))]
  for (const sample of samples) {
    const label = sample.label || sample.lang
    if (label) {
      nodes.push(paragraph(strong(text(`${label}:`))))
    }
    // The reference's code block pretty-prints JSON sources, so the Markdown shows the same lines.
    nodes.push({ type: 'code', lang: sample.lang?.toLowerCase() || null, value: prettyPrintJson(sample.source) })
  }
  return nodes
}
