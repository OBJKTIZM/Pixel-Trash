// Toy dinosaur: a moulded plastic sauropod, long left in an abandoned house.
// One welded skin (tail, body, neck, head, four legs) with a painted colour map and normal map.
// Its side is its face: the head points to +X and turns a little toward +Z.
import * as THREE from "three";

const TAU = Math.PI * 2;
const D = Math.PI / 180;
const W = 1024;

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- noise ----------
function hash3(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(p, size, seed = 0) {
  const x = p[0] / size + seed * 17.3, y = p[1] / size + seed * 5.1, z = p[2] / size + seed * 9.7;
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - i), v = f(y - j), w = f(z - k);
  const c = (a, b, d) => hash3(i + a, j + b, k + d);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v),
    w
  ) * 2 - 1;
}

// ---------- the spine: tail tip to snout ----------
// [x, y, z, up radius, side radius, sides]
const RINGS = [
  [-0.1590, 0.0117, 0.0370, 0.0113, 0.0116, 8],   // 0 broken end
  [-0.1475, 0.0137, 0.0205, 0.0125, 0.0129, 8],
  [-0.1270, 0.0240, 0.0095, 0.0143, 0.0150, 8],
  [-0.1055, 0.0435, 0.0025, 0.0174, 0.0184, 8],
  [-0.0845, 0.0665, 0.0000, 0.0228, 0.0242, 8],
  [-0.0645, 0.0802, 0, 0.0292, 0.0306, 14],       // 5 rump
  [-0.0470, 0.0835, 0, 0.0348, 0.0385, 14],
  [-0.0285, 0.0815, 0, 0.0388, 0.0418, 14],
  [-0.0060, 0.0785, 0, 0.0392, 0.0425, 14],
  [ 0.0170, 0.0800, 0, 0.0378, 0.0405, 14],
  [ 0.0360, 0.0860, 0, 0.0336, 0.0355, 14],
  [ 0.0495, 0.0935, 0, 0.0272, 0.0290, 14],       // 11 chest
  [ 0.0665, 0.1065, 0.0008, 0.0206, 0.0214, 10],
  [ 0.0815, 0.1260, 0.0028, 0.0158, 0.0164, 10],
  [ 0.0925, 0.1465, 0.0056, 0.0132, 0.0137, 10],
  [ 0.1020, 0.1640, 0.0092, 0.0117, 0.0121, 10],
  [ 0.1130, 0.1745, 0.0136, 0.0113, 0.0122, 10],  // 16 throat
  [ 0.1250, 0.1767, 0.0192, 0.0133, 0.0142, 10],  // 17 brow
  [ 0.1385, 0.1745, 0.0255, 0.0127, 0.0136, 10],
  [ 0.1505, 0.1703, 0.0312, 0.0098, 0.0110, 10],
  [ 0.1600, 0.1676, 0.0356, 0.0070, 0.0082, 10],  // 20 snout
].map(([x, y, z, ry, rz, n]) => ({ c: new THREE.Vector3(x, y, z), ry, rz, n }));

let S = 0;
RINGS.forEach((r, i) => { if (i) S += r.c.distanceTo(RINGS[i - 1].c); r.s = S; });
const SEND = S;
const SCAP = SEND + 0.0045;
const sAt = (i, t = 0) => lerp(RINGS[i].s, RINGS[Math.min(i + 1, RINGS.length - 1)].s, t);
function radiusAt(s) {
  for (let i = 1; i < RINGS.length; i++) {
    if (s <= RINGS[i].s) {
      const a = RINGS[i - 1], b = RINGS[i];
      const t = clamp((s - a.s) / (b.s - a.s));
      return (lerp(a.ry, b.ry, t) + lerp(a.rz, b.rz, t)) / 2;
    }
  }
  return 0.0076;
}

// frames
RINGS.forEach((r, i) => {
  const a = RINGS[Math.max(0, i - 1)].c, b = RINGS[Math.min(RINGS.length - 1, i + 1)].c;
  r.t = b.clone().sub(a).normalize();
  r.l = new THREE.Vector3(-r.t.z, 0, r.t.x).normalize();
  r.u = new THREE.Vector3().crossVectors(r.l, r.t).normalize();
});

// ---------- mesh builder ----------
const points = [];                 // welded positions
const tris = [];                   // {v:[ids], uv:[[px,py]], q:[[a,b]], g, part}
const P = (v) => { points.push(v.clone()); return points.length - 1; };
function tri(corners, g, part) {
  tris.push({ v: corners.map((c) => c.id), uv: corners.map((c) => c.uv), q: corners.map((c) => c.q), g, part });
}
function faceNormal(a, b, c) {
  return new THREE.Vector3().subVectors(points[b.id], points[a.id])
    .cross(new THREE.Vector3().subVectors(points[c.id], points[a.id]));
}
function triToward(corners, dir, g, part) {
  if (faceNormal(...corners).dot(dir) < 0) corners = [corners[0], corners[2], corners[1]];
  tri(corners, g, part);
}
function quad(a, b, c, d, g, part) { // a,c on the upper ring at k,k+1; b,d on the lower ring
  const d1 = points[a.id].distanceTo(points[d.id]);
  const d2 = points[b.id].distanceTo(points[c.id]);
  if (d2 <= d1) { tri([a, c, b], g, part); tri([b, c, d], g, part); }
  else { tri([a, c, d], g, part); tri([a, d, b], g, part); }
}

