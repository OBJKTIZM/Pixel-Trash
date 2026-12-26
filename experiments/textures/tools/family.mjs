// The proposed colour family: the one place its values are written. Works out the half-aged tones, writes results/family.json
// (what a kit can read) and draws models/colour-family.png.
//   node experiments/textures/tools/family.mjs
// clean: the material new, and what the plain part of an old one still shows. aged: what it turns to where age reached it.
// worst: the colour in the places that took the most. half: the aged tone half way there.
// Values are what goes in the texture, not what a lit picture shows. from: where a value was taken; "mine" is the survey's guess.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { open } from "./headless.mjs";
import { lab, rgb, hex, unhex, strength, apart } from "./oklab.mjs";

// Share of the surface that is plain, aged and worst, at clean, half and full age. The full row follows the owner's "about half
// left plain"; how the rest splits is mine. In the sixteen liked models the main colour kept 59 to 100% of its area.
const SHARES = [[1, 0, 0], [0.75, 0.17, 0.08], [0.5, 0.3, 0.2]];
const mix = (a, b, t) => { const p = lab(unhex(a)), q = lab(unhex(b)); return hex(rgb(p.map((v, i) => v + (q[i] - v) * t))); };
const paint = (h) => { const [L, a, b] = lab(unhex(h)); return hex(rgb([L, a * 0.8, b * 0.8])); };
const MATERIALS = {
  "bare steel": ["#a4a9ae", mix("#a4a9ae", "#968068", 0.5), "#864824", "eight knives", "half way to the cleaver's rust halo, amount mine", "cleaver's rust"],
  "aluminium": ["#b2b5b5", "#918e88", "#cfcec6", "hunting knife, machete", "mine", "mine: white bloom"],
  "brass": ["#c4963e", mix("#c4963e", "#78582c", 0.6), "#709e80", "pocket knife", "pocket knife's tarnish, amount mine", "hunting knife's green"],
  "rust": ["#aa6432", "#864824", "#562a18", "cleaver, thin rust", "cleaver, main rust", "cleaver, deep rust"],
  "painted metal": ["#456c7c", paint("#456c7c"), "#5d3825", "oil drum's paint", "rule below, amount mine", "oil drum, measured"],
  "wood": ["#90542b", "#5b3f2e", "#d6a470", "machete", "machete, measured", "cleaver's raw split"],
  "coloured plastic": ["#b21412", "#c76357", "#5c4a35", "paring knife", "paring knife, measured", "milk carton's dirt"],
  "white plastic": ["#e2dccc", "#cdbf9d", "#5c4a35", "hunting knife's spacer", "mine, further than the remote", "milk carton's dirt"],
  "rubber, black plastic": ["#25262a", "#454241", "#5c4a35", "bicycle", "bicycle, measured", "milk carton's dirt"],
  "brown card": ["#a87e4e", mix("#a87e4e", "#654e36", 0.4), "#654e36", "paper cup", "mine: part way to wet", "paper cup, measured"],
  "white board, paper": ["#e4dfd3", "#bda689", "#63533d", "milk carton", "milk carton, measured", "milk carton, measured"],
  "cloth, fur": ["#be7e44", mix("#be7e44", "#5b3e28", 0.35), "#5b3e28", "teddy bear", "mine: part way to grime", "teddy bear, measured"],
  "glass": ["#ced8d6", "#c0c4bf", "#8a8a7a", "beaker take 3", "beaker take 3, measured", "beaker take 3, measured"],
};
// The object's own colour, for paint and plastic. Age moves every colour by the same rule, taken from the liked models:
// paint keeps its lightness and loses a fifth of its strength (the drum lost a third; the toaster, boombox and kettle none);
// plastic goes three tenths of the way to white
// and loses four tenths of its strength (the paring knife).
const OWN = { red: ["#b3161c", "milk carton"], orange: ["#c65b1c", "traffic cone"], yellow: ["#e4ac14", "snap-off cutter"], green: ["#3f7a3c", "mine"], teal: ["#358d84", "toaster"], "drum blue": ["#456c7c", "oil drum"], navy: ["#0d2255", "kettle"] };
const plastic = (h) => { const [L, a, b] = lab(unhex(h)); return hex(rgb([L + 0.3 * (100 - L), a * 0.6, b * 0.6])); };
const s = (h) => +strength(lab(unhex(h))).toFixed(1), gap = (a, b) => Math.round(apart(lab(unhex(a)), lab(unhex(b))));

