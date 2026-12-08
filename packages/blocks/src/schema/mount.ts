import { ScalarTeleportRoot } from '@scalar/components/teleport'
import { escapeJsonPointer } from '@scalar/helpers/json/escape-json-pointer'
import { getOwnEntry } from '@scalar/helpers/object/get-own-entry'
import type { WorkspaceStore } from '@scalar/workspace-store/client'
import { resolve } from '@scalar/workspace-store/resolve'
import { isOpenApiDocument } from '@scalar/workspace-store/schemas/type-guards'
import type { OpenApiDocument, SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import { type App, computed, createApp, h } from 'vue'

import { getWrapperClass, resolveMountElement } from '../shared/mount'
import { isDisplaySchemaObject } from './helpers/is-display-schema-object'
import Schema from './Schema.vue'
import type { SchemaOptions } from './types'

/** Options for mounting a named OpenAPI schema in a browser. */
export type CreateSchemaOptions = {
  /** Workspace store with the API description already loaded. */
  store: WorkspaceStore
  /** Key of the schema in the active document's components.schemas. */
  schemaName: string
  /** Display settings for the schema tree. */
  schemaOptions?: Omit<SchemaOptions, 'document' | 'hideModels' | 'linkablePropertyPath' | 'showExtensions'>
  /** Force dark or light mode. Omit to inherit the host page's color mode. */
  darkMode?: boolean
}

type SchemaContext = {
  document: OpenApiDocument
  schema: SchemaObject | boolean
}

/** Mount the Schema block into a DOM element from a caller-owned workspace store. */
export const createSchema = (
  el: HTMLElement | string,
  { store, schemaName, schemaOptions, darkMode }: CreateSchemaOptions,
): { app: App; destroy: () => void } => {
  const element = resolveMountElement(el)

  const resolveContext = (): SchemaContext | undefined => {
    const activeDocument = store.workspace.activeDocument
    if (!isOpenApiDocument(activeDocument)) {
      return undefined
    }

    const schema = getOwnEntry(activeDocument.components?.schemas, schemaName)
    if (typeof schema === 'boolean' || isDisplaySchemaObject(schema)) {
      return { document: activeDocument, schema }
    }
    return undefined
  }

  const initialContext = resolveContext()
  if (!initialContext) {
    throw new Error(`Schema not found: ${schemaName}`)
  }

  const context = computed<SchemaContext & { key: symbol }>((previous) => {
    const current = resolveContext()
    // Keep the last schema paired with its own document across a missing selection.
    if (previous && (!current || (current.document === previous.document && current.schema === previous.schema))) {
      return previous
    }
    // The tree sets up reference scope and cycle tracking from the schema at mount.
    return { ...(current ?? initialContext), key: Symbol() }
  })

  const app = createApp(() =>
    h('div', { class: getWrapperClass(darkMode) }, [
      h(ScalarTeleportRoot, null, {
        default: () => {
          const { key, document, schema } = context.value
          return h(Schema, {
            key,
            name: schemaName,
            schema: typeof schema === 'boolean' ? resolve.schema(schema) : schema,
            cycleKey: `#/components/schemas/${escapeJsonPointer(schemaName)}`,
            eventBus: null,
            options: { ...schemaOptions, document, hideModels: true },
          })
        },
      }),
    ]),
  )
  app.mount(element)

  return { app, destroy: () => app.unmount() }
}
