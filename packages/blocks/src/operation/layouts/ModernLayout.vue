<script setup lang="ts">
import { CodeExample } from '../../code-example'
import { getClients } from '../../code-example/helpers/get-clients'
import { getCustomCodeSamples } from '@scalar/workspace-store/helpers/get-custom-code-samples'
import { operationToHar } from '../../code-example/helpers/operation-to-har'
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
import { useEventListener, useResizeObserver } from '@vueuse/core'
import {
  computed,
  inject,
  provide,
  ref,
  useId,
  useTemplateRef,
  watch,
} from 'vue'

import Anchor from '../../shared/Anchor.vue'
import { Badge, ExternalDocs } from '../../shared'
import LinkList from '../../shared/LinkList.vue'
import SectionHeaderTag from '../../shared/SectionHeaderTag.vue'
import Section from './Section.vue'
import SectionContent from './SectionContent.vue'
import { useDocumentOutline } from '../../shared/use-document-outline'
import { ExampleResponses } from '../example-responses'
import { useLocalization } from '../localization'
import Callbacks from '../components/callbacks/Callbacks.vue'
import CopyMarkdownButton from '../components/CopyMarkdownButton.vue'
import OperationParameters from '../components/OperationParameters.vue'
import OperationRequestBar from '../components/OperationRequestBar.vue'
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
import { REQUEST_BAR_VIEWPORT_HEIGHT } from '../request-bar-context'
import type { OperationRendererProps } from '../types'
import { useOperationMediaTypes } from '../use-operation-media-types'
import { useOperationResponseExample } from '../use-operation-response-example'
import { getXKeysFromObject } from '../../shared/get-x-keys-from-object'
import { OperationSpecificationExtension } from '../components/OperationSpecificationExtension'
import { usePathsExtensions } from '../../shared/use-paths-extensions'
import { filterXBadges } from '../../shared/filter-x-badges'
import XBadges from '../../shared/XBadges.vue'

