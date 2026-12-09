<script setup lang="ts">
import { ScalarButton } from '@scalar/components/button'
import { ScalarCombobox } from '@scalar/components/combobox'
import { ScalarTooltip } from '@scalar/components/tooltip'
import { ScalarIconPlus } from '@scalar/icons'
import type {
  ApiReferenceEvents,
  WorkspaceEventBus,
} from '@scalar/workspace-store/events'
import type { XScalarEnvironment } from '@scalar/workspace-store/schemas/extensions/document/x-scalar-environments'
import { computed, ref, useTemplateRef, watchPostEffect } from 'vue'

import { CollapsibleSection } from '@/v2/components/layout'
import { useLocalization } from '@/v2/features/localization'

import RequestTable from './RequestTable.vue'
import type { TableRow, TableRowUpsertPayload } from './RequestTableRow.vue'

const {
  rows,
  exampleKey,
  environment,
  title,
  globalRoute,
  showAddRowPlaceholder = true,
  eventBus,
  selectExpandedParameters = false,
} = defineProps<{
  rows: TableRow[]
  exampleKey: string
  title: string
  label?: string
  /** Explain restrictions on parameter editing when needed. */
  description?: string
  invalidParams?: Set<string>
  globalRoute?: string
  showAddRowPlaceholder?: boolean
  environment: XScalarEnvironment
  eventBus: WorkspaceEventBus
  /** Offer empty object query fields on demand without changing the complete editing context. */
  selectExpandedParameters?: boolean
}>()

const emit = defineEmits<{
  (
    e: 'upsert',
    index: number,
    payload: ApiReferenceEvents['operation:upsert:parameter']['payload'] & {
      shouldRenameExpandedRow?: boolean
    },
  ): void
  (e: 'delete', payload: { index: number }): void
  (e: 'deleteAll'): void
  (e: 'restore', index: number): void
  /** Select a value for a grouped global cookie preset at the given row index. */
  (e: 'selectPreset', index: number, value: string): void
}>()

const { translate } = useLocalization()

const table = useTemplateRef('table')
const pickerContainer = useTemplateRef('pickerContainer')
const selectedFields = ref<Set<string>>(new Set())
const pendingFocus = ref<{ id: string; target: 'value' | 'picker' }>()

type IndexedRow = { row: TableRow; index: number }
type AvailableField = {
  id: string
  label: string
  description: TableRow['description']
  index: number
}

const getFieldKey = (row: TableRow, name = row.name): string =>
  JSON.stringify([row.originalParameter?.in, row.originalParameter?.name, name])

/** Single-field objects and ordinary parameters keep their existing presentation. */
const expandedParameters = computed<Set<TableRow['originalParameter']>>(() => {
  const counts = new Map<TableRow['originalParameter'], number>()
  for (const row of rows) {
    if (row.originalParameter?.in === 'query' && row.sourceParameterValuePath) {
      counts.set(
        row.originalParameter,
        (counts.get(row.originalParameter) ?? 0) + 1,
      )
    }
  }
  return new Set(
    [...counts]
      .filter(([, count]) => count > 1)
      .map(([parameter]) => parameter),
  )
})

const isSelectable = (row: TableRow): boolean =>
  selectExpandedParameters &&
  Boolean(row.sourceParameterValuePath) &&
  expandedParameters.value.has(row.originalParameter)

/** Keep original indexes: handlers rebuild object values from all rows, including hidden fields. */
const indexedRows = computed<IndexedRow[]>(() =>
  rows.map((row, index) => ({ row, index })),
)
const visibleRows = computed<IndexedRow[]>(() =>
  indexedRows.value.filter(
    ({ row }) =>
      !row.isHidden &&
      (!isSelectable(row) ||
        row.isRequired ||
        (row.value !== '' && row.value !== null) ||
        selectedFields.value.has(getFieldKey(row))),
  ),
)
const tableRows = computed<TableRow[]>(() =>
  visibleRows.value.map(({ row }) => row),
)
const showTooltip = computed(() => visibleRows.value.length > 1)
const availableFields = computed<AvailableField[]>(() => {
  const visible = new Set(visibleRows.value.map(({ index }) => index))
  const hiddenGroups = new Set<TableRow['originalParameter']>()
  return indexedRows.value.flatMap(({ row, index }) => {
    if (visible.has(index)) {
      return []
    }

    // Clear hides the whole object. Offer one option for the group because
    // choosing it brings back all of the object's saved fields.
    const group =
      row.isHidden && row.sourceParameterValuePath
        ? row.originalParameter
        : undefined
    if (group && hiddenGroups.has(group)) {
      return []
    }
    if (group) {
      hiddenGroups.add(group)
    }
    return [
      {
        id: getFieldKey(row),
        label: group?.name ?? row.name,
        description: group ? group.description : row.description,
        index,
      },
    ]
  })
})

// Workspace event hooks may resolve after the first render tick.
watchPostEffect(() => {
  const focus = pendingFocus.value
  if (!focus) {
    return
  }
  if (focus.target === 'value') {
    const index = visibleRows.value.findIndex(
      ({ row }) => getFieldKey(row) === focus.id,
    )
    if (index === -1) {
      return
    }
    table.value?.focusValue(index)
  } else {
    if (!availableFields.value.some(({ id }) => id === focus.id)) {
      return
    }
    pickerContainer.value?.querySelector('button')?.focus()
  }
  pendingFocus.value = undefined
})

