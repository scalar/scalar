<script lang="ts">
export type CodeInputModelValue =
  | string
  | number
  | boolean
  | Array<string | number | boolean>
  | Record<string, unknown>

/**
 * CodeInput
 *
 * A versatile input component that adapts its rendering based on props:
 * - Disabled mode: Read-only text display
 * - Select mode: Dropdown for enums, booleans, or examples
 * - Editor mode: CodeMirror with environment variable support
 *
 * Type `{{` to trigger autocomplete for environment variables and runtime context functions
 * (for example `{{$guid}}`) when an environment is provided.
 * It takes in any data but always will emit a string value,
 * this string should then be parsed in accordance to the schema or content type.
 *
 * @example
 * ```vue
 * <!-- Basic input with environment variables -->
 * <CodeInput v-model="value" :environment="env" />
 *
 * <!-- Boolean select -->
 * <CodeInput v-model="flag" type="boolean" />
 *
 * <!-- JSON editor with linting -->
 * <CodeInput v-model="data" language="json" :lint="true" />
 * ```
 */
export default {
  inheritAttrs: false,
}
</script>

<script setup lang="ts">
import { ScalarIconButton } from '@scalar/components/icon-button'
import { isDefined } from '@scalar/helpers/array/is-defined'
import { ScalarIconArrowElbowDownLeft } from '@scalar/icons'
import {
  colorPicker as colorPickerExtension,
  EditorView,
  useDropdown,
  type CodeMirrorLanguage,
  type Extension,
} from '@scalar/use-codemirror'
import { useCodeMirrorEditor } from '@scalar/use-codemirror/editor'
import {
  CONTEXT_FUNCTION_NAMES,
  getContextFunctionComment,
  isContextFunctionName,
} from '@scalar/workspace-store/request-example'
import type { XScalarEnvironment } from '@scalar/workspace-store/schemas/extensions/document/x-scalar-environments'
import { nanoid } from 'nanoid'
import { computed, inject, ref, toRef, useAttrs, watch, type Ref } from 'vue'

import DataTableInputSelect from '@/v2/components/data-table/DataTableInputSelect.vue'
import EnvironmentVariableDropdown from '@/v2/features/environments/components/EnvironmentVariablesDropdown.vue'
import { useLocalization } from '@/v2/features/localization'
import type { ClientLayout } from '@/v2/types/layout'

import { backspaceCommand, pillPlugin } from './code-variable-widget'
import { REQUEST_VARIABLE_INTERPOLATION } from './request-variable-interpolation'

const {
  modelValue,
  ariaLabel,
  environment,
  type,
  disabled = false,
  error = false,
  layout = 'desktop',
  enum: enumProp,
  examples,
  default: defaultProp,
  nullable = false,
  placeholder,
  required,
  colorPicker = false,
  lineNumbers = false,
  lint = false,
  lineWrapping = false,
  language,
  createEditor,
  extensions = [],
  disableTabIndent = false,
  disableEnter = false,
  disableCloseBrackets = false,
  emitOnBlur = true,
  alwaysEmitChange = false,
  withVariables = true,
  withFakeData = false,
  handleFieldChange,
  handleFieldSubmit,
} = defineProps<Props>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'submit': [value: string, event: KeyboardEvent | FocusEvent]
  'navigate': [route: { page: 'document'; path: 'environment' }]
  'blur': [value: string, event: FocusEvent]
}>()

const { translate } = useLocalization()
const interpolateRequestVariables = inject(
  REQUEST_VARIABLE_INTERPOLATION,
  undefined,
)
const variablesEnabled = computed(
  () => withVariables && interpolateRequestVariables?.value !== false,
)

