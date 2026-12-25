import * as THREE from "three";

// Baseline of the stone lion: a sitting garden lion in cast concrete on a flat plinth.
// The detailed lion is built first, only to be baked: its locks, face and toes go into the
// colour picture and a normal map on a much lighter shell. See "the light shell" below.
// Built facing +Z (its own frame), then turned three quarters on.
// Its right side (-X) faces the viewer.

const TURN = THREE.MathUtils.degToRad(70);
const TEX = 1024;
const PLINTH = 0.06;

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

function random(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/* ------------------------------------------------------------------ mesh */

let tris = [];
let part = 0;
let kind = "plain";
let name = "";

// A corner: position plus painting values (fold darkness, s along, w across).
const C = (p, fold = 0, s = 0, w = 0) => ({ p, fold, s, w });

// Add a triangle wound so that its normal leaves `out` (a direction).
function tri(a, b, c, out, broken = false) {
  const n = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
  if (n.lengthSq() < 1e-12) return;
  if (out && n.dot(out) < 0) { const t = b; b = c; c = t; n.negate(); }
  tris.push({ v: [a, b, c], n: n.normalize(), part, kind, broken, name });
}
const mid3 = (a, b, c) => a.p.clone().add(b.p).add(c.p).divideScalar(3);
const triIn = (a, b, c, inside, broken) => tri(a, b, c, mid3(a, b, c).sub(inside), broken);

// Join two rings of corners. `inside` is a point within the body there.
function band(r0, r1, inside, closed = true, skip = null) {
  const n = r0.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    if (skip && skip(i)) continue;
    const j = (i + 1) % n;
    const d0 = r0[i].p.distanceToSquared(r1[j].p);
    const d1 = r0[j].p.distanceToSquared(r1[i].p);
    if (d0 <= d1) {
      triIn(r0[i], r0[j], r1[j], inside);
      triIn(r0[i], r1[j], r1[i], inside);
    } else {
      triIn(r0[i], r0[j], r1[i], inside);
      triIn(r0[j], r1[j], r1[i], inside);
    }
  }
}
function fan(ring, tip, inside) {
  for (let i = 0; i < ring.length; i++) triIn(ring[i], ring[(i + 1) % ring.length], tip, inside);
}
const centre = (ring) => ring.reduce((a, c) => a.add(c.p), V(0, 0, 0)).divideScalar(ring.length);

/* ---------------------------------------------------------------- plinth */

function plinth() {
  part++; kind = "plinth";
  const ring = (hx, hz, y) => [C(V(-hx, y, -hz)), C(V(hx, y, -hz)), C(V(hx, y, hz)), C(V(-hx, y, hz))];
  const a = ring(0.14, 0.31, 0), b = ring(0.14, 0.31, PLINTH - 0.008), c = ring(0.132, 0.302, PLINTH);
  const mid = V(0, 0.03, 0);
  band(a, b, mid);
  band(b, c, mid);
  triIn(a[0], a[1], a[2], mid); triIn(a[0], a[2], a[3], mid);
  triIn(c[0], c[1], c[2], mid); triIn(c[0], c[2], c[3], mid);
}

/* ----------------------------------------------------------------- torso */

function torso() {
  part++; kind = "body";
  // side outline: [top z, top y, bottom z, bottom y, half width]
  const rows = [
    [-0.262, 0.185, -0.250, 0.068, 0.052],
    [-0.232, 0.262, -0.200, 0.058, 0.092],
    [-0.140, 0.325, -0.085, 0.066, 0.098],
    [-0.060, 0.400, 0.040, 0.150, 0.088],
    [-0.015, 0.460, 0.125, 0.205, 0.096],
    [0.040, 0.480, 0.178, 0.285, 0.070],
  ];
  const N = 10;
  const rings = rows.map(([tz, ty, bz, by, rx]) => {
    const out = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const c = Math.cos(a), s = Math.sin(a);
      const k = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.88);
      const u = (k(c) + 1) / 2;
      out.push(C(V(rx * k(s), lerp(by, ty, u), lerp(bz, tz, u))));
    }
    return out;
  });
  for (let i = 0; i < rings.length - 1; i++)
    band(rings[i], rings[i + 1], centre(rings[i]).add(centre(rings[i + 1])).multiplyScalar(0.5));
  fan(rings[0], C(V(0, 0.122, -0.274)), V(0, 0.13, -0.2));
}

/* ------------------------------------------------------------------ legs */

function frontLeg(side) {
  part++; kind = "body";
  // [x, y, z, half width, half depth]
  const rows = [
    [0.052, 0.335, 0.132, 0.034, 0.044],
    [0.067, 0.226, 0.178, 0.041, 0.049],
    [0.069, 0.088, 0.196, 0.029, 0.031],
  ];
  const N = 8;
  const rings = rows.map(([x, y, z, rx, rz]) => Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2 + Math.PI / 8;
    return C(V(side * x + rx * Math.sin(a), y, z + rz * Math.cos(a)));
  }));
  for (let i = 0; i < rings.length - 1; i++)
    band(rings[i], rings[i + 1], centre(rings[i]).add(centre(rings[i + 1])).multiplyScalar(0.5));
}

/* ------------------------------------------------------------------ paws */

function paw(cx, zb, zf, hw, h, toes, chip = -1, heel = false) {
  part++; kind = "paw";
  const n = toes * 2 + 1;
  const hit = new Set();
  const ring = (which) => {
    const out = [];
    for (let k = -1; k <= n; k++) {
      const base = k < 0 || k === n;
      const i = clamp(k, 0, n - 1);
      const f = (i / (n - 1)) * 2 - 1;
      const tip = i % 2 === 1;
      const edge = Math.abs(f) === 1;
      const round = Math.sqrt(1 - 0.55 * f * f);
      let x = f * hw, y, z, s;
      if (which === 0) { x *= 0.8; y = h * 0.74 * round; z = zb; s = 0; }
      if (which === 1) { y = h * (tip ? 1.0 : 0.84) * round; z = zf - (tip ? 0.028 : 0.032); s = 0.6; }
      if (which === 2) { y = h * (tip ? 0.66 : 0.50) * round; z = zf - (tip ? 0.002 : 0.014); s = 1; }
      if (which === 3) { y = 0; z = zf - (tip ? 0.004 : 0.016); s = 1.15; }
      if (edge) z -= which === 0 ? 0 : 0.006;
      if (base) { y = 0; x *= 1.02; }
      const c = C(V(cx + x, PLINTH + y, z), tip || base ? 0 : 0.35, s, (i / 2));
      if (chip >= 0 && !base && (i === chip * 2 + 1 || i === chip * 2)) {
        if (which === 2) { c.p.z -= tip ? 0.024 : 0.012; c.p.y -= 0.006; hit.add(c); }
        if (which === 1 && tip) { c.p.z -= 0.006; c.p.y -= 0.014; hit.add(c); }
      }
      if (chip >= 0 && which === 3 && !base && i === chip * 2 + 1) { c.p.z -= 0.012; hit.add(c); }
      out.push(c);
    }
    return out;
  };
  const rings = [ring(0), ring(1), ring(2), ring(3)];
  const before = tris.length;
  for (let r = 0; r < 3; r++) {
    const inside = V(cx, PLINTH + h * 0.2, r === 0 ? lerp(zb, zf, 0.4) : zf - 0.05);
    band(rings[r], rings[r + 1], inside, false);
  }
  if (heel) for (let i = 1; i < rings[0].length - 1; i++)
    tri(rings[0][0], rings[0][i], rings[0][i + 1], V(0, 0, -1));
  for (let t = before; t < tris.length; t++)
    if (tris[t].v.filter((c) => hit.has(c)).length >= 2) tris[t].broken = true;
}

/* --------------------------------------------------------------- haunches */

function haunch(side) {
  part++; kind = "body";
  const outline = [
    [-0.128, 0.302], [-0.060, 0.270], [-0.018, 0.190], [-0.020, 0.112], [-0.082, 0.061],
    [-0.188, 0.061], [-0.240, 0.108], [-0.248, 0.198], [-0.200, 0.272],
  ];
  const ring = (x, k) => outline.map(([z, y]) =>
    C(V(side * x, Math.max(0.061, 0.172 + (y - 0.172) * k), -0.128 + (z + 0.128) * k)));
  const a = ring(0.048, 1.02), b = ring(0.106, 0.94), c = ring(0.128, 0.64);
  const inside = V(side * 0.05, 0.17, -0.128);
  band(a, b, inside);
  band(b, c, inside);
  fan(c, C(V(side * 0.134, 0.166, -0.124)), inside);
}

/* ------------------------------------------------------------------ tail */

function tail() {
  part++; kind = "tail";
  // [x, y, z, radius]
  const path = [
    [-0.020, 0.105, -0.262, 0.019],
    [-0.092, 0.079, -0.246, 0.018],
    [-0.128, 0.077, -0.170, 0.017],
    [-0.128, 0.078, 0.010, 0.0155],
    [-0.104, 0.092, 0.060, 0.031],
    [-0.064, 0.086, 0.069, 0.025],
  ];
  const N = 5;
  const rings = path.map(([x, y, z, r], i) => {
    const p = V(x, y, z);
    const a = V(...path[Math.max(0, i - 1)].slice(0, 3));
    const b = V(...path[Math.min(path.length - 1, i + 1)].slice(0, 3));
    const t = b.sub(a).normalize();
    const u = V(0, 1, 0).cross(t).normalize();
    const v = t.clone().cross(u).normalize();
    return Array.from({ length: N }, (_, k) => {
      const g = (k / N) * Math.PI * 2 + Math.PI / 2;
      return C(p.clone().addScaledVector(u, Math.cos(g) * r).addScaledVector(v, Math.sin(g) * r),
        0, i / (path.length - 1), k / N);
    });
  });
  for (let i = 0; i < rings.length - 1; i++)
    band(rings[i], rings[i + 1], centre(rings[i]).add(centre(rings[i + 1])).multiplyScalar(0.5));
  fan(rings[rings.length - 1], C(V(-0.026, 0.072, 0.064), 0, 1, 0), V(-0.064, 0.086, 0.069));
}

