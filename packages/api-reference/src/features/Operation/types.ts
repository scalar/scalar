import type { OperationRendererProps } from '@scalar/blocks/operation/reference'
import type { ApiReferenceConfigurationRaw } from '@scalar/types/api-reference'

/**
 * Operation renderer inputs plus the Reference's Classic disclosure state, and the MCP server the
 * row of actions of the modern layout offers.
 */
export type OperationProps = Omit<OperationRendererProps, 'options'> & {
  options: OperationRendererProps['options'] & Pick<ApiReferenceConfigurationRaw, 'mcp'>
  isCollapsed: boolean
}
