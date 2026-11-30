import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'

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
})
