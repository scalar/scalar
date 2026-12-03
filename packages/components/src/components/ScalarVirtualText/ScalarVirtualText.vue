<script lang="ts">
/**
 * Scalar Virtual Text component
 *
 * Renders large blocks of text efficiently using virtualized scrolling.
 * Only the visible lines are rendered to the DOM. Supports in-content
 * search with match highlighting and navigation (Cmd/Ctrl+F).
 *
 * @example
 * <ScalarVirtualText text="line1\nline2\nline3" :lineHeight="20" />
 *
 * @example
 * <ScalarVirtualText text="lots of text" searchable />
 */
export default {}
</script>
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import ScalarVirtualTextSearch from './ScalarVirtualTextSearch.vue'

const props = withDefaults(
  defineProps<{
    /** Text to display */
    text: string
    /**
     * Height of each line
     * @default 20
     */
    lineHeight?: number
    /** Space before the first row and after the last row, in pixels. */
    verticalPadding?: number
    containerClass?: string
    contentClass?: string
    lineClass?: string
    /** Cap the length of a rendered row while keeping Find on the original text. */
    maxLineLength?: number
    /** Enable built-in search with Cmd/Ctrl+F */
    searchable?: boolean
  }>(),
  {
    lineHeight: 20,
    verticalPadding: 0,
    containerClass: '',
    contentClass: '',
    lineClass: '',
    searchable: false,
  },
)

const containerRef = ref<HTMLElement | null>(null)
const searchBarRef = ref<HTMLElement | null>(null)
const searchRef = ref<InstanceType<typeof ScalarVirtualTextSearch> | null>(null)
const scrollPosition = ref(0)
const containerHeight = ref(0)

const searchQuery = ref('')
const searchOpen = ref(false)
const activeMatchIndex = ref(0)

const textLines = computed(() => props.text.split('\n'))
const display = computed(() => {
  const maxLength =
    Math.max(2, Math.floor(props.maxLineLength ?? Infinity)) || Infinity
  const rows: string[] = []
  const firstRows: number[] = []
  for (const line of textLines.value) {
    firstRows.push(rows.length)
    let start = 0
    while (line.length - start > maxLength) {
      let end = start + maxLength
      // Keep UTF-16 surrogate pairs together when a display row ends mid-line.
      const last = line.charCodeAt(end - 1)
      if (last >= 0xd800 && last <= 0xdbff) end--
      rows.push(line.slice(start, end))
      start = end
    }
    rows.push(line.slice(start))
  }
  return { rows, firstRows }
})
const lines = computed(() => display.value.rows)
/** The scrollable area includes space above and below the rows. */
const totalHeight = computed(
  () => lines.value.length * props.lineHeight + 2 * props.verticalPadding,
)
const scrollOffset = computed(
  () => scrollPosition.value - props.verticalPadding,
)

/** Index of the first visible line */
const visibleStartIndex = computed(() =>
  Math.max(0, Math.floor(scrollOffset.value / props.lineHeight)),
)

/** Index of the last visible line */
const visibleEndIndex = computed(() =>
  Math.min(
    Math.max(
      0,
      Math.ceil(
        (scrollOffset.value + containerHeight.value) / props.lineHeight,
      ),
    ),
    lines.value.length,
  ),
)

const BUFFER = 10

/** Index of the first rendered line (clamped, shared between slice and offset) */
const renderStartIndex = computed(() =>
  Math.max(0, visibleStartIndex.value - BUFFER),
)

/** Array of visible lines, including buffer for smooth scrolling */
const visibleLines = computed(() => {
  const end = Math.min(lines.value.length, visibleEndIndex.value + BUFFER)
  return lines.value.slice(renderStartIndex.value, end)
})

/** Pixel offset for the visible content slice */
const contentOffset = computed(
  () => props.verticalPadding + renderStartIndex.value * props.lineHeight,
)

// ── Search ────────────────────────────────────────────────────────────

type MatchSegment = { index: number; start: number; end: number }

