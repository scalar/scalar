import { useModal } from '@scalar/components/modal'
import { stubDialogApi } from '@scalar/helpers/testing/stub-dialog'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'

import ModalClientContainer from '@/v2/components/modals/ModalClientContainer.vue'

enableAutoUnmount(afterEach)

let restoreDialogApi: () => void

/**
 * jsdom has no top layer, focus handling or layout. Opening, dismissing and focus in a real browser are
 * covered by packages/api-reference/test/features/client-modal.e2e.ts
 */
describe('ModalClientContainer', () => {
  beforeEach(() => {
    restoreDialogApi = stubDialogApi()
  })

  afterEach(() => {
    restoreDialogApi()
  })

  const render = () => {
    const modalState = useModal()
    const wrapper = mount(ModalClientContainer, {
      attachTo: document.body,
      attrs: { lang: 'de', dir: 'ltr' },
      props: { modalState },
      slots: { default: '<input aria-label="Draft" />' },
    })
    return { modalState, wrapper, dialog: wrapper.get('dialog') }
  }

  it('opens and closes the dialog with the modal state', async () => {
    const { modalState, dialog } = render()
    expect(dialog.element.open).toBe(false)

    modalState.show()
    await nextTick()
    expect(dialog.element.open).toBe(true)

    modalState.hide()
    await nextTick()
    expect(dialog.element.open).toBe(false)
  })

  it('names the dialog and passes attributes on to it', () => {
    const { dialog } = render()

    expect(dialog.attributes('aria-label')).toBe('API Client')
    expect(dialog.attributes('lang')).toBe('de')
    expect(dialog.attributes('dir')).toBe('ltr')
  })

  it('keeps the client mounted across closing and reopening', async () => {
    const { modalState, wrapper } = render()
    modalState.show()
    await nextTick()
    const input = wrapper.get('input')
    await input.setValue('Kept')

    modalState.hide()
    await nextTick()
    modalState.show()
    await nextTick()

    const reopenedInput = wrapper.get('input')
    expect(reopenedInput.element).toBe(input.element)
    expect(reopenedInput.element.value).toBe('Kept')
  })

  it('emits dismiss on Escape', async () => {
    const { modalState, wrapper } = render()
    modalState.show()
    await nextTick()

    const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    wrapper.get('input').element.dispatchEvent(event)

    expect(wrapper.emitted('dismiss')).toStrictEqual([[event]])
  })

  // A page may animate the client away before it closes (see `dismiss` in create-api-client-modal.ts)
  it('stays open after a dismissal until the modal state closes it', async () => {
    const { modalState, wrapper, dialog } = render()
    modalState.show()
    await nextTick()

    await wrapper.get('input').trigger('keydown', { key: 'Escape' })
    await nextTick()

    expect(wrapper.emitted('dismiss')).toHaveLength(1)
    expect(dialog.element.open).toBe(true)

    modalState.hide()
    await nextTick()

    expect(dialog.element.open).toBe(false)
  })

  it('stays open when something inside already handled Escape', async () => {
    const { modalState, wrapper } = render()
    modalState.show()
    await nextTick()

    const input = wrapper.get('input')
    input.element.addEventListener('keydown', (event) => event.preventDefault())
    await input.trigger('keydown', { key: 'Escape' })

    expect(wrapper.emitted('dismiss')).toBeUndefined()
  })
})