/* ------------------------------------------------------------------ mane */

// [y, centre z, half width, reach forward, reach back]
const MANE = [
  [0.610, 0.100, 0.084, 0.050, 0.078],
  [0.552, 0.095, 0.118, 0.060, 0.106],
  [0.472, 0.090, 0.129, 0.066, 0.124],
  [0.390, 0.096, 0.117, 0.096, 0.122],
  [0.305, 0.112, 0.088, 0.096, 0.092],
];
const MANE_TOP = V(0, 0.636, 0.100), MANE_BOTTOM = V(0, 0.228, 0.190);

function maneRow(y) {
  const rows = [[0.636, 0.100, 0.030, 0.02, 0.03], ...MANE, [0.228, 0.170, 0.026, 0.040, 0.030]];
  if (y >= rows[0][0]) return rows[0];
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i], b = rows[i + 1];
    if (y <= a[0] && y >= b[0]) {
      const t = (a[0] - y) / (a[0] - b[0]);
      return a.map((v, k) => lerp(v, b[k], t));
    }
  }
  return rows[rows.length - 1];
}
function maneAt(y, a) {
  const [, cz, rx, rf, rb] = maneRow(y);
  const c = Math.cos(a);
  return V(rx * Math.sin(a), y, cz + (c > 0 ? rf : rb) * c);
}
function maneNormal(y, a) {
  const da = maneAt(y, a + 0.05).sub(maneAt(y, a - 0.05));
  const dy = maneAt(Math.min(0.632, y + 0.012), a).sub(maneAt(y - 0.012, a));
  const n = da.cross(dy).normalize();
  const out = maneAt(y, a).sub(V(0, clamp(y, 0.34, 0.54), 0.1));
  return n.dot(out) < 0 ? n.negate() : n;
}

function maneBase() {
  part++; kind = "mane";
  const N = 12;
  const rings = MANE.map(([y]) => Array.from({ length: N }, (_, i) => C(maneAt(y, (i / N) * Math.PI * 2), 0.6)));
  // the quads behind the face are left out
  for (let r = 0; r < rings.length - 1; r++) {
    const inside = V(0, (MANE[r][0] + MANE[r + 1][0]) / 2, 0.1);
    band(rings[r], rings[r + 1], inside, true, r < 2 ? (i) => i === 0 || i === N - 1 : null);
  }
  fan(rings[0], C(MANE_TOP.clone(), 0.5), V(0, 0.56, 0.1));
  fan(rings[rings.length - 1], C(MANE_BOTTOM.clone(), 0.8), V(0, 0.29, 0.13));
}

// One broad lock lying on the mane, its thick end hanging downwards.
const LOCKS = [];
function lock(y, a, len, wid, sweep, lift, broken = false) {
  part++; kind = "lock";
  const at = (along, across, off) => {
    const yy = y - along * len;
    // walk the angle so that the lock keeps its width on the surface
    const p0 = maneAt(yy, a);
    const per = Math.max(0.03, maneAt(yy, a + 0.1).distanceTo(p0) * 10);
    const aa = a + (across * wid * 0.5 + sweep * along * along * len) / per;
    return maneAt(yy, aa).addScaledVector(maneNormal(yy, aa), off);
  };
  LOCKS.push({ y, a, len, lift, broken, at });
  const out = maneNormal(y - len * 0.5, a);
  const B = C(at(0, 0, -0.004), 0.9, 0, 0);
  const L = C(at(0.60, -1, -0.002), 0.9, 0.6, -1);
  const R = C(at(0.60, 1, -0.002), 0.9, 0.6, 1);
  if (!broken) {
    const M = C(at(0.62, 0.06, lift), 0, 0.62, 0);
    const T = C(at(0.95, -0.22, 0.008), 0.25, 0.95, -0.25);
    const U = C(at(1.0, 0.46, 0.006), 0.25, 1, 0.4);
    tri(B, L, M, out); tri(B, M, R, out); tri(L, T, M, out); tri(M, T, U, out); tri(M, U, R, out);
  } else {
    // only the stump is left: a low rough face in the lock's own outline
    const E = C(at(0.56, -0.5, lift * 0.55), 0.2, 0.56, -0.5);
    const F = C(at(0.40, 0.5, lift * 0.42), 0.2, 0.40, 0.5);
    const T = C(at(0.66, 0.05, 0.000), 0.9, 0.66, 0);
    tri(E, F, B, out);
    tri(B, L, E, out); tri(B, F, R, out);
    tri(E, T, F, out, true); tri(L, T, E, out, true); tri(F, T, R, out, true);
  }
}

function mane() {
  maneBase();
  const rnd = random(11);
  // rows from the chest upwards: [y, angles (mirrored unless 0 or PI), length]
  const rows = [
    [0.306, [0.34], 0.082],
    [0.366, [0, 0.68, 1.70], 0.094],
    [0.422, [0.36, 1.18, 2.45], 0.100],
    [0.482, [0.98, 1.95, Math.PI], 0.104],
    [0.536, [1.34, 2.52], 0.100],
    [0.586, [1.92, Math.PI], 0.098],
    [0.628, [1.35, 2.48], 0.080],
  ];
  for (const [y, angles, len] of rows) {
    for (const g of angles) {
      for (const side of g === 0 || g === Math.PI ? [1] : [-1, 1]) {
        const a = g * side;
        const l = len * (0.92 + rnd() * 0.18);
        const w = (y < 0.33 ? 0.072 : 0.098) * (0.9 + rnd() * 0.18);
        const sweep = g === 0 ? 0.1 : side * (0.16 + rnd() * 0.3) * (g < 0.5 ? -0.5 : 1);
        const broken = side === -1 && y === 0.536 && g === 1.34;
        lock(y + (rnd() - 0.5) * 0.008, a + (rnd() - 0.5) * 0.08, l, w, sweep, 0.015 + rnd() * 0.004, broken);
      }
    }
  }
  // the forelock: three locks swept back over the crown
  for (const [x, dx] of [[-0.046, -0.022], [0.002, 0.004], [0.047, 0.022]]) {
    part++; kind = "lock";
    const up = V(0, 1, 0);
    const B = C(V(x, 0.614 - Math.abs(x) * 0.1, 0.176 - Math.abs(x) * 0.3), 0.7, 0, 0);
    const L = C(V(x + dx * 0.5 - 0.033, 0.623 - Math.max(0, -x) * 0.2, 0.125), 0.9, 0.6, -1);
    const R = C(V(x + dx * 0.5 + 0.033, 0.623 - Math.max(0, x) * 0.2, 0.125), 0.9, 0.6, 1);
    const M = C(V(x + dx * 0.6, 0.640 - Math.abs(x) * 0.16, 0.134), 0, 0.62, 0);
    const T = C(V(x + dx - 0.008, 0.631 - Math.abs(x) * 0.2, 0.086), 0.25, 0.95, -0.25);
    const U = C(V(x + dx + 0.014, 0.630 - Math.abs(x) * 0.2, 0.080), 0.25, 1, 0.4);
    tri(B, L, M, up); tri(B, M, R, up); tri(L, T, M, up); tri(M, T, U, up); tri(M, U, R, up);
  }
}

/* ------------------------------------------------------------------ face */

// Right half of the skull, row by row from the forehead down to the jaw.
// Columns run from the middle line to the edge, which dives into the mane.
const FACE = [
  [[0, 0.617, 0.176], [0.032, 0.618, 0.173], [0.060, 0.607, 0.158], [0.070, 0.592, 0.122]],
  [[0, 0.598, 0.210], [0.036, 0.601, 0.212], [0.068, 0.590, 0.192], [0.087, 0.570, 0.126]],
  [[0, 0.581, 0.221], [0.046, 0.584, 0.224], [0.073, 0.575, 0.205], [0.093, 0.552, 0.126]],
  [[0, 0.563, 0.217], [0.029, 0.565, 0.212], [0.070, 0.560, 0.199], [0.095, 0.538, 0.126]],
  [[0, 0.540, 0.210], [0.030, 0.534, 0.206], [0.072, 0.530, 0.197], [0.095, 0.510, 0.126]],
  [[0, 0.500, 0.200], [0.040, 0.500, 0.200], [0.075, 0.494, 0.192], [0.090, 0.480, 0.124]],
  [[0, 0.462, 0.192], [0.036, 0.460, 0.195], [0.062, 0.461, 0.178], [0.074, 0.450, 0.122]],
  [[0, 0.438, 0.176], [0.026, 0.437, 0.176], [0.044, 0.438, 0.168], [0.056, 0.430, 0.122]],
];

// Muzzle cross-sections, right half: top, bridge edge, shoulder, cheek,
// lower cheek, lip pad and the notch of the split lip. [x, y] at four depths.
const MUZZLE = [
  { z: 0.180, p: [[0, 0.570], [0.024, 0.568], [0.052, 0.545], [0.069, 0.505], [0.063, 0.470], [0.038, 0.454], [0, 0.460]] },
  { z: 0.235, p: [[0, 0.550], [0.028, 0.548], [0.052, 0.531], [0.065, 0.502], [0.058, 0.473], [0.032, 0.459], [0, 0.469]] },
  { z: 0.265, p: [[0, 0.540], [0.029, 0.539], [0.050, 0.524], [0.061, 0.499], [0.054, 0.474], [0.030, 0.462], [0, 0.475]] },
  { z: 0.280, p: [[0, 0.530], [0.027, 0.530], [0.042, 0.517], [0.049, 0.498], [0.044, 0.478], [0.025, 0.470], [0, 0.480]] },
];

