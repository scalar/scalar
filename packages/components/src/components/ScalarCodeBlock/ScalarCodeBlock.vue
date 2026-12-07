<script lang="ts">
import { languages, registerLanguage } from '@scalar/highlight/all'

/**
 * Registers every bundled grammar, once per module rather than once per block.
 *
 * `@scalar/highlight/all` already registers them when it is evaluated, so a
 * bare `import '@scalar/highlight/all'` reads like enough. It is not: that is a
 * side-effect-only import of an external package, and the library build drops
 * it from the emitted module. Storybook hid this because it compiles from
 * source, while the API reference consumes `dist` and lost highlighting
 * entirely — every block fell back to escaped, unscoped text.
 *
 * Registering from a named import keeps a binding the bundler can see used, so
 * the module survives. It lives in this block rather than in `<script setup>`
 * because setup runs for every instance, and a page of API reference renders
 * hundreds of code blocks.
 */
registerLanguage(...languages)

/**
 * Scalar Code Block component
 *
 * Renders syntax-highlighted code using @scalar/highlight.
 * Supports line numbers, credential masking, and an optional copy button.
 * Set --scalar-code-line-height on the component or an ancestor to override its 1.4 line height.
 * Foldable rows use a 24px line height to fit the fold controls.
 *
 * @example
 * <ScalarCodeBlock content="const x = 1" lang="javascript" />
 */
export default {}
</script>
<script lang="ts" setup>
import { prettyPrintJson } from '@scalar/helpers/json/pretty-print-json'
import { tokenize } from '@scalar/highlight'
import {
  canonicalName,
  hljsClass,
  syntaxHighlight,
  syntaxHighlightLines,
} from '@scalar/highlight/compat'
import { ScalarIconCaretDown, ScalarIconCaretRight } from '@scalar/icons'
import { plainTextFromMarkdown } from '@scalar/markdown'
import { useBindCx } from '@scalar/use-hooks/useBindCx'
import { computed, nextTick, ref, useId, watch } from 'vue'

import ScalarCopyBackdrop from '@/components/ScalarCopy/ScalarCopyBackdrop.vue'
import ScalarCodeAnnotation from './ScalarCodeAnnotation.vue'

import { ScalarCodeBlockCopy } from '../ScalarCodeBlock'
import { getCodeFoldRanges } from './get-code-fold-ranges'
import {
  MAX_HIGHLIGHTED_LINE_LENGTH,
  useCodeHighlighting,
} from './use-code-highlighting'
import { useCodeViewport } from './use-code-viewport'
import type { CodeAnnotation, StandardLanguageKey } from './types'

type BaseProps = {
  content?: string | object
  prettyPrintedContent?: string
  /** Tooltip descriptions attached to property-name tokens in the displayed code. */
  annotations?: readonly CodeAnnotation[]
  lang?: StandardLanguageKey | string
  lineNumbers?: boolean
  /** Wrap long lines at the edge of the code scroller. */
  wrap?: boolean
  /** Show disclosure buttons for multi-line blocks in supported languages. */
  foldable?: boolean
  /**
   * Maximum height as a CSS length. Large blocks can virtualize within this scroll area.
   * Browser Find and native selection are limited to mounted lines. Copy uses the full source.
   */
  maxHeight?: string
  hideCredentials?: string | string[]
  copy?: 'always' | 'hover' | false
  /** Show the language in the copy button for multiline code. */
  showCopyLanguage?: boolean
  /** Original content to copy when the displayed content has been masked. */
  copyContent?: string
  /**
   * Accessible name for the code scroller. Long code scrolls inside a focusable region so
   * keyboard users can reach it, and a focusable region needs a name or screen readers announce
   * nothing when focus lands on it.
   */
  label?: string
  /**
   * Accessible name for the copy button. The visible label only reads "Copy" (and the language)
   * while the block is hovered, so the name has to say what is copied on its own.
   */
  copyLabel?: string
}

/**
 * Uses @scalar/highlight for syntax highlighting
 *
 * Requires at least one of content or prettyPrintedContent
 */