type Props = {
  modelValue: CodeInputModelValue
  /** Accessible name of the editable CodeMirror surface. */
  ariaLabel?: string
  /** Environment for variable substitution. Pass undefined to disable environment variables */
  environment: XScalarEnvironment | undefined
  /** Type of the input value, affects rendering mode for booleans */
  type?: string | string[]
  /** Render as disabled text display */
  disabled?: boolean
  /** Show error styling */
  error?: boolean
  /** Layout context affects styling and behavior */
  layout?: ClientLayout
  /** Predefined enum values, triggers select mode */
  enum?: string[]
  /** Example values, triggers select mode */
  examples?: string[]
  /** Default value to show in select mode */
  default?: Props['modelValue']
  /** Allow null in boolean select options */
  nullable?: boolean
  /** Placeholder text for empty input */
  placeholder?: string
  /** Show required indicator */
  required?: boolean
  /** Enable color picker extension */
  colorPicker?: boolean
  /** Show line numbers in editor */
  lineNumbers?: boolean
  /** Enable linting */
  lint?: boolean
  /** Enable line wrapping */
  lineWrapping?: boolean
  /** CodeMirror language mode */
  language?: CodeMirrorLanguage
  /** Editor hook used to configure the built-in language modes. */
  createEditor?: typeof useCodeMirrorEditor
  /** Additional CodeMirror extensions */
  extensions?: Extension[]
  /** Disable tab key for indentation */
  disableTabIndent?: boolean
  /** Disable enter key */
  disableEnter?: boolean
  /** Disable automatic bracket closing */
  disableCloseBrackets?: boolean
  /** Emit submit event on blur */
  emitOnBlur?: boolean
  /** Enable environment variable pills */
  withVariables?: boolean
  /** Enable fake data suggestions like $guid, $timestamp, etc. Should only be enabled for parameters and request bodies */
  withFakeData?: boolean
  /** Emit change event even if the value is the same */
  alwaysEmitChange?: boolean
  /** Custom change handler, prevents default emit */
  handleFieldChange?: (value: string) => void
  /** Custom submit handler, prevents default emit */
  handleFieldSubmit?: (value: string) => void
  /** Put a linethrough on the input text */
  linethrough?: boolean
}

// ---------------------------------------------------------------------------
// Component identity and focus state

const attrs = useAttrs()
const componentId =
  (typeof attrs.id === 'string' && attrs.id) || `id-${nanoid()}`
const isFocused = ref(false)

// ---------------------------------------------------------------------------
// Rendering mode detection

/**
 * Determines if we should render a select dropdown for boolean types.
 */
const isBooleanMode = computed((): boolean => {
  if (enumProp?.length) {
    return false
  }
  return type === 'boolean' || (Array.isArray(type) && type.includes('boolean'))
})

/**
 * Options for boolean select mode.
 */
const booleanOptions = computed((): string[] =>
  nullable ? ['true', 'false', 'null'] : ['true', 'false'],
)

/**
 * Default type when dealing with type arrays.
 * Finds the first non-null type.
 */
const defaultType = computed((): string | undefined => {
  if (Array.isArray(type)) {
    return type.find((t) => t !== 'null') ?? 'string'
  }
  return type
})

// ---------------------------------------------------------------------------
// Event handlers

const serializeValue = (value: CodeInputModelValue): string => {
  if (typeof value === 'string') {
    return value
  }
  return JSON.stringify(value)
}

const serializedModel = computed(() => serializeValue(modelValue))
let hasPendingChange = false

watch(serializedModel, () => {
  hasPendingChange = false
})

/**
 * Handles value changes during typing.
 */
const handleChange = (value: string): void => {
  const differsFromModel = value !== serializedModel.value
  // The request body is saved asynchronously. A quick edit back to the
  // current prop value still needs to replace the queued draft.
  if (!alwaysEmitChange && !differsFromModel && !hasPendingChange) {
    return
  }
  hasPendingChange = differsFromModel

  // Use custom handler or emit update
  if (handleFieldChange) {
    handleFieldChange(value)
  } else {
    emit('update:modelValue', value)
  }
}

/**
 * Handles form submission (enter key or blur with emitOnBlur).
 */
const handleSubmit = (
  value: string,
  event: KeyboardEvent | FocusEvent,
): void => {
  if (handleFieldSubmit) {
    handleFieldSubmit(value)
  } else {
    emit('submit', value, event)
  }
}

/**
 * Handles input blur event.
 */
