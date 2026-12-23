import * as THREE from "three";

// A wool blanket thrown down in a heap: one sheet, lofted through seven
// cross-sections so that each grid row follows a fold.

const COLS = 18;
const THICK = 0.012;

// Per cross-section (left to right): front edge z; fold A (z, height);
// fold B (z, height, how far it falls over); fold C (z, height); back edge z.
const ST = [
  { x: -0.575, f: 0.398, az: -0.020, ah: 0.016, bz: -0.135, bh: 0.030, o: 0.00, cz: -0.270, ch: 0.016, e: -0.360 },
  { x: -0.420, f: 0.430, az: 0.000, ah: 0.042, bz: -0.150, bh: 0.150, o: 0.10, cz: -0.305, ch: 0.050, e: -0.415 },
  { x: -0.235, f: 0.418, az: 0.105, ah: 0.142, bz: -0.092, bh: 0.236, o: 0.95, cz: -0.305, ch: 0.075, e: -0.425 },
  { x: -0.035, f: 0.398, az: 0.150, ah: 0.150, bz: -0.042, bh: 0.262, o: 1.00, cz: -0.285, ch: 0.060, e: -0.385 },
  { x:  0.175, f: 0.408, az: 0.085, ah: 0.100, bz: -0.045, bh: 0.200, o: 0.65, cz: -0.255, ch: 0.145, e: -0.415 },
  { x:  0.385, f: 0.430, az: 0.050, ah: 0.030, bz: -0.075, bh: 0.092, o: 0.00, cz: -0.230, ch: 0.172, e: -0.425 },
  { x:  0.575, f: 0.408, az: 0.060, ah: 0.015, bz: -0.085, bh: 0.022, o: 0.00, cz: -0.225, ch: 0.030, e: -0.355 },
];
// how far the two side edges pull in, row by row (long soft curves)
const LEFT  = [0, .008, .028, .050, .064, .070, .068, .058, .046, .036, .030, .030, .036, .044, .052, .060, .085];
const RIGHT = [.020, .004, 0, .006, .018, .032, .046, .056, .060, .056, .046, .034, .024, .020, .026, .040, .075];

// [from x, z, to x, z, height, half width]
const RIDGES = [
  [-0.42, 0.05, 0.02, 0.31, 0.034, 0.052],
  [0.46, -0.02, 0.08, 0.23, 0.070, 0.068],
];

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

function profile(s) {
  const { f, az, ah, bz, bh, o, cz, ch, e } = s;
  const valAB = Math.max(THICK, Math.min(ah, bh) * 0.50);
  const valBC = Math.max(THICK, Math.min(bh, ch) * 0.42);
  const r = [
    [f, THICK],
    [f - 0.078, THICK + 0.002],
    [lerp(f - 0.078, az + 0.11, 0.52), THICK + 0.004],
    [az + 0.112, THICK + 0.004],
    [az + 0.085, lerp(THICK, ah, 0.40)],
    [az + 0.050, lerp(THICK, ah, 0.83)],
    [az + 0.002, ah],
    [az - 0.042, lerp(THICK, ah, 0.80)],
    [lerp(az - 0.078, az - 0.085, o), valAB],
    [lerp(bz + 0.082, bz - 0.022, o), Math.max(valAB, bh * lerp(0.40, 0.36, o))],
    [lerp(bz + 0.060, bz + 0.098, o), bh * lerp(0.80, 0.60, o)],
    [bz + 0.022 * o, bh],
    [bz - 0.062, bh * 0.83],
    [lerp(bz - 0.062, cz, 0.55), valBC],
    [cz, Math.max(THICK, ch)],
    [cz - 0.055, Math.max(THICK, ch * 0.60)],
    [e, THICK],
  ];
  // where no fold falls over, share the rows out evenly between the two crests
  const even = 1 - smooth(0.1, 0.7, o);
  [8, 9, 10].forEach((j, m) => { r[j][0] = lerp(r[j][0], lerp(r[7][0], r[11][0], (m + 1) / 4), even); });
  // the cloth only doubles back under the fold that falls over
  for (let j = 1; j < r.length; j++) {
    if (o > 0.15 && (j === 9 || j === 10)) continue;
    r[j][0] = Math.min(r[j][0], r[j - 1][0] - 0.016);
  }
  return r;
}

