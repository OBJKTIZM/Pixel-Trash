// A lump of dried mud shaken off a digger's track. All sizes in millimetres until the end.
import * as THREE from "three";

const SIZE = 512;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- shape ----------
// cross-section of the lump, from the front foot over the top to the back foot
const ZF = [0.88, 1.0, 0.88, 0.63, 0.27, -0.13, -0.52, -0.83, -1.0, -0.87];
const YF = [0.0, 0.27, 0.57, 0.8, 0.96, 1.0, 0.87, 0.63, 0.3, 0.0];
// stations along the lump: x, front half-width, back half-width, height, middle
const ST = [
  [-89, 45, 40, 41, 4], [-73, 60, 50, 54, 3], [-46, 74, 65, 69, 1], [-17, 68, 73, 70, -3],
  [15, 66, 67, 58, -2], [46, 74, 63, 63, 2], [77, 57, 55, 52, 1],
];
const RING = 10;

function buildShape() {
  const pts = [];
  const tris = [];
  const add = (x, y, z) => (pts.push(V(x, y, z)), pts.length - 1);
  const tri = (a, b, c, tag) => tris.push({ v: [a, b, c], tag });

  const rings = ST.map(([x, af, ab, h, cz], s) =>
    Array.from({ length: RING }, (_, k) => {
      const foot = k === 0 || k === RING - 1;
      const j = (n) => hash(s * 7 + 3, k * 13 + 1, n) - 0.5;
      const knob = 1 + j(1) * (foot ? 0.16 : 0.15);
      const z = cz + ZF[k] * (ZF[k] > 0 ? af : ab) * knob;
      const y = foot ? 0 : YF[k] * h * (1 + j(2) * 0.13);
      return add(x + j(3) * 11, y, z);
    }));
  // two knobs and a dent, so the outline is not an egg
  const push = (s, k, x, y, z) => pts[rings[s][k]].add(V(x, y, z));
  push(2, 2, -3, 3, 8);
  push(5, 6, 3, 7, -7);
  push(3, 1, 0, 0, 6);
  push(4, 4, 0, -5, -3);
  push(1, 7, -4, 3, -4);
  push(0, 0, 3, 0, -7);
  push(1, 1, 5, 2, -4);
  push(3, 2, 2, -3, -6);
  push(4, 1, -2, 3, 7);
  push(5, 1, 0, -2, -7);
  push(2, 8, 2, 0, -5);
  push(4, 8, 0, 2, 6);
  push(3, 5, 0, -5, 0);
  // the broken end: a ragged rim
  const rimX = [95, 93, 78, 90, 68, 81, 64, 87, 78, 93];
  rings[6].forEach((i, k) => (pts[i].x = rimX[k]));

  for (let s = 0; s < ST.length - 1; s++)
    for (let k = 0; k < RING - 1; k++) {
      const a = rings[s][k], b = rings[s + 1][k], c = rings[s + 1][k + 1], d = rings[s][k + 1];
      if ((s + k) % 2) { tri(a, b, c, "round"); tri(a, c, d, "round"); }
      else { tri(a, b, d, "round"); tri(b, c, d, "round"); }
    }
  const pole = add(-99, 19, 8);
  for (let k = 0; k < RING; k++) tri(pole, rings[0][k], rings[0][(k + 1) % RING], "round");

  const R = rings[6];
  const G = add(98, 0, 4);
  const I1 = add(71, 31, 23), I2 = add(98, 19, -6), I3 = add(69, 38, -22);
  for (const t of [[R[0], R[1], I1], [R[1], R[2], I1], [R[2], R[3], I1], [R[3], R[4], I1], [R[4], I3, I1], [R[4], R[5], I3],
    [R[5], R[6], I3], [R[6], R[7], I3], [R[7], R[8], I3], [R[8], R[9], I2], [R[8], I2, I3], [R[9], G, I2], [G, R[0], I2],
    [R[0], I1, I2], [I1, I3, I2]]) tri(...t, "broken");

  const loop = [...rings.map((r) => r[0]), G, ...rings.map((r) => r[RING - 1]).reverse()];
  const flat = loop.map((i) => new THREE.Vector2(pts[i].x, pts[i].z));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(flat, [])) tri(loop[a], loop[b], loop[c], "bottom");

  orient(pts, tris);
  const rim = R.map((i) => pts[i]);
  return { pts, tris, rim };
}

