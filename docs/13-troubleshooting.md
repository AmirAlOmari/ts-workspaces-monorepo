# 13. Troubleshooting

Prev: [12. Life of a command](12-life-of-a-command.md) · Next: [14. Glossary and cheat sheet](14-glossary.md) · Index: [book](README.md)

Each entry below was **reproduced in this repo** (TS 7.0.2, Node 22 in the sandbox) unless it says otherwise, and the messages are the real ones with paths shortened. Find your symptom, read the cause, apply the fix.

## Find it fast

| You see                                                | Go to                                                                      |
| ------------------------------------------------------ | -------------------------------------------------------------------------- |
| `TS6305`, "has not been built from source file"        | [TS6305](#ts6305-output-file-has-not-been-built-from-source-file)          |
| `TS6306`, "must have setting composite"                | [TS6306](#ts6306-referenced-project-must-have-composite-true)              |
| `TS6202`, "may not form a circular graph"              | [TS6202](#ts6202-project-references-may-not-form-a-circular-graph)         |
| `TS6307`, "not listed within the file list"            | [TS6307](#ts6307-file-is-not-listed-within-the-file-list-of-project)       |
| Everything builds but dependents rebuild on every edit | [silent missing reference](#no-error-but-dependents-rebuild-on-every-edit) |
| `TS5102` baseUrl, `TS5090` paths                       | [aliases](11-aliases.md#what-paths-does-measured)                          |
| `ERR_MODULE_NOT_FOUND` running Node                    | [Node cannot find a package or dist](#err_module_not_found-from-node)      |
| `pnpm typecheck` fails but code is fine                | [references drift](#pnpm-typecheck-fails-on-sync-refs---check)             |
| `tsc -b` up to date but no `dist`                      | [missing dist](#tsc--b-says-up-to-date-but-dist-is-missing)                |
| Tests pass but nothing was rebuilt                     | [tests tested dist](#tests-pass-but-they-tested-dist)                      |
| esbuild or tsx cannot resolve `@acme/*`                | [esbuild](#esbuild-could-not-resolve-acmeutils)                            |

## TS6305: output file has not been built from source file

```text
packages/utils/src/index.ts(1,33): error TS6305: Output file '.../packages/core/dist/index.d.ts'
has not been built from source file '.../packages/core/src/index.ts'.
```

**Cause.** You compiled a dependant alone (`tsc -p packages/utils/tsconfig.json`) while its referenced project has no output. The import resolves to `core/src` (the source condition), `core` is a referenced project, so the compiler wants `core`'s `.d.ts`, and it does not exist. This is the build boundary working as designed.

**Fix.** Use `tsc -b` (builds dependencies first) instead of `tsc -p`, or run `pnpm build` once. In an editor in live-source mode this error does not appear, because the editor reads the source.

![Resolution: the source condition matches, then the referenced project's d.ts is required](assets/resolution.svg)

## TS6306: referenced project must have composite true

```text
packages/utils/tsconfig.json(10,5): error TS6306: Referenced project '.../packages/core'
must have setting "composite": true.
```

**Cause.** A package's tsconfig does not inherit `composite` (it does not extend `tsconfig.base.json`, or overrides it to `false`).

**Fix.** Extend `../../tsconfig.base.json` and do not override `composite`. A new package should be a copy of `packages/core`.

## TS6202: project references may not form a circular graph

```text
error TS6202: Project references may not form a circular graph. Cycle detected: ...
```

**Cause.** Two packages depend on each other (here produced by making `core` reference `utils`). `sync-refs` generates references from `package.json`, so a cycle in `references` means a cycle in the dependencies.

**Fix.** Move the shared code into a third package that both depend on. There is no flag to allow cycles.

## TS6307: file is not listed within the file list of project

```text
packages/utils/src/bad.ts(1,17): error TS6059: File '.../packages/core/extra.ts' is not under 'rootDir'
  '.../packages/utils/src'. 'rootDir' is expected to contain all source files.
packages/utils/src/bad.ts(1,17): error TS6307: File '.../packages/core/extra.ts' is not listed within the
  file list of project '.../packages/utils/tsconfig.json'. Projects must list all files or use an 'include' pattern.
```

**Cause.** A relative import reached into another package's files (`../../core/extra.ts`) instead of using the package name. The file belongs to no project the importer references.

**Fix.** Import `@acme/core` and export what you need from its `exports`. Never reach into another package's folder.

## No error, but dependents rebuild on every edit

**Cause.** A package imports a sibling but its tsconfig has no reference to it. With the source condition this compiles silently: the sibling's sources become inputs of the importing project. Observed: `utils/tsconfig.tsbuildinfo` listed `../core/src/index.ts`, and `tsc -b --verbose` reported `utils` out of date "because output ... is older than input 'packages/core/src/index.ts'", even for a body-only edit.

**Fix.** `pnpm sync-refs` (declare the dependency as `workspace:*` first). CI's `sync-refs --check` is the safety net. Background in [page 2](02-typescript.md#what-a-missing-reference-does).

## TS2307 after removing a dependency

```text
packages/utils/src/index.ts(1,33): error TS2307: Cannot find module '@acme/core' or its corresponding type declarations.
```

**Cause.** The `workspace:*` entry was removed (and `pnpm install` dropped the symlink) while the code still imports the package.

**Fix.** Restore the dependency or remove the import; then `pnpm sync-refs`.

## `pnpm typecheck` fails on `sync-refs --check`

**Cause.** A `workspace:*` dependency was added or removed and the `references` were not regenerated. The check exits 1 and names the files that would change.

**Fix.** `pnpm sync-refs`, review the tsconfig diff, commit it.

## ERR_MODULE_NOT_FOUND from Node

Two reproduced variants on a checkout with no `dist`:

```text
node apps/cli/src/index.ts
Error [ERR_MODULE_NOT_FOUND]: Cannot find module '.../apps/cli/node_modules/@acme/utils/dist/index.js' imported from .../apps/cli/src/index.ts

node apps/cli/dist/index.js
Error: Cannot find module '.../apps/cli/dist/index.js'
```

**Cause.** Without `--conditions=@acme/source`, imports resolve through `default` to `dist`, which does not exist until you build. The second one is simply an unbuilt app.

**Fix.** `pnpm build`, or add `--conditions=@acme/source` to run sources. The error `Cannot find package '@lib/a.js'` is a different disease: an alias Node cannot see ([page 11](11-aliases.md)).

## `tsc -b` says up to date, but `dist` is missing

**Cause.** `dist` was deleted (or only `tsbuildinfo` was restored from a cache) while `tsconfig.tsbuildinfo` stayed. Observed: `Project 'packages/core/tsconfig.json' is up to date because newest input 'packages/core/src/index.ts' is older than output 'packages/core/tsconfig.tsbuildinfo'`, and `dist` stayed absent. Downstream, Node and tsx then fail with `ERR_MODULE_NOT_FOUND ... dist/index.js`.

**Fix.** `pnpm clean && pnpm build`, or delete the `tsbuildinfo` files too. Never delete `dist` by itself; cache and restore the two together ([6](06-ci.md#fresh-checkout-and-the-compiler-version)).

## Tests pass, but they tested `dist`

**Cause.** Vitest does not read `customConditions` from tsconfig. Without `ssr.resolve.conditions: ["@acme/source"]` in `vitest.config.ts`, imports of `@acme/*` resolve through `default` to `dist`: the run fails if `dist` is missing (`Failed to resolve entry for package "@acme/core"`) and silently tests stale output if it exists.

**Fix.** Keep the condition in the config, and keep a test that fails without it if you change the setup ([5](05-testing.md#pitfalls)).

## esbuild: `Could not resolve "@acme/utils"`

**Cause.** esbuild reads tsconfig `paths` but not `customConditions`, so without a built `dist` it cannot resolve workspace packages.

**Fix.** Pass `--conditions=@acme/source` (or `conditions: ["@acme/source"]` in the API). tsx needs the same flag. Vite 8 needs nothing ([15](15-tools.md)).

## Tests behave differently from the app

Vitest transforms sources, Node does not. A test can pass on code Node rejects. CI runs the CLI from source with plain Node for this reason. If a mock does not take effect, register it before the first import of the mocked module ([page 5](05-testing.md#pitfalls)).

## Only partly reproduced

- The editor shows errors that `tsc -b` does not, or the reverse. The most likely cause is boundary mode with a stopped `pnpm dev`: the language servers were checked and in boundary mode they do not see an unsaved edit in a dependency ([2](02-typescript.md#checked-against-real-language-servers)). A stale TypeScript server is the second suspect; restart it. The VS Code UI itself was not exercised.

## Everything rebuilds after switching TypeScript versions

Not an error: `tsbuildinfo` records the compiler version, so 6.0.3 over 7.0.2 outputs (and the reverse) rebuilds every project; `tsc -b --verbose` says `output for it was generated with version '7.0.2' that differs with current version '6.0.3'`. Keep one build cache per version ([6](06-ci.md#fresh-checkout-and-the-compiler-version)).

## The debugging toolbox

| Question                                                                 | Command                                                                                          |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| Why did this project rebuild?                                            | `tsc -b --verbose`                                                                               |
| Which file did this import resolve to, and which conditions were active? | `tsc -p packages/<name>/tsconfig.json --noEmit --traceResolution` and search for the module name |
| What is the final tsconfig after `extends`?                              | `tsc -p packages/<name>/tsconfig.json --showConfig`                                              |
| Who depends on whom?                                                     | `pnpm ls -r --depth -1`, or the `dependencies` of each `package.json`                            |
| Is the link there?                                                       | `ls -l packages/<name>/node_modules/@acme`                                                       |
| Start clean                                                              | `pnpm clean && pnpm build`                                                                       |

```mermaid
flowchart TD
  s["Something is wrong"] --> a{"Which tool complains?"}
  a -->|"tsc, TSxxxx"| t["tsc -b --verbose<br/>then --traceResolution"]
  a -->|"Node ERR_MODULE_NOT_FOUND"| n{"Is dist built?"}
  n -->|no| b["pnpm build or use the flag"]
  n -->|yes| c["check exports order and conditions"]
  a -->|"Vitest"| v["check ssr.resolve.conditions<br/>and mock order"]
  a -->|"CI only"| ci["pnpm check locally,<br/>then compare cache and TS version"]
```

Next: [14. Glossary and cheat sheet](14-glossary.md).
