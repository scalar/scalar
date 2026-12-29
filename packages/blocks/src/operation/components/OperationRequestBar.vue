<script lang="ts">
const pathMeasurements = new WeakMap<Element, () => void>()
let pathResizeObserver: ResizeObserver | undefined

/** Share one observer across operations, including those a long reference keeps mounted. */
const observePathSize = (
  elements: readonly HTMLElement[],
  onResize: () => void,
): (() => void) => {
  const observer = (pathResizeObserver ??= new ResizeObserver((entries) => {
    const measurements = new Set(
      entries.map(({ target }) => pathMeasurements.get(target)),
    )
    for (const measure of measurements) {
      measure?.()
    }
  }))

  for (const element of elements) {
    pathMeasurements.set(element, onResize)
    observer.observe(element)
  }

  return () => {
    for (const element of elements) {
      observer.unobserve(element)
      pathMeasurements.delete(element)
    }
  }
}
</script>

<script setup lang="ts">
import { ScalarIconButton } from '@scalar/components/icon-button'
import { ScalarIconCheck, ScalarIconCopy } from '@scalar/icons'
import { useToasts } from '@scalar/use-toasts'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import { useTimeoutFn } from '@vueuse/core'
import {
  computed,
  inject,
  ref,
  useTemplateRef,
  watchPostEffect,
  type ComponentPublicInstance,
} from 'vue'

import HttpMethod from '../../code-example/components/HttpMethod.vue'
import { useTooltipWithoutDescription } from '../../shared/use-tooltip-without-description'
import { getPathSegments, type PathSegment } from '../helpers/get-path-segments'
import { getReadableMethodColor } from '../helpers/get-readable-method-color'
import { useLocalization } from '../localization'
import { REQUEST_BAR_THEME } from '../request-bar-context'
import TestRequestButton from './TestRequestButton.vue'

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

const { translate } = useLocalization()
const { toast } = useToasts()

const segments = computed<PathSegment[]>(() => getPathSegments(path))

const copyButton = useTemplateRef<ComponentPublicInstance>('copyButton')

// The tooltip says "Copy endpoint URL", which is the name of the button already
useTooltipWithoutDescription(copyButton)

/** The copy button only shows with the pointer or focus on the bar, but stays to say "Copied" */
const copied = ref<boolean>(false)
const { start: keepCopied } = useTimeoutFn(() => (copied.value = false), 1500, {
  immediate: false,
})

/**
 * Puts the text on the clipboard and says whether it got there, so the button only says "Copied"
 * when it did. The `copied` of VueUse's `useClipboard` turns true whatever the browser answers.
 *
 * The Clipboard API is missing on an insecure origin, and can be refused, in a frame without the
 * permission for example. A hidden field is the older way, which still copies there during a click.
 */
const writeToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Missing or refused, so we try the hidden field
  }

  // The field takes the focus to copy, and gives it back to the button if the button had it
  const button: unknown = copyButton.value?.$el
  const focusedButton =
    button instanceof HTMLElement && button.matches(':focus')
      ? button
      : undefined

  const field = document.createElement('textarea')
  field.value = text
  // Read-only keeps the keyboard of a phone closed. Pinned to the top of the window, the field
  // never scrolls the page down to itself.
  field.setAttribute('readonly', '')
  field.style.position = 'fixed'
  field.style.top = '0'
  field.style.opacity = '0'
  document.body.append(field)
  field.focus({ preventScroll: true })
  field.select()

  try {
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    field.remove()
    focusedButton?.focus({ preventScroll: true })
  }
}

const copyPath = async (): Promise<void> => {
  copied.value = await writeToClipboard(path)
  if (copied.value) {
    keepCopied()
    return
  }

  // Said the way the copy buttons in the row beside the bar say it. A page without a toaster, such
  // as one with the Operation block on its own, shows nothing, which is still better than a
  // "Copied" that is not true.
  toast(translate('actions.copyEndpointUrlFailed'), 'error')
}

const bar = useTemplateRef<HTMLElement>('bar')
const theme = inject(REQUEST_BAR_THEME, undefined)
const pathScroller = useTemplateRef<HTMLElement>('pathScroller')
const pathText = useTemplateRef<HTMLElement>('pathText')
const pathOverflows = ref(false)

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

