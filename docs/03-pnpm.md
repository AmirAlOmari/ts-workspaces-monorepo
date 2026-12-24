# 3. pnpm workspaces and resolution

Prev: [2. TypeScript](02-typescript.md) · Next: [4. Toolchain](04-toolchain.md) · Index: [book](README.md)

Why not `paths`? Page [11](11-aliases.md) has the experiments. How a command moves through the repo: [12](12-life-of-a-command.md).

## Workspace

`pnpm-workspace.yaml` lists `packages/*` and `apps/*`. An internal dependency is written `"@acme/core": "workspace:*"`; pnpm symlinks it into the dependant's `node_modules`. Both `scripts/workspace.mjs` and `sync-refs` read the same globs, and the helper supports only `dir/*` and plain `dir` patterns.

pnpm 12 is pinned via `packageManager` (CI uses `pnpm/action-setup`, GitLab uses `corepack enable`). Installing is fast in the benchmark (0.12 s warm vs 0.99 s on pnpm 10), though part of that lead is skipped musl binaries on a glibc host.

## What is on disk after `pnpm install`

pnpm does not copy workspace packages. Each dependant gets a symlink named after the dependency, pointing at the package directory (real output from this repo):

```text
apps/cli/node_modules/@acme/core  -> ../../../../packages/core
apps/cli/node_modules/@acme/utils -> ../../../../packages/utils
packages/utils/node_modules/@acme/core -> ../../../core
```

`packages/core` has no `@acme` entry because it declares no workspace dependencies. Third-party packages (TypeScript, Oxlint, Vitest) live once in the virtual store under the root `node_modules/.pnpm/` and are linked into the packages that declare them.

![pnpm install finds three packages from the workspace globs, then creates a symlink for each workspace dependency.](assets/install-walk.svg)

```mermaid
flowchart LR
  ws["pnpm-workspace.yaml<br/>packages/*, apps/*"] --> inst["pnpm install"]
  lock["pnpm-lock.yaml"] --> inst
  inst --> store[("virtual store<br/>node_modules/.pnpm")]
  inst --> links["per-package node_modules<br/>symlinks to siblings"]
  links --> tsc["tsc"]
  links --> node["Node"]
  links --> vite["Vite and Vitest"]
```

## Resolution without `paths`

![An import of @acme/core goes through the node_modules symlink and the exports conditions; four consumers land on different files.](assets/resolution.svg)

### Seeing the decision

`tsc --traceResolution` prints how the compiler chose. For the `utils` import (TS 7.0.2):

```text
======== Resolving module '@acme/core' from '.../packages/utils/src/index.ts'. ========
Resolving in ESM mode with conditions 'import', 'types', 'node', '@acme/source'.
======== Module name '@acme/core' was successfully resolved to '.../packages/core/src/index.ts' ... ========
```

The active conditions are `import`, `types`, `node` plus our `customConditions` entry. TypeScript walks the `exports` keys in file order and takes the first one that is active, so `@acme/source` must come before `types`. Put it last and the build would read `dist` for dependents and ignore the source.

Where a resolution lands on a _source_ file that belongs to a referenced project, `tsc -b` reads that project's emitted `.d.ts` instead. Skip the build and run `tsc -p` on a dependent alone and you get `TS6305: Output file '.../core/dist/index.d.ts' has not been built from source file '.../core/src/index.ts'`, which is the boundary showing itself ([13](13-troubleshooting.md)).

A sibling import (`import { add } from "@acme/core"`) resolves like any dependency: symlink, then the package's `exports`. The same lookup serves `tsc`, Node, Vite and test runners, so there is no second alias table to keep in sync.

```json
"exports": {
  ".": {
    "@acme/source": "./src/index.ts",
    "types":        "./dist/index.d.ts",
    "default":      "./dist/index.js"
  }
}
```

The **source condition** `@acme/source` comes first:

- Editors and `tsc` get it from `customConditions` in the base config.
- Node uses `--conditions=@acme/source` and runs sources directly with type stripping, no build. CI runs the CLI this way to cover the Node path, and the flag is inherited by child processes.
- Vite and Vitest need `ssr.resolve.conditions: ["@acme/source"]`; a plain `resolve.conditions` is not enough for the test runner.

Keep the name scoped. A bare `source` can pull other packages' raw sources out of `node_modules`.

## Source files Node can run

Node's type stripping needs explicit `.ts` extensions on relative imports and erasable-only syntax (no enums, namespaces, parameter properties). Test files import siblings with `.ts` (allowed by `allowImportingTsExtensions` in `tsconfig.test.json`), which also keeps them runnable under type stripping. Production sources that only consume packages by name need no extension. If a package starts using relative imports, add `rewriteRelativeImportExtensions` so `tsc` emits `.js`. Verified with a relative import `./helper.ts` in `core`'s production source: `tsc -b` emits `import { k } from "./helper.js"` into `dist` (that is `rewriteRelativeImportExtensions`, already set in the base config), `node apps/cli/dist/index.js` and `node --conditions=@acme/source apps/cli/src/index.ts` both run. Writing `./helper` with no extension fails twice: `TS2835: Relative import paths need explicit file extensions ... Did you mean './helper.js'?` from the compiler and `ERR_MODULE_NOT_FOUND` from Node.

## Adding a dependency

`pnpm add --filter @acme/utils @acme/core --workspace`, then `pnpm sync-refs`. Forgetting the second step fails `pnpm typecheck` in CI, as intended.
