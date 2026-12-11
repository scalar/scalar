import { type App, type MaybeRefOrGetter, createApp, h, toRef, toValue } from 'vue'

import { getOperationPath } from '../shared/get-operation-path'
import { resolveMountElement } from '../shared/mount'
import { NAVIGATION_URLS } from './navigation-urls'
import Operation from './Operation.vue'
import type { OperationProps } from './types'

let operationAppCount = 0

/** Mount an OpenAPI operation from the active workspace document without a Vue host. */
export const createOperation = (
  el: HTMLElement | string,
  options: OperationProps & {
    /** Host URLs keyed by generated navigation ID. */
    navigationUrls?: MaybeRefOrGetter<ReadonlyMap<string, string>>
  },
): { app: App; destroy: () => void } => {
  const element = resolveMountElement(el)
  if (!getOperationPath(options.store.workspace.activeDocument, options.path, options.method)) {
    throw new Error(`Operation not found: ${options.method.toUpperCase()} ${options.path}`)
  }

  const app = createApp(() => {
    const { navigationUrls, ...props } = options
    return h(Operation, props)
  })
  const { navigationUrls } = options
  if (navigationUrls) {
    app.provide(
      NAVIGATION_URLS,
      toRef(() => toValue(navigationUrls)),
    )
  }
  app.config.idPrefix = `scalar-operation-${++operationAppCount}`
  app.mount(element)
  return { app, destroy: () => app.unmount() }
}
