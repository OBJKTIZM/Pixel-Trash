import * as THREE from "three";

// A carved wooden rocking horse, long out of use. Design space: head toward +Z,
// rockers on a 0.975 m circle. Geometry is built first, then one texture is
// baked from each pixel's place on the model.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- noise ----------
const hash = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let xf = x - xi, yf = y - yi, zf = z - zi;
  xf *= xf * (3 - 2 * xf); yf *= yf * (3 - 2 * yf); zf *= zf * (3 - 2 * zf);
  const L = (dy, dz) => lerp(hash(xi, yi + dy, zi + dz), hash(xi + 1, yi + dy, zi + dz), xf);
  return lerp(lerp(L(0, 0), L(1, 0), yf), lerp(L(0, 1), L(1, 1), yf), zf);
}
const fbm = (p, f, s = 0) =>
  noise(p.x * f + s, p.y * f, p.z * f) * 0.57 +
  noise(p.x * f * 2.3, p.y * f * 2.3 + s, p.z * f * 2.3) * 0.29 +
  noise(p.x * f * 5.1, p.y * f * 5.1, p.z * f * 5.1 + s) * 0.14;

// ---------- mesh builder ----------
const charts = [];
// A part is one smooth group: shared points, faces with their own chart coords.
function part(mesh, tag) {
  const p = { mesh, tag, pts: [], faces: [] };
  p.add = (v) => p.pts.push(v) - 1;
  charts.push(p);
  return p;
}
function tri(p, i, a, b, c, out) {
  if (out) {
    const A = p.pts[i[0]], B = p.pts[i[1]], C = p.pts[i[2]];
    const n = B.clone().sub(A).cross(C.clone().sub(A));
    const m = A.clone().add(B).add(C).divideScalar(3).sub(out);
    if (n.dot(m) < 0) { i = [i[0], i[2], i[1]];[b, c] = [c, b]; }
  }
  p.faces.push({ i, uv: [a, b, c] });
}
// Rings of equal point count, joined into a tube. Winding is set once per tube
// from the whole tube's outward sense, so concave stretches stay correct.
function loft(p, rings, { closed = true } = {}) {
  const n = rings[0].length, idx = rings.map((r) => r.map((v) => p.add(v)));
  const cen = rings.map((r) => r.reduce((s, v) => s.add(v), V(0, 0, 0)).divideScalar(r.length));
  const m = closed ? n : n - 1;
  const u = [0];
  for (let k = 0; k < m; k++) {
    let s = 0;
    for (const r of rings) s += r[k].distanceTo(r[(k + 1) % n]);
    u.push(u[k] + s / rings.length);
  }
  const v = [0];
  for (let j = 1; j < rings.length; j++) {
    let s = 0;
    for (let k = 0; k < n; k++) s += rings[j][k].distanceTo(rings[j - 1][k]);
    v.push(v[j - 1] + s / n);
  }
  let vote = 0;
  for (let j = 0; j < rings.length - 1; j++) for (let k = 0; k < m; k++) {
    const A = rings[j][k], B = rings[j][(k + 1) % n], C = rings[j + 1][(k + 1) % n], D = rings[j + 1][k];
    const nn = C.clone().sub(A).cross(D.clone().sub(B));
    const mid = A.clone().add(B).add(C).add(D).multiplyScalar(0.25);
    vote += nn.dot(mid.sub(cen[j].clone().add(cen[j + 1]).multiplyScalar(0.5)));
  }
  const flip = vote < 0;
  for (let j = 0; j < rings.length - 1; j++) for (let k = 0; k < m; k++) {
    const a = idx[j][k], b = idx[j][(k + 1) % n], c = idx[j + 1][(k + 1) % n], d = idx[j + 1][k];
    const A = [u[k], v[j]], B = [u[k + 1], v[j]], C = [u[k + 1], v[j + 1]], D = [u[k], v[j + 1]];
    const put = (i, a2, b2, c2) => {
      const P = i.map((q) => p.pts[q]);
      if (P[0].distanceTo(P[1]) < 1e-6 || P[1].distanceTo(P[2]) < 1e-6 || P[0].distanceTo(P[2]) < 1e-6) return;
      if (flip) p.faces.push({ i: [i[0], i[2], i[1]], uv: [a2, c2, b2] });
      else p.faces.push({ i, uv: [a2, b2, c2] });
    };
    put([a, b, c], A, B, C);
    put([a, c, d], A, C, D);
  }
}
// Flat fan over a ring, no centre point, facing along dir.
function cap(mesh, tag, ring, dir) {
  const p = part(mesh, tag);
  const c = ring.reduce((s, v) => s.add(v), V(0, 0, 0)).divideScalar(ring.length);
  const e1 = ring[0].clone().sub(c).normalize(), e2 = dir.clone().normalize().cross(e1);
  const id = ring.map((v) => p.add(v.clone()));
  const uv = ring.map((v) => [v.clone().sub(c).dot(e1) + 0.1, v.clone().sub(c).dot(e2) + 0.1]);
  const behind = c.clone().addScaledVector(dir.clone().normalize(), -1);
  for (let k = 1; k < ring.length - 1; k++) tri(p, [id[0], id[k], id[k + 1]], uv[0], uv[k], uv[k + 1], behind);
}

// Ring between a top point and a bottom point of the side profile.
function profileRing(top, bot, w, n, e = 2.25) {
  const [tz, ty] = top, [bz, by] = bot;
  const out = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const cc = Math.sign(c) * Math.abs(c) ** (2 / e), ss = Math.sign(s) * Math.abs(s) ** (2 / e);
    out.push(V(w * ss, (ty + by) / 2 + (ty - by) / 2 * cc, (tz + bz) / 2 + (tz - bz) / 2 * cc));
  }
  return out;
}

