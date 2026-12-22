---
description: "Features the API description or configuration uses that a target does not generate yet."
---

<!--
Generated from the SDK generator's diagnostics rules. Do not edit by hand.

Published at https://scalar.com/products/sdk-generator/diagnostics/unsupported, which is where the links on this page resolve.
-->

# Unsupported features

Features the API description or configuration uses that a target does not generate yet.

| Rule | Default | Summary |
| ---- | ------- | ------- |
| [`Unsupported/AsyncApiContentType`](#unsupportedasyncapicontenttype) | `warn` | A channel states a message media type no generated runtime decodes. |
| [`Unsupported/AsyncApiFeature`](#unsupportedasyncapifeature) | `info` | A channel declares an AsyncAPI feature the generator does not model yet. |
| [`Unsupported/AsyncApiProtocol`](#unsupportedasyncapiprotocol) | `warn` | A channel is served only over protocols with no generated transport. |
| [`Unsupported/AsyncApiSchemaFormat`](#unsupportedasyncapischemaformat) | `warn` | A message schema is written in a schema format other than JSON Schema. |
| [`Unsupported/AsyncApiSecurityScheme`](#unsupportedasyncapisecurityscheme) | `info` | A security scheme family has no credential the generated client could send. |
| [`Unsupported/DateTimeFallbackFormats`](#unsupporteddatetimefallbackformats) | `warn` | A target does not apply the configured date-time fallback formats when it parses responses. |
| [`Unsupported/GrpcMethod`](#unsupportedgrpcmethod) | `warn` | A gRPC method is left out of a target that has no Connect runtime to send it with. |
| [`Unsupported/GrpcPagination`](#unsupportedgrpcpagination) | `warn` | A Connect RPC is configured to paginate, which no generated page runtime can do. |
| [`Unsupported/GrpcStreamingMode`](#unsupportedgrpcstreamingmode) | `warn` | A client-streaming or bidirectional RPC is dropped from the generated SDK. |
| [`Unsupported/GrpcTranscodeBinding`](#unsupportedgrpctranscodebinding) | `info` | Only the primary google.api.http binding of an RPC is generated. |
| [`Unsupported/GrpcTranscodeMissing`](#unsupportedgrpctranscodemissing) | `warn` | An RPC cannot be transcoded onto HTTP and falls back to the Connect protocol. |
| [`Unsupported/HttpAuthScheme`](#unsupportedhttpauthscheme) | `warn` | An HTTP security scheme uses an authentication keyword the generated clients do not implement. |
| [`Unsupported/SignedMultiFileUpload`](#unsupportedsignedmultifileupload) | `warn` | A multi-file signed upload is left out of a target that does not render one yet. |
| [`Unsupported/SignedPartsUpload`](#unsupportedsignedpartsupload) | `warn` | A signed upload in parts is generated without its parts for a target that does not send parts yet. |
| [`Unsupported/SignedUploadClientTransport`](#unsupportedsigneduploadclienttransport) | `warn` | A target sends signed uploads on a client of its own although `signedUploads.transport` is `client`. |
| [`Unsupported/SignedUploadMethod`](#unsupportedsigneduploadmethod) | `warn` | A signed-upload method is left out of a target that does not render one yet. |
| [`Unsupported/SignedUrlMethod`](#unsupportedsignedurlmethod) | `warn` | A signed-URL method is left out of a target that does not render its flow yet. |
| [`Unsupported/WebhookSignatureAlgorithm`](#unsupportedwebhooksignaturealgorithm) | `warn` | A webhook helper is signed with an algorithm a target cannot verify. |
| [`Unsupported/WebhookSignatureSettings`](#unsupportedwebhooksignaturesettings) | `warn` | A webhook helper configures signature headers or a replay window a target ignores. |
| [`Unsupported/WebSocketMethod`](#unsupportedwebsocketmethod) | `warn` | A websocket method is configured for a target without websocket runtime support. |

## Unsupported/AsyncApiContentType

A channel states a message media type no generated runtime decodes.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your API description (`document`) |

**When it fires**

An HTTP channel's messages state a media type no runtime decodes.

**Changing or silencing it**

Each finding's suppression key is the channel id and the media type, such as `chat application/xml`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/AsyncApiContentType": "info"
    },
    "ignored": {
      "Unsupported/AsyncApiContentType": "<suppression key>"
    }
  }
}
```

## Unsupported/AsyncApiFeature

A channel declares an AsyncAPI feature the generator does not model yet.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `info` | Your API description (`document`) |

**When it fires**

The channel declares something not modelled yet. The specific gap rides in `data.feature`.

**Changing or silencing it**

Each finding's suppression key is the channel id and the feature, such as `chat messageTraits`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/AsyncApiFeature": "off"
    },
    "ignored": {
      "Unsupported/AsyncApiFeature": "<suppression key>"
    }
  }
}
```

## Unsupported/AsyncApiProtocol

A channel is served only over protocols with no generated transport.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your API description (`document`) |

**When it fires**

A channel's servers all speak a protocol with no generated transport.

**Changing or silencing it**

Each finding's suppression key is the channel id, such as `chat`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/AsyncApiProtocol": "info"
    },
    "ignored": {
      "Unsupported/AsyncApiProtocol": "<suppression key>"
    }
  }
}
```

## Unsupported/AsyncApiSchemaFormat

A message schema is written in a schema format other than JSON Schema.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your API description (`document`) |

**When it fires**

A payload or schema declares a `schemaFormat` that is not JSON Schema.

**Changing or silencing it**

Each finding's suppression key is the schema pointer, such as `/components/messages/joined/payload`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/AsyncApiSchemaFormat": "info"
    },
    "ignored": {
      "Unsupported/AsyncApiSchemaFormat": "<suppression key>"
    }
  }
}
```

## Unsupported/AsyncApiSecurityScheme

A security scheme family has no credential the generated client could send.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `info` | Your API description (`document`) |

**When it fires**

A security scheme family has no HTTP-shaped credential to generate.

**Changing or silencing it**

Each finding's suppression key is the security scheme name.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/AsyncApiSecurityScheme": "off"
    },
    "ignored": {
      "Unsupported/AsyncApiSecurityScheme": "<suppression key>"
    }
  }
}
```

## Unsupported/DateTimeFallbackFormats

A target does not apply the configured date-time fallback formats when it parses responses.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

`dateTimeSettings.fallbackFormats` is configured for a target whose runtime does not apply it. Only the Go, Java, Kotlin, Rust and PHP SDKs try the configured formats when they parse a response date-time; every other target keeps its own parsing rules, so a value only a configured format matches may fail to decode there. TypeScript (unless `dateTimeType` is `Date`) and the CLI keep date-times as strings and are not reported.

**Changing or silencing it**

Each finding's suppression key is the target, such as `python`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/DateTimeFallbackFormats": "info"
    },
    "ignored": {
      "Unsupported/DateTimeFallbackFormats": "<suppression key>"
    }
  }
}
```

## Unsupported/GrpcMethod

A gRPC method is left out of a target that has no Connect runtime to send it with.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

A gRPC method is left out of a target that has no Connect runtime to send it with.

**Changing or silencing it**

Each finding's suppression key is the endpoint.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/GrpcMethod": "info"
    },
    "ignored": {
      "Unsupported/GrpcMethod": "<suppression key>"
    }
  }
}
```

## Unsupported/GrpcPagination

A Connect RPC is configured to paginate, which no generated page runtime can do.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

A Connect RPC is configured to paginate, which no generated page runtime can do.

**Changing or silencing it**

Each finding's suppression key is the endpoint.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/GrpcPagination": "info"
    },
    "ignored": {
      "Unsupported/GrpcPagination": "<suppression key>"
    }
  }
}
```

## Unsupported/GrpcStreamingMode

A client-streaming or bidirectional RPC is dropped from the generated SDK.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your API description (`document`) |

**When it fires**

A client-streaming or bidirectional RPC is dropped from the generated SDK.

**Changing or silencing it**

Each finding's suppression key is the endpoint.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/GrpcStreamingMode": "info"
    },
    "ignored": {
      "Unsupported/GrpcStreamingMode": "<suppression key>"
    }
  }
}
```

## Unsupported/GrpcTranscodeBinding

Only the primary google.api.http binding of an RPC is generated.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `info` | Your API description (`document`) |

**When it fires**

Only the primary `google.api.http` binding of an RPC is generated.

**Changing or silencing it**

Each finding's suppression key is the endpoint.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/GrpcTranscodeBinding": "off"
    },
    "ignored": {
      "Unsupported/GrpcTranscodeBinding": "<suppression key>"
    }
  }
}
```

## Unsupported/GrpcTranscodeMissing

An RPC cannot be transcoded onto HTTP and falls back to the Connect protocol.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your API description (`document`) |

**When it fires**

An RPC cannot be transcoded onto HTTP and falls back to the Connect protocol.

**Changing or silencing it**

Each finding's suppression key is the endpoint.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/GrpcTranscodeMissing": "info"
    },
    "ignored": {
      "Unsupported/GrpcTranscodeMissing": "<suppression key>"
    }
  }
}
```

## Unsupported/HttpAuthScheme

An HTTP security scheme uses an authentication keyword the generated clients do not implement.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your API description or SDK configuration (`document`) |

**When it fires**

A `type: http` security scheme names a `scheme` keyword other than `basic`, `bearer` or `digest` (for example `negotiate`, `hoba` or a vendor keyword), or names none. The scheme gets no client option, no generated client sends a credential for it, and an operation alternative that requires it is dropped. Replace the scheme in the API description or through `openapi.securitySchemes`, or suppress the finding.

**Changing or silencing it**

Each finding's suppression key is the security scheme name.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/HttpAuthScheme": "info"
    },
    "ignored": {
      "Unsupported/HttpAuthScheme": "<suppression key>"
    }
  }
}
```

## Unsupported/SignedMultiFileUpload

A multi-file signed upload is left out of a target that does not render one yet.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

A multi-file signed upload (`signedUpload.files`) is configured for a target that generates single signed uploads but not uploads of several files yet, so that target generates without it. Each such target reports each such method; the message names the targets that generate it (today every target, the CLI included).

**Changing or silencing it**

Each finding's suppression key is the method's accessor path, such as `tracks.upload`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/SignedMultiFileUpload": "info"
    },
    "ignored": {
      "Unsupported/SignedMultiFileUpload": "<suppression key>"
    }
  }
}
```

## Unsupported/SignedPartsUpload

A signed upload in parts is generated without its parts for a target that does not send parts yet.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

A signed upload in parts (`signedUpload.parts`) is configured for a target that generates single signed uploads but does not send a file in parts yet, so that target generates the method as a single upload, which sends each file in one request; an upload host may refuse one above its single-upload limit, which is 5 GiB on common object stores (the API's own limit may be lower). Each such target reports each such method; the message names the targets that send files in parts (today every target, the CLI included).

**Changing or silencing it**

Each finding's suppression key is the method's accessor path, such as `files.upload`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/SignedPartsUpload": "info"
    },
    "ignored": {
      "Unsupported/SignedPartsUpload": "<suppression key>"
    }
  }
}
```