const {
  lang = 'plaintext',
  lineNumbers = false,
  wrap = false,
  foldable = false,
  maxHeight,
  copy = 'hover',
  showCopyLanguage = true,
  label = 'Code sample',
  copyLabel,
  copyContent,
  content,
  prettyPrintedContent,
  hideCredentials,
  annotations,
} = defineProps<
  BaseProps &
    (
      | {
          /** Raw unformatted object or string content */
          content: string | object
        }
      | {
          /**
           * Pre-pretty printed content string for better performance
           *
           * Avoids unnecessary costly re-serialization of large content
           */
          prettyPrintedContent: string
        }
    )
>()

/** Base id for the code block */
const id = useId()

/** Formatted the content into an indented json string */
const prettyContent = computed(
  () => prettyPrintedContent ?? prettyPrintJson(content ?? ''),
)
const language = computed(() => lang.trim())
const languageClass = computed(
  () => `language-${canonicalName(language.value)}`,
)

const highlightedCode = computed(() => {
  const html = syntaxHighlight(prettyContent.value, {
    lang: language.value,
    lineNumbers: lineNumbers,
    maskCredentials: hideCredentials,
  })

  // Need to remove the wrapping <pre> element so we can use v-html without another wrapper
  return html.slice(5, -6)
})

const sourceLines = computed(() => prettyContent.value.split('\n'))
const annotationsByOffset = computed(() =>
  hideCredentials?.length || !annotations?.length
    ? undefined
    : new Map(annotations.map(({ offset, text }) => [offset, text])),
)
const annotatedLineOffsets = computed(() => {
  const descriptions = annotationsByOffset.value
  const offsets = new Map<number, number>()
  if (!descriptions) {
    return offsets
  }
  const starts = [...descriptions.keys()].sort((a, b) => a - b)
  let offset = 0
  let annotation = 0
  for (const [index, line] of sourceLines.value.entries()) {
    const end = offset + line.length
    if (starts[annotation] !== undefined && starts[annotation]! < end) {
      offsets.set(index, offset)
      while (starts[annotation] !== undefined && starts[annotation]! < end) {
        annotation++
      }
    }
    offset = end + 1
  }
  return offsets
})

type AnnotatedPart = {
  className: string | undefined
  text: string
  start: number
  annotation?: CodeAnnotation
}

/** Tokenize annotated lines on demand and reuse their parts as rows enter and leave the viewport. */
const annotateLine = computed(() => {
  const descriptions = annotationsByOffset.value
  if (!descriptions) return undefined

  const offsets = annotatedLineOffsets.value
  const lines = sourceLines.value
  const lang = language.value
  const partsByLine = new Map<number, AnnotatedPart[] | undefined>()
  const plainDescriptions = new Map<string, string>()

  return (index: number): AnnotatedPart[] | undefined => {
    const lineOffset = offsets.get(index)
    const line = lines[index]
    if (
      lineOffset === undefined ||
      !line ||
      line.length > MAX_HIGHLIGHTED_LINE_LENGTH
    ) {
      return undefined
    }
    if (partsByLine.has(index)) {
      return partsByLine.get(index)
    }

    const parts = tokenize(line, lang).map(
      ({ scope, text, start }): AnnotatedPart => {
        const part = {
          className:
            scope === null ? undefined : (hljsClass(scope) ?? undefined),
          text,
          start,
        }
        const offset = start + lineOffset
        const markdown =
          scope === 'property' ? descriptions.get(offset) : undefined
        if (!markdown) {
          return part
        }
        const description =
          plainDescriptions.get(markdown) ?? plainTextFromMarkdown(markdown)
        plainDescriptions.set(markdown, description)
        return description
          ? { ...part, annotation: { offset, text: description } }
          : part
      },
    )
    const result = parts.some(({ annotation }) => annotation)
      ? parts
      : undefined
    partsByLine.set(index, result)
    return result
  }
})

