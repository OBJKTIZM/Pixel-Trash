/* A small, repeatable rigid body simulation for convex shapes. Plain numbers only, so it also runs in a worker.
   Contacts come from the separating axis test between hulls, and are solved with small steps and soft contacts.

   settle({ bodies, seconds, fps, floor }) -> { frames, count, time, settled, worst, floating, steps, ms }
     body   { parts: [points, ...], mass, at: [x, y, z], turn: [x, y, z, w], still, from, until, friction, center, inertia }
            points are in the body's own space. still: never moves. from / until: seconds it exists.
     frames Float32Array, 7 numbers per moving body and frame: position of the body's own origin, then its turn.
   Nothing is random in here: the same bodies always give the same result. */
import { hullOf, massOf } from "./b12-hull.js";

const G = 9.81, SUB = 8, SLOP = 0.0002, HERTZ = 90, ZETA = 4, PUSH = 1.5;

function rotate(q, v, o = [0, 0, 0]) {
  const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]);
  o[0] = v[0] + w * tx + y * tz - z * ty; o[1] = v[1] + w * ty + z * tx - x * tz; o[2] = v[2] + w * tz + x * ty - y * tx;
  return o;
}
const matrixOf = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)];
function invert(m) {
  const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = c * h - b * i, C = b * f - c * e, D = a * A + d * B + g * C;
  return [A / D, B / D, C / D, (f * g - d * i) / D, (a * i - c * g) / D, (c * d - a * f) / D, (d * h - e * g) / D, (b * g - a * h) / D, (a * e - b * d) / D];
}

export function makePart(points, center) {
  const hull = points.verts ? points : hullOf(points), n = hull.verts.length;
  const part = {
    n, local: new Float64Array(n * 3), world: new Float64Array(n * 3), faces: hull.faces, nl: new Float64Array(hull.faces.length * 3), nw: new Float64Array(hull.faces.length * 3), dw: new Float64Array(hull.faces.length),
    edges: hull.edges, el: new Float64Array(hull.edges.length * 3), ew: new Float64Array(hull.edges.length * 3), c: [0, 0, 0], cl: [0, 0, 0], box: new Float64Array(6),
  };
  hull.verts.forEach((v, i) => { for (let k = 0; k < 3; k++) { part.local[i * 3 + k] = v[k] - center[k]; part.cl[k] += (v[k] - center[k]) / n; } });
  hull.faces.forEach((f, i) => part.nl.set(f.n, i * 3));
  hull.edges.forEach((e, i) => {
    const a = hull.faces[e.f].n, b = hull.faces[e.g].n;
    part.el.set([b[1] * a[2] - b[2] * a[1], b[2] * a[0] - b[0] * a[2], b[0] * a[1] - b[1] * a[0]], i * 3);     // b x a, along the edge
  });
  return part;
}
function place(b) {
  const m = matrixOf(b.q);
  b.m = m;
  for (const p of b.parts) {
    const box = p.box; box[0] = box[1] = box[2] = Infinity; box[3] = box[4] = box[5] = -Infinity;
    for (let i = 0; i < p.n * 3; i += 3) {
      const x = p.local[i], y = p.local[i + 1], z = p.local[i + 2];
      const X = m[0] * x + m[1] * y + m[2] * z + b.x[0], Y = m[3] * x + m[4] * y + m[5] * z + b.x[1], Z = m[6] * x + m[7] * y + m[8] * z + b.x[2];
      p.world[i] = X; p.world[i + 1] = Y; p.world[i + 2] = Z;
      if (X < box[0]) box[0] = X; if (X > box[3]) box[3] = X; if (Y < box[1]) box[1] = Y; if (Y > box[4]) box[4] = Y; if (Z < box[2]) box[2] = Z; if (Z > box[5]) box[5] = Z;
    }
    for (const [from, to] of [[p.nl, p.nw], [p.el, p.ew]]) for (let i = 0; i < from.length; i += 3) {
      const x = from[i], y = from[i + 1], z = from[i + 2];
      to[i] = m[0] * x + m[1] * y + m[2] * z; to[i + 1] = m[3] * x + m[4] * y + m[5] * z; to[i + 2] = m[6] * x + m[7] * y + m[8] * z;
    }
    p.faces.forEach((f, i) => { const v = f.loop[0] * 3; p.dw[i] = p.nw[i * 3] * p.world[v] + p.nw[i * 3 + 1] * p.world[v + 1] + p.nw[i * 3 + 2] * p.world[v + 2]; });
    for (let k = 0; k < 3; k++) p.c[k] = m[k * 3] * p.cl[0] + m[k * 3 + 1] * p.cl[1] + m[k * 3 + 2] * p.cl[2] + b.x[k];
  }
}

