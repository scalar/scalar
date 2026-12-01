import { ScalarListbox } from '@scalar/components/listbox'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import Selector from './Selector.vue'

describe('Selector', () => {
  const url = 'https://{region}.example.test'
  const regionalServers = [
    { url, variables: { region: { default: 'us' } } },
    { url, variables: { region: { default: 'eu' } } },
  ]

  it.each([
    {
      servers: regionalServers,
      labels: ['https://us.example.test', 'https://eu.example.test'],
      options: ['https://us.example.test', 'https://eu.example.test'],
    },
    {
      servers: regionalServers.map((server, index) => ({ ...server, name: index === 0 ? 'US' : 'EU' })),
      labels: [`US — ${url}`, `EU — ${url}`],
      options: ['US', 'EU'],
    },
  ])('reflects the selected region in the picker button ($labels)', async ({ servers, labels, options }) => {
    const target = document.createElement('div')
    target.id = 'servers'
    document.body.append(target)
    const wrapper = mount(Selector, {
      attachTo: target,
      props: { servers, selectedServer: servers[0]!, target: target.id },
    })

    try {
      expect(
        wrapper
          .getComponent(ScalarListbox)
          .props('options')
          .map(({ label }) => label),
      ).toStrictEqual(options)
      expect(wrapper.get('button').text()).toContain(labels[0])
      await wrapper.setProps({ selectedServer: servers[1] })
      expect(wrapper.get('button').text()).toContain(labels[1])
    } finally {
      wrapper.unmount()
      target.remove()
    }
  })
})
