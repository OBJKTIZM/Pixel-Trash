// Checked tablecloth, snatched off a table and dropped in a bunch.
// One soft sheet: a fan of columns running from the pinched peak to the hem.
// The UVs are the flat cloth, so the check follows every fold.
import * as THREE from "three";

const D = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// ---- noise ----
function hash(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b);
}
const fbm = (x, y) => (noise(x, y) + 0.5 * noise(x * 2.1 + 5.2, y * 2.1 + 1.3) + 0.25 * noise(x * 4.3 + 9.1, y * 4.3 + 7.7)) / 1.75;

// ---- the flat cloth: distances from the pinch to each hemmed side ----
const LEFT = 0.50, RIGHT = 0.54, BACK = 0.41, FRONT = 0.45;
const CW = LEFT + RIGHT, CH = BACK + FRONT;
const rectDist = (phi) => {
  const c = Math.cos(phi), s = Math.sin(phi);
  return Math.min(c > 1e-6 ? RIGHT / c : c < -1e-6 ? -LEFT / c : 1e9, s > 1e-6 ? FRONT / s : s < -1e-6 ? -BACK / s : 1e9);
};
const ang = (x, z) => (Math.atan2(z, x) / D + 360) % 360;
const A_FR = ang(RIGHT, FRONT), A_FL = ang(-LEFT, FRONT), A_BL = ang(-LEFT, -BACK), A_BR = ang(RIGHT, -BACK);

// ---- the torn corner (front left): a ragged line instead of the point ----
const TEAR = [
  [-LEFT + 0.150, FRONT],
  [-LEFT + 0.118, FRONT - 0.050],
  [-LEFT + 0.064, FRONT - 0.040],
  [-LEFT + 0.058, FRONT - 0.098],
  [-LEFT, FRONT - 0.128],
];

// ---- how far each part of the hem lies from the pinch, as a share of the cloth ----
const PULL = [
  [A_BR - 360, 0.68], [0, 0.76], [A_FR - 12, 0.90], [A_FR, 0.93], [A_FR + 12, 0.89], [88, 0.76],
  [A_FL - 9, 0.87], [A_FL + 9, 0.87], [180, 0.75], [A_BL - 11, 0.87], [A_BL, 0.92], [A_BL + 11, 0.86],
  [270, 0.74], [A_BR, 0.68], [360, 0.76], [A_FR + 348, 0.90],
];
function pull(deg) {
  const d = ((deg % 360) + 360) % 360;
  for (let i = 0; i < PULL.length - 1; i++) {
    const [a, va] = PULL[i], [b, vb] = PULL[i + 1];
    if (d >= a && d <= b) return lerp(va, vb, smooth(a, b, d));
  }
  return 0.78;
}

// ---- four rope folds: each starts at the pinch and dies out ----
const FOLDS = [
  { a: 84,  bend: 26,  amp: 0.080, end: 0.94, hw: 0.052, lean: 0.88 }, // front, rolled over on itself
  { a: 176, bend: -24, amp: 0.074, end: 0.93, hw: 0.048, lean: -0.30 },
  { a: 262, bend: 20,  amp: 0.062, end: 0.86, hw: 0.052, lean: 0.35 },
  { a: 4,   bend: -28, amp: 0.084, end: 0.96, hw: 0.048, lean: -0.40 },
];
const foldAngle = (f, r) => f.a + f.bend * (r * r * 1.3 - 0.3 * r);
const foldAmp = (f, r) => f.amp * smooth(0.02, 0.40, r) * (1 - smooth(0.55, f.end, r)) * (1 + 0.12 * Math.sin(r * 11 + f.a));
function foldHalf(f, r) { // half width, in degrees
  const w = clamp(f.hw / (Math.max(r, 0.05) * 0.46) / D, 8, 25);
  return lerp(w, 17, smooth(0.74, 1, r));
}

const RINGS = [0.085, 0.17, 0.28, 0.41, 0.55, 0.70, 0.84, 1];
const TS = [-1, -0.62, 0, 0.62, 1];
const PROFILE = [0, 0.74, 1, 0.74, 0];

