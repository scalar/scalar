# @scalar/release-notes

Generate curated release notes from Changesets-style `CHANGELOG.md` files and write a stable `RELEASE_NOTES.json` file, with optional derived Markdown output.

---

Scalar is an open-source API platform for teams who want beautiful developer interfaces without vendor lock-in.

- **[API References](https://scalar.com/products/api-references/getting-started)** — Interactive API documentation from OpenAPI and AsyncAPI specs.
- **[Developer Docs](https://scalar.com/products/docs/getting-started)** — Write in Markdown/MDX, generate API references, sync with two-way Git.
- **[SDK Generator](https://scalar.com/products/sdk-generator/getting-started)** — Type-safe SDKs and CLIs in TypeScript, Python, Go, PHP, Java, and Ruby.
- **[API Client](https://scalar.com/products/api-client/getting-started)** — Open-source, offline-first Postman alternative built on OpenAPI.

20M+ monthly npm installs · 15,500+ GitHub stars · MIT licensed · [scalar.com](https://scalar.com)

---

## Install

Requires Node.js 22.12.0 or later.

```bash
pnpm add -D @scalar/release-notes
```

## CLI

```bash
scalar-release-notes --all --provider anthropic --model claude-sonnet-4-6
```

For a single package without a config file:

```bash
scalar-release-notes \
  --package @example/client \
  --changelog packages/client/CHANGELOG.md \
  --output packages/client/RELEASE_NOTES.json \
  --provider openai \
  --model gpt-4.1-mini
```

## Configuration

Create `release-notes.config.mjs`:

```js
import { defineReleaseNotesConfig } from '@scalar/release-notes'

export default defineReleaseNotesConfig({
  // A built-in provider name: 'anthropic' (default) or 'openai'.
  provider: 'anthropic',
  model: 'claude-sonnet-4-6',
  // Environment variable holding the provider API key.
  // Defaults to ANTHROPIC_API_KEY or OPENAI_API_KEY.
  apiKeyEnv: 'ANTHROPIC_API_KEY',
  // How many times to ask the provider for each note, from 1 to 5. Defaults to 3.
  maxAttempts: 3,
  github: {
    repo: 'owner/repo',
    token: process.env.GITHUB_TOKEN,
    baseBranch: 'main',
    // Set to false to generate from the CHANGELOG alone, with no GitHub API calls.
    pullRequestContext: true,
  },
  products: [
    {
      slug: 'client',
      packageName: '@example/client',
      displayName: 'Example Client',
      description: 'an API client for Example',
      changelogPath: 'packages/client/CHANGELOG.md',
      outputPath: 'packages/client/RELEASE_NOTES.json',
      markdownPath: 'packages/client/RELEASE_NOTES.md',
      // Most highlights a generated note may carry, from 1 to 20. Defaults to 5.
      maxHighlights: 5,
      // Most characters each highlight may carry, from 40 to 500. Defaults to 280.
      maxHighlightLength: 280,
    },
  ],
})
```

For full control over how a provider is created, pass a provider object instead of a name. See [Providers](#providers).

JavaScript, JSON, and TypeScript config files are discovered by name. TypeScript config loading depends on your runtime being able to import `.ts` files, for example through `tsx`.

The published JSON Schema for `RELEASE_NOTES.json` is available at `@scalar/release-notes/schema`.

## Highlight limits

| Option | Where | Default | Range | What it controls |
| --- | --- | --- | --- | --- |
| `maxHighlights` | product | `5` | 1 to 20 | How many highlights a generated note may carry |
| `maxHighlightLength` | product | `280` | 40 to 500 | How many characters each highlight may carry |
| `maxAttempts` | top level | `3` | 1 to 5 | How many times the provider is asked for each note |

Every limit is checked before the first provider call, so a typo fails the run straight away with a message that names the setting.

Each generated note carries at most five highlights by default, which suits a small in-app "What's new" modal. Set `maxHighlights` on a product to allow up to 20 when the notes are shown somewhere with more room, such as a changelog page:

```js
export default defineReleaseNotesConfig({
  products: [
    {
      slug: 'client',
      // ...
      maxHighlights: 10,
    },
  ],
})
```

Each highlight is at most 280 characters by default. Set `maxHighlightLength` on a product to allow up to 500 characters when there is room for more detail, or lower it (down to 40) for a tight layout:

```js
export default defineReleaseNotesConfig({
  products: [
    {
      slug: 'changelog',
      // ...
      maxHighlightLength: 400,
    },
  ],
})
```

Both limits are stated in the default system prompt and enforced when the response is validated, and the default output token budget grows with them so a longer note is not cut off. A custom `prompts.systemPrompt` receives them as `maxHighlights` and `maxHighlightLength`. If it builds on the default prompt, forward them so the model is told the same limits its response is checked against:

```js
import { buildDefaultSystemPrompt, defineReleaseNotesConfig } from '@scalar/release-notes'

export default defineReleaseNotesConfig({
  prompts: {
    systemPrompt: ({ product, ...context }) =>
      [buildDefaultSystemPrompt(product, context), '', 'House style: ...'].join('\n'),
  },
})
```

### Overlong highlights

Models do not count characters reliably, so a highlight sometimes runs a little past the limit. When a response fails validation, the generator sends it back with the error and asks again, up to `maxAttempts` times. If the last response still fails only because one or more highlights are too long, those highlights are shortened instead of failing the run, and a warning logs each original and shortened highlight. Any other problem on the last attempt, such as a missing title or too many highlights, still fails the run.

Shortening is deterministic:

1. Cut at the last clause break (`; `, ` — `, `: `, or `, `) that fits.
2. Otherwise cut at the last word boundary that fits.
3. Otherwise make a hard cut.

Every cut must keep at least half of the limit, so a highlight never shrinks to its first word or two. Characters are counted as Unicode code points, the same way the schema counts them, so an emoji counts as one. A cut never splits a code span, a link, a `[`/`]` or `(`/`)` pair, or `**`, `__` or `~~` emphasis, and never splits a user-perceived character such as an emoji or a flag. A delimiter that is never closed, such as the backtick in ``Don`t``, is treated as plain text.

When no such cut keeps enough, for example because a long link starts early in the sentence, links and emphasis are replaced with their text and the rules run again, then plain code spans (code that holds Markdown or HTML characters, such as `<Tag>` or a `**/*.ts` glob, always stays code). As a last resort the text is cut anyway: a code span the cut opens is closed again, and other delimiters the cut left open are dropped. Trailing punctuation and spaces are trimmed and the highlight ends with a period. Only the highlights that are too long are changed. The same logic is exported as `shortenHighlight(text, maxLength)`.

The published `RELEASE_NOTES.json` schema accepts list items up to 500 characters, the `maxHighlightLength` ceiling, so a note generated with a raised limit still validates when it is written. Anything that renders that file should allow for list items of that length.

## Pull request context

When `github.repo` is configured, every referenced pull request (`#123`) is fetched from the GitHub REST API and its title and description are fed to the provider as extra context. Turn it off to skip those calls and generate from the CHANGELOG alone:

```js
export default defineReleaseNotesConfig({
  github: {
    repo: 'owner/repo',
    pullRequestContext: false,
  },
})
```

Or per run:

```bash
scalar-release-notes --all --no-pull-request-context
```

The flag only turns pull request context off. There is no counterpart that turns it back on for a config that set `pullRequestContext: false`.

## Providers

A built-in provider is selected by name (`'anthropic'` or `'openai'`) in the config or with `--provider`, and is constructed with its defaults. Pass a provider object instead when you need control over how it is built.

`model` and `apiKeyEnv` belong to the provider their own config selects, so switching provider drops them. Passing `--provider openai` ignores the `model` and `apiKeyEnv` of a config that selects Anthropic, whether it names Anthropic or relies on the default. Pass `--model` and `--api-key-env` alongside it to set them for the new provider.

Use Anthropic:

```js
import { createAnthropicProvider, defineReleaseNotesConfig } from '@scalar/release-notes'

export default defineReleaseNotesConfig({
  provider: createAnthropicProvider({
    apiKey: process.env.ANTHROPIC_API_KEY,
    model: 'claude-sonnet-4-6',
  }),
})
```

Use OpenAI:

```js
import { createOpenAIProvider, defineReleaseNotesConfig } from '@scalar/release-notes'

export default defineReleaseNotesConfig({
  provider: createOpenAIProvider({
    apiKey: process.env.OPENAI_API_KEY,
    model: 'gpt-4.1-mini',
  }),
})
```

Use a custom provider:

```js
import { defineReleaseNotesConfig } from '@scalar/release-notes'

export default defineReleaseNotesConfig({
  provider: {
    name: 'internal-agent',
    async generateJson({ systemPrompt, userPrompt }) {
      return callInternalAgent({ systemPrompt, userPrompt })
    },
  },
})
```

A provider object builds itself, so the top-level `apiKeyEnv` does not apply to it. A top-level `model` still does: it is passed to `generateJson`.

The provider can return either a JSON object or a JSON string. The package validates the result before writing `RELEASE_NOTES.json`.

## GitHub Actions

Anthropic:

```yaml
- name: Generate release notes
  run: pnpm scalar-release-notes --all --provider anthropic --model claude-sonnet-4-6
  env:
    ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

OpenAI:

```yaml
- name: Generate release notes
  run: pnpm scalar-release-notes --all --provider openai --model gpt-4.1-mini
  env:
    OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

## Markdown Sync

Regenerate Markdown from JSON without using AI. The config file is still read and its `provider` field still validated, so an unusable `provider` value fails here too:

```bash
scalar-release-notes sync-release-notes-markdown \
  --json packages/client/RELEASE_NOTES.json \
  --markdown packages/client/RELEASE_NOTES.md
```
