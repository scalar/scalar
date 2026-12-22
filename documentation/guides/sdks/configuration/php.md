<!--
Generated from scalar-sdk.config.schema.json. Do not edit by hand.

Published at https://scalar.com/products/sdk-generator/configuration/php, which is where the links to
pages outside this reference resolve.
-->
# PHP

**Minimum version:** PHP 8.2 or a later 8.x release.

Add `php` under `targets` to generate a PHP SDK package.

```json
{
  "targets": {
    "php": {
      "packageName": "Acme\\Api",
      "composerPackageName": "acme/api",
      "destinations": {
        "production": {
          "repo": "acme/acme-php"
        }
      },
      "publish": {
        "packagist": {
          "releaseEnvironment": "production"
        }
      }
    }
  }
}
```

Setting up publishing: [PHP publishing guide](../publishing/php.md). How releases are cut: [Publishing](../publishing/overview.md).

## packageName

**Type:** `string`

PHP package namespace/name.

## composerPackageName

**Type:** `string`

PHP Composer and Packagist package name.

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

Packagist publishing configuration.

### packagist

**Type:** `boolean | object`

Publishes the PHP package on Packagist. `true` publishes with the defaults; an object tunes them.

Packagist reads versions from the repository's git tags, so a release is the `vX.Y.Z` tag and there is no upload step; `authMethod` is unused. The destination repository has to be [submitted to Packagist](https://packagist.org/packages/submit) once.

After each release the generated `publish` job runs `composer validate --strict` and then calls Packagist's update-package API for the package, so a release fails when Packagist cannot find the package or the account cannot maintain it. That call reads your Packagist username from a `PACKAGIST_USERNAME` secret and an API token from your [Packagist profile](https://packagist.org/profile/) (the safe token is enough) from a `PACKAGIST_API_TOKEN` secret, falling back to an existing `PACKAGIST_SAFE_KEY` secret. Both are optional: without them the call is skipped with a notice, and Packagist's GitHub hook picks up the tag on its own.

With `false`, which the starter config writes until you opt in, the package is treated as not on Packagist: when `composerRepositoryUrl` or a GitHub production repository is configured, the generated README installs the SDK from it (`composerRepositoryUrl` wins), with a `composer.json` that adds the repository as a `vcs` source and requires the default branch's development version (such as `dev-main`), rather than with `composer require`, which would find nothing to resolve. The branch is `destinations.production.branch`, else the `#branch` suffix of the repo, else `main`; one that is not a safe git ref name is ignored and `main` is used. Set `true` once the package is on Packagist. Left unset, the README keeps `composer require`.

#### releaseEnvironment

**Type:** `string`

Release environment name used by generated publishing workflows. It renders as the publish job's `environment:`, so the destination repository's [environment protection rules](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) — required reviewers, wait timers, environment secrets — gate the release. Under OIDC trusted publishing the name must also match the environment registered on the trusted publisher, which is how a registry constrains who in a repository may publish; leave the registry's environment field blank when this is unset, since a publisher that names an environment rejects a run without one. When it is set, the publish job can read that environment's secrets as well as the repository's, and an environment secret takes precedence over a repository secret of the same name.

## composerRepositoryUrl

**Type:** `string`

URL of the VCS (git) repository the PHP package is served from, written into the generated `composer.json` as a `type: vcs` repository. Under `publish.packagist: false` the README's install snippet adds it as a `vcs` source too, in place of the GitHub production repository, requiring the production destination's default branch. Not a Composer-type repository (Satis, private Packagist): a URL of that kind will not resolve as a `vcs` source.

## prereleaseType

**Type:** `string`

Prerelease channel this target's releases publish on, as a bare semver prerelease identifier (`next`, `beta`, `rc`). It becomes the released version's prerelease suffix — a channel of `next` releases `1.2.0-next.1` — so the value is held to the shape a semver identifier may take: a letter, then letters, digits and hyphens.

The generated `release-please-config.json` puts the repository's releases on this channel, with release-please's `prerelease` versioning strategy and its GitHub Releases marked as prereleases.

