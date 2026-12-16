import { getValueAtPath } from '@scalar/helpers/object/get-value-at-path'
import { isObjectEqual } from '@scalar/helpers/object/is-object-equal'
import type { RequestBodyObject, SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { type ComputedRef, type Ref, computed, nextTick, ref, shallowRef, watch } from 'vue'

import {
  type RequestBodyTypeField,
  type RequestBodyTypeOption,
  getRequestBodyTypeExample,
  getRequestBodyTypeFields,
  replaceRequestBodyType,
} from '../helpers/request-body-types'
import { getStructuredBodyCodec } from '../helpers/structured-body-codec'

type BodyTypeContext = {
  operation: string | RequestBodyObject | undefined
  exampleKey: string
  contentType: string
  schema: SchemaObject | undefined
  text: string
  parsed: { ok: boolean; value?: unknown }
  openapiVersion?: string
  jsonSchemaDialect?: string
}

type TypeSelection = { key: string; option: RequestBodyTypeOption }
type AppliedSelections = NonNullable<Parameters<typeof getRequestBodyTypeFields>[2]>
type UndoState = { previous: string; applied: string; fieldKey: string; selections: AppliedSelections }

type RequestBodyTypeState = {
  rootType: ComputedRef<RequestBodyTypeField | undefined>
  nestedTypes: ComputedRef<RequestBodyTypeField[]>
  pending: Ref<TypeSelection | undefined>
  confirmOpen: Ref<boolean>
  canUndo: ComputedRef<boolean>
  select: (choice: TypeSelection) => Promise<void>
  replace: () => void
  undoChange: () => Promise<string | undefined>
}

/** Coordinate type changes with debounced editor updates and keep undo scoped to the current body. */
export const useRequestBodyTypes = (
  getContext: () => BodyTypeContext,
  flushEdits: () => void,
  getOriginalValue: () => Promise<unknown>,
  write: (payload: string) => void,
): RequestBodyTypeState => {
  const codec = computed(() => getStructuredBodyCodec(getContext().contentType))
  const appliedSelections = shallowRef<AppliedSelections>(new Map())
  const displayedFields = computed((previous?: { context: BodyTypeContext; fields: RequestBodyTypeField[] }) => {
    const context = getContext()
    const { schema, parsed } = context
    // Keep the controls in place during an incomplete edit, even after it reaches the store.
    if (!parsed.ok && previous && previous.context.schema === schema && matchesContext(previous.context, context)) {
      return previous
    }
    return {
      context,
      fields:
        codec.value?.language === 'json' ? getRequestBodyTypeFields(schema, parsed.value, appliedSelections.value) : [],
    }
  })
  const fields = computed(() => displayedFields.value.fields)
  const rootType = computed(() => fields.value.find(({ path }) => path.length === 0))
  const nestedTypes = computed(() => fields.value.filter(({ path }) => path.length > 0))
  const pending = shallowRef<TypeSelection>()
  const confirmOpen = ref(false)
  const undo = shallowRef<UndoState>()
  const canUndo = computed(() => undo.value?.applied === getContext().text)

  const matchesContext = (context: BodyTypeContext, current: BodyTypeContext): boolean =>
    current.operation === context.operation &&
    current.exampleKey === context.exampleKey &&
    current.contentType === context.contentType

  let latestSelection = 0

  watch(
    () => {
      const { operation, exampleKey, contentType } = getContext()
      return [operation, exampleKey, contentType] as const
    },
    ([body, example, media], [previousBody, previousExample, previousMedia]) => {
      if (body !== previousBody || example !== previousExample || media !== previousMedia) {
        latestSelection++
        confirmOpen.value = false
        pending.value = undefined
        undo.value = undefined
        appliedSelections.value = new Map()
      }
    },
  )

  const select = async (choice: TypeSelection, confirmed = false): Promise<void> => {
    const original = getContext()
    const selection = ++latestSelection
    const originalValue = confirmed ? undefined : await getOriginalValue().catch(() => undefined)
    if (selection !== latestSelection || !matchesContext(original, getContext())) {
      return
    }
    flushEdits()
    await nextTick()
    if (selection !== latestSelection || !matchesContext(original, getContext())) {
      return
    }
    const field = fields.value.find(({ key }) => key === choice.key)
    const option = field?.options.find(({ id }) => id === choice.option.id)
    if (!field || !option || option.id === field.selected?.id || !codec.value) {
      return
    }

    const { text, parsed, openapiVersion, jsonSchemaDialect } = getContext()
    // A nested replacement needs a valid object path in the current text.
    if (!parsed.ok && field.path.length) {
      return
    }
    const replacement = getRequestBodyTypeExample(field, option, openapiVersion, jsonSchemaDialect)
    if (!replacement) {
      return
    }

    if (!confirmed) {
      const populated = field.path.length ? field.value !== undefined : Boolean(text.trim())
      const baseline = getValueAtPath(originalValue, field.path.map(String))
      const appliedValue = appliedSelections.value.get(field.key)?.value
      const schemaExample =
        baseline === undefined && field.selected
          ? getRequestBodyTypeExample(field, field.selected, openapiVersion, jsonSchemaDialect)
          : undefined
      const untouched =
        parsed.ok &&
        ((baseline !== undefined && isObjectEqual(field.value, baseline)) ||
          (appliedValue !== undefined && isObjectEqual(field.value, appliedValue)) ||
          (schemaExample !== undefined && isObjectEqual(field.value, schemaExample)))
      if (populated && !untouched) {
        pending.value = choice
        confirmOpen.value = true
        return
      }
    }

    const applied = replaceRequestBodyType(text, field.path, replacement)
    undo.value = { previous: text, applied, fieldKey: field.key, selections: appliedSelections.value }
    appliedSelections.value = new Map(appliedSelections.value).set(field.key, { id: option.id, value: replacement })
    write(applied)
  }

  const replace = (): void => {
    const choice = pending.value
    confirmOpen.value = false
    if (choice) {
      void select(choice, true)
    }
  }

  const undoChange = async (): Promise<string | undefined> => {
    const original = getContext()
    flushEdits()
    await nextTick()
    if (matchesContext(original, getContext()) && canUndo.value && undo.value) {
      const { previous, fieldKey, selections } = undo.value
      undo.value = undefined
      appliedSelections.value = selections
      write(previous)
      return fieldKey
    }
    return undefined
  }

  return { rootType, nestedTypes, pending, confirmOpen, canUndo, select, replace, undoChange }
}
