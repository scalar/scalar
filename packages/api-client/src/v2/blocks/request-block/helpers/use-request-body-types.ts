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
type UndoState = { previous: string; applied: string; fieldKey: string }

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
  write: (payload: string) => void,
): RequestBodyTypeState => {
  const codec = computed(() => getStructuredBodyCodec(getContext().contentType))
  const fields = computed(() => {
    const { schema, parsed } = getContext()
    // JSON's data model guarantees a finite tree. Other body editors keep their existing controls.
    return codec.value?.language === 'json' ? getRequestBodyTypeFields(schema, parsed.value) : []
  })
  const rootType = computed(() => fields.value.find(({ path }) => path.length === 0))
  const nestedTypes = computed(() => fields.value.filter(({ path }) => path.length > 0))
  const pending = shallowRef<TypeSelection>()
  const confirmOpen = ref(false)
  const undo = shallowRef<UndoState>()
  const canUndo = computed(() => undo.value?.applied === getContext().text)

  const matchesContext = (context: BodyTypeContext): boolean => {
    const current = getContext()
    return (
      current.operation === context.operation &&
      current.exampleKey === context.exampleKey &&
      current.contentType === context.contentType
    )
  }

  watch(
    () => {
      const { operation, exampleKey, contentType } = getContext()
      return [operation, exampleKey, contentType] as const
    },
    ([body, example, media], [previousBody, previousExample, previousMedia]) => {
      if (body !== previousBody || example !== previousExample || media !== previousMedia) {
        confirmOpen.value = false
        pending.value = undefined
        undo.value = undefined
      }
    },
  )

  const select = async (choice: TypeSelection, confirmed = false): Promise<void> => {
    const original = getContext()
    flushEdits()
    await nextTick()
    if (!matchesContext(original)) {
      return
    }
    const field = fields.value.find(({ key }) => key === choice.key)
    const option = field?.options.find(({ id }) => id === choice.option.id)
    if (!field || !option || option.id === field.selected?.id || !codec.value) {
      return
    }

    const { text, parsed, openapiVersion, jsonSchemaDialect } = getContext()
    const replacement = getRequestBodyTypeExample(field, option, openapiVersion, jsonSchemaDialect)
    if (!replacement) {
      return
    }

    if (!confirmed) {
      const populated = field.path.length ? field.value !== undefined : Boolean(text.trim())
      const originalExample =
        field.selected && getRequestBodyTypeExample(field, field.selected, openapiVersion, jsonSchemaDialect)
      if (populated && (!parsed.ok || !originalExample || !isObjectEqual(field.value, originalExample))) {
        pending.value = choice
        confirmOpen.value = true
        return
      }
    }

    const applied = replaceRequestBodyType(text, field.path, replacement)
    undo.value = { previous: text, applied, fieldKey: field.key }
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
    if (matchesContext(original) && canUndo.value && undo.value) {
      const { previous, fieldKey } = undo.value
      undo.value = undefined
      write(previous)
      return fieldKey
    }
    return undefined
  }

  return { rootType, nestedTypes, pending, confirmOpen, canUndo, select, replace, undoChange }
}