// main chart
const mainU = (s) => 6 + (s / SCAP) * (W - 12);
const mainV = (th) => 6 + ((th + Math.PI) / TAU) * 628;

const JAG = [0.0004, -0.0030, 0.0028, -0.0018, 0.0064, 0.0006, 0.0082, -0.0028]; // along the tail
// soft bite hollows: ring, side index, depth
const BITES = { "13:5": 0.0042, "13:6": 0.0030, "14:6": 0.0044, "14:5": 0.0006, "12:6": 0.0030 };

const ring = RINGS.map((r, i) => {
  const out = [];
  for (let k = 0; k <= r.n; k++) {
    const th = -Math.PI + (k / r.n) * TAU;
    let id;
    if (k === r.n) id = out[0].id;
    else {
      const radial = r.u.clone().multiplyScalar(r.ry * Math.cos(th)).addScaledVector(r.l, r.rz * Math.sin(th));
      const p = r.c.clone().add(radial);
      const bite = BITES[`${i}:${k}`];
      if (bite) p.addScaledVector(radial.clone().normalize(), -bite);
      if (i === 0) p.addScaledVector(r.t, JAG[k]).addScaledVector(radial, [0, -0.04, 0.03, -0.07, 0.02, -0.10, 0.01, 0.04][k]);
      p.y = Math.max(p.y, 0);
      id = P(p);
    }
    out.push({ id, th, uv: [mainU(r.s), mainV(th)], q: [r.s, th] });
  }
  return out;
});

// legs: torso cells left open, then welded on
const HOLES = [
  { name: "hr", rows: [5, 6, 7], cols: [11, 12, 13], x: -0.0455, z: 0.0292, side: 1, hind: true },
  { name: "hl", rows: [5, 6, 7], cols: [1, 2, 3], x: -0.0455, z: -0.0292, side: -1, hind: true },
  { name: "fr", rows: [8, 9, 10], cols: [11, 12, 13], x: 0.0190, z: 0.0292, side: 1, hind: false },
  { name: "fl", rows: [8, 9, 10], cols: [1, 2, 3], x: 0.0190, z: -0.0292, side: -1, hind: false },
];
const holed = (i, k) => HOLES.some((h) => i >= h.rows[0] && i < h.rows[2] && k >= h.cols[0] && k < h.cols[2]);

for (let i = 0; i < RINGS.length - 1; i++) {
  const A = ring[i], B = ring[i + 1];
  if (RINGS[i].n === RINGS[i + 1].n) {
    for (let k = 0; k < RINGS[i].n; k++) {
      if (holed(i, k)) continue;
      quad(A[k], B[k], A[k + 1], B[k + 1], "skin", "main");
    }
  } else { // zip two rings of different counts
    let a = 0, b = 0;
    const m = A.length - 1, n = B.length - 1;
    while (a < m || b < n) {
      if (a < m && (b >= n || A[a + 1].th <= B[b + 1].th)) { tri([A[a], A[a + 1], B[b]], "skin", "main"); a++; }
      else { tri([B[b], A[a], B[b + 1]], "skin", "main"); b++; }
    }
  }
}

// rounded snout
{
  const last = ring[ring.length - 1];
  const r = RINGS[RINGS.length - 1];
  const tip = P(r.c.clone().addScaledVector(r.t, 0.0042));
  for (let k = 0; k < r.n; k++) {
    const th = (last[k].th + last[k + 1].th) / 2;
    tri([last[k], last[k + 1], { id: tip, uv: [mainU(SCAP), mainV(th)], q: [SCAP, th] }], "skin", "main");
  }
}

// broken tail: thin wall, dim hollow inside
{
  const r = RINGS[0];
  const O = ring[0];
  const inner = [], deep = [];
  for (let k = 0; k < r.n; k++) {
    const d = points[O[k].id].clone().sub(r.c);
    const axial = r.t.clone().multiplyScalar(d.dot(r.t));
    const radial = d.clone().sub(axial);
    const p = r.c.clone().add(axial).addScaledVector(radial, 0.75);
    inner.push(P(p));
    deep.push(P(r.c.clone().addScaledVector(r.t, 0.015).addScaledVector(radial, 0.62)));
  }
  const out = r.t.clone().negate();
  const u = (k) => 624 + (k / r.n) * 250;
  const c = (id, k, y) => ({ id, uv: [u(k), y], q: [k / r.n, y] });
  for (let k = 0; k < r.n; k++) {
    const j = (k + 1) % r.n;
    const o0 = c(O[k].id, k, 918), o1 = c(O[j].id, k + 1, 918), i0 = c(inner[k], k, 944), i1 = c(inner[j], k + 1, 944);
    triToward([o0, o1, i0], out, "rim", "rim");
    triToward([i0, o1, i1], out, "rim", "rim");
    const a0 = c(inner[k], k, 952), a1 = c(inner[j], k + 1, 952), b0 = c(deep[k], k, 1012), b1 = c(deep[j], k + 1, 1012);
    const axis = r.c.clone().addScaledVector(r.t, 0.007);
    const mid = points[inner[k]].clone().add(points[deep[j]]).multiplyScalar(0.5);
    const inward = axis.sub(mid);
    triToward([a0, a1, b0], inward, "hole", "hole");
    triToward([b0, a1, b1], inward, "hole", "hole");
  }
  const cap = (k) => ({ id: deep[k], uv: [944 + 38 * Math.cos((k / r.n) * TAU), 964 + 38 * Math.sin((k / r.n) * TAU)], q: [k / r.n, 1012] });
  for (let k = 1; k < r.n - 1; k++) triToward([cap(0), cap(k), cap(k + 1)], out, "cap", "hole");
}

