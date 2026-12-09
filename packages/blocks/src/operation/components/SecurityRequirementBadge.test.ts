import { disableConsoleError, disableConsoleWarn } from '@scalar/helpers/testing/console-spies'
import { sleep } from '@scalar/helpers/testing/sleep'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'

import type { RequiredSecurity } from '../helpers/get-required-security'
import SecurityRequirementBadge from './SecurityRequirementBadge.vue'

/** Single group, two AND-combined schemes */
const requiredAndGroup: RequiredSecurity = {
  state: 'required',
  requirements: [
    {
      schemes: [
        { name: 'oauth2', scheme: { type: 'oauth2', flows: {} }, scopes: ['read:items', 'write:items'] },
        { name: 'apiKey', scheme: { type: 'apiKey', name: 'X-API-Key', in: 'header' }, scopes: [] },
      ],
    },
  ],
}

/** Two OR alternatives, each with a single scheme */
const requiredOrAlternatives: RequiredSecurity = {
  state: 'required',
  requirements: [
    { schemes: [{ name: 'bearerAuth', scheme: { type: 'http', scheme: 'bearer' }, scopes: [] }] },
    { schemes: [{ name: 'apiKey', scheme: { type: 'apiKey', name: 'X-API-Key', in: 'header' }, scopes: [] }] },
  ],
}

/** Single group, single scheme */
const optional: RequiredSecurity = {
  state: 'optional',
  requirements: [{ schemes: [{ name: 'bearerAuth', scheme: { type: 'http', scheme: 'bearer' }, scopes: [] }] }],
}

const none: RequiredSecurity = { state: 'none', requirements: [] }

