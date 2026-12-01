/* Lighting rigs: one item under noon, dusk and night, at one exposure, with what stops reading measured. */
import { mountCard } from "../lesson.js";
import { el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { ITEMS, copyOf, loadItem } from "./lib/b14-items.js";
import { STYLE, canvasOf, contrast, luminance, pct, readable } from "./lib/b14-kit.js";
import { RIGS, makeRig } from "./lib/b14-rigs.js";

const CHOICES = ["paint", "jar", "shoe", "wine"], YAW = { paint: 0.05, jar: 0.5, shoe: 2.5, wine: 1.7 };
const DARK = 12, BRIGHT = 246, NEED = 1.5;

/* From the finished picture. dark and bright: share of the item's pixels where every channel is under DARK or over BRIGHT.
   edge: share of the outline where the two sides differ by NEED. detail: average contrast inside 5 × 5 pixel patches of the item. */
function measure(picture, maskCanvas) {
  const w = picture.width, h = picture.height, p = readable(picture).getImageData(0, 0, w, h).data, m = readable(maskCanvas).getImageData(0, 0, w, h).data, lum = new Float32Array(w * h);
  let n = 0, dark = 0, bright = 0, edge = 0, clear = 0, sum = 0, patches = 0;
  const inside = (i) => m[i * 4 + 3] > 250;
  for (let i = 0; i < w * h; i++) {
    const r = p[i * 4], g = p[i * 4 + 1], b = p[i * 4 + 2];
    lum[i] = luminance(r, g, b);
    if (!inside(i)) continue;
    n++;
    if (Math.max(r, g, b) < DARK) dark++;
    if (Math.min(r, g, b) > BRIGHT) bright++;
  }
  const patch = (x, y) => { let s = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += lum[(y + b) * w + x + a]; return s / 9; };
  for (let y = 5; y < h - 5; y++) for (let x = 5; x < w - 5; x++) {
    const i = y * w + x;
    if (!inside(i)) continue;
    if (x % 5 === 0 && y % 5 === 0 && inside(i - 2 - 2 * w) && inside(i + 2 + 2 * w) && inside(i + 2 - 2 * w) && inside(i - 2 + 2 * w)) { let lo = 2, hi = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const l = lum[i + b * w + a]; lo = Math.min(lo, l); hi = Math.max(hi, l); } sum += contrast(lo, hi); patches++; }
    for (const s of [1, -1, w, -w]) {
      if (inside(i + s) || m[(i + 4 * s) * 4 + 3] || !inside(i - 3 * s)) continue;
      const a = i - 3 * s, b = i + 4 * s;
      edge++;
      if (contrast(patch(a % w, Math.floor(a / w)), patch(b % w, Math.floor(b / w))) >= NEED) clear++;
      break;
    }
  }
  return { dark: dark / n, bright: bright / n, edge: edge ? clear / edge : 0, detail: patches ? sum / patches : 1 };
}
const stops = (v) => `${Math.abs(v) < 0.05 ? "0.0" : `${v > 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}`} stops`;