const {
  anchorCopyStatus,
  clientOptions,
  embedded = false,
  specificationExtension = OperationSpecificationExtension,
  document,
  eventBus,
  getMarkdown,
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
/*
 * The row of actions beside the request bar takes, in order: `openIn`, `askAgent`, then the copy
 * controls, which are `copyMcpUrl` and Copy as Markdown. The host fills the named ones, so a block on
 * its own offers only what it can do itself.
 */
defineSlots<{
  /** Replaces the copy controls, and leaves out `openIn` and `copyMcpUrl`, which belong with them. */
  actions?: () => unknown
  /** Offers the operation to an assistant */
  askAgent?: () => unknown
  /** Opens the operation in another app */
  openIn?: () => unknown
  /** Copies the URL of an MCP server, before Copy as Markdown */
  copyMcpUrl?: () => unknown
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
 * Badges placed after the title sit in the action row, before the buttons.
 * On their own row above the title they floated far from both the title and
 * the operation details they describe, such as a required scope. What the
 * request needs to authenticate sits with the request example instead, beside
 * the client that sends it.
 */
const hasAfterBadges = computed(
  () => filterXBadges(operation['x-badges'], 'after').length > 0,
)

/**
 * Whether the request example renders, as the card reports it. It leaves itself out without code
 * to show: without a client to send the request, for example with `hiddenClients: true` and no
 * samples of its own, or for a webhook without a payload.
 */
const reportedRequestExample = ref<boolean>()

/**
 * The example of a webhook is its payload, which needs no client. The card shows the text of the
 * body it builds (see `webhookHar` in CodeExample), and a form body, for example, has none.
 */
const hasWebhookPayload = (): boolean => {
  try {
    return Boolean(
      operationToHar({
        operation,
        method,
        path,
        example: selectedExample,
        openapiVersion: openapiVersion.value,
        jsonSchemaDialect: document?.jsonSchemaDialect,
        multipartNaming: options.multipartNaming,
        defaultDisabledParameters: true,
      }).postData?.text,
    )
  } catch {
    // The card shows nothing either when the body cannot be built
    return false
  }
}

/**
 * What the card is expected to report, for the render before it does, which is the only one on the
 * server. Once it reports, this is no longer read, so it is not built again.
 */
const expectsRequestExample = computed(() =>
  isWebhook
    ? hasWebhookPayload()
    : getClients(getCustomCodeSamples(operation).samples, clientOptions).some(
        (group) => group.options.length > 0,
      ),
)

/** Without a request example to name it, the row names what the request needs to authenticate */
const showsAuthInRow = computed(
  () =>
    requiredSecurity.state !== 'none' &&
    !(reportedRequestExample.value ?? expectsRequestExample.value),
)

/** A line sets the buttons apart from the badges or the authentication before them */
const hasLabelBeforeButtons = computed(
  () => hasAfterBadges.value || showsAuthInRow.value,
)

const actionRowRef = useTemplateRef<HTMLElement>('actionRow')
const afterBadgesRef = useTemplateRef<HTMLElement>('afterBadges')
const authRef = useTemplateRef<HTMLElement>('auth')
const actionButtonsRef = useTemplateRef<HTMLElement>('actionButtons')

/**
 * How much of the visible content area the request strip may take along. A strip taller than
 * this, one whose controls wrapped under the path in a narrow column for example, stays in place
 * instead of following the visitor down the operation.
 */
const REQUEST_FOLLOW_SHARE = 0.2

/**
 * A strip that follows lets go only once it takes this much of the visible content area.
 * Phone browsers change the height of the window as their toolbar slides in and
 * out during a scroll, and with one threshold a strip near it would jump
 * between following and staying put on every change.
 */
const REQUEST_RELEASE_SHARE = 0.25

/** The height of the action row on one line, which is the height of the request bar beside it */
const ACTIONS_LINE_HEIGHT = 32

const layoutRef = useTemplateRef<HTMLElement>('layout')
const requestRef = useTemplateRef<HTMLElement>('request')
const examplesRef = useTemplateRef<HTMLElement>('examples')
const viewportHeight = inject(REQUEST_BAR_VIEWPORT_HEIGHT, undefined)

/**
 * Whether the request bar follows the visitor down the operation, as of the
 * last measurement, or undefined before the first.
 *
 * It is plain state on purpose, and so is what it decides: the layout writes
 * it to the page itself. Everything inside the operation renders in the slot
 * of `SectionContent`, so a reactive value read there would render the whole
 * operation again, parameters and schemas included, each time the strip is
 * measured.
 */
let requestFollows: boolean | undefined

/**
 * The room the bar takes at the top while it follows. A deep link or the
 * keyboard must bring its target into view below it, so the styles need the
 * measured height when it differs from the one they assume: a bar of one line.
 *
 * Most bars keep to one line, and then nothing is written. The property is
 * inherited, so writing it restyles the whole operation a second time, and
 * operations mount one after another while the visitor scrolls.
 */
const getStuckHeight = (
  strip: HTMLElement,
  height: number,
  follows: boolean,
): string | undefined => {
  if (!follows) {
    return '0px'
  }

  const style = getComputedStyle(strip)
  const defaultHeight =
    Number.parseFloat(style.paddingTop) +
    Number.parseFloat(
      style.getPropertyValue('--operation-request-single-line-height'),
    )

  return height > defaultHeight ? `${height}px` : undefined
}

/**
 * Beside the details, the action row and the examples share one cell of the
 * grid, so each can stay in view on its own (see `.operation-auth` in the
 * styles). The examples therefore have to know how tall the row above them is.
 * The styles assume one line, as tall as the request bar, and a row that wraps
 * is measured.
 *
 * The line between the badges and the buttons separates nothing once the
 * buttons wrap onto a line of their own, and CSS cannot tell which line a flex
 * item landed on, so that is measured here too.
 *
 * As with the bar, nothing is written in the common case, and the examples are
 * the only part that is told: the property is inherited, so it restyles
 * everything below the element it is written on. In one column the examples
 * are not under the row, and the height does not matter. The class on the row
 * only restyles the row.
 */
const measureActions = (): void => {
  const layout = layoutRef.value
  const row = actionRowRef.value
  const examples = examplesRef.value

  if (!layout || !row || !examples) {
    return
  }

  // Everything is read before anything is written, so the writes cost one layout at most
  const isSideBySide = getComputedStyle(layout).display === 'grid'
  const height = isSideBySide ? row.getBoundingClientRect().height : 0
  const buttons = actionButtonsRef.value
  const beforeButtons = buttons?.previousElementSibling
  const areButtonsWrapped =
    !!buttons &&
    beforeButtons instanceof HTMLElement &&
    !isOnSameLine(
      beforeButtons.getBoundingClientRect(),
      buttons.getBoundingClientRect(),
    )

  // Unchanged, the class is not written at all, so most operations write nothing here
  row.classList.toggle('operation-auth--wrapped', areButtonsWrapped)

  if (height > ACTIONS_LINE_HEIGHT + 1) {
    examples.style.setProperty('--operation-actions-height', `${height}px`)
  } else {
    examples.style.removeProperty('--operation-actions-height')
  }
}

const measureRequest = (): void => {
  const layout = layoutRef.value
  const strip = requestRef.value

  if (!layout || !strip) {
    return
  }

  const height = strip.offsetHeight
  // A strip that already follows lets go later than one that does not yet
  const share = requestFollows ? REQUEST_RELEASE_SHARE : REQUEST_FOLLOW_SHARE
  const availableHeight = viewportHeight?.value ?? window.innerHeight
  const follows = !height || height <= availableHeight * share
  const stuckHeight = getStuckHeight(strip, height, follows)

  requestFollows = follows
  strip.classList.toggle('operation-request--static', !follows)

  if (stuckHeight === undefined) {
    layout.style.removeProperty('--operation-request-stuck-height')
  } else {
    layout.style.setProperty('--operation-request-stuck-height', stuckHeight)
  }
}

/*
 * One observer for both: an operation is one of hundreds on the page. Items of
 * the row can change lines while the row keeps its size, so its parts are
 * watched as well.
 */
useResizeObserver(
  [requestRef, actionRowRef, afterBadgesRef, authRef, actionButtonsRef],
  () => {
    measureRequest()
    measureActions()
  },
)
if (viewportHeight) {
  watch(viewportHeight, measureRequest)
} else {
  useEventListener('resize', measureRequest, { passive: true })
}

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

/*
 * What Test Request opens: the example the code sample shows and the request body variants picked
 * in the schema. Both settle while the operation mounts: the code sample reports its example and
 * each variant picker its default. So the bar gets getters, which it reads when it is pressed. The
 * values themselves, read here, would render the whole operation again each time (see
 * `requestFollows`).
 */
const getExampleName = (): string => resolvedExampleKey.value
const getRequestBodyCompositionSelection =
  (): RequestBodyCompositionSelection =>
    requestBodyCompositionSelectionForCodeSample.value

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
      <!-- The measured room for the request bar is written here (see `measureRequest`) -->
      <div
        ref="layout"
        class="operation-layout">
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

        <!--
          Operation actions: the badges an author placed after the title, then
          what the visitor can do with the operation. The row sits beside the request bar and travels with
          it. It comes before the bar in the document, so the keyboard reaches
          it right after the title.
        -->
        <div
          ref="actionRow"
          class="operation-auth">
          <!-- x-badges after -->
          <div
            v-if="hasAfterBadges"
            ref="afterBadges"
            class="operation-after-badges flex min-w-0 flex-wrap items-center gap-1 wrap-anywhere"
            :class="{ 'operation-auth-divided': !showsAuthInRow }">
            <XBadges
              :badges="operation['x-badges']"
              position="after" />
          </div>
          <!-- Only without a request example, which names it otherwise (see `showsAuthInRow`) -->
          <div
            v-if="showsAuthInRow"
            ref="auth"
            class="operation-auth-label operation-auth-divided flex items-center">
            <SecurityRequirementBadge :requiredSecurity />
          </div>
          <!--
            The buttons. A line sets them apart from the badges or the
            authentication before them (`operation-auth-divided`), drawn by the
            styles so it can go when the row wraps between the two.
          -->
          <div
            ref="actionButtons"
            class="operation-auth-buttons"
            :class="{
              'operation-auth-buttons--divided': hasLabelBeforeButtons,
            }">
            <!--
              A caller that brings its own copy control also brings what belongs with it.
              Open in is a word among icons, so a line sets it apart from the icons after it.
            -->
            <span
              v-if="!$slots.actions && $slots.openIn"
              class="operation-open-in">
              <slot name="openIn" />
            </span>
            <slot name="askAgent" />
            <slot
              v-if="$slots.actions"
              name="actions" />
            <template v-else-if="document">
              <slot name="copyMcpUrl" />
              <CopyMarkdownButton
                compact
                :document
                :getMarkdown
                :inlineError="embedded"
                :isWebhook
                :method
                :path />
            </template>
          </div>
        </div>

        <!--
          The request bar, description and details share one column, so the bar
          can stay in view for as long as any of them is on screen. A sticky
          element only travels within its own container.
        -->
        <div class="operation-main">
          <!-- Method, path and Test Request. `measureRequest` marks it when it stays in place. -->
          <div
            ref="request"
            class="operation-request">
            <OperationRequestBar
              :id
              :deprecated="isOperationDeprecated(operation)"
              :eventBus
              :exampleName="getExampleName"
              :hideTestRequestButton="
                options.hideTestRequestButton ||
                (operation['x-scalar-hide-try-it'] !== undefined
                  ? !!operation['x-scalar-hide-try-it']
                  : !!document?.['x-scalar-hide-try-it'])
              "
              :method
              :path
              :requestBodyCompositionSelection="
                getRequestBodyCompositionSelection
              " />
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
        </div>

        <!-- Example request and responses. `measureActions` tells them when the row above wraps. -->
        <div
          ref="examples"
          class="examples">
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
              :title="translate('operation.request')"
              @selectExample="selectRequestExample"
              @update:exampleKey="resolvedExampleKey = $event"
              @update:rendered="reportedRequestExample = $event">
              <!--
                What the request needs, beside the client that sends it. Its panel goes to the
                page, so the card does not cover it and it keeps the colours of the page.
              -->
              <template
                v-if="requiredSecurity.state !== 'none'"
                #header-actions>
                <span class="operation-example-auth">
                  <SecurityRequirementBadge
                    :requiredSecurity
                    teleport />
                </span>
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

          <!-- After the examples, so the request card comes right under the action row -->
          <LinkList
            v-if="operation.externalDocs"
            class="operation-external-docs">
            <ExternalDocs :value="operation.externalDocs" />
          </LinkList>
        </div>
      </div>
    </SectionContent>
  </Section>
</template>

<style scoped>
.operation-embedded.section {
  padding: 0 24px;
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
  /*
   * How far below the reference's header the request bar comes to rest. The sidebar of the API
   * reference starts with its search 12px below the header, as tall as the bar, so the two are
   * level, and the action row beside the bar too.
   */
  --operation-request-inset: 12px;
  /*
   * The room the bar takes while it follows on one line: the inset, the 32px
   * bar and its 16px fade. A bar whose controls wrap under the path uses the
   * measured height (see `getStuckHeight`).
   */
  --operation-request-single-line-height: 48px;
  --operation-request-stuck-height: calc(
    var(--operation-request-inset) + var(--operation-request-single-line-height)
  );
  /* The room under the request bar, which its backdrop fades out over */
  --operation-request-gap: 16px;
  /*
   * The examples sit this much higher than the description beside them, so the
   * title of the request example is on the baseline of its first line.
   */
  --operation-examples-lift: 5.75px;

  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: auto 1fr;
  grid-template-areas:
    'heading .'
    'main    aside';
  column-gap: 48px;
  row-gap: 0;
}

.operation-title {
  grid-area: heading;
  min-width: 0;
  margin-bottom: 12px;

  /*
   * The request bar's backdrop reaches up behind the last line of the title
   * (see `.operation-request`), so the title is drawn in front of it.
   */
  position: relative;
  z-index: 4;

  /* Mirror the shared section header typography (see SectionHeader.vue) */
  font-size: var(--font-size, var(--scalar-heading-1));
  font-weight: var(--font-weight, var(--scalar-bold));
  color: var(--scalar-color-1);
  line-height: 1.45;
  overflow-wrap: break-word;
}

/*
 * The action row: the badges an author placed after the title, a line, then
 * what the visitor can do with the operation. It is level with the request
 * bar and as tall, and as wide as the request example under it, which is the
 * width the Ask AI field opens to (see AskAgentButton.vue in @scalar/api-reference).
 *
 * It shares its cell of the grid with the examples rather than a wrapper: it
 * comes before the details in the document and the examples after them (see the
 * template). In one cell each of them can stay in view for the whole operation,
 * and the examples leave the room for the row themselves (see `.examples`).
 *
 * Author badges share the row, so it can wrap. It wraps upwards: the buttons
 * are the last thing in it, and the line they are on stays where it is, level
 * with the request bar, with the lines before it under it. So the buttons are
 * in the same place on every operation, and the Ask AI field opens level with
 * the bar. Wrapped lines stay against the end edge like the row itself, and a
 * long badge name must not widen the grid.
 */
.operation-auth {
  /* A line of the row is as tall as the request bar, and the icons fill it */
  --operation-actions-line: 32px;
  /*
   * The room between the badges and the buttons, and after Open in, which the lines sit in: 8px
   * from each of the two boxes to the 1px line, as in the page actions of Scalar Docs.
   */
  --operation-actions-gap: 17px;
  /* The line of the buttons, which the Ask AI field covers: the first one from the top here */
  --operation-actions-field-inset: 0 auto;

  grid-area: aside;
  align-self: start;
  z-index: 2;

  display: flex;
  flex-wrap: wrap-reverse;
  align-items: center;
  justify-content: flex-end;
  gap: 4px var(--operation-actions-gap);

  min-width: 0;
  min-height: var(--operation-actions-line);
  position: relative;
}
/*
 * A menu can open inside the row, such as the authentication of a request without an example, or a
 * dropdown a host puts in a slot without sending it to the page. The row is drawn under the title
 * and the request bar in one column and under the next operation's row beside the details, so while
 * a menu is open the row comes forward, and nothing covers it. Any expanded control counts, because
 * not every trigger names what it opens: a ScalarPopover sets `aria-expanded` and no `aria-haspopup`.
 */
.operation-auth:has([aria-expanded='true']) {
  z-index: 5;
}

/* Badges that wrap among themselves line up with the row around them */
.operation-after-badges {
  justify-content: inherit;
}

/*
 * In the row the authentication is a button like the icons after the line, so it gets their box:
 * as tall, with the same room around its content and the same corner, and it lights up as they
 * do. It stays lit while its panel is open, as Open in does with its menu.
 */
.operation-auth-label :deep(.security-requirement-badge) {
  height: var(--operation-actions-line);
  padding-inline: 8px;
  border-radius: var(--scalar-radius-md);
}
.operation-auth-label
  :deep(.security-requirement-badge:is(:hover, :focus-visible)),
.operation-auth-label :deep(.security-requirement-badge[aria-expanded='true']) {
  background: var(--scalar-background-2);
  /* Optional authentication is muted at rest, and reads as the icons do once it is lit */
  color: var(--scalar-color-1);
}

/*
 * Not positioned: the Ask AI field is placed against the row, so it opens
 * across all of it rather than across the buttons (see AskAgentButton.vue in
 * @scalar/api-reference).
 */
.operation-auth-buttons {
  --operation-actions-button-gap: 2px;

  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--operation-actions-button-gap);

  /* Their line is as tall as the request bar wherever the row wraps */
  min-height: var(--operation-actions-line);
}
/* Nothing to offer, so nothing takes room at the end of the row */
.operation-auth-buttons:empty {
  display: none;
}

