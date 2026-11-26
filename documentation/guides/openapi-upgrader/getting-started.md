# Scalar OpenAPI Upgrader

<div class="flex gap-2">
  <a href="https://www.npmjs.com/@scalar/openapi-upgrader">
    <img src="https://img.shields.io/npm/v/@scalar/openapi-upgrader" alt="Version">
  </a>
  <a href="https://www.npmjs.com/@scalar/openapi-upgrader">
    <img src="https://img.shields.io/npm/dm/@scalar/openapi-upgrader" alt="Downloads">
  </a>
  <a href="https://www.npmjs.com/package/@scalar/openapi-upgrader">
    <img src="https://img.shields.io/npm/l/@scalar/openapi-upgrader" alt="License">
  </a>
  <a href="https://discord.gg/scalar">
    <img src="https://img.shields.io/discord/1135330207960678410?style=flat&color=5865F2" alt="Discord">
  </a>
</div>

Upgrade all your OpenAPI documents to the latest and greatest version.

## Scalar CLI

```bash
# Convert Swagger 2.0 to OpenAPI 3.1
npx @scalar/cli document upgrade swagger.json --output openapi.json
```

## TypeScript Package

You can use the package in your Node.js/JavaScript/TypeScript projects:

```bash
npm add @scalar/openapi-upgrader
```

### Usage

```typescript
import { upgrade } from '@scalar/openapi-upgrader'

const document = upgrade({
  swagger: '2.0',
  info: {
    title: 'Hello World',
    version: '1.0.0',
  },
  paths: {},
})

console.log(document.openapi)
// Output: 3.1.1
```

### Save an Overlay in version 1.2

Pass a parsed Overlay to `upgradeOverlay` to get a copy you can serialize as JSON
or YAML. It accepts Overlay 1.0.x, 1.1.x, and 1.2.x.

```typescript
import { upgradeOverlay } from '@scalar/openapi-upgrader'

const result = upgradeOverlay({
  overlay: '1.0.0',
  info: { title: 'Add a sample row', version: '1' },
  actions: [{ target: "$['x-sample-rows']", update: [2] }],
})

if (result.ok) {
  console.log(JSON.stringify(result.document, null, 2))
} else {
  console.error(result.diagnostics)
}
```

Migrating from 1.1 preserves the actions and checks that `extends` is a valid
URI reference without a fragment. Migrating from 1.0 wraps a direct array update
in an outer array so the original value is still appended as one entry. Each
diagnostic gives a JSON Pointer and a suggested edit. For example, an object
update that might select both objects and arrays needs separate selectors, and
replacing an array inside an object may need explicit remove and update actions.

Migration assumes the 1.0 actions are valid for their intended target description.
The function preserves the Overlay's actions and data except for the changes
needed to express them in 1.2. In a workspace, the store applies Overlays to the
authored API description before upgrading the composed description.

### Upgrade a referenced fragment

Use `upgradeFragment` when the source dialect and the kind of object are known. It
is asynchronous, returns a copy, and does not require a wrapper API description:

```typescript
import { upgradeFragment } from '@scalar/openapi-upgrader'

const { value, locations } = await upgradeFragment(
  { type: 'string', nullable: true },
  { from: '3.0', to: '3.1', kind: 'schema' },
)

console.log(value)
// Output: { type: ['string', 'null'] }
console.log(locations)
// Output: [] (this schema stays at the same location)
```

`from` accepts `2.0` or `3.0`; `to` is `3.1`. Supported kinds are `document`,
`schema`, `parameter`, `header`, `response`, `path-item`, `operation`,
`request-body`, and `callback`. For OpenAPI 2.0 fragments, pass the effective
`consumes` and `produces` media types. Both default to `application/json`; form
parameters use form-compatible types and fall back to `multipart/form-data`.

For `kind: 'document'`, the optional `sourceUrl` supplies the description's retrieval URL.
When an OpenAPI 2.0 description sets `host` and omits `schemes`, the upgrader
uses the retrieval URL's HTTP or HTTPS scheme for the generated server URL.
The fallback is HTTP when the description has no HTTP or HTTPS retrieval URL.

The result contains:

- `value`: the converted API description or fragment. Literal examples, defaults,
  and extension payloads remain data. A standalone schema resource with `$schema`
  retains its declared dialect; `$schema` inside a legacy API description does
  not disable that description's conversion.
- `locations`: changed source/output JSON Pointer segment arrays. Resolve an
  authored pointer using its longest matching source prefix, followed by any
  remaining segments. Unchanged locations need no mapping. When a schema is
  copied into several media types, its first destination is canonical. Authored
  references retain their original pointers, while generated discriminator
  mappings already use converted locations. Do not remap generated bundle pointers.
- `contexts`: effective operation media types needed to interpret external
  fragments loaded later.

