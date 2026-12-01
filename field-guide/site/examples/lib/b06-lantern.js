/* A paraffin lantern for the material budget card: nine material zones, stored with as many materials as asked for. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { MM, Paint, lathe, tube } from "./b04-kit.js";
import { el, rng } from "./pilotb-booth.js";
import { TAU, canvasTexture } from "./b06-kit.js";

const at = (g, x = 0, y = 0, z = 0) => g.translate(x * MM, y * MM, z * MM);
const both = (make) => [1, -1].map(make);

/* ---------- Shape ---------- */
// The label is a patch of the tank's own wall, lifted a little.
const TANK = [[0, 6], [50, 4], [62, 0], [66, 3], [66, 40], [64, 47, true], [60, 50], [36, 60, true], [36, 62]];
const PARTS = {
  tank: () => lathe(TANK, { sides: 24 }),
  hood: () => mergeGeometries([
    lathe([[30, 178, true], [40, 178], [42, 182, true], [38, 190], [38, 200, true], [50, 203, true], [48, 212], [30, 224], [16, 229, true], [16, 236, true], [0, 238]], { sides: 20 }),
    // A gallery the globe stands on
    lathe([[36, 60], [40, 62, true], [40, 70, true], [36, 72]], { sides: 20 }),
  ]),
  frame: () => mergeGeometries(both((s) => tube([[s * 56, 44, 0], [s * 74, 56, 0], [s * 80, 80, 0], [s * 80, 170, 0], [s * 72, 198, 0], [s * 44, 208, 0]], 6, { segments: 11, sides: 6 }))),
  burner: () => lathe([[0, 60], [26, 60, true], [26, 66, true], [20, 72], [15, 86], [10, 92, true], [0, 92]], { sides: 16 }),
  filler: () => at(lathe([[0, 0], [10, 0], [12, 1, true], [12, 9], [10, 11, true], [0, 11.6]], { sides: 12 }), 40, 52, 22),
  bail: () => {
    const pts = [[-82, 176, 4]];
    for (let i = 0; i <= 12; i++) { const a = Math.PI - (i / 12) * Math.PI; pts.push([Math.cos(a) * 84, 186 + Math.sin(a) * 92, 4 + Math.sin(a) * 34]); }
    pts.push([82, 176, 4]);
    return tube(pts, 2.2, { segments: 16, sides: 5 });
  },
  wick: () => { const g = new THREE.BoxGeometry(12 * MM, 13 * MM, 3 * MM); return at(g, 0, 97, 0); },
  label: () => lathe([[66.35, 7], [66.35, 37]], { sides: 24, start: -TAU * (3 / 24), sweep: TAU * (6 / 24) }),
  glass: () => lathe([[35, 70, true], [36, 74], [47, 96], [50, 116], [46, 140], [35, 164], [33, 180]], { sides: 20 }),
};
// Stretches a part's own UVs to fill its picture.
function fill(g) {
  const { uv } = g.attributes, lo = [1e9, 1e9], hi = [-1e9, -1e9];
  for (let i = 0; i < uv.count; i++) [uv.getX(i), uv.getY(i)].forEach((v, k) => { lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); });
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - lo[0]) / (hi[0] - lo[0]), (uv.getY(i) - lo[1]) / (hi[1] - lo[1]));
  const n = g.attributes.position.count;
  if (!g.index) g.setIndex([...Array(n).keys()]);
  return g;
}

