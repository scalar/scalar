import { mount } from '@vue/test-utils'
import { assert, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import ScalarVirtualText from './ScalarVirtualText.vue'

describe('ScalarVirtualText', () => {
  it('renders lines from text prop', () => {
    const wrapper = mount(ScalarVirtualText, {
      props: { text: 'Hello\nWorld' },
    })

    const lines = wrapper.findAll('.scalar-virtual-text-line')
    expect(lines.length).toBe(2)
    expect(lines[0]?.text()).toBe('Hello')
    expect(lines[1]?.text()).toBe('World')
  })

  it('renders a single empty line for empty text', () => {
    const wrapper = mount(ScalarVirtualText, {
      props: { text: '' },
    })

    const lines = wrapper.findAll('.scalar-virtual-text-line')
    expect(lines.length).toBe(1)
    expect(lines[0]?.text()).toBe('')
  })

  it('applies custom classes to container, content, and lines', () => {
    const wrapper = mount(ScalarVirtualText, {
      props: {
        text: 'Test',
        containerClass: 'custom-container',
        contentClass: 'custom-content',
        lineClass: 'custom-line',
      },
    })

    expect(wrapper.find('.scalar-virtual-text').classes()).toContain('custom-container')
    expect(wrapper.find('.scalar-virtual-text-content').classes()).toContain('custom-content')
    expect(wrapper.find('.scalar-virtual-text-line').classes()).toContain('custom-line')
  })

  it('applies custom line height to each line', () => {
    const wrapper = mount(ScalarVirtualText, {
      props: { text: 'A\nB', lineHeight: 32 },
    })

    const style = wrapper.find('.scalar-virtual-text-line').attributes('style')
    expect(style).toContain('height: 32px')
    expect(style).toContain('line-height: 32px')
  })

  it('sets the spacer height to total lines times line height', () => {
    const wrapper = mount(ScalarVirtualText, {
      props: { text: 'A\nB\nC', lineHeight: 20 },
    })

    // The spacer is the first direct child div (after search), check via parent
    const container = wrapper.find('.scalar-virtual-text')
    const spacerDiv = container.element.querySelector(':scope > div:not(.scalar-virtual-text-search)') as HTMLElement

    expect(spacerDiv?.style.height).toBe('60px')
  })

  it('translates content to 0px when at the top', () => {
    const wrapper = mount(ScalarVirtualText, {
      props: { text: Array(50).fill('line').join('\n') },
    })

    const content = wrapper.find('.scalar-virtual-text-content')
    expect(content.attributes('style')).toContain('translateY(0px)')
  })

  it('reserves vertical padding and includes it when scrolling to a search match', async () => {
    const wrapper = mount(ScalarVirtualText, {
      props: {
        text: `${'line\n'.repeat(20)}last match`,
        searchable: true,
        verticalPadding: 6,
      },
    })
    try {
      const container = wrapper.get('.scalar-virtual-text')
      const content = wrapper.get<HTMLElement>('.scalar-virtual-text-content')
      expect(content.element.parentElement?.style.height).toBe('432px')
      expect(content.element.style.transform).toBe('translateY(6px)')
      Object.defineProperty(container.element, 'clientHeight', { value: 60 })

      await container.trigger('keydown', { key: 'f', ctrlKey: true })
      await wrapper.get('input[aria-label="Search in text"]').setValue('last match')

      expect(container.element.scrollTop).toBe(376)
      expect(wrapper.get('mark').text()).toBe('last match')
    } finally {
      wrapper.unmount()
    }
  })

  it('updates transform offset after scroll', async () => {
    const text = Array(200).fill('line').join('\n')
    const wrapper = mount(ScalarVirtualText, {
      props: { text, lineHeight: 20 },
    })

    const container = wrapper.find('.scalar-virtual-text')

    Object.defineProperty(container.element, 'scrollTop', {
      value: 600,
      writable: true,
    })
    Object.defineProperty(container.element, 'clientHeight', {
      value: 400,
      writable: true,
    })

    await container.trigger('scroll')

    const content = wrapper.find('.scalar-virtual-text-content')
    const style = content.attributes('style') ?? ''
    // scrollTop=600, lineHeight=20 → visibleStart=30, renderStart=30-10=20
    // offset = 20 * 20 = 400
    expect(style).toContain('translateY(400px)')
  })

  it('does not render all lines for large text (virtualisation)', () => {
    const text = Array(10_000).fill('x').join('\n')
    const wrapper = mount(ScalarVirtualText, {
      props: { text, lineHeight: 20 },
    })

    const renderedLines = wrapper.findAll('.scalar-virtual-text-line')
    // Without scrolling, only the visible window + buffer should render,
    // far fewer than 10 000
    expect(renderedLines.length).toBeLessThan(100)
  })

  it('registers and removes the resize listener', () => {
    const addSpy = vi.spyOn(window, 'addEventListener')
    const removeSpy = vi.spyOn(window, 'removeEventListener')

    const wrapper = mount(ScalarVirtualText, {
      props: { text: 'Test' },
    })

    expect(addSpy).toHaveBeenCalledWith('resize', expect.any(Function))

    wrapper.unmount()

    expect(removeSpy).toHaveBeenCalledWith('resize', expect.any(Function))

    addSpy.mockRestore()
    removeSpy.mockRestore()
  })

  it('does not show search bar by default', () => {
    const wrapper = mount(ScalarVirtualText, {
      props: { text: 'Hello', searchable: true },
    })

    expect(wrapper.findComponent({ name: 'ScalarVirtualTextSearch' }).exists()).toBe(false)
  })

  it('opens search bar on Cmd+F when searchable', async () => {
    const wrapper = mount(ScalarVirtualText, {
      props: { text: 'Hello world', searchable: true },
    })

    await wrapper.find('.scalar-virtual-text').trigger('keydown', { key: 'f', metaKey: true })

    expect(wrapper.findComponent({ name: 'ScalarVirtualTextSearch' }).exists()).toBe(true)
  })

  it('returns keyboard focus to the viewer when Find closes', async () => {
    const wrapper = mount(ScalarVirtualText, {
      attachTo: document.body,
      props: { text: 'Hello world', searchable: true, 'aria-label': 'Body', role: 'group' },
    })
    try {
      const viewer = wrapper.get<HTMLElement>('[role="group"][aria-label="Body"]')
      viewer.element.focus()
      await viewer.trigger('keydown', { key: 'f', metaKey: true })
      const search = wrapper.get('input[aria-label="Search in text"]')
      await nextTick()
      expect(document.activeElement).toBe(search.element)

      await search.trigger('keydown', { key: 'Escape' })

      expect(wrapper.find('input[aria-label="Search in text"]').exists()).toBe(false)
      expect(document.activeElement).toBe(viewer.element)
    } finally {
      wrapper.unmount()
    }
  })

  it('finds one match across display rows and keeps surrogate pairs intact', async () => {
    const wrapper = mount(ScalarVirtualText, {
      props: { text: 'ab😀cd needle', maxLineLength: 3, searchable: true },
    })
    try {
      const viewer = wrapper.get('.scalar-virtual-text')
      const renderedText = (): string[] => wrapper.findAll('.scalar-virtual-text-line').map((line) => line.text())
      expect(renderedText()).toStrictEqual(['ab', '😀c', 'd n', 'eed', 'le'])

      await viewer.trigger('keydown', { key: 'f', ctrlKey: true })
      await wrapper.get('input[aria-label="Search in text"]').setValue('CD')
      expect(wrapper.get('.scalar-virtual-text-search').text()).toBe('1 of 1')
      expect(wrapper.findAll('mark').map((mark) => mark.text())).toStrictEqual(['c', 'd'])
    } finally {
      wrapper.unmount()
    }
  })

  it('does not open search when searchable is false', async () => {
    const wrapper = mount(ScalarVirtualText, {
      props: { text: 'Hello world', searchable: false },
    })

    await wrapper.find('.scalar-virtual-text').trigger('keydown', { key: 'f', metaKey: true })

    expect(wrapper.findComponent({ name: 'ScalarVirtualTextSearch' }).exists()).toBe(false)
  })

  it('highlights matching text when searching', async () => {
    const wrapper = mount(ScalarVirtualText, {
      props: { text: 'foo bar foo', searchable: true },
    })

    // Open search
    await wrapper.find('.scalar-virtual-text').trigger('keydown', { key: 'f', metaKey: true })

    const search = wrapper.findComponent({ name: 'ScalarVirtualTextSearch' })
    const input = search.find('input')
    await input.setValue('foo')

    const highlights = wrapper.findAll('.scalar-virtual-text-highlight')
    expect(highlights.length).toBe(2)
    expect(highlights[0]?.text()).toBe('foo')
    expect(highlights[1]?.text()).toBe('foo')
  })

  it('does not produce overlapping matches for repeated characters', async () => {
    const wrapper = mount(ScalarVirtualText, {
      props: { text: 'aaa', searchable: true },
    })

    await wrapper.find('.scalar-virtual-text').trigger('keydown', { key: 'f', metaKey: true })

    const input = wrapper.findComponent({ name: 'ScalarVirtualTextSearch' }).find('input')
    await input.setValue('aa')

    const highlights = wrapper.findAll('.scalar-virtual-text-highlight')
    expect(highlights.length).toBe(1)
    expect(highlights[0]?.text()).toBe('aa')

    const line = wrapper.find('.scalar-virtual-text-line')
    expect(line.text()).toBe('aaa')
  })

  it('marks the first match as active', async () => {
    const wrapper = mount(ScalarVirtualText, {
      props: { text: 'aaa bbb aaa', searchable: true },
    })

    await wrapper.find('.scalar-virtual-text').trigger('keydown', { key: 'f', metaKey: true })

    const input = wrapper.findComponent({ name: 'ScalarVirtualTextSearch' }).find('input')
    await input.setValue('aaa')

    const active = wrapper.findAll('.scalar-virtual-text-highlight-active')
    expect(active.length).toBe(1)
    expect(active[0]?.text()).toBe('aaa')
  })

  it('reveals the next and previous matches in a horizontally scrolling line', async () => {
    const wrapper = mount(ScalarVirtualText, {
      props: { text: `needle ${'x'.repeat(200)} needle`, searchable: true },
    })
    try {
      const scroller = wrapper.get<HTMLElement>('.scalar-virtual-text')
      await scroller.trigger('keydown', { key: 'f', ctrlKey: true })
      const input = wrapper.get('input[aria-label="Search in text"]')
      await input.setValue('needle')

      // jsdom does not calculate the match positions from the rendered text.
      const [first, second] = wrapper.findAll('mark')
      assert(first && second)
      const container = scroller.element
      Object.defineProperty(container, 'clientWidth', { value: 100 })
      vi.spyOn(container, 'getBoundingClientRect').mockReturnValue(new DOMRect(10, 0, 100, 40))
      vi.spyOn(first.element, 'getBoundingClientRect').mockImplementation(
        () => new DOMRect(40 - container.scrollLeft, 0, 40, 20),
      )
      vi.spyOn(second.element, 'getBoundingClientRect').mockImplementation(
        () => new DOMRect(400 - container.scrollLeft, 0, 40, 20),
      )

      await input.trigger('keydown', { key: 'Enter' })
      await nextTick()
      expect(container.scrollLeft).toBe(360)

      await input.trigger('keydown', { key: 'Enter', shiftKey: true })
      await nextTick()
      expect(container.scrollLeft).toBe(0)
    } finally {
      wrapper.unmount()
    }
  })
})