// make every triangle wind the same way, then face outwards
function orient(pts, tris) {
  const edges = new Map();
  tris.forEach((t, n) => {
    for (let k = 0; k < 3; k++) {
      const a = t.v[k], b = t.v[(k + 1) % 3];
      const key = a < b ? a + "_" + b : b + "_" + a;
      if (!edges.has(key)) edges.set(key, []);
      edges.get(key).push(n);
    }
  });
  const has = (t, a, b) => t.v.some((x, k) => x === a && t.v[(k + 1) % 3] === b);
  const seen = new Set([0]);
  const stack = [0];
  while (stack.length) {
    const t = tris[stack.pop()];
    for (let k = 0; k < 3; k++) {
      const a = t.v[k], b = t.v[(k + 1) % 3];
      for (const m of edges.get(a < b ? a + "_" + b : b + "_" + a)) {
        if (seen.has(m)) continue;
        if (has(tris[m], a, b)) tris[m].v.reverse();
        seen.add(m);
        stack.push(m);
      }
    }
  }
  let vol = 0;
  for (const t of tris) vol += pts[t.v[0]].dot(pts[t.v[1]].clone().cross(pts[t.v[2]]));
  if (vol < 0) tris.forEach((t) => t.v.reverse());
}

// small crumbs that rolled off, lying against the foot
function buildCrumbs(pts, tris) {
  const out = [];
  const ray = new THREE.Ray(), hit = V(0, 0, 0);
  const cast = (from, dir) => {
    ray.set(from, dir);
    let near = null;
    for (const t of tris) {
      const [a, b, c] = t.v.map((i) => pts[i]);
      if (ray.intersectTriangle(a, b, c, false, hit) && (!near || from.distanceTo(hit) < from.distanceTo(near))) near = hit.clone();
    }
    return near;
  };
  const five = [[0, 1, 2], [0, 1, 4], [0, 2, 3], [0, 3, 4], [1, 2, 4], [2, 3, 4]];
  // from: where to look from; dir: towards the lump; size, turn
  const list = [
    [V(-58, 0, 200), V(0, 0, -1), 16, 5.6, five],
    [V(34, 0, 200), V(0, 0, -1), 12, 0.2, five],
    [V(200, 0, 38), V(-1, 0, 0), 13, 1.2, five],
  ];
  list.forEach(([from, dir, r, turn, faces], id) => {
    const local = [[0.75, 0, 0.1], [-0.35, 0, 0.6], [-0.5, 0, -0.45], [0.7, 0.75, -0.5], [-0.65, 0.95, 0.35]];
    const turned = local.map(([x, y, z]) => V(x * r * 1.15, y * r * 0.75, z * r * 1.15).applyAxisAngle(V(0, 1, 0), turn));
    // slide it in from outside until a corner touches the lump
    const P = turned.map((p) => p.add(V(from.x, 0, from.z)));
    let slide = 1e9;
    for (const p of P) {
      const o = V(p.x, Math.max(p.y, 1), p.z), near = cast(o, dir);
      if (near) slide = Math.min(slide, o.distanceTo(near));
    }
    for (const p of P) p.addScaledVector(dir, slide - 0.3);
    const mean = P.reduce((m, p) => m.add(p), V(0, 0, 0)).divideScalar(P.length);
    const made = faces.map((f) => {
      let [a, b, d] = f;
      const n = P[b].clone().sub(P[a]).cross(P[d].clone().sub(P[a])).normalize();
      if (n.dot(P[a].clone().add(P[b]).add(P[d]).divideScalar(3).sub(mean)) < 0) { [b, d] = [d, b]; n.negate(); }
      return { v: [a, b, d], n, base: f.every((i) => P[i].y === 0) };
    });
    const soft = P.map(() => V(0, 0, 0));
    for (const t of made) for (const i of t.v) soft[i].addScaledVector(t.n, t.base ? 0.5 : 1);
    for (const t of made)
      out.push({ tag: "crumb", id, n: t.n, c: t.v.map((i) => ({ p: P[i], n: t.base ? t.n : soft[i].clone().normalize() })) });
  });
  return out;
}

