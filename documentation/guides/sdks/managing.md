# Managing Your SDK

After you [create an SDK](getting-started.md), the dashboard is where you build it, track versions, download artifacts, and manage settings. This page walks through the day-to-day lifecycle. Configuration lives in the [Configuration](configuration.md) guide, and shipping to registries in [Publishing](publishing/overview.md).

<scalar-image
  src="/sdks/sdk-overview.png"
  alt="The SDK overview page showing the active version, targets, and version history"
  size="full">
</scalar-image>

## The overview page

Each SDK opens to an overview with:

- **Name and description**: human-readable metadata used in generated packages. Edit them inline.
- **Active version**: the version currently served from the [registry](../registry/index.md).
- **Namespace**: the registry namespace the SDK is published under.
- **Targets**: every configured language, with its build and GitHub sync status.
- **Version history**: every version and its per-target build status.

## Linking an API

An SDK is generated from an OpenAPI document in your [registry](../registry/index.md). The SDK stays bound to that document, so regenerating picks up the latest API changes. You can re-link the SDK to a different document, or unlink it (which pauses builds until you link one again) from the SDK settings.

## Building

A build generates every configured target from the current OpenAPI document and configuration.

<scalar-steps>
  <scalar-step id="build-trigger" title="Start a build">

Click **Build**, or **Save and Build** after editing the configuration. Scalar generates each target.

  </scalar-step>

  <scalar-step id="build-status" title="Watch the status">

Each target shows a live status: **pending** while it generates, **generated** on success, or **failed**. Open the logs to see the output or the error for a target.

Every build analyzes your API description and configuration before it generates anything, and the [diagnostics](diagnostics.md) report is part of that output. A build that fails your diagnostics settings fails without writing files.

  </scalar-step>

  <scalar-step id="build-sync" title="Builds sync to GitHub">

If a target is [linked to a repository](publishing/github.md), the build pushes to `scalar-generated`, merges into `scalar-next`, and updates the release pull request against your default branch. Merging that release pull request tags the version and creates a GitHub Release; if [publishing is enabled](publishing/overview.md), the same workflow run also publishes it to the registry.

A target set to [promote manually](publishing/github.md#promotion) stops short of that: the build is generated and mirrored to staging, and reaches the production repository when you promote it.

  </scalar-step>
</scalar-steps>

> [!NOTE]
> Every plan includes one SDK target; additional targets start at $150 per month each. When you add a new target on a paid plan, the dashboard shows a cost confirmation before the first build.

## Filter diagnostics

Open the diagnostics panel on the **Config** or **OpenAPI** tab. Use the levels menu, labeled **All levels** by default, to choose which severities to show. Use **Search** to find a message, rule code, suppression key, or location in the API description or config.

Open **Filters** to narrow the results by rule group, whether a finding has a fix, who fixes it, or which SDK target it affects. For example, choose **Only** beside **Warnings** in the levels menu, then turn on **Has fix** to find warnings with an available fix. Review the proposed change on each finding before applying it.

For more on rule codes, fixes, and suppression keys, see the [Diagnostics guide](diagnostics.md).

## Versions

The dashboard keeps a version history of the SDK as it is built and served from the Scalar registry.

- **Create a new version**: draft a new version at a specific semver, targeting a specific API version. The draft does not affect the live SDK until it is built and activated.
- **Version history**: browse every version, draft or built, with per-target status.
- **Active version**: set which version is live in the registry. Consumers and code samples resolve against the active version.
- **Discard a draft**: delete an unbuilt draft without generating it.

The SDK version here controls what the dashboard builds and serves from the Scalar registry. It does not set the version a *package* registry receives. That version is computed by release-please from the commit history of your SDK repository, and the way to set it exactly is to edit the release pull request title. See [Publishing](publishing/overview.md#versioning-and-releases).

## Downloading an SDK

You do not need a GitHub repository to use a generated SDK. From a version's detail page, **Download** the generated artifact for any target to vendor it directly or inspect the output.

## Settings

From the SDK settings — the **General** card on the studio's **Advanced** tab — you can rename the SDK, edit its description and namespace, set its registry visibility to public or private, manage which groups can access a private SDK, and delete the SDK. Renaming changes the display name only; the package names, registry URLs, and slug stay the same. Deleting an SDK removes its versions and registry entries; code already pushed to GitHub or published to a registry is not affected.