// ---------- rockers ----------
const R = 0.975, RH = 0.048, RX = 0.132, RT = 0.017;
const rock = (z) => R - Math.sqrt(R * R - z * z);
const rockTop = (z) => rock(z) + RH;

function rockerStrips(name, side, rows) {
  // rows: {z, lo, hi} heights of this piece's bottom and top at z
  const x0 = side * RX - RT, x1 = side * RX + RT;
  const corner = [(r) => V(x0, r.hi, r.z), (r) => V(x1, r.hi, r.z), (r) => V(x1, r.lo, r.z), (r) => V(x0, r.lo, r.z)];
  for (let f = 0; f < 4; f++) {
    const p = part("rockers", name + f);
    const a = rows.map((r) => p.add(corner[f](r))), b = rows.map((r) => p.add(corner[(f + 1) % 4](r)));
    const w = f % 2 ? RH : RT * 2;
    for (let j = 0; j < rows.length - 1; j++) {
      const s0 = rows[j].z + 0.5, s1 = rows[j + 1].z + 0.5;
      const mid = V(side * RX, (rows[j].lo + rows[j].hi + rows[j + 1].lo + rows[j + 1].hi) / 4, (rows[j].z + rows[j + 1].z) / 2);
      if (p.pts[a[j + 1]].distanceTo(p.pts[b[j + 1]]) > 1e-5) tri(p, [a[j], b[j], b[j + 1]], [s0, 0], [s0, w], [s1, w], mid);
      tri(p, [a[j], b[j + 1], a[j + 1]], [s0, 0], [s1, w], [s1, 0], mid);
    }
  }
}
function rockers() {
  const Z = [-0.45, -0.34, -0.225, -0.11, 0, 0.09, 0.2, 0.32, 0.45];
  const full = (z) => {
    const end = Math.abs(z) > 0.44;
    return { z, lo: rock(z) + (end ? 0.004 : 0), hi: rockTop(z) - (end ? 0.01 : 0) };
  };
  const endCap = (side, r, dir, tag) => cap("rockers", tag,
    [V(side * RX - RT, r.lo, r.z), V(side * RX + RT, r.lo, r.z), V(side * RX + RT, r.hi, r.z), V(side * RX - RT, r.hi, r.z)], V(0, 0, dir));
  for (const side of [-1, 1]) {
    if (side < 0) {
      rockerStrips("rk", side, Z.map(full));
      endCap(side, full(-0.45), -1, "rkend"); endCap(side, full(0.45), 1, "rkend");
    } else {
      // front tip of this one is split along the grain: top and bottom sprung apart
      const z0 = 0.2, mid = (z) => rock(z) + RH * 0.5;
      const whole = Z.filter((z) => z <= z0).map(full);
      rockerStrips("rk", side, whole);
      endCap(side, full(-0.45), -1, "rkend");
      const lower = [{ z: z0, lo: rock(z0), hi: mid(z0) }, { z: 0.32, lo: rock(0.32), hi: mid(0.32) - 0.004 }, { z: 0.45, lo: rock(0.45) - 0.001, hi: mid(0.45) - 0.016 }];
      const upper = [{ z: z0, lo: mid(z0), hi: rockTop(z0) }, { z: 0.32, lo: mid(0.32) + 0.005, hi: rockTop(0.32) + 0.001 }, { z: 0.436, lo: mid(0.436) + 0.014, hi: rockTop(0.436) + 0.006 }];
      rockerStrips("splitlo", side, lower); rockerStrips("splithi", side, upper);
      endCap(side, lower[2], 1, "rkend"); endCap(side, upper[2], 1, "rkend");
    }
  }
  // cross bars, ends let into the rockers
  for (const z of [-0.325, 0.325]) {
    const y = rockTop(z) - 0.008, h = 0.02, hw = 0.03, x = RX - RT + 0.002;
    const q = [[y, z - hw], [y, z + hw], [y - h, z + hw], [y - h, z - hw]];
    const mid = V(0, y - h / 2, z);
    for (let f = 0; f < 4; f++) {
      const p = part("rockers", "bar" + f), A = q[f], B = q[(f + 1) % 4];
      const i = [p.add(V(-x, A[0], A[1])), p.add(V(x, A[0], A[1])), p.add(V(x, B[0], B[1])), p.add(V(-x, B[0], B[1]))];
      const w = Math.hypot(A[0] - B[0], A[1] - B[1]);
      tri(p, [i[0], i[1], i[2]], [0, 0], [2 * x, 0], [2 * x, w], mid);
      tri(p, [i[0], i[2], i[3]], [0, 0], [2 * x, w], [0, w], mid);
    }
  }
}

// ---------- horse ----------
// body stations: z, top, bottom, half width
const BODY = [
  [-0.232, 0.508, 0.426, 0.044],
  [-0.195, 0.553, 0.366, 0.095],
  [-0.110, 0.562, 0.340, 0.113],
  [0.040, 0.530, 0.338, 0.103],
  [0.172, 0.536, 0.356, 0.097],
  [0.232, 0.478, 0.414, 0.038],
];
function bodyAt(z) {
  let j = 0;
  while (j < BODY.length - 2 && z > BODY[j + 1][0]) j++;
  const a = BODY[j], b = BODY[j + 1], t = clamp((z - a[0]) / (b[0] - a[0]));
  return { top: lerp(a[1], b[1], t), bot: lerp(a[2], b[2], t), w: lerp(a[3], b[3], t) };
}
function onBody(z, phi, off) {
  const s = bodyAt(z), e = 2.25, c = Math.cos(phi), sn = Math.sin(phi);
  const cc = Math.sign(c) * Math.abs(c) ** (2 / e), ss = Math.sign(sn) * Math.abs(sn) ** (2 / e);
  const x = s.w * ss, y = (s.top - s.bot) / 2 * cc;
  const n = V(sn / s.w, c / ((s.top - s.bot) / 2), 0).normalize();
  return V(x, (s.top + s.bot) / 2 + y, z).addScaledVector(n, off);
}

