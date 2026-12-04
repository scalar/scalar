---
'@scalar/release-notes': minor
---

Make the highlight length configurable, and shorten overlong highlights instead of failing the release.

- Add a per-product `maxHighlightLength` (default 280, 40 to 500) that the response schema and the system prompt both use, and pass it to custom system prompts.
- Add a top-level `maxAttempts` (default 3, 1 to 5).
- When the last attempt fails only because highlights are too long, shorten them deterministically with the new `shortenHighlight` helper and log a warning, instead of failing the release.
- The published `RELEASE_NOTES.json` schema now accepts list items up to 500 characters.
