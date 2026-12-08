import { type App, createApp, h } from 'vue'

import { getOperationPath } from '../shared/get-operation-path'
import { resolveMountElement } from '../shared/mount'
import Operation from './Operation.vue'
import type { OperationProps } from './types'

let operationAppCount = 0

/** Mount an OpenAPI operation from the active workspace document without a Vue host. */
export const createOperation = (
  el: HTMLElement | string,
  options: OperationProps,
): { app: App; destroy: () => void } => {
  const element = resolveMountElement(el)
  if (!getOperationPath(options.store.workspace.activeDocument, options.path, options.method)) {
    throw new Error(`Operation not found: ${options.method.toUpperCase()} ${options.path}`)
  }

  const app = createApp(() => h(Operation, options))
  app.config.idPrefix = `scalar-operation-${++operationAppCount}`
  app.mount(element)
  return { app, destroy: () => app.unmount() }
}