function columns() {
  const cols = [];
  FOLDS.forEach((f, k) => TS.forEach((t, i) => cols.push({ fold: k, i, t, at: (r) => foldAngle(f, r) + t * foldHalf(f, r) })));
  const free = (deg, extra = {}) => cols.push({ at: () => deg, ...extra });
  free(A_FR); free(A_BL); free(A_BR);
  free(48 + 3); free(303);
  for (const [x, z] of TEAR) free(ang(x, z), { len: Math.hypot(x, z) });
  for (const c of cols) c.key = (c.at(0.5) + 360) % 360;
  cols.sort((p, q) => p.key - q.key);
  return cols;
}

// a point of the dropped cloth, before the final fit to size
function place(col, deg, r) {
  const phi = deg * D;
  const full = col.len ?? rectDist(phi);
  const R = r * full * pull(deg);
  let x = Math.cos(phi) * R, z = Math.sin(phi) * R;

  // the gathered middle
  let y = 0.090 * Math.exp(-((r / 0.29) ** 2)) + 0.010 * (1 - r) ** 2;
  // quiet cloth that does not lie dead flat
  y += 0.010 * Math.sin(Math.PI * r) * Math.max(0, Math.sin(phi * 5 + r * 7)) * (r < 1 ? 1 : 0);

  for (let k = 0; k < FOLDS.length; k++) {
    const f = FOLDS[k];
    if (col.fold !== k) continue;
    const amp = foldAmp(f, r), p = PROFILE[col.i];
    y += amp * p;
    // the crest slumps sideways; the roll over overhangs its own foot
    const side = f.lean * amp * [0, 0.35, 1, 0.62, 0][col.i];
    x += -Math.sin(phi) * side; z += Math.cos(phi) * side;
    if (k === 0 && col.i === 3) y -= amp * 0.34;
    if (k === 0 && col.i === 2) y -= amp * 0.05;
  }

  // a corner curling up a little
  if (Math.abs(deg - A_BL) < 1) y += 0.012 * smooth(0.8, 1, r);
  return new THREE.Vector3(x, y, z);
}

