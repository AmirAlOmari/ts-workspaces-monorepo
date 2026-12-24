import { Scene, C, rect, text, arrow, line, dot } from "./lib.mjs";

// One import, four consumers. The token walks the shared steps, then the
// `exports` conditions in order, and lands where that consumer lands.
export function resolution() {
  const dur = 24;
  const s = new Scene({
    name: "resolution",
    w: 600,
    h: 700,
    dur,
    title: 'How import "@acme/core" resolves',
    desc: "A workspace import follows the node_modules symlink to the package, then the exports conditions in order. tsc -b and the editor match the @acme/source condition, Node without flags falls through to default (dist/index.js), and Node with --conditions or Vitest match @acme/source.",
  });

  const cx = 300;
  s.add(text(300, 34, "One import, four consumers", { size: 18, anchor: "middle", bold: true }));
  // shared steps
  s.add(rect(20, 58, 560, 56, { fill: C.panel }));
  s.add(text(36, 80, "packages/utils/src/index.ts", { size: 12, fill: C.dim }));
  s.add(text(36, 102, 'import { add } from "@acme/core"', { size: 15, mono: true }));
  s.add(arrow(cx, 114, cx, 138));
  s.add(rect(20, 138, 560, 56, { fill: C.panel }));
  s.add(text(36, 160, "1  node_modules lookup (pnpm symlink)", { size: 12, fill: C.dim }));
  s.add(text(36, 182, "utils/node_modules/@acme/core → packages/core", { size: 14, mono: true }));
  s.add(arrow(cx, 194, cx, 218));
  s.add(rect(20, 218, 560, 56, { fill: C.panel }));
  s.add(text(36, 240, '2  package.json of the target, field "exports"', { size: 12, fill: C.dim }));
  s.add(text(36, 262, "conditions are tried top to bottom, first match wins", { size: 14 }));

  // condition rows
  const rows = [
    { y: 296, key: '"@acme/source"', to: "./src/index.ts", color: C.blue },
    { y: 344, key: '"types"', to: "./dist/index.d.ts", color: C.purple },
    { y: 392, key: '"default"', to: "./dist/index.js", color: C.green },
  ];
  // scenario -> which row matches and which rows are passed over
  const scenarios = [
    {
      who: "tsc -b",
      match: 0,
      skip: [],
      row: 0,
      outcome: "src belongs to a referenced project, so tsc reads dist/index.d.ts",
    },
    {
      who: "Editor (live-source)",
      match: 0,
      skip: [],
      row: 1,
      outcome: "reads src directly: edits show without a build",
    },
    {
      who: "node dist/index.js (no flags)",
      match: 2,
      skip: [0, 1],
      row: 2,
      outcome: 'condition off, "types" is TypeScript-only: runs dist/index.js',
    },
    {
      who: "node --conditions=@acme/source, Vitest",
      match: 0,
      skip: [],
      row: 3,
      outcome: "runs src/index.ts directly, no build",
    },
  ];
  const per = dur / scenarios.length; // 6s each

  rows.forEach((r, i) => {
    const changes = [];
    scenarios.forEach((sc, k) => {
      const t0 = k * per;
      if (sc.match === i) {
        changes.push([t0 + 3.4, 0.3, { fill: C.panel2, stroke: r.color, opacity: 1 }]);
        changes.push([t0 + per - 0.4, 0.3, { fill: C.panel, stroke: C.border, opacity: 1 }]);
      } else if (sc.skip.includes(i)) {
        changes.push([t0 + 2.6 + i * 0.3, 0.3, { opacity: 0.35 }]);
        changes.push([t0 + per - 0.4, 0.3, { opacity: 1 }]);
      }
    });
    const cls = s.track({ fill: C.panel, stroke: C.border, opacity: 1 }, changes);
    s.add(rect(60, r.y, 520, 40, { class: cls, "stroke-width": 2 }));
    s.add(line(40, 274, 40, r.y + 20, { stroke: C.border }));
    s.add(arrow(40, r.y + 20, 60, r.y + 20, { color: C.border, head: 6 }));
    s.add(text(76, r.y + 26, r.key, { size: 14, mono: true, fill: r.color }));
    s.add(text(210, r.y + 26, `→ ${r.to}`, { size: 14, mono: true }));
  });

  // consumer legend; the active row lights up and carries its own outcome line
  s.add(text(300, 462, "Who lands where", { size: 15, anchor: "middle", fill: C.dim, bold: true }));
  scenarios.forEach((sc, k) => {
    const y = 474 + k * 54;
    const t0 = k * per;
    const hl = s.track({ fill: C.panel, stroke: C.border }, [
      [t0 + 0.2, 0.3, { fill: C.panel2, stroke: C.amber }],
      [t0 + per - 0.4, 0.3, { fill: C.panel, stroke: C.border }],
    ]);
    s.add(rect(20, y, 560, 46, { class: hl, rx: 8, "stroke-width": 1.5 }));
    s.add(text(32, y + 19, sc.who, { size: 13, mono: true, fill: C.amber }));
    s.add(text(32, y + 38, sc.outcome, { size: 13, fill: C.dim }));
  });

  // token
  scenarios.forEach((sc, k) => {
    const t0 = k * per;
    const targetY = rows[sc.match].y + 20;
    const pts = [
      [t0, cx, 86],
      [t0 + 0.5, cx, 86],
      [t0 + 1.1, cx, 166],
      [t0 + 1.7, cx, 246],
      [t0 + 2.2, 40, 246],
    ];
    let t = t0 + 2.6;
    for (let i = 0; i <= sc.match; i++) {
      const ry = rows[i].y + 20;
      pts.push([t, 40, ry]);
      if (i < sc.match) t += 0.3;
    }
    pts.push([t + 0.4, 50, targetY]);
    const cls = s.path(pts);
    const vis = s.track({ opacity: 0 }, [
      [t0 + 0.1, 0.2, { opacity: 1 }],
      [t0 + per - 0.5, 0.3, { opacity: 0 }],
    ]);
    s.add(`<g class="${vis}" opacity="0"><g class="${cls}">${dot(8, C.amber)}</g></g>`);
  });

  return s;
}
