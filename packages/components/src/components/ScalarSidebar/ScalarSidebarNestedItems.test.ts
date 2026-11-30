import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'

import ScalarSidebarButton from './ScalarSidebarButton.vue'
import ScalarSidebarItem from './ScalarSidebarItem.vue'
import ScalarSidebarItems from './ScalarSidebarItems.vue'
import ScalarSidebarNestedItems from './ScalarSidebarNestedItems.vue'

describe('ScalarSidebarNestedItems', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })
  it('renders with default slot content', () => {
    const TestComponent = defineComponent({
      components: { ScalarSidebarItems, ScalarSidebarNestedItems },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarNestedItems>
            Nested Item Label
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
    })

    const wrapper = mount(TestComponent)
    expect(wrapper.text()).toContain('Nested Item Label')
  })

  it('renders items slot when open', async () => {
    const TestComponent = defineComponent({
      components: {
        ScalarSidebarItems,
        ScalarSidebarNestedItems,
        ScalarSidebarItem,
      },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarNestedItems v-model="open">
            Nested Item
            <template #items>
              <ScalarSidebarItem>Item 1</ScalarSidebarItem>
              <ScalarSidebarItem>Item 2</ScalarSidebarItem>
            </template>
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
      setup() {
        const open = ref(false)
        return { open }
      },
    })

    const wrapper = mount(TestComponent)
    const nestedComponent = wrapper.findComponent(ScalarSidebarNestedItems)

    // Items should not be visible initially
    expect(wrapper.text()).not.toContain('Item 1')
    expect(wrapper.text()).not.toContain('Item 2')

    // Open the nested items
    const button = nestedComponent.findComponent(ScalarSidebarButton)
    await button.trigger('click')

    // Items should now be visible
    expect(wrapper.text()).toContain('Item 1')
    expect(wrapper.text()).toContain('Item 2')
  })

  it('emits click event when button is clicked', async () => {
    const handleClick = vi.fn()
    const TestComponent = defineComponent({
      components: { ScalarSidebarItems, ScalarSidebarNestedItems },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarNestedItems @click="handleClick">
            Nested Item
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
      setup() {
        return { handleClick }
      },
    })

    const wrapper = mount(TestComponent)
    const nestedComponent = wrapper.findComponent(ScalarSidebarNestedItems)
    const button = nestedComponent.findComponent(ScalarSidebarButton)

    await button.trigger('click')

    expect(handleClick).toHaveBeenCalled()
    expect(handleClick).toHaveBeenCalledTimes(1)
  })

  it('opens when button is clicked in uncontrolled mode', async () => {
    const TestComponent = defineComponent({
      components: {
        ScalarSidebarItems,
        ScalarSidebarNestedItems,
        ScalarSidebarItem,
      },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarNestedItems>
            Nested Item
            <template #items>
              <ScalarSidebarItem>Item 1</ScalarSidebarItem>
            </template>
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
    })

    const wrapper = mount(TestComponent)
    const nestedComponent = wrapper.findComponent(ScalarSidebarNestedItems)
    const button = nestedComponent.findComponent(ScalarSidebarButton)

    // Should be closed initially
    expect(button.attributes('aria-expanded')).toBe('false')

    // Click to open
    await button.trigger('click')

    // Should now be open
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(wrapper.text()).toContain('Item 1')
  })

  it('does not toggle when button is clicked in controlled mode', async () => {
    const TestComponent = defineComponent({
      components: {
        ScalarSidebarItems,
        ScalarSidebarNestedItems,
        ScalarSidebarItem,
      },
      props: { open: { type: Boolean, default: false } },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarNestedItems controlled :open="open">
            Nested Item
            <template #items>
              <ScalarSidebarItem>Item 1</ScalarSidebarItem>
            </template>
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
    })

    const wrapper = mount(TestComponent, {
      props: { open: false },
    })
    const nestedComponent = wrapper.findComponent(ScalarSidebarNestedItems)
    const button = nestedComponent.findComponent(ScalarSidebarButton)

    // Should be closed initially
    expect(button.attributes('aria-expanded')).toBe('false')

    // Click should not toggle (controlled mode)
    await button.trigger('click')

    // Should still be closed
    expect(button.attributes('aria-expanded')).toBe('false')

    // Update prop to open
    await wrapper.setProps({ open: true })

    // Should now be open
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(wrapper.text()).toContain('Item 1')
  })

  it('renders default back button with default label', async () => {
    const open = ref(true)

    const TestComponent = defineComponent({
      components: {
        ScalarSidebarItems,
        ScalarSidebarNestedItems,
        ScalarSidebarItem,
      },
      setup() {
        return { open }
      },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarNestedItems :open>
            Nested Item
            <template #items>
              <ScalarSidebarItem>Item 1</ScalarSidebarItem>
            </template>
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
    })

    const wrapper = mount(TestComponent)

    await nextTick()

    // Back button should be rendered with default "Back" label
    expect(wrapper.text()).toContain('Back')

    // Find the back button
    const backButtons = wrapper.findAll('button')
    const backButton = backButtons.find((btn) => btn.text().includes('Back'))
    expect(backButton).toBeDefined()
  })

  it('renders custom back button label slot', async () => {
    const open = ref(true)

    const TestComponent = defineComponent({
      components: {
        ScalarSidebarItems,
        ScalarSidebarNestedItems,
        ScalarSidebarItem,
      },
      setup() {
        return { open }
      },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarNestedItems :open>
            Nested Item
            <template #back-label>
              Custom Back Label
            </template>
            <template #items>
              <ScalarSidebarItem>Item 1</ScalarSidebarItem>
            </template>
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    // Custom back label should be rendered
    expect(wrapper.text()).toContain('Custom Back Label')
    // Verify the default "Back" label is not used (check for standalone "Back" button text)
    const backButtons = wrapper.findAll('button')
    const defaultBackButton = backButtons.find((btn) => btn.text() === 'Back')
    expect(defaultBackButton).toBeUndefined()
  })

  it('renders custom back button slot', async () => {
    const open = ref(true)

    const TestComponent = defineComponent({
      components: {
        ScalarSidebarItems,
        ScalarSidebarNestedItems,
        ScalarSidebarItem,
      },
      setup() {
        return { open }
      },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarNestedItems :open>
            Nested Item
            <template #back>
              <button class="custom-back-button">Custom Back</button>
            </template>
            <template #items>
              <ScalarSidebarItem>Item 1</ScalarSidebarItem>
            </template>
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
    })

    const wrapper = mount(TestComponent)
    await nextTick()

    // Custom back button should be rendered
    const customBackButton = wrapper.find('.custom-back-button')
    expect(customBackButton.exists()).toBe(true)
    expect(customBackButton.text()).toBe('Custom Back')
  })

  it('emits back event when back button is clicked', async () => {
    const handleBack = vi.fn()
    const TestComponent = defineComponent({
      components: {
        ScalarSidebarItems,
        ScalarSidebarNestedItems,
        ScalarSidebarItem,
      },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarNestedItems @back="handleBack">
            Nested Item
            <template #items>
              <ScalarSidebarItem>Item 1</ScalarSidebarItem>
            </template>
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
      setup() {
        return { handleBack }
      },
    })

    const wrapper = mount(TestComponent)
    const nestedComponent = wrapper.findComponent(ScalarSidebarNestedItems)
    const button = nestedComponent.findComponent(ScalarSidebarButton)

    // Open the nested items by clicking the button
    await button.trigger('click')
    await nextTick()
    // Wait for transition (300ms duration)
    await vi.advanceTimersByTimeAsync(350)

    // Find and click the back button
    const backButtons = wrapper.findAll('button')
    const backButton = backButtons.find((btn) => btn.text().includes('Back'))
    expect(backButton).toBeDefined()

    await backButton?.trigger('click')

    expect(handleBack).toHaveBeenCalled()
    expect(handleBack).toHaveBeenCalledTimes(1)
  })

  it('closes when back button is clicked in uncontrolled mode', async () => {
    const TestComponent = defineComponent({
      components: {
        ScalarSidebarItems,
        ScalarSidebarNestedItems,
        ScalarSidebarItem,
      },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarNestedItems>
            Nested Item
            <template #items>
              <ScalarSidebarItem>Item 1</ScalarSidebarItem>
            </template>
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
    })

    const wrapper = mount(TestComponent)
    const nestedComponent = wrapper.findComponent(ScalarSidebarNestedItems)
    const button = nestedComponent.findComponent(ScalarSidebarButton)

    // Open the nested items by clicking the button
    await button.trigger('click')
    await nextTick()
    // Wait for transition (300ms duration)
    await vi.advanceTimersByTimeAsync(350)

    // Should be open now
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(wrapper.text()).toContain('Item 1')

    // Find and click the back button
    const backButtons = wrapper.findAll('button')
    const backButton = backButtons.find((btn) => btn.text().includes('Back'))
    await backButton?.trigger('click')
    await nextTick()
    // Wait for transition after closing
    await vi.advanceTimersByTimeAsync(350)

    // Should now be closed
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(wrapper.text()).not.toContain('Item 1')
  })

  it('does not toggle when back button is clicked in controlled mode', async () => {
    const TestComponent = defineComponent({
      components: {
        ScalarSidebarItems,
        ScalarSidebarNestedItems,
        ScalarSidebarItem,
      },
      props: { open: { type: Boolean, default: true } },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarNestedItems controlled :open="open">
            Nested Item
            <template #items>
              <ScalarSidebarItem>Item 1</ScalarSidebarItem>
            </template>
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
    })

    const wrapper = mount(TestComponent, {
      props: { open: true },
    })
    const nestedComponent = wrapper.findComponent(ScalarSidebarNestedItems)
    const button = nestedComponent.findComponent(ScalarSidebarButton)

    // Should be open initially
    expect(button.attributes('aria-expanded')).toBe('true')

    // Find and click the back button
    const backButtons = wrapper.findAll('button')
    const backButton = backButtons.find((btn) => btn.text().includes('Back'))
    await backButton?.trigger('click')

    // Should still be open (controlled mode)
    expect(button.attributes('aria-expanded')).toBe('true')

    // Update prop to close
    await wrapper.setProps({ open: false })

    // Should now be closed
    expect(button.attributes('aria-expanded')).toBe('false')
  })

  it('renders custom button slot', () => {
    const TestComponent = defineComponent({
      components: { ScalarSidebarItems, ScalarSidebarNestedItems },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarNestedItems>
            <template #button>
              <button class="custom-button">Custom Button</button>
            </template>
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
    })

    const wrapper = mount(TestComponent)

    // Custom button should be rendered
    const customButton = wrapper.find('.custom-button')
    expect(customButton.exists()).toBe(true)
    expect(customButton.text()).toBe('Custom Button')

    // Default button should not be rendered
    const defaultButton = wrapper.findComponent(ScalarSidebarButton)
    expect(defaultButton.exists()).toBe(false)
  })

  it('renders custom icon slot', () => {
    const TestComponent = defineComponent({
      components: { ScalarSidebarItems, ScalarSidebarNestedItems },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarNestedItems>
            Nested Item
            <template #icon>
              <span class="custom-icon">Icon</span>
            </template>
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
    })

    const wrapper = mount(TestComponent)

    // Custom icon should be rendered
    expect(wrapper.find('.custom-icon').exists()).toBe(true)
    expect(wrapper.text()).toContain('Icon')
  })

  it('renders custom aside slot', () => {
    const TestComponent = defineComponent({
      components: { ScalarSidebarItems, ScalarSidebarNestedItems },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarNestedItems>
            Nested Item
            <template #aside>
              <span class="custom-aside">Custom Aside</span>
            </template>
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
    })

    const wrapper = mount(TestComponent)

    // Custom aside should be rendered
    expect(wrapper.find('.custom-aside').exists()).toBe(true)
    expect(wrapper.text()).toContain('Custom Aside')
  })

  it('renders default aside icon when aside slot is not provided', () => {
    const TestComponent = defineComponent({
      components: { ScalarSidebarItems, ScalarSidebarNestedItems },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarNestedItems>
            Nested Item
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
    })

    const wrapper = mount(TestComponent)
    const nestedComponent = wrapper.findComponent(ScalarSidebarNestedItems)
    const button = nestedComponent.findComponent(ScalarSidebarButton)

    // Default aside icon (ScalarIconArrowRight) should be rendered
    // Check that the button exists and has aside content
    expect(button.exists()).toBe(true)
    // The aside slot should contain the default arrow icon
    // We verify by checking the button HTML contains SVG (from ScalarIconArrowRight)
    const buttonHtml = button.html()
    expect(buttonHtml).toBeTruthy()
    // The default icon should be present (ScalarIconArrowRight renders as SVG)
    expect(buttonHtml).toContain('svg')
  })

  /**
   * Regression test: previously the component passed the `defineModel`
   * `ModelRef` directly into `useSidebarNestedItem`. The unmount cleanup
   * filters the parent list by reference identity (`child !== open`),
   * which did not reliably match the `ModelRef` stored in the parent
   * list. As a result, unmounted children were not removed and the
   * parent's items container stayed translated off-screen.
   *
   * Wrapping the model in a stable `computed(() => open.value)` ensures
   * the same reference is pushed and later filtered on unmount, so the
   * parent correctly snaps back when an open nested item is removed.
   */
  it('clears the parent open state when an open nested item is unmounted', async () => {
    const TestComponent = defineComponent({
      components: { ScalarSidebarItems, ScalarSidebarNestedItems, ScalarSidebarItem },
      props: { showNested: { type: Boolean, default: true } },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarNestedItems v-if="showNested" :open="true">
            Nested
            <template #items>
              <ScalarSidebarItem>Item 1</ScalarSidebarItem>
            </template>
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
    })

    const wrapper = mount(TestComponent, { props: { showNested: true } })
    await nextTick()
    await vi.advanceTimersByTimeAsync(350)

    // While the nested item is open, the items container reports it so layouts can target it
    const items = wrapper.findComponent(ScalarSidebarItems).element as HTMLElement
    expect(items.hasAttribute('data-nested-open')).toBe(true)
    expect(items.className).toContain('-translate-x-full')

    // Unmount the nested item while it is still open
    await wrapper.setProps({ showNested: false })
    await nextTick()
    await vi.advanceTimersByTimeAsync(350)

    // Parent should no longer report any open children and snap back
    expect(items.hasAttribute('data-nested-open')).toBe(false)
    expect(items.className).toContain('translate-x-0')
    expect(items.className).not.toContain('-translate-x-full')
  })

  it('exposes stable hooks for the open state', async () => {
    const TestComponent = defineComponent({
      components: {
        ScalarSidebarItems,
        ScalarSidebarNestedItems,
        ScalarSidebarItem,
      },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarNestedItems>
            Nested Item
            <template #items>
              <ScalarSidebarItem>Item 1</ScalarSidebarItem>
            </template>
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
    })

    const wrapper = mount(TestComponent)
    const nested = wrapper.find('.scalar-sidebar-nested-items')
    const items = wrapper.find('.scalar-sidebar-items')

    expect(nested.attributes('data-open')).toBeUndefined()
    expect(nested.classes()).not.toContain('group/nested-items-open')
    expect(items.attributes('data-nested-open')).toBeUndefined()
    expect(wrapper.find('.scalar-sidebar-nested-items-panel').exists()).toBe(false)

    await nested.find('.scalar-sidebar-button').trigger('click')

    expect(nested.attributes('data-open')).toBeDefined()
    // The deprecated class stays until existing selectors move to [data-open]
    expect(nested.classes()).toContain('group/nested-items-open')
    expect(items.attributes('data-nested-open')).toBeDefined()
    expect(wrapper.find('.scalar-sidebar-nested-items-panel').text()).toContain('Item 1')
  })

  it('only marks the lists that a nested item is open in', async () => {
    const TestComponent = defineComponent({
      components: {
        ScalarSidebarItems,
        ScalarSidebarNestedItems,
        ScalarSidebarItem,
      },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarNestedItems>
            Outer
            <template #items>
              <ScalarSidebarNestedItems>
                Inner
                <template #items>
                  <ScalarSidebarItem>Item 1</ScalarSidebarItem>
                </template>
              </ScalarSidebarNestedItems>
            </template>
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
    })

    const wrapper = mount(TestComponent)

    /** Find a button by its accessible name */
    const getButton = (name: string) => {
      const button = wrapper.findAll('button').find((b) => b.text() === name)
      if (!button) {
        throw new Error(`No button named ${name}`)
      }
      return button
    }

    /** The list a button sits in */
    const listOf = (name: string) => getButton(name).element.closest('.scalar-sidebar-items')

    const outerList = listOf('Outer')

    await getButton('Outer').trigger('click')

    // The outer list is covered, the list it opened is still in view
    const innerList = listOf('Inner')
    expect(outerList?.hasAttribute('data-nested-open')).toBe(true)
    expect(innerList?.hasAttribute('data-nested-open')).toBe(false)

    await getButton('Inner').trigger('click')

    // Opening the inner item covers the inner list, and the outer list stays covered
    expect(outerList?.hasAttribute('data-nested-open')).toBe(true)
    expect(innerList?.hasAttribute('data-nested-open')).toBe(true)
  })

  it('renders with correct indent level', () => {
    const TestComponent = defineComponent({
      components: {
        ScalarSidebarItems,
        ScalarSidebarNestedItems,
        ScalarSidebarItem,
      },
      template: `
        <ScalarSidebarItems>
          <ScalarSidebarItem>Level 0 Item</ScalarSidebarItem>
          <ScalarSidebarNestedItems>
            Level 0 Nested
            <template #items>
              <ScalarSidebarItem>Level 1 Item</ScalarSidebarItem>
            </template>
          </ScalarSidebarNestedItems>
        </ScalarSidebarItems>
      `,
    })

    const wrapper = mount(TestComponent)
    const nestedComponent = wrapper.findComponent(ScalarSidebarNestedItems)
    const button = nestedComponent.findComponent(ScalarSidebarButton)

    // The nested items button should have indent level 0 (reset: true)
    expect(button.props('indent')).toBe(0)
  })
})
