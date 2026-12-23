import * as THREE from "three";

// Ash heap: a dead fire's ash, raked out in the middle, with burnt sticks, charcoal and a squashed can.
// Metres, Y up, front +Z. One 1024 px texture.

const S = 1024;

// ---------- noise ----------
function hash(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, s = 0) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.57 + noise(x * 2.1, y * 2.1, s + 1) * 0.29 + noise(x * 4.3, y * 4.3, s + 2) * 0.14;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
function rng(seed) { let i = 0; return () => hash(i++, seed, 77); }

// ---------- 2D helpers ----------
const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
function inPoly(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t);
}
const polyDist = (p, poly) => poly.reduce((m, a, i) => Math.min(m, segDist(p, a, poly[(i + 1) % poly.length])), 1e9);

// Delaunay (Bowyer-Watson) with the given edges forced in by flipping.
function triangulate(pts, edges) {
  const P = pts.concat([[-10, -10], [10, -10], [0, 10]]);
  const n = pts.length;
  const ccw = (t) => (cross(P[t[0]], P[t[1]], P[t[2]]) > 0 ? t : [t[0], t[2], t[1]]);
  const inCircle = (t, p) => {
    const [a, b, c] = t.map((i) => [P[i][0] - p[0], P[i][1] - p[1]]);
    const l = (v) => v[0] * v[0] + v[1] * v[1];
    return l(a) * (b[0] * c[1] - c[0] * b[1]) - l(b) * (a[0] * c[1] - c[0] * a[1]) + l(c) * (a[0] * b[1] - b[0] * a[1]) > 0;
  };
  let tris = [ccw([n, n + 1, n + 2])];
  for (let i = 0; i < n; i++) {
    const bad = tris.filter((t) => inCircle(t, P[i]));
    const count = new Map();
    for (const t of bad) for (let k = 0; k < 3; k++) {
      const a = t[k], b = t[(k + 1) % 3], key = a < b ? a + "," + b : b + "," + a;
      count.set(key, count.has(key) ? null : [a, b]);
    }
    tris = tris.filter((t) => !bad.includes(t));
    for (const e of count.values()) if (e) tris.push(ccw([e[0], e[1], i]));
  }
  const crosses = (a, b, c, d) => cross(P[a], P[b], P[c]) * cross(P[a], P[b], P[d]) < 0 && cross(P[c], P[d], P[a]) * cross(P[c], P[d], P[b]) < 0;
  for (const [u, v] of edges) {
    for (let guard = 0; guard < 200; guard++) {
      if (tris.some((t) => t.includes(u) && t.includes(v))) break;
      let done = false;
      for (let i = 0; i < tris.length && !done; i++) for (let k = 0; k < 3 && !done; k++) {
        const a = tris[i][k], b = tris[i][(k + 1) % 3], c = tris[i][(k + 2) % 3];
        if (!crosses(u, v, a, b)) continue;
        const j = tris.findIndex((t, x) => x !== i && t.includes(a) && t.includes(b));
        if (j < 0) continue;
        const d = tris[j].find((q) => q !== a && q !== b);
        if (!crosses(c, d, a, b)) continue;
        tris[i] = ccw([c, d, a]); tris[j] = ccw([c, d, b]); done = true;
      }
      if (!done) break;
    }
  }
  return tris.filter((t) => t.every((i) => i < n));
}

