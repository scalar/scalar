---
'@scalar/blocks': minor
'@scalar/api-reference': patch
---

Add copyable links to nested schema properties, including fields inside array items. Opening a link reveals its collapsed ancestors and selects the linked schema variant. Links into variants with a unique discriminator value or named schema reference keep working when the variants are reordered.
