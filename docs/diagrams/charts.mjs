import { Scene, C, text } from "./lib.mjs";

// Horizontal grouped bars. Each row is scaled to its own largest value, so rows with very
// different magnitudes stay readable; the numbers are printed on every bar.
function bars({
  name,
  title,
  desc,
  heading,
  series,
  rows,
  unit = "s",
  note,
  colors = [C.green, C.amber, C.purple],
}) {
  const left = 20;
  const barX = 20;
  const barMax = 400;
  const rowH = (n) => 30 + n * 26 + 14;
  const total = rows.length * rowH(series.length);
  const headH = 78;
  const h = headH + total + (note ? 48 : 20);
  const dur = rows.length * 1.1 + 7;
  const s = new Scene({ name, w: 600, h, dur, title, desc });

  s.add(text(300, 32, heading, { size: 18, anchor: "middle", bold: true }));
  // legend
  let lx = left;
  series.forEach((label, i) => {
    s.add(`<rect x="${lx}" y="50" width="14" height="14" rx="3" fill="${colors[i]}"/>`);
    s.add(text(lx + 20, 62, label, { size: 13 }));
    lx += 20 + label.length * 7.4 + 22;
  });

  let y = headH;
  rows.forEach((row, ri) => {
    const max = Math.max(...row.values);
    s.add(text(left, y + 20, row.label, { size: 14, bold: true }));
    row.values.forEach((v, si) => {
      const by = y + 30 + si * 26;
      const len = Math.max(3, (v / max) * barMax);
      const t0 = 0.6 + ri * 1.1 + si * 0.18;
      const d = s.track({ "stroke-dashoffset": len }, [
        [t0, 0.7, { "stroke-dashoffset": 0 }],
        [dur - 0.6, 0.5, { "stroke-dashoffset": len }],
      ]);
      const lab = s.track({ opacity: 0 }, [
        [t0 + 0.6, 0.2, { opacity: 1 }],
        [dur - 0.6, 0.4, { opacity: 0 }],
      ]);
      s.add(
        `<line class="${d}" x1="${barX}" y1="${by + 9}" x2="${barX + len}" y2="${by + 9}" stroke="${colors[si]}" stroke-width="18" stroke-dasharray="${len}" stroke-dashoffset="0"/>`,
      );
      const ratio = si > 0 && row.values[0] > 0 ? row.values[si] / row.values[0] : null;
      const tag =
        ratio && (ratio >= 1.25 || ratio <= 0.8)
          ? `  (${ratio >= 10 ? ratio.toFixed(0) : ratio.toFixed(1)}× the first)`
          : "";
      s.add(
        `<g class="${lab}" opacity="1">${text(barX + len + 8, by + 14, `${v} ${unit}${tag}`, { size: 13, fill: colors[si] === C.green ? C.green : C.text })}</g>`,
      );
    });
    y += rowH(series.length);
  });
  if (note) {
    s.add(text(300, h - 26, note[0], { size: 12, anchor: "middle", fill: C.dim }));
    if (note[1]) s.add(text(300, h - 10, note[1], { size: 12, anchor: "middle", fill: C.dim }));
  }
  return s;
}

export function chartTs6vs7() {
  return bars({
    name: "chart-ts6-vs-ts7",
    title: "tsc -b timings, TypeScript 6.0.3 versus 7.0.2",
    desc: "40 packages, 1,720 files, 4 cores. Cold: 8.36 s versus 2.52 s. Nothing changed: 0.32 s versus 0.11 s. Body change in a leaf: 0.77 s versus 0.20 s. API change in a leaf: 1.03 s versus 0.28 s.",
    heading: "tsc -b: TypeScript 6 versus 7",
    series: ["TypeScript 7.0.2", "TypeScript 6.0.3"],
    rows: [
      { label: "Cold build", values: [2.52, 8.36] },
      { label: "Nothing changed", values: [0.11, 0.32] },
      { label: "Body change in a leaf", values: [0.2, 0.77] },
      { label: "API change in a leaf", values: [0.28, 1.03] },
    ],
    note: [
      "40 packages, 1,720 files, 4 cores, median of 3.",
      "Each row is scaled to its own longest bar.",
    ],
  });
}

