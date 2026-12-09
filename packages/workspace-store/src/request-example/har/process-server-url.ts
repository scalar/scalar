import { getResolvedUrl } from '@/request-example/builder'
import type { ServerObject } from '@/schemas/v3.2/strict/openapi-document'

/** Resolves server variable defaults before joining the operation path. */
export const processServerUrl = (server: ServerObject | null, path: string): string =>
  server?.url ? getResolvedUrl({ server, path }) : path
