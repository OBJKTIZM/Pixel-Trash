// Old toy building brick, 128 x 64 x 78 mm: hollow, eight studs, two tubes inside,
// one corner melted into a slump, a hairline crack down the front.
import * as THREE from "three";

const MM = 0.001, H = 65, CEIL = 61;          // body height and inner ceiling, mm
const SR = 9.8, SH = 13, SIDES = 10;          // stud radius and height
const STUDS = [];
for (const z of [16, -16]) for (const x of [-48, -16, 16, 48]) STUDS.push({ x, z, melt: x === 48 && z === 16 });

// ---- the melted corner -------------------------------------------------------
// Past a diagonal line across the top the plastic bends over in an arc. Height there
// depends only on the distance past that line, so every step is flat and the stud sits on it.
const past = (x, z) => ((x - 18) * 48 + (z - 32) * 46) / Math.hypot(48, 46);
const ARC = [[0, H], [9, 62.6], [17, 56.6], [24, 48.5], [28.5, 42]];   // [distance past, height]
const topY = (x, z) => {
  const d = past(x, z);
  if (d <= 0) return H;
  for (let i = 1; i < ARC.length; i++) {
    const [d0, y0] = ARC[i - 1], [d1, y1] = ARC[i];
    if (d <= d1 || i === ARC.length - 1) return y0 + ((y1 - y0) * (d - d0)) / (d1 - d0);
  }
};
const tilt = (slope) => new THREE.Vector3((slope * 48) / Math.hypot(48, 46), 1, (slope * 46) / Math.hypot(48, 46)).normalize();
// the outline round the corner, front to side: plan point, outward direction, how far melted
const COL = [
  { x: 18,   z: 32,   o: [0, 1],       w: 0,    s: 0 },
  { x: 30.5, z: 32,   o: [0, 1],       w: 0.22, s: 0.16 },
  { x: 41.5, z: 32,   o: [0.08, 1],    w: 0.6,  s: 0.48 },
  { x: 51.2, z: 32,   o: [0.3, 0.95],  w: 0.92, s: 0.75 },
  { x: 59,   z: 30.2, o: [0.62, 0.78], w: 1,    s: 0.95 },
  { x: 62.6, z: 26,   o: [0.85, 0.52], w: 1,    s: 0.95 },
  { x: 64,   z: 18.7, o: [0.97, 0.24], w: 0.92, s: 0.75 },
  { x: 64,   z: 8.6,  o: [1, 0.05],    w: 0.6,  s: 0.48 },
  { x: 64,   z: -3,   o: [1, 0],       w: 0.22, s: 0.16 },
  { x: 64,   z: -16,  o: [1, 0],       w: 0,    s: 0 },
];
for (const [i, c] of COL.entries()) {
  const y = topY(c.x, c.z), len = Math.hypot(...c.o);
  const o = new THREE.Vector3(c.o[0] / len, 0, c.o[1] / len);
  const at = (off, h) => [c.x + o.x * off * c.w, h, c.z + o.z * off * c.w];
  const [mx, mz] = [[0, 1], [-0.02, 1], [0, 1], [0.03, 1], [0.49, 0.87], [0.91, 0.41], [1, 0], [0.99, -0.14], [0.99, -0.1], [1, 0]][i];
  const m = new THREE.Vector3(mx, 0, mz).normalize();
  const side = (ny) => [m.x, ny, m.z];
  // normal shared by the top and the wall, so the lip rolls over softly
  const sw = [0, 0.3, 0.55, 0.72, 0.8, 0.8, 0.72, 0.55, 0.3, 0][i];
  c.n = tilt([0, 0.28, 0.62, 0.95, 1.3, 1.3, 0.95, 0.62, 0.28, 0][i]).lerp(m, sw * 0.55).normalize().toArray();
  const edge = { p: [c.x, y, c.z], n: c.w ? c.n : side(0) };
  const foot = { p: at(2.2, 0), n: side(c.w ? -0.45 : 0) };
  c.wall = i === 0 || i === 9 || i === 1 || i === 8 ? [foot, edge] : [
    foot,
    { p: at(6, 8), n: side(0) },
    { p: at(3.6, y - 8), n: side(0.35) },
    edge,
  ];
}

