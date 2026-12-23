import * as THREE from "three";

// A wind-packed tangle: one low mat of flood trash with loose grass at its edges, seven snapped sticks, a plank end with
// a bent nail, a loop of cable and a snagged rag of blue-grey plastic.
// Every part is painted from its 3D position, so the mud and silt line stay flat.

const TIDE = 0.138;          // top of the caked mud, a third of the height
const SIZE = 1024;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- noise ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  return L(
    L(L(hash(xi, yi, zi), hash(xi + 1, yi, zi), fx), L(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), fx), fy),
    L(L(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), fx), L(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), fx), fy),
    fz) * 2 - 1;
}
const nz = (p, s, o = 0) => noise(p.x / s + o, p.y / s + o * 1.7, p.z / s - o);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; return c; };
const mul = (c, k) => { c[0] *= k; c[1] *= k; c[2] *= k; return c; };

// ---------- charts: triangles with 3D points and flat 2D coordinates ----------
const charts = [];
function chart(kind, density = 1, info = {}) {
  const c = { kind, density, info, tris: [] };
  charts.push(c);
  return c;
}
// p: three Vector3, q: three [u, v] in metres
const tri = (c, p, q, group) => c.tris.push({ p, q, group, uv: null, n: null });

// ---------- the matted core ----------
// A low soft dome: the slope thins out at the foot, nothing undercuts.
const SIDES = 18;
const FOOT = [1.02, 0.95, 1.07, 0.98, 0.92, 1.03, 0.97, 1.06, 0.94, 1.00, 0.93, 1.05, 0.96, 1.08, 0.94, 1.04, 0.98, 0.93];
// share of the foot radius, height, drift downwind side to windward
const PROFILE = [[1.00, 0.000, 0.000], [0.84, 0.042, -0.003], [0.67, 0.118, -0.010], [0.46, 0.188, -0.018], [0.23, 0.236, -0.026]];
const RX = 0.405, RZ = 0.290;
const ring = [];
let PEAK;
const coreTris = [];
function buildCore() {
  const rand = rng(5);
  ring.length = 0;
  PEAK = V(-0.035, 0.252, -0.006);
  PROFILE.forEach(([scale, y, shift], k) => {
    const row = [];
    for (let i = 0; i < SIDES; i++) {
      const a = (i / SIDES) * Math.PI * 2;
      const r = scale * FOOT[i] * (k ? 1 + (rand() - 0.5) * 0.06 : 1);
      row.push(V(Math.cos(a) * RX * r + shift, k ? y + (rand() - 0.5) * 0.018 : 0, Math.sin(a) * RZ * r));
    }
    ring.push(row);
  });
  const c = chart("mat", 1.15);
  const plan = (p) => [p.x, p.z];
  const add = (a, b, d) => { tri(c, [a, b, d], [a, b, d].map(plan), "mat"); coreTris.push([a, b, d]); };
  for (let k = 0; k < PROFILE.length - 1; k++) {
    for (let i = 0; i < SIDES; i++) {
      const j = (i + 1) % SIDES;
      const a = ring[k][i], b = ring[k + 1][i], d = ring[k][j], e = ring[k + 1][j];
      if (a.distanceTo(e) < b.distanceTo(d)) { add(a, b, e); add(a, e, d); } else { add(a, b, d); add(b, e, d); }
    }
  }
  const top = ring[PROFILE.length - 1];
  for (let i = 0; i < SIDES; i++) add(top[i], PEAK, top[(i + 1) % SIDES]);
  // smooth normals over the whole dome
  const normals = new Map();
  for (const t of c.tris) {
    const n = t.p[1].clone().sub(t.p[0]).cross(t.p[2].clone().sub(t.p[0]));
    for (const p of t.p) normals.set(p, (normals.get(p) || V(0, 0, 0)).add(n));
  }
  for (const n of normals.values()) n.normalize();
  for (const t of c.tris) t.vn = t.p.map((p) => normals.get(p));
  // the face it rests on shares the mat's paint
  const outline = ring[0].map((p) => new THREE.Vector2(p.x, p.z));
  for (const ids of THREE.ShapeUtils.triangulateShape(outline, [])) {
    const p = ids.map((i) => ring[0][i]);
    if (p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).y > 0) p.reverse();
    tri(c, p, p.map(plan), "under");
  }
}
function coreHeight(x, z) {
  for (const [a, b, c] of coreTris) {
    const det = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / det;
    const v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / det;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) return a.y * u + b.y * v + c.y * (1 - u - v);
  }
  return 0;
}

// ---------- round pieces: sticks, cable, nail ----------
function tube(kind, pts, radii, sides, { cap = false, jag = 0, seed = 1, closedTip = false } = {}) {
  const rand = rng(seed * 977);
  const n = pts.length;
  const tang = pts.map((p, k) => pts[Math.min(n - 1, k + 1)].clone().sub(pts[Math.max(0, k - 1)]).normalize());
  let normal = Math.abs(tang[0].y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0);
  const rings = [], len = [0];
  for (let k = 0; k < n; k++) {
    if (k) len.push(len[k - 1] + pts[k].distanceTo(pts[k - 1]));
    normal = normal.clone().addScaledVector(tang[k], -normal.dot(tang[k])).normalize();
    const side = tang[k].clone().cross(normal);
    const r = [];
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * Math.PI * 2;
      const dir = normal.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a));
      const p = pts[k].clone().addScaledVector(dir, radii[k]);
      if (k === n - 1 && jag) p.addScaledVector(tang[k], (rand() - 0.35) * jag);
      r.push({ p, dir });
    }
    rings.push(r);
  }
  const c = chart(kind, 1, { length: len[n - 1], seed });
  const girth = (Math.PI * 2 * Math.max(...radii));
  for (let k = 0; k < n - 1; k++) {
    for (let j = 0; j < sides; j++) {
      const j2 = (j + 1) % sides;
      const a = rings[k][j], b = rings[k][j2], d = rings[k + 1][j2], e = rings[k + 1][j];
      const u0 = (j / sides) * girth, u1 = ((j + 1) / sides) * girth;
      tri(c, [a.p, b.p, d.p], [[len[k], u0], [len[k], u1], [len[k + 1], u1]], kind);
      c.tris.at(-1).vn = [a.dir, b.dir, d.dir];
      tri(c, [a.p, d.p, e.p], [[len[k], u0], [len[k + 1], u1], [len[k + 1], u0]], kind);
      c.tris.at(-1).vn = [a.dir, d.dir, e.dir];
    }
  }
  if (cap) {
    const end = rings[n - 1], R = radii[n - 1];
    const e = chart("end", 1, { seed });
    for (let j = 1; j < sides - 1; j++) {
      const ids = [0, j, j + 1];
      tri(e, ids.map((i) => end[i].p), ids.map((i) => [R + R * Math.cos((i / sides) * 6.283), R + R * Math.sin((i / sides) * 6.283)]), "end");
    }
  }
}

