import { Type } from '@scalar/typebox'
import { object, optional, string } from '@scalar/validation'

export const XScalarSelectedServerSchema = Type.Object({
  'x-scalar-selected-server': Type.Optional(Type.String()),
})

export type XScalarSelectedServer = {
  /**
   * The OpenAPI server URL or a key for a shared template. In AsyncAPI, this is the key in `document.servers`.
   */
  'x-scalar-selected-server'?: string
}

export const XScalarSelectedServer = object(
  {
    'x-scalar-selected-server': optional(
      string({
        typeComment:
          'The OpenAPI server URL or a key for a shared template. In AsyncAPI, this is the key in `document.servers`.',
      }),
    ),
  },
  {
    typeName: 'XScalarSelectedServer',
    typeComment:
      'The OpenAPI server URL or a key for a shared template. In AsyncAPI, this is the key in `document.servers`.',
  },
)