const hit = { sep: 0, face: 0 };
function faceQuery(A, B, limit, start) {
  let best = -Infinity, at = -1;
  const nf = A.faces.length, W = B.world, N = B.n * 3;
  for (let k = 0; k < nf; k++) {
    const i = (start + k) % nf, nx = A.nw[i * 3], ny = A.nw[i * 3 + 1], nz = A.nw[i * 3 + 2], d = A.dw[i];
    let low = Infinity;
    for (let j = 0; j < N; j += 3) { const s = nx * W[j] + ny * W[j + 1] + nz * W[j + 2]; if (s < low) low = s; }
    const s = low - d;
    if (s > best) { best = s; at = i; if (s > limit) break; }
  }
  hit.sep = best; hit.face = at;
}
const edge = { sep: 0, a: -1, b: -1, n: [0, 0, 0] };
function edgeQuery(A, B, limit) {
  edge.sep = -Infinity; edge.a = -1;
  const aw = A.ew, bw = B.ew, an = A.nw, bn = B.nw;
  for (let i = 0; i < A.edges.length; i++) {
    const ea = A.edges[i], x = aw[i * 3], y = aw[i * 3 + 1], z = aw[i * 3 + 2], f = ea.f * 3, g = ea.g * 3, ax = an[f], ay = an[f + 1], az = an[f + 2], bx = an[g], by = an[g + 1], bz = an[g + 2];
    for (let j = 0; j < B.edges.length; j++) {
      const eb = B.edges[j], c = eb.f * 3, d = eb.g * 3;
      const cx = -bn[c], cy = -bn[c + 1], cz = -bn[c + 2], dx = -bn[d], dy = -bn[d + 1], dz = -bn[d + 2];
      const CBA = cx * x + cy * y + cz * z, DBA = dx * x + dy * y + dz * z;
      if (CBA * DBA >= 0) continue;
      const u = bw[j * 3], v = bw[j * 3 + 1], w = bw[j * 3 + 2], ADC = ax * u + ay * v + az * w, BDC = bx * u + by * v + bz * w;
      if (ADC * BDC >= 0 || CBA * BDC <= 0) continue;
      let nx = y * w - z * v, ny = z * u - x * w, nz = x * v - y * u;
      const l2 = nx * nx + ny * ny + nz * nz, s2 = (x * x + y * y + z * z) * (u * u + v * v + w * w);
      if (l2 < 0.0025 * s2) continue;
      const l = 1 / Math.sqrt(l2), p = ea.a * 3, q = eb.a * 3, P = A.world, Q = B.world;
      nx *= l; ny *= l; nz *= l;
      if (nx * (P[p] - A.c[0]) + ny * (P[p + 1] - A.c[1]) + nz * (P[p + 2] - A.c[2]) < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const s = nx * (Q[q] - P[p]) + ny * (Q[q + 1] - P[p + 1]) + nz * (Q[q + 2] - P[p + 2]);
      if (s > edge.sep) { edge.sep = s; edge.a = i; edge.b = j; edge.n[0] = nx; edge.n[1] = ny; edge.n[2] = nz; if (s > limit) return; }
    }
  }
}
// The same test for one pair of edges that kept these parts apart last time.
function edgeSep(A, B, i, j) {
  const ea = A.edges[i], eb = B.edges[j], aw = A.ew, bw = B.ew, an = A.nw, bn = B.nw, P = A.world, Q = B.world, f = ea.f * 3, g = ea.g * 3, c = eb.f * 3, d = eb.g * 3;
  const x = aw[i * 3], y = aw[i * 3 + 1], z = aw[i * 3 + 2], u = bw[j * 3], v = bw[j * 3 + 1], w = bw[j * 3 + 2];
  const CBA = -bn[c] * x - bn[c + 1] * y - bn[c + 2] * z, DBA = -bn[d] * x - bn[d + 1] * y - bn[d + 2] * z, ADC = an[f] * u + an[f + 1] * v + an[f + 2] * w, BDC = an[g] * u + an[g + 1] * v + an[g + 2] * w;
  if (CBA * DBA >= 0 || ADC * BDC >= 0 || CBA * BDC <= 0) return -1;
  let nx = y * w - z * v, ny = z * u - x * w, nz = x * v - y * u;
  const l = Math.sqrt(nx * nx + ny * ny + nz * nz), p = ea.a * 3, q = eb.a * 3;
  if (l < 1e-12) return -1;
  if (nx * (P[p] - A.c[0]) + ny * (P[p + 1] - A.c[1]) + nz * (P[p + 2] - A.c[2]) < 0) { nx = -nx; ny = -ny; nz = -nz; }
  return (nx * (Q[q] - P[p]) + ny * (Q[q + 1] - P[p + 1]) + nz * (Q[q + 2] - P[p + 2])) / l;
}
function clipFace(R, fi, I, limit) {
  const nx = R.nw[fi * 3], ny = R.nw[fi * 3 + 1], nz = R.nw[fi * 3 + 2], d = R.dw[fi];
  let inc = 0, low = Infinity;
  for (let i = 0; i < I.faces.length; i++) { const s = I.nw[i * 3] * nx + I.nw[i * 3 + 1] * ny + I.nw[i * 3 + 2] * nz; if (s < low) { low = s; inc = i; } }
  let poly = I.faces[inc].loop.map((v) => [I.world[v * 3], I.world[v * 3 + 1], I.world[v * 3 + 2]]);
  const loop = R.faces[fi].loop;
  for (let i = 0; i < loop.length && poly.length; i++) {
    const a = loop[i] * 3, b = loop[(i + 1) % loop.length] * 3, W = R.world;
    const ex = W[b] - W[a], ey = W[b + 1] - W[a + 1], ez = W[b + 2] - W[a + 2], sx = ey * nz - ez * ny, sy = ez * nx - ex * nz, sz = ex * ny - ey * nx;
    const o = sx * W[a] + sy * W[a + 1] + sz * W[a + 2], out = [];
    for (let k = 0; k < poly.length; k++) {
      const p = poly[k], q = poly[(k + 1) % poly.length], dp = sx * p[0] + sy * p[1] + sz * p[2] - o, dq = sx * q[0] + sy * q[1] + sz * q[2] - o;
      if (dp <= 0) out.push(p);
      if (dp * dq < 0) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t]); }
    }
    poly = out;
  }
  let pts = [];
  for (const p of poly) { const s = nx * p[0] + ny * p[1] + nz * p[2] - d; if (s <= limit) pts.push({ s, p: [p[0] - nx * s * 0.5, p[1] - ny * s * 0.5, p[2] - nz * s * 0.5] }); }
  if (pts.length > 4) {                 // keep the deepest, and the ones that spread furthest from it
    const D = (a, b) => (a.p[0] - b.p[0]) ** 2 + (a.p[1] - b.p[1]) ** 2 + (a.p[2] - b.p[2]) ** 2;
    const first = pts.reduce((m, q) => (q.s < m.s ? q : m)), second = pts.reduce((m, q) => (D(q, first) > D(m, first) ? q : m));
    const side = (q) => { const e = [second.p[0] - first.p[0], second.p[1] - first.p[1], second.p[2] - first.p[2]], r = [q.p[0] - first.p[0], q.p[1] - first.p[1], q.p[2] - first.p[2]]; return nx * (e[1] * r[2] - e[2] * r[1]) + ny * (e[2] * r[0] - e[0] * r[2]) + nz * (e[0] * r[1] - e[1] * r[0]); };
    const third = pts.reduce((m, q) => (side(q) > side(m) ? q : m)), fourth = pts.reduce((m, q) => (side(q) < side(m) ? q : m));
    pts = [...new Set([first, second, third, fourth])];
  }
  return { n: [nx, ny, nz], pts };
}
// Contact between two parts, or null. The normal points from A to B.
function collide(A, B, limit, cache) {
  const E = 0.0005;
  // The floor: only its top can be touched.
  if (B.top >= 0) {
    const W = A.world, d = B.dw[B.top];
    let low = Infinity;
    for (let i = 1; i < A.n * 3; i += 3) if (W[i] < low) low = W[i];
    cache.sep = low - d;
    if (cache.sep > limit) return null;
    const c = clipFace(B, B.top, A, limit);
    return { n: c.n.map((v) => -v), pts: c.pts };
  }
  faceQuery(A, B, limit, cache.a);
  if (hit.sep > limit) { cache.a = hit.face; return null; }
  const sa = hit.sep, fa = hit.face;
  faceQuery(B, A, limit, cache.b);
  if (hit.sep > limit) { cache.b = hit.face; return null; }
  const sb = hit.sep, fb = hit.face;
  if (cache.ea >= 0 && edgeSep(A, B, cache.ea, cache.eb) > limit) return null;
  edgeQuery(A, B, limit);
  if (edge.a >= 0 && edge.sep > limit) { cache.ea = edge.a; cache.eb = edge.b; return null; }
  cache.sep = Math.max(sa, sb, edge.a >= 0 ? edge.sep : -Infinity);
  if (edge.a >= 0 && edge.sep > Math.max(sa, sb) + E) {
    const a = A.edges[edge.a], b = B.edges[edge.b], P = A.world, Q = B.world;
    const p = [P[a.a * 3], P[a.a * 3 + 1], P[a.a * 3 + 2]], d1 = [P[a.b * 3] - p[0], P[a.b * 3 + 1] - p[1], P[a.b * 3 + 2] - p[2]];
    const q = [Q[b.a * 3], Q[b.a * 3 + 1], Q[b.a * 3 + 2]], d2 = [Q[b.b * 3] - q[0], Q[b.b * 3 + 1] - q[1], Q[b.b * 3 + 2] - q[2]];
    const r = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], dd = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    const aa = dd(d1, d1), bb = dd(d1, d2), cc = dd(d2, d2), dr = dd(d1, r), er = dd(d2, r), den = aa * cc - bb * bb;
    const s = Math.min(1, Math.max(0, (bb * er - cc * dr) / den)), t = Math.min(1, Math.max(0, (aa * er - bb * dr) / den));
    return { n: [...edge.n], pts: [{ s: edge.sep, p: [0, 1, 2].map((k) => (p[k] + d1[k] * s + q[k] + d2[k] * t) / 2) }] };
  }
  if (sb > sa + E) { const c = clipFace(B, fb, A, limit); return { n: c.n.map((v) => -v), pts: c.pts }; }
  return clipFace(A, fa, B, limit);
}

