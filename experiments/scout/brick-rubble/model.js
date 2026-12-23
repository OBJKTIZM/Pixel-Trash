import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// Brick rubble: a stepped, lopsided heap. One closed core painted as broken
// bricks and mortar dust, five loose whole bricks, five halves, one mortared lump of three.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const L = 0.215, H = 0.065, W = 0.102;
const rad = THREE.MathUtils.degToRad;

/* ---------- noise ---------- */
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let u = x - xi, v = y - yi, w = z - zi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t;
  const s = (j, k) => l(hash(xi, yi + j, zi + k), hash(xi + 1, yi + j, zi + k), u);
  return l(l(s(0, 0), s(1, 0), v), l(s(0, 1), s(1, 1), v), w);
}
const fbm = (p, f, o = 0) =>
  noise(p.x * f + o, p.y * f, p.z * f) * 0.65 + noise(p.x * f * 2.3, p.y * f * 2.3 + o, p.z * f * 2.3) * 0.35;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function rng(seed) {
  return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
}

/* ---------- the core: one closed, stepped, lopsided heap ---------- */
function makeCore() {
  const N = 14, A = 0.465, B = 0.368;
  //             right            front-right      front            front-left       left             back             back-right
  const ang =  [   0,   27,   50,   76,  104,  128,  155,  180,  206,  232,  258,  285,  309,  334];
  const foot = [1.03, 0.84, 1.02, 0.83, 1.06, 0.86, 1.02, 0.88, 1.04, 0.82, 1.00, 0.89, 1.05, 0.82];
  const h1 =   [.062, .056, .082, .100, .085, .070, .112, .128, .118, .140, .128, .092, .070, .055];
  const s1 =   [ .87,  .83,  .86,  .80,  .83,  .84,  .80,  .77,  .84,  .83,  .86,  .83,  .87,  .85];
  const s2 =   [ .58,  .50,  .66,  .63,  .53,  .48,  .62,  .68,  .60,  .72,  .64,  .60,  .46,  .54];
  const h2 =   [.078, .086, .090, .118, .122, .098, .128, .170, .132, .178, .140, .112, .096, .074];
  const s3 =   [ .42,  .35,  .48,  .45,  .36,  .38,  .45,  .48,  .44,  .50,  .46,  .42,  .32,  .37];
  const h3 =   [.180, .165, .190, .195, .215, .215, .258, .258, .262, .272, .262, .235, .205, .185];
  const px = -0.10, pz = -0.065;
  const ring = (s, h, shift, twist) => ang.map((a, i) => {
    const t = rad(a + (i % 2 ? twist : -twist));
    return V(Math.cos(t) * A * foot[i] * s[i] + px * shift, h[i], Math.sin(t) * B * foot[i] * s[i] + pz * shift);
  });
  const one = new Array(N).fill(1), zero = new Array(N).fill(0);
  const R = [ring(one, zero, 0, 0), ring(s1, h1, 0.12, 3), ring(s2, h2, 0.45, -2), ring(s3, h3, 1, 4)];
  const top = V(px + 0.025, 0.232, pz + 0.015); // a hollow in the crown

  const verts = R.flat().concat([top]);
  const id = (r, i) => r * N + ((i + N) % N);
  const groups = []; // triangles that share a chart
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < N; i++) {
      const a = id(r, i), b = id(r, i + 1), c = id(r + 1, i + 1), d = id(r + 1, i);
      // take the diagonal that bulges outward
      const n = new THREE.Triangle(verts[a], verts[d], verts[c]).getNormal(V(0, 0, 0));
      const convex = n.dot(V(0, 0, 0).subVectors(verts[b], verts[a])) < 0;
      groups.push(convex ? [[a, d, c], [a, c, b]] : [[a, d, b], [b, d, c]]);
    }
  for (let i = 0; i < N; i += 2)
    groups.push([[id(3, i), N * 4, id(3, i + 1)], [id(3, i + 1), N * 4, id(3, i + 2)]]);
  const outline = R[0].map((v) => new THREE.Vector2(v.x, v.z));
  const base = THREE.ShapeUtils.triangulateShape(outline, []).map((t) => {
    const [a, b, c] = t;
    const n = new THREE.Triangle(verts[a], verts[b], verts[c]).getNormal(V(0, 0, 0));
    return n.y < 0 ? [a, b, c] : [a, c, b];
  });

  const tris = groups.flat().concat(base).map((t) => t.map((i) => verts[i]));
  const vn = verts.map(() => V(0, 0, 0));
  for (const t of groups.flat()) {
    const [a, b, c] = t.map((i) => verts[i]);
    const n = V(0, 0, 0).subVectors(b, a).cross(V(0, 0, 0).subVectors(c, a));
    t.forEach((i) => vn[i].add(n));
  }
  vn.forEach((n) => n.normalize());
  return { verts, vn, groups, base, tris };
}

