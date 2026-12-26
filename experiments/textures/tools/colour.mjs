// Reads the colours on the surface of models and writes how strong and how light they are. From the repo root:
//   node experiments/textures/tools/colour.mjs                    every scout model, spec-weight's sixteen and the tiers objects
//   node experiments/textures/tools/colour.mjs scout/anvil tiers/cleaver     just these folders, printed only
// Writes results/colour.json. Reading only: no model is changed. Needs Google Chrome.
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { open } from "./headless.mjs";
import { lab, strength, hue, hex, rgb, mean, at, apart } from "./oklab.mjs";

const here = dirname(fileURLToPath(import.meta.url)), exp = join(here, "../.."), asked = process.argv.slice(2);
const HAND = ["cleaver", "bread-knife", "steak-knife", "paring-knife", "pocket-knife", "hunting-knife", "machete", "snap-off-cutter"];
const EIGHT = ["paper-cup", "milk-carton", "stovetop-kettle", "remote-control", "teddy-bear", "bicycle", "toaster", "boombox"];
const dirs = (d) => readdirSync(join(exp, d)).filter((f) => existsSync(join(exp, d, f, "model.js"))).sort();
const jobs = asked.length ? asked.map((f) => ({ folder: f })) : [
  ...dirs("scout").map((f) => ({ folder: `scout/${f}` })),
  ...dirs("spec-weight/bare").map((f) => ({ folder: `spec-weight/bare/${f}` })),
  ...[...EIGHT, ...HAND].flatMap((f) => [{ folder: `tiers/${f}`, args: ["lowest"] }, { folder: `tiers/${f}`, args: ["lowest", { clean: true }], clean: true }])];

// The few colours a surface is made of: points sorted into small boxes, the biggest box taken, everything near it with it.
function palette(labs) {
  let left = labs; const out = [];
  while (out.length < 6 && left.length > labs.length * 0.03) {
    const boxes = new Map(); for (const p of left) { const k = p.map((v, i) => Math.floor(v / (i ? 3 : 6))).join(); boxes.set(k, (boxes.get(k) || []).concat([p])); }
    let mid = [...boxes.values()].reduce((a, b) => (b.length > a.length ? b : a)); mid = [0, 1, 2].map((k) => mean(mid.map((p) => p[k])));
    const near = left.filter((p) => apart(p, mid) < 8); if (!near.length) break;
    const c = [0, 1, 2].map((k) => mean(near.map((p) => p[k])));
    out.push({ hex: hex(rgb(c)), share: +(near.length / labs.length).toFixed(2) }); left = left.filter((p) => apart(p, mid) >= 8);
  }
  return out;
}
const one = (v) => +v.toFixed(1);
function sum(got) {
  const bytes = Buffer.from(got.rgb, "base64"), labs = []; for (let i = 0; i < bytes.length; i += 3) labs.push(lab([bytes[i], bytes[i + 1], bytes[i + 2]]));
  const s = labs.map(strength).sort((a, b) => a - b), l = labs.map((p) => p[0]).sort((a, b) => a - b), avg = [0, 1, 2].map((k) => mean(labs.map((p) => p[k])));
  return { strength: one(mean(s)), strongest: one(at(s, 0.9)), grey: +(s.filter((v) => v < 3).length / s.length).toFixed(2), strong: +(s.filter((v) => v >= 8).length / s.length).toFixed(2),
    light: one(mean(l)), dark10: one(at(l, 0.1)), light10: one(at(l, 0.9)), hue: Math.round(hue(avg)), average: hex(rgb(avg)), palette: palette(labs),
    clear: got.clear, metal: got.metal, textures: got.textures, notes: got.notes };
}

// Four browsers share the list. Each model starts from the same seed, so which browser builds it makes no difference.
const models = {}, failed = {}, todo = jobs.map((j) => ({ ...j, key: j.folder + (j.clean ? " (clean)" : "") }));
await Promise.all([...Array(Math.min(4, jobs.length))].map(async () => {
  const stage = await open("/experiments/textures/tools/colour-stage.html", "window.colour?.ready");
  for (let j, n = 1; (j = todo.shift()); n++) {
    if (n % 40 === 0) await stage.load();
    try { models[j.key] = sum(await stage.evaluate(`colour.measure(${JSON.stringify(`/experiments/${j.folder}/model.js`)}, ${JSON.stringify(j.args || [])})`)); }
    catch (e) { failed[j.key] = e.message; }
  }
  stage.stop();
}));
if (asked.length) console.log(JSON.stringify(models, null, 1), failed);
else { const rows = Object.entries(models).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n");
  writeFileSync(join(here, "../results/colour.json"), `{\n "about": "Colours on each model's surface, from tools/colour.mjs. strength: average OKLCH chroma times 100 over the surface; strongest: the point nine tenths of the surface stay under; grey: share under 3; strong: share of 8 or more; light: OKLCH lightness, 0 black to 100 white.",\n "failed": ${JSON.stringify(failed)},\n "models": {\n${rows}\n }\n}\n`);
  console.log(`\n${Object.keys(models).length} read, ${Object.keys(failed).length} failed`, failed); }
process.exit(0);
