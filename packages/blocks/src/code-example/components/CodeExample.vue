<script lang="ts">
import type { MultipartNaming } from '@scalar/types/api-reference'

export type CodeExampleProps = {
  /** Localized status text shown when the selected example has no linked code sample. */
  codeSampleUnavailable?: string
  /**
   * Localized purpose of the client picker. It opens the button's accessible name and the
   * selected client's title is appended, so the name still contains the visible label.
   */
  clientPickerLabel?: string
  /** Localized accessible name for the search field inside the client picker. */
  clientSearchLabel?: string
  /** Localized accessible purpose of the request example picker. */
  examplePickerLabel?: string
  /**
   * Localized title for the card header, such as "Request".
   *
   * With a title the header shows it in place of the method and the `header` slot, and the request
   * example picker moves up beside it, so the card needs no footer of its own. Use it where the
   * method and path are already shown next to the card.
   */
  title?: string
  /**
   * Localized accessible name for the focusable code sample. The selected client's title is
   * appended so the announcement also says which language the sample is in.
   */
  codeSampleLabel?: string
  /**
   * Integration type: determines if the code sample is displayed in a client environment
   * or in an API reference environment.
   */
  integration?: 'client' | 'reference'
  /**
   * List of all http clients formatted into option groups for the client selector
   */
  clientOptions: ClientOptionGroup[]
  /**
   * Pre-selected client, this will determine which client is initially selected in the dropdown.
   * Either a built-in client id (e.g. `js/fetch`) or a custom sample id (e.g. `custom/python`).
   *
   * Typed as a plain string: unioning the (large) client-id union with the `custom/...`
   * ids overflows TypeScript's union-complexity limit inside this component's `defineProps`.
   *
   * @defaults to a custom sample if one is available, otherwise shell/curl
   */
  selectedClient?: string
  /**
   * Which server from the spec to use for the code example
   */
  selectedServer?: ServerObject | null
  /**
   * The selected content type from the requestBody.content, this will determine which examples are available
   * as well as the content type of the code example
   *
   * @defaults to the first content type if not provided
   */
  selectedContentType?: string
  /**
   * Example name to use for resolving example values for parameters AND requestBody.
   *
   * This is the document-wide selection: it is honored only when this operation defines an example
   * with the same key, so picking an example on one operation syncs the rest without blanking out
   * operations that do not share that key.
   *
   * @example "limited"
   * ```ts
   * parameters: {
   *   name: 'foobar',
   *   in: 'query',
   *   examples: {
   *     limited: {
   *       dataValue: 10,
   *     }
   *   }
   * },
   * body: {
   *   content: {
   *     'application/json': {
   *       examples: {
   *         limited: {
   *           dataValue: { foo: 'bar' },
   *         }
   *       }
   *     }
   *   }
   * }
   *
   * ```
   */
  selectedExample?: string
  /** Initial response example to use when the document-wide selection has no matching request. */
  defaultResponseExample?: string
  /** Named example selected by the response card for this operation. */
  responseExampleSelection?: { key: string }
  /**
   * Event bus
   */
  eventBus: WorkspaceEventBus
  /**
   * The security schemes which are applicable to this operation
   */
  securitySchemes: SecuritySchemeObjectSecret[]
  /**
   * HTTP method of the operation
   */
  method: string
  /**
   * Path of the operation
   */
  path: string
  /**
   * De-referenced OpenAPI Operation object
   */
  operation: OperationObject
  /**
   * Show a compact card with its heading and any footer actions when there is no code sample.
   */
  fallback?: boolean
  /**
   * A method to generate the label of the block, should return an html string
   */
  generateLabel?: () => string
  /**
   * If true, render this as a webhook request example
   */
  isWebhook?: boolean
  /**
   * Workspace + document cookies
   */
  globalCookies?: XScalarCookie[]
  /**
   * When the request body schema uses oneOf/anyOf, use these selected variants
   * for the example snippet (e.g. from the schema dropdowns in the API reference).
   */
  /** Originating OpenAPI version, used for XML mapping rules. */
  openapiVersion?: string
  /** Document-level JSON Schema dialect used when generating array `contains` examples. */
  jsonSchemaDialect?: string
  multipartNaming?: MultipartNaming
  requestBodyCompositionSelection?: Record<string, number>
}

