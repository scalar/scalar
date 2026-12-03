import { ScalarCombobox } from '@scalar/components/combobox'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import { PLUGIN_MANAGER_SYMBOL } from '@/plugins/hooks/usePluginManager'
import { createPluginManager } from '@/plugins/plugin-manager'

import ApiReferenceToolbarConfigTheme from './ApiReferenceToolbarConfigTheme.vue'

// The global test setup replaces the plugin manager with an empty one; these tests need the real one.
vi.mock('@/plugins/hooks/usePluginManager', async (importOriginal) => await importOriginal())

type Option = { id: string; label: string }

const pluginManager = createPluginManager({
  plugins: [
    () => ({
      name: 'acme-themes',
      extensions: [],
      themes: [
        { slug: 'acme', name: 'Acme', theme: '.light-mode { --scalar-color-accent: #0f766e; }' },
        { slug: 'contrast', name: 123, theme: '.light-mode {}' } as never,
      ],
    }),
  ],
})

const mountPicker = (modelValue?: string) =>
  mount(ApiReferenceToolbarConfigTheme, {
    props: { modelValue },
    global: { provide: { [PLUGIN_MANAGER_SYMBOL]: pluginManager } },
  })

/** `ScalarCombobox` is generic, so read its props through a plain shape */
const comboboxProps = (wrapper: ReturnType<typeof mountPicker>) =>
  wrapper.getComponent(ScalarCombobox).props() as { options: Option[]; modelValue?: Option }

describe('ApiReferenceToolbarConfigTheme', () => {
  it('lists themes registered by plugins before the built-in themes', () => {
    const { options } = comboboxProps(mountPicker())

    expect(options[0]).toMatchObject({ id: 'acme', label: 'Acme' })
    expect(options.map(({ id }) => id)).toContain('moon')
    expect(options.map(({ id }) => id)).not.toContain('none')
  })

  it('shows a registered theme when it is selected', () => {
    expect(comboboxProps(mountPicker('acme')).modelValue).toMatchObject({ id: 'acme' })
  })

  it('uses the slug as the label when a JavaScript plugin provides a non-string name', () => {
    const { options } = comboboxProps(mountPicker())
    expect(options.find(({ id }) => id === 'contrast')?.label).toBe('contrast')
  })

  it('shows the default theme for a theme nobody registered', () => {
    expect(comboboxProps(mountPicker('typo')).modelValue).toMatchObject({ id: 'default' })
    expect(comboboxProps(mountPicker('none')).modelValue).toMatchObject({ id: 'default' })
  })

  it('emits the slug when a registered theme is picked', async () => {
    const wrapper = mountPicker('default')
    const combobox = wrapper.getComponent(ScalarCombobox)
    const acme = comboboxProps(wrapper).options.find(({ id }) => id === 'acme')

    await combobox.vm.$emit('update:modelValue', acme)

    expect(wrapper.emitted('update:modelValue')).toEqual([['acme']])
  })
})
