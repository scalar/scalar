import type { OperationRendererProps } from '@scalar/blocks/operation/reference'

/** Operation renderer inputs plus the Reference's Classic disclosure state. */
export type OperationProps = OperationRendererProps & { isCollapsed: boolean }
