import { ScalarCombobox } from '@scalar/components/combobox'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import ApiReferenceToolbarConfigTheme from './ApiReferenceToolbarConfigTheme.vue'

const brand = { slug: 'brand', name: 'Brand', url: 'https://example.com/brand.css' }

type ThemeOption = { id: string; label: string }

/** The combobox is generic, so its props are typed here */
const getCombobox = (wrapper: ReturnType<typeof mount<typeof ApiReferenceToolbarConfigTheme>>) => {
  const combobox = wrapper.getComponent(ScalarCombobox)
  const props = combobox.props() as unknown as { options: ThemeOption[]; modelValue?: ThemeOption }
  return { combobox, props }
}

describe('ApiReferenceToolbarConfigTheme', () => {
  it('lists custom themes by name after the built-in themes', () => {
    const wrapper = mount(ApiReferenceToolbarConfigTheme, {
      props: { modelValue: 'default', customThemes: [brand] },
    })

    const { options } = getCombobox(wrapper).props

    expect(options.at(-1)).toMatchObject({ id: 'brand', label: 'Brand' })
    expect(options[0]).toMatchObject({ id: 'alternate', label: 'Alternate' })
  })

  it('shows a configured custom theme as the selected theme', () => {
    const wrapper = mount(ApiReferenceToolbarConfigTheme, {
      props: { modelValue: 'brand', customThemes: [brand] },
    })

    expect(getCombobox(wrapper).props.modelValue).toMatchObject({ id: 'brand' })
    expect(wrapper.text()).toContain('Brand')
  })

  it('picks a custom theme by its slug', async () => {
    const wrapper = mount(ApiReferenceToolbarConfigTheme, {
      props: { modelValue: 'default', customThemes: [brand] },
    })

    const { combobox, props } = getCombobox(wrapper)
    const option = props.options.find(({ id }) => id === 'brand')
    await combobox.vm.$emit('update:modelValue', option)

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toStrictEqual(['brand'])
  })

  it('leaves out a custom theme that reuses a built-in name', () => {
    const wrapper = mount(ApiReferenceToolbarConfigTheme, {
      props: { modelValue: 'default', customThemes: [{ ...brand, slug: 'moon', name: 'Not Moon' }] },
    })

    const { options } = getCombobox(wrapper).props

    expect(options.filter(({ id }) => id === 'moon')).toStrictEqual([expect.objectContaining({ label: 'Moon' })])
  })
})
