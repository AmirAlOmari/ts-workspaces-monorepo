# 2. TypeScript: references, caching, parallelism

Prev: [1. Overview](01-overview.md) · Next: [3. pnpm](03-pnpm.md) · Index: [book](README.md)

Looking for an error code? Jump to [troubleshooting](13-troubleshooting.md). Terms: [glossary](14-glossary.md).

## Project references

Every package has a `tsconfig.json` with `composite: true` (set in `tsconfig.base.json`), `rootDir: src`, `outDir: dist`, and a `references` list. The root `tsconfig.json` has `files: []` and references every project, so `tsc -b` at the root builds the whole graph in dependency order.

A referenced project is built first; dependents then read its emitted `.d.ts` rather than re-checking its sources. That is the build boundary.

**References are generated.** `scripts/sync-refs.mjs` reads `workspace:` dependencies from each `package.json` and rewrites `references`; `--check` exits 1 on drift (CI uses it through `pnpm typecheck`). A missing reference combined with the source condition fails silently, because the editor finds the source while `tsc -b` does not order the build.

![sync-refs: adding a workspace dependency to package.json, running pnpm sync-refs, and the matching entry appearing in tsconfig references; CI runs sync-refs --check.](assets/sync-refs.svg)

### What a missing reference does

Checked on this repo with TS 7.0.2: delete `utils`'s reference to `core` and `tsc -b` still **succeeds with no message**. The source condition lets `utils` find `core/src/index.ts`, so the compiler quietly makes it part of the `utils` project: the generated `packages/utils/tsconfig.tsbuildinfo` then lists `../core/src/index.ts` as one of its own inputs. Nothing fails, but the boundary is gone: `utils` is rebuilt on every edit to `core`, bodies included, and the early cutoff below no longer applies. This is why the references are generated and `--check` runs in CI.

## How `tsc -b` orders and skips work

`tsc -b` reads the root `references`, follows each project's own `references`, and builds the graph bottom-up. For each project it asks one question, "is my output newer than all my inputs, and are the `.d.ts` files of my dependencies unchanged?" The animation shows a cold run and an immediate second run; the second run does no compiling.

![Run 1 builds core, utils and cli in order and writes tsbuildinfo files. Run 2 finds all three up to date.](assets/build-graph.svg)

You can watch the decision with `tsc -b --verbose`. These lines are real output from this repo (TS 7.0.2, paths shortened):

```text
Project 'packages/core/tsconfig.json' is out of date because output file 'packages/core/tsconfig.tsbuildinfo' does not exist
Building project 'packages/core/tsconfig.json'...
...
Project 'packages/core/tsconfig.json' is up to date because newest input 'packages/core/src/index.ts' is older than output 'packages/core/tsconfig.tsbuildinfo'
```

### Early cutoff

When a dependency is rebuilt, its dependents do not necessarily follow. After a body-only edit to `core`:

```text
Project 'packages/core/tsconfig.json' is out of date because output '...tsbuildinfo' is older than input 'packages/core/src/index.ts'
Building project 'packages/core/tsconfig.json'...
Project 'packages/utils/tsconfig.json' is up to date with .d.ts files from its dependencies
Updating output timestamps of project 'packages/utils/tsconfig.json'...
Project 'apps/cli/tsconfig.json' is up to date with .d.ts files from its dependencies
Updating output timestamps of project 'apps/cli/tsconfig.json'...
```

`core` is compiled, its `.d.ts` comes out identical, so `utils` and `cli` are not compiled; only their timestamps are touched. After an edit that adds an exported function, both dependents rebuild:

```text
Project 'packages/utils/tsconfig.json' is out of date because output '...tsbuildinfo' is older than input 'packages/core/dist/index.d.ts'
Building project 'packages/utils/tsconfig.json'...
Project 'apps/cli/tsconfig.json' is out of date because output '...tsbuildinfo' is older than input 'packages/core/dist/index.d.ts'
Building project 'apps/cli/tsconfig.json'...
```

![Edit 1 changes a body: core rebuilds, its .d.ts hash is unchanged, utils and cli are skipped. Edit 2 changes a signature: the hash changes and both dependents rebuild.](assets/early-cutoff.svg)

The hashes in the animation (`a1f3`, `9c04`) are made up to show the idea; the log lines are not. A dependent reacts to the `.d.ts` files that are part of its own program, and that is not limited to the projects it references: see the next section. Here `cli` rebuilt because it imports `core` itself, not only through `utils`.

### Re-exports and distance

Does a package that only re-exports another's types hide a change from its own dependants? Checked with a scratch package `mid` containing `export * from "@acme/core"` (its emitted `index.d.ts` is that single line, so it never changes) and an app that references `mid` **only**:

- Body-only edit in `core`: `mid` is "up to date with .d.ts files from its dependencies" and the app is not even touched.
- Edit that adds a required field to `Point`: `mid` and the app are both rebuilt, with the log line `out of date because output … is older than input 'packages/core/dist/index.d.ts'`, and the app's compile error (`TS2741: Property 'z' is missing`) is reported.

