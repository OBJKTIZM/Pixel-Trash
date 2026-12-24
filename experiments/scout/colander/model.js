import * as THREE from "three";

// Footed enamel colander, one handle torn off. Lengths in millimetres until the mesh is built.

const N = 16;
const STEP = (Math.PI * 2) / N;
const DEG = Math.PI / 180;

// profile of the bowl: [radius, height]
const A = [62, 18], B = [106, 45], C = [128, 80], D = [134, 121];
const E = [138.2, 126.4], F = [135.2, 130.6], G = [130.4, 127.6];
const FOOT = [70, 0];
const WALL = [A, B, C, D];
const WALL_S = [0];
for (let i = 1; i < WALL.length; i++) WALL_S.push(WALL_S[i - 1] + Math.hypot(WALL[i][0] - WALL[i - 1][0], WALL[i][1] - WALL[i - 1][1]));
const SMAX = WALL_S[3];

const HANDLE_TH = 20 * DEG;          // welds, either side of the handle's middle
const HANDLE_Y = 107;

const TEX = 1024;
// texture areas: [x, y, w, h]
const AREA = {
  wall0: [0, 2, 1024, 300], wall1: [0, 306, 1024, 300],
  inner: [0, 610, 1024, 100], rim: [0, 714, 1024, 44], foot: [0, 762, 1024, 44],
  botOut: [4, 812, 208, 208], botIn: [220, 812, 208, 208], wire: [436, 812, 584, 48],
};

/* ---------- small maths ---------- */
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((a) => a / l); };
const sub = (a, b) => a.map((v, i) => v - b[i]);
const add = (a, b) => a.map((v, i) => v + b[i]);
const mul = (a, k) => a.map((v) => v * k);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, k) => { c[0] += (d[0] - c[0]) * k; c[1] += (d[1] - c[1]) * k; c[2] += (d[2] - c[2]) * k; };

function hash(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), fx), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), fx), fy),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), fx), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), fx), fy),
    fz) * 2 - 1;
}
const fbm = (p, mm, seed = 0) => {
  const k = 1 / mm;
  return noise(p[0] * k + seed, p[1] * k, p[2] * k) * 0.6 +
    noise(p[0] * k * 2.3, p[1] * k * 2.3 + seed, p[2] * k * 2.3) * 0.28 +
    noise(p[0] * k * 5.1, p[1] * k * 5.1, p[2] * k * 5.1 + seed) * 0.12;
};