// Credentials must never be exposed on plain lines while highlighting catches up.
const isVirtual = computed(
  () =>
    !!maxHeight &&
    !hideCredentials?.length &&
    (prettyContent.value.length > MAX_HIGHLIGHTED_LINE_LENGTH ||
      sourceLines.value.length > 100),
)
const { highlightedDocument, revision } = useCodeHighlighting({
  enabled: () => isVirtual.value,
  code: () => prettyContent.value,
  lang: () => language.value,
  foldable: () => foldable,
  sourceLines: () => sourceLines.value,
})
const foldRanges = computed(() =>
  isVirtual.value
    ? highlightedDocument.value?.ranges
    : foldable
      ? getCodeFoldRanges(prettyContent.value, language.value)
      : undefined,
)
const folded = ref(new Map<number, number>())
const activeFold = ref<number>()
const activeAnnotation = ref<number>()
const scroll = ref<HTMLElement | null>(null)
const rowSizeProbe = ref<HTMLElement | null>(null)

watch([prettyContent, language, () => foldable], () => {
  folded.value.clear()
  activeFold.value = undefined
  activeAnnotation.value = undefined
})

watch(annotationsByOffset, () => {
  activeAnnotation.value = undefined
})

const highlightedLines = computed(() =>
  !isVirtual.value && renderedAsRows.value
    ? syntaxHighlightLines(prettyContent.value, {
        lang: language.value,
        maskCredentials: hideCredentials,
      })
    : [],
)

const expandedLines = computed(() => {
  if (!folded.value.size) return undefined
  const lines: number[] = []
  for (let index = 0; index < sourceLines.value.length; index++) {
    lines.push(index)
    index = folded.value.get(index) ?? index
  }
  return lines
})

const renderedAsRows = computed(
  () =>
    isVirtual.value || !!foldRanges.value?.size || !!annotationsByOffset.value,
)

const { lineWindow, maxColumns, onScroll, scrollToRow, sourceLine } =
  useCodeViewport({
    enabled: () => isVirtual.value,
    lines: () => sourceLines.value,
    expandedLines: () => expandedLines.value,
    wrap: () => wrap,
    lineNumbers: () => lineNumbers,
    foldable: () => foldable,
    scroll,
    rowSizeProbe,
  })

const visibleLines = computed(() => {
  const { start, end } = lineWindow.value
  const lines: {
    html: string | undefined
    parts: AnnotatedPart[] | undefined
    text: string
    index: number
    canFold: boolean
    collapsed: boolean
  }[] = []
  void revision.value
  const highlights =
    highlightedDocument.value?.highlighter.lines ?? highlightedLines.value
  const ranges = foldRanges.value

  for (let row = start; row < end; row++) {
    const index = sourceLine(row)
    const text = sourceLines.value[index] ?? ''
    lines.push({
      html:
        isVirtual.value && text.length > MAX_HIGHLIGHTED_LINE_LENGTH
          ? undefined
          : highlights[index],
      text,
      parts: annotateLine.value?.(index),
      index,
      canFold: ranges?.has(index) ?? false,
      collapsed: folded.value.has(index),
    })
  }
  return lines
})

// Only a mounted fold button can be the tab stop, including after scrolling.
const tabbableFold = computed(() => {
  if (!renderedAsRows.value || !foldable) return undefined
  const lines = visibleLines.value
  return (
    lines.find(({ canFold, index }) => canFold && index === activeFold.value)
      ?.index ?? lines.find(({ canFold }) => canFold)?.index
  )
})

// Keep one annotation in the Tab order and retain native scrolling on the code group.
const tabbableAnnotation = computed(() => {
  if (!annotationsByOffset.value) return undefined
  const offsets = visibleLines.value.flatMap(
    ({ parts }) =>
      parts?.flatMap(({ annotation }) =>
        annotation ? [annotation.offset] : [],
      ) ?? [],
  )
  return (
    offsets.find((offset) => offset === activeAnnotation.value) ?? offsets[0]
  )
})

const codeHelp = computed(() => {
  const descriptions = []
  if (tabbableFold.value !== undefined) descriptions.push(`${id}-fold-help`)
  if (tabbableAnnotation.value !== undefined)
    descriptions.push(`${id}-annotation-help`)
  return descriptions.join(' ') || undefined
})