// ---- texture layout: 512 px, charts in mm ------------------------------------
const S = 2.5;
const chart = {
  top:   { x: 0,   y: 0,   w: 320, h: 160, uv: (x, y, z) => [(x + 64) * S, (z + 32) * S] },
  front: { x: 0,   y: 167, w: 320, h: 163, uv: (x, y) => [(x + 64) * S, 167 + (H - y) * S] },
  back:  { x: 0,   y: 338, w: 320, h: 163, uv: (x, y) => [(64 - x) * S, 338 + (H - y) * S] },
  left:  { x: 328, y: 0,   w: 160, h: 163, uv: (x, y, z) => [328 + (z + 32) * S, (H - y) * S] },
  right: { x: 328, y: 171, w: 160, h: 163, uv: (x, y, z) => [328 + (32 - z) * S, 171 + (H - y) * S] },
  stud:  { x: 328, y: 342, w: 160, h: 33 },
  cap:   { x: 328, y: 383, size: 50 },           // three discs side by side
  rim:   { x: 328, y: 437, w: 160, h: 32, uv: (x, y, z) => [328 + (x + 72) * 1.1, 439 + (z + 34) * 0.38] },
  inner: { x: 328, y: 471, w: 160, h: 36 },
};

// ---- geometry helpers --------------------------------------------------------
const V = (p) => new THREE.Vector3(p[0], p[1], p[2]);
function bag() {
  const pos = [], nor = [], uv = [];
  // pts in mm, uvs in texture px, ns optional smooth normals, out = rough facing direction
  function tri(pts, uvs, out, ns) {
    const [a, b, c] = pts.map(V);
    const fn = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    let order = [0, 1, 2];
    if (fn.dot(V(out)) < 0) { order = [0, 2, 1]; fn.negate(); }
    for (const i of order) {
      pos.push(pts[i][0] * MM, pts[i][1] * MM, pts[i][2] * MM);
      const n = ns && ns[i] ? V(ns[i]).normalize() : fn;
      nor.push(n.x, n.y, n.z);
      uv.push(uvs[i][0] / 512, 1 - uvs[i][1] / 512);
    }
  }
  function face(pts, c, out, ns) {       // convex polygon fanned from its first point
    for (let i = 1; i < pts.length - 1; i++) {
      const id = [0, i, i + 1];
      tri(id.map((k) => pts[k]), id.map((k) => c.uv(...pts[k])), out, ns && id.map((k) => ns[k]));
    }
  }
  function geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
  return { tri, face, geo };
}

function studFrame(s) {
  const up = s.melt ? tilt(0.36) : new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
  const c = new THREE.Vector3(s.x, topY(s.x, s.z), s.z).addScaledVector(up, s.melt ? 10.5 : SH);
  const ring = [];
  for (let i = 0; i < SIDES; i++) {
    const a = (i / SIDES) * Math.PI * 2 + Math.PI / 2;
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const t = dir.clone().applyQuaternion(q);
    const bx = s.x + t.x * SR * (s.melt ? 1.06 : 1), bz = s.z + t.z * SR * (s.melt ? 1.06 : 1);
    const base = [bx, topY(bx, bz), bz];
    const top = c.clone().addScaledVector(t, SR * (s.melt ? 0.93 : 1)).toArray();
    ring.push({ base, top, dir, t });
  }
  return { up, ring };
}