async function body(root, { state }) {
  const first = await loadItem(state.item), booth = makeBooth(), rigs = RIGS.map((r) => makeRig(booth, r)), look = { yaw: YAW[state.item], pitch: 0.06 }, levels = [1, 1, 1];
  let dead = false, asked = 0;
  root.append(el("style", { textContent: STYLE + `
.lr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;cursor:grab}
.lr canvas{width:100%;height:clamp(230px,57vh,620px)}
.lr dl{display:grid;grid-template-columns:1fr auto;gap:2px 10px;margin:4px 0 0}
.lr dd{margin:0;color:var(--ink);font-weight:400;font-variant-numeric:tabular-nums;text-align:right}
@media(max-width:700px){.lr{grid-template-columns:minmax(0,1fr)}.lr canvas{height:250px}}` }));
  const T = RIGS.map((r) => { const canvas = canvasOf(8), cap = el("div", { className: "cap" }); return { canvas, cap, box: el("div", { className: "tile" }, canvas, cap) }; });
  const grid = el("div", { className: "lr" }, ...T.map((t) => t.box));
  root.append(el("div", { className: "b14" }, grid, el("p", { className: "note", textContent: `Light levels are measured on the item in plain mid gray, against noon. The gap between noon and night is much smaller here than outdoors, so that one slider can reach all three. Lost to black: every channel under ${DARK} of 255. Lost to white: every channel over ${BRIGHT}. Outline clear: share of the item's outline where the two sides differ by ${NEED}:1 or more. Small contrast: average contrast inside 5 × 5 pixel patches, where 1.00:1 is flat. The skies are gradients, and light does not bounce between surfaces.` })));
  const mask = canvasOf(8);
  // Exposure 1 shows mid gray near the middle of the range at noon.
  const exposureOf = (i) => (2 ** state.ev) * (state.mode === "own" ? levels[0] / levels[i] : 1) * (0.2 / levels[0]);
  function place(object) { rigs.forEach((r, i) => { r.show(copyOf(object)); levels[i] = r.level(); }); }
  place(first);
  const tiles = makeTiles(grid, RIGS.map((r, i) => ({
    canvas: T[i].canvas,
    draw(c) {
      rigs[i].aim(c.width, c.height, look);
      rigs[i].draw(c, exposureOf(i));
      mask.width = c.width; mask.height = c.height;
      rigs[i].mask(mask, c.width, c.height);
      const m = measure(c, mask), rows = [["Light on the item", i ? stops(Math.log2(levels[i] / levels[0])) : "the reference"], ["Exposure", stops(Math.log2(exposureOf(i) / (0.2 / levels[0])))], ["Lost to black", pct(m.dark)], ["Lost to white", pct(m.bright)], ["Outline clear", pct(m.edge)], ["Small contrast", `${m.detail.toFixed(2)}:1`]];
      T[i].cap.replaceChildren(el("b", { textContent: r.name }), el("dl", {}, ...rows.flatMap(([a, b]) => [el("dt", { textContent: a }), el("dd", { textContent: b })])));
    },
  })), { label: "One item under three lights. Drag, or use the arrow keys, to turn it.", turn(dx, dy) { look.yaw += dx; look.pitch = Math.max(0.02, Math.min(0.5, look.pitch + dy)); } });
  return {
    async update(s, k) {
      if (k === "item") { const mine = ++asked, o = await loadItem(s.item); if (dead || mine !== asked) return; look.yaw = YAW[s.item]; place(o); }
      tiles.schedule();
    },
    dispose() { dead = true; tiles.dispose(); for (const r of rigs) r.free(); booth.free(); },
  };
}

const lesson = {
  id: "lighting-rigs",
  title: "Lighting rigs",
  intro: "One item in one place under three lights, at the same exposure. Change the exposure, or let each rig have its own, and turn the item.",
  look: "What is the first thing you lose at dusk, and at night: the outline, the label or the small details? Does a longer exposure bring it back, or is it lost because of where the light comes from? Which rig would you check first, and which items need all three?",
  controls: [
    { key: "item", label: "Item", type: "choice", value: "paint", options: CHOICES.map((id) => [id, ITEMS.find((i) => i.id === id).name]) },
    { key: "ev", label: "Exposure", type: "range", min: -3, max: 6, step: 0.25, value: 0.5, format: (v) => stops(v) },
    { key: "mode", label: "Exposure is", type: "choice", value: "same", options: [["same", "The same for all"], ["own", "Set for each rig"]] },
  ],
  body,
};

async function picture() {
  const o = await loadItem("paint"), booth = makeBooth(), out = canvasOf(640, 400), c = canvasOf(212, 400);
  let base = 1;
  RIGS.forEach((r, i) => { const rig = makeRig(booth, r); rig.show(copyOf(o)); const l = rig.level(); if (!i) base = l; rig.aim(212, 400, { yaw: YAW.paint, pitch: 0.06 }); rig.draw(c, (0.2 / base) * 1.4); out.getContext("2d").drawImage(c, i * 214, 0); rig.free(); });
  booth.free();
  return out.toDataURL("image/jpeg", 0.9);
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  mountCard(stage, await still, lesson);
}
