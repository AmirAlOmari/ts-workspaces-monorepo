# 11. Path aliases versus workspace resolution

Prev: [10. Nx](10-nx.md) · Next: [12. Life of a command](12-life-of-a-command.md) · Index: [book](README.md)

The first question of this project was how TypeScript path aliases fit a monorepo. The short answer: **they do not have to**. This page shows what `paths` really does, what breaks, and the one alias mechanism that does work everywhere, with the experiments that back each claim.

## Four things people call an alias

| Mechanism                                                                 | Who reads it                            | Typical use                                                               |
| ------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------- |
| `compilerOptions.paths` in tsconfig                                       | the TypeScript compiler and editor only | `@/utils/x` inside one app, or `@acme/core` pointing at a sibling's `src` |
| A bundler or test-runner alias (`resolve.alias`, a tsconfig-paths plugin) | that one tool                           | the same strings, repeated in tool config                                 |
| `package.json` `"imports"` (subpath imports, keys start with `#`)         | Node, TypeScript, Vite and Vitest       | aliases **inside one package**                                            |
| `workspace:*` dependency plus `exports`                                   | everything that resolves packages       | **between packages**                                                      |

This repo uses the last row between packages and the third row inside a package when one is wanted. It uses no `paths`.

![Five consumers compared: with paths, Node and other tools fail or need extra setup; with workspace and exports, all resolve.](assets/paths-vs-workspace.svg)

## What `paths` does, measured

A scratch project with `"paths": { "@lib/*": ["./src/lib/*"] }` and `import { hi } from "@lib/a.js"` in `src/main.ts` (TypeScript 7.0.2, `module: nodenext`):

1. `tsc` type-checks it and emits JavaScript, exit 0.
2. The emitted `dist/main.js` still contains `import { hi } from "@lib/a.js";`. The compiler never rewrites aliases.
3. `node dist/main.js` fails:

   ```text
   Error [ERR_MODULE_NOT_FOUND]: Cannot find package '@lib/a.js' imported from .../dist/main.js
   ```

4. Running the `.ts` file directly with Node's type stripping fails with the same error, because Node does not read tsconfig.

So `paths` is a promise made to the type checker only. Every other consumer needs its own copy of the table (a Vite alias, a Vitest alias, a bundler plugin, a post-compile rewriter), and the copies drift. For Vitest the same alias fails in a test file: `Error: Cannot find package '@lib/a' imported from .../a.test.ts` (Vitest 5.0.5, tsconfig `paths` only), and it passes once `resolve.alias` repeats the mapping in `vitest.config.ts`. That is the duplicated table in action. Other bundlers and tools were not run.

Two TypeScript 7 details found on the way:

- `baseUrl` is **removed**: `error TS5102: Option 'baseUrl' has been removed`. Old tutorials that start with `baseUrl: "."` do not apply.
- Without `baseUrl`, each `paths` target must start with `./`, otherwise `error TS5090: Non-relative paths are not allowed. Did you forget a leading './'?`.

TypeScript 6.0.3 accepted the same `paths` config (no `baseUrl`) and, given `baseUrl`, stops with `error TS5101: Option 'baseUrl' is deprecated and will stop functioning in TypeScript 7.0. Specify compilerOption "ignoreDeprecations": "6.0" to silence this error.` So an old repo migrates in two steps: silence it on 6, delete `baseUrl` and prefix every `paths` target with `./` before 7.

### Other tools that read `paths`

Not every tool ignores it. Measured (page [15](15-tools.md) has the full matrix): **esbuild 0.28.2** (bundling) and **tsx 4.23.18** (running) honour tsconfig `paths`, and **Vite 8.4.6** `vite build` resolved it with no config; Node and Vitest 5.0.5 did not. But an esbuild _transform-only_ run keeps `import { hi } from "@lib/a"` in its output, so the alias still has to be resolved by whatever runs that output. The support is per tool and per mode, which is exactly the drift the table above warns about.

## Between packages: `workspace:*` and `exports`

This is [page 3](03-pnpm.md#resolution-without-paths). The import is the package name, the symlink gets the compiler and Node to the package, and `exports` with the `@acme/source` condition decides between source and build output. No consumer needs a second table.

## Inside one package: `imports`

When a package wants short internal specifiers (`#internal/scale` instead of `../../internal/scale.ts`), use the `imports` field with the **same source condition**:

```json
"imports": {
  "#internal/*": {
    "@acme/source": "./src/internal/*.ts",
    "default": "./dist/internal/*.js"
  }
}
```

Checked in this repo's real configuration, with a file `packages/core/src/internal/scale.ts` imported as `#internal/scale` from `core`'s `index.ts`:

| Step                                                   | Result                                                                                        |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| `tsc -b` (TS 7.0.2, base config unchanged)             | builds, no new compiler options needed; `dist/internal/scale.js` emitted                      |
| `dist/index.js` keeps the specifier                    | `import { scale } from "#internal/scale"` (Node resolves it through `default`)                |
| `node apps/cli/dist/index.js`                          | works                                                                                         |
| `node --conditions=@acme/source apps/cli/src/index.ts` | works                                                                                         |
| Vitest 5.0.5 with the existing `vitest.config.ts`      | a test in `core` importing the code passes                                                    |
| Edit only `scale.ts`, then `tsc -b --verbose`          | `core` rebuilds, `utils` and `cli` report "up to date with .d.ts files from its dependencies" |
| `pnpm lint` (Oxlint type-aware)                        | clean; a bad `#internal/nope` is reported as TS2307                                           |

Rules: keys must start with `#`; every entry needs a `default` (or another condition Node uses at runtime) pointing into `dist`, or the emitted code breaks in production; keep `@acme/source` first. Oxlint's type-aware pass (`pnpm lint`) accepts files that use `#` specifiers and reports a mistyped one as `TS2307: Cannot find module '#internal/nope'`. Not tried here: `imports` entries that map to another package.

## When a bundler alias is still fine

An application that is only ever built by one bundler (a Vite web app, say) can keep an alias like `@/` inside that app: the bundler is the only runtime consumer. Keep three limits: the alias stays inside one app, it never points into another package, and the type checker and the bundler read the same mapping (one `paths` entry plus one bundler alias, or better, the `imports` recipe above, which needs no plugin). Library packages, scripts and anything run by Node should not use `paths` at all.

## Decision

```mermaid
flowchart TD
  q["I want a short import specifier"] --> a{"Between packages?"}
  a -->|yes| w["workspace:* + exports<br/>(one name per package)"]
  a -->|no| b{"Run by Node, tests or library consumers?"}
  b -->|yes| i["package.json imports (#...)<br/>with the @acme/source condition"]
  b -->|"no, one bundled app"| c["bundler alias is acceptable,<br/>keep it inside that app"]
```

Related: [troubleshooting](13-troubleshooting.md) for the errors above, [glossary](14-glossary.md) for the terms.
