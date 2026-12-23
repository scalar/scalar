---
name: scalar-mock-server
description: Build, customize, and troubleshoot mock servers with @scalar/mock-server, for HTTP APIs described with OpenAPI and event-driven APIs (WebSocket, SSE) described with AsyncAPI, including x-handler, x-seed, authentication, custom transports, and Docker.
---

# Scalar Mock Server Skill

Reference for implementing and debugging mock APIs with `@scalar/mock-server`.
Use this when you need realistic API responses from an OpenAPI description document, mock WebSocket or SSE channels from an AsyncAPI document, custom request behavior, seeded data, or Docker-based mock environments.

## Overview

- Package: `@scalar/mock-server`
- Runtime: Node.js (package engine: `>=22`)
- Main API: `createMockServer(options)`
- Docs:
  - Getting started: <https://scalar.com/tools/mock-server/getting-started>
  - Custom request handlers (`x-handler`): <https://scalar.com/tools/mock-server/custom-request-handler>
  - Data seeding (`x-seed`): <https://scalar.com/tools/mock-server/data-seeding>
  - Docker: <https://scalar.com/tools/mock-server/docker>
  - AsyncAPI: <https://scalar.com/tools/mock-server/asyncapi>

## Quick Start

Fastest way to run a mock server from a local OpenAPI or AsyncAPI description:

```bash
npx @scalar/cli document mock openapi.json --watch
```

Programmatic setup:

```ts
import { serve } from '@hono/node-server'
import { createMockServer } from '@scalar/mock-server'

const app = await createMockServer({
  document: './openapi.yaml',
  onRequest({ context, operation }) {
    console.log(context.req.method, context.req.path, operation.operationId)
  },
})

serve({ fetch: app.fetch, port: 3000 })
```

## `createMockServer()` Options

At least one of the following is required:

- `document`: OpenAPI or AsyncAPI description document as URL, file path, inline JSON/YAML, or object
- `specification`: deprecated alias for `document`

Optional:

- `onRequest({ context, operation })`: callback before each request is processed
- `onResponse({ context, operation, response })`: callback after the mock produced its response; return a `Response` to replace it, or nothing to keep it (`operation` is `undefined` for routes that are not operations)
- `validateRequest`: set to `false` to always return a mock response instead of rejecting contract violations with `422` (default: `true`)
- `logger`: pass `false` to silence the authentication instructions printed on startup, or a `(line) => void` sink to redirect them (default: logs to the console)