function skull() {
  part++; kind = "face";
  const faceFold = [0.3, 0, 0, 0, 0, 0, 0.3, 0.6];
  const grid = FACE.map((row, r) => {
    const get = (j) => {
      const [x, y, z] = row[Math.abs(j)];
      return C(V(Math.sign(j) * x, y, z), Math.abs(j) === 3 ? 0.6 : faceFold[r]);
    };
    return [-3, -2, -1, 0, 1, 2, 3].map(get);
  });
  for (let r = 0; r < grid.length - 1; r++) {
    for (let j = 0; j < 6; j++) {
      // the muzzle covers the middle of the lower face
      if ((r === 4 || r === 5) && (j === 2 || j === 3)) continue;
      const a = grid[r][j], b = grid[r][j + 1], c = grid[r + 1][j + 1], d = grid[r + 1][j];
      const inside = V(0, 0.52, 0.06);
      // diagonals mirrored left and right
      if (j < 3) { triIn(a, b, c, inside); triIn(a, c, d, inside); }
      else { triIn(a, b, d, inside); triIn(b, c, d, inside); }
    }
  }
  // the brow runs back into the crown
  const rim = [-60, -30, 0, 30, 60].map((d) => C(maneAt(0.610, THREE.MathUtils.degToRad(d)), 0.5));
  const top = grid[0];
  const back = V(0, 1, 0.3);
  for (let i = 0, j = 0; i < 6 || j < 4;) {
    if (j >= 4 || (i < 6 && i / 6 <= j / 4)) { tri(top[i], top[i + 1], rim[j], back); i++; }
    else { tri(top[i], rim[j], rim[j + 1], back); j++; }
  }
  // under the jaw
  const low = grid[grid.length - 1];
  const throat = C(V(0, 0.420, 0.150), 1);
  for (let j = 0; j < 6; j++) tri(low[j], low[j + 1], throat, V(0, -1, 0.2));
}

function muzzle() {
  part++; kind = "muzzle";
  const rings = MUZZLE.map(({ z, p }) => {
    const half = p.map(([x, y], i) => C(V(x, y, z), i === 6 ? 0.4 : 0));
    const other = p.slice(1, 6).map(([x, y]) => C(V(-x, y, z), 0)).reverse();
    return [...half, ...other];
  });
  for (let i = 0; i < rings.length - 1; i++) band(rings[i], rings[i + 1], V(0, 0.505, (MUZZLE[i].z + MUZZLE[i + 1].z) / 2));
  // the front: a soft cushion either side of the middle furrow
  const rim = rings[rings.length - 1], n = rim.length;
  const mid = C(V(0, 0.497, 0.282), 0.2);
  const inside = V(0, 0.500, 0.24);
  for (const side of [1, -1]) {
    const pad = C(V(side * 0.026, 0.494, 0.292));
    const edge = Array.from({ length: 7 }, (_, i) => rim[side > 0 ? i : (n - i) % n]);
    for (let i = 0; i < 6; i++) triIn(pad, edge[i], edge[i + 1], inside);
    triIn(pad, edge[6], mid, inside);
    triIn(pad, mid, edge[0], inside);
  }
}

// the wide nose pad, curving with the front of the muzzle
function nose() {
  part++; kind = "nose";
  const P = (x, y, z) => C(V(x, y, z));
  const m = P(0, 0.535, 0.291);
  const a = P(-0.037, 0.529, 0.283), b = P(0.037, 0.529, 0.283);
  const c = P(0.012, 0.505, 0.292), d = P(-0.012, 0.505, 0.292);
  const t = P(0, 0.545, 0.262);
  const e = P(-0.028, 0.540, 0.261), f = P(0.028, 0.540, 0.261);
  const g = P(-0.034, 0.522, 0.270), h = P(0.034, 0.522, 0.270);
  const i = P(0.010, 0.503, 0.278), j = P(-0.010, 0.503, 0.278);
  const inside = V(0, 0.522, 0.265);
  for (const [p, q, r] of [[a, m, d], [m, c, d], [m, b, c], [e, t, m], [e, m, a], [t, f, m], [f, b, m],
    [e, a, g], [f, h, b], [b, h, i], [b, i, c], [a, d, j], [a, j, g], [d, c, i], [d, i, j]]) triIn(p, q, r, inside);
}

// the rounded chin, set a little back under the lip
function chin() {
  part++; kind = "chin";
  // [z, centre y, half width, half height]
  const rows = [[0.170, 0.452, 0.052, 0.028], [0.220, 0.451, 0.035, 0.024], [0.243, 0.454, 0.023, 0.018]];
  const N = 10;
  const rings = rows.map(([z, y, w, h]) => Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2;
    return C(V(w * Math.sin(a), y + h * Math.cos(a), z), Math.cos(a) > 0.5 ? 0.6 : 0);
  }));
  for (let i = 0; i < rings.length - 1; i++) band(rings[i], rings[i + 1], V(0, 0.45, (rows[i][0] + rows[i + 1][0]) / 2));
  fan(rings[2], C(V(0, 0.455, 0.253)), V(0, 0.45, 0.22));
}

// carved almond eyes, set wide apart under the brow
const LID = [[0.028, 0.557, 0.213], [0.039, 0.568, 0.217], [0.055, 0.571, 0.213],
  [0.069, 0.565, 0.202], [0.055, 0.553, 0.209], [0.040, 0.551, 0.213]];

function eyes() {
  for (const s of [-1, 1]) {
    part++; kind = "eye";
    const p = ([x, y, z]) => C(V(s * x, y, z));
    const rim = LID.map(p), ball = p([0.048, 0.561, 0.221]);
    const out = V(s * 0.25, 0, 1);
    for (let i = 0; i < rim.length; i++) tri(rim[i], rim[(i + 1) % rim.length], ball, out);
  }
}

/* ------------------------------------------------------------------ ears */

function ear(side, broken) {
  part++; kind = "ear";
  const base = V(side * 0.101, 0.565, 0.146);
  const yaw = side * 0.38, lean = -side * 0.62;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, lean, "YXZ"));
  const P = (u, v, d, fold = 0) => C(V(u, v, d).applyQuaternion(q).add(base), fold);
  const front = V(0, 0, 1).applyQuaternion(q);
  const up = V(0, 1, 0).applyQuaternion(q);
  const shape = broken
    ? [[-0.033, -0.006], [-0.033, 0.020], [-0.016, 0.017], [0.000, 0.023], [0.016, 0.015], [0.032, 0.017], [0.033, -0.006]]
    : [[-0.033, -0.006], [-0.034, 0.022], [-0.020, 0.041], [0.000, 0.047], [0.020, 0.041], [0.034, 0.022], [0.033, -0.006]];
  const n = shape.length - 1;
  const rim = shape.map(([u, v]) => P(u, v, 0.010));
  const back = shape.map(([u, v]) => P(u * 0.86, v * 0.90, -0.016, 0.2));
  if (!broken) {
    const cup = shape.map(([u, v]) => P(u * 0.56, v * 0.60 + 0.002, 0.000, 0.85));
    const inside = P(0, 0.018, -0.02).p;
    for (let i = 0; i < n; i++) {
      tri(rim[i], rim[i + 1], cup[i + 1], front); tri(rim[i], cup[i + 1], cup[i], front);
    }
    for (let i = 1; i < n; i++) tri(cup[0], cup[i], cup[i + 1], front);
    band(rim, back, inside, false);
    for (let i = 1; i < n; i++) tri(back[0], back[i], back[i + 1], front.clone().negate());
  } else {
    const inside = P(0, 0.002, -0.003).p;
    for (let i = 1; i < n; i++) triIn(rim[0], rim[i], rim[i + 1], inside);
    for (let i = 1; i < n; i++) triIn(back[0], back[i], back[i + 1], inside);
    for (let i = 0; i < n; i++) {
      const edge = i > 0 && i < n - 1;
      const out = edge ? up : rim[i].p.clone().sub(inside);
      tri(rim[i], rim[i + 1], back[i + 1], out, edge);
      tri(rim[i], back[i + 1], back[i], out, edge);
    }
  }
}

/* --------------------------------------------------------------- normals */

function normals(soft = null) {
  const key = (p, t) => `${t.part}|${t.broken ? 1 : 0}|${p.x.toFixed(4)},${p.y.toFixed(4)},${p.z.toFixed(4)}`;
  const at = new Map();
  for (const t of tris) for (let i = 0; i < 3; i++) {
    const k = key(t.v[i].p, t);
    if (!at.has(k)) at.set(k, []);
    const a = t.v[(i + 1) % 3].p.clone().sub(t.v[i].p);
    const b = t.v[(i + 2) % 3].p.clone().sub(t.v[i].p);
    at.get(k).push({ n: t.n, w: a.angleTo(b) });
  }
  const crease = {
    plinth: 30, body: 62, paw: 72, tail: 75, mane: 55, lock: 100, face: 75, muzzle: 85, nose: 55, chin: 85, eye: 75, ear: 55,
  };
  for (const t of tris) {
    const min = Math.cos(THREE.MathUtils.degToRad(soft ? soft[t.name] : t.broken ? 20 : crease[t.kind]));
    t.vn = t.v.map((c) => {
      if (soft && c.soft && c.soft.dot(t.n) > 0.35) return c.soft.clone();
      const sum = V(0, 0, 0);
      for (const o of at.get(key(c.p, t))) if (o.n.dot(t.n) >= min) sum.addScaledVector(o.n, o.w);
      return sum.lengthSq() ? sum.normalize() : t.n.clone();
    });
  }
}

