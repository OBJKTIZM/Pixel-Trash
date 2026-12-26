// Sorts the scout models into their batches and works out colour strength batch by batch. Reads results/colour.json (from
// colour.mjs), scout/objects.md and results/dates.json (the day each model was added, read once from the repo's history).
//   node experiments/textures/tools/drift.mjs        writes results/drift.json and prints the table
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { mean, middle, lab, strength, hue, unhex, at, apart } from "./oklab.mjs";

const here = dirname(fileURLToPath(import.meta.url)), read = (f) => readFileSync(join(here, f), "utf8");
const { models } = JSON.parse(read("../results/colour.json")), dates = JSON.parse(read("../results/dates.json"));
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const picks = new Set(Object.values(JSON.parse(read("../../scout/picks.json")).picks).map(slug));

// Every heading that names a batch, with the objects in the tables under it.
const batches = []; let now = null;
for (const line of read("../../scout/objects.md").split("\n")) {
  if (/^#+ .*(half|batch|batches)\b.*[(:]/i.test(line) && !/long run/i.test(line)) batches.push((now = { heading: line.replace(/^#+ /, ""), names: new Set() }));
  const cell = line.match(/^\| ([^|]+?) \|/)?.[1]; if (now && cell) for (const f of [slug(cell), slug(cell.split(/,| \(/)[0])]) now.names.add(f);
}
const base = (f) => f.replace(/-take-\d+$/, "");
const out = new Map(), lost = [];
for (const f of Object.keys(dates)) {
  if (!models[`scout/${f}`]) continue;
  const has = batches.filter((b) => b.names.has(f)), under = has.length ? has : batches.filter((b) => b.names.has(base(f)));
  const b = (f !== base(f) ? under.at(-1) : under[0]) || null; if (!b) { lost.push(f); continue; }
  if (!out.has(b)) out.set(b, []); out.get(b).push(f);
}
const stat = (list) => { const m = list.map((k) => models[k]), one = (v) => +v.toFixed(1);
  return { models: m.length, strength: one(mean(m.map((x) => x.strength))), middle: one(middle(m.map((x) => x.strength))), strongest: one(mean(m.map((x) => x.strongest))), grey: Math.round(100 * mean(m.map((x) => x.grey))), strong: Math.round(100 * mean(m.map((x) => x.strong))), light: Math.round(mean(m.map((x) => x.light))) }; };
const rows = [{ batch: "spec-weight's sixteen", date: "2026-12-07", ...stat(Object.keys(models).filter((k) => k.startsWith("spec-weight"))) }];
for (const b of batches) if (out.has(b)) { const f = out.get(b); rows.push({ batch: b.heading.replace(/ \((?=[^)]*20|.*ask|.*picked|.*run).*$/, "").replace(/, with shape notes.*|, the bare prompt.*/, ""), date: f.map((x) => dates[x]).sort()[0], ...stat(f.map((x) => `scout/${x}`)), picked: f.filter((x) => picks.has(x)).length, folders: f }); }
const byDay = {}; for (const [f, d] of Object.entries(dates)) if (models[`scout/${f}`]) (byDay[d] ||= []).push(`scout/${f}`);
const days = Object.entries(byDay).sort().map(([date, f]) => ({ date, ...stat(f) }));
const pickedDays = Object.entries(byDay).sort().map(([date, f]) => ({ date, f: f.filter((k) => picks.has(k.slice(6))) })).filter((x) => x.f.length).map(({ date, f }) => ({ date, ...stat(f) }));
// The same colour against itself, so a batch of tyres can't pass for drift: of the models that show a red (or a blue, and so on)
// on at least a tenth of their surface, how strong is it? Read off the surface, whatever the code calls it.
const HUES = { red: [5, 38], "orange and brown": [38, 75], "yellow and cream": [75, 110], green: [110, 200], blue: [200, 290] }, ERAS = [["2026-12-07", "2026-12-08"], ["2026-12-09", "2026-12-10"], ["2026-12-11", "2026-12-23"], ["2026-12-24", "2026-12-25"]], sameHue = [];
for (const [name, [a, b]] of Object.entries(HUES)) for (const [from, to] of ERAS) {
  const all = Object.entries(dates).filter(([f, d]) => d >= from && d <= to && models[`scout/${f}`]).map(([f]) => models[`scout/${f}`]);
  const best = all.map((m) => Math.max(0, ...m.palette.filter((p) => p.share >= 0.1).map((p) => lab(unhex(p.hex))).filter((p) => hue(p) >= a && hue(p) < b).map(strength))).filter((v) => v >= 3).sort((x, y) => x - y);
  sameHue.push({ colour: name, from, to, models: all.length, showIt: best.length, share: Math.round((100 * best.length) / all.length), strength: +middle(best).toFixed(1), strongTenth: +at(best, 0.9).toFixed(1) });
}
// The strongest colour that covers at least a tenth of a model, and how many models have one of 8 or more.
const top = (m) => Math.max(0, ...m.palette.filter((p) => p.share >= 0.1).map((p) => strength(lab(unhex(p.hex)))));
const eras = ERAS.map(([from, to]) => { const m = Object.entries(dates).filter(([f, d]) => d >= from && d <= to && models[`scout/${f}`]).map(([f]) => models[`scout/${f}`]);
  return { from, to, models: m.length, strength: +mean(m.map((x) => x.strength)).toFixed(1), haveStrongColour: Math.round((100 * m.filter((x) => top(x) >= 8).length) / m.length) }; });
// The liked models that can be built clean: does wear change their main colour, or only cover some of it?
const kept = Object.keys(models).filter((k) => k.endsWith(" (clean)")).map((k) => { const clean = models[k].palette.toSorted((a, b) => b.share - a.share)[0], c = lab(unhex(clean.hex)), name = k.replace(" (clean)", "");
  const worn = models[name].palette.map((p) => ({ ...p, moved: apart(lab(unhex(p.hex)), c) })).sort((a, b) => a.moved - b.moved)[0];
  return { model: name, clean: clean.hex, worn: worn.hex, moved: +worn.moved.toFixed(1), areaKept: Math.round((100 * worn.share) / clean.share) }; });
writeFileSync(join(here, "../results/drift.json"), JSON.stringify({ rows, eras, days, pickedDays, sameHue, kept, notPlaced: lost }, null, 1) + "\n");
console.table(rows.map(({ folders, ...r }) => r)); console.table(days); console.table(pickedDays); console.table(sameHue); console.table(eras); console.table(kept); console.log("in no batch table:", lost.join(", "));
