import * as THREE from "three";

// A hollow moulded plastic lawn deer, long left in an overgrown yard.
// Built along +X (head), then turned three quarters to face the viewer.

const TEX = 1024;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- mesh builder
const P = [];               // welded positions
let F = [];                 // faces {v:[a,b,c], tag, sm, mesh}
const add = (p) => P.push(p.clone()) - 1;
const tri = (a, b, c, tag, mesh = "deer", sm = "skin") => F.push({ v: [a, b, c], tag, mesh, sm });
const quad = (a, b, c, d, tag, mesh, sm) => {
  // split on the shorter diagonal
  if (P[a].distanceTo(P[c]) <= P[b].distanceTo(P[d])) { tri(a, b, c, tag, mesh, sm); tri(a, c, d, tag, mesh, sm); }
  else { tri(a, b, d, tag, mesh, sm); tri(b, c, d, tag, mesh, sm); }
};
// ring of n points: angle 0 along e1, a quarter turn along e2 (e1 x e2 = loft direction)
const ring = (c, e1, e2, r1, r2, n) => Array.from({ length: n }, (_, j) => {
  const a = (j / n) * Math.PI * 2;
  return add(c.clone().addScaledVector(e1, r1 * Math.cos(a)).addScaledVector(e2, r2 * Math.sin(a)));
});
const band = (A, B, tag, mesh, sm) => {
  const n = A.length;
  for (let j = 0; j < n; j++) quad(A[j], A[(j + 1) % n], B[(j + 1) % n], B[j], tag, mesh, sm);
};
// flat cap without a centre point; "end" = cap at the far end of a loft
const cap = (R, end, tag, mesh, sm) => {
  const r = end ? R : [...R].reverse();
  // loft uses j->j+1 on its first ring and j+1->j on its last
  let lo = 1, hi = r.length - 1;
  const t = [];
  t.push([r[0], r[1], r[hi]]);
  while (hi - lo > 1) {
    t.push([r[lo], r[lo + 1], r[hi]]); lo++;
    if (hi - lo > 1) { t.push([r[lo], r[hi - 1], r[hi]]); hi--; }
  }
  for (const [a, b, c] of t) tri(a, b, c, tag, mesh, sm);
};

// open a hole in a grid of quads and return the loop whose edges a stitch must use
const cut = (faces) => {
  const set = new Set(faces);
  F = F.filter((f) => !set.has(f));
  const dir = new Map();
  for (const f of faces) for (let k = 0; k < 3; k++) dir.set(f.v[k] + "," + f.v[(k + 1) % 3], [f.v[k], f.v[(k + 1) % 3]]);
  // boundary edges of the removed patch, in the removed faces' own direction
  const next = new Map();
  for (const [, [a, b]] of dir) if (!dir.has(b + "," + a)) next.set(a, b);
  const start = next.keys().next().value;
  const loop = [start];
  for (let v = next.get(start); v !== start; v = next.get(v)) loop.push(v);
  return loop;
};
// stitch two loops; the band uses edges Ploop[k]->[k+1] and Q[m]->[m+1]
const stitch = (A, Q, tag, mesh = "deer", sm = "skin") => {
  const B0 = [...Q].reverse();
  const n = A.length, m = B0.length;
  let best = null;
  for (let s = 0; s < m; s++) {
    const B = B0.map((_, i) => B0[(i + s) % m]);
    const D = (i, j) => P[A[i % n]].distanceTo(P[B[j % m]]);
    const cost = Array.from({ length: n + 1 }, () => Array(m + 1).fill(Infinity));
    const from = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
    cost[0][0] = D(0, 0);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      if ((i === n && j === 0) || (i === 0 && j === m)) continue;   // would repeat the first diagonal
      if (i && cost[i - 1][j] + D(i, j) < cost[i][j]) { cost[i][j] = cost[i - 1][j] + D(i, j); from[i][j] = 1; }
      if (j && cost[i][j - 1] + D(i, j) < cost[i][j]) { cost[i][j] = cost[i][j - 1] + D(i, j); from[i][j] = 2; }
    }
    // no diagonal may be used twice (it would fold the band onto itself)
    const seen = new Set();
    let i = n, j = m, ok = true;
    while (i || j) {
      const key = (i % n) + "," + (j % m);
      if (seen.has(key)) ok = false;
      seen.add(key);
      if (from[i][j] === 1) i--; else j--;
    }
    if (ok && (!best || cost[n][m] < best.c)) best = { c: cost[n][m], B, from };
  }
  const { B, from } = best;
  let i = n, j = m;
  while (i || j) {
    if (from[i][j] === 1) { tri(A[(i - 1) % n], A[i % n], B[j % m], tag, mesh, sm); i--; }
    else { tri(B[j % m], B[(j - 1) % m], A[i % n], tag, mesh, sm); j--; }
  }
};