/** Mount and open the popover by clicking the badge button. Returns wrapper and cleanup fn. */
const mountAndOpen = async (requiredSecurity: RequiredSecurity) => {
  disableConsoleError()
  disableConsoleWarn()

  const wrapper = mount(SecurityRequirementBadge, {
    props: { requiredSecurity },
    attachTo: document.body,
  })

  await wrapper.find('.security-requirement-badge').trigger('click')
  await nextTick()

  return wrapper
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('SecurityRequirementBadge', () => {
  it('renders nothing when state is none', () => {
    const wrapper = mount(SecurityRequirementBadge, { props: { requiredSecurity: none } })
    expect(wrapper.find('.security-requirement-badge').exists()).toBe(false)
    wrapper.unmount()
  })

  it('renders "Auth Required" badge for required state', () => {
    const wrapper = mount(SecurityRequirementBadge, {
      props: { requiredSecurity: requiredAndGroup },
      attachTo: document.body,
    })
    expect(wrapper.find('.security-requirement-badge').text()).toContain('Auth Required')
    wrapper.unmount()
  })

  it('does not mount the floating wrapper while closed, and mounts it with the panel on hover', async () => {
    disableConsoleError()
    disableConsoleWarn()

    const wrapper = mount(SecurityRequirementBadge, {
      props: { requiredSecurity: requiredAndGroup },
      attachTo: document.body,
    })

    // Before the fix, ScalarFloating rendered an empty 0px floating wrapper
    // while closed, which Floating UI positioned at that width; the panel
    // then grew past the viewport on hover until the next autoUpdate.
    expect(document.querySelector('.z-context')).toBeNull()
    expect(document.querySelector('[role="dialog"]')).toBeNull()

    await wrapper.find('.security-requirement-badge').trigger('mouseenter')
    await nextTick()

    expect(document.querySelector('.z-context')).not.toBeNull()
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()

    wrapper.unmount()
  })

  it('renders "Auth Optional" badge for optional state', () => {
    const wrapper = mount(SecurityRequirementBadge, {
      props: { requiredSecurity: optional },
      attachTo: document.body,
    })
    expect(wrapper.find('.security-requirement-badge').text()).toContain('Auth Optional')
    wrapper.unmount()
  })

  it('shows "all of:" header when a single group requires multiple AND schemes', async () => {
    const wrapper = await mountAndOpen(requiredAndGroup)
    const text = document.body.textContent ?? ''
    expect(text).toContain('all of:')
    expect(text).toContain('oauth2')
    expect(text).toContain('apiKey')
    wrapper.unmount()
  })

  it('shows "one of:" header when there are multiple OR alternatives', async () => {
    const wrapper = await mountAndOpen(requiredOrAlternatives)
    const text = document.body.textContent ?? ''
    expect(text).toContain('one of:')
    expect(text).toContain('bearerAuth')
    expect(text).toContain('apiKey')
    wrapper.unmount()
  })

  it('shows a separate authentication heading for a single scheme, no list qualifier', async () => {
    const wrapper = await mountAndOpen(optional)
    const text = document.body.textContent ?? ''
    expect(text).toContain('Authentication optional')
    expect(text).toContain('bearerAuth')
    expect(text).not.toContain('one of:')
    expect(text).not.toContain('all of:')
    wrapper.unmount()
  })

  it('separates the required heading from cookie authentication details', async () => {
    const wrapper = await mountAndOpen({
      state: 'required',
      requirements: [
        {
          schemes: [
            {
              name: 'AuthRequired',
              scheme: { type: 'apiKey', in: 'cookie', name: 'access_token', description: 'A JWT token.' },
              scopes: [],
            },
          ],
        },
      ],
    })

    const dialog = document.querySelector('[role="dialog"]')
    expect(dialog?.getAttribute('aria-label')).toBe('Authentication required')
    expect(dialog?.textContent).toContain('AuthRequired')
    expect(dialog?.textContent).toContain('API key')
    expect(dialog?.textContent).toContain('Send the API key in the “access_token” cookie.')
    expect(dialog?.textContent).toContain('A JWT token.')
    expect(dialog?.textContent).not.toContain('Requires AuthRequired apiKey')
    wrapper.unmount()
  })

  it('identifies an AND group inside OR alternatives', async () => {
    const wrapper = await mountAndOpen({
      state: 'required',
      requirements: [...requiredAndGroup.requirements, requiredOrAlternatives.requirements[0]!],
    })

    const text = document.body.textContent ?? ''
    expect(text).toContain('one of:')
    expect(text).toContain('all of:')
    expect(text).toContain('read:items')
    expect(text).toContain('write:items')
    expect(text).toContain('X-API-Key')
    wrapper.unmount()
  })

  it('returns focus to the badge when Escape dismisses a focused description link', async () => {
    const wrapper = await mountAndOpen({
      state: 'required',
      requirements: [
        {
          schemes: [
            {
              name: 'AuthRequired',
              scheme: {
                type: 'apiKey',
                in: 'cookie',
                name: 'access_token',
                description: '[Authentication guide](https://example.com/auth)',
              },
              scopes: [],
            },
          ],
        },
      ],
    })
    const link = document.querySelector<HTMLAnchorElement>('[role="dialog"] a')
    expect(link?.textContent).toBe('Authentication guide')
    link!.focus()
    expect(document.activeElement).toBe(link)

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()

    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(document.activeElement).toBe(wrapper.get('button').element)
    wrapper.unmount()
  })

  it('does not bubble clicks to an enclosing click handler (e.g. DisclosureButton)', async () => {
    disableConsoleError()
    disableConsoleWarn()

    // Create an enclosing element with a click listener to simulate the accordion's DisclosureButton.
    const enclosing = document.createElement('div')
    const enclosingClick = vi.fn()
    enclosing.addEventListener('click', enclosingClick)
    document.body.appendChild(enclosing)

    const wrapper = mount(SecurityRequirementBadge, {
      props: { requiredSecurity: requiredAndGroup },
      attachTo: enclosing,
    })

    const button = wrapper.find<HTMLButtonElement>('.security-requirement-badge')
    expect(button.exists()).toBe(true)
    // Sanity: the button is inside the enclosing element in the DOM tree.
    expect(enclosing.contains(button.element)).toBe(true)

    await button.trigger('click')
    await nextTick()

    expect(enclosingClick).not.toHaveBeenCalled()

    // Popover content still renders — confirms stopPropagation did not swallow Headless UI's handler.
    expect(document.body.textContent).toContain('Requires')

    wrapper.unmount()
    enclosing.remove()
  })

  it('does not bubble panel clicks to an enclosing click handler', async () => {
    disableConsoleError()
    disableConsoleWarn()

    // The floating panel is not teleported, so it renders inside the accordion's
    // DisclosureButton. A click on it (selecting text, or during the close delay)
    // must not bubble up and toggle the operation.
    const enclosing = document.createElement('div')
    const enclosingClick = vi.fn()
    enclosing.addEventListener('click', enclosingClick)
    document.body.appendChild(enclosing)

    const wrapper = mount(SecurityRequirementBadge, {
      props: { requiredSecurity: requiredAndGroup },
      attachTo: enclosing,
    })

    // Open on hover, then click an element inside the rendered panel.
    await wrapper.find('.security-requirement-badge').trigger('mouseenter')
    await nextTick()

    const panel = enclosing.querySelector('[role="dialog"]')
    expect(panel).not.toBeNull()

    panel!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await nextTick()

    expect(enclosingClick).not.toHaveBeenCalled()

    wrapper.unmount()
    enclosing.remove()
  })

  it('opens the popover on hover', async () => {
    disableConsoleError()
    disableConsoleWarn()

    const wrapper = mount(SecurityRequirementBadge, {
      props: { requiredSecurity: requiredAndGroup },
      attachTo: document.body,
    })

    await wrapper.find('.security-requirement-badge').trigger('mouseenter')
    await nextTick()

    expect(document.body.textContent).toContain('Requires')

    wrapper.unmount()
  })

  it('stays open when the click of a hover gesture immediately follows', async () => {
    disableConsoleError()
    disableConsoleWarn()

    const wrapper = mount(SecurityRequirementBadge, {
      props: { requiredSecurity: requiredAndGroup },
      attachTo: document.body,
    })

    const badge = wrapper.find('.security-requirement-badge')
    // A single pointer gesture fires mouseenter (opens) then click.
    await badge.trigger('mouseenter')
    await nextTick()
    await badge.trigger('click')
    await nextTick()

    // The click must not toggle the freshly hover-opened popover back closed.
    expect(document.body.textContent).toContain('Requires')

    wrapper.unmount()
  })

  it('closes the popover after the pointer leaves', async () => {
    disableConsoleError()
    disableConsoleWarn()

    const wrapper = mount(SecurityRequirementBadge, {
      props: { requiredSecurity: requiredAndGroup },
      attachTo: document.body,
    })

    const badge = wrapper.find('.security-requirement-badge')
    await badge.trigger('mouseenter')
    await nextTick()
    expect(document.body.textContent).toContain('Requires')

    await badge.trigger('mouseleave')
    // The close is deferred so the pointer can travel onto the panel.
    await sleep(150)
    await nextTick()

    expect(document.body.textContent).not.toContain('Requires')

    wrapper.unmount()
  })

  it('keeps a click-pinned popover open when the pointer leaves', async () => {
    disableConsoleError()
    disableConsoleWarn()

    const wrapper = mount(SecurityRequirementBadge, {
      props: { requiredSecurity: requiredAndGroup },
      attachTo: document.body,
    })

    const badge = wrapper.find('.security-requirement-badge')
    await badge.trigger('click')
    await nextTick()
    expect(document.body.textContent).toContain('Requires')

    // A pinned popover ignores the pointer leaving, unlike a hover-opened one.
    await badge.trigger('mouseleave')
    await sleep(150)
    await nextTick()

    expect(document.body.textContent).toContain('Requires')

    wrapper.unmount()
  })

  it('toggles closed on a second click', async () => {
    const wrapper = await mountAndOpen(requiredAndGroup)
    expect(document.body.textContent).toContain('Requires')

    await wrapper.find('.security-requirement-badge').trigger('click')
    await nextTick()

    expect(document.body.textContent).not.toContain('Requires')

    wrapper.unmount()
  })

  it('reopens on click after being dismissed with Escape', async () => {
    disableConsoleError()
    disableConsoleWarn()

    const wrapper = mount(SecurityRequirementBadge, {
      props: { requiredSecurity: requiredAndGroup },
      attachTo: document.body,
    })

    const badge = wrapper.find('.security-requirement-badge')

    // Open on hover, then dismiss with Escape.
    await badge.trigger('mouseenter')
    await nextTick()
    expect(document.body.textContent).toContain('Requires')

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await nextTick()
    expect(document.body.textContent).not.toContain('Requires')

    // The very next click must open it again — no stale guard swallowing it.
    await badge.trigger('click')
    await nextTick()
    expect(document.body.textContent).toContain('Requires')

    wrapper.unmount()
  })

  describe('with the panel at the end of the page', () => {
    /** A scheme whose description links to a guide, the one control a panel can hold */
    const withGuides = (...guides: string[]): RequiredSecurity => ({
      state: 'required',
      requirements: [
        {
          schemes: [
            {
              name: 'apiKey',
              scheme: {
                type: 'apiKey',
                in: 'header',
                name: 'X-API-Key',
                description: guides.map((guide) => `[${guide}](https://example.com/${guide})`).join(' and '),
              },
              scopes: [],
            },
          ],
        },
      ],
    })

    /** Mounts the badge in a container of its own, and opens the panel with a click */
    const mountInContainer = async (requiredSecurity: RequiredSecurity, teleport: boolean) => {
      disableConsoleError()
      disableConsoleWarn()

      const container = document.createElement('div')
      document.body.append(container)
      const wrapper = mount(SecurityRequirementBadge, {
        props: { requiredSecurity, teleport },
        attachTo: container,
      })
      await wrapper.find('.security-requirement-badge').trigger('click')
      await sleep(0)
      await nextTick()

      return { container, wrapper, trigger: wrapper.get<HTMLButtonElement>('button').element }
    }

    /** Presses Tab on an element, and tells whether the browser would still move focus itself */
    const pressTab = (element: Element, shiftKey = false): boolean =>
      element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true, cancelable: true }))

    const links = (): HTMLAnchorElement[] =>
      Array.from(document.querySelectorAll<HTMLAnchorElement>('[role="dialog"] a'))

    it('opens the panel outside the container of the badge', async () => {
      const { container, wrapper } = await mountInContainer(withGuides('Guide'), true)

      const panel = document.querySelector('[role="dialog"]')
      expect(panel).not.toBeNull()
      expect(container.contains(panel)).toBe(false)
      wrapper.unmount()
    })

    it('passes Tab from the badge into the open panel, and on past its last link', async () => {
      const { wrapper, trigger } = await mountInContainer(withGuides('Setup', 'Scopes'), true)
      const [first, last] = links()

      trigger.focus()
      expect(pressTab(trigger)).toBe(false)
      expect(document.activeElement).toBe(first)

      // Back to the badge from the first link, with the panel still open
      expect(pressTab(first!, true)).toBe(false)
      expect(document.activeElement).toBe(trigger)
      expect(trigger.getAttribute('aria-expanded')).toBe('true')

      // Past the last link the browser moves on from the badge, and the panel closes
      last!.focus()
      expect(pressTab(last!)).toBe(true)
      expect(document.activeElement).toBe(trigger)
      await nextTick()
      expect(trigger.getAttribute('aria-expanded')).toBe('false')
      wrapper.unmount()
    })

    it('leaves Tab to the browser when the panel has no links', async () => {
      const { wrapper, trigger } = await mountInContainer(requiredAndGroup, true)

      trigger.focus()
      expect(pressTab(trigger)).toBe(true)
      expect(document.activeElement).toBe(trigger)
      wrapper.unmount()
    })

    it('leaves Tab to the browser when the panel follows the badge in the page', async () => {
      const { container, wrapper, trigger } = await mountInContainer(withGuides('Guide'), false)

      expect(container.contains(document.querySelector('[role="dialog"]'))).toBe(true)
      trigger.focus()
      expect(pressTab(trigger)).toBe(true)
      expect(document.activeElement).toBe(trigger)
      wrapper.unmount()
    })
  })
})
