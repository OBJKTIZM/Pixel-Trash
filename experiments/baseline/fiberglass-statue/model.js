import * as THREE from "three";

// Baseline of a giant roadside fibreglass rooster on a steel plate. Built head toward +X, then turned.
// The detailed body, wings and neck feathers are rebuilt here only to be baked onto the low faces.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/* ---------------- noise ---------------- */
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = t => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return mix(mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v),
             mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (p, f) => noise(p.x * f, p.y * f, p.z * f) * 0.6 + noise(p.x * f * 2.7 + 9, p.y * f * 2.7, p.z * f * 2.7) * 0.28
  + noise(p.x * f * 7.1, p.y * f * 7.1 + 4, p.z * f * 7.1) * 0.12;

/* ---------------- triangle store ---------------- */
let TRIS = [];
let chartCount = 0;
const newChart = () => chartCount++;
// verts: {p, n, t:[u,v] in metres, a:[..] local paint coords}
function tri(mesh, kind, chart, a, b, c, hint) {
  const f = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p));
  const h = hint || a.n.clone().add(b.n).add(c.n);
  const v = f.dot(h) < 0 ? [a, c, b] : [a, b, c];
  TRIS.push({ mesh, kind, chart, v });
}
// flat faceted polygon-free triangle with its own planar chart coords
function flat(mesh, kind, chart, pts, hint, e1, e2, as) {
  const n = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
  if (n.dot(hint) < 0) n.negate();
  const vs = pts.map((p, i) => ({ p, n, t: [p.dot(e1), p.dot(e2)], a: as ? as[i] : [0, 0] }));
  tri(mesh, kind, chart, vs[0], vs[1], vs[2], n);
}
// a small indexed patch with averaged normals (soft inside, hard at its border)
function patch(mesh, kind, pts, faces, hints, chartOf, aux) {
  const nrm = pts.map(() => V(0, 0, 0));
  const fn = faces.map((f, i) => {
    const n = pts[f[1]].clone().sub(pts[f[0]]).cross(pts[f[2]].clone().sub(pts[f[0]]));
    if (n.dot(hints[i] || hints[0]) < 0) n.negate();
    f.forEach(j => nrm[j].add(n));
    return n.clone().normalize();
  });
  nrm.forEach(n => n.normalize());
  faces.forEach((f, i) => {
    const { chart, e1, e2 } = chartOf(i);
    const vs = f.map(j => ({ p: pts[j], n: nrm[j], t: [pts[j].dot(e1), pts[j].dot(e2)], a: aux ? aux[j] : [0, 0] }));
    tri(mesh, kind, chart, vs[0], vs[1], vs[2], fn[i]);
  });
}
function planar(dirN, up = V(0, 1, 0)) {
  const e1 = up.clone().cross(dirN);
  if (e1.lengthSq() < 1e-6) e1.set(1, 0, 0);
  e1.normalize();
  const e2 = dirN.clone().cross(e1).normalize();
  return { chart: newChart(), e1, e2 };
}

// loft through rings of equal length (arrays of points). Smooth unless hard is set.
function loft(mesh, kind, rings, opt = {}) {
  const n = rings[0].length, m = rings.length, chart = newChart();
  const centre = rings.map(r => r.reduce((s, p) => s.add(p), V(0, 0, 0)).divideScalar(n));
  const nrm = rings.map((r, i) => r.map((p, k) => {
    const du = r[(k + 1) % n].clone().sub(r[(k + n - 1) % n]);
    const dv = rings[Math.min(m - 1, i + 1)][k].clone().sub(rings[Math.max(0, i - 1)][k]);
    const nn = du.cross(dv);
    const out = p.clone().sub(centre[i]);
    if (nn.lengthSq() < 1e-10) nn.copy(out.lengthSq() > 1e-8 ? out : centre[i].clone().sub(centre[Math.max(0, i - 1)]));
    if (nn.dot(out) < 0) nn.negate();
    return nn.normalize();
  }));
  const len = [0];
  for (let i = 1; i < m; i++) len.push(len[i - 1] + centre[i].distanceTo(centre[i - 1]) + 0.01);
  let circ = 0;
  rings.forEach(r => { let c = 0; r.forEach((p, k) => c += p.distanceTo(r[(k + 1) % n])); circ = Math.max(circ, c); });
  const vert = (i, k) => ({ p: rings[i][k % n], n: nrm[i][k % n], t: [len[i], k / n * circ], a: opt.aux ? opt.aux(i, k % n) : [i / (m - 1), k / n] });
  for (let i = 0; i < m - 1; i++) for (let k = 0; k < n; k++) {
    if (opt.skip && opt.skip(i, k)) continue;
    const q = [vert(i, k), vert(i + 1, k), vert(i + 1, k + 1), vert(i, k + 1)];
    for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) {
      const A = q[a], B = q[b], C = q[c];
      if (B.p.distanceToSquared(C.p) < 1e-10 || A.p.distanceToSquared(B.p) < 1e-10 || A.p.distanceToSquared(C.p) < 1e-10) continue;
      tri(mesh, kind, chart, A, B, C);
    }
  }
  return { nrm, centre };
}
function cap(mesh, kind, ring, hint) {
  const pl = planar(hint.clone().normalize(), Math.abs(hint.y) > 0.9 * hint.length() ? V(1, 0, 0) : V(0, 1, 0));
  for (let k = 1; k < ring.length - 1; k++) flat(mesh, kind, pl.chart, [ring[0], ring[k], ring[k + 1]], hint, pl.e1, pl.e2);
}
function ringAt(c, axisDir, r, n, phase = 0, rz) {
  const d = axisDir.clone().normalize();
  const a = V(0, 0, 1).cross(d); if (a.lengthSq() < 1e-6) a.set(1, 0, 0); a.normalize();
  const b = d.clone().cross(a).normalize();
  return Array.from({ length: n }, (_, k) => {
    const th = phase + k / n * Math.PI * 2;
    return c.clone().addScaledVector(a, Math.cos(th) * r).addScaledVector(b, Math.sin(th) * (rz ?? r));
  });
}

/* ================= body, neck, head: one shell ================= */
// side outline: [upper/back point, lower/front point, half width]
const PROFILE = [
  [-0.50, 1.37, -0.55, 1.22, 0.08],
  [-0.37, 1.37, -0.43, 0.98, 0.215],
  [-0.19, 1.30, -0.20, 0.75, 0.300],
  [0.02, 1.32, 0.12, 0.675, 0.330],
  [0.095, 1.45, 0.43, 0.80, 0.322],
  [0.13, 1.565, 0.575, 1.035, 0.282],
  [0.16, 1.68, 0.60, 1.30, 0.218],
  [0.215, 1.81, 0.53, 1.54, 0.158],
  [0.285, 1.92, 0.515, 1.71, 0.128],
  [0.37, 2.005, 0.55, 1.79, 0.125],
  [0.495, 2.035, 0.61, 1.815, 0.113],
  [0.60, 1.975, 0.64, 1.845, 0.062],
];
const NS = 12;
const BODY = PROFILE.map(([ux, uy, lx, ly, w]) => Array.from({ length: NS }, (_, k) => {
  const th = k / NS * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
  return V((ux + lx) / 2 + (ux - lx) / 2 * c, (uy + ly) / 2 + (uy - ly) / 2 * c, w * Math.sign(s) * Math.pow(Math.abs(s), 0.88));
}));
const inBlock = (i, k) => (i === 4 || i === 5) && (k === 3 || k === 4);
const body = loft("shell", "body", BODY, { skip: inBlock });

// point and normal on the shell at ring position s and side position k
function surf(s, k, lift = 0) {
  const i = Math.min(BODY.length - 2, Math.max(0, Math.floor(s))), f = s - i;
  const kk = ((k % NS) + NS) % NS, j = Math.floor(kk), g = kk - j, j2 = (j + 1) % NS;
  const L = (A, B, t) => A.clone().lerp(B, t);
  const p = L(L(BODY[i][j], BODY[i][j2], g), L(BODY[i + 1][j], BODY[i + 1][j2], g), f);
  const n = L(L(body.nrm[i][j], body.nrm[i][j2], g), L(body.nrm[i + 1][j], body.nrm[i + 1][j2], g), f).normalize();
  return { p: p.addScaledVector(n, lift), n };
}

/* ---------------- the hole in the breast ---------------- */
const HS = 5.0, HK = 4.0;
const HOLE = [[0, 0.80], [38, 0.70], [70, 0.86], [112, 0.62], [145, 0.78], [178, 0.70], [215, 0.88], [252, 0.60], [290, 0.76], [325, 0.56]]
  .map(([d, r]) => { const a = d * Math.PI / 180; return { a, s: HS + Math.cos(a) * r * 1.02, k: HK + Math.sin(a) * r * 1.04 }; });
