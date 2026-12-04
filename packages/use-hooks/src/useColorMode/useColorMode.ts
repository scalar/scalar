import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'
import { type DarkLightMode, applyColorMode, getSystemColorMode } from '@scalar/helpers/theme/color-mode'
import { literal, union, validate } from '@scalar/validation'
import { type MaybeRefOrGetter, computed, onMounted, onUnmounted, ref, toValue, watch } from 'vue'

import { useDocumentRoot } from '../useDocumentRoot'

const colorMode = ref<ColorMode>('dark')

/**
 * Reactive snapshot of the system preference, shared across every `useColorMode` instance.
 *
 * It defaults to `'light'` so the first client render matches the server, where
 * `window`/`matchMedia` do not exist. We resolve the real value in `onMounted` to avoid a
 * hydration mismatch in anything bound to the color mode (for example the dark-mode toggle).
 *
 * It lives at module scope (like `colorMode`) so all instances agree on a single value instead
 * of each holding its own copy that resolves at a different mount time.
 */
const systemPreference = ref<DarkLightMode>('light')

const colorModeSchema = union([literal('system'), literal('dark'), literal('light')])

/** Possible color modes */
export type ColorMode = 'light' | 'dark' | 'system'

export type { DarkLightMode }

/**
 * A composable hook that provides color mode (dark/light) functionality.
 *
 * On a normal page it also puts the mode class on the body. Inside a shadow root it leaves the
 * host page's body alone, and whoever renders into the shadow root puts the class on an element
 * in there.
 */
export function useColorMode(
  opts: {
    /** The initial color mode to use */
    initialColorMode?: ColorMode
    /** Override the color mode */
    overrideColorMode?: ColorMode
    /** Follow a host's current color mode while it supplies one. */
    hostColorMode?: MaybeRefOrGetter<DarkLightMode | undefined>
  } = {},
) {
  const { initialColorMode = 'system', overrideColorMode, hostColorMode } = opts
  const hostMode = computed(() => toValue(hostColorMode))
  const documentRoot = useDocumentRoot()

  /** Toggles the color mode between light and dark. */
  function toggleColorMode() {
    // Update state
    colorMode.value = darkLightMode.value === 'dark' ? 'light' : 'dark'

    // Store in local storage
    if (typeof window === 'undefined') {
      return
    }
    window?.localStorage?.setItem('colorMode', colorMode.value)
  }

  /** Sets the color mode to the specified value. */
  function setColorMode(value: ColorMode) {
    colorMode.value = value
    if (typeof window === 'undefined') {
      return
    }
    window?.localStorage?.setItem('colorMode', colorMode.value)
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
    if (typeof document === 'undefined' || typeof window === 'undefined' || isShadowRoot(documentRoot)) {
      return
    }

    applyColorMode(appliedColorMode.value)
  }

  // Preserve the saved preference underneath the reactive host mode.
  // Without `window` (SSR/SSG), there is no storage — treat preference as `system` so we do not
  // fall through to `initialColorMode` and diverge from client hydration (see useColorMode tests).
  const storedValue = typeof window === 'undefined' ? 'system' : window?.localStorage?.getItem('colorMode')
  const savedColorMode = validate(colorModeSchema, storedValue) ? (storedValue as ColorMode) : null

  colorMode.value = overrideColorMode ?? savedColorMode ?? initialColorMode

  // Watch for color mode or system preference changes and update the body class. Watching
  // `systemPreference` means resolving it in `onMounted` (or an OS theme change) re-applies the class.
  watch([colorMode, systemPreference, hostMode], applyBodyColorMode, { immediate: true })

  const handleChange = () => {
    systemPreference.value = getSystemModePreference()
  }

  const mediaQuery = ref<MediaQueryList | null>(null)
  // Listen to system preference changes
  onMounted(() => {
    // Now that we are on the client, resolve the real system preference so the
    // color mode updates after hydration instead of mismatching the server.
    systemPreference.value = getSystemModePreference()

    if (typeof window !== 'undefined' && typeof window?.matchMedia === 'function') {
      mediaQuery.value = window.matchMedia('(prefers-color-scheme: dark)')
      mediaQuery.value?.addEventListener('change', handleChange)
    }
  })

  onUnmounted(() => {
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
    /** Toggles the color mode between light and dark. */
    toggleColorMode,
    /** Sets the color mode to the specified value. */
    setColorMode,
    /** Gets the system mode preference. */
    getSystemModePreference,
  }
}
