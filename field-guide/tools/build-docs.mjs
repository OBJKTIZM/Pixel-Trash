// Regenerates data/strategies.json and docs/strategies.md from site/strategies.js, and the counts and built list in docs/demos.md.
// Usage: node tools/build-docs.mjs
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import vm from "node:vm";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ctx = { window: {} };
vm.runInNewContext(readFileSync(join(root, "site/strategies.js"), "utf8"), ctx);
const groups = ctx.window.STRATEGIES;

const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const flat = groups.flatMap((g) =>
  g.items.map(([title, description, kind, example]) => ({
    id: slug(title),
    group: g.k,
    groupName: g.n,
    title,
    description,
    kind,
    example: example || null,
  }))
);

const ids = new Set(flat.map((s) => s.id));
if (ids.size !== flat.length) throw new Error("Duplicate card ids: two titles slug to the same id");

writeFileSync(join(root, "data/strategies.json"), JSON.stringify(flat, null, 2) + "\n");

let md = `# Low-Poly Strategies\n\nGenerated from \`site/strategies.js\` by \`node tools/build-docs.mjs\`. Do not edit by hand.\n\n${flat.length} strategies in ${groups.length} groups. Kind = the type of example the card will hold.\n`;
for (const g of groups) {
  md += `\n## ${g.n} (${g.items.length})\n\n`;
  for (const [title, description, kind, example] of g.items) {
    md += `- **${title}** — ${description}`;
    md += kind === "note" ? ` _(concept, no example)_\n` : ` _${kind}: ${example}_\n`;
  }
}
writeFileSync(join(root, "docs/strategies.md"), md);
console.log(`Wrote ${flat.length} strategies to data/strategies.json and docs/strategies.md`);

// docs/demos.md: the "To build" and "Group changes" tables are written by hand, the rest is filled in here.
const { layoutOf, LAYOUTS } = await import(pathToFileURL(join(root, "site/app/layouts.js")).href);
const layoutName = Object.fromEntries(LAYOUTS.map(([k, n]) => [k, n]));
const demosFile = join(root, "docs/demos.md");
const part = (text, name, body) => {
  const found = new RegExp(`(<!-- ${name}:[^\n]*-->\n)[\\s\\S]*?(<!-- /${name} -->)`);
  if (!found.test(text)) throw new Error(`docs/demos.md has no ${name} markers`);
  return text.replace(found, (_, a, b) => `${a}${body}\n${b}`);
};
let list = readFileSync(demosFile, "utf8");
const rowsOf = (name) => list.match(new RegExp(`\\n## ${name}\\n([\\s\\S]*?)\\n## `))?.[1].split("\n").filter((l) => l.startsWith("|")).slice(2).map((l) => l.split("|").map((c) => c.trim()).slice(1, -1));
const planned = rowsOf("To build"), changes = rowsOf("Group changes") || [];
if (!planned) throw new Error("docs/demos.md has no To build section");
// Groups in this list: the site's, with the changes applied. New ones follow the first group they take a card from.
const renamed = new Map(changes.filter((r) => r[0] === "**All**").map((r) => [r[1], r[2]])), moved = new Map(changes.filter((r) => r[0] !== "**All**").map((r) => [slug(r[0]), r[2]]));
const groupOf = (s) => moved.get(s.id) ?? renamed.get(s.groupName) ?? s.groupName;
const listGroups = groups.map((g) => renamed.get(g.n) ?? g.n);
for (const [id, name] of moved) if (!listGroups.includes(name)) {
  const from = flat.find((s) => s.id === id)?.groupName, at = listGroups.indexOf(renamed.get(from) ?? from);
  listGroups.splice(at + 1, 0, name);
}
// Then sorted by the hand-written Group order table, if there is one. Groups it leaves out go last.
const order = (rowsOf("Group order") || []).map((r) => r[0]);
const rank = (n) => (order.includes(n) ? order.indexOf(n) : order.length);
listGroups.sort((a, b) => rank(a) - rank(b));
const hasDemo = (s) => existsSync(join(root, `site/demos/${s.id}/demo.js`));
const built = flat.filter(hasDemo), concepts = flat.filter((s) => !hasDemo(s) && s.kind === "note"), missing = flat.filter((s) => !hasDemo(s) && s.kind !== "note");
const status = (name) => planned.filter((r) => r.at(-1) === name).length;
list = part(list, "counts", [
  "| | Demos |", "|---|---|",
  `| Built | ${built.length} |`,
  ...(missing.length ? [`| On the site without a demo | ${missing.length} |`] : []),
  `| Concept cards, no demo | ${concepts.length} |`,
  `| To build | ${planned.length} (${["idea", "ready", "building"].map((k) => `${status(k)} ${k}`).join(", ")}) |`,
  `| **All** | **${flat.length + planned.length}** |`,
  "", "| Group | Built | Concept | To build | All |", "|---|---|---|---|---|",
  ...listGroups.map((n) => { const a = built.filter((s) => groupOf(s) === n).length, b = flat.filter((s) => groupOf(s) === n).length - a, c = planned.filter((r) => r[2] === n).length; return `| ${n} | ${a} | ${b} | ${c} | ${a + b + c} |`; }),
].join("\n"));
let out = `\n## Built (${built.length})\n\nFilled in from \`site/strategies.js\`, with the group changes above. Don't edit here. What each demo simplifies is in \`demo-notes.md\`.\n`;
for (const name of listGroups) {
  const here = built.filter((s) => groupOf(s) === name);
  if (here.length) out += `\n### ${name} (${here.length})\n\n| Demo | Line | Layout |\n|---|---|---|\n${here.map((s) => `| [${s.title}](../site/demos/${s.id}/demo.js) | ${s.description} | ${layoutName[layoutOf(s.id)]} |`).join("\n")}\n`;
}
for (const [name, items] of [["On the site without a demo", missing], ["Concept cards, no demo", concepts]]) if (items.length) out += `\n## ${name} (${items.length})\n\n| Card | Line | Group |\n|---|---|---|\n${items.map((s) => `| ${s.title} | ${s.description} | ${groupOf(s)} |`).join("\n")}\n`;
list = part(list, "built", out);
writeFileSync(demosFile, list);
console.log(`docs/demos.md: ${built.length} built, ${concepts.length} concepts, ${planned.length} to build`);

