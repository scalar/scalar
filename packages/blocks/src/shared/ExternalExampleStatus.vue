<script setup lang="ts">
import { ScalarButton } from '@scalar/components/button'

import { useExternalExampleLocalization } from './external-example-localization'

const { failed } = defineProps<{
  /** Show the error message and Retry button after the download fails. */
  failed: boolean
}>()
const emit = defineEmits<{ retry: [] }>()

const { translate } = useExternalExampleLocalization()
</script>
<template>
  <div
    class="text-c-2 p-4"
    role="status">
    <template v-if="failed">
      {{ translate('externalExample.loadFailed') }}
      <ScalarButton
        size="sm"
        variant="ghost"
        @click="emit('retry')">
        {{ translate('externalExample.retry') }}
      </ScalarButton>
    </template>
    <template v-else>{{ translate('externalExample.loading') }}</template>
  </div>
</template>
