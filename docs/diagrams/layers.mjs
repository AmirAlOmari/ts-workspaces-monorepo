import { Scene, C, rect, text, arrow, pill } from "./lib.mjs";

// Three layers, each with one job. A highlight walks down them in the order a
// fresh checkout meets them: install, build, then tools.
export function layers() {
  const s = new Scene({
    name: "layers",
    w: 600,
    h: 404,
    dur: 15,
    title: "The three layers of the monorepo",
    desc: "pnpm links packages, TypeScript project references build them, and the tools (Oxlint, Oxfmt, Vitest) run on top. A highlight moves down the layers: pnpm install, tsc -b, then vitest run.",
  });

  const rows = [
    {
      y: 24,
      color: C.blue,
      n: "1",
      title: "pnpm",
      job: "links packages",
      cmd: "pnpm install",
      art: "node_modules/@acme/* are symlinks",
    },
    {
      y: 144,
      color: C.green,
      n: "2",
      title: "TypeScript",
      job: "builds the graph",
      cmd: "tsc -b",
      art: "dist/ + tsconfig.tsbuildinfo per package",
    },
    {
      y: 264,
      color: C.purple,
      n: "3",
      title: "Tools",
      job: "check and test",
      cmd: "oxlint · oxfmt · vitest run",
      art: "never change how packages resolve",
    },
  ];

  rows.forEach((r, i) => {
    const t0 = 1 + i * 4;
    const glow = s.track({ fill: C.panel, stroke: C.border }, [
      [t0, 0.4, { fill: C.panel2, stroke: r.color }],
      [t0 + 3.2, 0.4, { fill: C.panel, stroke: C.border }],
    ]);
    const chip = s.track({ opacity: 0.35 }, [
      [t0, 0.4, { opacity: 1 }],
      [t0 + 3.2, 0.4, { opacity: 0.35 }],
    ]);
    s.add(rect(20, r.y, 560, 92, { class: glow, "stroke-width": 2.5 }));
    s.add(text(40, r.y + 38, `${r.n}  ${r.title}`, { size: 24, bold: true, fill: r.color }));
    s.add(text(40, r.y + 64, r.job, { size: 16, fill: C.dim }));
    s.add(
      `<g class="${chip}" opacity="1">${pill(300, r.y + 14, 260, r.cmd, { fill: C.bg, stroke: r.color, color: r.color, size: 15, h: 30 })}</g>`,
    );
    s.add(text(430, r.y + 72, r.art, { size: 13, anchor: "middle", fill: C.dim }));
  });

  s.add(arrow(300, 118, 300, 142, { color: C.dim }));
  s.add(arrow(300, 238, 300, 262, { color: C.dim }));
  s.add(
    text(300, 386, "Layer 2 reads the links layer 1 made; layer 3 never changes resolution.", {
      size: 13,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  return s;
}
