# Code Extensions

> [!WARNING]
> Experimental: code extensions are available for the CLI target only, and only in builds you run with the generator's own command line (`scalar-sdk-generator generate`); builds Scalar runs for you do not take them yet. They may change in a later release before they are stable.

Code extensions add your own code to a generated SDK or CLI through entry points the generator declares, instead of through edits to the generated files. You write the code in a folder of its own, name it in your Scalar SDK config, and the generator wires it in and checks it with the target's own build. A regeneration never touches it, so it never conflicts.

## Code extensions or custom code

There are two ways to add your own code: code extensions, and [custom code](../custom-code/overview.md).

| | Code extensions | Custom code |
| --- | --- | --- |
| How | Code in its own folder, loaded through a declared entry point | Edits to the generated files, committed to the integration branch |
| What it can change | What the entry points expose, such as new CLI commands and hooks | Anything in the repository |
| On regeneration | Rebuilt and type-checked against the new output; never conflicts | Three-way merged; can conflict where the generated code changed |
| Targets | CLI | Every target linked to a GitHub repository |

## Targets

- [CLI](cli.md): commands of your own beside the generated ones, plus hooks into the CLI runtime.