// one thin bent straw, half of it still inside the lump
function buildStraw() {
  const out = [];
  const P = [V(52, 33, 4), V(97, 42, 13), V(115, 34, 33)];
  const axis = P[2].clone().sub(P[0]).normalize();
  const u = V(0, 1, 0).cross(axis).normalize();
  const w = axis.clone().cross(u);
  let len = 0;
  const rings = P.map((p, i) => {
    if (i) len += p.distanceTo(P[i - 1]);
    const s = len;
    return [0, 1, 2].map((k) => {
      const a = (k / 3) * Math.PI * 2 + 0.5;
      const n = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
      return { p: p.clone().addScaledVector(n, 1.9 - 0.25 * i), n, s, k };
    });
  });
  for (let i = 0; i < 2; i++)
    for (let k = 0; k < 3; k++) {
      const a = rings[i][k], b = { ...rings[i][(k + 1) % 3], k: k + 1 }, c = { ...rings[i + 1][(k + 1) % 3], k: k + 1 }, d = rings[i + 1][k];
      out.push({ c: [a, b, c], tag: "straw", id: 0 }, { c: [a, c, d], tag: "straw", id: 0 });
    }
  const end = P[2].clone().sub(P[1]).normalize();
  out.push({ c: rings[2].map((v) => ({ ...v, n: end })), tag: "straw", id: 0 });
  return out;
}