watch(
  () => (renderedAsRows.value ? visibleLines.value : []),
  (lines) => {
    const active = scroll.value?.ownerDocument.activeElement
    const row = active?.closest<HTMLElement>('[data-code-line]')
    if (
      scroll.value?.contains(row ?? null) &&
      !lines.some(
        ({ index, canFold, parts }) =>
          index === Number(row?.dataset.codeLine) &&
          (active?.hasAttribute('data-code-fold')
            ? canFold
            : parts?.some(
                ({ annotation }) =>
                  annotation?.offset ===
                  Number(active?.getAttribute('data-code-annotation')),
              )),
      )
    ) {
      scroll.value.focus({ preventScroll: true })
    }
  },
)

/** Move between fold buttons, mounting the destination first if it is offscreen. */
const moveFoldFocus = async (
  event: KeyboardEvent,
  index: number,
): Promise<void> => {
  event.preventDefault()
  const direction = event.key === 'ArrowDown' ? 1 : -1
  const expanded = expandedLines.value
  const currentRow = expanded?.indexOf(index) ?? index
  const rowCount = expanded?.length ?? sourceLines.value.length
  const ranges = foldRanges.value

  for (
    let row = currentRow + direction;
    row >= 0 && row < rowCount;
    row += direction
  ) {
    const target = sourceLine(row)
    if (!ranges?.has(target)) continue

    const { start, end } = lineWindow.value
    if (row < start || row >= end) {
      scrollToRow(row)
      await nextTick()
    }

    scroll.value
      ?.querySelector<HTMLButtonElement>(
        `[data-code-line="${target}"] [data-code-fold]`,
      )
      ?.focus()
    return
  }
}

/** Find the next documented field, including another field on the same row or a virtual row. */
const moveAnnotationFocus = async (
  event: KeyboardEvent,
  index: number,
  offset: number,
): Promise<void> => {
  event.preventDefault()
  const direction = event.key === 'ArrowDown' ? 1 : -1
  const expanded = expandedLines.value
  const currentRow = expanded?.indexOf(index) ?? index
  const rowCount = expanded?.length ?? sourceLines.value.length

  for (let row = currentRow; row >= 0 && row < rowCount; row += direction) {
    const parts = annotateLine.value?.(sourceLine(row))
    const ordered = direction === 1 ? parts : parts?.slice().reverse()
    const target = ordered?.find(
      ({ annotation }) =>
        annotation && (annotation.offset - offset) * direction > 0,
    )?.annotation
    if (!target) continue

    const { start, end } = lineWindow.value
    if (row < start || row >= end) {
      scrollToRow(row)
      await nextTick()
    }
    scroll.value
      ?.querySelector<HTMLButtonElement>(
        `[data-code-annotation="${target.offset}"]`,
      )
      ?.focus()
    return
  }
}

const toggleFold = (index: number): void => {
  if (folded.value.has(index)) {
    folded.value.delete(index)
  } else {
    const end = foldRanges.value?.get(index)
    if (end !== undefined) folded.value.set(index, end)
  }
}

/** Determine if the content is a single line */
const isOneLine = computed(() => !prettyContent.value.includes('\n'))

const isContentValid = computed(() => {
  return (
    prettyContent.value !== null &&
    prettyContent.value !== 'null' &&
    prettyContent.value !== '404 Not Found'
  )
})

/** Whether the copy button is rendered on top of the code */
const showCopy = computed(() => copy && isContentValid.value)

/**
 * A one-liner has the copy button floating over the end of the line, so the line needs room to
 * scroll clear of the button. The padding goes on the code content because browsers disagree about
 * whether trailing padding on an `overflow-x` container is scrollable.
 */
const reserveCopySpace = computed(() => isOneLine.value && showCopy.value)