const family = { about: "Proposed colour family, from tools/family.mjs. Texture colours. shares: how much of the surface is plain (the clean colour), aged and worst, at clean, half and full age.", shares: SHARES, materials: {}, own: {} };
for (const [k, [clean, aged, worst, a, b, c]] of Object.entries(MATERIALS)) family.materials[k] = { clean, half: mix(clean, aged, 0.5), aged, worst, strength: [s(clean), s(aged), s(worst)], moves: gap(clean, aged), from: { clean: a, aged: b, worst: c } };
for (const [k, [clean, from]] of Object.entries(OWN)) family.own[k] = { clean, paintAged: paint(clean), plasticAged: plastic(clean), strength: [s(clean), s(paint(clean)), s(plastic(clean))], from };
// What the last six batches were told to paint, beside this family's value for the same thing.
const OLD = [["steel", "#6d6b67", "#a4a9ae"], ["rust", "#5f4636", "#864824"], ["red", "#87473f", "#b3161c"], ["yellow", "#978257", "#e4ac14"], ["blue", "#5f7183", "#456c7c"], ["wood", "#857a6b", "#90542b"]];
family.told = OLD.map(([k, told, now]) => ({ what: k, told, now, apart: gap(told, now), strength: [s(told), s(now)] }));
const here = dirname(fileURLToPath(import.meta.url));
writeFileSync(join(here, "../results/family.json"), JSON.stringify(family, null, 1) + "\n");

const draw = (F) => {
  const W = 2180, H = 1700, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
  const text = (t, x, y, size = 22, ink = "#222", weight = 400) => { g.font = `${weight} ${size}px Helvetica, Arial, sans-serif`; g.fillStyle = ink; g.fillText(t, x, y); };
  g.fillStyle = "#ececec"; g.fillRect(0, 0, W, H); g.textBaseline = "alphabetic";
  text("One colour family", 50, 70, 40, "#111", 700);
  text("Left of each swatch: the plain surface, which keeps its colour. Then where age reached it, then the worst places.", 50, 106, 21, "#444");
  const sw = (x, y, w, h, main, aged, worst, [, a, b] = [1, 0, 0]) => { g.fillStyle = main; g.fillRect(x, y, w, h); if (a) { g.fillStyle = aged; g.fillRect(x + w * (1 - a - b), y, w * a + 1, h); g.fillStyle = worst; g.fillRect(x + w * (1 - b), y, w * b, h); } };
  let y = 175; const cols = [300, 545, 790];
  ["Clean", "Half aged", "Fully aged"].forEach((t, i) => text(t, cols[i], y - 14, 22, "#111", 700)); text("Worst", 1030, y - 14, 22, "#111", 700);
  for (const [k, m] of Object.entries(F.materials)) { text(k[0].toUpperCase() + k.slice(1), 50, y + 40, 22, "#111", 700); if (JSON.stringify(m.from).includes("mine")) text("partly a guess", 50, y + 66, 18, "#666");
    [m.clean, m.half, m.aged].forEach((h, i) => { sw(cols[i], y, 230, 82, m.clean, h, m.worst, F.shares[i]); text(h, cols[i], y + 102, 17, "#444"); });
    text(m.worst, 1030, y + 48, 17, "#444"); y += 115; }
  const x0 = 1190, c2 = [1360, 1625, 1890]; y = 175; text("The object's own colour", x0, 70, 26, "#111", 700);
  ["Clean", "Aged paint", "Aged plastic"].forEach((t, i) => text(t, c2[i], y - 14, 22, "#111", 700));
  for (const [k, m] of Object.entries(F.own)) { text(k[0].toUpperCase() + k.slice(1), x0, y + 40, 22, "#111", 700); if (m.from === "mine") text("a guess", x0, y + 66, 18, "#666");
    [m.clean, m.paintAged, m.plasticAged].forEach((h, i) => { sw(c2[i], y, 250, 82, h); text(h, c2[i], y + 102, 17, "#444"); }); y += 115; }
  text("Aged tones go only where age reached. The rest stays clean.", x0, 106, 21, "#444");
  y += 60; text("What the last batches were told to paint, beside this family", x0, y, 26, "#111", 700); y += 44;
  text("Told", c2[0], y, 22, "#111", 700); text("Family, clean", c2[1], y, 22, "#111", 700); y += 14;
  for (const o of F.told) { text(o.what[0].toUpperCase() + o.what.slice(1), x0, y + 38, 22, "#111", 700); sw(c2[0], y, 250, 60, o.told); sw(c2[1], y, 250, 60, o.now); text(`strength ${o.strength[0]} and ${o.strength[1]}`, c2[2], y + 37, 19, "#444"); y += 72; }
  return c.toDataURL("image/png");
};
const page = await open("/experiments/textures/tools/colour-stage.html", "window.colour?.ready");
const url = await page.evaluate(`(${draw})(${JSON.stringify(family)})`); page.stop();
mkdirSync(join(here, "../models"), { recursive: true }); writeFileSync(join(here, "../models/colour-family.png"), Buffer.from(url.split(",")[1], "base64"));
for (const [k, m] of Object.entries(family.materials)) console.log(`| ${k} | \`${m.clean}\` | \`${m.half}\` | \`${m.aged}\` | \`${m.worst}\` | ${m.from.clean} | ${m.from.aged} | ${m.from.worst} | ${m.moves} | ${m.strength.join("/")}`);
for (const [k, m] of Object.entries(family.own)) console.log(`| ${k} | \`${m.clean}\` | \`${m.paintAged}\` | \`${m.plasticAged}\` | ${m.from} | ${m.strength.join("/")}`);
console.log(family.told); process.exit(0);