/* ----------------------------------------------------------------- atlas */

function atlas() {
  const key = (p) => `${p.x.toFixed(4)},${p.y.toFixed(4)},${p.z.toFixed(4)}`;
  const edges = new Map();
  tris.forEach((t, i) => {
    for (let e = 0; e < 3; e++) {
      const k = [key(t.v[e].p), key(t.v[(e + 1) % 3].p)].sort().join("/") + "|" + t.part;
      if (!edges.has(k)) edges.set(k, []);
      edges.get(k).push(i);
    }
  });
  const near = tris.map(() => []);
  for (const list of edges.values())
    for (const a of list) for (const b of list) if (a !== b) near[a].push(b);

  const done = new Array(tris.length).fill(false);
  const charts = [];
  const order = tris.map((t, i) => i).sort((a, b) => area(tris[b]) - area(tris[a]));
  function area(t) { return t.v[1].p.clone().sub(t.v[0].p).cross(t.v[2].p.clone().sub(t.v[0].p)).length() / 2; }
  for (const seed of order) {
    if (done[seed]) continue;
    done[seed] = true;
    const list = [seed], n = tris[seed].n;
    for (let h = 0; h < list.length; h++)
      for (const j of near[list[h]])
        if (!done[j] && tris[j].n.dot(n) > 0.55) { done[j] = true; list.push(j); }
    const u = Math.abs(n.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0).cross(n).normalize();
    const v = n.clone().cross(u).normalize();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    const uv = list.map((i) => tris[i].v.map((c) => {
      const x = c.p.dot(u), y = c.p.dot(v);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      return [x, y];
    }));
    // the underside of the plinth is rarely seen
    const scale = tris[seed].kind === "plinth" && n.y < -0.9 ? 0.35 : tris[seed].name === "head" ? 1.45 : 1;
    charts.push({ list, uv, x0, y0, w: (x1 - x0) * scale, h: (y1 - y0) * scale, scale });
  }
  charts.sort((a, b) => b.h - a.h);
  const PAD = 3;
  const pack = (k) => {
    // skyline packing
    const sky = new Int32Array(TEX);
    for (const c of charts) {
      const w = Math.ceil(c.w * k) + PAD * 2, h = Math.ceil(c.h * k) + PAD * 2;
      if (w > TEX) return false;
      let bx = -1, by = 1e9;
      for (let x = 0; x + w <= TEX; x += 2) {
        let y = 0;
        for (let i = x; i < x + w && y < by; i++) y = Math.max(y, sky[i]);
        if (y < by) { by = y; bx = x; }
      }
      if (by + h > TEX) return false;
      sky.fill(by + h, bx, bx + w);
      c.px = bx + PAD; c.py = by + PAD;
    }
    return true;
  };
  let lo = 100, hi = 3000;
  for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (pack(m)) lo = m; else hi = m; }
  pack(lo);
  for (const c of charts) c.list.forEach((i, k) => {
    tris[i].uv = c.uv[k].map(([x, y]) => [c.px + (x - c.x0) * c.scale * lo, c.py + (y - c.y0) * c.scale * lo]);
  });
}

/* ------------------------------------------------------------- occlusion */

function occluder() {
  const CELL = 0.035, REACH = 0.065;
  const grid = new Map();
  const id = (x, y, z) => (x + 64) * 16384 + (y + 64) * 128 + (z + 64);
  for (const t of tris) {
    const [a, b, c] = t.v.map((v) => v.p);
    const e1 = b.clone().sub(a), e2 = c.clone().sub(a);
    const data = [a.x, a.y, a.z, e1.x, e1.y, e1.z, e2.x, e2.y, e2.z];
    const box = new THREE.Box3().setFromPoints([a, b, c]).expandByScalar(REACH);
    for (let x = Math.floor(box.min.x / CELL); x <= Math.floor(box.max.x / CELL); x++)
      for (let y = Math.floor(box.min.y / CELL); y <= Math.floor(box.max.y / CELL); y++)
        for (let z = Math.floor(box.min.z / CELL); z <= Math.floor(box.max.z / CELL); z++) {
          const k = id(x, y, z);
          if (!grid.has(k)) grid.set(k, []);
          grid.get(k).push(data);
        }
  }
  const rays = [];
  const RAYS = 28;
  for (let i = 0; i < RAYS; i++) {
    const r = Math.sqrt((i + 0.5) / RAYS), a = i * 2.39996;
    rays.push([r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r)]);
  }
  return (p, n) => {
    const o = p.clone().addScaledVector(n, 0.0025);
    const list = grid.get(id(Math.floor(o.x / CELL), Math.floor(o.y / CELL), Math.floor(o.z / CELL))) || [];
    const u = Math.abs(n.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0).cross(n).normalize();
    const v = n.clone().cross(u);
    let sum = 0;
    for (const [rx, ry, rz] of rays) {
      const dx = u.x * rx + v.x * ry + n.x * rz, dy = u.y * rx + v.y * ry + n.y * rz, dz = u.z * rx + v.z * ry + n.z * rz;
      let best = REACH;
      for (const [ax, ay, az, bx, by, bz, cx, cy, cz] of list) {
        const px = dy * cz - dz * cy, py = dz * cx - dx * cz, pz = dx * cy - dy * cx;
        const det = bx * px + by * py + bz * pz;
        if (det > -1e-10 && det < 1e-10) continue;
        const tx = o.x - ax, ty = o.y - ay, tz = o.z - az;
        const a = (tx * px + ty * py + tz * pz) / det;
        if (a < 0 || a > 1) continue;
        const qx = ty * bz - tz * by, qy = tz * bx - tx * bz, qz = tx * by - ty * bx;
        const b = (dx * qx + dy * qy + dz * qz) / det;
        if (b < 0 || a + b > 1) continue;
        const d = (cx * qx + cy * qy + cz * qz) / det;
        if (d > 0 && d < best) best = d;
      }
      sum += 1 - best / REACH;
    }
    return sum / RAYS;
  };
}

/* ----------------------------------------------------------------- paint */

function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  let fx = x - i, fy = y - j, fz = z - k;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const at = (a, b, c) => hash(i + a, j + b, k + c);
  return lerp(
    lerp(lerp(at(0, 0, 0), at(1, 0, 0), fx), lerp(at(0, 1, 0), at(1, 1, 0), fx), fy),
    lerp(lerp(at(0, 0, 1), at(1, 0, 1), fx), lerp(at(0, 1, 1), at(1, 1, 1), fx), fy), fz);
}
const fbm = (p, f) => noise(p.x * f, p.y * f, p.z * f) * 0.65 + noise(p.x * f * 2.3 + 7, p.y * f * 2.3, p.z * f * 2.3) * 0.35;

// distance from p to a polyline and how far along it the nearest point lies
function along(p, pts) {
  let best = 1e9, at = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2];
    const t = clamp(((p.x - a[0]) * abx + (p.y - a[1]) * aby + (p.z - a[2]) * abz) / (abx * abx + aby * aby + abz * abz));
    const d = Math.hypot(p.x - a[0] - abx * t, p.y - a[1] - aby * t, p.z - a[2] - abz * t);
    if (d < best) { best = d; at = (i + t) / (pts.length - 1); }
  }
  return [best, at];
}
function flat(x, y, pts) {
  return along({ x, y, z: 0 }, pts.map(([a, b]) => [a, b, 0]));
}

const CRACK = [
  [-0.140, 0.000, 0.103], [-0.140, 0.026, 0.094], [-0.140, 0.054, 0.098], [-0.133, 0.060, 0.096],
  [-0.108, 0.060, 0.105], [-0.082, 0.060, 0.098], [-0.050, 0.060, 0.112], [-0.020, 0.060, 0.108],
  [0.012, 0.060, 0.122], [0.042, 0.060, 0.119], [0.072, 0.060, 0.130],
];