function build() {
  const cols = columns(), n = cols.length;
  const pos = [], cloth = [], par = [], idx = [];

  // pinch: a small knot of cloth, a touch off centre
  const tip = new THREE.Vector3(0.028, 0.133, -0.010);
  pos.push(tip); cloth.push([0, 0]); par.push([0, 0]);

  const ringStart = [];
  RINGS.forEach((r, ri) => {
    const degs = cols.map((c) => c.at(r));
    for (let j = 0; j < n; j++) { // keep them in order, unwrapped
      if (j === 0) continue;
      while (degs[j] < degs[j - 1] - 180) degs[j] += 360;
      while (degs[j] > degs[j - 1] + 180) degs[j] -= 360;
    }
    // out towards the hem, where the folds have died, share the edge evenly
    // between the corners so no column runs over another
    const pins = cols.map((c, j) => (c.fold === undefined ? j : -1)).filter((j) => j >= 0);
    const out = smooth(0.55, 1, r);
    pins.forEach((a, p) => {
      const b = pins[(p + 1) % pins.length];
      const steps = (b - a + n) % n;
      const span = (((degs[b] - degs[a]) % 360) + 360) % 360;
      for (let s = 1; s < steps; s++) {
        const j = (a + s) % n;
        const rel = wrap((degs[j] - degs[a] - span / 2) * D) / D + span / 2;
        const kept = clamp(lerp(rel, (span * s) / steps, out), span * s * 0.4 / steps, span - span * (steps - s) * 0.4 / steps);
        degs[j] += kept - rel;
      }
    });
    const pts = cols.map((c, j) => place(c, degs[j], r));
    if (ri === 0) pts.forEach((p, j) => { // the knot: three soft bunched lobes
      const lobe = Math.sin(degs[j] * D * 3 + 1.2);
      p.x = p.x * (1.15 + 0.22 * lobe) + tip.x * 0.8;
      p.z = p.z * (1.15 + 0.22 * lobe) + tip.z * 0.8;
      p.y += 0.014 + 0.011 * lobe;
    });

    ringStart.push(pos.length);
    pts.forEach((p, j) => {
      const col = cols[j];
      const phi = degs[j] * D;
      const full = col.len ?? rectDist(phi);
      pos.push(p);
      cloth.push([Math.cos(phi) * r * full, Math.sin(phi) * r * full]);
      par.push([degs[j], r]);
    });
  });

  for (let j = 0; j < n; j++) idx.push(0, ringStart[0] + ((j + 1) % n), ringStart[0] + j);
  for (let ri = 0; ri < RINGS.length - 1; ri++) {
    for (let j = 0; j < n; j++) {
      const a = ringStart[ri] + j, b = ringStart[ri] + ((j + 1) % n);
      const c = ringStart[ri + 1] + j, d = ringStart[ri + 1] + ((j + 1) % n);
      if (pos[a].distanceTo(pos[d]) < pos[b].distanceTo(pos[c])) idx.push(a, d, c, a, b, d);
      else idx.push(a, b, c, b, d, c);
    }
  }
  // fit the box to 900 x 700 mm, 160 high, resting on the ground
  const box = new THREE.Box3().setFromPoints(pos);
  const sx = 0.90 / (box.max.x - box.min.x), sz = 0.70 / (box.max.z - box.min.z);
  const sy = 0.160 / (box.max.y - box.min.y);
  const mid = box.getCenter(new THREE.Vector3());
  const fitted = pos.map((p) => new THREE.Vector3((p.x - mid.x) * sx, 0.0025 + (p.y - box.min.y) * sy * (1 - 0.0025 / 0.160), (p.z - mid.z) * sz));
  // the lowest points: three spots of the hem that press right down
  for (const j of [1, 11, 21]) fitted[ringStart[RINGS.length - 1] + j].y = 0;
  pos.length = 0; pos.push(...fitted);

  relax(pos, cloth, idx, cols, ringStart[RINGS.length - 1]);
  return { pos, cloth, par, idx };
}

// Flatten the dropped shape back into the cloth it came from, so the check
// keeps its size on every fold: edges pull towards their true length, the
// hem stays on the four straight sides and the corners stay put.
function relax(pos, cloth, idx, cols, rim) {
  const edges = new Map();
  const add = (a, b, k) => {
    const key = a < b ? `${a},${b}` : `${b},${a}`;
    if (!edges.has(key)) edges.set(key, [a, b, pos[a].distanceTo(pos[b]), k]);
  };
  for (let t = 0; t < idx.length; t += 3) {
    add(idx[t], idx[t + 1], 1); add(idx[t + 1], idx[t + 2], 1); add(idx[t + 2], idx[t], 1);
  }
  const n = cols.length;
  const hold = cloth.map(([x, z], i) => {
    if (i < rim) return null;
    const c = cols[i - rim];
    const corner = c.fold === undefined && [A_FR, A_BL, A_BR].some((a) => Math.abs(c.at(1) - a) < 0.5);
    if (corner || c.len !== undefined) return "pin";
    if (Math.abs(x - RIGHT) < 1e-4 || Math.abs(x + LEFT) < 1e-4) return "x";
    return "z";
  });
  const move = cloth.map(() => [0, 0, 0]);
  for (let it = 0; it < 900; it++) {
    for (const m of move) m[0] = m[1] = m[2] = 0;
    for (const [a, b, len, k] of edges.values()) {
      const dx = cloth[b][0] - cloth[a][0], dz = cloth[b][1] - cloth[a][1];
      const d = Math.hypot(dx, dz) || 1e-6;
      const f = (k * (d - len)) / d / 2;
      move[a][0] += dx * f; move[a][1] += dz * f; move[a][2] += k;
      move[b][0] -= dx * f; move[b][1] -= dz * f; move[b][2] += k;
    }
    for (let i = 0; i < cloth.length; i++) {
      if (hold[i] === "pin" || !move[i][2]) continue;
      if (hold[i] !== "x") cloth[i][0] = clamp(cloth[i][0] + (move[i][0] / move[i][2]) * 0.8, -LEFT, RIGHT);
      if (hold[i] !== "z") cloth[i][1] = clamp(cloth[i][1] + (move[i][1] / move[i][2]) * 0.8, -BACK, FRONT);
    }
  }
}