const NECK = [
  [[0.010, 0.505], [0.196, 0.436], 0.068],
  [[0.060, 0.612], [0.208, 0.516], 0.052],
  [[0.124, 0.694], [0.212, 0.584], 0.042],
  [[0.206, 0.730], [0.250, 0.622], 0.036],
];
const HEAD = [
  [[0.196, 0.720], [0.200, 0.638], 0.033],
  [[0.248, 0.728], [0.214, 0.598], 0.056],
  [[0.298, 0.697], [0.262, 0.588], 0.051],
  [[0.356, 0.636], [0.316, 0.570], 0.034],
  [[0.398, 0.602], [0.352, 0.540], 0.037],
];
const LEGS = [];
for (const s of [-1, 1]) {
  // front: [x, y, z, half width, half depth]
  LEGS.push([[s * 0.064, 0.445, 0.130, 0.040, 0.066], [s * 0.098, 0.265, 0.192, 0.026, 0.033], [s * 0.121, 0.130, 0.246, 0.021, 0.024], [s * 0.129, 0, 0.268, 0.031, 0.038]]);
  // hind: heavier thigh, hock pushed back
  LEGS.push([[s * 0.064, 0.465, -0.132, 0.044, 0.090], [s * 0.100, 0.258, -0.250, 0.026, 0.040], [s * 0.121, 0.130, -0.246, 0.021, 0.025], [s * 0.129, 0, -0.272, 0.031, 0.038]]);
}

function horse() {
  const body = part("horse", "body");
  const br = BODY.map(([z, t, b, w]) => profileRing([z, t], [z, b], w, 12));
  loft(body, br);
  cap("horse", "body", br[0], V(0, 0, -1));
  cap("horse", "body", br[br.length - 1], V(0, 0, 1));

  loft(part("horse", "neck"), NECK.map(([t, b, w]) => profileRing(t, b, w, 8)));
  const hr = HEAD.map(([t, b, w]) => profileRing(t, b, w, 10));
  loft(part("horse", "head"), hr);
  cap("horse", "head", hr[hr.length - 1], V(0, -0.55, 0.85));

  for (const leg of LEGS) {
    const rings = leg.map(([x, y, z, rx, rz], j) => {
      const r = [];
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
        const pz = z + Math.cos(a) * rz * 1.08, px = x + Math.sin(a) * rx * 1.08;
        // hoof sole follows the rocker it stands on
        r.push(V(px, j === leg.length - 1 ? rockTop(pz) - 0.004 : y, pz));
      }
      return r;
    });
    loft(part("horse", "leg"), rings);
  }

  // one ear left, one snapped to a stump
  const ear = (side, broken) => {
    const base = [], mid = [];
    const c = V(side * 0.033, 0.710, 0.236);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      base.push(c.clone().add(V(Math.sin(a) * 0.020, -0.004 * Math.cos(a), Math.cos(a) * 0.017)));
      const lift = broken ? [0.022, 0.033, 0.018, 0.027, 0.039][k] : 0.036;
      const g = broken ? 1.0 : 0.9;
      mid.push(c.clone().add(V(side * 0.006 + Math.sin(a) * 0.015 * g, lift, -0.002 + Math.cos(a) * 0.012 * g)));
    }
    if (broken) {
      loft(part("horse", "earstub"), [base, mid]);
      cap("horse", "stump", mid, V(0, 1, 0));
    } else {
      const tip = c.clone().add(V(side * 0.014, 0.080, -0.004));
      loft(part("horse", "ear"), [base, mid, base.map(() => tip.clone())]);
    }
  };
  ear(-1, false);
  ear(1, true);
}

// ---------- saddle ----------
function saddle() {
  const Z = [-0.096, -0.052, 0.028, 0.074];
  const PHI = [-1.45, -0.95, -0.42, 0, 0.42, 0.95, 1.45];
  const lift = [0.030, 0.008, 0.010, 0.036];
  const at = (i, k, off) => {
    const phi = PHI[k], edge = Math.abs(phi) > 1.2;
    let z = Z[i];
    if (edge) z = lerp(z, -0.012, 0.22);
    const crown = Math.max(0, Math.cos(phi * 1.25)) ** 1.5;
    return onBody(z, phi, off + lift[i] * crown * (off > 0 ? 1 : 0));
  };
  const top = part("saddle", "saddle");
  const g = Z.map((_, i) => PHI.map((_, k) => at(i, k, 0.011)));
  loft(top, g, { closed: false });
  // edge turned down to the body
  const loop = [];
  for (let k = 0; k < PHI.length; k++) loop.push([0, k]);
  for (let i = 1; i < Z.length; i++) loop.push([i, PHI.length - 1]);
  for (let k = PHI.length - 2; k >= 0; k--) loop.push([Z.length - 1, k]);
  for (let i = Z.length - 2; i >= 0; i--) loop.push([i, 0]);
  const rim = part("saddle", "saddlerim");
  const a = loop.map(([i, k]) => rim.add(g[i][k].clone())), b = loop.map(([i, k]) => rim.add(at(i, k, -0.002)));
  let u = 0;
  for (let j = 0; j < loop.length - 1; j++) {
    const u1 = u + rim.pts[a[j]].distanceTo(rim.pts[a[j + 1]]);
    const m = rim.pts[a[j]].clone().add(rim.pts[a[j + 1]]).multiplyScalar(0.5);
    const inside = V(0, 0.45, -0.012);
    const ref = m.clone().lerp(V(0, m.y, -0.012), 0.3);
    const out = Math.abs(m.x) > 0.06 && Math.abs(PHI[loop[j][1]]) > 1.2 && loop[j][1] === loop[j + 1][1] ? inside : ref;
    tri(rim, [a[j], a[j + 1], b[j + 1]], [u, 0], [u1, 0], [u1, 0.016], out);
    tri(rim, [a[j], b[j + 1], b[j]], [u, 0], [u1, 0.016], [u, 0.016], out);
    u = u1;
  }
}

