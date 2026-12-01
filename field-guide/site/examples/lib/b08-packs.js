/* Three invented products for invented-brands: a cereal box, a trigger sprayer and a slim can, with their label art.
   art(I, w, h) draws the flat label in its own units. blank leaves the packaging unprinted. */
import * as THREE from "three";
import { buildSprayer, RECIPES } from "./b04-items.js";
import { buildGeometry, canParams, paintLabel } from "./pilota-can.js";
import { rng } from "./pilotb-booth.js";
import { Mesher, TAU, canvas, texture } from "./b08-kit.js";
import { CAPS, GEO, HEAVY, Ink, SANS, SERIF, SLAB, scuff } from "./b08-labels.js";

// Big letters with a drawn-on thickness
function chunky(I, s, x, y, size, max, face, side, edge, opts = {}) {
  for (let k = 9; k >= 1; k--) I.text(s, x + k * 0.9, y + k * 1.3, size, max, side, { ...opts, outline: edge, out: 0.16 });
  I.text(s, x, y, size, max, face, { ...opts, outline: edge, out: 0.16 }).text(s, x, y, size, max, face, opts);
}
function flakes(I, x, y, w, h, n, rnd) {
  const tones = ["#e7cf9e", "#d8b97f", "#c9a468", "#efdcb2", "#b98f55"];
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, q = Math.sqrt(rnd()), fx = x + Math.cos(a) * q * w, fy = y + Math.sin(a) * q * h, r = 17 + rnd() * 15, turn = rnd() * 6, pts = Array.from({ length: 9 }, (_, k) => { const b = k / 9 * TAU, s = r * (0.72 + rnd() * 0.4); return [Math.cos(b) * s, Math.sin(b) * s * 0.62]; });
    const shape = (dx, dy, k) => (c) => pts.forEach(([p, s]) => c.lineTo(fx + dx + (p * Math.cos(turn) - s * Math.sin(turn)) * k, fy + dy + (p * Math.sin(turn) + s * Math.cos(turn)) * k));
    I.fill(shape(2, 5, 1.03), "rgba(84,52,20,.5)").fill(shape(0, 0, 1), tones[i % 5]).fill(shape(-2, -2, 0.62), "rgba(255,246,220,.35)");
  }
}
/* ---------- Drabwick Beige Flakes ---------- */
function moth(I, x, y, k) {
  const S = (pts) => pts.map(([a, b]) => [x + a * k, y + b * k]), poly = (pts, color) => { const q = S(pts); I.fill((c) => { c.moveTo((q[0][0] + q.at(-1)[0]) / 2, (q[0][1] + q.at(-1)[1]) / 2); q.forEach((p, i) => { const n = q[(i + 1) % q.length]; c.quadraticCurveTo(p[0], p[1], (p[0] + n[0]) / 2, (p[1] + n[1]) / 2); }); }, color); };
  for (const s of [1, -1]) {
    poly([[s * 10, -30], [s * 70, -92], [s * 128, -70], [s * 120, 0], [s * 60, 34], [s * 14, 20]], "#4a2f1c"); poly([[s * 12, -27], [s * 68, -84], [s * 121, -65], [s * 113, -3], [s * 58, 27], [s * 16, 16]], "#d9bd8c");
    poly([[s * 12, 14], [s * 62, 22], [s * 96, 60], [s * 66, 102], [s * 22, 76]], "#4a2f1c"); poly([[s * 14, 18], [s * 60, 27], [s * 89, 60], [s * 64, 94], [s * 25, 71]], "#c19c66");
    I.circle(x + s * 78 * k, y - 36 * k, 19 * k, "#7a5230").circle(x + s * 78 * k, y - 36 * k, 12 * k, "#f4e6c4").circle(x + s * 78 * k, y - 36 * k, 6 * k, "#0f5f60").circle(x + s * 60 * k, y + 62 * k, 11 * k, "#8a6138");
    I.line((c) => { c.moveTo(x + s * 8 * k, y - 78 * k); c.quadraticCurveTo(x + s * 18 * k, y - 112 * k, x + s * 44 * k, y - 118 * k); }, "#4a2f1c", 5 * k); I.circle(x + s * 45 * k, y - 118 * k, 6 * k, "#4a2f1c");
  }
  I.fill((c) => c.ellipse(x, y + 28 * k, 22 * k, 66 * k, 0, 0, 7), "#4a2f1c").fill((c) => c.ellipse(x, y + 28 * k, 17 * k, 60 * k, 0, 0, 7), "#efdcb4");
  for (let i = 0; i < 4; i++) I.line((c) => { c.moveTo(x - 13 * k, y + (30 + i * 15) * k); c.quadraticCurveTo(x, y + (36 + i * 15) * k, x + 13 * k, y + (30 + i * 15) * k); }, "#b98f55", 3.5 * k);
  I.circle(x, y - 56 * k, 37 * k, "#4a2f1c").circle(x, y - 56 * k, 32 * k, "#f4e6c4");
  // Heavy eyelids
  for (const s of [1, -1]) { I.circle(x + s * 14 * k, y - 58 * k, 11 * k, "#fffaf0").circle(x + s * 14 * k, y - 54 * k, 5 * k, "#2a1a0e"); I.fill((c) => c.arc(x + s * 14 * k, y - 58 * k, 12.5 * k, Math.PI - 0.15, 0.15), "#c19c66"); I.line((c) => { c.moveTo(x + s * 4 * k, y - 45 * k); c.quadraticCurveTo(x + s * 14 * k, y - 41 * k, x + s * 24 * k, y - 46 * k); }, "#b98f55", 2.6 * k); }
  I.line((c) => { c.moveTo(x - 9 * k, y - 34 * k); c.lineTo(x + 9 * k, y - 35 * k); }, "#4a2f1c", 3.4 * k);
}
function cerealFront(I, w, h, rnd) {
  I.rect(0, 0, w, h, "#0f5f60", 0.5, 0);
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; I.fill((c) => { c.moveTo(w / 2, h * 0.56); c.lineTo(w / 2 + Math.cos(a) * 1200, h * 0.56 + Math.sin(a) * 1200); c.lineTo(w / 2 + Math.cos(a + 0.131) * 1200, h * 0.56 + Math.sin(a + 0.131) * 1200); }, "#15716f"); }
  I.circle(w / 2, h * 0.585, 318, "#e9d3a4").circle(w / 2, h * 0.585, 286, "#f3e4c2");
  I.fill((c) => c.roundRect(w / 2 - 170, 40, 340, 74, 37), "#f7ecd2").line((c) => c.roundRect(w / 2 - 162, 48, 324, 58, 29), "#b98f55", 3);
  I.text("DRABWICK", w / 2, 79, 46, 280, "#0f5f60", { font: CAPS, weight: 700, track: 0.08 });
  I.both((c) => { c.save(); c.translate(w / 2, 250); c.rotate(-0.06); });
  chunky(I, "BEIGE", 0, -48, 176, 640, "#fbf1d8", "#8a6138", "#4a2f1c", { font: GEO, weight: 800, track: -0.02 });
  chunky(I, "FLAKES", 0, 100, 176, 660, "#e9cf98", "#8a6138", "#4a2f1c", { font: GEO, weight: 800, track: -0.02 });
  I.both((c) => c.restore());
  moth(I, w * 0.5, h * 0.535, 1.15);
  // Bowl
  const by = h * 0.715;
  I.fill((c) => c.ellipse(w / 2, by + 178, 190, 26, 0, 0, 7), "rgba(6,40,40,.5)");
  I.fill((c) => { c.moveTo(w / 2 - 268, by); c.bezierCurveTo(w / 2 - 250, by + 130, w / 2 - 130, by + 186, w / 2, by + 186); c.bezierCurveTo(w / 2 + 130, by + 186, w / 2 + 250, by + 130, w / 2 + 268, by); }, "#c8441f");
  I.fill((c) => { c.moveTo(w / 2 - 258, by + 46); c.quadraticCurveTo(w / 2, by + 118, w / 2 + 258, by + 46); c.lineTo(w / 2 + 250, by + 72); c.quadraticCurveTo(w / 2, by + 146, w / 2 - 250, by + 72); }, "#f7ecd2");
  I.fill((c) => c.ellipse(w / 2, by, 270, 70, 0, 0, 7), "#e4612f").fill((c) => c.ellipse(w / 2, by + 2, 252, 60, 0, 0, 7), "#fffaf0");
  flakes(I, w / 2, by - 8, 218, 46, 120, rnd);
  for (const [a, b, r] of [[-236, -20, 14], [232, -34, 10], [-200, -58, 8], [206, -70, 12]]) I.circle(w / 2 + a, by + b, r, "#fffaf0");
  // Badge
  I.star(w * 0.83, h * 0.455, 16, 98, 80, 0.1, "#7c2410").star(w * 0.83, h * 0.45, 16, 96, 78, 0.1, "#f0642c");
  I.text("NOW", w * 0.83, h * 0.423, 30, 100, "#fff3da", { font: HEAVY, weight: 400, turn: 0.12, track: 0.08 }).text("40%", w * 0.83, h * 0.453, 60, 130, "#fff3da", { font: HEAVY, weight: 400, turn: 0.12 }).text("BEIGER", w * 0.825, h * 0.488, 31, 120, "#fff3da", { font: HEAVY, weight: 400, turn: 0.12, track: 0.05 });
  I.rect(0, h * 0.905, w, h * 0.1, "#4a2f1c", 0.5, 0).rect(0, h * 0.899, w, 7, "#e9cf98");
  I.text("oat-adjacent breakfast pieces", 36, h * 0.95, 34, 470, "#f7ecd2", { font: SERIF, weight: 400, style: "italic", align: "left" }).text("350 g", w - 36, h * 0.951, 44, 160, "#e9cf98", { font: GEO, weight: 700, align: "right" });
  I.text("FREE INSIDE: THE BAG", w * 0.175, h * 0.868, 21, 220, "#f7ecd2", { weight: 700, track: 0.04 });
}
function cerealBack(I, w, h, rnd) {
  I.rect(0, 0, w, h, "#f3e4c2", 0.6, 0).rect(0, 0, w, 170, "#0f5f60", 0.5, 0).rect(0, 170, w, 9, "#c8441f");
  I.text("HELP NORMAN", w / 2, 62, 70, 640, "#f7ecd2", { font: HEAVY, weight: 400, track: 0.05 }).text("find the lamp", w / 2, 124, 42, 400, "#e9cf98", { font: SERIF, weight: 400, style: "italic" });
  // A round maze
  const cx = w / 2, cy = 470;
  I.circle(cx, cy, 262, "#fffaf0");
  for (let k = 0; k < 6; k++) { const r = 250 - k * 38, gap = [1.2, 4.1, 2.2, 5.4, 0.6, 3.2][k]; I.line((c) => c.arc(cx, cy, r, gap + 0.2 - k * 0.004, gap + TAU - 0.2 - k * 0.05), "#4a2f1c", 9); const b = gap + 2.3; if (k < 5) I.line((c) => { c.moveTo(cx + Math.cos(b) * r, cy + Math.sin(b) * r); c.lineTo(cx + Math.cos(b) * (r - 38), cy + Math.sin(b) * (r - 38)); }, "#4a2f1c", 9); }
  I.fill((c) => { c.moveTo(cx - 16, cy + 22); c.lineTo(cx + 16, cy + 22); c.lineTo(cx + 26, cy - 8); c.lineTo(cx - 26, cy - 8); }, "#f0a12c").circle(cx, cy - 16, 13, "#ffe08a");
  moth(I, 120, 700, 0.5);
  I.text("Six true facts about beige", 70, 800, 40, 620, "#0f5f60", { font: GEO, weight: 700, align: "left" });
  ["It is mostly a color.", "It goes with other beige.", "Nobody has ever been startled by it.", "It was here before you were.", "Wet beige is brown. Eat promptly.", "This is the sixth fact."].forEach((t, i) => { I.circle(84, 858 + i * 40, 11, "#c8441f").text(String(i + 1), 84, 859 + i * 40, 15, 20, "#fff").text(t, 110, 858 + i * 40, 26, 580, "#4a2f1c", { align: "left", weight: 500 }); });
  I.barcode(w - 212, 664, 176, 96, rnd);
}
function cerealSide(I, w, h, rnd, facts) {
  I.rect(0, 0, w, h, "#0f5f60", 0.5, 0).rect(0, h * 0.905, w, h * 0.1, "#4a2f1c", 0.5, 0).rect(0, h * 0.899, w, 7, "#e9cf98");
  I.text("BEIGE FLAKES", w / 2, 300, 108, 470, "#f3e4c2", { font: GEO, weight: 800, turn: -Math.PI / 2 });
  I.fill((c) => c.roundRect(18, 590, w - 36, 400, 10), "#f7ecd2");
  const rows = facts ? [["Energy", "ample"], ["Fat", "a bit"], ["Sugars", "shh"], ["Fibre", "yes"], ["Salt", "hm"], ["Color", "beige"]] : [["Oats", "some"], ["Wheat", "some"], ["Malt", "some"], ["Air", "lots"], ["Wistful", "5%"], ["Nuts", "ask"]];
  I.text(facts ? "PER BOWL" : "CONTAINS", w / 2, 618, 27, 190, "#4a2f1c", { font: HEAVY, weight: 400, track: 0.06 });
  rows.forEach(([a, b], i) => { const y = 668 + i * 50; I.line((c) => { c.moveTo(30, y - 25); c.lineTo(w - 30, y - 25); }, "#b98f55", 2); I.text(a, 32, y, 25, 110, "#4a2f1c", { align: "left", weight: 600 }).text(b, w - 32, y, 25, 100, "#4a2f1c", { align: "right", weight: 500 }); });
}
const BOX = { W: 0.19, H: 0.28, D: 0.062 }, BOXPX = 1024 / (2 * (BOX.W + BOX.D));
const boxRect = { front: [0, 0, BOX.W, BOX.H], right: [BOX.W, 0, BOX.D, BOX.H], back: [BOX.W + BOX.D, 0, BOX.W, BOX.H], left: [BOX.W * 2 + BOX.D, 0, BOX.D, BOX.H], top: [0, BOX.H, BOX.W, BOX.D], bottom: [BOX.W, BOX.H, BOX.W, BOX.D] };
const BOXH = Math.ceil((BOX.H + BOX.D) * BOXPX);
function boxGeometry() {
  const m = new Mesher(), { W, H, D } = BOX, b = 0.0022;
  // Each face is a grid with a slight bulge, joined by narrow chamfers that share the faces' shading.
  const uv = (k, s, t) => { const [x, y, w, h] = boxRect[k]; return [(x + s * w) * BOXPX / 1024, 1 - (y + (1 - t) * h) * BOXPX / BOXH]; };
  const at = { front: (s, t, o) => [(s - 0.5) * (W - 2 * b), b + t * (H - 2 * b), D / 2 + o], back: (s, t, o) => [(0.5 - s) * (W - 2 * b), b + t * (H - 2 * b), -D / 2 - o], right: (s, t, o) => [W / 2 + o, b + t * (H - 2 * b), (0.5 - s) * (D - 2 * b)], left: (s, t, o) => [-W / 2 - o, b + t * (H - 2 * b), (s - 0.5) * (D - 2 * b)], top: (s, t) => [(s - 0.5) * (W - 2 * b), H, (0.5 - t) * (D - 2 * b)], bottom: (s, t) => [(s - 0.5) * (W - 2 * b), 0, (t - 0.5) * (D - 2 * b)] };
  const ends = {};
  for (const [k, f] of Object.entries(at)) {
    const big = k === "front" || k === "back", nx = big ? 4 : k === "top" || k === "bottom" ? 1 : 2, ny = k === "top" || k === "bottom" ? 1 : 4, ids = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const s = i / nx, t = j / ny; ids.push(m.v(f(s, t, big ? 0.0035 * Math.sin(s * Math.PI) * Math.sin(t * Math.PI) : -0.002 * Math.sin(t * Math.PI) * Math.sin(s * Math.PI)), uv(k, s, t), `${k}:${i}:${j}`)); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = ids[j * (nx + 1) + i], c = a + nx + 2; m.tri(a, a + 1, c); m.tri(a, c, a + nx + 1); }
    ends[k] = { f, nx, ny };
  }
  const strip = (A, B, n, flip) => { for (let i = 0; i < n; i++) { const q = [A(i / n), A((i + 1) / n), B((i + 1) / n), B(i / n)]; const pts = q.map((e) => e[0]), uvs = q.map((e) => e[1]); flip ? m.poly([...pts].reverse(), [...uvs].reverse()) : m.poly(pts, uvs); } };
  const E = (k, fixed, along) => (t) => { const s = along === "t" ? fixed : t, v = along === "t" ? t : fixed; return [ends[k].f(s, v, 0), uv(k, s, v)]; };
  strip(E("front", 1, "t"), E("right", 0, "t"), 4, true); strip(E("right", 1, "t"), E("back", 0, "t"), 4, true); strip(E("back", 1, "t"), E("left", 0, "t"), 4, true); strip(E("left", 1, "t"), E("front", 0, "t"), 4, true);
  const R = (g) => (t) => g(1 - t);
  strip(E("front", 1, "s"), E("top", 0, "s"), 4); strip(R(E("back", 1, "s")), E("top", 1, "s"), 4, true); strip(E("front", 0, "s"), E("bottom", 1, "s"), 4, true); strip(R(E("back", 0, "s")), E("bottom", 0, "s"), 4);
  strip(E("right", 1, "s"), E("top", 1, "t"), 2); strip(R(E("left", 1, "s")), E("top", 0, "t"), 2, true); strip(E("right", 0, "s"), R(E("bottom", 1, "t")), 2, true); strip(R(E("left", 0, "s")), R(E("bottom", 0, "t")), 2);
  for (const [x, y, z] of [[1, 1, 1], [1, 1, -1], [-1, 1, 1], [-1, 1, -1], [1, 0, 1], [1, 0, -1], [-1, 0, 1], [-1, 0, -1]]) {
    const zi = (z + 1) / 2, f = z > 0 ? "front" : "back", side = x > 0 ? "right" : "left", cap = y ? "top" : "bottom", fs = z > 0 ? (x + 1) / 2 : (1 - x) / 2, ss = x > 0 ? 1 - zi : zi, ct = y ? 1 - zi : zi;
    const pts = [ends[f].f(fs, y, 0), ends[side].f(ss, y, 0), ends[cap].f((x + 1) / 2, ct, 0)], uvs = [uv(f, fs, y), uv(side, ss, y), uv(cap, (x + 1) / 2, ct)], flip = x * z * (y ? 1 : -1) < 0;
    m.poly(flip ? [...pts].reverse() : pts, flip ? uvs.reverse() : uvs);
  }
  return m.build();
}
function boxMaps(blank) {
  const c = canvas(1024, BOXH), o = canvas(512, Math.ceil(BOXH / 2)), I = new Ink(c.getContext("2d"), o.getContext("2d")), k = BOXPX * BOX.W / 760;
  I.o.scale(0.5, 0.5);
  I.rect(0, 0, 1024, BOXH, blank ? "#e2ddd2" : "#0f5f60", 0.6, 0);
  if (!blank) {
    const part = (name, unit, fn) => { const [x, y, w, h] = boxRect[name].map((v) => v * BOXPX); I.both((q) => { q.save(); q.beginPath(); q.rect(x, y, w, h); q.clip(); q.translate(x, y); q.scale(k, k); }); fn(w / k, h / k); I.both((q) => q.restore()); };
    part("front", 760, (w, h) => cerealFront(I, w, h, rng(3)));
    part("back", 760, (w, h) => cerealBack(I, w, h, rng(6)));
    part("right", 248, (w, h) => cerealSide(I, w, h, rng(7), true));
    part("left", 248, (w, h) => cerealSide(I, w, h, rng(8), false));
    part("top", 760, (w, h) => { I.rect(0, 0, w, h, "#0f5f60"); I.text("BEIGE FLAKES", w / 2, h * 0.3, 60, 500, "#f3e4c2", { font: GEO, weight: 800 }).text("open calmly", w / 2, h * 0.8, 30, 300, "#e9cf98", { font: SERIF, style: "italic", weight: 400 }); I.line((q) => { q.moveTo(0, h * 0.58); q.lineTo(w, h * 0.58); }, "rgba(4,30,30,.6)", 3); });
    part("bottom", 760, (w, h) => I.rect(0, 0, w, h, "#4a2f1c"));
  }
  // Worn edges: bare card showing through
  const r = rng(40), { c: x } = I;
  for (const [px, py, pw, ph] of Object.values(boxRect).map((q) => q.map((v) => v * BOXPX))) for (let i = 0; i < 90; i++) {
    const e = Math.floor(r() * 4), t = r(), a = e < 2 ? px + t * pw : px + (e === 2 ? 0 : pw), b = e < 2 ? py + (e ? ph : 0) : py + t * ph;
    x.fillStyle = `rgba(214,196,164,${0.12 + r() * 0.45})`; x.beginPath(); x.ellipse(a, b, e < 2 ? 1 + r() * r() * 9 : 0.6 + r() * 1.3, e < 2 ? 0.6 + r() * 1.3 : 1 + r() * r() * 9, 0, 0, 7); x.fill();
  }
  scuff(I, 1024, BOXH, r, 60);
  return { color: c, orm: o };
}
/* ---------- Smeario ---------- */
function smeario(I, w, h, rnd) {
  I.rect(0, 0, w, h, "#ffd02e", 0.4, 0);
  I.fill((c) => { c.moveTo(0, h * 0.62); c.bezierCurveTo(w * 0.28, h * 0.46, w * 0.42, h * 0.84, w * 0.62, h * 0.66); c.bezierCurveTo(w * 0.8, h * 0.5, w * 0.9, h * 0.64, w, h * 0.62); c.lineTo(w, h); c.lineTo(0, h); }, "#0aa6a6");
  I.line((c) => { c.moveTo(0, h * 0.62); c.bezierCurveTo(w * 0.28, h * 0.46, w * 0.42, h * 0.84, w * 0.62, h * 0.66); c.bezierCurveTo(w * 0.8, h * 0.5, w * 0.9, h * 0.64, w, h * 0.62); }, "#fffbe8", 8);
  const cx = w / 2;
  // A wipe that leaves a smear behind it
  for (let i = 0; i < 26; i++) { const t = i / 25, y = h * (0.13 + t * 0.32); I.fill((c) => { c.moveTo(cx - 238 + rnd() * 30, y); c.quadraticCurveTo(cx, y - 24, cx + 160 + rnd() * 66, y - 22); c.lineTo(cx + 160 + rnd() * 40, y - 13); c.quadraticCurveTo(cx, y - 12, cx - 238 + rnd() * 40, y + 7); }, i % 3 ? "#e0257a" : "#b3125c"); }
  I.both((c) => { c.save(); c.translate(cx, h * 0.285); c.rotate(-0.07); });
  I.text("SMEARIO", 0, 0, 112, 350, "#ffffff", { font: HEAVY, weight: 400, skew: -0.16, track: 0.02, outline: "#5f0a36", out: 0.13 });
  I.both((c) => c.restore());
  I.text("ALL-PURPOSE-ISH CLEANER", cx, h * 0.5, 23, 330, "#5f0a36", { font: SANS, weight: 800, track: 0.04 });
  I.text("moves dirt somewhere else", cx, h * 0.575, 27, 330, "#5f0a36", { font: SERIF, weight: 700, style: "italic" });
  // The same muddy splat, moved along
  const sx = cx - 92, sy = h * 0.775, splat = (x, y, k, color) => { I.fill((c) => { for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, r = k * (1 + 0.26 * Math.sin(a * 5 + 1) + 0.14 * Math.sin(a * 9)); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8); } }, color); for (const [p, q, r] of [[1.6, -0.5, 0.16], [-1.5, 0.6, 0.2], [0.4, 1.3, 0.14], [-0.9, -1.2, 0.12]]) I.circle(x + p * k, y + q * k, r * k, color); };
  splat(sx - 46, sy + 12, 26, "rgba(95,10,54,.28)"); splat(sx + 50, sy + 12, 26, "#5f0a36");
  I.line((c) => { c.moveTo(sx - 48, sy - 24); c.quadraticCurveTo(sx, sy - 62, sx + 44, sy - 26); }, "#fffbe8", 7).line((c) => { c.moveTo(sx + 22, sy - 32); c.lineTo(sx + 46, sy - 24); c.lineTo(sx + 48, sy - 50); }, "#fffbe8", 7);
  I.star(cx + 92, sy, 14, 66, 55, 0.2, "#5f0a36").star(cx + 92, sy - 2, 14, 64, 53, 0.2, "#fffbe8");
  I.text("REMOVES", cx + 92, sy - 24, 18, 90, "#5f0a36", { font: HEAVY, weight: 400, track: 0.04 }).text("UP TO SOME", cx + 92, sy, 21, 100, "#e0257a", { font: HEAVY, weight: 400 }).text("STAINS", cx + 92, sy + 24, 20, 90, "#5f0a36", { font: HEAVY, weight: 400, track: 0.04 });
  I.text("500 ml", cx, h * 0.945, 20, 120, "#fffbe8", { weight: 800 });
  // Back
  I.fill((c) => c.roundRect(24, h * 0.14, 200, h * 0.44, 12), "#fffbe8").text("HOW TO USE", 124, h * 0.2, 22, 170, "#5f0a36", { font: HEAVY, weight: 400, track: 0.05 });
  ["1. Spray at the dirt.", "2. Wipe with conviction.", "3. Admire the new pattern.", "4. Move a plant over it."].forEach((t, i) => I.text(t, 38, h * (0.28 + i * 0.075), 16.5, 176, "#5f0a36", { align: "left", weight: 600 }));
  I.text("Not tested on surfaces.", 124, h * 0.68, 17, 180, "#fffbe8", { weight: 700 }).text("Keep away from carpets", 124, h * 0.75, 15, 180, "#fffbe8", { weight: 500 }).text("and people who own carpets.", 124, h * 0.8, 15, 190, "#fffbe8", { weight: 500 });
  I.barcode(w - 200, h * 0.18, 150, 112, rnd, "#fffbe8");
  I.text("LEMON NEARBY", w - 125, h * 0.5, 24, 160, "#5f0a36", { font: HEAVY, weight: 400, track: 0.05 });
  I.circle(w - 125, h * 0.72, 46, "#fffbe8").circle(w - 125, h * 0.72, 40, "#ffe476").circle(w - 125, h * 0.72, 33, "#fff6c8");
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; I.fill((c) => { c.moveTo(w - 125 + Math.cos(a) * 5, h * 0.72 + Math.sin(a) * 5); c.arc(w - 125, h * 0.72, 30, a - 0.3, a + 0.3); }, "#ffd02e"); }
}
function sprayMaps(blank) {
  const o = RECIPES.sprayer.body.outline, c = canvas(1024), s = canvas(512), I = new Ink(c.getContext("2d"), s.getContext("2d"));
  I.o.scale(0.5, 0.5);
  let run = 0; const len = o.map((p, i) => (run += i ? Math.hypot(p[0] - o[i - 1][0], p[1] - o[i - 1][1]) : 0)), y = (i) => 1024 * (1 - len[i] / run);
  I.rect(0, 0, 1024, 1024, "#eef1ef", 0.34, 0);
  const top = y(9) + 8, low = y(3) - 10, mm = (low - top) / 1024 * run, h = 1000 * mm / (TAU * 37);
  if (!blank) { I.both((q) => { q.save(); q.translate(0, top); q.scale(1.024, (low - top) / h); q.beginPath(); q.rect(0, 0, 1000, h); q.clip(); }); smeario(I, 1000, h, rng(21)); I.both((q) => q.restore()); }
  scuff(I, 1024, 1024, rng(22), 70);
  const x = I.c; for (const [a, b] of [[y(2), y(2) - 46], [y(12), y(12) + 40]]) { const g = x.createLinearGradient(0, a, 0, b); g.addColorStop(0, "rgba(20,16,10,.35)"); g.addColorStop(1, "rgba(20,16,10,0)"); x.fillStyle = g; x.fillRect(0, Math.min(a, b), 1024, Math.abs(a - b)); }
  return { color: c, orm: s, h };
}
/* ---------- Knackerby ---------- */
function knackerby(I, h, rnd) {
  const g = I.c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#151a45"); g.addColorStop(0.55, "#2b2f6f"); g.addColorStop(1, "#4c3f86");
  I.rect(0, 0, 1000, h, g, 0.34, 0.45);
  for (let i = 0; i < 130; i++) I.circle(rnd() * 1000, rnd() * h * 0.6, 0.8 + rnd() * 1.9, `rgba(255,240,214,${0.3 + rnd() * 0.6})`);
  const bolt = (pts, ox, oy, k, a) => pts.map(([x, y]) => [ox + (x * Math.cos(a) - y * Math.sin(a)) * k, oy + (x * Math.sin(a) + y * Math.cos(a)) * k]);
  for (const x of [250, 750]) {
    I.circle(x + 92, h * 0.19, 40, "#ffe6bf").circle(x + 108, h * 0.178, 36, "#1d2352");
    I.text("z", x - 18, h * 0.3, 30, 40, "#a9f0d1", { font: GEO, weight: 700, turn: -0.2 }).text("z", x + 12, h * 0.262, 42, 50, "#a9f0d1", { font: GEO, weight: 700, turn: 0.1 }).text("z", x + 52, h * 0.295, 25, 40, "#a9f0d1", { font: GEO, weight: 700, turn: 0.2 });
    // A lightning bolt, tucked into bed
    const y = h * 0.415;
    I.fill((c) => c.roundRect(x - 172, y - 54, 24, 134, 10), "#8a4f2d").fill((c) => c.roundRect(x + 146, y - 10, 22, 90, 9), "#8a4f2d").rect(x - 156, y + 42, 312, 22, "#a7633a");
    I.fill((c) => c.roundRect(x - 148, y - 14, 92, 52, 22), "#fff6e6");
    const b = bolt([[-118, 0], [-22, -36], [-30, -6], [64, -30], [6, 14], [20, -2], [-60, 22], [-46, 2]].map(([p, q]) => [p, q]), x - 10, y + 8, 1.12, 0.02);
    I.fill((c) => b.forEach((p) => c.lineTo(...p)), "#7a4a00").fill((c) => b.forEach(([p, q]) => c.lineTo(p, q - 5)), "#ffcf3f");
    for (const s of [0, 1]) I.line((c) => c.arc(x - 78 + s * 24, y - 5 - s * 7, 7, 0.15, Math.PI - 0.15), "#5a3500", 3.2);
    I.line((c) => c.arc(x - 61, y + 8, 4, 0, 7), "#5a3500", 2.6);
    I.fill((c) => { c.moveTo(x - 38, y - 22); c.bezierCurveTo(x + 10, y - 44, x + 90, y - 40, x + 152, y - 8); c.lineTo(x + 152, y + 54); c.lineTo(x - 52, y + 54); c.quadraticCurveTo(x - 30, y + 14, x - 38, y - 22); }, "#ff8f6b");
    I.c.save(); I.c.beginPath(); I.c.moveTo(x - 38, y - 22); I.c.bezierCurveTo(x + 10, y - 44, x + 90, y - 40, x + 152, y - 8); I.c.lineTo(x + 152, y + 54); I.c.lineTo(x - 52, y + 54); I.c.quadraticCurveTo(x - 30, y + 14, x - 38, y - 22); I.c.clip();
    for (let k = 0; k < 7; k++) for (let j = 0; j < 4; j++) if ((k + j) % 2) I.rect(x - 52 + k * 30, y - 42 + j * 25, 30, 25, "#ffb08f");
    I.c.restore();
    I.line((c) => { c.moveTo(x - 38, y - 22); c.quadraticCurveTo(x - 30, y + 14, x - 52, y + 54); }, "#fff6e6", 13);
    I.text("knackerby", x, h * 0.585, 72, 322, "#fff6e6", { font: GEO, weight: 700, track: -0.02 });
    I.text("THE LIE-DOWN DRINK", x, h * 0.65, 22, 290, "#a9f0d1", { font: SANS, weight: 800, track: 0.12 });
    I.fill((c) => c.roundRect(x - 112, h * 0.7, 224, 44, 22), "#ff8f6b").text("warm peach, probably", x, h * 0.7 + 22, 21, 200, "#2a1746", { font: SERIF, weight: 700, style: "italic" });
    I.text("0 mg caffeine · 0 plans", x, h * 0.81, 19, 260, "#e7e0ff", { weight: 600 }).text("250 ml", x, h * 0.865, 18, 100, "#ffe6bf", { weight: 700 });
  }
  I.barcode(462, h * 0.3, 76, 100, rnd);
  I.print(["Do not operate", "heavy blankets."], 466, h * 0.48, 11, 80, "#e7e0ff");
}
const CAN = canParams({ diameter: 57, height: 134, sides: 24, neckIn: 4, neckHigh: 11, footIn: 5, tab: "stay", hole: true, label: "plain" });
const CANH = 1000 * 130.8 / (Math.PI * 57);
function canMaps(blank) {
  const base = paintLabel(CAN), c = canvas(1024), o = canvas(512), x = c.getContext("2d"), s = o.getContext("2d");
  x.drawImage(base.color, 0, 0); s.drawImage(base.surface, 0, 0, 512, 512);
  if (!blank) {
    for (const [q, k] of [[x, 1], [s, 0.5]]) { q.save(); q.scale(k, k); q.beginPath(); q.rect(0, 0, 1024, 512); q.clip(); q.scale(1.024, 512 / CANH); }
    const I = new Ink(x, s);
    knackerby(I, CANH, rng(5));
    scuff(I, 1000, CANH, rng(6), 30);
    I.rect(0, 0, 1000, CANH * 0.012, "#c9ccce", 0.34, 1);
    x.restore(); s.restore();
  }
  return { color: c, orm: o };
}