defineOptions({ inheritAttrs: false })
const { cx } = useBindCx()
</script>
<template>
  <div
    v-bind="
      cx(
        'scalar-code-block group/code-block flex flex-col',
        'relative bg-b-1 min-h-0 min-w-0 focus-visible:outline',
      )
    "
    :style="maxHeight ? { maxHeight } : undefined">
    <!--
      Inherits the corners so the inset focus ring follows a rounded code block.
      Always a tab stop so code that scrolls stays reachable by keyboard (WCAG 2.1.1). A named
      group rather than a region, so every code sample does not add a landmark.
    -->
    <div
      ref="scroll"
      :aria-describedby="codeHelp"
      :aria-label="label"
      class="custom-scroll min-h-0 min-w-0 flex-1 overflow-x-auto rounded-[inherit] p-2 -outline-offset-2"
      :class="{ 'scalar-code-viewport': isVirtual }"
      role="group"
      tabindex="0"
      @scroll.passive="isVirtual && onScroll()">
      <!-- prettier-ignore -->
      <div
        v-if="renderedAsRows"
        :id="id"
        class="scalar-code-block-pre scalar-code-block-folded"
        :class="[
          wrap ? 'scalar-code-block-wrap w-full' : 'w-max min-w-full',
          { 'pr-6': reserveCopySpace },
        ]"
        :data-foldable="foldable || undefined"
        :data-line-numbers="lineNumbers || undefined"
        :style="{
          '--line-digits': sourceLines.length.toString().length,
          '--code-columns': isVirtual && !wrap ? maxColumns : undefined,
          paddingBlockStart: isVirtual ? `${lineWindow.top}px` : undefined,
          paddingBlockEnd: isVirtual ? `${lineWindow.bottom}px` : undefined,
        }">
        <span
          v-if="isVirtual"
          ref="rowSizeProbe"
          aria-hidden="true"
          class="pointer-events-none absolute invisible h-[1lh]"
          :class="wrap ? 'w-[32ch]' : 'w-0'" />
        <code
          class="hljs"
          :class="languageClass">
          <span
            v-for="line in visibleLines"
            :key="line.index"
            class="scalar-code-fold-line grid min-h-[1lh] items-start gap-x-1"
            :data-code-line="line.index">
            <span
              v-if="lineNumbers"
              aria-hidden="true"
              class="text-c-2 self-start text-right select-none">{{ line.index + 1 }}</span>
            <span
              v-if="foldable"
              class="select-none">
              <button
                v-if="line.canFold"
                :aria-expanded="!line.collapsed"
                aria-keyshortcuts="ArrowUp ArrowDown"
                :aria-label="`Toggle code fold at line ${line.index + 1}`"
                class="text-c-2 hocus:text-c-1 flex size-6 cursor-pointer items-center justify-center rounded focus-visible:outline"
                data-code-fold
                :tabindex="line.index === tabbableFold ? 0 : -1"
                type="button"
                @click="toggleFold(line.index)"
                @focus="activeFold = line.index"
                @keydown.up.down.exact="moveFoldFocus($event, line.index)">
                <component
                  :is="line.collapsed ? ScalarIconCaretRight : ScalarIconCaretDown"
                  aria-hidden="true"
                  class="size-3" />
              </button>
            </span>
            <span class="scalar-code-fold-text">
              <template v-if="line.parts">
                <template
                  v-for="part in line.parts"
                  :key="part.start">
                  <ScalarCodeAnnotation
                    v-if="part.annotation"
                    aria-keyshortcuts="ArrowUp ArrowDown"
                    :class="part.className"
                    :data-code-annotation="part.annotation.offset"
                    :description="part.annotation.text"
                    :tabindex="part.annotation.offset === tabbableAnnotation ? 0 : -1"
                    @focus="activeAnnotation = part.annotation?.offset"
                    @keydown.up.down="moveAnnotationFocus($event, line.index, part.annotation.offset)">{{ part.text }}</ScalarCodeAnnotation>
                  <span
                    v-else
                    :class="part.className">{{ part.text }}</span>
                </template>
              </template><span
                v-else-if="line.html !== undefined"
                v-html="line.html" /><span v-else>{{ line.text }}</span><span
                v-if="line.collapsed"
                aria-hidden="true"
                class="text-c-2 select-none"> …</span>
            </span>
          </span>
        </code>
      </div>
      <pre
        v-else
        :id="id"
        class="scalar-code-block-pre m-0 border-0 bg-transparent p-0"
        :class="[
          wrap
            ? 'scalar-code-block-wrap w-full'
            : 'w-fit text-nowrap whitespace-pre',
          { 'pr-6': reserveCopySpace },
        ]"
        v-html="highlightedCode" />
    </div>
    <span
      v-if="tabbableFold !== undefined"
      :id="`${id}-fold-help`"
      class="sr-only select-none">
      Use the Up and Down arrow keys to move between code fold buttons.
    </span>
    <span
      v-if="tabbableAnnotation !== undefined"
      :id="`${id}-annotation-help`"
      class="sr-only select-none">
      Use the Up and Down arrow keys to move between documented fields.
    </span>
    <ScalarCodeBlockCopy
      v-if="showCopy"
      :aria-controls="id"
      class="scalar-code-copy absolute"
      :class="[
        isOneLine
          ? 'top-1/2 right-1 m-0 -translate-y-1/2'
          : 'top-2.5 right-2.5',
        { 'opacity-100': copy === 'always' },
      ]"
      :content="copyContent ?? prettyContent"
      :copyLabel="copyLabel"
      :lang="lang"
      :showLang="showCopyLanguage && !isOneLine">
      <template #backdrop>
        <ScalarCopyBackdrop
          class="scalar-code-copy-backdrop"
          :class="[
            isOneLine
              ? 'group-hocus-within/code-block:-left-0.5 -inset-y-0.75 -right-1 left-3'
              : '-top-1 -right-1.5',
          ]" />
      </template>
    </ScalarCodeBlockCopy>
  </div>
