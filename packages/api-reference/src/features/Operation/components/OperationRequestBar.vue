<script setup lang="ts">
import { ScalarCopy, ScalarCopyBackdrop } from '@scalar/components/copy'
import { ScalarWrappingText } from '@scalar/components/wrapping-text'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import { useEventListener } from '@vueuse/core'
import { computed, inject, ref, useTemplateRef, watchPostEffect } from 'vue'

import { HttpMethod } from '@/components/HttpMethod'
import { useLocalization } from '@/features/localization'
import {
  getPathSegments,
  type PathSegment,
} from '@/features/Operation/helpers/get-path-segments'
import { getReadableMethodColor } from '@/features/Operation/helpers/get-readable-method-color'
import { REQUEST_BAR_THEME } from '@/features/Operation/request-bar-context'
import { TestRequestButton } from '@/features/test-request-button'

const {
  id,
  method,
  path,
  eventBus,
  deprecated,
  exampleName,
  requestBodyCompositionSelection,
  hideTestRequestButton,
} = defineProps<{
  /** Navigation id of the operation, which Test Request opens in the API client */
  id: string
  /** HTTP method of the operation */
  method: string
  /** Path of the operation, or the name of a webhook */
  path: string
  eventBus: WorkspaceEventBus
  /** Strikes the path through */
  deprecated?: boolean
  /**
   * The request example the code sample shows, so Test Request opens the same one. A getter is
   * only read when Test Request is pressed.
   */
  exampleName?: string | (() => string | undefined)
  /**
   * The request body variants picked in the schema, so Test Request opens the same ones. A getter
   * is only read when Test Request is pressed.
   */
  requestBodyCompositionSelection?:
    Record<string, number> | (() => Record<string, number> | undefined)
  hideTestRequestButton?: boolean
}>()

const { translate, direction } = useLocalization()

/**
 * The label of the copy button opens over the end of the path, which is on the other side in a
 * right-to-left language.
 */
const copyLabelPlacement = computed<'left' | 'right'>(() =>
  direction.value === 'rtl' ? 'right' : 'left',
)

const segments = computed<PathSegment[]>(() => getPathSegments(path))

/** The copy button only shows with the pointer or focus on the bar, but stays to say "Copied" */
const copied = ref<boolean>(false)

const bar = useTemplateRef<HTMLElement>('bar')
const theme = inject(REQUEST_BAR_THEME, undefined)

const updateMethodColor = (): void => {
  const methodLabel = bar.value?.querySelector<HTMLElement>(
    '.operation-request-bar-method',
  )
  if (!bar.value || !methodLabel) {
    return
  }

  const barStyle = getComputedStyle(bar.value)
  const methodStyle = getComputedStyle(methodLabel)
  const color = getReadableMethodColor(
    methodStyle
      .getPropertyValue('--operation-request-bar-method-preferred')
      .trim(),
    barStyle.backgroundColor,
    barStyle.getPropertyValue('--scalar-background-1').trim(),
  )
  if (color) {
    methodLabel.style.setProperty(
      '--operation-request-bar-method-readable',
      color,
    )
  }
}

watchPostEffect(() => {
  // The stylesheet and mode class must reach the DOM before we read the palette.
  void theme?.value
  void method
  updateMethodColor()
})
useEventListener('resize', updateMethodColor, { passive: true })
</script>

