---
"@scalar/blocks": patch
"@scalar/workspace-store": patch
---

Preserve query values containing characters like `&`, `#`, and `+` in generated code samples when `allowReserved` is enabled. Keep existing percent-encoded sequences in code samples and Test Request, and apply reserved expansion to the emitted keys of exploded query objects.
