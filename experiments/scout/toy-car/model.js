import * as THREE from "three";

// Old die-cast toy saloon, one front wheel gone. Built in millimetres, scaled at the end.
// Front is +z. The wheel is lost from the -x front corner.
const WR = 9.5, WI = 16.6, WO = 23.8, WALL = 15.8, ZF = 34, ZR = -33, YB = 7, ARCH_R = 11.5;
// arch centre height per side and axle; the loose rear axle is set when the car is settled
const CY = { front: { 1: WR, "-1": WR }, rear: { 1: WR, "-1": WR } };
const TW = 512;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mx = (p, s) => V(p.x * s, p.y, p.z);

/* ---------- atlas ---------- */
const PPM = 3;
const REG = {
  top:    { x: 0,   y: 0,   f: p => [(p.z + 60) * PPM, (p.x + 25) * PPM] },
  sideP:  { x: 0,   y: 152, f: p => [(p.z + 60) * PPM, (40 - p.y) * PPM] },
  sideN:  { x: 0,   y: 274, f: p => [(p.z + 60) * PPM, (40 - p.y) * PPM] },
  bottom: { x: 0,   y: 396, f: p => [(p.z + 60) * 2.3, (p.x + 25) * 2.3] },
  front:  { x: 362, y: 0,   f: p => [(p.x + 25) * PPM, (40 - p.y) * PPM] },
  back:   { x: 362, y: 122, f: p => [(p.x + 25) * PPM, (40 - p.y) * PPM] },
};

/* ---------- triangle lists ---------- */
function makeList() {
  const tris = [];
  const tri = (a, b, c, hint, tag, reg, uvf, st) => {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.lengthSq() < 1e-6) return;
    if (n.dot(hint) < 0) { [b, c] = [c, b]; n.negate(); if (st) st = [st[0], st[2], st[1]]; }
    n.normalize();
    if (!reg && !uvf) {
      const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
      if (ay >= ax && ay >= az * 0.95) reg = n.y > 0 ? "top" : "bottom";
      else if (ax >= az) reg = n.x > 0 ? "sideP" : "sideN";
      else reg = n.z > 0 ? "front" : "back";
    }
    const pts = [a, b, c];
    const uv = pts.map(p => {
      if (uvf) return uvf(p);
      const r = REG[reg], q = r.f(p);
      return [r.x + q[0], r.y + q[1]];
    });
    tris.push({ pts, n, tag, uv, st });
  };
  // hint may be a vector or a function of the face centre
  const poly = (P, idx, hint, tag, reg, uvf) => {
    for (const [i, j, k] of idx) {
      const c = P[i].clone().add(P[j]).add(P[k]).divideScalar(3);
      tri(P[i], P[j], P[k], typeof hint === "function" ? hint(c) : hint, tag, reg, uvf);
    }
  };
  // strip between two chains that both run with rising z
  const zip = (A, B, hint, tag, reg) => {
    let i = 0, j = 0;
    while (i < A.length - 1 || j < B.length - 1) {
      const stepA = j >= B.length - 1 || (i < A.length - 1 && A[i + 1].z <= B[j + 1].z);
      if (stepA) { tri(A[i], A[i + 1], B[j], hint, tag, reg); i++; }
      else { tri(A[i], B[j + 1], B[j], hint, tag, reg); j++; }
    }
  };
  return { tris, tri, poly, zip };
}

/* ---------- body: cross-sections along the length, rear to front ---------- */
// [z, then x,y for: wing bulge, wing crest, belt or valley, bonnet or roof shoulder], centre height
const SEC = [
  [-56.5, 17.5, 17,   15.5, 21,   10,   22,    5.5,  22.8,  23],
  [-52.5, 21.5, 19.5, 19,   24.6, 13,   25.8,  7,    27.4,  28],
  [-46,   24,   23,   21,   27,   14.6, 26.4,  8,    29,    29.8],
  [-39.5, 25.6, 25.4, 21.6, 28.8, 15.2, 26.4,  8.6,  29.7,  30.5],
  [-33,   26,   26.4, 21.7, 29.6, 15.6, 26,    9,    29.7,  30.4],
  [-28,   25.6, 25.8, 21.4, 28.6, 15.8, 25,    9.4,  28.2,  28.8],
  [-20,   22.8, 22,   20,   24.8, 16,   25,    12.2, 35.2,  38.4],
  [-8,    21.8, 19.5, 19.4, 23.4, 16.2, 24.8,  12.6, 36.4,  40],
  [7,     21.8, 19.5, 19.4, 23.4, 16,   25,    11.8, 34.8,  38],
  [17.5,  22.6, 20.6, 19.6, 24,   15.4, 25.2,  9.2,  28,    28.8],
  [27.5,  25.5, 24.8, 21.4, 28,   14.6, 26.4,  8.6,  29.8,  30.6],
  [34,    26,   25.8, 21.6, 29,   14.2, 26.8,  8.4,  30.2,  31.2],
  [40.5,  25.5, 24.8, 21.3, 28.2, 13.8, 26.6,  8.2,  29.6,  30.4],
  [47,    23.8, 22.5, 20,   26,   13,   25.6,  7.7,  27.6,  28.4],
  [52.5,  21.5, 20.4, 18,   23.4, 11.6, 23.6,  6.7,  24.8,  25.4],
  [56.5,  17.5, 18,   14.5, 20.6, 9.5,  21,    5.5,  21.6,  22],
];
const NARROW = 0.955;
const ROWS = [1, 3, 5, 7].map(k => SEC.map(c => V(c[k] * NARROW, c[k + 1], c[0])));
ROWS.push(SEC.map(c => V(0, c[9], c[0])));
const DENT = V(4.2, 37.1, -8);
const CAB0 = 5, CAB1 = 8;   // first and last section interval of the cabin
const wingAt = z => {
  const row = ROWS[0], i = Math.max(1, row.findIndex(p => p.z >= z)), a = row[i - 1], b = row[i];
  return a.x + (b.x - a.x) * (z - a.z) / (b.z - a.z);
};
// eight points of a half circle round the wheel, its two ends dropped to the sill
const arch = (zc, cy) => Array.from({ length: 8 }, (_, i) => {
  const a = Math.PI - i / 7 * Math.PI;
  const y = i === 0 || i === 7 ? YB : Math.max(YB, cy + Math.sin(a) * ARCH_R);
  const z = zc + Math.cos(a) * ARCH_R;
  // the lip stays just inside the wing's curve
  return V(i === 0 || i === 7 ? 21.2 : wingAt(z) - (i === 1 || i === 6 ? 0.7 : 0.35), y, z);
});

