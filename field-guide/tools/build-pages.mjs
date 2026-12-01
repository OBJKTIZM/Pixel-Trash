// Makes one page per demo, site/demos/<id>/index.html, from site/app/page.html.
// Usage: node tools/build-pages.mjs          run after changing page.html or strategies.js
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { root } from "./chrome.mjs";
import { demos } from "./site.mjs";

const template = readFileSync(join(root, "site/app/page.html"), "utf8"), out = join(root, "site/demos");
const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let changed = 0;
for (const d of demos) {
  const html = template.replaceAll("{{id}}", d.id).replaceAll("{{kind}}", d.converted ? "demo" : "old").replaceAll("{{title}}", esc(d.title)).replaceAll("{{description}}", esc(d.line));
  const dir = join(out, d.id), file = join(dir, "index.html");
  mkdirSync(dir, { recursive: true });
  if (existsSync(file) && readFileSync(file, "utf8") === html) continue;
  writeFileSync(file, html);
  changed++;
}
const extra = readdirSync(out).filter((n) => !n.startsWith(".") && !demos.some((d) => d.id === n));
console.log(`${demos.length} pages, ${changed} written`);
if (extra.length) console.log(`Not in strategies.js any more (left alone): ${extra.join(", ")}`);