export default function make() {
  // ---------- mound layout (x, z, y) ----------
  const V = []; // [x, z, y]
  const add = (x, z, y) => V.push([x, z, y]) - 1;
  const A = 0.36, B = 0.31;
  const polar = (deg, r) => { const t = (deg * Math.PI) / 180; return [Math.cos(t) * A * r, Math.sin(t) * B * r]; };

  // the foot: thin ash, a wandering line (angle 90 = front)
  const foot = [[0, 1.01], [17, 0.94], [33, 0.99], [52, 1.04], [69, 0.95], [87, 0.99], [106, 1.04], [125, 0.96], [142, 1.00], [159, 1.04], [178, 0.93], [196, 0.98], [213, 1.04], [232, 0.97], [251, 0.95], [269, 1.02], [286, 0.98], [303, 0.92], [322, 1.02], [342, 1.05]]
    .map(([d, r]) => add(...polar(d, r), 0));

  // soft rings: the feathered skirt, the shoulder, the slumped crest, the raked dip
  const skirt = [[8, 0.80, 0.017], [40, 0.79, 0.012], [70, 0.80, 0.015], [101, 0.81, 0.018], [132, 0.78, 0.019], [163, 0.80, 0.017], [195, 0.77, 0.022], [226, 0.79, 0.024], [258, 0.78, 0.022], [291, 0.77, 0.019], [323, 0.81, 0.015], [353, 0.78, 0.016]];
  const shoulder = [[14, 0.62, 0.055], [57, 0.63, 0.040], [99, 0.61, 0.050], [176, 0.63, 0.060], [214, 0.62, 0.072], [256, 0.61, 0.069], [297, 0.63, 0.058], [337, 0.62, 0.047]];
  const crest = [[5, 0.44, 0.086], [47, 0.45, 0.062], [83, 0.41, 0.078], [128, 0.39, 0.092], [174, 0.43, 0.096], [220, 0.44, 0.107], [266, 0.42, 0.103], [318, 0.45, 0.092]];
  for (const [d, r, y] of [...skirt, ...shoulder, ...crest]) add(...polar(d, r), y);
  add(-0.062, -0.022, 0.071); add(0.048, -0.052, 0.069); add(0.058, 0.040, 0.066); add(-0.038, 0.052, 0.072);
  add(-0.005, -0.004, 0.063);
  add(-0.150, 0.150, 0.030); // a vague hollow, where something once stood

  const footPoly = foot.map((i) => [V[i][0], V[i][1]]);
  const centre = (t) => [(V[t[0]][0] + V[t[1]][0] + V[t[2]][0]) / 3, (V[t[0]][1] + V[t[1]][1] + V[t[2]][1]) / 3];
  const tris = triangulate(V.map((v) => [v[0], v[1]]), foot.map((i, k) => [i, foot[(k + 1) % foot.length]]))
    .filter((t) => inPoly(centre(t), footPoly));
  const surfaceY = (x, z) => {
    for (const t of tris) {
      const [a, b, c] = t.map((i) => V[i]);
      const d = cross(a, b, c);
      const wa = cross([x, z], b, c) / d, wb = cross(a, [x, z], c) / d, wc = 1 - wa - wb;
      if (wa >= -1e-6 && wb >= -1e-6 && wc >= -1e-6) return wa * a[2] + wb * b[2] + wc * c[2];
    }
    return 0;
  };

  // ---------- atlas ----------
  const R = {
    mound: [0, 0, 768, 672],
    woodA: [4, 684, 504, 152], woodB: [4, 852, 504, 164],
    can: [520, 684, 500, 220],
    end: [784, 248, 224, 224], under: [784, 488, 224, 176],
  };
  const HX = 0.395, HZ = 0.342; // half extent mapped to the mound region
  const moundPx = (x, z) => [((x + HX) / (2 * HX)) * R.mound[2], ((z + HZ) / (2 * HZ)) * R.mound[3]];
  const toUV = (px, py) => [px / S, 1 - py / S];
  const rectUV = (r, u, v) => toUV(r[0] + u * r[2], r[1] + v * r[3]);

  // ---------- geometry builder ----------
  const vec = (a) => new THREE.Vector3(...a);
  function builder() {
    const pos = [], nor = [], uv = [];
    return {
      tri(p, n, t) { for (let i = 0; i < 3; i++) { pos.push(p[i].x, p[i].y, p[i].z); nor.push(n[i].x, n[i].y, n[i].z); uv.push(...t[i]); } },
      geo() {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
        g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
        return g;
      },
    };
  }

  // mound: smooth all over
  const heap = builder();
  const P3 = V.map((v) => new THREE.Vector3(v[0], v[2], v[1]));
  const acc = P3.map(() => new THREE.Vector3());
  const faces = tris.map((t) => [t[0], t[2], t[1]]); // face up
  for (const ids of faces) {
    const n = P3[ids[1]].clone().sub(P3[ids[0]]).cross(P3[ids[2]].clone().sub(P3[ids[0]]));
    for (const i of ids) acc[i].add(n);
  }
  for (const ids of faces) {
    heap.tri(ids.map((i) => P3[i]), ids.map((i) => acc[i].clone().normalize()), ids.map((i) => toUV(...moundPx(V[i][0], V[i][1]))));
  }
  // the underside
  const flat = foot.map((i) => new THREE.Vector2(V[i][0], V[i][1]));
  const down = new THREE.Vector3(0, -1, 0);
  for (let f of THREE.ShapeUtils.triangulateShape(flat, [])) {
    let ids = f.map((k) => foot[k]);
    if (cross(V[ids[0]], V[ids[1]], V[ids[2]]) < 0) ids = [ids[0], ids[2], ids[1]];
    heap.tri(ids.map((i) => P3[i]), [down, down, down], ids.map((i) => rectUV(R.under, 0.5 + V[i][0] / 0.75, 0.5 + V[i][1] / 0.66)));
  }

  // ---------- burnt sticks ----------
  // a ring of uneven corners around an axis; corner 0 is on top
  function ring(c, axis, r, sides, opt = {}) {
    const ax = axis.clone().normalize();
    const up = new THREE.Vector3(0, 1, 0).addScaledVector(ax, -ax.y).normalize();
    const side = ax.clone().cross(up).normalize();
    return Array.from({ length: sides }, (_, i) => {
      const a = (i / sides) * Math.PI * 2 + (opt.seed ? (hash(i, opt.seed, 3) - 0.5) * 0.55 : 0);
      let y = Math.cos(a);
      const x = Math.sin(a);
      const jit = opt.seed ? 1 + (hash(i, opt.seed, 5) - 0.5) * 0.36 : 1;
      if (opt.squash && y > 0) y *= 1 - opt.squash * y;
      const off = up.clone().multiplyScalar(y * r * jit * (opt.flat || 1)).addScaledVector(side, x * r * jit);
      const p = c.clone().add(off);
      if (opt.ragged) p.addScaledVector(ax, (hash(i, opt.seed, 7) - 0.5) * opt.ragged);
      return { p, n: off.clone().normalize() };
    });
  }
  function skin(b, a, c, u0, u1, region) {
    const sides = a.length;
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides, v0 = i / sides, v1 = (i + 1) / sides;
      const tA = rectUV(region, u0, v0), tD = rectUV(region, u0, v1), tC = rectUV(region, u1, v1), tE = rectUV(region, u1, v0);
      b.tri([a[i].p, a[j].p, c[j].p], [a[i].n, a[j].n, c[j].n], [tA, tD, tC]);
      b.tri([a[i].p, c[j].p, c[i].p], [a[i].n, c[j].n, c[i].n], [tA, tC, tE]);
    }
  }
  function flatTri(b, p, t) {
    const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();
    b.tri(p, [n, n, n], t);
  }

  const wood = builder();
  const entries = []; // where things go into the ash, for the soft shade painted there
  // ends given as [x, z, height above the ash]; tail = "point" or "buried", head = "point" or "broken"
  function stick(a, b, r, sides, tail, head, region, seed) {
    const p0 = new THREE.Vector3(a[0], surfaceY(a[0], a[1]) + a[2], a[1]);
    const p1 = new THREE.Vector3(b[0], surfaceY(b[0], b[1]) + b[2], b[1]);
    const axis = p1.clone().sub(p0).normalize();
    const r1 = r * (head === "point" ? 0.72 : 0.86);
    const u0 = tail === "point" ? 0.15 : 0, u1 = head === "point" ? 0.83 : 1;
    const lo = ring(p0, axis, r * (tail === "point" ? 0.8 : 1), sides, { seed, ragged: tail === "point" ? r * 0.9 : 0 });
    const hi = ring(p1, axis, r1, sides, { seed: seed + 1, ragged: r * 1.7 });
    skin(wood, lo, hi, u0, u1, region);
    const point = (rg, c, dir, ru, tu, flip, k) => {
      const tip = c.clone().addScaledVector(axis, dir * r * (0.9 + hash(k, 1, 11) * 1.4)).add(new THREE.Vector3((hash(k, 2, 11) - 0.5) * r * 1.2, (hash(k, 3, 11) - 0.5) * r * 0.8, (hash(k, 4, 11) - 0.5) * r * 1.2));
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        const ids = flip ? [rg[j].p, rg[i].p, tip] : [rg[i].p, rg[j].p, tip];
        const ti = rectUV(region, ru, i / sides), tj = rectUV(region, ru, (i + 1) / sides), tt = rectUV(region, tu, (i + 0.5) / sides);
        flatTri(wood, ids, flip ? [tj, ti, tt] : [ti, tj, tt]);
      }
    };
    if (tail === "point") point(lo, p0, -1, u0, 0, true, seed);
    if (head === "point") point(hi, p1, 1, u1, 1, false, seed + 5);
    else for (let i = 1; i < sides - 1; i++) {
      const uvs = hi.map((_, q) => { const t = (q / sides) * Math.PI * 2; return rectUV(R.end, 0.5 + Math.sin(t) * 0.47, 0.5 - Math.cos(t) * 0.47); });
      flatTri(wood, [hi[0].p, hi[i].p, hi[i + 1].p], [uvs[0], uvs[i], uvs[i + 1]]);
    }
    for (let i = 0; i <= 20; i++) {
      const p = p0.clone().lerp(p1, i / 20);
      const gap = p.y - surfaceY(p.x, p.z) - r;
      if (gap < 0.010) entries.push([p.x, p.z, r * 1.45, clamp(1 - gap / 0.02)]);
    }
  }
  // the log across the dip, burnt to a point at both ends
  stick([-0.112, -0.062, -0.006], [0.050, 0.024, 0.004], 0.028, 5, "point", "point", R.woodA, 3);
  // one leaning up
  stick([0.012, -0.040, -0.036], [-0.050, -0.168, 0.052], 0.023, 5, "buried", "point", R.woodA, 13);
  // two lying, half sunk
  stick([-0.070, 0.016, -0.026], [-0.248, 0.052, 0.026], 0.023, 5, "buried", "point", R.woodA, 23);
  stick([-0.006, 0.070, -0.024], [0.030, 0.208, 0.020], 0.019, 5, "buried", "point", R.woodA, 33);
  // the one with an unburnt outer end
  stick([0.078, -0.060, -0.028], [0.248, -0.140, 0.028], 0.025, 5, "buried", "broken", R.woodB, 43);

  // real charcoal crumbs
  for (const [x, z, r, k] of [[-0.030, 0.042, 0.019, 1], [0.042, 0.050, 0.015, 2], [0.024, -0.030, 0.017, 3], [-0.066, 0.008, 0.013, 4]]) {
    const y = surfaceY(x, z);
    const q = [0, 1, 2].map((i) => {
      const a = (i / 3) * Math.PI * 2 + hash(k, i, 19) * 1.2;
      return new THREE.Vector3(x + Math.cos(a) * r * (0.8 + hash(k, i, 20) * 0.6), y - 0.002, z + Math.sin(a) * r * (0.8 + hash(k, i, 21) * 0.6));
    });
    const top = new THREE.Vector3(x + (hash(k, 4, 22) - 0.5) * r * 0.6, y + r * 0.7, z + (hash(k, 5, 22) - 0.5) * r * 0.6);
    const t = [rectUV(R.woodA, 0.93, 0.3), rectUV(R.woodA, 0.99, 0.36), rectUV(R.woodA, 0.95, 0.46)];
    for (let i = 0; i < 3; i++) flatTri(wood, [q[(i + 1) % 3], q[i], top], t);
    flatTri(wood, [q[0], q[1], q[2]], t);
    entries.push([x, z, r * 1.5, 0.8]);
  }

  // the food can: open mouth toward the front, squashed, its far end sunk in the ash
  const tin = builder();
  let canAt;
  {
    const r = 0.040;
    // lying on the shoulder of the heap, its underside bedded in the ash, mouth to the front right
    const c0 = new THREE.Vector3(0.136, 0.0815, -0.024), c2 = new THREE.Vector3(0.224, 0.0705, 0.038);
    const axis = c2.clone().sub(c0).normalize();
    const c1 = c0.clone().lerp(c2, 0.5);
    const a = ring(c0, axis, r, 12, { flat: 0.90 }), m = ring(c1, axis, r * 0.96, 12, { flat: 0.90, squash: 0.30 }), e = ring(c2, axis, r, 12, { flat: 0.90 });
    skin(tin, a, m, 0, 0.5, R.can);
    skin(tin, m, e, 0.5, 1, R.can);
    // the closed bottom: one disc, plain burnt tin with a ring pressed into it
    const lid = a.map((_, i) => { const t = (i / 12) * Math.PI * 2; return rectUV(R.can, 0.5 + Math.sin(t) * 0.09, 0.42 - Math.cos(t) * 0.16); });
    for (let i = 1; i < 11; i++) flatTri(tin, [a[0].p, a[i].p, a[i + 1].p], [lid[0], lid[i], lid[i + 1]]);
    canAt = { a: [c0.x, c0.z], b: [c2.x, c2.z], r };
  }

  // ---------- paint ----------
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const img = g.createImageData(S, S);
  function fill(rect, fn) {
    const [x0, y0, w, h] = rect;
    for (let y = y0 - 4; y < y0 + h + 4; y++) for (let x = x0 - 4; x < x0 + w + 4; x++) {
      if (x < 0 || y < 0 || x >= S || y >= S) continue;
      const c = fn((x - x0) / w, (y - y0) / h, x, y);
      const k = (y * S + x) * 4;
      img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
    }
  }
  const grain = (x, y) => 1 + (hash(x, y, 41) - 0.5) * 0.11 + (noise(x / 2.4, y / 2.4, 40) - 0.5) * 0.07; // powder

  // a few flat bits of charcoal painted among the real ones
  const rnd = rng(8);
  const crumbs = [[-0.052, 0.030, 0.011], [-0.012, 0.058, 0.007], [0.012, 0.034, 0.009], [0.062, 0.012, 0.008], [0.046, -0.040, 0.010], [-0.020, -0.048, 0.007], [-0.058, -0.026, 0.008], [0.004, 0.004, 0.006], [0.070, 0.056, 0.006]]
    .map(([x, z, r]) => ({ x, z, r: r * 1.25, a: rnd() * Math.PI, e: 0.5 + rnd() * 0.35, tone: rnd() }));
  // rain pits, on the +x, back side
  const pits = [];
  for (let i = 0; i < 300; i++) {
    const a = -0.45 + (rnd() - 0.5) * 2.0, r = 0.5 + rnd() * 0.45;
    pits.push({ x: Math.cos(a) * A * r, z: Math.sin(a) * B * r, r: 0.0022 + rnd() * rnd() * 0.0035 });
  }
  const bin = (list, reach) => {
    const m = new Map();
    for (const c of list) {
      const k = Math.floor(c.x / reach) + "," + Math.floor(c.z / reach);
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(c);
    }
    return (x, z) => {
      const out = [], i = Math.floor(x / reach), j = Math.floor(z / reach);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) out.push(...(m.get(i + a + "," + (j + b)) || []));
      return out;
    };
  };
  const nearCrumbs = bin(crumbs, 0.026), nearPits = bin(pits, 0.016);
  // rake drags: from the dip out over the low front-right lip
  const drags = [
    [[0.030, 0.050], [0.150, 0.150], 0.008], [[0.072, 0.044], [0.182, 0.118], 0.006],
    [[0.004, 0.078], [0.098, 0.182], 0.0065], [[0.095, 0.060], [0.158, 0.092], 0.004],
  ];

  const ASH = [143, 136, 125];
  fill(R.mound, (u, v, px, py) => {
    const x = u * 2 * HX - HX, z = v * 2 * HZ - HZ, p = [x, z];
    const n1 = fbm(x * 16, z * 16, 1), n2 = fbm(x * 55, z * 55, 5), n3 = fbm(x * 130, z * 130, 9);
    let c = mul(ASH, 1 + (n1 - 0.5) * 0.17 + (n2 - 0.5) * 0.07);
    // warmer and cooler drifts of ash
    c = mix(c, [149, 135, 117], smooth(0.52, 0.75, fbm(x * 11, z * 11, 13)) * 0.45);
    // pale white ash lying round the burnt middle
    const mid = Math.hypot((x + 0.005) / 0.19, (z + 0.005) / 0.16) + (n2 - 0.5) * 0.7;
    c = mix(c, [174, 169, 159], smooth(0.35, 0.8, mid) * (1 - smooth(0.95, 1.45, mid)) * 0.55);
    // the dead heart of the fire
    c = mix(c, [84, 77, 70], (1 - smooth(0.15, 0.95, mid + (n3 - 0.5) * 0.5)) * 0.72);

    // drags of the rake
    for (const [a, b, w] of drags) {
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      const t = ((x - a[0]) * dx + (z - a[1]) * dz) / (L * L);
      if (t < 0 || t > 1) continue;
      const s = ((x - a[0]) * -dz + (z - a[1]) * dx) / L + (n2 - 0.5) * 0.006;
      const k = Math.sin(Math.PI * t) ** 0.6, q = s / (w * (0.5 + 0.5 * k));
      if (Math.abs(q) < 2.2) c = mul(c, 1 + k * (-0.17 * Math.exp(-q * q * 2.2) + 0.09 * Math.exp(-((q - 1.15) ** 2) * 3)));
    }

    // rain-pitted crust on one side
    const side = Math.atan2(z / B, x / A) + 0.45;
    const sideW = 1 - smooth(0.65, 1.35, Math.abs(side) + (n1 - 0.5) * 1.1);
    const rad = Math.hypot(x / A, z / B);
    const crust = sideW * smooth(0.34, 0.6, rad + (n2 - 0.5) * 0.35);
    if (crust > 0) {
      c = mix(c, [136, 122, 103], crust * 0.55);
      const cell = fbm(x * 42 + n3, z * 42, 21);
      const plate = smooth(0.50, 0.57, cell);
      c = mul(c, 1 + crust * (plate - 0.45) * 0.20);
      c = mul(c, 1 - crust * Math.exp(-(((cell - 0.485) / 0.022) ** 2)) * 0.14); // where the skin has broken
      for (const q of nearPits(x, z)) {
        const d = Math.hypot(x - q.x, z - q.z) / q.r;
        if (d < 1.7) {
          const lip = (z - q.z) / q.r; // lit on the far lip, shaded on the near wall
          c = mul(c, 1 - crust * (1 - smooth(0.5, 1.1, d)) * (0.17 - lip * 0.08));
          c = mul(c, 1 + crust * Math.exp(-((d - 1.25) ** 2) * 9) * 0.09);
        }
      }
    }

    // wet, darker foot, with a ragged soft upper edge
    const fd = polyDist(p, footPoly);
    const reach = 0.030 + (fbm(x * 19, z * 19, 31) - 0.35) * 0.055 + (n3 - 0.5) * 0.022;
    const wet = 1 - smooth(reach - 0.012, reach + 0.014, fd);
    c = mix(c, [104, 94, 82], wet * 0.62);
    c = mix(c, [83, 74, 65], (1 - smooth(0.004, 0.020, fd + (n3 - 0.5) * 0.012)) * 0.35);
    c = mix(c, [141, 130, 115], (1 - smooth(reach, reach + 0.035, fd)) * (1 - wet) * 0.35);

    // the hollow holds a little shade
    c = mul(c, 1 - 0.07 * (1 - smooth(0.02, 0.075, Math.hypot(x + 0.150, z - 0.150) + (n2 - 0.5) * 0.03)));

    // charcoal crumbs
    for (const q of nearCrumbs(x, z)) {
      const ca = Math.cos(q.a), sa = Math.sin(q.a);
      const dx = x - q.x, dz = z - q.z;
      const lx = Math.abs(dx * ca + dz * sa), lz = Math.abs(-dx * sa + dz * ca) / q.e; // blunt, cornered bits
      const d = (Math.max(lx, lz) * 0.55 + (lx + lz) * 0.42) / q.r + (noise(x * 300, z * 300, 17) - 0.5) * 0.5;
      const sh = Math.hypot(dx - q.r * 0.35, dz - q.r * 0.45) / q.r;
      if (sh < 1.8) c = mix(c, [52, 46, 41], (1 - smooth(0.6, 1.8, sh)) * 0.5);
      if (d < 1.15) {
        const lit = clamp(0.5 - (dz + dx) / (q.r * 2));
        c = mix(c, mix([24, 22, 21], [68, 63, 58], lit * 0.7 + q.tone * 0.2), 1 - smooth(0.82, 1.15, d));
      }
    }

    // soft shade where sticks and can go in
    let sh = 0;
    for (const [ex, ez, r, k] of entries) sh = Math.max(sh, (1 - smooth(0.25, 1.15, Math.hypot(x - ex, z - ez) / r + (n3 - 0.5) * 0.4)) * k);
    c = mix(c, [72, 64, 57], sh * 0.62);
    // the can's shadow, and the dark inside its mouth
    const under = 1 - smooth(canAt.r * 0.45, canAt.r * 1.3, segDist(p, canAt.a, canAt.b) + (n3 - 0.5) * 0.016);
    c = mix(c, [48, 42, 37], under * 0.72);
    const inside = 1 - smooth(canAt.r * 0.72, canAt.r * 1.05, segDist(p, canAt.a, canAt.b) + (n3 - 0.5) * 0.008);
    c = mix(c, [27, 23, 21], inside * 0.9);

    return mul(c, grain(px, py));
  });

  // charred wood: small rounded blocks, grey-white ash on top, brown at one end
  function cells(x, y) {
    const ix = Math.floor(x), iy = Math.floor(y);
    let d1 = 9, d2 = 9, id = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const cx = ix + a + hash(ix + a, iy + b, 61), cy = iy + b + hash(ix + a, iy + b, 62);
      const d = Math.hypot(x - cx, y - cy);
      if (d < d1) { d2 = d1; d1 = d; id = hash(ix + a, iy + b, 63); } else if (d < d2) d2 = d;
    }
    return [d2 - d1, id];
  }
  const charred = (brown) => (u, v, px, py) => {
    const n = fbm(u * 9, v * 6, brown ? 71 : 72), n2 = fbm(u * 30, v * 20, 73);
    const [edge, id] = cells(u * 17 + (n2 - 0.5) * 0.8, v * 9 + (n - 0.5) * 0.8);
    let c = mul([40, 36, 34], 0.86 + id * 0.36);
    c = mul(c, 1 - smooth(0.48, 0.68, fbm(u * 5, v * 4, 77)) * 0.3);
    c = mix(c, [19, 17, 16], 1 - smooth(0.04, 0.2, edge));
    c = mul(c, 1 + smooth(0.14, 0.28, edge) * (1 - smooth(0.3, 0.5, edge)) * 0.2);
    // ash settled on top (v = 0 and 1) and on the burnt-off end
    const top = Math.min(v, 1 - v);
    const ash = Math.max(1 - smooth(-0.06, 0.2, top + (n - 0.5) * 0.3 + (n2 - 0.5) * 0.22), 0);
    c = mix(c, [118, 111, 102], ash * (0.5 + 0.2 * smooth(0.05, 0.25, edge)));
    if (brown) {
      const b = smooth(0.79, 0.90, u + (n - 0.5) * 0.34 + (n2 - 0.5) * 0.12);
      const fibre = fbm(u * 6, v * 42, 75);
      c = mix(c, mul([101, 79, 60], 0.74 + fibre * 0.5), b);
      c = mix(c, [44, 34, 27], Math.exp(-(((u + (n - 0.5) * 0.34 + (n2 - 0.5) * 0.12 - 0.81) / 0.05) ** 2)) * 0.6);
    }
    // burnt-through ends, black
    const end = brown ? 0 : Math.max(smooth(0.74, 0.92, u + (n - 0.5) * 0.2), 1 - smooth(0.08, 0.24, u + (n - 0.5) * 0.2));
    c = mix(c, mul([22, 19, 18], 0.85 + id * 0.4), end * 0.82);
    // foot of the stick dusted with ash
    c = mix(c, [126, 118, 107], (1 - smooth(0.02, 0.30, u + (n - 0.5) * 0.3)) * (brown ? 0.35 : 0));
    return mul(c, grain(px, py));
  };
  fill(R.woodA, charred(false));
  fill(R.woodB, charred(true));

  // broken end: dull brown heart, black char round it, rings and a few splits
  fill(R.end, (u, v, px, py) => {
    const x = u - 0.5, y = v - 0.5, n = fbm(u * 8, v * 8, 81);
    const d = Math.hypot(x, y) * 2 + (n - 0.5) * 0.45;
    let c = mix([98, 76, 58], [34, 30, 28], smooth(0.34, 0.66, d));
    c = mul(c, 1 + Math.sin(d * 24 + n * 5) * 0.08);
    const a = Math.atan2(y, x);
    for (const s of [-2.3, 0.4, 2.1]) c = mix(c, [26, 22, 20], Math.exp(-(((a - s + (n - 0.5) * 0.3) / 0.07) ** 2)) * smooth(0.12, 0.5, d) * 0.7);
    c = mix(c, [152, 145, 135], smooth(0.78, 0.98, d) * smooth(0.45, 0.65, fbm(u * 6, v * 6, 83)) * 0.8);
    return mul(c, grain(px, py));
  });

  // blackened tin: two pressed beads, rust from the rims, ash dust on top
  fill(R.can, (u, v, px, py) => {
    const n = fbm(u * 7, v * 9, 91), n2 = fbm(u * 26, v * 30, 93);
    let c = mul([50, 45, 42], 0.9 + n * 0.22);
    c = mix(c, [88, 83, 79], smooth(0.55, 0.8, fbm(u * 4, v * 5, 95)) * 0.55); // burnt-grey bloom
    // rust: one ragged band from each rim, and along the crease
    const rim = Math.min(u, 1 - u);
    const rust = 1 - smooth(0.06, 0.2, rim + (n - 0.5) * 0.26 + (n2 - 0.5) * 0.12);
    const fold = (1 - smooth(0.03, 0.11, Math.abs(u - 0.5) + (n2 - 0.5) * 0.12)) * (1 - smooth(0.2, 0.42, Math.min(v, 1 - v)));
    c = mix(c, mul([98, 70, 52], 0.85 + n2 * 0.3), Math.max(rust, fold * 0.8) * 0.85);
    // beads
    for (const b of [0.12, 0.22, 0.32, 0.68, 0.78, 0.87]) {
      const s = (u - b) / 0.017;
      c = mul(c, 1 + Math.exp(-((s - 0.8) ** 2) * 1.6) * 0.36 - Math.exp(-((s + 0.8) ** 2) * 1.6) * 0.32);
    }
    // rolled rim at the mouth
    c = mix(c, [158, 148, 134], smooth(0.935, 0.955, u) * 0.85); // the rim, rubbed pale
    c = mul(c, 1 - Math.exp(-(((u - 0.928) / 0.014) ** 2)) * 0.3);
    // side seam
    c = mul(c, 1 + Math.exp(-(((v - 0.63) / 0.012) ** 2)) * 0.28 - Math.exp(-(((v - 0.66) / 0.012) ** 2)) * 0.25);
    // ash: dust on top, and banked at the foot
    const dust = (1 - smooth(0.06, 0.24, Math.min(v, 1 - v) + (n - 0.5) * 0.3)) * smooth(0.42, 0.62, n2);
    c = mix(c, [143, 136, 125], dust * 0.7);
    c = mix(c, [134, 126, 114], (1 - smooth(0.14, 0.38, u + (n - 0.5) * 0.3 + (n2 - 0.5) * 0.15)) * 0.8);
    return mul(c, grain(px, py));
  });

  fill(R.under, (u, v, px, py) => mul([108, 99, 88], (0.9 + fbm(u * 6, v * 5, 101) * 0.2) * grain(px, py)));

  g.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const matte = new THREE.MeshStandardMaterial({ name: "ash", map, roughness: 0.96, metalness: 0 });
  const metal = new THREE.MeshStandardMaterial({ name: "tin", map, roughness: 0.62, metalness: 0.3, side: THREE.DoubleSide });

  const group = new THREE.Group();
  group.name = "ash_heap";
  const meshes = [["ash", heap, matte], ["sticks", wood, matte], ["can", tin, metal]];
  for (const [name, b, m] of meshes) {
    const mesh = new THREE.Mesh(b.geo(), m);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