// heights where a vertical line through (x, z) crosses the core
function hits(tris, x, z) {
  const out = [];
  for (const [a, b, c] of tris) {
    const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    if (Math.abs(d) < 1e-10) continue;
    const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / d;
    const v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / d;
    if (u < 0 || v < 0 || u + v > 1) continue;
    out.push(u * a.y + v * b.y + (1 - u - v) * c.y);
  }
  return out;
}
const topAt = (tris, x, z) => Math.max(0, ...hits(tris, x, z));
const inside = (tris, p) => p.y > 1e-4 && hits(tris, p.x + 1.3e-5, p.z + 0.7e-5).filter((y) => y > p.y).length % 2 === 1;

/* ---------- convex hull for single bricks ---------- */
function hull(pts) {
  const faces = [], seen = new Set();
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++)
      for (let k = j + 1; k < pts.length; k++) {
        const n = V(0, 0, 0).subVectors(pts[j], pts[i]).cross(V(0, 0, 0).subVectors(pts[k], pts[i]));
        if (n.lengthSq() < 1e-12) continue;
        n.normalize();
        for (const s of [1, -1]) {
          const m = n.clone().multiplyScalar(s), d = m.dot(pts[i]);
          if (pts.some((p) => m.dot(p) > d + 1e-5)) continue;
          const on = pts.filter((p) => Math.abs(m.dot(p) - d) < 1e-5);
          const key = on.map((p) => pts.indexOf(p)).join();
          if (seen.has(key)) continue;
          seen.add(key);
          const c = on.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(on.length);
          const t = V(0, 0, 0).subVectors(on[0], c).normalize(), bt = V(0, 0, 0).crossVectors(m, t);
          const q = V(0, 0, 0);
          on.sort((a, b) => Math.atan2(q.subVectors(a, c).dot(bt), q.dot(t)) - Math.atan2(q.subVectors(b, c).dot(bt), q.dot(t)));
          faces.push({ poly: on, n: m });
        }
      }
  return faces;
}

function wholeBrick(chips) {
  const pts = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const c = V(sx * L / 2, sy * H / 2, sz * W / 2);
    const chip = chips.find((k) => k[0] === sx && k[1] === sy && k[2] === sz);
    if (!chip) pts.push(c);
    else pts.push(V(c.x - sx * chip[3], c.y, c.z), V(c.x, c.y - sy * chip[4], c.z), V(c.x, c.y, c.z - sz * chip[5]));
  }
  return hull(pts);
}

function halfBrick(seed) {
  const r = rng(seed), pts = [], len = 0.10 + r() * 0.022;
  for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    pts.push(V(-len / 2, sy * H / 2, sz * W / 2));
    pts.push(V(len / 2 + (r() - 0.5) * 0.044, sy * H / 2, sz * W / 2));
  }
  // a knuckle standing out of the break
  pts.push(V(len / 2 + 0.024 + r() * 0.01, (r() - 0.5) * H * 0.55, (r() - 0.5) * W * 0.55));
  return hull(pts);
}

/* ---------- three bricks still mortared together ---------- */
function lumpOfThree() {
  // front elevation, anticlockwise: whole + broken half below, whole brick lapped on top
  const xy = [[0, 0], [0.322, 0], [0.338, 0.03], [0.302, 0.066], [0.325, 0.076], [0.325, 0.141],
    [0.110, 0.141], [0.108, 0.078], [0.078, 0.069], [0, 0.065]];
  // the break runs on a slant through the depth
  const skew = [0, -0.022, -0.028, -0.012, 0, 0, 0, 0, 0, 0];
  const front = xy.map(([x, y]) => V(x - 0.165, y - 0.07, W / 2));
  const back = xy.map(([x, y], i) => V(x - 0.165 + skew[i], y - 0.07, -W / 2));
  const faces = [];
  const caps = THREE.ShapeUtils.triangulateShape(xy.map((p) => new THREE.Vector2(...p)), []);
  for (const [pts, n] of [[front, V(0, 0, 1)], [back, V(0, 0, -1)]])
    faces.push({
      poly: pts, n,
      tris: caps.map((t) => {
        const tr = t.map((i) => pts[i]);
        return new THREE.Triangle(...tr).getNormal(V(0, 0, 0)).dot(n) > 0 ? tr : [tr[0], tr[2], tr[1]];
      }),
    });
  for (let i = 0; i < xy.length; i++) {
    const j = (i + 1) % xy.length;
    const poly = [front[i], back[i], back[j], front[j]];
    const n = new THREE.Triangle(poly[0], poly[1], poly[2]).getNormal(V(0, 0, 0));
    faces.push({ poly, n, broken: i === 1 || i === 2, step: i === 7 || i === 8 });
  }
  return faces;
}

