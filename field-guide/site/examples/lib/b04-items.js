/* One item per construction family, made from a short recipe: numbers in millimetres, plus artwork.
   buildX(t) makes the item t of the way through its construction, 0 to 1. Brands are invented. */
import * as THREE from "three";
import { MM, Paint, TAU, along, extrude, finish, lathe, merge, moved, plain, softCorners } from "./b04-kit.js";
import { rng } from "./pilotb-booth.js";

// Artwork is painted once and kept, so a slider can rebuild shapes quickly.
const once = (fn) => { let v; return () => (v ??= fn()); };
const part = (g, material, name) => Object.assign(new THREE.Mesh(g, material), { name });
const group = (...list) => { const g = new THREE.Group(); g.add(...list); return g; };
// Turns the label toward a camera that starts at the usual angle.
const facing = (...list) => { const inner = group(...list); inner.rotation.y = -0.45; return group(inner); };
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- Recipes: every number here sets the shape ---------- */
export const RECIPES = {
  bottle: {
    sides: 16,
    outline: [[0, 5], [18, 0.6], [25, 0], [28, 4], [28, 100], [26.6, 110], [22, 121], [16.5, 132], [13.6, 143], [13, 153, true], [16.2, 153, true], [16.2, 166, true], [15, 168, true], [0, 168]],
  },
  wedge: { outline: [[-58, 0], [62, 0], [-58, 122]], corner: 2.5, depth: 66 },
  box: { outline: [[-42, -32], [42, -32], [42, 32], [-42, 32]], corner: 1.6, depth: 118 },
  bag: {
    width: 280, body: 300, handle: 150, strap: 70, dip: 26,
    columns: 8, bodyRows: 8, handleRows: 4,
    depth: 92, narrow: 0.24, sag: 0.8, bend: [-1, 1.9], creases: 20, creaseDepth: 17, jitter: 6, seed: 12,
  },
  sprayer: {
    body: { sides: 16, outline: [[0, 4], [30, 0.5], [34, 0], [37, 4], [37, 64], [33.5, 78], [32, 92], [33, 106], [35, 116], [33, 130], [26, 142], [17, 149, true], [14, 149], [14, 160, true], [0, 160]], at: [0, 0, 0] },
    collar: { on: "body", sides: 20, outline: [[14.2, 0, true], [17.2, 0, true], [17.2, 14, true], [15.6, 16, true], [9, 16], [9, 18]], ridge: 0.035, at: [0, 148, 0] },
    head: { on: "collar", outline: [[-14, 0], [12, 0], [13, 12], [40, 18], [41, 31], [30, 35], [-8, 36], [-25, 31], [-29, 22], [-22, 14]], corner: 2, depth: 24, at: [0, 166, 0] },
    trigger: { on: "head", outline: [[12, 2], [22, 2], [26, -14], [32, -30], [38, -42], [33, -46], [24, -36], [17, -18]], corner: 1.5, depth: 14, at: [6, 177, 0] },
    nozzle: { on: "head", sides: 8, outline: [[0, 0, true], [9, 0, true], [9, 9, true], [7, 11, true], [2.2, 11, true], [2.2, 8], [0, 8]], at: [40, 190.5, 0] },
  },
};
// Every number in a recipe, however deep. Sides, sizes, positions and outline points all count.
export function countNumbers(x) {
  if (typeof x === "number") return 1;
  return x && typeof x === "object" ? Object.values(x).reduce((n, v) => n + countNumbers(v), 0) : 0;
}

