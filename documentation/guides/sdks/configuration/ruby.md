<!--
Generated from scalar-sdk.config.schema.json. Do not edit by hand.

Published at https://scalar.com/products/sdk-generator/configuration/ruby, which is where the links to
pages outside this reference resolve.
-->
# Ruby

**Minimum version:** Ruby 3.2 or newer.

Add `ruby` under `targets` to generate a Ruby SDK gem.

```json
{
  "targets": {
    "ruby": {
      "gemName": "acme_api",
      "destinations": {
        "production": {
          "repo": "acme/acme-ruby"
        }
      },
      "publish": {
        "rubygems": {
          "authMethod": "oidc",
          "releaseEnvironment": "production"
        }
      }
    }
  }
}
```

Setting up publishing: [Ruby publishing guide](../publishing/ruby.md). How releases are cut: [Publishing](../publishing/overview.md).

## gemName

**Type:** `string`

Ruby gem name.

Defaults to a `snake_case` name derived from `organization.name`, which is what RubyGems prefers for a gem that occupies a single namespace: a dash is read there as a namespace separator, so `acme-widget` conventionally means the `Acme::Widget` gem whose entrypoint is `lib/acme/widget.rb`, and the generated gem is flat.

A dash or a dot spelled here is preserved, so a gem already published under a kebab-case or dotted name (`acme-billing`, `acme.dev`) keeps it. Each dash- and dot-delimited segment is normalized on its own, so other separators and casing still fold into `snake_case` — `MyGem` becomes `my_gem`. A dot never reaches a path: the `acme.dev` gem is required as `acme_dev` and lays its sources out under `lib/acme_dev/`. Changing this value renames the published gem and the release-please component, so pin it to the current name for a gem that has already shipped.

## destinations

**Type:** `object`

Per-target GitHub destinations for pushing generated output.

### production

**Type:** `object`

Primary repository this target's generated output is published to. Setting it turns on the generated GitHub Actions: the CI workflow, the release-please configuration, and the versioning policy. A release workflow is added too when `publish` enables a registry that needs one; a registry served from git tags publishes from the release tag alone. Without a production destination the target is still generated, but with no workflows.

| Property | Description |
| --- | --- |
| `repo`* | GitHub repository in `owner/name` form that generated output for this target is pushed to. An `owner/name#branch` suffix is tolerated and supplies the default branch when `branch` does not, but prefer setting `branch` on its own: not every target strips the suffix back off when it writes the repository URL into published package metadata. |
| `branch` | Default branch of the destination repository, which release pull requests target. Generated output is pushed to the generated branch (`generatedBranch`, `scalar-generated` by default) and merged with your custom code on the integration branch (`integrationBranch`, `scalar-next` by default); the release pull request is opened from there against this branch. Defaults to a `#branch` suffix on `repo`, then `main`. A value that is not a safe git branch name is skipped in favor of the next one. |
| `integrationBranch` | Branch where generated output is combined with your custom code; defaults to `scalar-next`. Commit customizations here: each regeneration is merged into it, release pull requests are opened from it, and each released version is synced back to it. An empty string means the default. The name must be a safe git branch name, and it cannot be the default branch or collide with the branches Scalar and release-please manage, such as `scalar-generated`. |
| `generatedBranch` | Branch Scalar pushes pristine generator output to before merging it into the integration branch; defaults to `scalar-generated`. Never commit here: every build replaces its contents. An empty string means the default. The name must be a safe git branch name, and it cannot be the default branch or the integration branch, or collide with the other branches Scalar and release-please manage, such as `scalar-next` and `scalar-merge-conflict`. |

## publish

**Type:** `object`

RubyGems publishing configuration.

### rubygems

**Type:** `boolean | object`

Publishes the Ruby gem to RubyGems. `true` publishes with the defaults; an object tunes them.

