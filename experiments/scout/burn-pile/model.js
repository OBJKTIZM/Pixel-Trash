import * as THREE from "three";

// A half-burnt yard fire: a low bank of loose ash, fallen in at the middle, under nine
// pieces of branch, board and one turned chair leg. Left (-X) burnt black and
// sunk, right (+X) only scorched, with pale ash spread under it.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

// ---------- noise ----------
const hash = (x, y, z, s = 0) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177) ^ Math.imul(s + 17, 2246822519 | 0);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function vnoise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  let u = x - i, v = y - j, w = z - k;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(i, j, k), hash(i + 1, j, k), u), l(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
    l(l(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), l(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w);
}
const fbm = (x, y, z) => vnoise(x, y, z) * 0.57 + vnoise(x * 2.1 + 9, y * 2.1, z * 2.1) * 0.29 + vnoise(x * 4.3, y * 4.3 + 5, z * 4.3) * 0.14;
function cells(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  let f1 = 9, f2 = 9, dy = 0, id = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
    const X = i + a, Y = j + b, Z = k + c;
    const px = X + 0.15 + 0.7 * hash(X, Y, Z, 1), py = Y + 0.15 + 0.7 * hash(X, Y, Z, 2), pz = Z + 0.15 + 0.7 * hash(X, Y, Z, 3);
    const d = Math.hypot(x - px, y - py, z - pz);
    if (d < f1) { f2 = f1; f1 = d; dy = y - py; id = hash(X, Y, Z, 4); } else if (d < f2) f2 = d;
  }
  return { f1, gap: f2 - f1, dy, id };
}

