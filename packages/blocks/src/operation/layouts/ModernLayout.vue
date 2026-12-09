<script setup lang="ts">
import { CodeExample } from '../../code-example'
import {
  REQUEST_BODY_COMPOSITION_INDEX_SYMBOL,
  type RequestBodyCompositionSelection,
  type SchemaRenderingProps,
} from '../../schema'
import { ScalarErrorBoundary } from '@scalar/components/error-boundary'
import { ScalarMarkdown } from '@scalar/components/markdown'
import { ScalarIconWebhooksLogo } from '@scalar/icons'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type { SecuritySchemeObjectSecret } from '@scalar/workspace-store/request-example'
import type {
  OpenApiDocument,
  OperationObject,
  ServerObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { useResizeObserver } from '@vueuse/core'
import { computed, provide, ref, useId, useTemplateRef } from 'vue'

import Anchor from '../../shared/Anchor.vue'
import { Badge, ExternalDocs } from '../../shared'
import LinkList from '../../shared/LinkList.vue'
import OperationPath from '../../shared/OperationPath.vue'
import SectionHeaderTag from '../../shared/SectionHeaderTag.vue'
import Section from './Section.vue'
import SectionContent from './SectionContent.vue'
import { useDocumentOutline } from '../../shared/use-document-outline'
import { ExampleResponses } from '../example-responses'
import { useLocalization } from '../localization'
import Callbacks from '../components/callbacks/Callbacks.vue'
import CopyMarkdownButton from '../components/CopyMarkdownButton.vue'
import OperationParameters from '../components/OperationParameters.vue'
import OperationResponses from '../components/OperationResponses.vue'
import OperationTags from '../components/OperationTags.vue'
import SecurityRequirementBadge from '../components/SecurityRequirementBadge.vue'
import type { RequiredSecurity } from '../helpers/get-required-security'
import { isOnSameLine } from '../helpers/is-on-same-line'
import {
  getOperationStability,
  getOperationStabilityColor,
  isOperationDeprecated,
} from '../helpers/operation-stability'
import type { OperationRendererProps } from '../types'
import { useOperationMediaTypes } from '../use-operation-media-types'
import { useOperationResponseExample } from '../use-operation-response-example'
import { getXKeysFromObject } from '../../shared/get-x-keys-from-object'
import { OperationSpecificationExtension } from '../components/OperationSpecificationExtension'
import { usePathsExtensions } from '../../shared/use-paths-extensions'
import TestRequestButton from '../components/TestRequestButton.vue'
import { filterXBadges } from '../../shared/filter-x-badges'
import XBadges from '../../shared/XBadges.vue'

const {
  anchorCopyStatus,
  clientOptions,
  embedded = false,
  specificationExtension = OperationSpecificationExtension,
  document,
  eventBus,
  isWebhook,
  method,
  operation,
  options,
  path,
  pathValue,
  requiredSecurity,
  selectedServer,
  selectedSecuritySchemes,
  selectedClient,
  selectedExample,
} = defineProps<
  Omit<
    OperationRendererProps,
    'document' | 'server' | 'securitySchemes' | 'authStore'
  > & {
    /** Operation object with path params */
    operation: OperationObject
    /** The selected server for the operation */
    selectedServer: ServerObject | null
    /** The selected security schemes for the operation */
    selectedSecuritySchemes: SecuritySchemeObjectSecret[]
    /** Required/optional security state for the badge next to the path */
    requiredSecurity: RequiredSecurity
    /** The document the operation belongs to, used to resolve schema references for display */
    document?: OpenApiDocument
    /** Whether the layout sits in its own embedding container. */
    embedded?: boolean
    /** Inline clipboard result for the standalone block. */
    anchorCopyStatus?: string
  } & SchemaRenderingProps
>()
defineSlots<{
  actions?: () => unknown
  askAgent?: () => unknown
}>()

const { translate } = useLocalization()

const openapiVersion = computed<string | undefined>(
  () => document?.['x-original-oas-version'] || document?.openapi,
)

const operationTitle = computed(() => operation.summary || path || '')

const labelId = useId()

const pathsExtensions = usePathsExtensions(() => document?.paths)
const pathExtensions = computed(() => getXKeysFromObject(pathValue))

const operationExtensions = computed(() => getXKeysFromObject(operation))

/**
 * Badges placed after the title sit in the action row, left of the auth badge.
 * On their own row above the title they floated far from both the title and
 * the operation details they describe, such as a required scope.
 */
const hasAfterBadges = computed(
  () => filterXBadges(operation['x-badges'], 'after').length > 0,
)

/** A divider separates the after badges from the auth badge when both show */
const hasDivider = computed(
  () => hasAfterBadges.value && requiredSecurity.state !== 'none',
)

const actionRowRef = useTemplateRef<HTMLElement>('actionRow')
const afterBadgesRef = useTemplateRef<HTMLElement>('afterBadges')
const authRef = useTemplateRef<HTMLElement>('auth')

/**
 * Whether the auth badge shares a line with the after badges. The action row
 * wraps in narrow columns, and a divider at the start or end of a line would
 * separate nothing. CSS cannot tell which line a flex item landed on, so we
 * measure.
 *
 * It starts hidden, so server-rendered HTML never shows a divider on a wrapped
 * row. In the browser the first measurement lands before the first paint.
 */
const isAuthBesideBadges = ref(false)

/**
 * The row alone is not enough to watch: once it wraps it can keep its size
 * while items move between its lines, for example when a badge name changes.
 * Whether the auth badge fits beside the badges depends on these three widths.
 */
useResizeObserver(
  () =>
    hasDivider.value
      ? [actionRowRef.value, afterBadgesRef.value, authRef.value]
      : [],
  () => {
    const badges = afterBadgesRef.value?.getBoundingClientRect()
    const auth = authRef.value?.getBoundingClientRect()
    if (!badges || !auth) {
      return
    }
    isAuthBesideBadges.value = isOnSameLine(badges, auth)
  },
)

const { selectedRequestBodyContentType, selectedResponseContentTypes } =
  useOperationMediaTypes(() => operation)

const {
  defaultResponseExample,
  responseExampleSelection,
  resolvedExampleKey,
  hasExplicitRequestExample,
  selectRequestExample,
  selectResponseExample,
} = useOperationResponseExample(
  () => operation.responses,
  () => selectedExample,
  () => selectedResponseContentTypes.value,
)

/** Selected request body oneOf/anyOf variants; synced with schema dropdowns and code sample */
const requestBodyCompositionSelection = ref<RequestBodyCompositionSelection>({})

const requestBodyCompositionSelectionForCodeSample = computed(
  (): RequestBodyCompositionSelection => ({
    ...requestBodyCompositionSelection.value,
  }),
)

const requestBodyCompositionSelectionKey = computed(() =>
  JSON.stringify(requestBodyCompositionSelectionForCodeSample.value),
)

provide(REQUEST_BODY_COMPOSITION_INDEX_SYMBOL, requestBodyCompositionSelection)

const { level: headingLevel } = useDocumentOutline('operation')
</script>

<template>
  <Section
    :id="id"
    :aria-labelledby="labelId"
    :class="{ 'operation-embedded': embedded }"
    data-scalar-operation
    :hideDivider="embedded"
    :label="operationTitle"
    tabindex="-1"
    @intersecting="() => eventBus?.emit('intersecting:nav-item', { id })">
    <SectionContent>
      <!-- Badges -->
      <div class="flex flex-row justify-between gap-1">
        <div class="flex flex-wrap gap-1">
          <!-- Operation ID -->
          <Badge v-if="options?.showOperationId && operation.operationId">
            {{ operation.operationId }}
          </Badge>
          <!-- Stability badge -->
          <Badge
            v-if="getOperationStability(operation)"
            class="capitalize"
            :class="getOperationStabilityColor(operation)">
            {{ getOperationStability(operation) }}
          </Badge>
          <!-- Webhook badge -->
          <Badge
            v-if="isWebhook"
            class="font-code text-green flex w-fit items-center justify-center gap-1">
            <ScalarIconWebhooksLogo weight="bold" />
            {{ translate('operation.webhook') }}
          </Badge>
          <OperationTags
            :document
            :tags="operation.tags" />
          <!-- x-badges before -->
          <XBadges
            :badges="operation['x-badges']"
            position="before" />
        </div>
      </div>
      <div class="operation-layout">
        <!-- Title -->
        <div
          class="operation-title"
          :class="isOperationDeprecated(operation) && 'deprecated'">
          <Anchor
            @copyAnchorUrl="() => eventBus?.emit('copy-url:nav-item', { id })">
            <SectionHeaderTag
              :id="labelId"
              :level="headingLevel">
              {{ operationTitle }}
            </SectionHeaderTag>
          </Anchor>
          <div
            v-if="anchorCopyStatus !== undefined"
            class="text-c-2 text-sm"
            :class="{ 'sr-only': !anchorCopyStatus }"
            role="status">
            {{ anchorCopyStatus }}
          </div>
        </div>

        <!-- Operation actions -->
        <div
          ref="actionRow"
          class="operation-auth narrow:mb-1 mb-1.5 flex min-h-8 flex-wrap items-center gap-x-3 gap-y-2">
          <!-- x-badges after -->
          <div
            v-if="hasAfterBadges"
            ref="afterBadges"
            class="operation-after-badges flex min-w-0 flex-wrap items-center gap-1 wrap-anywhere">
            <XBadges
              :badges="operation['x-badges']"
              position="after" />
          </div>
          <div
            v-if="requiredSecurity.state !== 'none'"
            ref="auth"
            class="relative flex items-center">
            <!--
              The auth label is plain text, so a line keeps it from reading as
              one more badge. It sits in the gap, out of the flow, so hiding it
              never moves anything.
            -->
            <span
              v-if="hasDivider"
              v-show="isAuthBesideBadges"
              aria-hidden="true"
              class="operation-badges-divider bg-border absolute inset-y-0 -start-[calc(var(--spacing)*1.5+0.5px)] my-auto h-4 w-px" />
            <SecurityRequirementBadge :requiredSecurity />
          </div>
          <slot
            v-if="$slots.actions"
            name="actions" />
          <CopyMarkdownButton
            v-else-if="document"
            :document
            :inlineError="embedded"
            :isWebhook
            :method
            :path />
        </div>

        <!-- Description -->
        <div class="operation-description">
          <component
            :is="specificationExtension"
            v-if="!isWebhook"
            :showExtensions="options.showExtensions"
            :value="pathsExtensions" />
          <component
            :is="specificationExtension"
            v-if="!isWebhook"
            :showExtensions="options.showExtensions"
            :value="pathExtensions" />

          <component
            :is="specificationExtension"
            :showExtensions="options.showExtensions"
            :value="operationExtensions" />
          <ScalarMarkdown
            :anchorPrefix="id"
            :aria-label="translate('common.description')"
            role="group"
            transformType="heading"
            :value="operation.description"
            withAnchors
            withImages />
        </div>

        <!--
          Parameters, request body, responses and callbacks.

          This block is kept before the examples in source order on purpose: the
          request body schema (via SchemaComposition) seeds the shared
          requestBodyCompositionSelection on mount, which drives the
          CodeExample's :key. Mounting the details first means the code
          sample reads the final key on its first render and is never remounted —
          a remount would reset the selected client and tear down an open client
          picker. The grid (see grid-template-areas below) still paints the
          examples on the right, independent of this source order.
        -->
        <div class="operation-details">
          <OperationParameters
            v-model:selectedContentType="selectedRequestBodyContentType"
            :breadcrumb="[id]"
            :document
            :eventBus
            :expansion="expansion"
            :options
            :parameters="operation.parameters"
            :requestBody="getResolvedRef(operation.requestBody)"
            :scrollTargetId="scrollTargetId"
            :specificationExtension="specificationExtension" />
          <OperationResponses
            v-model:selectedContentTypes="selectedResponseContentTypes"
            :breadcrumb="[id]"
            :collapsableItems="!options.expandAllResponses"
            :document
            :eventBus
            :expansion="expansion"
            :options
            :responses="operation.responses"
            :scrollTargetId="scrollTargetId"
            :specificationExtension="specificationExtension" />

          <!-- Callbacks -->
          <ScalarErrorBoundary>
            <Callbacks
              v-if="operation.callbacks"
              :breadcrumb="[id]"
              :callbacks="operation.callbacks"
              class="mt-6"
              :document
              :eventBus
              :expansion="expansion"
              :options
              :path
              :scrollTargetId="scrollTargetId"
              :specificationExtension="specificationExtension" />
          </ScalarErrorBoundary>
        </div>

        <!-- Example request and responses -->
        <div class="examples">
          <!-- External Docs -->
          <LinkList v-if="operation.externalDocs">
            <ExternalDocs :value="operation.externalDocs" />
          </LinkList>

          <!-- New Example Request -->
          <ScalarErrorBoundary>
            <CodeExample
              :key="requestBodyCompositionSelectionKey"
              class="operation-request-example"
              :clientOptions
              :clientPickerLabel="translate('clientLibraries.changeClient')"
              :clientSearchLabel="translate('clientLibraries.searchLabel')"
              :codeSampleLabel="translate('operation.codeSample')"
              :codeSampleUnavailable="
                translate('operation.codeSampleUnavailable')
              "
              :defaultResponseExample
              :eventBus
              :examplePickerLabel="translate('operation.requestExample')"
              fallback
              :isWebhook
              :jsonSchemaDialect="document?.jsonSchemaDialect"
              :method
              :multipartNaming="options.multipartNaming"
              :openapiVersion
              :operation
              :path
              :requestBodyCompositionSelection="
                requestBodyCompositionSelectionForCodeSample
              "
              :responseExampleSelection
              :securitySchemes="selectedSecuritySchemes"
              :selectedClient
              :selectedContentType="selectedRequestBodyContentType"
              :selectedExample
              :selectedServer
              @selectExample="selectRequestExample"
              @update:exampleKey="resolvedExampleKey = $event">
              <template #header>
                <OperationPath
                  class="font-code text-c-2 [&_em]:text-c-1 min-w-0 [&_em]:not-italic"
                  :deprecated="operation?.deprecated"
                  :path="path" />
              </template>
              <template
                v-if="$slots.askAgent || !options.hideTestRequestButton"
                #footer="{ exampleName }">
                <div
                  class="operation-request-actions grid auto-cols-fr grid-flow-col gap-1 whitespace-nowrap">
                  <slot name="askAgent" />
                  <TestRequestButton
                    v-if="!options.hideTestRequestButton"
                    :id
                    :eventBus
                    :exampleName
                    :method
                    :path
                    :requestBodyCompositionSelection="
                      requestBodyCompositionSelectionForCodeSample
                    " />
                </div>
              </template>
            </CodeExample>
          </ScalarErrorBoundary>

          <ScalarErrorBoundary>
            <ExampleResponses
              v-if="operation.responses"
              class="operation-response-example"
              :eventBus
              :hasExplicitRequestExample
              :jsonSchemaDialect="document?.jsonSchemaDialect"
              :openapiVersion
              :responses="operation.responses"
              :selectedContentTypes="selectedResponseContentTypes"
              :selectedExample
              style="margin-top: 12px"
              @selectExample="selectResponseExample" />
          </ScalarErrorBoundary>
        </div>
      </div>
    </SectionContent>
  </Section>
</template>

<style scoped>
.operation-embedded.section {
  --section-padding-block: 0px;
  padding: var(--section-padding-block) 24px;
}

/* Only API Reference can restore the disclosure and media type for a schema link. */
.operation-embedded :deep(.copy-link-trailing) {
  display: none;
}

/*
 * The operation is a single grid so the request example can sit beside the
 * details on wide screens, then be lifted directly under the description when
 * the layout collapses (see the container query below). Vertical rhythm comes
 * from element margins rather than row-gap, because the details block carries
 * its own leading margin (mt-6) that already spaces it from whatever precedes
 * it — a row-gap would double that gap.
 */
.operation-layout {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: auto auto 1fr;
  grid-template-areas:
    'heading     badge'
    'description examples'
    'details     examples';
  column-gap: 48px;
  row-gap: 0;
}

.operation-title {
  grid-area: heading;
  min-width: 0;
  margin-bottom: 12px;

  /* Mirror the shared section header typography (see SectionHeader.vue) */
  font-size: var(--font-size, var(--scalar-heading-1));
  font-weight: var(--font-weight, var(--scalar-bold));
  color: var(--scalar-color-1);
  line-height: 1.45;
  overflow-wrap: break-word;
}

.operation-request-actions :deep(.agent-button-container) {
  margin-right: 0;
  justify-content: center;
}

/*
 * Author badges share this row, so it can wrap. Wrapped lines stay against
 * the end edge like the row itself, and a long badge name must not widen the
 * whole grid.
 */
.operation-auth {
  grid-area: badge;
  justify-self: end;
  align-self: start;
  justify-content: flex-end;
  min-width: 0;
}

/* Badges that wrap among themselves line up with the row around them */
.operation-after-badges {
  justify-content: inherit;
}

.operation-description {
  grid-area: description;
  min-width: 0;
}

.operation-details {
  grid-area: details;
  min-width: 0;
}

.examples {
  grid-area: examples;
  align-self: start;
  min-width: 0;
}

.examples > * {
  position: relative;
}

.operation-response-example {
  --operation-response-code-max-height: calc(var(--refs-viewport-height) / 2);
}

@media screen and (height < 560px) {
  @container references-container (width > 900px) {
    .operation-response-example :deep(.response-card-footer) {
      max-height: calc(var(--refs-viewport-height) / 2);
    }
  }
}

@media screen and (min-height: 560px) {
  @container references-container (width > 900px) {
    .examples {
      --operation-request-max-height: max(
        320px,
        calc(var(--refs-viewport-height) - 48px)
      );
      /* Reserve the section padding and title space above the examples when
         navigating to the operation, before the column becomes sticky. */
      --operation-examples-height: max(
        240px,
        calc(var(--refs-viewport-height) - var(--section-padding-block) - 84px)
      );

      display: flex;
      flex-direction: column;
      position: sticky;
      top: calc(var(--refs-viewport-offset) + 24px);
      max-height: var(--operation-examples-height);
    }

    .examples > :not(.operation-response-example) {
      flex-shrink: 0;
    }

    .operation-request-example {
      max-height: var(--operation-request-max-height);
    }

    /* Keep the usual request height when there is room for the response and
       the 12px gap between the cards. */
    .operation-request-example:not(:last-child) {
      max-height: min(
        calc((var(--operation-request-max-height) - 12px) / 2),
        calc(var(--operation-examples-height) - 132px)
      );
    }

    .operation-response-example {
      min-height: 0;
    }

    .examples:has(.operation-request-example:last-child) {
      max-height: var(--operation-request-max-height);
    }
  }
}

.deprecated * {
  text-decoration: line-through;
}

/*
 * On narrow containers the layout collapses to a single column: the request
 * example is lifted directly under the description, and the auth badge becomes
 * an eyebrow above the title.
 */
@container references-container (max-width: 900px) {
  .operation-layout {
    grid-template-columns: 1fr;
    grid-template-areas:
      'badge'
      'heading'
      'description'
      'examples'
      'details';
    column-gap: 0;
  }

  .operation-auth {
    justify-self: start;
    justify-content: flex-start;
  }

  .operation-description {
    margin-bottom: 24px;
  }
}
</style>
