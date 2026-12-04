import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import ScalarListbox from './ScalarListbox.vue'

describe('ScalarListbox', () => {
  it('renders properly', () => {
    const wrapper = mount(ScalarListbox, {
      props: {
        options: [
          { id: '1', label: 'Option 1' },
          { id: '2', label: 'Option 2' },
          { id: '3', label: 'Option 3' },
        ],
      },
      slots: {
        default: '<button>Button</button>',
      },
    })

    expect(wrapper.exists()).toBeTruthy()
  })

  it('moves focus into the options when opening with a click', async () => {
    const wrapper = mount(ScalarListbox, {
      attachTo: document.body,
      props: { options: [{ id: '1', label: 'Option 1' }] },
      slots: { default: '<button>Choose an option</button>' },
    })
    try {
      const trigger = wrapper.get('button')
      trigger.element.focus()
      await trigger.trigger('click')

      const options = wrapper.get('[role="listbox"]')
      expect(document.activeElement).toBe(options.element)

      await options.trigger('keydown', { key: 'Escape' })
      expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
      expect(document.activeElement).toBe(trigger.element)
    } finally {
      wrapper.unmount()
    }
  })
})
