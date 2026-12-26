// Collects the colours models name after a material in their code (STEEL = [150, 152, 150], rust: "#7a4526", or a colour with
// a comment such as // wood) and says how far apart they are. Reading only.
//   node experiments/textures/tools/materials.mjs        writes results/materials.json and prints the tables
import { readFileSync, readdirSync, existsSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lab, strength, hue, hex, rgb, unhex, middle, mean, apart, at } from "./oklab.mjs";

const here = dirname(fileURLToPath(import.meta.url)), exp = join(here, "../.."), dates = JSON.parse(readFileSync(join(here, "../results/dates.json"), "utf8"));
const WORDS = { steel: "steel", galvanised: "galv|galvanised|zinc", aluminium: "alu|aluminium|aluminum|alloy", brass: "brass|copper|bronze", rust: "rust|rusty", wood: "wood|oak|pine|ply|timber|handle_?wood", card: "card|kraft|cardboard|board|carton",
  paper: "paper", rubber: "rubber|tyre|tire", glass: "glass", cream: "cream|ivory", white: "white|offwhite", black: "black", red: "red|brick|maroon|crimson", orange: "orange|salmon|terracotta", yellow: "yellow|ochre|mustard", green: "green|sage|olive", blue: "blue|navy|teal", plastic: "plastic", dust: "dust", grime: "grime|dirt|mud|grease|oil" };
const SHADE = /^(d|l|dk|lt|dark|light|lo|hi|low|high|pale|deep|mid|edge|line|worn|faded|old|dim|shadow|shade|warm|cool|hot|dry|wet|2|3|4|a|b|c|new|bright|raw|ink|print|text|label|stain|run|core|end|ends|rim|sun|soft)$/;
const words = (n) => n.replace(/([a-z])([A-Z0-9])/g, "$1 $2").replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2").split(/[\s_$]+/).map((w) => w.toLowerCase()).filter(Boolean);
const kind = (n) => { const w = words(n), hit = Object.entries(WORDS).filter(([, re]) => w.some((x) => new RegExp(`^(${re})$`).test(x))); return hit.length === 1 ? { kind: hit[0][0], plain: w.length === 1 || !w.some((x) => SHADE.test(x)) } : null; };
const COLOUR = String.raw`(?:\[\s*(\d{1,3}(?:\.\d+)?)\s*,\s*(\d{1,3}(?:\.\d+)?)\s*,\s*(\d{1,3}(?:\.\d+)?)\s*\]|["'\x60](#[0-9a-fA-F]{6})["'\x60]|["'\x60](?:rgb\()?(\d{1,3}),\s*(\d{1,3}),\s*(\d{1,3})\)?["'\x60])`;
const named = new RegExp(String.raw`([A-Za-z_][A-Za-z0-9_]*)["']?\s*[:=]\s*(?:rgb\(|c\()?${COLOUR}`, "g"), any = new RegExp(COLOUR, "g");
const val = (m, k) => (m[k + 3] ? unhex(m[k + 3]) : [m[k] ?? m[k + 4], m[k + 1] ?? m[k + 5], m[k + 2] ?? m[k + 6]].map(Number));

