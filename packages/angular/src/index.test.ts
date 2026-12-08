// @vitest-environment jsdom

import '@angular/compiler'
import { TestBed, getTestBed } from '@angular/core/testing'
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { ScalarApiReference } from '../dist/index.js'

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
    getTestBed().initTestEnvironment(BrowserTestingModule, platformBrowserTesting())
  })

  afterAll(() => {
    renderer.ready.resolve()
    getTestBed().resetTestEnvironment()
  })

  it('updates the mounted reference and destroys it with the Angular component', async () => {
    const updateConfiguration = vi.fn()
    const destroy = vi.fn()
    const initial = { url: '/openapi.json' }
    const pending = { url: '/pending.json' }
    const next = { url: '/other.json' }

    renderer.create.mockReturnValue({
      app: { mount: vi.fn(), unmount: vi.fn(), onUnmount: vi.fn() },
      getConfiguration: () => initial,
      updateConfiguration,
      destroy,
    })

    const fixture = TestBed.createComponent(ScalarApiReference)
    fixture.componentRef.setInput('configuration', initial)
    fixture.detectChanges()

    const abandoned = TestBed.createComponent(ScalarApiReference)
    abandoned.componentRef.setInput('configuration', initial)
    abandoned.detectChanges()
    await renderer.started.promise

    fixture.componentRef.setInput('configuration', pending)
    fixture.detectChanges()
    abandoned.destroy()
    renderer.ready.resolve()
    await vi.dynamicImportSettled()

    expect(renderer.create).toHaveBeenCalledExactlyOnceWith(expect.any(HTMLElement), pending)

    fixture.componentRef.setInput('configuration', next)
    fixture.detectChanges()

    expect(updateConfiguration).toHaveBeenCalledExactlyOnceWith(next)
    expect(renderer.create).toHaveBeenCalledTimes(1)

    fixture.destroy()

    expect(destroy).toHaveBeenCalledTimes(1)
  })
})
