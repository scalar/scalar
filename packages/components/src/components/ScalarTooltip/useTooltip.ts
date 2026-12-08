import { autoUpdate, flip, shift, useFloating } from '@floating-ui/vue'
import { isShadowRoot } from '@scalar/helpers/dom/is-shadow-root'
import { computed, hasInjectionContext, onScopeDispose, ref, unref, watch } from 'vue'

import { useTeleport } from '../ScalarTeleport'
import { DEFAULT_DELAY, DEFAULT_OFFSET, ELEMENT_CLASS, ELEMENT_ID } from './constants'
import type { Timer, TooltipConfiguration } from './types'

/** A tooltip's configuration, with the teleport target of the component it belongs to */
type ActiveTooltip = {
  /** Keep the original options so reactive properties continue to update */
  options: TooltipConfiguration
  /** Target for the nearest teleport root, or `body` if there is none */
  teleportTarget: string
}

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

/**
 * The delay timer for the tooltip
 *
 * If there's not a timer running it should be undefined
 */
let timer: Timer | undefined

/**
 * A reference to the tooltip element
 *
 * If the hook hasn't been initialized it should be undefined
 */
const el = ref<HTMLElement>()

/**
 * The configuration for the active tooltip
 *
 * If no tooltip is active it should be undefined
 */
const config = ref<ActiveTooltip>()

// ---------------------------------------------------------------------------
// Core watcher and floating UI setup
// ---------------------------------------------------------------------------

// Set up floating UI
const { floatingStyles, placement, update } = useFloating(
  computed(() => unref(config.value?.options.targetRef)),
  el,
  {
    placement: computed(() => unref(config.value?.options.placement)),
    whileElementsMounted: autoUpdate,
    middleware: computed(() => [flip(), shift()]),
  },
)

// Expose the resolved placement side (post-flip) so the CSS can apply the offset
// gap only on the side facing the target. We key off the side (the part before
// the '-') because that is where the tooltip sits relative to the target. The
// initial side is set synchronously when the tooltip is shown (see the config
// watcher below); this watcher keeps it in sync once Floating UI flips it.
watch(placement, (value) => {
  if (!el.value || !value) {
    return
  }
  el.value.dataset.side = value.split('-')[0]
})

// Update the tooltip element's positioning when Floating UI updates the styles
watch(floatingStyles, () => {
  if (!el.value) {
    return
  }

  el.value.style.position = floatingStyles.value.position
  el.value.style.top = floatingStyles.value.top
  el.value.style.left = floatingStyles.value.left
  el.value.style.transform = floatingStyles.value.transform ?? ''
  el.value.style.willChange = floatingStyles.value.willChange ?? ''
})

// Show or hide the tooltip when the config changes
watch(
  config,
  (activeTooltip) => {
    if (!el.value) {
      return
    }

    if (activeTooltip) {
      const { options, teleportTarget } = activeTooltip

      // Keep the element in the right host if the target moved into or out of a modal
      // dialog or shadow root while the tooltip was already showing. Opening a tooltip is handled in
      // `showTooltip` before the config is assigned, so this only fires when `targetRef`
      // changes underneath an open tooltip, and it has to ask Floating UI for a fresh
      // position because a reparent is neither a scroll nor a resize.
      if (moveTooltipToHost(unref(options.targetRef), teleportTarget)) {
        update()
      }

      const contentTarget = unref(options.contentTarget) ?? 'textContent'

      // Update the tooltip content
      el.value[contentTarget] = unref(options.content) ?? ''

      // Show the tooltip
      const offset = unref(options.offset) ?? DEFAULT_OFFSET
      el.value.style.setProperty('--scalar-tooltip-offset', `${offset}px`)

      // Set the side the tooltip sits on so the offset gap is only applied to
      // the target-facing side. Floating UI defaults to 'bottom' when no
      // placement is provided; the placement watcher above refines this after
      // any flip.
      el.value.dataset.side = (unref(options.placement) ?? 'bottom').split('-')[0]

      el.value.style.setProperty('display', 'block')
    } else {
      // Clear the tooltip content
      el.value.innerHTML = ''

      // Hide the tooltip
      el.value.style.removeProperty('--scalar-tooltip-offset')
      el.value.style.setProperty('display', 'none')

      // Park the element back on the body. Left inside a dialog or a shadow root it would be
      // removed from the document when that unmounts, taking the shared tooltip with it.
      moveTooltipToHost()
    }
  },
  { deep: true },
)

// ---------------------------------------------------------------------------
// Lifecycle Functions
// ---------------------------------------------------------------------------