export function makeBody(def) {
  const hulls = def.parts.map((p) => (p.verts ? p : hullOf(p))), masses = hulls.map(massOf), V = masses.reduce((s, m) => s + m.volume, 0);
  const c = def.center ?? [0, 1, 2].map((k) => masses.reduce((s, m) => s + m.center[k] * m.volume, 0) / V);
  const I = new Array(9).fill(0);
  masses.forEach((m) => {
    const d = [0, 1, 2].map((k) => m.center[k] - c[k]), dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2], w = m.volume / V;
    for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) I[p * 3 + q] += w * (m.inertia[p * 3 + q] + (p === q ? dd : 0) - d[p] * d[q]);
  });
  const mass = def.mass ?? 1, b = { def, c, parts: hulls.map((h) => makePart(h, c)), still: !!def.still, im: def.still ? 0 : 1 / mass, q: [...(def.turn ?? [0, 0, 0, 1])], x: [0, 0, 0], v: [...(def.v ?? [0, 0, 0])], w: [...(def.w ?? [0, 0, 0])], friction: def.friction ?? 0.55, roll: def.roll ?? 2.5, touch: 0 };
  b.inertia = (def.inertia ?? I).map((v) => v * mass);
  b.il = def.still ? null : invert(b.inertia);
  const o = rotate(b.q, c), at = def.at ?? [0, 0, 0];
  for (let k = 0; k < 3; k++) b.x[k] = at[k] + o[k];
  b.iw = new Float64Array(9);
  b.r = Math.max(...b.parts.map((p) => { let m = 0; for (let i = 0; i < p.n * 3; i += 3) m = Math.max(m, Math.hypot(p.local[i], p.local[i + 1], p.local[i + 2])); return m; }));
  place(b);
  return b;
}
function spinInertia(b) {
  const m = matrixOf(b.q), L = b.il, t = new Array(9);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) t[r * 3 + c] = m[r * 3] * L[c] + m[r * 3 + 1] * L[3 + c] + m[r * 3 + 2] * L[6 + c];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) b.iw[r * 3 + c] = t[r * 3] * m[c * 3] + t[r * 3 + 1] * m[c * 3 + 1] + t[r * 3 + 2] * m[c * 3 + 2];
}
const ZERO = new Float64Array(9);
const iwOf = (b) => (b.still ? ZERO : b.iw);