// ---- paint ----
const SIZE = 1024;
const toPx = (x, z) => [((x + LEFT) / CW) * SIZE, ((z + BACK) / CH) * SIZE];

// for every texel: where it is on the dropped cloth (direction and reach)
function paramMap({ cloth, par, idx }) {
  const map = new Float32Array(SIZE * SIZE * 2);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const cx = (x / SIZE) * CW - LEFT, cz = (y / SIZE) * CH - BACK;
    const deg = Math.atan2(cz, cx) / D;
    map[(y * SIZE + x) * 2] = deg;
    map[(y * SIZE + x) * 2 + 1] = clamp(Math.hypot(cx, cz) / rectDist(deg * D));
  }
  for (let t = 0; t < idx.length; t += 3) {
    const v = [idx[t], idx[t + 1], idx[t + 2]];
    const p = v.map((i) => toPx(...cloth[i]));
    const deg = v.map((i) => par[i][0]);
    const r = v.map((i) => par[i][1]);
    if (v[0] === 0) deg[0] = (deg[1] + wrap((deg[2] - deg[1]) * D) / D / 2);
    for (let k = 1; k < 3; k++) deg[k] = deg[0] + wrap((deg[k] - deg[0]) * D) / D;
    const det = (p[1][1] - p[2][1]) * (p[0][0] - p[2][0]) + (p[2][0] - p[1][0]) * (p[0][1] - p[2][1]);
    if (Math.abs(det) < 1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(p[0][0], p[1][0], p[2][0]))), x1 = Math.min(SIZE - 1, Math.ceil(Math.max(p[0][0], p[1][0], p[2][0])));
    const y0 = Math.max(0, Math.floor(Math.min(p[0][1], p[1][1], p[2][1]))), y1 = Math.min(SIZE - 1, Math.ceil(Math.max(p[0][1], p[1][1], p[2][1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const a = ((p[1][1] - p[2][1]) * (px - p[2][0]) + (p[2][0] - p[1][0]) * (py - p[2][1])) / det;
      const b = ((p[2][1] - p[0][1]) * (px - p[2][0]) + (p[0][0] - p[2][0]) * (py - p[2][1])) / det;
      const c = 1 - a - b;
      if (a < -0.002 || b < -0.002 || c < -0.002) continue;
      const k = (y * SIZE + x) * 2;
      map[k] = a * deg[0] + b * deg[1] + c * deg[2];
      map[k + 1] = a * r[0] + b * r[1] + c * r[2];
    }
  }
  return map;
}

// light on the fold tops, shade in the valleys beside them
function foldShade(deg, r) {
  let crest = 0, valley = 0;
  for (let k = 0; k < FOLDS.length; k++) {
    const f = FOLDS[k];
    const t = wrap((deg - foldAngle(f, r)) * D) / D / foldHalf(f, r);
    if (Math.abs(t) > 1.8) continue;
    const s = foldAmp(f, r) / f.amp;
    crest += s * Math.max(0, 1 - (t / 0.7) ** 2);
    valley += s * Math.exp(-(((Math.abs(t) - 0.98) / 0.3) ** 2)) * (k === 0 && t > 0 ? 1.7 : 1);
  }
  // gathers round the knot
  const g = smooth(0.34, 0.06, r);
  const wave = Math.sin(deg * D * 9 + 3 * Math.sin(deg * D * 2) + r * 9);
  valley += g * Math.max(0, wave) * 0.7;
  crest += g * Math.max(0, -wave) * 0.45;
  return [clamp(crest), clamp(valley, 0, 1.4)];
}

function distSeg(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz));
  return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t);
}