function buildBody() {
  const L = makeList();
  const UP = V(0, 1, 0);
  const centre = V(0, 18, 0);
  const out = c => V(c.x, c.y - 16, 0).add(V(0, 0.01, 0));
  for (const s of [1, -1]) {
    const side = s > 0 ? "sideP" : "sideN";
    const rows = ROWS.map(r => r.map(p => mx(p, s)));
    rows[4] = ROWS[4].map((p, i) => i === 7 ? DENT.clone() : p.clone());
    const low = [V(16.3, 11, -56.5), ...arch(ZR, CY.rear[s]), ...arch(ZF, CY.front[s]), V(16.3, 10, 56.5)].map(p => mx(p, s));
    // section each lower point leans on, so that no triangle crosses a wheel arch
    const at = [0, 2, 2, 3, 4, 4, 5, 6, 6, 9, 9, 10, 11, 11, 12, 13, 13, 15];
    const P = rows[0];
    const flank = (a, b, c) => L.tri(a, b, c, V(s, 0.1, 0), "side");
    for (let i = 0; i < low.length - 1; i++) {
      let k = at[i];
      const mid = (low[i].z + low[i + 1].z) / 2;
      while (k < at[i + 1] && P[k + 1].z <= mid) { flank(P[k], low[i], P[k + 1]); k++; }
      flank(low[i], low[i + 1], P[k]);
      while (k < at[i + 1]) { flank(P[k], low[i + 1], P[k + 1]); k++; }
    }
    // the curved strips over the top
    for (let j = 0; j < 4; j++) for (let k = 0; k < SEC.length - 1; k++) {
      const a = rows[j][k], b = rows[j][k + 1], c = rows[j + 1][k + 1], d = rows[j + 1][k];
      const cab = j >= 2 && k >= CAB0 && k <= CAB1;
      const tag = j === 0 ? "side" : !cab ? "deck" : j === 2 ? "glassSide" : k === CAB0 ? "rearwin" : k === CAB1 ? "wind" : "roof";
      const hint = j === 0 ? V(s, 0.5, 0) : j === 2 && cab ? V(s, 0.4, 0) : UP;
      const idx = a.distanceTo(c) <= b.distanceTo(d) ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
      // the roof gets one more point across, so it curves instead of peaking
      const roofMid = n => { const e = rows[2 + 1][n], m = rows[4][n]; return V(e.x + (m.x - e.x) * 0.42, e.y + (m.y - e.y) * 0.76, e.z + (m.z - e.z) * 0.42); };
      let list = idx;
      if (j === 3 && k === CAB0) { const m = roofMid(k + 1); list = [[a, b, m], [a, m, d], [m, c, d]]; }
      else if (j === 3 && k === CAB1) { const m = roofMid(k); list = [[a, b, m], [m, b, c], [m, c, d]]; }
      else if (j === 3 && cab) { const m = roofMid(k), o = roofMid(k + 1); list = [[a, b, o], [a, o, m], [m, o, c], [m, c, d]]; }
      for (const [u, v, w] of list) L.tri(u, v, w, hint, tag, tag === "glassSide" ? side : null);
    }
    // wheel wells
    for (const [zc, cy] of [[ZF, CY.front[s]], [ZR, CY.rear[s]]]) {
      const a = arch(zc, cy).map(p => mx(p, s));
      const b = arch(zc, cy).map(p => V(WALL * s, p.y, p.z));
      for (let i = 0; i < 7; i++) {
        const q = [a[i], a[i + 1], b[i + 1], b[i]];
        L.poly(q, [[0, 1, 2], [0, 2, 3]], c => V(0, YB - 4 - c.y, zc - c.z), "well", "bottom");
      }
      L.poly(b, THREE.ShapeUtils.triangulateShape(b.map(p => new THREE.Vector2(p.z, p.y)), []), V(s, 0, 0), "wellwall", side);
    }
  }
  // round upright nose and tail, each drawn up to one point like the end of a loaf
  for (const [k, z, y, tag, reg] of [[SEC.length - 1, 58.8, 17, "nose", "front"], [0, -58.6, 18, "tail", "back"]]) {
    const lowP = k ? V(16.3, 10, 56.5) : V(16.3, 11, -56.5);
    const half = [lowP, ...ROWS.map(r => r[k])];
    const ring = [...half, ...half.slice(0, 5).reverse().map(p => mx(p, -1))];
    const tip = V(0, y, z);
    for (let i = 0; i < ring.length; i++) L.tri(ring[i], ring[(i + 1) % ring.length], tip, V(0, 0, k ? 1 : -1), tag, reg);
  }
  // base plate, notched round the wells
  const e = ARCH_R;
  const half = [[16.3, -56.5, 11], [21.2, ZR - e], [WALL, ZR - e], [WALL, ZR + e], [21.2, ZR + e],
    [21.2, ZF - e], [WALL, ZF - e], [WALL, ZF + e], [21.2, ZF + e], [16.3, 56.5, 10]];
  const outline = [...half.map(([x, z, y]) => V(x, y ?? YB, z)), ...half.slice().reverse().map(([x, z, y]) => V(-x, y ?? YB, z))];
  L.poly(outline, THREE.ShapeUtils.triangulateShape(outline.map(p => new THREE.Vector2(p.x, p.z)), []), V(0, -1, 0), "base", "bottom");

  // lamps: shallow eight-sided domes, their rims laid on the curve of the nose
  const nose = L.tris.filter(t => t.tag === "nose");
  const zAt = (x, y) => {
    for (const { pts: [a, b, c] } of nose) {
      const den = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
      const u = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / den;
      const v = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / den;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) return a.z * u + b.z * v + c.z * (1 - u - v);
    }
    return 56.5;
  };
  for (const s of [1, -1]) {
    const cx = 11.6 * s, cy = 17, ring = [];
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) / 8 * Math.PI * 2;
      const x = cx + Math.cos(a) * 3.4, y = cy + Math.sin(a) * 3.4;
      ring.push(V(x, y, zAt(x, y) + 0.15));
    }
    const tip = V(cx, cy, zAt(cx, cy) + 2.2);
    const uvf = p => [402 + (p.x - cx) * 6, 476 - (p.y - cy) * 6];
    for (let i = 0; i < 8; i++) L.tri(ring[i], ring[(i + 1) % 8], tip, V(0, 0, 1), "lamp", null, uvf);
  }
  // the bare front axle
  const ax = 1.5, x0 = WALL, x1 = 23.2;
  const q = x => [V(-x, WR + ax, ZF), V(-x, WR, ZF + ax), V(-x, WR - ax, ZF), V(-x, WR, ZF - ax)];
  const a = q(x0), b = q(x1);
  const auv = p => [440 + (-p.x - x0) * 8, 470 + (p.y - WR) * 6 + (p.z - ZF) * 3];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    L.poly([a[i], a[j], b[j], b[i]], [[0, 1, 2], [0, 2, 3]], c => V(0, c.y - WR, c.z - ZF), "axle", null, auv);
  }
  L.poly(b, [[0, 1, 2], [0, 2, 3]], V(-1, 0, 0), "axleEnd", null, p => [500 + (p.z - ZF) * 4, 470 + (p.y - WR) * 4]);
  return L.tris;
}

