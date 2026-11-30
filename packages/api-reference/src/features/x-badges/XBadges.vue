<script setup lang="ts">
import type { XBadge } from '@scalar/workspace-store/schemas/extensions/operation'
import { computed } from 'vue'

import { Badge } from '@/components/Badge'
import { filterXBadges } from '@/features/x-badges/filter-x-badges'

const { position, badges } = defineProps<{
  position: 'before' | 'after'
  badges: XBadge[] | unknown
}>()

const filteredBadges = computed<XBadge[]>(() => filterXBadges(badges, position))
</script>

<template>
  <template v-if="filteredBadges.length">
    <template
      v-for="badge in filteredBadges"
      :key="badge.name">
      <Badge :color="badge.color">
        {{ badge.name }}
      </Badge>
    </template>
  </template>
</template>