function colour(t, P, N, fold, s, w, ao, px, py) {
  let c = [119, 114, 104];
  const mix = (to, k) => { k = clamp(k); c = c.map((v, i) => lerp(v, to[i], k)); };
  const mul = (k) => { c = c.map((v) => v * k); };
  const FILM = [68, 63, 53];
  const n1 = fbm(P, 18), n2 = fbm(P, 55);

  if (t.broken) {
    c = t.kind === "paw" ? [126, 121, 109] : [108, 101, 89];
    mul(0.9 + 0.2 * noise(P.x * 170, P.y * 170, P.z * 170) + 0.1 * (hash(px, py, 5) - 0.5));
    const st = noise(P.x * 230 + 31, P.y * 230, P.z * 230);
    mix([136, 130, 118], smooth(0.68, 0.76, st) * 0.55);
    mix([94, 86, 73], smooth(0.30, 0.20, st) * 0.55);
    mix(FILM, smooth(0.25, 0.7, ao) * 0.45);
    return c;
  }

  // the slow unevenness and the fine sandy grain
  mul(1 + (fbm(P, 11) - 0.5) * 0.11);
  const g = noise(P.x * 390, P.y * 390, P.z * 390) - 0.5;
  mul(1 + g * 0.135 + (hash(px >> 1, py >> 1, 9) - 0.5) * 0.065);

  if (t.kind === "lock" || t.kind === "mane") mul(0.975);

  // dark film held in the folds
  const lean = 0.82 + 0.36 * n2;
  const thigh = t.kind === "body" && P.z < 0.01 && P.y > 0.09;
  let film = smooth(0.13, 0.62, ao) * (thigh ? 0.28 : 0.78) * lean;
  if (t.kind === "lock") film = Math.max(film, smooth(0.30, 1.0, fold) * 0.66 * lean);
  else if (t.kind === "mane") film = Math.max(film, 0.42 * lean);
  else film = Math.max(film, smooth(0.15, 1.0, fold) * 0.45 * lean);
  // under the belly, the chin and the mane
  if (t.kind !== "plinth") film = Math.max(film, smooth(0.0, -0.75, N.y + (n1 - 0.5) * 0.5) * 0.62);
  mix(FILM, film);

  // damp rising from the foot
  const edge = 0.030 + (n1 - 0.5) * 0.040;
  if (t.kind === "plinth") mix([76, 72, 61], smooth(edge + 0.018, edge - 0.012, P.y) * 0.62);
  else mix([80, 75, 63], smooth(PLINTH + edge * 0.8 + 0.012, PLINTH, P.y) * 0.42);

  // faint grey-green low on the near side
  const side = smooth(-0.05, -0.13, P.x + (n1 - 0.5) * 0.06) * smooth(0.0, -0.8, N.x);
  const low = smooth(0.170, 0.02, P.y + (fbm(P, 30) - 0.5) * 0.10);
  mix([101, 109, 88], side * low * (0.16 + 0.18 * smooth(0.3, 0.75, n2)));

  const DARK = [55, 51, 43], PALE = [146, 141, 130];
  const groove = (d, width, k = 0.8) => mix(DARK, smooth(width, width * 0.25, d) * k);
  const lip = (d, width, k = 0.4) => mix(PALE, smooth(width, width * 0.2, d) * k);

  if (t.kind === "lock") {
    // carved strands running down each lock
    const tip = smooth(0.22, 0.48, s) * smooth(0.98, 0.72, s);
    const bend = w - 0.10 * Math.sin(s * 3.1);
    for (const off of [-0.34, 0.38]) {
      mix(DARK, smooth(0.13, 0.02, Math.abs(bend - off)) * tip * 0.55);
      mix(PALE, smooth(0.12, 0.02, Math.abs(bend - off - 0.17)) * tip * 0.30);
    }
  }

  if (t.kind === "paw") {
    const near = smooth(0.40, 0.72, s);
    const d = Math.abs(w - Math.round(w));
    if (w > 0.5 && w < Math.floor(w + 0.5) + 0.5) mix(DARK, smooth(0.14, 0.03, d) * near * 0.66);
    // claws
    const dt = Math.abs(w - Math.floor(w) - 0.5);
    mix([60, 55, 46], smooth(0.15, 0.06, dt) * smooth(0.91, 0.97, s) * smooth(1.12, 1.03, s) * 0.7);
  }

  const front = P.z > 0.17 && /face|muzzle|chin/.test(t.kind);
  if (front) {
    const x = Math.abs(P.x), y = P.y;
    if (t.kind === "muzzle") {
      // split upper lip
      groove(flat(x, y, [[0, 0.507], [0, 0.479]])[0], 0.0042, 0.85);
      // the closed mouth, one gentle curve
      groove(flat(x, y, [[0, 0.481], [0.010, 0.4755], [0.022, 0.4725], [0.035, 0.472], [0.048, 0.4715], [0.058, 0.469], [0.067, 0.463]])[0], 0.0055, 0.92);
      // whisker pores in three rows
      for (const [a, b] of [[0.017, 0.498], [0.029, 0.502], [0.041, 0.500], [0.022, 0.490], [0.034, 0.492], [0.045, 0.489]])
        groove(Math.hypot(x - a, y - b), 0.0032, 0.6);
    }
    // tear line running down beside the nose
    if (t.kind === "face") groove(flat(x, y, [[0.030, 0.550], [0.050, 0.532], [0.064, 0.514]])[0], 0.0034, 0.32);
  }

  if (t.kind === "nose") {
    const x = Math.abs(P.x), y = P.y;
    mix([78, 72, 62], 0.55);
    if (P.z > 0.272) {
      groove(flat(x, y, [[0.014, 0.513], [0.023, 0.517], [0.028, 0.525]])[0], 0.0062, 0.95);
      groove(flat(x, y, [[0, 0.516], [0, 0.503]])[0], 0.0030, 0.8);
    }
    lip(Math.abs(y - 0.533 + x * 0.12), 0.0040, 0.3);
  }

  if (P.z > 0.18 && (t.kind === "eye" || t.kind === "face")) {
    const x = Math.abs(P.x), y = P.y;
    if (t.kind === "eye") {
      mix([134, 129, 117], 0.45);
      // a faint drilled pupil under the upper lid
      mix([66, 61, 52], smooth(0.0068, 0.0032, Math.hypot(x - 0.048, y - 0.5615)) * 0.8);
    }
    // one soft dark line round the almond, heavier along the upper lid
    const ring = LID.map(([a, b]) => [a, b]);
    groove(flat(x, y, [...ring, ring[0]])[0], 0.0046, 0.72);
    groove(flat(x, y, ring.slice(0, 4))[0], 0.0052, 0.6);
  }

  if (t.kind === "ear") mix(FILM, smooth(0.4, 0.85, fold) * 0.45);

  if (t.kind === "tail" && s > 0.68) {
    // strands in the tuft
    const d = Math.abs((Math.atan2(P.y - 0.086, P.z - 0.066) * 1.6 + P.x * 18 + 20) % 1 - 0.5);
    mix(DARK, smooth(0.22, 0.05, d) * smooth(0.68, 0.8, s) * 0.45);
  }

  if (t.kind === "plinth") {
    // hairline crack from the near edge, thinning to nothing
    const wob = { x: P.x + (noise(P.x * 130, P.y * 130, P.z * 130) - 0.5) * 0.004, y: P.y,
      z: P.z + (noise(P.x * 95 + 9, P.y * 95, P.z * 95) - 0.5) * 0.007 };
    const [d, u] = along(wob, CRACK);
    const width = 0.0027 * Math.pow(1 - u, 0.6) + 0.0003;
    mix([162, 156, 143], smooth(width, width * 0.3, along({ x: wob.x, y: wob.y, z: wob.z - width * 1.3 }, CRACK)[0]) * 0.35 * (1 - u));
    mix([45, 41, 34], smooth(width * 1.25, width * 0.45, d) * (1 - smooth(0.85, 1.0, u)));
    // a little light on the worn top arris
    const rim = Math.max(Math.abs(P.x) - 0.132, Math.abs(P.z) - 0.302);
    mix(PALE, smooth(0.006, 0.0, Math.abs(rim)) * smooth(0.048, 0.056, P.y) * 0.25 * n2);
  }
  return c;
}

// Occlusion on a coarse lattice over each triangle, kept as it is worked out.
function shade(t, occl, l0, l1) {
  const [A, B, D] = t.v;
  if (!t.m) {
    t.m = Math.max(1, Math.ceil(Math.max(A.p.distanceTo(B.p), B.p.distanceTo(D.p), D.p.distanceTo(A.p)) / 0.011));
    t.cache = new Map();
  }
  const m = t.m;
  const lattice = (i, j) => {
    const k = i * 1000 + j;
    if (!t.cache.has(k)) {
      // pulled a touch inwards so that shared edges do not read as buried
      const a = (i / m) * 0.94 + 0.02, b = (j / m) * 0.94 + 0.02, c = 1 - a - b;
      const p = A.p.clone().multiplyScalar(a).addScaledVector(B.p, b).addScaledVector(D.p, c);
      const n = t.vn[0].clone().multiplyScalar(a).addScaledVector(t.vn[1], b).addScaledVector(t.vn[2], c).normalize();
      t.cache.set(k, occl(p, n));
    }
    return t.cache.get(k);
  };
  const x = l0 * m, y = l1 * m;
  const i = clamp(Math.floor(x), 0, m - 1), j = clamp(Math.floor(y), 0, m - 1 - i);
  const fx = x - i, fy = y - j;
  if (fx + fy <= 1 || i + j + 2 > m)
    return lattice(i, j) * (1 - fx - fy) + lattice(i + 1, j) * fx + lattice(i, j + 1) * fy;
  return lattice(i + 1, j + 1) * (fx + fy - 1) + lattice(i + 1, j) * (1 - fy) + lattice(i, j + 1) * (1 - fx);
}

const mixV = (a, b, c, l0, l1, l2) =>
  V(a.x * l0 + b.x * l1 + c.x * l2, a.y * l0 + b.y * l1 + c.y * l2, a.z * l0 + b.z * l1 + c.z * l2);

// The outermost point of the detailed lion on the line through P along N, no
// farther than `out` in front and `back` behind; or else the nearest point.
const _t = new THREE.Triangle(), _q = V(0, 0, 0), _b = V(0, 0, 0);
function find(P, N, list, out, back, spare) {
  let best = -1e9, hit = null;
  for (const o of list) {
    if (o.n.dot(N) < 0.05) continue;
    const { a, e1, e2 } = o.ray;
    const hx = N.y * e2.z - N.z * e2.y, hy = N.z * e2.x - N.x * e2.z, hz = N.x * e2.y - N.y * e2.x;
    const det = e1.x * hx + e1.y * hy + e1.z * hz;
    if (Math.abs(det) < 1e-12) continue;
    const sx = P.x - a.x, sy = P.y - a.y, sz = P.z - a.z;
    const u = (sx * hx + sy * hy + sz * hz) / det;
    if (u < -0.001 || u > 1.001) continue;
    const qx = sy * e1.z - sz * e1.y, qy = sz * e1.x - sx * e1.z, qz = sx * e1.y - sy * e1.x;
    const v = (N.x * qx + N.y * qy + N.z * qz) / det;
    if (v < -0.001 || u + v > 1.001) continue;
    const d = (e2.x * qx + e2.y * qy + e2.z * qz) / det;
    if (d > out || d < -back || d < best) continue;
    best = d; hit = [o, 1 - u - v, u, v];
  }
  if (hit) return hit;
  let near = 1e9;
  for (const o of list) {
    if (o.n.dot(N) < -0.2 || (spare && o.kind !== spare)) continue;
    _t.set(o.v[0].p, o.v[1].p, o.v[2].p);
    _t.closestPointToPoint(P, _q);
    const d = _q.distanceToSquared(P);
    if (d < near) { near = d; _t.getBarycoord(_q, _b); hit = [o, _b.x, _b.y, _b.z]; }
  }
  return hit;
}

