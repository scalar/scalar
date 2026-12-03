<script setup lang="ts">
import { ScalarDialog } from '@scalar/components/dialog'
import { addScalarClassesToHeadless } from '@scalar/components/helpers'
import type { ModalState } from '@scalar/components/modal'
import { ScalarTeleportRoot } from '@scalar/components/teleport'
import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'
import { useDocumentRoot } from '@scalar/use-hooks/useDocumentRoot'
import { useFocusTrap } from '@vueuse/integrations/useFocusTrap'
import { nextTick, onBeforeMount, onBeforeUnmount, ref, watch } from 'vue'

import { useLocalization } from '@/v2/features/localization'

const props = defineProps<{ modalState: ModalState }>()

const emit = defineEmits<{
  (e: 'open'): void
  (e: 'close'): void
}>()

const { translate } = useLocalization()

defineOptions({ inheritAttrs: false })

const client = ref<HTMLElement | null>(null)
const isEmbedded = isShadowRoot(useDocumentRoot())

const { activate: activateFocusTrap, deactivate: deactivateFocusTrap } =
  useFocusTrap(client, {
    allowOutsideClick: true,
    fallbackFocus: () => client.value as HTMLElement,
    /**
     * Put initial focus on the close button so assistive technology users hear
     * the way out of the dialog before anything else. Returning `undefined`
     * (no marked element, e.g. a layout without a close button) keeps
     * focus-trap's default of the first tabbable element. Never return `null`
     * here: focus-trap throws on a non-node return value. The lookup is scoped
     * to the dialog so a host page element can never be picked up.
     */
    initialFocus: () =>
      client.value?.querySelector<HTMLElement>('[data-modal-initial-focus]') ??
      undefined,
  })

onBeforeMount(() => {
  if (!isEmbedded) {
    addScalarClassesToHeadless()
  }
})

// manage the focus trap and emit lifecycle events
watch(
  () => props.modalState.open,
  async (open) => {
    if (open) {
      await nextTick()
      if (!isEmbedded) {
        activateFocusTrap()
      }
      emit('open')
    } else {
      deactivateFocusTrap()
      emit('close')
    }
  },
  { immediate: false },
)

// best-effort cleanup on unmount
onBeforeUnmount(() => {
  deactivateFocusTrap()
})
</script>

<template>
  <component
    :is="isEmbedded ? ScalarDialog : 'div'"
    :aria-label="
      isEmbedded ? translate('apiClient.modalClientContainer.label') : undefined
    "
    class="scalar scalar-app z-overlay"
    :class="isEmbedded ? 'scalar-client-dialog' : 'relative'"
    :open="isEmbedded ? modalState.open : undefined"
    :persist="isEmbedded ? true : undefined"
    v-bind="$attrs"
    @update:open="(open: boolean) => !open && modalState.hide()">
    <div
      :class="
        isEmbedded
          ? 'h-full'
          : ['scalar-container', { 'scalar-client--open': modalState.open }]
      ">
      <div
        ref="client"
        :aria-label="
          isEmbedded
            ? undefined
            : translate('apiClient.modalClientContainer.label')
        "
        :aria-modal="isEmbedded ? undefined : true"
        v-bind="isEmbedded ? {} : $attrs"
        class="scalar-app-layout scalar-client"
        :role="isEmbedded ? undefined : 'dialog'"
        :tabindex="isEmbedded ? undefined : -1">
        <slot v-if="isEmbedded" />
        <ScalarTeleportRoot v-else>
          <slot />
        </ScalarTeleportRoot>
      </div>

      <!-- ScalarDialog handles backdrop dismissal for shadow-root mounts. -->
      <div
        v-if="!isEmbedded"
        class="scalar-app-exit"
        @click="modalState.hide()" />
    </div>
  </component>
</template>

<style scoped>
@reference "@/style.css";

.scalar .scalar-app-layout {
  background: var(--scalar-background-1);
  height: calc(100% - 120px);
  max-width: 1390px;
  width: 100%;
  margin: auto;
  position: relative;
  overflow: hidden;
  border-radius: 8px;
  border: var(--scalar-border-width) solid var(--scalar-border-color);
}
/**
 * Allow the modal to fill more space on
 * very short (or very zoomed in) screens
 */
@variant zoomed {
  .scalar .scalar-app-layout {
    height: 100%;
    max-height: 90svh;
  }
}

/* ScalarDialog owns the native element, so it does not carry this component's scope attribute. */
:global(dialog.scalar.scalar-app.scalar-client-dialog) {
  width: min(calc(100% - 2rem), 1390px);
  max-width: none;
  height: calc(100% - 120px);
  max-height: none;
  padding: 0;
  border: 0;
  background: transparent;
  overflow: visible;
  box-shadow: none;
  line-height: normal;
}

.scalar-client-dialog .scalar-app-layout {
  height: 100%;
}

@variant zoomed {
  :global(dialog.scalar.scalar-app.scalar-client-dialog) {
    height: calc(100% - 2rem);
  }
}

.scalar .scalar-app-exit {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: #00000038;
  cursor: pointer;
  z-index: -1;
}

.dark-mode .scalar .scalar-app-exit {
  background: rgba(0, 0, 0, 0.45);
}

.scalar .scalar-app-exit:before {
  font-family: sans-serif;
  position: absolute;
  top: 0;
  right: 12px;
  font-size: 30px;
  font-weight: 100;
  line-height: 50px;
  text-align: center;
  color: white;
  opacity: 0.6;
}

.scalar .scalar-app-exit:hover:before {
  opacity: 1;
}

/* container */
.scalar-container {
  overflow: hidden;
  visibility: hidden;
  position: fixed;
  bottom: 0;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  pointer-events: none;
  will-change: opacity;
  transition:
    opacity 0.35s ease,
    visibility 0s linear 0.35s;
}

.scalar-container.scalar-client--open {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transition: opacity 0.35s ease;
}

.scalar .url-form-input {
  min-height: auto !important;
}

.scalar .scalar-container {
  line-height: normal;
}
</style>
