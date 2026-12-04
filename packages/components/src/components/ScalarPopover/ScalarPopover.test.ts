import { DOCUMENT_ROOT_SYMBOL } from '@scalar/use-hooks/useDocumentRoot'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type Component, nextTick } from 'vue'

import ScalarComboboxPopover from '../ScalarCombobox/ScalarComboboxPopover.vue'
import ScalarPopover from './ScalarPopover.vue'

enableAutoUnmount(afterEach)

/** Mounts a popover in the document or a shadow root, inside an element that listens for Escape like a dialog does */
const mountPopover = (
  popover: Component,
  root: 'document' | 'shadow root',
  attrs: Record<string, unknown> = {},
  panel = '<input class="field" />',
) => {
  const host = document.createElement('div')
  document.body.append(host)
  const shadowRoot = root === 'shadow root' ? host.attachShadow({ mode: 'open' }) : undefined
  const documentRoot = shadowRoot ?? document
  const container = document.createElement('div')
  ;(shadowRoot ?? host).append(container)

  /** Stands in for a dialog, which closes on any Escape nothing inside it handled */
  const onOuterEscape = vi.fn()
  container.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.defaultPrevented) {
      onOuterEscape()
    }
  })

  mount(popover, {
    attachTo: container,
    attrs,
    slots: {
      default: '<button class="trigger" type="button">Open</button>',
      popover: panel,
    },
    global: { provide: { [DOCUMENT_ROOT_SYMBOL as symbol]: documentRoot } },
  })

  const get = (name: 'trigger' | 'field') => documentRoot.querySelector<HTMLElement>(`.${name}`)
  const press = async (element: HTMLElement | null, init: KeyboardEventInit) => {
    element?.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, composed: true, ...init }))
    await nextTick()
    await nextTick()
  }
  const open = async () => {
    get('trigger')?.focus()
    get('trigger')?.click()
    await nextTick()
    await nextTick()
    expect(get('field')).not.toBeNull()
  }

  return { documentRoot, get, onOuterEscape, open, press }
}

describe('ScalarPopover', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
  })

  // Both components wrap the same Headless UI popover, so ScalarComboboxPopover is covered here too
  describe.each([
    ['ScalarPopover', ScalarPopover],
    ['ScalarComboboxPopover', ScalarComboboxPopover],
  ] as [string, Component][])('%s', (_, popover) => {
    describe.each(['document', 'shadow root'] as const)('in a %s', (root) => {
      it('closes only the popover on Escape from inside the panel', async () => {
        const { documentRoot, get, onOuterEscape, open, press } = mountPopover(popover, root)
        await open()
        get('field')?.focus()

        await press(get('field'), { key: 'Escape' })

        expect(get('field')).toBeNull()
        expect(documentRoot.activeElement).toBe(get('trigger'))
        expect(onOuterEscape).not.toHaveBeenCalled()
      })

      it('closes only the popover on Escape from the button', async () => {
        const { documentRoot, get, onOuterEscape, open, press } = mountPopover(popover, root)
        await open()
        get('trigger')?.focus()

        await press(get('trigger'), { key: 'Escape' })

        expect(get('field')).toBeNull()
        expect(documentRoot.activeElement).toBe(get('trigger'))
        expect(onOuterEscape).not.toHaveBeenCalled()
      })

      it('leaves Escape alone while the popover is closed', async () => {
        const { get, onOuterEscape, press } = mountPopover(popover, root)
        get('trigger')?.focus()

        await press(get('trigger'), { key: 'Escape' })

        expect(onOuterEscape).toHaveBeenCalledOnce()
      })
    })

    it.each(['document', 'shadow root'] as const)('opens and closes on click in a %s', async (root) => {
      const outside = document.createElement('input')
      document.body.append(outside)
      const { get } = mountPopover(popover, root)
      outside.focus()

      get('trigger')?.click()
      await nextTick()
      await nextTick()
      expect(get('field')).not.toBeNull()

      get('field')?.focus()
      get('trigger')?.click()
      await nextTick()
      await nextTick()
      expect(get('field')).toBeNull()
    })

    it.each([1, 2])('still calls %i keydown listener(s) passed by the consumer', async (count) => {
      const listeners = Array.from({ length: count }, () => vi.fn())
      const onKeydown = count === 1 ? listeners[0] : listeners
      const { get, open, press } = mountPopover(popover, 'shadow root', { onKeydown })
      await open()
      get('field')?.focus()

      await press(get('field'), { key: 'Escape' })

      listeners.forEach((listener) => expect(listener).toHaveBeenCalledOnce())
      expect(get('field')).toBeNull()
    })
  })

  it.each(['document', 'shadow root'] as const)('focuses the first element of the panel in a %s', async (root) => {
    const { documentRoot, get, open } = mountPopover(
      ScalarPopover,
      root,
      { focus: true },
      '<div><input class="field" /><input /><input /></div>',
    )

    await open()

    expect(documentRoot.activeElement).toBe(get('field'))
  })
})