/*
 * Open in is a word among icons, so a line sets it apart from the icons after it. It keeps the
 * room of the gap after itself, and the line sits in the middle of that room, as the line after
 * the badges does. With nothing after it there is nothing to set apart, and a host whose Open in
 * has nothing to offer leaves the wrapper empty.
 */
.operation-open-in {
  position: relative;
  display: flex;
  align-items: center;
  margin-inline-end: calc(
    var(--operation-actions-gap) - var(--operation-actions-button-gap)
  );
}
.operation-open-in::after {
  content: '';
  position: absolute;
  inset-block: 0;
  inset-inline-end: calc(var(--operation-actions-gap) / -2 - 0.5px);
  width: 1px;
  height: 16px;
  margin-block: auto;
  background: var(--scalar-border-color);
}
.operation-open-in:last-child {
  margin-inline-end: 0;
}
.operation-open-in:last-child::after {
  content: none;
}
.operation-open-in:empty {
  display: none;
}
/*
 * On a phone Open in leaves the row, for the pointer and for assistive technology alike, and its
 * line and its room go with it: hiding only the button would leave the line at the start of the
 * row. It left to make room for the label of the authentication, which sat in the row then, and
 * now does only for a request without an example.
 * TODO: decide whether Open in comes back on phones, now that most rows have room for it.
 */
