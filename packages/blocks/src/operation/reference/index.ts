/** @internal Renderer integration for Scalar API Reference. */
export {
  SCHEMA_FIELD_TARGET,
  type SchemaFieldLink,
  findSchemaFieldTarget,
  formatSchemaFieldFragment,
  getSchemaFieldOperationProperty,
  getSchemaFieldScrollTarget,
  parseSchemaFieldFragment,
} from '../../schema/helpers/schema-field-link'
export {
  CLIENT_LAUNCHER_SYMBOL,
  type ClientLauncher,
  type ClientLoadingStatus,
  type ClientOpenPayload,
  useClientLauncher,
} from '../client-launcher'
export { default as OperationCopyMarkdownButton } from '../components/CopyMarkdownButton.vue'
export { default as Callbacks } from '../components/callbacks/Callbacks.vue'
export { default as OperationParameters } from '../components/OperationParameters.vue'
export { default as OperationRequestBar } from '../components/OperationRequestBar.vue'
export { default as OperationResponses } from '../components/OperationResponses.vue'
export { default as OperationTags } from '../components/OperationTags.vue'
export { default as ParameterList } from '../components/ParameterList.vue'
export { default as ParameterListItem } from '../components/ParameterListItem.vue'
export { default as SecurityRequirementBadge } from '../components/SecurityRequirementBadge.vue'
export { default as TestRequestButton } from '../components/TestRequestButton.vue'
export { ExampleResponses } from '../example-responses'
export { getExampleContent } from '../example-responses/helpers/get-example-content'
export {
  type RequiredSecurity,
  type RequiredSecurityScheme,
  getRequiredSecurity,
} from '../helpers/get-required-security'
export { isResponseKey } from '../helpers/is-response-key'
export { NAVIGATION_HREF } from '../helpers/navigation-href'
export {
  OPERATION_PROPERTY_TARGET,
  /** @deprecated Use OPERATION_PROPERTY_TARGET. Both names refer to the same injection key. */
  OPERATION_PROPERTY_TARGET as RESPONSE_PROPERTY_TARGET,
  type OperationPropertyLink,
  SCHEMA_ANCHOR_PARAM,
  decodeSchemaAnchor,
  encodeSchemaAnchorForUrl,
  findAlternateSchemaAnchor,
  findLegacySchemaAnchor,
  getOperationPropertyFromUrl,
  setOperationPropertyInUrl,
} from '../helpers/operation-property-target'
export {
  getOperationStability,
  getOperationStabilityColor,
  isOperationDeprecated,
} from '../helpers/operation-stability'
export { default as ModernOperationLayout } from '../layouts/ModernLayout.vue'
export { default as Section } from '../layouts/Section.vue'
export { default as SectionContent } from '../layouts/SectionContent.vue'
export { operationTranslations } from '../localization'
export { default as OperationRenderer } from '../OperationRenderer.vue'
export { REQUEST_BAR_THEME, REQUEST_BAR_VIEWPORT_HEIGHT } from '../request-bar-context'
export type { OperationRendererProps } from '../types'
export { useOperationMediaTypes } from '../use-operation-media-types'
export { useOperationResponseExample } from '../use-operation-response-example'