// ---------------------------------------------------------------- body
const X = V3(1, 0, 0), Y = V3(0, 1, 0), Z = V3(0, 0, 1);
// One skin from rump to the back of the head, drawn from the side outline of a real buck:
// each row is a point on the back line, the point under it, and the half width there.
const BODY = [ // back x, back y, under x, under y, half width
  [-0.298, 0.574, -0.304, 0.505, 0.044],
  [-0.268, 0.610, -0.284, 0.455, 0.090],
  [-0.190, 0.624, -0.196, 0.418, 0.118],   // haunch
  [-0.092, 0.596, -0.090, 0.408, 0.100],   // tucked belly
  [ 0.010, 0.596,  0.008, 0.382, 0.116],
  [ 0.098, 0.620,  0.108, 0.364, 0.128],   // deep chest
  [ 0.142, 0.638,  0.200, 0.386, 0.114],   // shoulders
  [ 0.172, 0.668,  0.258, 0.466, 0.084],
  [ 0.197, 0.712,  0.284, 0.594, 0.053],   // neck
  [ 0.226, 0.764,  0.300, 0.690, 0.039],
];
const N = 12;
function body() {
  const rings = BODY.map(([tx, ty, bx, by, hw]) => {
    const mid = V3((tx + bx) / 2, (ty + by) / 2, 0);
    const half = V3((tx - bx) / 2, (ty - by) / 2, 0);
    return Array.from({ length: N }, (_, j) => {   // point 0 is always on the back line
      const a = (j / N) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      const flat = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.9);
      const narrow = 1 - 0.1 * Math.max(0, -c);
      return add(mid.clone().addScaledVector(half, flat(c)).addScaledVector(Z, hw * narrow * flat(sn)));
    });
  });
  const grid = [];
  for (let i = 0; i < rings.length - 1; i++) {
    grid.push([]);
    const A = rings[i], B = rings[i + 1], tag = i < 7 ? "body" : "neck";
    for (let j = 0; j < N; j++) {
      const n0 = F.length;
      quad(A[j], A[(j + 1) % N], B[(j + 1) % N], B[j], tag);
      grid[i].push(F.slice(n0));
    }
  }
  cap(rings[0], false, "body");
  grid.end = rings[rings.length - 1];   // open: joins the head
  return grid;
}
const patch = (grid, spans, sides) => spans.flatMap((i) => sides.flatMap((j) => grid[i][j]));

// ---------------------------------------------------------------- legs
// ring rows: x, y, fore-aft radius, side radius, outward shift, tilt (outer side rides higher)
function legRings(z, rows) {
  const side = Math.sign(z);
  return rows.map(([x, y, rx, rz, dz = 0, tilt = 0]) => {
    const R = ring(V3(x, y, z + dz * side), X, Z, rx, rz, 6);
    R.forEach((v, j) => { P[v].y += tilt * side * Math.sin((j / 6) * Math.PI * 2) / 0.866; });
    return R;
  });
}
function wholeLeg(hole, z, rows) {
  const R = legRings(z, rows);
  stitch(cut(hole), [...R[0]].reverse(), "leg");
  for (let i = 0; i < R.length - 1; i++) {
    const hoof = i === R.length - 2;
    band(R[i], R[i + 1], hoof ? "hoof" : "leg", "deer", hoof ? "hoof" : "skin");
  }
  cap(R[R.length - 1], true, "hoof", "deer", "sole");
}
const HIND = (s) => [
  [-0.174 + s, 0.404, 0.076, 0.038, 0.006, 0.036],   // haunch
  [-0.176 + s, 0.336, 0.043, 0.027],                  // stifle
  [-0.218 + s, 0.288, 0.026, 0.020, -0.002],
  [-0.262 + s, 0.228, 0.028, 0.018, -0.004],          // hock
  [-0.244 + s, 0.188, 0.0155, 0.0145, -0.004],
  [-0.222 + s, 0.068, 0.0185, 0.017, -0.004],
  [-0.211 + s, 0.040, 0.0165, 0.016, -0.004],
  [-0.196 + s, 0.000, 0.032, 0.024, -0.004],
];
const FRONT = (s) => [
  [0.124 + s, 0.398, 0.064, 0.036, 0.004, 0.034],    // shoulder
  [0.135 + s, 0.326, 0.033, 0.025, -0.004],           // elbow
  [0.140 + s, 0.270, 0.0235, 0.020, -0.004],
  [0.146 + s, 0.210, 0.027, 0.0225, -0.004],          // knee
  [0.141 + s, 0.180, 0.0155, 0.0145, -0.004],
  [0.140 + s, 0.068, 0.018, 0.017, -0.004],
  [0.151 + s, 0.040, 0.0165, 0.016, -0.004],
  [0.167 + s, 0.000, 0.031, 0.024, -0.004],
];

