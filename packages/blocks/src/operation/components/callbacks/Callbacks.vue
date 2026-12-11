<script setup lang="ts">
import type { SchemaRenderingProps } from '../../../schema'
import { isHttpMethod } from '@scalar/helpers/http/is-http-method'
import { objectEntries } from '@scalar/helpers/object/object-entries'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import { forEachPathItemOperation } from '@scalar/workspace-store/helpers/for-each-path-item-operation'
import { getResolvedRef } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type {
  OpenApiDocument,
  OperationObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { computed } from 'vue'

import SectionHeaderTag from '../../../shared/SectionHeaderTag.vue'
import { useDocumentOutline } from '../../../shared/use-document-outline'
import { useLocalization } from '../../localization'
import type { OperationRendererProps } from '../../types'

import Callback from './Callback.vue'

const { path, callbacks, breadcrumb } = defineProps<
  {
    path: string
    callbacks: NonNullable<OperationObject['callbacks']>
    eventBus: WorkspaceEventBus | null
    navigationHref?: (id: string) => string
    nativeResponseLinkNavigation?: boolean
    /** Breadcrumb of the owning operation; extended per callback below */
    breadcrumb?: string[]
    /** The document the callbacks belong to, used to resolve schema references for display */
    document?: OpenApiDocument
    options: Pick<
      OperationRendererProps['options'],
      | 'expandAllParameters'
      | 'hideModels'
      | 'orderRequiredPropertiesFirst'
      | 'orderSchemaPropertiesBy'
      | 'expandAllSchemaProperties'
      | 'schemaKeyboardNav'
      | 'showExtensions'
      | 'maxVisibleRequestBodyProperties'
      | 'hideModelNames'
    >
  } & SchemaRenderingProps
>()
const { translate } = useLocalization()

const { level: headingLevel } = useDocumentOutline('operationSection')

type CallbackType = {
  name: string
  url: string
  method: string
  callback: OperationObject
}

/** Extract the callbacks with method, url, and name */
const flattenedCallbacks = computed<CallbackType[]>(() => {
  const _callbacks: CallbackType[] = []

  // Loop over the name level
  objectEntries(callbacks).forEach(([name, pathItem]) => {
    // Loop over the url level
    objectEntries(getResolvedRef(pathItem) ?? {}).forEach(([url, methods]) => {
      if (typeof methods !== 'object' || !methods) {
        return
      }

      // Loop over the method level
      forEachPathItemOperation(methods, (callbackMethod, callback) => {
        const resolvedCallback = getResolvedRef(callback)
        if (!resolvedCallback) {
          return
        }
        _callbacks.push({
          name,
          url,
          method: callbackMethod,
          callback: resolvedCallback,
        })
      })
    })
  })

  return _callbacks
})
</script>

<template>
  <div
    :aria-label="translate('operation.callbacks')"
    class="callbacks-list gap-3"
    role="group">
    <!-- The heading carries the rule; the callback row pads itself, so no bottom margin -->
    <SectionHeaderTag
      class="callbacks-title text-c-1 callbacks-title--tree mt-3 mb-0 block! text-lg font-medium"
      :level="headingLevel"
      rule>
      {{ translate('operation.callbacks') }}
    </SectionHeaderTag>
    <!-- The url is part of a callback's identity (one name can carry several
         urls), so name + method alone would collide on one expansion key -->
    <Callback
      v-for="{ callback, method, name, url } in flattenedCallbacks"
      :key="`${name}-${url}-${method}`"
      :breadcrumb="
        breadcrumb
          ? [
              ...breadcrumb,
              'callbacks',
              name,
              url,
              ...(isHttpMethod(method)
                ? [method]
                : ['additionalOperations', method]),
            ]
          : undefined
      "
      :callback
      :document
      :eventBus
      :expansion="expansion"
      :method
      :name
      :nativeResponseLinkNavigation
      :navigationHref
      :options
      :path
      :scrollTargetId="scrollTargetId"
      :specificationExtension="specificationExtension"
      :url />
  </div>
</template>
