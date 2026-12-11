import { grammarFor } from '@scalar/highlight/compat'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'

import ScalarMarkdown from './ScalarMarkdown.vue'

describe('ScalarMarkdown', () => {
  it('renders properly with basic markdown', () => {
    const wrapper = mount(ScalarMarkdown, {
      props: {
        value:
          '# Scalar Galaxy\n\nThe Scalar Galaxy is an example OpenAPI specification to test OpenAPI tools and libraries.',
      },
    })

    expect(wrapper.find('h1').exists()).toBe(true)
    expect(wrapper.find('h1').text()).toBe('Scalar Galaxy')
    expect(wrapper.find('p').exists()).toBe(true)
    expect(wrapper.find('p').text()).toBe(
      'The Scalar Galaxy is an example OpenAPI specification to test OpenAPI tools and libraries.',
    )
  })

  it('applies custom class', () => {
    const wrapper = mount(ScalarMarkdown, {
      props: {
        value: '# Get all planets',
        class: 'operation-description',
      },
    })

    expect(wrapper.find('div').classes()).toContain('operation-description')
  })

  describe('withAnchors functionality', () => {
    it('does not add anchors when withAnchors is false', () => {
      const wrapper = mount(ScalarMarkdown, {
        props: {
          value: "# Physical Properties\n\nDetailed information about the planet's physical characteristics.",
          withAnchors: false,
        },
      })

      const heading = wrapper.find('h1')
      expect(heading.exists()).toBe(true)
      expect(heading.attributes('id')).toBeUndefined()
    })

    it('adds anchors when withAnchors is true', () => {
      const wrapper = mount(ScalarMarkdown, {
        props: {
          value: "# Physical Properties\n\nDetailed information about the planet's physical characteristics.",
          withAnchors: true,
          transformType: 'heading',
        },
      })

      const heading = wrapper.find('h1')
      expect(heading.exists()).toBe(true)
      expect(heading.attributes('id')).toBe('physical-properties')
    })

    it('adds anchors with prefix when anchorPrefix is provided', () => {
      const wrapper = mount(ScalarMarkdown, {
        props: {
          value: '# Atmosphere Composition\n\nInformation about the atmospheric gases.',
          withAnchors: true,
          anchorPrefix: 'tag/planets/PUT/planets/{planetId}',
          transformType: 'heading',
        },
      })

      const heading = wrapper.find('h1')
      expect(heading.exists()).toBe(true)
      expect(heading.attributes('id')).toBe('tag/planets/PUT/planets/{planetId}/description/atmosphere-composition')
    })

    it('handles multiple headings with anchors', () => {
      const wrapper = mount(ScalarMarkdown, {
        props: {
          value:
            "# Planet Details\n\n## Physical Properties\n\n### Temperature Range\n\nThe planet's temperature varies significantly.",
          withAnchors: true,
          transformType: 'heading',
        },
      })

      const h1 = wrapper.find('h1')
      const h2 = wrapper.find('h2')
      const h3 = wrapper.find('h3')

      expect(h1.attributes('id')).toBe('planet-details')
      expect(h2.attributes('id')).toBe('physical-properties')
      expect(h3.attributes('id')).toBe('temperature-range')
    })

    it('handles headings with special characters in slug generation', () => {
      const wrapper = mount(ScalarMarkdown, {
        props: {
          value: '# Planet HD 40307g & Its Moons!\n\nA super-earth exoplanet.',
          withAnchors: true,
          transformType: 'heading',
        },
      })

      const heading = wrapper.find('h1')
      expect(heading.attributes('id')).toBe('planet-hd-40307g-&-its-moons!')
    })
  })

  it('resolves links to scoped headings and preserves other destinations', () => {
    const wrapper = mount(ScalarMarkdown, {
      props: {
        value: [
          '[Jump][setup] [Missing](#missing) [Other page](./other#prêt) [Explicit](#caf%C3%A9)',
          '## Prêt',
          '[setup]: #pr%C3%AAt',
          '<span id="café">Manual target</span>',
          '## Café',
        ].join('\n\n'),
        anchorPrefix: 'tag/widgets/GET/widgets',
        transformType: 'heading',
        withAnchors: true,
      },
    })

    const id = 'tag/widgets/GET/widgets/description/prêt'
    expect(wrapper.get('h2').attributes('id')).toBe(id)
    expect(wrapper.findAll('a').map((link) => link.attributes('href'))).toStrictEqual([
      `#${encodeURIComponent(id)}`,
      '#missing',
      './other#pr%C3%AAt',
      '#caf%C3%A9',
    ])
  })

  it('resolves punctuation-free links while preserving the original heading ID and fragment', () => {
    const wrapper = mount(ScalarMarkdown, {
      props: {
        value: [
          '[Install](#step-1-install) [Legacy](#step-1:-install) [Mixed case](#Step-1-Install)',
          '## Step 1: Install',
        ].join('\n\n'),
        anchorPrefix: 'widgets',
        transformType: 'heading',
        withAnchors: true,
      },
    })

    const id = 'widgets/description/step-1:-install'
    expect(wrapper.get('h2').attributes('id')).toBe(id)
    expect(wrapper.findAll('a').map((link) => link.attributes('href'))).toStrictEqual(
      Array.from({ length: 3 }, () => `#${encodeURIComponent(id)}`),
    )
  })

  it('gives repeated headings distinct IDs and leaves an existing suffixed heading at its original URL', () => {
    const wrapper = mount(ScalarMarkdown, {
      props: {
        value: [
          '[First setup](#setup) [Second setup](#setup-2) [Named setup](#setup-1) [Third setup](#setup-3)',
          '## Setup',
          '## Setup',
          '## Setup-1',
          '## Setup',
        ].join('\n\n'),
        anchorPrefix: 'widgets',
        transformType: 'heading',
        withAnchors: true,
      },
    })

    const ids = ['setup', 'setup-2', 'setup-1', 'setup-3'].map((slug) => `widgets/description/${slug}`)
    expect(wrapper.findAll('h2').map((heading) => heading.attributes('id'))).toStrictEqual(ids)
    expect(wrapper.findAll('a').map((link) => link.attributes('href'))).toStrictEqual(
      ids.map((id) => `#${encodeURIComponent(id)}`),
    )
  })

  it('preserves existing IDs and named anchors before looking for normalized heading links', () => {
    const wrapper = mount(ScalarMarkdown, {
      props: {
        value: [
          '[Manual ID](#Getting-Ready) [Named anchor](#What-Is-New)',
          '<span id="Getting-Ready">Manual target</span>',
          '<a name="What-Is-New">Named target</a>',
          '## Getting Ready',
          '## What Is New',
        ].join('\n\n'),
        anchorPrefix: 'widgets',
        transformType: 'heading',
        withAnchors: true,
      },
    })

    expect(wrapper.findAll('a[href]').map((link) => link.attributes('href'))).toStrictEqual([
      '#Getting-Ready',
      '#What-Is-New',
    ])
  })

  it('includes images when withImages is true', () => {
    const wrapper = mount(ScalarMarkdown, {
      props: {
        value:
          '![Jupiter with Great Red Spot](https://cdn.scalar.com/photos/jupiter.jpg)\n\nA gas giant with a distinctive storm.',
        withImages: true,
      },
    })

    expect(wrapper.find('img').exists()).toBe(true)
    expect(wrapper.find('img').attributes('alt')).toBe('Jupiter with Great Red Spot')
    expect(wrapper.find('img').attributes('src')).toBe('https://cdn.scalar.com/photos/jupiter.jpg')
  })

  it('parses inline markdown in HTML paragraphs', () => {
    const wrapper = mount(ScalarMarkdown, {
      props: {
        value: '<p>`Foobar`</p>',
      },
    })

    expect(wrapper.find('p').exists()).toBe(true)
    expect(wrapper.find('code').exists()).toBe(true)
    expect(wrapper.find('code').text()).toBe('Foobar')
  })

  describe('loading grammars on demand', () => {
    it('renders a code block plain first and highlights it once the grammar has loaded', async () => {
      // Grammars stay loaded for the whole file, so check nothing loaded Go already
      expect(grammarFor('go')).toBeUndefined()
      const wrapper = mount(ScalarMarkdown, { props: { value: '```go\nfunc main() {}\n```' } })

      expect(wrapper.get('code').html()).toBe('<code class="hljs language-go custom-scroll">func main() {}\n</code>')

      await vi.waitFor(() => expect(wrapper.get('code').html()).toContain('hljs-keyword'))
      expect(wrapper.get('code').text()).toBe('func main() {}')
    })

    it('renders highlighted markup on the server for a grammar that was not loaded', async () => {
      // The server render has to wait for Dart, so check nothing loaded it already
      expect(grammarFor('dart')).toBeUndefined()
      const html = await renderToString(
        createSSRApp({ render: () => h(ScalarMarkdown, { value: '```dart\nvoid main() {}\n```' }) }),
      )

      expect(html).toContain('<span class="hljs-built_in">void</span>')
    })

    it('loads the grammar for a code block in new content', async () => {
      const wrapper = mount(ScalarMarkdown, { props: { value: 'No code yet' } })

      await wrapper.setProps({ value: '```kotlin\nval answer = 42\n```' })

      await vi.waitFor(() => expect(wrapper.get('code').html()).toContain('hljs-keyword'))
    })
  })
})