const holeSurf = HOLE.map(h => surf(h.s, h.k));
const holeC = surf(HS, HK);
let holeChart;
{
  // stitch the four removed quads back round the ragged opening
  const outer = [[4, 3], [4, 4], [4, 5], [5, 5], [6, 5], [6, 4], [6, 3], [5, 3]].map(([s, k]) => ({ s, k, a: (Math.atan2(k - HK, s - HS) + Math.PI * 2) % (Math.PI * 2), ...surf(s, k) }));
  const inner = HOLE.map((h, i) => ({ ...h, ...holeSurf[i] }));
  outer.sort((a, b) => a.a - b.a);
  const ch = holeChart = newChart();
  const e1 = V(0, 0, 1).cross(holeC.n).normalize(), e2 = holeC.n.clone().cross(e1);
  const vv = q => ({ p: q.p, n: q.n, t: [q.p.dot(e1), q.p.dot(e2)], a: [0, 0] });
  let i = 0, j = 0; const no = outer.length, ni = inner.length;
  const ang = (arr, x) => arr[x % arr.length].a + Math.floor(x / arr.length) * Math.PI * 2;
  while (i < no || j < ni) {
    if (j >= ni || (i < no && ang(outer, i + 1) <= ang(inner, j + 1))) { tri("shell", "body", ch, vv(outer[i % no]), vv(outer[(i + 1) % no]), vv(inner[j % ni])); i++; }
    else { tri("shell", "body", ch, vv(inner[j % ni]), vv(inner[(j + 1) % ni]), vv(outer[i % no])); j++; }
  }
}
/* ================= carved feathers ================= */
function feather(pts, faces, hint, aux, kind) {
  const e1 = pts[pts.length - 1].clone().sub(pts[0]).normalize();
  const e2 = hint.clone().cross(e1).normalize();
  const ch = newChart();
  patch("shell", kind, pts, faces, [hint], () => ({ chart: ch, e1, e2 }), aux);
}
// neck and saddle feathers lie on the shell: root s0, tip s1, side position k, half width in side units
function hackle(s0, s1, k, kw, lift, dk = 0) {
  const sm = mix(s0, s1, 0.56);
  const P = [
    surf(s0, k - kw * 0.75, lift * 0.1), surf(s0, k + kw * 0.75, lift * 0.1),
    surf(sm, k - kw + dk * 0.6, lift * 0.45), surf(sm, k + kw + dk * 0.6, lift * 0.45),
    surf(mix(s0, s1, 0.5), k + dk * 0.5, lift * 1.15), surf(s1, k + dk, lift),
  ].map(q => q.p);
  feather(P, [[0, 1, 4], [0, 4, 2], [1, 3, 4], [2, 4, 5], [4, 3, 5]], surf(sm, k).n,
    [[0, -0.75], [0, 0.75], [0.56, -1], [0.56, 1], [0.5, 0], [1, 0]], "hackle");
}
// lower cape, then the upper one over it
for (const [k, s1] of [[0, 5.0], [1.45, 5.15], [-1.45, 5.15], [2.9, 5.45], [-2.9, 5.45], [4.3, 6.0], [-4.3, 6.0]])
  hackle(7.7, s1, k, 0.88, 0.040, k * 0.02);
for (const [k, s1] of [[0.72, 6.6], [-0.72, 6.6], [2.15, 6.75], [-2.15, 6.75], [3.6, 7.05], [-3.6, 7.05], [4.95, 7.5], [-4.95, 7.5]])
  hackle(9.0, s1, k, 0.80, 0.042, k * 0.02);
// saddle feathers running back over the root of the tail
for (const [k, s0, s1] of [[0, 2.7, 0.45], [1.25, 2.5, 0.3], [-1.25, 2.5, 0.3]])
  hackle(s0, s1, k, 0.72, 0.042, k * 0.12);

/* ---------------- folded wings, three rows of moulded feathers ---------------- */
const bodyTris = TRIS.filter(t => t.kind === "body").map(t => t.v.map(v => v.p));
function sideZ(x, y) {
  let z = null;
  for (const [a, b, c] of bodyTris) {
    const d = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
    if (Math.abs(d) < 1e-9) continue;
    const u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / d, v = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / d;
    if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
    const h = u * a.z + v * b.z + (1 - u - v) * c.z;
    if (z === null || h > z) z = h;
  }
  return z ?? 0.1;
}
// [root x, root y, tip x, tip y, half height, lift]
const WING = [
  // long flight feathers
  [-0.02, 1.25, -0.47, 1.21, 0.060, 0.036],
  [0.00, 1.15, -0.52, 1.07, 0.064, 0.042],
  [0.02, 1.05, -0.44, 0.93, 0.064, 0.047],
  [0.07, 0.96, -0.30, 0.82, 0.056, 0.047],
  // middle row
  [0.19, 1.285, -0.16, 1.255, 0.058, 0.060],
  [0.21, 1.19, -0.20, 1.13, 0.060, 0.064],
  [0.23, 1.095, -0.15, 1.005, 0.060, 0.067],
  [0.25, 1.005, -0.04, 0.89, 0.052, 0.064],
  // shoulder row
  [0.31, 1.30, 0.04, 1.285, 0.052, 0.078],
  [0.32, 1.215, 0.01, 1.17, 0.058, 0.086],
  [0.31, 1.12, 0.02, 1.055, 0.058, 0.084],
  [0.30, 1.035, 0.09, 0.95, 0.050, 0.074],
];
for (const side of [1, -1]) WING.forEach(([rx, ry, tx, ty, h, lift], idx) => {
  const d = new THREE.Vector2(tx - rx, ty - ry), L = d.length(); d.divideScalar(L);
  const nx = -d.y, ny = d.x; // across
  const at = (u, v, lf) => { const x = rx + d.x * L * u + nx * h * v, y = ry + d.y * L * u + ny * h * v; return V(x, y, side * (sideZ(x, y) + lf)); };
  const shoulder = idx >= 8, pointed = idx < 8;
  lift *= 0.78;
  const P = [at(0, -0.8, shoulder ? 0.004 : lift * 0.2), at(0, 0.8, shoulder ? 0.004 : lift * 0.2), at(0.64, -1.02, lift * 0.55), at(0.64, 1.02, lift * 0.55),
    at(0.52, 0, lift * 1.12), at(0.91, -0.56, lift * 0.66), at(0.91, 0.56, lift * 0.66), at(1.02, 0, lift * 0.72)];
  const faces = pointed
    ? [[0, 1, 4], [0, 4, 2], [1, 3, 4], [2, 4, 7], [4, 3, 7]]
    : [[0, 1, 4], [0, 4, 2], [1, 3, 4], [2, 4, 5], [5, 4, 7], [4, 6, 7], [4, 3, 6]];
  const aux = [[0, -0.8], [0, 0.8], [0.64, -1], [0.64, 1], [0.52, 0], [0.91, -0.8], [0.91, 0.8], [1, 0]];
  const used = pointed ? [0, 1, 2, 3, 4, 7] : [0, 1, 2, 3, 4, 5, 6, 7];
  feather(used.map(i => P[i]), faces.map(f => f.map(i => used.indexOf(i))), V(0, 0.15, side), used.map(i => aux[i]), "wing");
});

/* ================= the baseline ================= */
// everything above is the detailed surface, kept as HI and only baked from
const HI = TRIS; TRIS = []; chartCount = 0;

// vertices carry k, their place round the ring (12 to a turn). Zips two rows of any length into triangles.
function zip(mesh, kind, chart, A, B) {
  let i = 0, j = 0;
  const d = (a, b) => a.p.distanceTo(b.p) + Math.abs(a.k - b.k) * 0.03;
  while (i < A.length - 1 || j < B.length - 1) {
    if (j === B.length - 1 || (i < A.length - 1 && d(A[i + 1], B[j]) <= d(A[i], B[j + 1]))) { tri(mesh, kind, chart, A[i], A[i + 1], B[j]); i++; }
    else { tri(mesh, kind, chart, B[j], B[j + 1], A[i]); j++; }
  }
}
const lerpRow = s => { const i = Math.min(PROFILE.length - 2, Math.max(0, Math.floor(s))); return PROFILE[i].map((v, q) => mix(v, PROFILE[i + 1][q], s - i)); };
// a corner of the low shell: the true curve, set out a little so that fewer sides keep the width
function shellAt(s, k, lift = 0, grow = 1) {
  const [ux, uy, lx, ly, w] = lerpRow(s), th = k / 12 * Math.PI * 2, c = Math.cos(th) * grow, z = Math.sin(th);
  const p = V((ux + lx) / 2 + (ux - lx) / 2 * c, (uy + ly) / 2 + (uy - ly) / 2 * c, w * grow * Math.sign(z) * Math.pow(Math.abs(z), 0.88));
  const n = surf(s, k).n;
  return { p: p.addScaledVector(n, lift), n, s, k, a: [0, 0] };
}
const LEN = [0]; for (let i = 1; i < PROFILE.length; i++) {
  const [a, b] = [PROFILE[i - 1], PROFILE[i]];
  LEN.push(LEN[i - 1] + (i < 7 ? 0.8 : 0.6) * Math.max(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(b[2] - a[2], b[3] - a[3])) + 0.02);
}
const CIRC = BODY.map(r => r.reduce((c, p, k) => c + p.distanceTo(r[(k + 1) % NS]), 0));
const along = (T, s) => { const i = Math.min(T.length - 2, Math.floor(s)); return mix(T[i], T[i + 1], s - i); };
const place = v => ({ ...v, t: [along(LEN, v.s), (v.k - 6) / 12 * along(CIRC, v.s)] });
const again = r => [...r, place({ ...r[0], k: r[0].k + 12 })];
const G = 1.028, row = (s, ks, lift = () => 0) => ks.map(k => place(shellAt(s, k, lift(k), k % 3 ? (s >= 4 && Math.abs(k - 6) < 2 ? 1 : G) : 1.01)));

