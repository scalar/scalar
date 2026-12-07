<script lang="ts" setup>
import {
  ScalarSidebarButton,
  ScalarSidebarGroup,
  ScalarSidebarGroupToggle,
  ScalarSidebarGroupToggleButton,
  ScalarSidebarGroupToggleSpacer,
  ScalarSidebarIndent,
  ScalarSidebarItem,
  ScalarSidebarSection,
} from '@scalar/components/sidebar'
import { isPlainLeftClick } from '@scalar/helpers/dom/is-plain-left-click'
import { LibraryIcon } from '@scalar/icons/library'
import { computed } from 'vue'

import SidebarItemDecorator from '@/components/SidebarItemDecorator.vue'
import { filterItems } from '@/helpers/filter-items'
import { hasChildren } from '@/helpers/has-children'
import { isSidebarFolder } from '@/helpers/is-sidebar-folder'
import {
  useDraggable,
  type DraggingItem,
  type HoveredItem,
  type UseDraggableOptions,
} from '@/hooks/use-draggable'
import type { Item, Layout, SidebarOptions } from '@/types'

import SidebarHttpBadge from './SidebarHttpBadge.vue'
import SidebarItemBadges from './SidebarItemBadges.vue'
import SidebarItemLabel from './SidebarItemLabel.vue'

const {
  item,
  layout,
  isSelected,
  isExpanded,
  // Let the drag-and-drop hook apply its defaults when these props are omitted.
  isDraggable = undefined,
  isDroppable = undefined,
  options,
  getHref,
} = defineProps<{
  /**
   * The sidebar item to render.
   */
  item: Item
  /**
   * The layout mode for the sidebar ('client' or 'reference').
   */
  layout: Layout
  /**
   * Function to determine if an item is currently selected by id.
   */
  isSelected: (id: string) => boolean
  /**
   * Function to determine if an item is currently expanded (showing its children) by id.
   */
  isExpanded: (id: string) => boolean
  /**
   * Sidebar configuration options.
   * - operationTitleSource: sets whether operations show their path or summary as the display title.
   */
  options?: SidebarOptions

  /**
   * Returns the URL for a sidebar item.
   *
   * When provided (and it returns a value) items render as anchor tags
   * instead of buttons, so search engines can crawl the navigation.
   */
  getHref?: (item: Item) => string | undefined

  /**
   * Prevents this item from being dragged.
   *
   * @default true
   */
  isDraggable?: UseDraggableOptions['isDraggable']
  /**
   * Prevents this item from being hovered and dropped into. Can be either a function or a boolean.
   *
   * @default true
   */
  isDroppable?: UseDraggableOptions['isDroppable']
}>()

const emit = defineEmits<{
  /**
   * Emitted when the item is selected
   * @param id - The id of the selected item
   */
  (e: 'selectItem', id: string): void
  /**
   * Emitted when a drag operation ends for this item
   * @param draggingItem - The item being dragged
   * @param hoveredItem - The item currently being hovered over
   */
  (e: 'onDragEnd', draggingItem: DraggingItem, hoveredItem: HoveredItem): void

  /**
   * Emitted when the group is toggled
   * @param id - The id of the group
   */
  (e: 'toggleGroup', id: string): void
}>()

const slots = defineSlots<{
  /**
   * Adds an optional decorator for each item, such as an edit menu.
   * The slot receives an object with the current item.
   */
  decorator?(props: { item: Item }): unknown
  /**
   * Adds an optional empty state for an item.
   * The slot receives an object with the current item.
   */
  empty?(props: { item: Item }): unknown
  /**
   * Adds an optional icon for each item.
   * The slot receives an object with the current item and the open state.
   */
  icon?(props: { item: Item; open: boolean }): unknown
}>()

const isGroup = (
  currentItem: Item,
): currentItem is Item & { isGroup: true } => {
  return 'isGroup' in currentItem && currentItem.isGroup
}

const isDeprecated = (
  currentItem: Item,
): currentItem is Item & { isDeprecated: true } => {
  return ('isDeprecated' in currentItem && currentItem.isDeprecated) ?? false
}

/**
 * Handle drag end event and bubble it up to parent.
 */
const onDragEnd = (draggingItem: DraggingItem, hoveredItem: HoveredItem) => {
  emit('onDragEnd', draggingItem, hoveredItem)
}
const { draggableAttrs, draggableEvents } = useDraggable({
  id: item.id,
  isDraggable,
  isDroppable,
  onDragEnd,
})

/** The `x-badges` of the item, only when the sidebar is set to show them */
const badges = computed(() =>
  options?.showBadgesInSidebar && 'badges' in item ? (item.badges ?? []) : [],
)

const children = computed(() =>
  hasChildren(item)
    ? filterItems(layout, item.children, options?.hideOperationDefaultExamples)
    : [],
)

/**
 * Whether this item is the one currently displayed on the page.
 *
 * `isSelected` also reports true for every ancestor of the displayed item,
 * which is what the active styling of a group needs. Only the deepest
 * selected node is the current page though, so a group counts as current when
 * none of its children are selected. Leaf items already get this from the
 * `selected` prop of ScalarSidebarButton.
 */
