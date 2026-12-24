# 9. Roadmap and open questions

Prev: [8. Template](08-bootstrap.md) · Next: [10. Nx](10-nx.md) · Index: [book](README.md)

## Not verified yet

- GitLab CI on a real instance: caches, artifacts, `parallel: matrix` for TS 6.
- GitHub Actions cross-run cache restore.
- TS 6 language server and VS Code with the TS 7 server.
- `rewriteRelativeImportExtensions` for production sources that use relative imports ([3](03-pnpm.md#source-files-node-can-run)).
- `tsc -b --builders`/`--checkers` on wider graphs than the 4-core benchmark.
- Overlap between Oxlint and ESLint rules if a rule is missing.
- Alias recipes for Vite and Vitest apps when `paths` is already in use ([11](11-aliases.md)); Oxlint's type-aware pass on files that use `#` specifiers.
- Whether `utils` rebuilds when only a type re-exported from deep in the graph changes ([2](02-typescript.md#early-cutoff)).
- Node's refusal to strip types inside `node_modules`, and TS 6 behaviour of `baseUrl` ([11](11-aliases.md), [12](12-life-of-a-command.md)).
- Behaviour after switching the TypeScript version on a restored build cache ([13](13-troubleshooting.md)).

## Ideas to add

- Fold the standalone and test-runner measurements into `bench/run.mjs` ([7](07-benchmarks.md)).
- Coverage with Vitest.
- Package publishing (changesets or similar) and bundling for libraries that ship.
- A second, non-library demo app (HTTP service) and a browser demo for Vitest DOM mode.
- Task caching beyond `tsc -b`: see [10](10-nx.md); Nx for Vitest/lint/codegen targets, Bazel later.
- More animated explainers: a pnpm install walk-through, and a CI cache hit/miss timeline once the GitLab runner is measured ([6](06-ci.md)).
- Pre-commit hook running `pnpm fmt:check` and `pnpm lint`.

Return to the [index](README.md).
