import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'
import { type DarkLightMode, applyColorMode, getSystemColorMode } from '@scalar/helpers/theme/color-mode'
import { literal, union, validate } from '@scalar/validation'
import {
  type InjectionKey,
  type MaybeRefOrGetter,
  computed,
  hasInjectionContext,
  inject,
  onMounted,
  onUnmounted,
  provide,
  ref,
  toValue,
  watch,
} from 'vue'

import { useDocumentRoot } from '../useDocumentRoot'

const storageKey = 'colorMode'
const preferenceChangeEvent = 'scalar:color-mode-change'
const sharedColorMode = ref<ColorMode>('dark')

/**
 * Reactive snapshot of the system preference, shared across every `useColorMode` instance.
 *
 * It defaults to `'light'` so the first client render matches the server, where
 * `window`/`matchMedia` do not exist. We resolve the real value in `onMounted` to avoid a
 * hydration mismatch in anything bound to the color mode (for example the dark-mode toggle).
 *
 * It lives at module scope (like `sharedColorMode`) so all instances agree on a single value instead
 * of each holding its own copy that resolves at a different mount time.
 */
const systemPreference = ref<DarkLightMode>('light')

const colorModeSchema = union([literal('system'), literal('dark'), literal('light')])

const readSavedColorMode = (): ColorMode | undefined => {
  try {
    // Initialize SSR in system mode so the first render matches the client during hydration.
    const value = typeof window === 'undefined' ? 'system' : window.localStorage.getItem(storageKey)
    return validate(colorModeSchema, value) ? (value as ColorMode) : undefined
  } catch {
    // An embedded page can block storage, for example in a sandboxed iframe.
    return undefined
  }
}

/** Possible color modes */
export type ColorMode = 'light' | 'dark' | 'system'

export type { DarkLightMode }

type ColorModeOptions = {
  /** The initial color mode to use. */
  initialColorMode?: ColorMode
  /** Override the color mode. */
  overrideColorMode?: ColorMode
  /** Follow a host's current color mode while it supplies one. */
  hostColorMode?: MaybeRefOrGetter<DarkLightMode | undefined>
  /** Share an embedded reference's mode and controls with its descendants. */
  shareWithDescendants?: boolean
}

const createColorMode = (opts: ColorModeOptions | undefined, isEmbedded: boolean) => {
  const { initialColorMode = 'system', overrideColorMode, hostColorMode } = opts ?? {}
  const hostMode = computed(() => toValue(hostColorMode))
  const isColorModeLocked = computed(() => isEmbedded && (hostMode.value ?? overrideColorMode) !== undefined)
  const initialMode = overrideColorMode ?? readSavedColorMode() ?? initialColorMode
  // Embeds share saved choices with the host without resetting the host's current fallback.
  const colorMode = isEmbedded ? ref<ColorMode>(initialMode) : sharedColorMode
  if (!isEmbedded) {
    sharedColorMode.value = initialMode
  }

  /** Toggles the color mode between light and dark. */
  function toggleColorMode() {
    setColorMode(darkLightMode.value === 'dark' ? 'light' : 'dark')
  }

  /** Sets the color mode to the specified value. */
  function setColorMode(value: ColorMode) {
    if (isColorModeLocked.value) {
      return
    }
    colorMode.value = value
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(storageKey, value)
        // The native storage event only reaches other documents. The host and the embed
        // can load separate bundles in this document, each with its own reactive state.
        window.dispatchEvent(new Event(preferenceChangeEvent))
      } catch {
        // Keep the current mode usable when the browser blocks storage.
      }
    }
  }

  /** Gets the system mode preference. */
  function getSystemModePreference(): DarkLightMode {
    return getSystemColorMode()
  }

  /** Writable computed ref for dark/light mode with system preference applied */
  const darkLightMode = computed<DarkLightMode>({
    get: () => hostMode.value ?? (colorMode.value === 'system' ? systemPreference.value : colorMode.value),
    set: setColorMode,
  })

  /** Writable computed ref for whether the current color mode is dark */
  const isDarkMode = computed<boolean>({
    get: () => darkLightMode.value === 'dark',
    set: (value) => setColorMode(value ? 'dark' : 'light'),
  })

  /**
   * The mode that is rendered, with the host mode and the override applied.
   * A static override of `system` has historically rendered as light.
   */
  const appliedColorMode = computed<DarkLightMode>(() =>
    (hostMode.value ?? overrideColorMode ?? darkLightMode.value) === 'dark' ? 'dark' : 'light',
  )

  /** Applies the appropriate color mode class to the body. */
  function applyBodyColorMode(): void {
    if (typeof document === 'undefined' || typeof window === 'undefined') {
      return
    }

    applyColorMode(appliedColorMode.value)
  }

  if (!isEmbedded) {
    watch([colorMode, systemPreference, hostMode], applyBodyColorMode, { immediate: true })
  }

  const syncSavedColorMode = (): void => {
    const saved = readSavedColorMode()
    if (saved !== undefined) {
      colorMode.value = saved
    }
  }

  const handleChange = () => {
    systemPreference.value = getSystemModePreference()
  }

  const mediaQuery = ref<MediaQueryList | null>(null)
  // Listen to system preference changes
  onMounted(() => {
    // Now that we are on the client, resolve the real system preference so the
    // color mode updates after hydration instead of mismatching the server.
    systemPreference.value = getSystemModePreference()
    if (typeof window !== 'undefined') {
      window.addEventListener(preferenceChangeEvent, syncSavedColorMode)
    }

    if (typeof window !== 'undefined' && typeof window?.matchMedia === 'function') {
      mediaQuery.value = window.matchMedia('(prefers-color-scheme: dark)')
      mediaQuery.value?.addEventListener('change', handleChange)
    }
  })

  onUnmounted(() => {
    if (typeof window !== 'undefined') {
      window.removeEventListener(preferenceChangeEvent, syncSavedColorMode)
    }
    mediaQuery.value?.removeEventListener('change', handleChange)
  })

  return {
    /** The current color mode (writable). */
    colorMode: computed({
      get: () => hostMode.value ?? colorMode.value,
      set: setColorMode,
    }),
    /** The computed dark/light mode (writable). */
    darkLightMode,
    /** The mode that is rendered. Use it to put the mode class on an element inside a shadow root. */
    appliedColorMode,
    /** Whether the current color mode is dark (writable). */
    isDarkMode,
    /** Whether the embedded color mode is fixed by configuration. */
    isColorModeLocked,
    /** Toggles the color mode between light and dark. */
    toggleColorMode,
    /** Sets the color mode to the specified value. */
    setColorMode,
    /** Gets the system mode preference. */
    getSystemModePreference,
  }
}

const embeddedColorModeKey: InjectionKey<ReturnType<typeof createColorMode>> = Symbol('scalar-embedded-color-mode')

/**
 * Provides color mode and its controls. An embedded reference can share them with nested controls
 * while keeping its mode class inside the shadow root. On a normal page the class goes on the body.
 */
export const useColorMode = (opts?: ColorModeOptions): ReturnType<typeof createColorMode> => {
  const inherited = hasInjectionContext() ? inject(embeddedColorModeKey, undefined) : undefined
  if (inherited && !opts?.shareWithDescendants) {
    return inherited
  }

  const isEmbedded = isShadowRoot(useDocumentRoot())
  const colorMode = createColorMode(opts, isEmbedded)
  if (isEmbedded && opts?.shareWithDescendants) {
    provide(embeddedColorModeKey, colorMode)
  }

  return colorMode
}