/* ---------- placing ---------- */
function place(core, faces, o) {
  const [x, z] = o.at;
  const e = 0.05;
  const n = V(topAt(core.tris, x - e, z) - topAt(core.tris, x + e, z), 2 * e,
    topAt(core.tris, x, z - e) - topAt(core.tris, x, z + e)).normalize();
  const up = V(0, 1, 0).lerp(n, o.lie ?? 0).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), up)
    .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(o.rx ?? 0), rad(o.ry ?? 0), rad(o.rz ?? 0), "YXZ")));
  let low = Infinity;
  const need = []; // how high the origin must be for each underside point to clear the heap
  const p = V(0, 0, 0);
  for (const f of faces) {
    const tris = f.tris ?? f.poly.slice(2).map((_, i) => [f.poly[0], f.poly[i + 1], f.poly[i + 2]]);
    const under = f.n.clone().applyQuaternion(q).y < -0.3;
    for (const [a, b, c] of tris)
      for (let i = 0; i <= 5; i++) for (let j = 0; j <= 5 - i; j++) {
        p.set(0, 0, 0).addScaledVector(a, i / 5).addScaledVector(b, j / 5).addScaledVector(c, 1 - (i + j) / 5).applyQuaternion(q);
        low = Math.min(low, p.y);
        if (under) need.push(topAt(core.tris, p.x + x, p.z + z) - p.y);
      }
  }
  need.sort((a, b) => a - b);
  // part of the underside beds into the heap, so nothing perches on a point
  const y = Math.max(need[Math.floor((need.length - 1) * (o.bed ?? 0.66))] - (o.sink ?? 0) * 0.3, -low);
  const m = new THREE.Matrix4().compose(V(x, y, z), q, V(1, 1, 1));
  return { m, inv: m.clone().invert() };
}

/* ---------- charts and atlas ---------- */
function chartFromFace(f) {
  const u = V(0, 0, 0).subVectors(f.poly[1], f.poly[0]).normalize();
  const n = f.n.clone().normalize(), v = V(0, 0, 0).crossVectors(n, u);
  const to2 = (p) => { const d = V(0, 0, 0).subVectors(p, f.poly[0]); return [d.dot(u), d.dot(v)]; };
  const tris = f.tris ?? f.poly.slice(2).map((_, i) => [f.poly[0], f.poly[i + 1], f.poly[i + 2]]);
  return { tris: tris.map((t) => ({ p: t, q: t.map(to2) })), outline: f.poly.map(to2) };
}
// unfold two triangles about their shared edge
function chartFromPair(t1, t2) {
  const [a, b, c] = t1;
  const u = V(0, 0, 0).subVectors(b, a), len = u.length();
  u.divideScalar(len);
  const ac = V(0, 0, 0).subVectors(c, a);
  const flat = new Map([[a, [0, 0]], [b, [len, 0]], [c, [ac.dot(u), ac.clone().addScaledVector(u, -ac.dot(u)).length()]]]);
  const shared = t2.filter((p) => flat.has(p)), other = t2.find((p) => !flat.has(p));
  const third = t1.find((p) => !shared.includes(p));
  const [s0, s1] = shared, e0 = flat.get(s0), e1 = flat.get(s1);
  const dir = V(0, 0, 0).subVectors(s1, s0), el = dir.length();
  dir.divideScalar(el);
  const d = V(0, 0, 0).subVectors(other, s0);
  const along = d.dot(dir), off = d.addScaledVector(dir, -along).length();
  const ex = (e1[0] - e0[0]) / el, ey = (e1[1] - e0[1]) / el;
  const t = flat.get(third);
  const side = Math.sign(ex * (t[1] - e0[1]) - ey * (t[0] - e0[0]));
  flat.set(other, [e0[0] + ex * along + side * ey * off, e0[1] + ey * along - side * ex * off]);
  const tri = (tr) => ({ p: tr, q: tr.map((p) => flat.get(p)) });
  return { tris: [tri(t1), tri(t2)], outline: null };
}