function brokenLeg(hole, z) {
  const s = -0.004;
  const R = legRings(z, [FRONT(s)[0], FRONT(s)[1], [0.140 + s, 0.280, 0.0265, 0.023, -0.004]]);
  stitch(cut(hole), [...R[0]].reverse(), "leg");
  band(R[0], R[1], "leg"); band(R[1], R[2], "leg");
  // slanted, ragged break: high on the side we look from, so the inside shows
  const c = V3(0.144 + s, 0, z - 0.005);
  const ys = [0.240, 0.256, 0.228, 0.190, 0.174, 0.208];
  const edge = (r1, r2) => ys.map((y, j) => {
    const a = (j / 6) * Math.PI * 2;
    return add(V3(c.x + r1 * Math.cos(a), y, c.z + r2 * Math.sin(a)));
  });
  const out = edge(0.031, 0.028);
  band(R[2], out, "leg");
  const inn = edge(0.027, 0.024);
  band(out, inn, "rim", "deer", "rim");
  const top = ring(V3(c.x, 0.292, c.z), X, Z, 0.022, 0.019, 6);
  // inner wall, facing in
  for (let j = 0; j < 6; j++) quad(inn[j], inn[(j + 1) % 6], top[(j + 1) % 6], top[j], "cavity", "deer", "cavity");
  cap(top, true, "cavity", "deer", "cavitytop");
  return c;
}

// ---------------------------------------------------------------- tubes
function tube(pts, radii, n, tag, mesh, sm, opts = {}) {
  const rings = [];
  for (let i = 0; i < pts.length; i++) {
    if (radii[i] === 0) continue;
    const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    const ref = Math.abs(t.z) > 0.9 ? X : Z;
    const e1 = ref.clone().cross(t).normalize(), e2 = t.clone().cross(e1).normalize();
    rings.push(ring(pts[i], e1, e2, radii[i], radii[i], n));
  }
  for (let i = 0; i < rings.length - 1; i++) band(rings[i], rings[i + 1], tag, mesh, sm);
  const last = rings[rings.length - 1];
  if (radii[radii.length - 1] === 0) {
    const tip = add(pts[pts.length - 1]);
    for (let j = 0; j < n; j++) tri(last[j], last[(j + 1) % n], tip, tag, mesh, sm);
  } else if (opts.capEnd) cap(last, true, opts.capTag || tag, mesh, sm + "end");
  if (opts.capStart) cap(rings[0], false, tag, mesh, sm + "start");
  return rings;
}

// ---------------------------------------------------------------- neck and head
const HU = V3(0.845, -0.535, 0).normalize(), HV = V3(0.535, 0.845, 0).normalize();
const H0 = V3(0.262, 0.800, 0);
const headPt = (s, v, w) => H0.clone().addScaledVector(HU, s).addScaledVector(HV, v).addScaledVector(Z, w);
const HEAD = [ // along, centre lift, half height, half width
  [0.000, 0.000, 0.027, 0.025],
  [0.030, 0.000, 0.045, 0.043],
  [0.072, -0.001, 0.043, 0.042],
  [0.112, -0.006, 0.030, 0.026],
  [0.166, -0.006, 0.0235, 0.0205],
  [0.190, -0.007, 0.015, 0.0135],
];
function head(bodyGrid) {
  const rings = HEAD.map(([s, lift, hv, hw]) => ring(headPt(s, lift, 0), HV, Z, hv, hw, 8));
  // brow ridge over the eyes
  for (const j of [1, 7]) { P[rings[2][j]].addScaledVector(HV, 0.005).addScaledVector(Z, j === 1 ? 0.005 : -0.005); }
  const grid = [];
  for (let i = 0; i < rings.length - 1; i++) {
    grid.push([]);
    for (let j = 0; j < 8; j++) {
      const n0 = F.length;
      quad(rings[i][j], rings[i][(j + 1) % 8], rings[i + 1][(j + 1) % 8], rings[i + 1][j], "head");
      grid[i].push(F.slice(n0));
    }
  }
  cap(rings[0], false, "head");
  cap(rings[rings.length - 1], true, "head");

  stitch(cut(patch(grid, [0, 1], [3, 4])), bodyGrid.end, "neck");
}

