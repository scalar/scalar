import { Type } from '@scalar/typebox'
import { boolean, object, optional } from '@scalar/validation'

/**
 * An OpenAPI document-level extension to hide the "Test Request" button for all operations.
 * Individual operations can override this with their own `x-scalar-hide-try-it`.
 *
 * @example
 * ```yaml
 * x-scalar-hide-try-it: true
 * paths:
 *   /public-endpoint:
 *     get:
 *       x-scalar-hide-try-it: false
 *       summary: Try It Out is restored for this operation
 * ```
 */
export const XScalarHideTryItDocumentSchema = Type.Object({
  'x-scalar-hide-try-it': Type.Optional(Type.Boolean()),
})

export type XScalarHideTryItDocument = {
  /**
   * When true, hides the "Test Request" button for all operations in the document.
   * Individual operations can override this with their own `x-scalar-hide-try-it`.
   *
   * @example
   * ```yaml
   * x-scalar-hide-try-it: true
   * ```
   */
  'x-scalar-hide-try-it'?: boolean
}

export const XScalarHideTryItDocument = object(
  {
    'x-scalar-hide-try-it': optional(
      boolean({
        typeComment: 'Whether to hide the Test Request button for all operations in the document',
      }),
    ),
  },
  {
    typeName: 'XScalarHideTryItDocument',
    typeComment: 'Hide the Try It Out button for all operations in the document',
  },
)
