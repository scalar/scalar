# MCP server generator: hosted MCP servers from OpenAPI

Scalar turns your OpenAPI document into a hosted MCP server that AI agents can call in minutes, with no server code to write, deploy, or keep running, and it fits an API of any size into a small fixed set of tools so the agent's context window stays free for the task.

Scalar spins up MCP Servers ([Model Context Protocol](https://modelcontextprotocol.io/)) from your OpenAPI documents and runs them for you at `mcp.scalar.com` or at your own subdomain, such as `mcp.example.com`. You choose which endpoints to expose (and which not), configure how each one behaves, and connect it to your LLM or AI Agent (Claude, Cursor, etc.).

<div class="flex gap-2">
  <a class="t-editor__button button__primary" href="https://dashboard.scalar.com/register">Start free</a>
  <a class="t-editor__button button__secondary" href="https://scalar.cal.com/forms/142d1e65-97d2-4d03-94c3-96f98ddef95a" target="_blank">Book a demo</a>
</div>

## Small context, any size of API

The usual way to turn an API into MCP tools is one tool per operation. That works for a small API, but every tool's name, description, and input schema is sent to the model before it does anything, so a large API spends much of the context window on tool definitions the agent never calls. Pasting a whole OpenAPI document into the prompt has the same problem.

Scalar gives you two tool modes, so the tool surface matches the size of the API:

- **Individual mode** (the default) makes each operation its own tool, with its own name, description, and [MCP annotations](tools.md#mcp-annotations). Use it for small, focused APIs.
- **Dynamic mode** exposes two tools, `search` and `execute`, however many operations the API has. The agent searches the operations you exposed, and the server fetches the details of the one it needs just in time. The tool definitions stay the same size whether your API has ten operations or a thousand.

In Dynamic mode you decide per endpoint whether the agent can **search** for it and whether it can **execute** real, authenticated requests. See [tool modes](tools.md#tool-modes).

## Run it like a production service

An MCP server that agents depend on is a production service. Scalar runs it for you:

- **Your own domain.** Serve the server from a subdomain you control, such as `mcp.example.com`, with a single CNAME record. OAuth sign-in works on the custom address too. See [custom domains](custom-domains.md).
- **OAuth built in.** People outside your team sign in through OAuth, gated by email or domain with access groups. Team members connect with a Personal Access Token. [How MCP OAuth works](/blog/posts/2026-03-25-scalar-mcp-oauth).
- **Your credentials stay on the server.** Store a shared upstream credential, choose credentials per access group, or let callers bring their own. Agents never receive the keys you store.
- **Rate limits at the edge.** MCP endpoints are rate limited per client IP. See [Rate limiting and abuse protection](#rate-limiting-and-abuse-protection).
- **Usage you can see.** Scalar shows calls, errors, and latency per tool, so you know which tools agents actually use and which ones fail.

## Why a hosted MCP server

Most "MCP server generators" hand you a code project. You then own a runtime, secrets, deploys, and a new service to patch every time your API changes. Scalar takes a different route: the MCP server is generated from your OpenAPI document and hosted by Scalar, so there is nothing to deploy. Tools map directly to the operations in your OpenAPI document, so the API description stays the source of truth, and a change to the document updates the tools.

Scalar is built by the team behind Scalar's open-source API tooling. The MIT-licensed [Scalar API Reference](/products/api-references) has about 16,600 GitHub stars and is documented on Microsoft Learn for ASP.NET Core. To compare Scalar with other places to run an MCP server, see [best hosted MCP server platforms (2026)](/library/best-hosted-mcp-platforms-2026) and [how to host an MCP server](/learn/mcp/host-mcp-server).

## From OpenAPI to agent in one place

The OpenAPI document behind your MCP server can also power [API documentation](/products/docs), [SDKs](/products/sdk-generator), and the [API client](/products/api-client). If your document is generated from code, start with the framework guides for [.NET](/docs-for/dotnet), [FastAPI](/docs-for/fastapi), or [NestJS](/docs-for/nestjs). If MCP is new to you, the [learn hub](/learn) explains [remote MCP servers](/learn/mcp/remote-mcp-servers) and [MCP OAuth](/learn/mcp/mcp-oauth). Scalar customers such as Warp, Clerk, and PAR already publish their APIs with Scalar; see [customers](/customers).

Hosted MCP servers are included on the Pro, Business, and Enterprise plans. See [pricing](/pricing), [start free](https://dashboard.scalar.com/register), or [book a demo](https://scalar.cal.com/forms/142d1e65-97d2-4d03-94c3-96f98ddef95a).

## Docs MCP and API MCP servers

The **Docs MCP** at `https://your-docs-domain/mcp` lets clients search and read your published documentation. A docs project's generated server follows the project's privacy: public docs allow anonymous access; private docs require admitted sign-in. These generated servers do not appear in MCP Studio's overview. Manage the docs connection from the docs project's settings.

Servers you create in **MCP Studio** expose tools for selected APIs. Copy the server's address from the dashboard, for example `https://mcp.scalar.com/@acme/payments`. Select an environment such as staging with `?env=staging`, or use a [custom domain](custom-domains.md). Older `/mcp/<installation-id>` addresses remain supported; use the dashboard's connection URL for new setups.

## Create an MCP Server

1. Open **MCP** in the [Scalar Dashboard](https://dashboard.scalar.com) and create a server for your API.
2. Select the API and environment you want to configure.
3. Open **Configure → Tools** with the production environment selected to choose the operations to expose. Other environments use production's tools.
4. Open **Configure → Authorization** to decide how callers sign in and which credentials the server sends upstream.
5. Save your configuration, then copy the environment's connection URL from the dashboard.

See [MCP configuration](configuration.md) for variables, stored secrets, and limits.

## Connect to your MCP Server

For an OAuth Gated server, an OAuth-capable client starts sign-in when it connects. Team members can also use a Personal Access Token from [Account → API Keys](https://dashboard.scalar.com/account). Use the connection instructions shown by the dashboard for your environment's authorization mode.

### Claude Code

Add an OAuth connection without a static header:

```bash
claude mcp add --transport http payments https://mcp.scalar.com/@acme/payments
```

Replace the example URL with your server's URL and complete authentication in the client when prompted. For team-member access with a Personal Access Token:

```bash
claude mcp add --transport http payments https://mcp.scalar.com/@acme/payments \
  --header "Authorization: Bearer YOUR_PERSONAL_ACCESS_TOKEN"
```

A team-member token cannot call tools that require [per-access-group credentials](authentication/customer-access.md#sharing-one-server-with-many-customers), because it has no access group.

## Tools

Open the API in your MCP server with the production environment selected, then use **Configure → Tools** to choose which operations become tools and how clients reach them. Other environments use production's tools.

| Mode | Description |
| --- | --- |
| Individual | Each operation is its own tool, with its own name, description, and [MCP annotations](tools.md#mcp-annotations). This is the default. |
| Dynamic | Two tools search the exposed operations and execute a request, which scales to large APIs. Turn Search and Execute on per operation in the API's **Settings → MCP tools**. |

You can also set tool names, descriptions, and annotations with `x-scalar-expose` in your API document. See [MCP Tools](tools.md).

## Large responses and files

If your API description declares a file response, the MCP server returns a download link for any HTTP method. The API request first runs when someone opens the link.

For oversized responses and files discovered after the operation runs, `GET` operations get a download link by default. Other methods need [`x-scalar-download: true`](openapi-extensions.md#x-scalar-download). Without the flag, the MCP server truncates oversized responses with a note and omits the link for files discovered after execution.

Each link is valid for 30 minutes. Opening it sends a fresh API request each time.

## API Authentication

Configure authorization separately from tool exposure. Callers can bring API credentials, use a shared stored credential, or sign in through Scalar and use a credential selected for their access group. See [Authentication](authentication/index.md) for the available recipes.

## Billing

Successful API MCP tool calls consume the server owner's Agent credits. One credit covers 200 successful tool calls. Plans include 50 credits a month on Free, 500 on Pro, and 2,000 on Business, and Enterprise allowances are custom. Included credits reset each monthly usage period and do not roll over. On paid plans, usage above the allowance is billed at $0.057 per credit.

For example, 100,000 successful tool calls in a month use 500 credits, which is the whole Pro allowance. Documentation search and read tools do not incur MCP tool-call charges. The in-docs Ask AI widget consumes chat-message credits. See [Agent pricing](pricing.md) for conversions, included allowances, and monthly overage billing.

## Rate Limiting and Abuse Protection

Scalar applies edge rate limits to MCP endpoints, including docs sites' `/mcp` routes. The standard edge budget is **150 requests per minute per client IP**, shared across hosts covered by the shared rule. Selected hosts have their own budgets, so this is not a separate 150-request allowance for every server. Edge counters also depend on the data centre handling the request.

A limit violation returns `429` and temporarily blocks requests for 60 seconds. Reduce concurrency and use delayed retries instead of retrying immediately. Limits are not a per-project dashboard setting; contact support if your traffic needs different handling. Other service limits may also apply.

## Frequently asked questions

<scalar-detail title="Do I need to deploy or host the MCP server myself?">

No. Scalar hosts the server at `mcp.scalar.com`. You configure it in the dashboard from your OpenAPI document, and there is no generated code to run on your own infrastructure.

</scalar-detail>

<scalar-detail title="Where should I host an MCP server for my API?">

If your API already has an OpenAPI document, use a managed host that builds the server from it, so there is no code to deploy. Scalar does this at `mcp.scalar.com` or at your own subdomain. If the server must run inside your own network, or contains logic that is not an API call, deploy it yourself on a platform such as Cloudflare Workers or Google Cloud Run. [How to host an MCP server](/learn/mcp/host-mcp-server) compares the options.

</scalar-detail>

<scalar-detail title="Will a large API fill the agent's context window?">

No, not in Dynamic mode. The server exposes two tools, `search` and `execute`, however many operations your API has, and fetches the details of an operation only when the agent needs it. For small APIs, Individual mode gives each operation its own tool. See [Small context, any size of API](#small-context-any-size-of-api).

</scalar-detail>

<scalar-detail title="Can I use my own domain for the MCP server?">

Yes. Point a subdomain you own, such as `mcp.example.com`, at Scalar with a CNAME record. The custom address serves the same tools and authorization settings, and OAuth sign-in works on it. See [custom domains](custom-domains.md).

</scalar-detail>

<scalar-detail title="Can I generate an MCP server from an OpenAPI document?">

Yes, that is exactly how it works. Import or select an API in the Scalar Dashboard, choose the operations to expose, configure authorization, and connect a client. See [Create an MCP Server](#create-an-mcp-server) above.

</scalar-detail>

<scalar-detail title="Does the MCP server support OAuth?">

Yes. People outside your team can sign in through OAuth once you grant them access with an access group, and team members can use a Personal Access Token or OAuth. See [Authentication](./authentication/index.md). If your API has its own OAuth authorization server, [OAuth passthrough](./authentication/oauth-passthrough.md) lets clients sign in there instead and forwards the token they receive to your API.

</scalar-detail>

<scalar-detail title="Which AI clients can connect?">

Any client that supports remote MCP servers over HTTP, including Claude Code, Claude, and Cursor. The exact steps depend on the client; the Claude Code command is shown above.

</scalar-detail>

<scalar-detail title="Can agents change data through my API?">

Only if you allow it. Only the operations you turn on become tools. In Dynamic mode, Search lets the agent look an operation up and Execute lets it send real authenticated requests, and you turn each on separately. In Individual mode, every operation that is a tool can send requests. Keep write operations off, or without Execute in Dynamic mode, until you are comfortable. [MCP annotations](tools.md#mcp-annotations) also let clients ask before running a tool that changes data. In Dynamic mode, `execute` is always marked destructive.

</scalar-detail>

<scalar-detail title="What does it cost?">

Hosted MCP servers are part of the Pro, Business, and Enterprise plans. Usage draws on the Agent Scalar credits in your plan, where one credit covers 200 MCP tool calls or 2 Docs chat messages. See [Billing](#billing) above and [pricing](/pricing).

</scalar-detail>

## Related

- **Learn:** [How to host an MCP server](/learn/mcp/host-mcp-server) · [Remote MCP servers](/learn/mcp/remote-mcp-servers) · [MCP OAuth](/learn/mcp/mcp-oauth) · [Best hosted MCP server platforms (2026)](/library/best-hosted-mcp-platforms-2026)
- **Docs:** [MCP authentication](/products/agent/authentication) · [MCP tools](/products/agent/tools) · [MCP OpenAPI extensions](/products/agent/openapi-extensions)
- **Product:** [SDK generator](/products/sdk-generator) — give developers a typed client for the same API your agents call
