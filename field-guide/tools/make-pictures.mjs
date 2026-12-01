// Draws the card pictures, site/pics/<id>-dark.webp and -light.webp, for demos whose files changed.
// Usage: node tools/make-pictures.mjs [--all] [<id> ...]
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { root, sleep, start } from "./chrome.mjs";
import { demos } from "./site.mjs";

const args = process.argv.slice(2), all = args.includes("--all"), asked = args.filter((a) => !a.startsWith("--"));
const pics = join(root, "site/pics"), list = join(pics, "made.json");
mkdirSync(pics, { recursive: true });
const made = existsSync(list) ? JSON.parse(readFileSync(list, "utf8")) : {};

// A demo's picture depends on its own file and every local file that one loads.
const texts = new Map();
function files(file, seen = new Set()) {
  if (seen.has(file) || !existsSync(file) || !statSync(file).isFile()) return seen;
  seen.add(file);
  if (!/\.js$/.test(file) || file.includes("/vendor/")) return seen;
  if (!texts.has(file)) texts.set(file, readFileSync(file, "utf8"));
  for (const m of texts.get(file).matchAll(/(?:from|import)\s*\(?\s*["'](\.[^"']+)["']|new URL\(["'](\.[^"']+)["']/g)) files(resolve(dirname(file), m[1] || m[2]), seen);
  return seen;
}
const old = (d) => existsSync(join(root, `site/examples/${d.id}.js`));
const source = (d) => join(root, old(d) ? `site/examples/${d.id}.js` : `site/demos/${d.id}/demo.js`);
const mark = (d) => { const h = createHash("sha1"); for (const f of [...files(source(d))].filter((f) => !/\/(viewer|lesson)\.js$/.test(f)).sort()) h.update(readFileSync(f)); return h.digest("hex").slice(0, 12); };

const todo = demos.filter((d) => (asked.length ? asked.includes(d.id) : all || made[d.id] !== mark(d) || !existsSync(join(pics, `${d.id}-dark.webp`)) || !existsSync(join(pics, `${d.id}-light.webp`))));
if (!todo.length) { console.log("All pictures are up to date"); process.exit(); }
const c = await start();
let bad = 0;
for (const d of todo) {
  try {
    for (const scheme of ["dark", "light"]) {
      await c.view(400, 300, { scheme, scale: 2 });
      await c.open(`app/card.html?d=${d.id}&kind=${old(d) ? "old" : "new"}`);
      if (!(await c.until("!!document.body?.dataset.ready", 40))) throw new Error(c.errors[0] || "took too long");
      await sleep(100);
      await c.shot(join(pics, `${d.id}-${scheme}.webp`), { quality: 80, clip: { x: 0, y: 0, width: 352, height: 220, scale: 1 } });
    }
    made[d.id] = mark(d);
    writeFileSync(list, JSON.stringify(made, null, 1) + "\n");
  } catch (e) { bad++; console.log(`${d.id}: ${String(e.message).slice(0, 200)}`); }
}
c.stop();
console.log(`${todo.length - bad} drawn${bad ? `, ${bad} failed` : ""}`);
process.exit(bad ? 1 : 0);