const found = [], places = [["scout", "scout"], ["spec-weight/bare", "bare"], ["tiers", "tiers"]]; let models = 0; const withNames = new Set();
for (const [dir, group] of places) for (const f of readdirSync(join(exp, dir)).sort()) {
  const file = join(exp, dir, f, "model.js"); if (!existsSync(file) || (group === "tiers" && f.endsWith("-family"))) continue; models++;
  const seen = new Set(), add = (k, c, name, how, line) => { if (c.some((v) => !(v >= 0 && v <= 255)) || c.every((v) => v <= 1)) return; const id = k.kind + hex(c.map(Math.round)); if (seen.has(id)) return; seen.add(id); withNames.add(`${dir}/${f}`);
    const p = lab(c); found.push({ model: `${dir}/${f}`, line, date: group === "scout" ? dates[f] : group === "bare" ? "2026-12-07" : "2026-12-25", material: k.kind, plain: k.plain, name, how, hex: hex(c.map(Math.round)), light: +p[0].toFixed(1), strength: +strength(p).toFixed(1), hue: Math.round(hue(p)) }); };
  readFileSync(file, "utf8").split("\n").forEach((l, i) => {
    for (const m of l.matchAll(named)) { const k = kind(m[1]); if (k) add(k, val(m, 2), m[1], "name", i + 1); }
    const note = l.match(/\/\/\s*(.*)$/)?.[1], cols = [...l.matchAll(any)];
    if (note && note.split(/\s+/).length <= 4 && cols.length === 1) { const k = kind(note.replace(/[^A-Za-z ]/g, " ").trim().replace(/ /g, "_")); if (k) add({ ...k, plain: false }, val(cols[0], 1), `// ${note}`, "comment", i + 1); }
  });
}
// One entry per model and material: the plain name if it has one, else the middle of its shades.
const table = {};
for (const m of Object.keys(WORDS)) {
  const all = found.filter((x) => x.material === m), byModel = new Map(); for (const x of all) { if (!byModel.has(x.model)) byModel.set(x.model, []); byModel.get(x.model).push(x); }
  const one = [...byModel.values()].map((v) => v.find((x) => x.plain) || v.sort((a, b) => a.light - b.light)[v.length >> 1]).filter((x) => x.plain || m === "rust"); if (one.length < 3) continue;
  const labs = one.map((x) => lab(unhex(x.hex))), q = (k, p) => at(one.map((x) => x[k]).sort((a, b) => a - b), p), mid = [0, 1, 2].map((k) => middle(labs.map((p) => p[k]))), gaps = labs.flatMap((p, i) => labs.slice(i + 1).map((r) => apart(p, r)));
  const era = (a, b) => { const v = one.filter((x) => x.date >= a && x.date <= b); return v.length ? { n: v.length, light: Math.round(middle(v.map((x) => x.light))), strength: +middle(v.map((x) => x.strength)).toFixed(1) } : null; };
  table[m] = { models: one.length, middle: hex(rgb(mid)), light: [q("light", 0.1), middle(one.map((x) => x.light)), q("light", 0.9)].map(Math.round), strength: [q("strength", 0.1), middle(one.map((x) => x.strength)), q("strength", 0.9)],
    typicalGap: +middle(gaps).toFixed(1), widestGap: +Math.max(...gaps).toFixed(1), early: era("2026-12-07", "2026-12-08"), between: era("2026-12-09", "2026-12-23"), late: era("2026-12-24", "2026-12-24"), sports: era("2026-12-25", "2026-12-25"),
    weakest: one.toSorted((a, b) => a.strength - b.strength).slice(0, 3).map((x) => `${x.hex} ${x.model}:${x.line}`), strongest: one.toSorted((a, b) => b.strength - a.strength).slice(0, 3).map((x) => `${x.hex} ${x.model}:${x.line}`), darkest: one.toSorted((a, b) => a.light - b.light).slice(0, 2).map((x) => `${x.hex} ${x.model}:${x.line}`), lightest: one.toSorted((a, b) => b.light - a.light).slice(0, 2).map((x) => `${x.hex} ${x.model}:${x.line}`) };
}
writeFileSync(join(here, "../results/materials.json"), `{\n "models": ${models},\n "withNames": ${withNames.size},\n "table": ${JSON.stringify(table, null, 1)},\n "found": [\n${found.map((x) => "  " + JSON.stringify(x)).join(",\n")}\n ]\n}\n`);
console.log(`${models} models read, ${withNames.size} name at least one material colour, ${found.length} colours`);
const e = (x) => (x ? `${x.n}: L${x.light} S${x.strength}` : "");
console.table(Object.fromEntries(Object.entries(table).map(([k, t]) => [k, { n: t.models, middle: t.middle, light: t.light.join("/"), strength: t.strength.join("/"), gap: t.typicalGap, widest: t.widestGap, early: e(t.early), between: e(t.between), late: e(t.late) }])));
for (const [k, t] of Object.entries(table)) console.log(k, "| weak", t.weakest.join(", "), "| strong", t.strongest.join(", "), "| dark", t.darkest.join(", "), "| light", t.lightest.join(", "));
