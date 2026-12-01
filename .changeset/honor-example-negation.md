---
"@scalar/workspace-store": patch
---

Respect forbidden property combinations and excluded enum values when generating examples from schemas. When a numeric enum uses supported oneOf branches, select a value that satisfies exactly one branch and any supported negation.