const STICKS = [
  // inside the heap -> elbow -> snapped tip
  { p: [V(-0.17, 0.155, 0.055), V(-0.335, 0.165, 0.125), V(-0.470, 0.238, 0.142)], r: [0.022, 0.018, 0.013], s: 4 },
  { p: [V(-0.085, 0.215, -0.040), V(-0.140, 0.335, -0.072), V(-0.118, 0.412, -0.150)], r: [0.020, 0.016, 0.011], s: 4 },
  { p: [V(0.110, 0.190, -0.040), V(0.305, 0.222, -0.045), V(0.468, 0.318, -0.112)], r: [0.023, 0.018, 0.012], s: 4 },
  { p: [V(0.060, 0.170, 0.075), V(0.215, 0.285, 0.175), V(0.425, 0.322, 0.232)], r: [0.020, 0.016, 0.011], s: 4 },
  { p: [V(0.120, 0.180, -0.010), V(-0.070, 0.292, -0.105), V(-0.290, 0.245, -0.340)], r: [0.019, 0.015, 0.010], s: 4 },
  { p: [V(-0.035, 0.070, 0.185), V(-0.195, 0.026, 0.305), V(-0.375, 0.014, 0.337)], r: [0.019, 0.016, 0.012], s: 4 },
  { p: [V(0.195, 0.105, -0.095), V(0.305, 0.082, -0.230), V(0.432, 0.016, -0.285)], r: [0.021, 0.017, 0.012], s: 4 },
];
// side twigs: stick index, place along it (0..1), way it points, length
const TWIGS = [
  [0, 0.60, V(-0.2, 0.9, 0.35), 0.11], [0, 0.82, V(-0.5, -0.35, 0.75), 0.075],
  [1, 0.55, V(-0.9, 0.35, 0.1), 0.095], [2, 0.68, V(0.1, 0.55, 0.8), 0.115],
  [2, 0.45, V(0.3, 0.8, -0.55), 0.09], [3, 0.96, V(0.5, 0.8, 0.2), 0.05],
  [4, 0.74, V(-0.95, 0.3, 0.1), 0.085], [6, 0.55, V(0.85, 0.45, 0.1), 0.08],
];
const along = (s, t) => {
  const k = t < 0.5 ? 0 : 1, f = t < 0.5 ? t * 2 : t * 2 - 1;
  return { p: s.p[k].clone().lerp(s.p[k + 1], f), r: s.r[k] + (s.r[k + 1] - s.r[k]) * f };
};

function buildSticks() {
  STICKS.forEach((s, i) => tube("wood", s.p, s.r, s.s, { cap: true, jag: s.r[2] * 3.2, seed: i + 3 }));
  TWIGS.forEach(([i, t, dir, length], k) => {
    const at = along(STICKS[i], t), d = dir.clone().normalize();
    const tip = at.p.clone().addScaledVector(d, length);
    const x = d.clone().cross(Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0)).normalize();
    const y = d.clone().cross(x);
    const base = [0, 1, 2].map((j) => at.p.clone()
      .addScaledVector(x, Math.cos(j * 2.094) * at.r * 0.66).addScaledVector(y, Math.sin(j * 2.094) * at.r * 0.66));
    if (length > 0.092) {
      tube("wood", [at.p, at.p.clone().lerp(tip, 0.92)], [at.r * 0.62, at.r * 0.36], 3, { cap: true, jag: 0.02, seed: 40 + k });
      return;
    }
    const c = chart("wood", 1, { length, seed: 40 + k });
    for (let j = 0; j < 3; j++) {
      const a = base[j], b = base[(j + 1) % 3];
      tri(c, [a, b, tip], [[0, j * 0.022], [0, (j + 1) * 0.022], [length, (j + 0.5) * 0.022]], "wood");
    }
  });
}

function buildCable() {
  // the loop stands as authored; the tail lies down on the mat
  const loop = [[0, 0.215, -0.01], [0.0102, 0.2969, -0.0245], [0.0439, 0.3575, -0.0377], [0.0954, 0.3867, -0.0454],
    [0.152, 0.3739, -0.0421], [0.1801, 0.3243, -0.0255], [0.1686, 0.2732, 0.0025], [0.12, 0.245, 0.04]];
  const tail = [[0.084, 0.079], [0.0473, 0.1212], [0.0139, 0.1627], [-0.0052, 0.2076], [0.0171, 0.2432], [0.0735, 0.2776], [0.14, 0.292]];
  const pts = [...loop.map((p) => V(...p)), ...tail.map(([x, z]) => V(x, coreHeight(x, z) + 0.012, z))];
  tube("cable", pts, pts.map(() => 0.0085), 3, { cap: true, seed: 21 });
}

