import type { ScalarComboboxOption, ScalarComboboxOptionGroup } from '@scalar/components/combobox'
import type { AvailableClients, ClientId, Target, TargetId } from '@scalar/snippetz'

/**
 * Represents a client option in the request example block.
 * Extends the base combobox option with language-specific information
 * for generating code examples in different programming languages.
 */
export type ClientOption = ScalarComboboxOption & {
  /** A more specific ID */
  id: AvailableClients[number]
  /** Language or tool used to highlight the generated snippet */
  lang: NonNullable<Target['language']> | 'curl' | 'plaintext'
  /** Title shows when the client is selected in the dropdown */
  title: string
  /** Target key used to generate the snippet */
  targetKey: TargetId
  /** Title of the target */
  targetTitle: string
  /** Client key for the client */
  clientKey: ClientId<TargetId>
}

/**
 * Augments the base combobox option group with ClientOptions
 */
export type ClientOptionGroup = ScalarComboboxOptionGroup<ClientOption> & {
  /** Key of the group */
  key: TargetId
}

/** Better type safety when we have custom clients in the selector */
export type CustomClientOption = ScalarComboboxOption & {
  /** A custom ID */
  id: `custom/${string}`
  /** Programming language or tool for code generation (e.g., 'javascript', 'python', 'curl') */
  lang: TargetId | 'curl' | 'plaintext'
  /** Title shows when the client is selected in the dropdown */
  title: string
  /** Client key for the client */
  clientKey: 'custom'
}

export type CustomOrDefaultClientOption = ClientOption | CustomClientOption

/** Augments the base combobox option group with CustomClientOptions */
export type CustomClientOptionGroup = ScalarComboboxOptionGroup<CustomOrDefaultClientOption> & {
  /** Client category, shared by all custom sample groups; not a unique heading identifier. */
  key: 'custom' | TargetId
}
