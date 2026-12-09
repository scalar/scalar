import { isJsonMediaType } from '@scalar/helpers/http/is-json-media-type'
import { getStreamFormat } from '@scalar/helpers/http/is-streaming-content-type'
import { isXmlMediaType } from '@scalar/helpers/http/is-xml-media-type'
import { isYamlMediaType } from '@scalar/helpers/http/is-yaml-media-type'
import { parseMimeType } from '@scalar/helpers/http/mime-type'
import { getXmlBodyExample } from '@scalar/workspace-store/request-example'
import type { SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { Code, RootContent } from 'mdast'

import { anchor } from './document-anchors'
import type { DocumentExamples } from './document-examples'
import { type ExampleSource, type ExampleValueCounts, getMarkdownExamples } from './get-markdown-examples'
import type { LinkedExampleBudget, LinkedExampleSettings } from './linked-examples'
import { emphasis, link, paragraph, strong, text } from './markdown-nodes'
import type { DescriptionParser } from './parse-description'

/** Render supplied examples before considering a schema-generated fallback. */
export const renderExamples = async (
  source: ExampleSource,
  description: DescriptionParser,
  mediaType = 'application/json',
  mode?: 'read' | 'write',
  openapiVersion = '3.2.0',
  // Schema metadata can be upgraded while example fields still follow the original version.
  schemaOpenapiVersion = openapiVersion,
  {
    linked = false,
    quiet = linked,
    examples,
    linkedExample,
  }: {
    /** Use only authored examples, since generating one would expand every linked schema. */
    linked?: boolean
    /**
     * In linked mode, still generate the example the HTML reference shows when none is authored.
     * Opted into with `schemaReferences.examples: 'generated'`.
     */
    linkedExample?: LinkedExampleSettings & {
      counts: ExampleValueCounts
      budget: LinkedExampleBudget
      /** The HTML shows this example before any selection, so it skips the budget unless it is huge. */
      shownByDefault: boolean
    }
    /** Leave out an example that is too large to generate, instead of noting it. */
    quiet?: boolean
    /** A whole document shares generation and links to identical generated examples. */
    examples?: DocumentExamples
  } = {},
): Promise<RootContent[]> => {
  const nodes: RootContent[] = []
  const values = (examples?.get ?? getMarkdownExamples)(
    source,
    mediaType,
    mode,
    openapiVersion,
    schemaOpenapiVersion,
    linked,
    linkedExample && {
      kind: linkedExample.kind,
      openapiVersion: linkedExample.openapiVersion,
      jsonSchemaDialect: linkedExample.jsonSchemaDialect,
      counts: linkedExample.counts,
    },
  )
  for (const example of values) {
    if ('omitted' in example && quiet) {
      continue
    }
    if (
      'linked' in example &&
      !linkedExample?.budget.take(example.linked.size ?? example.linked.value.length, linkedExample.shownByDefault)
    ) {
      continue
    }
    const start = nodes.length
    const generated = examples && example.generated
    const exampleLabel = example.name ? `Example: ${example.name}` : 'Example:'
    // A linked-mode example is generated even on a page export, so readers can tell it from an authored one.
    const generatedLabel = generated || 'linked' in example
    nodes.push(paragraph(strong(text(generatedLabel ? 'Generated example:' : exampleLabel))))
    /** Print the code, or a link to an identical generated example. Reports whether the code was printed. */
    const addCode = (code: Code): boolean => {
      if (generated) {
        const scope = JSON.stringify([mediaType, mode, openapiVersion, schemaOpenapiVersion, code.lang])
        const destination = examples.show(source, scope, code)
        if (destination.previous) {
          nodes.splice(start, nodes.length - start, paragraph(link(`#${destination.id}`, 'Generated example')))
          return false
        }
        nodes.splice(start, 0, anchor(destination.id))
      }
      nodes.push(code)
      return true
    }
    if ('omitted' in example) {
      nodes.push(paragraph(emphasis(text('Generated example omitted because it is too large.'))))
      continue
    }
    if (example.summary) {
      nodes.push(paragraph(text(example.summary)))
    }
    nodes.push(...(await description(example.description)))
    if ('error' in example) {
      nodes.push(paragraph(text(example.error)))
      continue
    }
    if ('externalValue' in example) {
      nodes.push(
        paragraph(strong(text('External value:')), text(' '), link(example.externalValue, example.externalValue)),
      )
      continue
    }
    if ('linked' in example) {
      const printed = addCode({ type: 'code', lang: example.linked.lang, value: example.linked.value })
      if (!printed) {
        linkedExample?.budget.refund(example.linked.size ?? example.linked.value.length, linkedExample.shownByDefault)
      }
      if (printed && example.linked.truncatedTo) {
        nodes.push(paragraph(emphasis(text(`Example truncated to its first ${example.linked.truncatedTo} lines.`))))
      }
      continue
    }
    if ('serializedValue' in example) {
      const textLanguage = mediaType.includes('json') ? 'json' : 'text'
      addCode({
        type: 'code',
        lang: isXmlMediaType(mediaType) ? 'xml' : textLanguage,
        value: example.serializedValue,
      })
      continue
    }
    const xml = isXmlMediaType(mediaType)
    const value = 'dataValue' in example ? example.dataValue : example.value
    if (typeof value === 'string' && !xml && !isJsonMediaType(mediaType)) {
      const { essence, type } = parseMimeType(mediaType)
      const stream = getStreamFormat(mediaType)
      const jsonStream = stream === 'json-lines' || stream === 'json-seq'
      // YAML can interpret bare strings such as "false" as another type.
      const literalText = isYamlMediaType(mediaType)
        ? 'value' in example && !example.schemaExample && !example.generated
        : type === 'text'
      if (jsonStream || literalText || essence === 'application/x-www-form-urlencoded') {
        addCode({ type: 'code', lang: jsonStream ? 'json' : 'text', value })
        continue
      }
    }
    if (xml && !source.schema && 'value' in example && (value === null || typeof value !== 'object')) {
      addCode({ type: 'code', lang: 'xml', value: String(value) })
      continue
    }
    const result = xml
      ? getXmlBodyExample(source.schema as SchemaObject | undefined, example, {
          mode,
          openapiVersion: schemaOpenapiVersion,
        })
      : undefined
    if (xml && result?.xml === undefined) {
      nodes.push(paragraph(text('Unable to generate an XML example.')))
      continue
    }
    addCode({
      type: 'code',
      lang: xml ? 'xml' : 'json',
      value: result?.xml ?? JSON.stringify(value, null, 2) ?? '',
    })
  }
  return nodes
}
