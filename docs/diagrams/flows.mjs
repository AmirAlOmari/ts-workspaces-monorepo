import { Scene, C, rect, text, arrow, line, dot, pill } from "./lib.mjs";

// ---------------------------------------------------------------- parallel
export function parallel() {
  const dur = 15;
  const s = new Scene({
    name: "parallel",
    w: 600,
    h: 640,
    dur,
    title: "Parallel builds are limited by the critical path",
    desc: "Seven projects in four dependency layers. One worker builds them one after another in 7 units. Three workers build each layer in parallel and finish in 4 units, the length of the longest dependency chain, a then d then f then g.",
  });

  s.add(
    text(300, 34, "Parallel builds follow the graph", { size: 18, anchor: "middle", bold: true }),
  );

  const L = [C.blue, C.purple, C.green, C.amber];
  const nodes = {
    a: [60, 90, 0],
    b: [150, 90, 0],
    c: [240, 90, 0],
    d: [105, 160, 1],
    e: [195, 160, 1],
    f: [150, 230, 2],
    g: [150, 300, 3],
  };
  const edges = [
    ["a", "d"],
    ["b", "d"],
    ["b", "e"],
    ["c", "e"],
    ["d", "f"],
    ["e", "f"],
    ["f", "g"],
  ];
  for (const [from, to] of edges) {
    const [x1, y1] = nodes[from];
    const [x2, y2] = nodes[to];
    s.add(line(x1, y1 + 18, x2, y2 - 18, { stroke: C.border }));
  }
  for (const [k, [x, y, layer]] of Object.entries(nodes)) {
    s.add(
      `<circle cx="${x}" cy="${y}" r="18" fill="${C.panel}" stroke="${L[layer]}" stroke-width="2.5"/>`,
    );
    s.add(text(x, y + 5, k, { size: 16, anchor: "middle", bold: true, fill: L[layer] }));
  }
  const legend = [
    ["layer 0", "a, b, c have no dependencies"],
    ["layer 1", "d needs a and b; e needs b and c"],
    ["layer 2", "f needs d and e"],
    ["layer 3", "g needs f"],
  ];
  legend.forEach(([k, v], i) => {
    s.add(`<circle cx="330" cy="${86 + i * 52}" r="6" fill="${L[i]}"/>`);
    s.add(text(344, 84 + i * 52, k, { size: 14, bold: true, fill: L[i] }));
    s.add(text(344, 104 + i * 52, v, { size: 13, fill: C.dim }));
  });

  // gantt
  const x0 = 110;
  const u = 60;
  const bar = (name, unit, y, t0) => {
    const [, , layer] = nodes[name];
    const cls = s.track({ opacity: 0 }, [
      [t0 + unit, 0.25, { opacity: 1 }],
      [dur - 0.7, 0.4, { opacity: 0 }],
    ]);
    return `<g class="${cls}" opacity="1">${rect(x0 + unit * u + 2, y, u - 4, 26, { rx: 5, fill: C.panel2, stroke: L[layer], "stroke-width": 2 })}${text(x0 + unit * u + u / 2, y + 19, name, { size: 15, anchor: "middle", bold: true, fill: L[layer] })}</g>`;
  };
  const ty = 352;
  s.add(text(20, ty + 22, "1 worker", { size: 14, bold: true }));
  "abcdefg".split("").forEach((n, i) => s.add(bar(n, i, ty, 1)));
  const ty2 = 430;
  s.add(text(20, ty2 + 20, "3 workers", { size: 14, bold: true }));
  [
    ["a", 0, 0],
    ["d", 1, 0],
    ["f", 2, 0],
    ["g", 3, 0],
    ["b", 0, 1],
    ["e", 1, 1],
    ["c", 0, 2],
  ].forEach(([n, unit, lane]) => s.add(bar(n, unit, ty2 + lane * 32, 1)));
  // faint grid and axis
  for (let i = 0; i <= 7; i++)
    s.add(line(x0 + i * u, ty - 8, x0 + i * u, ty2 + 104, { stroke: C.panel, "stroke-width": 1 }));
  s.add(text(x0, ty2 + 124, "time, one unit per project build", { size: 12, fill: C.dim }));

  // sweeping clock
  const clock = s.path([
    [0, x0, 0],
    [1, x0, 0],
    [8, x0 + 7 * u, 0],
    [dur, x0 + 7 * u, 0],
  ]);
  const clockVis = s.track({ opacity: 0 }, [
    [0.8, 0.2, { opacity: 1 }],
    [8.3, 0.3, { opacity: 0 }],
  ]);
  s.add(
    `<g class="${clockVis}" opacity="0"><g class="${clock}"><line x1="0" y1="${ty - 12}" x2="0" y2="${ty2 + 104}" stroke="${C.amber}" stroke-width="2"/></g></g>`,
  );

  // totals
  const tot1 = s.track({ opacity: 0 }, [
    [8.0, 0.3, { opacity: 1 }],
    [dur - 0.7, 0.4, { opacity: 0 }],
  ]);
  const tot3 = s.track({ opacity: 0 }, [
    [5.0, 0.3, { opacity: 1 }],
    [dur - 0.7, 0.4, { opacity: 0 }],
  ]);
  s.add(
    `<g class="${tot1}" opacity="1">${text(x0 + 7 * u + 8, ty + 19, "7 units", { size: 13, bold: true, fill: C.red })}</g>`,
  );
  s.add(
    `<g class="${tot3}" opacity="1">${text(x0 + 4 * u + 8, ty2 + 20, "4 units", { size: 13, bold: true, fill: C.green })}</g>`,
  );

  s.add(
    text(300, 584, "Longest chain: a, d, f, g. A fourth worker would not help.", {
      size: 14,
      anchor: "middle",
      fill: C.green,
    }),
  );
  s.add(
    text(
      300,
      610,
      "Illustration with invented durations. Measured: --builders and --checkers did",
      { size: 12, anchor: "middle", fill: C.dim },
    ),
  );
  s.add(
    text(300, 628, "not beat the default on the 40-package, 4-core benchmark (page 2).", {
      size: 12,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  return s;
}

// ------------------------------------------------------------ editor modes
export function editorModes() {
  const dur = 13;
  const s = new Scene({
    name: "editor-modes",
    w: 600,
    h: 560,
    dur,
    title: "Editor modes: live-source versus boundary",
    desc: "You edit a function in core. In live-source mode the language server reads core's source and utils diagnostics update immediately. In boundary mode tsc -b --watch must first rewrite core's declaration file, then the language server reads it and utils updates after the rebuild.",
  });
  s.add(
    text(300, 34, "You edit packages/core/src/index.ts", {
      size: 18,
      anchor: "middle",
      bold: true,
    }),
  );

  const cols = [
    {
      x: 20,
      color: C.green,
      title: "Live-source (default)",
      steps: [
        "you type in core",
        "language server reads core's source",
        "utils diagnostics update",
      ],
      times: [1.0, 1.8, 2.6],
      verdict: ["✓ updates as you type", 3.2],
    },
    {
      x: 310,
      color: C.purple,
      title: "Boundary mode (opt-in)",
      steps: [
        "you type in core",
        "tsc -b --watch rewrites core/dist/index.d.ts",
        "language server reads the .d.ts",
        "utils diagnostics update",
      ],
      times: [1.0, 2.0, 5.5, 6.5],
      verdict: ["✓ updates after the rebuild", 7.2],
    },
  ];
  cols.forEach((c) => {
    s.add(text(c.x + 135, 74, c.title, { size: 16, anchor: "middle", bold: true, fill: c.color }));
    c.steps.forEach((label, i) => {
      const y = 94 + i * 84;
      const t = c.times[i];
      const box = s.track({ fill: C.panel, stroke: C.border }, [
        [t, 0.3, { fill: C.panel2, stroke: c.color }],
        [dur - 0.8, 0.5, { fill: C.panel, stroke: C.border }],
      ]);
      s.add(rect(c.x, y, 270, 60, { class: box, "stroke-width": 2.5 }));
      // wrap labels at ~30 chars
      const words = label.split(" ");
      const lines = [""];
      for (const w of words) {
        if ((lines.at(-1) + " " + w).trim().length > 30) lines.push(w);
        else lines[lines.length - 1] = (lines.at(-1) + " " + w).trim();
      }
      lines.forEach((ln, j) =>
        s.add(
          text(c.x + 135, y + (lines.length === 1 ? 36 : 26 + j * 20), ln, {
            size: 14,
            anchor: "middle",
          }),
        ),
      );
      if (i < c.steps.length - 1)
        s.add(arrow(c.x + 135, y + 60, c.x + 135, y + 84, { color: C.dim }));
    });
    const vy = 94 + c.steps.length * 84 - 14;
    const v = s.track({ opacity: 0 }, [
      [c.verdict[1], 0.3, { opacity: 1 }],
      [dur - 0.8, 0.5, { opacity: 0 }],
    ]);
    s.add(
      `<g class="${v}" opacity="1">${text(c.x + 135, vy + 14, c.verdict[0], { size: 15, anchor: "middle", bold: true, fill: c.color })}</g>`,
    );
  });
  // waiting marker in boundary mode
  const wait = s.track({ opacity: 0 }, [
    [2.4, 0.3, { opacity: 1 }],
    [5.4, 0.3, { opacity: 0 }],
  ]);
  s.add(
    `<g class="${wait}" opacity="0">${text(450, 238, "…waiting for the watch rebuild", { size: 12, anchor: "middle", fill: C.amber })}</g>`,
  );

  s.add(rect(20, 450, 560, 90, { fill: C.panel }));
  s.add(text(36, 478, "Go-to-definition lands in the source in both modes", { size: 14 }));
  s.add(
    text(36, 500, "(boundary mode follows declarationMap from the .d.ts back to src).", {
      size: 13,
      fill: C.dim,
    }),
  );
  s.add(
    text(36, 524, "Switch to boundary when an editor slows down on a large graph.", {
      size: 13,
      fill: C.dim,
    }),
  );
  return s;
}

// ---------------------------------------------------------------- pipeline
export function pipeline() {
  const dur = 21;
  const s = new Scene({
    name: "pipeline",
    w: 600,
    h: 560,
    dur,
    title: "pnpm check runs five steps and stops at the first failure",
    desc: "The steps run in order: format check, lint, typecheck, test-file typecheck, tests. In the first run every step passes. In the second run the typecheck step fails because tsconfig references drifted from package.json, and the steps after it are not run.",
  });
  s.add(text(300, 34, "pnpm check, step by step", { size: 18, anchor: "middle", bold: true }));

  const stages = [
    ["pnpm fmt:check", "Oxfmt, formatting only"],
    ["pnpm lint", "Oxlint, type-aware"],
    ["pnpm typecheck", "sync-refs --check, then tsc -b"],
    ["pnpm typecheck:tests", "tsc -p tsconfig.test.json per package"],
    ["pnpm test", "Vitest run"],
  ];
  const gap = 68;
  const y0 = 58;
  // run A: pass; run B: fail at stage 2
  const A = 1.0;
  const B = 11.0;
  const step = 1.1;
  stages.forEach(([cmd, sub], i) => {
    const y = y0 + i * gap;
    const aStart = A + i * step;
    const bStart = B + i * step;
    const bFails = i === 2;
    const bSkipped = i > 2;
    const changes = [
      [aStart, 0.25, { fill: C.panel2, stroke: C.amber }],
      [aStart + step - 0.1, 0.25, { fill: C.panel, stroke: C.green }],
      [8.0, 0.4, { fill: C.panel, stroke: C.border }],
    ];
    if (!bSkipped) {
      changes.push([bStart, 0.25, { fill: C.panel2, stroke: C.amber }]);
      changes.push([
        bStart + step - 0.1,
        0.25,
        { fill: C.panel, stroke: bFails ? C.red : C.green },
      ]);
    } else {
      changes.push([B + 3 * step, 0.3, { opacity: 0.35 }]);
    }
    changes.push([19.8, 0.4, { fill: C.panel, stroke: C.border, opacity: 1 }]);
    const box = s.track({ fill: C.panel, stroke: C.border, opacity: 1 }, changes);
    s.add(rect(20, y, 560, 58, { class: box, "stroke-width": 2.5 }));
    s.add(text(40, y + 26, cmd, { size: 16, mono: true, bold: true }));
    s.add(text(40, y + 46, sub, { size: 13, fill: C.dim }));
    const st = (label, color, on, off, staticOn) =>
      `<g class="${s.track({ opacity: 0 }, [
        [on, 0.2, { opacity: 1 }],
        [off, 0.3, { opacity: 0 }],
      ])}" opacity="${staticOn ? 1 : 0}">${text(560, y + 36, label, { size: 15, anchor: "end", bold: true, fill: color })}</g>`;
    s.add(st("running…", C.amber, aStart, aStart + step - 0.1, false));
    s.add(st("✓ pass", C.green, aStart + step - 0.1, 8.0, true));
    if (!bSkipped) {
      s.add(st("running…", C.amber, bStart, bStart + step - 0.1, false));
      s.add(
        st(
          bFails ? "✗ fail" : "✓ pass",
          bFails ? C.red : C.green,
          bStart + step - 0.1,
          19.8,
          false,
        ),
      );
    } else {
      s.add(st("not run", C.dim, B + 3 * step, 19.8, false));
    }
  });
  // run B failure explanation
  const why = s.track({ opacity: 0 }, [
    [B + 2 * step + 1.0, 0.3, { opacity: 1 }],
    [19.8, 0.4, { opacity: 0 }],
  ]);
  s.add(
    `<g class="${why}" opacity="0">${text(300, 424, "typecheck stopped: tsconfig references drifted from package.json.", { size: 14, anchor: "middle", fill: C.red })}${text(300, 444, "Fix: run pnpm sync-refs, commit the result.", { size: 14, anchor: "middle", fill: C.red })}</g>`,
  );
  const ok = s.track({ opacity: 0 }, [
    [A + 5 * step + 0.2, 0.3, { opacity: 1 }],
    [8.0, 0.4, { opacity: 0 }],
  ]);
  s.add(
    `<g class="${ok}" opacity="0">${text(300, 434, "All green. This is also what CI runs.", { size: 15, anchor: "middle", fill: C.green, bold: true })}</g>`,
  );

  s.add(
    text(300, 496, "The steps are chained with &&, so the first failure ends the run.", {
      size: 13,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  s.add(
    text(300, 518, "Each step is also a script you can run alone.", {
      size: 13,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  return s;
}

// --------------------------------------------------------------- sync-refs
export function syncRefs() {
  const dur = 14;
  const s = new Scene({
    name: "sync-refs",
    w: 600,
    h: 640,
    dur,
    title: "sync-refs turns workspace dependencies into tsconfig references",
    desc: 'You add "@acme/utils": "workspace:*" to apps/cli/package.json. pnpm sync-refs reads every workspace: dependency and rewrites the references array of apps/cli/tsconfig.json. In CI, sync-refs --check exits 0 when nothing would change.',
  });
  s.add(
    text(300, 34, "References are generated, never hand-edited", {
      size: 18,
      anchor: "middle",
      bold: true,
    }),
  );

  const mono = (x, y, t, o = {}) => text(x, y, t, { size: 13, mono: true, ...o });

  // box 1
  s.add(rect(20, 56, 560, 150, { fill: C.panel }));
  s.add(text(36, 78, "apps/cli/package.json", { size: 13, fill: C.dim }));
  s.add(mono(36, 104, "{"));
  s.add(mono(52, 126, '"dependencies": {'));
  s.add(mono(68, 148, '"@acme/core": "workspace:*",'));
  const l1 = s.track({ opacity: 0 }, [
    [1.0, 0.5, { opacity: 1 }],
    [13.3, 0.5, { opacity: 0 }],
  ]);
  s.add(
    `<g class="${l1}" opacity="1">${rect(60, 154, 340, 24, { fill: "#134e4a", stroke: C.green, "stroke-width": 1.5, rx: 5 })}${mono(68, 171, '"@acme/utils": "workspace:*"', { fill: C.green })}</g>`,
  );
  s.add(mono(52, 194, "}"));
  s.add(text(420, 171, "← you add this", { size: 13, fill: C.green }));

  // arrow 1 with command
  s.add(arrow(300, 206, 300, 262, { color: C.dim }));
  const cmd = s.track({ stroke: C.border, fill: C.bg }, [
    [3.0, 0.3, { stroke: C.amber, fill: C.panel2 }],
    [8.0, 0.4, { stroke: C.border, fill: C.bg }],
  ]);
  s.add(rect(190, 222, 220, 30, { class: cmd, rx: 15, fill: C.bg, "stroke-width": 2 }));
  s.add(
    text(300, 242, "pnpm sync-refs", {
      size: 14,
      anchor: "middle",
      mono: true,
      bold: true,
      fill: C.amber,
    }),
  );

  // sync script
  s.add(rect(20, 262, 560, 72, { fill: C.panel }));
  s.add(text(36, 286, "scripts/sync-refs.mjs", { size: 13, mono: true, fill: C.dim }));
  s.add(
    text(36, 308, "reads every workspace: dependency, rewrites each references array", {
      size: 14,
    }),
  );
  s.add(text(36, 326, "sorted, as relative paths", { size: 13, fill: C.dim }));

  s.add(arrow(300, 334, 300, 380, { color: C.dim }));

  // box 3
  s.add(rect(20, 380, 560, 150, { fill: C.panel }));
  s.add(text(36, 402, "apps/cli/tsconfig.json", { size: 13, fill: C.dim }));
  s.add(mono(36, 428, "{ …"));
  s.add(mono(52, 450, '"references": ['));
  s.add(mono(68, 472, '{ "path": "../../packages/core" },'));
  const l2 = s.track({ opacity: 0 }, [
    [6.0, 0.5, { opacity: 1 }],
    [13.3, 0.5, { opacity: 0 }],
  ]);
  s.add(
    `<g class="${l2}" opacity="1">${rect(60, 478, 400, 24, { fill: "#134e4a", stroke: C.green, "stroke-width": 1.5, rx: 5 })}${mono(68, 495, '{ "path": "../../packages/utils" }', { fill: C.green })}</g>`,
  );
  s.add(mono(52, 520, "]"));

  // token
  const tok = s.path([
    [0, 400, 166],
    [2.2, 400, 166],
    [3.4, 300, 236],
    [4.4, 300, 298],
    [5.6, 300, 420],
    [6.0, 300, 490],
    [dur, 300, 490],
  ]);
  const tv = s.track({ opacity: 0 }, [
    [2.4, 0.2, { opacity: 1 }],
    [6.3, 0.3, { opacity: 0 }],
  ]);
  s.add(`<g class="${tv}" opacity="0"><g class="${tok}">${dot(8, C.amber)}</g></g>`);

  // CI check
  const ci = s.track({ stroke: C.border }, [
    [8.2, 0.3, { stroke: C.green }],
    [13.3, 0.4, { stroke: C.border }],
  ]);
  s.add(rect(20, 552, 560, 56, { class: ci, fill: C.bg, "stroke-width": 2 }));
  s.add(text(36, 576, "CI: node scripts/sync-refs.mjs --check", { size: 14, mono: true }));
  const okc = s.track({ opacity: 0 }, [
    [8.4, 0.3, { opacity: 1 }],
    [13.3, 0.4, { opacity: 0 }],
  ]);
  s.add(
    `<g class="${okc}" opacity="1">${text(36, 597, "exit 0: nothing would change. Forget the step above and it exits 1.", { size: 13, fill: C.green })}</g>`,
  );
  return s;
}

// --------------------------------------------------------- paths vs workspace
export function pathsVsWorkspace() {
  const dur = 14;
  const s = new Scene({
    name: "paths-vs-workspace",
    w: 600,
    h: 600,
    dur,
    title: "tsconfig paths versus workspace dependencies",
    desc: "Five consumers compared. With tsconfig paths only the type checker understands the alias: Node fails on the emitted JavaScript and on TypeScript sources, and other tools need their own alias setup. With workspace:* and exports, every consumer resolves the import by the same rule.",
  });
  s.add(
    text(300, 32, "Same import, two ways to resolve it", {
      size: 18,
      anchor: "middle",
      bold: true,
    }),
  );
  s.add(
    pill(228, 48, 170, "tsconfig paths", {
      size: 13,
      color: C.red,
      stroke: C.red,
      fill: C.bg,
      mono: true,
      h: 28,
    }),
  );
  s.add(
    pill(410, 48, 170, "workspace:* + exports", {
      size: 12,
      color: C.green,
      stroke: C.green,
      fill: C.bg,
      mono: true,
      h: 28,
    }),
  );

  const rows = [
    ["tsc type check", ["ok", "resolves the alias"], ["ok", "resolves by exports"]],
    [
      "Node runs the emitted JS",
      ["bad", "alias is left in dist, Node cannot find it"],
      ["ok", "default → dist/index.js"],
    ],
    [
      "Node runs the .ts files",
      ["bad", "Node ignores tsconfig, same failure"],
      ["ok", "run with the @acme/source condition"],
    ],
    [
      "Vite, Vitest",
      ["warn", "needs alias config or a plugin (unverified)"],
      ["ok", "one conditions setting in the config"],
    ],
    [
      "Any other tool",
      ["warn", "its own alias table to keep in sync"],
      ["ok", "reads node_modules and exports"],
    ],
  ];
  const icon = { ok: ["✓", C.green], bad: ["✗", C.red], warn: ["!", C.amber] };
  const wrap = (t, n) => {
    const out = [""];
    for (const w of t.split(" ")) {
      if ((out.at(-1) + " " + w).trim().length > n) out.push(w);
      else out[out.length - 1] = (out.at(-1) + " " + w).trim();
    }
    return out;
  };
  rows.forEach(([who, p, ws], i) => {
    const y = 92 + i * 94;
    const t = 1.0 + i * 2.0;
    const reveal = s.track({ opacity: 0.2 }, [[t, 0.4, { opacity: 1 }]]);
    s.add(`<g class="${reveal}" opacity="1">`);
    s.add(text(20, y + 44, who, { size: 14, bold: true }));
    for (const [cell, x, c] of [
      [p, 228, "p"],
      [ws, 410, "w"],
    ]) {
      const [kind, label] = cell;
      const [glyph, color] = icon[kind];
      s.add(rect(x, y, 170, 82, { fill: C.panel, stroke: color, "stroke-width": 1.8 }));
      s.add(text(x + 18, y + 38, glyph, { size: 26, bold: true, fill: color, anchor: "middle" }));
      wrap(label, 17).forEach((ln, j) => s.add(text(x + 36, y + 30 + j * 17, ln, { size: 13 })));
      void c;
    }
    s.add("</g>");
  });
  s.add(
    text(300, 576, "Rows 2 and 3 on the paths side were run for this book; see page 11.", {
      size: 12,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  return s;
}
