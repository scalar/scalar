import { isHttpMethod } from '@scalar/helpers/http/is-http-method'
import { generateHash } from '@scalar/helpers/string/generate-hash'
import { slugify } from '@scalar/helpers/string/slugify'
import { type ApiReferenceConfigurationRaw, DEFAULT_MODELS_SECTION_LABEL } from '@scalar/types/api-reference'

import type { TraverseSpecOptions } from '@/navigation/types'
import type { IdGenerator } from '@/schemas/navigation'

/**
 * Fixed fields retain their existing links; authored variants need a distinct namespace.
 * Extension methods retain exact case because HTTP method tokens are case-sensitive.
 * Normalizing COPY and copy would collapse distinct operations onto the same anchor.
 */
const getMethodId = (method: string | undefined): string | undefined => {
  if (!isHttpMethod(method)) {
    return method
  }
  return method === method.toLowerCase() ? method.toUpperCase() : `additionalOperations/${method}`
}

// Single-document URLs discard extra slash segments, so the corresponding IDs must use the same spelling.
const normalizeCustomSlug = (slug: string): string => slug.replace(/^\/+/, '').replace(/\/{2,}/g, '/')

const withTrailingSlash = (id: string): string => (id.endsWith('/') ? id : `${id}/`)

export type NavigationOptions =
  | Partial<
      Pick<
        ApiReferenceConfigurationRaw,
        | 'generateHeadingSlug'
        | 'generateTagSlug'
        | 'generateOperationSlug'
        | 'generateWebhookSlug'
        | 'generateModelSlug'
        | 'operationsSorter'
        | 'tagsSorter'
        | 'hideModels'
        | 'modelsSectionLabel'
        | 'operationTitleSource'
      >
    >
  | undefined

/**
 * Returns options for traversing an OpenAPI document, allowing customization of
 * how IDs and slugs are generated for tags, headings, models, operations, and webhooks.
 * The returned options can be influenced by the provided DocumentConfiguration
 */
