import {
  Decoration,
  type DecorationSet,
  EditorView,
  type Extension,
  ViewPlugin,
  type ViewUpdate,
  WidgetType,
} from '@scalar/use-codemirror'
import { type ParseError, findNodeAtLocation, parseTree } from 'jsonc-parser'

import type { RequestBodyTypeField } from './request-body-types'

/** The payload path and property name used to locate a discriminator in the editor. */
export type InlineBodyTypeField = Pick<RequestBodyTypeField, 'key' | 'path' | 'propertyName'>
type InlineRange = { key: string; from: number; to: number }
type UpdateTarget = (key: string, element: HTMLElement, mounted: boolean) => void

/** Locate discriminator attributes by their object path, including indices in arrays. */
const getInlineBodyTypeRanges = (text: string, fields: readonly InlineBodyTypeField[]): InlineRange[] => {
  if (!fields.length) {
    return []
  }
  const errors: ParseError[] = []
  try {
    const root = parseTree(text, errors, { disallowComments: true })
    if (!root || errors.length) {
      return []
    }
    return fields.flatMap(({ key, path, propertyName }) => {
      const value = findNodeAtLocation(root, [...path, propertyName])
      const name = value?.parent?.children?.[0]
      if (!name || !value) {
        return []
      }
      const end = value.offset + value.length
      // An inline decoration must stay on one line, even for an unexpected value.
      const to =
        value.type === 'string' && !text.slice(name.offset, end).includes('\n') ? end : name.offset + name.length
      return [{ key, from: name.offset, to }]
    })
  } catch {
    // Deeply nested JSON can exceed the parser's stack. The raw editor is still usable.
    return []
  }
}

class BodyTypeAnchor extends WidgetType {
  constructor(
    private key: string,
    private updateTarget: UpdateTarget,
  ) {
    super()
  }

  override eq(other: BodyTypeAnchor): boolean {
    return other.key === this.key
  }

  override toDOM(view: EditorView): HTMLElement {
    const element = view.dom.ownerDocument.createElement('span')
    this.updateTarget(this.key, element, true)
    return element
  }

  override destroy(element: HTMLElement): void {
    this.updateTarget(this.key, element, false)
  }
}

/** Keep the JSON editable and give Vue a DOM anchor for the existing searchable picker. */
export const inlineRequestBodyTypes = (
  fields: readonly InlineBodyTypeField[],
  updateTarget: UpdateTarget,
  openPicker: (key: string) => void,
): Extension => {
  const decorate = (view: EditorView): DecorationSet =>
    Decoration.set(
      getInlineBodyTypeRanges(view.state.doc.toString(), fields).flatMap(({ key, from, to }) => [
        Decoration.mark({ class: 'cm-body-type', attributes: { 'data-body-type-key': key } }).range(from, to),
        Decoration.widget({ widget: new BodyTypeAnchor(key, updateTarget), side: 1 }).range(to),
      ]),
      true,
    )

  return [
    ViewPlugin.define(
      (view) => ({
        decorations: decorate(view),
        update(update: ViewUpdate): void {
          if (update.docChanged) {
            this.decorations = decorate(update.view)
          }
        },
      }),
      {
        decorations: (plugin) => plugin.decorations,
        eventHandlers: {
          click(event, view) {
            const key =
              event.target instanceof Element
                ? event.target.closest<HTMLElement>('[data-body-type-key]')?.dataset.bodyTypeKey
                : undefined
            if (
              key === undefined ||
              !view.state.selection.main.empty ||
              event.shiftKey ||
              event.metaKey ||
              event.ctrlKey
            ) {
              return false
            }
            openPicker(key)
            return true
          },
        },
      },
    ),
    EditorView.baseTheme({
      '.cm-body-type': {
        cursor: 'pointer',
        textDecoration: 'underline dotted var(--scalar-color-3)',
        textUnderlineOffset: '3px',
      },
      '.cm-body-type:hover': {
        backgroundColor: 'var(--scalar-background-2)',
      },
    }),
  ]
}
