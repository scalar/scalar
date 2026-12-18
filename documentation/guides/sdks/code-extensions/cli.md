# CLI

> [!WARNING]
> Experimental: `targets.cli.codeExtensions` may change in a later release, before it is stable.

A code extension for a generated CLI adds commands of your own, written in TypeScript, that sit beside the generated ones in the same tree. They are not edits to generated files, so a regeneration never conflicts with them (see [Overview](overview.md)).

You write one TypeScript file and name it in the config. Commands, their handlers and the packages they import are code, not config, so the config only says where the file is and what it depends on.

Builds that Scalar runs for you do not take code extensions yet. For now a CLI with code extensions is built with the generator's own command line (`scalar-sdk-generator generate`).

## Configuration

Add `codeExtensions` to the CLI target:

```json
{
  "targets": {
    "cli": {
      "codeExtensions": {
        "implementation": "commands/index.ts",
        "dependencies": {
          "escape-string-regexp": "^5.0.0"
        }
      }
    }
  }
}
```

- **`implementation`** is the file, relative to the extensions folder. It ends in `.ts` and is not a test or declaration file.
- **`dependencies`** lists the npm packages the extension code imports, each with a version constraint. They are merged into the CLI's `package.json`. A package the CLI already depends on (`commander`, `ansis`, `yaml`, `typescript`, `@types/node`, and `ws` and `@types/ws` in a CLI that uses WebSockets) is refused, since the generator owns its version.
- **`dir`** moves the extensions folder out of the CLI repository (see below).