/**
 * Request Example
 *
 * The core component for rendering a request example block,
 * this component does not have much of its own state but operates on props and custom events
 *
 * @event workspace:update:selected-client - Emitted when the selected client changes
 * @event workspace:update:selected-example - Emitted when the selected example changes, so other operations can sync
 */
export default {}
</script>

<script setup lang="ts">
import { ScalarButton } from '@scalar/components/button'
import {
  ScalarCard,
  ScalarCardFooter,
  ScalarCardHeader,
  ScalarCardSection,
} from '@scalar/components/card'
import {
  ScalarCodeBlock,
  ScalarCodeBlockCopy,
} from '@scalar/components/code-block'
import { ScalarCombobox } from '@scalar/components/combobox'
import { ScalarMarkdownSummary } from '@scalar/components/markdown'
import { ScalarVirtualText } from '@scalar/components/virtual-text'
import { freezeElement } from '@scalar/helpers/dom/freeze-element'
import { getFirstMediaType } from '@scalar/helpers/http/get-first-media-type'
import { ScalarIconCaretDown } from '@scalar/icons'
import { type WorkspaceEventBus } from '@scalar/workspace-store/events'
import { getCustomCodeSamples } from '@scalar/workspace-store/helpers/get-custom-code-samples'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import {
  getOperationExamples,
  resolveOperationExamples,
} from '@scalar/workspace-store/helpers/operation-examples'
import {
  useExampleVisibility,
  useExternalExamples,
} from '@scalar/workspace-store/helpers/use-external-examples'
import {
  resolveCredentialPlaceholders,
  type SecuritySchemeObjectSecret,
} from '@scalar/workspace-store/request-example'
import type { XScalarCookie } from '@scalar/workspace-store/schemas/extensions/general/x-scalar-cookies'
import type {
  OperationObject,
  ServerObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { useResizeObserver } from '@vueuse/core'
import {
  computed,
  onBeforeUnmount,
  ref,
  useId,
  useTemplateRef,
  watch,
  watchEffect,
  type ComponentPublicInstance,
} from 'vue'

import ExternalExampleStatus from '../../shared/ExternalExampleStatus.vue'
import { filterClientsByQuery } from '../helpers/filter-clients-by-query'
import { findClient } from '../helpers/find-client'
import { generateCodeSnippetWithPreview } from '../helpers/generate-code-snippet'
import { getClients } from '../helpers/get-clients'
import { getSecrets } from '../helpers/get-secrets'
import { operationToHar } from '../helpers/operation-to-har'
import type {
  ClientOption,
  ClientOptionGroup,
  CustomClientOption,
} from '../types'
import ExamplePicker from './ExamplePicker.vue'
import HttpMethod from './HttpMethod.vue'

const {
  integration,
  codeSampleUnavailable = 'No code sample available for this example.',
  clientPickerLabel = 'Change code sample language',
  clientSearchLabel = 'Search clients',
  examplePickerLabel = 'Request example',
  title,
  codeSampleLabel = 'Code sample',
  clientOptions,
  selectedClient,
  selectedServer = null,
  selectedContentType,
  selectedExample,
  defaultResponseExample,
  responseExampleSelection,
  securitySchemes = [],
  method,
  eventBus,
  path,
  operation,
  isWebhook,
  generateLabel,
  globalCookies,
  openapiVersion,
  jsonSchemaDialect,
  multipartNaming,
  requestBodyCompositionSelection,
  fallback = false,
} = defineProps<CodeExampleProps>()

const emit = defineEmits<{
  /**
   * Emitted whenever the example key actually shown for this operation changes.
   *
   * This is the resolved local key (not the raw document-wide selection), so layouts that render
   * the test-request button outside this component can open the client with the same example the
   * snippet displays.
   */
  (e: 'update:exampleKey', value: string): void
  /** Emitted when the user explicitly picks a request example. */
  (e: 'selectExample', value: string): void
  /**
   * Emitted with whether a card renders. Without code to show, for example without a client to send
   * the request or for a webhook without a payload, only `fallback` renders one. A layout can then
   * show elsewhere what it would have put in the header. Once the component goes, it emits `false`.
   */
  (e: 'update:rendered', value: boolean): void
}>()

defineSlots<{
  'header': () => unknown
  /** Rendered at the end of the header, before the client picker, with a line between them */
  'header-actions'?: () => unknown
  /** Rendered at the start of the footer, only while the example picker does not need that space */
  'footer-start'?: () => unknown
  'footer': ({ exampleName }: { exampleName: string }) => unknown
}>()

/** Prefer body labels for keys shared by the body and parameters. */
const requestExampleOptions = computed(() => {
  const content = getResolvedRef(operation.requestBody)?.content ?? {}
  const contentType = selectedContentType || Object.keys(content)[0]
  const bodyExamples = Object.entries(
    content[contentType ?? '']?.examples ?? {},
  )
  const examples = new Map(bodyExamples)
  const pickerKeys = new Set(examples.keys())
  for (const reference of operation.parameters ?? []) {
    const parameter = getResolvedRef(reference)
    if (!parameter) continue

    const media =
      'content' in parameter
        ? getFirstMediaType(parameter.content)?.[1]
        : undefined
    for (const [key, example] of Object.entries({
      ...media?.examples,
      ...parameter.examples,
    })) {
      if (examples.has(key)) {
        pickerKeys.add(key)
      } else {
        examples.set(key, example)
      }
    }
  }
  // A parameter example represents a request scenario when another request part
  // or a response shares its key. Independent examples still supply parameter defaults.
  for (const reference of Object.values(operation.responses ?? {})) {
    const response = getResolvedRef(reference)
    for (const media of Object.values(response?.content ?? {})) {
      for (const key of Object.keys(media.examples ?? {})) {
        if (examples.has(key)) pickerKeys.add(key)
      }
    }
  }
  // An unnamed parameter-only sample uses each parameter's existing default.
  return {
    examples,
    pickerKeys,
    bodyKeys: new Set(bodyExamples.map(([key]) => key)),
    defaultKey: bodyExamples[0]?.[0] ?? '',
  }
})

/**
 * The example key actually shown for this operation.
 *
 * `selectedExample` is the document-wide selection that syncs across operations. We honor it only
 * when this operation actually defines that key, otherwise we keep the local example: a selection
 * on one operation should never blank out an operation that does not share the same example.
 */
const localExampleKey = ref('')
/**
 * Description of the shown request body example, rendered as a row below the header.
 *
 * Only body examples describe the whole request. A key that only a parameter defines describes that
 * one parameter's value, so its description would read as if it were about the request.
 */
const shownBodyExample = computed(() => {
  const { examples, bodyKeys } = requestExampleOptions.value
  if (!bodyKeys.has(localExampleKey.value)) {
    return undefined
  }
  return getResolvedRef(examples.get(localExampleKey.value))
})
const exampleDescription = computed(() => shownBodyExample.value?.description)
/** Names the scrollable description after its example, so it is clear which one it describes. */
const exampleDescriptionLabel = computed(() => {
  const name = shownBodyExample.value?.summary || localExampleKey.value
  return name
    ? `Request example description: ${name}`
    : 'Request example description'
})
const exampleDescriptionSummary = useTemplateRef<ComponentPublicInstance>(
  'example-description',
)
const exampleDescriptionElement = computed<HTMLElement | undefined>(
  () => exampleDescriptionSummary.value?.$el,
)
const isExampleDescriptionScrollable = ref(false)

/** Keep an opened description that is taller than its cap reachable in browsers that do not focus scroll containers. */
const checkExampleDescriptionOverflow = (): void => {
  const element = exampleDescriptionElement.value
  isExampleDescriptionScrollable.value = Boolean(
    element && element.scrollHeight > element.clientHeight,
  )
}

useResizeObserver(exampleDescriptionElement, checkExampleDescriptionOverflow)
watch(
  [exampleDescriptionElement, exampleDescription],
  checkExampleDescriptionOverflow,
  { flush: 'post' },
)

const requestPickerExamples = computed(() => {
  const { examples, pickerKeys } = requestExampleOptions.value
  return Object.fromEntries(
    Array.from(examples).filter(
      ([key]) => pickerKeys.has(key) || key === localExampleKey.value,
    ),
  )
})

/** Resolve the key to display, preferring the document-wide selection when this operation has it */
const resolveExampleKey = (
  preferred: string | undefined,
  fallbackKey?: string,
): string => {
  const { examples, defaultKey } = requestExampleOptions.value
  if (preferred && examples.has(preferred)) {
    return preferred
  }
  if (fallbackKey && examples.has(fallbackKey)) {
    return fallbackKey
  }
  // Keep the current local example when it is still valid, otherwise fall back to the first one
  if (localExampleKey.value && examples.has(localExampleKey.value)) {
    return localExampleKey.value
  }
  return defaultKey
}

// Set the initial example from the document-wide selection, falling back to the first example.
// This runs during setup so the server renders the same example as the browser.
localExampleKey.value = resolveExampleKey(
  responseExampleSelection?.key ?? selectedExample,
  defaultResponseExample,
)

// Follow the document-wide selection when it changes and this operation has that example
watch(
  () => selectedExample,
  (preferred) => {
    localExampleKey.value = resolveExampleKey(preferred)
  },
)

// Status and media-type changes select a request example only on this operation.
watch(
  () => responseExampleSelection,
  (selection) => {
    if (selection) localExampleKey.value = resolveExampleKey(selection.key)
  },
)

watch(requestExampleOptions, ({ examples }) => {
  if (!examples.has(localExampleKey.value)) {
    localExampleKey.value = resolveExampleKey(
      responseExampleSelection?.key ?? selectedExample,
      defaultResponseExample,
    )
  }
})

// Keep the parent informed of the resolved key so a test-request button rendered outside this
// component (e.g. the classic layout header) opens the client with the example the snippet shows
watchEffect(() => {
  emit('update:exampleKey', localExampleKey.value)
})

/** Select an example locally and sync the choice across the document */
const selectExample = (key: string) => {
  localExampleKey.value = key
  emit('selectExample', key)
  eventBus.emit('workspace:update:selected-example', key)
}

/** Grab any custom code samples from the operation */
const customCodeSamples = computed(() => getCustomCodeSamples(operation))

/** Merge custom code samples with the client options */
const clients = computed(() =>
  getClients(
    customCodeSamples.value.samples,
    clientOptions,
    customCodeSamples.value.label,
  ),
)

/** Total number of available clients across all option groups */
const clientCount = computed(() =>
  clients.value.reduce((total, group) => total + group.options.length, 0),
)

/** Webhooks are sent by the API, so there is no client to pick */
const hasClientPicker = computed(() => !isWebhook && clientCount.value > 0)

/** The locally selected client which would include code samples from this operation only */
const localSelectedClient = ref<ClientOption | CustomClientOption | undefined>(
  findClient(clients.value, selectedClient),
)

/**
 * Re-resolve the local client whenever the global selection or the available
 * clients change. Watching `clients` matters when navigating between operations:
 * the stored id stays the same, but the matching option (e.g. a custom sample)
 * differs per operation, so without this the snippet could go stale.
 */
watch([() => selectedClient, clients], ([newClient]) => {
  localSelectedClient.value = findClient(clients.value, newClient)
})

/**
 * Accessible name for the client picker.
 *
 * On its own the button reads as its current value ("C Libcurl"), which never
 * says what activating it does. The visible title stays part of the name so it
 * still matches what is on screen.
 */
const clientPickerAriaLabel = computed(() =>
  [clientPickerLabel, localSelectedClient.value?.title]
    .filter(Boolean)
    .join(': '),
)

/**
 * Accessible name for the focusable code sample, e.g. "Code sample: Shell cURL".
 *
 * Screen readers announce only the name and role when focus lands on the scroller, so the
 * name tells the user both what the region is and which client it is generated for.
 */
const codeSampleAriaLabel = computed(() =>
  [codeSampleLabel, localSelectedClient.value?.title]
    .filter(Boolean)
    .join(': '),
)

const elem = ref<ComponentPublicInstance | null>(null)
const visible = useExampleVisibility(elem)
const externalExamples = useExternalExamples(
  () =>
    getOperationExamples(operation, localExampleKey.value, selectedContentType),
  () => visible.value,
)
const resolvedOperation = computed(() =>
  resolveOperationExamples(
    operation,
    localExampleKey.value,
    selectedContentType,
    externalExamples.resolve,
  ),
)

/** Keep the picker available because it also selects the example opened by Test Request. */
const showExamplePicker = computed(
  () => requestExampleOptions.value.pickerKeys.size > 1,
)

/** A titled card keeps the picker in its header, which leaves the start of the footer free. */
const showFooterExamplePicker = computed(
  () => showExamplePicker.value && !title,
)

/**
 * Accessible name of a titled card.
 *
 * Include the endpoint so cards with the same localized title are distinguishable.
 */
const cardLabel = computed<string | undefined>(() =>
  title ? `${title} (${method} ${path})` : undefined,
)

/** Generate HAR data for webhook requests */
const webhookHar = computed(() => {
  if (!isWebhook) return null

  try {
    return operationToHar({
      operation: resolvedOperation.value,
      method,
      path,
      example: localExampleKey.value,
      openapiVersion,
      jsonSchemaDialect,
      multipartNaming,
      requestBodyCompositionSelection,
      // Only required parameters are shown in code examples; optional parameters
      // are omitted unless explicitly enabled via `x-disabled: false`.
      defaultDisabledParameters: true,
      isWebhook: true,
    })
  } catch (error) {
    console.error('[webhookHar]', error)
    return null
  }
})

/** Generate the code snippet for the selected example */
const generatedSnippet = computed(() => {
  if (isWebhook) {
    return { content: webhookHar.value?.postData?.text ?? '' }
  }

  return generateCodeSnippetWithPreview({
    // Only required parameters are shown in code examples; optional parameters
    // are omitted unless explicitly enabled via `x-disabled: false`.
    defaultDisabledParameters: true,
    includeDefaultHeaders: integration === 'client',
    clientId: localSelectedClient.value?.id,
    customCodeSamples: customCodeSamples.value.samples,
    operation: resolvedOperation.value,
    method,
    path,
    contentType: selectedContentType,
    server: selectedServer,
    securitySchemes,
    example: localExampleKey.value,
    globalCookies,
    openapiVersion,
    jsonSchemaDialect,
    multipartNaming,
    requestBodyCompositionSelection,
  })
})
const generatedTemplate = computed(() => generatedSnippet.value.content)

/** Resolve custom templates at render time so auth changes never mutate the document. */
const resolvedCredentials = computed(() =>
  !isWebhook &&
  localSelectedClient.value?.id.startsWith('custom/') &&
  generatedTemplate.value !== null &&
  securitySchemes.some((scheme) => 'x-scalar-credential-placeholders' in scheme)
    ? resolveCredentialPlaceholders(generatedTemplate.value, securitySchemes)
    : undefined,
)

const generatedCode = computed(
  () => resolvedCredentials.value?.content ?? generatedTemplate.value,
)

/** Mask inserted secrets before escaping or syntax tokenization can split their values. */
const displayCode = computed(
  () =>
    resolvedCredentials.value?.displayContent ??
    generatedSnippet.value.displayContent ??
    generatedCode.value,
)
const copyCode = computed(() =>
  resolvedCredentials.value ||
  generatedSnippet.value.displayContent !== undefined
    ? (generatedCode.value ?? '')
    : undefined,
)

/**
 * Without code the card leaves itself out. It still shows while an external example loads, and
 * when the code cannot be generated (`null`), to say so.
 */
const rendersCard = computed(
  () =>
    generatedCode.value === null ||
    Boolean(generatedCode.value) ||
    externalExamples.pending.value,
)

watchEffect(() => {
  emit('update:rendered', rendersCard.value || fallback)
})

// Also when an error boundary takes the place of the card, so its last report does not stay behind
onBeforeUnmount(() => {
  emit('update:rendered', false)
})

/** The language for the code block, used for syntax highlighting */
const codeBlockLanguage = computed(() => {
  if (isWebhook) {
    return webhookLanguage.value
  }

  return localSelectedClient.value?.lang
})

/** Determine the language for webhook content based on MIME type */
const webhookLanguage = computed<string>(() => {
  if (!webhookHar.value?.postData) return 'json'

  const contentType = webhookHar.value.postData.mimeType
  if (contentType?.includes('json')) return 'json'
  if (contentType?.includes('xml')) return 'xml'
  if (contentType?.includes('yaml') || contentType?.includes('yml'))
    return 'yaml'
  if (contentType?.includes('text/plain')) return 'text'

  return 'json'
})

/**  Block secrets from being shown in the code block */
const secretCredentials = computed(() =>
  resolvedCredentials.value ? [] : getSecrets(securitySchemes),
)

/** Set custom example, or update the selected HTTP client globally */
const selectClient = (option: ClientOption) => {
  // We need to freeze the ui to prevent scrolling as the clients change
  if (elem.value) {
    const unfreeze = freezeElement(elem.value.$el)
    setTimeout(() => {
      unfreeze()
    }, 300)
  }
  // Update to the local example
  localSelectedClient.value = option

  // Sync the selection globally so other operations follow along. Custom samples
  // sync too (keyed by language), so picking e.g. the Python SDK example here
  // shows the Python example on every operation that ships one.
  if (option) {
    eventBus.emit('workspace:update:selected-client', option.id)
  }
}

// Virtualize the code block if it's too large
// This prevents the entire app from freezing up if there's a massive example
// We set a lower threshold here as code examples can get quite large
const VIRTUALIZATION_THRESHOLD = 20_000

const shouldVirtualize = computed(
  () => (generatedCode.value?.length ?? 0) > VIRTUALIZATION_THRESHOLD,
)

const id = useId()
</script>
<template>
  <ScalarCard
    v-if="rendersCard"
    ref="elem"
    class="request-card dark-mode"
    :label="cardLabel">
    <!-- Header -->
    <ScalarCardHeader
      class="pr-2.5"
      :class="{ 'request-card-header--titled': title }">
      <!-- A title, with the example picker beside it: "Request · Marc" -->
      <template v-if="title">
        <span class="request-card-title">{{ title }}</span>
        <template v-if="showExamplePicker">
          <span
            aria-hidden="true"
            class="request-card-title-separator"
            >·</span
          >
          <ExamplePicker
            class="request-card-title-picker"
            :examples="requestPickerExamples"
            :label="examplePickerLabel"
            :modelValue="localExampleKey"
            @update:modelValue="selectExample" />
        </template>
      </template>
      <!-- Otherwise the method, followed by whatever the caller adds, such as the path -->
      <template v-else>
        <span class="sr-only">Request Example for</span>
        <HttpMethod
          as="span"
          class="request-method"
          :method="method" />
        <span
          v-if="generateLabel"
          v-html="generateLabel()" />
        <slot name="header" />
      </template>
      <!-- Whatever the caller adds, such as the authentication the request needs, then the client picker -->
      <template
        v-if="$slots['header-actions'] || hasClientPicker"
        #actions>
        <slot name="header-actions" />
        <span
          v-if="$slots['header-actions'] && hasClientPicker"
          aria-hidden="true"
          class="request-card-header-divider" />
        <!--
          Multiple clients: render a dropdown to switch between them. The picker keeps its label on
          one line and gives no room away: whatever is beside it does. Only a label wider than the
          whole card ends in an ellipsis, and the name of the button still says it in full. (No
          comment inside the slot: the popover hands its props to the one element the slot renders.)
        -->
        <ScalarCombobox
          v-if="hasClientPicker && clientCount > 1"
          v-slot="{ open }"
          class="max-h-80"
          :filterFn="filterClientsByQuery"
          :inputLabel="clientSearchLabel"
          :modelValue="localSelectedClient"
          :options="clients"
          placement="bottom-end"
          teleport
          @update:modelValue="selectClient($event as ClientOption)">
          <ScalarButton
            :aria-label="clientPickerAriaLabel"
            class="text-c-2 hover:text-c-1 flex h-full w-fit max-w-full shrink-0 gap-1.5 px-0.5 py-0 text-base font-normal"
            data-testid="client-picker"
            variant="ghost">
            <span class="truncate">{{ localSelectedClient?.title }}</span>
            <!--
              Follow this picker's own state. The `ui-open:` variant also matches any open
              Headless UI ancestor, such as an expanded operation in the classic layout.
            -->
            <ScalarIconCaretDown
              class="mt-px size-3 transition-transform duration-100"
              :class="{ 'rotate-180': open }"
              weight="bold" />
          </ScalarButton>
        </ScalarCombobox>
        <!-- Single client: just show its label, no need for a dropdown -->
        <span
          v-else-if="hasClientPicker"
          class="text-c-2 flex h-full w-fit max-w-full shrink-0 items-center px-0.5 py-0 text-base font-normal"
          data-testid="client-picker">
          <span class="truncate">{{ localSelectedClient?.title }}</span>
        </span>
      </template>
    </ScalarCardHeader>

    <!-- One line until opened, like the response description in the response card footer -->
    <ScalarMarkdownSummary
      v-if="exampleDescription"
      :key="localExampleKey"
      ref="example-description"
      :aria-label="
        isExampleDescriptionScrollable ? exampleDescriptionLabel : undefined
      "
      class="request-card-example-description"
      :role="isExampleDescriptionScrollable ? 'group' : undefined"
      :tabindex="isExampleDescriptionScrollable ? 0 : undefined"
      :value="exampleDescription" />

    <!-- Code snippet -->
    <ScalarCardSection class="request-editor-section custom-scroll p-0">
      <ExternalExampleStatus
        v-if="externalExamples.pending.value"
        :failed="externalExamples.failed.value"
        @retry="externalExamples.retry" />
      <div
        v-else-if="generatedCode === null"
        class="text-c-2 p-4"
        role="status">
        {{ codeSampleUnavailable }}
      </div>
      <div
        v-else
        :id="`${id}-example`"
        class="code-snippet group/code-block relative">
        <ScalarCodeBlock
          v-if="!shouldVirtualize"
          class="h-full bg-transparent"
          :content="displayCode ?? ''"
          :copyContent="copyCode"
          :hideCredentials="secretCredentials"
          :label="codeSampleAriaLabel"
          :lang="codeBlockLanguage"
          lineNumbers />
        <template v-else>
          <ScalarCodeBlockCopy
            :aria-controls="`${id}-virtual-code`"
            class="scalar-code-copy absolute top-2.5 right-2.5 z-1"
            :content="generatedCode"
            :lang="codeBlockLanguage" />
          <ScalarVirtualText
            :id="`${id}-virtual-code`"
            aria-label="Request code sample"
            containerClass="custom-scroll scalar-code-block flex flex-1 max-h-screen"
            contentClass="language-plaintext whitespace-pre font-code text-base p-2"
            :lineHeight="20"
            role="region"
            :text="displayCode ?? ''" />
        </template>
      </div>
    </ScalarCardSection>

    <!-- Footer -->
    <ScalarCardFooter
      v-if="showFooterExamplePicker || $slots.footer || $slots['footer-start']"
      class="request-card-footer"
      :class="{
        'request-card-footer--wraps':
          showFooterExamplePicker || $slots['footer-start'],
      }">
      <!-- Example picker -->
      <div
        v-if="showFooterExamplePicker"
        class="request-card-footer-addon">
        <ExamplePicker
          :examples="requestPickerExamples"
          :label="examplePickerLabel"
          :modelValue="localExampleKey"
          @update:modelValue="selectExample" />
      </div>
      <!-- Otherwise the start of the footer is free for the caller -->
      <div
        v-else-if="$slots['footer-start']"
        class="request-card-footer-start">
        <slot name="footer-start" />
      </div>

      <!-- Footer -->
      <slot
        :exampleName="localExampleKey"
        name="footer" />
    </ScalarCardFooter>
  </ScalarCard>

  <!-- Without a code sample, keep the heading and any caller-provided actions. -->
  <ScalarCard
    v-else-if="fallback"
    class="request-card dark-mode"
    :label="cardLabel">
    <ScalarCardSection class="request-card-simple bg-transparent shadow-none">
      <div class="request-header">
        <span
          v-if="title"
          class="request-card-title"
          >{{ title }}</span
        >
        <template v-else>
          <HttpMethod
            as="span"
            class="request-method"
            :method="method" />
          <slot name="header" />
        </template>
      </div>
      <div
        v-if="$slots.footer"
        class="request-card-actions relative max-w-full">
        <slot
          :exampleName="localExampleKey"
          name="footer" />
      </div>
    </ScalarCardSection>
  </ScalarCard>
