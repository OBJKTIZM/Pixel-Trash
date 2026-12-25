// Wooden dollhouse, found as junk: open front, four papered rooms, broken roof, loose floor.
import * as THREE from "three";

const SIZE = 1024, PAD = 2;
const K = 0.15 / 0.145;                       // roof pitch, rise over run
const SL = Math.hypot(1, K);                  // slant length per unit run
const yOut = (s) => 0.637 - s * K, yIn = (s) => 0.62 - s * K;

// broken edge of the front roof side, in (x, run from ridge)
const BREAK = [[0.305, 0.021], [0.276, 0.019], [0.268, 0.035], [0.156, 0.031], [0.149, 0.07], [0.121, 0.072],
  [0.116, 0.052], [0.045, 0.056], [0.038, 0.108], [0.096, 0.112], [0.085, 0.128], [-0.019, 0.132], [-0.027, 0.16]];

// window holes in the end walls, in (z, y)
const WINS = [{ z0: -0.036, z1: 0.042, y0: 0.096, y1: 0.186 }, { z0: -0.036, z1: 0.042, y0: 0.318, y1: 0.402 }];

/* ---------- noise ---------- */
const hash = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.13 + 7.1, y * 2.13 + 3.7) * 0.3 + noise(x * 4.7 + 1.3, y * 4.7 + 9.2) * 0.15;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (e0, e1, v) => { const t = clamp((v - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

/* ---------- paint ---------- */
const CREAM = [184, 175, 151], WOOD = [119, 105, 90], SLATE = [99, 108, 115], DUST = [158, 157, 153], DIRT = [103, 93, 79];
const PAPER = { green: [127, 139, 112], ochre: [163, 138, 92], rose: [156, 130, 130] };

// slow soft unevenness, so plain areas read as old material
const aged = (c, a, b, amt = 0.11) => mul(c, 1 + (fbm(a * 0.014, b * 0.014) - 0.5) * amt);
const wood = (a, b) => mul(WOOD, 1 + (fbm(a * 0.012, b * 0.22) - 0.5) * 0.28 + (fbm(a * 0.03, b * 0.03) - 0.5) * 0.12);
// paint flaked off an edge: d = mm from the edge, a ragged band that comes and goes
function flake(c, d, a, b, width, seed = 0) {
  const run = clamp(fbm(a * 0.016 + seed, b * 0.016 + seed) * 3.2 - 1.05);
  const w = width * run * (0.35 + 1.5 * fbm(a * 0.09 + seed, b * 0.09)) + 1.2 * fbm(a * 0.05, b * 0.05 + seed);
  const e = d - w + (noise(a * 0.35, b * 0.35) - 0.5) * 3.5;
  const m = smooth(0.9, -0.9, e);
  if (m <= 0) return mul(c, 1 - 0.07 * smooth(3, 0.9, e));
  return mix(c, wood(a, b), m);
}
const dirt = (c, d, a, b, w, s = 0.5) => mix(c, DIRT, s * smooth(w, 0, d + (fbm(a * 0.07, b * 0.07) - 0.5) * w * 1.4));

// water run down a wall from the line `top`
function water(c, a, b, top, runs, gain = 1) {
  const down = top - b;
  if (down < -4) return c;
  let I = 0, tide = 0;
  for (const [a0, w0, len, k] of runs) {
    const x = a - a0 - (fbm(b * 0.018, a0 * 0.1) - 0.5) * 16;
    const w = w0 * (0.55 + fbm(b * 0.03 + a0, 2.5)) * (1 - 0.35 * clamp(down / len));
    const t = down / (len * (0.85 + 0.3 * fbm(a * 0.06, a0)));
    const p = Math.exp(-((x / w) ** 2)) * smooth(1.05, 0.7, t) * k;
    I = 1 - (1 - I) * (1 - p);
    tide = Math.max(tide, p * Math.exp(-(((t - 0.8) / 0.1) ** 2)));
  }
  I = clamp(I * (0.6 + 0.8 * fbm(a * 0.05, b * 0.022)) * gain);
  return mix(c, [c[0] * 0.63, c[1] * 0.56, c[2] * 0.46], clamp(I + tide * 0.22 * gain));
}

function paper(kind, a, b) {
  let c = aged(PAPER[kind], a, b, 0.12), k = 1;
  if (kind === "green") {            // fine twin stripes
    const t = ((a % 30) + 30) % 30;
    k = 1 + 0.085 * (smooth(3.2, 1.4, Math.abs(t - 8)) + smooth(2.2, 0.6, Math.abs(t - 17)) * 0.7);
  } else {                            // small printed sprigs on a half-drop
    const col = Math.floor(a / 28), y = b + (col & 1) * 17;
    const dx = (((a % 28) + 28) % 28) - 14, dy = (((y % 34) + 34) % 34) - 17;
    if (kind === "ochre") k = 1 - 0.13 * smooth(6.5, 3.5, Math.abs(dx) * 1.25 + Math.abs(dy) * 0.8);
    else k = 1 + 0.11 * Math.max(smooth(4.2, 2, Math.hypot(dx, dy - 2)), smooth(2.8, 1, Math.hypot(dx - 4, dy + 5)), smooth(2.8, 1, Math.hypot(dx + 4, dy + 5)));
  }
  return mul(c, k);
}
// a papered wall: h = mm above the room floor, roomH = ceiling height, dc = mm from the nearest upright corner
function room(kind, a, h, roomH, dc) {
  let c = paper(kind, a, h);
  if (h < 15) {                       // painted skirting board
    c = aged(mul(CREAM, 0.86), a, h);
    c = mul(c, h > 12.5 ? 1.12 : 1);
  } else if (h < 18) c = mul(c, 0.86);
  c = dirt(c, dc, a, h, 24, 0.42);
  c = dirt(c, h, a, h + 90, 12, 0.34);
  return mul(c, 1 - 0.16 * smooth(34, 0, roomH - h));
}

function floorBoards(a, b, dust) {
  const row = Math.floor(b / 36);
  let c = mul([123, 109, 92], 1 + (hash(row, 7) - 0.5) * 0.12 + (fbm(a * 0.01, b * 0.2) - 0.5) * 0.2);
  const t = b - row * 36;
  c = mul(c, 1 - 0.24 * smooth(2.2, 0.4, t) + 0.07 * smooth(3, 0.5, 36 - t));
  const j = (a + hash(row, 3) * 260) % 260;
  c = mul(c, 1 - 0.2 * smooth(2, 0.5, Math.abs(j - 3)));
  return mix(c, DUST, clamp(dust * (0.85 + 0.3 * fbm(a * 0.012, b * 0.012))));
}

const RUNS_OUT = [[222, 52, 130, 0.5], [236, 30, 290, 0.35], [196, 9, 250, 0.7], [224, 15, 430, 0.85], [252, 7, 330, 0.65], [270, 11, 180, 0.6], [173, 6, 140, 0.45]];
const RUNS_IN = [[212, 60, 170, 0.45], [182, 13, 330, 0.7], [220, 22, 560, 0.85], [251, 9, 430, 0.75], [160, 7, 210, 0.5], [276, 12, 260, 0.6]];

function endOut(a, b, right) {
  let c = aged(CREAM, a + (right ? 900 : 0), b);
  const top = 600 - Math.abs(a - 145) * K;
  for (const w of WINS) {             // painted window frame with a lit and a shaded lip
    const a0 = w.z0 * 1000 + 145, a1 = w.z1 * 1000 + 145, b0 = w.y0 * 1000 - 20, b1 = w.y1 * 1000 - 20;
    const d = Math.max(a0 - a, a - a1, b0 - b, b - b1);
    if (d < 13) {
      c = mix(c, [150, 143, 124], smooth(12.5, 10.5, d) * 0.62);
      if (b > b1 + 8 && d > 9) c = mul(c, 1.09);
    }
    if (a > a0 - 14 && a < a1 + 14) c = mul(c, 1 - 0.14 * smooth(9, 1, Math.abs(b - (b0 - 17))));
    if (d >= 11.5 && d < 17 && b < b1) c = mul(c, 1 - 0.1 * smooth(17, 12, d));
  }
  if (right) c = water(c, a, b, top, RUNS_OUT);
  c = dirt(c, top - b, a, b, 22, 0.42);
  c = dirt(c, b, a, b, 40, 0.5);
  return flake(c, b, a, b, 15, right ? 11 : 4);
}

function endIn(a, b, right) {
  const k = right ? 700 : 0;
  let c;
  if (b >= 444) {                     // bare wood in the attic
    c = mix(wood(a + k, b), DUST, 0.12);
    c = dirt(c, 600 - Math.abs(a - 145) * K - b, a, b, 24, 0.5);
    c = dirt(c, b - 450, a, b, 18, 0.5);
  } else if (b >= 242) c = room(right ? "rose" : "green", a + k, b - 242, 196, a - 12);
  else if (right && b > 229) c = mul(wood(a, b), b > 239 ? 0.8 : 1.02);    // where the floor was glued
  else c = room(right ? "green" : "ochre", a + k, b, 230, a - 12);
  if (right) c = water(c, a, b, 600 - Math.abs(a - 145) * K, RUNS_IN, 1.08);
  return c;
}

function backIn(a, b) {
  const right = a > 290, upper = b >= 242;
  let c;
  const dc = right ? Math.min(a - 295, 556 - a) : Math.min(a, 285 - a);
  if (right && b > 229 && b < 242) c = mul(wood(a, b), b > 239 ? 0.8 : 1.02);
  else if (upper) c = room(right ? "rose" : "green", a, b - 242, 196, dc);
  else c = room(right ? "green" : "ochre", a, b, right && a > 400 ? 222 : 230, dc);
  if (right) c = water(c, a, b, 440, [[538, 58, 110, 0.6], [543, 20, 430, 0.9], [512, 11, 290, 0.75], [478, 8, 150, 0.6]], 1.1);
  return c;
}

const toSlant = (p) => [(p[0] + 0.305) * 1000, (0.16 - p[1]) * 1000 * SL];
const BREAK_AB = BREAK.map(toSlant);
function distBreak(a, b) {
  let d = 1e9;
  for (let i = 0; i < BREAK_AB.length - 1; i++) {
    const [x0, y0] = BREAK_AB[i], [x1, y1] = BREAK_AB[i + 1];
    const t = clamp(((a - x0) * (x1 - x0) + (b - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2));
    d = Math.min(d, Math.hypot(a - x0 - t * (x1 - x0), b - y0 - t * (y1 - y0)));
  }
  return d;
}

function roofTop(a, b, front) {
  const k = front ? 0 : 613;
  let c = aged(SLATE, a + k, b, 0.16);
  c = mix(c, [116, 119, 120], smooth(20, 230, b) * 0.22 + (fbm((a + k) * 0.006, b * 0.009) - 0.5) * 0.4);
  const row = Math.floor(b / 39), t = b - row * 39;             // scored shingle courses
  c = mul(c, 1 + (t < 3 ? 0.04 * smooth(3, 1, t) : 0) - 0.11 * smooth(36.8, 39, t));
  const cell = Math.floor((a + k + hash(row, 9) * 80) / 47);
  const jx = (a + k + hash(row, 9) * 80) - cell * 47 - 8 - hash(cell, row) * 9;
  c = mul(c, (1 + (hash(cell + 31, row) - 0.5) * 0.06) * (1 - 0.09 * smooth(1.3, 0.4, Math.abs(jx))));
  c = flake(c, b, a, b + k, 16, front ? 2 : 17);               // eave
  c = flake(c, Math.min(a, 610 - a), a + k, b, 11, 6);         // verges
  c = flake(c, 230 - b, a, b + k + 50, 8, 23);                 // ridge
  if (front) {
    const d = distBreak(a, b) + (noise(a * 0.3, b * 0.3) - 0.5) * 3;
    c = mix(c, mul(wood(a, b), 0.9), smooth(3.5, 1, d));
  }
  return c;
}

/* ---------- atlas ---------- */
const REG = {
  baseTop: [620, 320, 0.9, (a, b) => {
    const x = a - 310, z = b - 160;                              // z grows toward the front
    const inside = Math.abs(x) < 279 && z > -134 && z < 146;
    if (inside) {
      let dc = Math.min(278 - Math.abs(x), z + 133);
      if (x > -12 && x < 30) dc = Math.min(dc, Math.abs(x - 12) - 5);
      const dust = 0.2 + 0.28 * smooth(150, -130, z) + 0.2 * smooth(40, 0, dc) - 0.08 * smooth(120, 145, z);
      return dirt(floorBoards(a, b, dust), dc, a, b, 14, 0.45);
    }
    let c = aged(mul(CREAM, 0.8), a, b);
    c = dirt(c, Math.max(Math.abs(x) - 290, -z - 145, z - 145), a, b, 9, 0.55);
    return flake(c, Math.min(310 - Math.abs(x), 160 - Math.abs(z)), a, b, 12, 8);
  }],
  baseEdge: [620, 20, 1, (a, b) => {
    let c = dirt(aged(mul(CREAM, 0.8), a, b + 40), b, a, b, 9, 0.6);
    c = flake(c, 20 - b, a, b, 9, 3);
    return flake(c, b, a, b + 60, 8, 14);
  }],
  under: [240, 120, 0.4, (a, b) => dirt(wood(a, b), Math.min(a, b, 240 - a, 120 - b), a, b, 20, 0.5)],
  endOutL: [290, 602, 1, (a, b) => endOut(a, b, false)],
  endOutR: [290, 602, 1, (a, b) => endOut(a, b, true)],
  endInL: [290, 602, 1, (a, b) => endIn(a, b, false)],
  endInR: [290, 602, 1, (a, b) => endIn(a, b, true)],
  backIn: [556, 440, 1, backIn],
  backOut: [580, 450, 0.55, (a, b) => {
    let c = aged(CREAM, a + 2000, b);
    c = dirt(c, Math.min(a, 580 - a), a, b, 16, 0.3);
    c = dirt(c, b, a, b, 40, 0.5);
    return flake(c, b, a, b, 15, 19);
  }],
  roofF: [610, 232, 0.95, (a, b) => roofTop(a, b, true)],
  roofB: [610, 232, 0.62, (a, b) => roofTop(a, b, false)],
  roofU: [610, 232, 0.55, (a, b) => {
    let c = mix(wood(a, b), DUST, 0.1);
    c = dirt(c, 214 - b, a, b, 30, 0.45);
    return water(c, a, b, 225, [[470, 30, 200, 0.6], [545, 18, 230, 0.55], [405, 9, 130, 0.4]]);
  }],
  floorW: [556, 292, 0.85, (a, b) => {
    const dc = Math.min(a, 556 - a, b - 12);
    const dust = 0.3 + 0.28 * smooth(270, 20, b) + 0.2 * smooth(40, 0, dc);
    let c = dirt(floorBoards(a + 133, b + 17, dust), dc, a, b, 14, 0.4);
    return water(c, a, b, 330, [[520, 34, 400, 0.45]]);
  }],
  cream: [600, 26, 0.9, (a, b) => dirt(aged(CREAM, a, b + 300), Math.min(a, 600 - a), a, b, 20, 0.35)],
  ceil: [200, 100, 0.45, (a, b) => dirt(aged(mul(CREAM, 0.93), a, b), Math.min(a, b, 200 - a, 100 - b), a, b, 22, 0.5)],
  raw: [320, 20, 1, (a, b) => mul(wood(a, b * 2), 0.84)],
  chim: [200, 72, 1.3, (a, b) => {
    const row = Math.floor(b / 13), t = b - row * 13, j = (a + (row & 1) * 14) % 28;
    let c = aged([131, 108, 98], a, b, 0.16);
    c = mul(c, 1 + (hash(row, Math.floor((a + (row & 1) * 14) / 28)) - 0.5) * 0.14);
    const m = Math.max(smooth(2.4, 1, t), smooth(2, 0.8, j));
    c = mix(c, [160, 150, 136], m * 0.7);
    return dirt(c, b, a, b, 16, 0.45);
  }],
  trim: [120, 20, 1.2, (a, b) => dirt(aged(mul(CREAM, 0.97), a, b), b, a, b, 5, 0.35)],
  pot: [80, 32, 1.4, (a, b) => {
    const c = aged([142, 108, 92], a, b, 0.2);
    if (a < 44) return dirt(c, b, a, b, 8, 0.5);
    return mix(mul(c, 1.08), [52, 45, 40], smooth(9.5, 7.5, Math.hypot(a - 62, b - 16)));
  }],
};

function buildAtlas() {
  const names = Object.keys(REG);
  const pack = (s) => {
    const rects = names.map((n) => { const [w, h, d] = REG[n]; return { n, sc: s * d, w: Math.ceil(w * s * d) + 2 * PAD, h: Math.ceil(h * s * d) + 2 * PAD }; })
      .sort((p, q) => q.h - p.h || q.w - p.w);
    const sky = new Array(SIZE).fill(0), out = {};
    for (const r of rects) {          // skyline packing
      let best = null;
      for (let x = 0; x + r.w <= SIZE; x++) {
        let y = 0;
        for (let i = x; i < x + r.w; i++) if (sky[i] > y) y = sky[i];
        if (y + r.h <= SIZE && (!best || y < best.y)) best = { x, y };
      }
      if (!best) return null;
      for (let i = best.x; i < best.x + r.w; i++) sky[i] = best.y + r.h;
      out[r.n] = { x: best.x, y: best.y, w: r.w, h: r.h, sc: r.sc };
    }
    return out;
  };
  let s = 1.2, rects = pack(s);
  while (!rects) rects = pack((s -= 0.01));

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(SIZE, SIZE), px = img.data;
  for (let i = 0; i < px.length; i += 4) { px[i] = 130; px[i + 1] = 122; px[i + 2] = 108; px[i + 3] = 255; }
  for (const n of names) {
    const r = rects[n], [wm, hm, , fn] = REG[n];
    for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) {
      const X = r.x + i, Y = r.y + j;
      const a = clamp((i - PAD + 0.5) / r.sc, 0, wm), b = clamp(hm - (j - PAD + 0.5) / r.sc, 0, hm);
      const c = fn(a, b);
      const g = 1 + (noise(X * 0.62, Y * 0.62) - 0.5) * 0.11 + (hash(X, Y) - 0.5) * 0.045;   // fine grain
      const o = (Y * SIZE + X) * 4;
      px[o] = c[0] * g; px[o + 1] = c[1] * g; px[o + 2] = c[2] * g;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, rects };
}

/* ---------- geometry ---------- */
const V = (x, y, z) => new THREE.Vector3(x, y, z);

class Part {
  constructor(rects) { this.rects = rects; this.p = []; this.n = []; this.uv = []; }
  vert(reg, p, n, ab) {
    const r = this.rects[reg], hm = REG[reg][1];
    this.p.push(p.x, p.y, p.z);
    this.n.push(n.x, n.y, n.z);
    this.uv.push((r.x + PAD + ab[0] * r.sc) / SIZE, 1 - (r.y + PAD + (hm - ab[1]) * r.sc) / SIZE);
  }
  tri(reg, pts, nrm, abs) {
    const face = V(0, 0, 0).subVectors(pts[1], pts[0]).cross(V(0, 0, 0).subVectors(pts[2], pts[0]));
    const mean = nrm[0].clone().add(nrm[1]).add(nrm[2]);
    const order = face.dot(mean) >= 0 ? [0, 1, 2] : [0, 2, 1];
    for (const i of order) this.vert(reg, pts[i], nrm[i], abs[i]);
  }
  // flat polygon facing n, with optional holes; map(p) gives mm in the region
  poly(reg, pts, n, map, holes = []) {
    n = n.clone().normalize();
    const u = Math.abs(n.y) < 0.9 ? V(0, 1, 0).cross(n).normalize() : V(1, 0, 0);
    const v = n.clone().cross(u);
    const flat = (l) => l.map((p) => new THREE.Vector2(p.dot(u), p.dot(v)));
    const all = [...pts, ...holes.flat()];
    for (const t of THREE.ShapeUtils.triangulateShape(flat(pts), holes.map(flat))) {
      const q = t.map((i) => all[i]);
      this.tri(reg, q, [n, n, n], q.map(map));
    }
  }
  quad(reg, a, b, c, d, n, map) { this.poly(reg, [a, b, c, d], n, map); }
  mesh(name, mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

const zy = (p) => [p.z * 1000 + 145, p.y * 1000 - 20];
const xy = (p) => [(p.x + 0.278) * 1000, p.y * 1000 - 20];
const xz = (p) => [(p.x + 0.278) * 1000, (p.z + 0.145) * 1000];
const creamX = (p) => [(p.x + 0.3) * 1000, ((p.y * 1000) % 13) + 6];
const creamY = (p) => [p.y * 1000 + 40, 6 + (Math.abs(p.x) > 0.1 ? Math.abs(p.x) - 0.278 : p.x - 0.007) * 1000];
const rect = (x, y0, y1, z0, z1) => [V(x, y0, z0), V(x, y0, z1), V(x, y1, z1), V(x, y1, z0)];
const hrect = (y, x0, x1, z0, z1) => [V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1)];
const zrect = (z, x0, x1, y0, y1) => [V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)];

// box faces by letter: X x (+x -x), Y y, Z z
function box(part, reg, x0, x1, y0, y1, z0, z1, faces, ab) {
  const w = REG[reg][0], h = REG[reg][1];
  const fit = (s, t) => (p) => ab ? ab(p) : [2 + ((p[s] * 1000 + 500) % (w - 4)), clamp(2 + ((p[t] * 1000) % (h - 4)), 0, h)];
  const F = {
    X: [rect(x1, y0, y1, z0, z1), V(1, 0, 0), "z", "y"], x: [rect(x0, y0, y1, z0, z1), V(-1, 0, 0), "z", "y"],
    Y: [hrect(y1, x0, x1, z0, z1), V(0, 1, 0), "x", "z"], y: [hrect(y0, x0, x1, z0, z1), V(0, -1, 0), "x", "z"],
    Z: [zrect(z1, x0, x1, y0, y1), V(0, 0, 1), "x", "y"], z: [zrect(z0, x0, x1, y0, y1), V(0, 0, -1), "x", "y"],
  };
  for (const f of faces) {
    const [pts, n, s, t] = F[f];
    // lay each small face inside its strip without wrapping
    const s0 = Math.min(...pts.map((p) => p[s])), t0 = Math.min(...pts.map((p) => p[t]));
    const s1 = Math.max(...pts.map((p) => p[s])), t1 = Math.max(...pts.map((p) => p[t]));
    const long = s1 - s0 >= t1 - t0;
    const map = ab || ((p) => {
      const l = long ? (p[s] - s0) * 1000 : (p[t] - t0) * 1000;
      const q = long ? (p[t] - t0) * 1000 : (p[s] - s0) * 1000;
      return [clamp(3 + l, 0, w), clamp(3 + q, 0, h)];
    });
    part.poly(reg, pts, n, map);
  }
}

function buildHouse(P) {
  // base board
  const bt = (p) => [(p.x + 0.31) * 1000, (p.z + 0.16) * 1000];
  P.poly("baseTop", hrect(0.02, -0.31, 0.31, -0.16, 0.16), V(0, 1, 0), bt);
  P.poly("under", hrect(0, -0.31, 0.31, -0.16, 0.16), V(0, -1, 0), (p) => [(p.x + 0.31) * 385, (p.z + 0.16) * 375]);
  for (const s of [-1, 1]) {
    P.poly("baseEdge", zrect(0.16 * s, -0.31, 0.31, 0, 0.02), V(0, 0, s), (p) => [(p.x * s + 0.31) * 1000, p.y * 1000]);
    P.poly("baseEdge", rect(0.31 * s, 0, 0.02, -0.16, 0.16), V(s, 0, 0), (p) => [(p.z + 0.16) * 1000 + (s > 0 ? 300 : 0), p.y * 1000]);
  }

  // end walls
  for (const s of [-1, 1]) {
    const R = s > 0, xo = 0.29 * s, xi = 0.278 * s;
    const holes = (x) => WINS.map((w) => rect(x, w.y0, w.y1, w.z0, w.z1));
    P.poly(R ? "endOutR" : "endOutL",
      [V(xo, 0.02, -0.145), V(xo, 0.02, 0.145), V(xo, 0.47, 0.145), V(xo, 0.62, 0), V(xo, 0.47, -0.145)],
      V(s, 0, 0), zy, holes(xo));
    const reg = R ? "endInR" : "endInL", inN = V(-s, 0, 0);
    P.poly(reg, rect(xi, 0.02, R ? 0.262 : 0.25, -0.133, 0.145), inN, zy, [holes(xi)[0]]);
    P.poly(reg, rect(xi, 0.262, 0.458, -0.133, 0.145), inN, zy, [holes(xi)[1]]);
    P.poly(reg, [V(xi, 0.47, -0.145), V(xi, 0.47, 0.145), V(xi, 0.62, 0)], inN, zy);
    const x0 = Math.min(xo, xi), x1 = Math.max(xo, xi);
    box(P, "cream", x0, x1, 0.02, 0.47, -0.145, 0.145, "Z", creamY);
    P.poly("backOut", zrect(-0.145, x0, x1, 0.02, 0.47), V(0, 0, -1), (p) => [(0.29 - p.x) * 1000, p.y * 1000 - 20]);

    for (const w of WINS) {
      // reveals
      const wm = (p) => [(p.y + p.z) * 400, (p.x * s - 0.276) * 1000 + 3];
      P.poly("raw", hrect(w.y0, x0, x1, w.z0, w.z1), V(0, 1, 0), (p) => [(p.z + 0.04) * 1000, (p.x - x0) * 1000 + 3]);
      P.poly("trim", hrect(w.y1, x0, x1, w.z0, w.z1), V(0, -1, 0), (p) => [(p.z + 0.04) * 1000, (p.x - x0) * 1000 + 3]);
      for (const [z, n] of [[w.z0, 1], [w.z1, -1]]) P.poly("trim", zrect(z, x0, x1, w.y0, w.y1), V(0, 0, n), wm);
      // glazing cross
      const xm = 0.284 * s, zm = (w.z0 + w.z1) / 2, ym = (w.y0 + w.y1) / 2;
      box(P, "trim", xm - 0.003, xm + 0.003, w.y0, w.y1, zm - 0.0035, zm + 0.0035, "XxZz");
      box(P, "trim", xm - 0.0022, xm + 0.0022, ym - 0.003, ym + 0.003, w.z0, zm - 0.0035, "XxYy");
      box(P, "trim", xm - 0.0022, xm + 0.0022, ym - 0.003, ym + 0.003, zm + 0.0035, w.z1, "XxYy");
      // sill
      const sx0 = R ? xo : xo - 0.012, sx1 = R ? xo + 0.012 : xo;
      box(P, "trim", sx0, sx1, w.y0 - 0.01, w.y0, w.z0 - 0.012, w.z1 + 0.012, (R ? "X" : "x") + "YyZz");
    }
  }
  // right gable's front slope, bare where the roof is gone
  P.quad("raw", V(0.278, yIn(0.02), 0.02), V(0.29, yIn(0.02), 0.02), V(0.29, 0.47, 0.145), V(0.278, 0.47, 0.145),
    V(0, 1, K), (p) => [p.z * 1600, (p.x - 0.278) * 1000 + 3]);

  // back wall
  P.poly("backOut", zrect(-0.145, -0.278, 0.278, 0.02, 0.458), V(0, 0, -1), (p) => [(0.29 - p.x) * 1000, p.y * 1000 - 20]);
  for (const [x0, x1, top] of [[-0.278, 0.007, 0.25], [0.017, 0.278, 0.262]]) {
    P.poly("backIn", zrect(-0.133, x0, x1, 0.02, top), V(0, 0, 1), xy);
    P.poly("backIn", zrect(-0.133, x0, x1, 0.262, 0.458), V(0, 0, 1), xy);
  }

  // middle wall with a doorway on each floor
  for (const [y0, y1, dh] of [[0.02, 0.262, 0.165], [0.262, 0.458, 0.148]]) {
    const d0 = -0.012, d1 = 0.072, top = y0 + dh;
    for (const [x, n, a0, aw] of [[0.007, -1, 0, 285], [0.017, 1, 295, 261]]) {
      P.poly("backIn",
        [V(x, y0, -0.133), V(x, y0, d0), V(x, top, d0), V(x, top, d1), V(x, y0, d1), V(x, y0, 0.145), V(x, y1, 0.145), V(x, y1, -0.133)],
        V(n, 0, 0), (p) => [a0 + ((p.z + 0.133) / 0.278) * aw, p.y * 1000 - 20]);
    }
    box(P, "cream", 0.007, 0.017, y0, y1, d1, 0.145, "Z", creamY);
    const jm = (p) => [(p.y + p.z) * 700 % 110 + 3, (p.x - 0.007) * 1000 + 4];
    P.poly("trim", zrect(d0, 0.007, 0.017, y0, top), V(0, 0, 1), jm);
    P.poly("trim", zrect(d1, 0.007, 0.017, y0, top), V(0, 0, -1), jm);
    P.poly("trim", hrect(top, 0.007, 0.017, d0, d1), V(0, -1, 0), jm);
  }

  // upper floor, left room, with the stairwell cut out of it
  const xFoot = -0.262, xTop = -0.078, xHole = -0.242, zW = -0.056;
  const L = (y) => [V(-0.278, y, -0.133), V(xHole, y, -0.133), V(xHole, y, zW), V(xTop, y, zW), V(xTop, y, -0.133),
    V(0.007, y, -0.133), V(0.007, y, 0.145), V(-0.278, y, 0.145)];
  P.poly("floorW", L(0.262), V(0, 1, 0), xz);
  P.poly("ceil", L(0.25), V(0, -1, 0), (p) => [(p.x + 0.278) * 690, (p.z + 0.133) * 355]);
  box(P, "cream", -0.278, 0.007, 0.25, 0.262, -0.133, 0.145, "Z", creamX);
  P.poly("raw", rect(xHole, 0.25, 0.262, -0.133, zW), V(1, 0, 0), (p) => [(p.z + 0.14) * 1000, (p.y - 0.25) * 1000 + 3]);
  P.poly("raw", zrect(zW, xHole, xTop, 0.25, 0.262), V(0, 0, -1), (p) => [(p.x + 0.25) * 1000, (p.y - 0.25) * 1000 + 3]);

  // narrow stair against the back wall
  const N = 10, run = (xTop - xFoot) / N, rise = (0.262 - 0.02) / N, zF = -0.06;
  const side = [V(xFoot, 0.02, zF)];
  for (let i = 0; i < N; i++) {
    const x = xFoot + i * run, y = 0.02 + (i + 1) * rise;
    side.push(V(x, y, zF), V(x + run, y, zF));
    P.poly("floorW", [V(x, y, -0.133), V(x + run, y, -0.133), V(x + run, y, zF), V(x, y, zF)],
      V(0, 1, 0), (p) => [(p.x + 0.278) * 1000, 200 + (p.z + 0.133) * 700]);
    P.poly("trim", rect(x, y - rise, y, -0.133, zF), V(-1, 0, 0), (p) => [(p.z + 0.133) * 1000 + 20, clamp((p.y - y + rise) * 700, 0, 20)]);
  }
  const uT = V(xTop, 0.262 - 0.038, zF), uF = V(xFoot + 0.036, 0.02, zF);
  side.push(uT, uF);
  P.poly("cream", side, V(0, 0, 1), (p) => [(p.x + 0.3) * 1000, clamp(((p.y - 0.02) - (p.x - xFoot) * 1.18) * 420 + 16, 0, 26)]);
  const back = (p) => V(p.x, p.y, -0.133);
  P.quad("raw", uF, uT, back(uT), back(uF), V(uT.y - uF.y, uF.x - uT.x, 0), (p) => [(p.x + 0.27) * 1000, (p.z + 0.14) * 280]);
  P.quad("raw", uT, V(xTop, 0.25, zF), V(xTop, 0.25, -0.133), back(uT), V(1, 0, 0), (p) => [(p.z + 0.14) * 1000, (p.y - 0.22) * 500]);

  // attic floor
  P.poly("floorW", hrect(0.47, -0.278, 0.278, -0.145, 0.145), V(0, 1, 0), xz);
  P.poly("ceil", hrect(0.458, -0.278, 0.278, -0.133, 0.145), V(0, -1, 0), (p) => [(p.x + 0.278) * 355, (p.z + 0.133) * 355]);
  box(P, "cream", -0.278, 0.278, 0.458, 0.47, -0.145, 0.145, "Zz", creamX);
}

// the right-hand upper floor: held at the middle wall, sagging loose at the far end
function buildLoose(P) {
  const xs = [0.017, 0.098, 0.186, 0.271];
  const drop = (x) => 0.052 * Math.pow((x - 0.017) / 0.254, 1.7);
  for (let i = 0; i < 3; i++) {
    const [a, b] = [xs[i], xs[i + 1]];
    const at = (x, z, t) => V(x, (t ? 0.262 : 0.25) - drop(x), z);
    const n = V(drop(b) - drop(a), b - a, 0);
    const z0 = -0.133, z1 = 0.145;
    P.quad("floorW", at(a, z0, 1), at(b, z0, 1), at(b, z1, 1), at(a, z1, 1), n, xz);
    P.quad("ceil", at(a, z0, 0), at(b, z0, 0), at(b, z1, 0), at(a, z1, 0), n.clone().negate(), (p) => [(p.x - 0.017) * 700, (p.z + 0.133) * 355]);
    P.quad("cream", at(a, z1, 0), at(b, z1, 0), at(b, z1, 1), at(a, z1, 1), V(0, 0, 1), (p) => [(p.x + 0.3) * 1000, clamp((p.y - 0.25 + drop(p.x)) * 1000 + 6, 0, 26)]);
  }
  const x = xs[3], y = 0.25 - drop(x);
  P.quad("raw", V(x, y, -0.133), V(x, y, 0.145), V(x, y + 0.012, 0.145), V(x, y + 0.012, -0.133), V(1, 0, 0), (p) => [(p.z + 0.14) * 1000, (p.y - y) * 1000 + 3]);
}

function roofSide(P, sign, outline, regTop) {
  const top = (q) => V(q[0], yOut(q[1]), q[1] * sign), bot = (q) => V(q[0], yIn(q[1]), q[1] * sign);
  const n = V(0, 1, K * sign);
  const slant = (p) => toSlant([sign > 0 ? p.x : -p.x, p.z * sign]);
  P.poly(regTop, outline.map(top), n, slant);
  P.poly("roofU", outline.map(bot), n.clone().negate(), (p) => toSlant([p.x, p.z * sign]));
  let area = 0;
  outline.forEach((q, i) => { const r = outline[(i + 1) % outline.length]; area += q[0] * r[1] - r[0] * q[1]; });
  let run = 0;
  outline.forEach((q, i) => {
    const r = outline[(i + 1) % outline.length];
    const len = Math.hypot(r[0] - q[0], r[1] - q[1]) * 1000, a0 = run % 200;
    run += len;
    if (q[1] === 0 && r[1] === 0) return;           // the ridge meets the other side
    const o = Math.sign(area);
    const out = V((r[1] - q[1]) * o, 0, -(r[0] - q[0]) * o * sign);
    const eave = q[1] === 0.16 && r[1] === 0.16, verge = q[0] === r[0] && Math.abs(q[0]) === 0.305;
    const reg = eave || verge ? "cream" : "raw";
    const pts = [bot(q), bot(r), top(r), top(q)];
    if (reg === "raw") P.poly("raw", pts, out, (p) => {
      const along = Math.hypot(p.x - q[0], p.z * sign - q[1]) * 1000;
      return [a0 + along, p.y > (yIn(p.z * sign) + 0.008) ? 16 : 3];
    });
    else {                                           // painted eave and verge, bare in places
      const along = eave ? (p) => (p.x + 0.31) * 1000 : (p) => p.z * sign * 1600 + 20;
      P.poly("roofF", pts, out, (p) => [clamp(along(p), 0, 600), p.y > yIn(p.z * sign) + 0.008 ? 17 : 1]);
    }
  });
}

function buildRoof(P) {
  roofSide(P, 1, [[-0.305, 0], [0.305, 0], ...BREAK, [-0.305, 0.16]], "roofF");
  roofSide(P, -1, [[-0.305, 0], [0.305, 0], [0.305, 0.16], [-0.305, 0.16]], "roofB");
}

function buildChimney(P) {
  const x0 = -0.212, x1 = -0.142, d = 0.024, top = 0.664;
  const map = (p) => [(p.x - x0) * 1000 + 4, (p.y - 0.605) * 1000];
  const side = (p) => [(p.z + d) * 1000 + 90, (p.y - 0.605) * 1000];
  for (const s of [-1, 1]) P.quad("chim", V(x0, yOut(d), d * s), V(x1, yOut(d), d * s), V(x1, top, d * s), V(x0, top, d * s), V(0, 0, s), map);
  for (const [x, s] of [[x0, -1], [x1, 1]]) {
    P.poly("chim", [V(x, yOut(d), d), V(x, yOut(0), 0), V(x, yOut(d), -d), V(x, top, -d), V(x, top, d)], V(s, 0, 0), side);
  }
  // cap
  const c0 = x0 - 0.007, c1 = x1 + 0.007, cd = d + 0.007, y1 = 0.677;
  box(P, "trim", c0, c1, top, y1, -cd, cd, "XxZzY");
  const um = (p) => [(p.x - c0) * 1000 + 3, clamp((p.z + cd) * 300, 0, 20)];
  P.poly("trim", hrect(top, c0, c1, -cd, cd), V(0, -1, 0), um, [hrect(top, x0, x1, -d, d)]);
  // two round pots
  for (const x of [-0.195, -0.159]) {
    const N = 10, rb = 0.0125, rt = 0.0105, y2 = 0.7;
    const ring = (i, r, y) => { const t = (i / N) * Math.PI * 2; return V(x + Math.cos(t) * r, y, Math.sin(t) * r); };
    const nr = (i) => { const t = (i / N) * Math.PI * 2; return V(Math.cos(t), (rb - rt) / (y2 - y1), Math.sin(t)).normalize(); };
    for (let i = 0; i < N; i++) {
      const u0 = 2 + (i / N) * 40, u1 = 2 + ((i + 1) / N) * 40;
      const a = ring(i, rb, y1), b = ring(i + 1, rb, y1), c = ring(i + 1, rt, y2), e = ring(i, rt, y2);
      P.tri("pot", [a, b, c], [nr(i), nr(i + 1), nr(i + 1)], [[u0, 3], [u1, 3], [u1, 27]]);
      P.tri("pot", [a, c, e], [nr(i), nr(i + 1), nr(i)], [[u0, 3], [u1, 27], [u0, 27]]);
    }
    P.poly("pot", Array.from({ length: N }, (_, i) => ring(i, rt, y2)), V(0, 1, 0),
      (p) => [62 + (p.x - x) * 1200, 16 + (p.z) * 1200]);
  }
}

export default function make() {
  const { tex, rects } = buildAtlas();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, metalness: 0 });
  const group = new THREE.Group();
  group.name = "dollhouse";
  for (const [name, build] of [["house", buildHouse], ["floor_loose", buildLoose], ["roof", buildRoof], ["chimney", buildChimney]]) {
    const part = new Part(rects);
    build(part);
    group.add(part.mesh(name, mat));
  }
  return group;
}