/*
 * The colors depend on the color mode and the styles of the page, and never on the size of the
 * window. We measure again only when `REQUEST_BAR_THEME` changes, so a renderer that can switch
 * palettes must provide it (see request-bar-context.ts). We do not measure on a resize: a long
 * reference keeps every operation it has shown mounted, and each bar would read its styles.
 */
watchPostEffect(() => {
  // The stylesheet and mode class must reach the DOM before we read the palette.
  void theme?.value
  void method
  updateMethodColor()
})

watchPostEffect((onCleanup) => {
  const scroller = pathScroller.value
  const text = pathText.value
  if (!scroller || !text) {
    return
  }

  /** Measure the text separately because the space reserved for Copy can also overflow. */
  const measure = (): void => {
    pathOverflows.value = text.offsetWidth > scroller.clientWidth
  }

  if (typeof ResizeObserver !== 'undefined') {
    onCleanup(observePathSize([scroller, text], measure))
  }
})
</script>

<template>
  <!--
    The address of the operation, laid out like the address bar of the API client it opens:
    method, path, copy and send. `data-scalar-request-bar` is what the client grows out of when
    Test Request opens it (see `client-launcher.ts` in @scalar/api-reference).
  -->
  <div
    ref="bar"
    class="operation-request-bar"
    data-scalar-request-bar>
    <div
      class="operation-request-bar-address"
      :class="{ 'operation-request-bar-address--copied': copied }">
      <!--
        A method and a path read left to right in every language, as they do in the client. Only
        this box turns them, so the address around it keeps the direction of the page, and in a
        right-to-left language they still sit at the start of the bar, away from the controls.

        The Markdown of the page lists the method and the path as two fields, so
        `data-markdown-ignore` tells a tool that compares the page with its Markdown not to look
        for this line there. The space keeps them two words for anything else that reads the text
        of the page; it is not drawn, because the box is a flex row.
      -->
      <span
        class="operation-request-bar-address-text"
        data-markdown-ignore
        dir="ltr">
        <HttpMethod
          as="span"
          class="operation-request-bar-method"
          :method
          property="--operation-request-bar-method-color" />{{ ' ' }}
        <!-- Safari needs an explicit Tab stop for scrolling. Skip it when all of the text fits. -->
        <span
          ref="pathScroller"
          class="operation-request-bar-path"
          :class="{ 'operation-request-bar-path--deprecated': deprecated }"
          :tabindex="pathOverflows ? 0 : -1">
          <span
            ref="pathText"
            class="inline-block">
            <template
              v-for="(segment, index) in segments"
              :key="index">
              <span
                v-if="segment.type === 'separator'"
                class="operation-request-bar-separator"
                >/</span
              >
              <span
                v-else-if="segment.type === 'variable'"
                class="operation-request-bar-variable"
                >{{ segment.value }}</span
              >
              <template v-else>{{ segment.value }}</template>
            </template>
          </span>
        </span>
      </span>
      <!--
        The words go in a tooltip, so they never cover the end of the path. The name of the button
        stays "Copy endpoint URL" whatever it just did; the tooltip says "Copied" to the pointer,
        and the status beside the button says it to a screen reader, once.

        It ends the address, so it stays beside the path when Test goes under it. With a pointer it
        comes over the end of the path instead of taking room of its own (see the styles).

        ScalarIconButton leaves its hidden label out when it has a tooltip, so the name is set here.
      -->
      <ScalarIconButton
        ref="copyButton"
        :aria-label="translate('actions.copyEndpointUrl')"
        class="operation-request-bar-copy bg-b-2 p-1.25"
        :class="{ 'operation-request-bar-copy--copied text-c-1': copied }"
        :icon="copied ? ScalarIconCheck : ScalarIconCopy"
        :label="
          copied
            ? translate('actions.copied')
            : translate('actions.copyEndpointUrl')
        "
        size="sm"
        tooltip="bottom"
        variant="ghost"
        @click="copyPath" />
      <span
        aria-live="polite"
        class="sr-only"
        >{{ copied ? translate('actions.copied') : '' }}</span
      >
    </div>
    <div
      v-if="!hideTestRequestButton"
      class="operation-request-bar-test">
      <TestRequestButton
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
  --operation-request-bar-control: 26px;
  /* The height of a line of the path */
  --operation-request-bar-line: 20px;
  /*
   * The room around the controls. With it the bar is 32px tall, the height of the address bar of
   * the API client it turns into, which keeps the same room around its send button (see
   * AddressBar.vue in @scalar/api-client).
   */
  --operation-request-bar-inset: 3px;

  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  /*
   * Test goes under the address when they do not fit side by side, which takes a long translated
   * label or a very narrow bar. Beside the address, Test is 5px from it, which with the room at the
   * end of the address leaves the copy button 6px from Test.
   */
  gap: 4px 5px;

  min-width: 0;
  padding: var(--operation-request-bar-inset);
  /* The corner of the address bar of the client */
  border-radius: var(--scalar-radius-lg);

  background: var(--operation-request-bar-background);
  box-shadow: inset 0 0 0 var(--scalar-border-width) var(--scalar-border-color);

  color: var(--scalar-color-1);
  font-size: var(--scalar-small);
  line-height: var(--operation-request-bar-line);
}