function ear(side) {
  const base = V3(0.270, 0.815, 0.031 * side);
  const tip = V3(0.214, 0.893, 0.128 * side);
  const up = tip.clone().sub(base);
  const len = up.length(); up.normalize();
  const face = V3(0.85, 0.15, 0.4 * side).normalize();   // the cup looks forward
  face.addScaledVector(up, -face.dot(up)).normalize();
  const wide = up.clone().cross(face).normalize();
  const at = (t, w, d) => add(base.clone().addScaledVector(up, len * t).addScaledVector(wide, w).addScaledVector(face, d));
  // outline runs counter-clockwise seen from the front
  const o = [at(0, 0.012, 0), at(0.38, 0.032, 0.005), at(0.73, 0.021, 0.003), at(1, 0, 0),
             at(0.73, -0.021, 0.003), at(0.38, -0.032, 0.005), at(0, -0.012, 0)];
  const front = at(0.46, 0, -0.007), back = at(0.46, 0, -0.021);
  const flip = wide.clone().cross(up).dot(face) < 0;
  for (let i = 0; i < o.length; i++) {
    const a = o[i], b = o[(i + 1) % o.length];
    if (flip) { tri(b, a, front, "earIn", "deer", "earF" + side); tri(a, b, back, "ear", "deer", "earB" + side); }
    else { tri(a, b, front, "earIn", "deer", "earF" + side); tri(b, a, back, "ear", "deer", "earB" + side); }
  }
}

function antlers() {
  // whole antler, near side: a curved beam with one fork (two points)
  const a = [V3(0.290, 0.814, 0.022), V3(0.276, 0.872, 0.052), V3(0.270, 0.928, 0.089), V3(0.290, 0.970, 0.096), V3(0.326, 1.000, 0.083)];
  tube(a, [0.015, 0.012, 0.0105, 0.0075, 0], 5, "antler", "deer", "antler");
  tube([V3(0.275, 0.887, 0.063), V3(0.312, 0.918, 0.064), V3(0.334, 0.957, 0.054)], [0.0088, 0.0068, 0], 4, "antler", "deer", "tine");
  // far side: snapped a little above the head
  const b = [V3(0.290, 0.814, -0.022), V3(0.276, 0.872, -0.052), V3(0.272, 0.902, -0.070)];
  const R = tube(b, [0.015, 0.0122, 0.0115], 5, "antler", "deer", "snapped");
  const end = R[R.length - 1];
  P[end[0]].y += 0.012; P[end[1]].y += 0.005; P[end[3]].y -= 0.004;
  cap(end, true, "snap", "deer", "snapend");
}

function tail() {
  const pts = [V3(-0.284, 0.580, 0), V3(-0.328, 0.558, 0), V3(-0.354, 0.518, 0), V3(-0.364, 0.478, 0)];
  const size = [[0.022, 0.030], [0.021, 0.037], [0.015, 0.027]];
  const R = size.map(([r1, r2], i) => {
    const t = pts[i + 1].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    return ring(pts[i], Z.clone().cross(t).normalize(), Z, r1, r2, 6);
  });
  band(R[0], R[1], "tail", "deer", "tail"); band(R[1], R[2], "tail", "deer", "tail");
  const tip = add(pts[3]);
  for (let j = 0; j < 6; j++) tri(R[2][j], R[2][(j + 1) % 6], tip, "tail", "deer", "tail");
}

