---
"@scalar/workspace-store": patch
---

Generate values that satisfy `allOf` enum and const constraints and preserve required fields contributed to the same nested object. A conflicting `allOf` enum in a required field can suppress the entire generated request, response, or mock example, including when the conflict comes from a shared schema reference.