function buildPlank() {
  const a = V(-0.035, 0.140, 0.095), b = V(-0.235, 0.236, 0.292);
  const d = b.clone().sub(a).normalize();
  const w = d.clone().cross(V(0, 1, 0)).normalize();       // across the plank
  const u = w.clone().cross(d).normalize();                // out of its face
  w.applyAxisAngle(d, -0.2); u.applyAxisAngle(d, -0.2);
  const L = a.distanceTo(b);
  const HW = 0.047, HT = 0.013;
  // cross-section, going round; the far end is splintered to different lengths
  const sec = [[-HW, HT], [-0.012, HT], [0.014, HT], [HW, HT], [HW, -HT], [-HW, -HT]];
  const reach = [-0.010, 0.040, -0.028, 0.012, 0.000, -0.022];
  const near = sec.map(([x, y]) => a.clone().addScaledVector(w, x).addScaledVector(u, y));
  const far = sec.map(([x, y], i) => a.clone().addScaledVector(w, x).addScaledVector(u, y).addScaledVector(d, L + reach[i]));
  const c = chart("plank", 1, { length: L });
  let v = 0;
  for (let i = 0; i < sec.length; i++) {
    const j = (i + 1) % sec.length;
    const width = Math.hypot(sec[j][0] - sec[i][0], sec[j][1] - sec[i][1]);
    const q = [[0, v], [0, v + width], [L + reach[j], v + width], [L + reach[i], v]];
    // wind outward
    const out = near[i].clone().add(far[j]).multiplyScalar(0.5).sub(a.clone().lerp(b, 0.5));
    out.addScaledVector(d, -out.dot(d));
    const nrm = near[j].clone().sub(near[i]).cross(far[j].clone().sub(near[i]));
    const quad = [near[i], near[j], far[j], far[i]];
    for (const ids of [[0, 1, 2], [0, 2, 3]]) {
      const order = nrm.dot(out) > 0 ? ids : [ids[0], ids[2], ids[1]];
      tri(c, order.map((k) => quad[k]), order.map((k) => q[k]), "plank");
    }
    v += width + 0.002;
  }
  const e = chart("break", 1);
  for (const ids of [[0, 5, 1], [1, 5, 2], [2, 5, 4], [2, 4, 3]]) {
    const pts = ids.map((i) => far[i]);
    const nrm = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0]));
    const order = nrm.dot(d) > 0 ? ids : [ids[0], ids[2], ids[1]];
    tri(e, order.map((i) => far[i]), order.map((i) => [sec[i][0] + HW, sec[i][1] + HT + reach[i]]), "break");
  }
  // the bent nail, up through the face near the splintered end
  const foot = a.clone().addScaledVector(d, L - 0.055).addScaledVector(w, 0.008).addScaledVector(u, HT - 0.002);
  const knee = foot.clone().addScaledVector(u, 0.064).addScaledVector(d, 0.004);
  const tip = knee.clone().addScaledVector(u, 0.012).addScaledVector(w, 0.040).addScaledVector(d, 0.014);
  tube("nail", [foot, knee, tip], [0.0052, 0.0048, 0.0014], 3, { seed: 31 });
  return foot;
}

// ---------- the snagged rag ----------
function buildRag() {
  const s = STICKS[3];
  const cols = 5, rows = [
    // out from the stick, drop below it
    [-0.030, -0.052], [0.000, 0.021], [0.036, -0.022], [0.040, -0.100], [0.058, -0.185], [0.052, -0.250],
  ];
  const axis = s.p[2].clone().sub(s.p[1]).setY(0).normalize();
  const out = V(-axis.z, 0, axis.x);            // to the front of the stick
  const grid = [], q = [];
  const flare = [0, 0, 0.3, 0.7, 1, 1];
  let t = 0;
  rows.forEach(([o, dy], r) => {
    if (r) t += Math.hypot(o - rows[r - 1][0], dy - rows[r - 1][1]);
    const row = [], qr = [];
    for (let i = 0; i < cols; i++) {
      const f = i / (cols - 1);
      const at = along(s, 0.47 + 0.45 * f);
      const fold = [0.020, -0.016, 0.018, -0.014, 0.012][i] * flare[r];
      const p = at.p.clone().addScaledVector(out, o + fold).add(V(0, dy, 0));
      p.addScaledVector(axis, (f - 0.45) * 0.06 * flare[r] - 0.012 * flare[r]);
      if (r >= 4) p.y += [0.015, -0.018, 0.004, -0.030, 0.030][i] * (r - 3) / 2;
      row.push(p);
      qr.push([f * 0.19, t]);
    }
    grid.push(row); q.push(qr);
  });
  const c = chart("rag", 1, { w: 0.19, h: t });
  for (let r = 0; r < rows.length - 1; r++) {
    for (let i = 0; i < cols - 1; i++) {
      for (const ids of [[[r, i], [r + 1, i], [r + 1, i + 1]], [[r, i], [r + 1, i + 1], [r, i + 1]]]) {
        tri(c, ids.map(([a, b]) => grid[a][b]), ids.map(([a, b]) => q[a][b]), "rag");
        c.tris.at(-1).key = ids.map(([a, b]) => a * cols + b);
      }
    }
  }
}

// ---------- loose ends: cut-out cards of grass and twig tips ----------
const CARD = [0.19, 0.11];
// root, tip, width, roll, lift of the middle, design
const CARDS = [
  // lying out over the ground
  [V(0.315, 0.032, 0.085), V(0.470, 0.004, 0.148), 0.125, 0.22, 0.022, 0],
  [V(0.145, 0.050, 0.205), V(0.210, 0.003, 0.350), 0.130, -0.26, 0.018, 1],
  [V(-0.180, 0.050, 0.190), V(-0.250, 0.003, 0.340), 0.120, 0.30, 0.020, 2],
  [V(-0.325, 0.034, -0.050), V(-0.480, 0.004, -0.015), 0.140, -0.22, 0.024, 1],
  [V(-0.125, 0.052, -0.205), V(-0.118, 0.003, -0.350), 0.130, 0.28, 0.020, 0],
  [V(0.275, 0.044, -0.135), V(0.412, 0.003, -0.230), 0.115, -0.30, 0.018, 2],
  // standing up over the top edge
  [V(-0.190, 0.165, 0.035), V(-0.300, 0.295, 0.080), 0.105, 1.25, -0.012, 2],
  [V(-0.075, 0.205, -0.095), V(-0.110, 0.345, -0.185), 0.100, 1.50, 0.010, 1],
  [V(0.195, 0.150, -0.060), V(0.325, 0.260, -0.105), 0.095, 1.10, 0.012, 0],
  [V(-0.105, 0.150, 0.150), V(-0.175, 0.250, 0.245), 0.090, 0.95, 0.014, 1],
];
function buildCards() {
  const designs = [0, 1, 2].map((d) => chart("grass", 1.25, { design: d }));
  for (const [root, tip, width, roll, lift, d] of CARDS) {
    const axis = tip.clone().sub(root);
    const dir = axis.clone().normalize();
    const side = dir.clone().cross(V(0, 1, 0)).normalize().applyAxisAngle(dir, roll);
    let face = side.clone().cross(dir).normalize();
    if (face.y < 0) face.negate();
    const at = (f, v) => root.clone().addScaledVector(axis, f)
      .addScaledVector(side, (v - 0.5) * width * (0.8 + 0.2 * f))
      .addScaledVector(face, lift * Math.sin(Math.PI * f));
    for (const [f0, f1] of [[0, 0.5], [0.5, 1]]) {
      const corners = [[f0, 0], [f1, 0], [f1, 1], [f0, 1]];
      for (const ids of [[0, 1, 2], [0, 2, 3]]) {
        let order = ids;
        const p = ids.map((i) => at(...corners[i]));
        if (p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).dot(face) < 0) order = [ids[0], ids[2], ids[1]];
        tri(designs[d], order.map((i) => at(...corners[i])), order.map((i) => [corners[i][0] * CARD[0], corners[i][1] * CARD[1]]), "grass");
      }
    }
  }
}

