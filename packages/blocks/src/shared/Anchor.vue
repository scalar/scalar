<script setup lang="ts">
import { ScreenReader } from '.'
import { ScalarButton } from '@scalar/components/button'
import { ScalarIconHash } from '@scalar/icons'
import { useBindCx } from '@scalar/use-hooks/useBindCx'
import { useId } from 'vue'

import { useActionLocalization } from './action-localization'

const emit = defineEmits<{
  (e: 'copyAnchorUrl'): void
}>()

const labelId = useId()
const { translate } = useActionLocalization()

const { cx } = useBindCx()
</script>
<template>
  <span v-bind="cx('group/heading wrap-break-word relative')">
    <span
      :id="labelId"
      class="contents">
      <slot />
    </span>
    <span class="relative">
      <!-- Position anchor to align the copy button to the last line of text  -->
      <span>&ZeroWidthSpace;</span>
      <!-- A 24px section inset leaves room for the hit area when the right padding is removed. -->
      <ScalarButton
        :aria-describedby="labelId"
        class="anchor-copy-button narrow:pr-0 absolute top-1/2 left-0 inline-block h-fit -translate-y-1/2 px-1.5 py-1 opacity-0 group-hover/heading:opacity-100 group-has-focus-visible/heading:opacity-100"
        variant="ghost"
        @click.stop="() => emit('copyAnchorUrl')">
        <ScalarIconHash
          aria-hidden="true"
          class="size-4.5" />
        <ScreenReader>{{ translate('actions.copyLink') }}</ScreenReader>
      </ScalarButton>
    </span>
  </span>
</template>
