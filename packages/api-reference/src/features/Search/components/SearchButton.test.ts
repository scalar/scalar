import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import type { OpenApiDocument } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { flushPromises, mount } from '@vue/test-utils'
import Fuse from 'fuse.js'
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest'

import SearchButton from './SearchButton.vue'

const props = { eventBus: createWorkspaceEventBus(), document: undefined }

/** Mounts the button into a parent element, as the mobile header does */
const mountInParent = async (teleportModal: boolean) => {
  const parent = document.createElement('div')
  document.body.appendChild(parent)
  const wrapper = mount(SearchButton, { props: { ...props, teleportModal }, attachTo: parent })
  await flushPromises()
  return { parent, wrapper, dialog: document.querySelector('dialog') }
}

describe('SearchButton', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('renders the search modal next to the button by default', async () => {
    const { parent, wrapper, dialog } = await mountInParent(false)

    expect(dialog).not.toBeNull()
    expect(parent.contains(dialog)).toBe(true)

    wrapper.unmount()
  })

  /**
   * A native dialog does not render inside an ancestor with `display: none`, even when it is
   * open. The mobile header is hidden on wide screens, so its search modal has to live elsewhere
   * for the search hotkey to show it.
   */
  it('renders the search modal outside the parent with teleportModal', async () => {
    const { parent, wrapper, dialog } = await mountInParent(true)

    expect(dialog).not.toBeNull()
    expect(parent.contains(dialog)).toBe(false)

    wrapper.unmount()
  })

  describe('search hotkey', () => {
    /** Presses the hotkey with both modifiers, so it matches on every platform */
    const pressHotKey = async (): Promise<void> => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true, ctrlKey: true, bubbles: true }))
      await flushPromises()
    }

    const openDialogs = (): Element[] => [...document.querySelectorAll('dialog')].filter((dialog) => dialog.open)

    /**
     * jsdom does not implement `checkVisibility`, so treat any element inside a `display: none`
     * ancestor as hidden, like a browser does.
     */
    const stubCheckVisibility = (): void => {
      Element.prototype.checkVisibility = function (this: Element): boolean {
        for (let element: Element | null = this; element; element = element.parentElement) {
          if (element instanceof HTMLElement && element.style.display === 'none') {
            return false
          }
        }
        return true
      }
      onTestFinished(() => {
        // @ts-expect-error jsdom has no checkVisibility to restore
        delete Element.prototype.checkVisibility
      })
    }

    /** Mounts a button into a parent that is hidden, like the desktop sidebar below the lg breakpoint */
    const mountHidden = (extraProps: { teleportModal?: boolean } = {}) => {
      const parent = document.createElement('div')
      parent.style.display = 'none'
      document.body.appendChild(parent)
      const wrapper = mount(SearchButton, { props: { ...props, ...extraProps }, attachTo: parent })
      onTestFinished(() => wrapper.unmount())
      return { parent, wrapper }
    }

    const mountVisible = () => {
      const parent = document.createElement('div')
      document.body.appendChild(parent)
      const wrapper = mount(SearchButton, { props, attachTo: parent })
      onTestFinished(() => wrapper.unmount())
      return { parent, wrapper }
    }

    it('opens and closes the search modal', async () => {
      stubCheckVisibility()
      mountVisible()

      await pressHotKey()
      expect(openDialogs()).toHaveLength(1)

      await pressHotKey()
      expect(openDialogs()).toHaveLength(0)
    })

    it('ignores the hotkey while the button is hidden', async () => {
      stubCheckVisibility()
      mountHidden()

      await pressHotKey()

      expect(openDialogs()).toHaveLength(0)
    })

    it('opens only the visible search modal when a hidden copy of the button exists', async () => {
      stubCheckVisibility()
      mountHidden()
      const { parent } = mountVisible()

      await pressHotKey()

      const dialogs = openDialogs()
      expect(dialogs).toHaveLength(1)
      expect(parent.contains(dialogs[0]!)).toBe(true)
    })

    it('opens a teleported search modal while the button is hidden', async () => {
      stubCheckVisibility()
      const { parent } = mountHidden({ teleportModal: true })

      await pressHotKey()

      const dialogs = openDialogs()
      expect(dialogs).toHaveLength(1)
      expect(parent.contains(dialogs[0]!)).toBe(false)
    })

    it('responds to the hotkey where the browser cannot check visibility', async () => {
      mountHidden()

      await pressHotKey()

      expect(openDialogs()).toHaveLength(1)
    })
  })

  it('announces a longer indexing wait and clears the status when results arrive', async () => {
    vi.useFakeTimers()
    let time = 0
    const clock = vi.spyOn(performance, 'now').mockImplementation(() => (time += 10))
    const wrapper = mount(SearchButton, {
      props: {
        ...props,
        document: {
          openapi: '3.2.0',
          info: { title: 'Pets', version: '1.0.0' },
          'x-scalar-original-document-hash': '',
          'x-scalar-navigation': {
            type: 'document',
            id: 'pets',
            name: 'pets',
            title: 'Pets',
            children: [{ type: 'text', id: 'overview', title: 'Pets overview' }],
          },
        },
      },
      attachTo: document.body,
    })
    onTestFinished(() => {
      wrapper.unmount()
      clock.mockRestore()
      vi.useRealTimers()
    })

    await wrapper.get('button').trigger('click')
    const dialog = wrapper.get('dialog[aria-label="Search"]')
    const input = dialog.get('input[role="combobox"][aria-label="Enter search query"]')
    const status = dialog.get('[role="status"]')
    const results = dialog.get('[role="listbox"][aria-label="Reference Search Results"]')

    expect(status.text()).toBe('')
    await input.setValue('Pets overview')
    vi.advanceTimersByTime(150)
    await wrapper.vm.$nextTick()

    expect(status.text()).toBe('Building search index…')
    expect(results.attributes('aria-busy')).toBe('true')
    expect(results.find('[role="alert"]').exists()).toBe(false)

    await vi.waitFor(() => {
      expect(status.text()).toBe('')
      expect(results.attributes('aria-busy')).toBeUndefined()
      expect(results.get('[role="option"]').text()).toContain('Pets overview')
    })
  })

  it('reopens with updated suggestions without searching the previous query', async () => {
    vi.useFakeTimers()
    const makeDocument = (title: string): OpenApiDocument => ({
      openapi: '3.2.0',
      info: { title: 'Pets', version: '1.0.0' },
      'x-scalar-original-document-hash': '',
      'x-scalar-navigation': {
        type: 'document',
        id: 'pets',
        name: 'pets',
        title: 'Pets',
        children: [{ type: 'text', id: 'overview', title }],
      },
    })
    const search = vi.spyOn(Fuse.prototype, 'search')
    const wrapper = mount(SearchButton, {
      props: { ...props, document: makeDocument('Original overview') },
      attachTo: document.body,
    })
    onTestFinished(() => {
      wrapper.unmount()
      search.mockRestore()
      vi.useRealTimers()
    })

    await wrapper.get('button').trigger('click')
    const input = wrapper.get<HTMLInputElement>('input[role="combobox"]')
    await input.setValue('Original overview')
    await vi.runAllTimersAsync()
    expect(search).toHaveBeenCalledOnce()
    search.mockClear()

    await input.trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('input[role="combobox"]').exists()).toBe(false)
    await wrapper.setProps({ document: makeDocument('Updated overview') })
    await wrapper.get('button').trigger('click')
    await vi.runAllTimersAsync()

    expect(wrapper.get<HTMLInputElement>('input[role="combobox"]').element.value).toBe('')
    expect(wrapper.get('[role="option"]').text()).toContain('Updated overview')
    expect(search).not.toHaveBeenCalled()
  })
})
