import * as THREE from "three";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const MISS = -1;                      // side of the lost front wheel (-X, the car's right)
const WR = 0.088, WX = 0.166, WZ = 0.248;

/* ---------- part builder: triangles grouped into flat charts for the atlas ---------- */
function part(name) { return { name, charts: [] }; }
// a chart is a list of triangles unfolded together; each triangle: {p:[a,b,c], g}
function face(P, pts, tag, g = 0) {
  const tris = [];
  for (let i = 1; i < pts.length - 1; i++) tris.push({ p: [pts[0], pts[i], pts[i + 1]], g });
  P.charts.push({ tris, tag });
}
function quad(P, a, b, c, d, tag, g = 0) {
  // split on the shorter diagonal
  if (a.distanceTo(c) <= b.distanceTo(d)) face(P, [a, b, c, d], tag, g);
  else face(P, [b, c, d, a], tag, g);
}
const ring = (n, c, u, v, r, ph = 0) => Array.from({ length: n }, (_, i) => {
  const a = ph + i / n * Math.PI * 2;
  return c.clone().addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r);
});
function band(P, A, B, tag, g = 0) {
  const n = A.length;
  for (let i = 0; i < n; i++) quad(P, A[i], A[(i + 1) % n], B[(i + 1) % n], B[i], tag, g);
}
// tube between two points
function rod(P, a, b, r, n, tag, capA, capB, g) {
  const d = b.clone().sub(a).normalize();
  const u = V(1, 0, 0).addScaledVector(d, -d.x).normalize();
  if (u.lengthSq() < 0.5) u.set(0, 0, 1);
  const v = d.clone().cross(u);
  const A = ring(n, a, u, v, r), B = ring(n, b, u, v, r);
  band(P, A, B, tag, g);
  if (capA) face(P, A.slice().reverse(), capA, g + 100);
  if (capB) face(P, B, capB, g + 100);
}

/* ---------- body ---------- */
// z, yb, wb, wl, yl, ws, ys, wt, yt, wi, yi
const ST = [
  [ 0.390, .108, .078, .106, .130, .108, .204, .086, .232, .044, .240],
  [ 0.362, .056, .100, .126, .098, .128, .224, .102, .262, .054, .272],
  [ 0.232, .048, .106, .130, .094, .130, .238, .104, .282, .054, .300],
  [ 0.088, .052, .106, .128, .094, .128, .248, .104, .300, .058, .318],
  [ 0.044, .052, .106, .128, .094, .130, .240, .110, .266, .070, .224],
  [-0.070, .052, .106, .128, .094, .130, .224, .112, .248, .074, .204],
  [-0.192, .052, .106, .128, .094, .130, .240, .112, .268, .076, .216],
  [-0.236, .054, .106, .128, .096, .130, .262, .112, .286, .070, .292],
  [-0.378, .072, .094, .116, .106, .116, .234, .092, .266, .052, .276],
];
const stRing = s => {
  const [z, yb, wb, wl, yl, ws, ys, wt, yt, wi, yi] = s;
  return [V(wi, yi, z), V(wt, yt, z), V(ws, ys, z), V(wl, yl, z), V(wb, yb, z),
          V(-wb, yb, z), V(-wl, yl, z), V(-ws, ys, z), V(-wt, yt, z), V(-wi, yi, z)];
};
const halfW = z => {
  if (z >= ST[0][0]) return ST[0][5];
  for (let i = 0; i < ST.length - 1; i++) {
    const a = ST[i], b = ST[i + 1];
    if (z <= a[0] && z >= b[0]) { const t = (a[0] - z) / (a[0] - b[0]); return a[5] + (b[5] - a[5]) * t; }
  }
  return ST[ST.length - 1][5];
};