<template>
  <!--
    The address of the operation, laid out like the address bar of the API client it opens:
    method, path, copy and send. `data-scalar-request-bar` is what the client grows out of when
    Test Request opens it (see `client-launcher.ts`).
  -->
  <div
    ref="bar"
    class="operation-request-bar"
    data-scalar-request-bar>
    <!-- A method and a path read left to right in every language, as they do in the client -->
    <div
      class="operation-request-bar-address"
      dir="ltr">
      <HttpMethod
        as="span"
        class="operation-request-bar-method"
        :method
        property="--operation-request-bar-method-color" />
      <span
        class="operation-request-bar-path"
        :class="{ 'operation-request-bar-path--deprecated': deprecated }">
        <template
          v-for="(segment, index) in segments"
          :key="index">
          <template v-if="segment.type === 'separator'">
            <template v-if="index !== 0"
              ><span class="operation-request-bar-gap"></span><wbr /></template
            ><span class="operation-request-bar-separator">/</span>
          </template>
          <span
            v-else-if="segment.type === 'variable'"
            class="operation-request-bar-variable"
            >{{ segment.value }}</span
          >
          <ScalarWrappingText
            v-else
            :text="segment.value" />
        </template>
      </span>
    </div>
    <div class="operation-request-bar-actions">
      <ScalarCopy
        v-model:copied="copied"
        class="operation-request-bar-copy"
        :class="{ 'operation-request-bar-copy--copied': copied }"
        :content="path"
        :placement="copyLabelPlacement">
        <template #copy>{{ translate('actions.copyEndpointUrl') }}</template>
        <template #copied>{{ translate('actions.copied') }}</template>
        <template #backdrop>
          <ScalarCopyBackdrop class="operation-request-bar-copy-backdrop" />
        </template>
      </ScalarCopy>
      <TestRequestButton
        v-if="!hideTestRequestButton"
        :id
        :eventBus
        :exampleName
        :method
        :path
        :requestBodyCompositionSelection
        short />
    </div>
  </div>
</template>

<style scoped>
.operation-request-bar {
  /* One step off the page, like the address bar of the API client */
  --operation-request-bar-background: var(--scalar-background-1);
  /* The height of the controls, which a single line of the path centers on */
  --operation-request-bar-control: 28px;
  /* The height of a line of the path */
  --operation-request-bar-line: 20px;
  /*
   * The room around the controls. With it the bar is 39.5px tall, which is how far the header of
   * the request example beside it reaches (the card's 4px padding and a header of 35.5px, see
   * ScalarCardHeader.vue). The address then sits on the line of that card's title, and the bar
   * ends where the card's code begins.
   */
  --operation-request-bar-inset: 5.75px;

  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 4px 12px;

  min-width: 0;
  padding-block: var(--operation-request-bar-inset);
  padding-inline: 12px var(--operation-request-bar-inset);
  /* The corner of the cards beside it (see ScalarCard.vue) */
  border-radius: var(--scalar-radius-2xl);

  background: var(--operation-request-bar-background);
  box-shadow: inset 0 0 0 var(--scalar-border-width) var(--scalar-border-color);

  color: var(--scalar-color-1);
  font-size: var(--scalar-small);
  line-height: var(--operation-request-bar-line);
}

/*
 * A long path wraps instead of being cut off: the address is what the visitor came to read. Its
 * first line stays level with the controls, which keep to the top of the bar.
 *
 * The address is only as wide as it needs to be. It reads left to right in every language, and
 * this keeps it at the start of the bar in a right-to-left one, away from the controls.
 */
.operation-request-bar-address {
  display: flex;
  flex: 1 1 0;
  align-items: flex-start;
  gap: 10px;

  min-width: min(100%, 6rem);
  padding-block: calc(
    (var(--operation-request-bar-control) - var(--operation-request-bar-line)) /
      2
  );

  font-family: var(--scalar-font-code);
}

/*
 * Set like the method in the address bar of the API client: small, and centered on the first line
 * of the path. On the baseline of the path, lettering this small would sit low beside it.
 */
.operation-request-bar-method {
  display: flex;
  flex-shrink: 0;
  align-items: center;

  height: var(--operation-request-bar-line);

  --operation-request-bar-method-preferred: var(
    --operation-request-bar-method-color
  );
  color: var(--operation-request-bar-method-readable, var(--scalar-color-1));
  font-size: var(--scalar-font-size-7);
  font-weight: var(--scalar-bold);
  line-height: normal;
}
/* Give server-rendered bars a readable method while the client resolves the theme shade. */
@supports (color: contrast-color(white)) {
  .operation-request-bar-method {
    color: var(
      --operation-request-bar-method-readable,
      contrast-color(var(--operation-request-bar-background))
    );
  }
}

@supports (color: color-mix(in srgb, black, white)) {
  .operation-request-bar {
    --operation-request-bar-background: color-mix(
      in srgb,
      var(--scalar-background-1),
      var(--scalar-background-2)
    );
  }
}