/*
 * The address takes the room Test leaves, so a long path scrolls beside it instead of pushing it
 * onto a line of its own. It keeps the direction of the page, and the method and the path inside it
 * are only as wide as they need to be, so in a right-to-left language they sit at the start of the
 * bar, away from Test. The copy button ends it.
 *
 * Beside Test, the address takes all the room there is: it outweighs Test a million to one, so the
 * share of Test is less than the smallest step a browser lays out.
 */
.operation-request-bar-address {
  display: flex;
  flex: 1000000 1 0;
  justify-content: space-between;
  gap: 12px;

  /* 96px for the method and the path, and 42px for the room at both ends and the copy button */
  min-width: min(100%, 138px);
  padding-block: calc(
    (var(--operation-request-bar-control) - var(--operation-request-bar-line)) /
      2
  );
  /*
   * 12px before the method, as in the address bar of the client. The copy button reaches 4px into
   * the 5px at the end, so it keeps 4px from the end of the bar, as from the top and bottom.
   */
  padding-inline: calc(12px - var(--operation-request-bar-inset)) 5px;

  font-family: var(--scalar-font-code);
}

/* The method and the path, which read left to right in every language (see the template) */
.operation-request-bar-address-text {
  display: flex;
  align-items: flex-start;
  gap: 10px;

  /* Shrinks with the address in a very narrow bar, instead of hanging out past its end */
  min-width: 0;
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

/*
 * A long path stays on one line, as it does in the address bar of the client, and scrolls instead of
 * wrapping. The scrollbar is hidden, as it is in the client: a trackpad, a wheel with Shift, or the
 * arrow keys once the path has the focus still scroll it, and the copy button copies all of it.
 *
 * The path only scrolls sideways. The highlight of a variable reaches past its line, which the
 * scroller would otherwise cut, so the scroller is as tall as the highlight without taking more room.
 */
.operation-request-bar-path {
  min-width: 0;
  margin-block: -2px;
  padding-block: 2px;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  white-space: nowrap;
}
.operation-request-bar-path::-webkit-scrollbar {
  display: none;
}
/*
 * The keyboard reaches the path, which scrolls on a narrow screen. Its fades would cut a ring of its own,
 * so the bar draws the ring, as the address bar of the client does while its path has the focus.
 */
.operation-request-bar-path:focus-visible {
  outline: none;
}
.operation-request-bar:has(.operation-request-bar-path:focus-visible) {
  outline: 1px solid var(--scalar-focus-color);
}
.operation-request-bar-path--deprecated {
  text-decoration: line-through;
}

/*
 * The path fades out at an end that has more of it to show, as the address does in the client. The
 * end fades until the path is scrolled all the way, and the start as soon as it is scrolled at all.
 *
 * The fades follow the scroll. A path that fits cannot scroll, so its timeline is inactive and the
 * animations do nothing: it gets no fade, and no mask at all. A browser without scroll-driven
 * animations shows a long path cut off at the end of the address instead.
 *
 * Where the copy button comes over the path, the path can scroll on past its last letter, into the
 * room it keeps for the button. The fade at the end is gone by the time the last letter shows, so a
 * path that fits shows whole, with no fade, whatever room it keeps.
 */
@supports (animation-timeline: scroll()) {
  .operation-request-bar-path {
    /* As wide as the fade at the end of the address bar of the client (see AddressBar.vue in @scalar/api-client) */
    --operation-request-bar-path-fade: 24px;
    /* One layer fades the start and the other the end, and the path shows where both let it */
    --operation-request-bar-path-mask:
      linear-gradient(
        to right,
        transparent,
        black var(--operation-request-bar-path-fade)
      ),
      linear-gradient(
        to left,
        transparent,
        black var(--operation-request-bar-path-fade)
      );

    mask-composite: intersect;
    mask-repeat: no-repeat;

    /* Longhands, since the shorthand would reset the timeline */
    animation-name:
      operation-request-bar-path-fade-start, operation-request-bar-path-fade-end;
    animation-duration: auto;
    animation-timing-function: linear;
    animation-fill-mode: both;
    animation-timeline: scroll(self inline);
    /*
     * Each fade comes or goes over a stretch of the scroll as long as the fade is wide. The one at
     * the end goes as the last letter reaches the end of the path, before the room after it.
     */
    animation-range:
      0 var(--operation-request-bar-path-fade),
      calc(
          100% - var(--operation-request-bar-path-fade) -
            var(--operation-request-bar-path-room, 0px)
        )
        calc(100% - var(--operation-request-bar-path-room, 0px));
  }
}

/*
 * The fade at the start waits one fade's width before the path, so it is not there at first, and
 * moves onto the path as it scrolls. A layer is as wide as the path and one fade, so it still covers
 * all of the path wherever it is.
 */
@keyframes operation-request-bar-path-fade-start {
  from {
    mask-image: var(--operation-request-bar-path-mask);
    mask-position:
      calc(-1 * var(--operation-request-bar-path-fade)) 0,
      0 0;
  }
  to {
    mask-image: var(--operation-request-bar-path-mask);
    mask-position:
      0 0,
      0 0;
  }
}

/* The fade at the end is on the path at first, and moves past its end as it scrolls there */
@keyframes operation-request-bar-path-fade-end {
  from {
    mask-image: var(--operation-request-bar-path-mask);
    mask-size:
      calc(100% + var(--operation-request-bar-path-fade)) 100%,
      100% 100%;
  }
  to {
    mask-image: var(--operation-request-bar-path-mask);
    mask-size:
      calc(100% + var(--operation-request-bar-path-fade)) 100%,
      calc(100% + var(--operation-request-bar-path-fade)) 100%;
  }
}

/*
 * The path is spaced the way the client writes it, with nothing between a slash and its segments,
 * so it keeps its letters in place when Test Request turns the bar into the address bar of the
 * client.
 *
 * The slash is dimmer than the segments, and still text: the third text color is too faint on this
 * surface.
 */
.operation-request-bar-separator {
  color: var(--scalar-color-2);
}

/* A variable is highlighted, and the highlight takes no room across the line, as with the slashes */
.operation-request-bar-variable {
  padding-block: 2px;
  border-radius: var(--scalar-radius);
  background: var(--scalar-background-3);
}

/*
 * Beside the address, Test is as wide as its label. Under it, Test takes the whole line, and keeps
 * as much room from the sides of the bar as from its bottom.
 */
.operation-request-bar-test {
  display: grid;
  flex: 1 0 auto;

  max-width: 100%;
}

/*
 * The copy button waits for the pointer or the keyboard to reach the bar. It keeps its place in
 * the tab order while hidden, and it stays while it says "Copied". It draws 4px past the room it
 * takes, which keeps it 4px from the end of the bar, as from the top and bottom.
 */
.operation-request-bar-copy {
  flex-shrink: 0;
  align-self: center;
  margin: -4px;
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

/*
 * With a pointer, the button only shows on the way to it, so it takes no room of its own: a long
 * path runs on to Test, and fades out just before it. The button comes over the end of the path,
 * and the letters under it fade out of its way, so it never covers them on a bar that lets the page
 * through. Only the bar the pointer or the keyboard is on gets the mask that does this, so a bar at
 * rest is drawn the same as without it.
 *
 * After its last letter, the path keeps as much room as the button and its fade cover, so it can
 * scroll out from under them. That room is never a reason to fade the path (see the fades).
 *
 * While hidden, the button lets the pointer through, so a finger on the end of the path scrolls
 * it on a touch screen that also has a trackpad.
 *
 * A right-to-left page keeps a room for the button beside the path instead. The method and the path
 * sit at the start of the bar there, so the end of the address holds the method of a long path,
 * which the button must not cover. A touch screen keeps the button in the flow, since it is always
 * there.
 */
@media (hover: hover) {
  .operation-request-bar {
    /* How much of the path the button comes over, as it ends 4px past the end of the path */
    --operation-request-bar-copy-cover: 20px;
    /* The fade in front of the button */
    --operation-request-bar-copy-fade: 16px;
    /* The room the address keeps for the button beside the path */
    --operation-request-bar-copy-room: 0px;
  }
  /*
   * Right to left above the bar, with no left-to-right box inside it, so a reference in English on a
   * page in Arabic stays left to right. This stands in for the nearest direction, which `:dir()`
   * would give, but the build rewrites `:dir()` into a list of languages. It takes a reference in
   * Arabic inside a left-to-right box on a page in Arabic for left to right.
   */
  [dir='rtl']
    .operation-request-bar:not([dir='rtl'] [dir='ltr'] .operation-request-bar) {
    --operation-request-bar-copy-cover: 0px;
    --operation-request-bar-copy-fade: 0px;
    /* The 12px gap and the 16px the button takes in the flow on a touch screen */
    --operation-request-bar-copy-room: 28px;
  }

  .operation-request-bar-address {
    --operation-request-bar-path-room: calc(
      var(--operation-request-bar-copy-cover) +
        var(--operation-request-bar-copy-fade)
    );

    position: relative;
    padding-inline-end: calc(5px + var(--operation-request-bar-copy-room));
  }
  .operation-request-bar-copy {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 1px;
    margin: auto 0;
    pointer-events: none;
  }
  .operation-request-bar:hover .operation-request-bar-copy,
  .operation-request-bar:focus-within .operation-request-bar-copy,
  .operation-request-bar-copy--copied {
    pointer-events: auto;
  }
  .operation-request-bar-path::after {
    content: '';
    display: inline-block;
    width: var(--operation-request-bar-path-room);
  }

  /*
   * The mask is as wide as the method and the path and the room after them, and slides over by the
   * room, which brings its fade and the clear stretch after it in from past the end. On the way
   * out it slides back first, and goes once it is gone.
   *
   * `allow-discrete` stays in the shorthand: the build would move a `transition-behavior` of its
   * own in front of it, where the shorthand resets it. A browser that does not know the keyword
   * drops the transition, and shows and hides the mask at once.
   *
   * The box reaches over the highlights of the variables, which the mask would cut off.
   */
  .operation-request-bar-address-text {
    margin-block: -2px;
    padding-block: 2px;

    mask-repeat: no-repeat;
    mask-size: calc(100% + var(--operation-request-bar-path-room)) 100%;

    transition:
      mask-position 0.15s ease-in-out,
      mask-image 0s 0.15s allow-discrete;
  }
  .operation-request-bar:hover .operation-request-bar-address-text,
  .operation-request-bar:focus-within .operation-request-bar-address-text,
  .operation-request-bar-address--copied .operation-request-bar-address-text {
    mask-image: linear-gradient(
      to left,
      transparent var(--operation-request-bar-copy-cover),
      black var(--operation-request-bar-path-room)
    );
    mask-position: calc(-1 * var(--operation-request-bar-path-room)) 0;
    transition-delay: 0s;
  }
}

@media (prefers-reduced-motion: reduce) {
  .operation-request-bar-copy,
  .operation-request-bar-address-text {
    transition: none;
  }
}
</style>

<style>
/*
 * ---- Growing into the API client, and back ----
 *
 * Test Request opens the client in a view transition, in which this bar becomes the client's
 * address bar. The names only exist on the bar the click came from, and only while the browser
 * captures the page without the client. The client side names its address bar the same way
 * while it is captured open (see AddressBar.vue and ModalClientContainer.vue in @scalar/api-client).
 *
 * Closing the client runs the same transition the other way round, back into the bar it grew out
 * of. The rules are shared, and the ones that differ on the way back come after them.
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
/*
 * The copy button has no counterpart to travel to, so it leaves before the picture is taken. It is
 * see-through too, so it fades in once the bar is back, with the focus Test has by then. The extra
 * class outweighs the rules that show it on focus and on touch screens. The mask that clears the
 * path for it goes with it, and comes back with it.
 *
 * The bar only carries the attribute while the root does. These rules do not ask the root, so a
 * change there restyles this bar alone, not every bar on the page; the second `:root` keeps the
 * weight the root's attribute gave them.
 */
:root:root
  [data-scalar-request-morph-origin].operation-request-bar
  .operation-request-bar-copy {
  visibility: hidden;
  opacity: 0;
}
:root:root
  [data-scalar-request-morph-origin].operation-request-bar
  .operation-request-bar-address-text {
  mask-image: none;
  mask-position: 0 0;
  transition: none;
}
/*
 * Once the client is open the bar has left for it. Without this it would be part of the picture
 * of the page again and show through the client while that fades in. On the way back the open
 * client is captured first, and the bar is not in that picture for the same reason: it would show
 * through the backdrop in the place the address bar has yet to reach. It is only made see-through:
 * a hidden button could not take the focus back if the client is closed again right away.
 */
:root[data-scalar-request-morph='to'] [data-scalar-request-morph-origin] {
  opacity: 0;
}
/*
 * The bar became the client's address bar, so it stays away for as long as the client is open:
 * back on the page, it would show through the backdrop right behind the address bar. The mark
 * goes when the client closes, and it is gone by the time the browser takes its picture of the
 * page the client goes back into. The bar keeps its place meanwhile, so the page does not move.
 */
.operation-request-bar[data-scalar-request-morph-away] {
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
 * The client shows all of a long path, where the bar shows as much as fits and fades out the rest.
 * The box cuts the client's path off where the bar's ends, and lets more of it in as it widens.
 */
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
 * ---- Going back into the bar ----
 *
 * The script marks the root while the client closes into this bar (see `client-launcher.ts` in
 * @scalar/api-reference). The open client is the old picture then, and the page with this bar the
 * new one. The boxes and the text travel as they do on the way in, and what differs is when
 * things show.
 *
 * The extra attribute sits in `:where()`, so these rules weigh what the ones above weigh and win
 * by coming later, and the rule for reduced motion below still outweighs them.
 */

/* The client has no counterpart on the page: it sinks back and is gone before the bar has landed */
:root[data-scalar-request-morph]:where(
    [data-scalar-request-morph-closing]
  )::view-transition-old(scalar-request-client) {
  animation: scalar-request-client-out 240ms cubic-bezier(0.32, 0.72, 0, 1) both;
}
@keyframes scalar-request-client-out {
  to {
    opacity: 0;
    scale: 0.98;
  }
}

/*
 * On the way in the picture of the address bar shows late, once the box is close to its shape. On
 * the way back what only the client has (the server, its own buttons) has to leave first, before
 * the box narrows and squeezes it. So everything that travels sets off slowly, and the picture of
 * this bar quickly fades in over the address bar while the box still has its shape. The box is
 * still never see-through.
 */
:root[data-scalar-request-morph]:where(
    [data-scalar-request-morph-closing]
  )::view-transition-group(scalar-request-bar),
:root[data-scalar-request-morph]:where(
    [data-scalar-request-morph-closing]
  )::view-transition-group(scalar-request-method),
:root[data-scalar-request-morph]:where(
    [data-scalar-request-morph-closing]
  )::view-transition-group(scalar-request-path),
:root[data-scalar-request-morph]:where(
    [data-scalar-request-morph-closing]
  )::view-transition-group(scalar-request-send),
:root[data-scalar-request-morph]:where(
    [data-scalar-request-morph-closing]
  )::view-transition-group(scalar-request-send-label) {
  animation-duration: 380ms;
  animation-timing-function: cubic-bezier(0.4, 0, 0.1, 1);
}
:root[data-scalar-request-morph]:where(
    [data-scalar-request-morph-closing]
  )::view-transition-new(scalar-request-bar),
:root[data-scalar-request-morph]:where(
    [data-scalar-request-morph-closing]
  )::view-transition-new(scalar-request-send) {
  animation: scalar-request-fade-in 90ms linear both;
}
/* Then the address bar underneath goes, so a see-through bar does not read denser on the way */
:root[data-scalar-request-morph]:where(
    [data-scalar-request-morph-closing]
  )::view-transition-old(scalar-request-bar),
:root[data-scalar-request-morph]:where(
    [data-scalar-request-morph-closing]
  )::view-transition-old(scalar-request-send) {
  animation: scalar-request-fade-out 90ms linear 90ms both;
}

/*
 * The name of a webhook stays editable in the client, so it has no counterpart there and does not
 * travel. It waits until its box has nearly arrived, rather than showing ahead of it.
 */
:root[data-scalar-request-morph]:where(
    [data-scalar-request-morph-closing]
  )::view-transition-new(scalar-request-path):only-child {
  animation-delay: 200ms;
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
