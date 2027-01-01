# Best hosted MCP server platforms (2026)

*Last updated: December 2026*

The platforms that host MCP servers so you do not run your own infrastructure fall into three groups: services that turn an OpenAPI document into a hosted server with no code (Scalar, Speakeasy, Bump.sh, Zuplo), managed MCP platforms that run your server code or their own integrations (Cloudflare Workers, Vercel, AWS Bedrock AgentCore Runtime, Prefect's FastMCP Gateway, Arcade, Composio), and general compute where you deploy a container (Google Cloud Run, Render, Railway, Fly.io), plus gateways that put an existing MCP server or API behind auth (AgentCore Gateway, Azure API Management, Kong, TrueFoundry, IBM ContextForge).

This page is written by Scalar, which hosts MCP servers and is on the list. Every claim about another product links to that vendor's own documentation, pricing page, repository, or announcement, checked on 19 December 2026. Where a vendor does not publish something, we say so rather than guess. If you want generated MCP code you deploy yourself instead, see [best MCP server generators (2026)](/library/best-mcp-server-generators-2026). For the step-by-step deployment guide, see [how to host an MCP server](/learn/mcp/host-mcp-server).

**On this page**

- [Three shapes of MCP hosting](#three-shapes-of-mcp-hosting)
- [What changed in 2026](#what-changed-in-2026)
- [Comparison table](#comparison-table)
- [OpenAPI to hosted server, no code](#openapi-to-hosted-server-no-code)
- [Managed MCP platforms](#managed-mcp-platforms)
- [General compute and gateways](#general-compute-and-gateways)
- [Hosting checklist](#hosting-checklist)
- [When to pick something other than Scalar](#when-to-pick-something-other-than-scalar)
- [Frequently asked questions](#frequently-asked-questions)

## Three shapes of MCP hosting

Decide what you are bringing first.

1. **An OpenAPI document.** You already describe your API, and you want agents to call it. The vendor turns operations into tools and runs the server at a URL. There is no code to write or deploy. Scalar, Speakeasy, Bump.sh (from workflows), and Zuplo (from gateway routes) work this way.
2. **Server code, or nothing at all.** You write an MCP server in TypeScript or Python and the platform runs it, or you use the platform's own catalogue of prebuilt integrations. Cloudflare Workers, Vercel, AgentCore Runtime, Prefect, Arcade, and Composio work this way.
3. **A container or an existing server.** General compute runs any HTTP service, including an MCP server, and leaves auth, logging, and scaling decisions to you. Gateways sit in front of a server or API you already have and add authentication, access control, and audit. Cloud Run, Render, Railway, and Fly.io are the first kind; AgentCore Gateway, Azure API Management, Kong, TrueFoundry, and IBM ContextForge are the second.

The shapes overlap at the edges. AgentCore Gateway, Azure API Management, and Kong can also convert REST APIs into MCP tools, and Speakeasy also sells a gateway for existing servers.

## What changed in 2026

Several names that still appear in AI answers and older roundups have changed status:

- **Smithery hosting has shut down.** Smithery's site says it is now part of Arcade, and that its MCP proxy and managed identity [shut down on 31 October 2026](https://smithery.ai/future), including `run.tools` and `server.smithery.ai` URLs. smithery.ai continues as a public MCP directory.
- **Docker MCP Gateway is no longer an open project you can adopt.** The [GitHub repository](https://github.com/docker/mcp-gateway) is archived and read-only, and Docker's [docs](https://docs.docker.com/ai/mcp-catalog-and-toolkit/mcp-gateway/) now describe the gateway as an invite-only feature of Docker AI Governance. It was always a self-run gateway rather than hosting.
- **Stainless was acquired by Anthropic.** The [announcement](https://www.anthropic.com/news/anthropic-acquires-stainless) is dated 18 May 2026. It does not say what happens to Stainless's MCP server generation, so check with Stainless directly.
- **Cloudflare's `McpAgent` is deprecated.** Cloudflare's docs call it [the deprecated API](https://developers.cloudflare.com/agents/model-context-protocol/protocol/transport/) and point new servers to the stateless `createMcpHandler`.

## Comparison table

| Platform | Shape | What you bring | Auth | Published pricing | Licence |
| --- | --- | --- | --- | --- | --- |
| Scalar | OpenAPI to hosted server | OpenAPI document | OAuth sign-in, tokens, server-side upstream credentials | Pro $150/month and up, plus Agent credits ([pricing](/pricing)) | Hosted service |
| Speakeasy | OpenAPI to hosted server, plus gateway | OpenAPI document or TypeScript functions | OAuth with your IdP or Speakeasy | Pay as you go, no platform fee ([pricing](https://www.speakeasy.com/pricing)) | Proprietary |
| Bump.sh | Workflows to hosted server | Arazzo or Flower workflows | Stored or runtime secrets | From $50/month ([pricing](https://bump.sh/pricing)) | Hosted service |
| Zuplo | Gateway routes to MCP | OpenAPI routes on Zuplo | Zuplo auth policies | Free; Builder $25/month ([pricing](https://zuplo.com/pricing)) | Proprietary |
| Cloudflare Workers | Managed platform | TypeScript code | Workers OAuth Provider, CIMD | Free; Paid from $5/month ([pricing](https://developers.cloudflare.com/workers/platform/pricing/)) | Hosted service |
| Vercel | Managed platform | TypeScript or Python code | You bring the authorization server | Hobby $0; Pro $20/month ([pricing](https://vercel.com/pricing)) | `mcp-handler` Apache-2.0 |
| AgentCore Runtime | Managed platform | Container or code | Custom JWT authorizer | Per vCPU-hour and GB-hour ([pricing](https://aws.amazon.com/bedrock/agentcore/pricing/)) | Proprietary |
| Prefect FastMCP Gateway | Managed platform | Python FastMCP code | OAuth 2.1 | Personal free; Developer $35/developer/month ([pricing](https://www.prefect.io/pricing?product=horizon)) | FastMCP Apache-2.0; gateway proprietary |
| Arcade | Managed platform and toolkits | Code or nothing | Managed OAuth and user tokens | Free; Team $25/month + $0.01 per call ([pricing](https://www.arcade.dev/pricing)) | Hosted service |
| Composio | Managed toolkits | Nothing (its toolkits) | Managed per-toolkit auth, API key | Free 10,000 calls/month ([pricing](https://composio.dev/pricing)) | Hosted service |
| Google Cloud Run | General compute | Container or source | IAM, OIDC, IAP | Not on the MCP guide | Hosted service |
| Render | General compute | Code from a template | Bearer token in template | Not checked | Hosted service |
| Railway | General compute | Code | Not checked | Not checked | Hosted service |
| Fly.io | General compute | stdio server or image | Not on overview | $1 starting credit ([docs](https://docs.fly.io/model-context-protocol)) | Hosted service |
| AgentCore Gateway | Gateway | OpenAPI, Lambda, or MCP server | Inbound OAuth, outbound credential injection | $0.005 per 1,000 invocations ([pricing](https://aws.amazon.com/bedrock/agentcore/pricing/)) | Proprietary |
| Azure API Management | Gateway | REST API or MCP server | Policies, Entra ID | Not checked | Hosted service |
| Kong | Gateway | Gateway API or MCP server | AI MCP OAuth2 plugin | Not published | AI Gateway Enterprise |
| TrueFoundry | Gateway | MCP servers hosted elsewhere | OAuth 2.0 via Okta or Azure AD | Developer $0; Pro $25/user/month ([pricing](https://www.truefoundry.com/pricing)) | Hosted or self-deployed |
| IBM ContextForge | Gateway (self-run) | MCP servers or REST APIs | User-scoped OAuth tokens, JWT | Free | [Apache-2.0](https://github.com/IBM/mcp-context-forge) |

## OpenAPI to hosted server, no code

### 1. Scalar

**What it is.** Hosted MCP servers generated from the OpenAPI documents you already manage in Scalar. The design problem we focused on is the context window. A server with one tool per operation works well for a small API, but a 300-operation API turns into 300 tool definitions the model has to read before it does anything. In **Dynamic** mode, Scalar exposes two tools, `search` and `execute`, no matter how large the API is: the model searches the operations you exposed, then sends a request through `execute`. You decide per operation whether it can be found (**Search**) and whether it can send an authenticated request (**Execute**). For small APIs, **Individual** mode, the default, gives one tool per operation with its own name, description, and MCP annotations. See [MCP tools](/products/agent/tools).

The server runs at `mcp.scalar.com` or at a subdomain you own, such as `mcp.example.com`, through a CNAME ([custom domains](/products/agent/custom-domains)). People outside your team sign in with OAuth, gated by email or domain through access groups; team members use a Personal Access Token. Upstream credentials stay on the server side: a stored shared credential, per-access-group credentials, caller-supplied passthrough, or OAuth passthrough to your own authorization server ([authentication](/products/agent/authentication)). Scalar applies edge rate limits of 150 requests per minute per client IP, shared across hosts covered by the shared rule. The dashboard shows calls, errors, and latency per tool.

**Pricing.** Hosted MCP servers are on Pro ($150 per month, or $125 per month billed yearly) and above. Tool calls draw on Agent credits: 500 a month on Pro and 2,000 on Business, where one credit covers 200 successful MCP tool calls. Credits reset monthly, and overage on paid plans is $0.057 per credit ([pricing](/pricing)).

**Best for.** API companies that want agents to call their API through a curated, authenticated server, with the same OpenAPI document also driving docs, SDKs, and the API client.

**Watch out for.** Scalar is hosted only; the server cannot run inside your VPC. It needs an OpenAPI document, so it is not a place to run custom tool logic. Tool calls draw on credits, so model your expected agent traffic.

### 2. Speakeasy

Scalar and Speakeasy work together; Speakeasy's API reference is rendered by Scalar. We are not neutral about them.

**What it is.** Speakeasy's [hosted MCP server](https://www.speakeasy.com/product/hosted-mcp-server) generates, hosts, and secures a server from an OpenAPI document and TypeScript functions, regenerated on each CI push, with custom domains and per-call logs you can stream to Datadog or OpenTelemetry. A separate [MCP gateway](https://www.speakeasy.com/product/mcp-gateway) governs employee access to MCP servers, with OAuth 2.1 and Client ID Metadata Documents.

**Pricing.** [Pay as you go](https://www.speakeasy.com/pricing) has no platform fee and charges $0.35 per million tokens of agent session storage, $0.99 per million tokens scanned for risk, and $20 per GiB of gateway egress, with a free trial. Enterprise is priced on tokens under management.

**Best for.** Enterprises that want hosted servers and governance over many MCP servers in one product. Speakeasy is stronger than Scalar on gateway features for internal MCP use.

**Watch out for.** Pricing is metered on tokens rather than tool calls; estimate it before committing.

### 3. Bump.sh

[Hosted MCP servers](https://docs.bump.sh/help/mcp-servers/) built from workflow documents in Arazzo or Bump.sh's Flower format, with logs of every tool call and debug traces. Basic is $50 per month with 5 MCP tools; Pro is $120 per month with 50 tools and private servers ([pricing](https://bump.sh/pricing)). There is no free tier. Pick it when you want multi-step workflows as tools rather than one tool per operation.

### 4. Zuplo

Zuplo's [MCP Server Handler](https://zuplo.com/docs/handlers/mcp-server) runs a stateless MCP server on the gateway that turns your Zuplo routes into tools, secured with Zuplo's auth policies, with protocol version 2026-07-28 available from compatibility date 6 November 2026. The [Free plan](https://zuplo.com/pricing) includes 1 MCP server and 1,000 tool invocations a month; Builder is $25 per month with 10,000 invocations, and custom domains are a $25 add-on. A good fit if your API already runs on Zuplo.

## Managed MCP platforms

### 5. Cloudflare Workers

**What it is.** Remote MCP servers on Workers through the [Agents SDK](https://developers.cloudflare.com/agents/model-context-protocol/guides/remote-mcp-server/). `createMcpHandler` is stateless and serves Streamable HTTP only. The [Workers OAuth Provider](https://developers.cloudflare.com/agents/model-context-protocol/protocol/authorization/) can act as authorization and resource server, supports Client ID Metadata Documents, keeps Dynamic Client Registration optional for older clients, and stores upstream tokens encrypted so they are passed to your server per request. It integrates with Stytch, Auth0, WorkOS, Descope, and Cloudflare Access.

**Pricing.** Workers Free allows 100,000 requests a day. Workers Paid starts at $5 per month with 10 million requests included, then $0.30 per million, and no egress charges ([pricing](https://developers.cloudflare.com/workers/platform/pricing/)).

**Best for.** TypeScript teams who want the most complete OAuth toolkit for a server they write themselves.

**Watch out for.** You write and maintain the server. If you followed an older tutorial, migrate off `McpAgent`.

### 6. Vercel

[`mcp-handler`](https://github.com/vercel/mcp-handler) deploys MCP servers as Vercel Functions from Next.js, Nuxt, SvelteKit, Hono, Astro, and others, with FastMCP for Python. Version 2.x serves 2026-07-28, removed SSE, and no longer needs Redis. `withMcpAuth` verifies bearer tokens, but you bring the authorization server ([docs](https://vercel.com/docs/mcp/build)). MCP Observability shows sampled tool calls. Hobby is $0; Pro is $20 per month including $20 of usage ([pricing](https://vercel.com/pricing)). Best for teams already deploying on Vercel.

### 7. AWS Bedrock AgentCore Runtime

[AgentCore Runtime](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-mcp.html) runs your MCP server, from a container or direct code deploy, in microVMs over Streamable HTTP, with a custom JWT authorizer for inbound auth. Pricing is per second: $0.1276 per vCPU-hour plus $0.0169 per GB-hour on Arm ([pricing](https://aws.amazon.com/bedrock/agentcore/pricing/)). Best for teams already on AWS who want IAM, billing, and observability in one account.

### 8. Prefect FastMCP Gateway

Prefect's [FastMCP Gateway](https://www.prefect.io/fastmcp) (sign-up URLs say Horizon) takes a FastMCP server from GitHub and gives you a governed URL in about 60 seconds, with autoscaling, preview deployments, tool-level access control, and one audit record per tool call. Personal is free for 1 developer; Developer is $35 per developer per month plus usage, with usage rates not listed; custom domains are Enterprise only ([pricing](https://www.prefect.io/pricing?product=horizon)). The natural host for Python teams who build with FastMCP.

### 9. Arcade

[Arcade](https://docs.arcade.dev/en/home) offers prebuilt toolkits, registration of remote MCP servers, and [Arcade Deploy](https://docs.arcade.dev/operate/deploy) to run your own server on Arcade Cloud or a self-hosted cluster. It handles user OAuth and tokens with per-action authorization. Free includes 2,000 tool calls a month; Team is $25 per month plus $0.01 per tool call; Enterprise adds VPC or air-gapped deployment ([pricing](https://www.arcade.dev/pricing)). Strongest when agents act on behalf of individual users in third-party apps.

### 10. Composio

[Composio](https://docs.composio.dev/docs/mcp-quickstart) hosts per-user MCP URLs for its own toolkits, with managed authentication per toolkit, though its docs recommend sessions over MCP for most uses. Free covers 10,000 tool calls a month with a hard stop; Standard at $18 per seat is listed as coming soon ([pricing](https://composio.dev/pricing)). [Pipedream](https://pipedream.com/docs/connect/mcp) is similar, with hosted servers for over 3,000 apps and a Startup plan from $99 per month billed annually ([pricing](https://pipedream.com/pricing)). Pick either when you need SaaS integrations, not your own API.

## General compute and gateways

### 11. Google Cloud Run

Google's [guide](https://docs.cloud.google.com/run/docs/host-mcp-servers) deploys an MCP server from a container or source over Streamable HTTP, secured with Cloud Run Invoker IAM, OIDC ID tokens, or Identity-Aware Proxy. OAuth for MCP clients is not covered there, so plan your own authorization server. Pricing is standard Cloud Run. If your API runs on Apigee, [Apigee MCP](https://docs.cloud.google.com/apigee/docs/api-platform/apigee-mcp/apigee-mcp-overview) exposes existing APIs as tools with OAuth 2.1 and per-tool analytics instead.

### 12. Render, Railway, and Fly.io

- **Render** publishes [MCP server templates](https://render.com/templates/mcp-server-python) in Python and TypeScript that serve Streamable HTTP with an auto-generated bearer token, without OAuth. Pricing is standard Render plans.
- **Railway** publishes a [guide to deploying a remote MCP server](https://railway.com/guides/deploy-remote-mcp-server). We did not check its auth or pricing for this page.
- **Fly.io**'s [`fly mcp launch`](https://docs.fly.io/model-context-protocol) deploys a stdio server to a Fly Machine and configures your client; its examples use a single non-HA Machine.

All three give you a URL quickly; auth, logging, and tool curation are yours.

### 13. AWS AgentCore Gateway

[AgentCore Gateway](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/gateway.html) converts OpenAPI, Smithy, and Lambda targets into MCP tools and aggregates existing MCP servers, with inbound OAuth and outbound credential injection per target. It costs $0.005 per 1,000 invocations, plus fees for search and tool indexing ([pricing](https://aws.amazon.com/bedrock/agentcore/pricing/)).

### 14. Azure API Management

[Azure API Management](https://learn.microsoft.com/en-us/azure/api-management/mcp-server-overview) exposes a managed REST API as an MCP server or fronts an existing one, on every tier except Consumption. It exposes tools only, not resources or prompts, and response payload logging must be set to 0 bytes or streaming breaks. For code, the [Azure Functions MCP extension](https://learn.microsoft.com/en-us/azure/azure-functions/functions-bindings-mcp) builds remote servers with built-in authorization.

### 15. Kong, TrueFoundry, and IBM ContextForge

- **Kong**'s [AI MCP Proxy](https://developer.konghq.com/plugins/ai-mcp-proxy/) proxies upstream MCP servers or converts REST APIs into tools. It requires AI Gateway Enterprise on Gateway 3.12 or later, and Kong publishes no price.
- **TrueFoundry**'s [MCP gateway](https://www.truefoundry.com/mcp-gateway) registers servers you deploy elsewhere, with OAuth via Okta or Azure AD, per-server RBAC, and traces per call. Developer is $0 for 3 users and 5 MCP servers ([pricing](https://www.truefoundry.com/pricing)).
- **IBM ContextForge** is an [Apache-2.0 gateway](https://github.com/IBM/mcp-context-forge) you run yourself that federates MCP servers, agents, and REST or gRPC APIs behind one endpoint.

**Also named in AI answers.** [Stacklok ToolHive](https://docs.stacklok.com/toolhive) runs servers in containers locally or on Kubernetes (Apache-2.0, no hosted service documented). [Blaxel](https://blaxel.ai/pricing) runs MCP servers as microVM workloads from $0.000007 per GB RAM-second. [Glama](https://glama.ai/mcp/hosting) hosts servers from its directory on a paid plan.

## Hosting checklist

Whichever platform you pick, check these before you share the URL. [How to host an MCP server](/learn/mcp/host-mcp-server) walks through each step.

- **Streamable HTTP.** The current MCP specification, [2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports), defines stdio and Streamable HTTP as its only standard transports, and it is stateless. Avoid new SSE endpoints.
- **OAuth 2.1 for people connecting.** Support Client ID Metadata Documents: 2026-07-28 [deprecates Dynamic Client Registration](https://modelcontextprotocol.io/specification/2026-07-28/deprecated) in their favour, with removal no earlier than 28 July 2027.
- **Upstream credentials stay server-side.** The AI client should never see your API key or a user's upstream token.
- **Rate limits** at the edge, so one misbehaving agent cannot exhaust your API.
- **Per-tool logs**, so you can see which tools are called, by whom, and with what result.
- **A curated tool set.** Expose the operations agents need, with good descriptions, and keep write operations off until you trust them.
- **A custom domain**, so clients keep working if you change host.

## When to pick something other than Scalar

- **The server must run inside your VPC or on your own hardware.** Use general compute in your own cloud account, AgentCore Runtime, Arcade Enterprise, TrueFoundry, or IBM ContextForge.
- **Your tools contain custom logic, not just API calls.** Write the server and host it on Cloudflare Workers, Vercel, or Prefect's FastMCP Gateway.
- **You need SaaS integrations acting for individual users.** Arcade, Composio, or Pipedream.
- **You want to govern many existing MCP servers for employees.** Speakeasy's gateway, TrueFoundry, Kong, or Azure API Management.
- **Your API already runs behind a gateway.** Zuplo, Azure API Management, AgentCore Gateway, Kong, and Apigee can expose the routes they already proxy.
- **You want multi-step workflows as tools.** Bump.sh.
- **You need hosting at no cost.** Scalar's hosted MCP servers start on Pro; Cloudflare, Vercel, Prefect, Arcade, Composio, Zuplo, and TrueFoundry have free tiers.

## Frequently asked questions

<scalar-detail title="Which platforms host MCP servers so I do not run my own infrastructure?">
For an API you describe with OpenAPI: Scalar, Speakeasy, Bump.sh, or Zuplo, with no code to deploy. For server code you write: Cloudflare Workers, Vercel, AWS AgentCore Runtime, or Prefect's FastMCP Gateway. For prebuilt integrations: Arcade, Composio, or Pipedream. Cloud Run, Render, Railway, and Fly.io also host servers, but you manage auth and scaling yourself.
</scalar-detail>

<scalar-detail title="Where should I host an MCP server for my API?">
If the server exists to expose an API you already describe with OpenAPI, a host that serves it from the document is the shortest path: Scalar, Speakeasy, or, if your API runs on that gateway, Zuplo or Azure API Management. If the server has its own logic, deploy it on Cloudflare Workers, Vercel, Cloud Run, or AgentCore Runtime. See [how to host an MCP server](/learn/mcp/host-mcp-server).
</scalar-detail>

<scalar-detail title="What is the best managed hosting platform for remote MCP servers?">
It depends on what you bring. For your own TypeScript code, Cloudflare Workers has the most complete OAuth support. For Python FastMCP servers, Prefect's FastMCP Gateway. For a container on general compute, Railway, Render, Fly.io, or Cloud Run. For an OpenAPI document with no code, Scalar. Scalar wrote this page; see the disclosure above.
</scalar-detail>

<scalar-detail title="Which platform hosts MCP servers with OAuth?">
Most managed options now do. Scalar, Speakeasy, Arcade, and Prefect handle OAuth for you. Cloudflare's Workers OAuth Provider supports Client ID Metadata Documents and upstream OAuth. Vercel and Cloud Run verify tokens but expect you to bring the authorization server. Render's template uses a bearer token only.
</scalar-detail>

<scalar-detail title="Can I host an MCP server for free?">
Yes. Cloudflare Workers Free, Vercel Hobby, Prefect Personal, Arcade Free (2,000 tool calls a month), Composio Free (10,000 calls a month), Zuplo Free (1 server), and TrueFoundry Developer all cost nothing at low volume. Scalar's hosted MCP servers start on the Pro plan.
</scalar-detail>

<scalar-detail title="Is Smithery still an MCP hosting option?">
No. Smithery's MCP proxy and managed identity shut down on 31 October 2026, and Smithery says it is now part of Arcade. smithery.ai continues as a directory.
</scalar-detail>

<scalar-detail title="Do I still need SSE support on a hosted MCP server?">
No. The 2026-07-28 specification defines stdio and Streamable HTTP as its standard transports and lists HTTP+SSE as deprecated. Cloudflare's `createMcpHandler` and Vercel's `mcp-handler` 2.x no longer serve SSE.
</scalar-detail>

## Related

- **Learn:** [How to host an MCP server](/learn/mcp/host-mcp-server) · [Remote MCP servers](/learn/mcp/remote-mcp-servers)
- **Library:** [Best MCP server generators (2026)](/library/best-mcp-server-generators-2026)
- **Docs:** [MCP servers guide](/products/agent/mcp)
- **Product:** [Scalar MCP](/products/agent/mcp) — hosted MCP servers from your OpenAPI document, with Dynamic tool mode, OAuth, and server-side credentials

---

*Status, features, licences, and prices are taken from each vendor's documentation, pricing pages, repositories, and announcements as of 19 December 2026 and are linked inline; the MCP specification was checked the same day. Where a vendor publishes no price or we did not check one, the table says so. This page is written by Scalar, which hosts MCP servers and has a working relationship with Speakeasy. If you find something wrong or out of date, please [open an issue](https://github.com/scalar/scalar/issues) and we will correct it.*