Authenticates with [RubyGems trusted publishing](https://guides.rubygems.org/trusted-publishing/) (OIDC) by default, registered as a *pending* publisher at [rubygems.org/profile/oidc/pending_trusted_publishers](https://rubygems.org/profile/oidc/pending_trusted_publishers) for a gem with no releases yet. With `authMethod` set to `access-token` it reads a [rubygems.org API key](https://rubygems.org/profile/api_keys) from the `RUBYGEMS_API_KEY` repository secret instead; a `GEM_HOST_API_KEY` secret is read when that is unset.

#### authMethod

**Type:** `"oidc" | "access-token"`

How the generated release workflow authenticates with the registry.

`oidc` uses the registry's [OIDC trusted publishing](https://docs.github.com/en/actions/concepts/security/openid-connect): the publish job exchanges its GitHub Actions id-token for a short-lived, package-scoped token, so no long-lived credential is stored in the destination repository. It is the default wherever the registry supports it, and requires a trusted publisher registered on the registry naming the destination repository, the workflow file the publish job runs from — `release-please.yml`, the workflow the automated release publishes from (register `sdk-release.yml` as a second publisher only if the manual re-publish workflow is used) — and the `releaseEnvironment` when one is set.

`access-token` publishes with a long-lived token read from a repository secret instead; use it while no trusted publisher is registered yet, then drop the override once one is, unless the registry's own entry says to keep it. Repository secrets live under **Settings → Secrets and variables → Actions** in the destination repository; an environment secret of the same name overrides one there when `releaseEnvironment` is set.

This registry's own `publish.<registry>` entry names the page to register a trusted publisher on, the secret `access-token` reads, any exception to these defaults, and whether `authMethod` applies at all.

#### releaseEnvironment

**Type:** `string`

Release environment name used by generated publishing workflows. It renders as the publish job's `environment:`, so the destination repository's [environment protection rules](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) — required reviewers, wait timers, environment secrets — gate the release. Under OIDC trusted publishing the name must also match the environment registered on the trusted publisher, which is how a registry constrains who in a repository may publish; leave the registry's environment field blank when this is unset, since a publisher that names an environment rejects a run without one. When it is set, the publish job can read that environment's secrets as well as the repository's, and an environment secret takes precedence over a repository secret of the same name.

## installOrder

**Type:** `("bundler" | "gem")[]`

Order of the install methods in the generated README's Installation section, the agent skill's Install section and the augmented OpenAPI document's `x-scalar-sdk-installation`, which all follow it. `bundler` is the `Gemfile` line; `gem` is `gem install`. Listed methods come first, in the order given; any left out follow in the default order, so a one-item list only moves that method to the top. A method listed twice keeps its first position. A method the config does not publish is skipped wherever it is listed.

**Default:** `["bundler", "gem"]`

## prereleaseType

**Type:** `string`

Prerelease channel this target's releases publish on, as a bare semver prerelease identifier (`next`, `beta`, `rc`). It becomes the released version's prerelease suffix — a channel of `next` releases `1.2.0-next.1` — so the value is held to the shape a semver identifier may take: a letter, then letters, digits and hyphens.

The generated `release-please-config.json` puts the repository's releases on this channel, with release-please's `prerelease` versioning strategy and its GitHub Releases marked as prereleases.

A release on a channel is always a prerelease version. A stable one — from a `Release-As` footer, a retitled release PR or a hand-edited manifest — is refused at every point it could be released: the release PR's version check fails (make it a required status check), the Scalar platform does not cut its tag or GitHub Release, the release workflow fails instead of publishing a stable release the platform cut before it refused them, and every publish stops before anything is uploaded. So nothing is uploaded to a registry's stable line (npm `latest`, a stable PyPI, RubyGems, Maven, NuGet, crates.io or pub.dev version). Go, SwiftPM and Composer read the version from the tag itself, so a stable tag that exists anyway, cut by hand or by the platform before it refused them, is a release there and has to be deleted. Homebrew has no prerelease line, so a CLI on a channel does not publish to its tap at all — no tap update, no tap-token check, and no `brew install` in its README — and the tap stays with the stable line.

Omit it to release on the stable line. On the Scalar platform, a release train promoting to a conventionally named prerelease branch (`alpha`, `beta`, `canary`, `next`, `preview`, `rc`) adopts that branch's name as its channel, so this only has to be set to name a channel the branch does not, or to put a target on a prerelease line while promoting to a branch named something else. The platform writes that channel into the config it generates from; generating without the platform reads only this setting, whatever the branch is named.

**Constraints:** `pattern: ^[A-Za-z][0-9A-Za-z-]*$`

## options

**Type:** `object`

Ruby generation options.

### codeStyle

**Type:** `"v1" | "speakeasy"`

Experimental: may change in a later release. Which code style the Ruby SDK is generated in. `v1` (the default) generates this generator's own SDK shape and nothing extra. `speakeasy` makes the client constructor also accept `server_url:`, the name a Speakeasy-generated Ruby SDK gives its base-URL keyword, as an alias for `base_url:`, unless a client option or security scheme already takes that name, compared ignoring case and separators (so `serverURL` counts too). An explicit `base_url:` wins, and the alias wins over the `*_BASE_URL` environment variable and `environment:`. A config that still sets the removed `targets.ruby.compatibility` key is migrated onto this option.

**Default:** `"v1"`

### authTokenProvider

**Type:** `boolean`

Whether credential client options also accept a token provider, the setting `targets.typescript.options.authTokenProvider` is for TypeScript. `true` (the default) lets each credential constructor argument, such as `api_key:`, take a `String` or a `Proc` (a lambda) that returns one, typed `String | ^-> String` in the RBS and Sorbet signatures; at runtime anything responding to `call`, such as a `Method`, works too, though the signatures do not admit it. The client calls the provider each time it builds a request, so a rotating or fetched token needs no new client; retries of that request resend what it returned. It must return a non-empty `String`, or the request raises `ArgumentError` rather than sending its text. A provider counts as set for the constructor's required check. Reading the credential back (`client.api_key`) calls the provider and returns the `String`, so code written against a plain string keeps working. `false` keeps each credential a plain `String` stored with `to_s`.

**Default:** `true`

## skip

**Type:** `boolean`

When true, the target is not generated.

## readmeTitle

**Type:** `string`

Heading of this target's generated README, overriding the SDK-wide `readme.title`. Plain text: markdown in it is shown as written, not rendered.

## promotion

**Type:** `"automatic" | "manual"`

When a successful build's generated output reaches this target's production destination. `automatic`, the default, pushes every build, which opens a release pull request. `manual` holds each build at staging until you promote it.

This changes when the push happens, never what is generated: a `manual` target still gets the GitHub Actions, release-please configuration, and versioning policy that `destinations.production` turns on. A target with no production destination is never pushed, whatever this is set to.

**Default:** `"automatic"`
