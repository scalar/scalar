<!--
Generated from scalar-sdk.config.schema.json. Do not edit by hand.

Published at https://scalar.com/products/sdk-generator/configuration/overview, which is where the links to
pages outside this reference resolve.
-->
# Configuration

Scalar SDK generation is driven by a single config object: which languages to generate, the resource tree the clients expose, the environments they can reach, and how each package is named, versioned, and published.

The top-level `targets` map controls which artifacts are generated, while `resources` controls the public client shape.

For SDK behavior embedded in an OpenAPI document instead, see [OpenAPI Extensions](openapi-extensions.md). Root-level Scalar extensions mirror the configuration blocks below, while operation and schema extensions refine individual generated methods and types.

## Minimal config

Every property the schema requires, with a real value apiece. `$schema` is the one addition: it is not required, and an editor that reads it validates the file and completes its keys as you type.

```json
{
  "$schema": "https://registry.scalar.com/@scalar/schemas/sdk-config",
  "organization": {
    "name": "Acme"
  },
  "environments": {
    "production": "https://api.acme.com"
  },
  "environmentOrder": [
    "production"
  ],
  "targets": {
    "typescript": {
      "packageName": "@acme/api"
    },
    "python": {
      "packageName": "acme_api",
      "projectName": "acme-api"
    },
    "cli": {
      "binaryName": "acme"
    }
  },
  "resources": {
    "users": {
      "methods": {
        "list": "get /users",
        "create": "post /users"
      },
      "models": {
        "User": "User"
      }
    }
  }
}
```

## Properties

