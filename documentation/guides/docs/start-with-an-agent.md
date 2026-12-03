# Start with an agent

Use a coding agent such as Claude or Cursor to create a Scalar Docs project from an existing codebase. Scalar gives you a prompt that carries the site's appearance settings and the steps for creating and publishing the project.

## Get the prompt

1. Open **Docs** in the [Scalar Dashboard](https://dashboard.scalar.com/docs) and start a new project.
2. Name the project and choose **Start with an agent**.
3. In **Make it yours**, choose your theme, layout, and navigation, then click **Continue**.
4. In **Hand it to your agent**, click **Copy prompt**. Open your codebase in your coding agent and paste the prompt there.

## Create and publish the project

The agent uses the Scalar CLI to check your sign-in, select the team shown in the prompt, and create the project. If the CLI asks you to sign in, complete the sign-in in your browser when prompted. The agent can use Scalar's MCP server if you already connected it. The CLI covers the whole workflow on its own.

The agent creates a `scalar-docs/` folder with your `scalar.config.json` and Markdown pages based on the codebase. If the codebase includes an OpenAPI document, the prompt asks the agent to add it as an interactive API reference. The agent validates the configuration and publishes the folder. Open the published URL to review the site, or continue editing the files in the Scalar editor.

## Preview locally

If your plan does not include publishing, keep the generated folder and run the preview command locally from the repository root.

```bash
cd scalar-docs
npx @scalar/cli project preview
```

See [Deploy with the CLI](deployment/cli.md) when you're ready to publish the project.