@container references-container (max-width: 480px) {
  .operation-open-in {
    display: none;
  }
}

/*
 * The line between the badges and the buttons sits in the gap before the
 * buttons. It belongs to the badges, drawn in the gap after them. When the
 * buttons wrap onto a line of their own there is nothing for it to separate,
 * and the measurement takes it away (`operation-auth--wrapped`, see
 * `measureActions`).
 */
.operation-auth-divided {
  position: relative;
}
.operation-auth-divided::after {
  content: '';
  position: absolute;
  inset-block: 0;
  inset-inline-end: calc(var(--operation-actions-gap) / -2 - 0.5px);
  width: 1px;
  height: 16px;
  margin-block: auto;
  background: var(--scalar-border-color);
}
.operation-auth--wrapped .operation-auth-divided::after {
  content: none;
}
/*
 * With no buttons there is nothing for the line to set apart either. They are hidden then (see
 * `.operation-auth-buttons:empty`), for example for a host whose `actions` slot renders nothing,
 * and the line would hang past the end of the row. The styles take it away rather than the
 * measurement, so markup rendered on the server never shows it. Comments do not count against
 * `:empty`, and the template leaves no whitespace between the slots. It is a rule of its own, so a
 * browser without `:has()` still keeps the one above. In one column the line is drawn by the
 * buttons themselves (`.operation-auth-buttons--divided::before`), and goes with them.
 */