/* ---------- the bowl surface ---------- */
function atS(s) { // [r, y] at arc length s up the wall
  let i = 0;
  while (i < 2 && s > WALL_S[i + 1]) i++;
  const t = (s - WALL_S[i]) / (WALL_S[i + 1] - WALL_S[i]);
  return [WALL[i][0] + (WALL[i + 1][0] - WALL[i][0]) * t, WALL[i][1] + (WALL[i + 1][1] - WALL[i][1]) * t];
}
function sOfY(y) {
  let i = 0;
  while (i < 2 && y > WALL[i + 1][1]) i++;
  return WALL_S[i] + (WALL_S[i + 1] - WALL_S[i]) * (y - WALL[i][1]) / (WALL[i + 1][1] - WALL[i][1]);
}
const facet = (th) => { const m = (Math.floor(th / STEP) + 0.5) * STEP; return Math.cos(STEP / 2) / Math.cos(th - m); };
function wallPoint(th, s) {
  const [r, y] = atS(s), rr = r * facet(th);
  return [rr * Math.cos(th), y, rr * Math.sin(th)];
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

/* ---------- holes ---------- */
const STAR_TH = [90, 33, 147, 213, 270, 327].map((d) => d * DEG);
const STAR_S = 92;
const holes = [];       // wall holes {p, r, th, s, star}
const floorHoles = [];  // bottom holes
STAR_TH.forEach((th0, star) => {
  const put = (dx, dy, r) => {
    const s = STAR_S + dy, th = th0 + dx / atS(s)[0];
    holes.push({ p: wallPoint(th, s), r, th, s, star });
  };
  put(0, 0, 4.6);
  for (let k = 0; k < 5; k++) {
    const a = Math.PI / 2 + k * Math.PI * 2 / 5;
    [[11.5, 4.3], [21, 3.5], [29.5, 2.6]].forEach(([d, r]) => put(Math.cos(a) * d, Math.sin(a) * d, r));
  }
});
{
  floorHoles.push({ p: [0, 18, 0], r: 4.8 });
  for (let k = 0; k < 5; k++) {
    const a = Math.PI / 2 + k * Math.PI * 2 / 5;
    [[13, 4.6], [25, 3.9], [36, 3.2], [46, 2.6]].forEach(([d, r]) => floorHoles.push({ p: [Math.cos(a) * d, 18, Math.sin(a) * d], r }));
  }
}

/* ---------- wear ---------- */
// chips: centre, radius, vertical squash
const chips = [];
const chip = (p, r, sq = 1, seed = chips.length * 7.3) => chips.push({ p, r, sq, seed });
const rimAt = (d, t = 0.6) => { // a point on the rim bead, t: 0 at D, 1 at E, 2 at F, 3 at G
  const pts = [D, E, F, G], i = Math.min(2, Math.floor(t)), k = t - i;
  const r = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k;
  const th = d * DEG, rr = r * facet((th + Math.PI * 2) % (Math.PI * 2));
  return [rr * Math.cos(th), y, rr * Math.sin(th)];
};
// rim: gathered at the tear and at one front-left knock, a few small ones elsewhere
chip(rimAt(18, 1.3), 13, 1.2);
chip(rimAt(26, 1.6), 6, 1.2);
chip(rimAt(8, 1.0), 5, 1.3);
chip(rimAt(113, 1.2), 10.5, 1.5);
chip(rimAt(121, 1.7), 6.5, 1.4);
chip(rimAt(103, 1.0), 3.5, 1.4);
chip(rimAt(62, 1.8), 4, 1.5);
chip(rimAt(232, 1.3), 8, 1.4);
chip(rimAt(312, 1.5), 4.5, 1.4);
chip(rimAt(176, 1.1), 5, 1.4);
// wall: two real knocks
chip(wallPoint(58 * DEG, sOfY(89)), 9.5, 1.25);
chip(wallPoint(63.5 * DEG, sOfY(83)), 4.5, 1.0);
chip(wallPoint(118 * DEG, sOfY(36)), 7.5, 1.3);
chip(wallPoint(246 * DEG, sOfY(52)), 6, 1.2);
// welds where the torn handle sat
const welds = [1, -1].map((k) => wallPoint((k * HANDLE_TH + Math.PI * 2) % (Math.PI * 2), sOfY(HANDLE_Y)));
welds.forEach((p, i) => chip(p, 9.5, 1.15, 40 + i * 11));
const nuggets = welds.map((p) => [p[0], p[1] + 1, p[2]]);
// welds of the handle that is still on
const held = [1, -1].map((k) => wallPoint(Math.PI + k * HANDLE_TH, sOfY(HANDLE_Y)));
held.forEach((p, i) => chip(p, 5.6, 1.0, 70 + i * 5));
// foot edge
const footAt = (d) => { const th = d * DEG, rr = FOOT[0] * facet((th + Math.PI * 2) % (Math.PI * 2)); return [rr * Math.cos(th), 0.5, rr * Math.sin(th)]; };
[[72, 8], [83, 11], [96, 6], [20, 7], [150, 9], [215, 6], [285, 10], [331, 5]].forEach(([d, r]) => chip(footAt(d), r, 1.3));

// weeps: down the outside from the lowest holes of some stars
const weeps = [];
function weepFrom(star, which, len, w, k) {
  const low = holes.filter((h) => h.star === star).sort((a, b) => a.s - b.s);
  const h = low[which];
  weeps.push({ th: h.th, s: h.s - h.r * 0.4, len, w, k, seed: weeps.length * 3.1 });
}
weepFrom(0, 0, 44, 5.4, 1.0);
weepFrom(0, 1, 35, 4.6, 0.95);
weepFrom(0, 2, 17, 3.4, 0.7);
weepFrom(1, 0, 38, 5.0, 1.0);
weepFrom(1, 1, 20, 3.4, 0.7);
weepFrom(2, 1, 41, 4.6, 0.9);
weepFrom(3, 0, 27, 4.2, 0.8);
weepFrom(4, 0, 40, 5.2, 0.95);
weepFrom(4, 1, 18, 3.4, 0.7);
weepFrom(5, 1, 25, 3.8, 0.75);
// short runs under the big chips and welds
const runFrom = (p, drop, len, w, k) => weeps.push({ th: Math.atan2(p[2], p[0]), s: sOfY(p[1]) - drop, len, w, k, seed: weeps.length * 3.1 });
runFrom(welds[0], 6, 28, 4.2, 0.8);
runFrom(welds[1], 6, 18, 3.6, 0.6);
runFrom(chips[10].p, 8, 24, 3.6, 0.65);

/* ---------- paint ---------- */
const CREAM = [213, 201, 164], GREEN = [88, 109, 86];
const STEEL = [58, 50, 45], RUST = [104, 66, 42], RUSTL = [134, 92, 56], STAIN = [164, 126, 78];
const LIME = [222, 220, 208], TIDE = [156, 141, 110];

function base(c, p) {
  const col = c.slice();
  const slow = fbm(p, 55, 3) * 0.055 + fbm(p, 17, 9) * 0.02;
  const grain = noise(p[0] / 1.1, p[1] / 1.1, p[2] / 1.1) * 0.032;
  const k = 1 + slow + grain;
  col[0] *= k; col[1] *= k; col[2] *= k * (1 + fbm(p, 70, 21) * 0.035);
  return col;
}

function applyChips(col, p) {
  for (const c of chips) {
    const dx = p[0] - c.p[0], dy = (p[1] - c.p[1]) * c.sq, dz = p[2] - c.p[2];
    let d = Math.hypot(dx, dy, dz);
    if (d > c.r * 2.4) continue;
    d += fbm(p, c.r * 0.6, c.seed) * c.r * 0.75 + noise(p[0] / 2.2, p[1] / 2.2, p[2] / 2.2) * 1.3;
    // faint brown bloom in the enamel round the chip
    mix(col, STAIN, (1 - smooth(c.r * 0.8, c.r * 1.75, d)) * 0.55);
    const inside = 1 - smooth(c.r * 0.86, c.r * 1.04, d);
    if (inside > 0) {
      const m = smooth(-0.35, 0.45, fbm(p, 6, c.seed + 2));
      const metal = STEEL.slice();
      mix(metal, RUST, m);
      mix(metal, RUSTL, smooth(c.r * 0.35, c.r * 0.95, d) * 0.75);
      const g = 1 + noise(p[0] / 1.2, p[1] / 1.2, p[2] / 1.2) * 0.12;
      mix(col, mul(metal, g), inside);
    }
  }
}

function applyWeeps(col, p, strength = 1) {
  const th = Math.atan2(p[2], p[0]);
  const s = sOfY(p[1]);
  const r = atS(s)[0];
  for (const w of weeps) {
    const down = w.s - s;
    if (down < -4 || down > w.len * 1.15) continue;
    let side = wrap(th - w.th) * r;
    if (Math.abs(side) > w.w * 3) continue;
    side += fbm(p, 11, w.seed) * 1.8;
    const t = clamp(down / w.len);
    const width = w.w * (1.2 - 0.55 * t) * (1 + fbm(p, 6, w.seed + 5) * 0.55);
    const across = 1 - smooth(width * 0.25, width * 1.25, Math.abs(side));
    const along = smooth(-3.5, 1.5, down) * (1 - smooth(0.55, 1.1, down / w.len + fbm(p, 8, w.seed + 1) * 0.2));
    const k = across * along * w.k;
    if (k <= 0) continue;
    const c = STAIN.slice();
    mix(c, [112, 68, 40], clamp((1.3 - t * 1.0) * across));
    mix(col, c, clamp(k * strength * (1.05 + noise(p[0] / 1.8, p[1] / 3.5, p[2] / 1.8) * 0.3)));
  }
}

// punched holes: cut out, with a thin dulled edge and rust round the lowest ones
function applyHoles(col, p, list, rusty) {
  let alpha = 255;
  for (const h of list) {
    const d = Math.hypot(p[0] - h.p[0], p[1] - h.p[1], p[2] - h.p[2]);
    if (d > h.r + 7) continue;
    mix(col, [96, 84, 62], (1 - smooth(h.r + 0.6, h.r + 2.3, d)) * 0.88);
    if (rusty && h.s < 66) {
      const low = 1 - smooth(52, 66, h.s);
      const e = d + fbm(p, 4, 13) * 2.4;
      mix(col, RUSTL, (1 - smooth(h.r + 0.8, h.r + 4.2, e)) * low * 0.9);
      mix(col, RUST, (1 - smooth(h.r + 0.3, h.r + 2.2, e)) * low);
    }
    if (d < h.r) alpha = 0;
  }
  return alpha;
}

// hairline running down from the tear
const crackPts = [[19, 122], [18.4, 116], [19.2, 111], [18.2, 104], [18.6, 99]];
function applyCrack(col, p) {
  const th = Math.atan2(p[2], p[0]), r = Math.hypot(p[0], p[2]);
  if (p[1] < 97 || p[1] > 124 || Math.abs(th - 19 * DEG) > 5 * DEG) return;
  for (let i = 1; i < crackPts.length; i++) {
    const [a0, y0] = crackPts[i - 1], [a1, y1] = crackPts[i];
    if (p[1] > y0 + 2 || p[1] < y1) continue;
    const t = clamp((y0 - p[1]) / (y0 - y1));
    const side = Math.abs(th - (a0 + (a1 - a0) * t) * DEG) * r;
    const thick = 1.3 * smooth(98, 122, p[1]) + 0.15;
    mix(col, STEEL, (1 - smooth(thick * 0.5, thick + 0.5, side)) * smooth(98, 108, p[1]));
    mix(col, STAIN, (1 - smooth(1, 5, side)) * 0.35 * smooth(99, 120, p[1]));
  }
}

function scale(col, p, amount) { // limescale
  const k = clamp(amount);
  if (k <= 0) return;
  const c = LIME.slice();
  const m = fbm(p, 9, 31);
  mix(c, [190, 182, 158], smooth(-0.15, 0.45, m));
  const g = 1 + noise(p[0] / 1.3, p[1] / 1.3, p[2] / 1.3) * 0.05;
  mix(col, mul(c, g), k);
}

function paint(kind, p) {
  if (kind === "wall") {
    const col = base(CREAM, p);
    applyWeeps(col, p);
    applyChips(col, p);
    for (const w of nuggets) { // the broken spot welds, dull bare steel
      // a short flat scar where the wire lay: a ridge of bare steel, lit from above
      const l = Math.hypot(w[0], w[2]);
      const along = ((p[2] - w[2]) * w[0] - (p[0] - w[0]) * w[2]) / l;
      const rough = noise(p[0] / 1.5, p[1] / 1.5, p[2] / 1.5);
      const up = p[1] - w[1] + rough * 0.6;
      if (Math.hypot(p[0] - w[0], p[1] - w[1], p[2] - w[2]) > 14) continue;
      const d = Math.hypot(Math.max(Math.abs(along) - 5.5, 0), up) + rough * 0.5;
      mix(col, [42, 31, 24], 1 - smooth(2.4, 4.2, d));
      mix(col, [146, 128, 108], (1 - smooth(0.6, 2.6, d)) * smooth(-0.6, 1.2, up) * 0.9);
    }
    applyCrack(col, p);
    const a = applyHoles(col, p, holes, true);
    return [col, a];
  }
  if (kind === "inner") { // lowest band, inside
    const col = base(CREAM, p);
    const s = sOfY(p[1]);
    const edge = 25 + fbm(p, 34, 5) * 13 + fbm(p, 8, 6) * 4;
    applyWeeps(col, p, 0.85); // the same runs, seen from inside, ending under the scale
    mix(col, STAIN, (1 - smooth(0, 8, s - edge)) * 0.28);
    scale(col, p, (1 - smooth(edge - 9, edge + 1, s)) * (0.8 + fbm(p, 12, 8) * 0.35));
    mix(col, TIDE, (1 - smooth(0.2, 2.2 + fbm(p, 13, 25) * 2, Math.abs(s - edge + fbm(p, 5, 2) * 2))) * (0.45 + fbm(p, 19, 26) * 0.5));
    const a = applyHoles(col, p, holes, false);
    return [col, a];
  }
  if (kind === "botIn") {
    const col = base(CREAM, p);
    const r = Math.hypot(p[0], p[2]);
    scale(col, p, 0.4 + smooth(18, 56, r + fbm(p, 20, 4) * 18) * 0.5 + fbm(p, 16, 12) * 0.35);
    const ring = r + fbm(p, 22, 17) * 11;
    mix(col, TIDE, (1 - smooth(0.5, 7, Math.abs(ring - 39))) * clamp(0.12 + fbm(p, 24, 27) * 0.6));
    const a = applyHoles(col, p, floorHoles, false);
    return [col, a];
  }
  if (kind === "botOut") {
    const col = base(CREAM, p);
    const a = applyHoles(col, p, floorHoles, false);
    return [col, a];
  }
  if (kind === "rim") {
    const col = base(GREEN, p);
    // worn thin and paler along the top
    mix(col, [128, 136, 108], smooth(128, 130.8, p[1]) * smooth(-0.1, 0.6, fbm(p, 30, 41)) * 0.6);
    applyChips(col, p);
    applyCrack(col, p);
    return [col, 255];
  }
  if (kind === "foot") {
    const col = base(CREAM, p);
    const th = Math.atan2(p[2], p[0]);
    // ragged band of rust along the standing edge, heavier in two places
    const heavy = Math.max(Math.exp(-((wrap(th - 85 * DEG) / 0.55) ** 2)), 0.8 * Math.exp(-((wrap(th - 290 * DEG) / 0.5) ** 2)));
    const h = 2.2 + heavy * 5 + fbm(p, 9, 51) * 3.4;
    mix(col, STAIN, (1 - smooth(h, h + 5, p[1])) * 0.6);
    const c = RUSTL.slice();
    mix(c, RUST, smooth(-0.3, 0.3, fbm(p, 5, 52)));
    mix(col, c, 1 - smooth(h - 1.6, h + 0.6, p[1]));
    applyChips(col, p);
    applyWeeps(col, p);
    return [col, 255];
  }
  // wire handle
  const col = base(GREEN, p);
  for (const w of held) {
    const d = Math.hypot(p[0] - w[0], p[1] - w[1], p[2] - w[2]) + fbm(p, 5, 61) * 3;
    mix(col, RUST, 1 - smooth(5, 10, d));
  }
  const worn = fbm(p, 14, 62) + smooth(160, 168, -p[0]) * 0.35;
  mix(col, RUSTL, smooth(0.5, 0.66, worn) * 0.6);
  mix(col, STEEL, smooth(0.6, 0.74, worn));
  return [col, 255];
}

/* ---------- mesh building ---------- */
function builder() {
  const pos = [], nor = [], uv = [], tris = [];
  // v: {p, n, t:[px,py]}
  function tri(a, b, c, kind) {
    const fn = cross(sub(b.p, a.p), sub(c.p, a.p));
    if (Math.hypot(...fn) < 1) return;
    if (dot(fn, add(add(a.n, b.n), c.n)) < 0) [b, c] = [c, b];
    for (const v of [a, b, c]) {
      pos.push(v.p[0] / 1000, v.p[1] / 1000, v.p[2] / 1000);
      nor.push(...v.n);
      uv.push(v.t[0] / TEX, 1 - v.t[1] / TEX);
    }
    tris.push({ a, b, c, kind });
  }
  const quad = (a, b, c, d, kind) => { tri(a, b, c, kind); tri(a, c, d, kind); };
  function geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
  return { tri, quad, geometry, tris };
}

const segN = (a, b) => norm([b[1] - a[1], -(b[0] - a[0])]); // outward normal in (r, y)
const smoothN = (...n) => norm(n.reduce((s, v) => add(s, v), [0, 0]));
const ringV = (th, pr, pn, t, flip = 1) => ({
  p: [pr[0] * Math.cos(th), pr[1], pr[0] * Math.sin(th)],
  n: [flip * pn[0] * Math.cos(th), flip * pn[1], flip * pn[0] * Math.sin(th)],
  t,
});

function buildBody() {
  const thin = builder(); // one sheet, seen from both sides
  const skin = builder(); // lowest bowl and floor, painted differently inside and out

  const n1 = segN(A, B), n2 = segN(B, C), n3 = segN(C, D);
  const wallN = [n1, smoothN(n1, n2), smoothN(n2, n3), n3];

  const wallUV = (k, i, ring) => { // k: the column of the face, i: the vertex column
    const half = k < N / 2 ? 0 : 1, area = half ? AREA.wall1 : AREA.wall0;
    return [area[0] + (i - half * N / 2) / (N / 2) * area[2], area[1] + (1 - WALL_S[ring] / SMAX) * area[3]];
  };
  const innerUV = (i, ring) => [AREA.inner[0] + i / N * AREA.inner[2], AREA.inner[1] + (ring ? 0 : AREA.inner[3])];

  for (let k = 0; k < N; k++) {
    const t0 = k * STEP, t1 = (k + 1) * STEP;
    for (let j = 0; j < 3; j++) {
      const v = (th, i, ring) => ringV(th, WALL[ring], wallN[ring], wallUV(k, i, ring));
      const q = [v(t0, k, j), v(t1, k + 1, j), v(t1, k + 1, j + 1), v(t0, k, j + 1)];
      (j === 0 ? skin : thin).quad(...q, "wall");
    }
    // the inside of the lowest band
    const iv = (th, i, ring) => ringV(th, WALL[ring], wallN[ring], innerUV(i, ring), -1);
    skin.quad(iv(t0, k, 0), iv(t1, k + 1, 0), iv(t1, k + 1, 1), iv(t0, k, 1), "inner");
    // foot
    const fn = segN(FOOT, A);
    const ft = (i, top) => [AREA.foot[0] + i / N * AREA.foot[2], AREA.foot[1] + (top ? 0 : AREA.foot[3])];
    thin.quad(ringV(t0, FOOT, fn, ft(k, 0)), ringV(t1, FOOT, fn, ft(k + 1, 0)),
      ringV(t1, A, fn, ft(k + 1, 1)), ringV(t0, A, fn, ft(k, 1)), "foot");
  }

  // floor, both faces, no centre point
  const floorV = (i, area, dir) => {
    const th = i * STEP, p = [A[0] * Math.cos(th), A[1], A[0] * Math.sin(th)];
    const c = [area[0] + area[2] / 2, area[1] + area[3] / 2], s = area[2] / 2 / (A[0] + 2);
    return { p, n: [0, dir, 0], t: [c[0] + p[0] * s, c[1] + p[2] * s] };
  };
  // zig-zag strip across the polygon
  const order = [0];
  for (let i = 1; i <= N / 2; i++) { order.push(i); if (i < N / 2) order.push(N - i); }
  for (let i = 0; i + 2 < order.length; i++) {
    for (const [area, dir, kind] of [[AREA.botIn, 1, "botIn"], [AREA.botOut, -1, "botOut"]])
      skin.tri(floorV(order[i], area, dir), floorV(order[i + 1], area, dir), floorV(order[i + 2], area, dir), kind);
  }

  // rim bead, with the tear
  const r1 = segN(D, E), r2 = segN(E, F), r3 = segN(F, G);
  const rimP = [D, E, F, G], rimN = [r1, smoothN(r1, r2), smoothN(r2, r3), r3];
  const lens = [0];
  for (let i = 1; i < 4; i++) lens.push(lens[i - 1] + Math.hypot(rimP[i][0] - rimP[i - 1][0], rimP[i][1] - rimP[i - 1][1]));
  const cols = [{ th: 0 }, { th: 13 * DEG, lift: [-0.3, -0.6] }, { th: 18.6 * DEG, notch: true }, { th: 22.5 * DEG, lift: [4.5, 1.6] }];
  for (let k = 2; k <= N; k++) cols.push({ th: k * STEP });
  const column = (c) => rimP.map((pr, i) => {
    const m = Math.floor(c.th / STEP + 1e-6) * STEP;
    const onColumn = Math.abs(c.th - m) < 1e-6;
    const f = onColumn ? 1 : facet(c.th); // extra columns lie on the bowl's flat side
    let q = [pr[0] * f, pr[1]];
    if (c.notch && i) q = [D[0] * f - 0.5 * i, D[1] + 0.3 * i];
    if (c.lift && i) q = [q[0] + c.lift[0], q[1] + c.lift[1]];
    const n = rimN[i];
    return {
      p: [q[0] * Math.cos(c.th), q[1], q[0] * Math.sin(c.th)],
      n: [n[0] * Math.cos(c.th), n[1], n[0] * Math.sin(c.th)],
      t: [AREA.rim[0] + c.th / (Math.PI * 2) * AREA.rim[2], AREA.rim[1] + (1 - lens[i] / lens[3]) * AREA.rim[3]],
    };
  });
  for (let k = 0; k + 1 < cols.length; k++) {
    const a = column(cols[k]), b = column(cols[k + 1]);
    for (let j = 0; j < 3; j++) thin.quad(a[j], b[j], b[j + 1], a[j + 1], "rim");
  }
  return { thin, skin };
}

// the one handle left: a bent wire loop, three-sided
function buildHandle() {
  const h = builder();
  const R = 3.4;
  const attach = held; // on the wall
  const inward = (p) => { const l = Math.hypot(p[0], p[2]); return [p[0] * (1 - 0.6 / l), p[1], p[2] * (1 - 0.6 / l)]; };
  const a = inward(attach[0]), b = inward(attach[1]);
  const [first, last] = a[2] < b[2] ? [a, b] : [b, a];
  const path = [first, [-151, 113.5, -44], [-167, 117, -25], [-167, 117, 25], [-151, 113.5, 44], last];
  const len = [0];
  for (let i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(...sub(path[i], path[i - 1])));
  const rings = path.map((p, i) => {
    const d0 = i ? norm(sub(p, path[i - 1])) : null;
    const d1 = i < path.length - 1 ? norm(sub(path[i + 1], p)) : null;
    const t = norm(d0 && d1 ? add(d0, d1) : d0 || d1);
    const side = norm(cross(t, [0, 1, 0]));
    const up = norm(cross(side, t));
    const stretch = d0 && d1 ? 1 / Math.max(0.6, dot(t, d0)) : 1;
    const inPlane = d0 && d1 ? norm(cross(up, t)) : null;
    return [0, 1, 2, 3].map((k) => {
      const ang = Math.PI / 2 + (k % 3) * Math.PI * 2 / 3;
      const n = add(mul(side, Math.cos(ang)), mul(up, Math.sin(ang)));
      let off = mul(n, R);
      if (inPlane) off = add(off, mul(inPlane, dot(off, inPlane) * (stretch - 1)));
      return { p: add(p, off), n, t: [AREA.wire[0] + 2 + len[i] / len[len.length - 1] * (AREA.wire[2] - 4), AREA.wire[1] + 2 + k / 3 * (AREA.wire[3] - 4)] };
    });
  });
  for (let i = 0; i + 1 < rings.length; i++)
    for (let k = 0; k < 3; k++) h.quad(rings[i][k], rings[i + 1][k], rings[i + 1][k + 1], rings[i][k + 1], "wire");
  return h;
}

/* ---------- texture: each texel is painted from where it lands on the model ---------- */
function paintTexture(builders) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(TEX, TEX);
  const done = new Uint8Array(TEX * TEX);
  for (let i = 0; i < TEX * TEX; i++) img.data.set([CREAM[0], CREAM[1], CREAM[2], 255], i * 4);
  const tris = builders.flatMap((b) => b.tris);
  for (const pass of [1, 2]) {
    for (const { a, b, c, kind } of tris) {
      const [x0, y0] = a.t, [x1, y1] = b.t, [x2, y2] = c.t;
      const den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
      if (Math.abs(den) < 1e-6) continue;
      const pad = pass === 2 ? 3 : 0;
      const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2)) - pad), maxX = Math.min(TEX - 1, Math.ceil(Math.max(x0, x1, x2)) + pad);
      const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2)) - pad), maxY = Math.min(TEX - 1, Math.ceil(Math.max(y0, y1, y2)) + pad);
      // how far outside the triangle, in pixels, per barycentric weight
      const hgt = [Math.abs(den) / Math.hypot(x2 - x1, y2 - y1), Math.abs(den) / Math.hypot(x0 - x2, y0 - y2), Math.abs(den) / Math.hypot(x1 - x0, y1 - y0)];
      for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
        const idx = y * TEX + x;
        if (done[idx]) continue;
        const px = x + 0.5, py = y + 0.5;
        const l0 = ((y1 - y2) * (px - x2) + (x2 - x1) * (py - y2)) / den;
        const l1 = ((y2 - y0) * (px - x2) + (x0 - x2) * (py - y2)) / den;
        const l2 = 1 - l0 - l1;
        const out = Math.max(-l0 * hgt[0], -l1 * hgt[1], -l2 * hgt[2]);
        if (out > (pass === 2 ? 3 : 0.01)) continue;
        const p = [0, 1, 2].map((i) => a.p[i] * l0 + b.p[i] * l1 + c.p[i] * l2);
        const [col, al] = paint(kind, p);
        img.data[idx * 4] = clamp(col[0], 0, 255);
        img.data[idx * 4 + 1] = clamp(col[1], 0, 255);
        img.data[idx * 4 + 2] = clamp(col[2], 0, 255);
        img.data[idx * 4 + 3] = al;
        done[idx] = 1;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const { thin, skin } = buildBody();
  const handle = buildHandle();
  const map = paintTexture([thin, skin, handle]);
  const common = { map, roughness: 0.36, metalness: 0.04, alphaTest: 0.5 };
  const sheet = new THREE.MeshStandardMaterial({ ...common, side: THREE.DoubleSide });
  const faced = new THREE.MeshStandardMaterial({ ...common });

  const group = new THREE.Group();
  group.name = "colander";
  const addMesh = (name, b, mat) => {
    const m = new THREE.Mesh(b.geometry(), mat);
    m.name = name;
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  };
  addMesh("bowl", thin, sheet);
  addMesh("bowl-base", skin, faced);
  addMesh("handle", handle, faced);
  return group;
}