function buildBody() {
  const P = part("body");
  const R = ST.map(stRing);
  for (let i = 0; i < R.length - 1; i++) {
    const A = R[i], B = R[i + 1];
    for (let k = 0; k < 10; k++) {
      const m = (k + 1) % 10;
      quad(P, A[k], B[k], B[m], A[m], "body", 0);
    }
  }
  face(P, R[0].slice(), "body", 0);                    // nose
  face(P, R[R.length - 1].slice().reverse(), "body", 0); // tail

  // back rest: a 25 mm plate with rounded top corners and soft edges, leaning back
  const OUT = [[.106, .240], [.101, .384], [.084, .424], [.050, .440]];
  const INS = [[.097, .240], [.092, .381], [.078, .416], [.047, .431]];
  const plate = (L, dz) => [...L, ...L.slice().reverse().map(([x, y]) => [-x, y])]
    .map(([x, y]) => V(x, y, -0.224 - (y - 0.24) * 0.32 + dz));
  const rings = [plate(INS, 0), plate(OUT, -0.007), plate(OUT, -0.019), plate(INS, -0.026)];
  for (let j = 0; j < 3; j++) for (let k = 0; k < 7; k++)
    quad(P, rings[j][k], rings[j + 1][k], rings[j + 1][k + 1], rings[j][k + 1], "back", 4);
  face(P, rings[0].slice(), "back", 4);
  face(P, rings[3].slice().reverse(), "back", 4);

  // round wings: swell from the shoulder, roll over the edge, taper at both ends
  for (const sx of [1, -1]) for (const sz of [1, -1]) {
    const cz = sz * WZ, cy = WR, N = 7, a0 = 0.13, a1 = Math.PI - 0.13;
    const rows = [], under = [];
    for (let i = 0; i <= N; i++) {
      const a = a0 + (a1 - a0) * i / N, c = Math.cos(a), sn = Math.sin(a);
      const end = i === 0 || i === N;
      const at = (x, r) => V(sx * x, cy + sn * r, cz + c * r);
      const root = halfW(cz + c * 0.14) - 0.006;
      rows.push(end
        ? [at(root, 0.140), at(0.170, 0.134), at(0.190, 0.121), at(0.187, 0.107)]
        : [at(root, 0.146), at(0.186, 0.140), at(0.206, 0.123), at(0.200, 0.103)]);
      under.push(at(root, 0.108));
    }
    for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) {
      const a = rows[i][k], b = rows[i + 1][k], c = rows[i + 1][k + 1], d = rows[i][k + 1];
      if (sx > 0) quad(P, a, d, c, b, "arch", 1); else quad(P, a, b, c, d, "arch", 1);
    }
    for (const i of [0, N]) {
      const pts = [under[i], ...rows[i]];
      face(P, (i === 0) === (sx > 0) ? pts : pts.reverse(), "arch", 6);
    }
  }

  // moulded headlamps: low domes on the nose
  for (const s of [1, -1]) {
    const c = V(s * 0.058, 0.190, 0.3898);
    const r = ring(10, c, V(1, 0, 0), V(0, 1, 0), 0.027);
    const tip = V(c.x, c.y, c.z + 0.013);
    for (let i = 0; i < 10; i++) face(P, [r[i], r[(i + 1) % 10], tip], "lamp", 2);
  }
  return P;
}

/* ---------- wheels ---------- */
const WPH = Math.PI / 14 + Math.PI / 2;
function buildWheel(sx, sz, name) {
  const P = part(name);
  const c = V(sx * WX, WR, sz * WZ), out = V(sx, 0, 0);
  const u = V(0, 0, -sx), v = V(0, 1, 0);      // u x v = out
  const at = (x, r) => ring(14, c.clone().addScaledVector(out, x), u, v, r, WPH);
  const back = at(-0.035, WR), sh = at(0.019, WR), lip = at(0.035, 0.072), floor = at(0.012, 0.059);
  floor.forEach((q, i) => q.addScaledVector(out, i % 2 ? -0.008 : 0.011));
  band(P, back, sh, "tread", 0);
  band(P, sh, lip, "rim", 0);
  band(P, lip, floor, "dish", 1);
  const tip = c.clone().addScaledVector(out, 0.031);
  for (let i = 0; i < 14; i++) face(P, [floor[i], floor[(i + 1) % 14], tip], "hub", 2);
  face(P, back.slice().reverse(), "inner", 3);
  P.centre = c; P.sx = sx;
  return P;
}

/* ---------- steering ---------- */
const LEAN = 0.84;
const AX = V(0, Math.cos(LEAN), -Math.sin(LEAN));         // column axis, towards the driver
const FOOT = V(0, 0.300, 0.112);
const HUB = FOOT.clone().addScaledVector(AX, 0.178);
const SU = V(1, 0, 0), SV = V(0, Math.sin(LEAN), Math.cos(LEAN)); // SV: top of the wheel
const SR = 0.090, TR = 0.012;
const STEP = Math.PI / 8, GAP = 22 * Math.PI / 180;
const radial = a => SU.clone().multiplyScalar(Math.cos(a)).addScaledVector(SV, Math.sin(a));
const onRim = a => HUB.clone().addScaledVector(radial(a), SR);

