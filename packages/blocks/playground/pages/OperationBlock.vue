<script setup lang="ts">
import { createWorkspaceStore } from '@scalar/workspace-store/client'
import { onMounted, ref } from 'vue'

import { Operation } from '../../src/operation'

const store = createWorkspaceStore()
const loaded = ref(false)

onMounted(async () => {
  await store.addDocument({ name: 'playground', url: '/openapi.json' })
  loaded.value = true
})
</script>

<template>
  <Operation
    v-if="loaded"
    id="create-user"
    method="post"
    path="/users"
    :store />
</template>
