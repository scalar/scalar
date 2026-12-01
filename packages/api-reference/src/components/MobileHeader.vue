<script setup lang="ts">
import { ScalarIconButton } from '@scalar/components/icon-button'
import { ScalarIconList, ScalarIconX } from '@scalar/icons'
import { cva } from '@scalar/use-hooks/useBindCx'

import { useLocalization } from '@/features/localization'

defineProps<{
  breadcrumb: string
  isSidebarOpen: boolean
  showSidebar: boolean
}>()
const emit = defineEmits<{
  (e: 'toggleSidebar'): void
}>()

const { translate } = useLocalization()

defineSlots<{
  actions?(): never
  sidebar?(props: { sidebarClasses: string }): never
  search?(): never
}>()

const navigationMaxHeight =
  'max-h-[var(--refs-registered-navigation-max-height,none)]'

const variants = cva({
  base: [
    'lg:hidden items-center bg-b-1 sticky z-10 [grid-area:header]',
    '[--refs-manual-header-offset:var(--scalar-custom-header-height,0px)]',
    '[--refs-sidebar-chrome-height:0px]',
    'top-[var(--refs-registered-header-offset,var(--refs-manual-header-offset))]',
  ],
  variants: {
    open: {
      true: [
        'h-(--refs-sidebar-height) custom-scrollbar flex flex-col z-50',
        navigationMaxHeight,
      ],
    },
  },
})

const desktopSidebarClasses = [
  'hidden lg:flex sticky [grid-area:navigation]',
  '[--refs-sidebar-fallback-top:max(var(--refs-header-height,0px),var(--refs-manual-header-height,0px))]',
  'top-[var(--refs-sidebar-top,var(--refs-sidebar-fallback-top))]',
  'h-(--refs-sidebar-height) w-(--refs-sidebar-width)',
  navigationMaxHeight,
].join(' ')
</script>
<template>
  <!-- Always render the desktop sidebar slot and let CSS handle breakpoints -->
  <slot
    v-bind="{
      sidebarClasses: desktopSidebarClasses,
    }"
    name="sidebar" />
  <div
    class="t-doc__header"
    :class="variants({ open: isSidebarOpen })"
    :data-scalar-scroll-header="!isSidebarOpen || undefined">
    <header
      class="flex h-(--scalar-header-height) w-full items-center border-b bg-inherit px-2">
      <ScalarIconButton
        v-if="showSidebar"
        :icon="isSidebarOpen ? ScalarIconX : ScalarIconList"
        :label="
          isSidebarOpen
            ? translate('navigation.closeMenu')
            : translate('navigation.openMenu')
        "
        size="md"
        @click="emit('toggleSidebar')" />

      <span
        v-if="showSidebar"
        class="min-w-0 flex-1 truncate text-sm font-medium">
        {{ breadcrumb }}
      </span>
      <slot
        v-else
        name="search" />

      <div class="flex h-6 items-center gap-1 pl-1">
        <slot name="actions" />
      </div>
    </header>
    <!-- In mobile layout, render the sidebar slot into the header panel -->
    <slot
      v-if="isSidebarOpen"
      v-bind="{
        sidebarClasses:
          'overflow-y-auto custom-scrollbar min-h-0 flex-1 w-full border-none',
      }"
      name="sidebar" />
  </div>
</template>