// a thin three-sided bar wrapping the corners; e = +1 front, -1 rear
function buildBumper(e) {
  const L = makeList();
  const bu = (x, y) => [362 + (x + 25) * PPM, 414 + y * PPM];
  // x and z of the back edge, then of the front edge
  const right = e > 0 ? [[19.4, 49.6, 20.8, 50], [16.2, 56.2, 17.7, 58], [8.6, 57.2, 9.4, 59.4]] : [[19.4, 49.6, 20.8, 50], [16, 56.2, 17.5, 58.2]];
  const mid = e > 0 ? [[0, 57.8, 0, 60]] : [];
  const path = [...right.map(([a, b, c, d]) => [-a, b, -c, d]), ...mid, ...right.slice().reverse()];
  const ring = path.map(([xb, zb, xf, zf]) => [V(xb, 14.2, zb * e), V(xf, 12.7, zf * e), V(xb, 11.2, zb * e)]);
  const tag = e > 0 ? "bumpF" : "bumpR";
  const N = ring.length - 1;
  for (let i = 0; i < N; i++) {
    const a = ring[i], b = ring[i + 1];
    const face = (j, k, hint, v0, v1) => {
      const P = [a[j], a[k], b[k], b[j]];
      const uvf = p => bu(p.x, p === a[j] || p === b[j] ? v0 : v1);
      L.poly(P, [[0, 1, 2], [0, 2, 3]], hint, tag, null, uvf);
    };
    const out = V((a[1].x + b[1].x) / 40, 0, e);
    face(0, 1, out.clone().setY(1.2), 0, 5);
    face(1, 2, out.clone().setY(-1.2), 5, 10);
    face(2, 0, out.clone().negate(), 10, 14);
  }
  for (const [r, sx] of [[ring[0], -1], [ring[N], 1]])
    L.poly(r, [[0, 1, 2]], V(sx, 0, -e * 0.5), "bumpCap", null, p => bu(p.z * 0.2, p.y * 0.3));
  return L.tris;
}