// from P to the nearest point of a line of points
function nearest(P, pts) {
  let best = null;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = V(...pts[i]), ab = V(...pts[i + 1]).sub(a);
    const v = a.addScaledVector(ab, clamp(P.clone().sub(a).dot(ab) / ab.lengthSq())).sub(P);
    if (!best || v.lengthSq() < best.lengthSq()) best = v;
  }
  return best;
}
// where each haunch meets the flank
const FLANK = [[0.098, 0.300, -0.095], [0.102, 0.272, -0.052], [0.102, 0.235, -0.028], [0.102, 0.190, -0.014], [0.102, 0.150, -0.011], [0.102, 0.108, -0.018], [0.100, 0.076, -0.042], [0.098, 0.056, -0.070]];

function paint(detailed) {
  const sheet = () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = TEX;
    const ctx = canvas.getContext("2d");
    return { canvas, ctx, img: ctx.createImageData(TEX, TEX) };
  };
  const cs = sheet(), ns = sheet();
  const d = cs.img.data, e = ns.img.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = 112; d[i + 1] = 107; d[i + 2] = 97; d[i + 3] = 255;
    e[i] = e[i + 1] = 128; e[i + 2] = e[i + 3] = 255;
  }
  const rank = new Uint8Array(TEX * TEX);
  const low = tris;
  tris = low.concat(LIDS.flatMap((p) => p.slice(2).map((c, i) => ({ v: [p[0], p[i + 1], c].map((a) => C(V(a.x, PLINTH + 0.006, a.z))) }))));
  const occlLow = occluder();
  tris = detailed;
  const occlHigh = occluder();
  tris = low;
  for (const o of detailed) {
    o.ray = { a: o.v[0].p, e1: o.v[1].p.clone().sub(o.v[0].p), e2: o.v[2].p.clone().sub(o.v[0].p) };
    o.box = new THREE.Box3().setFromPoints(o.v.map((c) => c.p));
  }

  for (const t of tris) {
    const [a, b, c] = t.uv;
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 1e-6) continue;
    const [A, B, D] = t.v;
    const bake = BAKE[t.name];
    let list = null;
    if (bake) {
      const box = new THREE.Box3().setFromPoints(t.v.map((q) => q.p)).expandByScalar(0.035);
      list = detailed.filter((o) => bake.from.test(o.kind) && o.box.intersectsBox(box));
      if (!list.length) list = null;
    }
    // the frame the renderer will build from the texture coordinates
    const q0 = B.p.clone().sub(A.p), q1 = D.p.clone().sub(A.p);
    const s0 = [b[0] - a[0], b[1] - a[1]], s1 = [c[0] - a[0], c[1] - a[1]];
    const hand = Math.sign(s0[0] * s1[1] - s0[1] * s1[0]);
    // write the normal M where the shell's own normal is N
    const lean = (at, N, M) => {
      const r1 = q1.clone().cross(N), r0 = N.clone().cross(q0);
      const T = r1.clone().multiplyScalar(s0[0]).addScaledVector(r0, s1[0]).multiplyScalar(hand);
      const U = r1.multiplyScalar(s0[1]).addScaledVector(r0, s1[1]).multiplyScalar(hand);
      const k = 1 / Math.sqrt(Math.max(T.lengthSq(), U.lengthSq()));
      T.multiplyScalar(k); U.multiplyScalar(k);
      const tt = T.dot(T), uu = U.dot(U), tu = T.dot(U), mt = M.dot(T), mu = M.dot(U), dd = tt * uu - tu * tu;
      const m = V((mt * uu - mu * tu) / dd, (mu * tt - mt * tu) / dd, Math.max(0.12, M.dot(N))).normalize();
      e[at * 4] = 127.5 + 127.5 * m.x; e[at * 4 + 1] = 127.5 - 127.5 * m.y; e[at * 4 + 2] = 127.5 + 127.5 * m.z;
    };
    // toes run straight back, so the paws are looked at without leaning sideways
    const straight = t.name === "paws" && Math.abs(t.n.x) < 0.75;

    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - 3));
    const x1 = Math.min(TEX - 1, Math.ceil(Math.max(a[0], b[0], c[0]) + 3));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - 3));
    const y1 = Math.min(TEX - 1, Math.ceil(Math.max(a[1], b[1], c[1]) + 3));
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const x = px + 0.5, y = py + 0.5;
      let l0 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den;
      let l1 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den;
      let l2 = 1 - l0 - l1;
      const inside = l0 >= -1e-4 && l1 >= -1e-4 && l2 >= -1e-4;
      const at = py * TEX + px;
      if (!inside) {
        if (rank[at]) continue;
        l0 = Math.max(0, l0); l1 = Math.max(0, l1); l2 = Math.max(0, l2);
        const s = l0 + l1 + l2; l0 /= s; l1 /= s; l2 /= s;
        const qx = a[0] * l0 + b[0] * l1 + c[0] * l2, qy = a[1] * l0 + b[1] * l1 + c[1] * l2;
        if (Math.hypot(qx - x, qy - y) > 3.2) continue;
      }
      if (rank[at] === 2) continue;
      const P = mixV(A.p, B.p, D.p, l0, l1, l2);
      const N = mixV(t.vn[0], t.vn[1], t.vn[2], l0, l1, l2).normalize();
      let col;
      const hit = list && find(P, straight ? V(N.x * 0.15, N.y, N.z).normalize() : N, list, bake.out, bake.back, bake.spare);
      if (hit) {
        const [o, k0, k1, k2] = hit, [E, F, G] = o.v;
        const M = mixV(o.vn[0], o.vn[1], o.vn[2], k0, k1, k2).normalize();
        const w = (g) => E[g] * k0 + F[g] * k1 + G[g] * k2;
        const Q = mixV(E.p, F.p, G.p, k0, k1, k2);
        // the edge of the face used to dive into the mane: less dark now that it shows
        const e0 = o.kind === "face" ? smooth(0.135, 0.165, Q.z) : 1;
        let ao = shade(o, occlHigh, k0, k1) * lerp(0.45, 1, e0);
        // over the forelegs the detailed mane is black where it was buried in the leg:
        // plain grey there, with one soft shadow towards the edge
        const over = t.name === "mane" ? smooth(0.375, 0.345, P.y) * smooth(0.040, 0.055, Math.abs(P.x)) * smooth(0.060, 0.080, P.z) : 0;
        if (over) ao = lerp(ao, 0.16 + 0.24 * smooth(0.335, 0.285, P.y), over);
        col = colour(o, Q, M, w("fold") * e0, w("s"), w("w"), ao, px, py);
        lean(at, N, M);
      } else {
        const w = (g) => A[g] * l0 + B[g] * l1 + D[g] * l2;
        col = colour(t, P, N, w("fold"), w("s"), w("w"), shade(t, occlLow, l0, l1), px, py);
        if (!hit) { e[at * 4] = e[at * 4 + 1] = 128; e[at * 4 + 2] = 255; }
        if (t.name === "body") {
          // one soft, wide curve where the haunch meets the flank; the rest stays smooth
          const g = nearest(V(Math.abs(P.x), P.y, P.z), FLANK), h = g.length();
          const fade = smooth(0.300, 0.215, P.y) * smooth(0.060, 0.090, Math.abs(P.x));
          if (Math.sign(P.x) < 0) g.x = -g.x;
          const f = smooth(0, 0.022, h) * smooth(0.055, 0.022, h) * 0.26 * fade;
          if (f > 0.002) lean(at, N, N.clone().addScaledVector(g, f / h).normalize());
          col = col.map((v, i) => lerp(v, [72, 67, 57][i], smooth(0.040, 0, h) * fade * 0.42));
        }
      }
      d[at * 4] = col[0]; d[at * 4 + 1] = col[1]; d[at * 4 + 2] = col[2];
      rank[at] = inside ? 2 : 1;
    }
  }
  return [cs, ns].map(({ canvas, ctx, img }, i) => {
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    if (!i) tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = false;
    tex.anisotropy = 8;
    return tex;
  });
}

/* ------------------------------------------------------- the light shell */

// Which detailed parts each part of the shell is baked from, and how far in
// front of and behind the shell to look. Parts not named here are painted directly.
const BAKE = {
  mane: { from: /lock|mane/, out: 0.030, back: 0.030, spare: "mane" },
  head: { from: /face|muzzle|nose|chin|eye/, out: 0.014, back: 0.024 },
  paws: { from: /paw/, out: 0.016, back: 0.024 },
  ears: { from: /ear/, out: 0.012, back: 0.030 },
  tail: { from: /tail/, out: 0.014, back: 0.020 },
};
const SOFT = { plinth: 30, body: 80, legs: 89, paws: 80, tail: 80, mane: 89, head: 89, ears: 55 };