/* Preserve the palette's usual shades. The runtime check also handles custom backgrounds. */
@supports (color: oklab(from white l a b)) {
  .operation-request-bar-method {
    --operation-request-bar-method-preferred: oklab(
      from var(--operation-request-bar-method-color)
        clamp(
          var(--operation-request-bar-method-min-lightness, 0),
          l,
          var(--operation-request-bar-method-max-lightness, 1)
        )
        calc(
          a *
            min(
              1,
              var(--operation-request-bar-method-max-lightness, 1) / l,
              (1 - var(--operation-request-bar-method-min-lightness, 0)) /
                (1 - l)
            )
        )
        calc(
          b *
            min(
              1,
              var(--operation-request-bar-method-max-lightness, 1) / l,
              (1 - var(--operation-request-bar-method-min-lightness, 0)) /
                (1 - l)
            )
        )
    );
  }
}

.operation-request-bar-path {
  min-width: 0;
  overflow-wrap: anywhere;
}
.operation-request-bar-path--deprecated {
  text-decoration: line-through;
}

/*
 * The slashes are set apart with margins, not spaces, so selecting the path still copies the real
 * one. The room before a slash belongs to the segment before it: a long path wraps in front of a
 * slash, and every line then starts flush with its slash.
 */
.operation-request-bar-gap {
  margin-inline-start: 0.4ch;
}
/* Dimmer than the segments, and still text: the third text color is too faint on this surface */
.operation-request-bar-separator {
  margin-inline-end: 0.4ch;
  color: var(--scalar-color-2);
}

/* A variable stays in one piece and moves to the next line whole, unless it is longer than a line */
.operation-request-bar-variable {
  padding: 2px 5px;
  border-radius: var(--scalar-radius);
  background: var(--scalar-background-3);
  /* A variable that wraps keeps its padding and corners on both lines */
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
}

.operation-request-bar-actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 10px;

  max-width: 100%;
  min-height: var(--operation-request-bar-control);
  margin-inline-start: auto;
}

/*
 * The copy button waits for the pointer or the keyboard to reach the bar. It keeps its place in
 * the tab order while hidden, and it stays while it says "Copied".
 */