function pack(charts, size, pad) {
  for (const c of charts) {
    const pts = c.tris.flatMap((t) => t.q);
    let best = null;
    for (const t of c.tris)
      for (let i = 0; i < 3; i++) {
        const a = t.q[i], b = t.q[(i + 1) % 3];
        const th = -Math.atan2(b[1] - a[1], b[0] - a[0]), cs = Math.cos(th), sn = Math.sin(th);
        const r = pts.map(([x, y]) => [x * cs - y * sn, x * sn + y * cs]);
        const x0 = Math.min(...r.map((p) => p[0])), x1 = Math.max(...r.map((p) => p[0]));
        const y0 = Math.min(...r.map((p) => p[1])), y1 = Math.max(...r.map((p) => p[1]));
        if (!best || (x1 - x0) * (y1 - y0) < best.area) best = { area: (x1 - x0) * (y1 - y0), cs, sn, x0, y0, w: x1 - x0, h: y1 - y0 };
      }
    const tall = best.h > best.w;
    const map = ([x, y]) => {
      let X = x * best.cs - y * best.sn - best.x0, Y = x * best.sn + y * best.cs - best.y0;
      return tall ? [Y, best.w - X] : [X, Y];
    };
    c.tris.forEach((t) => (t.q = t.q.map(map)));
    if (c.outline) c.outline = c.outline.map(map);
    c.w = tall ? best.h : best.w;
    c.h = tall ? best.w : best.h;
  }
  const order = [...charts].sort((a, b) => b.h * b.scale - a.h * a.scale);
  const fits = (d) => {
    // skyline packing
    const sky = new Int32Array(size);
    for (const c of order) {
      const w = Math.ceil(c.w * d * c.scale) + pad * 2, h = Math.ceil(c.h * d * c.scale) + pad * 2;
      if (w > size) return false;
      let bx = -1, by = Infinity;
      for (let x = 0; x <= size - w; x += 2) {
        let y = 0;
        for (let i = x; i < x + w && y < by; i++) y = Math.max(y, sky[i]);
        if (y < by) { by = y; bx = x; }
      }
      if (by + h > size) return false;
      sky.fill(by + h, bx, bx + w);
      c.x = bx; c.y = by; c.pw = w; c.ph = h; c.d = d * c.scale;
    }
    return true;
  };
  let lo = 100, hi = 1600;
  for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
  fits(lo);
}

/* ---------- paint ---------- */
const REDS = [[119, 73, 60], [107, 67, 56], [126, 82, 65], [97, 66, 55], [115, 77, 61], [103, 62, 51]];
const MORTAR = [124, 119, 110], DUST = [153, 144, 129], PALE = [158, 115, 94], SOOT = [40, 36, 33];
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; return c; };
const mul = (c, k) => { c[0] *= k; c[1] *= k; c[2] *= k; return c; };

function paintedBricks(core) {
  const r = rng(7321), list = [];
  const tris = core.groups.flat().map((t) => t.map((i) => core.verts[i]));
  const areas = tris.map((t) => new THREE.Triangle(...t).getArea());
  const total = areas.reduce((a, b) => a + b, 0);
  for (let tries = 0; tries < 4000 && list.length < 84; tries++) {
    let k = r() * total, i = 0;
    while (k > areas[i]) k -= areas[i++];
    let u = r(), v = r();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const [a, b, c] = tris[i];
    const p = V(0, 0, 0).addScaledVector(a, 1 - u - v).addScaledVector(b, u).addScaledVector(c, v);
    if (list.some((o) => o.c.distanceTo(p) < 0.093)) continue;
    const n = new THREE.Triangle(a, b, c).getNormal(V(0, 0, 0));
    let t = V(n.z, 0, -n.x);
    if (t.lengthSq() < 0.02) t = V(1, 0, 0);
    t.normalize().applyAxisAngle(n, (r() - 0.5) * 1.7);
    const bt = V(0, 0, 0).crossVectors(n, t);
    if (bt.y < 0) bt.negate();
    const kind = r();
    const [w, h] = kind < 0.34 ? [L, H] : kind < 0.52 ? [W, H] : kind < 0.72 ? [L * 0.92, W * 0.9] : kind < 0.88 ? [0.12, W * 0.8] : [0.06, 0.04];
    list.push({ c: p, n, t, b: bt, w, h, col: REDS[Math.floor(r() * REDS.length)], broke: r() < 0.55 ? (r() < 0.5 ? 1 : -1) : 0, seed: list.length * 7.3 });
  }
  return list;
}

