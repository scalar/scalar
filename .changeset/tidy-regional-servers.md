---
'@scalar/agent-chat': patch
'@scalar/api-client': patch
'@scalar/api-reference': patch
'@scalar/workspace-store': patch
---

Keep each server selectable when multiple entries share a URL template. Request examples and the API client use the selected entry's server variables. The server picker distinguishes entries by name or expanded URL, and the API Reference passes the resolved URL to `onServerChange` for selections with shared templates.