function stake() {
  const x = -0.060, z = 0.006;
  tube([V3(x, 0.430, z), V3(x, 0.040, z), V3(x, 0.0, z)], [0.0085, 0.0085, 0], 5, "stake", "stake", "rod");
  // socket collar moulded round the rod under the belly
  tube([V3(x, 0.426, z), V3(x, 0.392, z)], [0.022, 0.017], 6, "socket", "deer", "socket", { capEnd: true });
  // tread bar for pushing it in
  tube([V3(x - 0.046, 0.058, z), V3(x + 0.046, 0.058, z)], [0.0062, 0.0062], 4, "stake", "stake", "tread", { capEnd: true, capStart: true });
}

// ---------------------------------------------------------------- paint
const hash = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const noise = (p, f) => {
  const x = p.x * f, y = p.y * f, z = p.z * f;
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const s = (t) => t * t * (3 - 2 * t);
  const u = s(x - i), v = s(y - j), w = s(z - k);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
           L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
};
const sm = (a, b, t) => { const q = Math.min(1, Math.max(0, (t - a) / (b - a))); return q * q * (3 - 2 * q); };
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

const COAT = hex(0x6b5a47), PALE = hex(0x8d7f68), BLEACH = hex(0xada08a), SPOT = hex(0x8f7e65);
const HOOF = hex(0x342e28), NOSE = hex(0x2c2723), EYE = hex(0x1c1713), SOIL = hex(0x493d30);
const ANT = hex(0x796c57), STEEL = hex(0x6b6965), RUST = hex(0x5f4636), DIM = hex(0x3b3228);

const spotAt = (x, deg) => {          // a point on the flank of the body
  let i = 0; while (i < 4 && BODY[i + 1][0] < x) i++;
  const t = Math.min(1, Math.max(0, (x - BODY[i][0]) / (BODY[i + 1][0] - BODY[i][0])));
  const [, top, , bot, hw] = BODY[i].map((v, k) => v + (BODY[i + 1][k] - v) * t);
  const a = (deg * Math.PI) / 180;
  return V3(x, (top + bot) / 2 + ((top - bot) / 2) * Math.cos(a), hw * Math.sin(a) * 0.98);
};
const SPOTS = [[-0.228, 52, 15], [-0.176, 68, 12], [-0.150, 44, 16], [-0.102, 63, 11], [-0.064, 40, 13], [-0.010, 55, 15], [0.034, 38, 10],
  [-0.214, -48, 13], [-0.145, -64, 16], [-0.094, -42, 12], [-0.030, -60, 11], [0.040, -46, 14]]
  .map(([x, d, r]) => ({ p: spotAt(x, d + (d > 0 ? 14 : -14)), r: r / 850 }));
const EYES = [1, -1].map((s) => headPt(0.070, 0.015, 0.042 * s));