| Property | Description |
| --- | --- |
| [`organization`](#organization)* | Identity of the organization publishing the SDKs. Its `name` also names the SDK and its generated client. |
| [`resources`](#resources)* | Resource tree that drives the generated client and resource shape. |
| [`targets`](#targets)* | Per-language packaging, publishing, and generation options, keyed by target id. |
| [`environments`](#environments)* | Named base URLs the generated client can switch between. |
| `environmentOrder`* | Order the generated client lists environments in; the first entry is the default. |
| `readme` | Generated README content: its heading, whether it credits the generator, the example requests its sections render, and hand-written sections to add. [Custom Code](custom-code.md#tips) shows how to add README sections in config. |
| `customCasings` | SDK symbol casing overrides, including initialisms. A key may span several words when written with separators (`three_ds`, not `threeDS`), and then matches that word sequence anywhere in a generated name. A multi-word key needs an explicit `pascal` or `camel` spelling, since `initialism` applies to a single word; whichever one it declares spells both PascalCase and camelCase names. snake_case names already spell the key as written. A word's `initialism` is `true`, `false`, or `pascal`: an initialism in PascalCase names only, for an SDK whose camelCase names spell it as an ordinary word (`id: { initialism: pascal }` generates `WidgetGetByExternalIDResponse` beside `getByExternalId`). |
| [`clientSettings`](#clientsettings) | SDK-wide client constructor settings for auth, retries, timeouts, and headers. |
| [`pagination`](#pagination) | Named pagination schemes referenced by method-level pagination settings. |
| [`querySettings`](#querysettings) | Query string serialization preferences shared by generated request builders. |
| [`multipartSettings`](#multipartsettings) | Multipart/form-data serialization preferences shared by generated request builders. |
| [`dateTimeSettings`](#datetimesettings) | Experimental: may change in a later release. How generated SDKs read `format: date-time` values out of responses. |
| [`signedUploads`](#signeduploads) | Experimental: may change in a later release. How generated SDKs send the file of a `kind: signedUpload` method to the pre-signed URL its response names. |
| `settings` | Generator behavior shared by every target. |
| [`openapi`](#openapi) | OpenAPI-adjacent config such as code samples and auth overrides. |
| `grpc` | How proto services become SDK methods: which protos are compiled, the wire protocol generated clients speak, per-service placement and naming, and RPCs to drop. Under `transcode`, an RPC with no usable `google.api.http` annotation falls back to a Connect call and is reported. |
| `errors` | Error response interpretation settings used by generated runtimes. |
| `ignoredEndpoints` | Endpoints to drop from generation entirely, even when a resource places them. Equivalent to `skip: true` on the placed method. Written as `"<verb> <path>"` for HTTP operations and `"grpc <package>.<Service>/<Method>"` for RPCs generated from a proto. |
| `streaming` | Global streaming behavior and event handling hints. |
| `models` | Models not tied to a resource, keyed by component name. Used to carry settings (e.g. skipProperties) for component schemas that no resource lists. |
| [`diagnostics`](#diagnostics) | When diagnostics fail the build, per-rule severity overrides, and suppressions. |

### organization

```json
{
  "organization": {
    "name": "Acme",
    "docs": "https://docs.acme.com",
    "contact": "sdk@acme.com",
    "securityContact": "security@acme.com"
  }
}
```

| Property | Description |
| --- | --- |
| `name`* | Organization or company publishing the SDKs. Used as the author of generated packages and as the name the SDK and its client are derived from. |
| `docs` | URL of the API documentation site, linked from generated package metadata and from the generated README. |
| `homepage` | URL of the publisher's or product's homepage, linked as the package homepage in every generated package manifest: `package.json` `homepage`, the `pyproject.toml` `Homepage` link, the gemspec `homepage`, Cargo `homepage`, Composer `homepage`, NuGet `PackageProjectUrl`, the Maven POM `url`, and the pubspec `homepage`. It is also the Homebrew formula's homepage when `publish.homebrew.homepage` is unset. When this is unset the package homepage falls back to `docs`, then to the target's source repository. `pyproject.toml` leaves that fallback out, since its Documentation and Source links already carry both, and so does the pubspec when it has a `repository` (without one, the docs site is its `homepage`, which `dart pub publish` expects). Only an absolute `http` or `https` URL is used; any other value is ignored. |
| `contact` | Email address for SDK feedback, questions, and support requests, surfaced in generated package metadata. Also where the generated security policy sends API vulnerability reports when `securityContact` is unset. |
| `securityContact` | Email address API vulnerability reports should go to, named in the generated security policy. When unset, the policy names `contact` instead. Every target generates one, and each sends reports about the generated SDK code itself to Scalar instead, whether or not this is set. |
| `logo` | Logo shown at the top of the page the generated CLI serves when a browser sign-in finishes: an `https` URL, or a `data:image/...` URI to keep the page from fetching anything. The page follows the viewer's light or dark mode, so use a logo that reads on both a white and a near-black background. Omit it and the page shows no logo, since generated SDKs carry no branding but the publisher's own. |

### resources

```json
{
  "resources": {
    "users": {
      "methods": {
        "list": "get /users",
        "create": {
          "kind": "http",
          "endpoint": "post /users"
        }
      },
      "models": {
        "User": "User"
      },
      "subresources": {
        "billing": {
          "methods": {
            "listInvoices": "get /users/{user_id}/invoices"
          }
        }
      }
    }
  }
}
```

```json
{
  "resources": {
    "files": {
      "methods": {
        "create": "post /files",
        "upload": {
          "kind": "signedUpload",
          "endpoint": "post /files",
          "signedUpload": {
            "urlField": "upload_url",
            "headersField": "upload_headers",
            "confirm": {
              "endpoint": "post /files/{file_id}/complete",
              "pathParams": {
                "file_id": "id"
              }
            }
          }
        }
      }
    }
  }
}
```

```json
{
  "resources": {
    "widgets": {
      "methods": {
        "embed": "get /v1/embed/widget",
        "get_embed_url": {
          "kind": "signedUrl",
          "params": {
            "type": "object",
            "required": [
              "token"
            ],
            "properties": {
              "token": {
                "type": "string",
                "format": "uuid"
              },
              "css": {
                "type": "string"
              },
              "expiration": {
                "type": "string",
                "format": "date-time"
              },
              "target_origin": {
                "type": "string"
              }
            }
          },
          "signedUrl": {
            "source": {
              "sign": {
                "endpoint": "get /v1/embed/widget",
                "signature": {
                  "key": {
                    "clientOption": "api_key"
                  },
                  "signatureBase": [
                    "payload"
                  ],
                  "encoding": "base64",
                  "queryField": "hmac"
                },
                "query": {
                  "embed_request": {
                    "payload": "base64"
                  }
                },
                "defaults": {
                  "expiration": {
                    "now": "PT1M"
                  }
                }
              }
            },
            "action": "return"
          }
        },
        "get_embed_html": {
          "kind": "signedUrl",
          "returns": {
            "type": "string"
          },
          "signedUrl": {
            "source": {
              "method": "get_embed_url"
            },
            "action": {
              "fetch": {
                "accept": "text/html"
              }
            }
          }
        }
      }
    },
    "exports": {
      "methods": {
        "download": {
          "kind": "signedUrl",
          "returns": {
            "type": "string",
            "format": "binary"
          },
          "signedUrl": {
            "source": {
              "request": {
                "endpoint": "post /v1/exports/{export_id}/download",
                "urlField": "download_url"
              }
            },
            "action": {
              "fetch": {}
            }
          }
        }
      }
    },
    "images": {
      "methods": {
        "signed_image_url": {
          "kind": "signedUrl",
          "signedUrl": {
            "source": {
              "sign": {
                "endpoint": "get /images/{path}",
                "signature": {
                  "key": {
                    "param": "signing_key"
                  },
                  "signatureBase": [
                    "path",
                    {
                      "literal": "?"
                    },
                    "query"
                  ],
                  "encoding": "hex",
                  "queryField": "signature"
                }
              }
            },
            "action": "return"
          }
        }
      }
    }
  }
}
```

```json
{
  "resources": {
    "widgets": {
      "methods": {
        "list": "get /widgets",
        "all": {
          "kind": "alias",
          "aliasTo": "list"
        },
        "archive": {
          "kind": "alias",
          "aliasTo": "widgets.parts.archive",
          "positionalParams": [
            "widget_id"
          ]
        }
      },
      "subresources": {
        "parts": {
          "methods": {
            "archive": "post /widgets/{widget_id}/parts/{part_id}/archive"
          }
        }
      }
    }
  }
}
```

Each resource can carry generated methods, public models, nested subresources, default request options, and per-target visibility rules.

A method names the operation it generates either as a string (`"get /users"`) or as an object. An `http`, `websocket`, `helper` or `signedUpload` object names it with `endpoint` alone (`"endpoint": "post /users"`, as in `users.create` above), with `verb` and `path` alone, or with all three, and each form generates the same method. When `endpoint` is written beside a `verb` or `path` and names a different operation than they do (a missing half is read off `endpoint`), the method calls `verb` and `path` but is filed under the `endpoint` string, which `ignoredEndpoints` matches, without its `paginated` scheme and on the root client; `Config/MethodEndpointMismatch` is reported. A method whose `endpoint` is not written as `"<verb> <path>"` (or `"grpc <package>.<Service>/<Method>"`) and that has no `verb` and `path` is left out of every SDK and reported as `Config/UnresolvedMethodEndpoint` (a signed upload as `Config/InvalidSignedUpload`). An `alias`, `webhookUnwrap` or `signedUrl` method does not take a method-level `endpoint`, `verb` or `path`: an alias calls the endpoint of the method its `aliasTo` names, a webhook unwrap calls none, and a signed URL names its endpoints inside its `signedUrl` block.

Use `skip` to omit a method, model, or resource globally or for specific targets. Use `only` to restrict it to a list of targets.

Signed uploads, signed URLs, dotted `aliasTo` addresses and an alias's own `positionalParams` are experimental, and may change in a later release.

A method with `"kind": "signedUpload"` wraps a two-step upload into one SDK method, as in the second example: it calls the operation at `endpoint`, sends a file to the pre-signed URL in the response property `signedUpload.urlField`, then calls the optional `confirm` endpoint (its path parameters filled from the first response by `confirm.pathParams`) and returns its response — or the first response when there is no confirm step. The operation at `endpoint` can also be placed as a method of its own, or kept out with `skip` or `ignoredEndpoints`.

The upload never carries the client's credentials: no auth headers, cookies, query authentication or default headers reach the upload URL. It sends the file, a `Content-Type`, and the headers the first response names in `headersField`. The `Content-Type` is the one `headersField` names, else `contentType`, else the type the file argument itself carries, else `application/octet-stream`. Only some file inputs carry a type: a `Blob`'s `type` (TypeScript), the type in a `(name, content, type)` or `(name, content, type, headers)` tuple (Python, where a `Content-Type` in the tuple's headers comes before `contentType` and the tuple's type), a reader's `ContentType()` method (Go), a `FilePart`'s `content_type` (Ruby), a `FileParam`'s `contentType` (PHP, `application/octet-stream` unless set; a plain string carries none), a `BinaryContent` built with a `ContentType` (C#; a `byte[]` or `Stream` carries none), the content type a `FileUpload` is built with (C++), an `UploadFile`'s `contentType` (Dart), a `FilePart`'s `contentType` (Swift) and an `UploadFile` given `.content_type(…)` (Rust; bytes, a string, `UploadFile::from_path` and `UploadFile::from_stream` carry none). None is guessed from a file name, and Java's `byte[]`, `Path` and `InputStream` (Kotlin's `ByteArray`, `Path` and `InputStream`) carry none. `method` is `put` (default) or `post`, and `body` is `binary` (default) or `multipart` under `multipartField`. It reuses the client's timeout and retry count. The timeout counts time without progress rather than the whole transfer: part of the file going out, or part of the answer arriving, restarts it, so a large file on a slow connection is not cut off, while a host that stops reading or never answers is. TypeScript, the CLI and Dart on the web send through `fetch`, which reports no upload progress, and Swift through an `HTTPTransport` of the caller's own (any in `client` mode, one marked `isSignedUploadTransport` in `isolated`) sees none either, so there the timeout bounds each attempt as a whole. It refuses a URL that is not `https:` (plain `http:` only to `localhost`, `127.0.0.1` or `::1`), and does not follow a redirect from the upload host. It opens the file before the first request, so a file that cannot be read creates no upload, and every retry sends the same bytes. A regular file on disk streams in every SDK instead of being read into memory (in TypeScript only a binary upload sent through the runtime's own `fetch`, on Node 20.16+ or 22.3+ and Bun: a caller's own `fetch` is handed a `Blob`, which Node reads whole, and so is a multipart form): it is sent as the upload goes out, with its length declared, and every attempt reads it again. What streams is a TypeScript `File`, `Blob`, sized `BunFile` or unread `fs.createReadStream` of a regular file; a Python path or a binary file `open()` returned; a Go `*os.File` itself, not a type wrapping one; a Java or Kotlin `Path`; a Ruby `Pathname` or an instance of `File` itself in binary mode with no internal encoding; a PHP plain-file resource given to `FileParam::fromResource` (there is no path input); a C# `FileStream` itself, not a subclass (on .NET, not .NET Standard 2.0); a C++ `FileUpload::from_path`; a Dart `UploadFile.fromPath` (not on the web); a Rust `UploadFile::from_path`; and a Swift `FilePart(fileURL:)`, and only when it is a regular file with a non-zero size and data on disk (each target tells a pseudo-file from a real one its own way). Everything else is read into memory once, before the first request: bytes, a string, an `InputStream` or any other stream (a pipe, standard input, a C++, Dart or Rust stream), an empty file and a pseudo-file under `/proc` or `/sys`; that suits files that fit in memory, not multi-gigabyte single-request uploads. A streamed file's identity (its size and modification time, with its device and inode where the target reads them) is recorded when the call opens it and compared before each attempt and again before the last block goes out. A file that differs fails the call with the SDK's own error, and so does one that ends before the length it had or cannot be read while it goes out (TypeScript does this on Node; Bun sends the file as it is then). Neither is retried, since another attempt would read the same file. So a file still being written, or deleted or rewritten between building the upload and sending it, now fails with that error instead of uploading: a behaviour change. Limits: Swift on Linux and Android copies the file to a temporary file before the first request, compares it once the copy is written and sends the copy on every attempt, so a change after the copy is not seen and the call sends the file as copied (the copy takes as much temporary space as the file, and a failure to read the file or write the copy throws `ClientError` with the `.encoding` code), and a transport of the caller's own gets the file whole in the request's `body`; Rust's reads of the file block the executor thread, and its check compares metadata only, so a rewrite that keeps the size and restores the modification time is not seen; Dart compares size, modification time, change time and mode at the resolution `dart:io` reports (microseconds from Dart 3.13); C# compares size and modification time only; C++ on Windows compares the path's size and modification time only (elsewhere it also compares device and inode); PHP's modification time, and Java's and Kotlin's on JDK 8, are whole seconds, so a same-length rewrite within a second goes unseen; Ruby does not see a rewrite that keeps the length within the file system's timestamp resolution. The method takes the initiating operation's path parameters, then the file, then its other parameters; `initiateParams: "path"` keeps only the path parameters, for an upload whose first request needs nothing else. Which HTTP client sends it is `signedUploads.transport`. With `isolated`, the default, and on every target that cannot send uploads through a caller's client whatever the setting says, a client of the SDK's own sends it, copying only the proxy and TLS settings configured on the SDK client where the target can read them (the Python SDK borrows the connections of a transport that is exactly httpx's own), and a caller's client object carries it only when it carries the SDK's signed-upload marker, where the target has one. With `client`, an opt-in, the HTTP client object the caller configured carries it as that bare request, so its proxy, TLS settings and test doubles apply to it, and so does any header or credential that code adds itself (a credential it attaches to every request reaches the upload host), or a redirect it follows itself; each generated client then takes an option that keeps its uploads on a client of the SDK's own instead. The TypeScript, Python, Go, Java, Kotlin and Swift READMEs name the client object that carries the upload, and the opt-out (with `client`) or the marker (with `isolated`). In `isolated` mode TypeScript sends it through a custom `fetch` only when the caller declares, with `signedUploadTransport(fetch)`, that the function sends a request as handed over; it then receives the upload without the client's credentials or default headers, so a proxy set only there applies, and a credential it adds itself must be added only for the API's own origin. PHP sends it on a connection of its own, so it does not go through a proxy, and an `https:` URL needs ext-openssl. C++ and Dart have no way to cancel a call, so an upload in flight is bounded only by its timeout; a Dart timeout is always positive, and a Rust upload always has one: the call's, else the client's, else the operation's configured `timeout`, else the client's default (dropping its future cancels it).

Signed uploads are generated for every target, and the CLI offers each one as a command. Uploads of several files (`signedUpload.files`) and in parts (`signedUpload.parts`) are generated for every SDK, and the CLI offers both as commands; see the [signed URLs guide](signed-urls.md#several-files-in-one-upload). A configuration the generator cannot honour, such as a `urlField` the response does not declare, leaves the method out everywhere and reports `Config/InvalidSignedUpload`.

A method with `"kind": "alias"` gives an existing method a second public name, as in the fourth example. It is generated as a full method of the resource that declares it, under its own name, calling the target's endpoint with the target's request and response shape. `aliasTo` is either a sibling method's key (`list` in the example) or a dotted config address that names a method on any resource: resource keys as written, then the method key, as in `widgets.parts.archive`. Write `$client.<name>` for a method on the root client. A dotted address is always read from the root of `resources`, never relative to the alias's own resource.

An alias takes the target's `positionalParams` unless it lists its own, so the same call can take a different positional argument on each resource. In the example, the TypeScript SDK has `widgets.archive(widgetID, { part_id })` beside `widgets.parts.archive(partID, { widget_id })`. Positional arguments still follow the order the path declares them in. Set `deprecationMessage` to ship the alias as a deprecated name: a plain rename on the same resource points callers at the method it renames, and any other alias shows the message as written.

An alias whose `aliasTo` is missing, names no method, names a `webhookUnwrap`, `signedUpload` or `signedUrl` method, names another alias or closes a cycle of aliases, or whose `positionalParams` name a parameter the target has no path parameter for, is left out and reported as `Config/InvalidAlias`. An alias of a method that `skip`, `only` or `ignoredEndpoints` removes for a target is left out of that target with it.

To expose one endpoint under several request media types, place it once with one `bodyContentType` and declare each other method as an alias with `aliasTo` naming it and a `bodyContentType` of its own, as in `notes.create` sending `application/json` beside `notes.create_text` sending `text/plain`, both on `post /notes`. Like any alias, each takes everything but its name, media type, `positionalParams` and deprecation from the method it names. A second plain placement of the endpoint on the same resource is generated the same way, as an alias of the first one declared without a `deprecationMessage`, and its other settings (`streaming`, `bodyParamName`, `positionalParams` and the rest) are not applied; in different resources only the later placement is kept, and `Config/DuplicateEndpoint` is reported. A method or alias whose `bodyContentType` names a media type the operation does not declare is left out and reported as `Config/UnknownBodyContentType`. When that is the method the endpoint is generated from, every other method and alias placed on the endpoint is left out with it; when it is a second placement on the same resource, only an alias naming it that sets no `bodyContentType` of its own is, and that alias is reported too.

A method with `"kind": "webhookUnwrap"` generates a helper that verifies and decodes the webhook deliveries your server receives, configured under its `webhook` property; see [Webhooks](webhooks.md), whose [configuration reference](webhooks.md#configuration-reference) lists every key.

#### Signed URLs

> [!WARNING]
> Experimental: `kind: "signedUrl"` may change in a later release, before it is stable. Every target renders it today, uploads included.

A signed URL is a link that carries its own permission. The server checks a signature or token in the URL instead of a credential, so whoever holds the link can use it until it expires, without an API key. A method with `"kind": "signedUrl"` gets such a URL and does one thing with it, as in the third example. [Signed URLs](signed-urls.md) explains the feature, with more examples and every error message, and its [configuration reference](signed-urls.md#configuration-reference) lists every key.

`signedUrl.source` says where the URL comes from:

| Source | Use it when | Example |
| --- | --- | --- |
| `sign` | The API documents how to sign its URLs, and the SDK holds the secret. | An embed link, a CDN image link. |
| `request` | An API operation hands out the URL. | A presigned download or upload link to an object store. |
| `method` | Another `kind: signedUrl` method already gets the same URL. | Fetching the page that an embed-URL method returns. |

`signedUrl.action` says what the method does with it:

| Action | The method | Returns |
| --- | --- | --- |
| `"return"` | Makes no request. It is synchronous. | The URL, as a string. |
| `{ "fetch": { "accept": "text/html" } }` | Sends a `GET` to the URL. | The body, read as `returns` says. |
| `{ "upload": { … } }` | Sends a file to the URL. | The response that issued the URL, or the confirm step's. |

`kind: "signedUpload"` is the simple preset for uploads: it is a `request` source with the `upload` action, and both generate the same SDK.

##### How a signed URL is built

Take the `signed_image_url` method from the third example, called with `{ "path": "cat.png", "w": 400, "expires": 1767225600, "signing_key": "cdn_vector_key" }`:

1. **Path.** Each placeholder of `get /images/{path}` is filled from the param of the same name, percent-encoded: `/images/cat.png`.
2. **Query.** With no `query` set, the endpoint's query parameters (here `w`, `expires` and `signature`) are written in the order the API description declares them, each from the param of the same name, leaving out the `signature.queryField` one for now: `w=400&expires=1767225600`. A param the caller leaves out is left out of the URL. With no `params` set either, the params are the endpoint's path and query parameters, then the `signing_key` the key names.
3. **Signature base.** The `signatureBase` parts `["path", { "literal": "?" }, "query"]` are joined into the bytes to sign: `/images/cat.png?w=400&expires=1767225600`.
4. **HMAC.** HMAC-SHA256 of those bytes, keyed with `cdn_vector_key`, written as `hex`: `41c6b11e80333433c2736df263541315393eaa1f2b2ed736cd209f0c76b6ce2a`.
5. **URL.** The signature goes into the field `signature.queryField` names, after every other field: `<base URL>/images/cat.png?w=400&expires=1767225600&signature=41c6b11e80333433c2736df263541315393eaa1f2b2ed736cd209f0c76b6ce2a`.

The `get_embed_url` method signs a payload instead. Called with `{ "token": "3fa85f64-5717-4562-b3fc-2c963f66afa6", "expiration": "2026-01-01T00:00:00Z" }`, it serializes the params as compact JSON in declaration order, `{"token":"3fa85f64-5717-4562-b3fc-2c963f66afa6","expiration":"2026-01-01T00:00:00Z"}`. `embed_request` carries that JSON in Base64, and `hmac` carries its HMAC-SHA256 under the API key `sk_test_embed_vector` in Base64: `Us35rpnRp1AXfogcXlY+o/Ch7ZmoVrjcYdPcflylpwU=`, written into the query as `Us35rpnRp1AXfogcXlY%2Bo%2FCh7ZmoVrjcYdPcflylpwU%3D`.

##### Signing keys

The key is never sent: it appears in neither the URL nor the payload, so build signed URLs server-side and never ship the key to a browser.

| `signature.key` | Use it when |
| --- | --- |
| `{ "clientOption": "api_key" }` | The key is a client setting, configured once: the API key, or a signing secret read from an environment variable. |
| `{ "param": "signing_key" }` | The caller passes the key on each call, such as a different secret per bucket or per tenant. |

A `clientOption` must name an option the client never sends to the API: a plain string option that sets none of `sendAsQueryParam`, `sendAsBodyParam`, `sendAsPathParam`, `sendInHeader`, `serverVariable` or `overridable`, or the one option bound to an `apiKey` or bearer security scheme. Any other option is refused.

##### Encodings

| `encoding` | Written as | What the server must expect |
| --- | --- | --- |
| `hex` | Lowercase hexadecimal, 64 characters for HMAC-SHA256. | The hex string as is. |
| `base64` | Standard Base64 with `+`, `/` and `=` padding. | The value percent-decoded first: the query writes `%2B`, `%2F` and `%3D`. |
| `base64url` | Base64 with `-` and `_`, without padding. | The value as is: nothing in it needs escaping. |

A `{ "payload": "<encoding>" }` query field takes the same three encodings for the payload.

##### Defaults and shared sources

Leave out what has one answer. `signature.format` defaults to `hmac`, the only signing scheme so far, and `signature.algorithm` to `hmac-sha256`, the only algorithm. `sign.payload` defaults to `json` when a query field or the signature base reads the payload. A `return` method's `returns` defaults to `{ "type": "string", "format": "uri" }`. A `fetch` method must still say what its body is in `returns`.

`sign.defaults` fills a param the caller leaves out with the current time plus an ISO 8601 duration: `{ "expiration": { "now": "PT1M" } }` makes the link expire one minute after it is built. The duration must be longer than zero and at most 100 years (`P36525D`). A JSON Schema `default` in `params` is never filled in.

`source: { "method": "get_embed_url" }` takes another method's whole source, its defaults and its params, so the method writes only its own `action`, `returns`, `summary` and `description`. Name a sibling by its key, or a method on another resource by its dotted address, `widgets.get_embed_url`. The named method must exist, must be a `kind: signedUrl` method, and must write its own `sign` or `request` source; this method must not declare `params`.

##### Fetching

A fetched URL is its own credential. For a `request` source the request carries none of the client's credentials, cookies, default headers or default query: only `accept` and the headers named by `headersField`. For a `sign` source, which points at your API, the fetch applies what any request to your API applies: the SDK's own `User-Agent` and `X-Scalar-*` headers, the client's default headers, the defaults of an HTTP client the caller configured (its default headers, cookies and params), the call's own headers (`Cookie` and `Referer` included, as on any request; only a malformed one, or one that frames the message such as `Content-Length` or `Transfer-Encoding`, is refused), the client's hooks and, when the API secures the operation, its credentials. The client's default query and the call's own query follow the signed query. Only four things differ from an ordinary request: a redirect is refused rather than followed, a call header that frames the message or manages the connection (`Content-Length`, `Transfer-Encoding`, `Connection` and the like), or holds a character outside visible ASCII, is refused before any request, a query field a server may read as a signed one (`HMAC` or `hmac[]` beside `hmac`) is left out rather than sent over or beside it, and no idempotency key is sent. When the signature covers the query, nothing is added to it. For either kind of URL, the URL's query is kept out of logs and errors. A signed URL is built on the client's base URL, so it goes through the client's own HTTP function. A requested URL points at another host, so it goes through the platform's HTTP function rather than a custom one set on the client, which might add the API's credentials. Both use the client's timeout and retries. A requested URL must be `https:` (plain `http:` only to a loopback host).

##### Common mistakes

- **No delimiter in the signature base.** `["path", "query"]` lets two different URLs join to the same bytes. Write `["path", { "literal": "?" }, "query"]`.
- **Fixed text as a bare string.** A bare string must be `payload`, `path` or `query`, so `"?"` fails to load. Write `{ "literal": "?" }`.
- **A key the client sends.** A `clientOption` that is sent as a header, query or body parameter would leak the key to the API, and is refused. Use a plain option, or the scheme's one credential.
- **Expecting a JSON Schema `default` to be filled in.** It is documentation only. Use `sign.defaults` for a time relative to the call.
- **A path placeholder from an optional param.** A placeholder's param must be listed in `params.required`, or the URL cannot be built.
- **A nested object or fractional number in what is signed.** Every SDK must write the same bytes, so the path, `{ "param": … }` fields and the payload take only strings, integers and booleans.

Signed URLs are generated for every target (`sign` → `return`, `sign` → `fetch`, `request` → `fetch`), and `request` → `upload` wherever signed uploads are. A target that does not render a method's flow leaves it out and reports `Unsupported/SignedUrlMethod`. A configuration the API description cannot honour, such as a query field the endpoint does not declare, leaves the method out everywhere and reports `Config/InvalidSignedUrl`. A block that does not fit together fails when the config loads, with a pointer to the key.

### targets

```json
{
  "targets": {
    "typescript": {
      "packageName": "@acme/api",
      "destinations": {
        "production": {
          "repo": "acme/acme-typescript"
        }
      }
    },
    "python": {
      "packageName": "acme_api",
      "projectName": "acme-api"
    },
    "cli": {
      "binaryName": "acme",
      "defaultFormat": "json"
    }
  }
}
```

Supported target keys are [`typescript`](configuration/typescript.md), [`python`](configuration/python.md), [`go`](configuration/go.md), [`rust`](configuration/rust.md), [`java`](configuration/java.md), [`kotlin`](configuration/kotlin.md), [`swift`](configuration/swift.md), [`ruby`](configuration/ruby.md), [`php`](configuration/php.md), [`csharp`](configuration/csharp.md), [`cpp`](configuration/cpp.md), [`dart`](configuration/dart.md), and [`cli`](configuration/cli.md).

Set `skip: true` on a target to keep its config in place without generating it.

Set `promotion: "manual"` on a target to hold each build at staging until you promote it, instead of pushing to its production repository automatically. See [GitHub Repositories](publishing/github.md#promotion).

### environments

```json
{
  "environments": {
    "production": "https://api.acme.com",
    "sandbox": "https://sandbox.acme.com"
  },
  "environmentOrder": [
    "production",
    "sandbox"
  ]
}
```

`environments` maps a name to a base URL; `environmentOrder` fixes the order the generated client lists them in, and its first entry is the environment a client uses when none is chosen.

### clientSettings

```json
{
  "clientSettings": {
    "opts": {
      "apiKey": {
        "type": "string",
        "description": "API key for Acme.",
        "readEnv": "ACME_API_KEY",
        "securityScheme": "apiKey",
        "role": "value"
      }
    },
    "defaultHeaders": {
      "X-Acme-SDK": "true"
    },
    "defaultClientName": "Acme",
    "defaultEnvPrefix": "ACME",
    "defaultTimeout": 30000,
    "defaultRetries": {
      "maxRetries": 2,
      "initialDelaySeconds": 1,
      "maxDelaySeconds": 10
    }
  }
}
```

Client options can send values in headers, query parameters, body parameters, or path parameters, though not every target supports every location. They can also map to OpenAPI security schemes or server variables.

Set `idempotency.header` and the generated client sends a key in that header with every request except a `GET`, unless the caller supplied one. The key is generated once per call and resent unchanged on every retry of it. By default each SDK writes a random value after an SDK-specific prefix such as `scalar-go-`: a UUID, except in PHP, which writes 64 hex characters. `idempotency.key` changes that format, for an API that validates the key: `format` is `uuid-v4` (the default, random) or `uuid-v7` (RFC 9562, which starts with a 48-bit Unix millisecond timestamp so keys sort by creation time); `hyphens: false` writes the UUID as 32 lowercase hex characters; and `prefix` replaces the SDK's prefix, with `""` sending the bare UUID. The prefix may contain only letters, digits and `!#%&*+.^_|~-`. For example, `"idempotency": { "header": "Idempotency-Key", "key": { "format": "uuid-v7", "hyphens": false, "prefix": "" } }` sends keys like `0192f7c4e8a77b3c9d2e4f6a8b0c1d2e`. Leave `key` out to keep each SDK's existing keys. The older `idempotencyHeader` is deprecated: a config that sets it loads as `idempotency.header`.

### pagination

Define reusable pagination schemes in `pagination`, then bind them to methods with `paginated`. See [Pagination](pagination.md) for the full field vocabulary, one worked example per strategy, and the helpers each target generates.

```json
{
  "pagination": [
    {
      "name": "cursor",
      "type": "cursor",
      "request": {
        "cursor": {
          "type": "cursor",
          "param": "cursor",
          "location": "query"
        }
      },
      "response": {
        "items": {
          "type": "items",
          "location": "body",
          "path": [
            "data"
          ]
        },
        "next": {
          "type": "cursor",
          "location": "body",
          "path": [
            "next_cursor"
          ]
        }
      }
    }
  ]
}
```

Bind a scheme to a method with `paginated`, which takes a scheme name, or `false` to keep the method unpaginated:

```json
{
  "resources": {
    "users": {
      "methods": {
        "list": {
          "kind": "http",
          "endpoint": "get /users",
          "paginated": "cursor"
        }
      }
    }
  }
}
```

A scheme nothing references is reported as unused rather than silently ignored.

Supported pagination types are `cursor`, `cursorId`, `cursorUrl`, `fakePage`, `offset`, and `pageNumber`.

### querySettings

```json
{
  "querySettings": {
    "arrayFormat": "repeat",
    "nestedFormat": "brackets"
  },
  "multipartSettings": {
    "arrayFormat": "brackets"
  }
}
```

| Property | Description |
| --- | --- |
| [`nestedFormat`](#nestedformat) | Object/nested query serialization strategy. |
| [`arrayFormat`](#arrayformat) | Array query serialization strategy: `comma` (`ids=1,2`), `repeat` (`ids=1&ids=2`), `indices` (`ids[0]=1&ids[1]=2`), `brackets` (`ids[]=1&ids[]=2`) or `spec`, which in every target writes each list as its parameter's OpenAPI `style` and `explode` say: repeated by default, comma-joined with `explode: false`, and joined with `\|` or a space for `pipeDelimited` and `spaceDelimited`. An empty joined list goes out as the target's `comma` format sends one: as nothing in TypeScript, the CLI, PHP, Go, Dart, Rust, Swift and C++, and as an empty value (`ids=`) in Python, Ruby, C#, Java and Kotlin. When unset, the default depends on the target: TypeScript, Python, Ruby, PHP, C# and Go comma-join every list, Dart comma-joins every list except `pipeDelimited`/`spaceDelimited` ones, Java and Kotlin follow each parameter's `explode` but comma-join a `pipeDelimited`/`spaceDelimited` list, and C++, Swift and Rust follow each parameter's OpenAPI `style`/`explode`. Unless the value is `spec`, a configured format applies to `form` lists only on C++, Rust and Swift, and Go applies one format to every list of a request, so a parameter's `explode` does not change it there. |

#### nestedFormat

**Allowed values:** `"brackets"`, `"dots"`

#### arrayFormat

**Allowed values:** `"comma"`, `"repeat"`, `"indices"`, `"brackets"`, `"spec"`

### multipartSettings

| Property | Description |
| --- | --- |
| [`arrayFormat`](#arrayformat-1) | Array serialization strategy for multipart/form-data fields. |

#### arrayFormat

**Allowed values:** `"comma"`, `"repeat"`, `"indices"`, `"brackets"`

### dateTimeSettings

#### fallbackFormats

**Type:** `string[]`

Experimental: may change in a later release. Extra date-time formats a generated SDK accepts when it parses a `format: date-time` response value that is not RFC 3339, for an API that writes, for example, `2026-07-31 17:51:09.77982`. They are tried after the formats each runtime already accepts, in the order listed. A value that names no offset is read as UTC, and requests keep sending RFC 3339. Patterns use a subset of the Java date-time pattern letters: `yyyy`, `MM`, `dd`, `HH`, `mm` and `ss`; `.S` to `.SSSSSSSSS` directly after `ss` for a fraction of a second, which is optional and up to nine digits long whatever the number of `S`; `X`, `XX` or `XXX` at the end for an offset, each accepting `Z`, `+HH`, `+HHMM` or `+HH:MM`; the separators `-`, `/`, `:`, `.`, `T` and space; quoted literal text such as `'at'`; and up to four `[...]` optional sections. Every pattern needs a full date, and hours and minutes go together. Applied by the Java, Kotlin, Go, Rust and PHP SDKs (Rust when date-times are not kept as strings; PHP tries them before its own lenient parser, which would read a day-first `01/02/2026` month-first). Java, Kotlin and PHP match each pattern exactly; Go and Rust parse with their standard libraries and also accept some looser spellings of it, such as single-digit fields, extra or missing spaces, longer fractions, and in Go a fraction after seconds that a pattern does not name. Other targets keep their own parsing rules, and diagnostics report the ones that parse date-times.

**Constraints:** `maxItems: 16`

### signedUploads

#### transport

**Type:** `"client" | "isolated"`

Experimental: may change in a later release. Which HTTP client carries the file of a `kind: signedUpload` method to the pre-signed URL its response names. Either way the SDK builds the upload as a bare request: the file, its `Content-Type` and the headers the response names, never the SDK's auth, default headers, default query, cookies, telemetry headers, middleware or hooks. With `isolated`, the default, the upload goes through a client the SDK builds for it, which reuses only the proxy and TLS settings configured on the SDK client (the Python SDK borrows the connections of a transport that is exactly httpx's own), and through the caller's client object only when that object carries the SDK's signed-upload marker, where the target has one. With `client`, that bare request goes through the HTTP client object the caller configured on the SDK client, so its proxy, TLS settings, observability and test doubles apply to the upload; with none, the SDK's own carries it. An object the SDK built or generates (its default client, the generated OkHttp client, a `URLSessionTransport`, its own middleware layers) never carries the upload in either mode: at most it hands over its proxy and TLS settings. Choose `client` knowing that the caller's own client code runs on the upload, and the SDK cannot see or remove what it adds: a credential that code attaches to every request (an OAuth middleware, a wrapping `fetch`, a Go `RoundTripper`, an OkHttp interceptor, a `URLProtocol`) reaches the upload host, usually a third-party object store, and a redirect that code follows itself is followed. So in `client` mode each generated client also takes an option that keeps its uploads on a client the SDK builds, as `isolated` does, and the README tells callers whose client adds credentials to set it. Switching a published SDK from `isolated` to `client` changes what its existing callers' code sees with no change on their side, so announce it in the SDK's release notes together with that option, or choose `client` when the SDK is first published. The TypeScript, Python, Go, Java, Kotlin and Swift READMEs name the client object that carries the upload, and the opt-out (with `client`) or the marker (with `isolated`). The C++, C#, Dart, PHP, Ruby and Rust SDKs and the CLI do not send uploads through a caller's client yet, so they send them the `isolated` way under either value, and `Unsupported/SignedUploadClientTransport` names each of those SDKs that has a signed upload when the value is `client` (the CLI, which takes no caller client, is not named).

**Default:** `"isolated"`

### openapi

```json
{
  "openapi": {
    "codeSampleLanguages": {
      "typescript": true,
      "python": true,
      "cli": true
    },
    "security": [
      {
        "apiKey": []
      }
    ],
    "securitySchemes": {
      "apiKey": {
        "type": "apiKey",
        "name": "X-API-Key",
        "in": "header"
      }
    },
    "operationSecurity": true
  }
}
```

```json
{
  "openapi": {
    "securitySchemeSettings": {
      "OAuth": {
        "resource": [
          "https://api.example.com"
        ],
        "audience": "https://api.example.com"
      }
    }
  }
}
```

These sit next to the source API document rather than in it: they override its security for the generated SDKs, transform it before generation, and control the code samples and tags written to the augmented OpenAPI document the generator writes, without editing the document you maintain.

`securitySchemeSettings` adds what an OpenAPI security scheme has no field for, keyed by scheme id. Unlike `securitySchemes`, an entry does not replace the scheme. For an OAuth 2.0 or OpenID Connect scheme, `resource` (RFC 8707 resource indicators) and `audience` name the API a token is requested for, so an authorization server that fronts several APIs issues one this API accepts. Each generated client that requests tokens sends them: the Rust SDK's client-credentials exchange, and every request the CLI's `login` makes, the refresh included. A key naming no OAuth 2.0 or OpenID Connect scheme does nothing, and generation reports it as `Config/UnusedSecuritySchemeSettings`.

### diagnostics

```json
{
  "diagnostics": {
    "failOn": "error",
    "maxWarnings": 20,
    "rules": {
      "Endpoint/NotConfigured": "warn"
    }
  }
}
```

Every build analyzes your OpenAPI document and this configuration together and reports what generation had to skip, guess, or degrade. See [Diagnostics](diagnostics.md) for how the analysis works and the full list of rules.

| Property | Default | Description |
| --- | --- | --- |
| [`failOn`](#failon) | `"error"` | Lowest severity that fails the build; `off` means no severity fails it. |
| [`maxWarnings`](#maxwarnings) |  | Maximum allowed warnings before the build fails. |
| [`maxErrors`](#maxerrors) |  | Maximum allowed errors before the build fails. |
| `rules` |  | Per-rule severity override keyed by rule id (e.g. `Endpoint/NotConfigured`); `off` disables the rule. |
| `ignored` |  | Per-rule suppressions keyed by rule id. |

#### failOn

**Allowed values:** `"off"`, `"info"`, `"warn"`, `"error"`

#### maxWarnings

**Constraints:** `minimum: 0`

#### maxErrors

**Constraints:** `minimum: 0`
