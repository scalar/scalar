# Start with an agent

Open your codebase in a coding agent, then copy and paste this prompt.

<scalar-prompt title="Create docs for this codebase">

```md
Create a Scalar Docs site for this codebase.

1. Read the codebase and write Markdown guides in `scalar-docs/pages/`. Start with a getting-started guide that explains what the project does, how to install it, and how to run a first example. Describe behavior you can verify from the code.
2. Add `scalar-docs/scalar.config.json` with `"scalar": "2.0.0"`, a site title in `info.title`, and a `navigation.routes` entry for each guide. Use file paths relative to `scalar-docs/`. If the codebase has an OpenAPI document, copy it into that folder and add an `openapi` route for it.
3. Run `npx -y @scalar/cli project check-config scalar-docs/scalar.config.json` from the repository root and fix any errors. From `scalar-docs/`, run `npx -y @scalar/cli project preview --no-open` and give me the local preview URL.
4. If I ask you to publish, confirm the project name and Scalar team with me. Use `npx -y @scalar/cli auth whoami` to check sign-in and `npx -y @scalar/cli auth login` if needed. Let me complete sign-in in my browser. Select the team with `npx -y @scalar/cli team set --team <team-id>`.
5. To publish, create the project with `npx -y @scalar/cli project create --name "<project name>" --json`. Use the returned slug to run `npx -y @scalar/cli project publish --slug <slug>` from `scalar-docs/`, then share the published URL. If my plan does not include publishing, keep the files and share the local preview instead.

Use Scalar's MCP server at `https://mcp.scalar.com/` for reference if it is already connected. The CLI can complete the workflow on its own.
```

</scalar-prompt>
