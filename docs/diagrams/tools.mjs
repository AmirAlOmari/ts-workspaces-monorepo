import { Scene, C, rect, text } from "./lib.mjs";

const IDLE = { fill: C.panel, stroke: C.border };
const AMBER = { fill: C.panel2, stroke: C.amber };

// One import, many consumers: how each one is told to use sources, and what it reads on its own.
// Every cell was run for this book (see page 15).
export function consumers() {
  const dur = 22;
  const s = new Scene({
    name: "consumers",
    w: 600,
    h: 640,
    dur,
    title: "What each tool reads from tsconfig",
    desc: "Node needs a conditions flag and ignores tsconfig. tsc reads customConditions and paths. tsx and esbuild read paths but need a conditions flag. Vite 8 build reads both automatically. Vitest reads neither and needs ssr.resolve.conditions.",
  });
  s.add(
    text(300, 32, "Who reads tsconfig, who needs a flag", {
      size: 18,
      anchor: "middle",
      bold: true,
    }),
  );
  const cols = [
    ["tool", 20, 150],
    ["customConditions", 176, 128],
    ["paths", 310, 86],
    ["to run on sources", 402, 178],
  ];
  cols.forEach(([t, x, w]) => {
    if (t !== "tool")
      s.add(text(x + w / 2, 66, t, { size: 13, anchor: "middle", bold: true, fill: C.dim }));
  });
  const rows = [
    ["Node 24", ["no", "n/a"], ["no", ""], "--conditions=@acme/source"],
    ["tsc / tsserver", ["yes", "reads it"], ["yes", ""], "customConditions"],
    ["tsx 4.23", ["no", ""], ["yes", ""], "--conditions=@acme/source"],
    ["esbuild 0.28", ["no", ""], ["yes", "bundling"], "--conditions=@acme/source"],
    ["Vite 8.4 build", ["yes", "automatic"], ["yes", "automatic"], "nothing to set"],
    ["Vitest 5.0", ["no", ""], ["no", ""], "ssr.resolve.conditions"],
  ];
  const mark = { yes: ["✓", C.green], no: ["✗", C.red] };
  rows.forEach(([tool, cc, pa, how], i) => {
    const y = 80 + i * 72;
    const t = 1.0 + i * 2.6;
    const k = s.track({ opacity: 0.25 }, [
      [t, 0.4, { opacity: 1 }],
      [dur - 0.8, 0.5, { opacity: 0.25 }],
    ]);
    const hl = s.track(IDLE, [
      [t, 0.3, AMBER],
      [t + 1.8, 0.3, IDLE],
      [dur - 0.8, 0.5, IDLE],
    ]);
    s.add(rect(20, y, 560, 62, { class: hl, "stroke-width": 2, rx: 10 }));
    s.add(`<g class="${k}" opacity="1">`);
    s.add(text(32, y + 37, tool, { size: 15, bold: true }));
    [
      [cc, 240],
      [pa, 353],
    ].forEach(([[kind, note], cx]) => {
      const [g, color] = mark[kind];
      s.add(text(cx, y + 33, g, { size: 24, anchor: "middle", bold: true, fill: color }));
      if (note) s.add(text(cx, y + 52, note, { size: 11, anchor: "middle", fill: C.dim }));
    });
    s.add(
      text(491, y + 37, how, {
        size: how.length > 24 ? 11.5 : 13,
        anchor: "middle",
        mono: true,
        fill: how === "nothing to set" ? C.green : C.amber,
      }),
    );
    s.add("</g>");
  });
  s.add(
    text(
      300,
      548,
      "Node 24.24, tsx 4.23.18, esbuild 0.28.2, Vite 8.4.6, Vitest 5.0.5 (Vite 8.3.5).",
      { size: 12, anchor: "middle", fill: C.dim },
    ),
  );
  s.add(
    text(300, 570, "Vitest with no flag still passes when dist exists, testing dist, not source.", {
      size: 13,
      anchor: "middle",
      fill: C.amber,
    }),
  );
  s.add(
    text(300, 604, "Unbundled output (esbuild transform only, tsc emit) keeps the alias text.", {
      size: 12,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  return s;
}

// Nx with .d.ts inputs: stale cache hit when the input list is not transitive.
export function nxStale() {
  const dur = 22;
  const s = new Scene({
    name: "nx-stale",
    w: 600,
    h: 560,
    dur,
    title: "Nx with non-transitive .d.ts inputs can reuse a stale result",
    desc: "core gets a required field. mid only re-exports core, so its .d.ts text is unchanged. With transitive false Nx restores app from cache and misses the type error; with transitive true it rebuilds app and reports the error, as tsc -b does.",
  });
  s.add(
    text(300, 32, "Same edit, two Nx input settings", { size: 18, anchor: "middle", bold: true }),
  );
  const lanes = [
    {
      x: 20,
      title: "transitive: false",
      color: C.red,
      t: 1.0,
      appLabel: "local cache: stale pass",
      appColor: C.red,
      cache: true,
    },
    {
      x: 310,
      title: "transitive: true",
      color: C.green,
      t: 11.0,
      appLabel: "rebuilt: TS2741 reported",
      appColor: C.green,
      cache: false,
    },
  ];
  lanes.forEach((l) => {
    s.add(
      text(l.x + 135, 66, l.title, {
        size: 15,
        anchor: "middle",
        mono: true,
        bold: true,
        fill: l.color,
      }),
    );
    const nodes = [
      ["core", "rebuilt", C.amber, true],
      ["mid", "rebuilt (export *)", C.amber, true],
      ["app", l.appLabel, l.appColor, !l.cache],
    ];
    nodes.forEach(([n, label, color, ran], i) => {
      const y = 86 + i * 104;
      const t = l.t + 0.6 + i * 2.2;
      const box = s.track(IDLE, [
        [t, 0.3, ran ? AMBER : { fill: C.panel2, stroke: C.red }],
        [t + 1.6, 0.3, { fill: C.panel, stroke: color }],
        [dur - 0.8, 0.5, IDLE],
      ]);
      s.add(rect(l.x, y, 270, 86, { class: box, "stroke-width": 2.5 }));
      s.add(
        text(l.x + 16, y + 32, n === "app" ? "apps/app" : `packages/${n}`, {
          size: 16,
          bold: true,
        }),
      );
      const lt = s.track({ opacity: 0.3 }, [
        [t + 1.6, 0.3, { opacity: 1 }],
        [dur - 0.8, 0.5, { opacity: 0.3 }],
      ]);
      s.add(
        `<g class="${lt}" opacity="1">${text(l.x + 16, y + 62, label, { size: 13, fill: color, bold: true })}</g>`,
      );
    });
  });
  s.add(
    text(300, 424, "Ground truth, tsc -b: apps/app fails with TS2741.", {
      size: 14,
      anchor: "middle",
      fill: C.text,
      bold: true,
    }),
  );
  s.add(
    text(300, 452, "mid's .d.ts is just export * from core, so its text never changes.", {
      size: 13,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  s.add(
    text(300, 474, "Without transitive hashing, app's inputs look unchanged.", {
      size: 13,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  s.add(
    text(300, 510, "Nx 24.0.1, TS 7.0.2. tsc -b handles this case correctly (page 2).", {
      size: 12,
      anchor: "middle",
      fill: C.dim,
    }),
  );
  return s;
}
