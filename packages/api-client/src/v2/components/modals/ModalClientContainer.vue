<script setup lang="ts">
import { ScalarDialog } from '@scalar/components/dialog'
import type { ModalState } from '@scalar/components/modal'
import { cva, useBindCx } from '@scalar/use-hooks/useBindCx'

import { useLocalization } from '@/v2/features/localization'

const { modalState } = defineProps<{ modalState: ModalState }>()

const emit = defineEmits<{
  /** Emitted when the dialog is dismissed, with the original keydown event for Escape. */
  (e: 'dismiss', event?: KeyboardEvent): void
}>()

defineSlots<{
  /** The client itself, which stays mounted while the modal is closed. */
  default(): unknown
}>()

const client = cva({
  base: [
    'scalar-app-layout scalar-client',
    // Panel
    'fixed inset-0 h-[calc(100%-120px)] max-h-none w-full max-w-[1390px]',
    'overflow-hidden rounded-[8px] border p-0 leading-[normal] shadow-none',
    // Fill more space on very short (or very zoomed in) screens
    'zoomed:h-full zoomed:max-h-[90svh]',
    // Keep the closed client laid out, so opening it does not lay out the whole client during the fade
    'not-open:pointer-events-none not-open:invisible not-open:block',
  ],
  variants: { open: { true: 'scalar-client--open' } },
})

defineOptions({ inheritAttrs: false })
const { cx } = useBindCx()

const { translate } = useLocalization()

/**
 * The dialog reports a dismissal and stays open until `modalState` closes it. Whoever hides the
 * modal may first let a view transition capture the open client (see `dismiss` in
 * create-api-client-modal.ts), and a dialog that had closed itself would be gone by then.
 *
 * Listening for the update is what makes the dialog controlled: without a listener it keeps a
 * value of its own, which a dismissal sets to closed right away.
 */
const leaveClosingToModalState = (): void => undefined
</script>

<template>
  <div class="scalar scalar-app z-overlay relative">
    <ScalarDialog
      :aria-label="translate('apiClient.modalClientContainer.label')"
      v-bind="cx(client({ open: modalState.open }))"
      :open="modalState.open"
      persist
      @dismiss="emit('dismiss', $event)"
      @update:open="leaveClosingToModalState">
      <slot />
    </ScalarDialog>
  </div>
</template>

<style scoped>
/* Fade the client in and out */
.scalar-client,
.scalar-client::backdrop {
  opacity: 0;
  transition:
    opacity 0.35s ease,
    visibility 0s linear 0.35s;
}
.scalar-client {
  will-change: opacity;
}
/*
 * Keep the client in the top layer until it has faded out. Browsers that cannot transition `overlay`
 * drop the backdrop right away and fade only the panel.
 */
@supports (transition-behavior: allow-discrete) {
  .scalar-client,
  .scalar-client::backdrop {
    transition:
      opacity 0.35s ease,
      visibility 0s linear 0.35s,
      overlay 0.35s allow-discrete;
  }
}
.scalar-client[open],
.scalar-client[open]::backdrop {
  opacity: 1;
  transition-delay: 0s;
}
/* The backdrop only exists while the dialog is in the top layer, so it needs a style to fade from */
@starting-style {
  .scalar-client[open]::backdrop {
    opacity: 0;
  }
}

/*
 * The API reference can open the client in a view transition that grows its request bar into the
 * address bar, and close it in one that takes the address bar back to the request bar (see
 * `data-scalar-request-morph` in AddressBar.vue). The transition animates the client by itself. It
 * needs the client fully drawn when the browser captures it open, and gone at once when it
 * captures the page without it, so the fade above stands down for as long as the root element
 * carries the attribute.
 */
:root[data-scalar-request-morph] .scalar-client,
:root[data-scalar-request-morph] .scalar-client::backdrop {
  transition: none;
}
:root[data-scalar-request-morph='to'] .scalar-client[open] {
  view-transition-name: scalar-request-client;
}
</style>