// ---------- atlas ----------
function pack() {
  const PAD = 4;
  for (let density = 900; density > 200; density -= 10) {
    let x = 0, y = 0, shelf = 0, ok = true;
    const items = charts.map((c) => {
      const us = c.tris.flatMap((t) => t.q.map((q) => q[0])), vs = c.tris.flatMap((t) => t.q.map((q) => q[1]));
      const min = [Math.min(...us), Math.min(...vs)];
      const k = density * c.density;
      let w = (Math.max(...us) - min[0]) * k, h = (Math.max(...vs) - min[1]) * k;
      const turn = h > w;
      if (turn) [w, h] = [h, w];
      return { c, min, k, turn, w: Math.ceil(w) + PAD * 2, h: Math.ceil(h) + PAD * 2 };
    }).sort((a, b) => b.h - a.h);
    const shelves = [];
    for (const it of items) {
      let s = shelves.find((s) => s.h >= it.h && s.x + it.w <= SIZE);
      if (!s) {
        if (y + it.h > SIZE || it.w > SIZE) { ok = false; break; }
        s = { x: 0, y, h: it.h }; shelves.push(s); y += it.h;
      }
      it.x = s.x; it.y = s.y; s.x += it.w;
    }
    if (!ok) continue;
    for (const it of items) {
      it.c.rect = { x: it.x, y: it.y, w: it.w, h: it.h, k: it.k, min: it.min, pad: PAD };
      for (const t of it.c.tris) {
        t.uv = t.q.map(([u, v]) => {
          let a = (u - it.min[0]) * it.k, b = (v - it.min[1]) * it.k;
          if (it.turn) [a, b] = [b, a];
          return [it.x + PAD + a, it.y + PAD + b];
        });
      }
    }
    return;
  }
}

// soft ragged patch: 1 inside, 0 outside
function patch(p, c, rx, ry, rz, rough, seed) {
  const d = Math.hypot((p.x - c.x) / rx, (p.y - c.y) / ry, (p.z - c.z) / rz);
  return d + nz(p, 0.06, seed) * rough + nz(p, 0.018, seed + 9) * rough * 0.45;
}
const PLASTIC = [82, 97, 108];

const sheet = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d", { willReadFrequently: true })];
};
const rgb = (c, k = 1) => `rgb(${clamp(c[0] * k, 0, 255) | 0},${clamp(c[1] * k, 0, 255) | 0},${clamp(c[2] * k, 0, 255) | 0})`;

// a stroke that thins along its length
function stroke(g, pts, w0, w1, style, dx = 0, dy = 0) {
  g.strokeStyle = style;
  g.lineCap = "round";
  for (let i = 0; i < pts.length - 1; i++) {
    g.lineWidth = Math.max(0.7, w0 + (w1 - w0) * ((i + 0.5) / (pts.length - 1)));
    g.beginPath();
    g.moveTo(pts[i][0] + dx, pts[i][1] + dy);
    g.lineTo(pts[i + 1][0] + dx, pts[i + 1][1] + dy);
    g.stroke();
  }
}

