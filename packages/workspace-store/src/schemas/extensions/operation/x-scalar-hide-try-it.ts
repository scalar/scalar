import { Type } from '@scalar/typebox'
import { boolean, object, optional } from '@scalar/validation'

/**
 * An OpenAPI extension to hide the "Test Request" button for a specific operation.
 *
 * @example
 * ```yaml
 * paths:
 *   /sensitive-endpoint:
 *     get:
 *       x-scalar-hide-try-it: true
 *       summary: No Try It Out for this operation
 * ```
 */
export const XScalarHideTryItSchema = Type.Object({
  'x-scalar-hide-try-it': Type.Optional(Type.Boolean()),
})

export type XScalarHideTryIt = {
  /**
   * When true, hides the "Test Request" button for this specific operation.
   *
   * @example
   * ```yaml
   * x-scalar-hide-try-it: true
   * ```
   */
  'x-scalar-hide-try-it'?: boolean
}

export const XScalarHideTryIt = object(
  {
    'x-scalar-hide-try-it': optional(
      boolean({
        typeComment: 'Whether to hide the Test Request button for this operation',
      }),
    ),
  },
  {
    typeName: 'XScalarHideTryIt',
    typeComment: 'Hide the Try It Out button for a specific operation',
  },
)
