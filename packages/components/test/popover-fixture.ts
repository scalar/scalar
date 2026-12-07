import { DOCUMENT_ROOT_SYMBOL } from '@scalar/use-hooks/useDocumentRoot'
import { mount } from '@vue/test-utils'
import { expect, onTestFinished, vi } from 'vitest'
import { type Component, nextTick } from 'vue'

export const popoverRoots = ['document', 'shadow root'] as const

type PopoverRoot = (typeof popoverRoots)[number]

type PopoverFixture = {
  container: HTMLElement
  documentRoot: Document | ShadowRoot
  trigger: HTMLButtonElement
  field: () => HTMLInputElement | null
  outerEscapes: KeyboardEvent[]
  click: () => Promise<void>
  pressEscape: (element: HTMLElement) => Promise<void>
}

/** Mounts a popover with a focusable panel and records Escape events reaching its container. */
export const mountPopover = (
  component: Component,
  root: PopoverRoot,
  attrs: Record<string, unknown> = {},
  panel = '<input aria-label="Field" />',
): PopoverFixture => {
  const host = document.createElement('div')
  document.body.append(host)
  const shadowRoot = root === 'shadow root' ? host.attachShadow({ mode: 'open' }) : undefined
  const documentRoot = shadowRoot ?? document
  const parent = shadowRoot ?? host
  const container = document.createElement('div')
  parent.append(container)

  const outerEscapes: KeyboardEvent[] = []
  container.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !event.defaultPrevented) {
      outerEscapes.push(event)
    }
  })

  const wrapper = mount(component, {
    attachTo: container,
    attrs,
    slots: {
      default: '<button type="button">Open</button>',
      popover: panel,
    },
    global: { provide: { [DOCUMENT_ROOT_SYMBOL as symbol]: documentRoot } },
  })
  onTestFinished(() => {
    wrapper.unmount()
    host.remove()
  })

  const trigger = wrapper.get('button').element
  const field = (): HTMLInputElement | null => container.querySelector('input[aria-label="Field"]')
  const click = async (): Promise<void> => {
    trigger.click()
    await nextTick()
  }
  const pressEscape = async (element: HTMLElement): Promise<void> => {
    element.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true, composed: true }),
    )
    await nextTick()
  }

  return { container, documentRoot, trigger, field, outerEscapes, click, pressEscape }
}

export const escapeCases = popoverRoots.flatMap((root) =>
  (['the panel', 'the button', 'the closed button'] as const).map((from) => ({ root, from })),
)

/** Checks dismissal and focus restoration for both components that wrap Headless UI's popover. */
export const assertEscape = async (
  component: Component,
  root: PopoverRoot,
  from: (typeof escapeCases)[number]['from'],
): Promise<void> => {
  const { click, documentRoot, field, outerEscapes, pressEscape, trigger } = mountPopover(component, root)
  const initiallyClosed = from === 'the closed button'
  if (!initiallyClosed) {
    await click()
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
  }
  const target = from === 'the panel' ? field() : trigger
  expect(target).toBeInstanceOf(HTMLElement)
  if (target) {
    target.focus()
    await pressEscape(target)
  }

  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  expect(documentRoot.activeElement).toBe(trigger)
  expect(outerEscapes).toHaveLength(initiallyClosed ? 1 : 0)
}

/** Checks that the first click opens the panel with focus initially outside its root. */
export const assertClick = async (component: Component, root: PopoverRoot): Promise<void> => {
  const outside = document.createElement('input')
  document.body.append(outside)
  onTestFinished(() => outside.remove())

  const { click, field, trigger } = mountPopover(component, root)
  outside.focus()

  await click()
  expect(trigger.getAttribute('aria-expanded')).toBe('true')

  field()?.focus()
  await click()
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
}

/** Checks preservation of both scalar and merged consumer listeners. */
export const assertConsumerListeners = async (component: Component, count: number): Promise<void> => {
  const listeners = Array.from({ length: count }, () => vi.fn())
  const onKeydown = count === 1 ? listeners[0] : listeners
  const { click, field, pressEscape, trigger } = mountPopover(component, 'shadow root', { onKeydown })
  await click()
  const input = field()
  expect(input).toBeInstanceOf(HTMLInputElement)
  if (input) {
    input.focus()
    await pressEscape(input)
  }

  listeners.forEach((listener) => expect(listener).toHaveBeenCalledOnce())
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
}