function buildColumn(B) {
  rod(B, FOOT, HUB.clone().addScaledVector(AX, -0.010), 0.019, 5, "column", null, null, 3);
}
function buildSteering() {
  const P = part("steering_wheel");
  const N = 11, rows = [];
  const a0 = GAP + Math.PI * 2 - N * STEP;   // the far side of the break
  for (let i = 0; i <= N; i++) {
    const a = a0 + STEP * i, rad = radial(a), c = onRim(a);
    const tan = SV.clone().multiplyScalar(Math.cos(a)).addScaledVector(SU, -Math.sin(a));
    rows.push([0, 1, 2, 3, 4].map(k => {
      const t = k / 5 * Math.PI * 2;
      const q = c.clone().addScaledVector(rad, Math.cos(t) * TR).addScaledVector(AX, Math.sin(t) * TR);
      // short, uneven broken ends
      if (i === 0) q.addScaledVector(tan, [-.007, .001, -.003, .003, -.001][k]);
      if (i === N) q.addScaledVector(tan, [.002, .008, -.001, .005, -.002][k]);
      return q;
    }));
  }
  for (let i = 0; i < N; i++) band(P, rows[i], rows[i + 1], "steer", 0);
  face(P, rows[0].slice().reverse(), "broken", 1);
  face(P, rows[N], "broken", 2);
  const inner = HUB.clone().addScaledVector(AX, -0.002);
  for (const deg of [202.5, 337.5]) rod(P, inner, onRim(deg * Math.PI / 180), 0.0105, 3, "steer", null, null, 3);
  const stubEnd = HUB.clone().addScaledVector(SV, 0.050).addScaledVector(SU, 0.003);
  rod(P, inner, stubEnd, 0.0105, 3, "steer", null, "broken", 4);
  // hub boss
  const lo = ring(10, HUB.clone().addScaledVector(AX, -0.015), SU, SV.clone().negate(), 0.031);
  const hi = ring(10, HUB.clone().addScaledVector(AX, 0.015), SU, SV.clone().negate(), 0.026);
  band(P, lo, hi, "boss", 5);
  face(P, hi, "boss", 6);
  face(P, lo.slice().reverse(), "boss", 7);
  P.rows = rows;
  return P;
}

function buildStub() {
  const P = part("axle_stub");
  const y = WR, z = WZ;
  rod(P, V(MISS * 0.122, y, z), V(MISS * 0.172, y - 0.004, z), 0.011, 3, "steel", null, "steel", 0);
  return P;
}

/* ---------- normals ---------- */
function fixWinding(P) {
  // make closed pieces face outward, judged by signed volume per connected piece
  const key = v => `${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)}`;
  const tris = P.charts.flatMap(c => c.tris);
  const par = tris.map((_, i) => i);
  const find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  const seen = new Map();
  tris.forEach((t, i) => t.p.forEach(v => {
    const k = key(v);
    if (seen.has(k)) par[find(i)] = find(seen.get(k)); else seen.set(k, i);
  }));
  const vol = new Map(), mid = new Map();
  tris.forEach((t, i) => {
    const r = find(i);
    if (!mid.has(r)) mid.set(r, t.p[0]);
    const o = mid.get(r);
    const [a, b, c] = t.p.map(v => v.clone().sub(o));
    vol.set(r, (vol.get(r) || 0) + a.dot(b.cross(c)));
  });
  tris.forEach((t, i) => { t.flip = vol.get(find(i)) < 0; });
  return tris;
}
function computeNormals(P, skipFix) {
  const tris = skipFix ? P.charts.flatMap(c => c.tris) : P.charts.flatMap(c => c.tris);
  const key = v => `${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)}`;
  const at = new Map();
  for (const t of tris) {
    const [a, b, c] = t.p;
    t.fn = b.clone().sub(a).cross(c.clone().sub(a));
    t.fn.normalize();
    t.ang = t.p.map((v, i) => t.p[(i + 1) % 3].clone().sub(v).angleTo(t.p[(i + 2) % 3].clone().sub(v)));
    t.p.forEach((v, i) => {
      const k = key(v) + "|" + t.g;
      if (!at.has(k)) at.set(k, []);
      at.get(k).push([t, i]);
    });
  }
  for (const t of tris) t.n = t.p.map(v => {
    const sum = V(0, 0, 0);
    const soft = P.name === "steering_wheel" || P.name === "axle_stub" || t.g === 3 && P.name === "body";
    const lim = soft ? -0.6 : Math.cos(THREE.MathUtils.degToRad(P.name === "body" ? (t.g === 1 ? 75 : t.g === 4 ? 55 : 52) : P.centre && t.g === 2 ? 20 : 50));
    for (const [o, i] of at.get(key(v) + "|" + t.g))
      if (o.fn.dot(t.fn) >= lim) sum.addScaledVector(o.fn, o.ang[i]);
    return sum.lengthSq() > 1e-10 ? sum.normalize() : t.fn.clone();
  });
}

/* ---------- noise ---------- */
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy); fz *= fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  const h = (i, j, k) => hash(ix + i, iy + j, iz + k);
  return L(L(L(h(0,0,0), h(1,0,0), fx), L(h(0,1,0), h(1,1,0), fx), fy),
           L(L(h(0,0,1), h(1,0,1), fx), L(h(0,1,1), h(1,1,1), fx), fy), fz);
}
const nz = (p, f, o = 0) => noise(p.x * f + o, p.y * f + o * 1.7, p.z * f + o * 2.3);
const fbm = (p, f, o = 0) => nz(p, f, o) * 0.55 + nz(p, f * 2.3, o + 11) * 0.3 + nz(p, f * 5.1, o + 23) * 0.15;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hex = h => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; };
const mul = (c, k) => { c[0] *= k; c[1] *= k; c[2] *= k; };