## Unsupported/SignedUploadClientTransport

A target sends signed uploads on a client of its own although `signedUploads.transport` is `client`.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

`signedUploads.transport` is `client` for a target that cannot send signed uploads through a caller's HTTP client yet: C++, C#, Dart, PHP, Ruby and Rust send them on a client of the SDK's own, as `isolated` does. Only a target whose SDK has a signed-upload method is reported; the CLI, which takes no caller client, is not.

**Changing or silencing it**

Each finding's suppression key is the target, such as `ruby`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/SignedUploadClientTransport": "info"
    },
    "ignored": {
      "Unsupported/SignedUploadClientTransport": "<suppression key>"
    }
  }
}
```

## Unsupported/SignedUploadMethod

A signed-upload method is left out of a target that does not render one yet.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

A signed-upload method is configured for a target that does not generate signed uploads yet, so that target generates without it. Every target generates them today, so this is not reported.

**Changing or silencing it**

Each finding's suppression key is the method's accessor path, such as `files.upload`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/SignedUploadMethod": "info"
    },
    "ignored": {
      "Unsupported/SignedUploadMethod": "<suppression key>"
    }
  }
}
```

## Unsupported/SignedUrlMethod

A signed-URL method is left out of a target that does not render its flow yet.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

A signed-URL method is configured for a target that does not generate its flow yet (today only `request → return`, which no target generates), so that target generates without it. Every target generates `sign → return`, `sign → fetch` and `request → fetch`; a `request → upload` method is reported as `Unsupported/SignedUploadMethod`.

