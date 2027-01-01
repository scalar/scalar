# Best API governance tools (2026)

*Last updated: December 2026*

The best tools for API governance in December 2026 depend on the layer you are governing: for design-time linting and breaking-change checks in CI, the leading options are Spectral, vacuum, Redocly CLI, and oasdiff; for a catalog or registry with access control, Scalar Registry, Azure API Center, Apigee API hub, Kong Konnect, Redocly, Swagger Studio, and Postman Enterprise; and for runtime and security governance, an API gateway such as Kong or Apigee plus a contract security tool such as 42Crunch.

This page is written by Scalar, which builds a registry and governance platform and is on the list. Every claim about another product links to that vendor's own documentation, pricing page, or repository, checked on 19 December 2026. Where a vendor publishes no price or we could not confirm a feature from its own pages, we say so rather than guess. For the practices themselves, with a complete CI workflow, read [API governance with OpenAPI](/learn/api-management/api-governance). For gateways, see [Best API management platforms (2026)](/library/best-api-management-platforms-2026).

**On this page**

- [Three layers of API governance](#three-layers-of-api-governance)
- [Comparison table](#comparison-table)
- [A minimal CI gate](#a-minimal-ci-gate)
- [Design-time: linting and breaking-change checks](#design-time-linting-and-breaking-change-checks)
- [Catalog and registry with access control](#catalog-and-registry-with-access-control)
- [Runtime and security governance](#runtime-and-security-governance)
- [Discontinued: Optic](#discontinued-optic)
- [When to pick something other than Scalar](#when-to-pick-something-other-than-scalar)
- [Frequently asked questions](#frequently-asked-questions)

## Three layers of API governance

Ask for the best API governance tools and you usually get API management and security vendors; ask how to enforce a style guide in CI and you get linters. Both are right, because governance happens in three places:

1. **Design-time.** A style guide written as a ruleset, linted on every pull request, plus a check that fails the build when a change would break existing consumers. Tools: Spectral, vacuum, Redocly CLI, oasdiff, Bump.sh, and, for SDK readiness, Speakeasy's linter.
2. **Catalog and registry.** One place that holds the current version of every OpenAPI document, applies the same rules on publish, and controls who can see or change each API. Tools: Scalar Registry, Azure API Center, Apigee API hub, Kong Konnect's catalog and scorecards, Redocly Scale, Swagger Studio, and Postman Enterprise.
3. **Runtime and security.** Authentication, rate limits, quotas, and threat protection on live traffic, plus security scoring of the contract. Tools: API gateways (Kong, Apigee, Azure API Management, MuleSoft, IBM, Gravitee, Tyk, WSO2) and 42Crunch.

Most organizations need one tool from each layer. The open-source linters cover the first layer for free; the platforms differ mainly in the second.

## Comparison table

"Not verified" means we could not confirm it from the vendor's own pages on 19 December 2026. Prices are as published on that date.

| Tool | Layer | Linting | Breaking-change detection | Registry or catalog | CI integration | SSO and RBAC | Licence | Published pricing |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Scalar](/pricing) | Design-time and registry | Spectral-compatible | Between published versions, in the dashboard | Scalar Registry | Scalar CLI; GitHub Actions and GitLab CI guides | SSO/SAML from Business; RBAC on Enterprise | API reference and client MIT; platform hosted | Free $0; Pro $150 per month; Business $600 per month; Enterprise custom |
| [Spectral](https://github.com/stoplightio/spectral) | Design-time | Reference format | No | No | Exit code 1 on errors; GitHub Action | No | Apache-2.0 | Free |
| [vacuum](https://github.com/daveshanley/vacuum) | Design-time | Spectral rulesets compatible | No | No | GitHub Action; exit codes | No | MIT | Free |
| [Redocly](https://redocly.com/pricing) | Design-time and catalog | Own rule format | Not verified | API catalog and scorecards (Scale, Enterprise) | `--format=github-actions`; non-zero exit | SSO and platform RBAC on Scale and Enterprise | CLI MIT | Pro $249 per month; Scale $729 per month; Enterprise custom |
| [oasdiff](https://www.oasdiff.com/pricing) | Design-time | Validation only | Yes | No | Official GitHub Action | SSO not verified | Apache-2.0 | Free $0; Pro $100 per month; Enterprise custom |
| [Bump.sh](https://bump.sh/pricing) | Design-time and catalog | Not verified | Yes, all plans | API hub, all plans | GitHub Action | SSO on Custom only | Hosted service | Basic $50 per month; Pro $120 per month; Custom |
| [Azure API Center](https://learn.microsoft.com/en-us/azure/api-center/enable-managed-api-analysis-linting) | Catalog | Spectral only | Not verified | Yes | VS Code extension; Azure Function | Not verified | Azure service | Free plan; Standard price not verified |
| [Apigee API hub](https://docs.cloud.google.com/apigee/docs/apihub/what-is-api-hub) | Catalog | Spectral style guides, no JavaScript functions | Not verified | Yes | Run Spectral externally | Not verified | Google Cloud service | Included in pay-as-you-go Base environment, $365 per month per region |
| [Kong Konnect](https://konghq.com/pricing) | Catalog and runtime | Spectral recipes in scorecards | Not verified | Catalog with scorecards | Not verified | SSO and RBAC on Enterprise only | Konnect service | Plus from $25 per month plus usage; Enterprise custom |
| [Swagger Studio](https://support.smartbear.com/swagger/docs/studio/api-governance/) | Design-time and catalog | Own or Spectral rulesets | Not verified | Catalog listed; details not verified | SwaggerHub CLI style-guide upload | Not verified | Proprietary | Not published |
| [Postman](https://www.postman.com/pricing/) | Design-time and catalog | Custom rules (Enterprise) | Not verified | Private API Network and API Catalog (Enterprise) | `postman api lint` | SSO and advanced RBAC on Enterprise | Proprietary | Free; Solo $9 per month; Team $19 per user per month; Enterprise on request |
| [42Crunch](https://42crunch.com/pricing/) | Security | Security audit score out of 100 | No | No | GitHub Action | SSO on Enterprise | VS Code extension AGPL-3.0 | Enterprise custom |

## A minimal CI gate

The two checks that matter most fit in four commands. They come from the official documentation: Spectral's [installation](https://github.com/stoplightio/spectral/blob/develop/docs/getting-started/2-installation.md) and [rulesets](https://github.com/stoplightio/spectral/blob/develop/docs/getting-started/3-rulesets.md) pages, and oasdiff's [install](https://github.com/oasdiff/oasdiff/blob/main/docs/INSTALL.md) and [breaking changes](https://github.com/oasdiff/oasdiff/blob/main/docs/BREAKING-CHANGES.md) pages. Replace the example file names with your own.

```yaml
# .spectral.yaml
extends: ["spectral:oas"]
```

```bash
npm install -g @stoplight/spectral-cli
spectral lint myapifile.yaml

brew install oasdiff
oasdiff breaking --fail-on ERR data/openapi-test1.yaml data/openapi-test3.yaml
```

Spectral [exits with code 1 only on errors by default](https://github.com/stoplightio/spectral/blob/develop/docs/guides/2-cli.md); add `--fail-severity=warn` to fail on warnings too. oasdiff's `--fail-on ERR` exits with code 1 when it finds an error-level breaking change, and `--fail-on WARN` also fails on warnings. For a complete GitHub Actions workflow that lints, checks breaking changes against the published version, and publishes to a registry, see [API governance with OpenAPI](/learn/api-management/api-governance#the-complete-github-actions-workflow).

## Design-time: linting and breaking-change checks

### 1. Scalar

**Disclosure.** Scalar wrote this page.

**What it is.** The Scalar CLI lints OpenAPI documents with Spectral-compatible rulesets (`scalar document lint`) and can pull a ruleset from the [Scalar Registry](/products/registry/rules) with `--rule`, so every team lints against the same published rules before publishing. A new registry ruleset extends `spectral:oas`. Pricing and the Registry are covered in the next section.

**Watch out for.** The CLI has no diff command, so for a pull-request breaking-change gate pair it with oasdiff, as the [governance guide](/learn/api-management/api-governance#control-3-versioning-and-breaking-change-checks) does.

### 2. Spectral

**What it is.** An open-source JSON and YAML linter from Stoplight with built-in rulesets [`spectral:oas`, `spectral:asyncapi`, and `spectral:arazzo`](https://github.com/stoplightio/spectral/blob/develop/docs/getting-started/3-rulesets.md). Azure API Center, Apigee API hub, Kong, Swagger Studio, vacuum, and Scalar all import its ruleset format. Version 6.17.1 shipped on 6 November 2026, and the [repository](https://github.com/stoplightio/spectral) had commits on 16 December 2026. The [CI guide](https://github.com/stoplightio/spectral/blob/develop/docs/guides/8-continuous-integration.md) covers CircleCI and GitLab and points to the [GitHub Action](https://github.com/stoplightio/spectral-action).

**Pricing.** Free, Apache-2.0.

**Best for.** Anyone writing a style guide.

**Watch out for.** It lints one document at a time and has no registry, breaking-change check, or access control. The GitHub Action's latest tagged release is v0.8.13 from 16 July 2025, older than the CLI.

### 3. vacuum

**What it is.** A [Go linter for OpenAPI, AsyncAPI, Arazzo, and JSON Schema](https://github.com/daveshanley/vacuum), originally inspired by Spectral. Its docs state that [Spectral rulesets are fully compatible](https://quobix.com/vacuum/rulesets/understanding/), though the `spectral:` prefix is only an alias and does not load Spectral's current built-in rulesets; use `vacuum:` instead. Latest release v0.43.2 on 15 December 2026.

**Pricing.** Free, MIT.

**Best for.** Large documents and Spectral ruleset users who want a single binary.

**Watch out for.** Like Spectral, linting only.

### 4. Redocly CLI

**What it is.** An MIT-licensed CLI whose [`lint` command](https://redocly.com/docs/cli/commands/lint) uses Redocly's own rule format with built-in `spec`, `minimal`, `recommended`, and `recommended-strict` rulesets, configured in `redocly.yaml`. It does not run Spectral rulesets; Redocly publishes a [migration guide from Spectral](https://github.com/Redocly/redocly-cli/blob/main/docs/@v2/guides/migrate-from-spectral.md). `--format=github-actions` annotates pull requests, and [failed commands return a non-zero exit](https://github.com/Redocly/redocly-cli/blob/main/docs/@v2/guides/lint-and-bundle.md).

**Pricing.** The CLI is free.

**Best for.** Teams already publishing docs with Redocly.

**Watch out for.** Moving between Redocly and Spectral-based tools means translating rules.

### 5. oasdiff

**What it is.** A [command-line tool](https://github.com/oasdiff/oasdiff) that compares two OpenAPI documents and classifies breaking changes, with `breaking`, `changelog`, `diff`, and `summary` commands and an official [GitHub Action](https://github.com/oasdiff/oasdiff-action) that comments on pull requests. By default the action uploads an encrypted comparison for a review link; set `review: false` to keep documents inside CI.

**Pricing.** [Free](https://www.oasdiff.com/pricing) for the CLI and Action; Pro at $100 per month adds an approval workflow, audit trail, and merge gate for up to 5 reviewers across 5 repositories; Enterprise custom.

**Best for.** The breaking-change gate on every pull request.

**Watch out for.** Its `validate` command checks spec violations, not a style guide; pair it with a linter.

### 6. Bump.sh

**What it is.** Hosted API docs with [breaking-change detection on all plans](https://bump.sh/pricing) and a [GitHub Action](https://docs.bump.sh/help/continuous-integration/github-actions/) whose `diff` command comments the API diff on pull requests and, with `fail_on_breaking`, fails the job.

**Pricing.** Basic $50 per month, Pro $120 per month, Custom on request. No free plan listed. SSO on Custom only.

**Best for.** Docs and breaking-change comments in one hosted product.

**Watch out for.** We could not confirm style-guide linting from its pricing page.

### 7. Speakeasy linter

[Speakeasy's linter](https://www.speakeasy.com/docs/prep-openapi/linting) checks OpenAPI 3.x documents for correctness, style, and SDK generation readiness with its own framework, not Spectral (`speakeasy lint openapi -s openapi.yaml`). It is useful if you generate SDKs with Speakeasy, but it is an SDK-readiness check rather than a governance platform.

## Catalog and registry with access control

### 8. Scalar Registry

**What it is.** A versioned [registry](/products/registry) for OpenAPI and AsyncAPI documents, JSON Schemas, and Spectral-compatible rulesets. You publish from CI with the [Scalar CLI](/products/registry/cli) or the [GitHub Actions](/products/registry/github-actions) and [GitLab CI](/products/registry/gitlab-ci) guides, and each document and ruleset can be private, shared with access groups, or public. The Registry detects breaking changes between published versions in the dashboard. The same published document drives the [API reference and developer portal](/products/docs), [SDKs](/products/sdk-generator), and [hosted MCP servers](/products/agent/mcp), so the contract you govern is the one consumers and agents use.

**Pricing and plan.** Free at $0 with up to 3 APIs; Pro at $150 per month ($125 billed yearly) adds access groups and email-domain access control; Business at $600 per month ($500 yearly) adds SSO/SAML; Enterprise is custom. The governance controls are on [Enterprise](/enterprise): Git and CI review workflows, pre-release linting and breaking-change checks, role-based access across workspaces and APIs, scoped permissions, audit trails, Git history, multi-team governance, and self-hosting. Figures are from the [pricing page](/pricing) on 19 December 2026.

**Best for.** API teams that want governance, docs, SDKs, and agent access to come from one registry.

**Watch out for.** Scalar is not a gateway: it does no runtime policy enforcement for your application traffic and no API security testing. Enterprise pricing is custom, so the full governance package has no published price.

### 9. Azure API Center

**What it is.** Microsoft's API inventory. [Managed linting](https://learn.microsoft.com/en-us/azure/api-center/enable-managed-api-analysis-linting) runs `spectral:oas` automatically when a definition is added or updated, and Microsoft states that only Spectral is supported. Custom rulesets go through the VS Code extension as analysis profiles: 1 on Free, up to 3 on Standard. A [self-managed option](https://learn.microsoft.com/en-us/azure/api-center/enable-api-analysis-linting) runs Spectral in an Azure Function billed separately.

**Pricing.** Free and Standard plans exist; we could not reach a page with the Standard price.

**Best for.** Azure shops that want a Spectral-based catalog.

**Watch out for.** Ruleset customization goes through VS Code, with low profile limits.

### 10. Apigee API hub

**What it is.** Google Cloud's catalog, which [provides linting feedback for imported specifications](https://docs.cloud.google.com/apigee/docs/apihub/what-is-api-hub). Custom style guides [must extend the default](https://docs.cloud.google.com/apigee/docs/apihub/validate-spec), cannot use URLs in `extends` or `functionsDir`, and Spectral style guides with JavaScript are not executed; the workaround is running Spectral yourself.

**Pricing.** [Included](https://cloud.google.com/apigee/pricing) in the pay-as-you-go Base environment at $365 per month per region; subscription editions are quoted by sales.

**Best for.** Teams already running Apigee.

**Watch out for.** No custom JavaScript rule functions.

### 11. Kong Konnect

**What it is.** Kong's control plane. [Catalog scorecards](https://developer.konghq.com/catalog/scorecards/) include a "Service documentation" template with Spectral recipes (OAS Recommended, OWASP Top 10, URL Versioning, Documentation) and a "Lint API Specs" criterion; the page is labelled Catalog Classic.

**Pricing.** [API Management Plus from $25 per month](https://konghq.com/pricing) plus usage; Enterprise custom. SSO, audit logs, and RBAC are Enterprise only. Which plan includes catalog and scorecards is not stated in the page text.

**Best for.** Kong gateway users who want spec scoring next to runtime.

**Watch out for.** Governance is spread across several Kong products rather than one ruleset service.

### 12. Redocly Scale

**What it is.** [API catalog and scorecards](https://redocly.com/pricing) on the Scale and Enterprise plans, with SSO and platform RBAC; project RBAC is included on Enterprise and an add-on on Scale. The CLI also has a [`scorecard-classic` command](https://redocly.com/docs/cli/commands/scorecard-classic).

**Pricing.** Flat per plan with unlimited seats: Pro $249 per month, Scale $729 per month, Enterprise custom. No free plan; 30-day trial.

**Best for.** Docs-led teams that want lint, catalog, and scorecards with flat pricing.

**Watch out for.** Catalog and SSO are not on Pro.

### 13. Swagger Studio (SmartBear)

**What it is.** SmartBear's design product, formerly SwaggerHub. Organization owners [enable API Governance](https://support.smartbear.com/swagger/docs/studio/api-governance/), add custom or Spectral rulesets, and can block publishing of non-compliant APIs. Style guides can be [imported and uploaded with the SwaggerHub CLI](https://support.smartbear.com/swagger/studio/docs/en/api-governance/importing-style-guide.html). The docs say governance is disabled when an Enterprise plan is cancelled, which implies it is an Enterprise feature.

**Pricing.** The [pricing page](https://swagger.io/product/pricing/) names Individual, Team, Enterprise, and Enterprise Plus but publishes no prices.

**Best for.** Enterprises that want Spectral rules enforced at publish time inside the Swagger toolchain.

**Watch out for.** No published prices.

### 14. Postman Enterprise

**What it is.** [API Governance is available with Postman Enterprise](https://learning.postman.com/docs/api-governance/api-governance-overview/), with custom rules; the [Postman CLI](https://learning.postman.com/docs/postman-cli/postman-cli-options/) has `postman api lint`.

**Pricing.** [Free, Solo $9 per month, Team $19 per user per month](https://www.postman.com/pricing/) (billed annually); governance, the Private API Network, and API Catalog are Enterprise only, on request.

**Best for.** Organizations already standardised on Postman Enterprise.

**Watch out for.** None of the governance features are on Team or below.

## Runtime and security governance

Runtime governance, meaning caller authentication, rate limits, quotas, and traffic policy, belongs to an API gateway. Kong, Apigee, Azure API Management, MuleSoft, IBM API Connect, Gravitee, Tyk, and WSO2 are compared in [Best API management platforms (2026)](/library/best-api-management-platforms-2026). The gateway should import the version your registry publishes, so routes and docs never drift.

### 15. 42Crunch

**What it is.** [Security Audit](https://docs.42crunch.com/latest/content/concepts/api_contract_security_audit.htm) scores an OpenAPI definition out of 100, with up to 30 points for security and up to 70 for data validation; 42Crunch says an API should score 70 or more before you can reliably protect it. Its VS Code extension is AGPL-3.0 and a GitHub Action runs the audit in CI.

**Pricing.** [Enterprise with custom pricing](https://42crunch.com/pricing/), including SSO, plus a free trial.

**Best for.** Scoring contract security before deployment.

**Watch out for.** No published prices.

## Discontinued: Optic

Optic still appears in AI answers about linting, but it is not a current pick. The [opticdev/optic repository is archived](https://github.com/opticdev/optic), with its last release, v1.0.9, committed on 10 August 2025. Atlassian [announced it acquired Optic on 29 April 2024](https://www.atlassian.com/blog/announcements/optic-acquisition) and said Optic would be integrated into Compass. Use oasdiff or Bump.sh for breaking-change checks instead.

## When to pick something other than Scalar

- **You only need linting and a breaking-change gate.** Spectral or vacuum plus oasdiff covers it for free, with no platform.
- **You need runtime enforcement on all API traffic.** Pick a gateway; Scalar does no runtime policy enforcement for application traffic.
- **You need API security testing.** 42Crunch scores contract security; Scalar does not test API security.
- **You are on Azure or Apigee already.** Azure API Center and Apigee API hub give you a Spectral-based catalog inside the cloud you pay for.
- **You want a published price for catalog, SSO, and scorecards.** Redocly Scale is $729 per month with unlimited seats; Scalar's full governance package is Enterprise with custom pricing.
- **Your teams already work in Postman Enterprise or Swagger Studio.** Their governance runs where your designers already are.
- **You want governance scoring next to your Kong gateway.** Kong Konnect scorecards.

## Frequently asked questions

<scalar-detail title="What are the best tools for API governance?">
It depends on the layer. For design-time linting and breaking-change checks, Spectral, vacuum, Redocly CLI, and oasdiff. For a catalog or registry with access control, Scalar Registry, Azure API Center, Apigee API hub, Kong Konnect, Redocly Scale, Swagger Studio, or Postman Enterprise. For runtime, an API gateway such as Kong or Apigee, plus 42Crunch for contract security. Scalar wrote this page; see the disclosure above.
</scalar-detail>

<scalar-detail title="What is the best OpenAPI linter?">
Spectral, for most teams, because its ruleset format is the one other tools import. vacuum runs Spectral rulesets faster as a single Go binary. Redocly CLI is a strong choice if you already use Redocly, but it uses its own rule format. The Scalar CLI lints with Spectral-compatible rules stored in the Scalar Registry.
</scalar-detail>

<scalar-detail title="How do I enforce OpenAPI standards in CI?">
Run a linter such as Spectral on every pull request that touches an OpenAPI document, run oasdiff with `--fail-on ERR` against the published version, and make both required status checks. Then publish from CI to a registry, never by hand. [API governance with OpenAPI](/learn/api-management/api-governance) has a complete GitHub Actions workflow.
</scalar-detail>

<scalar-detail title="Is Spectral still maintained?">
Yes. Spectral 6.17.1 was released on 6 November 2026, and the repository had commits on 16 December 2026. The Spectral GitHub Action moves more slowly; its latest tagged release is v0.8.13 from 16 July 2025.
</scalar-detail>

<scalar-detail title="What happened to Optic?">
Atlassian announced it acquired Optic on 29 April 2024 and said Optic would be integrated into Compass. The open-source repository is now archived; its last release, v1.0.9, was committed on 10 August 2025. Use oasdiff or Bump.sh for breaking-change detection instead.
</scalar-detail>

<scalar-detail title="Which API governance tools are free?">
Spectral (Apache-2.0), vacuum (MIT), Redocly CLI (MIT), and oasdiff's CLI and GitHub Action (Apache-2.0) are free. Azure API Center has a Free plan, Postman has a free plan without governance, and Scalar Free includes the registry for up to 3 APIs. Catalog governance with SSO and RBAC is paid everywhere we checked.
</scalar-detail>

<scalar-detail title="Is Scalar an API governance tool?">
Yes, for the design-time and registry layers: Spectral-compatible linting, a versioned registry with access control, and breaking-change detection between published versions, with RBAC, audit trails, and self-hosting on Enterprise. No for runtime: it is not a gateway and does not test API security.
</scalar-detail>

## Related

- **Learn:** [API governance with OpenAPI](/learn/api-management/api-governance) · [Spectral rules](/learn/openapi/spectral-rules)
- **Library:** [Best API management platforms (2026)](/library/best-api-management-platforms-2026)
- **Docs:** [Scalar Registry](/products/registry) · [Registry rules](/products/registry/rules) · [Registry CLI](/products/registry/cli)
- **Product:** [Scalar Registry](/products/registry) — versioned OpenAPI and AsyncAPI documents and Spectral-compatible rules with access control, feeding docs, SDKs, and MCP servers

---

*Licences, features, release dates, and prices are taken from each vendor's documentation, pricing pages, and GitHub repositories as of 19 December 2026 and are linked inline. Where a vendor publishes no price or we could not confirm a feature from its own pages, the table says "Not verified" or "Not published". This page is written by Scalar, which sells the registry and governance products described in its own entries and does not sell a gateway. If you find something wrong or out of date, [open an issue](https://github.com/scalar/scalar/issues) and we will correct it.*
