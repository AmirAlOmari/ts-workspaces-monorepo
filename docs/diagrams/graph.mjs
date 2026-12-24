import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { Scene, C, text, line } from "./lib.mjs";

const data = JSON.parse(
  readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), "..", "..", "bench", "propagation.json"),
    "utf8",
  ),
);

// The 40-package benchmark graph. Which projects `tsc -b` rebuilt after an edit in pkg-000
// comes from bench/propagation.mjs (read from `tsc -b --verbose`), not from a model.
export function propagation() {
  const dur = 26;
  const s = new Scene({
    name: "propagation",
    w: 600,
    h: 560,
    dur,
    title: "How far an edit travels through a 40-package graph",
    desc: `Forty packages in five layers. A cold build lights the layers in order. A body-only edit in pkg-000 rebuilds ${data.scenarios.body.rebuilt.length} project and only touches timestamps of ${data.scenarios.body.touched.length} others. An API edit rebuilds ${data.scenarios.api.rebuilt.length} projects, the edited package and its two direct dependents, and nothing further.`,
  });
  const layers = Math.max(...data.nodes.map((n) => n.layer)) + 1;
  const byLayer = Array.from({ length: layers }, (_, l) => data.nodes.filter((n) => n.layer === l));
  const pos = {};
  byLayer.forEach((row, l) =>
    row.forEach((n, i) => (pos[n.id] = [40 + ((i + 0.5) * 520) / row.length, 120 + l * 66])),
  );

  s.add(text(300, 30, "One edit, 40 packages", { size: 18, anchor: "middle", bold: true }));
  // phase captions
  const caps = [
    ["Cold build: layer by layer, dependencies first", 0.5, 8.5, C.green],
    [
      `Body edit in pkg-000: ${data.scenarios.body.rebuilt.length} rebuilt, ${data.scenarios.body.touched.length} only touched`,
      9,
      15.5,
      C.blue,
    ],
    [
      `API edit in pkg-000: ${data.scenarios.api.rebuilt.length} rebuilt, ${data.scenarios.api.touched.length} touched, rest untouched`,
      16,
      24.5,
      C.amber,
    ],
  ];
  caps.forEach(([t, a, b, color], i) => {
    const k = s.track({ opacity: 0 }, [
      [a, 0.3, { opacity: 1 }],
      [b, 0.3, { opacity: 0 }],
    ]);
    s.add(
      `<g class="${k}" opacity="${i === 2 ? 1 : 0}">${text(300, 62, t, { size: 15, anchor: "middle", bold: true, fill: color })}</g>`,
    );
  });

  // edges first, so dots sit on top
  for (const n of data.nodes)
    for (const d of n.deps) {
      const [x1, y1] = pos[d];
      const [x2, y2] = pos[n.id];
      s.add(line(x1, y1, x2, y2, { stroke: C.panel2, "stroke-width": 1 }));
    }

  const body = data.scenarios.body;
  const api = data.scenarios.api;
  for (const n of data.nodes) {
    const [x, y] = pos[n.id];
    const grey = { fill: C.panel, stroke: C.border };
    const built = { fill: C.panel2, stroke: C.green };
    const amber = { fill: "#78350f", stroke: C.amber };
    const blue = { fill: "#1e3a8a", stroke: C.blue };
    const t0 = 1 + n.layer * 1.3;
    const ch = [
      [t0, 0.4, amber],
      [t0 + 0.6, 0.4, built],
      [8.8, 0.4, built],
    ];
    if (body.rebuilt.includes(n.id)) ch.push([9.5, 0.3, amber]);
    else if (body.touched.includes(n.id)) ch.push([10.3, 0.3, blue]);
    ch.push([15.4, 0.4, built]);
    if (api.rebuilt.includes(n.id)) ch.push([16.5 + (n.id === "pkg-000" ? 0 : 1.2), 0.3, amber]);
    else if (api.touched.includes(n.id)) ch.push([18.6, 0.3, blue]);
    ch.push([24.6, 0.4, grey]);
    const k = s.track(grey, ch);
    const staticState = api.rebuilt.includes(n.id)
      ? amber
      : api.touched.includes(n.id)
        ? blue
        : built;
    s.add(
      `<circle class="${k}" cx="${x}" cy="${y}" r="${n.id === "pkg-000" ? 12 : 9}" fill="${staticState.fill}" stroke="${staticState.stroke}" stroke-width="2.5"/>`,
    );
  }
  const [px, py] = pos["pkg-000"];
  s.add(text(px, py - 20, "pkg-000", { size: 12, anchor: "middle", fill: C.amber, bold: true }));
  byLayer.forEach((row, l) =>
    s.add(text(14, 120 + l * 66 + 4, `L${l}`, { size: 11, fill: C.dim })),
  );

  // legend
  const lg = [
    [C.amber, "rebuilt"],
    [C.blue, "up to date, timestamps touched"],
    [C.green, "built, untouched"],
  ];
  let lx = 24;
  lg.forEach(([c, t]) => {
    s.add(`<circle cx="${lx + 6}" cy="470" r="6" fill="${c}"/>`);
    s.add(text(lx + 18, 475, t, { size: 13 }));
    lx += 30 + t.length * 6.6;
  });
  s.add(
    text(300, 508, "Rebuilds stop at the direct dependents: their .d.ts did not change,", {
      size: 13,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  s.add(
    text(300, 528, "so nothing further down needs to move. Layer 0 is built first.", {
      size: 13,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  return s;
}