const catmull = (p0, p1, p2, p3, t) =>
  0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t);

function buildSheet() {
  const profs = ST.map(profile);
  const ROWS = profs[0].length;
  const P = [], occ = [];
  const n = ST.length - 1;
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i <= COLS; i++) {
      const s = (i / COLS) * n;
      const k = Math.min(n - 1, Math.floor(s));
      const t = s - k;
      const ids = [Math.max(0, k - 1), k, k + 1, Math.min(n, k + 2)];
      const get = fn => catmull(fn(ids[0]), fn(ids[1]), fn(ids[2]), fn(ids[3]), t);
      let x = get(a => ST[a].x);
      let z = get(a => profs[a][j][0]);
      let y = get(a => profs[a][j][1]);
      const side = (i / COLS) * 2 - 1;
      const w = Math.pow(Math.abs(side), 3);
      x += side < 0 ? LEFT[j] * w : -RIGHT[j] * w;
      // two short rope folds running out into the flat end, each from its own pinch
      for (const [ax, az, bx, bz, rise, wide] of RIDGES) {
        const h = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
        const d = Math.hypot(x - ax - h * (bx - ax), z - az - h * (bz - az));
        if (j > 0 && j < 9 && i > 0 && i < COLS) y += rise * Math.pow(Math.sin(Math.PI * clamp(h * 0.9 + 0.06)), 0.8) * Math.exp(-((d / wide) ** 2));
      }
      // the flat end is never quite flat
      if (j > 0 && j < 4 && i > 0 && i < COLS) y += 0.006 * (1 + Math.sin(x * 13 + z * 7) * Math.sin(z * 19 - x * 5));
      // the big folds sag between two humps, so they roll instead of running like pipes
      if (j >= 10 && j <= 12) y *= 1 - 0.17 * Math.exp(-(((x - 0.085) / 0.085) ** 2));
      if (j >= 5 && j <= 7) y *= 1 - 0.20 * Math.exp(-(((x + 0.115) / 0.065) ** 2));
      y = Math.max(THICK, y);
      P.push(new THREE.Vector3(x, y, z));
      const o = clamp(get(a => ST[a].o));
      let c = 0;
      if (j === 8) c = 0.22 + 0.40 * o;
      if (j === 9) c = 0.10 + 0.70 * o;
      if (j === 13) c = 0.35;
      if (j === 3) c = 0.15;
      occ.push(c * smooth(0.02, 0.09, y + 0.02));
    }
  }
  return { P, occ, ROWS };
}

// ---------- noise ----------
const hash = (x, y) => {
  let h = (x | 0) * 374761393 + (y | 0) * 668265263;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), u), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
}
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.13 + 7, y * 2.13 + 3) * 0.3 + vnoise(x * 4.7 + 19, y * 4.7 + 11) * 0.15;
function rng(seed) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

