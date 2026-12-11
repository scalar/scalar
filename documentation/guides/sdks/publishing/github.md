# GitHub Repositories

Each target can be linked to its own GitHub repository. Once linked, every build syncs to that repository, and merging the release pull request is what triggers [publishing](overview.md). Linking a repository is the prerequisite for publishing, but it is useful on its own: it gives every generated SDK a home, a review step, and a history.

## Connect a repository

Linking happens per target, so a TypeScript and a Python SDK can live in separate repositories.

<scalar-image
  src="/sdks/github-connect.png"
  alt="The Git settings panel for a target before linking, with organization and repository selectors"
  size="full">
</scalar-image>

<scalar-steps>
  <scalar-step id="gh-install" title="Authorize the Scalar GitHub app">

The first time you connect, GitHub asks you to install the Scalar app and grant it access to the repositories you want to use. Scalar only needs to read and write repository contents and open pull requests.

  </scalar-step>

  <scalar-step id="gh-select" title="Select the organization and repository">

Open the target, then under **Git settings** choose the **Organization** and **Repository** to push the generated SDK to.

  </scalar-step>

  <scalar-step id="gh-connect" title="Connect">

Click **Connect repository**. From now on, every successful build pushes the generated SDK to this repository.

  </scalar-step>
</scalar-steps>

## How syncing works

