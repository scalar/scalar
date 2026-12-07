<script setup lang="ts">
import { getResolvedRefDeep } from '@scalar/blocks/code-example'
import { ScalarCodeBlock } from '@scalar/components/code-block'
import { prettyPrintJson } from '@scalar/helpers/json/pretty-print-json'
import type { ReferenceType } from '@scalar/workspace-store/schemas/v3.2/strict/reference'
import type { SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/schema'
import { computed } from 'vue'

const { id, schema } = defineProps<{
  id: string
  schema: ReferenceType<SchemaObject>
}>()

const schemaContent = computed(() => {
  if (!schema) {
    return undefined
  }

  return prettyPrintJson(getResolvedRefDeep(schema))
})
</script>

<template>
  <ScalarCodeBlock
    :id="id"
    class="bg-transparent"
    lang="json"
    maxHeight="100vh"
    :prettyPrintedContent="schemaContent ?? ''" />
</template>