function coreColour(P, N, ctx) {
  const c = [...MORTAR];
  mix(c, [113, 95, 83], smooth(0.4, 0.7, fbm(P, 7, 3))); // brick dust in the mortar
  const d = V(0, 0, 0);
  let shadow = 0, hit = false;
  for (let i = ctx.painted.length - 1; i >= 0 && !hit; i--) {
    const k = ctx.painted[i];
    d.subVectors(P, k.c);
    if (d.lengthSq() > 0.03 || Math.abs(d.dot(k.n)) > 0.048 || N.dot(k.n) < 0.5) continue;
    const jag = (noise(P.x * 45 + k.seed, P.y * 45, P.z * 45) - 0.5);
    const u = d.dot(k.t), v = d.dot(k.b);
    let du = k.w / 2 - Math.abs(u) + jag * 0.005;
    if (k.broke && Math.sign(u) === k.broke)
      du = k.w / 2 - u * k.broke - 0.008 + (noise(v * 45 + k.seed, u * 8, 0) - 0.5) * 0.024;
    const dv = k.h / 2 - Math.abs(v) + jag * 0.004;
    const e = Math.min(du, dv);
    if (e > 0) {
      hit = true;
      mix(c, k.col, 1);
      mul(c, 0.96 + 0.16 * (fbm(P, 14, k.seed) - 0.5));
      if (k.broke && Math.sign(u) === k.broke && du < 0.017) mix(c, PALE, smooth(0.017, 0.012, du) * 0.65);
      const side = smooth(0.0015, -0.0015, v + k.h / 2 - Math.min(0.024, k.h * 0.3));
      mul(c, 1 - 0.24 * side);
      if (dv < 0.008) mul(c, v > 0 ? 1 + 0.07 * smooth(0.008, 0.002, dv) : 1 - 0.14 * smooth(0.008, 0.002, dv));
    } else if (v < 0 && du > -0.006) shadow = Math.max(shadow, smooth(-0.03, -0.001, e));
    else shadow = Math.max(shadow, smooth(-0.009, 0, e) * 0.55);
  }
  if (!hit) {
    // gravelly crumbs between the pieces
    const g = noise(P.x * 52, P.y * 52, P.z * 52);
    mul(c, 0.93 + 0.14 * smooth(0.35, 0.65, g));
  }
  mul(c, 1 - 0.44 * shadow);
  return c;
}

function brickColour(P, N, ctx, chart, x, y) {
  const b = chart.brick;
  const lp = P.clone().applyMatrix4(b.inv), ln = chart.ln;
  let edge = 1;
  const o = chart.outline;
  for (let i = 0; i < o.length; i++) {
    const a = o[i], e = o[(i + 1) % o.length];
    const dx = e[0] - a[0], dy = e[1] - a[1];
    const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
    edge = Math.min(edge, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t));
  }
  const c = [...b.col];
  if (chart.broken) edge = 1;
  if (chart.broken) {
    mix(c, PALE, 0.86);
    mul(c, 0.9 + 0.24 * fbm(P, 38, b.seed));
    if (noise(P.x * 150, P.y * 150, P.z * 150) > 0.73) mul(c, 0.82);
    if (noise(P.x * 70 + 9, P.y * 70, P.z * 70) > 0.72) mix(c, [174, 142, 122], 0.5);
    // the fired skin, ragged round the break
    let skin = 1;
    const d = V(0, 0, 0);
    for (const e of b.skin) skin = Math.min(skin, e.closestPointToPoint(lp, true, d).distanceTo(lp));
    const rim = 0.002 + 0.008 * fbm(P, 60, 5);
    mix(c, b.col, smooth(rim + 0.002, rim - 0.002, skin) * 0.85);
  } else {
    mul(c, 0.93 + 0.18 * fbm(P, 13, b.seed) + 0.05 * (noise(P.x * 45, P.y * 45, P.z * 45) - 0.5));
    // rubbed arrises
    mix(c, [147, 110, 92], smooth(0.008, 0.001, edge) * smooth(0.5, 0.72, fbm(P, 24, b.seed + 2)) * 0.75);
    if (b.frog && ln.y > 0.9) {
      const qx = Math.abs(lp.x) - (L / 2 - 0.062), qz = Math.abs(lp.z) - (W / 2 - 0.042);
      const sd = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - 0.02;
      if (sd < 0) {
        mul(c, 0.9);
        const k = smooth(-0.014, -0.001, sd);
        mul(c, lp.z < -0.004 ? 1 - 0.28 * k : 1 + 0.16 * k);
      } else mul(c, 1 + 0.14 * smooth(0.006, 0, sd));
    }
    if (b.mortar && ln.y * b.mortar > 0.9) {
      const m = fbm(P, 19, b.seed + 11) + lp.x * b.mortarEnd * 1.9;
      const k = smooth(0.5, 0.62, m + (fbm(P, 70, 6) - 0.5) * 0.28);
      mix(c, MORTAR, k * 0.85);
      mul(c, 1 + k * 0.2 * (fbm(P, 75, 1) - 0.5));
      mul(c, 1 - 0.1 * smooth(0.45, 0.52, m) * (1 - k));
    }
    if (b.lump) {
      const wob = (noise(P.x * 70, P.y * 70, P.z * 70) - 0.5) * 0.006;
      const X = lp.x + 0.165 + wob, Y = lp.y + 0.07 + wob;
      const bed = Math.abs(Y - 0.0705) - 0.0065, perp = Math.abs(X - 0.219) - 0.0065;
      const j = Math.min(X > 0.095 ? bed : 1, Y < 0.07 ? perp : 1);
      // each of the three fired a little differently
      if (!(j < 0)) mul(c, Y > 0.07 ? 1.08 : X > 0.219 ? 0.86 : 1);
      if (j < 0.0055 && j >= 0) mul(c, 0.78 + 0.04 * j / 0.0055);
      if (j < 0 || chart.step && X < 0.112 + 0.012 * fbm(P, 40, 2) - 0.012 * (lp.z > 0.02)) {
        mix(c, [132, 125, 113], 1);
        mul(c, 0.9 + 0.2 * fbm(P, 60, 4));
        if (Y > 0.074 && Y < 0.078 && j < 0) mul(c, 0.84);
      }
    }
  }
  // grime where it beds into the heap
  const under = P.y - topAt(ctx.core.tris, P.x, P.z);
  mul(c, 1 - 0.3 * smooth(0.028, 0, under));
  return c;
}