const R0 = row(0, [0, 3, 6, 9]);
const R1 = row(1, [0, 2, 4, 6, 8, 10], k => k === 0 ? 0.012 : k === 2 || k === 10 ? -0.020 : 0);
const R2 = row(2, [0, 1.5, 3, 4.5, 6, 7.5, 9, 10.5], k => k === 0 ? 0.036 : Math.abs(k - 6) === 4.5 ? 0.034 : 0);
const R3 = row(3, [0, 1.5, 3, 4.5, 6, 7.5, 9, 10.5]);
const R4 = row(4, [0, 1.5, 3, 4.6, 6, 7.4, 9, 10.5]);
const R5 = row(5, [0, 1.5, 3, 5.2, 6, 7.4, 9, 10.5]);
// the neck swells out under each row of feathers, so only their tips need faces
const LOWROW = [[0, 6.35, 30], [1.45, 6.4, 22], [2.9, 6.5, 18], [4.3, 6.3, 18], [6, 6, 8], [7.7, 6.3, 20], [9.1, 6.5, 20], [10.55, 6.4, 22]].map(([k, s, l]) => place(shellAt(s, k, l / 1000, 1.02)));
const UPROW = [[0.72, 7.8, 44], [2.15, 7.85, 36], [3.6, 8, 32], [4.95, 8.2, 24], [6, 8, 0], [7.05, 8.2, 24], [8.4, 8, 32], [9.85, 7.85, 36], [11.28, 7.8, 44]].map(([k, s, l]) => place(shellAt(s, k, l / 1000)));
const R9 = row(9, [0.9, 2.5, 4.3, 6, 7.7, 9.5, 11.1], () => 0.004);
const R10 = row(10, [0.9, 2.5, 4.3, 6, 7.7, 9.5, 11.1]);
const R11 = [1.5, 3.7, 6, 8.3, 10.5].map(k => place(shellAt(11, k, 0, 0.92)));
{
  const trunk = newChart(), neck = newChart();
  for (const [a, b] of [[R0, R1], [R1, R2], [R2, R3], [R3, R4]]) zip("shell", "skin", trunk, again(a), again(b));
  // the two bands the hole cuts through run round to either side of it
  zip("shell", "skin", trunk, R4.slice(0, 3), R5.slice(0, 3));
  zip("shell", "skin", trunk, again(R4).slice(3), again(R5).slice(3));
  zip("shell", "skin", trunk, R5.slice(0, 3), LOWROW.slice(0, 3));
  zip("shell", "skin", trunk, again(R5).slice(3), again(LOWROW).slice(3));
  for (const [a, b] of [[LOWROW, UPROW], [UPROW, R9], [R9, R10], [R10, R11]]) zip("shell", "skin", neck, again(a), again(b));
  // tail end
  const e = planar(V(-1, 0.3, 0).normalize());
  for (let i = 1; i < 3; i++) flat("shell", "body", e.chart, [R0[0].p, R0[i].p, R0[i + 1].p], V(-1, 0.3, 0), e.e1, e.e2);
  // skin round the ragged hole
  const angle = (s, k) => (Math.atan2(k - HK, s - HS) + Math.PI * 2) % (Math.PI * 2);
  const outer = [R4[2], R4[3], R5[3], LOWROW[3], LOWROW[2], R5[2]].map(v => ({ ...v, a: angle(v.s, v.k), v })).sort((a, b) => a.a - b.a);
  const inner = HOLE.map((h, i) => ({ a: h.a, v: place({ ...holeSurf[i], s: h.s, k: h.k, a: [0, 0] }) }));
  const ang = (r, x) => r[x % r.length].a + Math.floor(x / r.length) * Math.PI * 2;
  let i = 0, j = 0; const no = outer.length, ni = inner.length;
  while (i < no || j < ni) {
    if (j >= ni || (i < no && ang(outer, i + 1) <= ang(inner, j + 1))) { tri("shell", "skin", trunk, outer[i % no].v, outer[(i + 1) % no].v, inner[j % ni].v); i++; }
    else { tri("shell", "skin", trunk, inner[j % ni].v, inner[(j + 1) % ni].v, outer[i % no].v); j++; }
  }
}

/* ---------------- the hollow: one bowl, its broken edge painted round the top ---------------- */
{
  const inward = holeC.n.clone().negate(), mid = holeC.p, rim = holeSurf.map(h => h.p);
  const e1 = V(0, 0, 1).cross(holeC.n).normalize(), e2 = holeC.n.clone().cross(e1);
  const deep = p => p.clone().sub(mid).multiplyScalar(0.84).add(mid).addScaledVector(inward, 0.205);
  const pick = [0, 2, 4, 6, 8], floor = pick.map(i => deep(rim[i])), ch = newChart();
  const vert = (p, u, d) => ({ p, n: mid.clone().addScaledVector(inward, 0.06).sub(p).normalize(), t: [u, d * 0.2], a: [d, 0] });
  let u = 0; const run = [0];
  for (let i = 0; i < 10; i++) run.push(u += rim[i].distanceTo(rim[(i + 1) % 10]));
  for (let q = 0; q < 5; q++) {
    const i = pick[q], a = vert(rim[i], run[i], 0), b = vert(rim[i + 1], run[i + 1], 0), c = vert(rim[(i + 2) % 10], run[i + 2], 0);
    const A = vert(floor[q], run[i], 1), C = vert(floor[(q + 1) % 5], run[i + 2], 1), inN = V(0, 0, 0).add(a.n).add(b.n).add(c.n);
    tri("shell", "hollow", ch, a, b, A, inN); tri("shell", "hollow", ch, b, C, A, inN); tri("shell", "hollow", ch, b, c, C, inN);
  }
  const fch = newChart();
  for (let i = 1; i < 4; i++) flat("shell", "inside", fch, [floor[0], floor[i], floor[i + 1]], holeC.n, e1, e2, [[1, 0], [1, 0], [1, 0]]);
  const a = mid.clone().addScaledVector(inward, 0.13).addScaledVector(e2, -0.15).addScaledVector(e1, 0.05);
  const b = mid.clone().addScaledVector(inward, 0.15).addScaledVector(e2, 0.15).addScaledVector(e1, -0.04), dir = b.clone().sub(a);
  const ARMBACK = [0, 1, 2].reduce((m, k) => { const r = ringAt(a, dir, 1, 3), d = j => r[j].clone().add(r[(j + 1) % 3]).addScaledVector(a, -2).dot(holeC.n); return d(k) < d(m) ? k : m; }, 0);
  loft("shell", "armature", [ringAt(a, dir, 0.026, 3), ringAt(b, dir, 0.026, 3)], { skip: (i, k) => k === ARMBACK });
}

/* ---------------- wings: one sheet each, the feathers baked on, real points at the back ---------------- */
const INWING = HI.filter(t => t.kind === "wing").map(t => ({ ...t, side: Math.sign(t.v[0].p.z) }));
// the topmost wing feather at x, y: its height, corner weights and triangle
function wingHit(x, y, side) {
  let best = null;
  for (const t of INWING) {
    if (t.side !== side) continue;
    const [a, b, c] = t.v.map(v => v.p), d = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
    if (Math.abs(d) < 1e-9) continue;
    const u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / d, v = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / d, w = 1 - u - v;
    if (u < -1e-3 || v < -1e-3 || w < -1e-3) continue;
    const z = (u * a.z + v * b.z + w * c.z) * side;
    if (!best || z > best.z) best = { z, t, u, v, w };
  }
  return best;
}
const WPTS = { A: [0.318, 1.345], B: [0.13, 1.343], C: [-0.31, 1.285], D: [-0.479, 1.209], E: [-0.335, 1.162], F: [-0.530, 1.068], G: [-0.32, 1.028],
  H: [-0.449, 0.928], J: [-0.21, 0.905], K: [-0.307, 0.817], L: [-0.147, 0.818], M: [0.084, 0.880], N: [0.312, 0.998], Q: [0.330, 1.17], U: [-0.05, 1.316],
  P: [0.15, 1.19], R: [0.15, 1.05], S: [-0.10, 1.16], T: [-0.10, 1.00] };
