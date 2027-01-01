// Regenerates docs/assets/*.svg. Run: node docs/diagrams/build.mjs
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const out = join(dirname(fileURLToPath(import.meta.url)), "..", "assets");
mkdirSync(out, { recursive: true });

const names = process.argv.slice(2);
const modules = ["layers", "resolution", "tscgraph", "flows", "charts", "graph", "more", "tools"];
for (const m of modules) {
  const mod = await import(`./${m}.mjs`);
  for (const fn of Object.values(mod)) {
    const scene = fn();
    if (names.length && !names.includes(scene.name)) continue;
    scene.write(out);
    console.log("wrote", scene.name + ".svg");
  }
}