HOLES.forEach((h, n) => {
  // rim of the opening, in order of angle about the leg
  const loop = [];
  const [r0, r1, r2] = h.rows, [k0, k1, k2] = h.cols;
  for (const [i, k] of [[r0, k0], [r1, k0], [r2, k0], [r2, k1], [r2, k2], [r1, k2], [r0, k2], [r0, k1]]) loop.push(ring[i][k].id);
  const x0 = 6 + n * 254;
  const start = -h.side * Math.PI / 2; // texture seam on the inner face
  const rel = (id) => {
    const p = points[id];
    let a = Math.atan2(p.z - h.z, p.x - h.x) - start;
    return ((a % TAU) + TAU) % TAU;
  };
  loop.sort((a, b) => rel(a) - rel(b));

  const fx = h.hind ? 0 : 0.001;
  const levels = h.hind
    ? [ // y, x offset, rx, rz, tilt
      { y: 0.0385, dx: 0.0028, rx: 0.0192, rz: 0.0152, tilt: 0.005, v: 752 },
      { y: 0.0135, dx: -0.0012, rx: 0.0150, rz: 0.0136, tilt: 0, v: 838 },
      { y: 0, dx: 0.0006, rx: 0.0178, rz: 0.0158, tilt: 0, v: 892 },
    ]
    : [
      { y: 0.0395, dx: fx, rx: 0.0174, rz: 0.0150, tilt: 0.005, v: 752 },
      { y: 0.0140, dx: 0, rx: 0.0144, rz: 0.0134, tilt: 0, v: 838 },
      { y: 0, dx: 0.0014, rx: 0.0174, rz: 0.0158, tilt: 0, v: 892 },
    ];

  const rows = levels.map((L) => {
    const out = [];
    for (let k = 0; k <= 8; k++) {
      const a = start + (k / 8) * TAU;
      const id = k === 8 ? out[0].id
        : P(new THREE.Vector3(h.x + L.dx + L.rx * Math.cos(a), L.y + L.tilt * Math.sin(a) * h.side, h.z + L.rz * Math.sin(a)));
      out.push({ id, uv: [x0 + (k / 8) * 242, L.v], q: [Math.atan2(Math.sin(a), Math.cos(a)), points[id].y] });
    }
    return out;
  });
  // unwrap so angles do not jump inside one triangle
  rows.forEach((row) => row.forEach((c, k) => { const a = start + (k / 8) * TAU; c.q = [a > Math.PI ? a - TAU : a, c.q[1]]; }));

  // first ring of the loop that lines up with k = 0
  const top = [];
  const offset = rel(loop[0]) > Math.PI ? 1 : 0;
  for (let k = 0; k <= 8; k++) {
    const id = loop[(k + offset) % 8];
    const a = start + (k / 8) * TAU;
    top.push({ id, uv: [x0 + (k / 8) * 242, 662], q: [a > Math.PI ? a - TAU : a, points[id].y] });
  }
  const all = [top, ...rows];
  for (let i = 0; i < all.length - 1; i++)
    for (let k = 0; k < 8; k++) quad(all[i][k], all[i + 1][k], all[i][k + 1], all[i + 1][k + 1], "skin", "leg" + n);

  // sole
  const last = rows[rows.length - 1];
  const sole = (k) => {
    const a = start + (k / 8) * TAU;
    return { id: last[k].id, uv: [70 + n * 140 + 56 * Math.cos(a), 962 + 56 * Math.sin(a)], q: [a, -1] };
  };
  for (let k = 1; k < 7; k++) triToward([sole(0), sole(k), sole(k + 1)], new THREE.Vector3(0, -1, 0), "sole" + n, "sole");
});

// ---------- normals ----------
const normals = new Map();
const nkey = (id, g) => id + "|" + g;
for (const t of tris) {
  const [a, b, c] = t.v.map((i) => points[i]);
  const fn = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
  for (let j = 0; j < 3; j++) {
    const p = points[t.v[j]];
    const e1 = points[t.v[(j + 1) % 3]].clone().sub(p), e2 = points[t.v[(j + 2) % 3]].clone().sub(p);
    const key = nkey(t.v[j], t.g);
    if (!normals.has(key)) normals.set(key, new THREE.Vector3());
    normals.get(key).addScaledVector(fn, e1.angleTo(e2));
  }
}
normals.forEach((n) => n.normalize());

