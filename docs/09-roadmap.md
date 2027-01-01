# 9. Roadmap and open questions

Prev: [8. Template](08-bootstrap.md) · Next: [10. Nx](10-nx.md) · Index: [book](README.md)

## Not verified yet

- GitLab CI on a real instance: how the runner stores and restores the two caches, artifacts, `parallel: matrix` for TS 6. (The job script itself was dry-run on Node 24, [6](06-ci.md#what-was-tested-without-a-gitlab-instance).)
- GitHub Actions cross-run cache restore (the local behaviour it relies on is verified: [6](06-ci.md#fresh-checkout-and-the-compiler-version)).
- The VS Code UI and its extension host. The language servers it runs were driven directly and behave as the book says ([2](02-typescript.md#checked-against-real-language-servers)).
- `tsc -b --builders`/`--checkers` on wider graphs than the 4-core benchmark.
- Overlap between Oxlint and ESLint rules if a rule is missing.
- Tools not run: webpack, Rspack, standalone Rollup, Bun, Deno; Vite in dev-server mode; esbuild's JS API ([15](15-tools.md)).
- `imports` entries that map to another package ([11](11-aliases.md)).
- How GitHub draws the Mermaid diagrams: all blocks are recognised as Mermaid by GitHub and parse with Mermaid 11 locally, but the drawing happens in a frame the sandbox could not load.

## Verified since the first version

Moved out of this list after being run: re-exports and early cutoff (`tsc -b`), Nx's re-export caveat (confirmed, stale cache hit), relative `.ts` imports in production sources, TS 6 fresh-checkout behaviour, TS version switching on a restored cache, Node refusing type stripping in `node_modules` (Node 22 and 24), `baseUrl` on TS 6 (TS5101) and 7 (TS5102), Vitest, Oxlint, esbuild, tsx and Vite with `paths` and `#` imports or the source condition, the TS 6 and TS 7 language servers in both editor modes, the GitLab job script on Node 24 with corepack.

## Ideas to add

- Fold the standalone and test-runner measurements into `bench/run.mjs` ([7](07-benchmarks.md)).
- Coverage with Vitest.
- Package publishing (changesets or similar) and bundling for libraries that ship.
- A second, non-library demo app (HTTP service) and a browser demo for Vitest DOM mode.
- Task caching beyond `tsc -b`: see [10](10-nx.md); Nx for Vitest/lint/codegen targets, Bazel later.
- A CI cache hit/miss timeline measured on the real GitLab runner ([6](06-ci.md)).
- Propagation measurements for other shapes (wide, tall, with a hub package) using `bench/propagation.mjs`.
- Pre-commit hook running `pnpm fmt:check` and `pnpm lint`.

Return to the [index](README.md).