/**
 * Initialize the tooltip element
 *
 * If the tooltip is already initialized it will be ignored
 */
function initializeTooltipElement(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    // Skip tooltip initialization during SSR
    return
  }

  if (el.value) {
    // Tooltip already initialized
    return
  }

  // See if the tooltip element already exists
  // (Sometimes this happens with HMR)
  const existingTooltipElement = document.getElementById(ELEMENT_ID)

  if (existingTooltipElement) {
    el.value = existingTooltipElement
  } else {
    // Create the tooltip element
    el.value = document.createElement('div')
    el.value.role = 'tooltip'
    el.value.id = ELEMENT_ID
    el.value.classList.add(ELEMENT_CLASS)
    el.value.classList.add('scalar-app')
    el.value.style.setProperty('display', 'none')
    el.value.addEventListener('mouseleave', hideTooltip)
    document.body.appendChild(el.value)
  }
}

/**
 * Cleanup and reset the tooltip element
 */
export function cleanupTooltipElement() {
  clearTimer()
  clearTooltip()
  el.value?.remove()
  el.value = undefined
}

// ---------------------------------------------------------------------------
// Helper Functions
// ---------------------------------------------------------------------------

/**
 * Hide the tooltip
 *
 * If the mouse is moving between the tooltip and the target we don't hide the tooltip
 */
function hideTooltip(_e: Event) {
  if (!isMovingOffElements(_e)) {
    // Don't hide the tooltip if the mouse is moving between the tooltip and the target
    return
  }

  // Clear any existing timer
  clearTimer()

  // Hide the tooltip
  clearTooltip()
}

/** Clear the active tooltip and stop listening for the escape key */
function clearTooltip(): void {
  document.removeEventListener('keydown', handleEscape, { capture: true })
  config.value = undefined
}

/**
 * Handle the escape key
 *
 * If the escape key is pressed while the tooltip is showing we need to hide it, and only it.
 * Preventing the default stops the browser from also turning the key into a `cancel` request
 * for a surrounding modal `<dialog>`, which stopping propagation alone does not do. The listener
 * is only attached while a tooltip is showing, so any other Escape is left alone for whatever else
 * wants it.
 *
 * @see https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/tooltip_role#keyboard_interactions
 */
function handleEscape(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    e.preventDefault()
    e.stopPropagation()
    hideTooltip(e)
  }
}

/**
 * Find the modal dialog containing an element, if there is one
 *
 * Only a dialog opened with `showModal()` is promoted to the browser's top layer, and
 * `:modal` matches exactly those. The `open` property is not a substitute: it is also
 * true for `dialog.show()`, which leaves the dialog in the normal flow where the
 * tooltip already paints correctly.
 */
function getModalDialog(target: Element | undefined | null): HTMLDialogElement | undefined {
  const dialog = target?.closest('dialog')

  if (!dialog) {
    return undefined
  }

  try {
    return dialog.matches(':modal') ? dialog : undefined
  } catch {
    // `:modal` reached Safari a couple of releases after `showModal()` did, and an
    // unknown pseudo-class throws. Treating it as "not modal" degrades to the old
    // behaviour for that one case instead of breaking every tooltip on the page.
    return undefined
  }
}

/**
 * Find the teleport root for an element inside a shadow root, if there is one
 *
 * The target is looked up in the element's own shadow root, because the host page can have
 * an element with the same id. On a normal page the tooltip does not use the teleport root.
 */
function getShadowTeleportRoot(target: Element | undefined | null, selector: string): Element | null {
  const root = target?.getRootNode()

  if (!isShadowRoot(root) || selector === 'body') {
    return null
  }

  // ScalarTeleportRoot provides a literal id prefixed with #. It can contain CSS syntax.
  return selector.startsWith('#') ? root.getElementById(selector.slice(1)) : root.querySelector(selector)
}

/**
 * Move the tooltip element into the host it needs to be in for its target
 *
 * Top layer content paints above the rest of the document whatever `z-index` anything
 * else carries, so the only way to sit above a modal dialog is to live inside it.
 * The styles of a shadow root only reach what is inside it, so there the tooltip goes into
 * the teleport root. Everywhere else the tooltip belongs on the body.
 *
 * This doubles as a repair step: appending an element that is no longer in the document
 * puts it back, which covers a dialog being unmounted while the tooltip sat inside it.
 *
 * Returns whether the element actually moved.
 */
function moveTooltipToHost(target?: Element | null, teleportTarget = 'body'): boolean {
  if (!el.value) {
    return false
  }

  const host = getModalDialog(target) ?? getShadowTeleportRoot(target, teleportTarget) ?? document.body

  if (el.value.parentElement === host) {
    return false
  }

  host.appendChild(el.value)

  return true
}

