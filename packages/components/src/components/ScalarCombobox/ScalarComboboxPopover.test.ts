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

import ScalarComboboxPopover from './ScalarComboboxPopover.vue'

describe('ScalarComboboxPopover', () => {
  it.each(escapeCases)('handles Escape from $from in a $root', async ({ root, from }) => {
    await assertEscape(ScalarComboboxPopover, root, from)
  })

  it.each(popoverRoots)('opens and closes on click in a %s', async (root) => {
    await assertClick(ScalarComboboxPopover, root)
  })

  it.each([1, 2])('calls %i keydown listener(s) passed by the consumer', async (count) => {
    await assertConsumerListeners(ScalarComboboxPopover, count)
  })

  it('opens on ArrowDown', async () => {
    const { trigger } = mountPopover(ScalarComboboxPopover, 'document')
    trigger.focus()
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', cancelable: true }))
    await nextTick()

    expect(trigger.getAttribute('aria-expanded')).toBe('true')
  })
})