/* ---------- paint ---------- */
const RED = hex(0x7b3a33), CHALK = hex(0x8c6459), OCHRE = hex(0x9a8656), OCHRE_PALE = hex(0xb0a076);
const MUD = hex(0x6b5f4f), ALGAE = hex(0x68705a), DUST = hex(0x9c9a94), DIRT = hex(0x54483d);
const LEAF = hex(0x4a3526), DARK = hex(0x2e2220), LENS = hex(0xbcb59e), STEEL = hex(0x5e554c), RUST = hex(0x6d503b);

const CRACK = [
  [V(0.128, 0.228, 0.270), 1], [V(0.122, 0.254, 0.262), 1], [V(0.106, 0.280, 0.252), .9],
  [V(0.082, 0.291, 0.232), .8], [V(0.060, 0.297, 0.228), .68], [V(0.040, 0.300, 0.206), .5],
  [V(0.022, 0.301, 0.200), .32], [V(0.004, 0.303, 0.182), .06],
];
function segDist(p, L, ky) {
  let best = 1e9, w = 0;
  for (let i = 0; i < L.length - 1; i++) {
    const [a, wa] = L[i], [b, wb] = L[i + 1];
    const abx = b.x - a.x, aby = (b.y - a.y) * ky, abz = b.z - a.z;
    let t = ((p.x - a.x) * abx + (p.y - a.y) * ky * aby + (p.z - a.z) * abz) / (abx * abx + aby * aby + abz * abz);
    t = Math.min(1, Math.max(0, t));
    const d = Math.hypot(p.x - a.x - abx * t, (p.y - a.y) * ky - aby * t, p.z - a.z - abz * t);
    const ww = wa + (wb - wa) * t;
    if (d - ww * 0.002 < best) { best = d - ww * 0.002; w = ww; }
  }
  return [best + w * 0.002, w];
}
// moulded grooves and raised edges: soft dark line with a soft light line below it
function groove(c, d, dy, k = 1) {
  mul(c, 1 - 0.34 * k * (1 - sm(0.0012, 0.0042, Math.abs(d))));
  mix(c, [215, 190, 180], 0.18 * k * (1 - sm(0.0012, 0.0045, Math.abs(d - dy))));
}
const rbox = (x, y, hw, hh, r) => {
  const qx = Math.abs(x) - hw + r, qy = Math.abs(y) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};