export function chartTscVsNx() {
  return bars({
    name: "chart-tsc-vs-nx",
    title: "tsc -b versus Nx, 40 packages",
    desc: "Cold build: tsc -b 2.30 s, Nx 6.00 s, Nx with d.ts inputs 6.49 s. Nothing changed: 0.09, 0.60, 0.63. Body change at the bottom of the graph: 0.19, 3.34, 1.10. API change at the bottom: 0.24, 3.09, 1.45. Change at the top: 0.19, 1.01, 0.99.",
    heading: "tsc -b versus Nx",
    series: ["tsc -b", "Nx, default inputs", "Nx, .d.ts inputs"],
    rows: [
      { label: "Cold, no cache", values: [2.3, 6.0, 6.49] },
      { label: "Nothing changed (Nx daemon on)", values: [0.09, 0.6, 0.63] },
      { label: "Body change at the bottom of the graph", values: [0.19, 3.34, 1.1] },
      { label: "API change at the bottom of the graph", values: [0.24, 3.09, 1.45] },
      { label: "Change at the top of the graph", values: [0.19, 1.01, 0.99] },
    ],
    note: [
      "Nx 24.0.1, TS 7.0.2, 4 cores, median of 3, Node 22 in the sandbox.",
      "Each row is scaled to its own longest bar.",
    ],
  });
}

export function chartStandaloneVsVp() {
  return bars({
    name: "chart-standalone-vs-vp",
    title: "Standalone tools versus vp",
    desc: "Same tool versions on the 40-package repo. Lint: 1.13 s standalone, 1.45 s vp. Format check: 0.13 versus 0.44. Tests: 5.5 versus 5.4. Pack or build: 9.2 versus 10.6.",
    heading: "Standalone tools versus vp",
    series: ["Standalone", "vp"],
    rows: [
      { label: "Lint, type-aware", values: [1.13, 1.45] },
      { label: "Format check", values: [0.13, 0.44] },
      { label: "Tests", values: [5.5, 5.4] },
      { label: "Pack / build", values: [9.2, 10.6] },
    ],
    note: [
      "40 packages, same tool versions, median of 3.",
      "vp adds about 0.3 s start-up: it loads vite.config.ts.",
    ],
  });
}

export function chartLegacyVsOxc() {
  return bars({
    name: "chart-lint-fmt-scan",
    title: "Scan times: ESLint and Prettier versus Oxlint and Oxfmt",
    desc: "Lint without types: ESLint 7.51 s, Oxlint 0.39 s. Type-aware lint: ESLint 23.25 s, Oxlint with type check 1.99 s. Format check: Prettier 9.36 s, Oxfmt 0.42 s.",
    heading: "Scan time: classic tools versus Oxc tools",
    series: ["Oxc tools", "ESLint 10 / Prettier 3"],
    rows: [
      { label: "Lint, no types", values: [0.39, 7.51] },
      { label: "Lint, type-aware", values: [1.99, 23.25] },
      { label: "Format check", values: [0.42, 9.36] },
    ],
    note: [
      "ESLint and Oxlint run different rule sets; ESLint and Prettier exit 1 on",
      "the generated code, so these are scan times, not clean-pass times.",
    ],
  });
}

export function chartNodeVsVitest() {
  return bars({
    name: "chart-node-vs-vitest",
    title: "node --test versus Vitest",
    desc: "Per test file: node --test 0.28 s, Vitest 1.08 s. 40 files on 4 cores: 4.9 s versus 6.0 s. Without isolation: 0.17 s versus 2.2 s.",
    heading: "node --test versus Vitest (the price paid)",
    series: ["node --test (dropped)", "Vitest (kept)"],
    rows: [
      { label: "One test file", values: [0.28, 1.08] },
      { label: "40 files, 4 cores", values: [4.9, 6.0] },
      { label: "40 files, no isolation", values: [0.17, 2.2] },
    ],
    note: [
      "Measured before the runner was dropped. Vitest buys one mock,",
      "snapshot and watch story; see the table on the same page.",
    ],
    colors: [C.amber, C.green],
  });
}