For OpenAPI 2.0 parameter aliases, supply an asynchronous `resolveSource(ref)`
callback that returns the original parameter, following aliases and rebasing its
nested schema references to the consuming resource. Keep references within that
resource local. This lets operation body parameters become `requestBody` and form
parameters combine into one body. Failed lookups retain the authored reference;
without the callback, referenced body/form parameters remain in `parameters`.
A body or form parameter cannot be converted as `kind: 'parameter'`: convert its
owning operation or use `kind: 'request-body'` for an explicit body destination.

The workspace store automatically upgrades newly loaded referenced OpenAPI 2.0
and 3.0 resources.

### Experimental: Upgrade to OpenAPI 3.2

```typescript
import { upgrade } from '@scalar/openapi-upgrader'

const OPENAPI_DOCUMENT = {
  swagger: '2.0',
  info: {
    title: 'Hello World',
    version: '1.0.0',
  },
  paths: {},
}

// We need to explicitly pass '3.2' to upgrade to OpenAPI 3.2
const document = upgrade(OPENAPI_DOCUMENT, '3.2')

console.log(document.openapi)
// Output: 3.2.0
```

### From Swagger 2.0 to OpenAPI 3.0

```typescript
import { upgradeFromTwoToThree } from '@scalar/openapi-upgrader/2.0-to-3.0'

const document = upgradeFromTwoToThree({
  swagger: '2.0',
  info: {
    title: 'Hello World',
    version: '1.0.0',
  },
  paths: {},
})

console.log(document.openapi)
// Output: 3.0.4
```

### From OpenAPI 3.0 to OpenAPI 3.1

```typescript
import { upgradeFromThreeToThreeOne } from '@scalar/openapi-upgrader/3.0-to-3.1'

const document = upgradeFromThreeToThreeOne({
  openapi: '3.0.0',
  info: {
    title: 'Hello World',
    version: '1.0.0',
  },
  paths: {},
})

console.log(document.openapi)
// Output: 3.1.1
```

### From OpenAPI 3.1 to OpenAPI 3.2

```typescript
import { upgradeFromThreeOneToThreeTwo } from '@scalar/openapi-upgrader/3.1-to-3.2'

const document = upgradeFromThreeOneToThreeTwo({
  openapi: '3.1.0',
  info: {
    title: 'Hello World',
    version: '1.0.0',
  },
  paths: {},
})

console.log(document.openapi)
// Output: 3.2.0
```

#### Compatibility and errors

Upgrading to `3.2` returns a new document and leaves the input unchanged, including
when conversion fails. This applies to both `upgrade(input, '3.2')` and
`upgradeFromThreeOneToThreeTwo(input)` for OpenAPI 3.1 input. Excessive YAML alias
expansion is bounded; use `$ref` for heavily shared schemas.

OpenAPI 3.1 source versions must include a numeric patch component, such as `3.1.0`.
Malformed 3.1 declarations (`3.1`, `3.1.invalid`, or `3.1.0-rc1`) throw an error
instead of silently returning a document that still declares 3.1. Unrelated
versions passed to the direct 3.1-to-3.2 converter remain unchanged.

The immutable clone rejects JavaScript object cycles because they cannot be
represented in JSON. `$ref` cycles remain supported. It copies each occurrence
of a YAML alias independently so a schema migration cannot alter an example
sharing the same source object. To bound that amplification, it rejects copying
only when **both** limits are exceeded: 100,000 copied entries and ten times the
number of unique source entries encountered. An entry is an object or array plus
its property or element slots. These are allocation policy limits, not OpenAPI
validity rules: the fixed floor permits ordinary small aliases, while the ratio
limits disproportionate growth without imposing a maximum on large descriptions
that do not expand aliases. Cycles and excessive expansion throw ordinary `Error`
instances before compatibility analysis, leaving the input unchanged.

The conversion:

- Migrates XML metadata only within Schema Objects, preserving examples, defaults,
  constants, enum values, and unrelated extension data.
- Removes both legacy XML flags when introducing `nodeType`.
- Adds native parent tags for unambiguous `x-tagGroups`. The extension is retained
  to preserve ordering and visibility in existing renderers. Groups with duplicate
  membership, naming conflicts (including operation-only tags), or existing parent relationships are left intact.
- Removes `allowReserved` from path and cookie parameters, where it was ignored in
  OpenAPI 3.1, so it does not unexpectedly affect serialization in OpenAPI 3.2.

By default, conversion walks the whole document and throws one `UpgradeIncompatibilityError` (an `AggregateError` subclass) containing
all detected incompatibilities, with a JSON pointer for each issue that needs an
author's decision: conflicting XML `wrapped` and `attribute` flags, repeated path or server variables, an optional
discriminator property without `defaultMapping`, or an unnamed inline XML element.
Resolve the reported issues in the original document and retry. The aggregate
message lists every issue; its `errors` array provides the individual errors. The upgrader does
not choose fallback schemas, XML element names, or replacement parameter names.