.operation-auth-divided:has(+ .operation-auth-buttons:empty)::after {
  content: none;
}

/*
 * A column of its own rather than three grid rows: the request bar is sticky,
 * and a sticky grid item could only travel within its own row. Flex items keep
 * their margins apart the way grid items did.
 */
.operation-main {
  grid-area: main;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

/*
 * The request bar follows the visitor down the operation, so the address and
 * Test Request stay at hand while they read the parameters and responses.
 *
 * It comes to rest level with the request example beside it, which leaves a
 * gap above the bar. The backdrop fills that gap and the bar's own row with
 * the page color, so the content scrolling underneath is hidden rather than
 * showing through around the bar. Below the bar it thins out, so the content
 * fades away under it instead of being cut off along a line that is not
 * there. It reaches a little past the column at the start, where the controls
 * that expand a schema hang into the margin.
 *
 * `position` is set further down: the bar only follows on a screen tall enough
 * to spare the room, like the examples, and only while its path is not too long
 * (see `measureRequest`).
 */
.operation-request {
  position: relative;
  z-index: 3;

  /* Take the gap from the space above, so the bar starts level with the examples */
  margin-top: calc(var(--operation-request-inset) * -1);
  padding-top: var(--operation-request-inset);
  padding-bottom: 16px;
}
.operation-request::before {
  /* The length of the fade at the bottom of the backdrop */
  --operation-fade: var(--operation-request-gap);

  content: '';
  position: absolute;
  inset: 0;
  inset-inline-start: -28px;
  z-index: -1;
  /*
   * The fade of the sticky header of the docs: the page color thins out on an
   * eased curve, quickly at first and with a long, faint tail, so there is no
   * line where it ends. The stops are that curve, over the length of the fade.
   */
  color: var(--scalar-background-1);
  background-image: linear-gradient(
    currentcolor calc(100% - var(--operation-fade)),
    color-mix(in srgb, currentcolor 95%, transparent)
      calc(100% - var(--operation-fade) * 0.816),
    color-mix(in srgb, currentcolor 75%, transparent)
      calc(100% - var(--operation-fade) * 0.633),
    color-mix(in srgb, currentcolor 22%, transparent)
      calc(100% - var(--operation-fade) * 0.331),
    color-mix(in srgb, currentcolor 4%, transparent)
      calc(100% - var(--operation-fade) * 0.134),
    transparent
  );
}
/* The block pads its section by 24px only, so the backdrop stops at the edge of the block */
.operation-embedded .operation-request::before {
  inset-inline-start: -24px;
}

.operation-description {
  min-width: 0;
}

.operation-details {
  min-width: 0;
}

/*
 * The examples start under the action row, with the title of the request
 * example on the first line of the description beside them. The row is in the
 * same cell of the grid, so the room for it is a margin: one line of it, unless
 * it wraps (see `measureActions`).
 */
.examples {
  --operation-examples-height: calc(var(--refs-viewport-height) - 60px);
  --operation-actions-room: calc(
    var(--operation-actions-height, 32px) + var(--operation-request-gap) -
      var(--operation-examples-lift)
  );

  grid-area: aside;
  align-self: start;
  min-width: 0;
  margin-top: var(--operation-actions-room);
}

.examples > * {
  position: relative;
}

/* Give each card its own height limit when both examples are present. */
@media (width > 600px) {
  .examples > :is(.operation-request-example, .operation-response-example) {
    max-height: var(--operation-examples-height);
  }

  .examples:has(> .operation-request-example + .operation-response-example)
    > :is(.operation-request-example, .operation-response-example) {
    max-height: calc((var(--operation-examples-height) - 12px) / 2);
  }
}

/*
 * The authentication reads like the client picker beside it in the header of the
 * request example: the size of the header and the weight of the picker, muted
 * until the pointer or the keyboard is on it, or its panel is open.
 *
 * It is also what gives way when the header is short of room, as it is on a phone
 * in German or Russian: its label ends in an ellipsis instead of breaking onto a
 * second line, and the lock stays. Its name and its panel still say it in full.
 */
.operation-example-auth {
  display: flex;
  min-width: 0;
}
.operation-example-auth :deep(.security-requirement-badge) {
  /* The lock and the room on either side of it */
  min-width: 16px;
  flex-shrink: 1;
  height: 100%;
  padding-inline: 2px;
  font-size: inherit;
  font-weight: var(--scalar-regular);
  color: var(--scalar-color-2);
}
.operation-example-auth :deep(.security-requirement-badge > span) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.operation-example-auth
  :deep(.security-requirement-badge:is(:hover, [aria-expanded='true'])) {
  color: var(--scalar-color-1);
}

@media screen and (min-height: 480px) {
  /* The breadcrumb of a nested tag is one more bar to rest below */
  .operation-request:not(.operation-request--static) {
    position: sticky;
    top: calc(
      var(--refs-viewport-offset) + var(--refs-context-bar-height, 0px)
    );
  }

  /*
   * Whatever a deep link or the keyboard brings into view has to land below
   * the bar, which is in the way once it is stuck. This is the room it takes
   * below the reference's own header, for the scroll margins here and for the
   * one the localhost shell gives its controls (see ApiReference.vue).
   */
  .operation-description,
  .operation-details,
  .examples {
    --refs-operation-bar-clearance: calc(
      var(--refs-context-bar-height, 0px) +
        var(--operation-request-stuck-height)
    );
  }
  /*
   * The viewport offset is written out at the point of use on purpose: the
   * scroll helper overrides it on the target itself to measure the margin (see
   * `scrollInContainers` in lazy-bus.ts). With no header and a path of one
   * line a parameter or property lands 76px down, 16px below the fade of the bar.
   */
  .operation-description :deep(.markdown :is(h1, h2, h3, h4, h5, h6)),
  .operation-details :deep(.scroll-mt-24) {
    scroll-margin-top: calc(
      var(--refs-viewport-offset) + var(--refs-operation-bar-clearance) + 16px
    );
  }
  /*
   * Moving up the page with the keyboard scrolls a control to the top edge, under the bar. A
   * control the browser thinks is in view is not scrolled at all, even when the bar covers it, so
   * every control needs the room. Only the deep-link targets above keep their own, larger margin:
   * an id says nothing here, because Headless UI gives its pickers and tabs one of their own.
   */
  .operation-description
    :deep(
      :is(
        a[href],
        button,
        input,
        select,
        textarea,
        summary,
        [tabindex]:not([tabindex='-1'])
      ):not(.scroll-mt-24)
    ),
  .operation-details
    :deep(
      :is(
        a[href],
        button,
        input,
        select,
        textarea,
        summary,
        [tabindex]:not([tabindex='-1'])
      ):not(.scroll-mt-24)
    ),
  /*
   * The examples too. In one column the request bar travels over them, and
   * beside the details the action row does: at the end of an operation they
   * leave under it (see `.operation-auth::before`).
   */
  .examples
    :deep(
      :is(
        a[href],
        button,
        input,
        select,
        textarea,
        summary,
        [tabindex]:not([tabindex='-1'])
      ):not(.scroll-mt-24)
    ) {
    scroll-margin-top: calc(
      var(--refs-viewport-offset) + var(--refs-operation-bar-clearance) + 8px
    );
  }

  @container references-container (width > 900px) {
    /*
     * The action row comes to rest level with the request bar, and the examples
     * under it, so the three stay together down the operation. The breadcrumb of
     * a nested tag is one more bar they rest below.
     */
    .operation-auth {
      position: sticky;
      top: calc(
        var(--refs-viewport-offset) + var(--refs-context-bar-height, 0px) +
          var(--operation-request-inset)
      );
    }
    /*
     * The examples stop following before the row does: they are the taller of
     * the two, so the end of the operation reaches them first and takes them
     * up under the row. The row gets the backdrop of the request bar (see
     * `.operation-request::before`), from the gap above it to a fade below it,
     * so they leave behind it like the details leave behind the bar. It takes
     * the pointer too: a press there must not reach a control it hides.
     */
    .operation-auth::before {
      /* The fade ends where the examples start, so it never lies over them */
      --operation-fade: calc(
        var(--operation-request-gap) - var(--operation-examples-lift)
      );

      content: '';
      position: absolute;
      inset-block: calc(var(--operation-request-inset) * -1)
        calc(var(--operation-fade) * -1);
      inset-inline: 0;
      z-index: -1;
      /* The fade of the request bar (see `.operation-request::before`) */
      color: var(--scalar-background-1);
      background-image: linear-gradient(
        currentcolor calc(100% - var(--operation-fade)),
        color-mix(in srgb, currentcolor 95%, transparent)
          calc(100% - var(--operation-fade) * 0.816),
        color-mix(in srgb, currentcolor 75%, transparent)
          calc(100% - var(--operation-fade) * 0.633),
        color-mix(in srgb, currentcolor 22%, transparent)
          calc(100% - var(--operation-fade) * 0.331),
        color-mix(in srgb, currentcolor 4%, transparent)
          calc(100% - var(--operation-fade) * 0.134),
        transparent
      );
    }

    .examples {
      /* The room the row takes at the top while it follows, as the bar does beside it */
      --refs-operation-bar-clearance: calc(
        var(--refs-context-bar-height, 0px) + var(--operation-request-inset) +
          var(--operation-actions-room)
      );

      /*
       * Keep the scroll areas readable if an embedding header takes up most of the viewport.
       * The room is what the window leaves below the action row, less 24px at the bottom.
       */
      --operation-examples-height: max(
        320px,
        calc(
          var(--refs-viewport-height) - var(--refs-context-bar-height, 0px) -
            var(--operation-request-inset) - 24px -
            var(--operation-actions-room)
        )
      );

      display: flex;
      flex-direction: column;
      position: sticky;
      top: calc(
        var(--refs-viewport-offset) + var(--refs-context-bar-height, 0px) +
          var(--operation-request-inset) + var(--operation-actions-room)
      );
      max-height: var(--operation-examples-height);
    }

    .operation-external-docs {
      flex-shrink: 0;
    }

    /* Leave room for the docs link when the example cards reach their height limits. */
    .examples:has(> .operation-external-docs)
      > :is(.operation-request-example, .operation-response-example) {
      min-height: 0;
    }
  }
}

.examples .operation-external-docs {
  margin-block: 12px 0;
}

.deprecated * {
  text-decoration: line-through;
}

/*
 * On narrow containers the layout collapses to a single column: the request
 * example is lifted directly under the description, and the auth badge becomes
 * an eyebrow above the title.
 *
 * It is a flex column rather than a one-column grid, so the request bar can
 * stay in view across the description, the examples and the details: the
 * column around the bar dissolves, which makes the whole operation the box the
 * bar travels in. `order` places everything, because the details come before
 * the examples in the source.
 */
@container references-container (max-width: 900px) {
  .operation-layout {
    display: flex;
    flex-direction: column;
  }

  .operation-main {
    display: contents;
  }

  /* An eyebrow above the title, from the start edge. It keeps the full width for the Ask AI field. */
  .operation-auth {
    /* Read from the top here, so the line of the buttons is the last one */
    --operation-actions-field-inset: auto 0;

    order: 1;
    align-self: stretch;
    flex-wrap: wrap;
    justify-content: flex-start;
    margin-bottom: 4px;
  }
  /*
   * Lines start at the start edge here, so the line before the buttons belongs
   * to the buttons, and it goes when they wrap onto a line of their own.
   */
  .operation-auth-divided::after {
    content: none;
  }
  .operation-auth--wrapped .operation-auth-buttons--divided::before {
    content: none;
  }
  /*
   * In the flow of the buttons, pulled back into the middle of the gap before
   * them, and taking no room: its margins and the gap after it add up to its
   * own width.
   */
  .operation-auth-buttons--divided::before {
    content: '';
    flex-shrink: 0;
    width: 1px;
    height: 16px;
    margin-inline: calc(var(--operation-actions-gap) / -2 - 0.5px)
      calc(
        var(--operation-actions-gap) / 2 - 0.5px -
          var(--operation-actions-button-gap)
      );
    background: var(--scalar-border-color);
  }

  .operation-title {
    order: 2;
  }

  .operation-request {
    order: 3;
  }
  /* The content runs to both edges of the section here */
  .operation-request::before {
    inset-inline: -24px;
  }

  .operation-description {
    order: 4;
    margin-bottom: 24px;
  }

  /*
   * `start` was a vertical alignment in the grid. In a column it would shrink
   * the examples to the width of their content.
   */
  .examples {
    order: 5;
    align-self: stretch;
    margin-top: 0;
  }

  .operation-details {
    order: 6;
  }
}
</style>