/* ---------- Lathe: a sauce bottle ---------- */
const bottlePaint = once(() => {
  const P = new Paint(1024, 1024), rnd = rng(31), o = RECIPES.bottle.outline, v = along(o), y = (i) => 1024 * (1 - v[i]);
  P.rect(0, 0, 1024, 1024, "#3c1a08", 0.09);
  // Sauce inside: warmer low down, with bubbles and streaks in the neck
  const g = P.c.createLinearGradient(0, y(8), 0, y(3));
  g.addColorStop(0, "#241006"); g.addColorStop(0.25, "#5b2409"); g.addColorStop(1, "#4a1d08");
  P.c.fillStyle = g; P.c.fillRect(0, y(9), 1024, y(2) - y(9));
  for (let i = 0; i < 60; i++) P.path((c) => c.ellipse(rnd() * 1024, y(8) + rnd() * (y(5) - y(8)), 2 + rnd() * 5, 5 + rnd() * 26, 0, 0, 7), `rgba(150,62,16,${0.05 + rnd() * 0.12})`);
  P.shade(0, y(3), 1024, y(3) - 60, 0.55);
  // Paper label on the straight wall
  const top = y(4) + 34, low = y(3) - 46, tall = low - top;
  P.rect(60, top, 904, tall, "#e9dcb9", 0.82);
  P.rect(60, top, 904, tall * 0.1, "#9c2416"); P.rect(60, low - tall * 0.16, 904, tall * 0.16, "#9c2416");
  P.rect(60, top + tall * 0.115, 904, 5, "#b98a2e"); P.rect(60, low - tall * 0.185, 904, 5, "#b98a2e");
  P.path((c) => c.ellipse(512, top + tall * 0.45, 205, tall * 0.25, 0, 0, 7), "#9c2416");
  P.path((c) => c.ellipse(512, top + tall * 0.45, 194, tall * 0.235, 0, 0, 7), "#fbf3da");
  P.text("DUNWATER", 512, top + tall * 0.42, 74, 340, "#7c1a0f", { font: "Georgia, serif" });
  P.text("SMOKED PEPPER", 512, top + tall * 0.54, 30, 300, "#3c2412");
  P.text("HOT SAUCE", 512, top + tall * 0.75, 44, 320, "#7c1a0f");
  P.text("150 ml", 512, low - tall * 0.08, 34, 200, "#f6e7bd");
  P.lines(90, top + tall * 0.2, 170, 11, tall * 0.052, "#7d6a48", rnd);
  P.barcode(770, top + tall * 0.24, 150, tall * 0.36, rnd);
  for (let i = 0; i < 16; i++) P.path((c) => c.ellipse(60 + rnd() * 904, low - rnd() * 60, 12 + rnd() * 40, 6 + rnd() * 18, rnd() * 3, 0, 7), `rgba(74,32,12,${0.08 + rnd() * 0.22})`);
  P.path((c) => { c.moveTo(964, low); c.lineTo(964, low - 110); c.lineTo(905, low - 40); c.lineTo(880, low); }, "#3c1a08", 0.12);
  // Cap
  P.rect(0, 0, 1024, y(9) + 2, "#b9322a", 0.42, 0.25);
  P.shade(0, y(9), 1024, y(9) - 14, 0.6);
  for (let i = 0; i < 48; i++) P.rect((i / 48) * 1024, y(11) + 6, 8, y(10) - y(11) - 16, "rgba(60,8,4,.35)");
  P.wear(rnd, 1);
  return P;
});
// Turned from 0.95 radians so the gap faces the camera while it is being made.
export const BOTTLE_START = 0.95;
export function buildBottle(t = 1, { sides = RECIPES.bottle.sides } = {}) {
  const sweep = t >= 1 ? TAU : Math.max(TAU / sides, Math.round(t * sides) * (TAU / sides));
  const g = lathe(RECIPES.bottle.outline, { sides, start: t >= 1 ? -Math.PI : BOTTLE_START, sweep });
  return facing(part(g, bottlePaint().material({ side: t < 1 ? THREE.DoubleSide : THREE.FrontSide }), "bottle"));
}