function paint(p, n, tag) {
  const q = p.clone();
  const slow = noise(q, 13) - 0.5, mid = noise(q, 45) - 0.5, fine = noise(q, 160) - 0.5;
  const grain = hash(Math.floor(p.x * 520), Math.floor(p.y * 520), Math.floor(p.z * 520)) - 0.5;
  const ragged = mid * 0.9 + fine * 0.6;
  let c = COAT;

  if (tag === "antler" || tag === "snap") {
    c = mix(ANT, COAT, sm(0.875, 0.835, p.y));
    c = mix(c, hex(0x968a72), sm(0.955, 1.0, p.y) * 0.7);
    if (tag === "snap") {
      const d = Math.hypot(p.x - 0.272, p.z + 0.070);
      c = mix(DIM, hex(0x93846b), sm(0.0055, 0.0085, d + fine * 0.002));
    }
  } else if (tag === "rim") {
    c = hex(0x9a896d);
  } else if (tag === "cavity") {
    c = mix(hex(0x5a4c3b), DIM, sm(0.21, 0.275, p.y + fine * 0.01));
  } else if (tag === "stake" || tag === "rod") {
    c = STEEL;
    const film = tag === "stake"
      ? Math.max(sm(0.28, 0.42, p.y + ragged * 0.09), sm(0.13, 0.04, p.y + ragged * 0.08))
      : Math.max(sm(0.15, 0.235, p.y + ragged * 0.03), sm(0.13, 0.02, p.y + ragged * 0.025));
    c = mix(c, RUST, film * 0.85);
    c = mix(c, SOIL, sm(0.085, 0.02, p.y + ragged * 0.025) * 0.85);
  } else {
    // paler belly, throat, rump and muzzle
    const trunk = tag === "body" || tag === "leg" || tag === "neck";
    if (trunk) {
      const under = sm(-0.30, -0.78, n.y + ragged * 0.35) * sm(0.30, 0.37, p.y);
      c = mix(c, PALE, under);
      const inner = sm(0.35, 0.8, -n.z * Math.sign(p.z) + ragged * 0.3) * sm(0.19, 0.30, p.y) * sm(0.45, 0.39, p.y) * sm(0.035, 0.06, Math.abs(p.z));
      c = mix(c, PALE, inner * 0.8);
      const rump = sm(-0.35, -0.85, n.x + ragged * 0.3) * sm(-0.22, -0.28, p.x) * sm(0.44, 0.48, p.y);
      c = mix(c, PALE, rump);
    }
    if (tag === "neck" || tag === "head" || tag === "body") {
      const throat = sm(0.30, 0.80, n.x * 0.75 - n.y * 0.66 + ragged * 0.45) * sm(0.55, 0.63, p.y) * sm(0.13, 0.19, p.x);
      c = mix(c, PALE, throat);
    }
    if (tag === "tail") c = mix(c, PALE, sm(0.15, -0.45, n.x * 0.5 + n.y + ragged * 0.4));
    if (tag === "earIn") {
      const e = V3(0.244, 0.854, 0.078 * Math.sign(p.z));
      c = mix(c, hex(0x97856b), sm(0.040, 0.012, p.distanceTo(e) + ragged * 0.008));
      c = mix(c, hex(0x4d4032), sm(0.020, 0.0, p.distanceTo(V3(0.258, 0.836, 0.055 * Math.sign(p.z)))) * 0.6);
    }
    if (tag === "ear") c = mix(c, hex(0x4f4233), sm(0.868, 0.893, p.y + ragged * 0.015) * 0.75);

    // soft spots
    if (tag === "body") for (const s of SPOTS) {
      const d = p.distanceTo(s.p) * (1 + ragged * 0.7);
      if (d < s.r * 1.4) c = mix(c, SPOT, sm(s.r * 1.4, s.r * 0.4, d) * 0.7);
    }

    // face
    if (tag === "head") {
      const rel = p.clone().sub(H0), s = rel.dot(HU), v = rel.dot(HV);
      c = mix(c, hex(0x5d4c39), sm(0.0, 0.03, v + ragged * 0.012) * sm(0.075, 0.11, s) * 0.55);
      const ring = sm(0.116, 0.140, s + ragged * 0.012) * sm(0.176, 0.160, s);
      c = mix(c, hex(0xa29378), ring * 0.85);
      c = mix(c, PALE, sm(-0.012, -0.028, v + ragged * 0.01) * sm(0.085, 0.13, s));
      c = mix(c, NOSE, sm(0.162, 0.170, s + v * 0.22 + fine * 0.004));
      // mouth
      const mouth = sm(0.0022, 0.0008, Math.abs(v + 0.017 + (0.17 - s) * 0.08)) * sm(0.12, 0.14, s);
      c = mix(c, hex(0x473a2d), mouth * 0.8);
      for (const e of EYES) {
        const d = p.clone().sub(e);
        const du = d.dot(HU), dv = d.dot(HV), dz = d.z;
        if (Math.abs(dz) > 0.02) continue;
        const r = Math.hypot(du / 0.0145, (dv + du * 0.12) / 0.0088);
        c = mix(c, hex(0xa4957b), sm(2.0, 1.25, r) * 0.75);
        c = mix(c, hex(0x4a3c2e), sm(0.011, 0.0, Math.hypot(du * 0.55, dv - 0.012)) * 0.8);
        c = mix(c, EYE, sm(1.12, 0.86, r));
        c = mix(c, hex(0x8d8779), sm(0.0035, 0.0012, Math.hypot(du - 0.0035, dv - 0.0028)) * 0.55);
      }
    }

    // bleached along the back: one soft paler tone fading down the sides
    if (tag === "body" || tag === "neck" || tag === "tail") {
      const up = sm(0.15, 0.82, n.y + slow * 0.25);
      const along = sm(0.24, 0.10, p.x + slow * 0.05) * sm(0.50, 0.59, p.y + slow * 0.03);
      c = mix(c, BLEACH, up * along);
    }

    if (tag === "hoof" || p.y < 0.043) c = mix(c, HOOF, sm(0.043, 0.035, p.y + fine * 0.004));

    // mould seam down the middle: a faint dark line with a light edge
    if (Math.abs(p.z) < 0.008 && tag !== "socket") {
      c = mix(c, hex(0x3f3428), sm(0.0030, 0.0008, Math.abs(p.z)) * 0.32);
      c = mix(c, hex(0xc0b39a), sm(0.0026, 0.0006, Math.abs(p.z - 0.0042)) * 0.20);
    }

    // dry soil film on the lower legs
    if (p.y < 0.26 && tag !== "rod" && tag !== "rim" && tag !== "cavity") {
      const h = p.y + ragged * 0.075 + slow * 0.05;
      const film = sm(0.205, 0.125, h) * 0.88 + sm(0.095, 0.04, h) * 0.12;
      const dab = 0.85 + noise(q, 90) * 0.3;
      c = mix(c, mix(SOIL, hex(0x5e5040), noise(q, 70)), Math.min(0.92, film * dab));
    }
    if (tag === "socket") c = mix(c, RUST, sm(0.45, 0.8, noise(q, 120)) * 0.4);
  }

  const k = 1 + slow * 0.13 + mid * 0.05 + grain * 0.075 + fine * 0.035;
  return [c[0] * k, c[1] * k, c[2] * k];
}