const handleBlur = (value: string, event: FocusEvent): void => {
  isFocused.value = false

  if (emitOnBlur && modelValue) {
    handleSubmit(value, event)
  }

  emit('blur', value, event)
}

/**
 * Handles model value updates from select components.
 */
const handleSelectChange = (value: string): void =>
  emit('update:modelValue', value)

// ---------------------------------------------------------------------------
// CodeMirror setup

/**
 * Build extensions array.
 * Note: Extensions are not reactive after initialization.
 */
const buildExtensions = (): Extension[] => {
  const extensionsList: Extension[] = [...extensions]

  if (colorPicker) {
    extensionsList.push(colorPickerExtension)
  }

  return extensionsList
}

/**
 * Reactive pill plugin for environment variable visualization.
 */
const contextFunctionDropdownItems = computed(() =>
  withFakeData
    ? CONTEXT_FUNCTION_NAMES.map((key) => ({
        key,
        description: getContextFunctionComment(key),
      }))
    : [],
)

const pillPluginExtension = computed(() =>
  pillPlugin({
    environment,
    isContextFunctionName,
    isReadOnly: layout === 'modal',
    translate,
  }),
)

const isLineWrapping = ref(lineWrapping)

watch(
  () => lineWrapping,
  (val) => {
    isLineWrapping.value = val
  },
)

const toggleLineWrapping = (): void => {
  isLineWrapping.value = !isLineWrapping.value
}

const lineWrappingExtension = computed(() =>
  isLineWrapping.value ? [EditorView.lineWrapping] : [],
)

/**
 * Combined extensions for CodeMirror.
 */
const codeMirrorExtensions = computed((): Extension[] => [
  ...buildExtensions(),
  ...lineWrappingExtension.value,
  ...(ariaLabel
    ? [EditorView.contentAttributes.of({ 'aria-label': ariaLabel })]
    : []),
  ...(variablesEnabled.value
    ? [pillPluginExtension.value, backspaceCommand]
    : []),
])

const codeMirrorRef: Ref<HTMLDivElement | null> = ref(null)

const { codeMirror, setCodeMirrorContent } = (
  createEditor ?? useCodeMirrorEditor
)({
  content: serializedModel,
  onChange: (value) => {
    handleChange(value)
    if (variablesEnabled.value) {
      updateDropdownVisibility()
    }
  },
  onFocus: () => {
    isFocused.value = true
  },
  onBlur: handleBlur,
  codeMirrorRef,
  disableTabIndent: toRef(() => disableTabIndent),
  disableEnter: toRef(() => disableEnter),
  disableCloseBrackets: toRef(() => disableCloseBrackets),
  lineNumbers: toRef(() => lineNumbers),
  language: toRef(() => language),
  lint: toRef(() => lint),
  extensions: codeMirrorExtensions,
  placeholder: toRef(() => placeholder),
})

/**
 * Handle autofocus attribute.
 */
watch(codeMirror, () => {
  if (codeMirror.value && Object.hasOwn(attrs, 'autofocus')) {
    codeMirror.value.focus()
  }
})

// ---------------------------------------------------------------------------
// Environment variable dropdown

const showDropdown = ref(false)
watch(variablesEnabled, (enabled) => {
  if (!enabled) {
    showDropdown.value = false
  }
})
const dropdownQuery = ref('')
const dropdownPosition = ref({ left: 0, top: 0 })
const dropdownRef = ref<InstanceType<
  typeof EnvironmentVariableDropdown
> | null>(null)

const { handleDropdownSelect, updateDropdownVisibility } = useDropdown({
  codeMirror,
  query: dropdownQuery,
  showDropdown,
  dropdownPosition,
})

/**
 * Determines if the environment variable dropdown should be visible.
 * Shows when environment is defined (for env vars) or withFakeData is true (for context functions)
 */
const displayVariablesDropdown = computed((): boolean => {
  return (
    showDropdown.value &&
    variablesEnabled.value &&
    layout !== 'modal' &&
    (Boolean(environment) || withFakeData)
  )
})

// ---------------------------------------------------------------------------
// Keyboard event handling

/**
 * Handles keyboard navigation for dropdown and form submission.
 */