// ---------- what is painted where ----------
function fold(part, a0, b0, a1, b1, bend, w, str) {
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    const wob = noise([a0 * 9 + t * 0.02, b0 * 0.01, a1], 0.006, 3) * 0.0007;
    pts.push([lerp(a0, a1, t) + bend * Math.sin(Math.PI * t) + wob, lerp(b0, b1, t), t]);
  }
  return { part, pts, w, str };
}
const FOLDS = [];
const F = (a0, th0, a1, th1, bend = 0, w = 0.00085, str = 1) =>
  FOLDS.push(fold("main", a0, th0 * D, a1, th1 * D, bend, w, str));
// throat and neck, both sides, never matching
const A = (a0, th0, a1, th1, lift, w, str) => {
  const f = fold("main", a0, th0 * D, a1, th1 * D, 0, w, str);
  f.pts.forEach((p) => { p[1] += lift * D * Math.sin(Math.PI * p[2]); });
  FOLDS.push(f);
};
for (const side of [1, -1]) {
  const j = side > 0 ? 0 : 0.0022;
  F(sAt(11, 0.3) + j, side * 62, sAt(11, 0.1) + j, side * 150, 0.004, 0.0010);
  F(sAt(12, 0.0) + j, side * 80, sAt(11, 0.85) + j, side * 172, 0.003, 0.0009);
  F(sAt(12, 0.55) - j, side * 58, sAt(12, 0.45) - j, side * 140, 0.0028);
  F(sAt(13, 0.25) + j, side * 96, sAt(13, 0.15) + j, side * 168, 0.002, 0.0007, 0.9);
  F(sAt(14, 0.2) - j, side * 76, sAt(14, 0.3) - j, side * 146, 0.0018, 0.0007, 0.85);
  F(sAt(16, 0.0) + j * 0.5, side * 92, sAt(15, 0.75) + j * 0.5, side * 176, 0.0016, 0.0007, 0.9);
  // tail root
  F(sAt(4, 0.6) + j, side * 40, sAt(4, 0.3) + j, side * 138, -0.004, 0.0010);
  F(sAt(3, 0.75) - j, side * 58, sAt(3, 0.55) - j, side * 132, -0.003, 0.0009, 0.85);
  F(sAt(2, 0.6) + j, side * 45, sAt(2, 0.5) + j, side * 112, -0.002, 0.0007, 0.6);
  // the skin rolls over each haunch and shoulder, in broken folds
  const j2 = side * 0.001;
  A(sAt(5, 0.1) + j2, side * 101, sAt(5, 0.95) + j2, side * 85, side * -7, 0.0012, 0.75);
  A(sAt(6, 0.55) - j2, side * 84, sAt(7, 0.35) - j2, side * 98, side * -5, 0.0009, 0.55);
  A(sAt(8, 0.0) + j2, side * 100, sAt(9, 0.05) + j2, side * 84, side * -7, 0.0012, 0.75);
  A(sAt(9, 0.5) - j2, side * 85, sAt(10, 0.3) - j2, side * 101, side * -5, 0.0009, 0.5);
  // flank beside the belly
  F(sAt(7, 0.25) + j, side * 114, sAt(7, 0.15) + j, side * 160, 0.002, 0.0008, 0.7);
  F(sAt(7, 0.85) - j, side * 126, sAt(7, 0.75) - j, side * 164, -0.0015, 0.0007, 0.55);
}

// small creases crowded where the skin bends
[[11, 0.6, 126, 0.014, 6], [13, 0.0, 138, 0.010, 4], [15, 0.6, 140, 0.008, 4], [4, 0.5, 100, 0.012, 6], [8, 0.0, 150, 0.012, 6]]
  .forEach(([ri, t, th, spread, count], n) => {
    for (const side of [1, -1]) {
      for (let i = 0; i < count; i++) {
        const h = (k) => hash3(i * 7 + k, n * 13 + side + 2, 5);
        const s0 = sAt(ri, t) + (h(1) - 0.5) * spread * 1.6;
        const t0 = th + (h(2) - 0.5) * 62;
        const len = 0.006 + h(3) * 0.006;
        F(s0, side * (t0 - (len / radiusAt(s0)) * 28), s0 - 0.0016 - h(4) * 0.001, side * (t0 + (len / radiusAt(s0)) * 28), 0.0004 + h(5) * 0.0008, 0.0006, 0.24 + h(6) * 0.22);
      }
    }
  });

// leg coordinates: (angle * 0.014, height)
const LR = 0.014;
HOLES.forEach((h, n) => {
  const j = [0, 0.0013, -0.0009, 0.0006][n];
  const G = (a0, y0, a1, y1, sag, w, str) => {
    const f = fold("leg" + n, a0 * D * LR, y0 + j * 0.6, a1 * D * LR, y1 + j * 0.6, 0, w, str);
    f.pts.forEach((p) => { p[1] -= sag * Math.sin(Math.PI * p[2]); });
    FOLDS.push(f);
  };
  const o = h.side; // outer face
  G(o * -10 - 70, 0.0170, o * -10 + 80, 0.0180, 0.0022, 0.0009, 1);
  G(-60 + n * 14, 0.0232, 40 + n * 14, 0.0225, 0.0015, 0.0007, 0.75);
  G(o * 70, 0.0295, o * 170, 0.0275, 0.0020, 0.0008, 0.6);
});

