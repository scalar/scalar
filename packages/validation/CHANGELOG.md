# @scalar/validation

## 0.6.11

### Patch Changes

- [#11537](https://github.com/scalar/scalar/pull/11537): Speed up OpenAPI ingestion by selecting the coercion branch directly for schema objects with an unambiguous explicit type.

## 0.6.10

### Patch Changes

- [#11527](https://github.com/scalar/scalar/pull/11527): Reduce temporary allocations when coercing objects against multiple union branches.

## 0.6.9

### Patch Changes

- [#11004](https://github.com/scalar/scalar/pull/11004): Support TypeScript 6 builds and compiler API consumers while preserving runtime output and public handler types. Keep Nuxt build tooling on its supported TypeScript 5 compiler.
- [#11004](https://github.com/scalar/scalar/pull/11004): Preserve package output paths and application aliases when building with TypeScript 6.

## 0.6.8

### Patch Changes

- [#11003](https://github.com/scalar/scalar/pull/11003): Choose record union branches by matching values to avoid coercing valid entries through an incompatible branch.

## 0.6.7

### Patch Changes

- [#10559](https://github.com/scalar/scalar/pull/10559): Clean up Biome warnings in package code and tests. Handle rejected debounced callbacks and await streaming writes.
- [#10529](https://github.com/scalar/scalar/pull/10529): Align import and export ordering with the Biome checks.
- [#10520](https://github.com/scalar/scalar/pull/10520): Sort imports and exports to satisfy the Biome checks.
- [#10526](https://github.com/scalar/scalar/pull/10526): Align import and export ordering with the repository CI checks.

## 0.6.6

### Patch Changes

- [#10417](https://github.com/scalar/scalar/pull/10417): Reduce union scoring overhead for literals, arrays, records, and missing optional values while preserving branch selection.

## 0.6.5

### Patch Changes

- [#10315](https://github.com/scalar/scalar/pull/10315): Bound how deep union scoring looks into a value, so `coerce` no longer takes exponential time on recursive unions. `coerce` now also stops at a nesting depth of 1,000 calls instead of overflowing the stack. It leaves deeper values unchanged and logs a warning.

## 0.6.4

### Patch Changes

- [#10212](https://github.com/scalar/scalar/pull/10212): Improve type safety for schema display metadata, schema property merging, deprecated configuration migration, and cyclic test fixtures. Load Vite declarations for raw playground imports.

## 0.6.3

### Patch Changes

- [#9941](https://github.com/scalar/scalar/pull/9941): Republish every package through npm trusted publishing. No functional changes.

## 0.6.2

### Patch Changes

- [#9719](https://github.com/scalar/scalar/pull/9719): docs: update the Scalar platform overview block in the README

## 0.6.1

### Patch Changes

- [#9710](https://github.com/scalar/scalar/pull/9710): Republish so the updated README (with the Scalar platform overview) reaches npm. Also renames the README generator metadata in package.json from `readme` to `scalarReadme`: npm treats a `readme` field as the readme text itself, so affected packages were published with a literal `[object Object]` readme on the registry instead of README.md.

## 0.6.0

### Minor Changes

- [#9262](https://github.com/scalar/scalar/pull/9262): feat(validation): support recursive schemas in validate and coerce

  Add recursive schema support for `validate` and `coerce`: both functions now track visited object–schema pairs so cyclic values (self-referential nodes, mutual `lazy` graphs, cyclic records) terminate instead of overflowing the stack. Nested `intersection` members are validated and coerced recursively, and union branch scoring prefers property-less object schemas over primitives for empty objects.

  Improve `Static` inference for circular schemas via `LazyStatic` and tuple-folding union statics; `union` and `intersection` use lightweight `UnionMember` / `IntersectionMember` constraints so `lazy(() => self)` call sites type-check without hitting depth limits. `coerce` returns `SafeStatic<S>` (precise `Static<S>` for concrete schemas, `any` when `S` is the full `Schema` union). Export `UnionMember` and `IntersectionMember` from the package entry point.

### Patch Changes

- [#9262](https://github.com/scalar/scalar/pull/9262): fix(validation): detect cycles when scoring union branches

  `scoreUnion` (used by `coerce` to pick the best matching `union` branch) now tracks the `(value, schema)` pairs that are live on its call stack and returns a neutral positive score on re-entry. A recursive lazy schema such as `lazy(() => union([object({ child: optional(lazy(() => T)) }), …]))` evaluated against a self-referential value previously caused `scoreUnion` to recurse through `lazy → union → object → property → lazy → …` indefinitely and overflow the stack, contradicting the rest of the cycle-handling work. The marker is cleared in `finally` so sibling union branches that share a schema reference are scored independently.

- [#9262](https://github.com/scalar/scalar/pull/9262): fix(validation): do not leak cycle-detection cache across union branches

  Scope the in-progress `(value, schema)` cache used by `validate` to the live call stack instead of treating it as run-wide memoization. The marker for each pair is now cleared before the call returns, so a shared schema reference that failed in one `union` branch (for example the common `base` in `union([intersection([base, objA]), intersection([base, objB])])`) is re-validated in the next branch rather than short-circuiting to `true` from a stale entry. Cycle detection on self-referential and mutually recursive lazy graphs is unaffected because the marker is still present during recursive descent into the same value.

## 0.5.0

### Minor Changes

- [#9211](https://github.com/scalar/scalar/pull/9211): feat: support default values for coersion

## 0.4.0

### Minor Changes

- [#8844](https://github.com/scalar/scalar/pull/8844): feat: support default values for coersion

## 0.3.2

### Patch Changes

- [#9045](https://github.com/scalar/scalar/pull/9045): chore(validation): include package publish files

## 0.3.1

### Patch Changes

- [#9017](https://github.com/scalar/scalar/pull/9017): chore(validation): include package publish files

## 0.3.0

### Minor Changes

- [#8633](https://github.com/scalar/scalar/pull/8633): feat: support union of object as direct child of intersection brench

## 0.2.0

### Minor Changes

- [#8600](https://github.com/scalar/scalar/pull/8600): feat: first class support for optional and intersection types

## 0.1.0

### Minor Changes

- [#8567](https://github.com/scalar/scalar/pull/8567): feat: initial commit ✨