// where a mark given by direction and reach falls on the flat cloth
function onCloth(geo, deg, r) {
  let best = 0, bd = 1e9;
  geo.par.forEach(([d, rr], i) => {
    const e = Math.hypot((wrap((d - deg) * D) * rr) * 0.45, (rr - r) * 0.45);
    if (e < bd) { bd = e; best = i; }
  });
  const phi0 = Math.atan2(geo.cloth[best][1], geo.cloth[best][0]);
  const phi = phi0 + wrap((deg - geo.par[best][0]) * D);
  const R = r * rectDist(phi);
  return [Math.cos(phi) * R, Math.sin(phi) * R];
}

function paint(geo) {
  const map = paramMap(geo);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d");
  const img = g.createImageData(SIZE, SIZE);
  const out = img.data;

  const CREAM = [170, 160, 136], MID = [135, 95, 83], RED = [107, 59, 52];
  const DIRT = [82, 68, 50], WINE = [86, 42, 33], RIM = [52, 28, 21], BROWN = [96, 63, 36];

  const stain = onCloth(geo, 46, 0.66);
  const rings = [
    { c: onCloth(geo, 128, 0.62), r: 0.041, gap: 1.1, k: 1.0 },
    { c: onCloth(geo, 137, 0.54), r: 0.038, gap: 4.0, k: 0.75 },
    { c: onCloth(geo, 322, 0.60), r: 0.040, gap: 2.6, k: 0.9 },
  ];
  const burn = onCloth(geo, 118, 0.79);

  const col = [0, 0, 0];
  const mix = (c, a) => { if (a <= 0) return; a = Math.min(a, 1); for (let i = 0; i < 3; i++) col[i] += (c[i] - col[i]) * a; };
  const mul = (m) => { for (let i = 0; i < 3; i++) col[i] *= m; };
  const PERIOD = 0.056;

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const k = y * SIZE + x;
      const cx = ((x + 0.5) / SIZE) * CW - LEFT, cz = ((y + 0.5) / SIZE) * CH - BACK;
      const mx = cx * 1000, mz = cz * 1000; // millimetres

      // woven check: red bands both ways, a little uneven like real yarn
      const wx = cx + (noise(mz / 60, 3.1) - 0.5) * 0.003, wz = cz + (noise(mx / 60, 8.4) - 0.5) * 0.003;
      const band = (v) => smooth(-0.07, 0.07, Math.sin((v / PERIOD) * Math.PI * 2));
      const bx = band(wx), bz = band(wz);
      for (let i = 0; i < 3; i++) col[i] = lerp(lerp(CREAM[i], MID[i], bx), lerp(MID[i], RED[i], bx), bz);

      // weave grain, slow unevenness, faded patches
      const weave = ((x >> 1) + (y >> 1)) & 1 ? 1.022 : 0.978;
      mul(weave * (0.965 + 0.07 * noise(x / 2.3, y / 2.3)) * (0.91 + 0.18 * fbm(mx / 170, mz / 170)));
      mix([146, 136, 120], 0.06 + 0.22 * smooth(0.45, 0.8, fbm(mx / 240 + 7, mz / 240 + 2)));

      const deg = map[k * 2], r = map[k * 2 + 1];
      const [crest, valley] = foldShade(deg, r);
      mix([188, 180, 164], crest * 0.30);
      mix([52, 36, 32], valley * 0.40);

      // hem: a turned band with a stitched line, along the four sides
      const edge = Math.min(cx + LEFT, RIGHT - cx, cz + BACK, FRONT - cz) * 1000;
      const along = Math.min(cx + LEFT, RIGHT - cx) < Math.min(cz + BACK, FRONT - cz) ? mz : mx;
      if (edge < 30) {
        if (edge < 22) mix([164, 143, 122], 0.20);
        if (edge < 4) mul(0.80);
        mul(1 - 0.30 * Math.exp(-(((edge - 24) / 2.6) ** 2)));
        mul(1 + 0.12 * Math.exp(-(((edge - 20) / 2.2) ** 2)));
        if (Math.abs(edge - 15) < 1.6 && ((along / 9) % 1 + 1) % 1 < 0.62) mix([74, 54, 46], 0.6);
      }

      // dirt soaked up from the ground, one ragged band round the edge
      const n1 = fbm(mx / 55 + 11, mz / 55 + 4), n2 = fbm(mx / 14, mz / 14);
      const reach = 16 + 140 * smooth(0.34, 0.74, n1);
      let dirt = smooth(reach, 0, edge + (n2 - 0.5) * 46 + (fbm(mx / 29 + 2, mz / 29 + 8) - 0.5) * 50);
      mix(DIRT, dirt * 0.78 * (0.65 + 0.7 * n2));
      if (dirt > 0.3 && noise(x / 2.5, y / 2.5) > 0.74) mix([70, 58, 44], 0.22);

      // the wine: one wide soaked patch, darker dried rim in places
      {
        const dx = (cx - stain[0]) * 1000, dz = (cz - stain[1]) * 1000;
        const d = Math.hypot(dx * 0.92 + dz * 0.25, dz * 1.12);
        if (d < 210) {
          const w = d / (112 * (0.55 + 0.90 * fbm(dx / 55 + 3, dz / 55 + 9))) + (fbm(dx / 13, dz / 13) - 0.5) * 0.24 + (n2 - 0.5) * 0.09;
          const inside = smooth(1.08, 0.90, w);
          mix(WINE, inside * (0.42 + 0.62 * smooth(0.25, 0.8, fbm(dx / 34, dz / 34 + 20))));
          const rim = Math.exp(-(((w - 0.92) / 0.085) ** 2));
          mix(RIM, rim * smooth(0.36, 0.66, fbm(dx / 58 + 15, dz / 58)) * 0.70);
          mix(WINE, smooth(1.38, 0.98, w) * (1 - inside) * 0.22);
          // a few splashes flung off it
          for (const [sx, sz, sr] of [[-128, 62, 10], [-150, 88, 6], [112, -96, 8]]) {
            const e = Math.hypot(dx - sx, dz - sz) + (n2 - 0.5) * 7;
            mix(WINE, smooth(sr + 2, sr - 2, e) * 0.62);
          }
        }
      }

      // rings left by cups
      for (const ring of rings) {
        const dx = (cx - ring.c[0]) * 1000, dz = (cz - ring.c[1]) * 1000;
        const d = Math.hypot(dx, dz);
        if (d > ring.r * 1000 + 16) continue;
        const a = Math.atan2(dz, dx);
        const e = d - ring.r * 1000 + (fbm(dx / 17 + ring.gap, dz / 17) - 0.5) * 8;
        const broken = smooth(0.1, 0.75, 0.5 + 0.55 * Math.cos(a - ring.gap) + (n2 - 0.5) * 0.9);
        const wd = 3.2 + 4.4 * noise(a * 2.3 + ring.gap, 1.5);
        mix(BROWN, Math.exp(-((e / wd) ** 2)) * broken * Math.min(1, ring.k * 1.2) * (0.7 + 0.6 * n2));
        if (e < 0) mix(BROWN, 0.15 * ring.k);
      }

      // one cigarette burn: scorched halo, charred lip, black through
      {
        const dx = (cx - burn[0]) * 1000, dz = (cz - burn[1]) * 1000;
        const d = Math.hypot(dx, dz * 0.82) + (fbm(dx / 6, dz / 6) - 0.5) * 6;
        if (d < 34) {
          mix([108, 76, 50], smooth(28, 11, d) * 0.75);
          mix([48, 31, 21], smooth(16, 9.5, d) * 0.93);
          mix([17, 13, 11], smooth(9.5, 7, d));
        }
      }

      // the torn corner: no hem, loose pale threads and a shaded lip
      if (cx < -LEFT + 0.21 && cz > FRONT - 0.19) {
        let d = 1e9;
        for (let i = 0; i < TEAR.length - 1; i++) d = Math.min(d, distSeg(cx, cz, TEAR[i], TEAR[i + 1]));
        d *= 1000;
        const thread = noise((mx + mz) / 2.2, (mx - mz) / 16);
        if (d < 5 + 17 * thread) mix([180, 170, 148], smooth(0.35, 0.7, thread) * 0.82);
        if (d < 26) mul(1 - 0.24 * Math.exp(-(((d - 17) / 7) ** 2)));
        if (d < 6 && noise((mx - mz) / 2.5, (mx + mz) / 9) > 0.6) mix([80, 54, 46], 0.6);
      }

      out[k * 4] = col[0]; out[k * 4 + 1] = col[1]; out[k * 4 + 2] = col[2]; out[k * 4 + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return { canvas, map };
}

// fine wrinkles, the old ironed creases, the hem step and the weave
function normalMap(map) {
  const N = 512, h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const cx = ((x + 0.5) / N) * CW - LEFT, cz = ((y + 0.5) / N) * CH - BACK;
    const mx = cx * 1000, mz = cz * 1000;
    const k = (y * 2) * SIZE + x * 2;
    const deg = map[k * 2], r = map[k * 2 + 1], a = deg * D;
    // wrinkles that run down from the pinch, in millimetres of height
    const run = fbm(a * 9 + 3 * noise(r * 4, a * 3), r * 2.2);
    let v = (run - 0.5) * 5.5 * smooth(0.02, 0.15, r) * smooth(0.95, 0.35, r);
    v += (fbm(mx / 75 + 30, mz / 75) - 0.5) * 3.2;
    // creases from being folded away in a drawer
    for (const c of [-0.17, 0.21]) v += 1.0 * Math.exp(-((((cx - c) * 1000) / 4) ** 2));
    for (const c of [-0.08, 0.20]) v -= 0.9 * Math.exp(-((((cz - c) * 1000) / 4) ** 2));
    const edge = Math.min(cx + LEFT, RIGHT - cx, cz + BACK, FRONT - cz) * 1000;
    v += 1.3 * smooth(25, 20, edge);
    v += (noise(x / 1.4, y / 1.4) - 0.5) * 0.35;
    h[y * N + x] = v;
  }
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = N;
  const g = canvas.getContext("2d");
  const img = g.createImageData(N, N);
  const sx = (CW * 1000) / N, sz = (CH * 1000) / N;
  const at = (x, y) => h[clamp(y, 0, N - 1) * N + clamp(x, 0, N - 1)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const nx = -(at(x + 1, y) - at(x - 1, y)) / (2 * sx);
    const ny = (at(x, y + 1) - at(x, y - 1)) / (2 * sz);
    const l = Math.hypot(nx, ny, 1);
    const i = (y * N + x) * 4;
    img.data[i] = 127.5 + (127.5 * nx) / l;
    img.data[i + 1] = 127.5 + (127.5 * ny) / l;
    img.data[i + 2] = 127.5 + 127.5 / l;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return canvas;
}

export default function make() {
  const geo = build();
  const { canvas, map } = paint(geo);

  const position = [], uv = [];
  geo.pos.forEach((p, i) => {
    position.push(p.x, p.y, p.z);
    const [x, z] = geo.cloth[i];
    uv.push((x + LEFT) / CW, 1 - (z + BACK) / CH);
  });

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(geo.idx);
  g.computeVertexNormals();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const nrm = new THREE.CanvasTexture(normalMap(map));
  nrm.anisotropy = 8;

  const mat = new THREE.MeshStandardMaterial({
    map: tex, normalMap: nrm, roughness: 0.94, metalness: 0, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = "cloth";
  const group = new THREE.Group();
  group.name = "tablecloth";
  group.add(mesh);
  return group;
}