export function makeWorld(defs, { dt = 1 / 60, floor = true } = {}) {
  const bodies = defs.map(makeBody);
  if (floor) bodies.push(makeBody({ still: true, friction: 0.7, parts: [[-1, 1].flatMap((x) => [-1, 1].flatMap((z) => [[x * 6, 0, z * 6], [x * 6, -1, z * 6]]))] }));
  bodies.forEach((b, i) => (b.id = i));
  for (const p of bodies.flatMap((b) => b.parts)) p.top = -1;
  if (floor) { const p = bodies.at(-1).parts[0]; p.top = p.faces.findIndex((f) => f.n[1] > 0.9); }
  const manifolds = new Map();
  const h = dt / SUB, soft = (hz) => { const w = 2 * Math.PI * hz, a1 = 2 * ZETA + h * w, a2 = h * w * a1, a3 = 1 / (1 + a2); return { rate: w / a1, mass: a2 * a3, imp: a3 }; };
  const S1 = soft(HERTZ), S2 = soft(HERTZ * 2);
  let time = 0, contacts = [];
  const world = { bodies, get time() { return time; }, damp: 0, get contacts() { return contacts; } };

  function detect() {
    const live = bodies.filter((b) => (b.def.from ?? 0) <= time + 1e-9 && (b.def.until ?? Infinity) > time);
    for (const b of live) if (!b.still || !b.placed) { place(b); b.placed = true; if (!b.still) spinInertia(b); }
    contacts = [];
    const used = new Set();
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const A = live[i], B = live[j];
      if (A.still && B.still) continue;
      const rv = Math.hypot(A.v[0] - B.v[0], A.v[1] - B.v[1], A.v[2] - B.v[2]) + Math.hypot(...A.w) * (A.still ? 0 : A.r) + Math.hypot(...B.w) * (B.still ? 0 : B.r), limit = 0.002 + rv * dt;
      for (let p = 0; p < A.parts.length; p++) for (let q = 0; q < B.parts.length; q++) {
        const a = A.parts[p], b = B.parts[q], x = a.box, y = b.box;
        if (x[0] > y[3] + limit || y[0] > x[3] + limit || x[1] > y[4] + limit || y[1] > x[4] + limit || x[2] > y[5] + limit || y[2] > x[5] + limit) continue;
        const key = ((A.id * 16 + p) * 4096) + B.id * 16 + q;
        let cache = manifolds.get(key);
        if (!cache) manifolds.set(key, (cache = { a: 0, b: 0, ea: -1, eb: -1, pts: [], sep: 0 }));
        used.add(key);
        const m = collide(a, b, limit, cache);
        if (!m || !m.pts.length) { cache.pts = []; continue; }
        const n = m.n, t1 = Math.abs(n[1]) < 0.9 ? [n[2], 0, -n[0]] : [0, -n[2], n[1]], l = Math.hypot(...t1);
        for (let k = 0; k < 3; k++) t1[k] /= l;
        const t2 = [n[1] * t1[2] - n[2] * t1[1], n[2] * t1[0] - n[0] * t1[2], n[0] * t1[1] - n[1] * t1[0]];
        const mu = Math.sqrt(A.friction * B.friction), old = cache.pts, pts = [];
        for (const { s, p: w } of m.pts) {
          const rA = [w[0] - A.x[0], w[1] - A.x[1], w[2] - A.x[2]], rB = [w[0] - B.x[0], w[1] - B.x[1], w[2] - B.x[2]];
          const c = { A, B, n, t1, t2, mu, rA, rB, s0: s, lA: local(A, rA), lB: local(B, rB), jn: 0, j1: 0, j2: 0, soft: A.still || B.still ? S2 : S1 };
          let best = 1e-4, from = null;
          for (const o of old) { const d = (o.lA[0] - c.lA[0]) ** 2 + (o.lA[1] - c.lA[1]) ** 2 + (o.lA[2] - c.lA[2]) ** 2; if (d < best) { best = d; from = o; } }
          if (from) {
            c.jn = from.jn;
            const f = [0, 1, 2].map((k) => from.t1[k] * from.j1 + from.t2[k] * from.j2);
            c.j1 = f[0] * t1[0] + f[1] * t1[1] + f[2] * t1[2]; c.j2 = f[0] * t2[0] + f[1] * t2[1] + f[2] * t2[2];
          }
          c.mn = effective(c, n); c.m1 = effective(c, t1); c.m2 = effective(c, t2);
          pts.push(c); contacts.push(c);
        }
        cache.pts = pts;
      }
    }
    for (const k of manifolds.keys()) if (!used.has(k)) manifolds.delete(k);
    return live;
  }
  function local(b, r) { const m = matrixOf(b.q); return [m[0] * r[0] + m[3] * r[1] + m[6] * r[2], m[1] * r[0] + m[4] * r[1] + m[7] * r[2], m[2] * r[0] + m[5] * r[1] + m[8] * r[2]]; }
  function effective({ A, B, rA, rB }, d) {
    let k = A.im + B.im;
    for (const [b, r] of [[A, rA], [B, rB]]) {
      if (b.still) continue;
      const x = r[1] * d[2] - r[2] * d[1], y = r[2] * d[0] - r[0] * d[2], z = r[0] * d[1] - r[1] * d[0], I = b.iw;
      k += x * (I[0] * x + I[1] * y + I[2] * z) + y * (I[3] * x + I[4] * y + I[5] * z) + z * (I[6] * x + I[7] * y + I[8] * z);
    }
    return 1 / k;
  }
  function push(b, r, d, j) {
    if (b.still) return;
    const px = d[0] * j, py = d[1] * j, pz = d[2] * j, x = r[1] * pz - r[2] * py, y = r[2] * px - r[0] * pz, z = r[0] * py - r[1] * px, I = iwOf(b);
    b.v[0] += px * b.im; b.v[1] += py * b.im; b.v[2] += pz * b.im;
    b.w[0] += I[0] * x + I[1] * y + I[2] * z; b.w[1] += I[3] * x + I[4] * y + I[5] * z; b.w[2] += I[6] * x + I[7] * y + I[8] * z;
  }
  function along({ A, B, rA, rB }, d) {
    const a = A.w, b = B.w;
    return (B.v[0] + b[1] * rB[2] - b[2] * rB[1] - A.v[0] - a[1] * rA[2] + a[2] * rA[1]) * d[0] + (B.v[1] + b[2] * rB[0] - b[0] * rB[2] - A.v[1] - a[2] * rA[0] + a[0] * rA[2]) * d[1] + (B.v[2] + b[0] * rB[1] - b[1] * rB[0] - A.v[2] - a[0] * rA[1] + a[1] * rA[0]) * d[2];
  }
  const pair = (c, d, j) => { push(c.A, c.rA, d, -j); push(c.B, c.rB, d, j); };
  function solve(bias) {
    const u = [0, 0, 0], v = [0, 0, 0];
    for (const c of contacts) {
      const { A, B, n } = c;
      let b = 0, mass = 1, imp = 0;
      rotate(A.q, c.lA, u); rotate(B.q, c.lB, v);
      const s = c.s0 + (B.x[0] + v[0] - A.x[0] - u[0]) * n[0] + (B.x[1] + v[1] - A.x[1] - u[1]) * n[1] + (B.x[2] + v[2] - A.x[2] - u[2]) * n[2];
      if (s > 0) b = s / h; else if (bias) { b = Math.max(c.soft.rate * Math.min(0, s + SLOP), -PUSH); mass = c.soft.mass; imp = c.soft.imp; }
      const j = -c.mn * mass * (along(c, n) + b) - imp * c.jn, to = Math.max(0, c.jn + j), dj = to - c.jn;
      c.jn = to;
      pair(c, n, dj);
    }
    for (const c of contacts) {
      let a = c.j1 - c.m1 * along(c, c.t1), b = c.j2 - c.m2 * along(c, c.t2);
      const max = c.mu * c.jn, l = Math.hypot(a, b);
      if (l > max) { const k = max / (l || 1); a *= k; b *= k; }
      pair(c, c.t1, a - c.j1); pair(c, c.t2, b - c.j2);
      c.j1 = a; c.j2 = b;
    }
  }
  world.step = () => {
    const live = detect();
    for (const b of live) b.touch = 0;
    for (const c of contacts) { c.A.touch++; c.B.touch++; }
    for (let k = 0; k < SUB; k++) {
      for (const b of live) {
        if (b.still) continue;
        const roll = 1 / (1 + h * ((b.touch ? b.roll : 0.05) + world.damp * 4)), slow = 1 / (1 + h * (0.05 + world.damp));
        b.v[1] -= G * h;
        for (let i = 0; i < 3; i++) { b.v[i] *= slow; b.w[i] *= roll; }
      }
      for (const c of contacts) { pair(c, c.n, c.jn); pair(c, c.t1, c.j1); pair(c, c.t2, c.j2); }
      solve(true);
      for (const b of live) {
        if (b.still) continue;
        const { q, w, x, v } = b;
        for (let i = 0; i < 3; i++) x[i] += v[i] * h;
        const [a, c, d, e] = q, p = h / 2;
        q[0] += p * (w[0] * e + w[1] * d - w[2] * c); q[1] += p * (w[1] * e + w[2] * a - w[0] * d); q[2] += p * (w[2] * e + w[0] * c - w[1] * a); q[3] -= p * (w[0] * a + w[1] * c + w[2] * d);
        const l = 1 / Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]);
        for (let i = 0; i < 4; i++) q[i] *= l;
      }
      solve(false);
    }
    time += dt;
    let fastest = 0;
    for (const b of live) if (!b.still) fastest = Math.max(fastest, Math.hypot(...b.v), Math.hypot(...b.w) * b.r);
    return fastest;
  };
  // Every pair of shapes tested exactly: the deepest overlap, and how many moving bodies touch nothing.
  world.inspect = () => {
    for (const b of bodies) place(b);
    let worst = 0;
    const touching = new Set(), overlaps = [], live = bodies.filter((b) => (b.def.until ?? Infinity) > time);
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const A = live[i], B = live[j];
      if (A.still && B.still) continue;
      for (const a of A.parts) for (const b of B.parts) {
        const x = a.box, y = b.box, e = 0.002;
        if (x[0] > y[3] + e || y[0] > x[3] + e || x[1] > y[4] + e || y[1] > x[4] + e || x[2] > y[5] + e || y[2] > x[5] + e) continue;
        const c = { a: 0, b: 0, ea: -1, sep: 1 };
        if (!collide(a, b, e, c)) continue;
        touching.add(A); touching.add(B);
        if (c.sep < 0) overlaps.push(-c.sep);
        worst = Math.max(worst, -c.sep);
      }
    }
    return { worst, touching: overlaps.length, floating: bodies.filter((b) => !b.still && !touching.has(b)).length };
  };
  world.poseOf = (b) => { const o = rotate(b.q, b.c); return [b.x[0] - o[0], b.x[1] - o[1], b.x[2] - o[2], ...b.q]; };
  return world;
}