function boxDistance(lp, half) {
  return Math.hypot(Math.max(Math.abs(lp.x) - half.x, 0), Math.max(Math.abs(lp.y) - half.y, 0), Math.max(Math.abs(lp.z) - half.z, 0));
}

function weather(c, P, N, ctx, isCore) {
  if (isCore) {
    let near = 1;
    const lp = V(0, 0, 0);
    for (const b of ctx.bricks) near = Math.min(near, boxDistance(lp.copy(P).applyMatrix4(b.inv).sub(b.centre), b.half));
    mul(c, 1 - 0.36 * smooth(0.045, 0, near));
    mul(c, 1 - 0.2 * smooth(0.05, 0, P.y));
  }
  // pale mortar dust on the tops and in the hollows
  const up = isCore ? smooth(0.7, 0.98, N.y) : smooth(0.6, 0.97, N.y);
  const patch = smooth(0.34, 0.74, fbm(P, 9, 17) + (fbm(P, 40, 8) - 0.5) * 0.5);
  let dust = up * patch * (isCore ? 0.74 : 0.7) * (0.85 + 0.3 * noise(P.x * 130, P.y * 130, P.z * 130));
  const crown = Math.hypot(P.x + 0.075, (P.y - 0.232) * 1.4, P.z + 0.05);
  if (isCore) dust = Math.max(dust, smooth(0.17, 0.05, crown + (fbm(P, 22, 3) - 0.5) * 0.12) * 0.8);
  mix(c, DUST, dust);
  // one smoke-blackened area at the back
  const q = Math.hypot((P.x - 0.11) / 0.27, (P.y - 0.15) / 0.21, (P.z + 0.28) / 0.21)
    + (fbm(P, 11, 31) - 0.5) * 1.15 + (fbm(P, 38, 13) - 0.5) * 0.4;
  mix(c, SOOT, smooth(1.2, 0.42, q) * 0.9);
  return c;
}