**Changing or silencing it**

Each finding's suppression key is the method's accessor path, such as `cards.getEmbedUrl`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/SignedUrlMethod": "info"
    },
    "ignored": {
      "Unsupported/SignedUrlMethod": "<suppression key>"
    }
  }
}
```

## Unsupported/WebhookSignatureAlgorithm

A webhook helper is signed with an algorithm a target cannot verify.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

A webhook helper is signed with an algorithm a target cannot verify. Each helper is checked on its own scheme, on every target with a webhook helper (in TypeScript, Python and Go a helper without a webhooks module of its own is verified with the top-level module's one scheme, which is not reported), and the message says what that target does instead. C++ verifies `hmac-sha1`, `hmac-sha256` and `hmac-sha512`, and generates no method for any other algorithm; its README lists the helper under "Known gaps". TypeScript verifies `hmac-sha256` only; for any other, its verifying webhook methods throw `WebhookVerificationError` naming the algorithm, and the message names `parseUnsafe` (or its configured name) for decoding a delivery whose signature you checked yourself. Swift verifies `hmac-sha256` and `hmac-sha512`; for any other, its parse method throws `WebhookError` with code `unsupportedSignatureScheme` and its verifying companions are not generated. Dart verifies `hmac-sha1`, `hmac-sha256` and `hmac-sha512`, and refuses a delivery passed with headers for any other. Rust verifies `hmac-sha256` and `hmac-sha512`, each helper with its own scheme; a helper signed with any other gets no verifier. Python verifies `hmac-sha1`, `hmac-sha256` and `hmac-sha512`; for any other, its parse method, `verify_signature` and `unwrap` raise `WebhookVerificationError` for every delivery, and `parse_unsafe` decodes a delivery you checked yourself. Ruby verifies the same three, and its verifying methods raise `Errors::WebhookVerificationError` naming any other algorithm. Go verifies `hmac-sha1`, `hmac-sha256` and `hmac-sha512` with each helper's configured headers and window; for any other, its verifying methods return an error naming the algorithm for every delivery, and `ParseUnsafe` decodes a delivery you checked yourself. PHP verifies the same three with each helper's configured headers and window; for any other, its parse method throws `WebhookException` naming the algorithm when given headers or a secret, its verifying companions always throw, and `parseUnsafe` decodes a delivery you checked yourself. Java and Kotlin verify `hmac-sha1`, `hmac-sha256` and `hmac-sha512` with each helper's configured headers and window; for any other, every method is still generated and each verifying one throws the SDK's webhook exception naming the algorithm, and `parseUnsafe` decodes a delivery you checked yourself. No target verifies `ed25519` or `rsa-sha256`. C# generates no webhook helper and the CLI no webhook command, so neither is checked. A default config is never reported.

**Changing or silencing it**

Each finding's suppression key is the algorithm, such as `ed25519`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/WebhookSignatureAlgorithm": "info"
    },
    "ignored": {
      "Unsupported/WebhookSignatureAlgorithm": "<suppression key>"
    }
  }
}
```

