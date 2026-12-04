import { DOCUMENT_ROOT_SYMBOL } from '@scalar/use-hooks/useDocumentRoot'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import { ScalarLoading, useLoadingState } from '../ScalarLoading'
import ScalarComboboxOption from './ScalarComboboxOption.vue'
import ScalarComboboxOptionGroup from './ScalarComboboxOptionGroup.vue'
import ScalarComboboxOptions from './ScalarComboboxOptions.vue'
import type { Option, OptionGroup } from './types'

enableAutoUnmount(afterEach)

// Mock data
const singleOptions = [
  { id: '1', label: 'Option 1' },
  { id: '2', label: 'Option 2' },
  { id: '3', label: 'Option 3' },
] as const satisfies Option[]

const groupedOptions = [
  {
    label: 'Group 1',
    options: [
      { id: '1', label: 'Option 1' },
      { id: '2', label: 'Option 2' },
    ],
  },
  {
    label: 'Group 2',
    options: [
      { id: '3', label: 'Option 3' },
      { id: '4', label: 'Option 4' },
    ],
  },
] as const satisfies OptionGroup[]

type ExtendedOption = Option & { category: string }

// Extended options for slot testing
const extendedOptions = [
  { id: '1', label: 'Apple', category: 'fruit' },
  { id: '2', label: 'Banana', category: 'fruit' },
] as const satisfies ExtendedOption[]

type ExtendedGroup = OptionGroup<ExtendedOption> & { icon: string }

const extendedGroups = [
  {
    label: 'Fruits',
    icon: '🍎',
    options: [
      { id: '1', label: 'Apple', category: 'fruit' },
      { id: '2', label: 'Banana', category: 'fruit' },
    ],
  },
  {
    label: 'Vegetables',
    icon: '🥕',
    options: [
      { id: '3', label: 'Carrot', category: 'vegetable' },
      { id: '4', label: 'Broccoli', category: 'vegetable' },
    ],
  },
] as const satisfies ExtendedGroup[]

