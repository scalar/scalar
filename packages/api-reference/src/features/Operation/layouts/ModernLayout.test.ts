import {
  consoleErrorSpy,
  consoleWarnSpy,
  enableConsoleError,
  enableConsoleWarn,
} from '@scalar/helpers/testing/console-spies'
import type { ApiReferenceLocalization } from '@scalar/types/api-reference'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { coerceValue } from '@scalar/workspace-store/schemas/typebox-coerce'
import type { OperationObject, ServerObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { OpenAPIDocumentSchema, SchemaObjectSchema } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { renderToString } from '@vue/server-renderer'
import { type VueWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type App, computed, createSSRApp, defineComponent, h, nextTick, ref } from 'vue'

import { provideLocalization } from '@/features/localization'
import type { RequiredSecurity } from '@/features/Operation/helpers/get-required-security'
import OpenInButton from '@/features/operation-actions/OpenInButton.vue'
import { AGENT_CONTEXT_SYMBOL, type useAgent } from '@/hooks/use-agent'

import ModernLayout from './ModernLayout.vue'

enableAutoUnmount(afterEach)
afterEach(() => vi.unstubAllGlobals())

type ExtractComponentProps<TComponent> = TComponent extends new () => { $props: infer Props } ? Props : never

type Props = ExtractComponentProps<typeof ModernLayout>

/** What a test may put around the layout */
type Surroundings = {
  /** Markup for the `actions` slot */
  actions?: string
  /** Values the API reference provides to its operations */
  provide?: Record<symbol, unknown>
  /** A picker opens its list in the document, so the layout has to be in one to use a picker */
  attachTo?: HTMLElement
}

const requiredSecurity: RequiredSecurity = { state: 'none', requirements: [] }

const selectedServer: ServerObject = {
  url: 'https://api.example.com',
}

/** `responses` is there because an operation without it logs a prop warning of its own */
const operation: OperationObject = {
  summary: 'Update widget',
  responses: {},
}

const operationWithExamples: OperationObject = {
  ...operation,
  requestBody: {
    required: true,
    content: {
      'application/json': {
        examples: {
          first: { value: { foo: 'bar' } },
          second: { value: { foo: 'baz' } },
        },
      },
    },
  },
}

const operationWithVariants: OperationObject = {
  ...operation,
  requestBody: {
    required: true,
    content: {
      'application/json': {
        schema: coerceValue(SchemaObjectSchema, {
          anyOf: [
            {
              title: 'Primary',
              type: 'object',
              properties: {
                primaryOnlyField: {
                  type: 'string',
                },
              },
              required: ['primaryOnlyField'],
            },
            {
              title: 'Secondary',
              type: 'object',
              properties: {
                secondaryOnlyField: {
                  type: 'integer',
                },
              },
              required: ['secondaryOnlyField'],
            },
          ],
        }),
      },
    },
  },
}

/** The document the operation belongs to, which Copy as Markdown is offered for */
const openApiDocument = coerceValue(OpenAPIDocumentSchema, {
  openapi: '3.1.0',
  info: { title: 'Widgets', version: '1.0.0' },
  paths: {
    '/widgets/{widgetId}': {
      put: { summary: 'Update widget', responses: {} },
    },
  },
})

const props: Props = {
  id: 'update-widget',
  pathValue: undefined,
  clientOptions: [
    {
      label: 'Shell',
      key: 'shell',
      options: [
        {
          clientKey: 'curl',
          id: 'shell/curl',
          label: 'cURL',
          lang: 'curl',
          targetKey: 'shell',
          targetTitle: 'Shell',
          title: 'Shell cURL',
        },
      ],
    },
  ],
  eventBus: createWorkspaceEventBus(),
  isWebhook: false,
  method: 'put',
  operation,
  options: {
    expandAllParameters: true,
    expandAllResponses: false,
    expandAllSchemaProperties: false,
    maxVisibleRequestBodyProperties: 12,
    schemaKeyboardNav: false,
    hideModels: false,
    hideTestRequestButton: false,
    layout: 'modern',
    orderRequiredPropertiesFirst: false,
    orderSchemaPropertiesBy: 'alpha',
    showOperationId: false,
  },
  path: '/widgets/{widgetId}',
  requiredSecurity,
  selectedClient: 'shell/curl',
  selectedExample: '',
  selectedSecuritySchemes: [],
  selectedServer,
}

/**
 * What the API reference provides once Ask AI is enabled. It is written out here because `useAgent`
 * also keeps its state in a module variable, which would turn Ask AI on for every later test.
 */
const agent: ReturnType<typeof useAgent> = {
  showAgent: ref(false),
  agentEnabled: computed(() => true),
  prefilledMessage: ref(''),
  openAgent: () => undefined,
  closeAgent: () => undefined,
  toggleAgent: () => undefined,
}

const mountLayout = (overrides: Partial<Props> = {}, { actions, provide, attachTo }: Surroundings = {}) =>
  mount(ModernLayout, {
    attachTo,
    props: { ...props, ...overrides },
    slots: actions === undefined ? undefined : { actions },
    global: { provide },
  })

/** Mounts the layout on an event bus of its own and collects every request to open the API client */
const mountAndListen = (overrides: Partial<Props> = {}, surroundings: Surroundings = {}) => {
  const eventBus = createWorkspaceEventBus()
  const opened: unknown[] = []
  eventBus.on('ui:open:client-modal', (payload) => {
    opened.push(payload)
  })

  return { wrapper: mountLayout({ ...overrides, eventBus }, surroundings), opened }
}

/**
 * The name assistive technology announces for a control: its `aria-label`, or else its text without
 * the parts that are hidden from it. jsdom builds no accessibility tree, so this stands in for a
 * query by role and name.
 */
const accessibleName = (element: Element): string => {
  const label = element.getAttribute('aria-label')
  if (label) {
    return label
  }

  const announced = element.cloneNode(true) as Element
  announced.querySelectorAll('[aria-hidden="true"]').forEach((hidden) => hidden.remove())

  return (announced.textContent ?? '').replace(/\s+/g, ' ').trim()
}

/** The Test Request buttons under `root`, found by name the way a screen reader user finds them */
const testRequestButtons = (root: Element): HTMLButtonElement[] =>
  Array.from(root.querySelectorAll('button')).filter((button) => accessibleName(button).startsWith('Test Request'))

const pressTestRequest = (root: Element): void => {
  const [button] = testRequestButtons(root)
  if (!button) {
    throw new Error('The operation has no Test Request button')
  }
  button.click()
}

/** What the request bar reads as apart from its controls: the method and the path */
const addressOf = (bar: Element): string => {
  const address = bar.cloneNode(true) as Element
  address.querySelectorAll('button').forEach((button) => button.remove())

  return (address.textContent ?? '').replace(/\s+/g, ' ').trim()
}

/**
 * The text the request bar strikes through. jsdom applies no stylesheet, so this reads the state
 * the line is drawn from.
 */
const struckThrough = (root: Element): string[] =>
  Array.from(root.querySelectorAll('[data-scalar-request-bar] [class*="deprecated"]')).map((element) =>
    (element.textContent ?? '').trim(),
  )

/** The controls in the row of actions beside the request bar, by name and in keyboard order */
const actionNames = (root: Element): string[] =>
  Array.from(root.querySelectorAll('.operation-auth button, .operation-auth input')).map(accessibleName)

/** The code the request example card shows */
const codeSample = (wrapper: Pick<VueWrapper, 'get'>): string =>
  wrapper.get('[role="group"][aria-label="Code sample: Shell cURL"]').text()

/** The title of the request example card. Its header ends with the client, which is left out. */
const requestCardTitle = (wrapper: Pick<VueWrapper, 'getComponent'>): string =>
  wrapper
    .getComponent({ name: 'CodeExample' })
    .getComponent({ name: 'ScalarCardHeader' })
    .text()
    .replace('Shell cURL', '')
    .trim()

/** Opens a picker and chooses one of its options, the way a visitor does */
const choose = async (wrapper: Pick<VueWrapper, 'get'>, picker: string, name: string): Promise<void> => {
  await wrapper.get(picker).trigger('click')
  await flushPromises()

  const option = Array.from(document.querySelectorAll<HTMLElement>('[role="option"]')).find(
    (element) => element.textContent?.trim() === name,
  )
  if (!option) {
    throw new Error(`The opened picker has no "${name}" option`)
  }
  option.click()
  await flushPromises()
}

/** Supply the strip dimensions that jsdom cannot measure from the stylesheet. */
const setStrip = (wrapper: Pick<VueWrapper, 'get'>, { strip }: { strip: number }): void => {
  const element = wrapper.get<HTMLElement>('.operation-request').element
  element.style.paddingTop = '24px'
  element.style.setProperty('--operation-request-single-line-height', '56px')
  Object.defineProperty(element, 'offsetHeight', { configurable: true, value: strip })
}

/** Lays the strip out in a window of a given height, then tells the page the way a browser does when the window is resized */
const layOut = async (wrapper: Pick<VueWrapper, 'get'>, heights: { strip: number; window: number }): Promise<void> => {
  vi.stubGlobal('innerHeight', heights.window)
  setStrip(wrapper, heights)
  window.dispatchEvent(new Event('resize'))
  await nextTick()
}

/** Whether the request strip stays where it is instead of following the visitor down the operation */
const staysInPlace = (wrapper: Pick<VueWrapper, 'get'>): boolean =>
  wrapper.get('.operation-request').classes().includes('operation-request--static')

/** Height of one line of the row of actions, which is the height of the request bar beside it */
const ACTIONS_LINE = 39.5

/**
 * Stands in for the layout jsdom does not do: the row of actions on a number of lines, beside the
 * details (a grid) or above the title in one column, the way the stylesheet lays the operation out.
 */
const setActions = (
  wrapper: Pick<VueWrapper, 'get'>,
  { lines, sideBySide = true }: { lines: number; sideBySide?: boolean },
): void => {
  wrapper.get<HTMLElement>('.operation-layout').element.style.display = sideBySide ? 'grid' : 'flex'
  const row = wrapper.get('.operation-auth').element
  row.getBoundingClientRect = () => ({ height: lines * ACTIONS_LINE }) as DOMRect
}

/** The room the examples leave for the row of actions above them. Empty while the stylesheet's one line holds. */
const actionsHeight = (wrapper: Pick<VueWrapper, 'get'>): string =>
  wrapper.get<HTMLElement>('.examples').element.style.getPropertyValue('--operation-actions-height')

/** The room the layout keeps clear at the top for the strip. Empty until the strip is measured. */
const stuckHeight = (wrapper: Pick<VueWrapper, 'get'>): string =>
  wrapper.get<HTMLElement>('.operation-layout').element.style.getPropertyValue('--operation-request-stuck-height')

describe('ModernLayout', () => {
  // A warning or an error logged during any test in this file fails that test (see vitest.setup.ts)
  beforeEach(() => {
    enableConsoleWarn()
    enableConsoleError()
  })

  it('mounts without a warning or an error from Vue', async () => {
    mountLayout({ document: openApiDocument, operation: operationWithExamples })
    await flushPromises()

    expect(consoleWarnSpy).not.toHaveBeenCalled()
    expect(consoleErrorSpy).not.toHaveBeenCalled()
  })

  it('shows the method, the path and a single Test Request button in a request bar', () => {
    const wrapper = mountLayout()
    const bar = wrapper.get('[data-scalar-request-bar]')

    expect(addressOf(bar.element)).toMatch(/^put\s*\/widgets\/\{widgetId\}$/i)
    // The request example card used to have this button. It is in the bar now, and nowhere else.
    expect(testRequestButtons(bar.element).length).toBe(1)
    expect(testRequestButtons(wrapper.element).length).toBe(1)
  })

  // The button only shows "Test", so the space between the full label and the request exists in
  // its name alone, where it is easy to lose
  it('names the Test Request button after the request it tests', () => {
    const names = testRequestButtons(mountLayout().element).map(accessibleName)

    expect(names).toStrictEqual(['Test Request (put /widgets/{widgetId})'])
  })

  it('leaves out the Test Request button when it is hidden, and keeps the request bar', () => {
    const wrapper = mountLayout({ options: { ...props.options, hideTestRequestButton: true } })

    expect(testRequestButtons(wrapper.element).length).toBe(0)
    expect(addressOf(wrapper.get('[data-scalar-request-bar]').element)).toMatch(/^put\s*\/widgets\/\{widgetId\}$/i)
  })

  it('shows the request bar and its Test Request button for a webhook', () => {
    const wrapper = mountLayout({ id: 'widget-updated', isWebhook: true, method: 'post', path: 'widget.updated' })

    // A webhook has a name where an operation has a path
    expect(addressOf(wrapper.get('[data-scalar-request-bar]').element)).toMatch(/^post\s*widget\.updated$/i)
    expect(testRequestButtons(wrapper.element).length).toBe(1)
  })

  it('keeps the request bar and its Test Request button when there is no code sample to show', () => {
    // Without a client there is nothing to put in a request example card. The card used to show
    // the method, the path and Test Request anyway, and they must not go away with it.
    const wrapper = mountLayout({ clientOptions: [] })

    expect(wrapper.find('[role="group"][aria-label^="Request ("]').exists()).toBe(false)
    expect(addressOf(wrapper.get('[data-scalar-request-bar]').element)).toMatch(/^put\s*\/widgets\/\{widgetId\}$/i)
    expect(testRequestButtons(wrapper.element).length).toBe(1)
  })

  it('opens the test request on its own operation when Test Request is pressed', () => {
    const { wrapper, opened } = mountAndListen()

    pressTestRequest(wrapper.element)

    // The operation defines no request example, so the request names none
    expect(opened).toStrictEqual([{ id: 'update-widget' }])
  })

  it('opens the test request with the example shown in the snippet, even when the document-wide selection is missing', async () => {
    const { wrapper, opened } = mountAndListen({
      operation: operationWithExamples,
      // The document-wide selection points at an example this operation does not define
      selectedExample: 'missing',
    })
    await nextTick()

    // The snippet falls back to the first example, and the button opens that one
    expect(codeSample(wrapper)).toContain('"foo": "bar"')
    pressTestRequest(wrapper.element)
    expect(opened).toStrictEqual([{ id: 'update-widget', exampleName: 'first' }])
  })

  it('opens the test request with the example picked in the request example card', async () => {
    const { wrapper, opened } = mountAndListen({ operation: operationWithExamples }, { attachTo: document.body })

    await choose(wrapper, 'button[aria-label="Request example: first"]', 'second')

    expect(codeSample(wrapper)).toContain('"foo": "baz"')
    pressTestRequest(wrapper.element)
    expect(opened).toStrictEqual([{ id: 'update-widget', exampleName: 'second' }])
  })

  it('opens the test request with the example selected for the whole document', async () => {
    const { wrapper, opened } = mountAndListen({ operation: operationWithExamples })

    // Another operation picked "second", which this one defines too
    await wrapper.setProps({ selectedExample: 'second' })

    expect(codeSample(wrapper)).toContain('"foo": "baz"')
    pressTestRequest(wrapper.element)
    expect(opened).toStrictEqual([{ id: 'update-widget', exampleName: 'second' }])
  })

  it('opens the test request with the request body variant picked in the schema', async () => {
    const { wrapper, opened } = mountAndListen({ operation: operationWithVariants }, { attachTo: document.body })

    await choose(wrapper, '[role="group"][aria-label="Request Body"] button[aria-haspopup="listbox"]', 'Secondary')

    expect(codeSample(wrapper)).toContain('"secondaryOnlyField": 1')
    pressTestRequest(wrapper.element)
    expect(opened).toStrictEqual([{ id: 'update-widget', requestBodyCompositionSelection: { 'requestBody.anyOf': 1 } }])
  })

  it('titles the request example card "Request", without the method and the path', () => {
    // The request bar shows the method and the path right beside the card
    expect(requestCardTitle(mountLayout())).toBe('Request')
  })

  it('takes the title of the request example card from the dictionary', async () => {
    const localization = ref<ApiReferenceLocalization>({ locale: 'de' })
    const wrapper = mount(
      defineComponent({
        setup() {
          provideLocalization(localization)
          return () => h(ModernLayout, props)
        },
      }),
    )
    expect(requestCardTitle(wrapper)).toBe('Anfrage')

    localization.value = { locale: 'de', translations: { operation: { request: 'Deine Anfrage' } } }
    await nextTick()
    expect(requestCardTitle(wrapper)).toBe('Deine Anfrage')
  })

  it('names the request example card after the method and the path', () => {
    // Every card on the page is titled "Request", so the name has to say which request it is
    const card = mountLayout().get('[role="group"][aria-label="Request (put /widgets/{widgetId})"]')

    expect(card.find('[role="group"][aria-label="Code sample: Shell cURL"]').exists()).toBe(true)
  })

  it('keeps the example picker in the header of the request example card, which has no footer', () => {
    const card = mountLayout({ operation: operationWithExamples }).getComponent({ name: 'CodeExample' })

    expect(
      card.getComponent({ name: 'ScalarCardHeader' }).find('button[aria-label="Request example: first"]').exists(),
    ).toBe(true)
    // Test Request and Ask AI were the rest of the footer, and both have left the card
    expect(card.findComponent({ name: 'ScalarCardFooter' }).exists()).toBe(false)
  })

  it('strikes the path through in the request bar of a deprecated operation', () => {
    expect(struckThrough(mountLayout().element)).toStrictEqual([])

    const deprecated = mountLayout({ operation: { ...operation, deprecated: true } })
    // The path, and not the method beside it
    expect(struckThrough(deprecated.element)).toStrictEqual(['/widgets/{widgetId}'])
  })

  // The layout treats such an operation as deprecated everywhere else: it shows the badge and
  // strikes the title through (see `isOperationDeprecated`), as the classic layout does for the
  // path
  it('strikes the path through when the stability of the operation is deprecated', () => {
    const wrapper = mountLayout({ operation: { ...operation, 'x-scalar-stability': 'deprecated' } })

    expect(struckThrough(wrapper.element)).toStrictEqual(['/widgets/{widgetId}'])
  })

  it('offers Copy as Markdown in the row of actions', () => {
    const wrapper = mountLayout({ document: openApiDocument })

    expect(actionNames(wrapper.element)).toStrictEqual(['Copy as Markdown'])
  })

  it('shows Copy as Markdown as an icon that keeps its name', () => {
    const wrapper = mountLayout({ document: openApiDocument })
    const root: Element = wrapper.element
    const copy = root.querySelector('.operation-auth button')

    // The words are the name of the button and its tooltip, and take no room in the row
    expect(copy?.getAttribute('aria-label')).toBe('Copy as Markdown')
    expect(wrapper.get('.operation-auth').text()).not.toContain('Copy as Markdown')
  })

  it('offers to open the operation in another app when the document has a public address', async () => {
    const wrapper = mountLayout({
      document: { ...openApiDocument, 'x-scalar-original-source-url': 'https://example.com/openapi.json' },
    })
    // The address of the page is only known in the browser, so the button comes after the first render
    await flushPromises()

    expect(actionNames(wrapper.element)).toStrictEqual(['Open in', 'Copy as Markdown'])
  })

  it('offers to copy the URL of a configured MCP server, and to install it from the menu', async () => {
    const wrapper = mountLayout({
      document: openApiDocument,
      options: { ...props.options, mcp: { name: 'Widgets', url: 'https://mcp.example.com' } },
    })
    await flushPromises()

    expect(actionNames(wrapper.element)).toStrictEqual(['Open in', 'Copy MCP URL', 'Copy as Markdown'])
  })

  it('creates Open in only when there is a source or an MCP server to offer', () => {
    // Every operation of a document passed in inline: nothing to open, so nothing is created
    expect(mountLayout({ document: openApiDocument }).findComponent(OpenInButton).exists()).toBe(false)

    expect(
      mountLayout({
        document: { ...openApiDocument, 'x-scalar-original-source-url': 'https://example.com/openapi.json' },
      })
        .findComponent(OpenInButton)
        .exists(),
    ).toBe(true)
    expect(
      mountLayout({
        document: openApiDocument,
        options: { ...props.options, mcp: { url: 'https://mcp.example.com' } },
      })
        .findComponent(OpenInButton)
        .exists(),
    ).toBe(true)

    // The actions of a caller replace it
    expect(
      mountLayout(
        {
          document: { ...openApiDocument, 'x-scalar-original-source-url': 'https://example.com/openapi.json' },
          options: { ...props.options, mcp: { url: 'https://mcp.example.com' } },
        },
        { actions: '<button>Copy Page</button>' },
      )
        .findComponent(OpenInButton)
        .exists(),
    ).toBe(false)
  })

  it('leaves the MCP server out of the row when it is disabled', async () => {
    const wrapper = mountLayout({
      document: openApiDocument,
      options: { ...props.options, mcp: { url: 'https://mcp.example.com', disabled: true } },
    })
    await flushPromises()

    expect(actionNames(wrapper.element)).toStrictEqual(['Copy as Markdown'])
  })

  it('reaches the row of actions before the request bar with the keyboard', () => {
    const wrapper = mountLayout({ document: openApiDocument })
    const root: Element = wrapper.element
    const controls = Array.from(root.querySelectorAll('button')).map(accessibleName)

    // The row is drawn beside the bar, and comes right after the title in the document
    expect(controls.indexOf('Copy as Markdown')).toBeLessThan(controls.indexOf('Copy endpoint URL'))
  })

  it('shows the actions of the caller in place of Copy as Markdown', () => {
    const wrapper = mountLayout({ document: openApiDocument }, { actions: '<button>Copy Page</button>' })

    expect(actionNames(wrapper.element)).toStrictEqual(['Copy Page'])
  })

  it('leaves opening in another app and the MCP server to the actions of the caller', async () => {
    const wrapper = mountLayout(
      {
        document: { ...openApiDocument, 'x-scalar-original-source-url': 'https://example.com/openapi.json' },
        options: { ...props.options, mcp: { url: 'https://mcp.example.com' } },
      },
      { actions: '<button>Copy Page</button>' },
    )
    await flushPromises()

    // A caller that replaces the copy control brings a menu of its own
    expect(actionNames(wrapper.element)).toStrictEqual(['Copy Page'])
  })

  it('puts Ask AI in the row of actions, and no longer in the request example card', () => {
    const wrapper = mountLayout({ document: openApiDocument }, { provide: { [AGENT_CONTEXT_SYMBOL as symbol]: agent } })

    // The field and its send button, then Copy as Markdown
    expect(actionNames(wrapper.element)).toStrictEqual(['Ask AI Agent', 'Send', 'Copy as Markdown'])
    expect(wrapper.getComponent({ name: 'CodeExample' }).find('input').exists()).toBe(false)
  })

  it('starts the examples with the request card, and puts the external docs after them', () => {
    const wrapper = mountLayout({
      operation: { ...operationWithExamples, externalDocs: { url: 'https://example.com/docs', description: 'Docs' } },
    })
    const examples = Array.from(wrapper.get('.examples').element.children)

    // The card comes right under the row of actions, which a row of links above it would push down
    expect(examples[0]?.classList.contains('operation-request-example')).toBe(true)
    expect(examples.at(-1)?.querySelector('a[href="https://example.com/docs"]')).not.toBeNull()
  })

  it('gives the layout no inline style until the request strip is measured', () => {
    const wrapper = mountLayout()

    // The stylesheet assumes a path of one line until then
    expect(wrapper.get('.operation-layout').attributes('style')).toBeUndefined()
    expect(staysInPlace(wrapper)).toBe(false)
  })

  it('lets the request strip follow while it is no taller than a fifth of the window', async () => {
    const wrapper = mountLayout({}, { attachTo: document.body })

    // A path that wraps onto two lines
    await layOut(wrapper, { strip: 100, window: 1000 })
    expect(staysInPlace(wrapper)).toBe(false)
    expect(stuckHeight(wrapper)).toBe('100px')

    // Exactly a fifth of the window still follows
    await layOut(wrapper, { strip: 200, window: 1000 })
    expect(staysInPlace(wrapper)).toBe(false)
    expect(stuckHeight(wrapper)).toBe('200px')
  })

  // The height is inherited by the whole operation, so writing it restyles all of it once more
  it('leaves the room for a path of one line to the stylesheet, which already assumes it', async () => {
    const wrapper = mountLayout({}, { attachTo: document.body })

    await layOut(wrapper, { strip: 80, window: 1000 })

    expect(staysInPlace(wrapper)).toBe(false)
    expect(wrapper.get('.operation-layout').attributes('style')).toBeUndefined()

    // The path wraps once the column narrows, and back
    await layOut(wrapper, { strip: 100, window: 1000 })
    expect(stuckHeight(wrapper)).toBe('100px')
    await layOut(wrapper, { strip: 80, window: 1000 })
    expect(stuckHeight(wrapper)).toBe('')
  })

  it('keeps the request strip in place once it is taller than a fifth of the window', async () => {
    const wrapper = mountLayout({}, { attachTo: document.body })

    await layOut(wrapper, { strip: 201, window: 1000 })

    expect(staysInPlace(wrapper)).toBe(true)
    // Nothing rests at the top then, so nothing has to be kept clear of it
    expect(stuckHeight(wrapper)).toBe('0px')
  })

  it('decides again whether the request strip follows when the window is resized', async () => {
    const wrapper = mountLayout({}, { attachTo: document.body })

    // A long path that wraps to three lines takes too much of a short window
    await layOut(wrapper, { strip: 136, window: 600 })
    expect(staysInPlace(wrapper)).toBe(true)
    expect(stuckHeight(wrapper)).toBe('0px')

    // The same strip in a taller window
    await layOut(wrapper, { strip: 136, window: 900 })
    expect(staysInPlace(wrapper)).toBe(false)
    expect(stuckHeight(wrapper)).toBe('136px')
  })

  it('keeps following while the window gets a little shorter, as it does when a phone shows its toolbar', async () => {
    const wrapper = mountLayout({}, { attachTo: document.body })

    // A path of five lines on a phone that has hidden its toolbar during the scroll
    await layOut(wrapper, { strip: 148, window: 750 })
    expect(staysInPlace(wrapper)).toBe(false)

    // The toolbar slides back in, and the strip is now more than a fifth of the window
    await layOut(wrapper, { strip: 148, window: 660 })
    expect(staysInPlace(wrapper)).toBe(false)

    // It lets go once it takes a quarter
    await layOut(wrapper, { strip: 148, window: 580 })
    expect(staysInPlace(wrapper)).toBe(true)

    // And follows again only under a fifth
    await layOut(wrapper, { strip: 148, window: 660 })
    expect(staysInPlace(wrapper)).toBe(true)
    await layOut(wrapper, { strip: 148, window: 750 })
    expect(staysInPlace(wrapper)).toBe(false)
  })

  it('measures the request strip when the browser reports its size', async () => {
    // jsdom has no ResizeObserver. This one remembers what it is asked to observe, so the test can
    // report a size for the strip the way a browser does after the first layout, and again
    // whenever the path wraps onto another line.
    const observed = new Map<ResizeObserverCallback, Element[]>()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        private readonly targets: Element[] = []
        constructor(callback: ResizeObserverCallback) {
          observed.set(callback, this.targets)
        }
        observe(target: Element): void {
          this.targets.push(target)
        }
        unobserve = vi.fn()
        disconnect = vi.fn()
      },
    )
    vi.stubGlobal('innerHeight', 1000)

    const wrapper = mountLayout({}, { attachTo: document.body })
    await nextTick()
    const strip = wrapper.get('.operation-request').element
    const callbacks = Array.from(observed)
      .filter(([, targets]) => targets.includes(strip))
      .map(([callback]) => callback)
    expect(callbacks.length).toBe(1)

    setStrip(wrapper, { strip: 108 })
    callbacks.forEach((callback) => callback([], {} as ResizeObserver))
    await nextTick()

    expect(staysInPlace(wrapper)).toBe(false)
    expect(stuckHeight(wrapper)).toBe('108px')

    // The column narrows, the path wraps onto more lines and the strip outgrows a quarter of the window
    setStrip(wrapper, { strip: 260 })
    callbacks.forEach((callback) => callback([], {} as ResizeObserver))
    await nextTick()

    expect(staysInPlace(wrapper)).toBe(true)
    expect(stuckHeight(wrapper)).toBe('0px')
  })

  it('tells the examples how tall the row of actions above them is once it wraps', async () => {
    const observed = new Map<ResizeObserverCallback, Element[]>()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        private readonly targets: Element[] = []
        constructor(callback: ResizeObserverCallback) {
          observed.set(callback, this.targets)
        }
        observe(target: Element): void {
          this.targets.push(target)
        }
        unobserve = vi.fn()
        disconnect = vi.fn()
      },
    )
    const wrapper = mountLayout({ document: openApiDocument }, { attachTo: document.body })
    await nextTick()
    const row = wrapper.get('.operation-auth').element
    const report = async (): Promise<void> => {
      Array.from(observed)
        .filter(([, targets]) => targets.includes(row))
        .forEach(([callback]) => callback([], {} as ResizeObserver))
      await nextTick()
    }

    // One line is what the stylesheet assumes, so nothing is written for it
    setActions(wrapper, { lines: 1 })
    await report()
    expect(wrapper.get('.examples').attributes('style')).toBeUndefined()

    // A long label or author badges push the buttons onto a second line
    setActions(wrapper, { lines: 2 })
    await report()
    expect(actionsHeight(wrapper)).toBe('79px')

    // In one column the examples are nowhere near the row, however many lines it takes
    setActions(wrapper, { lines: 2, sideBySide: false })
    await report()
    expect(actionsHeight(wrapper)).toBe('')

    // Back beside the details, on one line again
    setActions(wrapper, { lines: 1 })
    await report()
    expect(actionsHeight(wrapper)).toBe('')
  })

  it.each([
    { given: 'an example in the code sample', operation: operationWithExamples },
    { given: 'request body variants in the schema', operation: operationWithVariants },
  ])('renders the operation only once while it settles, given $given and a path that wraps', async ({ operation }) => {
    // Everything in an operation renders in one slot, so the responses rendering again would mean
    // the parameters, the schemas and the rest of the operation rendered again with them
    let responsesRendered = 0
    const ResponsesCounter = defineComponent({
      name: 'OperationResponses',
      inheritAttrs: false,
      setup: () => () => {
        responsesRendered++
        return h('div')
      },
    })
    const wrapper = mount(ModernLayout, {
      attachTo: document.body,
      props: { ...props, operation },
      global: { stubs: { OperationResponses: ResponsesCounter } },
    })

    // The code sample reports the example it shows, and a variant picker the variant it starts on
    await flushPromises()
    // The path wraps onto three lines, so the room the bar takes is measured and written
    await layOut(wrapper, { strip: 136, window: 900 })

    expect(stuckHeight(wrapper)).toBe('136px')
    expect(responsesRendered).toBe(1)
  })

  it('renders the same markup on the server as the browser does before it measures', async () => {
    const createApp = (): App =>
      createSSRApp({
        render: () => h(ModernLayout, { ...props, document: openApiDocument, operation: operationWithExamples }),
      })
    const container = document.createElement('div')
    container.innerHTML = await renderToString(createApp())
    document.body.append(container)

    // Nothing can be measured on the server: no style, and the strip is not held in place
    const layout = container.querySelector<HTMLElement>('.operation-layout')
    expect(layout?.style.length).toBe(0)
    expect(container.querySelector('.operation-request--static')).toBeNull()

    const app = createApp()
    try {
      app.mount(container)
      await flushPromises()

      // Vue reports a difference between the two renders as a warning and an error
      expect(consoleWarnSpy).not.toHaveBeenCalled()
      expect(consoleErrorSpy).not.toHaveBeenCalled()
      // The browser took over the element of the server as it was
      expect(container.querySelector('.operation-layout')).toBe(layout)
      expect(layout?.style.length).toBe(0)
    } finally {
      app.unmount()
      container.remove()
    }
  })
})