export function settle({ bodies: defs, seconds = 10, fps = 30, floor = true, still = 0.001, hold = 24 }) {
  const began = performance.now(), world = makeWorld(defs, { floor }), moving = world.bodies.filter((b) => !b.still);
  const out = [], every = Math.round(60 / fps), last = Math.max(0, ...defs.map((d) => Math.max(d.from ?? 0, Number.isFinite(d.until) ? d.until : 0)));
  const keep = () => { for (const b of moving) out.push(...world.poseOf(b)); };
  /* Every 0.4 seconds, a body that moved (or whose rim turned) less than `still` metres is put to sleep. It wakes when
     something touching it moves further than that. Settled: everything is asleep. */
  let steps = 0, settled = false, mark = null;
  const most = Math.round(seconds * 60), now = () => moving.map((b) => [...b.x, ...b.q]);
  const shift = (a, b, r) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) + 2 * r * Math.hypot(a[3] - b[3], a[4] - b[4], a[5] - b[5], a[6] - b[6]);
  const rest = (b, on) => { b.still = on; b.placed = false; b.im = on ? 0 : 1 / (b.def.mass ?? 1); if (on) { b.v.fill(0); b.w.fill(0); } };
  keep();
  while (steps < most && !settled) {
    if (world.time > last + 1.6) world.damp = Math.min(12, world.damp + 0.04);        // a heap that keeps creeping is slowed down
    world.step();
    steps++;
    if (steps % hold === 0) {
      const p = now(), far = mark && new Map(moving.map((b, i) => [b, shift(p[i], mark[i], b.r)]));
      mark = p;
      if (far && world.time > last + 0.5) {
        const jolt = new Map();
        for (const { A, B } of world.contacts) for (const [x, y] of [[A, B], [B, A]]) jolt.set(x, Math.max(jolt.get(x) ?? 0, far.get(y) ?? 0));
        for (const b of moving) rest(b, far.get(b) < still && (jolt.get(b) ?? 0) < still * 4 && (b.def.from ?? 0) < world.time - 0.4);
        settled = moving.every((b) => b.still);
      }
    }
    if (steps % every === 0) keep();
  }
  for (const b of moving) rest(b, false);
  if (steps % every) keep();
  return { frames: Float32Array.from(out), moving: moving.length, count: out.length / 7 / Math.max(1, moving.length), time: world.time, settled, damped: world.damp > 0, steps, ...world.inspect(), ms: performance.now() - began };
}
