import { isElectron } from '@scalar/helpers/general/is-electron'
import type { HarRequest } from '@scalar/types/snippetz'
import {
  type OperationToHarProps,
  operationToHar as convertOperationToHar,
} from '@scalar/workspace-store/request-example'

import { APP_VERSION } from '@/constants'

export type { OperationToHarProps }

/**
 * Converts an OpenAPI operation to a HAR request for code snippets.
 *
 * The conversion lives in `@scalar/workspace-store`; this adds the app version the desktop app
 * sends as its `User-Agent` when default headers are on.
 */
export const operationToHar = (props: OperationToHarProps): HarRequest =>
  convertOperationToHar({ ...props, defaultHeaderOptions: props.defaultHeaderOptions ?? getDefaultHeaderOptions() })

/** The runtime details the desktop app sends as its `User-Agent`. */
export const getDefaultHeaderOptions = (): NonNullable<OperationToHarProps['defaultHeaderOptions']> => ({
  isElectron: isElectron(),
  appVersion: APP_VERSION,
})
