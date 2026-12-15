<script setup lang="ts">
import { computed } from 'vue'

import { useLocalization } from './localization'

const { names } = defineProps<{ names: readonly string[] }>()
const { translate } = useLocalization()
const labelParts = computed(() =>
  translate('schema.requiredProperties').split('{names}'),
)
</script>

<template>
  <p class="text-c-2 py-1">
    <template v-if="names.length">
      <template
        v-for="(part, index) in labelParts"
        :key="index">
        <code
          v-if="index"
          class="font-code text-c-1 font-bold wrap-anywhere"
          >{{ names.join(', ') }}</code>{{ part }}
      </template>
    </template>
    <template v-else>{{ translate('schema.noAdditionalConstraint') }}</template>
  </p>
</template>