/* ---------- Extrude: a sandwich pack ---------- */
const WEDGE_AREA = { left: [0, 0.5, 0.5, 1], right: [0.5, 0.5, 1, 1], base: [0, 0, 0.3, 0.5], back: [0.3, 0, 0.6, 0.5], front: [0.6, 0, 1, 0.5] };
const wedgePaint = once(() => {
  const P = new Paint(1024), rnd = rng(8), S = 1024;
  P.rect(0, 0, S, S, "#d8cfb8", 0.7);
  // The two triangular sides. Front end of the outline is at the right on one, left on the other.
  for (const [x, flip] of [[0, false], [512, true]]) {
    P.rect(x, 0, 512, 512, "#1f5a46", 0.55);
    P.rect(x, 400, 512, 112, "#e7b53c", 0.55);
    const at = (f) => x + (flip ? 512 - f * 512 : f * 512);
    P.path((c) => c.arc(at(0.24), 300, 92, 0, 7), "#f3ecd6");
    P.path((c) => { c.moveTo(at(0.24) - 52, 340); c.lineTo(at(0.24) + 60, 340); c.lineTo(at(0.24) - 40, 246); }, "#c98b3a");
    P.path((c) => { c.moveTo(at(0.24) - 40, 330); c.lineTo(at(0.24) + 36, 330); c.lineTo(at(0.24) - 32, 268); }, "#f2ddb0");
    P.text("TARNWICK", at(0.42), 456, 66, 380, "#1f5a46");
    P.text("ham, leaf and tomato", at(0.3), 180, 26, 170, "#f3ecd6", { weight: 700 });
    P.text("FRESH TODAY", at(0.2), 130, 22, 120, "#e7b53c");
    P.path((c) => c.rect(at(0.52) - 56, 344, 112, 44), "#f7f4ea", 0.75);
    P.text("3.20", at(0.52), 367, 34, 90, "#1a1a1a");
    P.shade(x, 512, 512, 470, 0.3);
  }
  // Base and back: plain card, seam, small print
  const box = ([u0, v0, u1, v1]) => [u0 * S, (1 - v1) * S, (u1 - u0) * S, (v1 - v0) * S];
  for (const k of ["base", "back"]) { const [x, y, w, h] = box(WEDGE_AREA[k]); P.rect(x, y, w, h, "#1f5a46", 0.6); P.lines(x + 40, y + 60, w - 90, 14, 24, "rgba(243,236,214,.5)", rnd); P.barcode(x + 70, y + h - 130, 150, 90, rnd); }
  // Window: film over two cut sandwich faces
  const [fx, fy, fw, fh] = box(WEDGE_AREA.front);
  P.rect(fx, fy, fw, fh, "#1f5a46", 0.55);
  const m = 30, wx = fx + m * 1.5, wy = fy + m, ww = fw - m * 3, wh = fh - m * 2;
  P.c.save(); P.c.beginPath(); P.c.roundRect(wx, wy, ww, wh, 22); P.c.clip();
  P.rect(wx, wy, ww, wh, "#1c130c");
  // Layers across the width: bread, filling, bread, twice, each with a wavy edge.
  const layers = [["#b87d3c", 0.02], ["#efdcb4", 0.17], ["#6aa13a", 0.04], ["#c63d2b", 0.05], ["#e79a91", 0.055], ["#efdcb4", 0.145], ["#b87d3c", 0.02]];
  const wave = (n) => (s) => Math.sin(s * 9 + n * 2.1) * 4 + Math.sin(s * 23 + n) * 3;
  let at = wx + ww * 0.002;
  for (let half = 0; half < 2; half++) {
    layers.forEach(([color, share], n) => {
      const a = wave(half * 7 + n), b = wave(half * 7 + n + 1), w = share * ww * 0.98;
      P.path((c) => {
        for (let i = 0; i <= 20; i++) { const s = i / 20; c.lineTo(at + a(s) + 2, wy + s * wh); }
        for (let i = 20; i >= 0; i--) { const s = i / 20; c.lineTo(at + w + b(s) + 4, wy + s * wh); }
      }, color);
      if (color === "#efdcb4") for (let i = 0; i < 70; i++) P.path((c) => c.ellipse(at + 8 + rnd() * (w - 10), wy + rnd() * wh, 1 + rnd() * 3.5, 1 + rnd() * 2.6, 0, 0, 7), `rgba(150,108,54,${0.2 + rnd() * 0.3})`);
      at += w;
    });
    at += ww * 0.02;
  }
  P.c.restore();
  P.o.fillStyle = "rgb(255,26,0)"; P.o.beginPath(); P.o.roundRect(wx, wy, ww, wh, 22); P.o.fill();
  const glare = P.c.createLinearGradient(wx, wy, wx + ww, wy + wh);
  for (const [s, a] of [[0, 0.2], [0.16, 0.05], [0.28, 0.3], [0.33, 0.02], [0.6, 0], [0.72, 0.16], [0.78, 0]]) glare.addColorStop(s, `rgba(255,255,255,${a})`);
  P.c.fillStyle = glare; P.c.beginPath(); P.c.roundRect(wx, wy, ww, wh, 22); P.c.fill();
  P.c.strokeStyle = "rgba(10,30,22,.6)"; P.c.lineWidth = 4; P.c.beginPath(); P.c.roundRect(wx, wy, ww, wh, 22); P.c.stroke();
  P.path((c) => c.arc(wx + ww - 46, wy + wh - 50, 42, 0, 7), "#e7b53c", 0.6);
  P.text("EAT BY", wx + ww - 46, wy + wh - 64, 16, 60, "#123528"); P.text("FRI", wx + ww - 46, wy + wh - 42, 30, 60, "#123528");
  // Worn, whitened edges
  for (const k of Object.keys(WEDGE_AREA)) { const [x, y, w, h] = box(WEDGE_AREA[k]); P.c.strokeStyle = "rgba(236,228,206,.55)"; P.c.lineWidth = 5; P.c.strokeRect(x + 1, y + 1, w - 2, h - 2); }
  P.wear(rnd, 0.9);
  return P;
});
export const wedgeOutline = () => softCorners(RECIPES.wedge.outline, RECIPES.wedge.corner);
export function buildWedge(t = 1) {
  const { depth } = RECIPES.wedge;
  // After corners are cut, odd sides are the long faces: base, front, back.
  const names = ["base", "base", "front", "front", "back", "back"];
  const g = extrude(wedgeOutline(), Math.max(0.6, depth * t), {
    side: (i) => { const [u0, v0, , v1] = WEDGE_AREA[names[i]]; return [u0, v0, u0 + 0.012, v1]; },
    cap: (front) => WEDGE_AREA[front ? "left" : "right"],
  });
  // Outline is drawn in x and y. Turn it so the window faces front.
  turnPictures(g);
  g.rotateY(-Math.PI / 2);
  return group(part(g, wedgePaint().material(), "pack"));
}
// Long faces run along the outline; their pictures are drawn upright, so swap the directions.
function turnPictures(g) {
  const { uv } = g.attributes;
  for (let q = 0; q < 6; q++) {
    if (q % 2 === 0) continue;
    const name = ["base", "base", "front", "front", "back", "back"][q], [u0, v0, u1, v1] = WEDGE_AREA[name], s = q * 4;
    // corners: a near, a far, b far, b near. Front runs bottom to top, back runs top to bottom.
    const up = name === "back" ? [v1, v1, v0, v0] : [v0, v0, v1, v1];
    const across = name === "back" ? [u1, u0, u0, u1] : [u0, u1, u1, u0];
    for (let k = 0; k < 4; k++) uv.setXY(s + k, across[k], up[k]);
  }
}

