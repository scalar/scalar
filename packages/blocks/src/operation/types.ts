import type { ApiReferenceConfigurationRaw } from '@scalar/types/api-reference'
import type { WorkspaceStore } from '@scalar/workspace-store/client'
import type { AuthStore } from '@scalar/workspace-store/entities/auth'
import type { WorkspaceEventBus } from '@scalar/workspace-store/events'
import type { NodeInput } from '@scalar/workspace-store/helpers/get-resolved-ref'
import type { MergedSecuritySchemes } from '@scalar/workspace-store/request-example'
import type {
  OpenApiDocument,
  PathItemObject,
  ServerObject,
} from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'

import type { ClientOptionGroup } from '../code-example'
import type { HeadingLevel } from '../shared/use-document-outline'

/** Resolved document and workspace state required by the shared operation renderer. */
export type OperationRendererProps = {
  id: string
  method: string
  /** The subset of the configuration object required for the operation component */
  options: Pick<
    ApiReferenceConfigurationRaw,
    | 'baseServerURL'
    | 'servers'
    | 'expandAllParameters'
    | 'expandAllResponses'
    | 'hideModels'
    | 'hideModelNames'
    | 'hideTestRequestButton'
    | 'layout'
    | 'orderRequiredPropertiesFirst'
    | 'orderSchemaPropertiesBy'
    | 'expandAllSchemaProperties'
    | 'maxVisibleRequestBodyProperties'
    | 'schemaKeyboardNav'
    | 'showOperationId'
    | 'multipartNaming'
    | 'showExtensions'
  >
  /** Document object */
  document: OpenApiDocument
  /** Key of the operations path in the document.paths object */
  path: string
  /** OpenAPI path object that will include the operation */
  pathValue: PathItemObject | undefined
  /** Currently selected server for the document */
  server: ServerObject | null
  /** Current client state for the path item's server selections and variable values. */
  serverPathValue?: NodeInput<PathItemObject>
  /** The merged security schemes for the document and the authentication configuration */
  securitySchemes: MergedSecuritySchemes
  /** The http client options for the dropdown */
  clientOptions: ClientOptionGroup[]
  /** Whether the operation is a webhook */
  isWebhook: boolean
  /** The currently selected client for the document */
  selectedClient: WorkspaceStore['workspace']['x-scalar-default-client']
  /** The currently selected example key, shared across operations for in-sync example pickers */
  selectedExample: WorkspaceStore['workspace']['x-scalar-default-example']
  /** The event bus */
  eventBus: WorkspaceEventBus
  /** Returns the host URL for a resolved response-link navigation ID, or undefined to display it as text. */
  navigationHref?: (id: string) => string | undefined
  /** Handles ordinary response-link clicks with the resolved operation navigation ID. */
  onResponseLinkNavigate?: (id: string) => void
  /** The auth store */
  authStore: AuthStore
  /**
   * Makes the Markdown that Copy as Markdown copies, for a host that publishes its own, in place of
   * the Markdown made from the document. The button starts over by itself when the operation
   * changes, so one function can serve every operation. Do not make a new one on every render: a
   * new function also starts the button over, and drops a copy whose Markdown has not arrived yet,
   * so nothing is written and nothing is reported.
   */
  getMarkdown?: () => Promise<string>
}

/** Options for rendering an operation from an OpenAPI document in a workspace store. */
export type OperationProps = {
  store: WorkspaceStore
  /** Path template as it appears in the API description. */
  path: string
  /** Operation key, such as 'post' or a case-sensitive additional HTTP method. */
  method: string
  /** Anchor ID for the block. When omitted, Vue generates a unique ID. */
  id?: string
  /** Heading level in the host page at mount time. Defaults to 1. */
  headingLevel?: HeadingLevel
  /** Force light or dark mode. When omitted, inherit the host's color mode. */
  darkMode?: boolean
  /** Returns the host URL for a resolved response-link navigation ID, or undefined to display it as text. */
  navigationHref?: (id: string) => string | undefined
  /** Handles ordinary response-link clicks with the resolved operation navigation ID. */
  onResponseLinkNavigate?: (id: string) => void
  /** Handle Test Request in the host application. */
  onTestRequest?: (request: {
    path: string
    method: string
    exampleName?: string
    requestBodyCompositionSelection?: Record<string, number>
  }) => void
}
