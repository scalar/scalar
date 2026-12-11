<script setup lang="ts">
import {
  getPathItemOperation,
  getPathItemServerTarget,
} from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import {
  combineParams,
  filterSelectedSecurity,
  getOperationServerScope,
  prepareServerSelection,
} from '@scalar/workspace-store/request-example'
import type { ServerObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { computed } from 'vue'

import type { SchemaRenderingProps } from '../schema'

import {
  getRequiredSecurity,
  type RequiredSecurity,
} from './helpers/get-required-security'
import { OperationSpecificationExtension } from './components/OperationSpecificationExtension'
import type { OperationRendererProps } from './types'
import ModernLayout from './layouts/ModernLayout.vue'

const {
  specificationExtension = OperationSpecificationExtension,
  id,
  authStore,
  anchorCopyStatus,
  clientOptions,
  document,
  eventBus,
  isWebhook,
  method,
  options,
  path,
  pathValue,
  securitySchemes,
  server,
  serverPathValue,
  expansion,
  scrollTargetId,
  selectedClient,
  selectedExample,
  getMarkdown,
  navigationHref,
} = defineProps<
  OperationRendererProps &
    SchemaRenderingProps & {
      embedded?: boolean
      anchorCopyStatus?: string
      /** Use native link navigation when the block has no router listening on its event bus. */
      nativeResponseLinkNavigation?: boolean
    }
>()

defineSlots<{
  /** Replaces the default copy control without replacing the security badge. */
  actions?: () => unknown
  askAgent?: () => unknown
  /** Opens the operation in another app, from the row of actions of the modern layout */
  openIn?: () => unknown
  /** Copies the URL of an MCP server, from the row of actions of the modern layout */
  copyMcpUrl?: () => unknown
  layout?: (props: InstanceType<typeof ModernLayout>['$props']) => unknown
}>()

/**
 * Operation from the new workspace store, ensure we are de-reference
 *
 * Also adds in params from the pathItemObject
 */
const operation = computed(() => {
  const entity = getResolvedRef(getPathItemOperation(pathValue, method))

  if (!entity) {
    return null
  }

  // Combine params from the pathItem and the operation
  const parameters = combineParams(pathValue?.parameters, entity.parameters)
  return { ...entity, parameters }
})

/**
 * Determine the effective server for the code examples.
 */
const selectedServer = computed<ServerObject | null>(() => {
  if (isWebhook) {
    return null
  }

  const scope = getOperationServerScope({
    configuredServers: options.servers,
    pathItem: getPathItemServerTarget(serverPathValue ?? pathValue),
    operation: serverPathValue
      ? getResolvedRef(getPathItemOperation(serverPathValue, method))
      : operation.value,
  })
  if (scope.type === 'document') {
    return server
  }

  return prepareServerSelection(scope.target, {
    baseServerUrl: options.baseServerURL,
    documentUrl: document['x-scalar-original-source-url'],
  })
})

const requiredSecurity = computed<RequiredSecurity>(() =>
  getRequiredSecurity(operation.value, document),
)

/** We must ensure the selected security schemes are required on this operation */
const selectedSecuritySchemes = computed(() =>
  filterSelectedSecurity(
    document,
    operation.value,
    authStore.getAuthSelectedSchemas({
      type: 'document',
      documentName: document?.['x-scalar-navigation']?.name ?? '',
    }),
    authStore.getAuthSelectedSchemas({
      type: 'operation',
      documentName: document?.['x-scalar-navigation']?.name ?? '',
      path,
      method,
    }),
    securitySchemes,
  ),
)

const layoutProps = computed(
  () =>
    operation.value && {
      id,
      clientOptions,
      document,
      eventBus,
      expansion,
      getMarkdown,
      isWebhook,
      method,
      navigationHref,
      operation: operation.value,
      options,
      path,
      pathValue,
      requiredSecurity: requiredSecurity.value,
      scrollTargetId,
      selectedClient,
      selectedExample,
      selectedSecuritySchemes: selectedSecuritySchemes.value,
      selectedServer: selectedServer.value,
      specificationExtension,
    },
)
</script>

<template>
  <slot
    v-if="layoutProps"
    name="layout"
    v-bind="layoutProps">
    <ModernLayout
      v-bind="layoutProps"
      :anchorCopyStatus
      :embedded
      :nativeResponseLinkNavigation>
      <template
        v-if="$slots.actions"
        #actions>
        <slot name="actions" />
      </template>
      <template
        v-if="$slots.askAgent"
        #askAgent>
        <slot name="askAgent" />
      </template>
      <template
        v-if="$slots.openIn"
        #openIn>
        <slot name="openIn" />
      </template>
      <template
        v-if="$slots.copyMcpUrl"
        #copyMcpUrl>
        <slot name="copyMcpUrl" />
      </template>
    </ModernLayout>
  </slot>
</template>