// the whole core: layer on layer of thin stuff, mostly combed one way
function paintMat(atlas, normals, chartMat) {
  const R = chartMat.rect, W = R.w, H = R.h, k = R.k;
  const [canvas, g] = sheet(W, H);
  const [hCanvas, hg] = sheet(W, H);
  const rand = rng(77);
  const toX = (px) => (px - R.pad) / k + R.min[0];
  const toZ = (py) => (py - R.pad) / k + R.min[1];
  const mm = k / 1000;

  // height of the dome under every pixel
  const ymap = new Float32Array(W * H);
  for (const [a, b, c] of coreTris) {
    const P = [a, b, c].map((p) => [R.pad + (p.x - R.min[0]) * k, R.pad + (p.z - R.min[1]) * k, p.y]);
    const [A, B, C] = P;
    const det = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
    for (let y = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))); y <= Math.min(H - 1, Math.ceil(Math.max(A[1], B[1], C[1]))); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))); x <= Math.min(W - 1, Math.ceil(Math.max(A[0], B[0], C[0]))); x++) {
        const u = ((B[1] - C[1]) * (x + 0.5 - C[0]) + (C[0] - B[0]) * (y + 0.5 - C[1])) / det;
        const v = ((C[1] - A[1]) * (x + 0.5 - C[0]) + (A[0] - C[0]) * (y + 0.5 - C[1])) / det;
        if (u >= -0.01 && v >= -0.01 && u + v <= 1.01) ymap[y * W + x] = u * A[2] + v * B[2] + (1 - u - v) * C[2];
      }
    }
  }

  g.fillStyle = "rgb(25,21,17)";
  g.fillRect(0, 0, W, H);
  hg.fillStyle = "rgb(20,20,20)";
  hg.fillRect(0, 0, W, H);

  const jitter = () => 0.86 + rand() * 0.28;
  const heading = (x, y, loose) => {
    if (rand() < loose) return rand() * Math.PI * 2;
    return -0.24 + noise(toX(x) / 0.17, toZ(y) / 0.17, 3) * 0.75 + (rand() - 0.5) * 0.45;
  };
  // crooked path through a middle point
  const path = (x, y, a, len, crook, steps = 4) => {
    const pts = [];
    let px = x - Math.cos(a) * len / 2, py = y - Math.sin(a) * len / 2, h = a - crook * 0.5;
    const bend = (rand() - 0.5) * crook;
    for (let i = 0; i <= steps; i++) {
      pts.push([px, py]);
      h = a + bend * (i - steps / 2) / steps * 2 + (rand() - 0.5) * crook * 0.7;
      px += Math.cos(h) * len / steps; py += Math.sin(h) * len / steps;
    }
    return pts;
  };
  const lay = (pts, w0, w1, colour, level) => {
    stroke(g, pts, w0 + 2.2 * mm, w1 + 1.2 * mm, "rgba(12,9,7,0.62)", 1.4 * mm, 2.4 * mm);
    stroke(g, pts, w0, w1, rgb(colour, 0.78));
    stroke(g, pts, w0 * 0.62, w1 * 0.62, rgb(colour), -w0 * 0.08, -w0 * 0.14);
    if (w0 > 2.6 * mm) stroke(g, pts, w0 * 0.24, w1 * 0.2, rgb(colour, 1.2), -w0 * 0.14, -w0 * 0.24);
    const v = (n) => `rgb(${n | 0},${n | 0},${n | 0})`;
    stroke(hg, pts, w0, w1, v(level));
    stroke(hg, pts, w0 * 0.62, w1 * 0.62, v(level + 22));
    stroke(hg, pts, w0 * 0.26, w1 * 0.26, v(level + 34));
  };

  const TWIG = [[118, 104, 90], [96, 80, 66], [144, 132, 116], [114, 88, 66]];
  const REED = [[154, 130, 100], [134, 114, 90], [160, 146, 124]];
  const GRASS = [[144, 126, 100], [122, 106, 86], [160, 144, 118]];
  const LEAF = [[112, 86, 60], [96, 80, 60], [130, 106, 78], [82, 68, 52]];
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const tint = (c, dim) => { const k = dim * jitter(); return c.map((v) => v * k); };

  const spot = () => [rand() * W, rand() * H];
  const layer = (count, dim, level, loose) => {
    for (let n = 0; n < count; n++) {
      const [x, y] = spot();
      const kind = rand();
      const a = heading(x, y, loose);
      if (kind < 0.40) {            // twig, sometimes forked
        const len = (45 + rand() * 120) * mm, w = (2 + rand() * 3) * mm, col = tint(pick(TWIG), dim);
        const pts = path(x, y, a, len, 0.8);
        lay(pts, w, w * 0.45, col, level + rand() * 40);
        if (rand() < 0.4) {
          const from = pts[1 + Math.floor(rand() * 3)], fa = a + (rand() < 0.5 ? -0.8 : 0.8);
          lay([from, [from[0] + Math.cos(fa) * len * 0.22, from[1] + Math.sin(fa) * len * 0.22]], w * 0.6, w * 0.3, col, level + rand() * 40);
        }
      } else if (kind < 0.55) {     // reed, straight, with joints
        const len = (80 + rand() * 110) * mm, w = (2.4 + rand() * 2.4) * mm, col = tint(pick(REED), dim);
        const pts = path(x, y, a, len, 0.16);
        const h = level + rand() * 40;
        lay(pts, w, w * 0.8, col, h);
        for (const i of [1, 3]) if (rand() < 0.6) stroke(g, [pts[i], [pts[i][0] + Math.cos(a) * 2 * mm, pts[i][1] + Math.sin(a) * 2 * mm]], w, w, rgb(col, 0.62));
      } else if (kind < 0.86) {     // a wisp of dead grass
        const col = tint(pick(GRASS), dim), h = level + rand() * 30;
        const curve = (rand() - 0.5) * 1.3;
        for (let b = 0, m = 3 + Math.floor(rand() * 5); b < m; b++) {
          const len = (40 + rand() * 90) * mm;
          const ox = x + (rand() - 0.5) * 14 * mm, oy = y + (rand() - 0.5) * 14 * mm;
          const pts = path(ox, oy, a + (rand() - 0.5) * 0.25, len, 0.2 + Math.abs(curve));
          stroke(g, pts, 1.7 * mm, 0.6 * mm, "rgba(14,11,8,0.5)", 1 * mm, 1.6 * mm);
          stroke(g, pts, 1.6 * mm, 0.6 * mm, rgb(col, jitter()));
          stroke(hg, pts, 1.6 * mm, 0.8 * mm, `rgb(${h + 14 | 0},${h + 14 | 0},${h + 14 | 0})`);
        }
      } else {                      // a dead leaf
        const len = (16 + rand() * 24) * mm, wide = len * (0.2 + rand() * 0.16), col = tint(pick(LEAF), dim);
        const la = rand() * Math.PI * 2, h = level + rand() * 30;
        const blade = (ctx, style, dx, dy) => {
          ctx.save();
          ctx.translate(x + dx, y + dy); ctx.rotate(la);
          ctx.fillStyle = style;
          ctx.beginPath();
          ctx.moveTo(-len / 2, 0);
          ctx.quadraticCurveTo(-len * 0.1, -wide * 1.2, len / 2, 0);
          ctx.quadraticCurveTo(0, wide, -len / 2, 0);
          ctx.fill();
          ctx.restore();
        };
        blade(g, "rgba(12,9,7,0.55)", 1.6 * mm, 2.6 * mm);
        blade(g, rgb(col), 0, 0);
        stroke(g, [[x - Math.cos(la) * len * 0.45, y - Math.sin(la) * len * 0.45], [x + Math.cos(la) * len * 0.42, y + Math.sin(la) * len * 0.42]], 1 * mm, 0.5 * mm, rgb(col, 1.3));
        blade(hg, `rgb(${h | 0},${h | 0},${h | 0})`, 0, 0);
      }
    }
  };
  // black pockets where the stuff has not packed
  const pockets = (count, size) => {
    for (let n = 0; n < count; n++) {
      const [x, y] = spot(), r = (size * (0.5 + rand())) * mm;
      for (let d = 0; d < 14; d++) {
        const ox = x + (rand() - 0.5) * r * 2.6, oy = y + (rand() - 0.5) * r * 1.3;
        const grad = g.createRadialGradient(ox, oy, 0, ox, oy, r);
        grad.addColorStop(0, "rgba(14,11,8,0.5)");
        grad.addColorStop(1, "rgba(14,11,8,0)");
        g.fillStyle = grad;
        g.fillRect(ox - r, oy - r, r * 2, r * 2);
      }
    }
  };
  const area = (W / k) * (H / k);
  layer(Math.round(area * 2300), 0.52, 40, 0.3);
  layer(Math.round(area * 1100), 0.76, 95, 0.2);
  pockets(34, 16);

  // a strip of cloth and two shreds of plastic sheet, caught before the last drift
  {
    const img = g.getImageData(0, 0, W, H), d = img.data;
    const him = hg.getImageData(0, 0, W, H), hd = him.data;
    const p = V(0, 0, 0);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        p.set(toX(x), ymap[y * W + x], toZ(y));
        const put = (colour, m, h) => {
          for (let c = 0; c < 3; c++) d[i + c] += (colour[c] - d[i + c]) * m;
          hd[i] += (h - hd[i]) * m;
        };
        const q = patch(p, V(-0.185, 0.085, 0.175), 0.075, 0.070, 0.050, 0.45, 21);
        if (q < 1.02) {
          const fold = noise((p.x + p.z * 1.4) / 0.020, (p.z - p.x) / 0.085, 4);
          put(mul([66, 57, 53], 1 + fold * 0.42), smooth(1.02, 0.95, q), 120 + fold * 40);
        }
        for (const [cx, cy, cz, rx, rz, seed] of [[-0.19, 0.17, 0.02, 0.095, 0.085, 31], [0.13, 0.16, -0.12, 0.10, 0.07, 57]]) {
          const s = patch(p, V(cx, cy, cz), rx, 0.11, rz, 0.34, seed);
          if (s > 1.02) continue;
          const crease = noise((p.x * 0.8 + p.z * 0.6) / 0.022 + nz(p, 0.06, seed + 3) * 1.4, (p.x * 0.3 - p.z) / 0.1, seed);
          const film = mul(PLASTIC.slice(), 1 + crease * 0.24);
          mix(film, [136, 148, 154], smooth(0.4, 0.8, crease) * 0.5);
          mix(film, [112, 102, 88], clamp(nz(p, 0.05, seed + 5) * 1.5) * 0.55);
          put(film, smooth(1.02, 0.96, s), 140 + crease * 50);
        }
      }
    }
    g.putImageData(img, 0, 0);
    hg.putImageData(him, 0, 0);
  }

  layer(Math.round(area * 640), 0.94, 165, 0.14);
  // a thin snarl of wire on top of it all
  {
    const pts = [];
    const cx = R.pad + (0.20 - R.min[0]) * k, cy = R.pad + (0.09 - R.min[1]) * k;
    for (let i = 0; i <= 26; i++) {
      const a = (i / 26) * Math.PI * 2.7, r = (55 + noise(i * 0.35, 1.7, 0) * 26) * mm;
      pts.push([cx + Math.cos(a) * r + i * 3.4 * mm, cy + Math.sin(a) * r * 0.55]);
    }
    lay(pts, 2 * mm, 2 * mm, [70, 58, 50], 200);
  }

  // silt: a pale film low down, settled on the stuff and not in the gaps
  const img = g.getImageData(0, 0, W, H), d = img.data;
  const p = V(0, 0, 0);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      p.set(toX(x), ymap[y * W + x], toZ(y));
      const c = [d[i], d[i + 1], d[i + 2]];
      mul(c, 1.04 + nz(p, 0.13, 1.1) * 0.13 + nz(p, 0.045, 2.2) * 0.07);
      const lum = (c[0] + c[1] + c[2]) / 3;
      const level = TIDE + nz(p, 0.09, 81) * 0.0035, under = level - p.y;
      const settled = smooth(30, 85, lum);
      mix(c, [150, 134, 110], smooth(-0.003, 0.004, under) * settled * clamp(0.3 + nz(p, 0.05, 82) * 0.16));
      const line = smooth(0.012, 0.003, Math.abs(under - 0.002) + Math.max(0, -under) * 1.6);
      mix(c, [178, 162, 133], line * clamp(0.22 + settled * 0.4 + nz(p, 0.04, 86) * 0.25));
      mul(c, 1 - 0.2 * smooth(0.03, 0.0, p.y));
      const gr = 1 + noise(p.x / 0.0035, p.z / 0.0035, 0.5) * 0.07;
      d[i] = clamp(c[0] * gr, 0, 255); d[i + 1] = clamp(c[1] * gr, 0, 255); d[i + 2] = clamp(c[2] * gr, 0, 255);
      const fray = 0.020 + nz(p, 0.035, 91) * 0.016;
      d[i + 3] = p.y < fray && lum < 62 + (fray - p.y) * 5200 ? 0 : 255;
    }
  }
  atlas.putImageData(img, R.x, R.y);

  // normal map from the drawn height
  const h = hg.getImageData(0, 0, W, H).data;
  const at = (x, y) => h[(clamp(y, 0, H - 1) * W + clamp(x, 0, W - 1)) * 4];
  const soft = new Float32Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      soft[y * W + x] = (at(x, y) * 4 + (at(x - 1, y) + at(x + 1, y) + at(x, y - 1) + at(x, y + 1)) * 2 +
        at(x - 1, y - 1) + at(x + 1, y - 1) + at(x - 1, y + 1) + at(x + 1, y + 1)) / 16;
  const s = (x, y) => soft[clamp(y, 0, H - 1) * W + clamp(x, 0, W - 1)];
  const out = normals.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const nx = -(s(x + 1, y) - s(x - 1, y)) * 0.011, ny = (s(x, y + 1) - s(x, y - 1)) * 0.011;
      const l = Math.hypot(nx, ny, 1), i = (y * W + x) * 4;
      out.data[i] = 127.5 + (nx / l) * 127.5; out.data[i + 1] = 127.5 + (ny / l) * 127.5;
      out.data[i + 2] = 127.5 + (1 / l) * 127.5; out.data[i + 3] = 255;
    }
  }
  normals.putImageData(out, R.x, R.y);
}

