// What the tools need to know about the site: the demos, in order, and which are converted.
import { existsSync, readFileSync } from "node:fs";
import vm from "node:vm";
import { join } from "node:path";
import { root } from "./chrome.mjs";

const ctx = { window: {} };
vm.runInNewContext(readFileSync(join(root, "site/strategies.js"), "utf8"), ctx);
const { layoutOf, slug } = await import(join(root, "site/app/layouts.js"));
export const all = ctx.window.STRATEGIES.flatMap((g) => g.items.map(([title, line, kind]) => ({ id: slug(title), title, line: line.replace(/`/g, ""), group: g.n, concept: kind === "note", layout: layoutOf(slug(title)), converted: existsSync(join(root, `site/demos/${slug(title)}/demo.js`)) })));
export const demos = all.filter((x) => !x.concept);