// where the body and the paws stand on the plinth: no light gets in under them
const LIDS = [];
// triangles nothing can see, by their middles in mm
const HIDDEN = [[-35, 286, 106], [35, 286, 106], [-118, 76, 31], [-118, 86, 26], [-108, 70, 37], [-98, 81, 44], [-47, 339, 19], [26, 395, -9]];

const begin = (n, k) => { part++; name = n; kind = k; };
// both halves of something mirrored: each face is three named corners
function mirrored(points, faces, inside) {
  for (const s of [1, -1]) {
    const at = (k) => { const [x, y, z] = points[k]; return C(V(s * x, y, z)); };
    for (const f of faces.trim().split(/\s+/)) {
      const [a, b, c] = f.split("-");
      triIn(at(a), at(b), at(c), inside);
    }
  }
}
// a strip between two open rows with different numbers of corners
function strip(a, b, inside, key = (c, i, n) => i / (n - 1)) {
  const ka = a.map((c, i) => key(c, i, a.length)), kb = b.map((c, i) => key(c, i, b.length));
  for (let i = 0, j = 0; i < a.length - 1 || j < b.length - 1;) {
    if (j === b.length - 1 || (i < a.length - 1 && ka[i] + ka[i + 1] <= kb[j] + kb[j + 1])) triIn(a[i], a[++i], b[j], inside);
    else triIn(b[j], b[++j], a[i], inside);
  }
}

// torso and haunches in one skin, open where it sits on the plinth
function lowBody() {
  begin("body", "body");
  const P = {
    u: [0, 0.057, -0.236], v: [0, 0.150, -0.277], s1: [0, 0.262, -0.240], s2: [0, 0.328, -0.140], s3: [0, 0.402, -0.060], s4: [0, 0.465, 0.004],
    A: [0.104, 0.299, -0.128], B: [0.107, 0.266, -0.060], C: [0.107, 0.190, -0.020], D: [0.107, 0.110, -0.022], E: [0.104, 0.057, -0.078],
    F: [0.104, 0.057, -0.205], G: [0.104, 0.160, -0.246], H: [0.101, 0.274, -0.198],
    a: [0.131, 0.254, -0.125], b: [0.133, 0.188, -0.056], c: [0.132, 0.106, -0.082], d: [0.132, 0.104, -0.178], e: [0.131, 0.206, -0.206],
    t3: [0.067, 0.369, -0.048], m3: [0.090, 0.275, -0.010], l3: [0.067, 0.181, 0.028], b3: [0, 0.148, 0.041], w: [0, 0.060, -0.088],
    t4: [0.080, 0.426, 0.030], m4: [0.097, 0.334, 0.075], l4: [0.073, 0.236, 0.108], b4: [0, 0.203, 0.126], b5: [0, 0.292, 0.180],
  };
  const c = V(0, 0.17, -0.12);
  mirrored(P, `A-B-a B-C-b B-b-a C-D-b D-c-b D-E-c E-F-d E-d-c F-G-d G-e-d G-H-e H-A-a H-a-e a-b-c a-c-d a-d-e
    u-F-v F-G-v H-s1-v G-H-v s1-H-A s1-A-s2 s2-A-B s2-t3-s3 s2-B-t3 B-m3-t3 B-C-m3 C-l3-m3 C-D-l3 D-E-w`, c);
  LIDS.push(["u", "F", "E", "w"].map((k) => V(...P[k])), ["u", "F", "E", "w"].map((k) => V(...P[k]).multiply(V(-1, 1, 1))));
  mirrored(P, "D-w-l3 w-b3-l3 s3-t3-t4 s3-t4-s4 t3-m3-m4 t3-m4-t4 m3-l3-l4 m3-l4-m4 l3-b3-b4 l3-b4-l4 b4-b5-l4 l4-b5-m4", V(0, 0.30, 0.02));
}

function lowLeg(side) {
  begin("legs", "body");
  const rows = [[0.052, 0.316, 0.104, 0.030, 0.027], [0.067, 0.226, 0.178, 0.0415, 0.053], [0.069, 0.088, 0.196, 0.0295, 0.034]];
  const rings = rows.map(([x, y, z, rx, rz]) => Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    return C(V(side * x + rx * Math.sin(a), y, z + rz * Math.cos(a)));
  }));
  for (let i = 0; i < 2; i++) band(rings[i], rings[i + 1], centre(rings[i]).add(centre(rings[i + 1])).multiplyScalar(0.5));
}

// the toes are baked: one corner at each tip
function lowPaw(cx, zb, zf, hw, h, chip) {
  begin("paws", "paw");
  const P = (f, y, z) => C(V(cx + f * hw, PLINTH + y * h, z), 0, clamp((z - zb) / (zf - zb)), (f + 1) * 1.5);
  const foot = [P(-1.02, 0, zf - 0.022), P(0, 0, zf - 0.003), P(1.02, 0, zf - 0.022)];
  const toe = [P(-1, 0.38, zf - 0.020), P(-0.65, 0.60, zf - 0.002), P(0, 0.67, zf), P(0.65, 0.60, zf - 0.002), P(1, 0.38, zf - 0.020)];
  if (chip) { toe[1].p.z -= 0.022; toe[1].p.y -= 0.006; foot[0].p.z -= 0.004; }
  const top = [P(-1, 0.58, zf - 0.037), P(-0.55, 0.94, zf - 0.029), P(0.55, 0.94, zf - 0.029), P(1, 0.58, zf - 0.037)];
  const heel = [P(-0.66, 0.66, zb), P(0.66, 0.66, zb)], base = [P(-0.82, 0, zb), P(0.82, 0, zb)];
  // the shading ignores the toes: the baked normals bring them back
  const lean = (row, y, z, k) => row.forEach((c) => { const f = (c.p.x - cx) / hw; c.soft = V(f * k, y, z).normalize(); });
  lean(foot, 0.05, 0.9, 0.45); lean(toe, 0.5, 0.8, 0.45); lean(top, 0.9, 0.4, 0.35);
  const mid = V(cx, PLINTH + h * 0.25, lerp(zb, zf, 0.6)), x = (c) => c.p.x;
  LIDS.push([foot[0], foot[1], foot[2], base[1], base[0]].map((c) => c.p));
  strip(foot, toe, mid, x);
  strip(toe, top, mid, x);
  strip(top, heel, mid, x);
  for (const [i, j, k, l] of [[0, 0, 0, 0], [2, toe.length - 1, 3, 1]]) {
    triIn(base[l], foot[i], toe[j], mid); triIn(base[l], toe[j], top[k], mid); triIn(base[l], top[k], heel[l], mid);
  }
  if (h > 0.06) { triIn(base[0], base[1], heel[1], mid); triIn(base[0], heel[1], heel[0], mid); }
}

// four corners round, open underneath where it lies on the plinth
function lowTail() {
  begin("tail", "tail");
  const path = [[-0.012, 0.108, -0.255, 0.019], [-0.092, 0.079, -0.248, 0.019], [-0.129, 0.077, -0.170, 0.018],
    [-0.129, 0.077, 0.010, 0.0165], [-0.105, 0.092, 0.060, 0.032], [-0.064, 0.086, 0.069, 0.026]];
  const rings = path.map(([x, y, z, r], i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(5, i + 1)];
    const u = V(b[2] - a[2], 0, a[0] - b[0]).normalize();
    return [[1.0, -0.4], [0.1, 1], [-1.0, 0.1], [-0.65, -1]].map(([k, l], j) =>
      C(V(x, y + l * r, z).addScaledVector(u, k * r), 0, i / 5, j / 5));
  });
  for (let i = 0; i < 5; i++) band(rings[i], rings[i + 1], centre(rings[i]).add(centre(rings[i + 1])).multiplyScalar(0.5).add(V(0, -0.012, 0)), false);
  const tip = C(V(-0.026, 0.070, 0.064), 0, 1, 0);
  for (let i = 0; i < 3; i++) triIn(rings[5][i], rings[5][i + 1], tip, V(-0.064, 0.070, 0.066));
}