const handleKeyDown = (key: string, event: KeyboardEvent): void => {
  if (variablesEnabled.value && showDropdown.value) {
    if (key === 'down' || key === 'up') {
      event.preventDefault()
      dropdownRef.value?.handleArrowKey(key)
    } else if (key === 'enter') {
      event.preventDefault()
      dropdownRef.value?.handleSelect()
    }
    return
  }

  if (key === 'escape' && !disableTabIndent) {
    // Preventing the default is what keeps the browser from closing a surrounding dialog
    event.preventDefault()
    event.stopPropagation()
  }

  if (key === 'enter' && event.target instanceof HTMLDivElement) {
    handleSubmit(codeMirror.value?.state.doc.toString() ?? '', event)
  }
}

// ---------------------------------------------------------------------------
// Public API

defineExpose({
  /**
   * Focus the codemirror element
   *
   * @param cursorAtEnd boolean place the cursor at the end of the input
   */
  focus: (position?: 'start' | 'end' | number) => {
    if (!codeMirror.value) {
      return
    }
    codeMirror.value.focus()

    if (!isDefined(position)) {
      return
    }

    const anchor = (() => {
      if (position === 'start') {
        return 0
      }
      if (position === 'end') {
        return codeMirror.value.state.doc.length
      }
      return position
    })()

    // Move the cursor to the specified position
    codeMirror.value.dispatch({
      selection: { anchor },
      scrollIntoView: true,
    })
  },
  isFocused,
  handleChange,
  handleSubmit,
  handleBlur,
  booleanOptions,
  codeMirror,
  codeMirrorRef,
  modelValue,
  setCodeMirrorContent,
  cursorPosition: () => codeMirror.value?.state.selection.main.head,
  serializeValue,
})
</script>

