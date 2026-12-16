# Getting Started

Send your first request with API Client in minutes. [Download the app](./download.md) for macOS, Windows, or Linux, or jump straight into the [browser version](https://client.scalar.com).

## Send your first request

<scalar-steps>
  <scalar-step id="step-1" title="Open API Client">

Install the desktop app or open the browser version if you want to try it instantly.

  </scalar-step>

  <scalar-step id="step-2" title="Send your first request">

Enter a URL, choose an HTTP method, and send the request to inspect the response right away.

  </scalar-step>

  <scalar-step id="step-3" title="Import your OpenAPI document">

Drag and drop an OpenAPI file or import from a URL to generate a complete collection with requests, authentication, and documentation.

  </scalar-step>

  <scalar-step id="step-4" title="Keep everything in sync">

When your OpenAPI document changes on disk, API Client can watch for updates and keep requests and collections aligned.

  </scalar-step>

  <scalar-step id="step-5" title="Add response tests">

Use [post-response scripts](./testing.md) to validate responses and automate checks while you explore your API.

  </scalar-step>
</scalar-steps>

## Import and sync OpenAPI

Bring an OpenAPI document into API Client to generate requests, authentication, and collection structure from the API your team already maintains.

Use [Import](./import.md) to bring in local files or URLs, then use [environments](./environments.md) and [dynamic variables](./dynamic-variables.md) to move between local, staging, and production without duplicating requests.

## Switch request body types

When an OpenAPI description defines a JSON request body with a discriminator and referenced `oneOf` or `anyOf` alternatives, click the discriminator property or its value in the raw JSON editor. Search by schema name or discriminator value.

Use **Body type** in the toolbar for the whole body or the picker labeled with the nested field’s path above the Raw editor. If several nested fields have pickers, open **Body types** to find the field. Press Tab to move focus from the Raw editor to the next control. The client generates an example for the selected type and preserves the rest of the body when you switch a nested object or array item. Confirm before replacing edited values, or use **Undo** to restore the previous body.

## Test and automate responses

API Client supports request scripts and response tests, so you can automate setup, assertions, and debugging as you work through an API.

Start with [Scripts](./scripts.md) for pre-request and post-response workflows, then use [Testing](./testing.md) to validate status codes, headers, and response bodies.

## Next steps

- Configure [authentication](./authentication.md) for your APIs
- Speed up your workflow with [keyboard shortcuts](./keyboard-shortcuts.md)
- Generate code snippets with [code generation](./code-generation.md)