/* ---------- Extrude: a tea box, for the ladder ---------- */
const BOX_AREA = { front: [0, 0.5, 0.36, 1], back: [0.36, 0.5, 0.72, 1], side: [0.72, 0.5, 1, 1], end: [0, 0, 0.5, 0.4] };
const boxPaint = once(() => {
  const P = new Paint(1024), rnd = rng(5), S = 1024, box = ([u0, v0, u1, v1]) => [u0 * S, (1 - v1) * S, (u1 - u0) * S, (v1 - v0) * S];
  P.rect(0, 0, S, S, "#23395f", 0.6);
  for (const k of ["front", "back"]) {
    const [x, y, w, h] = box(BOX_AREA[k]);
    P.rect(x, y, w, h, "#23395f", 0.58);
    P.path((c) => c.roundRect(x + 24, y + 26, w - 48, h - 52, 26), "#f0e3c2", 0.62);
    P.path((c) => c.roundRect(x + 34, y + 36, w - 68, h - 72, 20), "#23395f", 0.58);
    P.text("OSTERLANE", x + w / 2, y + 110, 60, w - 100, "#f0e3c2", { font: "Georgia, serif" });
    P.text("BREAKFAST TEA", x + w / 2, y + 172, 30, w - 110, "#dcae57", { weight: 700 });
    const cx = x + w / 2, cy = y + h * 0.56;
    P.path((c) => c.ellipse(cx, cy + 78, 124, 20, 0, 0, 7), "#dcae57");
    P.path((c) => { c.moveTo(cx - 96, cy - 34); c.bezierCurveTo(cx - 92, cy + 60, cx - 50, cy + 74, cx, cy + 74); c.bezierCurveTo(cx + 50, cy + 74, cx + 92, cy + 60, cx + 96, cy - 34); }, "#f7efdb");
    P.c.strokeStyle = "#f7efdb"; P.c.lineWidth = 15; P.c.beginPath(); P.c.arc(cx + 100, cy + 6, 30, -1.5, 1.7); P.c.stroke();
    P.path((c) => c.ellipse(cx, cy - 34, 96, 22, 0, 0, 7), "#8a4a1c");
    P.text("80 bags", cx, y + h - 92, 36, w - 120, "#f0e3c2");
  }
  const [x, y, w, h] = box(BOX_AREA.side);
  P.rect(x, y, w, h, "#dcae57", 0.6); P.text("OSTERLANE", x + w / 2, y + h * 0.3, 60, h * 0.5, "#23395f", { turn: -Math.PI / 2, font: "Georgia, serif" });
  P.lines(x + 46, y + h * 0.6, w - 110, 9, 17, "#5c4218", rnd); P.barcode(x + 60, y + h - 110, w - 120, 72, rnd);
  const [ex, ey, ew, eh] = box(BOX_AREA.end);
  P.rect(ex, ey, ew, eh, "#2b4470", 0.6); P.rect(ex, ey + eh * 0.5, ew, 5, "#121e34"); P.text("OPEN HERE", ex + ew / 2, ey + eh * 0.28, 40, ew * 0.5, "#f0e3c2");
  for (const k of Object.keys(BOX_AREA)) { const [a, b, c, d] = box(BOX_AREA[k]); P.c.strokeStyle = "rgba(240,232,212,.6)"; P.c.lineWidth = 5; P.c.strokeRect(a + 1, b + 1, c - 2, d - 2); P.shade(a, b + d, c, b + d - 30, 0.25); }
  P.wear(rnd, 1);
  return P;
});
export function buildBox(t = 1) {
  const { outline, corner, depth } = RECIPES.box, names = ["back", "back", "side", "side", "front", "front", "side", "side"];
  const g = extrude(softCorners(outline, corner), depth * t, {
    side: (i) => { const [u0, v0, u1, v1] = BOX_AREA[names[i]]; return i % 2 ? [u1, v0, u0, v1] : [u0, v0, u0 + 0.004, v1]; },
    cap: () => BOX_AREA.end,
  });
  g.rotateX(Math.PI / 2);       // stands the pushed direction upright
  moved(g, 0, (depth * t) / 2, 0);
  return group(part(g, boxPaint().material(), "box"));
}