<template>
  <!-- The address bar uses the read-only parts to capture the path in its view transition. -->
  <div
    v-if="disabled"
    class="text-c-2 flex cursor-default items-center justify-center"
    :class="{
      'font-code pr-2 pl-1 text-base': layout === 'modal',
      'px-2': layout !== 'modal',
      'line-through': linethrough,
    }"
    data-code-input-part="readonly"
    data-testid="code-input-disabled">
    <span
      class="whitespace-nowrap"
      data-code-input-part="readonly-value"
      >{{ modelValue }}</span
    >
  </div>

  <!-- Enum mode: select dropdown with predefined values -->
  <DataTableInputSelect
    v-else-if="enumProp?.length"
    :default="defaultProp"
    :modelValue="modelValue"
    :type="defaultType"
    :value="enumProp"
    @update:modelValue="handleSelectChange" />

  <!-- Boolean mode: select dropdown with true/false (and optionally null) -->
  <DataTableInputSelect
    v-else-if="isBooleanMode"
    :default="defaultProp"
    :modelValue="modelValue"
    :value="booleanOptions"
    @update:modelValue="handleSelectChange" />

  <!-- Examples mode: select dropdown with example values -->
  <DataTableInputSelect
    v-else-if="examples?.length"
    :default="defaultProp"
    :modelValue="modelValue"
    :value="examples"
    @update:modelValue="handleSelectChange" />

  <!-- Editor mode: CodeMirror with environment variable support -->
  <div
    v-else
    :id="componentId"
    v-bind="$attrs"
    ref="codeMirrorRef"
    class="code-input group/input group-[.alert]:outline-orange group-[.error]:outline-red font-code peer relative w-full overflow-hidden text-xs leading-[1.44] whitespace-nowrap -outline-offset-1 has-[:focus-visible]:rounded-[4px] has-[:focus-visible]:outline"
    :class="{
      'line-wrapping has-[:focus-visible]:bg-b-1 has-[:focus-visible]:absolute has-[:focus-visible]:z-1':
        lineWrapping,
      'flow-code-input--error': error,
      'line-through': linethrough,
    }"
    @keydown.down.stop="handleKeyDown('down', $event)"
    @keydown.enter="handleKeyDown('enter', $event)"
    @keydown.escape="handleKeyDown('escape', $event)"
    @keydown.up.stop="handleKeyDown('up', $event)">
    <!-- Wrap toggle button for multi-line editor (e.g. Request Body) -->
    <div
      v-if="lineNumbers"
      class="absolute top-2 right-2 z-10 flex items-center opacity-0 transition-opacity duration-150 group-hover/input:opacity-100 group-has-focus-visible/input:opacity-100">
      <ScalarIconButton
        :aria-label="isLineWrapping ? 'Disable line wrap' : 'Wrap lines'"
        :aria-pressed="isLineWrapping"
        class="bg-b-2 text-c-2 hover:text-c-1"
        :class="{ '!bg-b-3 !text-c-1': isLineWrapping }"
        :icon="ScalarIconArrowElbowDownLeft"
        :label="isLineWrapping ? 'Disable line wrap' : 'Wrap lines'"
        size="sm"
        tooltip
        variant="ghost"
        @click.stop="toggleLineWrapping" />
    </div>

    <!-- Tab exit hint (shown when focused) -->
    <div
      v-if="!disableTabIndent"
      class="z-context text-c-2 absolute right-1.5 bottom-1 hidden font-sans group-has-[:focus-visible]/input:block"
      role="alert">
      {{
        translate('apiClient.codeInput.exitHint', { escape: 'Esc', tab: 'Tab' })
      }}
    </div>
  </div>

  <!-- Warning slot (positioned absolutely) -->
  <div
    v-if="$slots.warning"
    class="centered-y text-orange absolute right-7 text-xs">
    <slot name="warning" />
  </div>

  <!-- Icon slot (positioned absolutely) -->
  <div
    v-if="$slots.icon"
    class="centered-y absolute right-0 flex h-full items-center p-1.5 group-has-[.cm-focused]:z-1">
    <slot name="icon" />
  </div>

  <!-- Required indicator -->
  <div
    v-if="required"
    class="required centered-y text-xxs text-c-3 group-[.error]:text-red bg-b-1 pointer-events-none absolute right-0 mr-0.5 pt-px pr-2 opacity-100 shadow-[-8px_0_4px_var(--scalar-background-1)] transition-opacity duration-150 group-[.alert]:bg-transparent group-[.alert]:shadow-none group-[.error]:bg-transparent group-[.error]:shadow-none peer-has-[.cm-focused]:opacity-0">
    {{ translate('apiClient.codeInput.required') }}
  </div>

  <!-- Environment variable autocomplete dropdown -->
  <EnvironmentVariableDropdown
    v-if="displayVariablesDropdown"
    ref="dropdownRef"
    :contextFunctionItems="contextFunctionDropdownItems"
    :dropdownPosition="dropdownPosition"
    :environment="environment"
    :query="dropdownQuery"
    @close="showDropdown = false"
    @redirect="emit('navigate', { page: 'document', path: 'environment' })"
    @select="handleDropdownSelect" />
</template>
<style scoped>
/*
   Deep styling for customizing Codemirror
  */
