// @vitest-environment jsdom

import '@angular/compiler'
import { TestBed, getTestBed } from '@angular/core/testing'
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { Scalar } from '../dist/index.js'

const renderer = vi.hoisted(() => ({
  create: vi.fn<typeof import('@scalar/api-reference').createApiReference>(),
  started: Promise.withResolvers<void>(),
  ready: Promise.withResolvers<void>(),
}))

vi.mock('@scalar/api-reference', async () => {
  renderer.started.resolve()
  await renderer.ready.promise
  return { createApiReference: renderer.create }
})

describe('index', () => {
  beforeAll(() => {
    vi.stubGlobal('__VUE_OPTIONS_API__', undefined)
    vi.stubGlobal('__VUE_PROD_HYDRATION_MISMATCH_DETAILS__', undefined)
    vi.stubGlobal('__VUE_PROD_DEVTOOLS__', undefined)
    getTestBed().initTestEnvironment(BrowserTestingModule, platformBrowserTesting())
  })

  afterAll(() => {
    renderer.ready.resolve()
    getTestBed().resetTestEnvironment()
    vi.unstubAllGlobals()
  })

  it('updates the mounted reference and destroys it with the Angular component', async () => {
    const updateConfiguration = vi.fn()
    const destroy = vi.fn()
    const initial = { url: '/openapi.json' }
    const pending = { url: '/pending.json' }
    const next = [{ url: '/public.json' }, { url: '/admin.json', _integration: null }]

    renderer.create.mockReturnValue({
      app: { mount: vi.fn(), unmount: vi.fn(), onUnmount: vi.fn() },
      getConfiguration: () => initial,
      updateConfiguration,
      destroy,
    })

    const fixture = TestBed.createComponent(Scalar)
    fixture.componentRef.setInput('configuration', initial)
    fixture.detectChanges()

    const abandoned = TestBed.createComponent(Scalar)
    abandoned.componentRef.setInput('configuration', initial)
    abandoned.detectChanges()
    await renderer.started.promise

    expect(globalThis).toMatchObject({
      __VUE_OPTIONS_API__: true,
      __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: true,
      __VUE_PROD_DEVTOOLS__: false,
    })

    fixture.componentRef.setInput('configuration', pending)
    fixture.detectChanges()
    abandoned.destroy()
    renderer.ready.resolve()
    await vi.dynamicImportSettled()

    expect(renderer.create).toHaveBeenCalledExactlyOnceWith(expect.any(HTMLElement), {
      ...pending,
      _integration: 'angular',
    })

    fixture.componentRef.setInput('configuration', next)
    fixture.detectChanges()

    expect(updateConfiguration).toHaveBeenCalledExactlyOnceWith([
      { url: '/public.json', _integration: 'angular' },
      { url: '/admin.json', _integration: null },
    ])
    expect(renderer.create).toHaveBeenCalledTimes(1)

    fixture.destroy()

    expect(destroy).toHaveBeenCalledTimes(1)
  })
})