// One skin over the locks. Every lock gives a corner where it stands out most,
// and those that make the outline a second one tucked in just under the tip.
function lowMane() {
  begin("mane", "mane");
  const pts = [];
  const add = (p, a = Math.atan2(p.x, p.z - 0.1)) => {
    const r = p.y > 0.605 ? (Math.hypot(p.x, p.z - 0.1) / 0.09) * Math.exp(0.045 / 0.115) : Math.exp((0.65 - p.y) / 0.115);
    pts.push({ c: C(p, 0.6), a, x: r * Math.sin(a), y: r * Math.cos(a) });
  };
  for (const l of LOCKS) {
    const g = Math.abs(l.a);
    if (l.y < 0.43 && g > 2) continue; // buried in the back
    add(l.at(g > 0.5 ? 0.92 : 0.80, 0.10, l.broken ? 0.002 : l.lift * (g > 0.5 ? 1.15 : 0.95)));
    if (g > 0.55 && !l.broken && !(l.y < 0.43 && g > 1.5)) add(l.at(1.03, 0.12, l.y < 0.40 || (g > 2.4 && l.y < 0.55) ? -0.013 : -0.002));
  }
  // forelocks and crown
  for (const [x, y, z] of [[-0.047, 0.606, 0.160], [0, 0.612, 0.174], [0.048, 0.606, 0.160], [-0.060, 0.633, 0.130], [0.004, 0.641, 0.134], [0.060, 0.633, 0.130], [-0.030, 0.624, 0.140], [0.031, 0.624, 0.140],
    [-0.048, 0.620, 0.056], [0.048, 0.620, 0.056], [-0.090, 0.605, 0.110], [0.090, 0.605, 0.110]]) add(V(x, y, z));
  // tucked in behind the face, and under the chest
  for (const s of [-1, 1]) for (const [y, a, o] of [[0.570, 0.82, 0.003], [0.505, 0.82, 0.003], [0.438, 0.80, 0.009]])
    add(maneAt(y, s * a).addScaledVector(maneNormal(y, s * a), o));
  for (const s of [-1, 1]) add(maneAt(0.470, s * 1.25).addScaledVector(maneNormal(0.470, s * 1.25), 0.003));
  add(V(0, 0.440, 0.165));
  add(V(0, 0.238, 0.150));
  for (const [a, b, c] of delaunay(pts)) {
    const m = mid3(a.c, b.c, c.c), g = Math.abs(Math.atan2(m.x, m.z - 0.1));
    if (g < 0.74 && m.y > 0.455 && m.y < 0.605) continue;
    const n = b.c.p.clone().sub(a.c.p).cross(c.c.p.clone().sub(a.c.p));
    if (n.length() / 2 < 1e-6) continue;
    tri(a.c, b.c, c.c, n);
  }
}
function delaunay(pts) {
  const far = [{ x: -4000, y: -4000 }, { x: 4000, y: -4000 }, { x: 0, y: 6000 }];
  let list = [far];
  for (const p of pts) {
    const bad = list.filter(([a, b, c]) => {
      const ax = a.x - p.x, ay = a.y - p.y, bx = b.x - p.x, by = b.y - p.y, cx = c.x - p.x, cy = c.y - p.y;
      return (ax * ax + ay * ay) * (bx * cy - cx * by) - (bx * bx + by * by) * (ax * cy - cx * ay) + (cx * cx + cy * cy) * (ax * by - bx * ay) > 0;
    });
    const edges = bad.flatMap(([a, b, c]) => [[a, b], [b, c], [c, a]]);
    list = list.filter((t) => !bad.includes(t));
    for (const [a, b] of edges) if (!edges.some(([c, d]) => c === b && d === a)) list.push([a, b, p]);
  }
  // seen from outside, the other way round when the map is seen from above
  return list.filter((t) => !t.some((q) => far.includes(q))).map(([a, b, c]) => (MAPFLIP ? [a, c, b] : [a, b, c]));
}
const MAPFLIP = true;

// skull, muzzle, nose and chin in one skin; the eyes, nostrils and mouth are baked
function lowHead() {
  begin("head", "face");
  const P = {
    f0: [0, 0.619, 0.174], f1: [0.060, 0.608, 0.158], f2: [0.072, 0.594, 0.112],
    b0: [0, 0.590, 0.216], b1: [0.045, 0.588, 0.225], b2: [0.075, 0.576, 0.206], b3: [0.096, 0.552, 0.116],
    m0: [0, 0.563, 0.219], m1: [0.032, 0.559, 0.213], c1: [0.073, 0.522, 0.199], c2: [0.098, 0.508, 0.114], j1: [0.066, 0.466, 0.184], j2: [0.078, 0.446, 0.114],
    a1: [0, 0.545, 0.262], a2: [0.030, 0.541, 0.262], a3: [0.054, 0.524, 0.262], a4: [0.063, 0.499, 0.260], a5: [0.054, 0.471, 0.262], a6: [0.029, 0.461, 0.263], a7: [0, 0.473, 0.264],
    n0: [0, 0.535, 0.292], n1: [0.037, 0.529, 0.284], n2: [0, 0.503, 0.292],
    l1: [0.050, 0.499, 0.280], l2: [0.037, 0.472, 0.281], l3: [0, 0.479, 0.281], pad: [0.027, 0.494, 0.294],
    k0: [0, 0.456, 0.253], k1: [0.025, 0.453, 0.243], q0: [0, 0.430, 0.236], q1: [0.032, 0.431, 0.220],
    x1: [0.054, 0.448, 0.176], t0: [0, 0.424, 0.158], t1: [0.046, 0.430, 0.150],
  };
  const c = V(0, 0.52, 0.14);
  mirrored(P, `f0-b0-b1 f0-b1-f1 f1-b1-b2 f1-b2-f2 b2-b3-f2 b0-m0-m1 b0-m1-b1 b1-m1-c1 b1-c1-b2 b2-c1-b3 c1-c2-b3 c1-j1-c2 j1-j2-c2 j1-x1-j2 x1-t1-j2`, c);
  mirrored(P, `m0-a1-a2 m0-a2-m1 m1-a2-a3 m1-a3-c1 c1-a3-a4 c1-a4-j1 a4-a5-j1`, V(0, 0.50, 0.20));
  mirrored(P, `a1-n0-n1 a1-n1-a2 a2-n1-a3 a3-n1-l1 a3-l1-a4 a4-l1-l2 a4-l2-a5 a5-l2-a6 a6-l2-l3 a6-l3-a7 n0-n2-n1 n1-n2-pad n1-pad-l1 l1-pad-l2 l2-pad-l3 l3-pad-n2`, V(0, 0.50, 0.25));
  mirrored(P, `a5-x1-j1 a5-a6-x1 a6-k1-x1 a6-a7-k1 a7-k0-k1`, V(0, 0.500, 0.20));
  mirrored(P, `k0-q0-k1 k1-q0-q1 k1-q1-x1 q0-t0-q1 q1-t0-t1 q1-t1-x1`, V(0, 0.452, 0.19));
}

function lowEar(side, broken) {
  begin("ears", "ear");
  const base = V(side * 0.101, 0.565, 0.146);
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, side * 0.38, -side * 0.62, "YXZ"));
  const P = ([u, v, d]) => C(V(u, v, d).applyQuaternion(q).add(base));
  const inside = V(0, 0.010, -0.006).applyQuaternion(q).add(base);
  if (broken) {
    const f = [[-0.033, -0.006, 0.010], [-0.033, 0.020, 0.010], [0.032, 0.018, 0.010], [0.033, -0.006, 0.010]].map(P);
    const b = [[-0.029, -0.006, -0.016], [-0.029, 0.018, -0.016], [0.028, 0.016, -0.016], [0.029, -0.006, -0.016]].map(P);
    band(f, b, inside, false);
    for (const r of [f, b]) { triIn(r[0], r[1], r[2], inside); triIn(r[0], r[2], r[3], inside); }
  } else {
    const f = [[-0.033, -0.006, 0.010], [-0.035, 0.024, 0.010], [-0.016, 0.045, 0.010], [0.016, 0.045, 0.010], [0.035, 0.024, 0.010], [0.033, -0.006, 0.010]].map(P);
    const cup = P([0, 0.012, -0.004]), b = [[-0.028, -0.006, -0.016], [-0.020, 0.040, -0.016], [0.020, 0.040, -0.016], [0.028, -0.006, -0.016]].map(P);
    const front = V(0, 0, 1).applyQuaternion(q);
    for (let i = 0; i < 6; i++) tri(f[i], f[(i + 1) % 6], cup, front);
    strip(f, b, inside);
    triIn(b[0], b[1], b[2], inside); triIn(b[0], b[2], b[3], inside);
  }
}

/* ----------------------------------------------------------------- build */

export default function make(step) {
  if (step) return null;

  // the detailed lion, for baking only
  tris = [];
  LOCKS.length = LIDS.length = part = 0;
  name = "";
  plinth();
  torso();
  for (const s of [-1, 1]) {
    frontLeg(s);
    haunch(s);
    paw(s * 0.070, 0.160, 0.294, 0.044, 0.064, 3, s === -1 ? 0 : -1, true);
    paw(s * 0.092, -0.100, 0.046, 0.029, 0.050, 3);
  }
  tail();
  mane();
  skull();
  muzzle();
  nose();
  chin();
  eyes();
  ear(-1, true);
  ear(1, false);
  normals();
  const detailed = tris;

  // the shell
  tris = [];
  name = "plinth"; plinth();
  lowBody();
  for (const s of [-1, 1]) {
    lowLeg(s);
    lowPaw(s * 0.070, 0.160, 0.294, 0.044, 0.064, s === -1);
    lowPaw(s * 0.092, -0.100, 0.046, 0.029, 0.050, false);
  }
  lowTail();
  lowMane();
  lowHead();
  lowEar(-1, true);
  lowEar(1, false);
  tris = tris.filter((t) => { const m = mid3(...t.v).multiplyScalar(1000); return !HIDDEN.some(([x, y, z]) => Math.hypot(m.x - x, m.y - y, m.z - z) < 1.5); });
  normals(SOFT);
  atlas();
  const [map, normalMap] = paint(detailed);

  const material = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.93, metalness: 0 });
  material.normalScale.set(1, -1); // the picture follows the GLB convention
  const lion = new THREE.Group();
  lion.name = "stone lion";
  lion.rotation.y = TURN;
  for (const n of Object.keys(SOFT)) {
    const pos = [], nor = [], uv = [], index = [], seen = new Map();
    for (const t of tris) if (t.name === n) for (let i = 0; i < 3; i++) {
      const p = t.v[i].p, m = t.vn[i], w = [t.uv[i][0] / TEX, t.uv[i][1] / TEX];
      const k = [p.x, p.y, p.z, m.x, m.y, m.z, ...w].map((v) => v.toFixed(4)).join();
      if (!seen.has(k)) { seen.set(k, seen.size); pos.push(p.x, p.y, p.z); nor.push(m.x, m.y, m.z); uv.push(...w); }
      index.push(seen.get(k));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(index);
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = n;
    lion.add(mesh);
  }
  const group = new THREE.Group();
  group.name = "stone lion";
  group.add(lion);
  return group;
}