function buildShell(body) {
  const { tri, face } = body;
  const UP = [0, 1, 0];
  // top: the flat part, then the arc stepping down to the corner
  face([[-64, H, 32], COL[0].wall[1].p, COL[9].wall[1].p, [64, H, -32], [-64, H, -32]], chart.top, UP);
  const lip = (i) => COL[i].wall[COL[i].wall.length - 1].p;
  const nrm = (i) => (COL[i].w ? COL[i].n : UP);
  for (const id of [[0, 1, 8], [0, 8, 9], [1, 2, 7], [1, 7, 8], [2, 3, 6], [2, 6, 7], [3, 4, 5], [3, 5, 6]]) {
    tri(id.map(lip), id.map((i) => chart.top.uv(...lip(i))), UP, id.map(nrm));
  }
  // flat walls
  const P0 = lip(0), Q0 = lip(9);
  face([[-64, 0, 32], COL[0].wall[0].p, P0, [-64, H, 32]], chart.front, [0, 0, 1]);
  face([COL[9].wall[0].p, [64, 0, -32], [64, H, -32], Q0], chart.right, [1, 0, 0]);
  face([[64, 0, -32], [-64, 0, -32], [-64, H, -32], [64, H, -32]], chart.back, [0, 0, -1]);
  face([[-64, 0, -32], [-64, 0, 32], [-64, H, 32], [-64, H, -32]], chart.left, [-1, 0, 0]);
  // the slumped walls: stitch each column to the next, matching rows by height
  for (let i = 0; i < COL.length - 1; i++) {
    const l = COL[i].wall, r = COL[i + 1].wall;
    const map = i < 5 ? (p) => chart.front.uv(Math.min(p[0], 64), p[1], p[2]) : (p) => chart.right.uv(p[0], p[1], Math.min(p[2], 32));
    const out = [COL[i].o[0] + COL[i + 1].o[0], 0.2, COL[i].o[1] + COL[i + 1].o[1]];
    let a = 0, b = 0;
    const T = (v) => tri(v.map((k) => k.p), v.map((k) => map(k.p)), out, v.map((k) => k.n));
    while (a < l.length - 1 || b < r.length - 1) {
      const left = b === r.length - 1 || (a < l.length - 1 && (a + 1) / (l.length - 1) <= (b + 1) / (r.length - 1));
      if (left) { T([l[a], r[b], l[a + 1]]); a++; }
      else { T([l[a], r[b], r[b + 1]]); b++; }
    }
  }

  // foot rim
  const outer = [[-64, 32], ...COL.map((c) => [c.wall[0].p[0], c.wall[0].p[2]]), [64, -32], [-64, -32]];
  const hole = [[-60, 28], [16, 28], [60, -28], [-60, -28]];
  const v2 = (l) => l.map((p) => new THREE.Vector2(p[0], p[1]));
  const all = [...outer, ...hole].map((p) => [p[0], 0, p[1]]);
  for (const f of THREE.ShapeUtils.triangulateShape(v2(outer), [v2(hole)])) {
    const pts = f.map((i) => all[i]);
    tri(pts, pts.map((p) => chart.rim.uv(...p)), [0, -1, 0]);
  }
  // cavity: ceiling and walls, facing inward
  const I = chart.inner;
  const cuv = (x, z) => [I.x + (x + 64) * 1.2, I.y + 2 + (z + 32) * 0.3];
  const c = hole.map((p) => [p[0], CEIL, p[1]]);
  for (const id of [[0, 1, 2], [0, 2, 3]]) tri(id.map((k) => c[k]), id.map((k) => cuv(c[k][0], c[k][2])), [0, -1, 0]);
  for (let i = 0; i < 4; i++) {
    const p = hole[i], q = hole[(i + 1) % 4];
    const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const inward = [-10 - mid[0], 0, -mid[1]];
    const nrm = new THREE.Vector3(q[1] - p[1], 0, p[0] - q[0]).normalize();
    if (nrm.dot(V(inward)) < 0) nrm.negate();
    const quad = [[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], CEIL, q[1]], [p[0], CEIL, p[1]]];
    const uvs = [[I.x, I.y + 34], [I.x + 158, I.y + 34], [I.x + 158, I.y + 2], [I.x, I.y + 2]];
    for (const id of [[0, 1, 2], [0, 2, 3]]) tri(id.map((k) => quad[k]), id.map((k) => uvs[k]), [nrm.x, 0, nrm.z]);
  }
}

function buildStuds(body) {
  const { tri } = body;
  const K = chart.stud;
  STUDS.forEach((s, si) => {
    const { up, ring } = studFrame(s);
    const shift = (si * 3) % SIDES;
    for (let i = 0; i < SIDES; i++) {
      const p = ring[i], q = ring[(i + 1) % SIDES];
      const k = (i + shift) % SIDES;
      const u0 = K.x + (k / SIDES) * K.w, u1 = K.x + ((k + 1) / SIDES) * K.w;
      const np = [p.t.x, p.t.y, p.t.z], nq = [q.t.x, q.t.y, q.t.z];
      const mx = [(p.t.x + q.t.x), (p.t.y + q.t.y), (p.t.z + q.t.z)];
      const lean = s.melt ? 0.2 : 0;
      const npT = V(np).addScaledVector(up, lean).toArray(), nqT = V(nq).addScaledVector(up, lean).toArray();
      tri([p.base, q.base, q.top], [[u0, K.y + K.h], [u1, K.y + K.h], [u1, K.y]], mx, [np, nq, nqT]);
      tri([p.base, q.top, p.top], [[u0, K.y + K.h], [u1, K.y], [u0, K.y]], mx, [np, nqT, npT]);
    }
    // cap: borrows the top chart's patch hidden under its own stud
    const Q = chart.cap, mid = [Q.x + (si % 3) * 53 + Q.size / 2, Q.y + Q.size / 2];
    const cap = ring.map((r, i) => {
      const a = (i / SIDES) * Math.PI * 2 + si * 2.4;
      return [mid[0] + Math.cos(a) * 24, mid[1] + Math.sin(a) * 24];
    });
    const soft = s.melt ? ring.map((r) => up.clone().addScaledVector(r.t, 0.18).toArray()) : null;
    for (let i = 1; i < SIDES - 1; i++) {
      const id = [0, i, i + 1];
      tri(id.map((k) => ring[k].top), id.map((k) => cap[k]), up.toArray(), soft && id.map((k) => soft[k]));
    }
  });
}