// loose grass and twig tips, spreading from the left edge of the card
function paintCard(atlas, chartCard) {
  const R = chartCard.rect, k = R.k, mm = k / 1000;
  const [canvas, g] = sheet(R.w, R.h);
  const rand = rng(300 + chartCard.info.design * 17);
  const at = (u, v) => [R.pad + u * CARD[0] * k, R.pad + v * CARD[1] * k];
  const blade = (w0, w1, colour, u0, v0, u1, v1) => {
    const bow = (rand() - 0.5) * 0.34;
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const f = i / 6;
      pts.push(at(u0 + (u1 - u0) * f, clamp(v0 + (v1 - v0) * f + bow * Math.sin(Math.PI * f), 0.03, 0.97)));
    }
    stroke(g, pts, w0 * mm, w1 * mm, rgb(colour, 0.85 + rand() * 0.3));
    return pts;
  };
  const tones = [[120, 104, 82], [96, 82, 64], [76, 64, 51], [138, 123, 99]];
  // short litter across the root, lying every way
  for (let n = 0; n < 26; n++) {
    const u = rand() * 0.3, v = 0.12 + rand() * 0.76;
    blade(4.6, 2.2, tones[n % 3], u, v, u + 0.1 + rand() * 0.22, v + (rand() - 0.5) * 0.7);
  }
  // loose grass running out to ragged tips
  for (let n = 0; n < 24; n++) {
    const u = rand() * 0.28, v = 0.15 + rand() * 0.7;
    blade(3.4, 1.4, tones[n % 4], u, v, 0.45 + rand() * 0.53, clamp(v + (rand() - 0.5) * 0.65, 0.04, 0.96));
  }
  // snapped twig ends
  for (let n = 0; n < 4; n++) {
    const col = [[104, 90, 74], [120, 108, 90], [80, 68, 54], [94, 80, 66]][n];
    const v = 0.2 + n * 0.19;
    const pts = blade(6.6, 3.8, col, 0.02, v, 0.6 + rand() * 0.36, clamp(v + (rand() - 0.5) * 0.45, 0.08, 0.92));
    for (const j of [2, 4]) {
      const [x, y] = pts[j], a = (rand() < 0.5 ? -1 : 1) * (0.5 + rand() * 0.5);
      stroke(g, [[x, y], [x + Math.cos(a) * 28 * mm, y + Math.sin(a) * 28 * mm]], 3.6 * mm, 2.2 * mm, rgb(col, 1.1));
    }
  }
  atlas.clearRect(R.x, R.y, R.w, R.h);
  atlas.drawImage(canvas, R.x, R.y);
}