export default function make() {
  const { P, occ, ROWS } = buildSheet();
  const id = (i, j) => j * (COLS + 1) + i;

  // cloth coordinates in metres, so nothing stretches: across the row, and from the front edge
  const CU = new Array(P.length), CV = new Array(P.length);
  for (let j = 0; j < ROWS; j++) {
    const a = [0];
    for (let i = 1; i <= COLS; i++) a.push(a[i - 1] + P[id(i, j)].distanceTo(P[id(i - 1, j)]));
    for (let i = 0; i <= COLS; i++) CU[id(i, j)] = a[i] - a[COLS / 2] + P[id(COLS / 2, j)].x;
  }
  for (let i = 0; i <= COLS; i++) {
    let s = 0;
    for (let j = 0; j < ROWS; j++) {
      if (j) s += P[id(i, j)].distanceTo(P[id(i, j - 1)]);
      CV[id(i, j)] = s;
    }
  }
  // ease neighbouring rows into each other, so the edge does not zigzag in the texture
  for (let pass = 0; pass < 12; pass++) {
    const was = CU.slice();
    for (let j = 1; j < ROWS - 1; j++) {
      for (let i = 0; i <= COLS; i++) CU[id(i, j)] = was[id(i, j)] * 0.5 + (was[id(i, j - 1)] + was[id(i, j + 1)]) * 0.25;
    }
  }
  let u0 = Infinity, u1 = -Infinity, v1 = 0;
  for (let k = 0; k < P.length; k++) { u0 = Math.min(u0, CU[k]); u1 = Math.max(u1, CU[k]); v1 = Math.max(v1, CV[k]); }
  const PAD = 0.012;
  const SPAN = Math.max(u1 - u0, v1) + PAD * 2;
  const toUV = (cu, cv) => [(cu - u0 + PAD) / SPAN, (cv + PAD) / SPAN];

  // ---------- geometry ----------
  const tris = [];
  for (let j = 0; j < ROWS - 1; j++) {
    for (let i = 0; i < COLS; i++) {
      const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1);
      if (P[a].distanceTo(P[c]) <= P[b].distanceTo(P[d])) tris.push([a, b, c], [a, c, d]);
      else tris.push([a, b, d], [b, c, d]);
    }
  }
  const sheetTris = tris.length;
  // boundary loop, anticlockwise seen from above
  const loop = [];
  for (let i = 0; i < COLS; i++) loop.push(id(i, 0));
  for (let j = 0; j < ROWS - 1; j++) loop.push(id(COLS, j));
  for (let i = COLS; i > 0; i--) loop.push(id(i, ROWS - 1));
  for (let j = ROWS - 1; j > 0; j--) loop.push(id(0, j));

  const verts = P.map(p => p.clone());
  const uvs = P.map((_, k) => toUV(CU[k], CV[k]));
  // the thick edge: a short rounded lip hanging off the border
  const centre = new THREE.Vector2();
  loop.forEach(k => centre.add(new THREE.Vector2(CU[k], CV[k])));
  centre.divideScalar(loop.length);
  const lip = loop.map((k, m) => {
    const prev = P[loop[(m + loop.length - 1) % loop.length]], next = P[loop[(m + 1) % loop.length]];
    const tx = next.x - prev.x, tz = next.z - prev.z, l = Math.hypot(tx, tz) || 1;
    const ox = -tz / l, oz = tx / l; // outward
    const q = new THREE.Vector3(P[k].x + ox * 0.004, P[k].y - THICK, P[k].z + oz * 0.004);
    const inward = new THREE.Vector2(centre.x - CU[k], centre.y - CV[k]).normalize().multiplyScalar(0.011);
    verts.push(q);
    uvs.push(toUV(CU[k] + inward.x, CV[k] + inward.y));
    return verts.length - 1;
  });
  for (let m = 0; m < loop.length; m++) {
    const n = (m + 1) % loop.length;
    tris.push([loop[m], lip[m], lip[n]], [loop[m], lip[n], loop[n]]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(verts.flatMap(v => [v.x, v.y, v.z]), 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs.flat(), 2));
  geo.setIndex(tris.flat());
  geo.computeVertexNormals();
  const N = geo.getAttribute("normal");

  // concavity at each sheet vertex, for the painted valleys and pale tops
  const curv = P.map((p, k) => {
    const i = k % (COLS + 1), j = Math.floor(k / (COLS + 1));
    if (i === 0 || j === 0 || i === COLS || j === ROWS - 1) return 0;
    const m = new THREE.Vector3().add(P[id(i - 1, j)]).add(P[id(i + 1, j)]).add(P[id(i, j - 1)]).add(P[id(i, j + 1)]).multiplyScalar(0.25).sub(p);
    return clamp(m.dot(new THREE.Vector3(N.getX(k), N.getY(k), N.getZ(k))) / 0.018, -1, 1);
  });

  // ---------- paint ----------
  const S = 1024;
  const ppm = S / SPAN;
  const Y = new Float32Array(S * S), UP = new Float32Array(S * S), CC = new Float32Array(S * S), OC = new Float32Array(S * S);
  const inside = new Uint8Array(S * S);
  const px = k => [uvs[k][0] * S, (1 - uvs[k][1]) * S];
  for (let t = 0; t < sheetTris; t++) {
    const [a, b, c] = tris[t];
    const A = px(a), B = px(b), C = px(c);
    const den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
    if (Math.abs(den) < 1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]) - 2)), x1 = Math.min(S - 1, Math.ceil(Math.max(A[0], B[0], C[0]) + 2));
    const y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]) - 2)), y1 = Math.min(S - 1, Math.ceil(Math.max(A[1], B[1], C[1]) + 2));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        let l1 = ((B[1] - C[1]) * (x + 0.5 - C[0]) + (C[0] - B[0]) * (y + 0.5 - C[1])) / den;
        let l2 = ((C[1] - A[1]) * (x + 0.5 - C[0]) + (A[0] - C[0]) * (y + 0.5 - C[1])) / den;
        let l3 = 1 - l1 - l2;
        const min = Math.min(l1, l2, l3);
        const q = y * S + x;
        if (min < -0.06 || (min < -1e-4 && inside[q])) continue;
        if (min >= -1e-4) inside[q] = 1;
        Y[q] = l1 * P[a].y + l2 * P[b].y + l3 * P[c].y;
        UP[q] = l1 * N.getY(a) + l2 * N.getY(b) + l3 * N.getY(c);
        CC[q] = l1 * curv[a] + l2 * curv[b] + l3 * curv[c];
        OC[q] = l1 * occ[a] + l2 * occ[b] + l3 * occ[c];
      }
    }
  }

  const border = loop.map(k => [CU[k], CV[k]]);
  const edge = (cu, cv) => {
    let best = 1e9, along = 0, run = 0;
    for (let m = 0; m < border.length; m++) {
      const a = border[m], b = border[(m + 1) % border.length];
      const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-9;
      let t = ((cu - a[0]) * dx + (cv - a[1]) * dy) / L2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = cu - a[0] - t * dx, ey = cv - a[1] - t * dy, d = ex * ex + ey * ey;
      const len = Math.sqrt(L2);
      if (d < best) { best = d; along = run + t * len; }
      run += len;
    }
    return [Math.sqrt(best), along];
  };

  // damage places, in cloth metres
  const at = (i, j) => {
    const i0 = Math.floor(i), j0 = Math.floor(j), fi = i - i0, fj = j - j0;
    const f = A => lerp(lerp(A[id(i0, j0)], A[id(i0 + 1, j0)], fi), lerp(A[id(i0, j0 + 1)], A[id(i0 + 1, j0 + 1)], fi), fj);
    return [f(CU), f(CV)];
  };
  const burn = at(5.3, 2.75);
  const corner = [CU[id(COLS, 0)], CV[id(COLS, 0)]];
  const R = rng(911);
  const moths = [];
  [[0.055, 0.060, 0.017], [0.105, 0.032, 0.008], [0.040, 0.120, 0.010], [0.100, 0.092, 0.012], [0.150, 0.060, 0.006], [0.078, 0.150, 0.006], [0.030, 0.035, 0.009]]
    .forEach(([a, b, r]) => moths.push([corner[0] - a, corner[1] + b, r, 0.7 + R() * 0.7]));

  const color = document.createElement("canvas");
  color.width = color.height = S;
  const g = color.getContext("2d");
  const img = g.createImageData(S, S);
  const D = img.data;
  const DUST = new Float32Array(S * S);
  const alpha = new Uint8Array(S * S).fill(255);
  const mix = (c, t, a) => { c[0] += (t[0] - c[0]) * a; c[1] += (t[1] - c[1]) * a; c[2] += (t[2] - c[2]) * a; };

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const q = y * S + x;
      const cu = (x + 0.5) / ppm + u0 - PAD;
      const cv = (S - y - 0.5) / ppm - PAD;
      const h = Y[q], up = UP[q], cc = CC[q], oc = OC[q];
      const c = [100, 91, 81];
      // slow unevenness: old wool, a little felted
      const slow = fbm(cu * 6.5, cv * 6.5) - 0.5;
      const mid = fbm(cu * 27 + 40, cv * 27) - 0.5;
      mix(c, [110, 105, 97], clamp((fbm(cu * 3.6 + 9, cv * 3.6 + 2) - 0.45) * 2.2) * 0.55);

      // the two stripes near the end
      const wob = (vnoise(cu * 40, cv * 40) - 0.5) * 0.004;
      const d = cv + wob;
      const s1 = smooth(0.062, 0.069, d) * (1 - smooth(0.116, 0.123, d));
      const s2 = smooth(0.140, 0.146, d) * (1 - smooth(0.166, 0.172, d));
      const st = Math.max(s1, s2);
      if (st > 0) mix(c, [82, 34, 33], st * (0.90 - 0.34 * smooth(0.42, 0.75, fbm(cu * 11 + 3, cv * 23))));

      // twill and grain
      const twill = ((x + y) % 5 < 2 ? 1 : -0.65) * 0.028 * (0.55 + vnoise(x / 9, y / 9));
      const grain = (hash(x >> 1, y >> 1) - 0.5) * 0.085 + (vnoise(x / 3.1, y / 3.1) - 0.5) * 0.07;
      let k = 1 + twill + grain + slow * 0.13 + mid * 0.07;
      // fold tops paler, valleys darker
      k *= 1 + clamp(-cc) * 0.13 + smooth(0.07, 0.24, h) * 0.07 - clamp(cc) * 0.22 - oc * 0.30;
      c[0] *= k; c[1] *= k; c[2] *= k;

      const [bd, along] = edge(cu, cv);

      // bound edge: a hem, a soft seam line and whip stitches
      if (bd < 0.03) {
        const hem = 1 - smooth(0.020, 0.024, bd);
        mix(c, [84, 75, 66], hem * 0.42);
        const line = Math.exp(-(((bd - 0.0235) / 0.0022) ** 2));
        mix(c, [40, 34, 29], line * 0.50);
        const lite = Math.exp(-(((bd - 0.0185) / 0.0025) ** 2));
        mix(c, [146, 136, 121], lite * 0.32);
        const ph = (along + bd * 0.35 + (vnoise(along * 30, 3) - 0.5) * 0.006) / 0.017;
        const stitch = Math.exp(-(((ph - Math.floor(ph) - 0.5) / 0.14) ** 2)) * (1 - smooth(0.015, 0.02, bd)) * smooth(0.35, 0.5, fbm(along * 9, 8));
        mix(c, [46, 38, 32], stitch * 0.55);
      }

      // damp dirt along the edge that lies on the ground
      const low = 1 - smooth(0.022, 0.065, h);
      if (low > 0) {
        const reach = 0.012 + 0.105 * Math.pow(fbm(cu * 8 + 5, cv * 8 + 17), 2.2) * 2;
        const rag = (fbm(cu * 55, cv * 55) - 0.5) * 0.035;
        const e = bd + rag;
        const m = (1 - smooth(reach * 0.35, reach * 1.15, e)) * low;
        mix(c, [50, 40, 31], clamp(m * (0.62 + fbm(cu * 30, cv * 30) * 0.55)) * 0.86);
        // a darker dried tide line, in places only
        const rim = Math.exp(-(((e - reach * 0.98) / (0.0028 + 0.0075 * vnoise(cu * 23, cv * 23))) ** 2)) * smooth(0.56, 0.72, fbm(cu * 11 + 31, cv * 11));
        mix(c, [46, 36, 27], rim * low * 0.46);
      }

      // matted dust on the tops
      const top = smooth(0.085, 0.175, h) * smooth(0.55, 0.9, up);
      if (top > 0) {
        const m = top * smooth(0.34, 0.66, fbm(cu * 15 + 2, cv * 15 + 4));
        DUST[q] = m;
        mix(c, [158, 152, 138], m * (0.66 + (vnoise(x / 4, y / 4) - 0.5) * 0.45));
      }

      // the moth-eaten corner: thin, pale, holed and nibbled
      const dc = Math.hypot(cu - corner[0], cv - corner[1]);
      if (dc < 0.27) {
        const thin = 1 - smooth(0.09, 0.22, dc + (fbm(cu * 30, cv * 30) - 0.5) * 0.11);
        const mesh = (x % 4 < 2) !== (y % 4 < 2) ? 1 : 0;
        mix(c, mesh ? [136, 127, 113] : [78, 69, 59], thin * 0.50);
        for (const [mu, mv, r, sq] of moths) {
          const dd = Math.hypot((cu - mu) * sq, (cv - mv) / sq) + (vnoise(cu * 260, cv * 260) - 0.5) * r * 0.9 - r;
          if (dd < 0) alpha[q] = 0;
          else if (dd < 0.012) mix(c, [72, 61, 49], (1 - dd / 0.012) * 0.6);
        }
        const bite = (1 - smooth(0.08, 0.2, dc)) * Math.pow(vnoise(along * 48, 5), 2) * 0.040 + (dc < 0.13 ? (vnoise(along * 190, 9) - 0.5) * 0.012 : 0);
        if (bd < bite) alpha[q] = 0;
      }

      // the burn: a ragged hole, charred, then browned, then fading out
      const bx = cu - burn[0], by = cv - burn[1];
      if (Math.abs(bx) < 0.14 && Math.abs(by) < 0.14) {
        const ex = bx * 0.94 + by * 0.34, ey = -bx * 0.34 + by * 0.94;
        const r = Math.hypot(ex / 1.3, ey);
        const a = Math.atan2(ey, ex);
        const lobe = (vnoise(Math.cos(a) * 2.3 + 8, Math.sin(a) * 2.3 + 8) - 0.5) * 0.034;
        const dd = r - 0.043 - lobe - (fbm(cu * 130, cv * 130) - 0.5) * 0.017;
        const soft = (fbm(cu * 34, cv * 34) - 0.5) * 0.028;
        mix(c, [88, 56, 33], (1 - smooth(0.004, 0.050, dd + soft)) * 0.82);
        mix(c, [36, 26, 19], (1 - smooth(0.001, 0.017, dd + soft * 0.4)) * 0.93);
        if (dd < 0) alpha[q] = 0;
      }

      D[q * 4] = c[0]; D[q * 4 + 1] = c[1]; D[q * 4 + 2] = c[2]; D[q * 4 + 3] = 255;
    }
  }
  for (let q = 0; q < S * S; q++) D[q * 4 + 3] = alpha[q];
  g.putImageData(img, 0, 0);

  // lint and stray fibres caught on the tops
  g.globalCompositeOperation = "source-atop";
  g.lineCap = "round";
  let placed = 0;
  for (let n = 0; n < 40000 && placed < 380; n++) {
    const x = R() * S, y = R() * S;
    if (DUST[(y | 0) * S + (x | 0)] < 0.45) continue;
    placed++;
    const a = R() * Math.PI * 2, l = 3 + R() * 7;
    g.strokeStyle = R() < 0.7 ? `rgba(168,160,146,${0.25 + R() * 0.35})` : `rgba(52,45,38,${0.3 + R() * 0.3})`;
    g.lineWidth = 0.8 + R() * 0.7;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (R() - 0.5) * 5, y + Math.sin(a) * l * 0.5 + (R() - 0.5) * 5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }

  // ---------- normal map: fine wrinkles gathering at the pinches, and the weave ----------
  const M = 512;
  const height = new Float32Array(M * M);
  const creases = [];
  const fan = (i, j, towards) => towards.forEach(([ti, tj, w, amp]) => creases.push([at(i, j), at(ti, tj), w, amp]));
  fan(2.6, 7.0, [[5.8, 4.2, 0.011, 0.0042], [5.8, 8.6, 0.012, 0.0045], [1.0, 4.0, 0.010, 0.0032]]);
  fan(16.4, 6.2, [[12.8, 3.0, 0.012, 0.0040], [11.4, 3.4, 0.011, 0.0035]]);
  fan(16.6, 11.8, [[13.4, 9.6, 0.013, 0.0045], [13.6, 13.0, 0.010, 0.0034]]);
  fan(2.0, 12.4, [[4.8, 10.4, 0.012, 0.0038], [5.4, 14.0, 0.011, 0.0032]]);
  fan(3.0, 2.4, [[7.5, 1.3, 0.016, 0.0028]]);
  fan(13.6, 2.6, [[10.0, 1.2, 0.018, 0.0024]]);
  for (let y = 0; y < M; y++) {
    for (let x = 0; x < M; x++) {
      const cu = ((x + 0.5) / M) * SPAN + u0 - PAD;
      const cv = ((M - y - 0.5) / M) * SPAN - PAD;
      let h = (fbm(cu * 16, cv * 16) - 0.5) * 0.0065 + (vnoise(x / 1.7, y / 1.7) - 0.5) * 0.0010;
      for (const [a, b, w, amp] of creases) {
        const dx = b[0] - a[0], dy = b[1] - a[1];
        const t = clamp(((cu - a[0]) * dx + (cv - a[1]) * dy) / (dx * dx + dy * dy));
        const d = Math.hypot(cu - a[0] - t * dx + (vnoise(cu * 14, cv * 14) - 0.5) * 0.018, cv - a[1] - t * dy);
        if (d < w * 3) h += amp * Math.sin(Math.PI * clamp(t * 0.92 + 0.04)) * Math.exp(-((d / w) ** 2));
      }
      height[y * M + x] = h;
    }
  }
  const nc = document.createElement("canvas");
  nc.width = nc.height = M;
  const ng = nc.getContext("2d");
  const ni = ng.createImageData(M, M);
  const step = SPAN / M;
  for (let y = 0; y < M; y++) {
    for (let x = 0; x < M; x++) {
      const gx = (height[y * M + Math.min(M - 1, x + 1)] - height[y * M + Math.max(0, x - 1)]) / (2 * step);
      const gy = (height[Math.max(0, y - 1) * M + x] - height[Math.min(M - 1, y + 1) * M + x]) / (2 * step);
      const l = Math.hypot(gx, gy, 1);
      const q = (y * M + x) * 4;
      ni.data[q] = (-gx / l) * 127.5 + 127.5;
      ni.data[q + 1] = (-gy / l) * 127.5 + 127.5;
      ni.data[q + 2] = (1 / l) * 127.5 + 127.5;
      ni.data[q + 3] = 255;
    }
  }
  ng.putImageData(ni, 0, 0);

  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({
    map, normalMap, roughness: 0.96, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "blanket";
  mesh.castShadow = mesh.receiveShadow = true;

  // sit on the ground, centred
  geo.computeBoundingBox();
  const b = geo.boundingBox;
  geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);

  const group = new THREE.Group();
  group.name = "blanket";
  group.add(mesh);
  return group;
}
