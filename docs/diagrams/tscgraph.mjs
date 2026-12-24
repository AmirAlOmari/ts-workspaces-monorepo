import { Scene, C, rect, text, arrow, pill } from "./lib.mjs";

const NODES = [
  { name: "packages/core", sub: "leaf, no dependencies" },
  { name: "packages/utils", sub: "references core" },
  { name: "apps/cli", sub: "references core and utils" },
];

// Cold build, then a second run with nothing changed.
export function buildGraph() {
  const dur = 20;
  const s = new Scene({
    name: "build-graph",
    w: 600,
    h: 540,
    dur,
    title: "tsc -b builds in dependency order and skips what is up to date",
    desc: "Run 1, a cold build: core, then utils, then cli are built in order and each writes a tsbuildinfo file. Run 2, nothing changed: tsc -b checks each project and reports it up to date.",
  });

  s.add(
    text(300, 34, "tsc -b walks the references graph", { size: 18, anchor: "middle", bold: true }),
  );
  const r1 = s.track({ opacity: 1 }, [
    [8.6, 0.3, { opacity: 0 }],
    [19.5, 0.3, { opacity: 1 }],
  ]);
  const r2 = s.track({ opacity: 0 }, [
    [9.2, 0.3, { opacity: 1 }],
    [19.2, 0.3, { opacity: 0 }],
  ]);
  s.add(
    `<g class="${r1}">${text(300, 66, "Run 1: cold, no outputs yet", { size: 16, anchor: "middle", fill: C.amber })}</g>`,
  );
  s.add(
    `<g class="${r2}" opacity="0">${text(300, 66, "Run 2: same command, nothing changed", { size: 16, anchor: "middle", fill: C.blue })}</g>`,
  );

  const ys = [96, 216, 336];
  const x = 36;
  const w = 330;
  const h = 84;
  // dependency arrows (build order, top to bottom) and the direct core -> cli edge
  s.add(arrow(120, ys[0] + h, 120, ys[1], { color: C.dim }));
  s.add(arrow(120, ys[1] + h, 120, ys[2], { color: C.dim }));
  s.add(text(132, ys[0] + h + 24, "built first", { size: 12, fill: C.dim }));
  s.add(
    `<path d="M${x} ${ys[0] + 42} H16 V${ys[2] + 42} H${x - 6}" fill="none" stroke="${C.dim}" stroke-width="2"/>`,
  );
  s.add(
    `<polygon points="${x},${ys[2] + 42} ${x - 8},${ys[2] + 37} ${x - 8},${ys[2] + 47}" fill="${C.dim}"/>`,
  );

  NODES.forEach((n, i) => {
    const y = ys[i];
    const t0 = 1 + i * 2.4; // build start in run 1
    const t1 = t0 + 1.5; // build end
    const u0 = 10 + i * 1.8; // up-to-date check in run 2
    const box = s.track({ fill: C.panel, stroke: C.border }, [
      [t0, 0.3, { fill: C.panel2, stroke: C.amber }],
      [t1, 0.3, { fill: C.panel, stroke: C.green }],
      [8.8, 0.3, { fill: C.panel, stroke: C.border }],
      [u0, 0.3, { fill: C.panel2, stroke: C.blue }],
      [u0 + 1.2, 0.3, { fill: C.panel, stroke: C.border }],
    ]);
    s.add(rect(x, y, w, h, { class: box, "stroke-width": 2.5 }));
    s.add(text(x + 16, y + 30, n.name, { size: 17, bold: true }));
    s.add(text(x + 16, y + 54, n.sub, { size: 13, fill: C.dim }));

    // one badge per state, fading in and out
    const badge = (label, color, on, off, base, staticOn = false) =>
      `<g class="${s.track({ opacity: base }, [
        [on, 0.3, { opacity: 1 }],
        [off, 0.3, { opacity: 0 }],
      ])}" opacity="${staticOn ? 1 : 0}">${text(x + w - 16, y + 52, label, { size: 14, anchor: "end", fill: color, bold: true })}</g>`;
    s.add(badge("waiting", C.dim, 0, t0, 1));
    s.add(badge("building…", C.amber, t0, t1, 0));
    s.add(badge("✓ built", C.green, t1, 8.6, 0, true));
    s.add(badge("up to date", C.blue, u0, 19.4, 0));

    // buildinfo chip appears once the project is built, and stays for run 2
    const chip = s.track({ opacity: 0 }, [
      [t1, 0.4, { opacity: 1 }],
      [19.4, 0.4, { opacity: 0 }],
    ]);
    const label = [
      "core/tsconfig.tsbuildinfo",
      "utils/tsconfig.tsbuildinfo",
      "cli/tsconfig.tsbuildinfo",
    ][i];
    s.add(
      `<g class="${chip}" opacity="1">${pill(x + w + 14, y + 29, 206, label, { size: 11, color: C.green, stroke: C.green, fill: C.bg })}</g>`,
    );
  });

  s.add(
    text(300, 458, "The .tsbuildinfo file is what makes run 2 cheap: it records", {
      size: 14,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  s.add(
    text(300, 478, "what each project saw last time, so tsc -b can skip it.", {
      size: 14,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  s.add(
    text(300, 514, "Measured on 40 packages, TS 7.0.2: cold 2.52 s, nothing changed 0.11 s", {
      size: 13,
      anchor: "middle",
      fill: C.green,
    }),
  );
  return s;
}

// Body edit versus API edit in the leaf package.
export function earlyCutoff() {
  const dur = 22;
  const s = new Scene({
    name: "early-cutoff",
    w: 600,
    h: 680,
    dur,
    title: "Early cutoff: dependents only react to a changed .d.ts",
    desc: "Edit 1 changes a function body in core: core is rebuilt, its declaration file hash stays the same, so utils and cli are skipped (only their timestamps are updated). Edit 2 changes an exported signature: the core declaration hash changes, so utils and cli are rebuilt.",
  });

  s.add(text(300, 34, "Early cutoff", { size: 18, anchor: "middle", bold: true }));

  // phase tabs
  const tabs = [
    { x: 20, label: "1  change a function body", t0: 0.5, t1: 10.5, color: C.green },
    { x: 310, label: "2  change an exported signature", t0: 11, t1: 21, color: C.red },
  ];
  tabs.forEach((t) => {
    const cls = s.track({ stroke: C.border, fill: C.panel }, [
      [t.t0, 0.3, { stroke: t.color, fill: C.panel2 }],
      [t.t1, 0.3, { stroke: C.border, fill: C.panel }],
    ]);
    s.add(rect(t.x, 52, 270, 34, { class: cls, rx: 17, "stroke-width": 2 }));
    s.add(text(t.x + 135, 74, t.label, { size: 14, anchor: "middle", bold: true }));
  });

  const ys = [116, 236, 356];
  const x = 34;
  const w = 320;
  const h = 100;
  s.add(arrow(120, ys[0] + h, 120, ys[1], { color: C.dim }));
  s.add(arrow(120, ys[1] + h, 120, ys[2], { color: C.dim }));
  s.add(
    `<path d="M${x} ${ys[0] + 50} H14 V${ys[2] + 50} H${x - 6}" fill="none" stroke="${C.dim}" stroke-width="2"/>`,
  );
  s.add(
    `<polygon points="${x},${ys[2] + 50} ${x - 8},${ys[2] + 45} ${x - 8},${ys[2] + 55}" fill="${C.dim}"/>`,
  );

  // per node: [phase1 build start, phase1 badge time, phase2 build start, phase2 badge time]
  const nodes = [
    {
      name: "packages/core",
      p1: ["rebuilt: source changed", C.amber, 1.0, 2.4],
      p2: ["rebuilt: source changed", C.amber, 11.5, 12.9],
      chip: [
        "core/dist/index.d.ts",
        "1  a1f3 → a1f3  same",
        "2  a1f3 → 9c04  changed",
        C.green,
        C.red,
        3.2,
        13.3,
      ],
    },
    {
      name: "packages/utils",
      p1: ["skipped: .d.ts unchanged", C.green, 4.0, 4.0],
      p2: ["rebuilt: core .d.ts changed", C.amber, 14.0, 15.4],
      chip: [
        "utils/dist/index.d.ts",
        "1  e27b → e27b  same",
        "2  e27b → e27b  same",
        C.green,
        C.green,
        4.3,
        15.7,
      ],
    },
    {
      name: "apps/cli",
      p1: ["skipped: .d.ts unchanged", C.green, 5.0, 5.0],
      p2: ["rebuilt: core .d.ts changed", C.amber, 16.2, 17.6],
      chip: null,
    },
  ];

  nodes.forEach((n, i) => {
    const y = ys[i];
    const [l1, c1, b1, d1] = n.p1;
    const [l2, c2, b2, d2] = n.p2;
    const pulses = [];
    if (c1 === C.amber)
      pulses.push(
        [b1, 0.3, { fill: C.panel2, stroke: C.amber }],
        [d1, 0.3, { fill: C.panel, stroke: C.border }],
      );
    if (c2 === C.amber)
      pulses.push(
        [b2, 0.3, { fill: C.panel2, stroke: C.amber }],
        [d2, 0.3, { fill: C.panel, stroke: C.border }],
      );
    const box = s.track({ fill: C.panel, stroke: C.border }, pulses);
    s.add(rect(x, y, w, h, { class: box, "stroke-width": 2.5 }));
    s.add(text(x + 16, y + 28, n.name, { size: 17, bold: true }));
    const line1 = s.track({ opacity: 0.25 }, [
      [d1, 0.3, { opacity: 1 }],
      [10.8, 0.3, { opacity: 0.45 }],
      [21.2, 0.3, { opacity: 0.25 }],
    ]);
    const line2 = s.track({ opacity: 0.25 }, [
      [d2, 0.3, { opacity: 1 }],
      [21.2, 0.3, { opacity: 0.25 }],
    ]);
    s.add(`<g class="${line1}">${text(x + 16, y + 58, `1  ${l1}`, { size: 14, fill: c1 })}</g>`);
    s.add(`<g class="${line2}">${text(x + 16, y + 84, `2  ${l2}`, { size: 14, fill: c2 })}</g>`);

    if (n.chip) {
      const [file, t1, t2, k1, k2, a1, a2] = n.chip;
      s.add(rect(x + w + 14, y, 202, h, { fill: C.bg, "stroke-width": 1.5 }));
      s.add(text(x + w + 26, y + 28, file, { size: 12, mono: true, fill: C.dim }));
      const c1l = s.track({ opacity: 0.25 }, [
        [a1, 0.3, { opacity: 1 }],
        [10.8, 0.3, { opacity: 0.45 }],
        [21.2, 0.3, { opacity: 0.25 }],
      ]);
      const c2l = s.track({ opacity: 0.25 }, [
        [a2, 0.3, { opacity: 1 }],
        [21.2, 0.3, { opacity: 0.25 }],
      ]);
      s.add(
        `<g class="${c1l}">${text(x + w + 26, y + 58, t1, { size: 12, mono: true, fill: k1 })}</g>`,
      );
      s.add(
        `<g class="${c2l}">${text(x + w + 26, y + 84, t2, { size: 12, mono: true, fill: k2 })}</g>`,
      );
    } else {
      s.add(
        text(x + w + 115, y + 56, "nothing depends on cli", {
          size: 12,
          anchor: "middle",
          fill: C.dim,
        }),
      );
    }
  });

  // verbose log excerpts (real `tsc -b --verbose` fragments, TS 7.0.2)
  s.add(
    text(300, 494, "What tsc -b --verbose says about utils", {
      size: 14,
      anchor: "middle",
      fill: C.dim,
      bold: true,
    }),
  );
  const logs = [
    {
      y: 506,
      a: 3.8,
      b: 10.5,
      lines: [
        "up to date with .d.ts files from its dependencies",
        "Updating output timestamps of project",
      ],
      color: C.green,
    },
    {
      y: 590,
      a: 14.0,
      b: 21,
      lines: [
        "out of date because output … is older than input",
        "'packages/core/dist/index.d.ts'",
      ],
      color: C.amber,
    },
  ];
  logs.forEach((l, i) => {
    const cls = s.track({ stroke: C.border }, [
      [l.a, 0.3, { stroke: l.color }],
      [l.b, 0.3, { stroke: C.border }],
    ]);
    s.add(rect(20, l.y, 560, 76, { class: cls, fill: C.bg, "stroke-width": 2 }));
    s.add(text(34, l.y + 22, `${i + 1}`, { size: 14, bold: true, fill: l.color }));
    l.lines.forEach((t, j) => s.add(text(56, l.y + 28 + j * 22, t, { size: 13, mono: true })));
  });
  return s;
}
