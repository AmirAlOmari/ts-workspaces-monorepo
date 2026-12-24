// Tiny helper for hand-built, self-contained animated SVGs.
//
// Rules the output follows, so it plays everywhere the book is read:
//   - no scripts, no external fonts or images, no foreignObject (GitHub, GitLab and
//     iOS Safari render SVG inside <img> and block most other things);
//   - animation is CSS @keyframes only, one looping timeline per file;
//   - the attributes on each element are the STATIC state (what a reader sees with
//     reduced motion, or in a viewer that does not animate); keyframes override them.
//
// Usage: const s = new Scene({ name, w, h, dur, title, desc });
//        const k = s.track({ opacity: 0 }, [[1, 0.4, { opacity: 1 }], ...]);
//        s.add(`<rect class="${k}" .../>`);
//        s.write(dir)

import { writeFileSync } from "node:fs";
import { join } from "node:path";

export const C = {
  bg: "#0f172a",
  panel: "#1e293b",
  panel2: "#273449",
  border: "#475569",
  text: "#e2e8f0",
  dim: "#94a3b8",
  blue: "#60a5fa",
  green: "#34d399",
  amber: "#fbbf24",
  red: "#f87171",
  purple: "#a78bfa",
};

export const SANS = `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
export const MONO = `ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace`;

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const num = (n) => +n.toFixed(3);

export class Scene {
  constructor({ name, w, h, dur, title, desc }) {
    Object.assign(this, { name, w, h, dur, title, desc });
    this.body = [];
    this.css = [];
    this.n = 0;
  }

  add(markup) {
    this.body.push(markup);
    return this;
  }

  /**
   * Animate one element. `base` is the state at t=0 (and after the loop restarts);
   * `changes` is a list of [start, duration, props] that move the state, in seconds.
   * State holds between changes. Returns the class name to put on the element.
   */
  track(base, changes) {
    const id = `a${++this.n}`;
    const state = { ...base };
    const stops = [[0, { ...state }]];
    for (const [start, len, props] of [...changes].sort((a, b) => a[0] - b[0])) {
      stops.push([start, { ...state }]);
      Object.assign(state, props);
      stops.push([start + Math.max(len, 0.001), { ...state }]);
    }
    stops.push([this.dur, { ...state }]);
    const frames = stops
      .map(([t, p]) => {
        const body = Object.entries(p)
          .map(([k, v]) => `${k}:${v}`)
          .join(";");
        return `${num((t / this.dur) * 100)}%{${body}}`;
      })
      .join("");
    this.css.push(
      `@keyframes ${id}{${frames}}.${id}{animation:${id} ${this.dur}s linear infinite}`,
    );
    return id;
  }

  /** Move a point along waypoints: [[t, x, y], ...] -> class using transform: translate. */
  path(points, extra = {}) {
    const [, x0, y0] = points[0];
    const changes = points.slice(1).map(([t, x, y], i) => {
      const prev = points[i];
      return [prev[0], t - prev[0], { transform: `translate(${x}px,${y}px)`, ...extra }];
    });
    return this.track({ transform: `translate(${x0}px,${y0}px)`, ...extra }, changes);
  }

  svg() {
    const { w, h, title, desc } = this;
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title>
<desc id="d">${esc(desc)}</desc>
<style>
text{font-family:${SANS};fill:${C.text}}
.m{font-family:${MONO}}
.b{font-weight:700}
${this.css.join("\n")}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<rect width="${w}" height="${h}" rx="14" fill="${C.bg}"/>
${this.body.join("\n")}
</svg>
`;
  }

  write(dir) {
    writeFileSync(join(dir, `${this.name}.svg`), this.svg());
  }
}

// ---- drawing helpers -------------------------------------------------------

export const attrs = (o) =>
  Object.entries(o)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}="${v}"`)
    .join(" ");

export const rect = (x, y, w, h, o = {}) =>
  `<rect ${attrs({ x, y, width: w, height: h, rx: 10, fill: C.panel, stroke: C.border, "stroke-width": 1.5, ...o })}/>`;

export const text = (x, y, s, o = {}) => {
  const { size = 15, fill = C.text, anchor = "start", mono, bold, cls = "", ...rest } = o;
  const c = [mono ? "m" : "", bold ? "b" : "", cls].filter(Boolean).join(" ");
  return `<text ${attrs({ x, y, "font-size": size, fill, "text-anchor": anchor, class: c || undefined, ...rest })}>${esc(s)}</text>`;
};

export const line = (x1, y1, x2, y2, o = {}) =>
  `<line ${attrs({ x1, y1, x2, y2, stroke: C.border, "stroke-width": 2, ...o })}/>`;

/** Downward/any straight arrow with a head, drawn as line + triangle. */
export function arrow(x1, y1, x2, y2, o = {}) {
  const { color = C.border, width = 2, head = 8, cls } = o;
  const a = Math.atan2(y2 - y1, x2 - x1);
  const bx = x2 - Math.cos(a) * head;
  const by = y2 - Math.sin(a) * head;
  const px = Math.cos(a + Math.PI / 2) * (head * 0.6);
  const py = Math.sin(a + Math.PI / 2) * (head * 0.6);
  return `<g ${cls ? `class="${cls}"` : ""}><line ${attrs({ x1, y1, x2: bx, y2: by, stroke: color, "stroke-width": width })}/><polygon points="${x2},${y2} ${bx + px},${by + py} ${bx - px},${by - py}" fill="${color}"/></g>`;
}

export const dot = (r = 7, fill = C.amber) =>
  `<circle r="${r}" fill="${fill}" stroke="${C.bg}" stroke-width="2"/>`;

/** Small pill label. */
export const pill = (x, y, w, s, o = {}) => {
  const {
    fill = C.panel2,
    stroke = C.border,
    color = C.text,
    size = 13,
    mono = true,
    cls,
    h = 26,
  } = o;
  return `<g ${cls ? `class="${cls}"` : ""}>${rect(x, y, w, h, { rx: h / 2, fill, stroke, "stroke-width": 1.2 })}${text(x + w / 2, y + h / 2 + size * 0.35, s, { size, anchor: "middle", fill: color, mono })}</g>`;
};