const WFACES = "ABP BUS UCS BSP APQ QPR QRN NRM MRT PST PTR CDE CES EFG SEG SGT GHJ GJT JKL JLT LMT".split(" ");
const SINK = 0.03, EDGE = "ABUCDEFGHJKLMNQ";
// how far out the low shell itself stands at x, y
const lowSkin = TRIS.filter(t => t.kind === "skin").map(t => t.v.map(v => v.p));
const lowZ = (x, y, side) => lowSkin.reduce((z, [a, b, c]) => {
  const d = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y), u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / d, v = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / d;
  return Math.abs(d) < 1e-9 || u < 0 || v < 0 || u + v > 1 ? z : Math.max(z, side * (u * a.z + v * b.z + (1 - u - v) * c.z));
}, 0);
for (const side of [1, -1]) {
  const ch = newChart(), W = {};
  for (const [name, [x, y]] of Object.entries(WPTS)) {
    let z;
    if ("ANQ".includes(name)) z = sideZ(x, y) + 0.004;
    else if (EDGE.includes(name)) { const l = Math.hypot(x, y - 1.08), h = wingHit(x - x / l * 0.012, y - (y - 1.08) / l * 0.012, side); z = h ? h.z : sideZ(x, y) + 0.025; }
    else { const hs = [[0, 0], [0.02, 0], [-0.02, 0], [0, 0.02], [0, -0.02]].map(([a, b]) => wingHit(x + a, y + b, side)?.z ?? 0); z = Math.max(...hs) * 0.6 + hs.reduce((a, b) => a + b, 0) / 5 * 0.4; }
    z = Math.max(z, lowZ(x, y, side) + 0.006);
    if (name === "C") z += 0.014;
    W[name] = { p: V(x, y, z * side), n: V(0, 0, 0), t: [x, y * 1.15], a: [0, 0] };
  }
  const F = WFACES.map(f => [...f].map(q => W[q]));
  for (const [a, b, c] of F) { const n = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)); if (n.z * side < 0) n.negate(); for (const v of [a, b, c]) v.n.add(n); }
  Object.values(W).forEach(v => v.n.normalize());
  for (const [a, b, c] of F) tri("shell", "sheet", ch, a, b, c, V(0, 0, side));
}
// body corners behind a wing stay well inside it, or the shell comes through between the feathers
{
  const sheets = TRIS.filter(t => t.kind === "sheet").map(t => t.v.map(v => v.p));
  for (const p of new Set(TRIS.filter(t => t.kind === "skin").flatMap(t => t.v.map(v => v.p)))) {
    const side = Math.sign(p.z);
    for (const [a, b, c] of sheets) {
      if (a.z * side < 0) continue;
      const d = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y), u = ((b.y - c.y) * (p.x - c.x) + (c.x - b.x) * (p.y - c.y)) / d, v = ((c.y - a.y) * (p.x - c.x) + (a.x - c.x) * (p.y - c.y)) / d;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const z = side * (u * a.z + v * b.z + (1 - u - v) * c.z) - SINK;
      if (p.z * side > z) p.z = side * z;
    }
  }
}
// body faces wholly behind a wing are never seen
{
  const poly = [...EDGE].map(q => WPTS[q]);
  const clear = p => {
    let inside = false, near = 1e9;
    poly.forEach(([x1, y1], i) => {
      const [x2, y2] = poly[(i + 1) % poly.length];
      if ((y1 > p.y) !== (y2 > p.y) && p.x < (x2 - x1) * (p.y - y1) / (y2 - y1) + x1) inside = !inside;
      const t = clamp(((p.x - x1) * (x2 - x1) + (p.y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2));
      near = Math.min(near, Math.hypot(p.x - x1 - t * (x2 - x1), p.y - y1 - t * (y2 - y1)));
    });
    return inside && near > 0.02;
  };
  TRIS = TRIS.filter(t => t.kind !== "skin" || !t.v.every(v => clear(v.p) && Math.abs(v.p.z) > 0.12));
}

/* ---------------- loose feather tips round the neck and over the tail: two faces each ---------------- */
{
  const skin = TRIS.filter(t => t.kind === "skin").map(t => t.v.map(v => v.p)), ray = new THREE.Ray(), hit = V(0, 0, 0);
  const onSkin = (s, k, lift) => { // a point on the low shell over a place on the detailed one
    const q = surf(s, k); let far = null;
    ray.set(q.p.clone().addScaledVector(q.n, 0.12), q.n.clone().negate());
    for (const [a, b, c] of skin) if (ray.intersectTriangle(a, b, c, false, hit)) { const l = 0.12 - hit.distanceTo(ray.origin); if (Math.abs(l) < 0.12 && (far === null || l > far)) far = l; }
    return q.p.addScaledVector(q.n, (far ?? 0) + lift);
  };
  const FEATHERS = HI.filter(t => t.kind === "hackle"); let nth = 0;
  const tip = (s0, s1, k, kw, lift, dk) => {
    const sm = mix(s0, s1, 0.56), L = onSkin(sm, k - kw + dk * 0.6, -0.003), R = onSkin(sm, k + kw + dk * 0.6, -0.003), M = onSkin(mix(s0, s1, 0.5), k + dk * 0.5, 0.004);
    const T = surf(s1, k + dk, lift).p, over = onSkin(s1, k + dk, 0.018), n = surf(s1, k + dk).n;
    if (over.clone().sub(T).dot(n) > 0) T.copy(over);
    const pts = [L, R, M, T], e1 = T.clone().sub(M).normalize(), e2 = n.clone().cross(e1).normalize(), ch = newChart();
    // shading comes from the whole feather, so the tip runs on from its painted root
    const aux = [[0.56, -1], [0.56, 1], [0.5, 0], [1, 0]], whole = FEATHERS.slice(nth * 5, nth * 5 + 5).flatMap(t => t.v); nth++;
    const vs = pts.map((p, i) => ({ p, n: whole.find(v => v.a[0] === aux[i][0] && v.a[1] === aux[i][1]).n, t: [p.dot(e1), p.dot(e2)], a: aux[i] }));
    tri("shell", "hackle", ch, vs[0], vs[2], vs[3], n); tri("shell", "hackle", ch, vs[2], vs[1], vs[3], n);
  };
  for (const [k, s1] of [[0, 5.0], [1.45, 5.15], [-1.45, 5.15], [2.9, 5.45], [-2.9, 5.45], [4.3, 6.0], [-4.3, 6.0]]) tip(7.7, s1, k, 0.88, 0.040, k * 0.02);
  for (const [k, s1] of [[0.72, 6.6], [-0.72, 6.6], [2.15, 6.75], [-2.15, 6.75], [3.6, 7.05], [-3.6, 7.05], [4.95, 7.5], [-4.95, 7.5]]) tip(9.0, s1, k, 0.80, 0.044, k * 0.02);
  for (const [k, s0, s1] of [[0, 2.7, 0.45], [1.25, 2.5, 0.3], [-1.25, 2.5, 0.3]]) tip(s0, s1, k, 0.72, 0.042, k * 0.12);
}

/* ================= head ================= */
// comb: a plate with a real edge; the front and the tallest tips stay blunt, the others close to a point
{
  const O = [[0.625, 1.955, 0], [0.655, 2.065, 1], [0.615, 2.085, 0], [0.595, 2.170, 1], [0.535, 2.112, 0], [0.500, 2.200, 1], [0.448, 2.120, 0],
    [0.392, 2.190, 1], [0.368, 2.100, 0], [0.292, 2.130, 1], [0.305, 2.050, 0], [0.265, 1.985, 1], [0.370, 1.955, 0]];
  const faces = THREE.ShapeUtils.triangulateShape(O.map(p => new THREE.Vector2(p[0], p[1])), []);
  const thick = i => (i === 0 || i === 12) ? 0.040 : i === 1 || i === 5 ? 0.016 : O[i][2] ? 0 : 0.028;
  for (const side of [1, -1]) {
    const ch = newChart();
    patch("shell", "comb", O.map((p, i) => V(p[0], p[1], side * thick(i))), faces, [V(0, 0, side)], () => ({ chart: ch, e1: V(1, 0, 0), e2: V(0, 1, 0) }), O.map(p => [p[2], 0]));
  }
  const ch = newChart(); let u = 0;
  for (let i = 0; i < 11; i++) {
    const a = O[i], b = O[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const out = V(b[1] - a[1], a[0] - b[0], 0).normalize();
    if (out.y < 0 && i > 0 && i < 10) out.negate();
    const q = (p, j, s, uu) => ({ p: V(p[0], p[1], s * thick(j)), n: out, t: [uu, s * 0.04], a: [1, 0] });
    const A = q(a, i, 1, u), B = q(b, i + 1, 1, u + d), C = q(b, i + 1, -1, u + d), D = q(a, i, -1, u);
    if (thick(i + 1)) tri("shell", "comb", ch, A, B, C, out);
    if (thick(i)) tri("shell", "comb", ch, A, C, D, out);
    u += d;
  }
}
// wattles
for (const side of [1, -1]) {
  const rings = [[0.587, 1.850, 0.036, 0.024, 0.020], [0.593, 1.690, 0.052, 0.054, 0.033], [0.575, 1.620, 0.050, 0, 0]].map(([x, y, z, rx, rz]) => Array.from({ length: 4 }, (_, k) => {
    const th = k / 4 * Math.PI * 2;
    return V(x + Math.cos(th) * rx, y, side * (z + Math.sin(th) * rz));
  }));
  loft("shell", "wattle", rings);
}
// beak: one closed hook
{
  const st = [[0.588, 1.916, 0.073, 0.060, 0.0], [0.662, 1.920, 0.048, 0.038, -0.10], [0.714, 1.901, 0.028, 0.021, -0.55]];
  const rings = st.map(([x, y, h, w, pitch]) => ringAt(V(x, y, 0), V(Math.cos(pitch), Math.sin(pitch), 0), h, 5, 0, w));
  rings.push(rings[0].map(() => V(0.737, 1.842, 0)));
  loft("shell", "beak", rings, { aux: (i, k) => [Math.cos(k / 5 * Math.PI * 2), 0] });
}
// eyes with a heavy upper lid
for (const side of [1, -1]) {
  const e = surf(9.65, side * 2.35), n = e.n.clone().add(V(0.15, -0.05, side * 0.35)).normalize(), c = e.p.clone().addScaledVector(n, 0.004);
  const fw = V(1, -0.1, 0).addScaledVector(n, -V(1, -0.1, 0).dot(n)).normalize(), up = n.clone().cross(fw).normalize(); if (up.y < 0) up.negate();
  const at = (x, y, z) => c.clone().addScaledVector(fw, x).addScaledVector(up, y).addScaledVector(n, z);
  const ring = [[0.044, -0.002], [0.024, 0.027], [-0.012, 0.031], [-0.038, 0.006], [-0.026, -0.024], [0.016, -0.028]], ch = newChart(), lc = newChart();
  patch("shell", "eye", [at(0, 0, 0.022), ...ring.map(([x, y]) => at(x, y, 0.004))], ring.map((_, i) => [0, 1 + i, 1 + (i + 1) % 6]), [n], () => ({ chart: ch, e1: fw, e2: up }), [[0, 0], ...ring.map(([x, y]) => [x / 0.044, y / 0.044])]);
  const B = [at(0.062, 0.006, -0.008), at(0.024, 0.037, 0.024), at(-0.024, 0.039, 0.022), at(-0.056, 0.012, -0.008), at(0.02, 0.064, -0.012), at(-0.022, 0.066, -0.012)];
  patch("shell", "lid", B, [[0, 4, 1], [1, 4, 5], [1, 5, 2], [2, 5, 3]], [n], () => ({ chart: lc, e1: fw, e2: up }));
}

/* ================= tail: each plume one two-sided sheet, folded along its rib ================= */
function bez(P, t) {
  const u = 1 - t;
  return [0, 1].map(i => u * u * u * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t * t * t * P[3][i]);
}
function plume(P, z0, yaw, width, snap, roll, joints = 6) {
  // break points share out the bend as well as the length, so the arch stays smooth
  const run = [0];
  for (let i = 1, pa = null; i <= 100; i++) {
    const a = bez(P, (i - 1) / 100), b = bez(P, i / 100), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    let da = pa === null ? 0 : Math.abs(ang - pa); if (da > Math.PI) da = Math.PI * 2 - da;
    run.push(run[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]) + da * 0.30); pa = ang;
  }
  const where = f => run.findIndex(v => v >= f * run[100] - 1e-9) / 100;
  const ts = snap ? [0, 0.17, 0.34] : Array.from({ length: joints + 1 }, (_, i) => where(i / joints));
  const wd = snap ? [0.70, 0.92, 1] : joints === 6 ? [0.72, 0.94, 1, 1, 0.92, 0.76, 0.42] : [0.72, 0.97, 1, 0.96, 0.80, 0.42];
  const at = t => { const [x, y] = bez(P, t); return V(x, y, z0 + (P[0][0] - x) * yaw); };
  const side = Math.sign(yaw) || 1, outs = [];
  const rings = ts.map((t, i) => {
    const d = at(Math.min(1, t + 0.02)).sub(at(Math.max(0, t - 0.02))).normalize(), c = at(t);
    const turn = roll * (0.35 + 0.65 * Math.sin(t * Math.PI * 0.8));
    const nn = V(-d.y, d.x, 0).normalize().multiplyScalar(Math.cos(turn)).add(V(0, 0, side * Math.sin(turn))).normalize();
    const out = d.clone().cross(nn).normalize(); if (out.z * side < 0) out.negate();
    outs.push(out);
    const w = width * wd[i], th = 0.016 * (1 - t * 0.55), edge = c.clone().addScaledVector(out, -0.34 * w);
    return [edge.clone().addScaledVector(nn, w), c.clone().addScaledVector(out, th * (snap ? 1 : 0.4)), edge.clone().addScaledVector(nn, -w), c.clone().addScaledVector(out, -th * 1.4)];
  });
  const last = rings[rings.length - 1], d = snap ? at(0.36).sub(at(0.32)).normalize() : at(1).sub(at(0.96)).normalize();
  if (snap) [0.050, -0.012, 0.016, -0.030].forEach((o, i) => last[i].addScaledVector(d, o)); // ragged break
  else last[1].addScaledVector(d, 0.030); // the rib runs on into a blunt tip
  const len = [0];
  for (let i = 1; i < rings.length; i++) len.push(len[i - 1] + at(ts[i]).distanceTo(at(ts[i - 1])));
  const strip = (k, j, from, sign) => {
    const ch = newChart();
    const ns = rings.map((r, i) => {
      const n = r[j].clone().sub(r[k]).cross(rings[Math.min(i + 1, rings.length - 1)][k].clone().sub(rings[Math.max(0, i - 1)][k])).normalize();
      return n.dot(outs[i]) * sign < 0 ? n.negate() : n;
    });
    const v = (i, q, s) => ({ p: rings[i][q], n: ns[i], t: [len[i], s * width * 1.1], a: [ts[i], q % 2 ? 0 : 1] });
    for (let i = from; i < rings.length - 1; i++) {
      const A = v(i, k, 0), B = v(i + 1, k, 0), C = v(i + 1, j, 1), D = v(i, j, 1);
      tri("tail", "tail", ch, A, B, C, ns[i]); tri("tail", "tail", ch, A, C, D, ns[i]);
    }
  };
  strip(0, 1, 0, 1); strip(1, 2, 0, 1);
  if (snap) { // a back half and a dark throat only where the break shows its thickness
    strip(2, 3, 1, -1); strip(3, 0, 1, -1);
    const pl = planar(d.clone()), mid = last.reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(0.25);
    for (const f of [[0, 1, 3], [1, 2, 3]]) flat("tail", "snap", pl.chart, f.map(i => last[i].clone().lerp(mid, 0.03).addScaledVector(d, i === 1 || i === 3 ? -0.03 : -0.004)), d, pl.e1, pl.e2, f.map(i => [i % 2 ? 1 : 0, 0]));
  }
}
plume([[-0.44, 1.28], [-0.37, 1.98], [-0.71, 2.12], [-0.745, 1.54]], 0.015, 0.20, 0.090, false, 0.45);
plume([[-0.42, 1.28], [-0.39, 1.84], [-0.78, 1.90], [-0.755, 1.24]], -0.035, -0.36, 0.090, false, 0.60);
plume([[-0.43, 1.26], [-0.46, 1.70], [-0.79, 1.68], [-0.720, 1.05]], 0.055, 0.46, 0.088, false, 0.65);
plume([[-0.43, 1.23], [-0.50, 1.55], [-0.76, 1.47], [-0.660, 0.93]], -0.070, -0.55, 0.084, false, 0.75, 5);
plume([[-0.42, 1.21], [-0.52, 1.42], [-0.68, 1.30], [-0.580, 0.91]], 0.085, 0.62, 0.078, false, 0.80, 5);
plume([[-0.25, 1.20], [-0.19, 1.66], [-0.36, 1.92], [-0.700, 1.60]], 0.100, 0.20, 0.080, true, 0.40);

/* ================= legs and feet ================= */
const PLATE = { x0: -0.33, x1: 0.63, z: 0.33, h: 0.035 };
const FEET = [{ x: 0.04, z: 0.19, yaw: 0.12 }, { x: 0.20, z: -0.19, yaw: -0.10 }];
for (const f of FEET) {
  const up = V(0, 1, 0), low = PLATE.h - 0.003;
  // thigh: four corners where it is buried, six where it shows, a zigzag hem
  const hem = [[-0.040, 0.875, 0.140, 4], [-0.005, 0.69, 0.126, 6], [0.012, 0.565, 0.082, 6]].map(([dx, y, r, n], i) => {
    const c = V(f.x + dx, y, f.z * (y > 0.8 ? 0.82 : 1));
    return [...ringAt(c, up, r, n), ringAt(c, up, r, n)[0]].map((p, k) => {
      const nr = p.clone().sub(c).setY(i === 1 ? 0.02 : i ? -0.03 : 0).normalize();
      if (i === 2) { if (k % 2) p.y += 0.022; else { p.y -= 0.022; p.x += (p.x - c.x) * 0.10; p.z += (p.z - c.z) * 0.10; } }
      return { p, n: nr, k: k / n * 12, t: [[0, 0.185, 0.32][i], k / n * 0.78], a: [0, 0] };
    });
  });
  const ch = newChart(); zip("shell", "thigh", ch, hem[0], hem[1]); zip("shell", "thigh", ch, hem[1], hem[2]);
  loft("legs", "leg", [[0.015, 0.60, 0.064], [-0.022, 0.34, 0.055], [0.0, 0.08, 0.074]].map(([dx, y, r]) => ringAt(V(f.x + dx, y, f.z), up, r, 5)));
  // toes: three spread forward and one back, open underneath where they lie on the plate
  for (const [a, L] of [[0.03, 0.235], [0.72, 0.195], [-0.70, 0.195], [Math.PI - 0.1, 0.14]]) {
    const ang = a + f.yaw, d = V(Math.cos(ang), 0, Math.sin(ang)), side = V(-d.z, 0, d.x), back = L < 0.15;
    const ring = (dist, y, w) => (back ? [[0, 1], [-1.05, 0], [1.05, 0]] : [[0.62, 1], [-0.62, 1], [-1, 0], [1, 0]]).map(([s, t]) =>
      V(f.x, t ? y : low, f.z).addScaledVector(d, dist).addScaledVector(side, s * w));
    const r0 = ring(0.0, PLATE.h + 0.120, 0.052), r2 = ring(L * 0.82, PLATE.h + 0.068, 0.030), tip = r0.map(() => V(f.x, PLATE.h + 0.001, f.z).addScaledVector(d, L + 0.045));
    const skip = (i, k) => k === (back ? 1 : 2);
    loft("legs", "leg", [r0, r2], { skip }); loft("legs", "claw", [r2, tip], { skip });
  }
  const base = ringAt(V(f.x - 0.05, 0.27, f.z), V(-1, 0.3, 0), 0.028, 3), tip = V(f.x - 0.135, 0.315, f.z);
  loft("legs", "claw", [base, base.map(() => tip)]);
}

/* ================= steel plate and bolts ================= */
{
  const { x0, x1, z, h } = PLATE;
  const c = [V(x0, 0, -z), V(x1, 0, -z), V(x1, 0, z), V(x0, 0, z)], t = c.map(p => p.clone().setY(h));
  const quad = (q, n, e1, e2) => {
    const ch = newChart();
    flat("base", "steel", ch, [q[0], q[1], q[2]], n, e1, e2); flat("base", "steel", ch, [q[0], q[2], q[3]], n, e1, e2);
  };
  quad(t, V(0, 1, 0), V(1, 0, 0), V(0, 0, 1));
  quad(c, V(0, -1, 0), V(1, 0, 0), V(0, 0, 1));
  [V(0, 0, -1), V(1, 0, 0), V(0, 0, 1), V(-1, 0, 0)].forEach((n, i) => { const j = (i + 1) % 4; quad([c[i], c[j], t[j], t[i]], n, n.x ? V(0, 0, 1) : V(1, 0, 0), V(0, 1, 0)); });
}
// bolt heads sit in the forks of the toes: two sides and a top
for (const f of FEET) for (const a of [0.38, -0.34]) {
  const p = V(f.x + Math.cos(a + f.yaw) * 0.175, 0, f.z + Math.sin(a + f.yaw) * 0.175);
  const at = (q, y) => V(p.x + Math.cos(a + f.yaw + q * Math.PI / 2) * 0.031, y, p.z + Math.sin(a + f.yaw + q * Math.PI / 2) * 0.031);
  const lo = [-1, 0, 1].map(q => at(q, PLATE.h - 0.002)), hi = [-1, 0, 1, 2].map(q => at(q, PLATE.h + 0.028)), up = V(0, 1, 0);
  for (const k of [0, 1]) {
    const n = lo[k].clone().add(lo[k + 1]).multiplyScalar(0.5).sub(p).setY(0).normalize(), e = up.clone().cross(n), ch = newChart();
    flat("base", "bolt", ch, [lo[k], lo[k + 1], hi[k + 1]], n, e, up); flat("base", "bolt", ch, [lo[k], hi[k + 1], hi[k]], n, e, up);
  }
  const ch = newChart();
  for (const k of [1, 2]) flat("base", "bolt", ch, [hi[0], hi[k], hi[k + 1]], up, V(1, 0, 0), V(0, 0, 1));
}

/* ================= paint ================= */
const rgb = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const blend = (c, d, t) => { c[0] = mix(c[0], d[0], t); c[1] = mix(c[1], d[1], t); c[2] = mix(c[2], d[2], t); };
const PAPER = rgb(0x8b816a), CHALK = rgb(0xaaa492), GRIME = rgb(0x443c2e), RED = rgb(0x62342f), REDPALE = rgb(0x76504a),
  GREEN = rgb(0x4d5647), GREENPALE = rgb(0x666d5e), OCHRE = rgb(0x736448), OCHREPALE = rgb(0x877a5c), STEEL = rgb(0x67665f),
  RUST = rgb(0x5a4334), DIM = rgb(0x5a5042), DEEP = rgb(0x2e2922), MAT = rgb(0x968c73), HORN = rgb(0x4b4030);

const wingLow = [[-0.52, 1.04], [-0.44, 0.90], [-0.30, 0.79], [-0.04, 0.84], [0.13, 0.90], [0.36, 0.99], [0.46, 1.08]];
function lowY(x) {
  if (x <= wingLow[0][0]) return wingLow[0][1];
  for (let i = 1; i < wingLow.length; i++) if (x <= wingLow[i][0]) {
    const [a, b] = wingLow[i - 1], [c, d] = wingLow[i];
    return mix(b, d, (x - a) / (c - a));
  }
  return wingLow[wingLow.length - 1][1];
}
function segDist(p, a, b) {
  const ab = b.clone().sub(a), t = clamp(p.clone().sub(a).dot(ab) / ab.lengthSq());
  return [p.distanceTo(a.clone().addScaledVector(ab, t)), t];
}
// hairline cracks running out from the break, thinning to nothing
const CRACKS = [[5, [[3.75, 4.3], [3.4, 4.15], [3.05, 4.35]]], [1, [[6.05, 4.95], [6.45, 5.2], [6.7, 5.6]]], [4, [[4.2, 5.25], [3.95, 5.7], [3.6, 5.85]]]]
  .map(([h, q]) => [holeSurf[h].p, ...q.map(([s, k]) => surf(s, k).p)]);
const eyePos = [1, -1].map(s => surf(9.65, s * 2.35).p);

// bleaching on the back, a dark film under the wings and down the seam
function weather(c, P, N, pale, chalkAmt, seam) {
  const n1 = fbm(P, 7), n2 = fbm(V(P.z + 3, P.x, P.y), 19);
  const back = sstep(0.28, 0.80, N.y + (n1 - 0.5) * 0.7 + (n2 - 0.5) * 0.25) * sstep(0.50, 0.20, P.x) * sstep(0.95, 1.2, P.y);
  blend(c, pale, back * chalkAmt * (0.8 + 0.4 * n2));
  // under the wings
  const az = Math.abs(P.z), d = lowY(P.x) + 0.03 - P.y;
  if (az > 0.07 && d > -0.05 && P.x > -0.55 && P.x < 0.5 && P.y < 1.2) {
    const drip = noise(P.x * 34, P.y * 3.5, P.z * 9);
    const reach = 0.11 + 0.19 * drip * drip;
    const g = sstep(reach, 0.0, d + (n2 - 0.5) * 0.06) * sstep(0.07, 0.15, az) * sstep(0.5, 0.38, P.x);
    blend(c, GRIME, g * (0.66 + 0.30 * n1));
  }
  if (N.y < -0.45) blend(c, GRIME, sstep(-0.45, -0.95, N.y) * 0.3 * n1 * sstep(1.2, 0.8, P.y));
  if (seam) {
    const w = 0.022 + 0.060 * fbm(V(P.x * 1.3, P.y, 0), 11) * (N.y > 0.5 ? 0.4 : 1);
    blend(c, GRIME, sstep(w, 0.0, az) * (N.y > 0.5 && P.x < 0.3 ? 0.18 : 0.45) * (0.6 + 0.6 * n2));
    blend(c, DEEP, sstep(0.008, 0.002, az) * 0.16);
  }
}

function paint(kind, P, N, a, au) {
  let c;
  const n2 = fbm(P, 23);
  switch (kind) {
    case "body": case "thigh": {
      c = PAPER.slice(); weather(c, P, N, CHALK, 0.9, kind === "body");
      // red bare face round each eye
      if (P.y > 1.74 && P.x > 0.40) {
        for (const e of eyePos) if (P.z * e.z > 0) {
          const q = P.clone().sub(e);
          const d = Math.hypot(q.x * 0.82 - q.y * 0.2, q.y * 1.12 + q.x * 0.25, q.z * 0.6) + (n2 - 0.5) * 0.02;
          blend(c, RED, sstep(0.100, 0.082, d) * 0.95);
        }
      }
      if (kind === "body") {
        // soft moulded shadow under the wing and cape, scalloped breast left plain
        const dh = Math.min(...holeSurf.map((h, i) => segDist(P, h.p, holeSurf[(i + 1) % holeSurf.length].p)[0]));
        if (dh < 0.06) {
          blend(c, MAT, sstep(0.020, 0.006, dh + (noise(P.x * 90, P.y * 90, P.z * 90) - 0.5) * 0.022) * 0.45);
          blend(c, GRIME, sstep(0.060, 0.02, dh) * 0.20 * n2);
        }
        for (const cr of CRACKS) {
          let done = 0; const total = cr.length - 1;
          for (let i = 0; i < total; i++) {
            const [d, t] = segDist(P, cr[i], cr[i + 1]);
            const w = 0.0062 * (1 - (i + t) / total);
            if (d < w && !done) { blend(c, DEEP, 0.55 * sstep(w, w * 0.4, d)); done = 1; }
          }
        }
      }
      break;
    }
    case "hackle": case "wing": {
      c = PAPER.slice(); weather(c, P, N, CHALK, 0.9, false);
      const [u, v] = a;
      // tucked root in shadow, a soft dark edge and a pale crest, then the quill
      blend(c, GRIME, sstep(0.46, 0.04, u) * (kind === "wing" ? 0.48 : 0.30));
      const edge = Math.max(Math.abs(v), sstep(0.78, 1.0, u));
      blend(c, GRIME, sstep(0.60, 0.98, edge) * (v < 0 || kind === "hackle" ? 0.40 : 0.22));
      blend(c, CHALK, sstep(0.40, 0.62, v) * sstep(0.90, 0.66, v) * 0.22);
      const q = Math.abs(v + 0.02);
      if (u > 0.14 && u < 0.86) {
        blend(c, GRIME, sstep(0.10, 0.03, q) * 0.45 * sstep(0.86, 0.6, u));
        blend(c, CHALK, sstep(0.08, 0.14, v) * sstep(0.24, 0.14, v) * 0.35);
      }
      break;
    }
    case "lid": c = RED.slice(); blend(c, GRIME, 0.25); break;
    case "comb": case "wattle":
      c = RED.slice();
      blend(c, REDPALE, sstep(0.45, 0.9, N.y + (n2 - 0.5) * 0.7) * 0.45 * sstep(0.45, 0.25, P.x + (kind === "comb" ? 0 : 1)));
      if (kind === "comb") blend(c, GRIME, sstep(2.07, 1.98, P.y + (n2 - 0.5) * 0.04) * 0.4);
      else blend(c, GRIME, sstep(1.80, 1.86, P.y) * 0.35);
      break;
    case "beak": {
      c = OCHRE.slice(); blend(c, OCHREPALE, sstep(0.5, 0.9, N.y) * 0.5);
      // lower mandible a shade darker, the closed mouth one soft line
      blend(c, GRIME, sstep(-0.42, -0.55, a[0]) * 0.22);
      blend(c, DEEP, sstep(0.14, 0.03, Math.abs(a[0] + 0.46)) * 0.5 * sstep(0.735, 0.70, P.x));
      blend(c, DEEP, sstep(0.016, 0.006, Math.hypot((P.x - 0.642) * 0.55, P.y - 1.940)) * 0.6);
      break;
    }
    case "eye": {
      const r = Math.hypot(a[0], a[1]);
      c = OCHRE.slice(); blend(c, rgb(0xa08b58), 0.5);
      blend(c, DEEP, sstep(0.36, 0.28, r)); blend(c, HORN, sstep(0.66, 0.82, r));
      blend(c, CHALK, sstep(0.14, 0.06, Math.hypot(a[0] - 0.14, a[1] - 0.14)) * 0.7);
      break;
    }
    case "tail": {
      c = GREEN.slice();
      const [u, edge] = a;
      blend(c, GREENPALE, sstep(1.3, 1.95, P.y + (fbm(P, 6) - 0.5) * 0.3) * 0.45);
      blend(c, GRIME, sstep(0.3, 0.02, u) * 0.45);
      // one soft moulded rib down the middle
      blend(c, DEEP, sstep(0.22, 0.0, edge) * 0.20 * sstep(0.94, 0.7, u));
      break;
    }
    case "snap": if (a[0] > 0) { c = GREEN.slice(); blend(c, DEEP, 0.15 + a[0] * 0.75); break; } c = GREEN.slice(); blend(c, DIM, 0.35 + (noise(P.x * 120, P.y * 120, P.z * 120) - 0.5) * 0.4); break;
    case "leg": {
      c = OCHRE.slice();
      blend(c, GRIME, sstep(0.115, 0.038, P.y + (n2 - 0.5) * 0.07) * 0.5);
      blend(c, GRIME, sstep(0.50, 0.60, P.y) * 0.4);
      break;
    }
    case "claw": c = HORN.slice(); blend(c, OCHRE, sstep(0.45, 0.9, N.y) * 0.3); break;
    case "steel": case "bolt": {
      c = STEEL.slice();
      const ed = Math.min(P.x - PLATE.x0, PLATE.x1 - P.x, PLATE.z - Math.abs(P.z));
      const rag = fbm(P, 14);
      let r = sstep(0.085, 0.0, ed + (rag - 0.5) * 0.07) * 0.85;
      if (Math.abs(N.y) < 0.5) r = 0.8;
      if (kind === "bolt") r = 0.45;
      blend(c, RUST, r);
      break;
    }
    case "armature": c = STEEL.slice(); blend(c, RUST, 0.35 + n2 * 0.4); blend(c, DEEP, 0.15); break;
    case "wall": {
      c = MAT.slice();
      const fib = noise(P.x * 260, P.y * 45, P.z * 260), fib2 = noise(P.x * 50, P.y * 250, P.z * 90);
      blend(c, DIM, sstep(0.55, 0.85, fib) * 0.5 + sstep(0.62, 0.9, fib2) * 0.35 + 0.15 + a[0] * 0.28);
      break;
    }
    case "hollow": { // the frayed broken edge, then the dim inside
      const rag = (noise(P.x * 60, P.y * 60, P.z * 60) - 0.5) * 0.05;
      const rim = paint("wall", P, N, [clamp(a[0] * 8), 0]), deep = paint("inside", P, N, [mix(0.15, 0.95, a[0]), 0]);
      blend(rim, deep, sstep(0.085, 0.13, a[0] + rag));
      return rim;
    }
    case "inside": {
      c = DIM.slice();
      blend(c, DEEP, sstep(0.1, 1.0, a[0]) * 0.8);
      const mat = noise(P.x * 40, P.y * 40, P.z * 40);
      blend(c, MAT, sstep(0.55, 0.85, mat) * 0.20 * (1 - a[0] * 0.7));
      break;
    }
    default: c = PAPER.slice();
  }
  // slow unevenness of old gelcoat
  const u = 1 + (fbm(P, 3.2) - 0.5) * 0.17 + (fbm(V(P.y, P.z, P.x), 11) - 0.5) * 0.07;
  c[0] *= u; c[1] *= u; c[2] *= u * (1 - (noise(P.x * 2, P.y * 2, P.z * 2) - 0.5) * 0.05);
  return c;
}
/* ================= atlas and bake ================= */
const TEX = 1024, PAD = 4;
function pack() {
  const box = Array.from({ length: chartCount }, () => [1e9, 1e9, -1e9, -1e9]);
  const weight = {};
  for (const t of TRIS) {
    weight[t.chart] = t.kind === "sheet" ? 1.3 : t.kind === "inside" ? 0.45 : t.kind === "steel" && t.v[0].n.y < -0.5 ? 0.25 : (t.kind === "eye" || t.kind === "beak" || 0) ? 1.7 : 1;
    for (const v of t.v) { const b = box[t.chart]; b[0] = Math.min(b[0], v.t[0]); b[1] = Math.min(b[1], v.t[1]); b[2] = Math.max(b[2], v.t[0]); b[3] = Math.max(b[3], v.t[1]); }
  }
  const items = box.map((b, i) => ({ i, b, k: weight[i] ?? 1 })).filter(o => o.b[0] < 1e8);
  const attempt = d => {
    const list = items.map(o => {
      let w = Math.ceil((o.b[2] - o.b[0]) * d * o.k) + PAD * 2 + 1, h = Math.ceil((o.b[3] - o.b[1]) * d * o.k) + PAD * 2 + 1;
      return { ...o, w, h, rot: false };
    }).map(o => (o.h > o.w ? { ...o, w: o.h, h: o.w, rot: true } : o)).sort((a, b) => b.h - a.h || b.w - a.w);
    const sky = new Int32Array(TEX);
    for (const o of list) {
      if (o.w > TEX) return null;
      let best = 1e9, bx = 0;
      for (let x = 0; x + o.w <= TEX; x += 2) {
        let y = 0; for (let q = x; q < x + o.w; q++) if (sky[q] > y) y = sky[q];
        if (y < best) { best = y; bx = x; }
      }
      if (best + o.h > TEX) return null;
      o.x = bx; o.y = best; sky.fill(best + o.h, bx, bx + o.w);
    }
    return list;
  };
  let lo = 40, hi = 1200, res = null;
  for (let it = 0; it < 18; it++) { const m = (lo + hi) / 2, r = attempt(m); if (r) { res = r; res.d = m; lo = m; } else hi = m; }
  const map = [];
  for (const o of res) map[o.i] = o;
  for (const t of TRIS) {
    const o = map[t.chart], d = res.d * o.k;
    t.px = t.v.map(v => {
      const x = (v.t[0] - o.b[0]) * d, y = (v.t[1] - o.b[1]) * d;
      return o.rot ? [o.x + PAD + y, o.y + PAD + x] : [o.x + PAD + x, o.y + PAD + y];
    });
  }
}
// what the detailed model shows at a place on a low face: position, normal, kind and height
const HF = HI.filter(t => t.kind !== "wing").map(t => ({ ...t, q: t.v.map(v => v.p), box: new THREE.Box3().setFromPoints(t.v.map(v => v.p)) }));
const ray = new THREE.Ray(), hitP = V(0, 0, 0), bary = V(0, 0, 0);
function onHi(t, w3, P, N) {
  const s = [t.v[0], t.v[1], t.v[2]], p = V(0, 0, 0), n = V(0, 0, 0);
  s.forEach((v, i) => { p.addScaledVector(v.p, w3[i]); n.addScaledVector(v.n, w3[i]); });
  return { kind: t.kind, P: p, N: n.normalize(), a: [0, 1].map(q => s.reduce((c, v, i) => c + v.a[q] * w3[i], 0)) };
}
function seen(low, P, N) {
  if (low.kind === "sheet") {
    const side = Math.sign(P.z), h = wingHit(P.x, P.y, side);
    if (!h) return { kind: "body", P: V(P.x, P.y, side * sideZ(P.x, P.y)), N: N.clone(), a: [0, 0], h: -0.03, gap: true };
    return { ...onHi(h.t, [h.u, h.v, h.w], P, N), h: h.z - Math.abs(P.z) };
  }
  ray.origin.copy(P).addScaledVector(N, 0.06); ray.direction.copy(N).negate();
  let best = 0.18, bt = null;
  for (const t of low.near) if (ray.intersectTriangle(t.q[0], t.q[1], t.q[2], false, hitP)) {
    const d = hitP.distanceTo(ray.origin); if (d >= best) continue;
    if (t.kind === "hackle") { // the outer half of a feather is a loose tip with faces of its own
      THREE.Triangle.getBarycoord(hitP, t.q[0], t.q[1], t.q[2], bary);
      if (t.v[0].a[0] * bary.x + t.v[1].a[0] * bary.y + t.v[2].a[0] * bary.z > 0.62) continue;
    }
    best = d; bt = t;
  }
  if (!bt) return { kind: "body", P, N: N.clone(), a: [0, 0], h: 0 };
  ray.at(best, hitP); THREE.Triangle.getBarycoord(hitP, bt.q[0], bt.q[1], bt.q[2], bary);
  return { ...onHi(bt, [bary.x, bary.y, bary.z], P, N), h: 0.06 - best };
}
function bake() {
  const canvas = () => { const cv = document.createElement("canvas"); cv.width = cv.height = TEX; const g = cv.getContext("2d"); return { cv, g, img: g.createImageData(TEX, TEX) }; };
  const col = canvas(), nrm = canvas(), D = col.img.data, M = nrm.img.data;
  const done = new Uint8Array(TEX * TEX), H = new Float32Array(TEX * TEX).fill(9), chartAt = new Int16Array(TEX * TEX).fill(-1);
  for (let i = 0; i < TEX * TEX; i++) { M[i * 4] = M[i * 4 + 1] = 128; M[i * 4 + 2] = M[i * 4 + 3] = 255; }
  const grain = (x, y) => (hash(x, y, 5) * 0.5 + noise(x / 2.3, y / 2.3, 0) * 0.5 - 0.5);
  const P = V(0, 0, 0), N = V(0, 0, 0), box = new THREE.Box3();
  for (const t of TRIS) if (t.kind === "skin") { box.setFromPoints(t.v.map(v => v.p)).expandByScalar(0.13); t.near = HF.filter(h => h.box.intersectsBox(box)); }
  for (const pass of [0, 1]) for (const t of TRIS) {
    const [A, B, C] = t.px, m = pass ? 3.5 : 0, baked = t.kind === "skin" || t.kind === "sheet";
    const den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
    if (Math.abs(den) < 1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]) - m)), x1 = Math.min(TEX - 1, Math.ceil(Math.max(A[0], B[0], C[0]) + m));
    const y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]) - m)), y1 = Math.min(TEX - 1, Math.ceil(Math.max(A[1], B[1], C[1]) + m));
    const E = [[B, C], [C, A], [A, B]].map(([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1]));
    const q0 = t.v[1].p.clone().sub(t.v[0].p), q1 = t.v[2].p.clone().sub(t.v[0].p);
    const st0 = [B[0] - A[0], A[1] - B[1]], st1 = [C[0] - A[0], A[1] - C[1]];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const at = y * TEX + x;
      if (done[at]) continue;
      let u = ((B[1] - C[1]) * (x + 0.5 - C[0]) + (C[0] - B[0]) * (y + 0.5 - C[1])) / den;
      let v = ((C[1] - A[1]) * (x + 0.5 - C[0]) + (A[0] - C[0]) * (y + 0.5 - C[1])) / den;
      let w = 1 - u - v;
      const s = Math.abs(den);
      if (u < -1e-5 || v < -1e-5 || w < -1e-5) {
        if (!pass || Math.min(u * s / E[0], v * s / E[1], w * s / E[2]) < -m) continue;
        u = Math.max(0, u); v = Math.max(0, v); w = Math.max(0, w);
        const q = u + v + w; u /= q; v /= q; w /= q;
      }
      const [a, b, c] = t.v;
      P.set(0, 0, 0).addScaledVector(a.p, u).addScaledVector(b.p, v).addScaledVector(c.p, w);
      N.set(0, 0, 0).addScaledVector(a.n, u).addScaledVector(b.n, v).addScaledVector(c.n, w).normalize();
      const aux = [a.a[0] * u + b.a[0] * v + c.a[0] * w, a.a[1] * u + b.a[1] * v + c.a[1] * w];
      let px;
      if (baked) {
        // four samples a texel, or the feather edges come out as steps
        const hn = V(0, 0, 0); px = [0, 0, 0]; H[at] = 0; chartAt[at] = t.chart;
        for (const [ou, ov] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) {
          const du = ((B[1] - C[1]) * ou + (C[0] - B[0]) * ov) / den, dv = ((C[1] - A[1]) * ou + (A[0] - C[0]) * ov) / den;
          const Q = P.clone().addScaledVector(q0, dv).addScaledVector(q1, -du - dv), h = seen(t, Q, N), one = paint(h.kind, h.P, h.N, h.a);
          if (h.gap) blend(one, DEEP, 0.35);
          for (let i = 0; i < 3; i++) px[i] += one[i] / 4;
          hn.addScaledVector(h.N, 0.25); H[at] += h.h / 4;
        }
        hn.normalize();
        // the detailed normal in the frame a normal map is read in
        const T = q1.clone().cross(N).multiplyScalar(st0[0]).add(N.clone().cross(q0).multiplyScalar(st1[0]));
        const K = q1.clone().cross(N).multiplyScalar(st0[1]).add(N.clone().cross(q0).multiplyScalar(st1[1]));
        const big = Math.sqrt(Math.max(T.lengthSq(), K.lengthSq())); T.divideScalar(big); K.divideScalar(big);
        const tt = T.lengthSq(), kk = K.lengthSq(), tk = T.dot(K), det = Math.max(1e-4, tt * kk - tk * tk);
        const dt = hn.dot(T), dk = hn.dot(K), r = V((dt * kk - dk * tk) / det, (dk * tt - dt * tk) / det, Math.max(0.15, hn.dot(N)));
        r.normalize();
        M[at * 4] = Math.round(r.x * 127.5 + 127.5); M[at * 4 + 1] = Math.round(r.y * 127.5 + 127.5); M[at * 4 + 2] = Math.round(r.z * 127.5 + 127.5);
      } else px = paint(t.kind, P, N, aux);
      const gr = 1 + grain(x, y) * (t.kind === "steel" ? 0.14 : 0.095);
      for (let i = 0; i < 3; i++) D[at * 4 + i] = px[i] * gr;
      D[at * 4 + 3] = 255; done[at] = 1;
    }
  }
  // soft shade under each feather that stood off the shell, a pale line along its edge
  const rose = [5, 11].flatMap(r => Array.from({ length: 8 }, (_, i) => [Math.round(Math.cos(i * Math.PI / 4) * r), Math.round(Math.sin(i * Math.PI / 4) * r)]));
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const at = y * TEX + x; if (chartAt[at] < 0) continue;
    let up = 0, down = 0, n = 0;
    for (const [dx, dy] of rose) {
      const xx = x + dx, yy = y + dy, q = yy * TEX + xx;
      if (xx < 0 || yy < 0 || xx >= TEX || yy >= TEX || chartAt[q] !== chartAt[at]) continue;
      const d = H[q] - H[at]; n++; if (d > 0.008) up += Math.min(d, 0.024); else if (d < -0.012) down += Math.min(-d, 0.03);
    }
    if (!n) continue;
    const g = 1 - clamp(up / n / 0.02) * 0.24 + clamp(down / n / 0.02) * 0.10;
    for (let i = 0; i < 3; i++) D[at * 4 + i] *= g;
  }
  for (let i = 0; i < TEX * TEX; i++) if (!done[i]) { D[i * 4] = PAPER[0]; D[i * 4 + 1] = PAPER[1]; D[i * 4 + 2] = PAPER[2]; D[i * 4 + 3] = 255; }
  return [col, nrm].map(({ cv, g, img }, i) => {
    g.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(cv);
    if (!i) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  });
}

const TURN = 18, MID = [-0.04188057, -0.04635255]; // the detailed model's own centre
export default function make(step) {
  if (step === "under") return null;
  pack();
  const [map, normalMap] = bake();
  const gel = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.72, metalness: 0, side: THREE.DoubleSide });
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.68, metalness: 0.3 });
  const turn = new THREE.Matrix4().makeRotationY(TURN * Math.PI / 180);
  const group = new THREE.Group();
  group.name = "fiberglass_rooster";
  for (const name of ["shell", "tail", "legs", "base"]) {
    const pos = [], nor = [], uv = [];
    for (const t of TRIS) if (t.mesh === name) t.v.forEach((v, i) => {
      const p = v.p.clone().applyMatrix4(turn), n = v.n.clone().applyMatrix4(turn);
      pos.push(p.x - MID[0], p.y, p.z - MID[1]); nor.push(n.x, n.y, n.z);
      uv.push(t.px[i][0] / TEX, 1 - t.px[i][1] / TEX);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(geo, name === "base" ? steel : gel);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
