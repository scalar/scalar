# Automatic Deployment

Docs can automatically publish your documentation whenever changes are merged into your default branch (usually `main`).

Enable automatic deployment and configure which branch triggers it in the [Scalar Dashboard](https://dashboard.scalar.com) under your project settings. Every time you merge changes into your default branch, your documentation will be automatically published.

The setting is stored in your `scalar.config.json` as `publishOnMerge`, so you can also turn it on or off in your repository:

```json
{
  "publishOnMerge": true
}
```

See [Publishing](../configuration/scalar.config.json.md#publishing) for the related preview settings.

If your Docs project references an API document from the Registry, updating that Registry document also triggers the Docs project to publish again. Once your document is in the Registry, your documentation stays up to date automatically.

## Hourly publishing limits

Each team can start up to **5 publishes per UTC hour on a trial** or **200 on a paid plan**. The count resets at the start of the next UTC hour. Dashboard and CLI publishes, preview deployments, Git-triggered builds, retries, and automatic rebuilds from Registry changes share the team's limit.

When a Registry update would rebuild several sites, each site uses one publish. Sites skipped because the team reached its limit keep serving their last successful build. Publish the affected site again after the reset to pick up the update.

## Other Deployment Options

Looking for more control over your deployment process?

- [GitHub Actions](github-actions.md) - Trigger deployments based on specific events
- [Scalar CLI](cli.md) - Deploy from your terminal or any CI/CD environment
