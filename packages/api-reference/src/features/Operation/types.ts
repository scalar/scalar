import type { OperationRendererProps } from '@scalar/blocks/operation/reference'
import type { ApiReferenceConfigurationRaw } from '@scalar/types/api-reference'

/**
 * Operation renderer inputs plus the Reference's Classic disclosure state and modern action options.
 */
export type OperationProps = Omit<OperationRendererProps, 'options'> & {
  options: OperationRendererProps['options'] & Pick<ApiReferenceConfigurationRaw, 'hideOpenInAiLinks' | 'mcp'>
  isCollapsed: boolean
  /**
   * The prompt Open in hands the apps, for a host that publishes a page of its own for the
   * operation, in place of one that points them at the OpenAPI document. With it, Open in shows
   * whatever the source of the document. It goes to every app in the menu, so it must name nothing
   * private.
   */
  openInPrompt?: string
}