function paintWood(p, q, info) {
  const s = info.seed;
  const c = [120, 107, 92];
  const slow = noise(q[0] / 0.09 + s, q[1] / 0.05, s);
  mul(c, 1 + slow * 0.14);
  mix(c, [158, 148, 132], clamp(noise(q[0] / 0.12, s * 3.1, 2) * 1.5) * 0.8);
  // bark still on in places
  const bark = noise(q[0] / 0.075 + s * 7, q[1] / 0.04, 5) + nz(p, 0.014, s) * 0.3;
  mix(c, mul([88, 70, 55], 1 + noise(q[0] / 0.012, q[1] / 0.004, s) * 0.2), smooth(0.18, 0.34, bark));
  mul(c, 1 + noise(q[0] / 0.045, q[1] / 0.0045, s) * 0.11);
  // hairline splits running in from the snapped end
  const back = info.length - q[0];
  for (const [at, len] of [[0.016, 0.09], [0.047, 0.055]]) {
    const d = Math.abs(q[1] - at - noise(q[0] / 0.03, s, 1) * 0.003);
    if (back < len && d < 0.003) mix(c, [56, 45, 36], smooth(0.003, 0.0008, d) * clamp(1 - back / len) * 0.9);
  }
  mix(c, [168, 148, 120], smooth(0.028, 0.004, back + nz(p, 0.008, s) * 0.012) * 0.55);
  return c;
}

function paintPlank(p, q, info) {
  const c = [140, 122, 101];
  mul(c, 1 + noise(q[0] / 0.1, q[1] / 0.05, 9) * 0.12);
  mix(c, [146, 140, 128], clamp(noise(q[0] / 0.09, q[1] / 0.04, 4) * 1.6) * 0.7);
  const g = noise(q[0] / 0.16, q[1] / 0.008 + noise(q[0] / 0.05, q[1] / 0.03, 2) * 1.2, 7);
  mul(c, 1 - smooth(0.18, 0.6, g) * 0.24 + noise(q[0] / 0.04, q[1] / 0.003, 1) * 0.07);
  const back = info.length - q[0];
  mix(c, [174, 152, 122], smooth(0.035, 0.0, back + nz(p, 0.01, 3) * 0.02) * 0.6);
  return c;
}

