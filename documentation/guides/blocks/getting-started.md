# Blocks

Blocks are individual pieces of API documentation that you can embed in your own UI. Embed a request snippet, a complete operation, a schema, or extension values.

## Available blocks

| Block                                                   | Import                                    | Usage                                                                                                |
| ------------------------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [Code Example](code-example.md)                         | `@scalar/blocks/code-example`             | JavaScript mounting helper or Vue component for request snippets, with client and example selection. |
| [Operation](operation.md)                              | `@scalar/blocks/operation`                | JavaScript mounting helper or Vue component for a full OpenAPI operation, with interactive examples. |
| [Schema](schema.md)                                     | `@scalar/blocks/schema`                   | JavaScript mounting helper or Vue component for schema properties, constraints, and compositions.    |
| [Specification Extensions](specification-extensions.md) | `@scalar/blocks/specification-extensions` | Vue component for selected extension values, including nested objects and arrays.                    |

The examples below assume a bundler such as Vite that supports package imports and CSS imports.

## Installation

For the JavaScript Code Example, Operation, and Schema helpers, install the block package and the workspace store used to load your API description.