Builds never commit straight to your default branch. The repository follows a three-branch flow that Scalar manages together with the generated workflows, all of which run on the default `GITHUB_TOKEN`. The only extra GitHub token you may need is `HOMEBREW_TAP_TOKEN`, for a CLI that updates a Homebrew tap in another repository. Registry and signing credentials are separate repository secrets, not GitHub tokens: see [Adding repository secrets](#adding-repository-secrets).

<scalar-image
  src="/sdks/github-linked.png"
  alt="A linked target showing the connected repository, default branch, publish toggle, and synced versions"
  size="full">
</scalar-image>

- **`scalar-generated`** (renamable with `generatedBranch`) holds pristine generator output. Scalar pushes here; you never commit to it.
- **`scalar-next`** (renamable with `integrationBranch`) holds that output merged with your custom code. This is where you commit your own changes, directly or through pull requests, and where Scalar merges each regeneration.
- **The default branch** (`main` unless you configure otherwise) only ever receives released states. Scalar keeps a **release pull request** open from `scalar-next` against it, so the diff you review is the entire pending release. Merging that pull request is what releases and publishes the version.
- **`scalar-merge-conflict`** carries a regeneration that could not be merged cleanly; it arrives as a pull request for you to resolve.

**Synced versions**: the target lists each SDK version next to the pull request and commit that delivered it, so you can trace a published version back to its build.

> [!NOTE]
> Linking only controls where generated code goes. Turn on **Publish to \<registry\> on merge** (or add a `publish` block to the target) to also push the package to its registry. See [Publishing](overview.md).

## Promotion

A target's pipeline card has a **Staging** row and a **Production** row. Staging is the target's [preview build](../managing.md#preview-builds): its latest build, stored in the Scalar registry. **View code** opens it. Production is the repository you linked.

By default every successful build reaches production on its own: it pushes to `scalar-generated`, merges into `scalar-next`, and updates the release pull request. Set a target to promote **manually** and that last part waits for you.

A manual target still builds on every change, and the newest build waits in **Staging**. Nothing is pushed to your repository until you click **Promote to production**.

Use it when generated output should be reviewed before it lands in your repository, or when you want to decide the moment a release pull request opens.

### Choosing the mode

<scalar-steps>
  <scalar-step id="promotion-connect" title="When you connect a repository">

**Promote manually** sits under the organization, repository and default branch in the connect form. Leave it off for automatic promotion.

  </scalar-step>

  <scalar-step id="promotion-settings" title="Or later, from repository settings">

Open the target, select **Configure** on the Production row, and flip **Promote manually**. The change takes effect immediately; it is not tied to a new version.

  </scalar-step>
</scalar-steps>

### Promoting a build

A build waiting in staging shows **Promote to production** on the **Staging** row. Promoting pushes that build's generated output to `scalar-generated`, merges it into `scalar-next`, and opens the release pull request — exactly what an automatic build does, at a time you choose. Your custom code on `scalar-next` is preserved either way.

The pipeline card only ever offers the newest build, and the action clears once you have promoted it, so an older build cannot be pushed over one production already has. The version history offers each staged build on its own row, and warns you when the one you picked has been superseded by a newer build.

### Switching back to automatic

Turning **Promote manually** off ships the build already waiting, so production catches up instead of skipping it. Every build after that pushes on its own again.

> [!NOTE]
> Unlinking a repository clears the promotion mode along with the rest of the link, so a repository you connect later starts out on automatic promotion.

### Configuration equivalent

```json
{
  "targets": {
    "typescript": {
      "promotion": "manual"
    }
  }
}
```

| Property | Type | Description |
| -------- | ---- | ----------- |
| `promotion` | `"automatic" \| "manual"` | When this target's builds reach its production repository. `manual` holds each build at staging until it is promoted. Defaults to `automatic`, which is also what an absent key means. |

## Your custom code is preserved

You can edit generated files in your repository on `scalar-next`. Scalar performs a three-way merge on every regeneration, so your changes are carried forward into the next release pull request instead of being overwritten. Review it as usual; only genuine conflicts need your attention. See [Custom Code](../custom-code/overview.md).

## Repository prerequisites

- Branch protection on `scalar-next` and the default branch must allow the Scalar app to push, or be left unprotected. The default branch only ever advances by merging a release pull request, and `scalar-next` receives each released state back from the Scalar app.
- If a ruleset restricts creating tags (for example a `v*` tag rule with *Restrict creations*), add the Scalar app to that ruleset's bypass list. The Scalar app creates every release tag and GitHub Release; while a ruleset blocks it, a merged release pull request gets no tag, Release, or publish. Once the app is allowed through, the release is cut on the next push to `scalar-next` or the default branch.
- The release workflow runs at the release tag. A GitHub environment the publish job uses has to admit `v*` tags: *Protected branches only* never admits a tag, so choose *Selected branches and tags* and add a `v*` tag rule. A published release also starts every other workflow in the tagged commit that runs on `release` or on a tag push, so remove any left over from a previous release setup, or it publishes each release a second time.
- No Actions settings changes are required. The generated workflows declare their own permissions, and none of them opens a pull request, so *Allow GitHub Actions to create and approve pull requests* can stay off.

## Repository configuration

Linking from the dashboard sets the target's `destinations` in your SDK configuration. You can also set it directly:

```json
{
  "targets": {
    "typescript": {
      "destinations": {
        "production": {
          "repo": "acme/acme-typescript",
          "branch": "main"
        }
      }
    }
  }
}
```

| Property | Type | Description |
| -------- | ---- | ----------- |
| `repo` | `string` | The `owner/repo` the generated SDK is pushed to. |
| `branch` | `string` | The repository's default branch, which releases are promoted to. Defaults to `main`. |
| `integrationBranch` | `string` | The branch where generated output is combined with your custom code. Defaults to `scalar-next`. |
| `generatedBranch` | `string` | The branch pristine generator output is pushed to before it is merged into the integration branch. Defaults to `scalar-generated`. It cannot be the default branch or the integration branch. |

## Adding repository secrets

[OIDC trusted publishing](overview.md#authentication) needs no secrets, with two exceptions: NuGet's OIDC login reads your profile name from `NUGET_USER`, and npm and crates.io only accept a trusted publisher for a package that already exists, so their first release uses a token secret (pub.dev likewise, whose first version is published by hand with `dart pub publish`). Token-based publishing, Maven Central's GPG signing, and a C# strong-name key you choose not to commit (`STRONG_NAME_KEY`, see [Strong naming](csharp.md#strong-naming)) store credentials as secrets on the SDK repository. The generated workflows read them by exact name, so the name has to match.

<scalar-steps>
  <scalar-step id="secret-open" title="Open the repository's Actions secrets">

In the SDK repository on GitHub, go to **Settings → Secrets and variables → Actions**.

  </scalar-step>

  <scalar-step id="secret-new" title="Create a new secret">

Select **New repository secret**.

  </scalar-step>

  <scalar-step id="secret-add" title="Name it exactly and paste the value">

Enter the **Name** the workflow expects (for example `NPM_TOKEN`) and paste the value, then **Add secret**. Each registry's guide (see [Package Registries](registries.md)) lists the exact name, and, where there is one, the other name the workflow also accepts, so a repository that already stores a credential under a common name from another generator (`PYPI_TOKEN`, `GEM_HOST_API_KEY`, `HOMEBREW_TAP_GITHUB_TOKEN`, …) needs no new secret.

  </scalar-step>
</scalar-steps>

> [!NOTE]
> Secrets are scoped to the repository. If you publish several targets from one repository, add each registry's secret to that same repository.

## Unlink a repository

To stop syncing, open the target, select **Configure** on the Production row, and use **Unlink**. Builds stop pushing to GitHub until you reconnect. Code already in the repository, and anything already published, is left untouched.
