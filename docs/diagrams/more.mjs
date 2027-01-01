import { Scene, C, rect, text, arrow } from "./lib.mjs";

const wrap = (t, n) => {
  const out = [""];
  for (const w of t.split(" ")) {
    if ((out.at(-1) + " " + w).trim().length > n) out.push(w);
    else out[out.length - 1] = (out.at(-1) + " " + w).trim();
  }
  return out;
};
const AMBER = { fill: C.panel2, stroke: C.amber };
const IDLE = { fill: C.panel, stroke: C.border };

// ------------------------------------------------------------- transitive
export function transitive() {
  const dur = 22;
  const s = new Scene({
    name: "transitive",
    w: 600,
    h: 600,
    dur,
    title: "tsc -b reacts to declaration changes anywhere in a project's program",
    desc: "app references only mid, and mid re-exports types from core. A body edit in core rebuilds core only. An edit that changes an exported type rebuilds core, mid and app, and app reports the type error, even though app does not reference core.",
  });
  s.add(
    text(300, 32, "Re-exports do not hide a change", { size: 18, anchor: "middle", bold: true }),
  );
  const tabs = [
    { x: 20, label: "1  change a function body", a: 0.5, b: 10, color: C.green },
    { x: 310, label: "2  add a required field to Point", a: 10.8, b: 20.5, color: C.red },
  ];
  tabs.forEach((t) => {
    const k = s.track({ stroke: C.border, fill: C.panel }, [
      [t.a, 0.3, { stroke: t.color, fill: C.panel2 }],
      [t.b, 0.3, { stroke: C.border, fill: C.panel }],
    ]);
    s.add(rect(t.x, 50, 270, 34, { class: k, rx: 17, "stroke-width": 2 }));
    s.add(text(t.x + 135, 72, t.label, { size: 14, anchor: "middle", bold: true }));
  });

  const ys = [112, 232, 352];
  const x = 30;
  const w = 340;
  const h = 100;
  const nodes = [
    {
      name: "packages/core",
      sub: "defines Point",
      l1: ["rebuilt", C.amber, 1.2, 2.6],
      l2: ["rebuilt", C.amber, 11.6, 13.0],
    },
    {
      name: "packages/mid",
      sub: 'export * from "@acme/core"',
      l1: ["up to date with .d.ts files", C.green, 3.4, 3.4],
      l2: ["rebuilt", C.amber, 13.8, 15.2],
    },
    {
      name: "apps/app",
      sub: "references mid only",
      l1: ["up to date", C.green, 4.4, 4.4],
      l2: ["rebuilt: TS2741 reported", C.red, 16.0, 17.4],
    },
  ];
  s.add(arrow(120, ys[0] + h, 120, ys[1], { color: C.dim }));
  s.add(arrow(120, ys[1] + h, 120, ys[2], { color: C.dim }));
  nodes.forEach((n, i) => {
    const y = ys[i];
    const pulses = [];
    if (n.l1[1] === C.amber) pulses.push([n.l1[2], 0.3, AMBER], [n.l1[3], 0.3, IDLE]);
    if (n.l2[1] !== C.green) pulses.push([n.l2[2], 0.3, AMBER], [n.l2[3], 0.3, IDLE]);
    s.add(rect(x, y, w, h, { class: s.track(IDLE, pulses), "stroke-width": 2.5 }));
    s.add(text(x + 16, y + 28, n.name, { size: 17, bold: true }));
    s.add(text(x + 16, y + 48, n.sub, { size: 12, fill: C.dim, mono: true }));
    const a = s.track({ opacity: 0.25 }, [
      [n.l1[3], 0.3, { opacity: 1 }],
      [11.2, 0.3, { opacity: 0.45 }],
      [21, 0.3, { opacity: 0.25 }],
    ]);
    const b = s.track({ opacity: 0.25 }, [
      [n.l2[3], 0.3, { opacity: 1 }],
      [21, 0.3, { opacity: 0.25 }],
    ]);
    s.add(
      `<g class="${a}">${text(x + 16, y + 72, `1  ${n.l1[0]}`, { size: 14, fill: n.l1[1] })}</g>`,
    );
    s.add(
      `<g class="${b}">${text(x + 16, y + 92, `2  ${n.l2[0]}`, { size: 14, fill: n.l2[1] })}</g>`,
    );
  });

  // the dashed line: core's d.ts is in app's program
  s.add(
    `<path d="M${x + w} ${ys[0] + 50} H${x + w + 40} V${ys[2] + 50} H${x + w + 6}" fill="none" stroke="${C.purple}" stroke-width="2" stroke-dasharray="6 5"/>`,
  );
  s.add(
    `<polygon points="${x + w},${ys[2] + 50} ${x + w + 8},${ys[2] + 45} ${x + w + 8},${ys[2] + 55}" fill="${C.purple}"/>`,
  );
  wrap("core/dist/index.d.ts is part of app's program through mid", 16).forEach((ln, j) =>
    s.add(text(x + w + 52, ys[1] + 30 + j * 18, ln, { size: 13, fill: C.purple })),
  );

  s.add(
    text(300, 482, "Real tsc -b --verbose line for app after edit 2", {
      size: 14,
      anchor: "middle",
      fill: C.dim,
      bold: true,
    }),
  );
  s.add(rect(20, 496, 560, 70, { fill: C.bg, stroke: C.purple, "stroke-width": 1.5 }));
  s.add(
    text(34, 520, "out of date because output … is older than input", { size: 13, mono: true }),
  );
  s.add(text(34, 542, "'packages/core/dist/index.d.ts'", { size: 13, mono: true }));
  return s;
}