// wheel about its own centre; s = which side it is on
function buildWheel(s) {
  const L = makeList(), N = 14;
  const xi = WI * s, xo = WO * s;
  const ring = x => Array.from({ length: N }, (_, i) => {
    const a = (i + 0.5) / N * Math.PI * 2;
    return V(x, Math.sin(a) * WR * 1.01, Math.cos(a) * WR * 1.01);
  });
  const a = ring(xi), b = ring(xo);
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const uvf = p => {
      const k = (p === a[i] || p === b[i]) ? i : i + 1;
      return [362 + k / N * 148, 312 + Math.abs(p.x - xi) * 3.5];
    };
    L.poly([a[i], a[j], b[j], b[i]], [[0, 1, 2], [0, 2, 3]], c => V(0, c.y, c.z), "tread", null, uvf);
  }
  const fan = [];
  // zig-zag cap, no centre point and no slivers
  let lo = 0, hi = N - 1, t = false;
  while (hi - lo > 1) {
    if (!t) { fan.push([lo, lo + 1, hi]); lo++; } else { fan.push([lo, hi - 1, hi]); hi--; }
    t = !t;
  }
  L.poly(b, fan, V(s, 0, 0), "hub", null, p => [394 + p.z * -s * 3.2, 276 - p.y * 3.2]);
  L.poly(a, fan, V(-s, 0, 0), "hubIn", null, p => [462 + p.z * s * 3.2, 276 - p.y * 3.2]);
  return L.tris;
}

/* ---------- paint ---------- */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (a, b, d) => hash(i + a, j + b, k + d);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
           l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const segD = (p, a, b) => {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z;
  const t = clamp(((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / (abx * abx + aby * aby + abz * abz));
  return Math.hypot(p.x - a.x - abx * t, p.y - a.y - aby * t, p.z - a.z - abz * t);
};
const d2 = (u, v, line) => {
  let d = 1e9;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i], [bx, by] = line[i + 1];
    const abx = bx - ax, aby = by - ay, t = clamp(((u - ax) * abx + (v - ay) * aby) / (abx * abx + aby * aby));
    d = Math.min(d, Math.hypot(u - ax - abx * t, v - ay - aby * t));
  }
  return d;
};

const GREEN = [48, 69, 54], PALE = [76, 95, 78], METAL = [114, 115, 108], DIRT = [66, 60, 49], DUST = [146, 145, 137];

// wear edges, each [from, to, width, strength]: wing tops and roof edge only
const EDGES = [];
for (const s of [1, -1]) {
  const run = (pts, w, k) => { for (let i = 0; i < pts.length - 1; i++) EDGES.push([mx(pts[i], s), mx(pts[i + 1], s), w[i], k]); };
  run(ROWS[1].slice(1, 7), [0.4, 1.0, 1.35, 1.1, 0.6], 1);
  run(ROWS[1].slice(9, 15), [0.5, 1.2, 1.35, 1.2, 0.7], 1);
  run(ROWS[3].slice(6, 9), [0.9, 0.9], 0.9);
  EDGES.push([mx(ROWS[3][8], s), ROWS[4][8], 0.75, 0.85], [mx(ROWS[3][6], s), ROWS[4][6], 0.65, 0.8]);
}

const DOORS = [
  [[15.6, 23.2], [16, 12.5], [14, 10], [-5, 10], [-5.6, 23.2]],
  [[-5.4, 10], [-16.5, 10], [-20.5, 16], [-21.8, 22.5]],
];

