# 15. Tools and runtimes compared

Prev: [14. Glossary](14-glossary.md) · Index: [book](README.md)

The repo makes one promise: a workspace import means the same thing to every consumer. This page tests that promise tool by tool, because each one has its own idea of what to read from tsconfig and what to do with `exports` conditions. Everything here was run; versions are in the table.

![Who reads customConditions and paths from tsconfig, and what each tool needs to run on sources.](assets/consumers.svg)

## The matrix

| Consumer (version tested)                      | Reads `customConditions` | Reads `paths`          | To use sources                             |
| ---------------------------------------------- | ------------------------ | ---------------------- | ------------------------------------------ |
| Node 24.24.0 (and 22.24)                       | no                       | no                     | `--conditions=@acme/source`                |
| `tsc` / `tsserver` 6.0.3 / native server 7.0.2 | yes                      | yes                    | automatic                                  |
| tsx 4.23.18                                    | no                       | yes                    | `--conditions=@acme/source`                |
| esbuild 0.28.2 (bundling)                      | no                       | yes                    | `--conditions=@acme/source`                |
| Vite 8.4.6 `vite build` (library mode)         | **yes, automatically**   | **yes, automatically** | nothing to set                             |
| Vitest 5.0.5 (Vite 8.3.5)                      | no                       | no                     | `ssr.resolve.conditions: ["@acme/source"]` |

The practical rule: **a tool that does not read `customConditions` needs the same condition name passed to it**. The name is `@acme/source` everywhere, so it is one string to remember, and the only place it can go wrong silently is Vitest (below).

## Evidence, tool by tool

**Node 24.24.0.** `pnpm check` passes end to end (format, lint, typecheck, test typecheck, tests). `node apps/cli/dist/index.js` and `node --conditions=@acme/source apps/cli/src/index.ts` both print `{ x: 2, y: 4 }`. Without `dist` and without the flag the source run fails with `ERR_MODULE_NOT_FOUND`. A `.ts` file copied into a real `node_modules` is refused (`ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING`), a symlink to a directory outside it runs. A tsconfig `paths` alias fails as on Node 22.

**esbuild 0.28.2.** `esbuild apps/cli/src/index.ts --bundle --platform=node` works when `dist` exists (the `default` condition) and bundles the _built_ output; with `--conditions=@acme/source` it bundles the sources and needs no build. With neither it stops: `Could not resolve "@acme/utils"`. Pointing `--tsconfig` at `tsconfig.base.json` did not change that, so `customConditions` is not read. A `paths` alias resolved when bundling; a transform without `--bundle` left `import … from "@lib/a"` in the output.

**tsx 4.23.18.** `tsx apps/cli/src/index.ts` runs when `dist` exists and fails without it (`ERR_MODULE_NOT_FOUND … dist/index.js`); `tsx --conditions=@acme/source …` runs on sources. `paths` worked.

**Vite 8.4.6.** `vite build` in library mode on `apps/cli/src/index.ts` with **no** `resolve.conditions` and no `dist` bundled `core`, `utils` and `cli` from source. Deleting `customConditions` from `tsconfig.base.json` made the same build fail with `Rolldown failed to resolve import "@acme/utils"`, so Vite 8 (Rolldown) is reading it from tsconfig. It also resolved a tsconfig `paths` alias; deleting the `paths` entry broke it. This is the newer Vite behaviour only: Vitest below uses Vite 8.3.5 and did not do the same in its test runner.

**Vitest 5.0.5.** With the repo's `ssr.resolve.conditions` removed: no `dist` gives `Failed to resolve entry for package "@acme/core"`, and with `dist` built the tests **pass**, against `dist`. A `paths` alias was not resolved until `resolve.alias` repeated it. See [troubleshooting](13-troubleshooting.md#tests-pass-but-they-tested-dist).

**tsc and the language servers.** Both read `customConditions` and `paths`; the editor behaviour is on [page 2](02-typescript.md#checked-against-real-language-servers).

## pnpm 12 and build scripts

Adding `esbuild` to a scratch copy printed `Ignored build scripts: esbuild@0.28.2 … run "pnpm approve-builds"`: pnpm 12 does not run dependency install scripts by default. esbuild still worked because its platform binary arrives as a prebuilt optional dependency, but a tool that relies on a postinstall step would not, so approve builds on purpose when you add one.

## Choosing, given these results

```mermaid
flowchart TD
  q["I run or bundle TypeScript sources"] --> a{"Which tool?"}
  a -->|"tsc, editors"| t["nothing to do<br/>customConditions is read"]
  a -->|"Vite 8 build"| v["nothing to do<br/>reads tsconfig"]
  a -->|"Vitest"| vt["ssr.resolve.conditions<br/>keep it, it is load-bearing"]
  a -->|"Node, tsx, esbuild"| n["pass --conditions=@acme/source"]
```

What was **not** tested: webpack, Rspack, Rollup on its own, Bun and Deno; Vite in dev-server mode (only `vite build`); esbuild's JavaScript API (only the CLI); and the behaviour of any of these in a real CI job.
