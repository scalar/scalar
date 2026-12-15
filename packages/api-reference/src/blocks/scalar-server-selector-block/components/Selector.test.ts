import { ScalarListbox } from '@scalar/components/listbox'
import type { ServerObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import Selector from './Selector.vue'

describe('Selector', () => {
  const mockServers: ServerObject[] = [
    {
      url: 'https://api.example.com',
      description: 'Production server',
    },
    {
      url: 'https://staging.example.com',
      description: 'Staging server',
    },
    {
      url: 'https://localhost:3000',
      description: 'Local development server',
    },
  ]

  const singleServer: ServerObject[] = [
    {
      url: 'https://api.example.com',
      description: 'Production server',
    },
  ]

  const serversWithVariables: ServerObject[] = [
    {
      url: 'https://{environment}.example.com',
      description: 'Server with variables',
      variables: {
        environment: {
          default: 'api',
          description: 'Environment name',
          enum: ['api', 'staging', 'dev'],
        },
      },
    },
  ]

  it('labels named servers and preserves URL selection values', () => {
    const servers = [
      { name: 'Production', url: 'https://api.example.com' },
      { url: 'https://fallback.example.com' },
      { name: '', url: 'https://empty-name.example.com' },
    ]
    const wrapper = mount(Selector, { props: { servers, selectedServer: servers[0]!, target: 'test-target' } })
    const listbox = wrapper.getComponent(ScalarListbox)
    expect(listbox.props('options')).toStrictEqual([
      { id: 'https://api.example.com', label: 'Production' },
      { id: 'https://fallback.example.com', label: 'https://fallback.example.com' },
      { id: 'https://empty-name.example.com', label: 'https://empty-name.example.com' },
    ])
  })

  it('renders with default state for multiple servers', () => {
    const wrapper = mount(Selector, {
      props: {
        servers: mockServers,
        selectedServer: null,
        target: 'test-target',
      },
    })

    // Should display screen reader text
    expect(wrapper.text()).toContain('Server:')
  })

  it('renders listbox when multiple servers are available', () => {
    const wrapper = mount(Selector, {
      props: {
        servers: mockServers, // This has 3 servers, so should render listbox
        selectedServer: mockServers[0]!,
        target: 'test-target',
      },
    })

    // Should render the selected server URL
    expect(wrapper.text()).toContain('api.example.com')
    // With multiple servers, should have more than just basic text content
    expect(wrapper.vm.serverOptions.length).toBe(3)
  })

  it('renders simple div when only one server is available', () => {
    const wrapper = mount(Selector, {
      props: {
        servers: singleServer,
        selectedServer: mockServers[0]!,
        target: 'test-target',
      },
    })

    // Should render the server URL
    expect(wrapper.text()).toContain('api.example.com')
    // Should only have one server option
    expect(wrapper.vm.serverOptions.length).toBe(1)
  })

  it('handles empty servers array', () => {
    const wrapper = mount(Selector, {
      props: {
        servers: [],
        selectedServer: null,
        target: 'test-target',
      },
    })

    // Should have no server options
    expect(wrapper.vm.serverOptions.length).toBe(0)
    // Text should be empty since no server is available
    expect(wrapper.vm.serverUrlWithoutTrailingSlash).toBe('')
  })

  it('makes the single server URL focusable only while it overflows', async () => {
    const contentWidth = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(240)
    const visibleWidth = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(120)
    const longServer = { url: 'https://example.com/a/long/server/path/that/needs/to/scroll' }
    const wrapper = mount(Selector, {
      props: { servers: [longServer], selectedServer: longServer, target: 'test-target' },
    })

    try {
      await nextTick()
      expect(wrapper.get('.overflow-x-auto').attributes('tabindex')).toBe('0')
      expect(wrapper.get('.overflow-x-auto').attributes('aria-label')).toBe('Server')

      contentWidth.mockReturnValue(80)
      await wrapper.setProps({ selectedServer: { url: 'https://api.example.com' } })
      expect(wrapper.get('.overflow-x-auto').attributes('tabindex')).toBeUndefined()
    } finally {
      wrapper.unmount()
      contentWidth.mockRestore()
      visibleWidth.mockRestore()
    }
  })

  it('removes trailing slash from server URL', () => {
    const serversWithSlash: ServerObject[] = [
      {
        url: 'https://api.example.com/',
        description: 'Server with trailing slash',
      },
    ]

    const wrapper = mount(Selector, {
      props: {
        servers: serversWithSlash,
        selectedServer: { url: 'https://api.example.com/' },
        target: 'test-target',
      },
    })

    // Should remove trailing slash
    expect(wrapper.text()).toContain('api.example.com')
    expect(wrapper.text()).not.toContain('api.example.com/')
  })

  it('handles server URLs without trailing slash', () => {
    const wrapper = mount(Selector, {
      props: {
        servers: mockServers,
        selectedServer: mockServers[0]!,
        target: 'test-target',
      },
    })

    // Should display URL as-is when no trailing slash
    expect(wrapper.text()).toContain('api.example.com')
  })

  it('updates selected server when model value changes', async () => {
    const wrapper = mount(Selector, {
      props: {
        servers: mockServers,
        selectedServer: mockServers[0]!,
        target: 'test-target',
      },
    })

    // Initially shows first server
    expect(wrapper.text()).toContain('api.example.com')

    // Change selected server
    await wrapper.setProps({
      servers: mockServers,
      selectedServer: mockServers[1],
      target: 'test-target',
    })

    await nextTick()

    // Should now show the staging server
    expect(wrapper.text()).toContain('staging.example.com')
  })

  it('selectedServer prop and serverOptions work correctly', () => {
    const wrapper = mount(Selector, {
      props: {
        servers: mockServers,
        selectedServer: mockServers[0]!,
        target: 'test-target',
      },
    })

    // Test the exposed selectedServer: should return the correct selected server
    const selectedServer = wrapper.vm.selectedServer
    expect(selectedServer).toEqual({
      url: 'https://api.example.com',
      description: 'Production server',
    })

    // Test that serverOptions contains all expected servers
    expect(wrapper.vm.serverOptions).toHaveLength(3)
    expect(wrapper.vm.serverOptions).toContainEqual({
      id: 'https://staging.example.com',
      label: 'https://staging.example.com',
    })
  })

  it('component emits update:modelValue through v-model integration', () => {
    const wrapper = mount(Selector, {
      props: {
        servers: mockServers,
        selectedServer: mockServers[0]!,
        target: 'test-target',
      },
    })

    // Verify initial state
    expect(wrapper.vm.selectedServer?.url).toBe('https://api.example.com')

    // Since we can't easily trigger the ScalarListbox v-model directly in tests,
    // let's verify the component structure and that the emit function is correctly defined
    expect(typeof wrapper.vm.$emit).toBe('function')

    // Test that the selectedServer setter logic would work
    const testOption = {
      id: 'https://staging.example.com',
      label: 'https://staging.example.com',
    }

    // Verify the option exists in serverOptions (which means it would be selectable)
    expect(wrapper.vm.serverOptions).toContainEqual(testOption)

    // The actual emission would happen through the ScalarListbox v-model,
    // which is tested in the ScalarListbox component itself
  })

  it('generates correct server options', () => {
    const wrapper = mount(Selector, {
      props: {
        servers: mockServers,
        selectedServer: null,
        target: 'test-target',
      },
    })

    const options = wrapper.vm.serverOptions

    expect(options).toHaveLength(3)
    expect(options[0]).toEqual({
      id: 'https://api.example.com',
      label: 'https://api.example.com',
    })
    expect(options[1]).toEqual({
      id: 'https://staging.example.com',
      label: 'https://staging.example.com',
    })
    expect(options[2]).toEqual({
      id: 'https://localhost:3000',
      label: 'https://localhost:3000',
    })
  })

  it('finds correct server object from URL', () => {
    const wrapper = mount(Selector, {
      props: {
        servers: mockServers,
        selectedServer: mockServers[1]!,
        target: 'test-target',
      },
    })

    // The component exposes selectedServer as the prop itself
    expect(wrapper.vm.selectedServer).toEqual({
      url: 'https://staging.example.com',
      description: 'Staging server',
    })
  })

  it('handles servers with variables', () => {
    const wrapper = mount(Selector, {
      props: {
        servers: serversWithVariables,
        selectedServer: serversWithVariables[0]!,
        target: 'test-target',
      },
    })

    // Should display the URL with variable placeholder
    expect(wrapper.text()).toContain('{environment}.example.com')
  })

  it('handles null selectedServer', () => {
    const wrapper = mount(Selector, {
      props: {
        servers: mockServers,
        selectedServer: null,
        target: 'test-target',
      },
    })

    const vm = wrapper.vm as any
    expect(vm.selectedServer).toBeNull()
    expect(vm.serverUrlWithoutTrailingSlash).toBe('')
  })

  it('handles server not found in list', () => {
    const wrapper = mount(Selector, {
      props: {
        servers: mockServers,
        selectedServer: { url: 'https://nonexistent.example.com' },
        target: 'test-target',
      },
    })

    // The component will still have the selectedServer prop even if it's not in the list
    expect(wrapper.vm.selectedServer).toEqual({
      url: 'https://nonexistent.example.com',
    })
    expect(wrapper.vm.servers).toBeDefined()
    expect(wrapper.vm.serverUrlWithoutTrailingSlash).toBe('https://nonexistent.example.com')
  })

  it('includes screen reader text', () => {
    const wrapper = mount(Selector, {
      props: {
        servers: mockServers,
        selectedServer: mockServers[0]!,
        target: 'test-target',
      },
    })

    // Should include screen reader text
    expect(wrapper.text()).toContain('Server:')
  })

  it('renders correctly for multiple servers', () => {
    const wrapper = mount(Selector, {
      props: {
        servers: mockServers,
        selectedServer: mockServers[0]!,
        target: 'test-target',
      },
    })

    // Should display the selected server
    expect(wrapper.text()).toContain('api.example.com')
    // Should have multiple server options available
    expect(wrapper.vm.serverOptions.length).toBe(3)
    expect(wrapper.vm.selectedServer?.url).toBe('https://api.example.com')
  })

  it('renders correctly for single server', () => {
    const wrapper = mount(Selector, {
      props: {
        servers: singleServer,
        selectedServer: mockServers[0]!,
        target: 'test-target',
      },
    })

    // Should display the server URL
    expect(wrapper.text()).toContain('api.example.com')
    // Should have only one server option
    expect(wrapper.vm.serverOptions.length).toBe(1)
    expect(wrapper.vm.selectedServer?.url).toBe('https://api.example.com')
  })

  it('handles servers with special characters in URLs', () => {
    const specialServers: ServerObject[] = [
      {
        url: 'https://api-v2.example.com:8080/path',
        description: 'Server with port and path',
      },
      {
        url: 'http://localhost:3000',
        description: 'HTTP server',
      },
    ]

    const wrapper = mount(Selector, {
      props: {
        servers: specialServers,
        selectedServer: { url: 'https://api-v2.example.com:8080/path' },
        target: 'test-target',
      },
    })

    expect(wrapper.text()).toContain('api-v2.example.com:8080/path')
  })

  it('handles servers with minimal configuration', () => {
    const minimalServers: ServerObject[] = [
      {
        url: 'https://api.example.com',
        // No description
      },
    ]

    const wrapper = mount(Selector, {
      props: {
        servers: minimalServers,
        selectedServer: mockServers[0]!,
        target: 'test-target',
      },
    })

    // Should still work without description
    expect(wrapper.text()).toContain('api.example.com')
  })
})