These checks are not a complete OpenAPI validator. External references are not
loaded, and requiredness is not inferred from ambiguous schema constraints.
Requiredness analysis stops when its work budget is exhausted and adds an explicit
analysis-truncated error, so an incomplete check cannot silently succeed.
Schemas with an explicit `jsonSchemaDialect` or `$schema` keep their dialect and
legacy XML metadata. References crossing schema resource boundaries are not used
to infer requiredness. Validate the resulting description with tooling that
supports its declared dialects and referenced documents.


#### Handling an unsuccessful upgrade

Both public upgrade entry points are synchronous. In the default strict mode,
errors propagate to the caller and no converted document is returned on failure. Catch the error at the
loading boundary and keep the original description available for correction:

```typescript
try {
  const converted = upgrade(input, '3.2')
  // Publish or store the converted description only after this succeeds.
  console.log(converted)
} catch (error) {
  const issues = error instanceof AggregateError ? error.errors : [error]
  for (const issue of issues) {
    console.error(issue instanceof Error ? issue.message : issue)
  }
  // The input remains unchanged; report these issues before retrying.
}
```

#### Collecting diagnostics without failing a document load

Use `upgrade(input, '3.2', { onIncompatible: 'collect' })` to return a
`{ document, diagnostics }` result instead of throwing for compatibility issues:

```typescript
import { upgrade } from '@scalar/openapi-upgrader'

const input = {
  openapi: '3.1.2',
  info: { title: 'Pets', version: '1.0.0' },
  paths: {
    '/pets': {
      get: {
        responses: {
          '200': {
            description: 'A pet',
            content: {
              'application/xml': {
                schema: { type: 'object', properties: { id: { type: 'integer' } } },
              },
            },
          },
        },
      },
    },
  },
}

const { document, diagnostics } = upgrade(input, '3.2', {
  onIncompatible: 'collect',
})

console.log(document.openapi)
// Output: 3.1.2
console.log(diagnostics.map((issue) => issue.message))
// Reports the unnamed inline XML schema at:
// #/paths/~1pets/get/responses/200/content/application~1xml/schema
```

When compatibility checks succeed, `document` is the upgraded OpenAPI 3.2
API description and `diagnostics` is an empty array. When compatibility issues
are detected, `diagnostics` contains every detected error with its JSON pointer,
and `document` is a complete OpenAPI 3.1 fallback. OpenAPI 3.1 input keeps its
original patch version; Swagger 2.0 and OpenAPI 3.0 input first convert to 3.1.
The fallback contains no partial 3.2 transformations and does not invent XML
names or discriminator defaults. The input remains unchanged, and the returned
document is an independent copy.

Collect mode reports the same compatibility issues as strict mode, including
analysis truncation. Malformed versions, cyclic objects, and excessive alias
expansion still throw ordinary errors. An empty diagnostics array means that no
migration incompatibility was detected; it does not certify full OpenAPI validity.

The `UpgradeOptions` and `UpgradeResult` types are exported from
`@scalar/openapi-upgrader`. The third argument is available when targeting `3.2`.
Omitting it, or using `{ onIncompatible: 'throw' }`, keeps the existing return type
and strict behavior. The direct `upgradeFromThreeOneToThreeTwo` entry point remains
strict; use `upgrade` to collect diagnostics or ignore incompatibilities.

The Markdown converter and mock server use collect mode, so compatible descriptions
upgrade to 3.2 and incompatible descriptions continue loading as 3.1. The workspace
store still targets 3.1 and does not run these compatibility checks. A caller moving
to 3.2 can choose collect mode to preserve existing descriptions while reporting
migration issues, or strict mode when a successful 3.2 migration is required.

### Best-effort upgrades despite incompatibilities

Use `onIncompatible: 'ignore'` to apply available migrations and return a document
labeled `3.2.0` even when compatibility checks fail:

```typescript
import { upgrade } from '@scalar/openapi-upgrader'

const document = upgrade(
  {
    openapi: '3.1.2',
    info: { title: 'Pets', version: '1.0.0' },
    paths: {},
    components: {
      schemas: {
        Pet: { type: 'object', discriminator: { propertyName: 'kind' } },
      },
    },
  },
  '3.2',
  { onIncompatible: 'ignore' },
)

console.log(document.openapi)
// Output: 3.2.0
```

Ignore mode returns the document directly, without diagnostics or a 3.1 fallback.
It still migrates XML flags, parameter settings, and unambiguous tag groups, but
does not invent missing XML names, discriminator defaults, or replacement template
variables. For conflicting XML flags, `attribute: true` takes precedence over
`wrapped: true` and becomes `nodeType: 'attribute'`.

The result may be invalid under OpenAPI 3.2 or have different semantics. Use this
mode when best-effort conversion is more useful than preserving the original
meaning. The input remains unchanged. Malformed versions, cyclic objects, and
excessive alias expansion still throw; ignore mode only tolerates migration
incompatibilities. The default remains strict.
