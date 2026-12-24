# 8. Using this as a template

Prev: [7. Benchmarks](07-benchmarks.md) · Next: [9. Roadmap](09-roadmap.md) · Index: [book](README.md)

## Start a project

1. Copy or template the repo. Rename the `@acme` scope everywhere: package names, `exports` conditions (`@acme/source`), `customConditions`, `vitest.config.ts`, `vite.config.ts`.
2. Delete the demo packages when you no longer need them, or keep `core`/`utils` as shape references.
3. Remove what you do not use, each independently:
   - Vite+: delete `vite.config.ts`, the `vp:*` scripts, the `vp:pack` scripts in packages, the `vite-plus` devDependency, and the `vite-poc` CI job.
4. `pnpm install`, then `pnpm check`.

## Add a package

![Six steps to add a package: folder and package.json, tsconfig, dependencies, pnpm install, sync-refs, check.](assets/add-package.svg)

The steps below were run for this book with a scratch `mid` package and an app that depends on it: `pnpm sync-refs` wrote the new package's references and added both projects to the root `tsconfig.json`, and `tsc -b` built them in order.

1. Create `packages/<name>/` with `package.json` (copy `packages/core`) and a `tsconfig.json` extending `../../tsconfig.base.json`.
2. Declare internal dependencies as `workspace:*`, run `pnpm install`, then `pnpm sync-refs`.
3. If it has tests, add `tsconfig.test.json` (copy `packages/core`) and a `typecheck:tests` script.

## Remove a package

1. Delete the folder, and remove its `workspace:*` entry from every dependant's `package.json`.
2. `pnpm install`, then `pnpm sync-refs`. Checked: deleting a package and running `sync-refs` drops it from the root `tsconfig.json` (`updated tsconfig.json`), and `--check` then passes.
3. If a dependant still imports the removed package, `tsc -b` stops with `TS2307: Cannot find module '@acme/core' or its corresponding type declarations`, which is the signal to fix the import.

## Upgrading

- Pins are exact. Bump them together, then run `pnpm check` and the CI matrix.
- TypeScript: change `typescript` at the root; the CI matrix still tests both lines.
- Oxlint and `oxlint-tsgolint` are paired; upgrade them together and confirm the type-aware run still passes.
- Node: `.nvmrc`, `engines`, and the GitLab image.
- pnpm: `packageManager` only.

## Things to keep true

- `pnpm build` and `pnpm test` work with Vite+ uninstalled: nothing in default sources imports it.
- Tests import `vitest`, not `vite-plus/test`.