## Unsupported/WebhookSignatureSettings

A webhook helper configures signature headers or a replay window a target ignores.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

A webhook helper configures `signatureHeader`, `timestampHeader` or `toleranceSeconds` that a target does not apply to it. Every target with a webhook helper reads the configured names and window, so nothing is reported yet (TypeScript, Python and Go apply one helper's to every helper their top-level webhooks module serves, which is not reported); a target that read the `webhook-id`, `webhook-timestamp` and `webhook-signature` headers and 300 seconds whatever is configured would be reported too. A setting equal to the default is not reported.

**Changing or silencing it**

Each finding's suppression key is `headers` or `toleranceSeconds`.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/WebhookSignatureSettings": "info"
    },
    "ignored": {
      "Unsupported/WebhookSignatureSettings": "<suppression key>"
    }
  }
}
```

## Unsupported/WebSocketMethod

A websocket method is configured for a target without websocket runtime support.

| [Default severity](../diagnostics.md#severity-and-failing-the-build) | [Fix lives in](../diagnostics.md#provenance-whose-file-holds-the-fix) |
| --- | --- |
| `warn` | Your SDK configuration (`config`) |

**When it fires**

A WebSocket method is configured for a target with no WebSocket runtime, so that target's SDK carries the method's event types but nothing that opens a connection. Swift leaves the method out entirely.

**Changing or silencing it**

Each finding's suppression key is the endpoint.

Re-grade the rule with `diagnostics.rules`, or silence findings with `diagnostics.ignored`, matching their suppression key exactly or with `*` as a wildcard:

```json
{
  "diagnostics": {
    "rules": {
      "Unsupported/WebSocketMethod": "info"
    },
    "ignored": {
      "Unsupported/WebSocketMethod": "<suppression key>"
    }
  }
}
```

## See also

- [Diagnostics](../diagnostics.md): how findings are graded, located and suppressed
- [Severity and failing the build](../diagnostics.md#severity-and-failing-the-build)
- [Suppressing a finding](../diagnostics.md#suppressing-a-finding)
