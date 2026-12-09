import { ScalarLoading } from '@scalar/components/loading'
import { createWorkspaceEventBus } from '@scalar/workspace-store/events'
import { type VueWrapper, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { type ShallowRef, nextTick, ref, shallowRef } from 'vue'

import { CLIENT_LAUNCHER_SYMBOL, type ClientLauncher, type ClientLoadingStatus } from '../client-launcher'
import TestRequestButton from './TestRequestButton.vue'

/**
 * The launcher of an API reference in the middle of the first download of its client, with no button recorded as
 * waiting for it yet. The tests hold on to `origin` to record a button themselves.
 */
const createDownloadingLauncher = (): { launcher: ClientLauncher; origin: ShallowRef<HTMLElement | null> } => {
  const origin = shallowRef<HTMLElement | null>(null)
  const launcher: ClientLauncher = {
    status: ref<ClientLoadingStatus>('loading'),
    origin,
    open: vi.fn<ClientLauncher['open']>(),
  }

  return { launcher, origin }
}

/** Mounts the button of `GET /planets` inside a reference that provides `launcher` */
const mountButton = (launcher: ClientLauncher): VueWrapper =>
  mount(TestRequestButton, {
    props: { id: 'list-planets', method: 'get', path: '/planets', eventBus: createWorkspaceEventBus() },
    global: { provide: { [CLIENT_LAUNCHER_SYMBOL]: launcher } },
  })

/** What the button tells of the download: to assistive technology, and to the eye */
const getDownload = (wrapper: VueWrapper): { busy: string | undefined; spinner: boolean } => ({
  busy: wrapper.get('button').attributes('aria-busy'),
  spinner: wrapper.findComponent(ScalarLoading).exists(),
})

describe('TestRequestButton', () => {
  it('is not busy from its first render on when it mounts during a download that no button asked for', () => {
    // Something asked for the client over the event bus before this button was on the page
    const { launcher } = createDownloadingLauncher()

    const wrapper = mountButton(launcher)

    // Read before Vue has had a tick to tidy up, so a single busy render would show here
    expect(getDownload(wrapper)).toStrictEqual({ busy: undefined, spinner: false })
  })

  it('shows the download once it is the button the client is downloaded for', async () => {
    const { launcher, origin } = createDownloadingLauncher()
    const wrapper = mountButton(launcher)

    origin.value = wrapper.get('button').element
    await nextTick()

    expect(getDownload(wrapper)).toStrictEqual({ busy: 'true', spinner: true })
  })
})
