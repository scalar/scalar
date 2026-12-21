# Ask AI

Ask AI adds an AI-powered assistant to your documentation site. The assistant searches across all your docs content, combines information from multiple pages, and returns a short, accurate answer.

Ask AI is enabled by default for all Scalar Docs projects. No setup required.

## How it works

When a user asks a question, Ask AI searches through all your published documentation. It can combine information from multiple sources to give a complete answer, even when the answer spans several pages.

## The chat on your site

Ask AI has a message box at the foot of every page. Readers type a question there, or open the chat with the Ask AI button beside your search bar. By default the conversation opens in a panel that floats over the page. Each answer links to the pages it draws on.

<scalar-image
  src="/ask-ai-floating.png"
  src-dark="/ask-ai-floating-dark.png"
  alt="A documentation page with an Ask AI conversation in a panel floating over it, above the message box"
  size="full">
</scalar-image>

While a reader is using the message box, it shows these controls beside the send button:

- **MCP:** Install your docs' [MCP server](#mcp-integration) in Cursor or VS Code, or copy its URL.
- **Chat history:** Open, delete or start a chat. Chats are kept in the reader's browser, and the button appears after the first one.
- **Full screen:** Switch between the floating panel and [full screen](#full-screen).

## Full screen

Set `agent.fullscreen` to `true` in the `siteConfig` object of your `scalar.config.json` file to open conversations in full screen instead of in the floating panel:

```json
// scalar.config.json
{
  "$schema": "https://registry.scalar.com/@scalar/schemas/config",
  "scalar": "2.0.0",
  "siteConfig": {
    "agent": {
      "fullscreen": true
    }
  }
}
```

<scalar-image
  src="/ask-ai-full-screen.png"
  src-dark="/ask-ai-full-screen-dark.png"
  alt="An Ask AI conversation in full screen, covering the page between the sidebar and the table of contents, with a faded preview of the page at the top"
  size="full">
</scalar-image>

In full screen the conversation covers the page and leaves your header, sidebar and table of contents in use. It starts under a faded preview of the page the reader was on, and the preview scrolls away with the conversation.

To go back to the page, readers click **Continue Reading** on the preview, press Escape, or click anywhere outside the conversation. The page is still where they left it. Following a link to another page also closes the conversation, and the message box opens it again.

- **Readers can switch.** The full screen button in the message box changes to the floating panel and back, whichever one your site starts with. The choice is remembered in the reader's browser.
- **On guide pages** the message box is as wide as your text. On API references and on pages built from your own HTML it stays small until a reader uses it.
- **`agent.position`** applies to the floating panel only.

You can also set this in the [Scalar Dashboard](https://dashboard.scalar.com). In your Docs project's settings, open **Agent Scalar** and turn on **Open in full screen**. When you create a Docs project, the **Make it yours** step has the same choice next to **Ask AI**, and its preview shows both.

## AsyncAPI documents

We do not currently support AsyncAPI for Ask AI. [AsyncAPI](../../../asyncapi.md) documents render as API references on your site, but they are not part of the context Ask AI answers from, so it cannot describe your channels or messages.

Need it? Tell us on [GitHub](https://github.com/scalar/scalar/issues/new) or email [support@scalar.com](mailto:support@scalar.com).

## MCP integration

You can connect your docs AI to LLMs like Cursor, Claude Code, Windsurf, and other tools that support Model Context Protocol (MCP). This gives the LLM the full context of your documentation, so it can answer questions about your API and product without you copy-pasting docs into the chat.

Just add /mcp to your Scalar Docs domain. Readers can also install it from the chat, with the **MCP** button in the message box.

### Cursor

Add the following to your `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "scalar-docs": {
      "url": "https://<your-domain>/mcp"
    }
  }
}
```

### Claude Code

Add the MCP server to your Claude Code configuration:

```sh
claude mcp add --transport http scalar-docs https://<your-domain>/mcp
```

### Other MCP clients

Any MCP-compatible client can connect to your docs AI. Point it to:

```
https://<your-domain>/mcp
```

## Configuration

You can configure Ask AI in the [Scalar Dashboard](https://dashboard.scalar.com). Navigate to your Docs project and open the settings to enable or disable the feature, or to adjust its behavior.

Appearance options (the button, its sidebar placement, the position of the floating panel, full screen, and suggested questions) can also be set via `siteConfig.agent` in `scalar.config.json`. See [site config](site-config.md#ask-ai) for the full list of properties.

## Usage tracking

Team Owners and Admins can see how much each Docs project's Ask AI is used, in messages, tokens, and credits, under **Team → Usage** in the [Scalar Dashboard](https://dashboard.scalar.com). The page shows one month at a time. Tool calls through your docs MCP server are listed separately, under **MCP Servers**. Individual conversations and questions are not shown.