// site/ideas.js: the "To build" rows for the Ideas page. Only what a visitor reads: the title, the line and what it could show.
const plain = (t = "") => t.replace(/\*\*[^*]+:\*\*\s*/g, "").replace(/\*\*|`/g, "").trim();
const ideas = listGroups.map((n) => [n, planned.filter((r) => r[2] === n).map((r) => [plain(r[0]), plain(r[1]), plain(r[3])])]).filter(([, rows]) => rows.length);
writeFileSync(join(root, "site/ideas.js"), `// Made from the "To build" table in docs/demos.md by tools/build-docs.mjs. Don't edit here.\n// [group, [[title, line, what the demo could show], ...]]\nwindow.IDEAS = [\n${ideas.map(([n, rows]) => ` [${JSON.stringify(n)}, [\n${rows.map((r) => `  ${JSON.stringify(r)},`).join("\n")}\n ]],`).join("\n")}\n];\n`);
console.log(`site/ideas.js: ${planned.length} ideas`);
const names = planned.map((r) => slug(r[0]));
for (const r of planned) {
  if (r.length !== 8) console.log(`  Row "${r[0]}" has ${r.length} columns, expected 8`);
  else if (!["idea", "ready", "building"].includes(r[7])) console.log(`  "${r[0]}" has an unknown status: ${r[7]}`);
  if (ids.has(slug(r[0]))) console.log(`  "${r[0]}" is in strategies.js now: delete its row under To build`);
  if (!listGroups.includes(r[2])) console.log(`  "${r[0]}" has an unknown group: ${r[2]}`);
  if (names.indexOf(slug(r[0])) !== names.lastIndexOf(slug(r[0]))) console.log(`  "${r[0]}" is listed twice`);
}
for (const n of listGroups) if (order.length && !order.includes(n)) console.log(`  Group order: ${n} isn't listed, so it goes last`);
for (const n of order) if (!listGroups.includes(n)) console.log(`  Group order: no group called "${n}"`);
for (const s of missing) console.log(`  "${s.title}" is on the site without a demo`);
for (const [card, from, to] of changes) {
  const s = flat.find((x) => x.id === slug(card)), all = card === "**All**";
  if (!all && !s) console.log(`  Group changes: no card called "${card}"`);
  else if (all ? groups.some((g) => g.n === to) && !groups.some((g) => g.n === from) : s.groupName === to) console.log(`  Group changes: the site already matches "${card}" to ${to}. Delete the row`);
  else if (all ? !groups.some((g) => g.n === from) : s.groupName !== from) console.log(`  Group changes: "${card}" isn't in ${from} on the site`);
}
