# Best API developer portals (2026)

*Last updated: December 2026*

The best developer portal for an API is the one that turns your OpenAPI document into a reference people can try, wraps it in guides, and controls who can see it, and in December 2026 the options worth evaluating are Scalar, Mintlify, Fern, ReadMe, Redocly, GitBook, Bump.sh, Stoplight, and Document360 as docs-first platforms, Zuplo, Kong Konnect, Apigee, Azure API Management, and AWS API Portal as portals attached to a gateway, and Docusaurus if you want to build it yourself.

This page is written by Scalar, which is on the list. Every claim about another product links to that vendor's own documentation, pricing page, or repository, checked on 19 December 2026. It complements our [best API documentation tools (2026)](/library/best-api-documentation-tools-2026) roundup, which compares renderers and reference quality. This page is about the portal around the reference: access control, partner audiences, API key onboarding, and where the portal sits relative to your gateway. For what a Scalar portal includes, see [Scalar for developer portals](/solutions/developer-portal).

## External API portals are not internal developer portals

"Developer portal" names two different products. An external API developer portal, the subject of this page, is where outside developers, partners, or customers learn your API, try requests, and get credentials. An internal developer portal is a catalogue of your own services, owners, and templates for your own engineers. [Backstage](https://backstage.io/docs/overview/what-is-backstage) is the open-source framework in that second category, a CNCF Incubation project, and Port and Cortex are commercial products in it. Backstage's [API docs plugin](https://github.com/backstage/backstage/tree/master/plugins/api-docs) does render OpenAPI with Swagger UI, but it is built to inventory internal APIs, not to onboard external developers. If that is what you need, start there; the rest of this page covers external portals.

## Three shapes of API developer portal

1. **Docs-first portal platforms.** A hosted site built from your OpenAPI document plus Markdown guides, with search, versions, AI features, and access control. It works with any gateway or none. Scalar, Mintlify, Fern, ReadMe, Redocly, GitBook, Bump.sh, Stoplight, and Document360.
2. **Gateway-attached portals.** A portal that ships with your API gateway and reads the APIs it already proxies. Its strength is that developers can register an application and get a working key on the same site. Zuplo, Kong Konnect Dev Portal, Apigee, Azure API Management, and AWS API Portal.
3. **Do it yourself.** A static site generator plus an OpenAPI plugin, hosted by you. Docusaurus is the common choice. You own every feature, including sign-in.

The deciding question is usually API keys. If developers must create, roll, and revoke keys in the portal itself, a gateway-attached portal does that natively, and docs-first platforms at best display or prefill a key you issue elsewhere. If your keys come from your own product dashboard, a docs-first platform gives you better docs.

## Comparison table

"Not published" means we could not find it on the vendor's own pages. Prices are the lowest published tier on 19 December 2026.

| Portal | OpenAPI reference with try-it | Git workflow | Custom domain | Private or partner portals | SSO for visitors | API key self-service | AI features | Open source | Entry price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Scalar | Yes, every plan | Git Sync, Pro | Pro | Access groups and email domains, Pro | SSO/SAML, Business | No (playground prefill via hook) | `llms.txt`, docs MCP, Ask AI | Renderer MIT | Free; Pro $150/month ([pricing](/pricing)) |
| [Mintlify](https://www.mintlify.com/pricing) | Yes | Git sync, Free | Free | Password on Pro; OAuth, JWT, email lists on Enterprise | Enterprise | Key prefill with OAuth or JWT, Enterprise | `llms.txt`, MCP, AI assistant (Pro) | No | Free; Pro $450/month billed annually |
| [Fern](https://buildwithfern.com/pricing) | Yes | Yes | Free | Password on Free; RBAC and JWT on Enterprise | Enterprise | Key auto-populate (plan not published) | `llms.txt`, MCP, AI search, Free | CLI and generators Apache-2.0 | Free; Enterprise custom |
| [ReadMe](https://readme.com/pricing) | Yes | Bi-directional sync | Starter | Private docs, Pro | Enterprise | Shows keys in personalized docs | `llms.txt`, MCP, Ask AI | No | Free; Pro $250/month billed annually |
| [Redocly](https://redocly.com/pricing) | Yes, all plans | Yes | Yes | Login on Pro; page RBAC on Enterprise or Scale add-on | Scale | Not published | MCP on Pro; `llms.txt` configurable | Redoc MIT | Pro $249/month; no free tier |
| [GitBook](https://www.gitbook.com/pricing) | Yes, Free | Git Sync, Free | Essential | Visitor authentication, Ultimate | Enterprise | Not published | `llms.txt`, MCP, Free; AI Ask, Essential | Renderer GPL-3.0 | Free; Essential $65/site/month billed annually |
| [Bump.sh](https://bump.sh/pricing) | Explorer on Pro | CLI and GitHub Action | Every plan | Members and invited guests | Custom plan | No | `llms.txt`, MCP, Markdown pages with Ask AI on | CLI only | Basic $50/month |
| [Stoplight](https://stoplight.io/pricing) | Yes | Yes | Startup | Private projects, Startup | Pro Team | No | Not published | Elements Apache-2.0 | Basic $44/month billed annually |
| [Document360](https://document360.com/pricing/) | Yes, on API reference | Not published | Per project | Private projects and reader groups | Listed (plan not published) | No | MCP, Eddy AI search | No | Quote only |
| [Zuplo](https://zuplo.com/pricing) | Yes, with the developer's own key | Yes | Builder | Sign-in through Auth0, Okta, Clerk, Entra | Enterprise add-on | Create, roll, revoke | MCP gateway | Zudoku MIT | Free; Builder $25/month |
| [Kong Konnect](https://developer.konghq.com/dev-portal/) | Yes | Not published | Yes | Internal, partner, public; developer RBAC | Yes | Registration with approvals, key provisioning | MCP from published APIs | No | Plus from $25/month plus usage |
| [Apigee](https://docs.cloud.google.com/apigee/docs/api-platform/publish/intro-portals) | Yes, OpenAPI 3 | Not published | Yes | Federated login | Federated login | App registration | Not published | Drupal portal kit GPL-2.0 | Not covered here |
| [Azure API Management](https://learn.microsoft.com/en-us/azure/api-management/developer-portal-overview) | Yes, "Try it" console | Not published | Yes | Group-based visibility | Microsoft Entra ID | Self-service product subscriptions | Not mentioned | Portal codebase MIT | Included with supported tiers |
| [AWS API Portal](https://docs.aws.amazon.com/apigateway/latest/developerguide/apiportal-documentation-portals.html) | Not published | Not published | Yes | Per-portal authorization settings | Not published | Not published | Not published | No | $125/portal/month |
| [Docusaurus](https://docusaurus.io/) | Via third-party plugin | Your repository | Your hosting | Build it yourself | Build it yourself | Build it yourself | Build it yourself | MIT | Free |

## Docs-first portal platforms

### 1. Scalar

**What it is.** A hosted portal (Scalar Docs) that renders your OpenAPI document as an API reference with the Scalar API Client built in, so every operation can be sent from the page. Guides are Markdown or MDX, synced from GitHub with [automatic deployment](/products/docs/deployment/automatic-deployment) and [preview deployments](/products/docs/deployment/preview-deployments) on pull requests. The same document produces Scalar SDKs and [hosted MCP servers](/products/agent/mcp). Every site serves [`llms.txt`, `llms-full.txt`, and each page as Markdown](/products/docs/configuration/llms-txt) automatically, exposes a docs MCP at `your-docs-domain/mcp`, and has [Ask AI](/products/docs/configuration/ask-ai) on by default. Sites support [versions](/products/docs/configuration/versions), and one site can hold several APIs and products under header dropdowns, tabs, and [mega menus](/products/docs/configuration/mega-menus) (see [navigation](/products/docs/configuration/navigation)). The API reference renderer is MIT licensed at [github.com/scalar/scalar](https://github.com/scalar/scalar), with about 16,600 stars.

**Pricing.** Free $0 covers hosted docs, the API client, and up to 3 APIs. Pro is $150 per month ($125 billed yearly) and adds custom domains, Git Sync, access groups, and hosted MCP servers. Business is $600 per month ($500 billed yearly) and adds SSO/SAML. Enterprise is custom ([pricing](/pricing)).

**Best for.** Teams who want the portal, SDKs, and MCP servers generated from one OpenAPI document, alongside whatever gateway they already run.

**Watch out for.** There is no API usage analytics dashboard like ReadMe's. Developers cannot create, roll, or revoke keys in a Scalar portal: [personalization](/products/docs/configuration/personalization) lets a user-info hook you own prefill each signed-in visitor's key in the API playground, but issuing keys stays in your product. Scalar does not offer localization across many languages the way Mintlify does.

### 2. Mintlify

**What it is.** A Git-backed MDX docs platform with an OpenAPI playground and a strong focus on AI agents.

**Pricing.** Free $0 includes 5 editors, a custom domain, Git sync, an MCP server, and the API playground. Pro is $450 per month billed annually ($540 monthly). SSO, RBAC, and self-hosting are Enterprise ([pricing](https://www.mintlify.com/pricing)). Visitor authentication by password is on Pro; OAuth, JWT, and email lists, which enable group-based page access and API key prefill, are Enterprise ([authentication setup](https://www.mintlify.com/docs/deploy/authentication-setup)).

**Best for.** Writer-led teams who want a polished public portal quickly.

**Watch out for.** Partner portals with per-group access need Enterprise, and a [custom developer portal](https://www.mintlify.com/docs/deploy/custom-portal) needs Enterprise plus a self-hosted deployment.

### 3. Fern

**What it is.** Docs and SDK generation from OpenAPI and other formats. The pricing page footer now reads "Fern, a Postman company" ([pricing](https://buildwithfern.com/pricing)).

**Pricing.** A free Docs plan (10 team members, 1,000 pages, custom domain, AI search, `llms.txt`, an MCP server, and version and product switching), then Enterprise at a custom price for SSO, SCIM, RBAC, JWT visitor auth, and self-hosting. There is no paid middle tier. Fern's CLI and generators are [Apache-2.0](https://github.com/fern-api/fern).

**Best for.** Teams that want generous free docs and plan to buy Fern's SDKs too.

**Watch out for.** Anything beyond password protection for partners is Enterprise, and the Postman ownership is new, so check the roadmap before a long contract.

### 4. ReadMe

**What it is.** A hosted developer hub with reference, guides, changelog, and API usage analytics.

**Pricing.** Starter $0 includes a custom domain, bi-directional sync, usage analytics, an MCP server, and Ask AI. Pro is $250 per month billed annually and adds private docs. SSO is Enterprise ([pricing](https://readme.com/pricing)). `llms.txt` is [generated automatically](https://docs.readme.com/main/docs/LLMstxt), and [personalized docs](https://docs.readme.com/main/docs/personalized-docs) show each developer their own API keys through a webhook.

**Best for.** Teams who want to see which developers call which endpoints, next to the docs.

**Watch out for.** No open-source renderer, and SSO for visitors is Enterprise only.

### 5. Redocly

**What it is.** A docs-as-code platform with Markdoc guides, OpenAPI, AsyncAPI, and GraphQL references, and RBAC ([Redocly docs](https://redocly.com/docs/realm)). Redocly also maintains the open-source [Redoc](https://github.com/Redocly/redoc) renderer (MIT).

**Pricing.** Pro is $249 per month, Scale $729 per month, Enterprise custom. There is no free tier, only a 30-day Pro trial. Login-protected docs are on Pro, SSO (SAML and OIDC) on Scale, and page-level access restriction on Enterprise or as a Scale add-on ([pricing](https://redocly.com/pricing)).

**Best for.** Docs-as-code teams with several API products who want unlimited seats and readers.

**Watch out for.** The starting price is higher than most, and partner SSO starts at $729 per month.

### 6. GitBook

**What it is.** A block-editor knowledge platform with Git Sync and OpenAPI blocks.

**Pricing.** Free $0 for 1 user includes Git Sync, the API playground, an MCP server, and `llms.txt`. Essential is $65 per site per month billed annually and adds a custom domain. Visitor authentication is on Ultimate ($249 per site per month) and SSO/SAML on Enterprise ([pricing](https://www.gitbook.com/pricing)).

**Best for.** Teams whose portal is mostly prose, with product and support writers alongside engineers.

**Watch out for.** Pricing is per site, so several portals multiply the bill.

### 7. Bump.sh

**What it is.** OpenAPI and AsyncAPI docs with hubs, automatic changelogs, and MCP servers.

**Pricing.** Basic $50 per month, Pro $120 per month, Custom on request; no free plan. The API Explorer and changelog are on Pro; SSO is Custom ([pricing](https://bump.sh/pricing)). Private docs are limited to organization members and invited guests ([FAQ](https://docs.bump.sh/help/faq/)).

**Best for.** API-first teams who want change tracking on every release.

**Watch out for.** No try-it on Basic.

### 8. Stoplight

**What it is.** A design-first OpenAPI editor with hosted docs and mocking, from SmartBear.

**Pricing.** Free for 1 user and 1 project; Basic $44 per month billed annually. Private projects and custom domains are on Startup ($113 per month billed annually); SAML SSO and removing Stoplight branding are on Pro Team ($362) ([pricing](https://stoplight.io/pricing)). The [Elements](https://github.com/stoplightio/elements) renderer is Apache-2.0.

**Best for.** Teams that design APIs visually before writing code.

**Watch out for.** A branded, private partner portal needs one of the upper tiers.

### 9. Document360

**What it is.** A knowledge-base platform with an API documentation module, reader groups, and SSO readers ([reader groups](https://apidocs.document360.com/apidocs/create-a-reader-group.md)).

**Pricing.** Quote only; no plans or prices are published ([pricing](https://document360.com/pricing/)).

**Best for.** Support-led organizations that want API docs inside an existing knowledge base.

**Watch out for.** You cannot estimate cost without a sales call.

## Gateway-attached portals

### 10. Zuplo

**What it is.** An API gateway whose [developer portal](https://zuplo.com/features/developer-portal) is generated from the same OpenAPI file, built on the open-source [Zudoku](https://github.com/zuplo/zudoku) (MIT). Developers sign in, create, roll, and revoke their own API keys, and try requests with them.

**Pricing.** Free with 100 consumers and keys but no custom domain; Builder $25 per month with 2 custom domains; SSO and RBAC as an Enterprise add-on ([pricing](https://zuplo.com/pricing)).

**Best for.** Teams who want key self-service and docs in one product with the gateway.

**Watch out for.** The portal assumes Zuplo is your gateway.

### 11. Kong Konnect Dev Portal

**What it is.** A portal for publishing API products from Konnect, with OpenAPI and AsyncAPI references, internal, partner, and public deployment types, SSO, developer RBAC, self-service registration with approvals, API key provisioning, and MCP servers generated from published APIs ([Dev Portal docs](https://developer.konghq.com/dev-portal/)).

**Pricing.** Plus starts at $25 per month plus usage, with 1 portal included and extra portals at $200 per month; Enterprise is custom. There is no current free plan, only a 30-day trial ([pricing](https://konghq.com/pricing)).

**Best for.** Teams already running Kong.

**Watch out for.** Additional portals add up quickly on Plus.

### 12. Apigee

**What it is.** Two options: an integrated portal hosted by Apigee (in us-west1 only) and a self-hosted Drupal 10 portal, both with OpenAPI 3 references, live requests, custom domains, federated login, and app registration ([Apigee portals](https://docs.cloud.google.com/apigee/docs/api-platform/publish/intro-portals)).

**Pricing.** Part of Apigee; we did not check portal-specific pricing.

**Best for.** Google Cloud teams on Apigee.

**Watch out for.** The Drupal portal is a website you patch and operate yourself.

### 13. Azure API Management

**What it is.** A [developer portal](https://learn.microsoft.com/en-us/azure/api-management/developer-portal-overview) with a visual editor, a "Try it" console, group-based visibility, sign-in through Microsoft Entra ID, and self-service product subscriptions. It is disabled by default and not available on the Consumption tier. The [codebase](https://github.com/Azure/api-management-developer-portal) is MIT, but visibility controls only work in the managed version.

**Pricing.** Included with supported tiers; we did not check tier prices.

**Best for.** Teams on Azure API Management who want subscriptions and docs together.

**Watch out for.** You must enable and design it; it is not on by default.

### 14. AWS API Portal

**What it is.** AWS now offers API Portal, which discovers APIs across API Gateway, Application Load Balancer, and CloudFront and publishes branded [documentation portals](https://docs.aws.amazon.com/apigateway/latest/developerguide/apiportal-documentation-portals.html) with their own authorization and domain settings ([how it fits](https://docs.aws.amazon.com/apigateway/latest/developerguide/apiportal-how-it-fits.html)). The older [API Gateway Portals](https://docs.aws.amazon.com/apigateway/latest/developerguide/apigateway-portals.html) keep working.

**Pricing.** Priced per portal: $125 per documentation portal per month, including 400 APIs, then $0.30 per additional API (US East example on the [pricing page](https://aws.amazon.com/api-gateway/pricing/)).

**Best for.** AWS-native teams with APIs spread across several AWS services.

**Watch out for.** AWS pages we read do not say whether the portal has a try-it console, key self-service, or AI features. Ask before you commit.

## Do it yourself

### 15. Docusaurus

**What it is.** Meta's static site generator with MDX, versioning, and i18n ([docusaurus.io](https://docusaurus.io/)). The repository now lives at [github.com/meta/docusaurus](https://github.com/meta/docusaurus) (MIT).

**Pricing.** Free.

**Best for.** Teams with front-end time who want full control.

**Watch out for.** The OpenAPI reference comes from a third-party plugin, and sign-in, partner access, and keys are yours to build.

## Also named: Postman

Postman's [public workspaces and Public API Network](https://www.postman.com/pricing/) are on every plan, with a Private API Network on Enterprise. It is a collection-based discovery space rather than a branded site generated from your OpenAPI document, so most teams use it alongside a portal.

## Partner and private portals

Access control is where portals differ most, and where plan prices jump.

- **Whole-site sign-in.** Scalar access groups on Pro, ReadMe private docs on Pro, Redocly login on Pro, Stoplight private projects on Startup, GitBook visitor authentication on Ultimate. Mintlify and Fern offer password protection on lower tiers.
- **Per-group or per-page access.** Mintlify (OAuth or JWT) and Fern (RBAC) put this on Enterprise, Redocly on Enterprise or as a Scale add-on. Kong Konnect and Azure API Management have developer groups built in.
- **SSO for visitors.** Scalar on Business, Redocly on Scale, Stoplight on Pro Team; Mintlify, Fern, ReadMe, GitBook, and Bump.sh on Enterprise or custom plans.

On Scalar, a [private site](/products/docs/configuration/private-docs) asks visitors to sign in, and your team always has access. Access groups, on Pro and above, decide who else can view it: allow a whole email domain such as `partner.com`, specific addresses, or both, and optionally brand the sign-in page with a login portal. Access groups apply to the whole site, so to keep a partner-only section from other visitors you publish it as a separate private project, which can share your domain through subpath hosting on Business. SSO/SAML is on Business, and on Business and Enterprise you can keep visitors signed in for up to 180 days instead of 30. [Personalization](/products/docs/configuration/personalization) can tailor navigation per group, but it controls visibility, not access.

## When to pick something other than Scalar

- **You want API usage analytics next to the docs.** ReadMe shows who calls which endpoints.
- **You need docs in many languages.** Mintlify productizes localization; we do not match it today.
- **Developers must create and revoke keys in the portal, or you want monetization.** Pick a gateway-attached portal such as Zuplo, Kong Konnect, or Azure API Management.
- **You are standardized on one cloud gateway.** Apigee's or AWS's own portal may be the shortest path.
- **You need an internal service catalogue.** Backstage, not an API portal.
- **You design APIs visually before writing code.** Stoplight.
- **You have front-end time and want to own everything.** Docusaurus.

## Frequently asked questions

<scalar-detail title="What is the best developer portal for API documentation and onboarding?">
It depends on where API keys come from. If your product issues keys, a docs-first platform such as Scalar, Mintlify, ReadMe, Redocly, or Fern gives you the strongest reference, guides, and try-it experience. If developers should get keys in the portal itself, use your gateway's portal: Zuplo, Kong Konnect, Apigee, or Azure API Management.
</scalar-detail>

<scalar-detail title="What is the difference between an API developer portal and an internal developer portal?">
An API developer portal onboards outside developers to your API: reference, guides, try-it, and credentials. An internal developer portal such as Backstage, Port, or Cortex catalogues your own services, owners, and templates for your engineers. They solve different problems, and many companies run both.
</scalar-detail>

<scalar-detail title="How do I add a developer portal to Kong, Apigee, or Azure API Management?">
Use the portal each one ships. Kong has the [Konnect Dev Portal](https://developer.konghq.com/dev-portal/), with API key provisioning. Apigee offers an [integrated portal or a self-hosted Drupal portal](https://docs.cloud.google.com/apigee/docs/api-platform/publish/intro-portals). Azure API Management has a [developer portal](https://learn.microsoft.com/en-us/azure/api-management/developer-portal-overview) you enable on supported tiers. You can also publish the same OpenAPI document to a docs-first platform and keep key management in the gateway.
</scalar-detail>

<scalar-detail title="Can I run a private developer portal for partners?">
Yes. Most platforms support it, at different plan levels. On Scalar, access groups with email-domain rules are on Pro and SSO/SAML is on Business. See [partner and private portals](#partner-and-private-portals).
</scalar-detail>

<scalar-detail title="Is there a free API developer portal?">
Yes. Scalar, Mintlify, Fern, ReadMe, GitBook, and Zuplo have free plans with different limits, and Docusaurus is free if you host it. Redocly and Bump.sh have no free plan.
</scalar-detail>

<scalar-detail title="Do developer portals need llms.txt and an MCP server?">
No, but AI coding tools increasingly read docs that way. Scalar, Mintlify, Fern, ReadMe, GitBook, and Bump.sh serve `llms.txt`, an MCP server, or both. A docs MCP searches documentation; to let agents call your API you need a hosted MCP server, such as [Scalar MCP](/products/agent/mcp).
</scalar-detail>

<scalar-detail title="Can a developer portal issue API keys?">
Yes, if it is attached to a gateway: Zuplo, Kong Konnect, and Azure API Management let developers get credentials themselves. Docs-first platforms such as Scalar, Mintlify, and ReadMe can display or prefill a key you issue elsewhere, but they do not issue it.
</scalar-detail>

## Related

- **Learn:** [What is OpenAPI?](/learn/openapi/what-is-openapi) · [Best API documentation tools (2026)](/library/best-api-documentation-tools-2026)
- **Docs:** [Scalar Docs getting started](/products/docs/getting-started) · [Private docs](/products/docs/configuration/private-docs)
- **Product:** [Scalar for developer portals](/solutions/developer-portal) — reference, guides, SDKs, and MCP servers from one OpenAPI document

---

*Features, plans, and prices for third-party portals are taken from each vendor's public pricing page, documentation, or repository as of 19 December 2026, and are linked inline. Scalar's pricing and the GitHub star count were checked the same day. This page is written by Scalar, which is one of the portals listed. If you find something wrong or out of date, please [open an issue](https://github.com/scalar/scalar/issues) and we will correct it.*
