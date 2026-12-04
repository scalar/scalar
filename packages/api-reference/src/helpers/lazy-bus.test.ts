import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick, shallowRef } from 'vue'

import type { ResponsePropertyLink } from './id-routing'
import {
  getStickyHeaderOffset,
  intersectionEnabled,
  requestLazyRender,
  scrollToElement,
  scrollToLazy,
} from './lazy-bus'

// ---------------------------------------------------------------------------
// scrollToLazy — existing tests
// ---------------------------------------------------------------------------

describe('lazy-bus', () => {
  /**
   * A navigation tree holding one operation, so `getEntryById` answers for the
   * operation id and nothing else — the shape every anchor below has to reach.
   */
  const operationId = 'tag/pets/POST/pets'

  const navigationTree = () => {
    const entries = new Map<string, { id: string; parent?: { id: string } }>([
      ['tag/pets', { id: 'tag/pets' }],
      [operationId, { id: operationId, parent: { id: 'tag/pets' } }],
    ])

    return (id: string) => entries.get(id)
  }

  const expandedIdsFor = (anchor: string): string[] => {
    const expanded: string[] = []

    scrollToLazy(
      anchor,
      (id, value) => {
        if (value) {
          expanded.push(id)
        }
      },
      navigationTree(),
    )

    return expanded
  }

  it('resumes section tracking as soon as the pane finishes settling', async () => {
    vi.useFakeTimers()
    const pane = document.createElement('div')
    pane.dataset.scalarScrollContainer = ''
    pane.scrollBy = vi.fn()
    const section = document.createElement('section')
    section.id = 'settled-pane-target'
    pane.append(section)
    document.body.append(pane)

    scrollToLazy(
      section.id,
      () => undefined,
      () => undefined,
      { pane },
    )
    requestLazyRender(section.id, true)
    await nextTick()
    await nextTick()

    expect(intersectionEnabled.value).toBe(false)
    await vi.advanceTimersByTimeAsync(160)
    expect(intersectionEnabled.value).toBe(true)
  })

  describe('scrollToLazy', () => {
    it('expands the operation behind a request-body anchor', () => {
      expect(expandedIdsFor(`${operationId}.body.name`)).toContain(operationId)
    })

    it('expands the operation whose path contains a response marker', () => {
      const dottedOperation = `${operationId}.responses.200.json`
      const expanded: string[] = []
      const link = { mediaType: 'application/xml', operationId: dottedOperation }
      const target = shallowRef<ResponsePropertyLink>()

      scrollToLazy(
        `${dottedOperation}.responses.200.name`,
        (id, value) => value && expanded.push(id),
        (id) => (id === operationId || id === dottedOperation ? { id } : undefined),
        { response: { link, target, root: null } },
      )

      expect(expanded).toStrictEqual([dottedOperation])
      expect(target.value).toBe(link)
    })

    it.each([
      { suffix: 'body.customer', link: undefined },
      {
        suffix: 'responses.200.customer',
        link: { mediaType: 'application/xml', operationId },
      },
    ])('uses the owning operation when another path starts with $suffix', ({ suffix, link }) => {
      const otherOperation = `${operationId}.${suffix}`
      const expanded: string[] = []

      scrollToLazy(
        `${otherOperation}.id`,
        (id, value) => value && expanded.push(id),
        (id) => (id === operationId || id === otherOperation ? { id } : undefined),
        { response: link ? { link, target: shallowRef(), root: null } : undefined },
      )

      expect(expanded).toStrictEqual([operationId])
    })

    it('waits for the property inside its operation when another section has the same ID', async () => {
      vi.useFakeTimers()
      const operation = document.createElement('section')
      const duplicate = document.createElement('button')
      const duplicateOwner = document.createElement('div')
      const property = document.createElement('button')
      const root = document.createElement('div')
      operation.id = duplicateOwner.id = operationId
      operation.setAttribute('data-scalar-operation', '')
      duplicate.id = property.id = `${operationId}.responses.200.name`
      duplicate.scrollIntoView = vi.fn()
      property.scrollIntoView = vi.fn()
      root.append(duplicate, duplicateOwner, operation)
      document.body.append(root)
      const link = { mediaType: 'application/xml', operationId }
      const target = shallowRef<ResponsePropertyLink>()

      try {
        scrollToLazy(property.id, () => undefined, navigationTree(), { response: { link, target, root } })
        await nextTick()
        expect(target.value).toBe(link)
        expect(duplicate.scrollIntoView).not.toHaveBeenCalled()

        operation.append(property)
        vi.advanceTimersToNextFrame()
        expect(document.activeElement).toBe(property)
        expect(property.scrollIntoView).toHaveBeenCalled()
        expect(duplicate.scrollIntoView).not.toHaveBeenCalled()
        expect(target.value).toBeUndefined()
      } finally {
        root.remove()
        vi.useRealTimers()
      }
    })

    it('expands the operation behind a callback anchor', () => {
      // The id continues past the `.responses.` marker the id parser splits on,
      // so the split alone lands on `…callbacks.onData.<url>.post`, which is not
      // a navigation entry.
      const anchor = `${operationId}.callbacks.onData.{$request.body#/url}.post.responses.200.id`

      expect(expandedIdsFor(anchor)).toContain(operationId)
    })

    it('expands the operation when a callback url expression holds a marker keyword', () => {
      // `.query.` inside the expression makes the parser split mid-expression.
      const anchor = `${operationId}.callbacks.onData.{$request.query.queryUrl}.post.body.id`

      expect(expandedIdsFor(anchor)).toContain(operationId)
    })

    it('expands the section behind a model anchor', () => {
      const getEntryById = (id: string) => (id === 'models/Planet' ? { id } : undefined)
      const expanded: string[] = []

      scrollToLazy('models/Planet.name', (id, value) => value && expanded.push(id), getEntryById)

      expect(expanded).toContain('models/Planet')
    })

    it('leaves an unresolvable anchor without expanding anything', () => {
      vi.useFakeTimers()

      expect(expandedIdsFor('nothing/here.body.name')).not.toContain(operationId)

      vi.useRealTimers()
    })

    it('keeps the page on the newest target while an earlier target is still rendering', async () => {
      vi.useFakeTimers()

      const pending = 'tag/planets/GET/planets'
      const rendered = 'tag/planets/POST/planets'
      const entries = new Map<string, { id: string; parent?: { id: string } }>([
        ['tag/planets', { id: 'tag/planets' }],
        [pending, { id: pending, parent: { id: 'tag/planets' } }],
        [rendered, { id: rendered, parent: { id: 'tag/planets' } }],
      ])
      const getEntryById = (id: string) => entries.get(id)

      // jsdom does not implement scrollIntoView, so each target records the scrolls it receives
      const scrolledTo: string[] = []
      for (const id of [pending, rendered]) {
        const element = document.createElement('section')
        element.id = id
        element.scrollIntoView = () => scrolledTo.push(id)
        document.body.append(element)
      }

      // Render one target up front, so only the other one is still lazy when the reader navigates
      requestLazyRender(rendered, true)
      await nextTick()
      await nextTick()

      scrollToLazy(pending, () => undefined, getEntryById)
      await nextTick()
      vi.advanceTimersToNextFrame()
      expect(scrolledTo.at(-1)).toBe(pending)

      // The reader navigates again before the lazy bus has rendered the first target
      scrollToLazy(rendered, () => undefined, getEntryById)
      await nextTick()
      for (let frame = 0; frame < 5; frame++) {
        vi.advanceTimersToNextFrame()
      }

      expect(scrolledTo.at(-1)).toBe(rendered)

      vi.useRealTimers()
    })
  })

  it('only scrolls to the newest target during rapid lazy navigation', async () => {
    vi.useFakeTimers()

    try {
      const targets = ['tag/rapid/GET/first', 'tag/rapid/GET/second', 'tag/rapid/GET/third']
      const scrolledTo: string[] = []

      for (const id of targets) {
        const element = document.createElement('section')
        element.id = id
        element.scrollIntoView = () => scrolledTo.push(id)
        document.body.append(element)

        scrollToLazy(
          id,
          () => undefined,
          () => undefined,
        )
        await nextTick()
      }

      // Every target is still lazy. Earlier freezes must not scroll even briefly
      // before the newest freeze restores the final position in the same frame.
      scrolledTo.length = 0
      vi.advanceTimersToNextFrame()
      expect(scrolledTo).toStrictEqual([targets[2]])

      scrolledTo.length = 0
      vi.advanceTimersToNextFrame()
      expect(scrolledTo).toStrictEqual([targets[2]])

      requestLazyRender(targets[2], true)
      await nextTick()
      await nextTick()

      scrolledTo.length = 0
      vi.advanceTimersToNextFrame()
      expect(scrolledTo).toStrictEqual([targets[2]])

      await vi.advanceTimersByTimeAsync(200)
      scrolledTo.length = 0
      vi.advanceTimersToNextFrame()
      expect(scrolledTo).toStrictEqual([])
    } finally {
      vi.useRealTimers()
    }
  })

  it('holds the target until delayed layout changes settle after lazy rendering completes', async () => {
    vi.useFakeTimers()

    try {
      const id = 'tag/settling/GET/settling'
      const element = document.createElement('section')
      element.id = id
      let top = 1000
      vi.spyOn(element, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, top, 400, 30))
      const scrollIntoView = vi.fn()
      element.scrollIntoView = scrollIntoView
      document.body.append(element)

      scrollToLazy(
        id,
        () => undefined,
        () => undefined,
      )
      await nextTick()

      scrollIntoView.mockClear()
      vi.advanceTimersToNextFrame()
      expect(scrollIntoView).toHaveBeenCalledTimes(1)

      requestLazyRender(id, true)
      await nextTick()
      await nextTick()

      // The queue can finish before later sections change height.
      scrollIntoView.mockClear()
      vi.advanceTimersToNextFrame()
      expect(scrollIntoView).toHaveBeenCalledTimes(1)

      await vi.advanceTimersByTimeAsync(80)
      top += 1200
      await vi.advanceTimersByTimeAsync(100)
      scrollIntoView.mockClear()
      vi.advanceTimersToNextFrame()
      expect(scrollIntoView).toHaveBeenCalledTimes(1)

      await vi.advanceTimersByTimeAsync(200)
      scrollIntoView.mockClear()
      vi.advanceTimersToNextFrame()
      expect(scrollIntoView).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  it.each(['wheel', 'touchstart', 'pointerdown', 'keydown'])(
    'releases the target and pending retries when the reader sends %s input',
    async (eventType) => {
      vi.useFakeTimers()
      const id = `cancel-${eventType}`
      scrollToLazy(
        id,
        () => undefined,
        () => undefined,
      )
      await nextTick()
      const event = eventType === 'keydown' ? new KeyboardEvent('keydown', { key: 'PageDown' }) : new Event(eventType)
      window.dispatchEvent(event)

      // The target appears after cancellation, as it can during slow lazy rendering.
      const element = document.createElement('h2')
      element.id = id
      element.scrollIntoView = vi.fn()
      document.body.append(element)
      await vi.advanceTimersByTimeAsync(500)
      expect(element.scrollIntoView).not.toHaveBeenCalled()
    },
  )

  it('holds a pending pane jump through host input and releases it on pane input', async () => {
    vi.useFakeTimers()
    const pane = document.createElement('div')
    pane.dataset.scalarScrollContainer = ''
    pane.scrollBy = vi.fn()
    const navigation = document.createElement('button')
    pane.append(navigation)
    document.body.append(pane)
    navigation.focus()
    const id = 'pending-pane-target'

    scrollToLazy(
      id,
      () => undefined,
      () => undefined,
      { focusTarget: false, pane },
    )
    await nextTick()
    document.body.dispatchEvent(new Event('wheel', { bubbles: true }))

    const target = document.createElement('h2')
    target.id = id
    target.tabIndex = -1
    pane.append(target)
    vi.advanceTimersToNextFrame()
    expect(pane.scrollBy).toHaveBeenCalled()
    expect(document.activeElement).toBe(navigation)

    vi.mocked(pane.scrollBy).mockClear()
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    vi.advanceTimersToNextFrame()
    expect(pane.scrollBy).toHaveBeenCalled()

    vi.mocked(pane.scrollBy).mockClear()
    pane.dispatchEvent(new Event('wheel', { bubbles: true }))
    vi.advanceTimersToNextFrame()
    expect(pane.scrollBy).not.toHaveBeenCalled()
  })

  it('honors scroll padding in nested scrollports without moving the host', () => {
    const host = document.createElement('div')
    const pane = document.createElement('div')
    const inner = document.createElement('div')
    const target = document.createElement('h2')

    for (const container of [host, pane, inner]) {
      container.style.overflowY = 'auto'
      container.scrollBy = vi.fn((options?: ScrollToOptions | number) => {
        if (typeof options === 'object') {
          container.scrollTop += options.top ?? 0
        }
      })
    }
    pane.dataset.scalarScrollContainer = ''
    pane.style.scrollPaddingTop = '10%'
    inner.style.scrollPaddingTop = '20px'
    target.style.scrollMarginTop = '12px'
    Object.defineProperty(pane, 'clientHeight', { value: 300 })
    vi.spyOn(pane, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 100, 500, 300))
    vi.spyOn(inner, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 250 - pane.scrollTop, 400, 200))
    vi.spyOn(target, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, 800 - inner.scrollTop - pane.scrollTop, 400, 30),
    )

    inner.append(target)
    pane.append(inner)
    host.append(pane)
    document.body.append(host)
    scrollToElement(target)

    expect(host.scrollBy).not.toHaveBeenCalled()
    expect(inner.scrollBy).toHaveBeenCalledExactlyOnceWith({ top: 518, behavior: 'instant' })
    expect(pane.scrollBy).toHaveBeenCalledExactlyOnceWith({ top: 140, behavior: 'instant' })
    expect(target.getBoundingClientRect().top).toBe(142)
  })

  it('does not retry an obsolete destination after a newer navigation', async () => {
    vi.useFakeTimers()
    scrollToLazy(
      'obsolete-target',
      () => undefined,
      () => undefined,
    )
    await nextTick()
    const latest = document.createElement('h2')
    latest.id = 'latest-target'
    latest.scrollIntoView = vi.fn()
    document.body.append(latest)
    scrollToLazy(
      latest.id,
      () => undefined,
      () => undefined,
    )
    await nextTick()

    const obsolete = document.createElement('h2')
    obsolete.id = 'obsolete-target'
    obsolete.scrollIntoView = vi.fn()
    document.body.append(obsolete)
    await vi.advanceTimersByTimeAsync(100)
    expect(obsolete.scrollIntoView).not.toHaveBeenCalled()
    expect(latest.scrollIntoView).toHaveBeenCalled()
  })

  it('bounds the hold when layout keeps changing', async () => {
    vi.useFakeTimers()
    const element = document.createElement('h2')
    element.id = 'continuously-moving-target'
    element.scrollIntoView = vi.fn()
    vi.spyOn(element, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, Date.now(), 400, 30))
    document.body.append(element)
    scrollToLazy(
      element.id,
      () => undefined,
      () => undefined,
    )
    await nextTick()
    await vi.advanceTimersByTimeAsync(3300)
    vi.mocked(element.scrollIntoView).mockClear()
    await vi.advanceTimersByTimeAsync(100)
    expect(element.scrollIntoView).not.toHaveBeenCalled()
  })

  it('keeps retrying a missing property before falling back to its operation', async () => {
    vi.useFakeTimers()
    const fallback = document.createElement('h2')
    fallback.id = 'tag/fallback/GET/fallback'
    fallback.scrollIntoView = vi.fn()
    document.body.append(fallback)
    const missing = `${fallback.id}.body.missing`
    scrollToLazy(
      missing,
      () => undefined,
      (id) => (id === fallback.id ? { id } : undefined),
    )
    // A large document can spend time flushing Vue before the first scroll attempt.
    vi.advanceTimersByTime(200)
    await nextTick()
    requestLazyRender(missing, true)
    await nextTick()
    await nextTick()
    await vi.advanceTimersByTimeAsync(3100)
    expect(fallback.scrollIntoView).toHaveBeenCalledTimes(1)
  })

  it('holds an already-rendered target while other layout work settles', async () => {
    vi.useFakeTimers()
    const element = document.createElement('h2')
    element.id = 'ready-target'
    element.scrollIntoView = vi.fn()
    document.body.append(element)
    requestLazyRender(element.id, true)
    await nextTick()
    await nextTick()
    scrollToLazy(
      element.id,
      () => undefined,
      () => undefined,
    )
    await nextTick()
    await vi.advanceTimersByTimeAsync(80)
    vi.mocked(element.scrollIntoView).mockClear()
    vi.advanceTimersToNextFrame()
    expect(element.scrollIntoView).toHaveBeenCalledTimes(1)
  })

  it('keeps intersection tracking paused through settling and releases it afterward', async () => {
    vi.useFakeTimers()
    vi.resetModules()
    const bus = await import('./lazy-bus')
    const element = document.createElement('h2')
    element.id = 'intersection-target'
    element.scrollIntoView = vi.fn()
    document.body.append(element)
    bus.scrollToLazy(
      element.id,
      () => undefined,
      () => undefined,
    )
    await nextTick()
    bus.requestLazyRender(element.id, true)
    await nextTick()
    await nextTick()
    await vi.advanceTimersByTimeAsync(120)
    expect(bus.intersectionEnabled.value).toBe(false)
    await vi.advanceTimersByTimeAsync(200)
    expect(bus.intersectionEnabled.value).toBe(true)
  })

  it.each([false, true])('releases a scrollbar movement without pointer input (nested: %s)', async (nested) => {
    vi.useFakeTimers()
    const wrapper = document.createElement('main')
    wrapper.style.overflowY = 'auto'
    const container = nested ? wrapper : document.documentElement
    container.scrollTop = 0
    const element = document.createElement('h2')
    element.id = `scrollbar-target-${nested}`
    vi.spyOn(element, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, 1000 - container.scrollTop, 400, 30),
    )
    element.scrollIntoView = vi.fn(() => {
      container.scrollTop = 1000
    })
    wrapper.append(element)
    document.body.append(wrapper)
    scrollToLazy(
      element.id,
      () => undefined,
      () => undefined,
    )
    await nextTick()

    container.scrollTop = 1200
    container.dispatchEvent(new Event('scroll'))
    vi.mocked(element.scrollIntoView).mockClear()
    await vi.advanceTimersByTimeAsync(100)
    expect(container.scrollTop).toBe(1200)
    expect(element.scrollIntoView).not.toHaveBeenCalled()
  })

  it('ignores scroll events from its own position corrections', async () => {
    vi.useFakeTimers()
    const element = document.createElement('h2')
    element.id = 'own-scroll-target'
    vi.spyOn(element, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, 1000 - document.documentElement.scrollTop, 400, 30),
    )
    element.scrollIntoView = vi.fn(() => {
      document.documentElement.scrollTop = 1000
    })
    document.body.append(element)
    scrollToLazy(
      element.id,
      () => undefined,
      () => undefined,
    )
    await nextTick()
    document.dispatchEvent(new Event('scroll'))
    vi.mocked(element.scrollIntoView).mockClear()
    vi.advanceTimersToNextFrame()
    expect(element.scrollIntoView).toHaveBeenCalledTimes(1)
  })

  it('keeps holding when native anchoring scrolls during a layout change', async () => {
    vi.useFakeTimers()
    const element = document.createElement('h2')
    element.id = 'anchored-scroll-target'
    let layoutTop = 1000
    vi.spyOn(element, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect(0, layoutTop - document.documentElement.scrollTop, 400, 30),
    )
    element.scrollIntoView = vi.fn(() => {
      document.documentElement.scrollTop = layoutTop
    })
    document.body.append(element)
    scrollToLazy(
      element.id,
      () => undefined,
      () => undefined,
    )
    await nextTick()

    layoutTop = 2200
    document.documentElement.scrollTop = 2200
    document.dispatchEvent(new Event('scroll'))
    vi.mocked(element.scrollIntoView).mockClear()
    vi.advanceTimersToNextFrame()
    expect(element.scrollIntoView).toHaveBeenCalledTimes(1)
  })

  it('does not read non-scrolling ancestors on each holding frame', async () => {
    vi.useFakeTimers()
    const wrapper = document.createElement('div')
    wrapper.style.overflowY = 'visible'
    const readScrollTop = vi.fn(() => 0)
    Object.defineProperty(wrapper, 'scrollTop', { get: readScrollTop })
    const element = document.createElement('h2')
    element.id = 'cached-scroll-target'
    element.scrollIntoView = vi.fn()
    wrapper.append(element)
    document.body.append(wrapper)
    scrollToLazy(
      element.id,
      () => undefined,
      () => undefined,
    )
    await nextTick()
    await vi.advanceTimersByTimeAsync(100)
    expect(readScrollTop).not.toHaveBeenCalled()
  })

  afterEach(() => {
    window.dispatchEvent(new Event('wheel'))
    vi.useRealTimers()
    vi.restoreAllMocks()
    document.body.replaceChildren()
    document.documentElement.scrollTop = 0
  })

  it.each([
    { name: 'no headers', headers: [], expected: 0 },
    { name: 'a fixed header', headers: [[0, 60, 0, 800]], expected: 60 },
    {
      name: 'stacked bars in reverse DOM order',
      headers: [
        [48, 40, 0, 800],
        [0, 48, 0, 800],
      ],
      expected: 88,
    },
    { name: 'a sidebar beside the target', headers: [[0, 600, 0, 180]], expected: 0 },
    { name: 'an offscreen header', headers: [[-100, 60, 0, 800]], expected: 0 },
    { name: 'a floating bar below the top', headers: [[100, 60, 0, 800]], expected: 0 },
  ])('measures $name', ({ headers, expected }) => {
    const target = document.createElement('h2')
    document.body.append(target)
    vi.spyOn(target, 'getBoundingClientRect').mockReturnValue(new DOMRect(200, 0, 400, 30))
    for (const [top, height, left, width] of headers) {
      const header = document.createElement('nav')
      header.dataset.scalarScrollHeader = ''
      header.style.position = 'fixed'
      document.body.append(header)
      vi.spyOn(header, 'getBoundingClientRect').mockReturnValue(new DOMRect(left, top, width, height))
    }
    expect(getStickyHeaderOffset(target)).toBe(expected)
  })
  it('counts the breadcrumb bar below a custom host header', () => {
    const target = document.createElement('h2')
    target.style.scrollMarginTop = '64px'
    const breadcrumb = document.createElement('nav')
    breadcrumb.dataset.scalarScrollHeader = ''
    breadcrumb.style.position = 'sticky'
    document.body.append(target, breadcrumb)
    vi.spyOn(target, 'getBoundingClientRect').mockReturnValue(new DOMRect(200, 0, 400, 30))
    vi.spyOn(breadcrumb, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 64, 800, 48))
    expect(getStickyHeaderOffset(target)).toBe(112)
  })

  it.each([false, true])(
    'ignores unregistered decorations while measuring a registered header (nested: %s)',
    (nested) => {
      const target = document.createElement('h2')
      const flare = document.createElement('div')
      const decoration = nested ? document.createElement('div') : flare
      if (nested) {
        flare.append(decoration)
      }
      decoration.style.position = 'fixed'
      const header = document.createElement('nav')
      header.dataset.scalarScrollHeader = ''
      header.style.position = 'fixed'
      // A non-interactive header can still obscure content and must retain its offset.
      header.style.pointerEvents = 'none'
      document.body.append(target, flare, header)
      vi.spyOn(target, 'getBoundingClientRect').mockReturnValue(new DOMRect(200, 0, 400, 30))
      vi.spyOn(decoration, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 800, 600))
      vi.spyOn(header, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 800, 60))

      expect(getStickyHeaderOffset(target)).toBe(60)
    },
  )

  it('skips computed styles for elements that cannot cover the target', () => {
    const target = document.createElement('h2')
    const sidebar = document.createElement('aside')
    const hidden = document.createElement('div')
    sidebar.dataset.scalarScrollHeader = ''
    hidden.dataset.scalarScrollHeader = ''
    document.body.append(target, sidebar, hidden)
    vi.spyOn(target, 'getBoundingClientRect').mockReturnValue(new DOMRect(200, 0, 400, 30))
    vi.spyOn(sidebar, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 180, 600))
    const getComputedStyle = vi.spyOn(window, 'getComputedStyle')

    expect(getStickyHeaderOffset(target)).toBe(0)
    expect(getComputedStyle).not.toHaveBeenCalled()
  })
  it('measures headers only while registered and connected', () => {
    const target = document.createElement('h2')
    const header = document.createElement('nav')
    header.style.position = 'fixed'
    document.body.append(target, header)
    vi.spyOn(target, 'getBoundingClientRect').mockReturnValue(new DOMRect(200, 0, 400, 30))
    const measure = vi.spyOn(header, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 800, 60))

    expect(getStickyHeaderOffset(target)).toBe(0)
    expect(measure).not.toHaveBeenCalled()
    header.dataset.scalarScrollHeader = ''
    expect(getStickyHeaderOffset(target)).toBe(60)
    delete header.dataset.scalarScrollHeader
    expect(getStickyHeaderOffset(target)).toBe(0)
    header.dataset.scalarScrollHeader = ''
    header.remove()
    expect(getStickyHeaderOffset(target)).toBe(0)
  })

  it.each(['static', 'hidden', 'collapse'])('ignores a registered header with state %s', (state) => {
    const target = document.createElement('h2')
    const header = document.createElement('nav')
    header.dataset.scalarScrollHeader = ''
    header.style.position = state === 'static' ? 'static' : 'fixed'
    header.style.visibility = state === 'static' ? 'visible' : state
    document.body.append(target, header)
    vi.spyOn(target, 'getBoundingClientRect').mockReturnValue(new DOMRect(200, 0, 400, 30))
    vi.spyOn(header, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 800, 60))
    expect(getStickyHeaderOffset(target)).toBe(0)
  })
})