const BITEMARKS = [];
for (const side of [1, -1]) {
  const set = (s, th, ang, n) => {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1) - 0.5 + (hash3(i, n + side, 11) - 0.5) * 0.14;
      const along = t * 0.0150, bow = (0.25 - t * t) * 0.0062;
      const ds = along * Math.cos(ang) - bow * Math.sin(ang);
      const dt = along * Math.sin(ang) + bow * Math.cos(ang);
      BITEMARKS.push({ s: s + ds, th: side * th * D + (side * dt) / radiusAt(s), r: 0.0017 + 0.0014 * hash3(i, side + 3, n), k: 0.6 + 0.4 * hash3(n, i, 7) });
    }
  };
  if (side > 0) {
    set(sAt(13, 0.95), 46, 0.12, 4);
    set(sAt(13, 0.85), 96, -0.08, 4);
    set(sAt(12, 0.95), 40, 0.45, 3);
  } else {
    set(sAt(13, 0.7), 44, -0.2, 4);
    set(sAt(13, 0.55), 92, 0.15, 3);
  }
}

const rgb = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
const C = {
  green: rgb(0x5e6653), belly: rgb(0x89897a), chalk: rgb(0x999c90), dirt: rgb(0x463f33),
  dust: rgb(0x9c9b92), eye: rgb(0x24231e), nail: rgb(0x8d8a76), scuff: rgb(0x7f8673),
  rim: rgb(0x7a8370), hollow: rgb(0x3d4136),
};
function mix(c, to, t) { if (t <= 0) return; t = Math.min(t, 1); for (let i = 0; i < 3; i++) c[i] += (to[i] - c[i]) * t; }
const shade = (c, k) => { c[0] *= k; c[1] *= k; c[2] *= k; };

function creases(part, a, b, r, c, out) {
  let dark = 0, light = 0, halo = 0;
  for (const f of FOLDS) {
    if (f.part !== part) continue;
    const mid = f.pts[4];
    let bb = b;
    if (part === "main") { // wrap round the belly seam
      if (bb - mid[1] > Math.PI) bb -= TAU;
      else if (mid[1] - bb > Math.PI) bb += TAU;
    }
    const scale = part === "main" ? r : 1;
    if (Math.abs(a - mid[0]) > 0.04 || Math.abs(bb - mid[1]) * scale > 0.045) continue;
    let best = 1e9, bt = 0, sgn = 1;
    for (let i = 0; i < 8; i++) {
      const p = f.pts[i], q = f.pts[i + 1];
      const ex = q[0] - p[0], ey = (q[1] - p[1]) * scale;
      const px = a - p[0], py = (bb - p[1]) * scale;
      const h = clamp((px * ex + py * ey) / (ex * ex + ey * ey + 1e-12));
      const dx = px - ex * h, dy = py - ey * h;
      const d = dx * dx + dy * dy;
      if (d < best) { best = d; bt = lerp(p[2], q[2], h); sgn = part === "main" ? (dx >= 0 ? 1 : -1) : (dy >= 0 ? 1 : -1); }
    }
    const taper = Math.pow(Math.max(0, Math.sin(Math.PI * clamp(bt, 0.02, 0.98))), 0.7);
    const w = f.w * (0.35 + 0.65 * taper);
    const d = Math.sqrt(best);
    if (d > w * 6) continue;
    halo = Math.max(halo, Math.exp(-((d / (w * 3)) ** 2)) * f.str * taper);
    const k = Math.exp(-((d / w) ** 2)) * f.str * taper;
    dark = Math.max(dark, k);
    if (sgn > 0) light = Math.max(light, Math.exp(-(((d - w * 1.9) / w) ** 2)) * f.str * taper);
  }
  out.dark = dark; out.light = light; out.halo = halo;
}

