# Monorepo blueprint book

A reusable starting point for TypeScript projects: pnpm workspaces for linking, TypeScript project references for building, a standalone toolchain on top. This book holds the reasoning and the measurements behind the repo. Each page links to the next one.

| Page                                                                | Read it for                                                                |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [1. Overview and decisions](01-overview.md)                         | The shape of the repo and every decision already made                      |
| [2. TypeScript: references, caching, parallelism](02-typescript.md) | How `tsc -b` works here, TS 6 vs TS 7, editor modes                        |
| [3. pnpm workspaces and resolution](03-pnpm.md)                     | `workspace:*`, `exports`, the source condition, why no `paths`             |
| [4. Toolchain: standalone default, Vite+ opt-in](04-toolchain.md)   | Oxlint, Oxfmt, `tsc -b`, versus `vp`; the diff, pros and cons, where to go |
| [5. Testing: Vitest](05-testing.md)                                 | Which runner when, the pitfalls, why the Node runner was dropped           |
| [6. CI](06-ci.md)                                                   | GitHub Actions and GitLab, caching, what stays untested                    |
| [7. Benchmarks](07-benchmarks.md)                                   | Measured numbers and how to rerun them                                     |
| [8. Using this as a template](08-bootstrap.md)                      | Start a project, add a package, upgrade tools                              |
| [9. Roadmap and open questions](09-roadmap.md)                      | What was not verified, what to add next                                    |
| [10. `tsc -b` versus Nx](10-nx.md)                                  | Task runner and remote cache against project references, measured          |
| [11. Path aliases versus workspace resolution](11-aliases.md)       | What `paths` does, what breaks, the `imports` recipe, with experiments     |
| [12. Life of a command](12-life-of-a-command.md)                    | `install`, `build`, `typecheck`, `test` and a Node run, step by step       |
| [13. Troubleshooting](13-troubleshooting.md)                        | Error codes and symptoms with reproduced causes and fixes                  |
| [14. Glossary and cheat sheet](14-glossary.md)                      | Terms, commands, files, error codes on one page                            |
| [15. Tools and runtimes compared](15-tools.md)                      | Node, tsx, esbuild, Vite, Vitest: what each reads from tsconfig, measured  |

## About the diagrams

Most pages carry an animated diagram (`docs/assets/*.svg`) and some carry a Mermaid diagram. How they behave:

- **Animated SVGs** are plain image files with CSS animation, no scripts, so they play inside GitHub and GitLab pages, in browsers and on phones (iOS Safari included). Each loops by itself; there is nothing to click.
- **Reduced motion:** if your system asks for reduced motion the animation stops and the picture shows its final, fully labelled state. Every diagram is also described in the text around it.
- **Mermaid blocks** are drawn by GitHub and GitLab. In a viewer that does not render Mermaid you see the source, which reads as a plain list of edges.
- **Charts** use the measured numbers already in the text; each bar row is scaled to its own longest bar, and the values are printed on the bars.
- The animations are generated: edit `docs/diagrams/*.mjs`, then run `node docs/diagrams/build.mjs` (add a scene name to rebuild only that one). Do not edit the SVG files by hand.

Conventions: a claim marked **to verify** was reasoned or read from docs, not run here. Everything else was run on the versions in [overview](01-overview.md#versions).
