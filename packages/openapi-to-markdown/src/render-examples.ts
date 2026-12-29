import { isJsonMediaType } from '@scalar/helpers/http/is-json-media-type'
import { getStreamFormat } from '@scalar/helpers/http/is-streaming-content-type'
import { isXmlMediaType } from '@scalar/helpers/http/is-xml-media-type'
import { isYamlMediaType } from '@scalar/helpers/http/is-yaml-media-type'
import { parseMimeType } from '@scalar/helpers/http/mime-type'
import { getXmlBodyExample } from '@scalar/workspace-store/request-example'
import type { SchemaObject } from '@scalar/workspace-store/schemas/v3.2/strict/openapi-document'
import type { Code, Paragraph, RootContent } from 'mdast'

import { anchor } from './document-anchors'
import type { DocumentExamples } from './document-examples'
import { type ExampleSource, getMarkdownExamples } from './get-markdown-examples'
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
    maxGeneratedLength,
    examples,
    linkedSamples,
  }: {
    /** Use only authored examples, since generating one would expand every linked schema. */
    linked?: boolean
    /** Leave out an example that is too large to generate, instead of noting it. */
    quiet?: boolean
    /**
     * Generate in linked mode after all, the way the API reference does, and leave out an example
     * that is empty, cannot be generated, or is longer than this many characters.
     */
    maxGeneratedLength?: number
    /** A whole document shares generation and links to identical generated examples. */
    examples?: DocumentExamples
    /** Only request body examples can have linked code samples. */
    linkedSamples?: (example: string, mediaType: string) => RootContent[]
  } = {},
): Promise<RootContent[]> => {
  const nodes: RootContent[] = []
  const getExamples = (authoredOnly: boolean): ReturnType<typeof getMarkdownExamples> =>
    (examples?.get ?? getMarkdownExamples)(
      source,
      mediaType,
      mode,
      openapiVersion,
      schemaOpenapiVersion,
      authoredOnly,
      // The API reference fills a response string that has no example with the name of its type.
      !authoredOnly && maxGeneratedLength !== undefined && mode === 'read' ? 'string' : undefined,
    )
  let values: ReturnType<typeof getMarkdownExamples>
  if (linked && maxGeneratedLength !== undefined) {
    try {
      values = getExamples(false)
    } catch {
      // The generator can throw on a schema it does not support. The page then prints what it
      // prints without generated examples.
      values = getExamples(true)
    }
  } else {
    values = getExamples(linked)
  }
  for (const example of values) {
    if ('omitted' in example && quiet) {
      continue
    }
    const samples = example.name !== undefined && linkedSamples ? linkedSamples(example.name, mediaType) : []
    const start = nodes.length
    const generated = examples && example.generated
    const exampleLabel = example.name ? `Example: ${example.name}` : 'Example:'
    nodes.push(paragraph(strong(text(generated ? 'Generated example:' : exampleLabel))))
    const addExample = (node: Code | Paragraph): void => {
      const leftOut =
        example.generated &&
        maxGeneratedLength !== undefined &&
        // Anything but code is the note that no example could be generated.
        (node.type !== 'code' || !node.value || node.value.length > maxGeneratedLength)
      if (leftOut) {
        // The label goes with it, and a whole document never links to an example it left out.
        nodes.splice(start)
        return
      }
      if (generated && node.type === 'code') {
        const scope = JSON.stringify([mediaType, mode, openapiVersion, schemaOpenapiVersion, node.lang])
        const destination = examples.show(source, scope, node)
        if (destination.previous) {
          nodes.splice(start, nodes.length - start, paragraph(link(`#${destination.id}`, 'Generated example')))
          return
        }
        nodes.splice(start, 0, anchor(destination.id))
      }
      nodes.push(node, ...samples)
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
      addExample(paragraph(text(example.error)))
      continue
    }
    if ('externalValue' in example) {
      addExample(
        paragraph(strong(text('External value:')), text(' '), link(example.externalValue, example.externalValue)),
      )
      continue
    }
    if ('serializedValue' in example) {
      const textLanguage = mediaType.includes('json') ? 'json' : 'text'
      addExample({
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
        addExample({ type: 'code', lang: jsonStream ? 'json' : 'text', value })
        continue
      }
    }
    if (xml && !source.schema && 'value' in example && (value === null || typeof value !== 'object')) {
      addExample({ type: 'code', lang: 'xml', value: String(value) })
      continue
    }
    const result = xml
      ? getXmlBodyExample(source.schema as SchemaObject | undefined, example, {
          mode,
          openapiVersion: schemaOpenapiVersion,
        })
      : undefined
    if (xml && result?.xml === undefined) {
      addExample(paragraph(text('Unable to generate an XML example.')))
      continue
    }
    addExample({
      type: 'code',
      lang: xml ? 'xml' : 'json',
      value: result?.xml ?? JSON.stringify(value, null, 2) ?? '',
    })
  }
  return nodes
}