// ---------- yarn ----------
function tuft(mesh, path, radii, flat, sides = 5) {
  const rings = path.map((p, j) => {
    const t = path[Math.min(j + 1, path.length - 1)].clone().sub(path[Math.max(j - 1, 0)]).normalize();
    const s1 = flat.clone().addScaledVector(t, -flat.dot(t)).normalize();
    const s2 = t.clone().cross(s1).normalize();
    return Array.from({ length: sides }, (_, k) => {
      if (j === path.length - 1) return p.clone();
      const a = (k / sides) * Math.PI * 2;
      return p.clone().addScaledVector(s1, Math.cos(a) * radii[j][0]).addScaledVector(s2, Math.sin(a) * radii[j][1]);
    });
  });
  loft(part(mesh, "yarn"), rings);
}
function yarn() {
  // what is left of the mane: the upper half. Holes below are in the paint.
  const mane = (z, y, side, len, back) => tuft("mane",
    [V(side * 0.004, y - 0.014, z + 0.002), V(side * 0.036, y - 0.012, z - 0.004 - back * 0.3), V(side * 0.052, y - len * 0.70, z - 0.004 - back * 0.8), V(side * 0.048, y - len - 0.010, z - back)],
    [[0.013, 0.013], [0.019, 0.019], [0.022, 0.022]], V(0, 0.6, 0.8));
  mane(0.174, 0.722, 1, 0.108, 0.012);
  mane(0.124, 0.688, 1, 0.136, 0.026);
  mane(0.152, 0.710, -1, 0.140, 0.026);
  // forelock, fallen to the far side of the stump
  tuft("mane", [V(0, 0.714, 0.228), V(-0.010, 0.740, 0.262), V(-0.027, 0.718, 0.298), V(-0.034, 0.692, 0.306)],
    [[0.010, 0.008], [0.018, 0.015], [0.018, 0.015]], V(1, 0, 0), 4);
  // tail
  const tail = (x, dz, dy, w) => tuft("tail",
    [V(x * 0.15, 0.505, -0.218), V(x * 0.8, 0.513 + dy * 0.3, -0.278 - dz * 0.4), V(x * 1.7, 0.335 + dy, -0.326 - dz), V(x * 1.9, 0.268 + dy * 1.4, -0.318 - dz)],
    [[0.019 * w, 0.019 * w], [0.031 * w, 0.030 * w], [0.029 * w, 0.027 * w]], V(1, 0, 0));
  tail(0.000, 0.012, -0.020, 1.1);
  tail(0.039, -0.008, 0.040, 0.92);
  tail(-0.039, -0.006, 0.014, 0.92);
}

// ---------- paint ----------
const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const CREAM = rgb(0x9f9786), DAPPLE = rgb(0x69675f), WOOD = rgb(0x84725d), WOODD = rgb(0x5d4f40),
  SADDLE = rgb(0x4a281f), BLUE = rgb(0x4e5c6d), HOOF = rgb(0x4b443d), YARN = rgb(0x574b40),
  DIRT = rgb(0x605648), DARK = rgb(0x2a2420), DUST = rgb(0x9d9b95);
const mix = (c, d, t) => { if (t > 0) { const k = Math.min(1, t); c[0] += (d[0] - c[0]) * k; c[1] += (d[1] - c[1]) * k; c[2] += (d[2] - c[2]) * k; } };
const mul = (c, k) => { c[0] *= k; c[1] *= k; c[2] *= k; };

const segDist = (p, a, b) => {
  const ab = b.clone().sub(a), t = clamp(p.clone().sub(a).dot(ab) / ab.lengthSq());
  return { d: p.distanceTo(a.clone().addScaledVector(ab, t)), t };
};
const legSegs = LEGS.map((l) => [V(l[0][0], l[0][1], l[0][2]), V(l[1][0], l[1][1], l[1][2]), (l[0][3] + l[0][4]) / 2]);
const HOLES = [[0.101, 0.660, 0.020], [0.083, 0.638, 0.013], [0.067, 0.613, 0.023], [0.052, 0.589, 0.016], [0.040, 0.566, 0.024], [0.027, 0.542, 0.017]];
let holePts = [];
// crack down the near side of the neck, from the crest, thinning out
const CRACK = [[0.090, 0.658], [0.112, 0.640], [0.118, 0.614], [0.138, 0.595], [0.143, 0.568], [0.160, 0.545], [0.176, 0.522]];

function woodColor(p, along) {
  const c = WOOD.slice();
  const g = noise(p.x * 260, p.y * 260, along * 14);
  mix(c, WOODD, smooth(0.52, 0.85, g) * 0.6);
  mul(c, 0.95 + noise(p.x * 40, p.y * 40, along * 8) * 0.12);
  return c;
}
function dapples(p) {
  const S = 0.036;
  const gx = Math.floor(p.x / S), gy = Math.floor(p.y / S), gz = Math.floor(p.z / S);
  let a = 0;
  const wob = (fbm(p, 120, 3) - 0.5) * 0.012;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const x = gx + i, y = gy + j, z = gz + k;
    if (hash(x, y, z) > 0.72) continue;
    const d = Math.hypot(p.x - (x + hash(y, z, x)) * S, p.y - (y + hash(z, x, y)) * S, p.z - (z + hash(x + 7, y, z)) * S) + wob;
    const r = 0.008 + hash(x, y + 9, z) * 0.012;
    a = Math.max(a, (1 - smooth(r * 0.45, r * 1.25, d)) * (0.55 + hash(x, y, z + 5) * 0.45));
  }
  return a;
}
function ragged(p, amount, f = 38, s = 0) { return (fbm(p, f, s) - 0.5) * amount + (noise(p.x * 190, p.y * 190, p.z * 190) - 0.5) * amount * 0.25; }

