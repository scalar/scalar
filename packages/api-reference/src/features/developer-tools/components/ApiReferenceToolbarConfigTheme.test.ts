import { ScalarCombobox } from '@scalar/components/combobox'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'

import ApiReferenceToolbarConfigTheme from './ApiReferenceToolbarConfigTheme.vue'

enableAutoUnmount(afterEach)

const brand = { slug: 'brand', name: 'Brand', url: 'https://example.com/brand.css' }

type ThemeOption = { id: string; label: string }

/** The combobox is generic, so its props are typed here */
const getComboboxProps = (wrapper: ReturnType<typeof mount<typeof ApiReferenceToolbarConfigTheme>>) => {
  const combobox = wrapper.getComponent(ScalarCombobox)
  return combobox.props() as unknown as { options: ThemeOption[]; modelValue?: ThemeOption }
}

describe('ApiReferenceToolbarConfigTheme', () => {
  it('lists custom themes by name after the built-in themes', () => {
    const wrapper = mount(ApiReferenceToolbarConfigTheme, {
      props: { modelValue: 'default', customThemes: [brand] },
    })

    const { options } = getComboboxProps(wrapper)

    expect(options.at(-1)).toMatchObject({ id: 'brand', label: 'Brand' })
    expect(options[0]).toMatchObject({ id: 'alternate', label: 'Alternate' })
  })

  it('shows a configured custom theme as the selected theme', () => {
    const wrapper = mount(ApiReferenceToolbarConfigTheme, {
      props: { modelValue: 'brand', customThemes: [brand] },
    })

    expect(getComboboxProps(wrapper).modelValue).toMatchObject({ id: 'brand' })
    expect(wrapper.text()).toContain('Brand')
  })

  it('picks a custom theme by its slug', async () => {
    const wrapper = mount(ApiReferenceToolbarConfigTheme, {
      props: { modelValue: 'default', customThemes: [brand] },
    })

    await wrapper.get('button').trigger('click')
    const brandOption = wrapper.findAll('[role="option"]').find((option) => option.text() === 'Brand')
    if (!brandOption) {
      throw new Error('Expected the Brand option in the open picker')
    }
    await brandOption.trigger('click')

    expect(wrapper.emitted('update:modelValue')).toStrictEqual([['brand']])
  })

  it('uses the slug when a theme display name is blank', async () => {
    const wrapper = mount(ApiReferenceToolbarConfigTheme, {
      props: {
        modelValue: 'brand',
        customThemes: [
          { ...brand, name: '' },
          { ...brand, slug: 'second-brand', name: '   ' },
        ],
      },
    })

    expect(wrapper.get('button').text()).toBe('brand')

    await wrapper.get('button').trigger('click')
    const labels = wrapper.findAll('[role="option"]').map((option) => option.text())

    expect(labels.slice(-2)).toStrictEqual(['brand', 'second-brand'])
  })

  it('shows Default for an unregistered theme', () => {
    const wrapper = mount(ApiReferenceToolbarConfigTheme, {
      props: { modelValue: 'missing-theme', customThemes: [brand] },
    })

    expect(wrapper.get('button').text()).toBe('Default')
  })

  it('leaves out a custom theme with a slug that is not kebab-case', async () => {
    const wrapper = mount(ApiReferenceToolbarConfigTheme, {
      props: { modelValue: 'default', customThemes: [{ ...brand, slug: 'Brand Theme' }] },
    })

    await wrapper.get('button').trigger('click')

    expect(wrapper.findAll('[role="option"]').map((option) => option.text())).not.toContain('Brand')
  })

  it('lists the first usable registration for a slug', async () => {
    const wrapper = mount(ApiReferenceToolbarConfigTheme, {
      props: {
        modelValue: 'default',
        customThemes: [
          { ...brand, url: '', name: 'No Stylesheet' },
          brand,
          { ...brand, url: '/second.css', name: 'Second Brand' },
        ],
      },
    })

    await wrapper.get('button').trigger('click')
    const labels = wrapper.findAll('[role="option"]').map((option) => option.text())

    expect(labels.filter((label) => ['No Stylesheet', 'Brand', 'Second Brand'].includes(label))).toStrictEqual([
      'Brand',
    ])
  })

  it('leaves out a custom theme that reuses a built-in name', () => {
    const wrapper = mount(ApiReferenceToolbarConfigTheme, {
      props: { modelValue: 'default', customThemes: [{ ...brand, slug: 'moon', name: 'Not Moon' }] },
    })

    const { options } = getComboboxProps(wrapper)

    expect(options.filter(({ id }) => id === 'moon')).toStrictEqual([expect.objectContaining({ label: 'Moon' })])
  })
})
