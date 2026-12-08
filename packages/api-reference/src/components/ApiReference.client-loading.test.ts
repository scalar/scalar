import type { ApiReferenceLocalization } from '@scalar/types/api-reference'
import { type ToastFunction, initializeToasts } from '@scalar/use-toasts'
import { type DOMWrapper, enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest'

import ApiReference from '@/components/ApiReference.vue'

enableAutoUnmount(afterEach)

afterEach(() => {
  vi.doUnmock('@scalar/api-client/modal')
})

const clientSelector = 'dialog[aria-label="API Client"]'
const openClientSelector = `${clientSelector}[open]`

/** Two operations, so there is always a Test Request button that was not pressed */
const content = {
  openapi: '3.1.0',
  info: { title: 'Workshop', version: '1.0.0' },
  paths: {
    '/widgets': {
      get: { summary: 'List widgets', operationId: 'listWidgets', responses: { '200': { description: 'OK' } } },
    },
    '/gadgets': {
      get: { summary: 'List gadgets', operationId: 'listGadgets', responses: { '200': { description: 'OK' } } },
    },
  },
}

/** Lets a test decide when the API client arrives, and whether it does */
type ClientDownload = {
  /** Lets the download through, so the reference gets the real client */
  arrive: () => void
  /** Makes the download fail, as it does when the connection drops */
  fail: (reason: Error) => void
}

/**
 * The reference downloads the API client with a dynamic import the first time it is asked for.
 * These tests look at the page while that download is under way and after it failed, and no real
 * import can be stopped halfway or made to fail on demand. So the import waits for the test here.
 * Nothing else is replaced: a download that is let through hands the reference the real client.
 *
 * It is registered per test, with `vi.doMock`, so every test settles a download of its own.
 */
const holdClientDownload = (): ClientDownload => {
  let arrive!: () => void
  let fail!: (reason: Error) => void
  const settled = new Promise<void>((resolve, reject) => {
    arrive = resolve
    fail = reject
  })
  // The import reaches the factory below a moment after the press. A download that fails before
  // that would otherwise count as a rejection nobody handles.
  settled.catch(() => undefined)

  vi.doMock('@scalar/api-client/modal', async (importOriginal) => {
    await settled
    return await importOriginal()
  })

  return { arrive, fail }
}

/** Mounts the reference in the page: the client looks up the elements it renders into in the document */
const mountReference = async (options: { localization?: ApiReferenceLocalization } = {}) => {
  const reference = mount(ApiReference, {
    attachTo: document.body,
    props: { configuration: { ...options, content } },
  })
  await flushPromises()

  return reference
}

type Reference = Awaited<ReturnType<typeof mountReference>>

/**
 * What assistive technology calls an element that is named by its content: its text, without the
 * parts that are hidden from it. Vue Test Utils has no queries by role and name, so this stands in
 * for them.
 */
const getAccessibleName = (element: Element): string => {
  const copy = element.cloneNode(true) as Element
  for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) {
    hidden.remove()
  }

  return (copy.textContent ?? '').replace(/\s+/g, ' ').trim()
}

/**
 * The Test Request button of an operation. Its accessible name ends with the request it opens,
 * for example "(get /gadgets)", which reads the same in every language.
 */
const getTestRequestButton = (reference: Reference, request: string): DOMWrapper<HTMLButtonElement> => {
  const button = reference
    .findAll('button')
    .find((candidate) => getAccessibleName(candidate.element).endsWith(`(${request})`))

  if (!button) {
    throw new Error(`Expected a Test Request button for "${request}"`)
  }

  return button
}

/**
 * The live region of the reference. Every test picks it up before anything is pressed and keeps
 * hold of that one element: a screen reader announces a region that was in the page before its
 * text changed, and may stay silent for one that only arrives together with its text.
 */
const getStatusRegion = (reference: Reference): Omit<DOMWrapper<Element>, 'exists'> => reference.get('[role="status"]')

/** The path in the address bar of the open client, or null as long as no client is open */
const getOpenClientPath = (reference: Reference): string | null => {
  const address = reference.find(`${openClientSelector} [data-testid="code-input-disabled"]`)

  return address.exists() ? address.text() : null
}

describe('ApiReference.client-loading', { timeout: 20_000 }, () => {
  it('shows the download on the pressed button and announces it until the client opens', async () => {
    const download = holdClientDownload()
    const reference = await mountReference()
    const status = getStatusRegion(reference)
    const pressed = getTestRequestButton(reference, 'get /gadgets')
    const other = getTestRequestButton(reference, 'get /widgets')
    expect(reference.find(clientSelector).exists()).toBe(false)

    await pressed.trigger('click')

    expect(pressed.attributes('aria-busy')).toBe('true')
    // Busy is not disabled: the button keeps the keyboard focus and can still be pressed
    expect(pressed.element.disabled).toBe(false)
    expect(other.attributes('aria-busy')).toBeUndefined()
    expect(reference.findAll('button[aria-busy="true"]')).toHaveLength(1)
    expect(status.text()).toBe('Loading request editor…')
    expect(getOpenClientPath(reference)).toBeNull()

    download.arrive()
    // The client opens on the request that was asked for, which is not the first one of the
    // document. The first import of the real client takes a while.
    await vi.waitFor(() => expect(getOpenClientPath(reference)).toBe('/gadgets'), { timeout: 15_000 })

    expect(pressed.attributes('aria-busy')).toBeUndefined()
    expect(status.text()).toBe('')
  })

  it('goes back to idle and tells the visitor when the download fails', async () => {
    const download = holdClientDownload()
    // The loader also logs the failure for developers, which does not belong in the test output
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    onTestFinished(() => logged.mockRestore())

    const reference = await mountReference()
    const status = getStatusRegion(reference)
    const pressed = getTestRequestButton(reference, 'get /gadgets')

    // A toast goes to the toaster that registered last. This one hears what the reference says
    // without the test having to read the markup of the toast library.
    const toast = vi.fn<ToastFunction>()
    onTestFinished(initializeToasts(toast))

    await pressed.trigger('click')
    expect(pressed.attributes('aria-busy')).toBe('true')
    expect(toast).not.toHaveBeenCalled()

    download.fail(new Error('Failed to fetch dynamically imported module'))
    await vi.waitFor(() => expect(toast).toHaveBeenCalled(), { timeout: 5000 })

    expect(toast.mock.calls.map(([message, level]) => [message, level])).toStrictEqual([
      ['Could not load the request editor. Refresh the page and try again.', 'error'],
    ])
    expect(pressed.attributes('aria-busy')).toBeUndefined()
    expect(status.text()).toBe('')
  })

  it('announces the download in a status region that was in the page from the start', async () => {
    holdClientDownload()
    const reference = await mountReference()

    const status = getStatusRegion(reference)
    expect(status.text()).toBe('')

    await getTestRequestButton(reference, 'get /widgets').trigger('click')

    // The text lands in the region that was already there, which is what gets it announced
    expect(status.text()).toBe('Loading request editor…')
    expect(status.element.isConnected).toBe(true)
  })

  it('announces the download in the words of a localized reference', async () => {
    holdClientDownload()
    const reference = await mountReference({
      localization: {
        locale: 'de',
        translations: { operation: { testRequestLoading: 'Der Editor ist gleich da…' } },
      },
    })
    const status = getStatusRegion(reference)

    await getTestRequestButton(reference, 'get /widgets').trigger('click')

    expect(status.text()).toBe('Der Editor ist gleich da…')
  })
})
