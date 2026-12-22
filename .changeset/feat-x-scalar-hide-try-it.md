---
"@scalar/api-reference": minor
"@scalar/blocks": minor
"@scalar/workspace-store": minor
---

Add `x-scalar-hide-try-it` operation extension to hide the Test Request button per operation.

```yaml
paths:
  /sensitive-endpoint:
    get:
      x-scalar-hide-try-it: true
      summary: Try It Out is hidden for this operation
  /normal-endpoint:
    get:
      summary: Try It Out works here as usual
```