/* ---------- Sheet: a carrier bag ---------- */
const bagPaint = once(() => {
  const P = new Paint(1024, 1024), rnd = rng(77);
  P.rect(0, 0, 1024, 1024, "#e8e8e3", 0.4);
  for (const x of [0, 512]) {
    const cx = x + 256, cy = 655;
    P.path((c) => c.arc(cx, cy, 148, 0, 7), "#c8372c");
    P.path((c) => c.arc(cx, cy, 126, 0, 7), "#f2f0ea");
    P.path((c) => c.arc(cx, cy, 118, 0, 7), "#c8372c");
    P.text("BELLHAVEN", cx, cy - 8, 58, 206, "#fbf7ee");
    P.text("corner store", cx, cy + 36, 28, 160, "#fbf7ee", { weight: 700 });
    P.text("THANK YOU", cx, cy + 212, 54, 320, "#c8372c");
    P.text("please reuse this bag", cx, cy + 256, 26, 300, "#c8372c", { weight: 700 });
  }
  // Crinkles: thin bright ridges beside thin dark folds
  for (let i = 0; i < 190; i++) {
    let x = rnd() * 1024, y = rnd() * 1024, a = Math.PI / 2 + (rnd() - 0.5) * (rnd() > 0.35 ? 1 : 3);
    const n = 2 + Math.floor(rnd() * 4), pts = [[x, y]];
    for (let k = 0; k < n; k++) { const l = 16 + rnd() * 52; a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]); }
    for (const [d, color] of [[0, `rgba(48,50,56,${0.07 + rnd() * 0.17})`], [2.6, `rgba(255,255,255,${0.2 + rnd() * 0.45})`]]) {
      P.c.strokeStyle = color; P.c.lineWidth = 1.2 + rnd() * 2.2; P.c.beginPath();
      pts.forEach(([px, py], k) => (k ? P.c.lineTo(px + d, py + d) : P.c.moveTo(px + d, py + d)));
      P.c.stroke();
    }
    if (rnd() > 0.55) P.path((c) => { pts.forEach(([px, py]) => c.lineTo(px, py)); c.lineTo(x + 20 + rnd() * 34, y - 30); }, `rgba(${rnd() > 0.5 ? "255,255,255" : "60,64,72"},${0.04 + rnd() * 0.07})`);
  }
  P.shade(0, 1024, 1024, 900, 0.22);
  P.wear(rnd, 0.6);
  return P;
});
// The flat outline in mm, as the bag would be cut. Used for the drawing.
export function bagOutline() {
  const { width, body, handle, strap, dip } = RECIPES.bag, w = width / 2;
  return [[-w, 0], [w, 0], [w, body + handle], [w - strap, body + handle], [w - strap, body], [w * 0.25, body - dip], [-w * 0.25, body - dip], [-w + strap, body], [-w + strap, body + handle], [-w, body + handle]];
}
// How many random numbers the last bag used. The ladder card shows this.
export let bagRandoms = 0;
export function buildBag(t = 1) {
  const r = RECIPES.bag, { columns: C, bodyRows: B, handleRows: H } = r, rows = B + H;
  bagRandoms = 0;
  const raw = rng(r.seed), rnd = () => { bagRandoms++; return raw(); };
  const creases = Array.from({ length: r.creases }, () => ({ x: (rnd() - 0.5) * r.width, y: rnd() * (r.body + r.handle * 0.5), a: (rnd() - 0.5) * 1.6, w: 22 + rnd() * 34, d: (rnd() - 0.35) * r.creaseDepth, s: rnd() > 0.5 ? 1 : -1 }));
  const pos = [], uv = [], keys = [], index = [], strapCols = Math.round((r.strap / r.width) * C);
  const spot = (i, j, s) => {
    const left = i <= C / 2, inHandle = j > B, h = inHandle ? (j - B) / H : 0, v = Math.min(1, j / B), u = i / C;
    // Flat
    const fx = (u - 0.5) * r.width, middle = Math.max(0, 1 - Math.abs(i - C / 2) / (C / 2 - strapCols));
    const fy = v * r.body + h * r.handle - (j === B ? r.dip * Math.min(1, middle * 1.6) : 0);
    // Filled
    const belly = v < 0.3 ? lerp(0.62, 1, Math.sin((v / 0.3) * Math.PI / 2)) : lerp(1, 0.6, (v - 0.3) / 0.7);
    const across = Math.sin(Math.PI * u) ** 0.62;
    let x = fx * (1 - r.narrow * belly * (inHandle ? 0.9 : 1)), y = fy * r.sag, z = s * r.depth * belly * across * (1 - h);
    if (inHandle) {
      const bend = r.bend[left ? 0 : 1] * 1, L = r.handle * r.sag, top = r.body * r.sag;
      y = top + (L / bend) * Math.sin(bend * h);
      z += (L / bend) * (1 - Math.cos(bend * h));
      x += (left ? -1 : 1) * 26 * h * (left ? 1 : -0.2);
      z += s * 5 * Math.sin(Math.PI * h);
    }
    for (const c of creases) {
      const d = Math.abs((fx - c.x) * Math.cos(c.a) + (fy - c.y) * Math.sin(c.a)) / c.w;
      if (d < 1 && (c.s === s || across === 0)) { z += s * c.d * (1 - d) * (j ? 1 : 0.2); x += c.d * 0.3 * (1 - d); }
    }
    x += (rnd() - 0.5) * r.jitter; z += (rnd() - 0.5) * r.jitter * (across ? 1 : 0.5); y += (rnd() - 0.5) * r.jitter * (j ? 1 : 0);
    y = Math.max(0, y);
    return [lerp(fx, x, t), lerp(fy, y, t), lerp(s * 0.3, z, t)];
  };
  const kept = (i, j) => j <= B || i <= strapCols || i >= C - strapCols;
  const id = new Map(), edge = new Map();
  for (const s of [1, -1]) for (let j = 0; j <= rows; j++) for (let i = 0; i <= C; i++) {
    if (!kept(i, j)) continue;
    // Front and back are one sheet at the sides and at the top of the handles.
    const shared = i === 0 || i === C || j === rows, name = shared ? `e:${i}:${j}` : `${s}:${i}:${j}`;
    if (!edge.has(name)) edge.set(name, spot(i, j, shared ? 0 : s));
    id.set(`${s}:${i}:${j}`, pos.length / 3);
    pos.push(...edge.get(name).map((q) => q * MM));
    const u = i / C;
    uv.push(s > 0 ? u * 0.5 : 1 - u * 0.5, j / rows);
    keys.push(name);
  }
  for (const s of [1, -1]) for (let j = 0; j < rows; j++) for (let i = 0; i < C; i++) {
    if (j >= B && !(i < strapCols || i >= C - strapCols)) continue;
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => id.get(`${s}:${a}:${b}`));
    const tri = (a, b, c) => index.push(...(s > 0 ? [a, b, c] : [a, c, b]));
    // Alternate the diagonal so creases don't all lean one way
    if ((i + j) % 2) { tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); } else { tri(q[0], q[1], q[3]); tri(q[1], q[2], q[3]); }
  }
  for (let i = 0; i < C; i++) { const a = id.get(`1:${i}:0`), b = id.get(`1:${i + 1}:0`), c = id.get(`-1:${i + 1}:0`), d = id.get(`-1:${i}:0`); index.push(a, d, c, a, c, b); }
  return group(part(finish(pos, uv, keys, index), bagPaint().material({ side: THREE.DoubleSide, metalness: 0 }), "bag"));
}