function buildTubes() {
  const t = bag();
  const I = chart.inner, n = 7, R = 13;
  for (const cx of [-32, 0]) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
      const na = [Math.cos(a), 0, Math.sin(a)], nb = [Math.cos(b), 0, Math.sin(b)];
      const p = [cx + na[0] * R, 0, na[2] * R], q = [cx + nb[0] * R, 0, nb[2] * R];
      const P = [p[0], CEIL, p[2]], Q = [q[0], CEIL, q[2]];
      const u0 = I.x + (i / n) * 158, u1 = I.x + ((i + 1) / n) * 158;
      const out = [na[0] + nb[0], 0, na[2] + nb[2]];
      t.tri([p, q, Q], [[u0, I.y + 34], [u1, I.y + 34], [u1, I.y + 2]], out, [na, nb, nb]);
      t.tri([p, Q, P], [[u0, I.y + 34], [u1, I.y + 2], [u0, I.y + 2]], out, [na, nb, na]);
    }
  }
  return t.geo();
}

// ---- paint -------------------------------------------------------------------
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
function hash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.13 + 7, y * 2.13 + 3) * 0.3 + noise(x * 4.7 + 1, y * 4.7 + 9) * 0.15;
const smooth = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

const RED = [131, 67, 58];       // dull dirty brick
const FADED = [129, 89, 79];     // a little greyer, sun on the top
const DIRT = [80, 62, 55];       // grey-brown
const MELT = [110, 54, 46];      // heat-darkened
const DIM = [92, 52, 47];        // inside

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const g = cv.getContext("2d");
  const img = g.createImageData(512, 512);
  const D = img.data;
  const grainR = rng(11);
  const grain = new Float32Array(512 * 512);
  for (let i = 0; i < grain.length; i++) grain[i] = grainR() - 0.5;
  const gAt = (x, y) => (grain[y * 512 + x] * 0.6 + grain[((y >> 1) * 512 + (x >> 1)) + 9000] * 0.7);
  const put = (x, y, c, gr = 1) => {
    if (x < 0 || y < 0 || x > 511 || y > 511) return;
    const k = 1 + gAt(x, y) * 0.075 * gr, i = (y * 512 + x) * 4;
    D[i] = c[0] * k; D[i + 1] = c[1] * k; D[i + 2] = c[2] * k; D[i + 3] = 255;
  };
  const soft = (x, y) => 1 + (fbm(x / 55, y / 55) - 0.5) * 0.13 + (noise(x / 17 + 30, y / 17) - 0.5) * 0.045;
  const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) put(x, y, shade(RED, soft(x, y)));

  // Rubbed stretches: a few chosen runs of edge, [from, to] in px along it.
  // d is px in from the edge, t runs along it. Ends and inner side are soft and ragged.
  const scuff = (d, t, seed, runs) => {
    let e = 0;
    for (const [from, to] of runs) {
      const m = smooth(from, from + 16, t) * (1 - smooth(to - 22, to, t));
      if (m <= 0) continue;
      const w = 2.5 + m * (1.8 + 3.8 * noise(t / 17 + seed, 4));
      const ragged = d + (fbm(t / 6 + seed, d / 4) - 0.5) * 5;
      e = Math.max(e, (1 - smooth(w * 0.45, w * 1.15, ragged)) * Math.min(1, m * 1.5) * (0.7 + 0.5 * noise(t / 4 + d / 3, seed + d / 3)));
    }
    return e;
  };
  const rub = (c, k) => mix(c, [c[0] * 1.14 + 4, c[1] * 1.16 + 4, c[2] * 1.16 + 4], Math.min(1, k));

  // ---- walls
  const crack = [[99, -2], [100.5, 20], [99, 37], [100.5, 58], [103, 76], [103.5, 104]]; // px on the front
  for (const name of ["front", "back", "left", "right"]) {
    const c = chart[name], seed = { front: 1.3, back: 5.7, left: 9.2, right: 13.9 }[name];
    // runs on the top, bottom, first and last edge of this wall
    const [up, low, first, last] = {
      front: [[[4, 70], [128, 196]], [[36, 128]], [[30, 108]], []],
      back:  [[[180, 268]], [[14, 82], [220, 300]], [], [[10, 90]]],
      left:  [[[54, 134]], [[0, 60]], [[78, 150]], [[8, 76]]],
      right: [[[76, 150]], [[70, 140]], [], [[40, 128]]],
    }[name];
    for (let py = -3; py < c.h + 3; py++) for (let px = -3; px < c.w + 3; px++) {
      const x = c.x + px, y = c.y + py;
      let col = shade(RED, soft(x, y));
      // the sun reached the upper part of the front and left
      if (name === "front" || name === "left") col = mix(col, FADED, (1 - smooth(0, c.h * 0.8, py)) * 0.35);
      const e = Math.max(scuff(py, px, seed, up), scuff(c.h - 1 - py, px, seed + 2, low),
        scuff(px, py, seed + 4, first), scuff(c.w - 1 - px, py, seed + 6, last));
      // how melted this texel is (the corner sits at the front chart's right, the right chart's left)
      const reach = name === "front" ? 305 - px : name === "right" ? px - 14 : 999;
      const heat = 1 - smooth(10, 100, Math.hypot(Math.max(0, reach), (py - 75) * 0.5) + (fbm(px / 22 + seed, py / 22) - 0.5) * 24);
      col = rub(col, e * (1 - smooth(0, 0.3, heat)));
      if (name === "front") {
        // hairline crack from the top edge, thinning to nothing
        let best = 1e9, along = 0;
        for (let i = 0; i < crack.length - 1; i++) {
          const [ax, ay] = crack[i], [bx, by] = crack[i + 1];
          const t = Math.min(1, Math.max(0, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
          const wob = (noise(py / 6, 2) - 0.5) * 1.1;
          const qx = ax + (bx - ax) * t + wob, qy = ay + (by - ay) * t;
          const d = Math.hypot(px - qx, py - qy);
          if (d < best) { best = d; along = (i + t) / (crack.length - 1); }
        }
        // fine at the edge, thinning and fading to nothing
        const w = 0.95 * Math.pow(1 - along, 0.6);
        const cover = Math.min(1, Math.max(0, w + 0.55 - best)) * (1 - smooth(0.55, 1, along));
        col = mix(col, [56, 28, 25], cover * 0.95);
      }
      col = mix(col, MELT, heat * 0.4);    // smoother, deeper where it ran
      put(x, y, col);
    }
  }

  // ---- top: faded, scuffed edges, dirt round the foot of every stud
  const T = chart.top;
  const feet = STUDS.map((s) => studFrame(s).ring.map((r) => chart.top.uv(...r.base)));
  const segDist = (px, py, poly) => {
    let best = 1e9, inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [ax, ay] = poly[j], [bx, by] = poly[i];
      const t = Math.min(1, Math.max(0, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
      best = Math.min(best, Math.hypot(px - ax - (bx - ax) * t, py - ay - (by - ay) * t));
      if ((ay > py) !== (by > py) && px < ax + ((bx - ax) * (py - ay)) / (by - ay)) inside = !inside;
    }
    return inside ? -best : best;
  };
  for (let py = -3; py < T.h + 3; py++) for (let px = -3; px < T.w + 3; px++) {
    if (px < 0 || py < 0) continue;
    let col = shade(FADED, soft(px + 200, py + 40));
    col = mix(col, RED, smooth(0.55, 0.85, fbm(px / 60 + 3, py / 60)) * 0.3);
    const e = Math.max(scuff(py, px, 21, [[60, 150]]), scuff(T.h - 1 - py, px, 23, [[6, 74], [118, 190]]),
      scuff(px, py, 25, [[60, 150]]), scuff(T.w - 1 - px, py, 27, [[6, 62]]));
    const sunk = past(px / S - 64, py / S - 32) + (fbm(px / 16, py / 16) - 0.5) * 9;   // mm into the melt
    col = rub(col, e * (1 - smooth(-6, 4, sunk)));
    col = mix(col, shade(mix(RED, MELT, 0.4), soft(px + 200, py + 40)), smooth(1, 24, sunk) * 0.9);
    STUDS.forEach((s, i) => {
      const [cx, cy] = chart.top.uv(s.x, 0, s.z);
      if (Math.hypot(px - cx, py - cy) > 48) return;
      const d = segDist(px, py, feet[i]);
      if (d > 0) {
        const a = Math.atan2(py - cy, px - cx);
        const lump = noise(Math.cos(a) * 2.2 + i * 7, Math.sin(a) * 2.2);
        const w = 5 + lump * 10;
        const rag = d + (fbm(px / 6 + i, py / 6) - 0.5) * 8;
        col = mix(col, DIRT, (1 - smooth(0.5, w, rag)) * (0.62 + lump * 0.35));
      } else col = mix(col, DIRT, 0.7);    // hidden, but keeps the foot's edge from bleeding pale
    });
    put(px, py, col);
  }

  // ---- stud wall: dirt at the foot, a little wear on the top edge
  const K = chart.stud;
  for (let py = -5; py < K.h + 5; py++) for (let px = 0; px < K.w; px++) {
    const a = (px / K.w) * Math.PI * 2, cx = Math.cos(a) * 3, cy = Math.sin(a) * 3;
    let col = shade(mix(RED, FADED, 0.6), 1 + (noise(cx * 0.8 + 3, cy * 0.8 + py / 30) - 0.5) * 0.1);
    const h = K.h - 1 - py;
    const top = 4 + noise(cx * 0.9 + 4, cy * 0.9) * 11;
    const rag = h + (noise(cx * 2.3, cy * 2.3 + py / 7) - 0.5) * 6 + (noise(px / 3, py / 3) - 0.5) * 3;
    col = mix(col, DIRT, (1 - smooth(-1, top, rag)) * 0.92);
    const run = smooth(0.6, 0.75, noise(cx + 11, cy + 2));
    col = rub(col, (1 - smooth(1, 4, py + (noise(cx * 6, cy * 6 + py / 3) - 0.5) * 3)) * run * 0.8);
    put(K.x + px, K.y + py, col);
  }

  // ---- stud tops: faded, a rubbed stretch on some rims
  for (let v = 0; v < 3; v++) for (let py = -1; py < 52; py++) for (let px = -1; px < 52; px++) {
    const dx = px - 25, dy = py - 25, r = Math.hypot(dx, dy) / 24.5, a = Math.atan2(dy, dx);
    let col = shade(FADED, soft(px + v * 70 + 90, py + 200));
    const run = smooth(0.5, 0.68, noise(Math.cos(a) * 1.6 + v * 5, Math.sin(a) * 1.6 + 8));
    col = rub(col, smooth(0.65, 0.98, r + (noise(px / 3, py / 3 + v) - 0.5) * 0.25) * run * 0.9);
    put(chart.cap.x + v * 53 + px, chart.cap.y + py, col);
  }

  // ---- foot rim and the dim inside
  const R = chart.rim;
  for (let py = 0; py < R.h; py++) for (let px = 0; px < R.w; px++)
    put(R.x + px, R.y + py, shade(mix(RED, DIRT, 0.2), soft(px, py + 90)));
  const I = chart.inner;
  for (let py = -6; py < 512 - I.y; py++) for (let px = -6; px < I.w + 6; px++) {
    const foot = smooth(0, I.h, py);
    put(I.x + px, I.y + py, shade(mix(DIM, RED, foot * 0.6), soft(px + 40, py)));
  }
  g.putImageData(img, 0, 0);
  return cv;
}

export default function make() {
  const tex = new THREE.CanvasTexture(paint());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.58, metalness: 0 });
  const matTube = mat.clone();
  matTube.side = THREE.DoubleSide;

  const body = bag();
  buildShell(body);
  buildStuds(body);
  const group = new THREE.Group();
  group.name = "building block";
  const brick = new THREE.Mesh(body.geo(), mat);
  brick.name = "brick";
  const tubes = new THREE.Mesh(buildTubes(), matTube);
  tubes.name = "tubes";
  group.add(brick, tubes);
  return group;
}