/** Find counts a match once even when it spans several rendered rows. */
const searchResults = computed(() => {
  const query = searchQuery.value
  const matches: number[] = []
  const segments = new Map<number, MatchSegment[]>()
  if (!query) return { matches, segments }

  const pattern = new RegExp(
    query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
    'giu',
  )
  const { rows, firstRows } = display.value
  for (const [lineIndex, text] of textLines.value.entries()) {
    let row = firstRows[lineIndex]!
    let rowStart = 0
    for (const match of text.matchAll(pattern)) {
      const start = match.index
      const end = start + match[0].length
      while (start >= rowStart + rows[row]!.length) {
        rowStart += rows[row]!.length
        row++
      }
      const index = matches.push(row) - 1
      while (true) {
        const rowEnd = rowStart + rows[row]!.length
        const segment = {
          index,
          start: Math.max(0, start - rowStart),
          end: Math.min(end, rowEnd) - rowStart,
        }
        const rowSegments = segments.get(row)
        if (rowSegments) rowSegments.push(segment)
        else segments.set(row, [segment])
        if (end <= rowEnd) break
        rowStart = rowEnd
        row++
      }
    }
  }
  return { matches, segments }
})
const searchMatches = computed(() => searchResults.value.matches)

/** Clamp active index when match count changes */
watch(
  () => searchMatches.value.length,
  (count) => {
    if (count === 0) {
      activeMatchIndex.value = 0
    } else if (activeMatchIndex.value >= count) {
      activeMatchIndex.value = count - 1
    }
  },
)

/** Scroll within the viewer to reveal the active search match. */
const scrollToMatch = async (row: number): Promise<void> => {
  const container = containerRef.value
  if (!container) return

  const targetScroll = props.verticalPadding + row * props.lineHeight
  const viewTop = container.scrollTop
  const viewHeight =
    container.clientHeight - (searchBarRef.value?.offsetHeight ?? 0)
  const viewBottom = viewTop + viewHeight

  if (targetScroll < viewTop || targetScroll + props.lineHeight > viewBottom) {
    container.scrollTop = targetScroll - viewHeight / 2
    scrollPosition.value = container.scrollTop
  }

  // The target line may only be mounted after moving the virtual window.
  await nextTick()
  const highlight = container.querySelector(
    '.scalar-virtual-text-highlight-active',
  )
  if (!highlight) return

  const bounds = highlight.getBoundingClientRect()
  const viewLeft = container.getBoundingClientRect().left + container.clientLeft
  const viewRight = viewLeft + container.clientWidth
  if (bounds.left < viewLeft || bounds.right > viewRight) {
    const centerOffset = Math.max(0, (container.clientWidth - bounds.width) / 2)
    container.scrollLeft += bounds.left - viewLeft - centerOffset
  }
}

const goToMatch = (index: number) => {
  const match = searchMatches.value[index]
  if (match === undefined) return
  activeMatchIndex.value = index
  void scrollToMatch(match)
}

const nextMatch = () => {
  if (searchMatches.value.length === 0) return
  goToMatch((activeMatchIndex.value + 1) % searchMatches.value.length)
}

const prevMatch = () => {
  if (searchMatches.value.length === 0) return
  goToMatch(
    (activeMatchIndex.value - 1 + searchMatches.value.length) %
      searchMatches.value.length,
  )
}

const openSearch = () => {
  searchOpen.value = true
  void nextTick(() => searchRef.value?.focus())
}

const closeSearch = () => {
  searchOpen.value = false
  searchQuery.value = ''
  activeMatchIndex.value = 0
  containerRef.value?.focus({ preventScroll: true })
}

/** Intercepts Cmd/Ctrl+F when searchable and the container has focus */
const handleKeydown = (e: KeyboardEvent) => {
  if (!props.searchable) return

  const modifier = e.metaKey || e.ctrlKey
  if (modifier && e.key === 'f') {
    e.preventDefault()
    e.stopPropagation()
    openSearch()
  }
  if (e.key === 'Escape' && searchOpen.value) {
    e.preventDefault()
    closeSearch()
  }
}

/** Jump to the first match whenever the query changes */
watch(searchQuery, () => {
  activeMatchIndex.value = 0
  const first = searchMatches.value[0]
  if (first !== undefined) {
    void scrollToMatch(first)
  }
})