/* ---------- Assembly: a trigger sprayer ---------- */
const sprayBodyPaint = once(() => {
  const P = new Paint(1024), rnd = rng(19), o = RECIPES.sprayer.body.outline, v = along(o), y = (i) => 1024 * (1 - v[i]);
  P.rect(0, 0, 1024, 1024, "#e9edf0", 0.32);
  const top = y(9) + 12, low = y(3) - 14, tall = low - top;
  P.rect(0, top, 1024, tall, "#1779b8", 0.3);
  P.path((c) => { c.moveTo(0, top + tall * 0.6); c.bezierCurveTo(260, top + tall * 0.34, 420, top + tall * 0.9, 700, top + tall * 0.56); c.bezierCurveTo(860, top + tall * 0.42, 950, top + tall * 0.6, 1024, top + tall * 0.6); c.lineTo(1024, low); c.lineTo(0, low); }, "#7cc242");
  P.path((c) => { c.moveTo(0, top + tall * 0.6); c.bezierCurveTo(260, top + tall * 0.34, 420, top + tall * 0.9, 700, top + tall * 0.56); c.bezierCurveTo(860, top + tall * 0.42, 950, top + tall * 0.6, 1024, top + tall * 0.6); c.lineTo(1024, top + tall * 0.63); c.bezierCurveTo(950, top + tall * 0.63, 860, top + tall * 0.45, 700, top + tall * 0.59); c.bezierCurveTo(420, top + tall * 0.93, 260, top + tall * 0.37, 0, top + tall * 0.63); }, "#f5f8fa");
  {
    const cx = 512;
    P.text("GLENTA", cx, top + tall * 0.24, 116, 330, "#ffffff", { outline: "#0d4f7d" });
    P.text("KITCHEN CLEANER", cx, top + tall * 0.42, 38, 320, "#f5f8fa", { weight: 700 });
    for (const [dx, dy, s] of [[-96, 0.1, 22], [110, 0.12, 17], [140, 0.2, 10]]) P.path((c) => { for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU, q = k % 2 ? s * 0.32 : s; c.lineTo(cx + dx + Math.cos(a) * q, top + tall * dy + Math.sin(a) * q); } }, "#fff6b8");
    P.text("750 ml", cx, top + tall * 0.9, 36, 200, "#14406a");
    P.path((c) => c.ellipse(cx, top + tall * 0.7, 120, tall * 0.1, 0, 0, 7), "#f6d43a");
    P.text("CUTS GREASE", cx, top + tall * 0.7, 32, 210, "#14406a");
  }
  P.lines(120, top + tall * 0.2, 170, 14, tall * 0.045, "rgba(255,255,255,.75)", rnd);
  P.barcode(770, top + tall * 0.2, 170, tall * 0.24, rnd);
  P.shade(0, y(2), 1024, y(2) - 50, 0.4); P.shade(0, y(12), 1024, y(12) + 50, 0.4);
  P.wear(rnd, 1);
  return P;
});
// Which way each part comes off, in mm.
export const APART = { body: [0, 0, 0], collar: [0, 34, 0], head: [0, 66, 0], trigger: [46, 34, 0], nozzle: [56, 72, 0] };
export const SPRAYER_HOW = { body: "lathe", collar: "lathe", head: "extrude", trigger: "extrude", nozzle: "lathe" };
export function buildSprayer(t = 1) {
  const r = RECIPES.sprayer, rnd = rng(44), list = [];
  const red = () => plain("#c23b2a", 0.4, 0, rnd), white = () => plain("#e6e8e8", 0.38, 0, rnd);
  for (const [name, p] of Object.entries(r)) {
    let g, m;
    if (name === "body") { g = lathe(p.outline, { sides: p.sides }); m = sprayBodyPaint().material(); }
    else if (SPRAYER_HOW[name] === "lathe") {
      const n = p.sides;
      g = lathe(p.outline, { sides: n, shape: p.ridge ? (a) => 1 + p.ridge * (Math.round(((a + Math.PI) / TAU) * n) % 2 ? 1 : -1) * 0.5 : undefined });
      m = name === "nozzle" ? red() : white();
      if (name === "nozzle") g.rotateZ(-Math.PI / 2);
    } else {
      g = extrude(softCorners(p.outline, p.corner), p.depth, {});
      m = name === "head" ? white() : red();
    }
    const mesh = part(g, m, name);
    mesh.position.set(...p.at.map((q, i) => (q + APART[name][i] * (1 - t)) * MM));
    list.push(mesh);
  }
  return facing(...list);
}