</template>
<style scoped>
.request-card {
  color: var(--scalar-color-1);
  font-size: var(--scalar-font-size-3);
}
.request-method {
  font-family: var(--scalar-font-code);
  margin-right: 6px;
}
/*
 * The title and example picker share the room left by the controls at the end of the header: what
 * the caller adds, such as the authentication, and the client picker. A long translated title wraps
 * inside that room, and a long example name truncates inside its button. The room has a floor,
 * enough for "Request", the separator and the picker's own 48px: on a narrow card the controls move
 * onto a line of their own, as they do in any card header, instead of squeezing the title down to a
 * letter per line.
 */
.request-card-header--titled :deep(.scalar-card-header-title) {
  display: flex;
  flex: 1 1 0;
  align-items: center;
  min-width: min(100%, 120px);
}
/*
 * Without the example picker the floor is the longest word of the title itself, so the controls stay
 * beside any title that fits, whatever its language and font, and move down only for one that does
 * not. The cap stops a word wider than the card from widening the header: that word breaks instead.
 * A browser without `:has()` keeps the fixed floor above, which only moves the controls down sooner.
 */
.request-card-header--titled
  :deep(.scalar-card-header-title:not(:has(.request-card-title-picker))) {
  min-width: auto;
  max-width: 100%;
}
/*
 * Controls that move onto a line of their own keep the height of the header's line. Beside the
 * title the line stretches them to it, but a client picker alone on its line would otherwise be only
 * as tall as its text. Each control keeps its label on one line (see the picker, and the
 * authentication the operation adds), so the line never grows past this either.
 */