.operation-request-bar-copy {
  flex-shrink: 0;
  background: var(--operation-request-bar-background);
  opacity: 0;
  transition: opacity 0.15s ease-in-out;
}
.operation-request-bar:hover .operation-request-bar-copy,
.operation-request-bar:focus-within .operation-request-bar-copy,
.operation-request-bar-copy--copied {
  opacity: 1;
}
/* Nothing to hover on a touch screen, so the button is always there */
@media (hover: none) {
  .operation-request-bar-copy {
    opacity: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .operation-request-bar-copy {
    transition: none;
  }
}
/* The label opens over the end of the path and needs the bar behind it to stay readable */
.operation-request-bar :deep(.operation-request-bar-copy-backdrop) {
  background: var(--operation-request-bar-background);
}
</style>

<style>
/*
 * ---- Growing into the API client ----
 *
 * Test Request opens the client in a view transition, in which this bar becomes the client's
 * address bar. The names only exist on the bar the click came from, and only while the browser
 * captures the page before the client opens. The client side names its address bar the same way
 * once it is open (see AddressBar.vue and ModalClientContainer.vue in @scalar/api-client).
 *
 * This block is not scoped: the transition pseudo-elements belong to the document root.
 */
:root[data-scalar-request-morph='from'] [data-scalar-request-morph-origin] {
  view-transition-name: scalar-request-bar;
}
:root[data-scalar-request-morph='from']
  [data-scalar-request-morph-origin]
  .operation-request-bar-method {
  view-transition-name: scalar-request-method;
}
:root[data-scalar-request-morph='from']
  [data-scalar-request-morph-origin]
  .operation-request-bar-path {
  view-transition-name: scalar-request-path;
}
:root[data-scalar-request-morph='from']
  [data-scalar-request-morph-origin]
  .show-api-client-button {
  view-transition-name: scalar-request-send;
}
:root[data-scalar-request-morph='from']
  [data-scalar-request-morph-origin]
  .show-api-client-button-content {
  view-transition-name: scalar-request-send-label;
}
/*
 * A focus ring would be stretched along with the picture of the button. Focus moves into the
 * client as it opens, so the ring leaves with the click that opened it.
 */
:root[data-scalar-request-morph]
  [data-scalar-request-morph-origin]
  .show-api-client-button {
  outline-color: transparent;
}
/* The copy button has no counterpart to travel to, so it leaves before the picture is taken */
:root[data-scalar-request-morph]
  [data-scalar-request-morph-origin]
  .operation-request-bar-copy {
  visibility: hidden;
}
/*
 * The client writes the path plainly, without the room around the slashes or inside a variable.
 * The path closes up for the picture, which puts every letter where the client has it, and one
 * fades into the other without a double image. The script holds the height of the bar meanwhile,
 * in case the path wraps differently without that room (see `client-launcher.ts`).
 */
:root[data-scalar-request-morph='from']
  [data-scalar-request-morph-origin]
  :is(.operation-request-bar-gap, .operation-request-bar-separator) {
  margin-inline: 0;
}
:root[data-scalar-request-morph='from']
  [data-scalar-request-morph-origin]
  .operation-request-bar-variable {
  padding-inline: 0;
}
/*
 * Once the client is open the bar has left for it. Without this it would be part of the picture
 * of the page again and show through the client while that fades in. It is only made see-through:
 * a hidden button could not take the focus back if the client is closed again right away.
 */
:root[data-scalar-request-morph='to'] [data-scalar-request-morph-origin] {
  opacity: 0;
}

/* The page itself does not change: this fades the client's backdrop in */
:root[data-scalar-request-morph]::view-transition-old(root),
:root[data-scalar-request-morph]::view-transition-new(root) {
  animation-duration: 300ms;
}

/* Everything that travels does so together */
:root[data-scalar-request-morph]::view-transition-group(scalar-request-bar),
:root[data-scalar-request-morph]::view-transition-group(scalar-request-method),
:root[data-scalar-request-morph]::view-transition-group(scalar-request-path),
:root[data-scalar-request-morph]::view-transition-group(scalar-request-send),
:root[data-scalar-request-morph]::view-transition-group(
    scalar-request-send-label
  ) {
  animation-duration: 420ms;
  animation-timing-function: cubic-bezier(0.32, 0.72, 0, 1);
}
/* The client fades in underneath, the bar travels above it, and the bar's contents above the bar */
:root[data-scalar-request-morph]::view-transition-group(scalar-request-client) {
  z-index: 1;
}
:root[data-scalar-request-morph]::view-transition-group(scalar-request-bar) {
  z-index: 2;
}
:root[data-scalar-request-morph]::view-transition-group(scalar-request-method),
:root[data-scalar-request-morph]::view-transition-group(scalar-request-path),
:root[data-scalar-request-morph]::view-transition-group(scalar-request-send) {
  z-index: 3;
}
:root[data-scalar-request-morph]::view-transition-group(
    scalar-request-send-label
  ) {
  z-index: 4;
}

:root[data-scalar-request-morph]::view-transition-new(scalar-request-client) {
  animation: scalar-request-client-in 320ms cubic-bezier(0.32, 0.72, 0, 1) both;
}
@keyframes scalar-request-client-in {
  from {
    opacity: 0;
    scale: 0.98;
  }
}

@keyframes scalar-request-fade-in {
  from {
    opacity: 0;
  }
}
@keyframes scalar-request-fade-out {
  to {
    opacity: 0;
  }
}

/*
 * The two boxes: the bar and the send button. Both pictures stretch to the box as it changes
 * shape. The old one stays underneath and the new one fades in over it, so the box is never
 * see-through on the way. The new picture holds what only the client has (the server, its own
 * buttons), which shows late, once the box is close to its final shape.
 */
:root[data-scalar-request-morph]::view-transition-old(scalar-request-bar),
:root[data-scalar-request-morph]::view-transition-new(scalar-request-bar),
:root[data-scalar-request-morph]::view-transition-old(scalar-request-send),
:root[data-scalar-request-morph]::view-transition-new(scalar-request-send) {
  height: 100%;
  mix-blend-mode: normal;
}
:root[data-scalar-request-morph]::view-transition-old(scalar-request-bar),
:root[data-scalar-request-morph]::view-transition-old(scalar-request-send) {
  animation: none;
}
:root[data-scalar-request-morph]::view-transition-new(scalar-request-bar),
:root[data-scalar-request-morph]::view-transition-new(scalar-request-send) {
  animation: scalar-request-fade-in 420ms cubic-bezier(0.5, 0, 0.9, 0.6) both;
}

/*
 * The text: method, path and the label of the button. The wording, the size or the spacing
 * differs between the two sides, so a picture is never stretched. Each keeps its own size and one
 * swiftly fades into the other while they travel.
 */
:root[data-scalar-request-morph]::view-transition-old(scalar-request-method),
:root[data-scalar-request-morph]::view-transition-new(scalar-request-method),
:root[data-scalar-request-morph]::view-transition-old(scalar-request-path),
:root[data-scalar-request-morph]::view-transition-new(scalar-request-path),
:root[data-scalar-request-morph]::view-transition-old(
    scalar-request-send-label
  ),
:root[data-scalar-request-morph]::view-transition-new(
    scalar-request-send-label
  ) {
  height: 100%;
  width: 100%;
  object-fit: none;
  object-position: left center;
  mix-blend-mode: plus-lighter;
}
:root[data-scalar-request-morph]::view-transition-old(scalar-request-method),
:root[data-scalar-request-morph]::view-transition-old(scalar-request-path),
:root[data-scalar-request-morph]::view-transition-old(
    scalar-request-send-label
  ) {
  animation: scalar-request-fade-out 160ms linear both;
}
:root[data-scalar-request-morph]::view-transition-new(scalar-request-method),
:root[data-scalar-request-morph]::view-transition-new(scalar-request-path),
:root[data-scalar-request-morph]::view-transition-new(
    scalar-request-send-label
  ) {
  animation: scalar-request-fade-in 160ms linear both;
}
/* "Test Request" is longer than what it becomes, and must not hang out of the shrinking button */
:root[data-scalar-request-morph]::view-transition-image-pair(
    scalar-request-send-label
  ) {
  overflow: clip;
}

/*
 * A path that wraps is taller than the one line the client gives it. Its first line reads the
 * same as the client's, so the pictures meet there instead of on their centers (the script sets
 * the property, see `client-launcher.ts`), and the box cuts the other lines off as it closes.
 */
:root[data-scalar-request-morph]::view-transition-old(scalar-request-path),
:root[data-scalar-request-morph]::view-transition-new(scalar-request-path) {
  object-position: left var(--scalar-request-morph-path-align, center);
}
:root[data-scalar-request-morph]::view-transition-image-pair(
    scalar-request-path
  ) {
  overflow: clip;
}

/*
 * The method is set the same on both sides, and the client centers it in a box with room around
 * it. Both pictures sit on the center of the box that travels, so the letters stay on top of each
 * other all the way.
 */
:root[data-scalar-request-morph]::view-transition-old(scalar-request-method),
:root[data-scalar-request-morph]::view-transition-new(scalar-request-method) {
  object-position: center center;
}

/*
 * The script never starts a transition under reduced motion; if one ever starts, keep it still.
 * A `*` argument adds nothing to specificity, so the second `:root` is what puts these above the
 * named rules.
 */
@media (prefers-reduced-motion: reduce) {
  :root:root[data-scalar-request-morph]::view-transition-group(*),
  :root:root[data-scalar-request-morph]::view-transition-old(*),
  :root:root[data-scalar-request-morph]::view-transition-new(*) {
    animation: none;
  }
}
/*
 * The preferred range for the built-in palettes. The method is adjusted further if its actual
 * background needs more contrast.
 */
.light-mode {
  --operation-request-bar-method-min-lightness: 0;
  --operation-request-bar-method-max-lightness: 0.52;
}
.dark-mode {
  --operation-request-bar-method-min-lightness: 0.66;
  --operation-request-bar-method-max-lightness: 1;
}
</style>