function paint(charts, ctx, size) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const g = canvas.getContext("2d");
  const img = g.createImageData(size, size);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) data.set([133, 107, 93, 255], i);
  const P = V(0, 0, 0), N = V(0, 0, 0);
  for (const ch of charts) {
    for (let py = 0; py < ch.ph; py++)
      for (let px = 0; px < ch.pw; px++) {
        const x = (px + 0.5 - 3) / ch.d, y = (py + 0.5 - 3) / ch.d;
        let best = null, score = -Infinity;
        for (const t of ch.tris) {
          const [a, b, c] = t.q;
          const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
          if (Math.abs(d) < 1e-12) continue;
          const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d;
          const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
          const s = Math.min(u, v, 1 - u - v);
          if (s > score) { score = s; best = [t, u, v]; }
          if (s >= 0) break;
        }
        let [t, u, v] = best;
        let w = 1 - u - v;
        if (score < 0) {
          u = Math.max(u, 0); v = Math.max(v, 0); w = Math.max(w, 0);
          const s = u + v + w; u /= s; v /= s; w /= s;
        }
        P.set(0, 0, 0).addScaledVector(t.p[0], u).addScaledVector(t.p[1], v).addScaledVector(t.p[2], w);
        if (t.vn) N.set(0, 0, 0).addScaledVector(t.vn[0], u).addScaledVector(t.vn[1], v).addScaledVector(t.vn[2], w).normalize();
        else N.copy(ch.n);
        const isCore = !ch.brick;
        const col = isCore ? coreColour(P, N, ctx) : brickColour(P, N, ctx, ch, x, y);
        weather(col, P, N, ctx, isCore);
        // fine low-contrast grain
        const X = ch.x + px, Y = ch.y + py;
        mul(col, 1 + (hash(X, Y, 1) - 0.5) * 0.085 + (hash(X >> 1, Y >> 1, 2) - 0.5) * 0.06);
        const i = (Y * size + X) * 4;
        data[i] = col[0]; data[i + 1] = col[1]; data[i + 2] = col[2];
      }
  }
  g.putImageData(img, 0, 0);
  return canvas;
}

/* ---------- assembly ---------- */
const LAYOUT = [
  // the crown: one brick cocked up, one half beside it
  { at: [-0.135, -0.05], ry: 24, rz: 24, rx: -8, sink: 0.026, type: "whole", col: 0, frog: true, chips: [[1, 1, 1, .045, .024, .034]] },
  { at: [0.055, -0.10], ry: -52, rz: -14, lie: 0.5, sink: 0.022, type: "half", seed: 911, col: 2 },
  // front
  { at: [-0.235, 0.135], ry: 14, rx: 6, lie: 0.85, sink: 0.016, type: "whole", col: 4, mortar: 1, mortarEnd: -1, chips: [[1, 1, 1, .03, .02, .028]] },
  { at: [-0.015, 0.185], ry: -106, rz: 32, lie: 0.4, sink: 0.03, type: "half", seed: 523, col: 1 },
  { at: [-0.15, 0.345], ry: -28, sink: 0.004, type: "half", seed: 77, col: 3 },
  // right
  { at: [0.35, -0.045], ry: 24, lie: 0.55, bed: 0.3, sink: 0.018, type: "whole", col: 1, frog: true, chips: [[1, -1, 1, .036, .022, .03]] },
  { at: [0.355, 0.235], ry: -122, sink: 0.01, type: "half", seed: 319, col: 0 },
  // left, on the ground
  { at: [-0.425, 0.02], ry: 76, rz: 4, lie: 0.3, sink: 0.012, type: "whole", col: 5, mortar: -1, mortarEnd: 1, chips: [[-1, 1, 1, .034, .025, .03]] },
  // back
  { at: [-0.225, -0.145], ry: -12, rz: -30, rx: 10, lie: 0.3, sink: 0.022, type: "whole", col: 2, mortar: 1, mortarEnd: 1, chips: [[-1, 1, -1, .04, .022, .03]] },
  { at: [0.185, -0.255], ry: 118, rx: 14, lie: 0.65, sink: 0.018, type: "half", seed: 1201, col: 4 },
  // the mortared three
  { at: [0.19, 0.155], ry: -17, rz: 13, rx: -14, lie: 0.25, sink: 0.028, type: "lump", col: 0 },
];