const fc = { dark: 0, light: 0, halo: 0 };
function paint(part, p, n, a, b) {
  const c = C.green.slice();
  let h = 0; // height for the normal map, metres
  const slow = noise(p, 0.028, 1), slow2 = noise(p, 0.012, 2);
  const grain = noise(p, 0.0011, 4);
  const ragged = noise(p, 0.007, 5) * 0.6 + noise(p, 0.0025, 6) * 0.4;

  if (part === "rim") {
    mix(c, C.rim, 0.8);
    shade(c, 1 + grain * 0.04 + slow2 * 0.04);
    mix(c, C.dirt, smooth(0.0, 0.8, ragged) * 0.35);
    return [c, 0];
  }
  if (part === "hole") {
    const t = clamp((b - 952) / 60);
    const c2 = C.hollow.slice();
    mix(c2, C.dirt, 0.3 + t * 0.35);
    shade(c2, 1.08 - t * 0.38 + grain * 0.05);
    mix(c2, C.dust, smooth(0.0, -1.0, n[1] * -1) * 0.18 * (1 - t));
    return [c2, 0];
  }
  if (part === "sole") {
    shade(c, 0.93 + grain * 0.035 + slow2 * 0.04);
    mix(c, C.dirt, 0.45 + ragged * 0.25);
    return [c, 0];
  }

  const isMain = part === "main";
  const r = isMain ? radiusAt(a) : LR;
  const th = isMain ? b : 0;
  const ath = Math.abs(th);

  // paler belly, throat and underside of the tail, sprayed with a soft edge
  if (isMain) {
    const head = smooth(sAt(16), sAt(17, 0.5), a);
    const edge = lerp(132, 112, head) * D + ragged * 0.07;
    mix(c, C.belly, smooth(edge - 0.2, edge + 0.22, ath));
  } else {
    mix(c, C.belly, smooth(0.2, -0.7, n[2] * HOLES[+part.slice(3)].side) * smooth(0.028, 0.048, p[1] + ragged * 0.004));
  }

  // slow unevenness of old plastic
  shade(c, 1 + slow * 0.055 + slow2 * 0.028);
  c[0] *= 1 + slow2 * 0.012; c[2] *= 1 - slow2 * 0.012;

  // sun-bleached, chalky back
  const up = n[1];
  if (isMain) {
    const reach = smooth(sAt(1), sAt(5), a) * (1 - 0.45 * smooth(sAt(12), sAt(16), a));
    const k = smooth(0.18, 0.95, up + ragged * 0.16 + slow * 0.1) * reach;
    mix(c, C.chalk, k * (0.88 + noise(p, 0.009, 15) * 0.12));
    mix(c, C.chalk, smooth(0.45, 1, up) * (1 - reach) * 0.3);
  } else mix(c, C.chalk, smooth(0.18, 0.95, up) * 0.75);

  // the side that faced the sun is a touch paler
  shade(c, 1 + clamp(n[2]) * 0.025);

  // folds of the skin, dirt held in them
  creases(part, a, b, r, p, fc);
  mix(c, C.dirt, fc.halo * (0.30 + ragged * 0.22));
  mix(c, C.dirt, fc.dark * (0.80 + ragged * 0.18));
  mix(c, C.chalk, fc.light * 0.24);
  h -= fc.dark * 0.0009;
  h += fc.light * 0.00018;
  h += grain * 0.000035 + noise(p, 0.0035, 8) * 0.00009;

  if (isMain) {
    // bite dents: soft hollows, shaded above and catching light below
    for (const m of BITEMARKS) {
      const dx = a - m.s, dy = (Math.abs(b - m.th) > 3 ? 9 : (b - m.th)) * r;
      if (Math.abs(dx) > 0.006 || Math.abs(dy) > 0.006) continue;
      const d = Math.hypot(dx, dy) / m.r;
      if (d > 2.4) continue;
      const bowl = Math.exp(-(d ** 3)) * m.k;
      h -= bowl * 0.0017;
      const upSide = -dy * Math.sign(m.th) / m.r; // + toward the back of the neck
      mix(c, C.dirt, bowl * clamp(0.5 + upSide * 0.4) * 0.82);
      mix(c, C.chalk, Math.exp(-(((d - 1.15) / 0.45) ** 2)) * clamp(-upSide) * 0.5 * m.k);
    }

    // a hairline running up from the break, thinning to nothing
    if (a < 0.024 && Math.abs(b) < 3) {
      const t = a / 0.024;
      const at = (58 * D + noise([a, 0, 0], 0.004, 21) * 0.2 + t * 0.22);
      const d = Math.abs(b - at) * r;
      const k = Math.exp(-((d / (0.00062 * (1 - t * 0.75))) ** 2)) * smooth(1.0, 0.55, t);
      mix(c, C.dirt, k * 0.9);
      mix(c, C.chalk, Math.exp(-(((b - at - 0.0012 / r) * r / 0.0006) ** 2)) * (1 - t) * 0.3);
      h -= k * 0.0005;
    }

    // face
    const eyeS = sAt(17, 0.62), eyeTh = 61 * D;
    const ex = a - eyeS;
    const ey = (eyeTh - ath) * r; // + is up
    if (Math.abs(ex) < 0.009 && Math.abs(ey) < 0.009) {
      const socket = Math.exp(-((Math.hypot(ex / 0.0052, ey / 0.0044)) ** 4));
      mix(c, C.dirt, socket * 0.28);
      const e = Math.hypot(ex / 0.0033, ey / 0.0029);
      const lid = 0.0014 - (ex * ex) * 70; // calm, level upper lid
      const open = smooth(1.12, 0.9, e) * smooth(lid + 0.00035, lid - 0.00035, ey);
      mix(c, C.eye, open * 0.96);
      mix(c, C.dust, smooth(1.0, 0.4, Math.hypot(ex - 0.0010, ey - 0.0002) / 0.00085) * open * 0.75);
      // lid edge and fold above
      mix(c, C.dirt, Math.exp(-(((ey - lid - 0.0002) / 0.0004) ** 2)) * smooth(1.45, 0.8, Math.abs(ex) / 0.0033) * 0.75);
      mix(c, C.chalk, Math.exp(-(((ey - lid - 0.0012) / 0.00055) ** 2)) * smooth(1.3, 0.6, Math.abs(ex) / 0.0033) * 0.35);
      h += socket * 0.0002 + Math.max(0, 1 - e * e) * 0.0008 * (open > 0.3 ? 1 : 0.5);
    }
    // mouth: one quiet closed line, level
    const m0 = sAt(17, 0.75);
    if (a > m0 - 0.002) {
      const t = clamp((a - m0) / (SCAP - m0));
      const line = (105 + 3 * smooth(0, 0.35, t) - 4 * smooth(0.7, 1, t)) * D;
      const d = Math.abs(ath - line) * r;
      const end = smooth(m0 - 0.0015, m0 + 0.004, a);
      const k = Math.exp(-((d / 0.00062) ** 2)) * end;
      mix(c, C.dirt, k * 0.95);
      shade(c, 1 - k * 0.22);
      mix(c, C.chalk, Math.exp(-(((ath - line - 0.0014 / r) * r / 0.0006) ** 2)) * end * 0.22);
      h -= k * 0.0007;
    }
    // nostrils
    {
      const nx = a - sAt(19, 0.75), ny = (ath - 31 * D) * r;
      const d = Math.hypot(nx / 0.0017, ny / 0.0011);
      if (d < 3) {
        const k = Math.exp(-(d ** 4));
        mix(c, C.eye, k * 0.82);
        h -= k * 0.0007;
      }
    }
  } else {
    const n4 = +part.slice(3);
    const ang = a / 1; // radians, 0 = forward
    // toenails on the front of each foot
    for (const at of [-48, 0, 48]) {
      const dx = (ang - at * D) * 0.015, y = p[1];
      const e = Math.hypot(dx / 0.0043, y / 0.0080);
      if (e < 1.5) {
        mix(c, C.dirt, Math.exp(-(((e - 1.08) / 0.16) ** 2)) * 0.55);
        const k = smooth(1.06, 0.88, e);
        const nail = C.nail.slice(); shade(nail, 1 + grain * 0.04 + slow2 * 0.05);
        mix(c, nail, k * 0.9);
        h += k * 0.0005 - Math.exp(-(((e - 1.08) / 0.16) ** 2)) * 0.0003;
      }
    }
    // the scuffed foot: near front, on the side seen
    if (n4 === 2) {
      const dx = (ang - 52 * D) * 0.015, dy = p[1] - 0.0085;
      const d = Math.hypot(dx / 0.0140, dy / 0.0105) + noise(p, 0.0032, 11) * 0.42 + noise(p, 0.0013, 12) * 0.2;
      const k = smooth(1.15, 0.6, d);
      mix(c, C.scuff, k * 0.95);
      // short drag marks, all one way
      const q = [(dx * 0.8 + dy * 0.6) * 0.16, (-dx * 0.6 + dy * 0.8), p[2] * 0.15];
      const drag = smooth(0.25, 0.8, noise(q, 0.00075, 13)) * k;
      mix(c, C.chalk, drag * 0.95);
      mix(c, C.dirt, smooth(0.35, 0.85, noise(q, 0.0007, 14)) * k * 0.4);
      h -= drag * 0.00028;
    }
    // grime round the foot, ragged upper edge
    const y = p[1] + ragged * 0.0045;
    let g = smooth(0.031, 0.002, y) * 0.75 + smooth(0.010, 0.0, y) * 0.22;
    if (n4 === 2) g *= 1 - 0.5 * smooth(1.2, 0.3, Math.hypot((ang - 52 * D) * 0.015 / 0.012, (p[1] - 0.0085) / 0.008));
    mix(c, C.dirt, g * (0.9 + noise(p, 0.0016, 9) * 0.25));
  }
  // grime gathered under the belly and between the legs: the same rule on body and leg
  {
    const under = smooth(0.074, 0.046, p[1] + ragged * 0.008) * smooth(-0.085, -0.055, p[0]) * smooth(0.07, 0.045, p[0]);
    const inward = smooth(0.15, -0.65, n[2] * Math.sign(p[2]));
    mix(c, C.dirt, under * Math.max(smooth(0.3, -0.8, up), inward * 0.8) * (0.55 + slow * 0.15));
  }
  if (isMain) { // the tail lies on the floor: grime along its underside
    mix(c, C.dirt, smooth(0.022, 0.0, p[1] + ragged * 0.006) * 0.7);
  }

  // hands and floors have dulled the lower half
  mix(c, C.dirt, smooth(0.085, 0.02, p[1] + slow * 0.012) * (0.14 + slow2 * 0.06));

  // thin even dust, a little thicker at the back
  const dust = smooth(0.2, 1, up) * (0.07 + 0.10 * smooth(0.02, -0.12, p[0]));
  mix(c, C.dust, dust * (1 + slow * 0.4));

  shade(c, 1 + grain * 0.05);
  return [c, h];
}