So with `tsc -b` a re-export does not leave a stale result: `core`'s `.d.ts` is read into the app's program through `mid`, and a change to it makes the app out of date. (The Nx page has a related caveat that is about Nx's input hashing, not about `tsc -b`.)

![app references mid only; mid re-exports core. A body edit stops at core; a type edit rebuilds mid and app and reports the error.](assets/transitive.svg)

### How far an edit travels

The same behaviour on the 40-package benchmark graph, measured by `bench/propagation.mjs` from `tsc -b --verbose` output (edit in `pkg-000`, a layer-0 package with two direct dependants):

![40 packages in 5 layers: cold build wave, a body edit rebuilding 1 project, an API edit rebuilding 3.](assets/propagation.svg)

| Edit in `pkg-000`                                   | Rebuilt | Timestamps only | Untouched |
| --------------------------------------------------- | ------: | --------------: | --------: |
| Body of an exported function                        |       1 |               2 |        37 |
| Signature of that function (new optional parameter) |       3 |               3 |        34 |

An API change rebuilds the package and its direct dependants; their own `.d.ts` files did not change, so the ripple stops one step further down. The raw data is `bench/propagation.json`.

## Incremental caching

`tsc -b` writes `tsconfig.tsbuildinfo` next to each project and skips up-to-date projects. Measured on 40 packages / 1,720 files ([7](07-benchmarks.md)):

| TS    |   cold | nothing changed | body change in a leaf | API change in a leaf |
| ----- | -----: | --------------: | --------------------: | -------------------: |
| 6.0.3 | 8.36 s |          0.32 s |                0.77 s |               1.03 s |
| 7.0.2 | 2.52 s |          0.11 s |                0.20 s |               0.28 s |

![Bar chart of tsc -b timings, TypeScript 6 versus 7, four scenarios.](assets/chart-ts6-vs-ts7.svg)

A body-only change in a dependency does not rebuild its dependents' output in a meaningful way; an API change does. `dist` and `tsbuildinfo` are one cache unit: restoring either alone is useless (see [6](06-ci.md)).

## Parallelism

![Seven projects in four layers: one worker needs 7 units, three workers need 4, the length of the longest chain.](assets/parallel.svg)

Whatever the worker count, the wall time cannot drop below the **critical path**, the longest chain of projects that must build one after another. Wide, shallow graphs gain the most; a tall chain gains nothing. The picture is an illustration, not a measurement.

TypeScript 7 only: `tsc -b --builders N` builds independent projects in parallel and `--checkers N` parallelises checking inside a project. On this 4-core benchmark neither beat the default (2.52 s vs 2.69 s and 2.66 s), so they are not set. Retest on larger or wider graphs before adopting; the default already uses native speed.

## Editor modes

![In live-source mode utils diagnostics update as you type; in boundary mode they update after tsc -b --watch rewrites the .d.ts.](assets/editor-modes.svg)

- **Live-source (default).** The language server follows references to dependency sources, so go-to-definition and unsaved edits propagate across packages.
- **Boundary mode.** Set `"disableSourceOfProjectReferenceRedirect": true` in `tsconfig.base.json` and keep `pnpm dev` running. The editor reads only `.d.ts`; go-to-definition still reaches sources through `declarationMap`, but changes show after the watch rebuild. Use it when an editor slows down on a large graph.

### Checked against real language servers

Both modes were driven over their protocols, with no editor UI: TypeScript 6.0.3's `tsserver` (its JSON protocol) and TypeScript 7.0.2's native server (`tsc --lsp -stdio`, standard LSP). Procedure: open `utils/src/index.ts`, ask for diagnostics and go-to-definition of `add`, then make an **unsaved** edit in `core/src/index.ts` (rename `add` to `addX`) and ask for `utils` diagnostics again, with `dist` already built.

| Server              | Mode                  | Diagnostics in `utils` after the unsaved edit                                    | Go-to-definition of `add`    |
| ------------------- | --------------------- | -------------------------------------------------------------------------------- | ---------------------------- |
| TS 6.0.3 tsserver   | live-source (default) | `TS2724: '"@acme/core"' has no exported member named 'add'. Did you mean 'addX'` | `packages/core/src/index.ts` |
| TS 6.0.3 tsserver   | boundary              | none (the server still reads the old `.d.ts`)                                    | `packages/core/src/index.ts` |
| TS 7.0.2 native LSP | live-source (default) | the same TS2724 error                                                            | `packages/core/src/index.ts` |
| TS 7.0.2 native LSP | boundary              | none                                                                             | `packages/core/src/index.ts` |

In boundary mode the error appears only once the edit is saved and `tsc -b` rewrites `dist` (`pnpm dev` does that). What is **not** covered: the VS Code UI itself and its extension host; it runs these same servers, but that was not exercised.

## Tests and the build

`*.test.ts` files sit beside sources and are excluded from the build projects (`exclude` in each `tsconfig.json`), so `dist` never contains tests. Each package that has tests gets a `tsconfig.test.json` (`noEmit`, not composite, `allowImportingTsExtensions`, `erasableSyntaxOnly`) checked by `pnpm typecheck:tests`. See [5](05-testing.md).

## Rules that keep the boundary honest

- Never hand-edit `references`.
- `exports` is the public surface; do not deep-import `src`.
- tsconfig files stay plain JSON (no comments) because `sync-refs` rewrites them, and Oxfmt ignores them.