const selectField = (
  option: { id: string; index: number } | undefined,
): void => {
  if (!option) {
    return
  }
  pendingFocus.value = { id: option.id, target: 'value' }
  if (rows[option.index]?.isHidden) {
    emit('restore', option.index)
  }
  selectedFields.value.add(option.id)
}

/** The appended placeholder belongs after all stored rows, including hidden fields. */
const getOriginalIndex = (index: number): number =>
  visibleRows.value[index]?.index ??
  rows.length + index - visibleRows.value.length

const deleteRow = (index: number): void => {
  const originalIndex = getOriginalIndex(index)
  const entry = visibleRows.value[index]
  if (entry) {
    const id = getFieldKey(entry.row)
    selectedFields.value.delete(id)
    pendingFocus.value = { id, target: 'picker' }
  }
  emit('delete', { index: originalIndex })
}

const deleteAll = (): void => {
  selectedFields.value.clear()
  emit('deleteAll')
}

/** Needed for type guard */
const handleUpserRow = (
  index: number,
  payload: TableRowUpsertPayload,
): void => {
  const { value, ...rest } = payload

  // Type guard here as we cannot add files to params
  if (value instanceof File) {
    return
  }

  const entry = visibleRows.value[index]
  if (payload.name && payload.name !== entry?.row.name) {
    const option = availableFields.value.find(
      ({ index: originalIndex, label }) => {
        const row = rows[originalIndex]
        return (
          row?.isHidden &&
          !row.sourceParameterValuePath &&
          label === payload.name
        )
      },
    )
    if (option) {
      // The restored row keeps its own value. A rejected rename also keeps the
      // source row's key and value, including any edits in other examples.
      table.value?.resetKey(index)
      selectField(option)
      return
    }
  }
  if (entry && isSelectable(entry.row)) {
    // Editing a populated field keeps it visible even after its value is cleared.
    selectedFields.value.add(
      getFieldKey(
        entry.row,
        payload.shouldRenameExpandedRow ? payload.name : entry.row.name,
      ),
    )
  }
  emit('upsert', getOriginalIndex(index), { ...rest, value: value ?? '' })
}
</script>
<template>
  <CollapsibleSection
    class="group/params"
    :itemCount="tableRows.length">
    <template #title>{{ title }}</template>
    <template #actions>
      <div
        class="text-c-2 request-meta-buttons flex whitespace-nowrap opacity-0 group-hover/params:opacity-100 has-[:focus-visible]:opacity-100">
        <ScalarTooltip
          v-if="showTooltip"
          :content="
            translate('apiClient.requestParams.clearOptionalParameters')
          "
          placement="left">
          <ScalarButton
            :aria-label="
              translate('apiClient.requestParams.clearAll', { title })
            "
            class="pr-0.75 pl-1 transition-none"
            size="sm"
            variant="ghost"
            @click.stop="deleteAll">
            {{ translate('apiClient.requestParams.clear') }}
          </ScalarButton>
        </ScalarTooltip>
      </div>
    </template>
    <p
      v-if="description"
      class="text-c-2 px-3 py-2 text-sm">
      {{ description }}
    </p>
    <RequestTable
      ref="table"
      class="flex-1"
      :columns="['32px', '', '']"
      :data="tableRows"
      :deferParameterKeyUpdates="selectExpandedParameters"
      :environment="environment"
      :exampleKey="exampleKey"
      :globalRoute="globalRoute"
      :invalidParams="invalidParams"
      :label="label"
      :showAddRowPlaceholder="showAddRowPlaceholder"
      @deleteRow="deleteRow"
      @navigate="(route) => eventBus.emit('ui:navigate', route)"
      @selectPreset="(index, value) => emit('selectPreset', index, value)"
      @upsertRow="handleUpserRow" />
    <div
      v-if="availableFields.length"
      class="border-t py-1">
      <div
        ref="pickerContainer"
        class="mx-2">
        <ScalarCombobox
          :inputLabel="translate('apiClient.requestParams.searchParameters')"
          :noResults="translate('apiClient.requestParams.noParametersFound')"
          :options="availableFields"
          :placeholder="translate('apiClient.requestParams.searchParameters')"
          placement="bottom-start"
          resize
          :target="pickerContainer ?? undefined"
          @update:modelValue="selectField">
          <ScalarButton
            class="gap-1.5"
            size="sm"
            variant="ghost">
            <ScalarIconPlus class="size-3.5" />
            {{ translate('apiClient.requestParams.addParameter') }}
          </ScalarButton>
          <template #option="{ option }">
            <span class="min-w-0">
              <span class="block break-all">{{ option.label }}</span>
              <span
                v-if="option.description"
                class="text-c-2 block text-xs"
                >{{ option.description }}</span
              >
            </span>
          </template>
        </ScalarCombobox>
      </div>
    </div>
  </CollapsibleSection>
</template>