A release on a channel is always a prerelease version. A stable one — from a `Release-As` footer, a retitled release PR or a hand-edited manifest — is refused at every point it could be released: the release PR's version check fails (make it a required status check), the Scalar platform does not cut its tag or GitHub Release, the release workflow fails instead of publishing a stable release the platform cut before it refused them, and every publish stops before anything is uploaded. So nothing is uploaded to a registry's stable line (npm `latest`, a stable PyPI, RubyGems, Maven, NuGet, crates.io or pub.dev version). Go, SwiftPM and Composer read the version from the tag itself, so a stable tag that exists anyway, cut by hand or by the platform before it refused them, is a release there and has to be deleted. Homebrew has no prerelease line, so a CLI on a channel does not publish to its tap at all — no tap update, no tap-token check, and no `brew install` in its README — and the tap stays with the stable line.

Omit it to release on the stable line. On the Scalar platform, a release train promoting to a conventionally named prerelease branch (`alpha`, `beta`, `canary`, `next`, `preview`, `rc`) adopts that branch's name as its channel, so this only has to be set to name a channel the branch does not, or to put a target on a prerelease line while promoting to a branch named something else. The platform writes that channel into the config it generates from; generating without the platform reads only this setting, whatever the branch is named.

**Constraints:** `pattern: ^[A-Za-z][0-9A-Za-z-]*$`

## options

**Type:** `object`

PHP generation options.

### parameterDefaults

**Type:** `"signature" | "server"`

How a service method declares an optional parameter or body field that has a schema `default`. `signature` (the default) uses the default as the PHP argument default, as in `int $limit = 20`, and always sends that value. `server` declares the argument nullable, as in `?int $limit = null`, and sends it only when the caller sets it, so the server applies its own default. The method's docblock notes the default value unless the parameter's description already states it. Required arguments are unaffected. Switching a published SDK between the two changes method signatures, so treat it as a breaking change.

**Default:** `"signature"`

### querySettings

**Type:** `object`

Query string serialization for the PHP SDK only, overriding the SDK-wide `querySettings` key by key: a key set here wins, and a key left out falls back to the top-level value, then to the PHP default (`comma` lists, `brackets` object keys). Use it when the PHP SDK must encode lists differently from the other targets, for example `arrayFormat: indices` (`ids[0]=1&ids[1]=2`) while the other SDKs comma-join. An `application/x-www-form-urlencoded` body follows the formats resolved here too, as it follows the top-level ones, and a multipart array field with no `multipartSettings.arrayFormat` falls back to the `arrayFormat` resolved here, or to the PHP default when that is `spec`. Changing it on a published SDK changes the query strings and form bodies it sends.

#### nestedFormat

**Type:** `"brackets" | "dots"`

Object/nested query serialization strategy.

#### arrayFormat

**Type:** `"comma" | "repeat" | "indices" | "brackets" | "spec"`

Array query serialization strategy: `comma` (`ids=1,2`), `repeat` (`ids=1&ids=2`), `indices` (`ids[0]=1&ids[1]=2`), `brackets` (`ids[]=1&ids[]=2`) or `spec`, which in every target writes each list as its parameter's OpenAPI `style` and `explode` say: repeated by default, comma-joined with `explode: false`, and joined with `|` or a space for `pipeDelimited` and `spaceDelimited`. An empty joined list goes out as the target's `comma` format sends one: as nothing in TypeScript, the CLI, PHP, Go, Dart, Rust, Swift and C++, and as an empty value (`ids=`) in Python, Ruby, C#, Java and Kotlin. When unset, the default depends on the target: TypeScript, Python, Ruby, PHP, C# and Go comma-join every list, Dart comma-joins every list except `pipeDelimited`/`spaceDelimited` ones, Java and Kotlin follow each parameter's `explode` but comma-join a `pipeDelimited`/`spaceDelimited` list, and C++, Swift and Rust follow each parameter's OpenAPI `style`/`explode`. Unless the value is `spec`, a configured format applies to `form` lists only on C++, Rust and Swift, and Go applies one format to every list of a request, so a parameter's `explode` does not change it there.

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