// ---------- noise ----------
function hash(x, y, z) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(x - xi), v = s(y - yi), w = s(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const h = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return L(L(L(h(0, 0, 0), h(1, 0, 0), u), L(h(0, 1, 0), h(1, 1, 0), u), v),
    L(L(h(0, 0, 1), h(1, 0, 1), u), L(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const clamp = (x) => Math.max(0, Math.min(1, x));
const step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// nearest crumb: returns its offset from p in radii, or null
function crumb(p, cell, chance, seed) {
  const cx = Math.floor(p.x / cell), cy = Math.floor(p.y / cell), cz = Math.floor(p.z / cell);
  let best = null, bd = 1;
  const wob = 0.7 + 0.6 * noise(p.x / 3.1, p.y / 3.1, p.z / 3.1);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const a = cx + i + seed, b = cy + j, c = cz + k;
    if (hash(a, b, c) > chance) continue;
    const x = (cx + i + hash(b, c, a)) * cell, y = (cy + j + hash(c, a, b)) * cell, z = (cz + k + hash(a, c, b)) * cell;
    const r = cell * (0.28 + 0.36 * hash(c, b, a)) * wob;
    const dx = (p.x - x) / r, dy = (p.y - y) / r, dz = (p.z - z) / r;
    const d = Math.hypot(dx, dy, dz);
    if (d < bd) { bd = d; best = { d, dx, dy, dz }; }
  }
  return best;
}

function warp(p, a) {
  const f = (s) => (noise(p.x / 6 + s, p.y / 6, p.z / 6) - 0.5) * 2 * a;
  return V(p.x + f(1), p.y + f(19), p.z + f(37));
}

// distance to the nearest crack of the drying net (a 3D net, so it runs down the sides too)
function crackEdge(p) {
  const q = warp(p, 1.6);
  const cell = 24;
  const cx = Math.floor(q.x / cell), cy = Math.floor(q.y / cell), cz = Math.floor(q.z / cell);
  const sites = [];
  let first = null, fd = 1e18;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const a = cx + i, b = cy + j, c = cz + k;
    const s = [(a + 0.1 + 0.8 * hash(a, b, c)) * cell, (b + 0.1 + 0.8 * hash(b, c, a)) * cell, (c + 0.1 + 0.8 * hash(c, a, b)) * cell];
    sites.push(s);
    const d = (s[0] - q.x) ** 2 + (s[1] - q.y) ** 2 + (s[2] - q.z) ** 2;
    if (d < fd) { fd = d; first = s; }
  }
  let d = 1e9;
  for (const s of sites) {
    if (s === first) continue;
    const ex = s[0] - first[0], ey = s[1] - first[1], ez = s[2] - first[2];
    d = Math.min(d, (((s[0] + first[0]) / 2 - q.x) * ex + ((s[1] + first[1]) / 2 - q.y) * ey + ((s[2] + first[2]) / 2 - q.z) * ez) / Math.hypot(ex, ey, ez));
  }
  return d;
}

function segDist(p, a, b) {
  const ab = b.clone().sub(a);
  const t = clamp(p.clone().sub(a).dot(ab) / ab.lengthSq());
  return p.distanceTo(a.clone().addScaledVector(ab, t));
}

// the patch of tread on top: how deep (0..1) it is pressed at a point seen from above
function tread(x, z) {
  const ca = Math.cos(0.36), sa = Math.sin(0.36);
  const dx = x + 20, dz = z - 16;
  const a = dx * ca - dz * sa;   // across the bars
  const b = dx * sa + dz * ca;   // along them
  const wob = (noise(x / 9, 1.5, z / 9) - 0.5) * 3.5;
  let m = 0;
  for (const [c, lo, hi] of [[-27, -25, 27], [0, -30, 33], [27, -26, 26]]) {
    const side = 1 - step(5.0, 9.8, Math.abs(a - c) + wob);
    const ends = step(lo - 3, lo + 4, b + wob) * (1 - step(hi - 5, hi + 3, b + wob));
    m = Math.max(m, side * ends);
  }
  // crumbled away towards the front
  const gone = step(14, 34, a * 0.75 + b * 0.65 + (noise(x / 8, 7.5, z / 8) - 0.5) * 34);
  return { m: m * (1 - gone), gone, a, b };
}

// ---------- paint: colour and height of one point of the surface ----------
const BASE = [104, 84, 64], SKIN = [148, 137, 119], PRESS = [98, 82, 63], DAMP = [101, 78, 56], GRIT = [152, 137, 112];

function paint(p, tag, nrm, rim, extra) {
  let col, h = 0;
  const slow = noise(p.x / 38, p.y / 38, p.z / 38) - 0.5;
  const mid = noise(p.x / 13, p.y / 13, p.z / 13) - 0.5;
  const grain = noise(p.x / 1.7, p.y / 1.7, p.z / 1.7) - 0.5;
  h += grain * 0.45 + mid * 1.2;
  const lumps = (cell, chance, seed, amp, light, dark, rise) => {
    const c = crumb(warp(p, cell * 0.16), cell, chance, seed);
    if (!c) return;
    const k = (1 - step(0.68, 1, c.d)) * amp;
    col = col.map((v) => v * (1 + k * clamp(c.dy + 0.25) * light - k * clamp(-c.dy) * dark));
    h += k * (1 - c.d * c.d) * rise;
  };

  if (tag === "straw") {
    col = [170, 153, 108];
    const streak = noise(extra.k * 7.3, extra.s / 14, 5) - 0.5;
    col = col.map((v) => v * (1 + streak * 0.4));
    col = mix(col, DAMP, 1 - step(30, 42, extra.s));   // muddy where it leaves the break
    col = col.map((v) => v * (1 - 0.3 * (1 - step(1.2, 2.8, Math.abs(extra.s - 52)))));
    return { col, h: 0 };
  }

  if (tag === "broken") {
    col = DAMP.map((v) => v * (1 + slow * 0.22 + mid * 0.14));
    lumps(19, 0.7, 41, 0.9, 0.38, 0.34, 4.6);
    lumps(8.5, 0.6, 57, 0.75, 0.34, 0.3, 2.2);
    lumps(4.2, 0.45, 71, 0.6, 0.3, 0.26, 1.0);
    // small pale grit
    const c = crumb(p, 7, 0.3, 91);
    if (c) {
      const k = 1 - step(0.28, 0.55, c.d);
      col = mix(col, GRIT, k * 0.65);
      h += k * 0.7;
    }
    let d = 1e9;
    for (let i = 0; i < rim.length - 1; i++) d = Math.min(d, segDist(p, rim[i], rim[i + 1]));
    const w = 6 * noise(p.x / 9, p.y / 9, p.z / 9) * step(16, 45, p.y);
    col = mix(col, SKIN, (1 - step(w * 0.4, w + 1, d)) * 0.55);   // the dried skin seen edge on
    return { col: col.map((v) => v * (1 + grain * 0.24)), h };
  }

  // mid brown body, pale dried skin over the top, thinning down the sides
  col = BASE.map((v) => v * (1 + slow * 0.2 + mid * 0.09));
  const ragged = (noise(p.x / 17, p.y / 17, p.z / 17) - 0.5) * 34 + (noise(p.x / 5, p.y / 5, p.z / 5) - 0.5) * 12;
  const skin = tag === "bottom" ? 0 : step(24, 56, p.y + ragged + (nrm.y - 0.5) * 18);

  // crumbly in patches below the skin, the rest plain
  if (tag !== "bottom" && skin < 0.95) {
    const busy = step(0.42, 0.6, noise(p.x / 34 + 2, p.y / 34 + 5, p.z / 34));
    const amp = Math.max(busy, (1 - step(8, 26, p.y)) * 0.8) * (1 - skin);
    if (amp > 0.02) {
      lumps(11, 0.55, 3, amp, 0.24, 0.26, 2.4);
      lumps(5, 0.4, 13, amp * 0.8, 0.2, 0.22, 1.1);
    }
  }
  if (tag === "crumb") {
    lumps(7, 0.7, 29, 0.7, 0.24, 0.26, 1.4);
    col = mix(col, SKIN, step(3, 10, p.y + mid * 8) * 0.7);
    col = col.map((v) => v * (0.82 + 0.18 * step(0, 7, p.y)));
  }

  col = mix(col, SKIN.map((v) => v * (1 + slow * 0.13 + mid * 0.06)), skin);

  // the pressed tread: pale skin broken through to browner mud
  if (tag === "round" && p.y > 30) {
    const here = tread(p.x, p.z);
    const up = step(0.35, 0.65, nrm.y);
    const m = here.m * up;
    if (m > 0) {
      col = mix(col, PRESS, step(0.1, 0.7, m));
      const back = tread(p.x, p.z - 3.5).m, front = tread(p.x, p.z + 3.5).m;
      const left = tread(p.x - 3.5, p.z).m, right = tread(p.x + 3.5, p.z).m;
      // shade under one wall, light on the other
      const wall = (left - right) * 0.9 + (back - front) * 0.6;
      col = col.map((v) => v * (1 + wall * 0.3));
      h -= 5.5 * m;
    }
    // where it has crumbled away the mud lies in small clods
    const n = here.gone * up * (1 - step(30, 44, Math.hypot(here.a - 20, here.b - 14)));
    if (n > 0) lumps(8, 0.8, 67, n, 0.34, 0.36, 3.2);
  }

  // net of fine drying cracks, thinning to nothing down the sides
  const strength = step(0.3, 0.9, skin) * (0.4 + 0.6 * step(0.32, 0.55, noise(p.x / 40 + 9, p.y / 40, p.z / 40 + 3)));
  if (strength > 0.02 && tag !== "bottom") {
    const d = crackEdge(p);
    const w = (0.15 + 0.8 * noise(p.x / 17, p.y / 17 + 2.5, p.z / 17)) * strength * (tag === "round" && p.y > 30 && tread(p.x, p.z).m > 0.2 ? 0.3 : 1);
    const fade = step(0.3, 0.55, noise(p.x / 13 + 4, p.y / 13 + 6.5, p.z / 13));
    const line = (1 - step(w * 0.45, w + 0.4, d)) * fade;
    col = mix(col, [78, 63, 47], line * (0.4 + 0.55 * strength));
    const lip = step(w, w + 0.7, d) * (1 - step(w + 1.2, w + 3.2, d)) * fade;
    col = col.map((v) => v * (1 + 0.07 * lip * strength));
    h += -line * 1.5 * strength + step(0, 5, d) * 0.7 * strength;
  }

  // the break's edge is crumbled: damp earth shows in a ragged band
  if (tag === "round" && p.x > 45) {
    let d = 1e9;
    for (let i = 0; i < rim.length - 1; i++) d = Math.min(d, segDist(p, rim[i], rim[i + 1]));
    const w = 14 * step(0.3, 0.8, noise(p.x / 8, p.y / 8 + 3, p.z / 8)) + 4 * noise(p.x / 3, p.y / 3, p.z / 3);
    col = mix(col, DAMP, (1 - step(w * 0.5, w + 0.5, d)) * 0.9);
  }

  // a little shade where it sits on the ground
  const foot = 1 - step(0, 15, p.y + mid * 10);
  col = col.map((v) => v * (1 - 0.15 * foot) * (1 + grain * 0.17));
  return { col, h };
}

// ---------- unwrap, pack, paint ----------
function chartOf(face) {
  const { tag, n } = face;
  if (tag === "straw" || tag === "bottom" || tag === "broken") return tag;
  if (tag === "crumb") return "crumb" + face.id + (n.y > -0.5 ? "" : "base");
  const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
  if (ay >= ax * 0.9 && ay >= az * 0.85 && n.y > 0) return "top";
  if (ax > az) return n.x < 0 ? "left" : "right";
  return n.z < 0 ? "back" : "front";
}

export default function make() {
  const { pts, tris, rim } = buildShape();
  const fn = (a, b, c) => b.clone().sub(a).cross(c.clone().sub(a));

  // smooth normals on the rounded parts and the break, with a hard rim between them
  const sums = new Map();
  for (const t of tris) {
    const [a, b, c] = t.v.map((k) => pts[k]);
    t.n = fn(a, b, c).normalize();
    t.group = t.tag === "bottom" ? null : t.tag;
    if (!t.group) continue;
    t.v.forEach((k, i) => {
      const P = [a, b, c];
      const ang = P[(i + 1) % 3].clone().sub(P[i]).angleTo(P[(i + 2) % 3].clone().sub(P[i]));
      const key = t.group + k;
      if (!sums.has(key)) sums.set(key, V(0, 0, 0));
      sums.get(key).addScaledVector(t.n, ang);
    });
  }
  const faces = tris.map((t) => ({
    tag: t.tag,
    n: t.n,
    c: t.v.map((k) => ({ p: pts[k], n: t.group ? sums.get(t.group + k).clone().normalize() : t.n })),
  }));
  faces.push(...buildCrumbs(pts, tris));
  for (const s of buildStraw()) {
    faces.push({ ...s, n: fn(s.c[0].p, s.c[1].p, s.c[2].p).normalize() });
  }

  const charts = new Map();
  for (const f of faces) {
    const name = chartOf(f);
    const scale = name === "bottom" ? 0.4 : name.endsWith("base") ? 0.4 : name === "straw" ? 0.7 : name === "top" ? 1.15 : 1;
    if (!charts.has(name)) charts.set(name, { faces: [], scale });
    charts.get(name).faces.push(f);
    f.q = f.c.map((v) => {
      const p = v.p;
      if (name === "straw") return [v.s, v.k * 6];
      if (name === "top" || name === "bottom" || name.endsWith("base")) return [p.x, p.z];
      if (name === "left" || name === "right" || name === "broken") return [p.z, -p.y];
      return [p.x, -p.y];
    });
  }

  const list = [...charts.values()];
  for (const ch of list) {
    const all = ch.faces.flatMap((f) => f.q);
    ch.x0 = Math.min(...all.map((q) => q[0]));
    ch.y0 = Math.min(...all.map((q) => q[1]));
    ch.w = (Math.max(...all.map((q) => q[0])) - ch.x0) * ch.scale;
    ch.h = (Math.max(...all.map((q) => q[1])) - ch.y0) * ch.scale;
  }
  list.sort((a, b) => b.h - a.h);
  const PAD = 4;
  const pack = (k) => {
    let x = PAD, y = PAD, rowH = 0;
    for (const ch of list) {
      const w = ch.w * k, h = ch.h * k;
      if (x + w + PAD > SIZE) { x = PAD; y += rowH + PAD * 2; rowH = 0; }
      if (x + w + PAD > SIZE) return false;
      ch.px = x; ch.py = y;
      x += w + PAD * 2;
      rowH = Math.max(rowH, h);
    }
    return y + rowH + PAD <= SIZE;
  };
  let lo = 0.3, hi = 4;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (pack(m)) lo = m; else hi = m; }
  const K = lo;
  pack(K);
  for (const ch of list)
    for (const f of ch.faces)
      f.uv = f.q.map((q) => [ch.px + (q[0] - ch.x0) * ch.scale * K, ch.py + (q[1] - ch.y0) * ch.scale * K]);

  const rgb = new Float32Array(SIZE * SIZE * 3);
  const height = new Float32Array(SIZE * SIZE);
  const owner = new Int32Array(SIZE * SIZE).fill(-1);
  const P = V(0, 0, 0), N = V(0, 0, 0);
  for (let pass = 0; pass < 2; pass++) {
    faces.forEach((f, fi) => {
      const [A, B, C] = f.uv;
      const area = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
      if (Math.abs(area) < 1e-6) return;
      const m = pass ? 3 : 0;
      const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]) - m)), x1 = Math.min(SIZE - 1, Math.ceil(Math.max(A[0], B[0], C[0]) + m));
      const y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]) - m)), y1 = Math.min(SIZE - 1, Math.ceil(Math.max(A[1], B[1], C[1]) + m));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const i = y * SIZE + x;
          if (owner[i] >= 0) continue;
          const qx = x + 0.5, qy = y + 0.5;
          let w1 = ((qx - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (qy - A[1])) / area;
          let w2 = ((B[0] - A[0]) * (qy - A[1]) - (qx - A[0]) * (B[1] - A[1])) / area;
          let w0 = 1 - w1 - w2;
          if (!pass) { if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue; }
          else {
            const near = [[A, B], [B, C], [C, A]].some(([a, b]) => {
              const ex = b[0] - a[0], ey = b[1] - a[1];
              const t = clamp(((qx - a[0]) * ex + (qy - a[1]) * ey) / (ex * ex + ey * ey || 1));
              return Math.hypot(qx - a[0] - ex * t, qy - a[1] - ey * t) < m;
            });
            if (!near) continue;
          }
          P.set(0, 0, 0); N.set(0, 0, 0);
          [w0, w1, w2].forEach((w, j) => { P.addScaledVector(f.c[j].p, w); N.addScaledVector(f.c[j].n, w); });
          N.normalize();
          const extra = f.tag === "straw"
            ? { id: f.id, s: w0 * f.c[0].s + w1 * f.c[1].s + w2 * f.c[2].s, k: w0 * f.c[0].k + w1 * f.c[1].k + w2 * f.c[2].k }
            : null;
          const out = paint(P, f.tag, N, rim, extra);
          rgb.set(out.col, i * 3);
          height[i] = out.h;
          owner[i] = fi;
        }
    });
  }

  const canvas = (fill) => {
    const c = document.createElement("canvas");
    c.width = c.height = SIZE;
    const g = c.getContext("2d");
    const img = g.createImageData(SIZE, SIZE);
    for (let i = 0; i < SIZE * SIZE; i++) { fill(i, img.data); img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
    return c;
  };
  const color = canvas((i, d) => {
    for (let j = 0; j < 3; j++) d[i * 4 + j] = owner[i] >= 0 ? rgb[i * 3 + j] : BASE[j];
  });
  const bump = canvas((i, d) => {
    const x = i % SIZE, y = (i / SIZE) | 0;
    const at = (xx, yy) => {
      const j = yy * SIZE + xx;
      return xx >= 0 && yy >= 0 && xx < SIZE && yy < SIZE && owner[j] >= 0 ? height[j] : height[i];
    };
    const dx = (at(x + 1, y) - at(x - 1, y)) * 0.5 * K;
    const dy = (at(x, y - 1) - at(x, y + 1)) * 0.5 * K;
    const n = V(-dx * 0.55, -dy * 0.55, 1).normalize();
    d[i * 4] = (n.x * 0.5 + 0.5) * 255;
    d[i * 4 + 1] = (n.y * 0.5 + 0.5) * 255;
    d[i * 4 + 2] = (n.z * 0.5 + 0.5) * 255;
  });
  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(bump);
  normalMap.anisotropy = 8;

  const pos = [], nor = [], uv = [];
  for (const f of faces)
    f.c.forEach((v, j) => {
      pos.push(v.p.x, v.p.y, v.p.z);
      nor.push(v.n.x, v.n.y, v.n.z);
      uv.push(f.uv[j][0] / SIZE, 1 - f.uv[j][1] / SIZE);
    });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  geo.scale(0.001, 0.001, 0.001);

  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.96, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "clod";
  const group = new THREE.Group();
  group.name = "mud clod";
  group.add(mesh);
  return group;
}
