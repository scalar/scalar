<!--
Generated from scalar-sdk.config.schema.json. Do not edit by hand.

Published at https://scalar.com/products/sdk-generator/configuration/csharp, which is where the links to
pages outside this reference resolve.
-->
# C#

**Minimum version:** .NET 8.0 or newer, or any runtime that supports .NET Standard 2.0.

Add `csharp` under `targets` to generate a C# SDK package.

```json
{
  "targets": {
    "csharp": {
      "namespace": "Acme.Api",
      "destinations": {
        "production": {
          "repo": "acme/acme-csharp"
        }
      },
      "publish": {
        "nuget": {
          "authMethod": "oidc",
          "releaseEnvironment": "production"
        }
      }
    }
  }
}
```

Setting up publishing: [C# publishing guide](../publishing/csharp.md). How releases are cut: [Publishing](../publishing/overview.md).

## namespace

**Type:** `string`

Root namespace of the SDK, used exactly as written, such as `Acme.Api`. It also names the project, the assembly and the NuGet package, and wins over `packageName`. Each level is a C# identifier; a level that is a C# keyword, `System`, `Microsoft`, a .NET type name the generated code spells without its namespace, a name ending in `Attribute`, or a last level of `Tests` is rejected.

**Constraints:** `pattern: ^[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*$`, `maxLength: 100`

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

NuGet publishing configuration.

### nuget

**Type:** `boolean | object`

Publishes the .NET package to nuget.org. `true` publishes with the defaults; an object tunes them.

Authenticates with [nuget.org trusted publishing](https://learn.microsoft.com/nuget/nuget-org/trusted-publishing) (OIDC) by default, which still reads the nuget.org profile name from the `NUGET_USER` repository secret. With `authMethod` set to `access-token` it pushes with a [nuget.org API key](https://www.nuget.org/account/apikeys) from the `NUGET_API_KEY` repository secret instead.

#### authMethod

**Type:** `"oidc" | "access-token"`

How the generated release workflow authenticates with the registry.

`oidc` uses the registry's [OIDC trusted publishing](https://docs.github.com/en/actions/concepts/security/openid-connect): the publish job exchanges its GitHub Actions id-token for a short-lived, package-scoped token, so no long-lived credential is stored in the destination repository. It is the default wherever the registry supports it, and requires a trusted publisher registered on the registry naming the destination repository, the workflow file the publish job runs from — `release-please.yml`, the workflow the automated release publishes from (register `sdk-release.yml` as a second publisher only if the manual re-publish workflow is used) — and the `releaseEnvironment` when one is set.

`access-token` publishes with a long-lived token read from a repository secret instead; use it while no trusted publisher is registered yet, then drop the override once one is, unless the registry's own entry says to keep it. Repository secrets live under **Settings → Secrets and variables → Actions** in the destination repository; an environment secret of the same name overrides one there when `releaseEnvironment` is set.

This registry's own `publish.<registry>` entry names the page to register a trusted publisher on, the secret `access-token` reads, any exception to these defaults, and whether `authMethod` applies at all.

#### releaseEnvironment

**Type:** `string`

Release environment name used by generated publishing workflows. It renders as the publish job's `environment:`, so the destination repository's [environment protection rules](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) — required reviewers, wait timers, environment secrets — gate the release. Under OIDC trusted publishing the name must also match the environment registered on the trusted publisher, which is how a registry constrains who in a repository may publish; leave the registry's environment field blank when this is unset, since a publisher that names an environment rejects a run without one. When it is set, the publish job can read that environment's secrets as well as the repository's, and an environment secret takes precedence over a repository secret of the same name.

## packageName

**Type:** `string`

Name of the SDK's root namespace, project, assembly and NuGet package when `namespace` is not set, reduced to one PascalCase identifier, so `Acme.Api` gives `AcmeApi`.

## prereleaseType

**Type:** `string`

Prerelease channel this target's releases publish on, as a bare semver prerelease identifier (`next`, `beta`, `rc`). It becomes the released version's prerelease suffix — a channel of `next` releases `1.2.0-next.1` — so the value is held to the shape a semver identifier may take: a letter, then letters, digits and hyphens.

The generated `release-please-config.json` puts the repository's releases on this channel, with release-please's `prerelease` versioning strategy and its GitHub Releases marked as prereleases.

A release on a channel is always a prerelease version. A stable one — from a `Release-As` footer, a retitled release PR or a hand-edited manifest — is refused at every point it could be released: the release PR's version check fails (make it a required status check), the Scalar platform does not cut its tag or GitHub Release, the release workflow fails instead of publishing a stable release the platform cut before it refused them, and every publish stops before anything is uploaded. So nothing is uploaded to a registry's stable line (npm `latest`, a stable PyPI, RubyGems, Maven, NuGet, crates.io or pub.dev version). Go, SwiftPM and Composer read the version from the tag itself, so a stable tag that exists anyway, cut by hand or by the platform before it refused them, is a release there and has to be deleted. Homebrew has no prerelease line, so a CLI on a channel does not publish to its tap at all — no tap update, no tap-token check, and no `brew install` in its README — and the tap stays with the stable line.

Omit it to release on the stable line. On the Scalar platform, a release train promoting to a conventionally named prerelease branch (`alpha`, `beta`, `canary`, `next`, `preview`, `rc`) adopts that branch's name as its channel, so this only has to be set to name a channel the branch does not, or to put a target on a prerelease line while promoting to a branch named something else. The platform writes that channel into the config it generates from; generating without the platform reads only this setting, whatever the branch is named.

**Constraints:** `pattern: ^[A-Za-z][0-9A-Za-z-]*$`

## options

**Type:** `object`

C# generation options.

### codeStyle

**Type:** `"v1" | "speakeasy"`

Experimental: may change in a later release. Which code style the C# SDK is generated in. `v1` (the default) generates this generator's own SDK shape. `speakeasy` eases moving code written against a Speakeasy SDK; it does not reproduce that SDK's surface. Under it, assigning null to an optional request field leaves it as it was, so a field that was never set is not sent: a body field, a query parameter, a member of a nested model, and an optional body that is not an object. Without it, assigning null to an optional field whose schema admits null sends null (an explicit `null` in a JSON body, an empty value in a query string). A required field still sends the null it is given. An explicit null in a JSON body can still be sent through the raw-data constructor or `FromRawUnchecked`; the generated README shows how. The Speakeasy import does not set this option.

**Default:** `"v1"`

### strongName

**Type:** `object`

Signs the generated assembly with a strong-name key, so the package can be referenced from a strong-named assembly. Consumers on .NET Framework, or building with warnings as errors, cannot load or reference an unsigned assembly from a signed one. Turning signing on or off changes the assembly's identity, so a consumer bound to the old identity has to rebuild: decide it before the first release. The key is yours, and the generator never creates or writes one: commit the `.snk` file to the destination repository at `keyFile`, or store it base64-encoded in a `STRONG_NAME_KEY` secret, which the release workflows write to `keyFile` before building. Without either the SDK still builds, unsigned, but packing it for release fails; the generated CI fails the release PR first, so a release is not tagged without a key (with `publish.nuget.releaseEnvironment` set it only warns, since a pull request run cannot read environment secrets). See the C# publishing guide.

#### keyFile

**Type:** `string`

**Required**

Path of the strong-name key file (`.snk`), relative to the root of the destination repository, for example `Open.snk` or `keys/Sdk.snk`. Directories are separated by `/`, and each segment must start with a letter, digit, `_` or `-` and contain only letters, digits, `.`, `_` and `-`, so the path cannot be absolute, contain `.` or `..`, or pass through a hidden directory.

**Constraints:** `pattern: ^([A-Za-z0-9_-][A-Za-z0-9._-]*/)*[A-Za-z0-9_-][A-Za-z0-9._-]*\.snk$`

#### publicKey

**Type:** `string`

Full public key of `keyFile` in hexadecimal on one line, without spaces: the hex `sn -tp` prints for the key's public half, joined onto one line (not the 16-digit public key token). When set, the generated test project is declared a friend assembly with this key (`InternalsVisibleTo`). When unset, the library declares no friend assembly at all, because a signed assembly can only name a friend by its public key; the generated tests only use the public API, so they still build and run.

**Constraints:** `pattern: ^([0-9A-Fa-f]{2}){96,}$`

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
