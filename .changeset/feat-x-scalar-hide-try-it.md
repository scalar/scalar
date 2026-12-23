---
"@scalar/api-reference": minor
"@scalar/blocks": minor
"@scalar/workspace-store": minor
---

Add `x-scalar-hide-try-it` extension to hide the Test Request button.

Supports three scenarios:

1. **Operation-level only** — hide for a specific operation:
```yaml
paths:
  /sensitive-endpoint:
    get:
      x-scalar-hide-try-it: true
```

2. **Document-level** — hide for all operations at once:
```yaml
x-scalar-hide-try-it: true
paths:
  /any-endpoint:
    get:
      summary: Test Request is hidden for all operations
```

3. **Document-level with operation override** — hide globally, restore per operation:
```yaml
x-scalar-hide-try-it: true
paths:
  /public-endpoint:
    get:
      x-scalar-hide-try-it: false
      summary: Try It Out is restored for this operation
```

Operation-level values always take precedence over the document-level default.