function paint(p, tag, px, py, st) {
  const slow = noise(p.x / 13 + 7, p.y / 13, p.z / 13) - 0.5;
  const med = noise(p.x / 5, p.y / 5 + 3, p.z / 5) - 0.5;
  const fine = noise(p.x / 1.3, p.y / 1.3, p.z / 1.3);
  const tiny = noise(p.x / 0.6 + 9, p.y / 0.6, p.z / 0.6);
  const grain = (hash(px >> 1, py >> 1, 5) - 0.5) * 0.06 + (hash(px, py, 11) - 0.5) * 0.045;

  // faded green, palest on top and on the sunny side
  const sun = clamp(smooth(20, 38, p.y) * 0.7 + smooth(0, 25, p.x) * 0.3 + slow * 0.9);
  let c = mix(GREEN, PALE, sun * 0.75);
  c = c.map(v => v * (1 + slow * 0.13 + med * 0.07));

  const rub = (d, w, k) => {
    const run = noise(p.x / 6 + 31, p.y / 6, p.z / 6);      // swells and dies away along the edge
    const wob = w * (0.45 + 0.9 * smooth(0.22, 0.8, run) + fine * 0.5 + med * 0.6 - 0.25) + (tiny - 0.5) * 0.9;
    k *= 0.65 + 0.35 * smooth(0.2, 0.55, run);
    const a = (1 - smooth(wob - 0.35, wob + 0.55, d)) * k;
    // thin dim edge where the paint ends
    const rim = (1 - smooth(0, 0.7, Math.abs(d - wob - 0.55))) * k;
    c = mix(c, [34, 44, 36], rim * 0.18);
    c = mix(c, mix(METAL, [88, 84, 74], clamp(med * 2.4 + 0.45)), a * (0.72 + 0.28 * smooth(0.25, 0.6, med + fine * 0.5)));
  };
  const line = (d, dirt = 1) => {
    const halo = (1 - smooth(0.2, 1.3 + med * 1.4, d)) * (0.45 + fine * 0.55);
    c = mix(c, DIRT, halo * 0.45 * dirt);
    c = mix(c, [28, 36, 29], (1 - smooth(0.05, 0.45, d)) * 0.45 * (0.5 + 0.5 * dirt));
  };
  const glass = (inside) => {      // inside > 0 is within the pane, in mm
    const frame = 1 - smooth(0.25, 0.95, Math.abs(inside + 0.55));
    c = mix(c, [104, 114, 98], frame * 0.3);
    if (inside > -0.3) {
      let g = [31, 39, 41];
      const sh = (p.z * 0.55 + p.x * 0.8 + p.y * 1.25);
      g = mix(g, [72, 85, 86], (smooth(36, 40, sh) - smooth(43, 49, sh)) * 0.55);
      g = mix(g, [92, 92, 82], clamp((1 - smooth(0, 2.6 + med * 3, inside)) * (0.3 + fine * 0.3) * (p.y < 31 ? 1 : 0.35)));
      c = mix(c, g.map(v => v * (1 + slow * 0.1)), smooth(-0.3, 0.35, inside));
    }
  };

  if (tag === "tread" || tag === "hub" || tag === "hubIn") {
    c = [58, 60, 59].map(v => v * (1 + slow * 0.2 + med * 0.14));
    if (tag === "tread") {
      const v = (py - 312) / 3.5;             // mm across the tread
      c = mix(c, [108, 105, 94], clamp((0.3 + med) * smooth(0.35, 0.8, fine)) * 0.45);
      c = mix(c, [30, 31, 31], (1 - smooth(0.2, 0.8, Math.abs(v - 3.9))) * 0.7);
      c = mix(c, [92, 93, 90], (1 - smooth(0.2, 0.9, Math.min(v - 0.3, 7.4 - v))) * 0.5);
    } else {
      const u = (px + 0.5 - (tag === "hub" ? 394 : 462)) / 3.2, v = (py + 0.5 - 276) / 3.2;
      const r = Math.hypot(u, v), lit = (-v) / (r || 1);
      c = mix(c, [96, 97, 91], (1 - smooth(4.6, 5.0, r)) * 0.8);
      c = mix(c, [27, 28, 28], (1 - smooth(0.2, 0.8, Math.abs(r - 5.2))) * 0.85);
      c = mix(c, [128, 128, 120], (1 - smooth(0.2, 0.8, Math.abs(r - 8))) * 0.35);
      c = mix(c, DIRT, (1 - smooth(0.3, 1.6 + med * 2, Math.abs(r - 4.2))) * 0.5);
      c = mix(c, [30, 31, 30], (1 - smooth(1.7, 2.2, r)) * 0.8);
      c = mix(c, lit > 0.3 ? [146, 143, 132] : [112, 108, 98], 1 - smooth(1.1, 1.5, r));
    }
  } else if (tag === "axle" || tag === "axleEnd") {
    c = [138, 134, 122].map(v => v * (1 + med * 0.25));
    c = mix(c, [96, 74, 56], clamp((1 - smooth(18, 21.5 + fine * 2, p.x)) * 0.9 + (fine - 0.6)));
    if (tag === "axleEnd") c = mix([160, 156, 142], [90, 80, 66], smooth(0.6, 1.3, Math.hypot(p.y - WR, p.z - ZF)));
  } else if (tag === "lamp") {
    const r = Math.hypot(Math.abs(p.x) - 11.6, p.y - 17);
    c = mix([186, 184, 164], [150, 150, 138], smooth(0, 2.3, r));
    c = mix(c, [224, 222, 204], (1 - smooth(0.3, 1.1, Math.hypot(Math.abs(p.x) - 11, p.y - 17.9))) * 0.8);
    c = mix(c, [42, 46, 40], (1 - smooth(0.15, 0.55, Math.abs(r - 2.4))) * 0.75);
    c = mix(c, mix(METAL, DIRT, clamp(0.3 - med * 2)), smooth(2.45, 2.8, r));
  } else if (tag.startsWith("bump")) {
    const v = (py - 414) / PPM;
    c = METAL.map(x => x * 0.86 * (1 + slow * 0.2 + med * 0.12));
    c = mix(c, [86, 82, 71], clamp(med * 2.2 + 0.25) * 0.55);
    c = mix(c, DIRT, clamp(smooth(5.5, 9.5, v) * 0.65 + (1 - smooth(0.1, 1.4, Math.abs(v - 0.2))) * 0.35));
  } else if (tag === "base" || tag === "well" || tag === "wellwall") {
    c = tag === "base" ? [84, 85, 78] : [47, 53, 45];
    c = c.map(v => v * (1 + slow * 0.2 + med * 0.14));
    c = mix(c, [112, 108, 96], smooth(0.45, 0.8, fine * 0.5 + med + 0.25) * (tag === "base" ? 0.18 : 0.3));
    if (tag === "base") {
      for (const z of [-50, 49]) {
        const r = Math.hypot(p.x, p.z - z);
        c = mix(c, [130, 128, 116], 1 - smooth(1.8, 2.4, r));
        c = mix(c, [36, 36, 32], (1 - smooth(0.2, 0.8, Math.abs(r - 2.6))) * 0.8);
      }
      const d = Math.abs(d2(p.x, p.z, [[-11, -38], [11, -38], [11, 38], [-11, 38], [-11, -38]]));
      line(d, 0.6);
    } else if (tag === "wellwall") {
      const r = Math.hypot(p.z - (p.z > 0 ? ZF : ZR), p.y - WR);
      c = mix(c, [104, 100, 88], (1 - smooth(1.8, 3.4 + fine, r)) * 0.7);
      c = mix(c, [24, 25, 22], (1 - smooth(1.4, 2.0, r)) * 0.8);
    }
  } else {
    // ---- painted shell ----
    for (const [a, b, w, k] of EDGES) {
      const d = segD(p, a, b);
      if (d < 4.5) rub(d, w, k);
    }
    if (tag === "side") {
      const { z, y } = p;
      for (const l of DOORS) {
        const d = d2(z, y, l);
        c = mix(c, [106, 122, 102], (1 - smooth(0.15, 0.55, d2(z - 0.6, y + 0.4, l))) * 0.3);
        line(d);
      }
      // handles
      for (const hz of [-1.6, -18]) {
        c = mix(c, [30, 34, 28], 1 - smooth(0.3, 0.8, d2(z, y + 0.75, [[hz, 18], [hz + 3.4, 18]])));
        c = mix(c, [144, 146, 134], 1 - smooth(0.35, 0.8, d2(z, y, [[hz, 18], [hz + 3.4, 18]])));
      }
      // arch lips
      const sd = p.x > 0 ? 1 : -1;
      for (const [zc, cy] of [[ZF, CY.front[sd]], [ZR, CY.rear[sd]]]) {
        const d = d2(z, y, arch(zc, cy).map(q => [q.z, q.y]));
        c = mix(c, [24, 30, 25], (1 - smooth(0.2, 0.9, d)) * 0.5);
        c = mix(c, [104, 120, 100], (1 - smooth(0.2, 0.8, Math.abs(d - 1.4))) * 0.3);
      }
    }
    if (tag === "deck") {
      const hood = [[10.5, 20], [8.5, 49], [0, 51]], boot = [[0, -49.5], [9.5, -48], [11, -32.5], [0, -32]];
      for (const l of [hood, boot]) {
        const d = d2(Math.abs(p.x), p.z, l);
        c = mix(c, [108, 124, 104], (1 - smooth(0.15, 0.55, d2(Math.abs(p.x) - 0.6, p.z, l))) * 0.25);
        line(d, 0.35);
      }
      // grime at the foot of the windows
      const foot = Math.min(Math.abs(p.z - 18), Math.abs(p.z + 28.5));
      if (Math.abs(p.x) < 16.5) c = mix(c, DIRT, (1 - smooth(0.5, 3.5 + med * 4, foot)) * 0.5);
    }
    // glass: signed distance into each pane, rounded at the corners
    const pane = (du, dv) => {
      const rad = 2, qx = rad - du, qy = rad - dv;
      glass(qx > 0 && qy > 0 ? rad - Math.hypot(qx, qy) : Math.min(du, dv));
    };
    if (tag === "glassSide") {
      const { z, y } = p;
      const front = ((15.5 - z) * 8.4 - (y - 25.8) * 7.6) / 11.3;
      const back = ((z + 26.8) * 8.2 - (y - 25.8) * 6) / 10.2;
      pane(Math.min(front, back, Math.abs(z + 6.5) - 1.1), Math.min(y - 25.9, 34.2 - y));
    }
    if (tag === "wind" || tag === "rearwin") {
      const front = tag === "wind", z = p.z;
      const t = clamp(front ? (17.5 - z) / 10.5 : (z + 28) / 8);
      const edge = 8.9 + 2.6 * t;
      const len = front ? 13.5 : 11.5;
      pane(edge - Math.abs(p.x) - (front ? 1.2 : 2.2), Math.min(t * len - (front ? 1.5 : 2.4), (1 - t) * len - 1.2));
    }
    if (tag === "roof") {
      const r = Math.hypot(p.x - DENT.x, (p.z - DENT.z) * 0.85);
      c = mix(c, [40, 52, 42], (1 - smooth(0.5, 7.5, r + med * 3)) * 0.55);
      c = mix(c, DUST, (1 - smooth(0.3, 2.6, r + (fine - 0.5) * 2)) * 0.16);
    }
    if (tag === "nose") {
      const ax = Math.abs(p.x), y = p.y;
      const qx = ax - 5.2, qy = Math.abs(y - 18) - 0.9;
      const sd = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 1.9;
      c = mix(c, [136, 137, 126], 1 - smooth(0.3, 0.8, Math.abs(sd - 0.2)));
      if (sd < 0) {
        const bar = Math.abs((((y - 13.3) % 2.05) + 2.05) % 2.05 - 1.02);
        const g = mix([30, 34, 30], [126, 127, 116], 1 - smooth(0.25, 0.65, bar));
        c = mix(c, mix(g, DIRT, clamp(med * 2 + 0.3) * 0.4), smooth(0, 0.5, -sd));
      }
      c = mix(c, [136, 137, 126], (1 - smooth(0.3, 0.7, ax)) * (sd < 0 ? 0.9 : 0));
      const rl = Math.hypot(ax - 11.6, y - 17);
      c = mix(c, DIRT, (1 - smooth(3.4, 5 + med * 2, rl)) * 0.6);
    }
    if (tag === "tail") {
      const ax = Math.abs(p.x), y = p.y;
      const r = Math.hypot((ax - 12) * 1.3, y - 18);
      c = mix(c, [126, 128, 116], 1 - smooth(3.0, 3.5, r));
      c = mix(c, [124, 68, 56], 1 - smooth(2.1, 2.5, r));
      c = mix(c, [164, 112, 98], (1 - smooth(0.2, 1, Math.hypot(ax - 11.6, y - 18.8))) * 0.6);
      c = mix(c, [140, 141, 128], 1 - smooth(0.35, 0.8, d2(p.x, y, [[-3, 20.3], [3, 20.3]])));
      line(d2(p.x, y, [[-8.5, 22], [-7.5, 14.5], [7.5, 14.5], [8.5, 22]]), 0.4);
    }
    // dirt round the foot, thin dust at the back
    c = mix(c, DIRT, (1 - smooth(6.5, 12 + med * 7 + (fine - 0.5) * 3, p.y)) * (tag === "nose" ? 0.3 : 0.55));
    const haze = clamp(smooth(-20, -56, p.z) * 0.16 + (tag === "roof" || tag === "deck" ? 0.04 : 0) + slow * 0.06);
    c = mix(c, DUST, haze);
  }
  return c.map(v => clamp(v * (1 + grain), 0, 255));
}

