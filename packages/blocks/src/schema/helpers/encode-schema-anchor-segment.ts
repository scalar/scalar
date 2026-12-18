/**
 * Scalar schema anchors append dot-separated segments to a navigation owner such as `models/Team`.
 * The `scalar-schema-anchor` URL parameter gives the canonical spelling priority over a legacy
 * property with the same spelling.
 *
 * | Segment | Meaning |
 * | --- | --- |
 * | `name` | An unescaped top-level property, compatible with older links |
 * | `~p-<name>` | A nested property, or a name that contains an escaped character |
 * | `~items` | The items schema of the preceding array property |
 * | `~oneOf-<key>`, `~anyOf-<key>` | A variant keyed by `d-<discriminator>`, `r-<reference>`, or a zero-based index |
 * | `~allOf-<index>` | A zero-based segment in an allOf with multiple rendered segments |
 * | `~pattern`, `~additional` | The scope of a pattern or additional property |
 * | `~xx` | A hexadecimal escape inside an authored name or variant key |
 *
 * Variant links prefer a unique discriminator key, then a unique reference key, then the index.
 * A bookmark using another valid key can resolve via an alternate anchor on the canonical field.
 * Older field links use raw property names and omit structural segments. Those spellings are
 * retained as legacy aliases, with a data attribute where a DOM ID could collide.
 */
export const encodeSchemaAnchorSegment = (name: string): string =>
  name.replace(/[.~/%\\\t\n\r]/g, (character) => `~${character.charCodeAt(0).toString(16).padStart(2, '0')}`)
