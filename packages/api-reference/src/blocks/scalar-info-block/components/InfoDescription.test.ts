import { ScalarMarkdown } from '@scalar/components/markdown'
import { createNavigation } from '@scalar/workspace-store/navigation'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import InfoDescription from './InfoDescription.vue'

describe('InfoDescription', () => {
  it('renders nothing when no description is provided', () => {
    const wrapper = mount(InfoDescription)
    expect(wrapper.find('.introduction-description').exists()).toBe(false)
  })

  it('renders markdown content when description is provided', () => {
    const wrapper = mount(InfoDescription, {
      props: {
        eventBus: null,
        description: '# Hello World',
        headingSlugGenerator: (heading) => `description/${heading.slug}`,
      },
    })
    expect(wrapper.findComponent(ScalarMarkdown).exists()).toBe(true)
    expect(wrapper.find('.introduction-description').exists()).toBe(true)
  })

  it('splits content into sections', () => {
    const wrapper = mount(InfoDescription, {
      props: {
        eventBus: null,
        description: '# Heading 1\nContent 1\n# Heading 2\nContent 2',
        headingSlugGenerator: (heading) => `description/${heading.slug}`,
      },
    })
    const sections = wrapper.findAllComponents(ScalarMarkdown)
    expect(sections).toHaveLength(4) // 2 headings + 2 content sections
  })

  it('prefixes the heading section id', () => {
    const wrapper = mount(InfoDescription, {
      props: {
        eventBus: null,
        description: '# Test Heading',
        headingSlugGenerator: (heading) => `description/${heading.slug}`,
      },
    })
    const observer = wrapper.find('[id="description/test-heading"]')
    expect(observer.exists()).toBe(true)
  })

  it('renders heading with link and assigns id from link text', () => {
    const wrapper = mount(InfoDescription, {
      props: {
        eventBus: null,
        description: '# [Click here](https://example.com)',
        headingSlugGenerator: (heading) => `description/${heading.slug}`,
      },
    })
    const section = wrapper.find('[id="description/click-here"]')
    expect(section.exists()).toBe(true)
  })

  it.each(['## The user_account_id field', '## The `getHeadings` function', '## `user_id`', '## `Array<string>`'])(
    'uses the same id as the sidebar for %s',
    (description) => {
      const navigation = createNavigation('example', {
        openapi: '3.1.0',
        info: { title: 'Example', version: '1.0.0', description },
        'x-scalar-original-document-hash': '',
      })
      const id = navigation.children?.[0]?.id

      const wrapper = mount(InfoDescription, {
        props: {
          eventBus: null,
          description,
          headingSlugGenerator: (heading) => `example/description/${heading.slug}`,
        },
      })

      expect(id).toBeDefined()
      expect(wrapper.find(`[id="${id}"]`).exists()).toBe(true)
    },
  )

  it('links across sections to a heading with a custom ID', () => {
    const wrapper = mount(InfoDescription, {
      props: {
        eventBus: null,
        description: '[Jump to setup](#getting-ready-1)\n\n## Getting Ready\n\nFirst\n\n## Getting Ready\n\nSecond',
        headingSlugGenerator: ({ slug }) => `overview-${slug}`,
      },
    })

    expect(wrapper.get('a').attributes('href')).toBe('#overview-getting-ready-1')
    expect(wrapper.get('[id="overview-getting-ready-1"]').text()).toBe('Getting Ready')
  })

  it('links to a nested heading in a section with multiple headings', () => {
    const wrapper = mount(InfoDescription, {
      props: {
        eventBus: null,
        description: '[Jump to setup](#nested-setup)\n\n> ## Quoted introduction\n>\n> ## Nested Setup',
        headingSlugGenerator: ({ slug }) => `overview-${slug}`,
      },
    })

    expect(wrapper.get('a').attributes('href')).toBe('#overview-nested-setup')
    expect(wrapper.get('[id="overview-nested-setup"]').text()).toBe('Nested Setup')
  })

  it('assigns unique ids when two headings have the same text', () => {
    const wrapper = mount(InfoDescription, {
      props: {
        eventBus: null,
        description: '# Foo\n\nContent one\n\n# Foo\n\nContent two',
        headingSlugGenerator: (heading) => `description/${heading.slug}`,
      },
    })
    const first = wrapper.find('[id="description/foo"]')
    const second = wrapper.find('[id="description/foo-1"]')
    expect(first.exists()).toBe(true)
    expect(second.exists()).toBe(true)
    expect(first.attributes('id')).not.toBe(second.attributes('id'))
  })
})
