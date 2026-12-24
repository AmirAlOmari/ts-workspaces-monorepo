#!/usr/bin/env node
// Measures which projects `tsc -b` rebuilds after an edit at the bottom of a generated graph.
//   node bench/gen.mjs /tmp/bench-repo && (cd /tmp/bench-repo && pnpm install && pnpm sync-refs)
//   node bench/propagation.mjs /tmp/bench-repo [--edit pkg-000] > bench/propagation.json
// Reads `tsc -b --verbose`, so it reports what the compiler decided, not a guess.
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [dir, ...rest] = process.argv.slice(2);
if (!dir) throw new Error("usage: propagation.mjs <generated-repo> [--edit pkg-000]");
const edit = rest.includes("--edit") ? rest[rest.indexOf("--edit") + 1] : "pkg-000";
const tsc = join(dir, "node_modules/.bin/tsc");
const build = (...args) => {
  try {
    return execFileSync(tsc, ["-b", ...args], {
      cwd: dir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (e) {
    return `${e.stdout ?? ""}${e.stderr ?? ""}`;
  }
};
const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

// graph from package.json
const names = readdirSync(join(dir, "packages")).sort();
const deps = Object.fromEntries(
  names.map((n) => {
    const pkg = JSON.parse(readFileSync(join(dir, "packages", n, "package.json"), "utf8"));
    return [n, Object.keys(pkg.dependencies ?? {}).map((d) => d.replace("@acme/", ""))];
  }),
);
const layer = {};
const depth = (n) => (layer[n] ??= deps[n].length ? 1 + Math.max(...deps[n].map(depth)) : 0);
names.forEach(depth);

const classify = (out) => {
  const rebuilt = new Set();
  const touched = new Set();
  const skipped = new Set();
  for (const line of out.split("\n")) {
    const m = line.match(/project '(?:.*\/)?packages\/(pkg-\d+)\/tsconfig\.json'/i);
    if (!m) continue;
    if (/^.*Building project/.test(line)) rebuilt.add(m[1]);
    else if (/Updating output timestamps/.test(line)) touched.add(m[1]);
    else if (/is up to date/.test(line)) skipped.add(m[1]);
  }
  return {
    rebuilt: [...rebuilt].sort(),
    touched: [...touched].sort(),
    skipped: [...skipped].sort(),
  };
};

const file = join(dir, "packages", edit, "src", "index.ts");
const original = readFileSync(file, "utf8");
const scenarios = {
  body: original.replace("const own = sum0_0(", "const own = 0 + sum0_0("),
  api: original.replace(
    "export function compute(x: number): number {",
    "export function compute(x: number, extra = 0): number {",
  ),
};
if (Object.values(scenarios).some((s) => s === original))
  throw new Error("edit patterns did not match; check the generated sources");

execFileSync(tsc, ["-b", "--clean"], { cwd: dir });
build();
const result = {
  edit,
  packages: names.length,
  nodes: names.map((n) => ({ id: n, deps: deps[n], layer: layer[n] })),
  scenarios: {},
};
for (const [key, text] of Object.entries(scenarios)) {
  writeFileSync(file, original);
  build();
  sleep(1100);
  writeFileSync(file, text);
  const out = build("--verbose");
  result.scenarios[key] = classify(out);
  writeFileSync(file, original);
  build();
}
process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
