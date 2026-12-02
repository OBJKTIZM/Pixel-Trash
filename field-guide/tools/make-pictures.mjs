// Draws the card pictures, site/pics/<id>-dark.webp and -light.webp.
// Usage: node tools/make-pictures.mjs [--all] [<id> ...]
// With no ids it draws pictures that are missing, and redraws those of demos with views (views(state)) whose files changed.
// Other pictures were composed by hand for the card and are kept: redraw one by naming its id.
// A demo with views is drawn by app/card.html. Any other is a crop of its own page.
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
const source = (d) => join(root, `site/demos/${d.id}/demo.js`);
const hasViews = (d) => /^\s*(async\s+)?views\s*\(/m.test(readFileSync(source(d), "utf8"));
const mark = (d) => { const h = createHash("sha1"); for (const f of [...files(source(d))].filter((f) => !/\/viewer\.js$/.test(f)).sort()) h.update(readFileSync(f)); return h.digest("hex").slice(0, 12); };
const missing = (d) => !existsSync(join(pics, `${d.id}-dark.webp`)) || !existsSync(join(pics, `${d.id}-light.webp`));

const todo = demos.filter((d) => (asked.length ? asked.includes(d.id) : all || missing(d) || (hasViews(d) && made[d.id] !== mark(d))));
if (!todo.length) { console.log("All pictures are up to date"); process.exit(); }
const c = await start({ before: `globalThis.PT_PICTURES = true; document.documentElement.dataset.captions = "none";` });
const W = 352, H = 220;
let bad = 0;
for (const d of todo) {
  try {
    for (const scheme of ["dark", "light"]) {
      let clip = { x: 0, y: 0, width: W, height: H, scale: 1 };
      if (hasViews(d)) {
        await c.view(400, 300, { scheme, scale: 2 });
        await c.open(`app/card.html?d=${d.id}`);
      } else {
        await c.view(1100, 760, { scheme, scale: 2 });
        await c.open(`demos/${d.id}/`);
      }
      if (!(await c.until("!!document.body?.dataset.ready", 40))) throw new Error(c.errors[0] || "took too long");
      if (!hasViews(d)) {      // the middle of the stage, at the card's shape
        await sleep(1400);
        const r = await c.ev(`(() => { const b = document.querySelector("#stage").getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; })()`);
        let w = r.w, h = (w * H) / W;
        if (h > r.h) { h = r.h; w = (h * W) / H; }
        clip = { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, width: w, height: h, scale: W / w };
      }
      await sleep(100);
      await c.shot(join(pics, `${d.id}-${scheme}.webp`), { quality: 80, clip });
    }
    made[d.id] = mark(d);
    writeFileSync(list, JSON.stringify(made, null, 1) + "\n");
  } catch (e) { bad++; console.log(`${d.id}: ${String(e.message).slice(0, 200)}`); }
}
c.stop();
console.log(`${todo.length - bad} drawn${bad ? `, ${bad} failed` : ""}`);
process.exit(bad ? 1 : 0);