function bake(lists) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TW;
  const g = cv.getContext("2d");
  const img = g.createImageData(TW, TW);
  const D = img.data, mask = new Uint8Array(TW * TW);
  for (let i = 0; i < TW * TW; i++) D.set([66, 80, 68, 255], i * 4);
  const P = V(0, 0, 0);
  for (const pass of [0, 1]) for (const tris of lists) for (const t of tris) {
    const [[ax, ay], [bx, by], [cx, cy]] = t.uv;
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(den) < 1e-6) continue;
    const M = pass ? 0 : 2.5;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - M)), x1 = Math.min(TW - 1, Math.ceil(Math.max(ax, bx, cx) + M));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - M)), y1 = Math.min(TW - 1, Math.ceil(Math.max(ay, by, cy) + M));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5, i = y * TW + x;
      let u = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den;
      let v = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den;
      let w = 1 - u - v;
      const inside = u >= -1e-4 && v >= -1e-4 && w >= -1e-4;
      if (pass) { if (!inside) continue; }
      else {
        if (inside || mask[i]) continue;
        u = Math.max(u, 0); v = Math.max(v, 0); w = Math.max(w, 0);
        const s = u + v + w; u /= s; v /= s; w /= s;
        const qx = u * ax + v * bx + w * cx, qy = u * ay + v * by + w * cy;
        if (Math.hypot(qx - px, qy - py) > M) continue;
        mask[i] = 1;
      }
      const [a, b, c] = t.pts;
      P.set(a.x * u + b.x * v + c.x * w, a.y * u + b.y * v + c.y * w, a.z * u + b.z * v + c.z * w);
      const st = t.st && [0, 1, 2].map(k => t.st[0][k] * u + t.st[1][k] * v + t.st[2][k] * w);
      const col = paint(P, t.tag, x, y, st);
      D[i * 4] = col[0]; D[i * 4 + 1] = col[1]; D[i * 4 + 2] = col[2];
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------- meshes ---------- */
function geometry(tris, centre) {
  const key = p => `${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`;
  const at = new Map();
  for (const t of tris) t.pts.forEach((p, i) => {
    const e = t.pts[(i + 1) % 3].clone().sub(p), f = t.pts[(i + 2) % 3].clone().sub(p);
    const k = key(p);
    if (!at.has(k)) at.set(k, []);
    at.get(k).push({ t, ang: e.angleTo(f) });
  });
  const pos = [], nor = [], uv = [];
  const hard = Math.cos(THREE.MathUtils.degToRad(47));
  const groups = { side: "skin", deck: "skin", nose: "skin", tail: "skin", roof: "cabin", glassSide: "cabin", wind: "cabin", rearwin: "cabin" };
  for (const t of tris) t.pts.forEach((p, i) => {
    const n = V(0, 0, 0);
    const flat = t.tag === "bumpCap" || t.tag === "axle" || t.tag === "well" || t.tag === "wellwall";
    const mine = groups[t.tag];
    if (flat) n.copy(t.n);
    else for (const o of at.get(key(p))) if (mine ? groups[o.t.tag] === mine : o.t.n.dot(t.n) > hard) n.addScaledVector(o.t.n, o.ang);
    n.normalize();
    pos.push(p.x - centre.x, p.y - centre.y, p.z - centre.z);
    nor.push(n.x, n.y, n.z);
    uv.push(t.uv[i][0] / TW, 1 - t.uv[i][1] / TW);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

// Rest on the near front wheel, the bare corner opposite and the loose rear axle, which stays level.
function settle() {
  const pts = tris => tris.flatMap(t => t.pts);
  const front = pts(buildWheel(1)).map(p => V(p.x, p.y + WR, p.z + ZF));
  const rear = [1, -1].flatMap(s => pts(buildWheel(s)));
  const corner = [ZF + ARCH_R, ZF - ARCH_R, ZR + ARCH_R, ZR - ARCH_R].map(z => V(-21.2, YB, z));
  corner.push(V(-16.3, 10, 56.5), V(-16.3, 11, -56.5));
  const quat = (r, t) => new THREE.Quaternion().setFromEuler(new THREE.Euler(t, 0, r, "XYZ"));
  const Z = V(0, 0, 1);
  const level = (p, r) => p.clone().applyAxisAngle(Z, -r).add(V(0, WR, ZR));
  const low = (list, q) => Math.min(...list.map(p => p.clone().applyQuaternion(q).y));
  const gap = (r, t) => {
    const q = quat(r, t), f = low(front, q);
    return [low(corner, q) - f, low(rear.map(p => level(p, r)), q) - f];
  };
  let r = 0, t = 0;
  for (let n = 0; n < 40; n++) {
    const e = gap(r, t), h = 1e-4, er = gap(r + h, t), et = gap(r, t + h);
    const a = (er[0] - e[0]) / h, b = (et[0] - e[0]) / h, c = (er[1] - e[1]) / h, d = (et[1] - e[1]) / h;
    const det = a * d - b * c;
    if (Math.abs(det) < 1e-9) break;
    r -= 0.5 * (e[0] * d - b * e[1]) / det;
    t -= 0.5 * (a * e[1] - e[0] * c) / det;
  }
  const q = quat(r, t);
  return { r, q, lift: -low(front, q) };
}

export default function make() {
  const { r, q, lift } = settle();
  const axle = new THREE.Vector3(0, 0, 1);
  for (const s of [1, -1]) CY.rear[s] = WR - s * Math.sin(r) * (WI + WO) / 2;
  const body = buildBody();
  const wheels = [
    { name: "wheel_front", s: 1, z: ZF, roll: 0 },
    { name: "wheel_rear_left", s: 1, z: ZR, roll: -r },
    { name: "wheel_rear_right", s: -1, z: ZR, roll: -r },
  ].map(w => {
    const move = p => p.clone().applyAxisAngle(axle, w.roll).add(V(0, WR, w.z));
    // paint each wheel where it sits
    return { ...w, tris: buildWheel(w.s), move };
  });
  const bumpers = [buildBumper(1), buildBumper(-1)];
  const tex = bake([body, ...bumpers, ...wheels.map(w => w.tris.map(t => ({ ...t, pts: t.pts.map(p => V(p.x, p.y + WR, p.z + w.z)) })))]);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.2 });

  const bodyMesh = new THREE.Mesh(geometry(body, V(0, 0, 0)), mat);
  bodyMesh.name = "body";
  const meshes = wheels.map(w => {
    const m = new THREE.Mesh(geometry(w.tris, V(0, 0, 0)), mat);
    m.geometry.applyQuaternion(new THREE.Quaternion().setFromAxisAngle(axle, w.roll));
    m.geometry.translate(0, WR, w.z);
    m.name = w.name;
    return m;
  });

  const bars = bumpers.map((tris, i) => {
    const m = new THREE.Mesh(geometry(tris, V(0, 0, 0)), mat);
    m.name = i ? "bumper_rear" : "bumper_front";
    return m;
  });

  const minY = mesh => {
    const a = mesh.geometry.attributes.position;
    let m = 1e9;
    for (let i = 0; i < a.count; i++) m = Math.min(m, a.getY(i));
    return m;
  };
  const all = [bodyMesh, ...meshes, ...bars];
  for (const m of all) { m.geometry.applyQuaternion(q); m.geometry.translate(0, lift, 0); }
  const floor = Math.min(...all.map(minY));
  const box = new THREE.Box3();
  for (const m of all) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
  const mid = box.getCenter(V(0, 0, 0));
  const group = new THREE.Group();
  group.name = "toy_car";
  for (const m of all) {
    m.geometry.translate(-mid.x, -floor, -mid.z);
    m.geometry.scale(0.001, 0.001, 0.001);
    m.geometry.computeBoundingBox();
    m.geometry.computeBoundingSphere();
    group.add(m);
  }
  return group;
}