const isCurrent = computed(
  () =>
    isSelected(item.id) &&
    !(hasChildren(item) && item.children.some((child) => isSelected(child.id))),
)

/** The URL for this item, when the consumer provides one it renders as a link */
const href = computed(() => getHref?.(item) || undefined)

/**
 * Whether the group renders its toggle separately from its label.
 *
 * A label that navigates cannot also own the open state, so a group that
 * renders as a link needs a toggle button of its own. Without one there is no
 * way to collapse the group from the keyboard, because pressing Enter on the
 * label follows the link instead.
 */
const isDiscrete = computed(
  () => Boolean(href.value) || (layout === 'reference' && item.type === 'text'),
)

/**
 * Builds the screen reader label for the discrete group toggle.
 *
 * The title of the group is appended so the toggles can be told apart. A page
 * can hold a lot of them, and a list of identical "Open Group" buttons gives a
 * screen reader user nothing to navigate by.
 */
const getToggleLabel = (open: boolean): string => {
  const label = open
    ? (options?.labels?.closeGroup ?? 'Close Group')
    : (options?.labels?.openGroup ?? 'Open Group')

  return item.title ? `${label} - ${item.title}` : label
}

/**
 * Emit the select event for a click on the item label.
 *
 * When the item renders as a link we only hijack plain left clicks on the
 * link itself for in-app navigation. Modified clicks (meta, ctrl, shift,
 * alt) and middle clicks keep the browser's default behavior so the link
 * can be opened in a new tab or window, and clicks on surrounding content
 * (like the decorator menu) keep their native behavior. A click whose
 * default is already prevented has been handled by someone else, so it is
 * left alone rather than navigated a second time.
 */