export default function make() {
  const core = makeCore();
  const charts = [], bricks = [];
  const solid = []; // { p: [a,b,c], chart, q }

  LAYOUT.forEach((o, k) => {
    const faces = o.type === "whole" ? wholeBrick(o.chips ?? []) : o.type === "half" ? halfBrick(o.seed) : lumpOfThree();
    const { m, inv } = place(core, faces, o);
    const box = new THREE.Box3().setFromPoints(faces.flatMap((f) => f.poly));
    const brick = {
      inv, col: REDS[o.col], seed: k * 13.7, frog: o.frog, mortar: o.mortar, mortarEnd: o.mortarEnd, lump: o.type === "lump",
      centre: box.getCenter(V(0, 0, 0)), half: box.getSize(V(0, 0, 0)).multiplyScalar(0.5),
    };
    bricks.push(brick);
    const nm = new THREE.Matrix3().getNormalMatrix(m);
    const isBroken = (f) => {
      const off = Math.max(Math.abs(f.n.x), Math.abs(f.n.y), Math.abs(f.n.z)) < 0.92;
      return o.type === "half" ? f.n.x > 0.55 : o.type === "whole" ? off : !!f.broken;
    };
    // edges where a break meets a finished face
    const edges = (f) => f.tris ? [] : f.poly.map((p, i) => [p, f.poly[(i + 1) % f.poly.length]]);
    const sound = faces.filter((f) => !isBroken(f) && !f.tris).flatMap(edges);
    brick.skin = faces.filter(isBroken).flatMap(edges)
      .filter(([a, b]) => sound.some(([c, d]) => (c === a && d === b) || (c === b && d === a)))
      .map(([a, b]) => new THREE.Line3(a, b));
    for (const f of faces) {
      const ln = f.n.clone();
      const broken = isBroken(f);
      const world = new Map(f.poly.map((p) => [p, p.clone().applyMatrix4(m)]));
      let tris = f.tris ?? f.poly.slice(2).map((_, i) => [f.poly[0], f.poly[i + 1], f.poly[i + 2]]);
      tris = tris.map((t) => t.map((p) => world.get(p)));
      // drop what is wholly buried in the heap
      const seen = tris.filter((t) => {
        for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6 - i; j++) {
          const p = V(0, 0, 0).addScaledVector(t[0], i / 6).addScaledVector(t[1], j / 6).addScaledVector(t[2], 1 - (i + j) / 6);
          if (!inside(core.tris, p)) return true;
        }
        return false;
      });
      if (!seen.length) continue;
      const n = ln.clone().applyMatrix3(nm).normalize();
      const ch = chartFromFace({ poly: f.poly.map((p) => world.get(p)), n, tris: seen });
      Object.assign(ch, { brick, ln, n, broken, step: f.step, scale: n.y < -0.6 ? 0.55 : 1.12 });
      charts.push(ch);
    }
  });

  const cv = (t) => t.map((i) => core.verts[i]);
  for (const [a, b] of core.groups) {
    const ch = chartFromPair(cv(a), cv(b));
    ch.tris[0].vn = a.map((i) => core.vn[i]);
    ch.tris[1].vn = b.map((i) => core.vn[i]);
    ch.scale = 1;
    charts.push(ch);
  }
  {
    const tris = core.base.map(cv);
    charts.push({
      tris: tris.map((p) => ({ p, q: p.map((v) => [v.x, v.z]) })),
      n: V(0, -1, 0), scale: 0.22,
    });
  }

  const SIZE = 1024;
  pack(charts, SIZE, 3);
  const canvas = paint(charts, { core, bricks, painted: paintedBricks(core) }, SIZE);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const pos = [], uv = [], nor = [];
  const emit = (ch, t) => {
    for (let i = 0; i < 3; i++) {
      pos.push(t.p[i].x, Math.max(0, t.p[i].y), t.p[i].z);
      uv.push((ch.x + 3 + t.q[i][0] * ch.d) / SIZE, 1 - (ch.y + 3 + t.q[i][1] * ch.d) / SIZE);
    }
  };
  // core first, so its normals can be creased on their own
  const coreCharts = charts.filter((c) => !c.brick), brickCharts = charts.filter((c) => c.brick);
  for (const ch of coreCharts) ch.tris.forEach((t) => emit(ch, t));
  let geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const creased = toCreasedNormals(geo, rad(22));
  nor.push(...creased.attributes.normal.array);
  for (const ch of brickCharts) {
    for (const t of ch.tris) {
      emit(ch, t);
      for (let i = 0; i < 3; i++) nor.push(ch.n.x, ch.n.y, ch.n.z);
    }
  }
  // every brick facet, the lump's slanted break too, takes its own normal
  for (let i = coreCharts.reduce((s, c) => s + c.tris.length, 0) * 9; i < pos.length; i += 9) {
    const a = V(...pos.slice(i, i + 3)), b = V(...pos.slice(i + 3, i + 6)), c = V(...pos.slice(i + 6, i + 9));
    const n = new THREE.Triangle(a, b, c).getNormal(V(0, 0, 0));
    for (let j = 0; j < 3; j++) nor.splice(i + j * 3, 3, n.x, n.y, n.z);
  }
  geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.94, metalness: 0 }));
  mesh.name = "rubble";
  // centre the footprint on the origin
  geo.computeBoundingBox();
  const c = geo.boundingBox.getCenter(V(0, 0, 0));
  geo.translate(-c.x, 0, -c.z);
  const group = new THREE.Group();
  group.name = "brick rubble";
  group.add(mesh);
  return group;
}