function paint(p, n, tag, P) {
  const wheel = P.centre;
  let c;
  const isRed = tag === "body" || tag === "arch" || tag === "column" || tag === "lamp" || tag === "back";
  const isWheel = !!wheel;
  if (isRed) c = RED.slice();
  else if (tag === "steel") c = STEEL.slice();
  else c = OCHRE.slice();

  // slow unevenness: one broad, soft change of tone
  mul(c, 1 + (nz(p, 7, 3) - 0.5) * 0.13);
  if (!isRed) mix(c, OCHRE_PALE, sm(0.2, 1.0, n.y) * 0.18);

  if (tag === "steel") {
    mix(c, RUST, sm(0.35, 0.65, fbm(p, 90, 5)) * 0.8);
  }

  if (tag === "body" || tag === "lamp" || tag === "back") {
    const rag = nz(p, 22, 7) - 0.5;
    // sun-bleached bonnet and seat back, fading in slowly
    if (tag === "body") {
      const bon = sm(0.3, 0.85, n.y) * sm(0.085, 0.17, p.z + rag * 0.04) * (1 - sm(0.32, 0.40, p.z)) * (1 - sm(0.06, 0.135, Math.abs(p.x) + rag * 0.03));
      mix(c, CHALK, bon);
    }
    if (tag === "back") mix(c, CHALK, sm(0.27, 0.39, p.y + rag * 0.04));

    // door panel on each flank
    if (Math.abs(n.x) > 0.6) {
      groove(c, rbox(p.z + 0.01, p.y - 0.168, 0.092, 0.046, 0.028), 0.0042, 0.9);
    }
    // seat cushion edge
    if (n.y > 0.55 && p.z < 0.046 && p.z > -0.2 && p.y < 0.27) groove(c, rbox(p.x, p.z + 0.074, 0.064, 0.104, 0.04), -0.004, 0.7);

    // nose: grille and lamp surrounds
    if (p.z > 0.385 && n.z > 0.4) {
      const g = rbox(p.x, p.y - 0.140, 0.064, 0.022, 0.012);
      mix(c, [160, 120, 112], (1 - sm(0.001, 0.004, Math.abs(g - 0.004))) * 0.45);
      if (g < 0.003) {
        mul(c, 1 - 0.22 * (1 - sm(-0.001, 0.002, g)));
        for (let k = -3; k <= 3; k++) {
          const s = rbox(p.x - k * 0.017, p.y - 0.140, 0.0046, 0.0162, 0.0045);
          mix(c, DARK, (1 - sm(-0.0012, 0.0012, s)) * 0.9);
          mix(c, [190, 150, 140], (1 - sm(0.0008, 0.0028, Math.abs(rbox(p.x - k * 0.017 + 0.0022, p.y - 0.1375, 0.0046, 0.0162, 0.0045)))) * sm(-0.001, 0.001, s) * 0.35);
        }
      }
    }
    // tail lamps and a plate recess
    if (p.z < -0.36 && n.z < -0.4) {
      for (const s of [-1, 1]) {
        const d = rbox(p.x - s * 0.064, p.y - 0.196, 0.022, 0.014, 0.008);
        mix(c, hex(0x5e302b), 1 - sm(-0.001, 0.0015, d));
        groove(c, d, -0.004, 0.8);
      }
      groove(c, p.y - 0.152 + Math.max(0, Math.abs(p.x) - 0.07), -0.0042, 0.8);
    }
    // hand slot in the back of the seat
    if (tag === "back" && Math.abs(n.z) > 0.5) {
      const d = rbox(p.x, p.y - 0.385, 0.034, 0.0125, 0.0125);
      mix(c, DARK, (1 - sm(-0.002, 0.002, d)) * 0.82);
      groove(c, d - 0.002, -0.005, 0.8);
    }

    // the brown damp stain dead leaves left in the seat
    if (p.y < 0.272 && p.z < 0.055 && p.z > -0.21 && n.y > 0.25) {
      const r = Math.hypot(p.x * 1.2, (p.z + 0.095) * 0.85) + (nz(p, 24, 61) - 0.5) * 0.05 + (nz(p, 65, 63) - 0.5) * 0.016;
      mix(c, LEAF, (1 - sm(0.025, 0.1, r)) * 0.8);
      mix(c, LEAF, (1 - sm(0.0, 0.018, Math.abs(r - 0.07))) * 0.16);
    }
    // dirt gathered in the creases of seat and cowl
    const crease = (1 - sm(0.0, 0.03, Math.abs(p.z - 0.044))) * (p.y > 0.19 && p.y < 0.27 ? 1 : 0)
                 + (1 - sm(0.0, 0.035, Math.abs(p.z + 0.195))) * (p.y > 0.19 && p.y < 0.29 && n.y > -0.2 ? 1 : 0);
    mix(c, DIRT, Math.min(1, crease) * (0.25 + 0.4 * fbm(p, 45, 51)));
    // the bonnet's crack, running in from the arch
    for (const L of [CRACK]) {
      const [d, w] = segDist(p, L, 0.12);
      if (d < 0.012 && p.y > 0.2 && n.y > -0.2 && p.x > -0.012) {
        const q = d + (fbm(p, 170, 33) - 0.5) * 0.0022;
        mix(c, [190, 158, 148], (1 - sm(w * 0.0032, w * 0.0032 + 0.0022, q)) * sm(0, 0.4, w) * 0.4);
        mix(c, DARK, (1 - sm(w * 0.0021, w * 0.0021 + 0.0012, q)) * sm(0.02, 0.25, w) * 0.95);
      }
    }
  }

  if (tag === "back") mix(c, DIRT, (1 - sm(0.29, 0.325, p.y)) * 0.45);
  if (tag === "column") mix(c, DIRT, (1 - sm(0.31, 0.345, p.y)) * 0.55);
  if (tag === "arch") {
    // dirt where the arch meets the body and under it
    mix(c, DIRT, (1 - sm(0.124, 0.140, Math.abs(p.x))) * 0.3);
  }
  if (tag === "lamp" || (tag === "body" && p.z > 0.385 && n.z > 0.4)) {
    for (const s of [-1, 1]) {
      const r = Math.hypot(p.x - s * 0.058, p.y - 0.190);
      mix(c, DARK, (1 - sm(0.028, 0.034, r)) * sm(0.022, 0.027, r) * 0.55);
      if (tag === "lamp") {
        const lens = 1 - sm(0.0195, 0.0225, r);
        mix(c, LENS, lens);
        mix(c, MUD, lens * sm(0.004, -0.02, p.y - 0.19 + (fbm(p, 80, 5) - 0.5) * 0.02) * 0.6);
        mix(c, [225, 222, 208], lens * (1 - sm(0.003, 0.009, Math.hypot(p.x - s * 0.058 + 0.006, p.y - 0.197))) * 0.35);
        mix(c, [160, 108, 98], (1 - lens) * (1 - sm(0.001, 0.004, Math.abs(r - 0.0245))) * 0.5);
      }
    }
  }

  if (wheel) {
    const r = Math.hypot(p.y - wheel.y, p.z - wheel.z);
    if (tag === "hub" || tag === "dish") {
      const th = Math.atan2(p.y - wheel.y, -(p.z - wheel.z) * P.sx) - WPH;
      const gapk = sm(0.1, -0.75, Math.cos(th * 7)) * sm(0.017, 0.026, r) * (1 - sm(0.049, 0.057, r));
      mix(c, hex(0x4b4030), gapk * 0.8);
      mix(c, OCHRE_PALE, sm(0.55, 0.95, Math.cos(th * 7)) * 0.35);
      mix(c, DIRT, sm(0.045, 0.062, r) * 0.3);
      if (r < 0.022) { c = OCHRE.slice(); mul(c, 1 + (nz(p, 420, 101) - 0.5) * 0.12); groove(c, r - 0.018, 0.004, 0.9); mix(c, hex(0x665844), (1 - sm(0.004, 0.007, r)) * 0.6); }
    }
    if (tag === "rim") mix(c, OCHRE_PALE, (1 - sm(0.002, 0.007, Math.abs(r - 0.075))) * 0.25);
    if (tag === "inner") { mix(c, DIRT, 0.35 + 0.3 * fbm(p, 25, 79)); groove(c, r - 0.045, 0.004, 0.7); }
    if (tag === "tread") {
      // scuffed running face
      mix(c, MUD, sm(0.35, 0.7, fbm(p, 26, 81)) * 0.45);
      groove(c, Math.abs(p.x) - 0.165, 0.004, 0.6);
    }
    // mud at the foot of each wheel
    const low = 1 - sm(0.012, 0.075, p.y + (fbm(p, 42, 83) - 0.5) * 0.07);
    mix(c, MUD, low * 0.85);
    mix(c, ALGAE, low * sm(0.45, 0.7, fbm(p, 30, 85)) * 0.6);
  }

  if (tag === "steer" || tag === "boss") {
    const d = p.clone().sub(HUB);
    const r = d.addScaledVector(AX, -d.dot(AX)).length();
    if (tag === "boss") { groove(c, r - 0.018, 0.0035, 0.9); }
    mix(c, DIRT, (1 - sm(0.028, 0.045, r)) * (tag === "boss" ? 0 : 0.5));
  }
  if (tag === "broken") {
    mix(c, OCHRE_PALE, 0.5);
    const d = p.clone().sub(HUB); d.addScaledVector(AX, -d.dot(AX));
    const q = p.clone().sub(HUB);
    const dr = Math.abs(d.length() - SR) < 0.02 ? Math.hypot(d.length() - SR, q.dot(AX)) : Math.abs(q.dot(AX));
    mix(c, hex(0x57482f), (1 - sm(0.0055, 0.008, dr)) * 0.75);
  }

  // mud and green-grey algae along the lower edge
  if (tag === "body" || tag === "arch") {
    const h = p.y + (fbm(p, 24, 91) - 0.5) * 0.075 + (nz(p, 95, 93) - 0.5) * 0.022;
    const lim = tag === "arch" ? 0.015 : 0;
    const mud = 1 - sm(0.092 + lim, 0.150 + lim, h);
    mix(c, MUD, mud * (0.72 + 0.25 * fbm(p, 60, 95)));
    const al = (1 - sm(0.105 + lim, 0.180 + lim, h)) * sm(0.38, 0.66, fbm(p, 19, 97));
    mix(c, ALGAE, al * 0.85);
    mix(c, DIRT, (1 - sm(0.052, 0.082, h)) * 0.55);
    if (n.y < -0.6) mix(c, DIRT, 0.45);
  }

  // thin grey dust, a little thicker in hollows and at the back
  const hollow = tag === "body" && p.y < 0.27 && p.z < 0.04 && p.z > -0.2 && n.y > 0.5 ? 0.06 : 0;
  mix(c, DUST, sm(0.3, 1, n.y) * 0.02 + sm(-0.1, -0.38, p.z) * 0.08 + hollow);

  // fine grain, 1 to 3 px
  mul(c, 1 + (nz(p, 420, 101) - 0.5) * 0.13 + (nz(p, 170, 103) - 0.5) * 0.06);
  return c;
}