const handleSelect = (event: MouseEvent) => {
  if (href.value) {
    const anchor =
      event.target instanceof Element ? event.target.closest('a') : null
    if (anchor?.getAttribute('href') !== href.value) {
      return
    }
    if (event.defaultPrevented || !isPlainLeftClick(event)) {
      return
    }
    event.preventDefault()
  }
  emit('selectItem', item.id)
}
</script>
<template>
  <!-- Keep the client section layout; reference tags all use collapsible groups. -->
  <ScalarSidebarSection
    v-if="layout === 'client' && children.length > 0 && isGroup(item)"
    :data-sidebar-id="item.id"
    v-bind="draggableAttrs"
    v-on="draggableEvents">
    {{ item.title }}
    <template #items>
      <SidebarItem
        v-for="child in children"
        :key="child.id"
        :getHref="getHref"
        :isDraggable="isDraggable"
        :isDroppable="isDroppable"
        :isExpanded="isExpanded"
        :isSelected="isSelected"
        :item="child"
        :layout="layout"
        :options="options"
        @onDragEnd="onDragEnd"
        @selectItem="(id) => emit('selectItem', id)"
        @toggleGroup="(id) => emit('toggleGroup', id)">
        <template
          v-if="slots.decorator"
          #decorator="slotProps">
          <slot
            v-bind="slotProps"
            name="decorator" />
        </template>
        <template
          v-if="slots.empty"
          #empty="slotProps">
          <slot
            v-bind="slotProps"
            name="empty" />
        </template>
        <template
          v-if="slots.icon"
          #icon="slotProps">
          <slot
            v-bind="slotProps"
            name="icon" />
        </template>
      </SidebarItem>
    </template>
  </ScalarSidebarSection>

  <!-- Sidebar group (folder) -->
  <ScalarSidebarGroup
    v-else-if="
      isSidebarFolder(
        layout,
        item,
        slots.empty !== undefined,
        options?.hideOperationDefaultExamples ?? false,
      )
    "
    :active="isSelected(item.id)"
    class="relative"
    controlled
    :data-sidebar-id="item.id"
    v-bind="draggableAttrs"
    :discrete="isDiscrete"
    :open="isExpanded(item.id)"
    v-on="draggableEvents">
    <template #button="{ open, level }">
      <ScalarSidebarButton
        :is="href ? 'a' : 'button'"
        :active="isSelected(item.id)"
        :aria-current="isCurrent ? 'page' : undefined"
        :aria-expanded="isDiscrete ? undefined : open"
        :href="href"
        :indent="level"
        @click="handleSelect">
        <template #indent>
          <ScalarSidebarIndent
            class="-my-2 mr-0"
            :indent="level" />
        </template>
        <template
          v-if="item.type === 'document'"
          #icon>
          <slot
            :item="item"
            name="icon"
            :open="open">
            <LibraryIcon
              class="block"
              :src="
                ('icon' in item && item.icon) || 'interface-content-folder'
              " />
          </slot>
        </template>
        <SidebarItemBadges
          v-if="badges.length"
          :badges
          position="before" />
        <span
          v-if="isDeprecated(item)"
          class="line-through">
          <SidebarItemLabel
            :item
            :operationTitleSource="options?.operationTitleSource" />
        </span>
        <SidebarItemLabel
          v-else
          :item
          :operationTitleSource="options?.operationTitleSource" />
        <SidebarItemBadges
          v-if="badges.length"
          :badges
          position="after" />
        <template #aside>
          <SidebarHttpBadge
            v-if="'method' in item"
            :active="isSelected(item.id)"
            class="ml-2 h-4 self-start"
            :class="{
              // Hide the badge when we're showing the decorator
              'group-hover/button:opacity-0 group-focus-visible/button:opacity-0 group-has-[~*_[aria-expanded=true]]/button:opacity-0 group-has-[~*:focus-within]/button:opacity-0 group-has-[~*:hover]/button:opacity-0':
                slots.decorator,
            }"
            :label="options?.labels?.httpMethod"
            :method="item.method"
            :webhook="item.type === 'webhook'" />
          <ScalarSidebarGroupToggleSpacer v-if="isDiscrete" />
          <ScalarSidebarGroupToggle
            v-else-if="!('method' in item)"
            class="text-sidebar-c-2"
            :open>
            <template #label>
              {{
                open
                  ? (options?.labels?.closeGroup ?? 'Close Group')
                  : (options?.labels?.openGroup ?? 'Open Group')
              }}
            </template>
          </ScalarSidebarGroupToggle>
        </template>
      </ScalarSidebarButton>
      <ScalarSidebarGroupToggleButton
        v-if="isDiscrete"
        :open
        @click="() => emit('toggleGroup', item.id)">
        <template #label>{{ getToggleLabel(open) }}</template>
      </ScalarSidebarGroupToggleButton>
    </template>
    <template
      v-if="slots.decorator"
      #after>
      <SidebarItemDecorator>
        <slot
          :item
          name="decorator" />
      </SidebarItemDecorator>
    </template>
    <template #items>
      <SidebarItem
        v-for="child in children"
        :key="child.id"
        :getHref="getHref"
        :isDraggable="isDraggable"
        :isDroppable="isDroppable"
        :isExpanded="isExpanded"
        :isSelected="isSelected"
        :item="child"
        :layout="layout"
        :options="options"
        :parentIds="[]"
        @onDragEnd="onDragEnd"
        @selectItem="(id) => emit('selectItem', id)"
        @toggleGroup="(id) => emit('toggleGroup', id)">
        <template
          v-if="slots.decorator"
          #decorator="slotProps">
          <slot
            v-bind="slotProps"
            name="decorator" />
        </template>
        <template
          v-if="slots.empty"
          #empty="slotProps">
          <slot
            v-bind="slotProps"
            name="empty" />
        </template>
        <template
          v-if="slots.icon"
          #icon="slotProps">
          <slot
            v-bind="slotProps"
            name="icon" />
        </template>
      </SidebarItem>
      <template v-if="slots.empty && (item.children?.length ?? 0) === 0">
        <slot
          :item
          name="empty" />
      </template>
    </template>
  </ScalarSidebarGroup>

  <!-- Sidebar item (leaf node) -->
  <ScalarSidebarItem
    v-else
    v-bind="draggableAttrs"
    class="relative"
    :data-sidebar-id="item.id"
    v-on="draggableEvents"
    @click="handleSelect">
    <template #button="{ level }">
      <ScalarSidebarButton
        :is="href ? 'a' : 'button'"
        :href="href"
        :indent="level"
        :selected="isSelected(item.id)">
        <template
          v-if="slots.icon"
          #icon>
          <slot
            :item="item"
            name="icon"
            :open="true" />
        </template>
        <SidebarItemBadges
          v-if="badges.length"
          :badges
          position="before" />
        <span
          v-if="isDeprecated(item)"
          class="line-through">
          <SidebarItemLabel
            :item
            :operationTitleSource="options?.operationTitleSource" />
        </span>
        <SidebarItemLabel
          v-else
          :item
          :operationTitleSource="options?.operationTitleSource" />
        <SidebarItemBadges
          v-if="badges.length"
          :badges
          position="after" />
        <template
          v-if="'method' in item"
          #aside>
          <SidebarHttpBadge
            :active="isSelected(item.id)"
            class="ml-2 h-4 self-start"
            :class="{
              // Hide the badge when we're showing the decorator
              'group-hover/button:opacity-0 group-focus-visible/button:opacity-0 group-has-[~*_[aria-expanded=true]]/button:opacity-0 group-has-[~*:focus-within]/button:opacity-0 group-has-[~*:hover]/button:opacity-0':
                slots.decorator,
            }"
            :label="options?.labels?.httpMethod"
            :method="item.method"
            :webhook="item.type === 'webhook'" />
        </template>
      </ScalarSidebarButton>
    </template>
    <template
      v-if="slots.decorator"
      #after>
      <SidebarItemDecorator>
        <slot
          :item
          name="decorator" />
      </SidebarItemDecorator>
    </template>
  </ScalarSidebarItem>
</template>