function coat(p, n, tag) {
  const c = CREAM.slice();
  // dappling gathers on the quarters and shoulder; the rest stays plain
  let m = 1 - smooth(-0.09, 0.01, p.z);
  m = Math.max(m, (1 - smooth(0.07, 0.16, Math.hypot(p.z - 0.13, (p.y - 0.47) * 0.85))));
  if (tag === "head" || tag.startsWith("ear")) m = 0;
  m *= smooth(0.13, 0.30, p.y) * (1 - smooth(0.58, 0.66, p.y));
  if (m > 0) mix(c, DAPPLE, dapples(p) * m * 0.85);
  return c;
}

function headFrame(p) {
  const dz = p.z - 0.215, dy = p.y - 0.668;
  return { s: dz * 0.845 - dy * 0.534, t: dz * 0.534 + dy * 0.845 };
}

function paint(p, n, tag, uv, px) {
  let c;
  const fine = noise(px[0] / 1.7, px[1] / 1.7, 3) - 0.5, soft = fbm(p, 14, 1) - 0.5;
  if (tag === "yarn") {
    c = YARN.slice();
    const st = noise((uv[0] + uv[1] * 0.3) * 300, uv[1] * 16, 2), st2 = noise(uv[0] * 240, uv[1] * 70, 9);
    mul(c, 0.76 + smooth(0.2, 0.8, st) * 0.38 + st2 * 0.12);
    mix(c, DUST, smooth(0.2, 1, n.y) * 0.22 + 0.05);
    mul(c, 1 + fine * 0.1);
    return c;
  }
  if (tag.startsWith("rk") || tag.startsWith("bar") || tag.startsWith("split")) {
    c = BLUE.slice();
    mix(c, DUST, clamp(n.y) * 0.10 + 0.04);
    mul(c, 1 + soft * 0.22);
    const top = smooth(0.55, 0.9, n.y);
    if (top > 0) {
      // tops worn through where feet and hands went; hooves shade the rest
      const ax = Math.abs(Math.abs(p.x) - (tag.startsWith("bar") ? 0 : RX));
      const spot = tag.startsWith("bar")
        ? 1 - smooth(0.02, 0.085, Math.abs(p.x - 0.015))
        : Math.max(1 - smooth(0.04, 0.17, Math.abs(Math.abs(p.z) - 0.385)), (1 - smooth(0.03, 0.2, Math.abs(p.z + 0.02))) * 0.95);
      const q = V(p.x * 1.6, p.y, p.z * 0.45);
      const w = smooth(0.34, 0.72, spot * 0.72 + ragged(q, 1.3, 40, 4) + 0.1 - ax * 9);
      mix(c, woodColor(p, p.z), w * top);
    }
    // rubbed lower edge of each side and the running face
    if (!tag.startsWith("bar")) {
      const low = p.y - rock(p.z);
      mix(c, woodColor(p, p.z), smooth(0.45, 0.6, 1 - smooth(0.001, 0.011, low) + ragged(p, 0.8, 45, 8)) * 0.85);
      if (n.y < -0.5) mix(c, DIRT, 0.55 + soft * 0.4);
    }
    if (tag === "rkend") { mix(c, woodColor(p, p.y * 3), smooth(0.45, 0.62, 0.45 + ragged(p, 1.0, 60, 2)) * 0.8); }
    // the split: bare inner faces, and a hairline running back from it
    if ((tag === "splitlo0" && n.y > 0.5) || (tag === "splithi2" && n.y < -0.5)) { c = woodColor(p, p.z); mul(c, 0.82); mix(c, DARK, 1 - smooth(0.2, 0.34, p.z)); }
    if (p.x > 0 && p.z > 0.09 && p.z < 0.322 && Math.abs(n.x) > 0.5) {
      const t = (p.z - 0.10) / 0.22;
      const line = Math.abs(p.y - (rock(p.z) + RH * 0.5 - 0.004 * (1 - t) + (noise(p.z * 90, 1, 1) - 0.5) * 0.005));
      mix(c, DARK, (1 - smooth(0.0006, 0.0006 + 0.0028 * clamp(t), line)) * smooth(0, 0.3, t) * 0.85);
    }
    // grime round the hooves and where the bars are let in
    for (const z of [0.268, -0.272]) mix(c, DIRT, (1 - smooth(0.025, 0.065, Math.hypot(Math.abs(p.x) - 0.13, p.z - z))) * 0.6 * top);
    mul(c, 1 + fine * 0.075);
    return c;
  }
  if (tag === "saddle" || tag === "saddlerim") {
    c = SADDLE.slice();
    mul(c, 1 + soft * 0.3);
    mix(c, DUST, clamp(n.y) * 0.08 + smooth(0, -0.1, p.z) * 0.06);
    const phi = Math.atan2(Math.abs(p.x), p.y - 0.45);
    const edge = Math.min(p.z + 0.096, 0.074 - p.z);
    if (tag === "saddle") {
      // stitched border line, paler rubbed seat
      const e = Math.min(edge, (1.36 - phi) * 0.09);
      mix(c, DARK, (1 - smooth(0.0012, 0.003, Math.abs(e - 0.011))) * 0.6);
      mix(c, rgb(0x8a6a58), (1 - smooth(0.0008, 0.0024, Math.abs(e - 0.0135))) * 0.35);
      mix(c, rgb(0x6c4c3d), smooth(0.46, 0.68, (1 - smooth(0.01, 0.09, Math.hypot(p.x, p.z + 0.02))) * 0.45 + ragged(p, 0.7, 50, 6) + 0.2) * 0.7);
      mix(c, rgb(0x715445), (1 - smooth(0.002, 0.009, e + ragged(p, 0.012, 80))) * 0.6);
    } else {
      mix(c, rgb(0x76574a), (1 - smooth(0.001, 0.006, uv[1] + ragged(p, 0.008, 80))) * 0.7);
      mix(c, DARK, smooth(0.007, 0.016, uv[1]) * 0.45);
    }
    mul(c, 1 + fine * 0.09);
    return c;
  }

  // the horse itself
  c = coat(p, n, tag);
  mul(c, 1 + soft * 0.13);
  mix(c, rgb(0x928e82), smooth(0.45, 0.75, fbm(p, 9, 7)) * 0.35);

  if (tag === "leg") {
    const hoofY = 0.112 + (Math.abs(p.z) - 0.25) * 0.02;
    if (p.y < hoofY) {
      c = HOOF.slice(); mul(c, 1 + soft * 0.25);
      mix(c, WOOD, smooth(0.5, 0.66, (1 - smooth(0.004, 0.03, p.y - rockTop(p.z))) * 0.35 + ragged(p, 0.8, 60) + 0.25) * 0.7);
    } else mix(c, DIRT, (1 - smooth(0.0, 0.016, p.y - hoofY)) * 0.45);
    // grime in the groin where leg meets barrel
    const s = bodyAt(p.z), d = p.y - s.bot;
    mix(c, DIRT, (1 - smooth(0.0, 0.035, Math.abs(d + 0.004) + ragged(p, 0.02))) * 0.5);
  }
  if (tag === "body") {
    for (const [a, b, r] of legSegs) {
      const h = segDist(p, a, b);
      if (h.t < 0.6) mix(c, DIRT, (1 - smooth(0, 0.028, h.d - r + ragged(p, 0.014))) * 0.38);
    }
    mix(c, DIRT, smooth(0.2, 1, -n.y) * 0.35);
    // girth and stirrup leather under the saddle
    if (p.y < 0.52) {
      const g = 1 - smooth(0.012, 0.0145, Math.abs(p.z + 0.008));
      if (g > 0) { const l = SADDLE.slice(); mul(l, 0.85 + soft * 0.3); mix(l, rgb(0x7a5c4c), smooth(0.008, 0.012, Math.abs(p.z + 0.008)) * 0.5); mix(c, l, g); }
      mix(c, DIRT, (1 - smooth(0.014, 0.024, Math.abs(p.z + 0.008))) * (1 - g) * 0.4);
    }
    // shade tucked under the saddle edge
    const phi = Math.atan2(Math.abs(p.x), p.y - 0.45);
    const out = Math.max(p.z - 0.074, -0.096 - p.z, (phi - 1.45) * 0.09);
    mix(c, DIRT, (1 - smooth(0, 0.016, out + ragged(p, 0.012))) * 0.55);
    // back rubbed to wood behind and before the saddle
    const top = smooth(0.35, 0.85, n.y);
    const spot = Math.max(1 - smooth(0.02, 0.085, Math.hypot(p.x * 0.9, p.z + 0.158)), (1 - smooth(0.012, 0.055, Math.hypot(p.x * 1.1, p.z - 0.105))) * 0.85);
    const w = smooth(0.44, 0.54, spot * 0.8 + ragged(p, 0.85, 34, 11)) * top;
    mix(c, rgb(0x9c9383), smooth(0.34, 0.46, spot * 0.8 + ragged(p, 0.85, 34, 11)) * top * 0.7);
    mix(c, woodColor(p, p.z), w);
  }
  if (tag === "neck" || tag === "body") {
    // seam where the neck is let into the barrel
    if (tag === "neck") { const s = bodyAt(p.z); mix(c, DIRT, (1 - smooth(0, 0.03, Math.abs(p.y - s.top) + ragged(p, 0.02))) * 0.35); }
    if (p.x > 0.012) {
      let best = 1, at = 0;
      for (let i = 0; i < CRACK.length - 1; i++) {
        const [z0, y0] = CRACK[i], [z1, y1] = CRACK[i + 1];
        const q = V(0, p.y, p.z), h = segDist(q, V(0, y0, z0), V(0, y1, z1));
        if (h.d < best) { best = h.d; at = (i + h.t) / (CRACK.length - 1); }
      }
      best += (noise(p.y * 300, p.z * 300, 5) - 0.5) * 0.0026;
      const half = 0.0032 * (1 - at) + 0.0003;
      mix(c, rgb(0x8d8576), (1 - smooth(half, half + 0.009, best + ragged(p, 0.012, 70))) * 0.7 * (1 - at));
      mix(c, DARK, (1 - smooth(half * 0.5, half + 0.001, best)) * (1 - at * 0.35) * (1 - smooth(0.85, 1, at)));
    }
  }
  if (tag === "head") {
    const { s, t } = headFrame(p), ax = Math.abs(p.x);
    // muzzle worn to wood
    const mz = smooth(0.46, 0.56, smooth(0.128, 0.200, s) * 0.85 + ragged(p, 0.8, 48, 13));
    mix(c, rgb(0x9b9180), smooth(0.34, 0.46, smooth(0.128, 0.200, s) * 0.85 + ragged(p, 0.8, 48, 13)) * 0.7);
    mix(c, woodColor(p, s), mz);
    // bridle
    const band = Math.abs(s - 0.128 - t * 0.12);
    const cheek = segDist(V(0, s, t), V(0, 0.128, 0.004), V(0, 0.018, 0.030)).d;
    const brow = Math.abs(s - 0.030 + t * 0.15);
    let st = 1 - smooth(0.0065, 0.008, band);
    if (ax > 0.012) st = Math.max(st, 1 - smooth(0.0055, 0.007, cheek));
    if (t > 0.012) st = Math.max(st, 1 - smooth(0.0050, 0.0065, brow));
    const near = Math.min(band, ax > 0.012 ? cheek : 1);
    mix(c, DIRT, (1 - smooth(0.007, 0.013, near)) * 0.35);
    if (st > 0) { const l = SADDLE.slice(); mul(l, 0.9 + soft * 0.35 + ragged(p, 0.35, 90)); mix(c, l, st); }
    // brass-dull studs where the straps meet
    if (ax > 0.02) mix(c, rgb(0x8c7b55), 1 - smooth(0.0055, 0.0075, Math.hypot(s - 0.128, t - 0.004)));
    // eyes: level, almond, with a heavy calm lid
    if (ax > 0.02) {
      const u = (s - 0.066) * 0.96 + (t - 0.020) * 0.1, v = (t - 0.020) - (s - 0.066) * 0.1;
      const e = Math.hypot(u / 0.0150, v / 0.0098);
      mix(c, rgb(0x8b8373), (1 - smooth(1.2, 1.75, e)) * 0.55);
      mix(c, DARK, 1 - smooth(0.88, 1.08, e));
      mix(c, rgb(0x4a3526), (1 - smooth(0.4, 0.62, Math.hypot(u / 0.0150, (v + 0.001) / 0.0098))) * 0.8);
      mix(c, rgb(0xc8c4b8), 1 - smooth(0.0016, 0.0030, Math.hypot(u + 0.004, v - 0.003)));
      const lid = Math.abs(v - 0.0125 * (1 - (u / 0.019) ** 2));
      if (Math.abs(u) < 0.019) mix(c, rgb(0x514a41), (1 - smooth(0.0013, 0.0028, lid)) * 0.85);
    }
    // nostrils and mouth
    const nos = Math.hypot((s - 0.169) / 0.0065, (t - 0.014) / 0.0085);
    if (ax > 0.019) mix(c, DARK, (1 - smooth(0.7, 1.2, nos)) * 0.85);
    const mouth = Math.abs(t - (-0.016 + (s - 0.19) * 0.05));
    mix(c, DARK, (1 - smooth(0.0008, 0.0026, mouth)) * smooth(0.140, 0.165, s) * 0.75);
  }
  if (tag === "neck") {
    for (const [h, r] of holePts) {
      const d = p.distanceTo(h);
      mix(c, rgb(0x8a8172), (1 - smooth(r, r + 0.005, d)) * 0.85);
      mix(c, DARK, 1 - smooth(r * 0.65, r * 1.05, d));
    }
  }
  if (tag === "ear") mix(c, rgb(0x8d6e62), (1 - smooth(0.006, 0.012, Math.hypot(Math.abs(p.x) - 0.036, (p.y - 0.737) * 0.45))) * smooth(0.234, 0.245, p.z) * 0.75);
  if (tag === "earstub") mix(c, woodColor(p, p.x * 4), smooth(0.45, 0.55, (p.y - 0.718) * 45 + ragged(p, 0.5, 160)));
  if (tag === "stump") { c = woodColor(p, p.x * 4); mul(c, 0.9); mix(c, DARK, (1 - smooth(0.002, 0.008, Math.hypot(Math.abs(p.x) - 0.034, p.z - 0.233))) * 0.35); }

  // a thin grey haze, more on the hindquarters and upward faces
  mix(c, DUST, 0.05 + smooth(0.3, 1, n.y) * 0.08 + smooth(-0.08, -0.23, p.z) * 0.07);
  mul(c, 1 + fine * 0.08);
  return c;
}

