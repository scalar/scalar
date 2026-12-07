// @vitest-environment jsdom

import '@angular/compiler'
import { TestBed, getTestBed } from '@angular/core/testing'
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing'
import { createApiReference } from '@scalar/api-reference'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { ScalarApiReference } from '../dist/index.js'

vi.mock('@scalar/api-reference', () => ({ createApiReference: vi.fn() }))

describe('index', () => {
  beforeAll(() => {
    getTestBed().initTestEnvironment(BrowserTestingModule, platformBrowserTesting())
  })

  afterAll(() => {
    getTestBed().resetTestEnvironment()
  })

  it('updates the mounted reference and destroys it with the Angular component', async () => {
    const updateConfiguration = vi.fn()
    const destroy = vi.fn()
    const initial = { url: '/openapi.json' }
    const next = { url: '/other.json' }

    vi.mocked(createApiReference).mockReturnValue({
      app: { mount: vi.fn(), unmount: vi.fn(), onUnmount: vi.fn() },
      getConfiguration: () => initial,
      updateConfiguration,
      destroy,
    })

    const fixture = TestBed.createComponent(ScalarApiReference)
    fixture.componentRef.setInput('configuration', initial)
    fixture.detectChanges()

    await vi.waitFor(() => expect(createApiReference).toHaveBeenCalledExactlyOnceWith(expect.any(HTMLElement), initial))

    fixture.componentRef.setInput('configuration', next)
    fixture.detectChanges()

    expect(updateConfiguration).toHaveBeenCalledExactlyOnceWith(next)
    expect(createApiReference).toHaveBeenCalledTimes(1)

    fixture.destroy()

    expect(destroy).toHaveBeenCalledTimes(1)
  })
})