</template>
<style>
@reference '../../style.css';
@import '@scalar/highlight/compat/code.css';

/** Match the pre line-box metrics to the code font so blank and highlighted lines have the same pitch. */
.scalar-code-block-pre {
  font-family: var(--scalar-font-code);
  /* Disable ligatures so code characters remain distinct. */
  font-variant-ligatures: none;
}

.scalar-code-viewport {
  overflow-anchor: none;
}

.scalar-code-viewport .scalar-code-block-folded:not(.scalar-code-block-wrap) {
  min-width: max(
    100%,
    calc(
      var(--code-columns) * 1ch + var(--code-number-gutter, 0px) +
        var(--code-fold-gutter, 0px)
    )
  );
}

.scalar-code-block-folded :where(code.hljs) * {
  white-space: normal;
}

.scalar-code-block-folded {
  line-height: var(--scalar-code-line-height, 1.4);
}

.scalar-code-block-folded[data-foldable] {
  --code-fold-column: 24px;
  --code-fold-gutter: calc(var(--code-fold-column) + 4px);
  line-height: 24px;
}

.scalar-code-block-folded[data-line-numbers] {
  --code-number-column: calc(var(--line-digits) * 1ch);
  --code-number-gutter: calc(var(--code-number-column) + 4px);
}

.scalar-code-fold-line {
  grid-template-columns:
    var(--code-number-column,) var(--code-fold-column,)
    minmax(0, 1fr);
}

.scalar-code-block-folded .scalar-code-fold-text,
.scalar-code-block-folded .scalar-code-fold-text * {
  white-space: pre;
}

.scalar-code-block-wrap code.hljs,
.scalar-code-block-wrap code.hljs *,
.scalar-code-block-folded.scalar-code-block-wrap .scalar-code-fold-text,
.scalar-code-block-folded.scalar-code-block-wrap .scalar-code-fold-text * {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/** Make the copy button label backdrop match the background */
.scalar-code-block.bg-b-1 .scalar-code-copy-backdrop {
  @apply bg-b-1;
}
.scalar-code-block.bg-b-2 .scalar-code-copy-backdrop {
  @apply bg-b-2;
}
/**
 * A transparent block shows the surface of the card it sits in, so the label takes that color.
 * Outside a card there is nothing to match, and the label goes without a backdrop.
 */
.scalar-code-block.bg-transparent .scalar-code-copy-backdrop {
  background: var(--scalar-card-surface, transparent);
}
/** Make the copy button one shade darker than the background */
.scalar-code-block.bg-b-2 .scalar-code-copy {
  @apply bg-b-3;
}
/**
 * On a card's surface the button's own fill is the color of the card behind the surface, which
 * reads as a hole in a dark card. It takes the card's raised color instead, one step above the
 * surface. Outside a card the button keeps its own fill.
 */
.scalar-code-block.bg-transparent .scalar-code-copy {
  background: var(--scalar-card-surface-raised, var(--scalar-background-2));
}
</style>
