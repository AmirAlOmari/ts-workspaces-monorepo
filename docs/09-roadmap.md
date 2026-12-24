# 9. Roadmap and open questions

Prev: [8. Template](08-bootstrap.md) · Next: [10. Nx](10-nx.md) · Index: [book](README.md)

## Not verified yet

- GitLab CI on a real instance: caches, artifacts, `parallel: matrix` for TS 6.
- GitHub Actions cross-run cache restore (the local behaviour it relies on is verified: [6](06-ci.md#fresh-checkout-and-the-compiler-version)).
- TS 6 language server and VS Code with the TS 7 server.
- `tsc -b --builders`/`--checkers` on wider graphs than the 4-core benchmark.
- Overlap between Oxlint and ESLint rules if a rule is missing.
- Alias recipes for bundlers other than Vitest, and `imports` entries that map to another package ([11](11-aliases.md)).
- Nx's re-export caveat ([10](10-nx.md)); `tsc -b` itself is verified safe.
- Node 24 for the type-stripping and `node_modules` findings (checked on Node 22.24, [12](12-life-of-a-command.md)).
- How GitHub draws the Mermaid diagrams: the nine blocks are recognised as Mermaid by GitHub and parse with Mermaid 11 locally, but the drawing happens in a frame the sandbox could not load.

## Verified since the first version

Moved out of this list after being run: re-exports and early cutoff, relative `.ts` imports in production sources, TS 6 fresh-checkout behaviour, TS version switching on a restored cache, Node refusing type stripping in `node_modules`, `baseUrl` on TS 6 (TS5101) and 7 (TS5102), Vitest and Oxlint with `paths` and `#` imports.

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
