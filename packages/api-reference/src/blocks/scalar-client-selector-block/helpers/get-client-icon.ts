import type { Icon } from '@scalar/components/icon'
import { clients } from '@scalar/snippetz/clients'
import type { TargetId } from '@scalar/types/snippetz'

/** Read the selector icon for a Snippetz target. */
export const getClientIcon = (target: TargetId): Icon | undefined => clients.find(({ key }) => key === target)?.icon
