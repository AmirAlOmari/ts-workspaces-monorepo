# 14. Glossary and cheat sheet

Prev: [13. Troubleshooting](13-troubleshooting.md) · Next: [15. Tools](15-tools.md) · Index: [book](README.md)

## Terms

| Term                            | Meaning here                                                                                                                   | Where                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| **Workspace**                   | The set of packages pnpm manages together, listed in `pnpm-workspace.yaml`                                                     | [3](03-pnpm.md)                                       |
| **`workspace:*`**               | A dependency range meaning "the copy of this package inside the workspace"; pnpm links it with a symlink                       | [3](03-pnpm.md)                                       |
| **Virtual store**               | `node_modules/.pnpm`, where pnpm keeps one copy of each third-party package and links it into dependants                       | [3](03-pnpm.md#what-is-on-disk-after-pnpm-install)    |
| **Lockfile**                    | `pnpm-lock.yaml`, the exact versions; CI installs with `--frozen-lockfile`                                                     | [12](12-life-of-a-command.md)                         |
| **`exports`**                   | The `package.json` field that says which file each import of the package resolves to, per condition                            | [3](03-pnpm.md#resolution-without-paths)              |
| **Condition**                   | A key inside `exports` or `imports` (`types`, `default`, `@acme/source`); the first key that is active wins                    | [3](03-pnpm.md)                                       |
| **Source condition**            | The scoped condition `@acme/source` that points at `src`, set in `customConditions` (TypeScript) and `--conditions` (Node)     | [3](03-pnpm.md)                                       |
| **`imports` (subpath imports)** | The `package.json` field behind `#name` specifiers; aliases inside one package                                                 | [11](11-aliases.md)                                   |
| **`paths`**                     | A tsconfig option the type checker alone understands; not used here                                                            | [11](11-aliases.md)                                   |
| **Project**                     | One tsconfig that builds one set of files into one `outDir`                                                                    | [2](02-typescript.md)                                 |
| **`composite`**                 | The tsconfig option that makes a project referenceable: it must list all its files and emit declarations                       | [2](02-typescript.md)                                 |
| **Project reference**           | An entry in `references` saying "build that project first, and read its `.d.ts`"                                               | [2](02-typescript.md)                                 |
| **Build mode (`tsc -b`)**       | The compiler mode that follows references and skips up-to-date projects; `tsc -p` compiles one project only                    | [2](02-typescript.md)                                 |
| **`.d.ts`**                     | The declaration file with a project's public types; what dependants read across the boundary                                   | [2](02-typescript.md)                                 |
| **`declarationMap`**            | `.d.ts.map` files that let go-to-definition jump from a `.d.ts` back to the source                                             | [2](02-typescript.md#editor-modes)                    |
| **`tsbuildinfo`**               | The file `tsc -b` keeps per project to know what it compiled last time                                                         | [2](02-typescript.md)                                 |
| **Early cutoff**                | Not rebuilding dependants when a dependency's `.d.ts` came out unchanged                                                       | [2](02-typescript.md#early-cutoff)                    |
| **Program**                     | The set of files one compiler run reads for a project: its sources plus the `.d.ts` files they import, even through re-exports | [2](02-typescript.md#re-exports-and-distance)         |
| **Timestamps touched**          | `tsc -b` verdict "up to date" that still updates output file times so later runs stay cheap                                    | [2](02-typescript.md#early-cutoff)                    |
| **Condition flag**              | `--conditions=@acme/source` (or the tool's setting) for a tool that does not read tsconfig `customConditions`                  | [15](15-tools.md)                                     |
| **Version stamp**               | The compiler version stored in `tsbuildinfo`; a different version rebuilds everything                                          | [6](06-ci.md#fresh-checkout-and-the-compiler-version) |
| **Critical path**               | The longest chain of projects that must build in sequence; the floor for parallel build time                                   | [2](02-typescript.md#parallelism)                     |
| **Live-source mode**            | Editor default: the language server reads dependency sources                                                                   | [2](02-typescript.md#editor-modes)                    |
| **Boundary mode**               | Opt-in editor mode: the language server reads `.d.ts` only, so it needs `pnpm dev`                                             | [2](02-typescript.md#editor-modes)                    |
| **Drift**                       | `references` that no longer match the declared dependencies; `sync-refs --check` detects it                                    | [2](02-typescript.md)                                 |
| **Type stripping**              | Node removing type annotations at load time, so it can run `.ts` files without a compiler                                      | [3](03-pnpm.md#source-files-node-can-run)             |
| **Standalone / `vp:*`**         | The default tool scripts versus the opt-in Vite+ script set                                                                    | [4](04-toolchain.md)                                  |

## Commands

| Command                                    | Does                                                 |
| ------------------------------------------ | ---------------------------------------------------- |
| `pnpm install`                             | link packages, fill the store; compiles nothing      |
| `pnpm build`                               | `sync-refs`, then `tsc -b`                           |
| `pnpm dev`                                 | `tsc -b --watch`                                     |
| `pnpm typecheck`                           | `sync-refs --check`, then `tsc -b`                   |
| `pnpm typecheck:tests`                     | type-check the test files per package                |
| `pnpm lint`, `pnpm fmt`, `pnpm fmt:check`  | Oxlint (type-aware), Oxfmt                           |
| `pnpm test`, `pnpm test:watch`             | Vitest, against sources                              |
| `pnpm check`                               | format check, lint, typecheck, test typecheck, tests |
| `pnpm sync-refs`                           | regenerate `references`                              |
| `pnpm clean`                               | `tsc -b --clean` and remove empty `dist` folders     |
| `node --conditions=@acme/source <file.ts>` | run a source file with Node, no build                |
| `tsc -b --verbose`                         | explain every skip and rebuild                       |

## Files at a glance

| File                    | One line                                                              |
| ----------------------- | --------------------------------------------------------------------- |
| `pnpm-workspace.yaml`   | which folders are packages                                            |
| `tsconfig.base.json`    | shared compiler options, including `composite` and `customConditions` |
| `tsconfig.json` (root)  | `files: []` plus a reference to every project                         |
| `<pkg>/tsconfig.json`   | `rootDir`, `outDir`, `include`, generated `references`                |
| `<pkg>/package.json`    | `exports`, `workspace:*` dependencies                                 |
| `scripts/sync-refs.mjs` | the generator and its `--check`                                       |
| `vitest.config.ts`      | the source condition for tests                                        |

## Error codes

| Code            | Meaning                                                | Details                                                                               |
| --------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| TS6305          | a referenced project's output does not exist yet       | [13](13-troubleshooting.md#ts6305-output-file-has-not-been-built-from-source-file)    |
| TS6306          | a referenced project is not `composite`                | [13](13-troubleshooting.md#ts6306-referenced-project-must-have-composite-true)        |
| TS6202          | circular references                                    | [13](13-troubleshooting.md#ts6202-project-references-may-not-form-a-circular-graph)   |
| TS6307 / TS6059 | a file is outside the project's `include` or `rootDir` | [13](13-troubleshooting.md#ts6307-file-is-not-listed-within-the-file-list-of-project) |
| TS5102          | `baseUrl` was removed in TypeScript 7                  | [11](11-aliases.md#what-paths-does-measured)                                          |
| TS5090          | a `paths` target needs a leading `./`                  | [11](11-aliases.md#what-paths-does-measured)                                          |

Return to the [index](README.md).
