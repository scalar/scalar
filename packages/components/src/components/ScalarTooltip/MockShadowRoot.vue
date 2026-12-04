<script lang="ts">
/**
 * Mock shadow root for stories
 *
 * Renders its contents into a shadow root with a copy of the page's styles, the way an
 * embedded API reference does. Like `MockDialog` it is only here for the stories: it is not
 * exported from `index.ts` and nothing else should import it.
 *
 * @example
 * <MockShadowRoot>
 *   <ScalarButton>Hover Me</ScalarButton>
 * </MockShadowRoot>
 */
export default {}
</script>
<script setup lang="ts">
import { DOCUMENT_ROOT_SYMBOL } from '@scalar/use-hooks/useDocumentRoot'
import { onMounted, provide, useTemplateRef } from 'vue'

import { ScalarTeleportRoot } from '../ScalarTeleport'

defineSlots<{
  /** The contents of the shadow root */
  default(): unknown
}>()

const wrapper = useTemplateRef<HTMLElement>('wrapper')

// Created during setup so the contents can mount straight into the shadow root
const host = document.createElement('div')
const root = host.attachShadow({ mode: 'open' })
const container = document.createElement('div')
container.classList.add('scalar-app')
root.append(container)

provide(DOCUMENT_ROOT_SYMBOL, root)

onMounted(() => {
  const styles = document.querySelectorAll('style, link[rel="stylesheet"]')
  root.prepend(...[...styles].map((style) => style.cloneNode(true)))
  wrapper.value?.append(host)
})
</script>
<template>
  <div ref="wrapper" />
  <Teleport :to="container">
    <ScalarTeleportRoot>
      <slot />
    </ScalarTeleportRoot>
  </Teleport>
</template>