.request-card-header--titled :deep(.scalar-card-header-title + *) {
  flex-shrink: 0;
  min-height: 22px;
}
/*
 * A word breaks only when it is wider than its line, so the floor above holds whole words. Chinese
 * and Japanese text may otherwise break between any two characters, which would let a two-character
 * title stack one character per line instead of moving the controls down.
 */
.request-card-title {
  min-width: 0;
  overflow-wrap: break-word;
  word-break: keep-all;
}
.request-card-title-separator {
  flex-shrink: 0;
  margin-inline-start: 6px;
  color: var(--scalar-color-3);
}
/*
 * The line between what the caller adds and the client picker, as tall as the lines in the row of
 * actions beside the request bar. With the pickers' own padding, the text on either side keeps
 * 8px from it.
 */
.request-card-header-divider {
  flex-shrink: 0;
  align-self: center;
  width: 1px;
  height: 16px;
  margin-inline: 6px;
  background: var(--scalar-border-color);
}
/* The picker's own padding would make the header taller than one without a picker */
.request-card-header--titled :deep(.request-card-title-picker) {
  /* Start with room for a short label and caret so a long example name cannot squeeze the title. */
  flex: 1 1 0%;
  min-width: min(100%, 48px);
  max-width: max-content;
  margin-block: -3px;
  padding-inline: 6px;
}
/*
 * The example description sits on the card between the header and the code, below a rule that
 * closes off the header. The text lines up with the header's 12px. The plain border color nearly
 * disappears on the light card backdrop, so the rule leans a little toward the text color.
 */