// ── Scroll / resize ───────────────────────────────────────────────────

/** Updates the scroll position when the container is scrolled */
const handleScroll = () =>
  containerRef.value && (scrollPosition.value = containerRef.value.scrollTop)

/** Updates the container height when the window is resized */
const updateContainerHeight = () =>
  containerRef.value &&
  (containerHeight.value = containerRef.value.clientHeight)

onMounted(() => {
  updateContainerHeight()
  window.addEventListener('resize', updateContainerHeight)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateContainerHeight)
})

// ── Line rendering with highlights ────────────────────────────────────

type LineSegment = { text: string; highlight: boolean; active: boolean }

/**
 * For a given absolute line index, splits the line text into segments
 * with match highlighting metadata.
 */
const getLineSegments = (absoluteIndex: number): LineSegment[] => {
  const lineText = lines.value[absoluteIndex] ?? ''
  const lineMatches = searchResults.value.segments.get(absoluteIndex) ?? []
  const segments: LineSegment[] = []
  let cursor = 0

  for (const match of lineMatches) {
    if (match.start > cursor) {
      segments.push({
        text: lineText.slice(cursor, match.start),
        highlight: false,
        active: false,
      })
    }

    segments.push({
      text: lineText.slice(match.start, match.end),
      highlight: true,
      active: match.index === activeMatchIndex.value,
    })
    cursor = match.end
  }

  if (cursor < lineText.length) {
    segments.push({
      text: lineText.slice(cursor),
      highlight: false,
      active: false,
    })
  }

  return segments
}

/**
 * Converts a relative visible-line index to the absolute line index
 * in the full text.
 */
const toAbsoluteIndex = (relativeIndex: number): number =>
  renderStartIndex.value + relativeIndex
</script>

<template>
  <div
    ref="containerRef"
    class="scalar-virtual-text relative flex flex-col overflow-auto"
    :class="containerClass"
    tabindex="0"
    @keydown="handleKeydown"
    @scroll="handleScroll">
    <!-- Reserve space so the toolbar cannot cover a match on the first visible line. -->
    <div
      v-if="searchable && searchOpen"
      ref="searchBarRef"
      class="bg-b-1 sticky start-0 top-0 z-10 flex w-full shrink-0 justify-end px-2 pb-2">
      <ScalarVirtualTextSearch
        ref="searchRef"
        v-model:query="searchQuery"
        :activeMatchIndex="activeMatchIndex"
        :matchCount="searchMatches.length"
        @close="closeSearch"
        @next="nextMatch"
        @prev="prevMatch" />
    </div>

    <div
      class="relative shrink-0"
      :style="{ height: `${totalHeight}px` }">
      <code
        class="scalar-virtual-text-content absolute top-0 right-0 left-0"
        :class="contentClass"
        :style="{ transform: `translateY(${contentOffset}px)` }">
        <div
          v-for="(line, index) in visibleLines"
          :key="renderStartIndex + index"
          class="scalar-virtual-text-line"
          :class="lineClass"
          :style="{
            height: `${props.lineHeight}px`,
            lineHeight: `${props.lineHeight}px`,
          }">
          <template v-if="searchResults.segments.has(toAbsoluteIndex(index))">
            <template
              v-for="(segment, sIdx) in getLineSegments(toAbsoluteIndex(index))"
              :key="sIdx">
              <mark
                v-if="segment.highlight"
                class="scalar-virtual-text-highlight"
                :class="
                  segment.active ? 'scalar-virtual-text-highlight-active' : ''
                ">
                {{ segment.text }}
              </mark>
              <template v-else>{{ segment.text }}</template>
            </template>
          </template>
          <template v-else>{{ line }}</template>
        </div>
      </code>
    </div>
  </div>
</template>

<style scoped>
.scalar-virtual-text:focus {
  outline: none;
}

.scalar-virtual-text-highlight {
  background: var(--scalar-background-accent);
  color: inherit;
  border-radius: var(--scalar-radius);
  padding: 1px 0;
}

.scalar-virtual-text-highlight-active {
  background: var(--scalar-color-accent);
  color: var(--scalar-background-1);
  border-radius: var(--scalar-radius);
}
</style>