/** Clears the current timer */
function clearTimer() {
  if (timer) {
    clearTimeout(timer)
    timer = undefined
  }
}

/** Get all the parents of an element */
function getAllParents(el: Element): Element[] {
  const parents: Element[] = []
  let parent = el.parentElement
  while (parent) {
    parents.push(parent)
    parent = parent.parentElement
  }
  return parents
}

/**
 * Check if the mouse moved off the target and the tooltip altogether
 *
 * Moving between the two keeps the tooltip open. Landing on a child of the target (an icon
 * inside a button, say) counts as landing on the target: the pointer never left it.
 */
function isMovingOffElements(e: Event): boolean {
  const target = unref(config.value?.options.targetRef)
  if (e instanceof MouseEvent && e.relatedTarget instanceof Element && target) {
    const relatedTargetParents = getAllParents(e.relatedTarget)
    return (
      e.relatedTarget.id !== ELEMENT_ID &&
      !relatedTargetParents.some((parent) => parent.id === ELEMENT_ID) &&
      !target.contains(e.relatedTarget)
    )
  }
  return true
}

// ---------------------------------------------------------------------------
// Tooltip Hook
// ---------------------------------------------------------------------------

/**
 * Create a tooltip
 *
 * If there isn't a tooltip element it will be created
 * Returns a function that opens the tooltip from a trigger action.
 */
export function useTooltip(opts: TooltipConfiguration): () => void {
  initializeTooltipElement()

  const tooltip: ActiveTooltip = {
    options: opts,
    teleportTarget: hasInjectionContext() ? useTeleport() : 'body',
  }

  /** The last delay timer this tooltip started, which may no longer be the running one */
  let ownTimer: Timer | undefined

  /**
   * Show the tooltip after the delay if configured
   */
  function showTooltipAfterDelay() {
    const delay = unref(opts.delay) ?? DEFAULT_DELAY
    clearTimer()

    // Show the tooltip after the delay
    if (delay > 0) {
      ownTimer = setTimeout(showTooltip, delay)
      timer = ownTimer
    } else {
      showTooltip()
    }
  }

  /**
   * Show the tooltip
   */
  function showTooltip() {
    clearTimer()

    // Handle the escape key until the tooltip is hidden
    document.addEventListener('keydown', handleEscape, { capture: true })

    // Move the element before the config is assigned, not after. Floating UI watches the
    // target with `flush: 'sync'`, so it measures the position the instant the config
    // lands, and that measurement has to happen with the tooltip already in its final
    // parent or the first frame is positioned against the wrong offset parent.
    moveTooltipToHost(unref(opts.targetRef), tooltip.teleportTarget)

    // Show the tooltip
    config.value = tooltip
  }

  watch(
    () => unref(opts.targetRef),
    (newRef, oldRef) => {
      if (oldRef) {
        oldRef.removeEventListener('mouseenter', showTooltipAfterDelay)
        oldRef.removeEventListener('mouseleave', hideTooltip)
        oldRef.removeEventListener('focus', showTooltip)
        oldRef.removeEventListener('blur', hideTooltip)

        if (opts.describeTarget !== false) {
          oldRef.removeAttribute('aria-describedby')
        }
      }
      if (newRef) {
        newRef.addEventListener('mouseenter', showTooltipAfterDelay)
        newRef.addEventListener('mouseleave', hideTooltip)
        newRef.addEventListener('focus', showTooltip)
        newRef.addEventListener('blur', hideTooltip)

        if (opts.describeTarget !== false) {
          newRef.setAttribute('aria-describedby', ELEMENT_ID)
        }
      }
    },
    { immediate: true },
  )

  // Cleanup the tooltip when the component is unmounted
  onScopeDispose(() => {
    // Leave the timer alone if it is another tooltip's delay
    if (timer === ownTimer) {
      clearTimer()
    }

    const target = unref(opts.targetRef)
    if (target) {
      target.removeEventListener('mouseenter', showTooltipAfterDelay)
      target.removeEventListener('mouseleave', hideTooltip)
      target.removeEventListener('focus', showTooltip)
      target.removeEventListener('blur', hideTooltip)
      if (opts.describeTarget !== false) {
        target.removeAttribute('aria-describedby')
      }
    }

    // If the tooltip is showing on this target hide it
    if (config.value && unref(config.value.options.targetRef) === unref(opts.targetRef)) {
      clearTooltip()
    }
  })
  return showTooltip
}
