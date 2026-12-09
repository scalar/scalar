import { sleep } from '@scalar/helpers/testing/sleep'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'

import ScalarDropdown from './ScalarDropdown.vue'
import ScalarDropdownButton from './ScalarDropdownButton.vue'
import ScalarDropdownDivider from './ScalarDropdownDivider.vue'
import ScalarDropdownItem from './ScalarDropdownItem.vue'

enableAutoUnmount(afterEach)

describe('ScalarDropdown', () => {
  describe('ARIA attributes', () => {
    it('sets correct ARIA attributes on button when closed', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#trigger')
      expect(trigger.attributes('aria-haspopup')).toBe('menu')
      expect(trigger.attributes('aria-expanded')).toBe('false')
      expect(trigger.attributes('aria-controls')).toBeUndefined()
    })

    it('updates ARIA attributes on button when opened', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#trigger')
      await trigger.trigger('click')

      expect(trigger.attributes('aria-expanded')).toBe('true')
      expect(trigger.attributes('aria-controls')).toBeTruthy()
    })

    it('sets correct ARIA attributes on menu', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
          items: () => [
            h(ScalarDropdownItem, { id: 'item-1' }, { default: () => 'Item 1' }),
            h(ScalarDropdownItem, { id: 'item-2' }, { default: () => 'Item 2' }),
          ],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#trigger')
      await trigger.trigger('click')

      const menu = wrapper.get('[role="menu"]')
      expect(menu.attributes('role')).toBe('menu')
      expect(menu.attributes('tabindex')).toBe('-1')
      expect(menu.attributes('aria-labelledby')).toBe('trigger')
    })

    it('sets aria-activedescendant on menu when item is active', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
          items: () => [
            h(ScalarDropdownItem, { id: 'item-1' }, { default: () => 'Item 1' }),
            h(ScalarDropdownItem, { id: 'item-2' }, { default: () => 'Item 2' }),
          ],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#trigger')
      await trigger.trigger('keydown', { key: 'ArrowDown' })

      const menu = wrapper.get('[role="menu"]')
      const activeId = menu.attributes('aria-activedescendant')
      expect(activeId).toBeTruthy()
      expect(activeId).toBe('item-1')
    })

    it('renders items with correct menuitem role', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button>Open</button>',
          items: () => [
            h(ScalarDropdownItem, null, { default: () => 'Item 1' }),
            h(ScalarDropdownItem, null, { default: () => 'Item 2' }),
          ],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button')
      await trigger.trigger('click')

      const items = wrapper.findAll('[role="menuitem"]')
      expect(items).toHaveLength(2)
    })

    it('sets aria-disabled on disabled items', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button>Open</button>',
          items: () => [
            h(ScalarDropdownItem, { disabled: true }, { default: () => 'Disabled' }),
            h(ScalarDropdownItem, null, { default: () => 'Enabled' }),
          ],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button')
      await trigger.trigger('click')

      const items = wrapper.findAll('[role="menuitem"]')
      const disabled = items.find((el) => el.text() === 'Disabled')
      expect(disabled?.attributes('aria-disabled')).toBe('true')
    })
  })

  describe('Keyboard interactions - Button', () => {
    it('opens menu and activates first item on Down Arrow', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
          items: () => [
            h(ScalarDropdownItem, { id: 'item-1' }, { default: () => 'Item 1' }),
            h(ScalarDropdownItem, { id: 'item-2' }, { default: () => 'Item 2' }),
          ],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#trigger')
      await trigger.trigger('keydown', { key: 'ArrowDown' })

      expect(wrapper.find('[role="menu"]').exists()).toBe(true)
      const menu = wrapper.get('[role="menu"]')
      expect(menu.attributes('aria-activedescendant')).toBe('item-1')
    })

    it('opens menu and activates last item on Up Arrow', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
          items: () => [
            h(ScalarDropdownItem, { id: 'item-1' }, { default: () => 'Item 1' }),
            h(ScalarDropdownItem, { id: 'item-2' }, { default: () => 'Item 2' }),
            h(ScalarDropdownItem, { id: 'item-3' }, { default: () => 'Item 3' }),
          ],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#trigger')
      await trigger.trigger('keydown', { key: 'ArrowUp' })

      expect(wrapper.find('[role="menu"]').exists()).toBe(true)
      const menu = wrapper.get('[role="menu"]')
      expect(menu.attributes('aria-activedescendant')).toBe('item-3')
    })

    it('opens menu and activates first item on Space', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
          items: () => [
            h(ScalarDropdownItem, { id: 'item-1' }, { default: () => 'Item 1' }),
            h(ScalarDropdownItem, { id: 'item-2' }, { default: () => 'Item 2' }),
          ],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#trigger')
      // Browser sends ' ' (space character) for Space key, not 'Space'
      await trigger.trigger('keydown', { key: ' ' })

      expect(wrapper.find('[role="menu"]').exists()).toBe(true)
      const menu = wrapper.get('[role="menu"]')
      expect(menu.attributes('aria-activedescendant')).toBe('item-1')
    })

    it('opens menu and activates first item on Enter', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
          items: () => [
            h(ScalarDropdownItem, { id: 'item-1' }, { default: () => 'Item 1' }),
            h(ScalarDropdownItem, { id: 'item-2' }, { default: () => 'Item 2' }),
          ],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#trigger')
      await trigger.trigger('keydown', { key: 'Enter' })

      expect(wrapper.find('[role="menu"]').exists()).toBe(true)
      const menu = wrapper.get('[role="menu"]')
      expect(menu.attributes('aria-activedescendant')).toBe('item-1')
    })

    it('focuses menu container when opened via keyboard', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
          items: () => [h(ScalarDropdownItem, null, { default: () => 'Item 1' })],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#trigger')
      // Spy on HTMLElement.prototype.focus to catch any focus calls
      const focusSpy = vi.spyOn(HTMLElement.prototype, 'focus')

      await trigger.trigger('keydown', { key: 'ArrowDown' })

      // Menu should be focused (for aria-activedescendant pattern)
      expect(focusSpy).toHaveBeenCalled()
      focusSpy.mockRestore()
    })
  })

  describe('Keyboard interactions - Menu', () => {
    it('activates item and closes menu on Enter', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="enter-trigger">Open</button>',
          items: () => [
            h(ScalarDropdownItem, { id: 'enter-item-1' }, { default: () => 'Item 1' }),
            h(ScalarDropdownItem, { id: 'enter-item-2' }, { default: () => 'Item 2' }),
          ],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#enter-trigger')
      // Open via click
      await trigger.trigger('click')
      await nextTick()

      // Navigate to first item via keyboard
      const menu = wrapper.get('[role="menu"]')
      await menu.trigger('keydown', { key: 'ArrowDown' })
      await nextTick()

      // Verify the first item is active
      expect(menu.attributes('aria-activedescendant')).toBe('enter-item-1')

      // Press Enter on the menu to activate the item via handleSelected()
      await menu.trigger('keydown', { key: 'Enter' })
      await nextTick()

      // Verify menu closed (handleSelected called handleClose)
      expect(wrapper.find('[role="menu"]').exists()).toBe(false)
    })

    it('activates item and closes menu on Space', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="space-trigger">Open</button>',
          items: () => [
            h(ScalarDropdownItem, { id: 'space-item-1' }, { default: () => 'Item 1' }),
            h(ScalarDropdownItem, { id: 'space-item-2' }, { default: () => 'Item 2' }),
          ],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#space-trigger')
      // Open via click
      await trigger.trigger('click')
      await nextTick()

      // Navigate to first item via keyboard
      const menu = wrapper.get('[role="menu"]')
      await menu.trigger('keydown', { key: 'ArrowDown' })
      await nextTick()

      // Verify the first item is active
      expect(menu.attributes('aria-activedescendant')).toBe('space-item-1')

      // Press Space on the menu to activate the item via handleSelected()
      await menu.trigger('keydown', { key: ' ' })
      await nextTick()

      // Verify menu closed (handleSelected called handleClose)
      expect(wrapper.find('[role="menu"]').exists()).toBe(false)
    })

    it('closes menu and returns focus to button on Escape', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
          items: () => [h(ScalarDropdownItem, null, { default: () => 'Item 1' })],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#trigger')
      await trigger.trigger('click')

      const menu = wrapper.get('[role="menu"]')
      const focusSpy = vi.spyOn(trigger.element as HTMLElement, 'focus')

      await menu.trigger('keydown', { key: 'Escape' })

      expect(wrapper.find('[role="menu"]').exists()).toBe(false)
      expect(focusSpy).toHaveBeenCalled()
      focusSpy.mockRestore()
    })

    it('closes menu on Tab', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
          items: () => [h(ScalarDropdownItem, null, { default: () => 'Item 1' })],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#trigger')
      await trigger.trigger('click')

      const menu = wrapper.get('[role="menu"]')
      await menu.trigger('keydown', { key: 'Tab' })

      expect(wrapper.find('[role="menu"]').exists()).toBe(false)
    })

    it('moves active descendant down on Down Arrow', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
          items: () => [
            h(ScalarDropdownItem, { id: 'item-1' }, { default: () => 'Item 1' }),
            h(ScalarDropdownItem, { id: 'item-2' }, { default: () => 'Item 2' }),
            h(ScalarDropdownItem, { id: 'item-3' }, { default: () => 'Item 3' }),
          ],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#trigger')
      // Open via keyboard to set initial active item
      await trigger.trigger('keydown', { key: 'ArrowDown' })

      let menu = wrapper.get('[role="menu"]')
      expect(menu.attributes('aria-activedescendant')).toBe('item-1')

      await menu.trigger('keydown', { key: 'ArrowDown' })

      menu = wrapper.get('[role="menu"]')
      expect(menu.attributes('aria-activedescendant')).toBe('item-2')

      await menu.trigger('keydown', { key: 'ArrowDown' })

      menu = wrapper.get('[role="menu"]')
      expect(menu.attributes('aria-activedescendant')).toBe('item-3')
    })

    it('moves active descendant up on Up Arrow', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
          items: () => [
            h(ScalarDropdownItem, { id: 'item-1' }, { default: () => 'Item 1' }),
            h(ScalarDropdownItem, { id: 'item-2' }, { default: () => 'Item 2' }),
            h(ScalarDropdownItem, { id: 'item-3' }, { default: () => 'Item 3' }),
          ],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#trigger')
      // Open and activate last item
      await trigger.trigger('keydown', { key: 'ArrowUp' })

      let menu = wrapper.get('[role="menu"]')
      expect(menu.attributes('aria-activedescendant')).toBe('item-3')

      await menu.trigger('keydown', { key: 'ArrowUp' })

      menu = wrapper.get('[role="menu"]')
      expect(menu.attributes('aria-activedescendant')).toBe('item-2')

      await menu.trigger('keydown', { key: 'ArrowUp' })

      menu = wrapper.get('[role="menu"]')
      expect(menu.attributes('aria-activedescendant')).toBe('item-1')
    })

    it('does not wrap when reaching boundaries', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
          items: () => [
            h(ScalarDropdownItem, { id: 'item-1' }, { default: () => 'Item 1' }),
            h(ScalarDropdownItem, { id: 'item-2' }, { default: () => 'Item 2' }),
          ],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#trigger')
      // Open via keyboard to set initial active item
      await trigger.trigger('keydown', { key: 'ArrowDown' })

      let menu = wrapper.get('[role="menu"]')
      expect(menu.attributes('aria-activedescendant')).toBe('item-1')

      // Move to last item
      await menu.trigger('keydown', { key: 'ArrowDown' })

      menu = wrapper.get('[role="menu"]')
      expect(menu.attributes('aria-activedescendant')).toBe('item-2')

      // Try to move down again - should stay on last item
      await menu.trigger('keydown', { key: 'ArrowDown' })

      menu = wrapper.get('[role="menu"]')
      expect(menu.attributes('aria-activedescendant')).toBe('item-2')
    })

    it('skips disabled items when navigating', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
          items: () => [
            h(ScalarDropdownItem, { id: 'item-1' }, { default: () => 'Item 1' }),
            h(ScalarDropdownItem, { id: 'item-2', disabled: true }, { default: () => 'Disabled' }),
            h(ScalarDropdownItem, { id: 'item-3' }, { default: () => 'Item 3' }),
          ],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#trigger')
      // Open via keyboard to set initial active item
      await trigger.trigger('keydown', { key: 'ArrowDown' })

      let menu = wrapper.get('[role="menu"]')
      expect(menu.attributes('aria-activedescendant')).toBe('item-1')

      // Move down - should skip disabled item and go to item-3
      await menu.trigger('keydown', { key: 'ArrowDown' })

      menu = wrapper.get('[role="menu"]')
      expect(menu.attributes('aria-activedescendant')).toBe('item-3')
    })

    it('does not activate disabled items', async () => {
      const onDisabled = vi.fn()
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
          items: () => [
            h(ScalarDropdownItem, { id: 'item-1' }, { default: () => 'Item 1' }),
            h(ScalarDropdownItem, { id: 'item-2', disabled: true, onClick: onDisabled }, { default: () => 'Disabled' }),
          ],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#trigger')
      await trigger.trigger('click')

      // Try to activate disabled item via keyboard (Enter)
      const menu = wrapper.get('[role="menu"]')
      // First activate the disabled item
      await menu.trigger('keydown', { key: 'ArrowDown' })

      // Now try to activate it
      await menu.trigger('keydown', { key: 'Enter' })

      // Disabled item should not be activated
      expect(onDisabled).not.toHaveBeenCalled()
    })
  })

  describe('Focus management', () => {
    /**
     * The menu is focused before Floating UI positions it, so it still sits at the top of its
     * containing block. Focusing it with scrolling allowed would jump the page there.
     */
    it.each([
      ['click', { type: 'click' }],
      ['keyboard', { type: 'keydown', options: { key: 'ArrowDown' } }],
    ] as const)('focuses the menu without scrolling the page when opened via %s', async (_, event) => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
          items: () => [h(ScalarDropdownItem, null, { default: () => 'Item 1' })],
        },
      })

      await nextTick()

      const focusSpy = vi.spyOn(HTMLElement.prototype, 'focus')

      await wrapper.get('button#trigger').trigger(event.type, 'options' in event ? event.options : undefined)
      await flushPromises()

      const menu = wrapper.get('[role="menu"]').element
      const menuFocusCalls = focusSpy.mock.contexts
        .map((context, index) => ({ context, args: focusSpy.mock.calls[index] }))
        .filter(({ context }) => context === menu)

      expect(menuFocusCalls).not.toHaveLength(0)
      for (const { args } of menuFocusCalls) expect(args).toEqual([{ preventScroll: true }])
      focusSpy.mockRestore()
    })

    it('returns focus to button when menu closes', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
          items: () => [h(ScalarDropdownItem, { id: 'item-1' }, { default: () => 'Item 1' })],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#trigger')
      const focusSpy = vi.spyOn(trigger.element as HTMLElement, 'focus')

      // Open via keyboard to set active item
      await trigger.trigger('keydown', { key: 'ArrowDown' })
      await nextTick()

      // Close via Escape to test focus return (more reliable than Enter in jsdom)
      const menu = wrapper.get('[role="menu"]')
      await menu.trigger('keydown', { key: 'Escape' })
      await flushPromises()

      expect(focusSpy).toHaveBeenCalled()
      focusSpy.mockRestore()
    })

    it('closes on a click outside and leaves the focus where that click put it', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
          items: () => [h(ScalarDropdownItem, null, { default: () => 'Item 1' })],
        },
      })

      await nextTick()

      const trigger = wrapper.get('button#trigger')
      await trigger.trigger('click')
      // VueUse ignores a click that arrives before a timer has run since the previous one
      await sleep(0)

      expect(wrapper.find('[role="menu"]').exists()).toBe(true)

      // A field further down the page. A real press focuses it before its click arrives.
      const field = document.createElement('input')
      document.body.append(field)
      const focusSpy = vi.spyOn(trigger.element as HTMLElement, 'focus')
      // Cleaned up even when an assertion fails, so the next test starts from an empty page
      onTestFinished(() => {
        focusSpy.mockRestore()
        field.remove()
      })

      field.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
      field.focus()
      field.click()
      await nextTick()

      expect(wrapper.find('[role="menu"]').exists()).toBe(false)
      expect(trigger.attributes('aria-expanded')).toBe('false')
      expect(document.activeElement).toBe(field)
      // Focusing the target would also scroll the page back to it
      expect(focusSpy).not.toHaveBeenCalled()
    })
  })

  describe('Exposed handlers', () => {
    const triggers: HTMLButtonElement[] = []

    /**
     * Mounts a dropdown for a target it does not own, the way a parent that only creates it on first
     * use does. The parent reaches it through a template ref, which only sees what it exposes.
     */
    const mountWithExternalTarget = async () => {
      const trigger = document.createElement('button')
      document.body.append(trigger)
      triggers.push(trigger)

      const dropdown = ref<InstanceType<typeof ScalarDropdown>>()
      const wrapper = mount(
        defineComponent({
          setup: () => () =>
            h(
              ScalarDropdown,
              { ref: dropdown, target: trigger },
              {
                items: () => [
                  h(ScalarDropdownItem, { id: 'item-1' }, { default: () => 'Item 1' }),
                  h(ScalarDropdownItem, { id: 'item-2' }, { default: () => 'Item 2' }),
                  h(ScalarDropdownItem, { id: 'item-3' }, { default: () => 'Item 3' }),
                ],
              },
            ),
        }),
        { attachTo: document.body },
      )
      await nextTick()

      return { wrapper, trigger, dropdown: dropdown.value }
    }

    afterEach(() => {
      triggers.splice(0).forEach((trigger) => trigger.remove())
    })

    it('opens the menu and moves the focus into it, as a click on the target does', async () => {
      const { wrapper, trigger, dropdown } = await mountWithExternalTarget()

      await dropdown?.handleTargetClick()

      const menu = wrapper.get('[role="menu"]').element
      expect(trigger.getAttribute('aria-expanded')).toBe('true')
      expect(document.activeElement).toBe(menu)
    })

    it.each([
      ['Enter', 'item-1'],
      [' ', 'item-1'],
      ['ArrowDown', 'item-1'],
      ['ArrowUp', 'item-3'],
    ])('opens the menu on %j with %s active, as a key pressed on the target does', async (key, activeId) => {
      const { wrapper, trigger, dropdown } = await mountWithExternalTarget()

      await dropdown?.handleTargetKeydown(new KeyboardEvent('keydown', { key, cancelable: true }))

      const menu = wrapper.get('[role="menu"]').element
      expect(trigger.getAttribute('aria-expanded')).toBe('true')
      expect(document.activeElement).toBe(menu)
      expect(menu.getAttribute('aria-activedescendant')).toBe(activeId)
    })

    it('leaves the menu closed for a key the target does not handle', async () => {
      const { wrapper, trigger, dropdown } = await mountWithExternalTarget()

      await dropdown?.handleTargetKeydown(new KeyboardEvent('keydown', { key: 'Tab', cancelable: true }))

      expect(wrapper.find('[role="menu"]').exists()).toBe(false)
      expect(trigger.getAttribute('aria-expanded')).toBe('false')
    })
  })

  describe('Rendering and basic behavior', () => {
    it('renders closed, toggles open/closed with aria-expanded and exposes a menu role', async () => {
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button>Open</button>',
        },
      })

      await nextTick()

      const trigger = wrapper.get('button[aria-haspopup="menu"]')

      // Closed by default
      expect(trigger.attributes('aria-expanded')).toBe('false')
      expect(wrapper.find('[role="menu"]').exists()).toBe(false)

      // Open
      await trigger.trigger('click')
      expect(trigger.attributes('aria-expanded')).toBe('true')
      expect(wrapper.find('[role="menu"]').exists()).toBe(true)

      // Close (toggle)
      await trigger.trigger('click')
      expect(trigger.attributes('aria-expanded')).toBe('false')
      expect(wrapper.find('[role="menu"]').exists()).toBe(false)
    })

    it('renders items with correct roles and respects disabled state aria', async () => {
      const onFirst = vi.fn()
      const wrapper = mount(ScalarDropdown, {
        attachTo: document.body,
        slots: {
          default: '<button id="trigger">Open</button>',
          items: () => [
            h(ScalarDropdownItem, { onClick: onFirst }, { default: () => 'First' }),
            h(ScalarDropdownItem, { disabled: true }, { default: () => 'Disabled' }),
            h(ScalarDropdownDivider),
            h(ScalarDropdownItem, null, { default: () => 'Third' }),
          ],
        },
        shallow: false,
      })

      await nextTick()

      const trigger = wrapper.get('button[aria-haspopup="menu"]')
      await trigger.trigger('click')

      const menu = wrapper.get('[role="menu"]')
      expect(menu.attributes('tabindex')).toBe('-1')

      const items = wrapper.findAll('[role="menuitem"]')
      expect(items.length).toBeGreaterThan(0)

      // Verify disabled item exposes aria-disabled
      const disabled = items.find((el) => el.text() === 'Disabled')
      expect(disabled).toBeTruthy()
      expect(disabled!.attributes('aria-disabled')).toBe('true')

      // Click enabled first item triggers the provided handler and closes menu
      await items[0]!.trigger('click')
      await nextTick()
      expect(onFirst).toHaveBeenCalledTimes(1)

      expect(wrapper.find('[role="menu"]').exists()).toBe(false)
    })
  })
})