const kept = new Map();
const maps = (id, fn, blank) => { const k = `${id}${blank}`; if (!kept.has(k)) kept.set(k, fn(blank)); return kept.get(k); };
const material = ({ color, orm }, extra) => { const s = texture(orm, { repeat: true }); return new THREE.MeshStandardMaterial({ map: texture(color, { srgb: true, repeat: true }), roughnessMap: s, metalnessMap: s, roughness: 1, metalness: 1, ...extra }); };
export const PACKS = [
  { id: "drabwick", name: "Drabwick Beige Flakes", kind: "Cereal box", jokes: "Cereal box claims", made: "Norman the moth, the name, the “40% beiger” flash, the facts and the maze", frame: { y: 0.14, reach: 0.105, rise: 0.142 },
    build: (blank) => new THREE.Mesh(boxGeometry(), material(maps("box", boxMaps, blank))), flat: () => { const m = maps("box", boxMaps, false); return { src: m.color, crop: [0, 0, 1024, BOX.H * BOXPX], aspect: 1024 / (BOX.H * BOXPX) }; } },
  { id: "smeario", name: "Smeario", kind: "Trigger sprayer", jokes: "Cleaning product promises", made: "the name, the moving splat, “moves dirt somewhere else” and the four steps", frame: { y: 0.1, reach: 0.062, rise: 0.103 },
    build(blank) {
      const g = buildSprayer(), m = material(maps("spray", sprayMaps, blank));
      g.traverse((o) => { if (o.isMesh && o.name === "body") { for (const t of [o.material.map, o.material.roughnessMap]) t?.dispose(); o.material.dispose(); o.material = m; } });
      return g;
    }, flat: () => { const h = maps("spray", sprayMaps, false).h, c = canvas(1000, Math.round(h)); smeario(new Ink(c.getContext("2d")), 1000, h, rng(21)); return { src: c, crop: [0, 0, 1000, Math.round(h)], aspect: 1000 / h }; } },
  { id: "knackerby", name: "Knackerby", kind: "Slim can", jokes: "Energy drinks, in reverse", made: "the name, the sleeping bolt, “the lie-down drink” and the flavor", frame: { y: 0.067, reach: 0.03, rise: 0.069 },
    build: (blank) => new THREE.Mesh(buildGeometry(CAN), material(maps("can", canMaps, blank))), flat: () => { const c = canvas(1000, Math.round(CANH)); knackerby(new Ink(c.getContext("2d")), CANH, rng(5)); return { src: c, crop: [0, 0, 1000, Math.round(CANH)], aspect: 1000 / CANH }; } },
];