.request-card-example-description {
  flex-shrink: 0;
  padding: 6px 12px 8px;
  border-top: var(--scalar-border-width) solid
    color-mix(in srgb, var(--scalar-border-color), var(--scalar-color-1) 10%);
  font-size: var(--scalar-small);
  color: var(--scalar-color-2);
  /*
   * An opened description stays compact and scrolls, like the response description, so it cannot
   * squeeze the code below it out of a card with a capped height. Four lines plus the padding.
   */
  max-height: calc(4lh + 14px);
  overflow-y: auto;
}
.request-card-example-description:focus-visible {
  outline-color: var(--scalar-focus-color);
}
.request-card-footer {
  display: flex;
  justify-content: flex-end;
  padding: 6px;
  flex-shrink: 0;
  position: relative;
}
/*
 * The example picker or footer-start content keeps room for itself; when the footer is too narrow
 * for everything, the end controls wrap onto a second line instead of squeezing or covering it.
 */
.request-card-footer--wraps {
  flex-wrap: wrap;
  row-gap: 4px;
}
.request-card-footer-start {
  display: flex;
  align-items: center;
  flex: 1 0 auto;
}
/*
 * The picker asks for its example name's width, capped at 7em (about eight characters), so on a
 * narrow card the end controls wrap rather than squeeze the name out of view. The cap keeps a long
 * name truncating beside them on wider cards, as before. The picker never grows past its name, and
 * the end margin holds it at the start of the line.
 */
.request-card-footer-addon {
  display: flex;
  align-items: center;

  flex: 1 1 7em;
  min-width: 0;
  max-width: max-content;
  margin-inline-end: auto;
}
.request-editor-section {
  display: flex;
  flex: 1;
}
/*
 * A long sample is drawn as virtual text with its own copy button rather than a code block, so
 * that button gets the same raised fill a code block gives its button on a card's surface.
 */
.code-snippet > .scalar-code-copy {
  background: var(--scalar-card-surface-raised, var(--scalar-background-2));
}
.request-card-simple {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  padding: 8px 8px 8px 12px;

  font-size: var(--scalar-small);
}
.request-header {
  /* Give spare inline space to the path, while actions fill their own row after wrapping. */
  flex: 999 1 auto;
  min-width: 0;
  overflow-wrap: anywhere;
}
.request-card-actions {
  flex: 1 0 auto;
}
.code-snippet {
  display: flex;
  flex-direction: column;
  width: 100%;
}
</style>