describe('ScalarDropdownItem', () => {
  it('emits click when used inside ScalarDropdown', async () => {
    const onClick = vi.fn()
    const wrapper = mount(ScalarDropdown, {
      attachTo: document.body,
      slots: {
        default: '<button id="trigger">Open</button>',
        items: () => [h(ScalarDropdownItem, { onClick }, { default: () => 'Item' })],
      },
    })

    await nextTick()

    const trigger = wrapper.get('button[aria-haspopup="menu"]')
    await trigger.trigger('click')
    await nextTick()

    const item = wrapper.get('[role="menuitem"]')
    await item.trigger('click')
    await nextTick()
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})

describe('ScalarDropdownButton', () => {
  it('defaults to a button element with type="button"', () => {
    const wrapper = mount(ScalarDropdownButton, {
      slots: { default: 'Label' },
    })

    const el = wrapper.get('button')
    expect(el.attributes('type')).toBe('button')
    expect(el.text()).toBe('Label')
  })

  it('does not set type attribute when rendered as a link', () => {
    const wrapper = mount(ScalarDropdownButton, {
      props: { is: 'a' },
      slots: { default: 'Link' },
    })

    expect(wrapper.find('a').exists()).toBe(true)
    expect(wrapper.find('a').attributes('type')).toBeUndefined()
  })
})

describe('ScalarDropdownDivider', () => {
  it('renders a non-interactive divider', () => {
    const wrapper = mount(ScalarDropdownDivider)
    const el = wrapper.get('div')
    expect(el.attributes('role')).toBeUndefined()
    expect(el.attributes('tabindex')).toBeUndefined()
  })
})
