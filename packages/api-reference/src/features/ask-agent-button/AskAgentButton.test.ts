import { enableConsoleError, enableConsoleWarn } from '@scalar/helpers/testing/console-spies'
import { type VueWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { computed, ref } from 'vue'

import { AGENT_CONTEXT_SYMBOL, type useAgent } from '@/hooks/use-agent'

import AskAgentButton from './AskAgentButton.vue'

enableAutoUnmount(afterEach)

/** How long the pointer rests on the action before its tooltip shows, in milliseconds */
const TOOLTIP_DELAY = 300

/**
 * What the API reference provides once Ask AI is enabled. It is written out here because `useAgent`
 * also keeps its state in a module variable, which would turn Ask AI on for every later test.
 */
const createAgent = (): ReturnType<typeof useAgent> => ({
  showAgent: ref(false),
  agentEnabled: computed(() => true),
  prefilledMessage: ref(''),
  openAgent: vi.fn(),
  closeAgent: () => undefined,
  toggleAgent: () => undefined,
})

/** Focus and `:focus-within` only work on elements in the document */
const mountButton = (agent = createAgent(), attachTo: Element = document.body): VueWrapper =>
  mount(AskAgentButton, {
    attachTo,
    global: { provide: { [AGENT_CONTEXT_SYMBOL as symbol]: agent } },
  })

/** The control named "Ask AI Agent", which is the field the question is typed in */
const getField = (wrapper: VueWrapper): HTMLInputElement => {
  const field = wrapper.get('[aria-label="Ask AI Agent"]').element

  if (!(field instanceof HTMLInputElement)) {
    throw new Error('"Ask AI Agent" names something other than a text field')
  }

  return field
}

/** Types a question into the field */
const typeQuestion = async (field: HTMLInputElement, question: string): Promise<void> => {
  field.value = question
  field.dispatchEvent(new Event('input'))
  await flushPromises()
}

/** The text of the tooltip, which every tooltip on the page shares */
const getTooltipText = (): string => document.getElementById('scalar-tooltip')?.textContent ?? ''

/**
 * Moves the pointer onto an element from somewhere outside the action. A browser tells every element
 * the pointer enters with a `mouseenter` of its own, outermost first, as the event does not bubble.
 * jsdom has no layout, so the element has to be the one a browser would find under the pointer.
 */
const movePointerOnto = (wrapper: VueWrapper, element: Element): void => {
  const entered: Element[] = []

  for (let node: Element | null = element; node && wrapper.element.contains(node); node = node.parentElement) {
    entered.unshift(node)
  }

  entered.forEach((node) => node.dispatchEvent(new MouseEvent('mouseenter')))
}

describe('AskAgentButton', () => {
  beforeEach(() => {
    // `flushPromises` waits with `setImmediate`, which has to stay real for it to resolve
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })

    // The action is expected to work without a single warning from Vue
    enableConsoleWarn()
    enableConsoleError()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('is a text field named "Ask AI Agent", and shows no words at rest', () => {
    const wrapper = mountButton()
    const named = wrapper.findAll('[aria-label="Ask AI Agent"]')

    // The field is the one thing that carries the name, so it is what a screen reader finds
    expect(named).toHaveLength(1)
    expect(getField(wrapper).type).toBe('text')
    // At rest the action is an icon: the words are the name of the field and its tooltip
    expect(wrapper.text()).toBe('')
  })

  it('names the action in a tooltip when the pointer rests on it', async () => {
    const wrapper = mountButton()
    await flushPromises()

    // At rest the field lies over the icon, so that is where the pointer lands
    movePointerOnto(wrapper, getField(wrapper))

    await vi.advanceTimersByTimeAsync(TOOLTIP_DELAY - 1)
    expect(getTooltipText()).toBe('')

    await vi.advanceTimersByTimeAsync(1)
    await flushPromises()
    expect(getTooltipText()).toBe('Ask AI Agent')
  })

  it('opens the field for a press on the action, with focus in it', async () => {
    const wrapper = mountButton()
    const field = getField(wrapper)
    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true })

    // A press on the icon lands in the field, and the browser is left to focus it
    field.dispatchEvent(press)
    expect(press.defaultPrevented).toBe(false)

    // jsdom does not focus on a press, so the click that follows the press does
    field.click()
    await flushPromises()

    expect(document.activeElement).toBe(field)
    // The stylesheet opens the field for as long as focus is inside the action
    expect(wrapper.element.matches(':focus-within')).toBe(true)
  })

  it('leaves the field closed for a press that asks for a context menu', async () => {
    const wrapper = mountButton()
    const field = getField(wrapper)
    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 2 })

    // At rest the press lands in the field as well, and must not focus it
    field.dispatchEvent(press)
    expect(press.defaultPrevented).toBe(true)

    // In the open field the same press is the browser's, for pasting into it
    field.focus()
    await flushPromises()
    const pressInOpenField = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 2 })
    field.dispatchEvent(pressInOpenField)
    expect(pressInOpenField.defaultPrevented).toBe(false)
  })

  it('leaves a press in the open field to the browser inside a shadow root', async () => {
    // Embedded in a shadow root, `document.activeElement` is the host and never the field
    const host = document.createElement('div')
    document.body.append(host)
    onTestFinished(() => host.remove())
    const container = document.createElement('div')
    host.attachShadow({ mode: 'open' }).append(container)

    const field = getField(mountButton(createAgent(), container))

    // At rest a press that asks for a context menu still leaves the field closed
    const pressAtRest = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 2 })
    field.dispatchEvent(pressAtRest)
    expect(pressAtRest.defaultPrevented).toBe(true)

    field.focus()
    await flushPromises()
    const pressInOpenField = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 2 })
    field.dispatchEvent(pressInOpenField)
    expect(pressInOpenField.defaultPrevented).toBe(false)
  })

  it('leaves a press in the field to the browser while Send has focus', async () => {
    const wrapper = mountButton()
    const field = getField(wrapper)
    const send = wrapper.get<HTMLButtonElement>('[aria-label="Send"]').element
    field.focus()
    await typeQuestion(field, 'How do I list the planets?')

    // Tab moves on from the question to Send, and the field stays open around it
    send.focus()
    expect(document.activeElement).toBe(send)

    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 2 })
    field.dispatchEvent(press)
    expect(press.defaultPrevented).toBe(false)
  })

  it('takes the tooltip down when the field opens under the pointer', async () => {
    const wrapper = mountButton()
    await flushPromises()
    const field = getField(wrapper)

    movePointerOnto(wrapper, field)
    await vi.advanceTimersByTimeAsync(TOOLTIP_DELAY)
    await flushPromises()
    expect(getTooltipText()).toBe('Ask AI Agent')

    field.focus()
    await flushPromises()

    expect(getTooltipText()).toBe('')
  })

  it('stops a tooltip that is still to come when the field opens', async () => {
    const wrapper = mountButton()
    await flushPromises()
    const field = getField(wrapper)

    // Pressed before the tooltip had shown
    movePointerOnto(wrapper, field)
    await vi.advanceTimersByTimeAsync(TOOLTIP_DELAY / 2)
    field.focus()

    await vi.advanceTimersByTimeAsync(TOOLTIP_DELAY)
    await flushPromises()

    expect(getTooltipText()).toBe('')
  })

  it('leaves the open field without a tooltip, for the keyboard and for the pointer', async () => {
    const wrapper = mountButton()
    await flushPromises()
    const field = getField(wrapper)

    // Focus from the keyboard opens the field, which shows the same words as its placeholder
    field.focus()
    await vi.advanceTimersByTimeAsync(TOOLTIP_DELAY)
    await flushPromises()
    expect(getTooltipText()).toBe('')

    // The pointer coming back onto the open field
    movePointerOnto(wrapper, field)
    await vi.advanceTimersByTimeAsync(TOOLTIP_DELAY)
    await flushPromises()
    expect(getTooltipText()).toBe('')
  })

  it('keeps focus in the field for a press on the send button', async () => {
    const wrapper = mountButton()
    const field = getField(wrapper)
    field.focus()
    await typeQuestion(field, 'How do I list the planets?')

    const press = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
    wrapper.get('[aria-label="Send"]').element.dispatchEvent(press)

    // A browser would otherwise move focus to the button, or to the page, and close the field
    expect(press.defaultPrevented).toBe(true)
  })

  it('asks the agent the typed question on Send, and empties the field', async () => {
    const agent = createAgent()
    const wrapper = mountButton(agent)
    const field = getField(wrapper)

    await typeQuestion(field, 'How do I list the planets?')
    wrapper.get<HTMLButtonElement>('[aria-label="Send"]').element.click()
    await flushPromises()

    expect(agent.openAgent).toHaveBeenCalledWith('How do I list the planets?')
    expect(field.value).toBe('')
  })
})