// ---------- rasterise the charts and paint ----------
function textures() {
  const N = W * W;
  const col = new Uint8ClampedArray(N * 4), nor = new Uint8ClampedArray(N * 4);
  const height = new Float32Array(N), mask = new Uint8Array(N);
  const ppx = new Float32Array(N), ppy = new Float32Array(N); // metres per texel
  for (const t of tris) {
    const [u0, u1, u2] = t.uv;
    const det = (u1[0] - u0[0]) * (u2[1] - u0[1]) - (u2[0] - u0[0]) * (u1[1] - u0[1]);
    if (Math.abs(det) < 1e-6) continue;
    const P0 = points[t.v[0]], P1 = points[t.v[1]], P2 = points[t.v[2]];
    const e1 = P1.clone().sub(P0), e2 = P2.clone().sub(P0);
    const dx = e1.clone().multiplyScalar((u2[1] - u0[1]) / det).addScaledVector(e2, -(u1[1] - u0[1]) / det).length();
    const dy = e2.clone().multiplyScalar((u1[0] - u0[0]) / det).addScaledVector(e1, -(u2[0] - u0[0]) / det).length();
    const ns = t.v.map((i) => normals.get(nkey(i, t.g)));
    const xs = t.uv.map((u) => u[0]), ys = t.uv.map((u) => u[1]);
    const x0 = Math.max(0, Math.floor(Math.min(...xs) - 1)), x1 = Math.min(W - 1, Math.ceil(Math.max(...xs) + 1));
    const y0 = Math.max(0, Math.floor(Math.min(...ys) - 1)), y1 = Math.min(W - 1, Math.ceil(Math.max(...ys) + 1));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const px = x + 0.5 - u0[0], py = y + 0.5 - u0[1];
        const l1 = (px * (u2[1] - u0[1]) - (u2[0] - u0[0]) * py) / det;
        const l2 = ((u1[0] - u0[0]) * py - px * (u1[1] - u0[1])) / det;
        const l0 = 1 - l1 - l2;
        if (l0 < -1e-4 || l1 < -1e-4 || l2 < -1e-4) continue;
        const o = y * W + x;
        if (mask[o]) continue;
        const p = [
          P0.x * l0 + P1.x * l1 + P2.x * l2,
          P0.y * l0 + P1.y * l1 + P2.y * l2,
          P0.z * l0 + P1.z * l1 + P2.z * l2,
        ];
        const n = [
          ns[0].x * l0 + ns[1].x * l1 + ns[2].x * l2,
          ns[0].y * l0 + ns[1].y * l1 + ns[2].y * l2,
          ns[0].z * l0 + ns[1].z * l1 + ns[2].z * l2,
        ];
        const a = t.q[0][0] * l0 + t.q[1][0] * l1 + t.q[2][0] * l2;
        const b = t.q[0][1] * l0 + t.q[1][1] * l1 + t.q[2][1] * l2;
        const [c, h] = paint(t.part, p, n, a, b);
        col[o * 4] = c[0]; col[o * 4 + 1] = c[1]; col[o * 4 + 2] = c[2]; col[o * 4 + 3] = 255;
        height[o] = h; mask[o] = 1; ppx[o] = dx; ppy[o] = dy;
      }
    }
  }
  // normal map from the height field
  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      const o = y * W + x;
      let nx = 0, ny = 0;
      if (mask[o]) {
        const l = x > 0 && mask[o - 1] ? o - 1 : o, r = x < W - 1 && mask[o + 1] ? o + 1 : o;
        const u = y > 0 && mask[o - W] ? o - W : o, d = y < W - 1 && mask[o + W] ? o + W : o;
        if (r !== l) nx = -(height[r] - height[l]) / ((r - l) * Math.max(ppx[o], 5e-5));
        if (d !== u) ny = -(height[u] - height[d]) / (((d - u) / W) * Math.max(ppy[o], 5e-5));
      }
      const len = Math.hypot(nx, ny, 1);
      nor[o * 4] = 127.5 + (nx / len) * 127.5;
      nor[o * 4 + 1] = 127.5 + (ny / len) * 127.5;
      nor[o * 4 + 2] = 127.5 + (1 / len) * 127.5;
      nor[o * 4 + 3] = 255;
    }
  }
  // bleed the charts outward
  let front = [];
  for (let o = 0; o < N; o++) if (mask[o]) front.push(o);
  for (let step = 0; step < 8; step++) {
    const next = [];
    for (const o of front) {
      const x = o % W;
      for (const q of [x > 0 ? o - 1 : -1, x < W - 1 ? o + 1 : -1, o - W, o + W]) {
        if (q < 0 || q >= N || mask[q]) continue;
        mask[q] = 1;
        for (let i = 0; i < 4; i++) { col[q * 4 + i] = col[o * 4 + i]; nor[q * 4 + i] = nor[o * 4 + i]; }
        next.push(q);
      }
    }
    front = next;
  }
  for (let o = 0; o < N; o++) if (!mask[o]) { col[o * 4] = C.green[0]; col[o * 4 + 1] = C.green[1]; col[o * 4 + 2] = C.green[2]; col[o * 4 + 3] = 255; }

  const make = (data, srgb, name) => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = W;
    cv.getContext("2d").putImageData(new ImageData(data, W, W), 0, 0);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 8;
    tex.name = name;
    return tex;
  };
  return { map: make(col, true, "toy_dinosaur_colour"), normalMap: make(nor, false, "toy_dinosaur_normal") };
}

export default function makeModel() {
  const pos = [], nrm = [], uv = [];
  for (const t of tris) {
    for (let j = 0; j < 3; j++) {
      const p = points[t.v[j]], n = normals.get(nkey(t.v[j], t.g));
      pos.push(p.x, p.y, p.z);
      nrm.push(n.x, n.y, n.z);
      uv.push(t.uv[j][0] / W, 1 - t.uv[j][1] / W);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const mat = new THREE.MeshStandardMaterial({ ...textures(), roughness: 0.68, metalness: 0 });
  mat.name = "old_toy_plastic";
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "dinosaur";
  const g = new THREE.Group();
  g.name = "toy_dinosaur";
  g.add(mesh);
  return g;
}