export default function make() {
  const tris = [];      // {p, n, c: chart-local coords, chart, info}
  const charts = [];    // {scale}
  const newChart = (scale = 1) => charts.push({ scale }) - 1;
  const flat = (a, b, c) => b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  const tri = (p, c, chart, info, n) => {
    const f = flat(...p);
    tris.push({ p, c, chart, info, n: n || [f, f, f] });
  };

  // ---------- the ash bank ----------
  const N = 18;
  const RING = [1, 0.84, 0.64, 0.43, 0.22];
  //           angle: 0 = +X (right), then toward the front (+Z), left, back
  const reach = [1.04, 0.88, 1.08, 0.98, 0.84, 1.07, 0.90, 1.08, 0.86, 0.96, 1.09, 0.85, 0.98, 1.08, 0.86, 1.05, 0.83, 0.94];
  const edge  = [.018, .014, .022, .016, .012, .018, .014, .012, .012, .016, .014, .016, .018, .016, .022, .020, .018, .022];
  const mid   = [.112, .118, .104, .092, .072, .066, .076, .060, .058, .072, .066, .074, .090, .100, .114, .110, .118, .116];
  const crest = [.190, .200, .178, .155, .115, .108, .122, .102, .096, .116, .108, .122, .145, .168, .190, .184, .200, .194];
  const inner = [.105, .098, .090, .075, .058, .054, .062, .052, .048, .056, .056, .062, .080, .090, .106, .108, .112, .108];
  const rings = RING.map((rf, k) => Array.from({ length: N }, (_, i) => {
    const t = (i + (k % 2) * 0.5) / N * Math.PI * 2;
    const j = reach[(i + k * 5) % N];
    const r = rf * (k === 0 ? reach[i] : 1 + (j - 1) * 0.5);
    const y = k === 0 ? 0 : [null, edge, mid, crest, inner][k][i];
    return V(Math.cos(t) * 0.628 * r - (k === 4 ? 0.03 : 0), y, Math.sin(t) * 0.558 * r);
  }));
  const centre = V(-0.05, 0.028, 0.01);
  const moundTris = [];
  for (let k = 0; k < 4; k++) for (let i = 0; i < N; i++) {
    const a = rings[k][i], b = rings[k][(i + 1) % N];
    const c = rings[k + 1][i], d = rings[k + 1][(i + 1) % N];
    if (k % 2 === 0) { moundTris.push([a, c, b], [b, c, d]); }        // inner ring turned half a step on
    else {
      // inner ring turned half a step back
      moundTris.push([a, d, b], [a, c, d]);
    }
  }
  for (let i = 0; i < N; i++) moundTris.push([rings[4][i], centre, rings[4][(i + 1) % N]]);
  const nrm = new Map();
  for (const t of moundTris) {
    const f = t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0]));
    for (const v of t) nrm.set(v, (nrm.get(v) || V(0, 0, 0)).add(f));
  }
  nrm.forEach(v => v.normalize());
  const ashChart = newChart(1);
  const ashInfo = { type: "ash" };
  for (const t of moundTris) tri(t, t.map(v => [v.x, v.z]), ashChart, ashInfo, t.map(v => nrm.get(v)));
  const underChart = newChart(0.12);
  const under = THREE.ShapeUtils.triangulateShape(rings[0].map(v => new THREE.Vector2(v.x, v.z)), []);
  for (const f of under) {
    let t = f.map(i => rings[0][i]);
    if (flat(...t).y > 0) t = [t[0], t[2], t[1]];
    tri(t, t.map(v => [v.x, v.z]), underChart, { type: "under" });
  }

  // height of the bank under a spot, so pieces can be laid on it
  function bank(x, z) {
    for (const [a, b, c] of moundTris) {
      const det = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
      const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / det;
      const v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / det;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) return a.y * u + b.y * v + c.y * (1 - u - v);
    }
    return 0;
  }
  const on = (x, z, lift = 0) => [x, bank(x, z) + lift, z];

  // ---------- pieces ----------
  const segments = []; // for contact shade on the ash

  // a bent, tapering round piece
  function tube(pts, radii, sides, info, { capA = true, capB = true, jagA = [], jagB = [], roll = 0 } = {}) {
    const P = pts.map(p => V(...p));
    const axis = P[P.length - 1].clone().sub(P[0]).normalize();
    info.o = P[0].clone(); info.u = axis;
    info.v = V(0, 1, 0).cross(axis).normalize(); info.w = axis.clone().cross(info.v);
    info.len = P[0].distanceTo(P[P.length - 1]);
    for (let j = 0; j < P.length - 1; j++) segments.push([P[j], P[j + 1], radii[j]]);
    let nPrev = info.v.clone();
    const R = [], along = [0];
    for (let j = 0; j < P.length; j++) {
      const T = P[Math.min(j + 1, P.length - 1)].clone().sub(P[Math.max(j - 1, 0)]).normalize();
      const Nn = nPrev.clone().addScaledVector(T, -nPrev.dot(T)).normalize(); nPrev = Nn;
      const B = T.clone().cross(Nn);
      R.push(Array.from({ length: sides }, (_, i) => {
        const a = i / sides * Math.PI * 2 + roll;
        const dir = Nn.clone().multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
        const jag = j === 0 ? (jagA[i] || 0) : j === P.length - 1 ? (jagB[i] || 0) : 0;
        const p = P[j].clone().addScaledVector(dir, radii[j]).addScaledVector(T, jag);
        p.y = Math.max(p.y, 0);
        return { p, n: dir };
      }));
      if (j) along.push(along[j - 1] + P[j].distanceTo(P[j - 1]));
    }
    const chart = newChart(info.scale || 1);
    const girth = Math.PI * 2 * Math.max(...radii) / sides;
    for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < sides; i++) {
      const k = (i + 1) % sides;
      const a = R[j][i], b = R[j][k], c = R[j + 1][k], d = R[j + 1][i];
      const ca = [along[j], i * girth], cb = [along[j], (i + 1) * girth], cc = [along[j + 1], (i + 1) * girth], cd = [along[j + 1], i * girth];
      tri([a.p, b.p, c.p], [ca, cb, cc], chart, info, [a.n, b.n, c.n]);
      tri([a.p, c.p, d.p], [ca, cc, cd], chart, info, [a.n, c.n, d.n]);
    }
    const cap = (ring, rev, r) => {
      const ch = newChart(info.scale || 1), ei = { ...info, end: true, mid: ring.reduce((s, q) => s.add(q.p), V(0, 0, 0)).divideScalar(sides) };
      const uv = i => [Math.cos(i / sides * 6.2832) * r, Math.sin(i / sides * 6.2832) * r];
      for (let i = 1; i < sides - 1; i++) {
        const id = rev ? [0, i + 1, i] : [0, i, i + 1];
        tri(id.map(q => ring[q].p), id.map(uv), ch, ei);
      }
    };
    if (capA) cap(R[0], true, radii[0]);
    if (capB) cap(R[R.length - 1], false, radii[radii.length - 1]);
  }

  // a short snapped-off twig: three sides and a broken end, its root inside the branch
  function twig(from, to, r, info) {
    const a = V(...from), b = V(...to), T = b.clone().sub(a).normalize();
    const n = V(0, 1, 0).cross(T).normalize(), m = T.clone().cross(n);
    const dirs = [0, 1, 2].map(i => n.clone().multiplyScalar(Math.cos(i * 2.094)).addScaledVector(m, Math.sin(i * 2.094)));
    const ring = dirs.map(d => a.clone().addScaledVector(d, r));
    const tip = dirs.map((d, i) => b.clone().addScaledVector(d, r * 0.6).addScaledVector(T, [0.016, -0.006, 0.002][i]));
    const chart = newChart(1), L = a.distanceTo(b), w = r * 1.6;
    for (let i = 0; i < 3; i++) {
      const k = (i + 1) % 3;
      tri([ring[i], ring[k], tip[k]], [[0, i * w], [0, (i + 1) * w], [L, (i + 1) * w]], chart, info, [dirs[i], dirs[k], dirs[k]]);
      tri([ring[i], tip[k], tip[i]], [[0, i * w], [L, (i + 1) * w], [L, i * w]], chart, info, [dirs[i], dirs[k], dirs[i]]);
    }
    tri(tip, [[0, 0], [w, 0], [0, w]], newChart(1), { ...info, end: true, mid: b });
  }

  // a sawn board; cutA / cutB are its end outlines as [along, across] pairs
  function board(from, to, width, thick, roll, info, { jagB, jagA, buryA = false } = {}) {
    const a = V(...from), b = V(...to), u = b.clone().sub(a), L = u.length(); u.divideScalar(L);
    const w = V(0, 1, 0).cross(u).normalize().applyAxisAngle(u, roll);
    const h = u.clone().cross(w).normalize();
    if (h.y < 0) { h.negate(); w.negate(); }
    Object.assign(info, { o: a, u, v: w, w: h, len: L });
    segments.push([a, b, width * 0.4]);
    const hw = width / 2;
    const left = jagA || [[0, 1], [0, -1]];                // from +w to -w
    const right = jagB || [[0, -1], [0, 1]];               // from -w to +w
    const out = [...left.map(([s, k]) => [s, k * hw]), ...right.map(([s, k]) => [L + s, k * hw])];
    if (THREE.ShapeUtils.area(out.map(q => new THREE.Vector2(...q))) < 0) out.reverse();
    const at = (q, side) => {
      const p = a.clone().addScaledVector(u, q[0]).addScaledVector(w, q[1]).addScaledVector(h, side * thick / 2);
      p.y = Math.max(p.y, 0); return p;
    };
    const faces = THREE.ShapeUtils.triangulateShape(out.map(q => new THREE.Vector2(...q)), []);
    for (const side of [1, -1]) {
      const chart = newChart(side > 0 ? 1 : 0.6);
      for (const f of faces) {
        let q = f.map(i => out[i]);
        if (flat(...q.map(x => at(x, side))).dot(h) * side < 0) q = [q[0], q[2], q[1]];
        tri(q.map(x => at(x, side)), q, chart, info);
      }
    }
    for (let i = 0; i < out.length; i++) {
      const p = out[i], q = out[(i + 1) % out.length];
      if (buryA && p[0] < 0.001 && q[0] < 0.001) continue;
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const chart = newChart(1);
      const end = Math.abs(q[0] - p[0]) < Math.abs(q[1] - p[1]);
      const ei = end ? { ...info, end: true, mid: at([(p[0] + q[0]) / 2, 0], 0) } : info;
      const quad = [at(p, -1), at(q, -1), at(q, 1), at(p, 1)];
      const cc = [[0, 0], [len, 0], [len, thick], [0, thick]];
      const mid = at([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], 0);
      // outward: the outline runs anticlockwise in (along, across)
      const outward = u.clone().multiplyScalar(q[1] - p[1]).addScaledVector(w, -(q[0] - p[0]));
      if (flat(quad[0], quad[1], quad[2]).dot(outward) < 0) {
        tri([quad[0], quad[2], quad[1]], [cc[0], cc[2], cc[1]], chart, ei);
        tri([quad[0], quad[3], quad[2]], [cc[0], cc[3], cc[2]], chart, ei);
      } else {
        tri([quad[0], quad[1], quad[2]], [cc[0], cc[1], cc[2]], chart, ei);
        tri([quad[0], quad[2], quad[3]], [cc[0], cc[2], cc[3]], chart, ei);
      }
    }
  }

  const J5 = [0.03, -0.01, 0.012, -0.015, 0];

  // the three still leaning on each other, back and right
  board([0.565, 0.03, -0.39], [0.035, 0.598, -0.085], 0.125, 0.034, 0.75, { type: "board", burn: -0.02, tipBurn: 1 },
    { jagB: [[-0.065, -1], [0.035, -0.45], [-0.055, 0.1], [-0.01, 0.55], [-0.09, 1]] });
  tube([[-0.29, 0.042, -0.51], [-0.11, 0.27, -0.33], [0.06, 0.40, -0.21], [0.23, 0.55, -0.095]],
    [0.052, 0.048, 0.043, 0.032], 5, { type: "bark", burn: 0.04, tipBurn: 0.6 }, { jagB: [0.05, -0.01, 0.015, -0.02, 0], roll: 0.4 });
  tube([on(0.45, 0.02, 0.01), [0.285, 0.39, -0.085], [0.09, 0.515, -0.125]],
    [0.042, 0.035, 0.026], 5, { type: "bark", burn: 0.0, tipBurn: 0.7 }, { capA: false, jagB: J5 });
  twig([0.06, 0.40, -0.21], [0.005, 0.485, -0.27], 0.028, { type: "bark", burn: 0.45, o: V(0.06, 0.4, -0.21), u: V(-0.5, 0.7, -0.5), v: V(1, 0, 0), w: V(0, 0.7, 0.7), len: 0.1 });

  // the chair leg, foot up, front right
  {
    const info = { type: "leg", burn: -0.08 };
    const A = V(0.305, 0.205, 0.01), B = V(-0.075, 0.122, 0.385);
    const u = B.clone().sub(A).normalize(), L = A.distanceTo(B);
    const at = s => A.clone().addScaledVector(u, s).toArray();
    const prof = [[0.130, 0.023], [0.165, 0.042], [0.195, 0.025], [0.280, 0.042], [L - 0.070, 0.022], [L - 0.030, 0.035], [L, 0.022]];
    info.prof = prof.map(p => p[0]);
    tube(prof.map(p => at(p[0])), prof.map(p => p[1]), 8, info, { capA: false });
    // square block where the seat joined it
    const v = V(0, 1, 0).cross(u).normalize(), w = u.clone().cross(v);
    const k = 0.039, c = [];
    for (const s of [0, 0.135]) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
      c.push(A.clone().addScaledVector(u, s).addScaledVector(v, x * k).addScaledVector(w, y * k));
    const bi = { ...info, o: A, u, v, w, len: L, burn: 0.15 };
    const faces = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
    for (const f of faces) {
      const q = f.map(i => c[i]), ch = newChart(1);
      const du = q[0].distanceTo(q[1]), dv = q[1].distanceTo(q[2]);
      const cc = [[0, 0], [du, 0], [du, dv], [0, dv]];
      tri([q[0], q[1], q[2]], [cc[0], cc[1], cc[2]], ch, bi);
      tri([q[0], q[2], q[3]], [cc[0], cc[2], cc[3]], ch, bi);
    }
    segments.push([A, A.clone().addScaledVector(u, 0.135), 0.04]);
    // the broken stretcher still in the block
    const s0 = A.clone().addScaledVector(u, 0.085).addScaledVector(v, 0.02);
    const dir = v.clone().multiplyScalar(0.85).addScaledVector(w, 0.5).normalize();
    const s1 = s0.clone().addScaledVector(dir, 0.11);
    tube([s0.toArray(), s1.toArray()], [0.019, 0.017], 5, { type: "leg", burn: 0.2, prof: [9, 9, 9, 9, 9, 9, 9] }, { capA: false, jagB: [0.025, -0.008, 0.006, -0.012, 0] });
  }

  // fallen across the front
  tube([on(-0.19, 0.41, 0.012), on(0.08, 0.34, 0.022), on(0.31, 0.31, 0.018), [0.585, 0.05, 0.245]],
    [0.030, 0.041, 0.045, 0.052], 5, { type: "bark", burn: 0.0 }, { jagA: [-0.035, 0.012, -0.015, 0.008, 0], jagB: J5, roll: 0.2 });
  twig(on(0.17, 0.33, 0.03), [0.20, 0.15, 0.50], 0.03, { type: "bark", burn: -0.1, o: V(0.2, 0.2, 0.34), u: V(0.2, 0.1, 1), v: V(1, 0, 0), w: V(0, 1, 0), len: 0.17 });

  // a board tipped over the right crest, its inner end down in the hollow
  board(on(0.01, -0.045, 0.012), [0.645, 0.285, 0.085], 0.115, 0.032, -0.45, { type: "board", burn: -0.05 },
    { buryA: true, jagB: [[0, -1], [-0.02, -0.35], [0.008, 0.3], [-0.07, 0.45], [-0.015, 1]] });

  // left side, burnt and sunk into the ash
  board(on(-0.035, 0.095, 0.015), [-0.63, 0.034, -0.02], 0.125, 0.036, 0.35, { type: "board", burn: 0.7 },
    { buryA: true, jagB: [[-0.08, -1], [0.02, -0.3], [-0.085, 0.15], [-0.015, 0.6], [-0.06, 1]] });
  tube([[-0.42, 0.035, 0.575], on(-0.31, 0.325, 0.03), on(-0.19, 0.20, 0.035), on(-0.035, 0.035, 0.02)],
    [0.045, 0.043, 0.040, 0.034], 5, { type: "bark", burn: 0.45 }, { capB: false, jagA: [-0.02, 0.01, -0.03, 0.005, 0] });
  twig(on(-0.31, 0.325, 0.035), [-0.445, 0.105, 0.30], 0.028, { type: "bark", burn: 0.6, o: V(-0.31, 0.12, 0.32), u: V(-1, 0.3, 0), v: V(0, 0, 1), w: V(0.3, 1, 0), len: 0.14 });
  tube([on(-0.01, -0.09, 0.02), on(-0.18, -0.165, 0.035), on(-0.33, -0.22, 0.04), [-0.555, 0.062, -0.31]],
    [0.040, 0.046, 0.042, 0.028], 5, { type: "bark", burn: 0.4 }, { capA: false, jagB: [0.05, -0.01, 0.01, -0.02, 0] });

  // ---------- pack the charts ----------
  const SIZE = 1024, PAD = 4;
  for (const t of tris) {
    const ch = charts[t.chart];
    ch.min = ch.min || [1e9, 1e9]; ch.max = ch.max || [-1e9, -1e9];
    for (const c of t.c) for (let i = 0; i < 2; i++) { ch.min[i] = Math.min(ch.min[i], c[i]); ch.max[i] = Math.max(ch.max[i], c[i]); }
  }
  const used = charts.filter(c => c.min);
  let ppm = 700;
  for (; ppm > 100; ppm -= 5) {
    for (const c of used) { c.W = Math.ceil((c.max[0] - c.min[0]) * ppm * c.scale) + PAD * 2; c.H = Math.ceil((c.max[1] - c.min[1]) * ppm * c.scale) + PAD * 2; }
    // skyline packing
    const sky = new Int32Array(SIZE);
    let ok = true;
    for (const c of [...used].sort((a, b) => b.H - a.H || b.W - a.W)) {
      let best = 1e9, bx = -1;
      for (let x = 0; x + c.W <= SIZE; x += 2) {
        let y = 0; for (let i = x; i < x + c.W && y < best; i++) y = Math.max(y, sky[i]);
        if (y < best) { best = y; bx = x; }
      }
      if (bx < 0 || best + c.H > SIZE) { ok = false; break; }
      c.x = bx; c.y = best; sky.fill(best + c.H, bx, bx + c.W);
    }
    if (ok) break;
  }
  for (const t of tris) {
    const c = charts[t.chart];
    t.q = t.c.map(v => [c.x + PAD + (v[0] - c.min[0]) * ppm * c.scale, c.y + PAD + (v[1] - c.min[1]) * ppm * c.scale]);
  }

  // ---------- paint ----------
  // what lies in the ash: charcoal crumbs and short burnt twig ends, thickest
  // round the middle and on the burnt side
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const twigEnds = [];
  while (twigEnds.length < 150) {
    const x = (rand() - 0.5) * 1.24, z = (rand() - 0.5) * 1.1;
    const keep = x < 0 || Math.hypot(x, z) < 0.3 ? 1 : 0.6;
    const a = rand() * 6.2832, len = 0.012 + rand() * rand() * 0.032, r = 0.0035 + rand() * 0.0032;
    if (rand() > keep || (x / 0.62) ** 2 + (z / 0.55) ** 2 > 0.92) continue;
    twigEnds.push([x, z, Math.cos(a), Math.sin(a), len, r, rand()]);
  }
  // how far out toward the uneven foot a spot lies: 0 middle, 1 the very edge
  function outward(x, z) {
    for (let i = 0; i < N; i++) {
      const a = rings[0][i], b = rings[0][(i + 1) % N];
      const det = a.x * b.z - a.z * b.x;
      const u = (x * b.z - z * b.x) / det, v = (a.x * z - a.z * x) / det;
      if (u >= -1e-6 && v >= -1e-6) return u + v;
    }
    return 0;
  }
  // pale drifts: x, z, long radius, short radius, turn
  const drifts = [[0.33, 0.22, 0.21, 0.095, -0.7], [0.30, -0.24, 0.17, 0.09, 0.6], [-0.20, 0.30, 0.13, 0.065, 0.35]];
  function segDist(px, py, pz, a, b) {
    const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z;
    const t = clamp(((px - a.x) * x + (py - a.y) * y + (pz - a.z) * z) / (x * x + y * y + z * z));
    return Math.hypot(px - a.x - x * t, py - a.y - y * t, pz - a.z - z * t);
  }

  const CHAR = [43, 38, 35], CRACK = [24, 21, 19];

  // crocodile char: small rounded blocks, low in contrast
  function charcoal(x, y, z, ny, size) {
    const c = cells(x / size, y / size, z / size);
    let col = mix(CHAR, [52, 47, 43], c.id);
    col = mix(col, [70, 65, 61], clamp(c.dy * 1.3) * 0.45);
    col = mix(col, CRACK, clamp(-c.dy * 1.2) * 0.35);
    col = mix(col, CRACK, (1 - smooth(0.02, 0.14, c.gap)) * 0.8);
    return col;
  }

  function ashColour(x, y, z) {
    const n = fbm(x * 8, 0, z * 8), m = fbm(x * 3.1 + 4, 1, z * 3.1), f = fbm(x * 27, 2, z * 27);
    const wx = x + (fbm(x * 11, 5, z * 11) - 0.5) * 0.11, wz = z + (fbm(x * 11, 9, z * 11) - 0.5) * 0.11;
    // mid grey, slowly uneven
    let col = mix([108, 103, 97], [128, 122, 114], smooth(0.34, 0.68, n));
    // darker toward the middle and the burnt side
    const burnt = smooth(0.14, -0.34, x + (m - 0.5) * 0.45);
    const middle = smooth(0.44, 0.10, Math.hypot(wx + 0.05, wz - 0.01));
    const dark = Math.max(burnt, middle * 0.85);
    col = mix(col, [62, 57, 53], dark * 0.92);
    // two or three soft pale drifts
    let pale = 0;
    for (const [cx, cz, a, b, turn] of drifts) {
      const dx = wx - cx, dz = wz - cz, c = Math.cos(turn), s = Math.sin(turn);
      pale = Math.max(pale, smooth(1.25, 0.25, Math.hypot((dx * c + dz * s) / a, (dz * c - dx * s) / b)));
    }
    col = mix(col, [153, 147, 137], pale * (0.55 + 0.5 * f));
    // powder: small soft clumps, barely there
    col = mix(col, f > 0.5 ? [156, 150, 140] : [62, 57, 52], Math.abs(f - 0.5) * 0.55);
    // fine black crumb where it is dark
    const grit = vnoise(x * 150, 7, z * 150);
    col = mix(col, [34, 30, 28], smooth(0.62, 0.78, grit) * (0.06 + dark * 0.8) * (1 - pale * 0.8));
    // the scorched halo round the foot, fading again at the very edge
    const o = outward(x, z) + (fbm(x * 13, 3, z * 13) - 0.5) * 0.22;
    col = mix(col, [52, 43, 36], smooth(0.70, 0.89, o) * 0.82);
    col = mix(col, [108, 94, 80], smooth(0.91, 1.04, o) * 0.6);
    return col;
  }

  // crumbs and twig ends lying on the ash
  function scatter(col, x, z) {
    // crumbs: one to a small square, where the square has one
    const S = 0.036, ix = Math.floor(x / S), iz = Math.floor(z / S);
    const rough = (vnoise(x * 190, 0, z * 190) - 0.5) * 0.006;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const X = ix + a, Z = iz + b;
      const cx = (X + hash(X, 0, Z, 11)) * S, cz = (Z + hash(X, 0, Z, 12)) * S;
      const often = (0.10 + 0.50 * Math.max(smooth(0.1, -0.3, cx), smooth(0.38, 0.1, Math.hypot(cx + 0.05, cz))))
        * (0.15 + 1.7 * smooth(0.35, 0.68, fbm(cx * 9, 6, cz * 9)));
      if (hash(X, 0, Z, 13) > often) continue;
      const r = 0.004 + 0.009 * hash(X, 0, Z, 14) ** 2;
      const d = Math.hypot(x - cx, (z - cz) * 1.2) + rough;
      const under = Math.hypot(x - cx - 0.003, (z - cz - 0.006) * 1.2) + rough;
      if (under < r * 1.25) col = mix(col, [42, 37, 34], 0.45 * smooth(r * 1.25, r * 0.6, under));
      if (d < r * 1.15) {
        const top = clamp((cz - z) / r);
        col = mix(col, mix([33, 29, 27], [96, 90, 84], top * top), smooth(r * 1.15, r * 0.7, d));
      }
    }
    for (const [x0, z0, ux, uz, len, r, tone] of twigEnds) {
      if (Math.abs(x - x0) > 0.07 || Math.abs(z - z0) > 0.07) continue;
      const t = (x - x0) * ux + (z - z0) * uz, e = (z - z0) * ux - (x - x0) * uz;
      const d = Math.max(Math.abs(e) - r, -t + e * 0.6, t - len + e * 0.6) + rough * 0.4;
      const ex = x - x0 - 0.004, ez = z - z0 - 0.008;
      const t2 = ex * ux + ez * uz, e2 = ez * ux - ex * uz;
      const sh = Math.max(Math.abs(e2) - r, -t2, t2 - len);
      if (d > 0 && sh < 0.003) col = mix(col, [40, 35, 32], 0.55 * smooth(0.003, -0.002, sh));
      if (d < 0.0025) {
        let c = tone < 0.22 ? [88, 66, 48] : [36, 32, 29];
        const lit = clamp((ux > 0 ? -e : e) / r);
        c = mix(c, [126, 119, 110], lit * 0.6);
        if (t > len - 0.006) c = mix(c, [150, 144, 134], 0.5);     // ashed over at the snapped end
        col = mix(col, c, smooth(0.0025, -0.0015, d));
      }
    }
    return col;
  }

  function shade(p, n, info) {
    const { x, y, z } = p;
    if (info.type === "under") return mix([70, 65, 60], [98, 93, 87], fbm(x * 9, 0, z * 9));
    if (info.type === "ash") {
      let col = scatter(ashColour(x, y, z), x, z);
      // shade under and beside the real pieces
      let near = 1;
      for (const [a, b, r] of segments) near = Math.min(near, segDist(x, y, z, a, b) - r);
      col = mix(col, [34, 29, 26], smooth(0.065, -0.005, near) * 0.62);
      return col;
    }

    // ----- wood -----
    const d = p.clone().sub(info.o);
    const s = d.dot(info.u), a = d.dot(info.v), b = d.dot(info.w);
    const n1 = fbm(x * 8 + 2, y * 8, z * 8), n2 = fbm(x * 30, y * 30, z * 30);
    let col;
    if (info.end) {
      const r = p.distanceTo(info.mid);
      const ring = 0.5 + 0.5 * Math.sin(r * 620 + n2 * 4);
      col = mix([150, 116, 82], [116, 87, 61], ring * 0.45);
      col = mix(col, [92, 68, 48], smooth(0.5, 0.75, n2) * 0.6);
    } else if (info.type === "bark") {
      const g = fbm(s * 11, a * 110, b * 110);
      col = mix([86, 68, 54], [128, 104, 81], smooth(0.32, 0.68, g));
      col = mix(col, [58, 45, 36], smooth(0.40, 0.30, g) * 0.8);
      // bark gone in one or two long patches
      col = mix(col, mix([166, 132, 95], [140, 108, 76], vnoise(s * 9, a * 160, b * 160)), smooth(0.63, 0.72, fbm(s * 2.6 + 3, a * 30, b * 30)) * 0.75);
    } else if (info.type === "board") {
      const g = 0.5 + 0.5 * Math.sin((a + b * 0.6) * 340 + fbm(s * 5, a * 25, b * 25) * 9);
      col = mix([155, 123, 89], [118, 90, 64], g * g * g * 0.8);
      col = mix(col, [134, 118, 100], smooth(0.45, 0.72, fbm(s * 4, a * 14 + 7, b * 14)) * 0.65); // weathered grey
    } else { // chair leg: old brown varnish, worn through here and there
      const g = fbm(s * 12, a * 120, b * 120);
      col = mix([108, 72, 50], [132, 92, 64], g);
      col = mix(col, [158, 132, 104], smooth(0.60, 0.72, fbm(s * 14, a * 38, b * 38)) * 0.85);
      // turned grooves: dark in the necks, a light lip on the beads
      for (const at of [info.prof[0] + 0.008, info.prof[2], info.prof[4]]) col = mix(col, [52, 34, 24], smooth(0.011, 0.002, Math.abs(s - at)) * 0.8);
      for (const at of [info.prof[1], info.prof[3], info.prof[5]]) col = mix(col, [170, 138, 106], smooth(0.012, 0.002, Math.abs(s - at)) * 0.45);
    }

    // how burnt this spot is: worst to the left and in the middle
    const middle = smooth(0.30, 0.06, Math.hypot(x + 0.03, z - 0.02)) * smooth(0.30, 0.12, y);
    let burn = 0.46 - x * 1.35 + info.burn + middle * 0.55;
    if (info.tipBurn) burn += smooth(info.len - 0.27, info.len - 0.05, s) * info.tipBurn;
    if (info.type === "leg") burn += smooth(0.21, 0.03, s) * 0.55;
    burn += (n1 - 0.5) * 0.75 + (n2 - 0.5) * 0.28;

    // scorch: dull dark brown ahead of the black
    col = mix(col, [70, 48, 34], smooth(0.22, 0.52, burn) * 0.8);
    // scorched on the side that faced the fire
    const face = n.x * (-0.06 - x) + n.z * (0.02 - z);
    col = mix(col, [58, 40, 29], clamp(face * 2.5) * smooth(0.42, 0.62, n1) * 0.7);
    const black = smooth(0.54, 0.66, burn);
    if (black > 0) {
      const cc = charcoal(x - d.dot(info.u) * info.u.x * 0.3, y - s * info.u.y * 0.3, z - s * info.u.z * 0.3, n.y, 0.027);
      col = mix(col, cc, black);
    }
    // grey-white ash along the tops and the edge of the black
    const top = smooth(0.45, 0.92, n.y) * smooth(0.46, 0.72, fbm(x * 24, y * 24 + 3, z * 24));
    col = mix(col, [146, 141, 133], top * smooth(0.42, 0.7, burn) * 0.72);
    const edge = smooth(0.09, 0.0, Math.abs(burn - 0.56)) * smooth(0.50, 0.68, n2);
    col = mix(col, [150, 142, 132], edge * 0.6);
    // the foot of anything lying in the ash is dusted pale or sooted
    col = mix(col, x > 0 ? [95, 89, 82] : CRACK, smooth(0.06, 0.0, y) * 0.55);
    if (n.y < 0) col = mix(col, CRACK, -n.y * 0.35);
    return col;
  }

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d");
  const img = g.createImageData(SIZE, SIZE);
  const filled = new Uint8Array(SIZE * SIZE);
  const P = V(0, 0, 0), Nn = V(0, 0, 0);
  for (const t of tris) {
    const [a, b, c] = t.q;
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(det) < 1e-6) continue;
    const ha = Math.abs(det) / Math.hypot(b[0] - c[0], b[1] - c[1]);
    const hb = Math.abs(det) / Math.hypot(c[0] - a[0], c[1] - a[1]);
    const hc = Math.abs(det) / Math.hypot(a[0] - b[0], a[1] - b[1]);
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - 3)), x1 = Math.min(SIZE - 1, Math.ceil(Math.max(a[0], b[0], c[0]) + 3));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - 3)), y1 = Math.min(SIZE - 1, Math.ceil(Math.max(a[1], b[1], c[1]) + 3));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const u = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (py - c[1])) / det;
      const v = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (py - c[1])) / det;
      const w = 1 - u - v;
      const out = Math.min(u * ha, v * hb, w * hc);          // pixels inside the triangle
      if (out < -3) continue;
      const rank = out >= -0.01 ? 2 : 1;
      const k = y * SIZE + x;
      if (filled[k] >= rank) continue;
      filled[k] = rank;
      P.set(0, 0, 0).addScaledVector(t.p[0], u).addScaledVector(t.p[1], v).addScaledVector(t.p[2], w);
      Nn.set(0, 0, 0).addScaledVector(t.n[0], u).addScaledVector(t.n[1], v).addScaledVector(t.n[2], w).normalize();
      const col = shade(P, Nn, t.info);
      // fine grain and a slow unevenness
      let gr = 1 + (vnoise(P.x * 420, P.y * 420, P.z * 420) - 0.5) * 0.14 + (vnoise(P.x * 11 + 5, P.y * 11, P.z * 11) - 0.5) * 0.09;
      if (t.info.type === "ash") gr += (hash(x, y, 0, 21) - 0.5) * 0.13 + (vnoise(P.x * 190, 0, P.z * 190) - 0.5) * 0.12;
      img.data[k * 4] = col[0] * gr; img.data[k * 4 + 1] = col[1] * gr; img.data[k * 4 + 2] = col[2] * gr; img.data[k * 4 + 3] = 255;
    }
  }
  for (let k = 0; k < SIZE * SIZE; k++) if (!filled[k]) { img.data[k * 4] = 80; img.data[k * 4 + 1] = 70; img.data[k * 4 + 2] = 62; img.data[k * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.flipY = false;
  map.anisotropy = 8;

  // ---------- mesh ----------
  const pos = [], nor = [], uv = [];
  for (const t of tris) for (let i = 0; i < 3; i++) {
    pos.push(t.p[i].x, t.p[i].y, t.p[i].z);
    nor.push(t.n[i].x, t.n[i].y, t.n[i].z);
    uv.push(t.q[i][0] / SIZE, t.q[i][1] / SIZE);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.96, metalness: 0 }));
  mesh.name = "burn pile";
  const group = new THREE.Group();
  group.name = "burn pile";
  group.add(mesh);
  return group;
}
