import { describe, expect, it } from 'vitest'

import { isRouteOperationRemoved } from './is-route-operation-removed'

const get = { operationId: 'listWidgets' }
const post = { operationId: 'createWidget' }

describe('is-route-operation-removed', () => {
  it('detects removal of one method while keeping another on the same path', () => {
    const previous = { paths: { '/widgets': { get, post } } }
    const next = { paths: { '/widgets': { post } } }

    expect(isRouteOperationRemoved(previous, next, '/widgets', 'get')).toBe(true)
    expect(isRouteOperationRemoved(previous, next, '/widgets', 'post')).toBe(false)
    expect(isRouteOperationRemoved(previous, next, '/widgets', 'put')).toBe(false)
  })

  it('resolves both path item and operation references', () => {
    const previous = {
      paths: {
        '/widgets': {
          $ref: '#/components/pathItems/widgets',
          '$ref-value': { get: { $ref: '#/x-ext/get', '$ref-value': get } },
        },
      },
    }

    expect(isRouteOperationRemoved(previous, { paths: { '/widgets': { get } } }, '/widgets', 'get')).toBe(false)
    expect(isRouteOperationRemoved(previous, {}, '/widgets', 'get')).toBe(true)
    expect(isRouteOperationRemoved({}, previous, '/widgets', 'get')).toBe(false)
  })

  it('matches additionalOperations by the exact method name', () => {
    const previous = { paths: { '/widgets': { additionalOperations: { COPY: get } } } }
    const next = { paths: { '/widgets': { additionalOperations: { Copy: get } } } }

    expect(isRouteOperationRemoved(previous, next, '/widgets', 'COPY')).toBe(true)
    expect(isRouteOperationRemoved(previous, next, '/widgets', 'Copy')).toBe(false)
  })

  it('ignores inherited path entries and inherited additional methods', () => {
    const owned = { paths: { '/widgets': { get, additionalOperations: { COPY: get } } } }
    const inheritedPath = { paths: Object.setPrototypeOf({}, owned.paths) }
    const inheritedMethod = {
      paths: { '/widgets': { additionalOperations: Object.setPrototypeOf({}, { COPY: get }) } },
    }

    expect(isRouteOperationRemoved(owned, inheritedPath, '/widgets', 'get')).toBe(true)
    expect(isRouteOperationRemoved(inheritedPath, {}, '/widgets', 'get')).toBe(false)
    expect(isRouteOperationRemoved(owned, inheritedMethod, '/widgets', 'COPY')).toBe(true)
    expect(isRouteOperationRemoved(inheritedMethod, {}, '/widgets', 'COPY')).toBe(false)
  })
})