/* ---------- atlas ---------- */
const TEX = 1024, PAD = 3;
function unfold(ch) {
  const key = v => `${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)}`;
  const uv = new Map();
  ch.tris.forEach((t, i) => {
    const [a, b, c] = t.p;
    if (i === 0) {
      const ab = b.clone().sub(a), ac = c.clone().sub(a), L = ab.length();
      const x = ac.dot(ab) / L;
      uv.set(key(a), [0, 0]); uv.set(key(b), [L, 0]); uv.set(key(c), [x, Math.sqrt(Math.max(0, ac.lengthSq() - x * x))]);
    } else {
      // place the one new corner across the shared edge from the earlier triangle
      const nu = t.p.findIndex(v => !uv.has(key(v)));
      if (nu >= 0) {
        const a = t.p[(nu + 1) % 3], b = t.p[(nu + 2) % 3], c = t.p[nu];
        const A = uv.get(key(a)), B = uv.get(key(b));
        const before = ch.tris.slice(0, i).find(o => o.p.some(v => key(v) === key(a)) && o.p.some(v => key(v) === key(b)));
        const prev = uv.get(key(before.p.find(v => key(v) !== key(a) && key(v) !== key(b))));
        const ab = b.clone().sub(a), ac = c.clone().sub(a), L = ab.length();
        const x = ac.dot(ab) / L, y = Math.sqrt(Math.max(0, ac.lengthSq() - x * x));
        const ex = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], ey = [-ex[1], ex[0]];
        const side = Math.sign((prev[0] - A[0]) * ey[0] + (prev[1] - A[1]) * ey[1]) || -1;
        uv.set(key(c), [A[0] + ex[0] * x - side * ey[0] * y, A[1] + ex[1] * x - side * ey[1] * y]);
      }
    }
    t.q = t.p.map(v => uv.get(key(v)).slice());
  });
  // turn the chart to the tightest box
  let best = null;
  for (let k = 0; k < 36; k++) {
    const a = k * Math.PI / 36, co = Math.cos(a), si = Math.sin(a);
    const pts = ch.tris.flatMap(t => t.q.map(([x, y]) => [x * co - y * si, x * si + y * co]));
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
    if (h <= w + 1e-6 && (!best || w * h < best.area - 1e-9)) best = { area: w * h, co, si, x0, y0, w, h };
  }
  const { co, si, x0, y0 } = best;
  for (const t of ch.tris) t.q = t.q.map(([x, y]) => [x * co - y * si - x0, x * si + y * co - y0]);
  ch.w = best.w; ch.h = best.h;
}
function pack(charts) {
  charts.sort((a, b) => b.h - a.h);
  const fit = d => {
    let x = 0, y = 0, row = 0;
    for (const ch of charts) {
      const w = Math.ceil(ch.w * d) + 2 * PAD, h = Math.ceil(ch.h * d) + 2 * PAD;
      if (x + w > TEX) { x = 0; y += row; row = 0; }
      if (w > TEX || y + h > TEX) return false;
      ch.x = x; ch.y = y; ch.pw = w; ch.ph = h; x += w; row = Math.max(row, h);
    }
    return true;
  };
  let lo = 50, hi = 3000;
  for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (fit(m)) lo = m; else hi = m; }
  fit(lo);
  return lo;
}

