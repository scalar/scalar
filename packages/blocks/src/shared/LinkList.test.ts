import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import LinkList from './LinkList.vue'

describe('LinkList', () => {
  it('renders the slotted links with their labels', () => {
    const wrapper = mount(LinkList, {
      slots: {
        default: '<a href="/contact">Contact</a><a href="/license">License</a>',
      },
    })

    expect(wrapper.findAll('a').map((link) => link.text())).toEqual(['Contact', 'License'])
  })
})
