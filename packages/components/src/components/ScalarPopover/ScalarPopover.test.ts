import {
  assertClick,
  assertConsumerListeners,
  assertEscape,
  escapeCases,
  mountPopover,
  popoverRoots,
} from '@test/popover-fixture'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import ScalarPopover from './ScalarPopover.vue'

describe('ScalarPopover', () => {
  it.each(escapeCases)('handles Escape from $from in a $root', async ({ root, from }) => {
    await assertEscape(ScalarPopover, root, from)
  })

  it.each(popoverRoots)('opens and closes on click in a %s', async (root) => {
    await assertClick(ScalarPopover, root)
  })

  it.each([1, 2])('calls %i keydown listener(s) passed by the consumer', async (count) => {
    await assertConsumerListeners(ScalarPopover, count)
  })

  it.each(popoverRoots)('focuses only the first tabbable control in a %s', async (root) => {
    const { click, container, documentRoot, field } = mountPopover(
      ScalarPopover,
      root,
      { focus: true },
      '<div><input aria-label="Other" /><input aria-label="Field" tabindex="1" /><input /></div>',
    )
    const focused: EventTarget[] = []
    container.addEventListener('focusin', ({ target }) => {
      if (target instanceof HTMLInputElement) {
        focused.push(target)
      }
    })

    await click()

    expect(documentRoot.activeElement).toBe(field())
    expect(focused).toStrictEqual([field()])
  })

  it.each([{ unmount: false }, { static: true }])(
    'focuses a persistent panel on each opening with %j',
    async (attrs) => {
      const { click, documentRoot, field, pressEscape, trigger } = mountPopover(
        ScalarPopover,
        'shadow root',
        { focus: true, ...attrs },
        '<div><input aria-label="Field" /><input aria-label="Other" /></div>',
      )
      trigger.focus()
      await nextTick()

      const input = field()
      expect(input).toBeInstanceOf(HTMLInputElement)
      expect(documentRoot.activeElement).toBe(trigger)

      await click()
      expect(documentRoot.activeElement).toBe(input)

      if (input) {
        await pressEscape(input)
      }
      expect(trigger.getAttribute('aria-expanded')).toBe('false')
      expect(field()).toBe(input)

      await click()
      expect(documentRoot.activeElement).toBe(input)
    },
  )

  it.each(popoverRoots)('closes on focusout and keeps focus on its destination in a %s', async (root) => {
    const { click, container, documentRoot, trigger } = mountPopover(ScalarPopover, root, { focus: true })
    const outside = document.createElement('input')
    container.append(outside)

    await click()
    expect(trigger.getAttribute('aria-expanded')).toBe('true')

    outside.focus()
    // Let the focusout listener restore focus, then let Vue render the closed panel.
    await nextTick()
    await nextTick()

    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(documentRoot.activeElement).toBe(outside)
  })
})