// ---------------------------------------------------------- version stamp
export function versionCache() {
  const dur = 18;
  const s = new Scene({
    name: "version-cache",
    w: 600,
    h: 470,
    dur,
    title: "tsbuildinfo records the compiler version",
    desc: "Build with TypeScript 7.0.2, then run tsc -b with 6.0.3 in the same folders: every project is out of date because the output was generated with a different version. Going back to 7.0.2 rebuilds everything again. So each TypeScript version needs its own build cache.",
  });
  s.add(
    text(300, 32, "One cache per compiler version", { size: 18, anchor: "middle", bold: true }),
  );
  const steps = [
    {
      cmd: "tsc 7.0.2 -b",
      stamp: "7.0.2",
      note: "builds everything, stamps 7.0.2",
      color: C.green,
      t: 1.0,
    },
    {
      cmd: "tsc 6.0.3 -b",
      stamp: "6.0.3",
      note: "out of date: generated with 7.0.2",
      color: C.amber,
      t: 6.0,
    },
    {
      cmd: "tsc 7.0.2 -b",
      stamp: "7.0.2",
      note: "out of date: generated with 6.0.3",
      color: C.amber,
      t: 11.0,
    },
  ];
  steps.forEach((st, i) => {
    const y = 56 + i * 112;
    const k = s.track({ opacity: 0.2 }, [
      [st.t, 0.3, { opacity: 1 }],
      [dur - 0.8, 0.5, { opacity: 0.2 }],
    ]);
    s.add(`<g class="${k}" opacity="1">`);
    s.add(rect(20, y, 560, 100, { fill: C.panel }));
    s.add(text(36, y + 30, st.cmd, { size: 16, mono: true, bold: true, fill: st.color }));
    s.add(text(36, y + 54, st.note, { size: 13, fill: C.dim }));
    ["core", "utils", "cli"].forEach((n, j) => {
      const bx = 250 + j * 108;
      const bk = s.track(IDLE, [
        [st.t + 0.6 + j * 0.4, 0.3, AMBER],
        [st.t + 1.6 + j * 0.4, 0.3, { fill: C.panel2, stroke: C.green }],
        [dur - 0.8, 0.5, IDLE],
      ]);
      s.add(rect(bx, y + 14, 98, 72, { class: bk, "stroke-width": 2, rx: 8 }));
      s.add(text(bx + 49, y + 38, n, { size: 14, anchor: "middle", bold: true }));
      s.add(
        text(bx + 49, y + 62, st.stamp, { size: 13, anchor: "middle", mono: true, fill: C.purple }),
      );
      s.add(text(bx + 49, y + 78, "stamp", { size: 10, anchor: "middle", fill: C.dim }));
    });
    s.add("</g>");
  });
  s.add(
    text(300, 404, "CI cache keys already include the TypeScript version:", {
      size: 14,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  s.add(
    text(300, 426, "tsc-<typescript>-<lockfile hash>-<sha>", {
      size: 14,
      anchor: "middle",
      mono: true,
      fill: C.green,
    }),
  );
  s.add(
    text(300, 452, "so each matrix leg restores its own outputs.", {
      size: 14,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  return s;
}

// -------------------------------------------------------- type stripping
export function typeStripping() {
  const dur = 14;
  const s = new Scene({
    name: "type-stripping",
    w: 600,
    h: 456,
    dur,
    title: "Why running TypeScript sources through a workspace symlink works",
    desc: "Node resolves the pnpm symlink to its real path under packages/utils/src, outside node_modules, and strips types there. A TypeScript file copied into a real node_modules folder is refused with ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING.",
  });
  s.add(
    text(300, 32, "Node strips types by real path", { size: 18, anchor: "middle", bold: true }),
  );
  const lanes = [
    {
      y: 56,
      color: C.green,
      title: "Workspace symlink (this repo)",
      a: "apps/cli/node_modules/@acme/utils",
      b: "real path: packages/utils/src/index.ts",
      c: "✓ types stripped, runs",
      t: 1.0,
    },
    {
      y: 232,
      color: C.red,
      title: "A .ts file copied into node_modules",
      a: "node_modules/foo/index.ts",
      b: "real path: the same, inside node_modules",
      c: "✗ ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING",
      t: 7.5,
    },
  ];
  lanes.forEach((l) => {
    const act = s.track({ stroke: C.border }, [
      [l.t, 0.3, { stroke: l.color }],
      [l.t + 5.2, 0.3, { stroke: C.border }],
    ]);
    s.add(rect(20, l.y, 560, 172, { class: act, fill: C.panel, "stroke-width": 2 }));
    s.add(text(36, l.y + 28, l.title, { size: 15, bold: true, fill: l.color }));
    const steps = [l.a, l.b, l.c];
    steps.forEach((t, i) => {
      const y = l.y + 52 + i * 38;
      const k = s.track({ opacity: 0.3 }, [
        [l.t + 0.4 + i * 1.3, 0.3, { opacity: 1 }],
        [l.t + 5.2, 0.3, { opacity: 0.3 }],
      ]);
      s.add(
        `<g class="${k}" opacity="1">${rect(36, y, 528, 30, { fill: C.bg, "stroke-width": 1, rx: 6 })}${text(48, y + 20, t, { size: 12, mono: true, fill: i === 2 ? l.color : C.text })}</g>`,
      );
      if (i < 2) s.add(arrow(300, y + 30, 300, y + 38, { color: C.dim, head: 5 }));
    });
  });
  s.add(
    text(300, 440, "Reproduced with Node 22.24 and Node 24.24.", {
      size: 12,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  return s;
}

// --------------------------------------------------------------- install
export function installWalk() {
  const dur = 18;
  const s = new Scene({
    name: "install-walk",
    w: 600,
    h: 600,
    dur,
    title: "What pnpm install does with workspace dependencies",
    desc: "pnpm reads the workspace globs, finds three packages, then creates a symlink for each workspace dependency: utils to core, cli to utils, cli to core. No code is compiled.",
  });
  s.add(text(300, 32, "pnpm install: find, then link", { size: 18, anchor: "middle", bold: true }));
  s.add(rect(20, 52, 560, 64, { fill: C.panel }));
  s.add(text(36, 76, "pnpm-workspace.yaml", { size: 12, fill: C.dim }));
  s.add(text(36, 100, 'packages: ["packages/*", "apps/*"]', { size: 15, mono: true }));

  const nodes = { core: [130, 210], utils: [130, 330], cli: [130, 450] };
  const found = { core: 2.0, utils: 3.0, cli: 4.0 };
  Object.entries(nodes).forEach(([n, [x, y]]) => {
    const k = s.track({ opacity: 0, stroke: C.border }, [[found[n], 0.4, { opacity: 1 }]]);
    s.add(
      `<g class="${k}" opacity="1">${rect(x - 110, y - 28, 220, 56, { fill: C.panel2, stroke: C.blue, "stroke-width": 2 })}${text(x, y + 6, n === "cli" ? "apps/cli" : `packages/${n}`, { size: 15, anchor: "middle", bold: true })}</g>`,
    );
  });
  s.add(arrow(300, 116, 300, 150, { color: C.dim }));
  const scan = s.track({ opacity: 0 }, [
    [1.0, 0.3, { opacity: 1 }],
    [4.6, 0.3, { opacity: 0 }],
  ]);
  s.add(
    `<g class="${scan}" opacity="0">${text(312, 140, "found 3 packages", { size: 13, fill: C.blue })}</g>`,
  );

  const links = [
    { from: "utils", to: "core", label: "utils/node_modules/@acme/core", t: 6.0, bend: 40 },
    { from: "cli", to: "utils", label: "cli/node_modules/@acme/utils", t: 8.5, bend: 40 },
    { from: "cli", to: "core", label: "cli/node_modules/@acme/core", t: 11.0, bend: 90 },
  ];
  links.forEach((l) => {
    const [fx, fy] = nodes[l.from];
    const [tx, ty] = nodes[l.to];
    const k = s.track({ opacity: 0 }, [[l.t, 0.5, { opacity: 1 }]]);
    const bx = fx + 110 + l.bend;
    s.add(
      `<g class="${k}" opacity="1"><path d="M${fx + 110} ${fy - 8} H${bx} V${ty + 8} H${tx + 116}" fill="none" stroke="${C.green}" stroke-width="2.5"/><polygon points="${tx + 110},${ty + 8} ${tx + 118},${ty + 3} ${tx + 118},${ty + 13}" fill="${C.green}"/></g>`,
    );
  });
  // list of symlinks
  s.add(text(380, 230, "symlinks created", { size: 14, bold: true, fill: C.green }));
  links.forEach((l, i) => {
    const k = s.track({ opacity: 0 }, [[l.t + 0.4, 0.3, { opacity: 1 }]]);
    s.add(
      `<g class="${k}" opacity="1">${text(380, 256 + i * 28, `${l.label.split("/")[0]}  → ${l.to === "core" ? "packages/core" : "packages/utils"}`, { size: 12, mono: true })}</g>`,
    );
  });
  const done = s.track({ opacity: 0 }, [
    [13.5, 0.4, { opacity: 1 }],
    [dur - 0.8, 0.5, { opacity: 0 }],
  ]);
  s.add(
    `<g class="${done}" opacity="1">${text(300, 556, "Done. Nothing was compiled; dist does not exist yet.", { size: 15, anchor: "middle", bold: true, fill: C.green })}</g>`,
  );
  s.add(
    text(300, 582, "Each link comes from a workspace:* entry in the dependant's package.json.", {
      size: 12,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  return s;
}

// ------------------------------------------------------------ add package
export function addPackage() {
  const dur = 22;
  const s = new Scene({
    name: "add-package",
    w: 600,
    h: 560,
    dur,
    title: "Adding a package, step by step",
    desc: "Create the folder with package.json and tsconfig.json, declare the workspace dependency, run pnpm install to create the symlink, run pnpm sync-refs to write the references, then pnpm check.",
  });
  s.add(text(300, 32, "Add a package in six steps", { size: 18, anchor: "middle", bold: true }));
  const steps = [
    [
      "Create packages/mid with package.json",
      "copy packages/core; keep the exports block",
      "no command",
    ],
    [
      "Add tsconfig.json",
      'extends ../../tsconfig.base.json, rootDir "src", outDir "dist"',
      "no command",
    ],
    ["Declare dependencies", '"@acme/core": "workspace:*"', "edit package.json"],
    ["Link it", "creates mid/node_modules/@acme/core", "pnpm install"],
    ["Generate references", "writes mid and root tsconfig references", "pnpm sync-refs"],
    ["Prove it", "build, lint, test, drift check", "pnpm check"],
  ];
  steps.forEach(([title, sub, cmd], i) => {
    const y = 56 + i * 80;
    const t = 1.2 + i * 3.2;
    const k = s.track(IDLE, [
      [t, 0.3, AMBER],
      [t + 2.2, 0.3, { fill: C.panel, stroke: C.green }],
      [dur - 0.8, 0.5, IDLE],
    ]);
    s.add(rect(20, y, 560, 70, { class: k, "stroke-width": 2.2 }));
    s.add(
      `<circle cx="52" cy="${y + 35}" r="16" fill="${C.bg}" stroke="${C.border}" stroke-width="2"/>`,
    );
    s.add(text(52, y + 41, String(i + 1), { size: 16, anchor: "middle", bold: true }));
    const ck = s.track({ opacity: 0 }, [
      [t + 2.2, 0.3, { opacity: 1 }],
      [dur - 0.8, 0.5, { opacity: 0 }],
    ]);
    s.add(
      `<g class="${ck}" opacity="1">${text(52, y + 42, "✓", { size: 20, anchor: "middle", bold: true, fill: C.green })}</g>`,
    );
    s.add(text(82, y + 28, title, { size: 15, bold: true }));
    s.add(
      text(82, y + 52, sub.length > 50 ? sub.slice(0, 49) + "…" : sub, {
        size: 12,
        fill: C.dim,
        mono: true,
      }),
    );
    s.add(text(566, y + 28, cmd, { size: 13, anchor: "end", mono: true, fill: C.amber }));
  });
  s.add(
    text(300, 548, "Skip step 5 and pnpm typecheck fails on sync-refs --check.", {
      size: 13,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  return s;
}

// --------------------------------------------------------- fresh checkout
export function freshCheckout() {
  const dur = 27;
  const s = new Scene({
    name: "fresh-checkout",
    w: 600,
    h: 640,
    dur,
    title: "Restoring dist and tsbuildinfo into a fresh checkout",
    desc: "In a fresh checkout the sources are newer than the restored outputs. With both dist and tsbuildinfo restored, tsc -b decides by content: the leaf is only touched, dependants are at most re-checked, nothing is rewritten, and the next run is a no-op. With only dist restored the project is rebuilt. With only tsbuildinfo restored tsc -b wrongly believes it is up to date and dist stays missing.",
  });
  s.add(
    text(300, 32, "CI: restored cache meets fresh sources", {
      size: 18,
      anchor: "middle",
      bold: true,
    }),
  );
  s.add(rect(20, 52, 270, 70, { fill: C.panel }));
  s.add(text(36, 78, "git checkout", { size: 14, bold: true }));
  s.add(text(36, 102, "src/*.ts  (modified: now)", { size: 12, mono: true, fill: C.dim }));
  s.add(rect(310, 52, 270, 70, { fill: C.panel }));
  s.add(text(326, 78, "restored cache", { size: 14, bold: true }));
  s.add(text(326, 102, "dist + tsbuildinfo (older)", { size: 12, mono: true, fill: C.dim }));

  const scen = [
    {
      y: 140,
      t: 1.0,
      color: C.green,
      title: "Both restored",
      lines: [
        "core: up to date, timestamps updated",
        "dependants: re-checked or touched, nothing written",
        "→ next run is a no-op (about 0.1 s)",
      ],
    },
    {
      y: 294,
      t: 9.5,
      color: C.amber,
      title: "Only dist restored",
      lines: [
        "out of date: output file",
        "'…/tsconfig.tsbuildinfo' does not exist",
        "→ every project rebuilt from scratch",
      ],
    },
    {
      y: 448,
      t: 18,
      color: C.red,
      title: "Only tsbuildinfo restored",
      lines: [
        "'up to date because newest input is older",
        "than output tsconfig.tsbuildinfo'",
        "→ dist is NOT recreated: missing dist stays missing",
      ],
    },
  ];
  scen.forEach((c) => {
    const k = s.track(IDLE, [
      [c.t, 0.3, { fill: C.panel2, stroke: c.color }],
      [c.t + 7.5, 0.3, IDLE],
    ]);
    s.add(rect(20, c.y, 560, 144, { class: k, "stroke-width": 2.2 }));
    s.add(text(36, c.y + 28, c.title, { size: 16, bold: true, fill: c.color }));
    c.lines.forEach((t, j) => {
      const l = s.track({ opacity: 0.3 }, [
        [c.t + 0.6 + j * 1.6, 0.3, { opacity: 1 }],
        [c.t + 7.5, 0.3, { opacity: 0.3 }],
      ]);
      s.add(
        `<g class="${l}" opacity="1">${text(36, c.y + 62 + j * 28, t, { size: 13, mono: j < 2, fill: j === 2 ? c.color : C.text })}</g>`,
      );
    });
  });
  s.add(
    text(300, 620, "TS 7.0.2 and 6.0.3, 3-package demo: both decide by content, not file times.", {
      size: 12,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  return s;
}