/* ---------- Pictures ---------- */
const scuffs = (P, rnd, n, color) => { const { c, w, h } = P; for (let i = 0; i < n; i++) { const x = rnd() * w, y = rnd() * h, l = 3 + rnd() * 26, a = rnd() * 0.8 - 0.4; c.strokeStyle = color; c.globalAlpha = 0.2 + rnd() * 0.6; c.lineWidth = 0.7 + rnd() * 1.8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } c.globalAlpha = 1; };
function chips(P, rnd, n, size) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * P.w, y = rnd() * P.h, s = size * (0.3 + rnd() * rnd() * 1.2);
    P.path((c) => { for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU, r = s * (0.6 + rnd() * 0.6); c[k ? "lineTo" : "moveTo"](x + Math.cos(a) * r * 1.4, y + Math.sin(a) * r); } c.closePath(); }, i % 3 ? "#5b2d18" : "#8b8580", i % 3 ? 0.85 : 0.4, i % 3 ? 0.1 : 0.9);
  }
}
const RED = "#a81f1a";
const ART = {
  tank: [640, 256, (P, r) => { P.rect(0, 0, 640, 256, RED, 0.32); P.wear(r, 1); chips(P, r, 46, 4.5); P.shade(0, 256, 640, 190, 0.4); for (let i = 0; i < 40; i++) P.path((c) => c.ellipse(r() * 640, 130 - r() * 40, 2 + r() * 6, 1 + r() * 3, 0, 0, 7), "#5b2d18", 0.85); scuffs(P, r, 60, "#d8867d"); }],
  hood: [384, 256, (P, r) => { P.rect(0, 0, 384, 256, RED, 0.34); P.wear(r, 1); chips(P, r, 30, 4.5); P.shade(0, 0, 384, 90, 0.75); scuffs(P, r, 30, "#d8867d"); }],
  frame: [256, 192, (P, r) => { P.rect(0, 0, 256, 192, RED, 0.34); P.wear(r, 0.8); chips(P, r, 26, 3); scuffs(P, r, 24, "#d8867d"); }],
  burner: [192, 128, (P, r) => { P.rect(0, 0, 192, 128, "#b48a3e", 0.34, 1); P.wear(r, 0.8); for (let i = 0; i < 24; i++) P.rect(i * 8, 22, 4, 26, "rgba(30,18,4,.7)"); P.shade(0, 0, 192, 40, 0.7); }],
  filler: [128, 96, (P, r) => { P.rect(0, 0, 128, 96, "#c0954a", 0.3, 1); for (let i = 0; i < 32; i++) P.rect(i * 4, 30, 1.6, 34, "rgba(40,24,6,.6)"); P.wear(r, 0.5); }],
  bail: [192, 64, (P, r) => { P.rect(0, 0, 192, 64, "#a9aaa8", 0.36, 1); P.wear(r, 0.6); for (let i = 0; i < 30; i++) P.path((c) => c.arc(r() * 192, r() * 64, 1 + r() * 4, 0, 7), "rgba(110,58,24,.6)", 0.8); }],
  wick: [64, 64, (P, r) => { P.rect(0, 0, 64, 64, "#d9cfb4", 0.95); for (let i = 0; i < 16; i++) P.rect(i * 4, 0, 1.5, 64, "rgba(90,70,40,.5)"); P.shade(0, 0, 64, 34, 0.95); P.lines(0, 8, 64, 6, 9, "rgba(60,44,20,.4)", r); }],
  label: [320, 96, (P, r) => { P.rect(0, 0, 320, 96, "#eadfbd", 0.7); P.rect(5, 5, 310, 86, "#22402f"); P.rect(9, 9, 302, 78, "#eadfbd"); P.rect(9, 9, 302, 45, "#22402f"); P.text("TALLOWMERE", 160, 33, 38, 280, "#f1e2b4", { font: "Georgia, serif" }); P.text("STORM LANTERN No. 4", 160, 67, 18, 280, "#22402f"); P.text("PARAFFIN ONLY", 160, 81, 11, 200, "#8c2a1a"); P.wear(r, 1); }],
  glass: [256, 192, (P, r) => {
    const { c } = P;
    P.rect(0, 0, 256, 192, "#dfe8e2", 0.06);
    const id = c.getImageData(0, 0, 256, 192);
    for (let y = 0; y < 192; y++) for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4, soot = Math.max(0, 1 - y / 70) ** 1.5; id.data[i] = 225 - soot * 190; id.data[i + 1] = 235 - soot * 200; id.data[i + 2] = 228 - soot * 200; id.data[i + 3] = 34 + soot * 170 + r() * 8 + (y > 168 ? (y - 168) * 2 : 0); }
    c.putImageData(id, 0, 0);
  }],
};
export const ZONES = [["tank", "Tank paint"], ["hood", "Hood paint"], ["frame", "Frame paint"], ["burner", "Brass burner"], ["filler", "Brass cap"], ["bail", "Steel wire"], ["wick", "Wick"], ["label", "Paper label"], ["glass", "Glass"]];
let art = null, shapes = null;
const pictures = () => (art ??= Object.fromEntries(ZONES.map(([k], i) => { const [w, h, paint] = ART[k], P = new Paint(w, h); paint(P, rng(40 + i)); return [k, P]; })));
const geometry = () => (shapes ??= Object.fromEntries(ZONES.map(([k]) => [k, fill(PARTS[k]())])));