// ---------------------------------------------------------------- normals, atlas, texture
function finish() {
  const fn = F.map((f) => P[f.v[1]].clone().sub(P[f.v[0]]).cross(P[f.v[2]].clone().sub(P[f.v[0]])).normalize());
  const acc = new Map();
  F.forEach((f, i) => {
    for (let k = 0; k < 3; k++) {
      const a = P[f.v[k]];
      const e1 = P[f.v[(k + 1) % 3]].clone().sub(a), e2 = P[f.v[(k + 2) % 3]].clone().sub(a);
      const key = f.v[k] + "|" + f.sm;
      if (!acc.has(key)) acc.set(key, V3(0, 0, 0));
      acc.get(key).addScaledVector(fn[i], e1.angleTo(e2));
    }
  });
  F.forEach((f) => { f.n = f.v.map((v) => acc.get(v + "|" + f.sm).clone().normalize()); });

  // charts: connected faces that share a main direction, projected flat
  const dirOf = (n) => {
    const a = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)];
    const k = a[2] >= a[0] && a[2] >= a[1] ? 2 : a[1] >= a[0] ? 1 : 0;
    return k * 2 + (n.getComponent(k) < 0 ? 1 : 0);
  };
  const parent = F.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const edges = new Map();
  F.forEach((f, i) => {
    f.d = dirOf(fn[i]);
    for (let k = 0; k < 3; k++) {
      const a = f.v[k], b = f.v[(k + 1) % 3], key = Math.min(a, b) + "," + Math.max(a, b) + "," + f.d;
      if (edges.has(key)) parent[find(i)] = find(edges.get(key)); else edges.set(key, i);
    }
  });
  const charts = new Map();
  F.forEach((f, i) => {
    const r = find(i);
    if (!charts.has(r)) charts.set(r, { faces: [], d: f.d });
    const c = charts.get(r);
    const ax = f.d >> 1;
    f.q = f.v.map((v) => { const p = P[v]; return ax === 0 ? [p.z, p.y] : ax === 1 ? [p.x, p.z] : [p.x, p.y]; });
    c.faces.push(f);
  });
  const list = [...charts.values()];
  for (const c of list) {
    const xs = c.faces.flatMap((f) => f.q.map((q) => q[0])), ys = c.faces.flatMap((f) => f.q.map((q) => q[1]));
    c.x0 = Math.min(...xs); c.y0 = Math.min(...ys);
    c.w = Math.max(...xs) - c.x0; c.h = Math.max(...ys) - c.y0;
    // small but important parts get more texels
    const t = c.faces[0].tag;
    c.boost = t === "head" ? 1.7 : t === "earIn" || t === "snap" || t === "rim" ? 1.4 : 1;
  }
  list.sort((a, b) => b.h * b.boost - a.h * a.boost);
  const PAD = 4;
  const pack = (s) => {
    let x = 0, y = 0, row = 0;
    for (const c of list) {
      const w = Math.ceil(c.w * s * c.boost) + PAD * 2, h = Math.ceil(c.h * s * c.boost) + PAD * 2;
      if (x + w > TEX) { x = 0; y += row; row = 0; }
      if (w > TEX) return false;
      c.px = x + PAD; c.py = y + PAD; c.s = s * c.boost;
      x += w; row = Math.max(row, h);
    }
    return y + row <= TEX;
  };
  let lo = 100, hi = 4000;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (pack(m)) lo = m; else hi = m; }
  pack(lo);
  for (const c of list) for (const f of c.faces) f.t = f.q.map(([u, v]) => [c.px + (u - c.x0) * c.s, c.py + (v - c.y0) * c.s]);

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d");
  const img = g.createImageData(TEX, TEX);
  for (let i = 0; i < TEX * TEX; i++) img.data.set([...COAT, 255], i * 4);
  const best = new Float32Array(TEX * TEX).fill(1e9);
  const p = V3(0, 0, 0), n = V3(0, 0, 0);
  for (const f of F) {
    const [[ax, ay], [bx, by], [cx, cy]] = f.t;
    const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(det) < 1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx)) - 3), x1 = Math.min(TEX - 1, Math.ceil(Math.max(ax, bx, cx)) + 3);
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy)) - 3), y1 = Math.min(TEX - 1, Math.ceil(Math.max(ay, by, cy)) + 3);
    // distance in texels from a point to the triangle's edges
    const seg = (x, y, x2, y2, px, py) => {
      const dx = x2 - x, dy = y2 - y, t = Math.min(1, Math.max(0, ((px - x) * dx + (py - y) * dy) / (dx * dx + dy * dy || 1)));
      return Math.hypot(px - x - dx * t, py - y - dy * t);
    };
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const u = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / det;
      const v = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / det;
      const w = 1 - u - v;
      const inside = u >= -1e-4 && v >= -1e-4 && w >= -1e-4;
      const d = inside ? 0 : Math.min(seg(ax, ay, bx, by, px, py), seg(bx, by, cx, cy, px, py), seg(cx, cy, ax, ay, px, py));
      const k = y * TEX + x;
      if (d > 3 || d >= best[k]) continue;
      best[k] = d;
      p.set(0, 0, 0).addScaledVector(P[f.v[0]], u).addScaledVector(P[f.v[1]], v).addScaledVector(P[f.v[2]], w);
      n.set(0, 0, 0).addScaledVector(f.n[0], u).addScaledVector(f.n[1], v).addScaledVector(f.n[2], w).normalize();
      const col = paint(p, n, f.tag);
      img.data[k * 4] = col[0]; img.data[k * 4 + 1] = col[1]; img.data[k * 4 + 2] = col[2];
    }
  }
  g.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