// ---------- atlas and bake ----------
function bake(size) {
  const boxes = charts.map((p) => {
    let a = Infinity, b = Infinity, cc = -Infinity, d = -Infinity;
    for (const f of p.faces) for (const [u, v] of f.uv) { a = Math.min(a, u); b = Math.min(b, v); cc = Math.max(cc, u); d = Math.max(d, v); }
    return { p, u0: a, v0: b, w: cc - a, h: d - b };
  });
  const PAD = 3;
  const pack = (S) => {
    const list = boxes.map((b) => {
      const rot = b.h > b.w;
      return { b, rot, W: Math.ceil((rot ? b.h : b.w) * S) + PAD * 2, H: Math.ceil((rot ? b.w : b.h) * S) + PAD * 2 };
    }).sort((a, b) => b.H - a.H || b.W - a.W);
    const shelves = [];
    let y = 0;
    for (const r of list) {
      if (r.W > size) return null;
      let s = shelves.find((s) => s.x + r.W <= size && r.H <= s.h);
      if (!s) { if (y + r.H > size) return null; s = { x: 0, y, h: r.H }; shelves.push(s); y += r.H; }
      r.x = s.x; r.y = s.y; s.x += r.W;
    }
    return list;
  };
  let lo = 100, hi = 3000, best = pack(100), S = 100;
  for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2, r = pack(m); if (r) { best = r; S = m; lo = m; } else hi = m; }
  for (const r of best) for (const f of r.b.p.faces) {
    f.px = f.uv.map(([u, v]) => {
      const a = (u - r.b.u0) * S, b = (v - r.b.v0) * S;
      return r.rot ? [r.x + PAD + b, r.y + PAD + a] : [r.x + PAD + a, r.y + PAD + b];
    });
  }

  // smooth normals inside each part
  const welds = {};
  const groups = charts.map((p) => {
    p.nrm = p.pts.map(() => V(0, 0, 0));
    // weld points that coincide, so tube seams and tips shade smoothly
    const key = p.pts.map((v) => v.toArray().map((q) => Math.round(q * 1e5)).join());
    const shared = p.tag === "body" || p.tag === "head";
    const acc = shared ? (welds[p.tag] ||= new Map()) : new Map();
    for (const f of p.faces) {
      const P = f.i.map((i) => p.pts[i]);
      for (let k = 0; k < 3; k++) {
        const e1 = P[(k + 1) % 3].clone().sub(P[k]), e2 = P[(k + 2) % 3].clone().sub(P[k]);
        const w = e1.angleTo(e2);
        const n = e1.cross(e2).normalize().multiplyScalar(w);
        const kk = key[f.i[k]];
        if (!acc.has(kk)) acc.set(kk, V(0, 0, 0));
        acc.get(kk).add(n);
      }
    }
    return { p, key, acc };
  });
  for (const { p, key, acc } of groups) p.pts.forEach((_, i) => { if (acc.has(key[i])) p.nrm[i] = acc.get(key[i]).clone().normalize(); });

  // mane holes sit on the near half of the crest, on the neck as built
  const neck = charts.find((p) => p.tag === "neck");
  const ray = new THREE.Ray(), hit = V(0, 0, 0);
  holePts = HOLES.map(([z, y, x]) => {
    ray.origin.set(x, y + 0.2, z - 0.2); ray.direction.set(0, -1, 1).normalize();
    let bestD = 1, out = V(x, y, z);
    for (const f of neck.faces) {
      if (ray.intersectTriangle(neck.pts[f.i[0]], neck.pts[f.i[1]], neck.pts[f.i[2]], false, hit)) {
        const d = ray.origin.distanceTo(hit);
        if (d < bestD) { bestD = d; out = hit.clone(); }
      }
    }
    return [out, 0.0068 + hash(Math.round(z * 1000), 1, 2) * 0.0018];
  });

  const cv = document.createElement("canvas");
  cv.width = cv.height = size;
  const g = cv.getContext("2d"), img = g.createImageData(size, size), D = img.data;
  const done = new Uint8Array(size * size);
  const P = V(0, 0, 0), N = V(0, 0, 0);
  for (const p of charts) for (const f of p.faces) {
    const [a, b, c] = f.px;
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - 1)), x1 = Math.min(size - 1, Math.ceil(Math.max(a[0], b[0], c[0]) + 1));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - 1)), y1 = Math.min(size - 1, Math.ceil(Math.max(a[1], b[1], c[1]) + 1));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const X = x + 0.5, Y = y + 0.5;
      let l0 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / den;
      let l1 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / den;
      let l2 = 1 - l0 - l1;
      const inside = l0 >= -1e-4 && l1 >= -1e-4 && l2 >= -1e-4;
      const i = y * size + x;
      if (done[i] === 2 || (!inside && done[i])) continue;
      if (!inside) {
        // within a pixel of the edge: paint it too, so seams do not show
        const tol = 1.5 / Math.sqrt(Math.abs(den));
        if (Math.min(l0, l1, l2) < -Math.max(tol, 0.08)) continue;
        l0 = Math.max(0, l0); l1 = Math.max(0, l1); l2 = Math.max(0, l2);
        const s = l0 + l1 + l2; l0 /= s; l1 /= s; l2 /= s;
      }
      P.set(0, 0, 0).addScaledVector(p.pts[f.i[0]], l0).addScaledVector(p.pts[f.i[1]], l1).addScaledVector(p.pts[f.i[2]], l2);
      N.set(0, 0, 0).addScaledVector(p.nrm[f.i[0]], l0).addScaledVector(p.nrm[f.i[1]], l1).addScaledVector(p.nrm[f.i[2]], l2).normalize();
      const uv = [f.uv[0][0] * l0 + f.uv[1][0] * l1 + f.uv[2][0] * l2, f.uv[0][1] * l0 + f.uv[1][1] * l1 + f.uv[2][1] * l2];
      const col = paint(P, N, p.tag, uv, [x, y]);
      D[i * 4] = col[0]; D[i * 4 + 1] = col[1]; D[i * 4 + 2] = col[2]; D[i * 4 + 3] = 255;
      done[i] = inside ? 2 : 1;
    }
  }
  // bleed outwards into the gaps
  for (let it = 0; it < 4; it++) {
    const was = done.slice();
    for (let y = 1; y < size - 1; y++) for (let x = 1; x < size - 1; x++) {
      const i = y * size + x;
      if (was[i]) continue;
      for (const j of [i - 1, i + 1, i - size, i + size]) if (was[j]) { D.copyWithin(i * 4, j * 4, j * 4 + 4); done[i] = 1; break; }
    }
  }
  g.putImageData(img, 0, 0);
  return cv;
}