/* Pictures side by side on one sheet, with the edge pixels repeated around each. Returns where each one is. */
const PAD = 4;
function pack(keys) {
  const P = pictures(), list = [...keys].sort((a, b) => P[b].h - P[a].h), W = keys.length > 1 ? 656 : P[keys[0]].w + 2 * PAD, spot = {};
  let x = 0, y = 0, row = 0;
  for (const k of list) {
    const w = P[k].w + 2 * PAD, h = P[k].h + 2 * PAD;
    if (x + w > W) { x = 0; y += row; row = 0; }
    spot[k] = [x + PAD, y + PAD, P[k].w, P[k].h];
    x += w; row = Math.max(row, h);
  }
  const H = y + row, draw = (from) => {
    const c = el("canvas", { width: W, height: H }), g = c.getContext("2d"), bit = from === "surface" ? 0.5 : 1;
    for (const k of keys) {
      const [px, py, w, h] = spot[k], src = P[k][from];
      // Smear outward, then the picture itself on top.
      g.imageSmoothingEnabled = true;
      for (const [dx, dy] of [[-PAD, 0], [PAD, 0], [0, -PAD], [0, PAD], [-PAD, -PAD], [PAD, PAD], [PAD, -PAD], [-PAD, PAD]]) { g.save(); g.beginPath(); g.rect(px - PAD, py - PAD, w + 2 * PAD, h + 2 * PAD); g.clip(); g.drawImage(src, 0, 0, w * bit, h * bit, px + dx, py + dy, w, h); g.restore(); }
      g.clearRect(px, py, w, h);
      g.drawImage(src, 0, 0, w * bit, h * bit, px, py, w, h);
    }
    return c;
  };
  return { spot, W, H, color: draw("canvas"), surface: draw("surface") };
}

/* groups: lists of zone keys. Each group is one material. sheets: lists of zone keys sharing one texture set. */
const ALL = ZONES.map(([k]) => k), OPAQUE = ALL.filter((k) => k !== "glass");
export const SPLITS = {
  2: { groups: [OPAQUE, ["glass"]], sheets: [ALL] },
  4: { groups: [["tank", "hood", "frame", "label", "wick"], ["burner", "filler"], ["bail"], ["glass"]] },
  6: { groups: [["tank", "hood", "frame"], ["label"], ["wick"], ["burner", "filler"], ["bail"], ["glass"]] },
  9: { groups: ALL.map((k) => [k]) },
};
export function buildLantern(split) {
  const { groups, sheets = SPLITS[split].groups } = SPLITS[split], shape = geometry(), sets = new Map();
  for (const keys of sheets) {
    const p = pack(keys), set = { ...p, map: canvasTexture(p.color), orm: canvasTexture(p.surface, { srgb: false }) };
    for (const k of keys) sets.set(k, set);
  }
  const parts = groups.map((keys) => mergeGeometries(keys.map((k) => {
    const g = shape[k].clone(), { uv } = g.attributes, { spot, W, H } = sets.get(k), [x, y, w, h] = spot[k];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / W, 1 - (y + (1 - uv.getY(i)) * h) / H);
    return g;
  })));
  const whole = mergeGeometries(parts, true);
  const materials = groups.map((keys) => {
    const { map, orm } = sets.get(keys[0]), glass = keys[0] === "glass";
    return new THREE.MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, transparent: glass, depthWrite: !glass });
  });
  const mesh = new THREE.Mesh(whole, materials);
  mesh.castShadow = mesh.receiveShadow = true;
  return { mesh, groups, sheetCount: new Set(sets.values()).size, free() { whole.dispose(); for (const m of materials) m.dispose(); for (const s of new Set(sets.values())) { s.map.dispose(); s.orm.dispose(); } } };
}