:deep(.cm-editor) {
  height: 100%;
  outline: none;
  padding: 0;
  background: transparent;
}
:deep(.cm-placeholder) {
  color: var(--scalar-color-3);
}
:deep(.cm-content) {
  font-family: var(--scalar-font-code);
  font-size: var(--scalar-small);
  padding: 8px 0;
}
/* Tooltip helper */
:deep(.cm-tooltip) {
  background: var(--scalar-background-1) !important;
  border-radius: var(--scalar-radius);
  box-shadow: var(--scalar-shadow-2);
  border: none !important;
  outline: none !important;
  overflow: hidden !important;
}
:deep(.cm-tooltip-autocomplete ul li) {
  padding: 3px 6px !important;
}
:deep(.cm-completionIcon-type:after) {
  color: var(--scalar-color-3) !important;
}
:deep(.cm-tooltip-autocomplete ul li[aria-selected]) {
  background: var(--scalar-background-2) !important;
  color: var(--scalar-color-1) !important;
}
:deep(.cm-tooltip-autocomplete ul) {
  padding: 6px !important;
  position: relative;
}
:deep(.cm-tooltip-autocomplete ul li:hover) {
  border-radius: 3px;
  color: var(--scalar-color-1) !important;
  background: var(--scalar-background-3) !important;
}
/* Disable active line highlighting */
:deep(.cm-activeLine),
:deep(.cm-activeLineGutter) {
  background-color: transparent;
}
/* Color selection matching */
:deep(.cm-selectionMatch),
:deep(.cm-matchingBracket) {
  border-radius: var(--scalar-radius);
  background: var(--scalar-background-4) !important;
}
/* Color Picker Swatches */
:deep(.cm-css-color-picker-wrapper) {
  display: inline-flex;
  outline: 1px solid var(--scalar-background-3);
  border-radius: 3px;
  overflow: hidden;
}
/* Number gutter */
:deep(.cm-gutters) {
  background-color: transparent;
  border-right: none;
  color: var(--scalar-color-3);
  font-size: var(--scalar-small);
  line-height: 22px;
  border-radius: 0 0 0 3px;
}
:deep(.cm-gutters:before) {
  content: '';
  position: absolute;
  top: 2px;
  left: 2px;
  width: calc(100% - 2px);
  height: calc(100% - 4px);
  border-radius: var(--scalar-radius) 0 0 var(--scalar-radius);
  background-color: var(--scalar-background-1);
}
:deep(.cm-gutterElement) {
  font-family: var(--scalar-font-code) !important;
  padding-left: 0px !important;
  padding-right: 6px !important;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  position: relative;
}
:deep(.cm-lineNumbers .cm-gutterElement) {
  min-width: fit-content;
}
:deep(.cm-gutter + .cm-gutter :not(.cm-foldGutter) .cm-gutterElement) {
  padding-left: 0 !important;
}
:deep(.cm-scroller) {
  overflow: auto;
}
:deep(.cm-lineWrapping .cm-line) {
  word-break: break-all;
}
:deep(.cm-content.cm-lineWrapping) {
  white-space: pre-wrap;
}
.line-wrapping:focus-within :deep(.cm-content) {
  display: inline-table;
  min-height: fit-content;
  padding: 3px 6px;
  white-space: break-spaces;
  word-break: break-all;
}
</style>
<style>
/* CodeMirror's adopted stylesheet comes later in a shadow root. Give only the
   conflicting rules more specificity there so page-level editors keep their overrides. */
:host .code-input .cm-editor.cm-focused {
  outline: none;
}
:host .code-input .cm-content {
  padding: 8px 0;
}

.cm-pill {
  color: var(--scalar-color-1) !important;
  padding: 0px 9px;
  display: inline-block;
  border-radius: var(--scalar-radius-full);
  font-size: var(--scalar-small);
}
.light-mode .cm-pill {
  background: var(--scalar-background-3) !important;
}
.dark-mode .cm-pill {
  background: color-mix(in srgb, var(--tw-bg-base), transparent 90%) !important;
}
.cm-pill--context-fn {
  border: 1px dashed color-mix(in srgb, var(--scalar-color-3), transparent 35%);
  padding: 0px 8px;
}
.light-mode .cm-pill--context-fn {
  background: color-mix(
    in srgb,
    var(--scalar-background-3),
    transparent 40%
  ) !important;
}
.dark-mode .cm-pill--context-fn {
  background: color-mix(
    in srgb,
    var(--scalar-background-3),
    transparent 55%
  ) !important;
}
.cm-pill:first-of-type {
  margin-left: 0;
}
.cm-editor .cm-widgetBuffer {
  display: none;
}
.cm-foldPlaceholder:hover {
  color: var(--scalar-color-1);
}
.cm-foldGutter .cm-gutterElement {
  font-size: var(--scalar-heading-4);
  padding: 2px !important;
}
.cm-foldGutter .cm-gutterElement:first-of-type {
  display: none;
}
.cm-foldGutter .cm-gutterElement .cm-foldMarker {
  padding: 2px;
  padding-top: 2px;
}
.cm-foldGutter .cm-gutterElement:hover .cm-foldMarker {
  background: var(--scalar-background-2);
  border-radius: var(--scalar-radius);
  color: var(--scalar-color-1);
}
</style>