// ---------- paint ----------
function paint(nailFoot) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d");
  const img = g.createImageData(SIZE, SIZE);
  const data = img.data;
  const state = new Uint8Array(SIZE * SIZE);
  for (let i = 0; i < SIZE * SIZE; i++) data.set([108, 96, 82, 255], i * 4);
  const p = new THREE.Vector3();

  for (const ch of charts) {
    if (ch.kind === "mat" || ch.kind === "grass") continue;
    for (const t of ch.tris) {
      const [A, B, C] = t.uv;
      const det = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
      if (Math.abs(det) < 1e-6) continue;
      const edges = [[A, B], [B, C], [C, A]];
      const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]) - 3)), x1 = Math.min(SIZE - 1, Math.ceil(Math.max(A[0], B[0], C[0]) + 3));
      const y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]) - 3)), y1 = Math.min(SIZE - 1, Math.ceil(Math.max(A[1], B[1], C[1]) + 3));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const cx = x + 0.5, cy = y + 0.5;
          let a = ((B[1] - C[1]) * (cx - C[0]) + (C[0] - B[0]) * (cy - C[1])) / det;
          let b = ((C[1] - A[1]) * (cx - C[0]) + (A[0] - C[0]) * (cy - C[1])) / det;
          let k = 1 - a - b;
          const inside = a >= -1e-4 && b >= -1e-4 && k >= -1e-4;
          const idx = y * SIZE + x;
          if (state[idx] === 2) continue;
          if (!inside) {
            if (state[idx] === 1) continue;
            const far = Math.min(...edges.map(([E, F]) => {
              const dx = F[0] - E[0], dy = F[1] - E[1];
              const s = clamp(((cx - E[0]) * dx + (cy - E[1]) * dy) / (dx * dx + dy * dy || 1));
              return Math.hypot(cx - E[0] - dx * s, cy - E[1] - dy * s);
            }));
            if (far > 3) continue;
          }
          state[idx] = inside ? 2 : 1;
          p.set(0, 0, 0).addScaledVector(t.p[0], a).addScaledVector(t.p[1], b).addScaledVector(t.p[2], k);
          const q = [t.q[0][0] * a + t.q[1][0] * b + t.q[2][0] * k, t.q[0][1] * a + t.q[1][1] * b + t.q[2][1] * k];
          let c, alpha = 255;
          const kind = t.group;
          if (kind === "wood") c = paintWood(p, q, ch.info);
          else if (kind === "plank") {
            c = paintPlank(p, q, ch.info);
            // rust soaked into the wood round the nail
            const d = p.distanceTo(nailFoot) + nz(p, 0.012, 6) * 0.009;
            mix(c, [96, 64, 42], smooth(0.030, 0.008, d) * 0.85);
          } else if (kind === "end") {
            const R = ch.info.seed;
            c = mul([164, 142, 112], 1 + noise(q[0] / 0.005, q[1] / 0.005, R) * 0.2);
            mix(c, [104, 84, 64], clamp(noise(q[0] / 0.014, q[1] / 0.014, R + 4) * 1.6));
          } else if (kind === "break") {
            c = mul([170, 147, 116], 1 + noise(q[0] / 0.004, q[1] / 0.02, 12) * 0.22);
            mix(c, [106, 86, 66], clamp(noise(q[0] / 0.018, q[1] / 0.018, 13) * 1.5));
          } else if (kind === "cable") {
            c = mul([60, 59, 60], 1 + nz(p, 0.05, 15) * 0.12);
            mix(c, [128, 116, 100], clamp(nz(p, 0.04, 16) * 1.4 + 0.1) * 0.55);
            mix(c, [112, 108, 104], smooth(0.004, 0.0, Math.abs(q[1] - 0.008)) * 0.4);
          } else if (kind === "nail") {
            c = mul([106, 72, 50], 1 + nz(p, 0.006, 17) * 0.22);
            mix(c, [128, 120, 110], clamp(nz(p, 0.02, 18) * 1.2) * 0.6);
          } else {
            const w = ch.info.w, h = ch.info.h;
            const u = q[0] / w, v = q[1] / h;
            c = mul(PLASTIC.slice(), 1 + nz(p, 0.07, 61) * 0.12);
            const crease = noise(q[0] / 0.022 + noise(q[0] / 0.05, q[1] / 0.05, 3) * 1.2, q[1] / 0.12, 62);
            mul(c, 1 + crease * 0.2);
            mix(c, [134, 146, 152], smooth(0.4, 0.8, crease) * 0.55);
            mix(c, [122, 112, 96], clamp(nz(p, 0.05, 63) * 1.4) * 0.5);
            // dirt where it wraps over the stick
            mix(c, [92, 78, 62], smooth(0.05, 0.0, Math.abs(q[1] - 0.095) + nz(p, 0.02, 64) * 0.025) * 0.45);
            // torn outline: ragged foot, nibbled sides, one rip and one hole
            const tooth = (x, s, o) => noise(x / s, o, 0.5);
            const foot = 0.92 + tooth(u, 0.16, 71) * 0.12 + tooth(u, 0.055, 72) * 0.07 + tooth(u, 0.02, 73) * 0.025;
            const left = 0.04 + tooth(v, 0.09, 74) * 0.055 + tooth(v, 0.03, 75) * 0.02;
            const right = 0.96 - tooth(v, 0.11, 76) * 0.055 - tooth(v, 0.03, 77) * 0.02;
            const rip = v > 0.56 && Math.abs(u - 0.6 - (v - 0.56) * 0.12 + tooth(v, 0.05, 78) * 0.03) < (v - 0.56) * 0.2;
            const hole = Math.hypot((u - 0.28) / 0.085, (v - 0.64) / 0.06) + noise(u / 0.04, v / 0.03, 79) * 0.5 < 1;
            if (v > 0.2 && (v > foot || u < left || u > right || rip || hole)) alpha = 0;
          }
          // caked mud over the lower third, its top a flat tide line of silt
          {
            const level = TIDE + nz(p, 0.09, 81) * 0.0035;
            const under = level - p.y;
            if (under > -0.004) {
              const mud = mul([66, 51, 37], 1 + nz(p, 0.05, 82) * 0.2 + nz(p, 0.016, 83) * 0.14);
              mix(mud, [96, 79, 61], clamp(nz(p, 0.08, 84) * 1.5));
              const cover = kind === "rag" ? 0.66 : 0.6;
              mix(c, mud, smooth(-0.002, 0.004, under) * clamp(cover + nz(p, 0.035, 85) * 0.3 + smooth(0.08, 0.02, p.y) * 0.15));
            }
            const line = smooth(0.0105, 0.002, Math.abs(under - 0.002) + Math.max(0, -under) * 1.6);
            mix(c, [170, 154, 126], line * clamp(0.86 + nz(p, 0.04, 86) * 0.45) * (kind === "rag" ? 0.3 : 1));
            // silt fading down from the line
            if (under > 0) mix(c, [148, 128, 100], smooth(0.04, 0.004, under) * 0.28);
          }
          // contact darkness at the ground
          mul(c, 1 - 0.26 * smooth(0.04, 0.0, p.y));
          // fine grain
          const gr = 1 + noise(p.x / 0.0035, p.y / 0.0035, p.z / 0.0035) * 0.085;
          data[idx * 4] = clamp(c[0] * gr, 0, 255);
          data[idx * 4 + 1] = clamp(c[1] * gr, 0, 255);
          data[idx * 4 + 2] = clamp(c[2] * gr, 0, 255);
          data[idx * 4 + 3] = alpha;
        }
      }
    }
  }
  g.putImageData(img, 0, 0);
  const [normalCanvas, ng] = sheet(SIZE, SIZE);
  ng.fillStyle = "rgb(128,128,255)";
  ng.fillRect(0, 0, SIZE, SIZE);
  for (const ch of charts) {
    if (ch.kind === "mat") paintMat(g, ng, ch);
    if (ch.kind === "grass") paintCard(g, ch);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

// ---------- meshes ----------
function geometry(list) {
  const pos = [], uv = [], nor = [];
  const smoothed = new Map();
  // normals for the rag are shared by grid point
  for (const { t } of list) {
    if (!t.key) continue;
    const n = t.p[1].clone().sub(t.p[0]).cross(t.p[2].clone().sub(t.p[0]));
    t.key.forEach((k) => smoothed.set(k, (smoothed.get(k) || V(0, 0, 0)).add(n)));
  }
  for (const { t } of list) {
    const flat = t.p[1].clone().sub(t.p[0]).cross(t.p[2].clone().sub(t.p[0])).normalize();
    t.p.forEach((p, i) => {
      pos.push(p.x, p.y, p.z);
      uv.push(t.uv[i][0] / SIZE, 1 - t.uv[i][1] / SIZE);
      const n = t.key ? smoothed.get(t.key[i]).clone().normalize() : t.vn ? t.vn[i] : flat;
      nor.push(n.x, n.y, n.z);
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return geo;
}

export default function make() {
  charts.length = 0; coreTris.length = 0;
  buildCore();
  buildSticks();
  buildCable();
  const nailFoot = buildPlank();
  buildRag();
  buildCards();
  pack();
  const { map, normalMap } = paint(nailFoot);

  const all = charts.flatMap((c) => c.tris.map((t) => ({ c, t })));
  const solid = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.94, metalness: 0, alphaTest: 0.5 });
  const film = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 });
  const straw = new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.4 });

  const group = new THREE.Group();
  group.name = "tangled debris";
  const add = (name, geo, material) => {
    const m = new THREE.Mesh(geo, material);
    m.name = name;
    group.add(m);
  };
  add("heap", geometry(all.filter(({ t }) => !["rag", "grass"].includes(t.group))), solid);
  add("rag", geometry(all.filter(({ t }) => t.group === "rag")), film);
  add("grass", geometry(all.filter(({ t }) => t.group === "grass")), straw);
  return group;
}
