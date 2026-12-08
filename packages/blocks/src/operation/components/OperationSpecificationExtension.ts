import { h } from 'vue'

import { SpecificationExtensions } from '../../specification-extensions'

type Props = {
  value: Record<string, unknown> | undefined
  showExtensions?: string[]
  compact?: boolean
}

/** Renders selected extensions in hosts that use the default renderer. */
export const OperationSpecificationExtension = ({ value, showExtensions, compact }: Props) =>
  h(SpecificationExtensions, {
    compact,
    extensions: Object.fromEntries(
      (showExtensions ?? [])
        .filter((name) => name.startsWith('x-') && value && Object.hasOwn(value, name))
        .map((name) => [name, value?.[name]]),
    ),
  })
OperationSpecificationExtension.props = ['value', 'showExtensions', 'compact']