function bake(parts) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const ctx = cv.getContext("2d");
  const img = ctx.createImageData(TEX, TEX), D = img.data;
  for (let i = 0; i < D.length; i += 4) { D[i] = 128; D[i + 1] = 90; D[i + 2] = 75; D[i + 3] = 255; }
  const charts = parts.flatMap(P => P.charts.map(ch => (ch.part = P, ch)));
  charts.forEach(unfold);
  const dens = pack(charts);
  const p = V(0, 0, 0), n = V(0, 0, 0);
  for (const ch of charts) {
    const T = ch.tris.map(t => {
      const q = t.q.map(([x, y]) => [x * dens + ch.x + PAD, y * dens + ch.y + PAD]);
      t.px = q;
      const [a, b, c] = q;
      return { t, a, b, c, den: (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]) };
    }).filter(o => Math.abs(o.den) > 1e-6);
    for (let y = ch.y; y < ch.y + ch.ph && y < TEX; y++) for (let x = ch.x; x < ch.x + ch.pw && x < TEX; x++) {
      let best = null, bm = -1e9;
      for (const o of T) {
        const { a, b, c, den } = o;
        const l0 = ((b[1] - c[1]) * (x + .5 - c[0]) + (c[0] - b[0]) * (y + .5 - c[1])) / den;
        const l1 = ((c[1] - a[1]) * (x + .5 - c[0]) + (a[0] - c[0]) * (y + .5 - c[1])) / den;
        const l2 = 1 - l0 - l1, m = Math.min(l0, l1, l2);
        if (m > bm) { bm = m; best = [o.t, l0, l1, l2]; if (m >= 0) break; }
      }
      if (!best) continue;
      const [t, l0, l1, l2] = best;
      p.set(0, 0, 0).addScaledVector(t.p[0], l0).addScaledVector(t.p[1], l1).addScaledVector(t.p[2], l2);
      n.set(0, 0, 0).addScaledVector(t.n[0], l0).addScaledVector(t.n[1], l1).addScaledVector(t.n[2], l2).normalize();
      const col = paint(p, n, ch.tag, ch.part);
      const i = (y * TEX + x) * 4;
      D[i] = col[0]; D[i + 1] = col[1]; D[i + 2] = col[2];
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------- assembly ---------- */
function geometry(P) {
  const pos = [], nor = [], uv = [];
  for (const ch of P.charts) for (const t of ch.tris) {
    for (let i = 0; i < 3; i++) {
      pos.push(t.p[i].x, t.p[i].y, t.p[i].z);
      nor.push(t.n[i].x, t.n[i].y, t.n[i].z);
      uv.push(t.px[i][0] / TEX, 1 - t.px[i][1] / TEX);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
function swapWinding(t) { [t.p[1], t.p[2]] = [t.p[2], t.p[1]]; }

export default function make() {
  const body = buildBody();
  buildColumn(body);
  const wheels = [
    buildWheel(-MISS, 1, "wheel_front_left"),
    buildWheel(MISS, -1, "wheel_rear_right"),
    buildWheel(-MISS, -1, "wheel_rear_left"),
  ];
  const steer = buildSteering();
  const stub = buildStub();
  const parts = [body, ...wheels, steer, stub];

  // outward winding for closed pieces (arches are sheets, wound by hand)
  for (const P of parts) {
    const arch = new Set(P.charts.filter(c => c.tag === "arch" || c.tag === "lamp" || c.tag === "column").flatMap(c => c.tris));
    for (const t of fixWinding(P)) if (t.flip && !arch.has(t)) swapWinding(t);
  }
  // lamps and column are open shells: face them away from their own axis
  for (const ch of body.charts) if (ch.tag === "lamp" || ch.tag === "column") for (const t of ch.tris) {
    const [a, b, c] = t.p;
    const fn = b.clone().sub(a).cross(c.clone().sub(a));
    const m = a.clone().add(b).add(c).divideScalar(3);
    const out = ch.tag === "lamp" ? V(0, 0, 1) : m.sub(FOOT).projectOnPlane(AX);
    if (fn.dot(out) < 0) swapWinding(t);
  }
  parts.forEach(P => computeNormals(P));
  const map = bake(parts);
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0, side: THREE.DoubleSide });

  const group = new THREE.Group();
  group.name = "ride_on_toy_car";
  const meshes = {};
  for (const P of parts) {
    const m = new THREE.Mesh(geometry(P), mat);
    m.name = P.name;
    m.castShadow = m.receiveShadow = true;
    meshes[P.name] = m;
    group.add(m);
  }

  // rest it: tip about the line from the good front wheel to the middle of the rear axle until
  // the bare corner meets the ground, so the two rear wheels share the axle's play
  const a = V(-MISS * WX, 0, WZ), b = V(0, 0, -WZ);
  const axis = b.clone().sub(a).normalize();
  const tilted = (mesh, ang) => {
    const q = new THREE.Quaternion().setFromAxisAngle(axis, ang);
    const src = mesh.geometry.attributes.position, v = V(0, 0, 0);
    let min = 1e9;
    for (let i = 0; i < src.count; i++) { v.fromBufferAttribute(src, i).sub(a).applyQuaternion(q).add(a); min = Math.min(min, v.y); }
    return min;
  };
  // which turn lowers the bare corner
  const probe = V(MISS * 0.11, 0.06, 0.34).sub(a).applyAxisAngle(axis, 0.01).add(a);
  const dir = probe.y < 0.06 ? 1 : -1;
  let lo = 0, hi = 0.4;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (tilted(meshes.body, dir * m) > tilted(meshes.wheel_front_left, dir * m)) lo = m; else hi = m;
  }
  const ang = dir * lo, q = new THREE.Quaternion().setFromAxisAngle(axis, ang);
  for (const mesh of group.children) {
    const g = mesh.geometry;
    g.translate(-a.x, -a.y, -a.z); g.applyQuaternion(q); g.translate(a.x, a.y, a.z);
  }
  const minY = m => { m.geometry.computeBoundingBox(); return m.geometry.boundingBox.min.y; };
  const ground = minY(meshes.wheel_front_left);
  for (const mesh of group.children) mesh.geometry.translate(0, -ground, 0);
  // the rear axle has play: one rear wheel hangs a little, the other rides up, both on the ground
  for (const nme of ["wheel_rear_left", "wheel_rear_right"]) meshes[nme].geometry.translate(0, -minY(meshes[nme]), 0);

  // each mesh gets its own origin
  for (const mesh of group.children) {
    mesh.geometry.computeBoundingBox();
    const c = mesh.geometry.boundingBox.getCenter(V(0, 0, 0));
    if (mesh.name === "body") c.set(0, 0, 0);
    mesh.geometry.translate(-c.x, -c.y, -c.z);
    mesh.position.copy(c);
  }
  return group;
}
