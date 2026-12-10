<!--
Generated from scalar-sdk.config.schema.json. Do not edit by hand.

Published at https://scalar.com/products/sdk-generator/configuration/swift, which is where the links to
pages outside this reference resolve.
-->
# Swift

**Minimum version:** Swift 5.9 or newer, on macOS 12, iOS 15, tvOS 15, visionOS 1, or Linux.

> [!NOTE]
> The Swift target is experimental.

Add `swift` under `targets` to generate a Swift SDK package.

```json
{
  "targets": {
    "swift": {
      "packageName": "AcmeAPI",
      "destinations": {
        "production": {
          "repo": "acme/acme-swift"
        }
      },
      "publish": {
        "swiftpm": true
      }
    }
  }
}
```

Setting up publishing: [Swift publishing guide](../publishing/swift.md). How releases are cut: [Publishing](../publishing/overview.md).

## packageName

**Type:** `string`

Swift package name.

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

Swift Package Manager publishing configuration.

### swiftpm

**Type:** `boolean | object`

Publishes the Swift package for Swift Package Manager. `true` publishes with the defaults; an object tunes them.

SwiftPM resolves packages straight from git, so a release is the `vX.Y.Z` tag: there is no registry upload, no secret, and `authMethod` is unused. It records that the tag is the release and adds no workflow: CI and the release-please tag come from linking the repository under `destinations.production`.

#### releaseEnvironment

**Type:** `string`

Release environment name used by generated publishing workflows. It renders as the publish job's `environment:`, so the destination repository's [environment protection rules](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) — required reviewers, wait timers, environment secrets — gate the release. Under OIDC trusted publishing the name must also match the environment registered on the trusted publisher, which is how a registry constrains who in a repository may publish; leave the registry's environment field blank when this is unset, since a publisher that names an environment rejects a run without one. When it is set, the publish job can read that environment's secrets as well as the repository's, and an environment secret takes precedence over a repository secret of the same name.

## prereleaseType

**Type:** `string`

Prerelease channel this target's releases publish on, as a bare semver prerelease identifier (`next`, `beta`, `rc`). It becomes the released version's prerelease suffix — a channel of `next` releases `1.2.0-next.1` — so the value is held to the shape a semver identifier may take: a letter, then letters, digits and hyphens.

The generated `release-please-config.json` puts the repository's releases on this channel, with release-please's `prerelease` versioning strategy and its GitHub Releases marked as prereleases.

A release on a channel is always a prerelease version. A stable one — from a `Release-As` footer, a retitled release PR or a hand-edited manifest — is refused at every point it could be released: the release PR's version check fails (make it a required status check), the Scalar platform does not cut its tag or GitHub Release, the release workflow fails instead of publishing a stable release the platform cut before it refused them, and every publish stops before anything is uploaded. So nothing is uploaded to a registry's stable line (npm `latest`, a stable PyPI, RubyGems, Maven, NuGet, crates.io or pub.dev version). Go, SwiftPM and Composer read the version from the tag itself, so a stable tag that exists anyway, cut by hand or by the platform before it refused them, is a release there and has to be deleted. Homebrew has no prerelease line, so a CLI on a channel does not publish to its tap at all — no tap update, no tap-token check, and no `brew install` in its README — and the tap stays with the stable line.

Omit it to release on the stable line. On the Scalar platform, a release train promoting to a conventionally named prerelease branch (`alpha`, `beta`, `canary`, `next`, `preview`, `rc`) adopts that branch's name as its channel, so this only has to be set to name a channel the branch does not, or to put a target on a prerelease line while promoting to a branch named something else. The platform writes that channel into the config it generates from; generating without the platform reads only this setting, whatever the branch is named.

**Constraints:** `pattern: ^[A-Za-z][0-9A-Za-z-]*$`

## options

**Type:** `object`

Swift generation options.

### preserveUnknownFields

**Type:** `boolean`

Give every generated model an `additionalProperties: [String: JSONValue]` member that keeps the keys the API document does not describe, so a model decoded from a response and encoded back into a request round-trips them unchanged. Off by default: it replaces each model's compiler-synthesized `Codable` conformance with a generated one, which makes a large SDK noticeably slower to compile, and only read-modify-write flows need it — the undecoded response body stays reachable either way. A schema that itself declares `additionalProperties` gets the member whether or not this is set.

**Default:** `false`

## skip

**Type:** `boolean`

When true, the target is not generated.

## readmeTitle

**Type:** `string`

Heading of this target's generated README, overriding the SDK-wide `readme.title`. Plain text: markdown in it is shown as written, not rendered.

## promotion

**Type:** `"automatic" | "manual"`

When a successful build's generated output reaches this target's production destination. `automatic`, the default, pushes every build, which opens a release pull request. `manual` holds each build at the staging playground until you promote it.

This changes when the push happens, never what is generated: a `manual` target still gets the GitHub Actions, release-please configuration, and versioning policy that `destinations.production` turns on. A target with no production destination is never pushed, whatever this is set to.

**Default:** `"automatic"`