describe('ScalarComboboxOptions', () => {
  it('does not look up the selected option after unmounting', async ({ onTestFinished }) => {
    const wrapper = mount(ScalarComboboxOptions, {
      props: { options: singleOptions, modelValue: [singleOptions[0]] },
    })
    wrapper.unmount()

    const lookup = vi.spyOn(document, 'getElementById')
    onTestFinished(() => lookup.mockRestore())
    await nextTick()
    expect(lookup).not.toHaveBeenCalled()
  })

  it('scrolls to the active option in a shadow root', async ({ onTestFinished }) => {
    const host = document.createElement('div')
    document.body.append(host)
    onTestFinished(() => host.remove())
    const shadowRoot = host.attachShadow({ mode: 'open' })
    const container = document.createElement('div')
    shadowRoot.append(container)

    const wrapper = mount(ScalarComboboxOptions, {
      attachTo: container,
      props: { options: singleOptions, modelValue: [singleOptions[1]] },
      global: { provide: { [DOCUMENT_ROOT_SYMBOL as symbol]: shadowRoot } },
    })

    // jsdom has no layout, so place each option 100px below the previous one
    const list = wrapper.find('[role="listbox"]').element
    const scrollBy = vi.fn()
    list.scrollBy = scrollBy
    wrapper.findAll('[role="option"]').forEach(({ element }, index) => {
      element.getBoundingClientRect = () => new DOMRect(0, index * 100, 100, 30)
    })

    await nextTick()
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 130, behavior: 'auto' })

    await wrapper.find('input').trigger('keydown', { key: 'ArrowDown' })
    expect(scrollBy).toHaveBeenLastCalledWith({ top: 230, behavior: 'smooth' })
  })

  describe('with single options', () => {
    it('filters options based on search query', async () => {
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions },
      })

      const input = wrapper.find('input[type="text"]')
      await input.setValue('Option 2')

      const filteredOptions = wrapper.findAllComponents(ScalarComboboxOption)
      expect(filteredOptions).toHaveLength(1)
      expect(filteredOptions[0]?.text()).toBe('Option 2')
    })

    it('renders a non-selectable message when no options match', async () => {
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions, noResults: 'No matches' },
      })

      await wrapper.find('input[type="text"]').setValue('missing')

      expect(wrapper.find('[role="status"]').text()).toBe('No matches')
      expect(wrapper.findAllComponents(ScalarComboboxOption)).toHaveLength(0)
    })

    it('moves with ArrowDown and confirms the active option with Enter', async () => {
      const onUpdate = vi.fn()
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions, 'onUpdate:modelValue': onUpdate },
      })

      const input = wrapper.find('input[type="text"]')
      await input.trigger('keydown.down')
      expect(input.attributes('aria-activedescendant')).toContain('2')

      await input.trigger('keydown.enter')
      expect(onUpdate).toHaveBeenCalledWith([singleOptions[1]])
    })

    it('toggles the active option with Space in multiselect mode when the query is empty', async () => {
      const onUpdate = vi.fn()
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions, multiselect: true, 'onUpdate:modelValue': onUpdate },
      })

      const input = wrapper.find('input[type="text"]')
      await input.trigger('keydown.down')
      await input.trigger('keydown.space')

      expect(onUpdate).toHaveBeenCalledWith([singleOptions[1]])
      // The list stays visible so the user can keep selecting
      expect(wrapper.findAllComponents(ScalarComboboxOption)).toHaveLength(3)
    })

    it('keeps inserting a space once a query has been typed', async () => {
      const onUpdate = vi.fn()
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions, multiselect: true, 'onUpdate:modelValue': onUpdate },
      })

      const input = wrapper.find('input[type="text"]')
      await input.setValue('Opt')
      const event = new KeyboardEvent('keydown', { key: ' ', cancelable: true })
      input.element.dispatchEvent(event)

      expect(onUpdate).not.toHaveBeenCalled()
      expect(event.defaultPrevented).toBe(false)
    })

    it('prevents repeated Space presses from filtering the list without toggling again', async () => {
      const onUpdate = vi.fn()
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions, multiselect: true, 'onUpdate:modelValue': onUpdate },
      })

      const input = wrapper.find('input[type="text"]')
      await input.trigger('keydown', { key: ' ' })
      const event = new KeyboardEvent('keydown', { key: ' ', repeat: true, cancelable: true })
      input.element.dispatchEvent(event)

      expect(onUpdate.mock.calls).toStrictEqual([[[singleOptions[0]]]])
      expect(event.defaultPrevented).toBe(true)
      expect((input.element as HTMLInputElement).value).toBe('')
    })

    it('leaves composing Space presses alone', () => {
      const onUpdate = vi.fn()
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions, multiselect: true, 'onUpdate:modelValue': onUpdate },
      })

      const event = new KeyboardEvent('keydown', { key: ' ', isComposing: true, cancelable: true })
      wrapper.find('input[type="text"]').element.dispatchEvent(event)

      expect(onUpdate).not.toHaveBeenCalled()
      expect(event.defaultPrevented).toBe(false)
    })

    it('leaves Space alone in single select mode', () => {
      const onUpdate = vi.fn()
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions, 'onUpdate:modelValue': onUpdate },
      })

      const input = wrapper.find('input[type="text"]')
      const event = new KeyboardEvent('keydown', { key: ' ', cancelable: true })
      input.element.dispatchEvent(event)

      expect(onUpdate).not.toHaveBeenCalled()
      expect(event.defaultPrevented).toBe(false)
    })

    it('closes on Escape without changing the selection', async () => {
      const close = vi.fn()
      const onUpdate = vi.fn()
      const wrapper = mount(ScalarComboboxOptions, {
        props: {
          options: singleOptions,
          close,
          'onUpdate:modelValue': onUpdate,
        },
      })

      await wrapper.find('input[type="text"]').trigger('keydown.esc')

      expect(close).toHaveBeenCalledOnce()
      expect(onUpdate).not.toHaveBeenCalled()
    })

    it('uses a custom filter function', async () => {
      const filterFn = (query: string, flat: Option[], _groups: OptionGroup<Option>[]): Option[] =>
        query === '' ? flat : flat.filter((o) => o.id === '3')

      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions, filterFn },
      })

      const input = wrapper.find('input[type="text"]')
      await input.setValue('Option 1')

      const filteredOptions = wrapper.findAllComponents(ScalarComboboxOption)
      expect(filteredOptions).toHaveLength(1)
      expect(filteredOptions[0]?.text()).toBe('Option 3')
    })

    it('focuses the input without scrolling when component is mounted', async ({ onTestFinished }) => {
      const focus = vi.spyOn(HTMLInputElement.prototype, 'focus')
      onTestFinished(() => focus.mockRestore())

      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions },
        attachTo: document.body,
      })

      await nextTick()

      const input = wrapper.find('input[type="text"]')
      expect(input.element).toBe(document.activeElement)
      expect(focus).toHaveBeenCalledWith({ preventScroll: true })
    })
  })

  describe('with grouped options', () => {
    it('filters options based on search query', async () => {
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: groupedOptions },
      })

      const input = wrapper.find('input[type="text"]')
      await input.setValue('Option 2')

      const filteredOptions = wrapper.findAllComponents(ScalarComboboxOption)
      expect(filteredOptions).toHaveLength(1)
      expect(filteredOptions[0]?.text()).toBe('Option 2')
    })
  })

  describe('slot functionality', () => {
    it('passes correct props to option slot', () => {
      const wrapper = mount(ScalarComboboxOptions, {
        props: {
          options: extendedOptions,
          modelValue: [extendedOptions[0]], // Pre-select first option
        },
        slots: {
          option: `
            <template #option="{ option, active, selected }">
              <div data-test="slot-option">
                <span data-test="option-id">{{ option.id }}</span>
                <span data-test="option-label">{{ option.label }}</span>
                <span data-test="option-category">{{ option.category }}</span>
                <span data-test="option-active">{{ active }}</span>
                <span data-test="option-selected">{{ selected }}</span>
              </div>
            </template>
          `,
        },
      })

      const slotOptions = wrapper.findAll('[data-test="slot-option"]')
      expect(slotOptions).toHaveLength(2)

      // Check first option (should be selected)
      const firstOption = slotOptions[0]
      expect(firstOption?.find('[data-test="option-id"]').text()).toBe('1')
      expect(firstOption?.find('[data-test="option-label"]').text()).toBe('Apple')
      expect(firstOption?.find('[data-test="option-category"]').text()).toBe('fruit')
      expect(firstOption?.find('[data-test="option-selected"]').text()).toBe('true')

      // Check second option (should not be selected)
      const secondOption = slotOptions[1]
      expect(secondOption?.find('[data-test="option-id"]').text()).toBe('2')
      expect(secondOption?.find('[data-test="option-label"]').text()).toBe('Banana')
      expect(secondOption?.find('[data-test="option-selected"]').text()).toBe('false')
    })

    it('passes correct props to group slot', () => {
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: extendedGroups },
        slots: {
          group: `
            <template #group="{ group }">
              <div data-test="slot-group">
                <span data-test="group-label">{{ group.label }}</span>
                <span data-test="group-icon">{{ group.icon }}</span>
                <span data-test="group-options-count">{{ group.options.length }}</span>
              </div>
            </template>
          `,
        },
      })

      const slotGroups = wrapper.findAll('[data-test="slot-group"]')
      expect(slotGroups).toHaveLength(2)

      // Check first group
      const firstGroup = slotGroups[0]
      expect(firstGroup?.find('[data-test="group-label"]').text()).toBe('Fruits')
      expect(firstGroup?.find('[data-test="group-icon"]').text()).toBe('🍎')
      expect(firstGroup?.find('[data-test="group-options-count"]').text()).toBe('2')

      // Check second group
      const secondGroup = slotGroups[1]
      expect(secondGroup?.find('[data-test="group-label"]').text()).toBe('Vegetables')
      expect(secondGroup?.find('[data-test="group-icon"]').text()).toBe('🥕')
      expect(secondGroup?.find('[data-test="group-options-count"]').text()).toBe('2')
    })

    it('maintains slot functionality while filtering', async () => {
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: extendedGroups },
        slots: {
          option: `
            <template #option="{ option }">
              <div data-test="filtered-option">{{ option.label }}</div>
            </template>
          `,
          group: `
            <template #group="{ group }">
              <div data-test="filtered-group">{{ group.label }}</div>
            </template>
          `,
        },
      })

      // Before filtering
      expect(wrapper.findAll('[data-test="filtered-option"]')).toHaveLength(4)
      expect(wrapper.findAll('[data-test="filtered-group"]')).toHaveLength(2)

      // Apply filter
      const input = wrapper.find('input[type="text"]')
      await input.setValue('Apple')
      await nextTick()

      // After filtering - should only show matching options
      const filteredOptions = wrapper.findAll('[data-test="filtered-option"]')
      expect(filteredOptions).toHaveLength(1)
      expect(filteredOptions[0]?.text()).toBe('Apple')

      // Only groups with matching options should show their labels
      const visibleGroups = wrapper.findAll('[data-test="filtered-group"]')
      expect(visibleGroups).toHaveLength(1)
      expect(visibleGroups[0]?.text()).toBe('Fruits')
    })

    it('handles multiselect mode with custom slots', () => {
      const wrapper = mount(ScalarComboboxOptions, {
        props: {
          options: extendedOptions,
          modelValue: [extendedOptions[0], extendedOptions[1]], // Pre-select both options
          multiselect: true,
        },
        slots: {
          option: `
            <template #option="{ option, selected }">
              <div data-test="multiselect-slot-option">
                <span data-test="selection-indicator">{{ selected ? '✓' : '○' }}</span>
                <span data-test="option-label">{{ option.label }}</span>
              </div>
            </template>
          `,
        },
      })

      const multiselectOptions = wrapper.findAll('[data-test="multiselect-slot-option"]')
      expect(multiselectOptions).toHaveLength(2)

      // Both options should be selected
      const selectionIndicators = wrapper.findAll('[data-test="selection-indicator"]')
      expect(selectionIndicators[0]?.text()).toBe('✓')
      expect(selectionIndicators[1]?.text()).toBe('✓')
    })

    it('handles option click events with custom slots', async () => {
      const onUpdate = vi.fn()
      const wrapper = mount(ScalarComboboxOptions, {
        props: {
          options: extendedOptions,
          'onUpdate:modelValue': onUpdate,
        },
        slots: {
          option: `
            <template #option="{ option }">
              <div data-test="clickable-option">{{ option.label }}</div>
            </template>
          `,
        },
      })

      const clickableOption = wrapper.find('[data-test="clickable-option"]')
      await clickableOption.trigger('click')

      // Should emit model value update
      expect(onUpdate).toHaveBeenCalled()
      expect(onUpdate).toHaveBeenCalledWith([extendedOptions[0]])
    })
  })

  describe('add slot', () => {
    it('focuses the add option when no results and add slot exists', async () => {
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions },
        slots: {
          add: `
            <template #add="{ active }">
              <div data-test="add-slot">Add Item - Active: {{ active }}</div>
            </template>
          `,
        },
      })

      const input = wrapper.find('input[type="text"]')
      await input.setValue('no-matches-here')
      await nextTick()

      // The add option should be the active descendant
      const addEl = wrapper.find('[data-test="add-slot"]').element
      const addLi = addEl.closest('li') as HTMLLIElement | null
      const ariaId = input.attributes('aria-activedescendant')

      expect(addLi).toBeTruthy()
      expect(ariaId).toBe(addLi?.id)
    })

    it('includes add option in arrow key navigation and Enter triggers add', async () => {
      const onAdd = vi.fn()
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions, onAdd },
        slots: {
          add: `
            <template #add>
              <div data-test="add-slot">Create new</div>
            </template>
          `,
        },
      })

      const input = wrapper.find('input[type="text"]')
      // Move active to the last item (including the add option)
      // There are 3 options + 1 add option => 4 downs from initial state should focus add
      await input.trigger('keydown.down')
      await input.trigger('keydown.down')
      await input.trigger('keydown.down')
      await input.trigger('keydown.down')

      const addEl = wrapper.find('[data-test="add-slot"]').element
      const addLi = addEl.closest('li') as HTMLLIElement | null
      const ariaId = input.attributes('aria-activedescendant')

      expect(addLi).toBeTruthy()
      expect(ariaId).toBe(addLi?.id)

      // Press Enter to activate the add option
      await input.trigger('keydown.enter')
      expect(onAdd).toHaveBeenCalled()
    })

    it('emits add and clears query when add option is clicked', async () => {
      const onAdd = vi.fn()
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions, onAdd },
        slots: {
          add: `
            <template #add>
              <div data-test="add-slot">Create new</div>
            </template>
          `,
        },
      })

      const input = wrapper.find('input[type="text"]')
      await input.setValue('something')
      await nextTick()

      await wrapper.getComponent(ScalarComboboxOption).trigger('click')

      expect(onAdd).toHaveBeenCalled()
      // Query should be cleared after clicking add
      expect((input.element as HTMLInputElement).value).toBe('')
    })
  })

  describe('edge cases', () => {
    it('handles empty options array gracefully', async () => {
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: [] },
      })

      // Should render the search input
      const input = wrapper.find('input[type="text"]')
      expect(input.exists()).toBe(true)

      // Should not render any options
      const options = wrapper.findAllComponents(ScalarComboboxOption)
      expect(options).toHaveLength(0)

      // Should render one hidden group (default group for non-grouped options)
      const groups = wrapper.findAllComponents(ScalarComboboxOptionGroup)
      expect(groups).toHaveLength(1)
      // The group should be hidden since there are no options to display
      expect(groups[0]?.props('hidden')).toBe(true)

      // Search should still work (but return no results)
      await input.setValue('test search')
      const filteredOptions = wrapper.findAllComponents(ScalarComboboxOption)
      expect(filteredOptions).toHaveLength(0)
    })

    it('handles empty grouped options array gracefully', () => {
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: [] as OptionGroup[] },
      })

      // Should render the search input
      const input = wrapper.find('input[type="text"]')
      expect(input.exists()).toBe(true)

      // Should not render any options
      const options = wrapper.findAllComponents(ScalarComboboxOption)
      expect(options).toHaveLength(0)

      // Even when typed as OptionGroup[], empty arrays are treated as simple options
      // due to isGroups() returning false for empty arrays, so we get one hidden default group
      const groups = wrapper.findAllComponents(ScalarComboboxOptionGroup)
      expect(groups).toHaveLength(1)
      expect(groups[0]?.props('hidden')).toBe(true)
    })
  })

  describe('performance and edge interactions', () => {
    it('handles rapid slot updates without errors', async () => {
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions },
        slots: {
          option: `
            <template #option="{ option }">
              <div data-test="rapid-option">{{ option.label }}</div>
            </template>
          `,
        },
      })

      // Rapidly change the search query
      const input = wrapper.find('input[type="text"]')
      for (const query of ['Op', 'Opt', 'Opti', 'Optio', 'Option']) {
        await input.setValue(query)
        await nextTick()
      }

      // Should still render correctly after rapid changes
      const finalOptions = wrapper.findAll('[data-test="rapid-option"]')
      expect(finalOptions.length).toBeGreaterThan(0)
    })

    it('handles slot content with complex event handlers', async () => {
      const onUpdate = vi.fn()
      const wrapper = mount(ScalarComboboxOptions, {
        props: {
          options: singleOptions,
          'onUpdate:modelValue': onUpdate,
        },
        slots: {
          option: `
            <template #option="{ option }">
              <div 
                data-test="clickable-slot-option"
                @click.stop="() => { /* complex handler */ }"
              >
                {{ option.label }}
              </div>
            </template>
          `,
        },
      })

      // Need to click on the actual option wrapper (ScalarComboboxOption), not just the slot content
      const optionComponent = wrapper.findComponent(ScalarComboboxOption)
      await optionComponent.trigger('click')

      // Should not cause errors and should emit the update
      expect(onUpdate).toHaveBeenCalled()
    })
  })

  describe('async options', () => {
    it('emits the query as the user types', async () => {
      const onUpdateQuery = vi.fn()
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions, 'onUpdate:query': onUpdateQuery },
      })

      await wrapper.find('input').setValue('main')

      expect(onUpdateQuery).toHaveBeenLastCalledWith('main')
    })

    it('shows the options as given when filterFn passes them through', async () => {
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions, filterFn: (_query: string, options: Option[]) => options },
      })

      await wrapper.find('input').setValue('does not match any label')

      expect(wrapper.findAllComponents(ScalarComboboxOption)).toHaveLength(3)
    })

    it('shows a spinner at the end of the search input while loading', async () => {
      const loader = useLoadingState()
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions, loader },
      })

      expect(wrapper.findComponent(ScalarLoading).exists()).toBe(false)

      loader.start()
      await nextTick()

      expect(wrapper.findComponent(ScalarLoading).exists()).toBe(true)
      expect(wrapper.find('[role="listbox"]').attributes('aria-busy')).toBe('true')
    })

    it('keeps the current options visible while loading new ones', () => {
      const loader = useLoadingState()
      loader.start()
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions, loader },
      })

      expect(wrapper.findAllComponents(ScalarComboboxOption)).toHaveLength(3)
      expect(wrapper.findAll('li[role="presentation"][aria-hidden="true"]')).toHaveLength(0)
    })

    it('shows placeholder rows instead of the no results message while the first options load', async () => {
      const loader = useLoadingState()
      loader.start()
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: [], loader, noResults: 'No branches found' },
      })

      expect(wrapper.findAll('li[role="presentation"][aria-hidden="true"]')).toHaveLength(3)
      expect(wrapper.text()).not.toContain('No branches found')
      expect(wrapper.findComponent(ScalarLoading).exists()).toBe(false)

      await loader.clear({ duration: 0 })

      expect(wrapper.findAll('li[role="presentation"][aria-hidden="true"]')).toHaveLength(0)
      expect(wrapper.text()).toContain('No branches found')
    })

    it('moves the active option to the top when new options replace it', async () => {
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions, filterFn: (_query: string, options: Option[]) => options },
      })

      const input = wrapper.find('input')
      await input.trigger('keydown', { key: 'ArrowDown' })
      expect(input.attributes('aria-activedescendant')).toContain('-2')

      await wrapper.setProps({ options: [{ id: 'a', label: 'Option A' }] })

      expect(input.attributes('aria-activedescendant')).toContain('-a')
    })

    it('does not clear the selection on Enter when the selected option is not in the results', async () => {
      const onUpdate = vi.fn()
      const wrapper = mount(ScalarComboboxOptions, {
        props: {
          options: singleOptions,
          modelValue: [{ id: 'past-first-page', label: 'Not loaded' }],
          filterFn: (_query: string, options: Option[]) => options,
          'onUpdate:modelValue': onUpdate,
        },
      })

      const input = wrapper.find('input')
      expect(input.attributes('aria-activedescendant')).toContain('-1')

      await input.trigger('keydown', { key: 'Enter' })

      expect(onUpdate).toHaveBeenCalledWith([singleOptions[0]])
      expect(onUpdate).not.toHaveBeenCalledWith([undefined])
    })

    it('makes the top hit of new results active after the query changes', async () => {
      const wrapper = mount(ScalarComboboxOptions, {
        props: {
          options: [
            { id: 'main', label: 'main' },
            { id: 'master', label: 'master' },
          ],
          filterFn: (_query: string, options: Option[]) => options,
        },
      })

      const input = wrapper.find('input')
      await input.setValue('mas')
      await wrapper.setProps({
        options: [
          { id: 'master-x', label: 'master-x' },
          { id: 'main', label: 'main' },
        ],
      })

      expect(input.attributes('aria-activedescendant')).toContain('-master-x')
    })

    it('renders custom content at the end of the search input', () => {
      const wrapper = mount(ScalarComboboxOptions, {
        props: { options: singleOptions },
        slots: { 'search-end': '<button data-test="clear">Clear</button>' },
      })

      expect(wrapper.find('[data-test="clear"]').exists()).toBe(true)
    })
  })
})