`onRequest`, `onResponse`, and `validateRequest` only apply to OpenAPI documents. For AsyncAPI options, see [AsyncAPI Documents](#asyncapi-documents).

## Built-in Behavior

When the server starts with an OpenAPI document, it:

1. Processes and loads the OpenAPI description document.
2. Seeds schema data from `x-seed` extensions (idempotent: only when collection is empty).
3. Registers authentication routes for declared security schemes.
4. Registers operation routes for each path + method.
5. Exposes the source document at:
   - `/openapi.json`
   - `/openapi.yaml`

## Custom Request Logic with `x-handler`

Use `x-handler` in an operation for dynamic behavior instead of static examples.

Helpers available in `x-handler`:

- `store` for in-memory persistence (`list`, `get`, `create`, `update`, `delete`, `clear`)
- `faker` for generated test data
- `req` for request data (`body`, `params`, `query`, `headers`)
- `res` for response examples by status code (`res['200']`, `res['404']`, ...)

Status behavior:

- `store.get()` / `store.update()` => `200` when found, `404` when not found
- `store.create()` => `201`
- `store.delete()` => `204` when deleted, `404` when not found
- `store.list()` => `200`
- Returning `null`/`undefined` triggers `404` (uses `responses.404` example/schema when provided)

## Seed Data with `x-seed`

Use `x-seed` on `components.schemas.<SchemaName>` to seed initial data at startup.

Helpers available in `x-seed`:

- `seed.count(n, factory)`
- `seed(array)`
- `seed(factory)` (single item shortcut)
- `faker`, `store`, and `schema`

Key rule: the schema key name is used as the collection name.

## AsyncAPI Documents

`createMockServer()` detects AsyncAPI from the top-level `asyncapi` field and serves each channel as a mock endpoint. Messages come from the message `examples`, or are generated from the `payload` schema. `x-handler` and `x-seed` do not apply.

Use AsyncAPI 3.x. Unlike API Reference, the mock server does not upgrade older documents, and a 2.x document fails at startup. Upgrade it first:

```bash
npx @scalar/cli document upgrade asyncapi.yaml --output asyncapi.v3.yaml
```

WebSocket channels need a runtime adapter and a `WebSocketServer` (requires `ws` and `@hono/node-server` v2 or later):

```ts
import { serve, upgradeWebSocket } from '@hono/node-server'
import { createMockServer } from '@scalar/mock-server'
import { WebSocketServer } from 'ws'

const app = await createMockServer({
  document: './asyncapi.yaml',
  upgradeWebSocket,
  onMessage: ({ channel, direction, payload }) => console.log(direction, channel, payload),
})

serve({
  fetch: app.fetch,
  port: 3000,
  websocket: { server: new WebSocketServer({ noServer: true }) },
})
```

SSE channels work with plain `serve({ fetch: app.fetch })`.

Transports, selected by the protocol of the channel's servers:

- WebSocket (`ws`, `wss`): each `receive` operation pushes one message when a client connects. A `send` operation answers every inbound frame with a generated message.
- SSE (`sse`, or `http`/`https` with a `receive` operation): `GET` on the channel route emits one message per `receive` operation, then closes the stream.
- Kafka, MQTT, AMQP, and other protocols are not served. Add them with a custom `MockTransport` in `transports`.

Direction: in AsyncAPI 3, `action` describes the application the document is about: `send` means that application sends, `receive` means it receives (the `scalar-api-reference` skill uses the same rule). The mock server reads it the other way round, as if the document described the client: it pushes and streams `receive` operations and answers with `send` messages. For a document that describes a server, the usual case, the mock therefore runs the server's directions backwards:

- On WebSocket, it pushes on connect the messages the server expects to receive from clients.
- A server-to-client stream, correctly declared as `send` on an `sse` server, gives an empty stream, and a `404` on an `http` server.

Do not change the application's own document to fit the mock. To mock a server, run the mock on a separate copy of the document with `send` and `receive` swapped, keep that copy out of the application, and tell the user why it exists.

Routes:

- Channel addresses, prefixed with the server's `pathname`; `rooms/{roomId}` becomes `/rooms/:roomId`
- Description document: `/asyncapi.json`, `/asyncapi.yaml` (not `/openapi.json`)

Test a channel:

```bash
npx wscat -c ws://localhost:3000/messages   # WebSocket
curl -N http://localhost:3000/messages      # SSE
```

Server and operation `security` is enforced for HTTP, OAuth2, OpenID Connect, `httpApiKey`, and `X509` schemes. Broker schemes such as `userPassword` and SCRAM cannot be satisfied over WebSocket or SSE. See the [AsyncAPI guide](https://scalar.com/tools/mock-server/asyncapi) for details, custom transports, and other runtimes.

## Docker Usage

Run the Docker image:

```bash
docker run -p 3000:3000 scalarapi/mock-server --url https://api.example.com/openapi.yaml
```

Document source priority (high to low):

1. `--url <URL>`
2. `OPENAPI_DOCUMENT`
3. `OPENAPI_DOCUMENT_URL`
4. `/docs` volume-mounted files

Request validation is on by default (`422` for contract violations). Turn it off with `--no-validate-request` or `-e VALIDATE_REQUEST=false`; the flag wins over the variable.

AsyncAPI documents work without extra flags. WebSocket and SSE channels share the same port. The variable names stay `OPENAPI_DOCUMENT` and `OPENAPI_DOCUMENT_URL`.

Useful routes:

- Mock endpoints: from your OpenAPI paths or AsyncAPI channel addresses
- API reference UI: `/scalar`
- Description document: `/openapi.json`, `/openapi.yaml` for OpenAPI; `/asyncapi.json`, `/asyncapi.yaml` for AsyncAPI

## Troubleshooting Checklist

- Confirm the description document is valid and reachable.
- Confirm at least one document source is configured (`document`, `--url`, env var, or mounted file).
- If seeded data is missing, check `x-seed` exists on schema keys and the collection was empty on startup.
- If auth-protected routes return unauthorized responses, verify matching `securitySchemes` and request credentials.
- If custom logic fails, inspect `x-handler` runtime errors (mock server returns `500` with handler error details).
- For an unhandled `500` (one whose `error` is `Internal Server Error`), read its `operation` object — it names the method and OpenAPI path that failed, plus the `operationId` when the document declares one.
- If startup fails with an `upgradeWebSocket` error, pass the adapter for your runtime.
- If a channel returns `404`, look for a `no transport for channel` warning and check the server protocol, the server `pathname`, and that HTTP channels have a `receive` operation.
- If a WebSocket closes with code `1008`, the client is not authorized to send; check the operation's `security`.
