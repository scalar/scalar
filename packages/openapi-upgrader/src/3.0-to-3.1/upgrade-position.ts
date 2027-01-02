import {
  type SchemaPathState,
  advanceSchemaPathState,
  initialSchemaPathState,
} from '@scalar/helpers/openapi/is-schema-path'

import { DATA_KEYWORDS, NAMED_SCHEMA_MAP_SEGMENTS, OPENAPI_NAME_MAPS } from '@/helpers/is-inside-data-value'

/**
 * Answers about one path, carried from the parent path in one step.
 *
 * These mirror `isSchemaPath` and `openApiNameLevels` for documents that do not bundle
 * external resources below `x-ext`, so a walk can answer them in constant time per node
 * instead of re-reading the whole path for every node.
 */
type PathAnswers = {
  /** Last segment of the path. */
  segment: string | undefined
  /** First segment of the path. */
  first: string | undefined
  /** Scanner state of `isSchemaPath`. */
  schemaState: SchemaPathState
  /** `openApiNameLevels`: -1 once a schema path was reached, otherwise the remaining name levels. */
  nameLevels: number
  /** `isNamedSchemaMap`. */
  namedSchemaMap: boolean
}

/**
 * What the 3.0 to 3.1 migration needs to know about a node's location.
 *
 * Built by walking the document top-down with {@link enterPosition}, one segment at a time.
 */
export type UpgradePosition = {
  /** Number of segments in the path; 0 is the document root. */
  depth: number
  /** Position of the parent path, `undefined` at the document root. */
  parent: UpgradePosition | undefined
  /** Answers about the path itself. */
  path: PathAnswers
  /** Answers about the path as the extension rules read it: a legacy root `x-webhooks` is a `webhooks` map. */
  extensionView: PathAnswers
  /** `isInsideDataValue(path, '3.0')`. */
  dataValue: boolean
  /** `isInsideExtension(path)`. */
  extension: boolean
  /** Whether an ancestor is an `examples` map, so `example` must not be converted again. */
  examplesMap: boolean
}

const emptyAnswers = (): PathAnswers => ({
  segment: undefined,
  first: undefined,
  schemaState: initialSchemaPathState(),
  nameLevels: 0,
  namedSchemaMap: false,
})

/** Mirror of `isOpenApiObjectName(path, index)` for the new segment at `index`. */
const isObjectName = (
  parent: PathAnswers,
  index: number,
  grandparent: PathAnswers | undefined,
  segment: string,
): boolean => {
  if (!(parent.nameLevels > 0)) {
    return false
  }
  if (!segment.startsWith('x-')) {
    return true
  }

  const isPaths = index === 1 && parent.first === 'paths'
  const isResponses =
    parent.segment === 'responses' && !(index === 1 || (index === 2 && parent.first === 'components'))
  const isCallbackExpression = parent.nameLevels === 1 && grandparent?.nameLevels === 2

  return !isPaths && !isResponses && !isCallbackExpression
}

/** Advance the path answers of `parent` (at `index` segments) by one segment. */
const advance = (
  parent: PathAnswers,
  index: number,
  grandparent: PathAnswers | undefined,
  segment: string,
): { answers: PathAnswers; objectName: boolean } => {
  const schemaState = { ...parent.schemaState }
  advanceSchemaPathState(schemaState, segment)

  let nameLevels: number
  if (parent.nameLevels === -1) {
    nameLevels = -1
  } else if (parent.nameLevels > 0) {
    nameLevels = parent.nameLevels - 1
  } else if (parent.schemaState.schema) {
    nameLevels = -1
  } else if (segment === 'callbacks') {
    nameLevels = 2
  } else if (OPENAPI_NAME_MAPS.has(segment) || (index === 0 && segment === 'x-webhooks')) {
    nameLevels = 1
  } else {
    nameLevels = 0
  }

  const objectName = isObjectName(parent, index, grandparent, segment)
  const namedSchemaMap =
    !objectName &&
    ((segment === 'schemas' && parent.segment === 'components') ||
      (NAMED_SCHEMA_MAP_SEGMENTS.has(segment) && !parent.namedSchemaMap))

  return {
    answers: {
      segment,
      first: index === 0 ? segment : parent.first,
      schemaState,
      nameLevels,
      namedSchemaMap,
    },
    objectName,
  }
}

/** `isInsideDataValue(path, '3.0')` for the segment at `index`, given the parent position. */
const holdsDataValue = (
  segment: string,
  index: number,
  parent: UpgradePosition,
  objectName: boolean,
): boolean => {
  if (objectName) {
    return false
  }

  const namedSchemaMap = parent.path.namedSchemaMap

  if (DATA_KEYWORDS.has(segment) && !namedSchemaMap) {
    const isDefaultResponse =
      segment === 'default' &&
      parent.path.segment === 'responses' &&
      !parent.parent?.path.namedSchemaMap
    if (!isDefaultResponse) {
      return true
    }
  }

  // The `value` of an Example Object (`examples/<name>/value`) holds arbitrary data too.
  return (
    segment === 'value' &&
    index >= 2 &&
    parent.parent?.path.segment === 'examples' &&
    !parent.parent.parent?.path.namedSchemaMap
  )
}

/** Position of the document root. */
export const rootPosition: UpgradePosition = {
  depth: 0,
  parent: undefined,
  path: emptyAnswers(),
  extensionView: emptyAnswers(),
  dataValue: false,
  extension: false,
  examplesMap: false,
}

/** Derive the position of `segment` below `parent`. */
export const enterPosition = (parent: UpgradePosition, segment: string): UpgradePosition => {
  const index = parent.depth
  const grandparent = parent.parent

  const raw = advance(parent.path, index, grandparent?.path, segment)
  // The extension rules read a legacy root `x-webhooks` map as `webhooks`.
  const viewSegment = index === 0 && segment === 'x-webhooks' ? 'webhooks' : segment
  const view = advance(parent.extensionView, index, grandparent?.extensionView, viewSegment)

  const extension =
    parent.extension ||
    (viewSegment.startsWith('x-') && !parent.extensionView.namedSchemaMap && !view.objectName)

  const dataValue = parent.dataValue || holdsDataValue(segment, index, parent, raw.objectName)

  const examplesMap =
    parent.examplesMap ||
    (segment === 'examples' && index > 0 && !parent.path.namedSchemaMap && !(parent.path.nameLevels > 0))

  return {
    depth: index + 1,
    parent,
    path: raw.answers,
    extensionView: view.answers,
    dataValue,
    extension,
    examplesMap,
  }
}