export const getNavigationOptions = (documentName: string, options?: NavigationOptions): TraverseSpecOptions => {
  const modelsSectionLabel = options?.modelsSectionLabel ?? DEFAULT_MODELS_SECTION_LABEL
  const modelsSectionSlug = slugify(modelsSectionLabel)

  const generateId: IdGenerator = (props) => {
    const documentId = slugify(documentName)

    // -------- Default text id generation logic --------
    if (props.type === 'text') {
      if (options?.generateHeadingSlug) {
        return options?.generateHeadingSlug({ slug: props.slug })
      }

      if (props.slug) {
        return `${documentId}/description/${props.slug}`
      }

      return `${documentId}/`
    }

    // -------- Default tag id generation logic --------
    if (props.type === 'tag') {
      // x-tagGroups wrapper nodes use `tag-group/…` IDs so they never share an ID
      // with a real tag that has the same display name. Native OpenAPI 3.2 nested
      // tags are real, uniquely-named tags, so they keep the regular `tag` prefix
      // regardless of whether they act as a section (`isGroup`). This keeps their
      // anchors stable even when a tag gains or loses operations of its own.
      const tagPrefix = props.isTagGroup ? 'tag-group' : 'tag'
      const name = props.tag.name ?? ''
      const defaultSlug = slugify(name)
      const generatedSlug = options?.generateTagSlug?.(props.tag)
      const customSlug = generatedSlug === undefined ? undefined : normalizeCustomSlug(generatedSlug)
      // Some tag names contain only punctuation, so even the normal slug can be empty.
      const slug = customSlug === '' ? defaultSlug || `~${generateHash(name)}` : (customSlug ?? defaultSlug)
      return `${documentId}/${tagPrefix}/${slug}`
    }

    // -------- Default AsyncAPI channel id generation logic --------
    if (props.type === 'asyncapi-channel') {
      const prefixTag = props.parentTag
        ? `${generateId({
            type: 'tag',
            tag: props.parentTag.tag,
            parentId: props.parentTag.id,
          })}/`
        : `${documentId}/`

      return `${prefixTag}channel/${slugify(props.channelName)}`
    }

    // -------- Default AsyncAPI message id generation logic --------
    if (props.type === 'asyncapi-message') {
      return `${props.parentId}/message/${slugify(props.messageName)}`
    }

    // -------- Default AsyncAPI operation id generation logic --------
    if (props.type === 'asyncapi-operation') {
      return `${props.parentId}/operation/${slugify(props.operationName)}`
    }

    if (props.type === 'asyncapi-reusable-message') {
      if (props.name === undefined) {
        // The reserved prefix keeps the Messages section separate from a Models label of the same name.
        return `${props.parentId}/~components/messages`
      }
      // Escape dots so URL dot segments and schema path markers cannot consume message keys.
      // Fixed-width escapes preserve distinct keys without relying on URL decoding.
      const name = props.name.replace(
        /[^a-zA-Z0-9_-]/g,
        (char) => `~${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
      )
      return `${props.parentId}/${name || '~'}`
    }

    // -------- Default operation id generation logic --------
    if (props.type === 'operation') {
      const prefixTag = props.parentTag
        ? withTrailingSlash(
            generateId({
              type: 'tag',
              tag: props.parentTag.tag,
              parentId: props.parentTag.id,
            }),
          )
        : `${documentId}/`

      if (options?.generateOperationSlug) {
        return `${prefixTag}${normalizeCustomSlug(
          options.generateOperationSlug({
            path: props.path,
            operationId: props.operation.operationId,
            method:
              isHttpMethod(props.method) && props.method === props.method.toLowerCase()
                ? props.method.toUpperCase()
                : props.method,
            summary: props.operation.summary,
          }),
        )}`
      }

      return `${prefixTag}${getMethodId(props.method)}${props.path}`
    }

    // -------- Default webhook id generation logic --------
    if (props.type === 'webhook') {
      if (!props.name && props.method === undefined) {
        return `${documentId}/webhooks`
      }

      const prefixTag = props.parentTag
        ? withTrailingSlash(
            generateId({
              type: 'tag',
              parentId: props.parentTag.id,
              tag: props.parentTag.tag,
            }),
          )
        : `${documentId}/`

      if (options?.generateWebhookSlug) {
        return `${prefixTag}webhook/${normalizeCustomSlug(
          options.generateWebhookSlug({
            name: props.name,
            method:
              isHttpMethod(props.method) && props.method === props.method.toLowerCase()
                ? props.method.toUpperCase()
                : props.method,
          }),
        )}`
      }

      // Webhook events are commonly named with dots (e.g. "account_holder.created").
      // Keep the dot so the deep link stays close to the event name, instead of
      // dropping it and joining adjacent words ("account-holdercreated").
      return `${prefixTag}webhook/${getMethodId(props.method)}/${slugify(props.name, { allowedSpecialChars: '.' })}`
    }

    // -------- Default model id generation logic --------
    if (props.type === 'model') {
      if (!props.name) {
        return `${documentId}/${modelsSectionSlug}`
      }

      const prefixTag = props.parentTag
        ? `${generateId({
            type: 'tag',
            parentId: props.parentTag.id,
            tag: props.parentTag.tag,
          })}/`
        : `${documentId}/`

      if (options?.generateModelSlug) {
        return `${prefixTag}${modelsSectionSlug}/${options.generateModelSlug({
          name: props.name,
        })}`
      }

      return `${prefixTag}${modelsSectionSlug}/${slugify(props.name, { preserveCase: true })}`
    }

    if (props.type === 'example') {
      return `${props.parentId}/example/${slugify(props.name)}`
    }

    if (props.type === 'document') {
      // -------- Default document id generation logic --------
      return documentId
    }

    console.warn('[WARNING]: unhandled id generation for navigation item:', props)
    return 'unknown-id'
  }

  return {
    hideModels: options?.hideModels ?? false,
    modelsSectionLabel,
    operationsSorter: options?.operationsSorter,
    tagsSorter: options?.tagsSorter,
    operationTitleSource: options?.operationTitleSource,
    generateId,
  }
}