The [configuration reference](../configuration/cli.md#codeextensions) lists every rule for each key.

## Where the extensions folder lives

By default the folder is `extensions/` at the root of the CLI repository, beside the generated `src/`. The generator never writes to it, so it is yours the same way any file you add to the repository is.

Set `dir` to keep the folder beside your Scalar config instead, for example when the config lives in another repository. The path is relative to the config file's directory. Each build copies the folder's files into the CLI repository's `extensions/` byte for byte, so relative imports between them resolve the same way in both places. Test files (`*.test.ts`, `*.spec.ts` and anything under `__tests__/`) stay where they are: they are neither copied nor built into the CLI.

The copied `extensions/` then belongs to the generator, like every other generated file. Each build replaces it with exactly the files `dir` holds: an edit made directly to a copy is overwritten, and a file `dir` no longer has, or one added only to the copy, is deleted. Make your changes in `dir`. The copy carries an `extensions/.scalar-copy` file saying so, which marks the folder as the generator's. If you later drop `dir` to keep the extension code in the CLI repository, the next build deletes that file, and `extensions/` is yours from then on.

A target uses one layout. Setting `dir`, or passing `--code-extensions` (below), while the CLI repository also has an `extensions/` folder holding files but no `.scalar-copy` fails with `CliCodeExtensions/TwoLayouts`, and nothing is deleted. Move those files into `dir`, delete `extensions/` so the generator can copy `dir` there, or drop `dir` and `--code-extensions` to keep the CLI repository's own folder.

Generation fails with one of these codes when it cannot read the folder:

| Code | Cause |
| --- | --- |
| `CliCodeExtensions/MissingFile` | The file `implementation` names does not exist. |
| `CliCodeExtensions/UnsafePath` | A path is absolute, leaves its folder, or uses a reserved folder name, in any letter case. |
| `CliCodeExtensions/Symlink` | The folder is, or contains, a symbolic link. |
| `CliCodeExtensions/TooLarge` | A file is over 1 MiB, the folder is over 20 MiB, or it holds more than 2,000 files and folders. |
| `CliCodeExtensions/TwoLayouts` | `dir` or `--code-extensions` is set and the CLI repository has its own `extensions/` folder: one with files but no `.scalar-copy`. |

## Writing commands

The file exports `generateCommands(cli, runtime)`. The CLI calls it once its generated commands are registered, and each `cli.command(path)` chain adds one command:

```ts
import { type GenerateCommands, parseInteger } from '#cli'

export const generateCommands: GenerateCommands = (cli) => {
  cli
    .command('hello')
    .description('Say hello')
    .option('--name <name>', 'Who to greet')
    .option('--times <count>', 'How many greetings', parseInteger, 1)
    .auth('none')
    .globals('output')
    .example('acme hello --name Ada')
    .action((ctx) => {
      if (ctx.flags.times < 1) ctx.usageError('--times must be at least 1')
      return { greetings: Array(ctx.flags.times).fill(`Hello, ${ctx.flags.name ?? 'world'}`) }
    })

  cli
    .command('widgets first')
    .description('Print the first widget')
    .action(cli.lazy(() => import('./widgets/first')))
}
```

`#cli` is the one supported import from the CLI's internals. It holds the chain, the `Ctx` type, `CliError`, and the `parseInteger` and `parseNumber` parsers. `#sdk` is the embedded SDK's public client, and `#extensions/*` a file in the extensions folder. A command's parent may be a generated group, as `widgets` is above. A path that is already taken fails when the program is built. The exception is a chain that says `.replaces()`: it takes over the generated command at that path, and the SDK method stays. The names of the CLI's own commands (`help`, `completion`, `context`, `environments`, `upgrade`, `uninstall`, `login` and `logout`) are refused as a top-level command or alias, even in a CLI that does not register them.

A command can also join the group the CLI's own sign-in commands hang under. With `targets.cli.credentialStore.commandGroup` set to `"auth"`, `cli.command('auth whoami')` lands beside `auth login`, `auth logout` and `auth status`, in one `auth` group in `--help`, the completions, the man pages and the docs. The group keeps its own description, so `cli.group('auth', …)` is refused, and a path the CLI already uses there, such as `auth status`, fails like any other taken path. Without `commandGroup` the sign-in commands sit at the root, and the built-in `status` is one of them: an extension's own top-level `status` collides with it, so rename it or move the built-in commands into a group. `ctx.session.status()` reads the same saved sign-in `status` prints.

The chain decides what the handler's `ctx` has, and the CLI's own `tsc` checks each handler against its chain:

| Chain | Effect |
| --- | --- |
| `.argument(spec)`, `.option(flags)`, `.requiredOption(flags)` | Typed `ctx.args` and `ctx.flags`. |
| `.option(flags, description, { choices, default })` | `choices` limits a flag that takes a value to those values: anything else is a usage error that lists them, and help, completions and `context` list them too. `ctx.flags` is typed as their union. `default` sets the flag when it is not typed, so `.option('--force', 'Overwrite', { default: false })` is always a boolean. |
| `.auth('required' \| 'optional' \| 'none')` | `ctx.client()`, built with the same credential resolution generated commands use. `none` drops the credential flags. The default is `required`. |
| `.globals('api' \| 'output' \| 'none')` | Which global flags the command accepts. The default is `api`. `--no-input` is accepted in every mode. An `.option()` may reuse a global flag's name: see [Options named like a global flag](#options-named-like-a-global-flag). |
| `.interactive('never' \| 'optional' \| 'required')` | Whether `ctx.prompt` may ask. The default is `never`: a command that does not say otherwise never prompts. |
| `.longRunning()` | `ctx.signal`, aborted on SIGINT or SIGTERM (exit 130 or 143). |
| `.session('read' \| 'write')` | `ctx.session`, to read or store the sign-in. Only in a CLI with `login`. |
| `.exitCode(code, description)` | An exit status the command owns, documented under EXIT STATUS: 1 to 255, and none of 2, 10 to 15, 130 and 143, which the CLI reports itself. |
| `.exitCodeRange(from, to, description)` | A run of exit statuses the command owns, documented as one entry: see [Ranges of exit statuses](#ranges-of-exit-statuses). |
| `.passthrough()` | The words after `--`, handed over literally as `ctx.passthrough`. |

A value the handler returns is printed through `--format`, as generated commands print theirs. `ctx.fail` reports an error through `--format-error`. `ctx.usageError` prints a plain usage message, then a `Run '<binary> <command> --help' for usage.` line, and exits 2; under `--format-error pretty` the message is printed as `[ERROR] <message>`, like the CLI's other usage errors.

Every invocation runs `generateCommands`, including `--help`. Wrap a handler in `cli.lazy` so its module, and whatever it imports, loads only when that command runs. A lazy handler types its `ctx` with `Ctx`:

```ts
import type { Ctx } from '#cli'

export default async (ctx: Ctx<{ client: 'required' }>) => {
  const client = await ctx.client()
  const widgets = await client.widgets.list()
  return widgets[0] ?? null
}
```

A group that only extension code creates, such as `document` for `document validate`, has no description of its own. `cli.group('document', 'Work with API descriptions')` gives it one, shown in `--help`, shell completions and `context`. A generated group takes its description from the config's `resources`, and the CLI's own `auth` group keeps its own, so describing either fails when the program is built, and so do a path that is a command, a group described twice, and a group with no command under it or only hidden ones.

For what the chain cannot express, `cli.program` is the Commander root. Commands added there still appear in help, the man pages and the README.

To start a command, set `targets.cli.codeExtensions` first, then run `scalar-sdk-generator code-extensions add cli "<command path>"`. `-c` names the config (`scalar-sdk.config.json` by default). With `dir`, the stub goes in that folder; without it, in the `extensions/` folder of the CLI repository `-o` names (the current directory by default). It writes a lazy handler stub that compiles. If the extension file is missing, it writes that too, with the command's chain in it. If the file exists, it is left alone and the command prints the chain to add inside `generateCommands`.

### Options named like a global flag

An option may take the name of one of the CLI's global flags, such as `--format` or `--timeout`. The option wins on that command, and the global flag stays available there under a fallback spelling. Every other command keeps the usual name.

| Global flag | On a command whose own option took its name |
| --- | --- |
| `--base-url` | `--request-base-url` |
| `--timeout` | `--request-timeout` |
| `--max-retries` | `--request-max-retries` |
| `--debug` | `--request-debug` |
| `--environment` | `--request-environment` |
| `--format` | `--output-format` |
| `--format-error` | `--output-format-error` |
| `--transform` | `--output-transform` |
| `--transform-error` | `--output-transform-error` |
| `--raw-output` | `--output-raw` |
| A client option `--<name>`, such as a credential | `--client-<name>` |

```ts
cli
  .command('report')
  .option('--format <style>', 'Report style', { choices: ['short', 'long'] })
  .action((ctx) => ({ style: ctx.flags.format, output: ctx.globals['format'] }))
```

Here `acme report --format long --output-format json` prints the report as JSON. `ctx.flags.format` is the option's value (`long`), and `ctx.globals['format']` the global's (`json`). The CLI reads the global from its fallback exactly as it reads it anywhere else, so its environment variable and the config's default still apply. Typed before the command (`acme --format json report`, or `acme tools --format json report` for a command in a group) the flag is the global one. In `cli.flagDefaults`, `format` names the command's own option on that command.

A short flag works the same way, except that the global loses it rather than moving: after `.option('-r, --recursive')` the global `--raw-output` has no `-r` on that command. `--no-input` has no fallback: an option of that name replaces the global one on its command and still turns prompting off.

The fallback appears in the command's `--help` (with "--format on other commands" after its description), its man page, the README, `SKILL.md`, shell completions and `context`. On that command an error names the global by its fallback, as in `pass --client-bearer-auth <value>` for a missing or rejected credential. That includes a value typed between a group and the command (`acme tools --format wide report`), since the CLI passes it on in the command's spelling. A value typed before the first command word belongs to the program, so its error names the usual flag. If the command also declares the fallback spelling, or another global flag already has it, generation fails with a message naming the command and both flags.

### Ranges of exit statuses

A command that lets the caller choose the status it exits with (`--check <exit-code>`, say) declares the statuses as one range instead of one at a time:

```ts
cli
  .command('check')
  .option('--check <exit-code>', 'Status to exit with when the check fails', parseInteger)
  .exitCodeRange(3, 125, 'The check failed; the status is the one --check chose')
  .action(async (ctx) => {
    const problems = await findProblems()
    if (problems.length > 0) ctx.exitCode = ctx.flags.check ?? 3
    return problems
  })
```

The range is one entry, `3–125: The check failed; …`, in `context` (with `through` holding its last status), the man page's EXIT STATUS, the README and `SKILL.md`. After `.exitCodeRange()` the handler's statuses are typed `number`.

The rule:

- Both ends are whole statuses from 1 to 125, and `from` is no larger than `to`. From 126 up, shells and signals give a status a meaning of their own.
- Neither end may be one of the statuses the CLI reports itself: 2 (usage) and 10 to 15 (the request failures).
- A range may span those statuses, but they stay the CLI's: setting `ctx.exitCode` to 12 inside `3–125` fails, and a `CliError` with status 12 exits 1. The documents say which of them a range spans. 1, the generic failure, may sit in a range, as `.exitCode(1, …)` may redescribe it.
- Two ranges of one command may not overlap. A single `.exitCode()` inside a range is allowed: it is the more specific meaning, and is listed on its own as well.

Anything else fails generation with a message naming the command and the range.

## Hooks

The same file can register hooks on `cli`. They run for generated commands and for commands registered with `cli.command`. They never run for `--help`, `--version`, the CLI's own commands (such as `login` and `completion`), or a command added straight on `cli.program`.

```ts
export const generateCommands: GenerateCommands = (cli) => {
  cli.flagDefaults(() => ({
    'widgets list': { format: process.env.ACME_FORMAT },
  }))
  cli.beforeCommand((ctx) => (process.env.ACME_PAUSED ? { exitCode: 9 } : undefined))
  cli.afterCommand((ctx, result) => {})
  cli.onError((ctx, error) => {})
  cli.clientOptions((ctx, options) => ({
    ...options,
    defaultHeaders: { ...options.defaultHeaders, 'X-Client': 'acme-cli' },
  }))
}
```

| Hook | Runs | Effect |
| --- | --- | --- |
| `cli.flagDefaults` | After the command parsed, before its required inputs are checked | Supplies values for inputs the caller left out (see below). |
| `cli.beforeCommand` | Before the command, and before its confirmation prompt | Returning `{ exitCode }` skips the command with that status: 1 to 255, and none the CLI reports itself (2, 10 to 15, 130, 143). |
| `cli.afterCommand` | After a command that succeeded | Receives the value the command produced: `undefined` for a streamed or paged result. The command's output is already written by then, so a hook that throws here is reported as an error after it, with a non-zero exit. |
| `cli.onError` | When a command fails | Observes the error, which is still reported through `--format-error`. A hook that throws does not replace it. |
| `cli.clientOptions` | Whenever an SDK client is built | Adjusts the client options after flags, environment variables and the stored sign-in were resolved, in generated commands and in `ctx.client()`. A credential that arrives as `null` belongs to a security scheme the caller did not select: it stays unset whatever the hook returns. |

### Default values

`cli.flagDefaults` returns defaults keyed by command path, then by input. A default never overrides what the caller gave:

- A flag typed before or after the command name wins, and a repeatable flag is never added to.
- A client option whose environment variable is exported keeps that value.
- A body piped on stdin wins over a default for the same field.
- An object input is taken whole from one source. If the caller supplies any part of it (`--address.city`, the `--address` JSON flag, or the field in a piped body), a default for another part of the same object (`address.zip`) is not merged in, the same way a typed flag replaces a piped object rather than merging with it.
- A positional is filled only when it was not typed. On a `.passthrough()` command, only the words before `--` count.

A default is parsed as a typed value would be, so `"5"` reaches an option declared with `parseInteger` as `5`, and a value the parser rejects is a usage error. A switch takes `true` or `false`, and a negated one such as `--no-sort` is set through its value's key: `{ sort: false }`.

Hooks see credentials, so treat what they receive as secret before logging any of it. The options a `cli.clientOptions` hook receives hold the credentials the CLI resolved, including a token exported in an environment variable. `ctx.globals` holds every flag the caller typed, credential flags among them. For the flags that decide where a request goes and how it is sent (`--base-url`, `--environment`, `--timeout`, `--max-retries`, `--debug`), `ctx.globals` reads exactly what the request uses, so a hook can gate on them. The message of an error an `onError` hook throws is printed as it is. A `cli.clientOptions` hook must return the options: one that returns nothing fails the command with an error naming the hook.

A default cannot supply a credential or a secret flag; use `cli.clientOptions` or the sign-in for those. Nor can it set the CLI's own `--base-url`, `--environment`, `--yes`, `--no-input` or `--debug`: the server, and the sign-in that goes with it, comes from what the caller typed or exported; `--yes` answers a confirmation; and the last two are read before any default applies. An option of the command's own with one of those names, a custom option or a flag generated from the API, is not affected. A path that is not a command, or an input the command does not have, is a usage error (exit 2). The inputs of generated commands are type-checked: their flags, their client options that carry no credential, and global flags such as `--format` and `--timeout`. `--debug` prints each value a default applied and the hook it came from.

## What generation checks

The generator never parses or runs your code while it compiles your API. Before it writes the CLI, it builds and runs a temporary copy of it in separate processes, and fails generation if any step fails:

1. Install the dependencies, your `dependencies` included.
2. Run the CLI's build. Its `tsc` type-checks every extension file except tests.
3. Import the compiled extension file in a fresh process.
4. List the command tree the CLI now has, and run `--help` for the program and for each custom command.

The help, man pages, README, `SKILL.md` and shell completions are then rendered from that live tree, so custom commands are documented beside the generated ones.

Nothing is written to the CLI repository until every step has passed, so a failing build leaves the repository as it was. The copy installs with the lockfile and package-manager config (`.npmrc`, `.yarnrc.yml`, `bunfig.toml`, `pnpm-workspace.yaml`) the repository holds, along with a committed Yarn release and plugins (`.yarn/releases`, `.yarn/plugins`) and patches (`.yarn/patches`, `patches/`). A file those configs name anywhere else, such as an `.npmrc` `cafile`, is not copied. The copy updates a lockfile that a new dependency made stale only there: refresh the repository's own after the run. The copy is deleted afterwards: the generator writes the CLI's sources and leaves installing and building them to the repository's own tooling.

The command tree is recorded in `scalar-sdk.cli-context.json`, at the CLI repository's root, with a hash of everything the build read: the generated sources, your extension files, the dependency constraints, and the repository's lockfile and package-manager config. Commit it with the rest of the build. A later run with the same inputs renders from the recorded tree and skips the install and the build. Without a lockfile, delete the file to build again against a newly published version of a dependency.

For a single run, `scalar-sdk-generator generate --code-extensions <dir>` reads the extensions folder from `<dir>` instead of `dir`. It is copied into the CLI repository's `extensions/` as `dir` is.

With `dir` or `--code-extensions`, `generate --check` writes nothing and compares the CLI repository's `extensions/` with the folder it is copied from. It reports each copy that differs, each file only the copy has, and each file the copy lacks, all of which the next build would undo, and exits with status 1 when there is any. Edit the folder `dir` or `--code-extensions` names instead.