export default function make() {
  charts.length = 0;
  rockers(); horse(); saddle(); yarn();
  const size = 1024;
  const tex = new THREE.CanvasTexture(bake(size));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0 });

  // it settles a little nose down, on one flat of each rocker
  const tilt = Math.asin(0.045 / R);
  const axis = V(1, 0, 0), centre = V(0, R, 0);
  const data = {};
  for (const p of charts) {
    const d = (data[p.mesh] ||= { pos: [], nrm: [], uv: [] });
    for (const f of p.faces) for (let k = 0; k < 3; k++) {
      const v = p.pts[f.i[k]].clone().sub(centre).applyAxisAngle(axis, tilt).add(centre);
      const n = p.nrm[f.i[k]].clone().applyAxisAngle(axis, tilt);
      d.pos.push(v.x, v.y, v.z); d.nrm.push(n.x, n.y, n.z);
      d.uv.push(f.px[k][0] / size, 1 - f.px[k][1] / size);
    }
  }
  const box = new THREE.Box3();
  const q = V(0, 0, 0);
  for (const d of Object.values(data)) for (let i = 0; i < d.pos.length; i += 3) box.expandByPoint(q.fromArray(d.pos, i));
  const group = new THREE.Group();
  group.name = "rocking horse";
  for (const [name, d] of Object.entries(data)) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(d.pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(d.nrm, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(d.uv, 2));
    geo.translate(0, -box.min.y, -(box.min.z + box.max.z) / 2);
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    group.add(m);
  }
  return group;
}
