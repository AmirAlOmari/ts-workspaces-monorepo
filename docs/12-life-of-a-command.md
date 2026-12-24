# 12. Life of a command

Prev: [11. Aliases](11-aliases.md) · Next: [13. Troubleshooting](13-troubleshooting.md) · Index: [book](README.md)

The earlier pages explain the parts. This page follows five commands through them, so you can see which file each command reads and who decides what. Diagrams are Mermaid, which GitHub and GitLab render in the page; if yours does not, the numbered lists under each one say the same thing.

## `pnpm install`

```mermaid
sequenceDiagram
  actor Dev
  participant pnpm
  participant Disk as node_modules
  Dev->>pnpm: pnpm install
  pnpm->>pnpm: read pnpm-workspace.yaml (packages/*, apps/*)
  pnpm->>pnpm: read pnpm-lock.yaml
  pnpm->>Disk: fill the virtual store (node_modules/.pnpm)
  pnpm->>Disk: symlink each workspace:* dependency into its dependant
  pnpm-->>Dev: done, nothing compiled
```

1. pnpm finds the packages from the globs in `pnpm-workspace.yaml`.
2. The lockfile fixes every third-party version. CI uses `--frozen-lockfile`, so a lockfile that disagrees with a `package.json` fails instead of being rewritten.
3. Third-party packages go to the virtual store and are linked into the packages that declare them; sibling packages become symlinks.
4. Nothing is compiled. A fresh clone after `pnpm install` has no `dist` yet.

## `pnpm build`

`pnpm build` is `pnpm sync-refs && tsc -b`.

```mermaid
sequenceDiagram
  actor Dev
  participant Sync as sync-refs.mjs
  participant TSC as tsc -b
  participant Out as dist and tsbuildinfo
  Dev->>Sync: pnpm build
  Sync->>Sync: read workspace: deps from every package.json
  Sync->>Sync: rewrite tsconfig references if they differ
  Sync->>TSC: start
  TSC->>TSC: follow root references, order by dependency
  loop each project, dependencies first
    TSC->>Out: compare inputs with tsbuildinfo
    alt out of date
      TSC->>Out: compile, write js, d.ts, maps, tsbuildinfo
    else up to date
      TSC->>Out: skip, maybe touch timestamps
    end
  end
  TSC-->>Dev: exit code
```

1. `sync-refs` keeps `references` equal to the declared dependencies, so the order below is the dependency order.
2. `tsc -b` starts at the root `tsconfig.json` (`files: []`, only `references`) and visits every project.
3. For each project it decides between "compile" and "skip" as shown in [page 2](02-typescript.md#how-tsc--b-orders-and-skips-work).
4. The outputs in each package are `dist/*.js`, `*.d.ts`, `*.d.ts.map`, `*.js.map` and `tsconfig.tsbuildinfo`.

`pnpm dev` is the same engine as `tsc -b --watch`: it keeps the graph in memory and recompiles what an edit makes stale.

## `pnpm typecheck`

`node scripts/sync-refs.mjs --check && tsc -b`. The first half never writes: it exits 1 if a `references` array would change, which catches a forgotten `pnpm sync-refs`. The second half is the same build as above. Using it in CI proves that the checked-in references are correct _and_ that the whole graph compiles.

## `pnpm test`

```mermaid
sequenceDiagram
  actor Dev
  participant V as Vitest
  participant Vite as Vite transform
  participant FS as node_modules and exports
  Dev->>V: pnpm test (vitest run)
  V->>V: read vitest.config.ts and find the test files
  V->>Vite: load a test file
  Vite->>FS: import "@acme/core"
  FS-->>Vite: symlink, then exports, condition @acme/source, src/index.ts
  Vite-->>V: transformed source, no build needed
  V->>V: run the tests, report
```

1. The config (`vitest.config.ts`) has one special setting, `ssr.resolve.conditions: ["@acme/source"]`, and the file glob `{packages,apps}/*/src/**/*.test.ts`.
2. A test imports a sibling by name. The resolution is the same lookup `tsc` used, so the test runs against **sources**: you can run `pnpm test` on a clean checkout with no `dist`.
3. Because Vite transforms the files, a test can pass code that plain Node would reject (an import without `.ts`, an enum). That is why CI also runs the CLI straight from source under Node ([6](06-ci.md)).
4. Tests are excluded from the build projects, so type errors inside them appear only in `pnpm typecheck:tests` or `pnpm lint`.

## Running the app, two ways

```mermaid
flowchart LR
  subgraph prod["Production run"]
    b["pnpm build"] --> d["node apps/cli/dist/index.js"]
    d --> r1["each import resolves through default<br/>to dist/index.js"]
  end
  subgraph dev["Source run"]
    s["node --conditions=@acme/source<br/>apps/cli/src/index.ts"] --> r2["each import resolves through @acme/source<br/>to src/index.ts, types stripped by Node"]
  end
```

Both were run for this book with the demo packages and print the same result, `{ x: 2, y: 4 }`. On a checkout with no `dist`, running the source **without** the flag fails with `ERR_MODULE_NOT_FOUND ... @acme/utils/dist/index.js`, because the imports resolve through `default`; and running `dist` without a build fails because the file does not exist. The `exports` order is the whole mechanism.

The source run works through symlinks because Node resolves a symlink to its real path (`packages/utils/src/index.ts`), which is outside any `node_modules` directory. Node refuses to strip types for files that really live inside `node_modules`: a `.ts` file copied into `node_modules/foo/` failed with `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING` (Node 22.24; not re-checked on Node 24). That is why workspace links work and a published TypeScript-only package would not.

![A workspace symlink resolves to a real path outside node_modules and runs; a copied file inside node_modules is refused.](assets/type-stripping.svg)

## Which command when

| You want to                           | Run                              | Why this one                                               |
| ------------------------------------- | -------------------------------- | ---------------------------------------------------------- |
| Check everything before pushing       | `pnpm check`                     | The CI gate, locally                                       |
| See type errors while editing         | the editor, or `pnpm dev`        | Live-source mode needs no build; boundary mode needs `dev` |
| Run tests on a clean checkout         | `pnpm test`                      | Resolves to sources, no build                              |
| Prove packages still compile in order | `pnpm typecheck`                 | Includes the drift check                                   |
| Fix a drift error                     | `pnpm sync-refs`                 | Regenerates `references`                                   |
| Start from nothing                    | `pnpm clean && pnpm build`       | `tsc -b --clean` plus empty `dist` folders removed         |
| Debug a resolution                    | `tsc -p <pkg> --traceResolution` | Prints the conditions and the winning file                 |

Next: [13. Troubleshooting](13-troubleshooting.md).