export default function make() {
  P.length = 0; F = [];
  const grid = body();
  head(grid);
  wholeLeg(patch(grid, [1, 2], [3, 4]), 0.082, HIND(-0.016));
  wholeLeg(patch(grid, [1, 2], [7, 8]), -0.082, HIND(0.030));
  wholeLeg(patch(grid, [4, 5], [7, 8]), -0.082, FRONT(0.014));
  const brk = brokenLeg(patch(grid, [4, 5], [3, 4]), 0.082);
  // the bare armature rod, slightly bent, hanging out of the broken shell
  const rod = tube([V3(brk.x, 0.292, brk.z), V3(brk.x + 0.002, 0.150, brk.z), V3(brk.x + 0.020, 0.0, brk.z + 0.006)],
    [0.0075, 0.0075, 0.0075], 5, "rod", "rod", "legrod", { capEnd: true });
  for (const v of rod[rod.length - 1]) P[v].y = 0;   // cut flat where it meets the ground
  ear(1); ear(-1);
  antlers();
  tail();
  stake();

  const map = finish();
  const plastic = new THREE.MeshStandardMaterial({ map, roughness: 0.74, metalness: 0 });
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.35 });
  const group = new THREE.Group();
  group.name = "lawn deer";
  for (const name of ["deer", "rod", "stake"]) {
    const pos = [], nor = [], uv = [];
    for (const f of F) {
      if (f.mesh !== name) continue;
      for (let k = 0; k < 3; k++) {
        const p = P[f.v[k]];
        pos.push(p.x - 0.029, p.y, p.z);   // origin under the middle
        nor.push(f.n[k].x, f.n[k].y, f.n[k].z);
        uv.push(f.t[k][0] / TEX, 1 - f.t[k][1] / TEX);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(geo, name === "deer" ? plastic : steel);
    mesh.name = name;
    mesh.rotation.y = -THREE.MathUtils.degToRad(22);   // head to the right and a little nearer
    group.add(mesh);
  }
  return group;
}
