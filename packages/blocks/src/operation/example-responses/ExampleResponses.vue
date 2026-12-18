<script lang="ts" setup>
import { ExamplePicker } from '../../code-example'
import { ExternalExampleStatus, ScreenReader } from '../../shared'
import {
  ScalarCard,
  ScalarCardFooter,
  ScalarCardSection,
} from '@scalar/components/card'
import { ScalarMarkdownSummary } from '@scalar/components/markdown'
import { plainTextFromMarkdown } from '@scalar/markdown'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import {
  useExampleVisibility,
  useExternalExamples,
} from '@scalar/workspace-store/helpers/use-external-examples'
import {
  getExample,
  type XmlDiagnostic,
} from '@scalar/workspace-store/request-example'
import type {
  MediaTypeObject,
  ResponsesObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { useResizeObserver } from '@vueuse/core'
import {
  computed,
  ref,
  useId,
  useTemplateRef,
  watch,
  type ComponentPublicInstance,
} from 'vue'

import ExampleSchema from './ExampleSchema.vue'
import { useLocalization } from '../localization'
import { resolveMediaType } from '../helpers/resolve-media-type'

import ExampleResponse from './ExampleResponse.vue'
import ExampleResponseTab from './ExampleResponseTab.vue'
import ExampleResponseTabList from './ExampleResponseTabList.vue'
import { getExampleContent } from './helpers/get-example-content'
import { getExampleLanguage } from './helpers/get-example-language'
import { getResponseVariants } from './helpers/get-response-variants'
import { getExampleResponseStatusCodes } from './helpers/has-response-content'
import { resolveResponseExampleKey } from './helpers/resolve-response-example-key'

const {
  responses,
  selectedExample,
  hasExplicitRequestExample,
  eventBus,
  selectedContentTypes,
  openapiVersion,
  jsonSchemaDialect,
} = defineProps<{
  openapiVersion?: string
  /** Document-level JSON Schema dialect used when generating array `contains` examples. */
  jsonSchemaDialect?: string
  responses: ResponsesObject
  /**
   * The document-wide selected example key. Honored only when the current response defines an
   * example with the same key, so response example pickers stay in sync between operations without
   * blanking out responses that do not share that key.
   */
  selectedExample?: string
  /** An explicit request picker choice takes precedence over passive response changes. */
  hasExplicitRequestExample?: boolean
  /** Event bus, used to broadcast the selected example so other operations can follow */
  eventBus?: WorkspaceEventBus
  /**
   * Selected response content type per status code, mirrored from the response list on the left
   * so the displayed example matches the chosen content type. Keyed by status code (e.g. "200").
   */
  selectedContentTypes?: Record<string, string>
}>()
const emit = defineEmits<{
  selectExample: [selection: { key: string }]
}>()
const { translate } = useLocalization()

const id = useId()

const statusCodesWithContent = computed(() =>
  getExampleResponseStatusCodes(responses),
)

const selectedResponseCode = ref<string | undefined>(
  statusCodesWithContent.value[0],
)
const selectedResponseIndex = computed<number>(() =>
  statusCodesWithContent.value.indexOf(selectedResponseCode.value ?? ''),
)

watch(statusCodesWithContent, (codes, previousCodes) => {
  const selectedCode = selectedResponseCode.value ?? ''
  if (codes.includes(selectedCode)) {
    return
  }

  // Keep the previous tab position when the selected response is removed.
  const previousIndex = previousCodes.indexOf(selectedCode)
  const fallbackIndex = Math.max(0, Math.min(previousIndex, codes.length - 1))
  selectedResponseCode.value = codes[fallbackIndex]
})

const currentResponse = computed(() =>
  getResolvedRef(responses?.[selectedResponseCode.value ?? '']),
)

const responseFooter = useTemplateRef('response-footer')
const footerElement = computed<HTMLElement | undefined>(
  () => responseFooter.value?.$el,
)
const isDescriptionScrollable = ref(false)

/** Keep clipped descriptions reachable in browsers that do not focus scroll containers. */
const checkDescriptionOverflow = (): void => {
  const footer = footerElement.value
  isDescriptionScrollable.value = Boolean(
    footer &&
    currentResponse.value?.description &&
    footer.scrollHeight > footer.clientHeight,
  )
}

useResizeObserver(footerElement, checkDescriptionOverflow)
watch(
  [footerElement, () => currentResponse.value?.description],
  checkDescriptionOverflow,
  { flush: 'post' },
)

/**
 * Response tabs with plain-text status meanings for screen readers.
 *
 * The tabs show bare numbers, so their meaning is only available to someone
 * who already knows the code. The 3.2 `summary` is preferred because it is
 * meant to be short; `description` is the fallback older documents carry.
 */
const responseTabs = computed<{ statusCode: string; meaning: string }[]>(() =>
  statusCodesWithContent.value.map((statusCode) => {
    const response = getResolvedRef(responses?.[statusCode])
    return {
      statusCode,
      meaning:
        response?.summary || plainTextFromMarkdown(response?.description ?? ''),
    }
  }),
)

const currentContentType = computed<string>(
  () =>
    resolveMediaType(
      currentResponse.value?.content,
      selectedContentTypes?.[selectedResponseCode.value ?? ''],
    ) ?? '',
)

const currentResponseContent = computed<MediaTypeObject | undefined>(
  () => currentResponse.value?.content?.[currentContentType.value],
)

const responseExampleKeys = computed(() =>
  Object.keys(currentResponseContent.value?.examples ?? {}),
)
const hasMultipleExamples = computed(() => responseExampleKeys.value.length > 1)

const selectedExampleKey = ref(
  resolveResponseExampleKey(responseExampleKeys.value, selectedExample),
)

watch(
  [
    selectedResponseCode,
    currentContentType,
    responseExampleKeys,
    () => selectedExample,
  ],
  (
    [code, contentType, keys, preferred],
    [previousCode, previousContentType],
  ) => {
    const key = resolveResponseExampleKey(
      keys,
      preferred,
      selectedExampleKey.value,
    )
    selectedExampleKey.value = key

    // Live edits refresh the response card without changing the request.
    if (
      key &&
      !hasExplicitRequestExample &&
      (code !== previousCode || contentType !== previousContentType)
    ) {
      emit('selectExample', { key })
    }
  },
)

/** Select an example and sync the choice across the document so other operations follow */
const selectExample = (key: string) => {
  selectedExampleKey.value = key
  emit('selectExample', { key })
  eventBus?.emit('workspace:update:selected-example', key)
}

/** Get the current example to display */
const selectedExampleObject = computed(() => {
  if (!currentResponseContent.value) {
    return undefined
  }

  // When multiple examples exist and one is selected, we access it directly
  if (hasMultipleExamples.value && selectedExampleKey.value) {
    return getResolvedRef(
      currentResponseContent.value.examples?.[selectedExampleKey.value],
    )
  }

  // Otherwise, we use getExample with an undefined exampleKey to handle fallbacks
  return getExample(
    { content: { response: currentResponseContent.value } },
    undefined,
    'response',
  )
})

const changeTab = (index: number): void => {
  const code = statusCodesWithContent.value[index]
  if (code !== undefined) {
    selectedResponseCode.value = code
  }
}

const card = ref<ComponentPublicInstance | null>(null)
const visible = useExampleVisibility(card)
const showSchema = ref(false)
const externalExamples = useExternalExamples(
  () => [selectedExampleObject.value],
  () => visible.value && !showSchema.value,
)
const currentExample = computed(() =>
  externalExamples.resolve(selectedExampleObject.value),
)
/** Explicit examples take precedence over generated schema variants. */
const responseVariants = computed(() =>
  currentExample.value === undefined
    ? getResponseVariants(currentResponseContent.value)
    : undefined,
)
const selectedVariantKey = ref('')
const currentVariantKey = computed(() => {
  const variants = responseVariants.value
  return variants && Object.hasOwn(variants.examples, selectedVariantKey.value)
    ? selectedVariantKey.value
    : (variants?.defaultKey ?? '')
})

// A selection belongs to this response and content type, not the next tab.
watch(
  [
    selectedResponseCode,
    currentResponse,
    currentContentType,
    currentResponseContent,
  ],
  () => {
    selectedVariantKey.value = ''
  },
  { flush: 'sync' },
)

const exampleResult = computed(() => {
  let error: XmlDiagnostic | undefined
  let language = getExampleLanguage(currentContentType.value)
  const content = externalExamples.pending.value
    ? undefined
    : getExampleContent(currentResponseContent.value, currentExample.value, {
        contentType: currentContentType.value,
        compositionSelection: responseVariants.value
          ? {
              [responseVariants.value.composition]: Number(
                currentVariantKey.value,
              ),
            }
          : undefined,
        openapiVersion,
        jsonSchemaDialect,
        onLanguage: (value) => {
          language = value
        },
        onDiagnostic: (diagnostic) => {
          if (diagnostic.severity === 'error' && !error) {
            error = diagnostic
          }
        },
      })
  return { content, error, language }
})
const exampleContent = computed(() => exampleResult.value.content)
</script>
<template>
  <ScalarCard
    v-if="statusCodesWithContent.length"
    ref="card"
    :aria-label="translate('response.exampleResponses')"
    class="response-card"
    role="region">
    <ExampleResponseTabList
      :selectedIndex="selectedResponseIndex"
      @change="changeTab">
      <ExampleResponseTab
        v-for="{ statusCode, meaning } in responseTabs"
        :key="statusCode"
        :aria-controls="id">
        <ScreenReader>{{ translate('response.status') }}:</ScreenReader>
        {{ statusCode }}
        <ScreenReader v-if="meaning">
          {{ meaning }}
        </ScreenReader>
      </ExampleResponseTab>

      <template #actions>
        <label
          v-if="
            currentResponseContent?.schema ?? currentResponseContent?.itemSchema
          "
          class="scalar-card-checkbox">
          {{ translate('response.showSchema') }}
          <input
            v-model="showSchema"
            :aria-controls="id"
            class="scalar-card-checkbox-input"
            type="checkbox" />
          <span class="scalar-card-checkbox-checkmark" />
        </label>
      </template>
    </ExampleResponseTabList>
    <ScalarCardSection class="grid flex-1">
      <!-- Schema -->
      <template
        v-if="
          showSchema &&
          (currentResponseContent?.schema ?? currentResponseContent?.itemSchema)
        ">
        <ExampleSchema
          v-if="currentResponseContent?.schema"
          :id="id"
          :schema="currentResponseContent.schema" />
        <template v-if="currentResponseContent?.itemSchema">
          <p class="text-c-2 px-3 pt-2 text-sm">
            {{ translate('common.streamItem') }}
          </p>
          <ExampleSchema
            :id="`${id}-item`"
            :schema="currentResponseContent.itemSchema" />
        </template>
      </template>

      <ExternalExampleStatus
        v-else-if="externalExamples.pending.value"
        :failed="externalExamples.failed.value"
        @retry="externalExamples.retry" />
      <!-- Example -->
      <ExampleResponse
        v-else
        :id="id"
        :content="exampleContent"
        :contentType="currentContentType"
        :example="currentExample"
        :generationError="exampleResult.error"
        :jsonSchemaDialect
        :language="exampleResult.language"
        :openapiVersion
        :pending="externalExamples.pending.value"
        :response="currentResponseContent" />
    </ScalarCardSection>
    <ScalarCardFooter
      v-if="
        currentResponse?.summary ||
        currentResponse?.description ||
        hasMultipleExamples ||
        responseVariants
      "
      ref="response-footer"
      :aria-label="
        isDescriptionScrollable ? translate('common.description') : undefined
      "
      class="response-card-footer"
      :role="isDescriptionScrollable ? 'group' : undefined"
      :tabindex="isDescriptionScrollable ? 0 : undefined">
      <ExamplePicker
        v-if="hasMultipleExamples"
        class="response-example-selector px-0"
        :examples="currentResponseContent?.examples"
        :label="translate('response.exampleResponses')"
        :modelValue="selectedExampleKey"
        @update:modelValue="selectExample" />
      <ExamplePicker
        v-if="responseVariants && !showSchema"
        :aria-label="translate('schema.schema')"
        class="response-example-selector px-0"
        data-testid="response-variant-picker"
        :examples="responseVariants.examples"
        :modelValue="currentVariantKey"
        @update:modelValue="selectedVariantKey = $event" />
      <div class="response-description">
        <!-- Short summary of the response (OpenAPI 3.2) -->
        <div
          v-if="currentResponse?.summary"
          class="response-description-summary text-c-1">
          {{ currentResponse.summary }}
        </div>
        <!-- One line until opened, like the example description in the request card -->
        <ScalarMarkdownSummary
          v-if="currentResponse?.description"
          :key="selectedResponseCode"
          class="response-description-markdown"
          :value="currentResponse.description" />
      </div>
    </ScalarCardFooter>
  </ScalarCard>
</template>

<style scoped>
.response-card {
  font-size: var(--scalar-font-size-3);
}

.response-card-footer {
  display: flex;
  flex-direction: row-reverse;
  flex-wrap: wrap;
  justify-content: start;
  flex-shrink: 0;
  padding: 7px 12px;
  column-gap: 8px;
}
.response-card-footer:focus-visible {
  outline-color: var(--scalar-focus-color);
}
/* ExamplePicker forwards the class to its nested button. */
.response-card-footer :deep(.response-example-selector) {
  height: auto;
}
.response-description {
  font-size: var(--scalar-small);
  color: var(--scalar-color-2);

  box-sizing: border-box;

  /* Share the row with the pickers while there is room, so the one line can truncate beside them */
  flex: 1 1 192px;
  min-width: 0;
  /*
   * An opened description stays compact and the footer scrolls through the rest. The cap is on the
   * whole block rather than the text, so the text never runs underneath the button that closes it.
   */
  max-height: 4lh;
}

.response-description-markdown :deep(*) {
  margin: 0;
}
.schema-type {
  font-size: var(--scalar-micro);
  color: var(--scalar-color-2);
  font-weight: var(--scalar-semibold);
  background: var(--scalar-background-3);
  padding: 2px 4px;
  border-radius: 4px;
  margin-right: 4px;
}
.schema-example {
  font-size: var(--scalar-micro);
  color: var(--scalar-color-2);
  font-weight: var(--scalar-semibold);
}

.example-response-tab {
  display: block;
  margin: 6px;
}

.scalar-card-checkbox {
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  min-height: 17px;
  cursor: pointer;
  user-select: none;
  font-size: var(--scalar-small);
  font-weight: var(--scalar-font-normal);
  color: var(--scalar-color-2);
  width: fit-content;
  white-space: nowrap;
  gap: 6px;
  padding: 7px 6px;
}
.scalar-card-checkbox:has(.scalar-card-checkbox-input:focus-visible)
  .scalar-card-checkbox-checkmark {
  outline: 1px solid var(--scalar-focus-color);
}
.scalar-card-checkbox:hover {
  color: var(--scalar-color--1);
}
.scalar-card-checkbox .scalar-card-checkbox-input {
  position: absolute;
  opacity: 0;
  cursor: pointer;
  height: 0;
  width: 0;
}

.scalar-card-checkbox-checkmark {
  height: 16px;
  width: 16px;
  border-radius: var(--scalar-radius);
  background-color: transparent;
  background-color: var(--scalar-background-3);
  box-shadow: inset 0 0 0 var(--scalar-border-width) var(--scalar-border-color);
}
.scalar-card-checkbox:has(.scalar-card-checkbox-input:checked) {
  color: var(--scalar-color-1);
  font-weight: var(--scalar-semibold);
}

.scalar-card-checkbox
  .scalar-card-checkbox-input:checked
  ~ .scalar-card-checkbox-checkmark {
  background-color: var(--scalar-button-1);
  box-shadow: none;
}

.scalar-card-checkbox-checkmark:after {
  content: '';
  position: absolute;
  display: none;
}

.scalar-card-checkbox
  .scalar-card-checkbox-input:checked
  ~ .scalar-card-checkbox-checkmark:after {
  display: block;
}

.scalar-card-checkbox .scalar-card-checkbox-checkmark:after {
  right: 11.5px;
  top: 12.5px;
  width: 5px;
  height: 9px;
  border: solid 1px var(--scalar-button-1-color);
  border-width: 0 1.5px 1.5px 0;
  transform: rotate(45deg);
}
</style>
