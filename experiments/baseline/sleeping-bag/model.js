import * as THREE from "three";

// A rolled quilted sleeping bag coming loose. One outer sheet runs from under the back, over the roll, down the front and
// out along the ground. Rows follow the profile (u = depth from the roll's middle, y = height), stations run along x.
// Every stitched line across the bag is a row, so the puffs show in the outline.

const PX = 1000; // pixels to a metre on the texture
const SIZE = 1024;

// ---------- noise ----------
const LAT = new Float32Array(65536);
{ let a = 20931; for (let i = 0; i < 65536; i++) { a = (a * 1664525 + 1013904223) >>> 0; LAT[i] = a / 4294967296; } }
const vn = (x, y) => {
  const X = Math.floor(x), Y = Math.floor(y); let f = x - X, g = y - Y;
  f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
  const x0 = X & 255, x1 = (X + 1) & 255, y0 = (Y & 255) << 8, y1 = ((Y + 1) & 255) << 8;
  return (LAT[y0 | x0] * (1 - f) + LAT[y0 | x1] * f) * (1 - g) + (LAT[y1 | x0] * (1 - f) + LAT[y1 | x1] * f) * g;
};
const fbm = (x, y, o = 3) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * vn(x, y); n += a; x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; a *= 0.5; } return s / n; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; };
const mul = (c, k) => { c[0] *= k; c[1] *= k; c[2] *= k; };
const segD = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(px - ax - dx * t, py - ay - dy * t);
};
const lineD = (x, y, pts) => { let m = 9; for (let i = 1; i < pts.length; i++) m = Math.min(m, segD(x, y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1])); return m; };

// ---------- shape ----------
const ROLL = [ // u, y; "V" rows are stitched lines
  [-0.100, 0.000], [-0.163, 0.046], [-0.156, 0.098], [-0.164, 0.142], [-0.130, 0.194], [-0.100, 0.199],
  [-0.080, 0.230], [-0.014, 0.243], [0.009, 0.230], [0.032, 0.241], [0.096, 0.213], [0.107, 0.188],
  [0.146, 0.172], [0.172, 0.121], [0.156, 0.092],
];
const SEAMS = [0, 2, 5, 8, 11, 14, 16, 18, 20];
const SX = [-0.205, -0.120, -0.015, 0.085, 0.178];
const SC = [0.92, 0.835, 1.0, 1.02, 0.95];
const jit = (j, i, k) => (LAT[(j * 37 + i * 101 + k * 211 + 5) & 65535] - 0.5) * 2;
const rows = ROLL.map(([u, y], j) => SX.map((x, i) => {
  const a = j === 0 ? 0 : i === 1 || i === 0 ? 0.002 : 0.005;
  return { x: x + (i === 1 ? 0.004 * jit(j, i, 3) : 0), u: j ? u * SC[i] + a * jit(j, i, 1) : -0.095, y: j ? y * SC[i] + a * jit(j, i, 2) : 0 };
}));
const T = (xs, us, ys) => xs.map((x, i) => ({ x, u: us[i], y: ys[i] }));
rows.push(
  T([-0.203, -0.118, -0.012, 0.086, 0.182], [0.186, 0.172, 0.194, 0.192, 0.184], [0.068, 0.062, 0.074, 0.070, 0.068]),
  T([-0.200, -0.112, -0.010, 0.088, 0.184], [0.246, 0.232, 0.250, 0.240, 0.244], [0.034, 0.036, 0.033, 0.037, 0.033]),
  T([-0.204, -0.105, -0.008, 0.090, 0.187], [0.298, 0.286, 0.308, 0.294, 0.298], [0.052, 0.064, 0.050, 0.060, 0.050]),
  T([-0.200, -0.105, -0.006, 0.090, 0.186], [0.352, 0.348, 0.360, 0.352, 0.352], [0.034, 0.038, 0.033, 0.036, 0.036]),
  T([-0.204, -0.110, -0.030, 0.050], [0.404, 0.416, 0.402, 0.410], [0.058, 0.048, 0.062, 0.050]),
  T([-0.200, -0.110, -0.030, 0.054], [0.456, 0.464, 0.452, 0.456], [0.036, 0.034, 0.038, 0.036]),
  T([-0.178, -0.110, -0.030, 0.056], [0.486, 0.516, 0.504, 0.506], [0.040, 0.050, 0.038, 0.042]),
);
const LAST = rows.length - 1;
// position of each row along the bag, from the average length between rows
const S = [0];
for (let j = 1; j <= LAST; j++) {
  let d = 0; const n = Math.min(rows[j].length, rows[j - 1].length);
  for (let i = 0; i < n; i++) d += Math.hypot(rows[j][i].u - rows[j - 1][i].u, rows[j][i].y - rows[j - 1][i].y) / n;
  S.push(S[j - 1] + d);
}
const KS = 1000 / S[LAST];
const RECT = { sheet: [12, 214], R: [198, 684], L: [198, 942], front: [218, 1000], lin: [762, 548], tog: [722, 800], under: [722, 850] };
const uv = (px, py) => [px / SIZE, 1 - py / SIZE];
const uvSheet = (s, x) => uv(RECT.sheet[0] + s * KS, RECT.sheet[1] + x * PX);
const uvSide = (k, u, y) => uv(RECT[k][0] + u * PX, RECT[k][1] - y * PX);
const uvLin = (a, q) => uv(RECT.lin[0] + a * PX, RECT.lin[1] + q * PX);

// the folded corner, on the ground plan (x, u)
const FA = [0.186, 0.354], FB = [0.058, 0.508];
const FL = Math.hypot(FB[0] - FA[0], FB[1] - FA[1]);
const FD = [(FB[0] - FA[0]) / FL, (FB[1] - FA[1]) / FL], FN = [FD[1], -FD[0]].map((v) => v * (FD[1] > 0 ? 1 : -1)); // FN points out, away from the bag
const FC = (() => { const c = [0.190, 0.512], a = (c[0] - FA[0]) * FD[0] + (c[1] - FA[1]) * FD[1]; const q = (c[0] - FA[0]) * FN[0] + (c[1] - FA[1]) * FN[1]; return { a, q }; })();
const plan = (a, q) => [FA[0] + FD[0] * a - FN[0] * q, FA[1] + FD[1] * a - FN[1] * q]; // q runs back over the bag

const TEAR = { s: S[9] + (S[10] - S[9]) * 0.52, x: 0.012 };
const CORD = [[0, 0.122], [2, 0.130], [4, 0.120], [6, 0.128], [8, 0.108], [10, 0.100], [11.5, 0.114], [13, 0.120], [14, 0.108], [15, 0.112], [16, 0.098], [17, 0.066], [17.7, 0.040], [18, 0.022]]; // row, x: painted
const PINCH = SX[1];
const at = (r, x) => { // a point on the sheet's mesh: along a row, or between two
  const f = r - Math.floor(r);
  const on = (R) => { let i = 0; while (i < R.length - 2 && x > R[i + 1].x) i++; const a = R[i], b = R[i + 1], t = (x - a.x) / (b.x - a.x); return new THREE.Vector3(x, a.y + (b.y - a.y) * t, a.u + (b.u - a.u) * t); };
  const p = on(rows[Math.floor(r)]); return f ? p.lerp(on(rows[Math.floor(r) + 1]), f) : p;
};
const sAt = (r) => { const j = Math.floor(r); return j >= LAST ? S[LAST] : S[j] + (S[j + 1] - S[j]) * (r - j); };
const G1 = [0.118, 0]; // where the roll leaves the ground at the front

// ---------- paint ----------
const OLIVE = [97, 95, 68], DARK = [33, 31, 24], RED = [108, 59, 52], MUD = [118, 100, 76], MOLD = [25, 27, 22];
const lining = (a, b) => { // woven check, a and b in millimetres
  const c = [...RED], m = (v, p) => ((v % p) + p) % p;
  const band = (v) => ss(0, 1.5, m(v, 34)) * (1 - ss(13, 14.5, m(v, 34)));
  mul(c, 1 - 0.3 * band(a)); mul(c, 1 - 0.3 * band(b));
  const thin = (v) => Math.exp(-(((m(v + 10, 34) - 17) / 1.5) ** 2));
  mix(c, [146, 124, 102], 0.42 * thin(a)); mix(c, [146, 124, 102], 0.42 * thin(b));
  return c;
};
// the layers seen edge-on: f runs from the outside of one layer (0) to the outside of the next (1)
const layer = (f, along, grain) => {
  let c, h;
  if (f < 0.6) { c = [...OLIVE]; mul(c, 0.70 + 0.32 * Math.sin(Math.PI * clamp((f + 0.12) / 0.75)) ** 0.8); h = 6 * Math.sin(Math.PI * clamp((f + 0.06) / 0.68)) ** 0.7; h += 0.7 * Math.sin(along / 2.6 + grain * 9) * Math.sin(Math.PI * f / 0.6); }
  else { c = lining(along, 8); mul(c, 0.55 + 0.4 * Math.sin(Math.PI * clamp((f - 0.58) / 0.36))); h = 3 * Math.sin(Math.PI * clamp((f - 0.6) / 0.32)) ** 0.7; }
  const gap = Math.max(ss(0.86, 0.95, f), 0.75 * Math.exp(-(((f - 0.6) / 0.035) ** 2)));
  mix(c, DARK, gap); h -= 4 * gap;
  return [c, h];
};

function paint() {
  const D = new Uint8ClampedArray(SIZE * SIZE * 4), H = new Float32Array(SIZE * SIZE);
  const put = (x, y, c, h) => { const i = y * SIZE + x, k = i * 4; D[k] = c[0]; D[k + 1] = c[1]; D[k + 2] = c[2]; D[k + 3] = 255; H[i] = h; };
  const each = (x0, y0, x1, y1, fn) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const [c, h] = fn(x, y); const g = (LAT[(y * 263 + x * 7919) & 65535] - 0.5) * 0.07 + (fbm(x / 34, y / 34, 3) - 0.5) * 0.16; mul(c, 1 + g); put(x, y, c, h + (LAT[(y * 877 + x * 331) & 65535] - 0.5) * 0.12); } };
  const seamS = SEAMS.map((j) => S[j] * PX);
  const cordS = new THREE.CatmullRomCurve3(CORD.map(([r, x]) => new THREE.Vector3(sAt(r), x, 0))).getSpacedPoints(90).map((q) => [q.x, q.y]);
  const c0 = plan(FC.a, FC.q);
  const uToS = (u) => { let j = 16; while (j < LAST - 1 && u > rows[j + 1][3].u) j++; return S[j] + (S[j + 1] - S[j]) * (u - rows[j][3].u) / (rows[j + 1][3].u - rows[j][3].u); };
  const flap = [[S[18], 0.19], [uToS(c0[1]), c0[0]], [S[LAST], 0.056]];
  const stain = [S[18] + 0.012, -0.085];

  // the outer sheet
  each(0, 0, SIZE, 428, (px, py) => {
    const s = (px - RECT.sheet[0]) / KS, x = (py - RECT.sheet[1]) / PX, sm = s * PX, xm = x * PX;
    const n1 = fbm(sm / 60, xm / 60, 3), n2 = fbm(sm / 16 + 40, xm / 16, 3), n3 = fbm(sm / 7 + 9, xm / 7 + 70, 2);
    let d1 = 999, k = 0; for (let i = 0; i < seamS.length; i++) { const d = Math.abs(sm - seamS[i] - (n1 - 0.5) * 4); if (d < d1) { d1 = d; k = i; } }
    const off = (k + (sm > seamS[k] ? 1 : 0)) % 2 ? 0 : 52; // cross seams are staggered from one channel to the next
    let dx = 999; for (const q of [-155, -50, 55, 160]) dx = Math.min(dx, Math.abs(xm - q - off + (n1 - 0.5) * 6));
    const onRoll = 1 - ss(S[14], S[15], s), dp = Math.abs(xm - PINCH * PX - (n1 - 0.5) * 3);
    const A = (d, w) => 1 - Math.exp(-d / w);
    let h = 12 * A(d1, 13) * (0.35 + 0.65 * A(dx, 11));
    const puck = Math.sin(xm / 2.9 + n1 * 14 + k * 2) * Math.exp(-d1 / 15) * ss(0, 4, d1) + 0.7 * Math.sin(sm / 2.8 + n1 * 12) * Math.exp(-dx / 13);
    const gather = Math.sin(sm / 3.3 + n1 * 11) * Math.exp(-dp / 24) * onRoll;
    h += 1.5 * puck + 2.4 * gather + 9 * (n1 - 0.5) + 2.5 * (n2 - 0.5);
    const c = [...OLIVE];
    mix(c, [124, 118, 92], 0.42 * A(d1, 20) * A(dx, 20)); // sun-faded puffs
    mul(c, (1 - 0.46 * Math.exp(-d1 / 6)) * (1 - 0.36 * Math.exp(-dx / 3.5)) * (1 + 0.09 * puck + 0.12 * gather));
    if (d1 < 1.1 && (xm + 500) % 7 < 4) mix(c, [150, 146, 116], 0.4);
    // water stain on the loose end
    const r = Math.hypot((s - stain[0]) / 1.05, (x - stain[1]) / 0.86) * PX + (n1 - 0.5) * 95 + (n2 - 0.5) * 26;
    const inS = 1 - ss(108, 121, r);
    mix(c, [88, 66, 43], 0.66 * inS * (0.8 + 0.4 * n2)); 
    mix(c, [46, 32, 21], 0.74 * ss(84, 112, r) * inS); mix(c, [66, 47, 30], 0.35 * Math.exp(-(((r - 62) / 7) ** 2)));
    // dried mud at the foot of the roll, back and front
    const m = Math.max(1 - ss(0.045, 0.085, s + (n2 - 0.5) * 0.06 + (n1 - 0.5) * 0.05), ss(S[14] - 0.022, S[14] + 0.012, s + (n2 - 0.5) * 0.05 + (n1 - 0.5) * 0.09) * (1 - ss(S[15] - 0.01, S[16] + 0.01, s + (n2 - 0.5) * 0.05 + (n1 - 0.5) * 0.08)));
    const md = m * (0.55 + 0.45 * ss(0.3, 0.6, n3));
    mix(c, MUD, 0.8 * md); mul(c, 1 - 0.2 * md * ss(0.5, 0.75, n2)); h += 1.4 * md;
    // black mold in the folds at the cone end
    const mo = ss(0.055, 0.165, x + (n1 - 0.5) * 0.09) * (0.24 + 0.85 * Math.exp(-d1 / 13)) * (1 - ss(S[15], S[17], s));
    mix(c, MOLD, 0.92 * ss(0.36, 0.62, mo * (0.45 + 0.6 * n3 + 0.55 * n2)));
    // the tied cord, in its pinch
    const cut = 1 - ss(S[14], S[14] + 0.02, s);
    h -= 7 * Math.exp(-((dp / 13) ** 2)) * cut; mul(c, 1 - 0.55 * Math.exp(-((dp / 8) ** 2)) * cut);
    let dc = dp, tw = sm + (xm - PINCH * PX) * 1.2; let dt = 99;
    if (s > S[12] && s < S[15]) { // two loose ends below the toggle
      const e = [[S[12], PINCH], [S[13] - 0.02, PINCH + 0.024], [S[13] + 0.012, PINCH + 0.020], [S[14] + 0.012, PINCH + 0.040]], g = [[S[12], PINCH], [S[13] - 0.022, PINCH - 0.018], [S[14] - 0.008, PINCH - 0.030]];
      dt = Math.min(lineD(s, x, e), lineD(s, x, g)) * PX; mul(c, 1 - 0.4 * Math.exp(-((dt / 7) ** 2)));
    }
    let d3 = 99; // the loose cord, thicker shadow on its low side
    if (x > 0) { d3 = lineD(s, x, cordS) * PX; const lo = lineD(s - 0.004, x + 0.003, cordS) * PX; mul(c, 1 - 0.62 * Math.exp(-((lo / 6.5) ** 2))); if (d3 < dc) { dc = d3; tw = sm + xm * 1.2; } }
    const rope = Math.max((1 - ss(3.2, 4.4, dp)) * cut, 1 - ss(3.4, 4.6, d3), 1 - ss(2.4, 3.6, dt));
    if (rope > 0) { mix(c, [140, 126, 99], rope); mul(c, 1 - rope * (0.32 * (0.5 + 0.5 * Math.sin(tw * 1.0)) + 0.25 * (Math.min(dc, dt) / 4))); h += 3.5 * rope; if (d3 < 5) h += 3 * Math.sqrt(1 - (d3 / 5) ** 2); }
    // shade round the folded corner
    if (x > 0.02) { if (s > S[17]) mul(c, 1 - 0.5 * Math.exp(-lineD(s, x, flap) * PX / 9)); }
    // the tear
    const ex = (x - TEAR.x) / 0.056, ds = (s - TEAR.s) * PX + 5 * ex + (n1 - 0.5) * 16;
    if (Math.abs(ex) < 1.3) {
      const w = 22 * Math.sqrt(Math.max(0, 1 - ex * ex)) * (0.8 + 0.4 * n1) + (n2 - 0.5) * 16, e = Math.abs(ds) - w + (Math.abs(ex) > 1 ? 280 * (Math.abs(ex) - 1) : 0);
      const lift = Math.exp(-Math.max(0, e) / 9);
      mul(c, 1 + 0.07 * lift * (e > 0 ? 1 : 0)); mix(c, [128, 122, 94], (1 - ss(0.8, 2.6, Math.abs(e - 1.2))) * 0.6 * ss(0.3, 0.6, n3));
      const inn = 1 - ss(-1.5, 0.3, e);
      if (inn > 0) { const cl = fbm(sm / 7 + n1 * 3, xm / 7, 3), f = [146, 141, 128]; mul(f, 0.80 + 0.30 * ss(0.25, 0.7, cl)); mul(f, 0.38 + 0.62 * ss(0, 7, -e)); mix(f, [150, 134, 104], 0.4 * ss(0.5, 0.75, n1)); mix(c, f, inn); h = h * (1 - inn) + inn * (6 + 6 * cl); }
    }
    return [c, h];
  });

  // the two ends, each one picture: the spiral of the roll and the edge of the loose end
  for (const [key, i] of [["R", 4], ["L", 0]]) {
    const top = rows.map((r) => [r[Math.min(i, r.length - 1)].u, r[Math.min(i, r.length - 1)].y]).slice(0, i ? 19 : LAST + 1);
    const cap = [...top.slice(0, 15), G1], cu = 0.0, cy = 0.108, R = new Float32Array(720);
    for (let a = 0; a < 720; a++) { const t = a / 720 * 2 * Math.PI, dx = Math.cos(t), dy = Math.sin(t); let best = 0.1; for (let q = 0; q < cap.length; q++) { const A = cap[q], B = cap[(q + 1) % cap.length], ex = B[0] - A[0], ey = B[1] - A[1], det = dx * ey - dy * ex; if (Math.abs(det) < 1e-9) continue; const r = ((A[0] - cu) * ey - (A[1] - cy) * ex) / det, v = ((A[0] - cu) * dy - (A[1] - cy) * dx) / det; if (r > 0 && v >= -0.001 && v <= 1.001) best = r; } R[a] = best; }
    const RS = R.map((_, a) => { let t = 0; for (let k = -70; k <= 70; k++) t += R[(a + k + 720) % 720]; return t / 141; });
    const [ox, oy] = RECT[key], y1 = key === "R" ? 688 : 946;
    each(0, y1 - 258, 716, y1, (px, py) => {
      const u = (px - ox) / PX, y = (oy - py) / PX, n1 = fbm(px / 40 + 50 * i, py / 40, 3), n2 = fbm(px / 13, py / 13 + 30 * i, 3);
      const th = Math.atan2(y - cy, u - cu), r = Math.hypot(u - cu, y - cy); let t = th / (2 * Math.PI); t -= Math.floor(t);
      const ti = Math.floor(t * 720) % 720, r0 = r / R[ti], rho = r0 >= 1 ? r0 : r / (RS[ti] + (R[ti] - RS[ti]) * r0 ** 3); let ph = (th + 0.72) / (2 * Math.PI); ph -= Math.floor(ph);
      let f, along, deep = 0;
      const tail = u > 0.1 && rho > 1;
      if (tail) { f = lineD(u, y, top) / 0.036; along = u * PX; if (f > 0.95) deep = 1; f = Math.min(f, 1); }
      else { let p = (1 - Math.min(rho, 1)) * 4.1 - ph ** 4 + (n1 - 0.5) * 0.55 * ss(1, 0.85, rho); f = p < 0 ? 0.3 : p - Math.floor(p); along = th * 95; deep = p < 0 ? 0.8 * Math.exp(-(1 - ph) / 0.022) : 0.5 * ss(3.3, 4, p); }
      let [c, h] = layer(f, along, n1); h += (n2 - 0.5) * 3;
      mix(c, DARK, deep * 0.8);
      const m = (1 - ss(0.022, 0.060, y + (n2 - 0.5) * 0.045 + (n1 - 0.5) * 0.03)) * (u < 0.2 ? 1 : 0.55); mix(c, MUD, 0.8 * m * (1 - 0.6 * deep)); h += m;
      if (i) { const mo = ss(-0.02, 0.10, y - 0.05 + (n1 - 0.5) * 0.12) * (1 - ss(0.14, 0.2, u)) * (0.42 + 0.58 * (1 - ss(0.04, 0.2, f) * (1 - ss(0.45, 0.62, f)))); mix(c, MOLD, 0.88 * ss(0.36, 0.66, mo * (0.1 + 0.85 * n2 + 0.75 * n1))); }
      return [c, h];
    });
  }

  // the front edge of the loose end
  each(0, 948, 716, 1008, (px, py) => {
    const t = clamp((RECT.front[1] - py) / 44), x = px - RECT.front[0]; const n = fbm(px / 18, py / 18, 3);
    const [c, h] = layer((1 - t) * 0.96, x, n); mix(c, [70, 50, 33], 0.55 * ss(0.35, 0.6, fbm(x / 60 + 5, 2, 2) + (x < 20 ? 0.15 : -0.2))); mix(c, MUD, 0.55 * (1 - ss(0.1, 0.4, t + (n - 0.5) * 0.5)));
    return [c, h];
  });

  // the lining on the folded corner, with its hem and the outside of the bag on the far side of the edge
  const C = [FC.a, FC.q], edge = (a, q) => { // how far outside the folded corner, in millimetres
    const e = (ax, aq, bx, bq) => { const dx = bx - ax, dq = bq - aq, l = Math.hypot(dx, dq); return ((q - aq) * dx - (a - ax) * dq) / l; };
    return Math.max(e(0, 0, C[0], C[1]), e(C[0], C[1], FL, 0)) * PX;
  };
  each(716, 430, SIZE, 786, (px, py) => {
    const a = (px - RECT.lin[0]) / PX, q = (py - RECT.lin[1]) / PX, n1 = fbm(px / 45 + 7, py / 45, 3), n2 = fbm(px / 13, py / 13, 3);
    const o = q > 0 ? edge(a, q) : Math.max(-a, a - FL) * PX;
    // the check runs square to the bag, so it lies at an angle to the fold
    const ca = (a * 0.76 + q * 0.65) * PX + (n1 - 0.5) * 8, cb = (-a * 0.65 + q * 0.76) * PX + (n1 - 0.5) * 8;
    let c = lining(ca, cb), h = 5 * (1 - Math.exp(-Math.abs(ca - 40) / 12)) + 7 * (n1 - 0.5) + 2 * (n2 - 0.5);
    mul(c, 1 - 0.38 * Math.exp(-Math.abs(ca - 40) / 5)); h += 1.4 * Math.sin(cb / 3 + n1 * 10) * Math.exp(-Math.abs(ca - 40) / 13);
    mul(c, 1 - 0.3 * Math.exp(-(((o + 9) / 1.6) ** 2))); h -= 1.2 * Math.exp(-(((o + 9) / 2.5) ** 2));
    mul(c, 0.9 + 0.35 * (n1 - 0.4));
    if (o > 8) { c = [...OLIVE]; mul(c, 0.95 - 0.5 * ss(16, 34, o)); } mix(c, DARK, 0.75 * Math.exp(-(((o - 9) / 2.2) ** 2))); h -= 3 * Math.exp(-(((o - 9) / 3) ** 2));
    mix(c, MUD, 0.6 * (1 - ss(-0.075, -0.045, q + (n2 - 0.5) * 0.03)));
    return [c, h];
  });
  // toggle, underside
  each(716, 786, SIZE, 830, (px, py) => { const c = [84, 60, 40], n = fbm(px / 26, py / 3, 3), d = Math.abs(px - 739); mul(c, 0.75 + 0.55 * n); mul(c, 1 - 0.55 * Math.exp(-((d / 3) ** 2))); return [c, 0]; });
  each(716, 830, SIZE, SIZE, (px, py) => { const c = [...OLIVE]; mul(c, 0.7); mix(c, MUD, ss(0.35, 0.65, fbm(px / 20, py / 20, 3))); return [c, 0]; });
  each(0, 1008, 716, SIZE, () => [[...OLIVE], 0]);

  const N = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = y * SIZE + x, l = x ? i - 1 : i, r = x < SIZE - 1 ? i + 1 : i, u = y ? i - SIZE : i, d = y < SIZE - 1 ? i + SIZE : i;
    const nx = clamp((H[l] - H[r]) / 2, -1.6, 1.6), ny = clamp((H[d] - H[u]) / 2, -1.6, 1.6), q = 127.5 / Math.hypot(nx, ny, 1), k = i * 4;
    N[k] = nx * q + 127.5; N[k + 1] = ny * q + 127.5; N[k + 2] = q + 127.5; N[k + 3] = 255;
  }
  const tex = (data, srgb) => { const cv = document.createElement("canvas"); cv.width = cv.height = SIZE; cv.getContext("2d").putImageData(new ImageData(data, SIZE, SIZE), 0, 0); const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return [tex(D, true), tex(N, false)];
}

// ---------- mesh ----------
function build() {
  const tris = []; // { v: [{p, uv, n?}], g }
  const V = (p, t, n) => ({ p, uv: t, n });
  const nrm = (a, b, c) => new THREE.Vector3().subVectors(b.p, a.p).cross(new THREE.Vector3().subVectors(c.p, a.p));
  const tri = (a, b, c, ref, g) => { tris.push({ v: nrm(a, b, c).dot(ref) >= 0 ? [a, b, c] : [a, c, b], g }); };
  const quad = (a, b, c, d, ref, g) => { if (a.p.distanceTo(c.p) <= b.p.distanceTo(d.p)) { tri(a, b, c, ref, g); tri(a, c, d, ref, g); } else { tri(a, b, d, ref, g); tri(b, c, d, ref, g); } };
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // the outer sheet, row by row
  const R = rows.map((r, j) => r.map((q) => V(v3(q.x, q.y, q.u), uvSheet(S[j], q.x))));
  for (let j = 0; j < LAST; j++) {
    const a = R[j], b = R[j + 1]; let i = 0, k = 0;
    while (i < a.length - 1 || k < b.length - 1) {
      const m = a[i].p.clone().add(b[k].p).multiplyScalar(0.5), ref = j < 14 ? v3(0, m.y - 0.1, m.z) : v3(0, 1, 0.5);
      const da = i < a.length - 1 ? a[i + 1].p.distanceTo(b[k].p) : 9, db = k < b.length - 1 ? b[k + 1].p.distanceTo(a[i].p) : 9;
      if (da <= db) { tri(a[i], a[i + 1], b[k], ref, "body"); i++; } else { tri(a[i], b[k + 1], b[k], ref, "body"); k++; }
    }
  }
  // the two ends
  const side = (key, i, sgn) => {
    const P = (x, u, y) => V(v3(x, y, u), uvSide(key, u, y)), out = v3(sgn, 0, 0);
    const pts = rows.map((r) => r[Math.min(i, r.length - 1)]).slice(0, i ? 19 : LAST + 1).map((q) => P(q.x, q.u, q.y));
    const g1 = P(SX[i] + 0.004 * sgn, G1[0], 0), cap = [...pts.slice(0, 15), g1];
    if (sgn > 0) { // pushed out like a cone
      const ring = Array.from({ length: 6 }, (_, q) => { const t = (q + 0.5) / 6 * Math.PI * 2; return P(SX[4] + 0.034 + 0.006 * jit(q, 3, 7), 0.004 + 0.080 * Math.cos(t), 0.110 + 0.058 * Math.sin(t)); });
      const tip = P(SX[4] + 0.060, 0.010, 0.106), an = (q) => { const t = Math.atan2(q.p.y - 0.108, q.p.z); return t < 0 ? t + 2 * Math.PI : t; };
      const O = [...cap].sort((a, b) => an(a) - an(b)); let a = 0, b = 0;
      while (a < O.length || b < 6) {
        const na = a < O.length ? an(O[(a + 1) % O.length]) + (a + 1 >= O.length ? 2 * Math.PI : 0) : 99, nb = b < 6 ? an(ring[(b + 1) % 6]) + (b + 1 >= 6 ? 2 * Math.PI : 0) : 99;
        if (na <= nb) { tri(O[a % O.length], O[(a + 1) % O.length], ring[b % 6], out, "body"); a++; } else { tri(ring[b % 6], ring[(b + 1) % 6], O[a % O.length], out, "body"); b++; }
      }
      for (let q = 0; q < 6; q++) tri(ring[q], ring[(q + 1) % 6], tip, out, "body");
    } else { const mid = P(SX[0] + 0.022, 0.0, 0.108); for (let q = 0; q < cap.length; q++) tri(cap[q], cap[(q + 1) % cap.length], mid, out, "body"); }
    const end = sgn > 0 ? P(FA[0], FA[1], 0) : P(-0.180, 0.492, 0), wall = [...pts.slice(14), end, g1];
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(wall.map((q) => new THREE.Vector2(q.p.z, q.p.y)), [])) tri(wall[a], wall[b], wall[c], out, "body");
    return [pts[0], g1, end];
  };
  const [r0, r1, r2] = side("R", 4, 1), [l0, l1, l2] = side("L", 0, -1);
  // the front edge, and the underside
  const F = (p) => V(p, uv(RECT.front[0] + p.x * PX, RECT.front[1] - (p.y > 0.01 ? 44 : 0))), top = R[LAST].map((q) => F(q.p)), fl = F(l2.p), fr = F(v3(FB[0], 0, FB[1]));
  const fz = v3(0, 0, 1); tri(top[0], top[1], fl, fz, "body"); tri(top[1], fr, fl, fz, "body"); tri(top[1], top[2], fr, fz, "body"); tri(top[2], top[3], fr, fz, "body");
  const ug = [l0, r0, r1, r2, fr, l2, l1].map((q) => V(q.p, uv(RECT.under[0] + 20 + (q.p.x + 0.2) * 500, RECT.under[1] + 10 + (q.p.z + 0.12) * 200)));
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(ug.map((q) => new THREE.Vector2(q.p.x, q.p.z)), [])) tri(ug[a], ug[b], ug[c], v3(0, -1, 0), "under");

  // the folded corner: round the fold, over the top, and its thick edge
  {
    const L = (a, q, y, ta = a, tq = q) => { const [x, u] = plan(a, q); return V(v3(x, y, u), uvLin(ta, tq)); }, g = "fold", up = v3(0, 1, 0), o3 = v3(FN[0], 0, FN[1]);
    const Ag = L(0, 0, 0, 0, -0.085), Bg = L(FL, 0, 0, FL, -0.085), Am = L(0.004, -0.020, 0.040, 0, -0.045), Bm = L(FL - 0.004, -0.020, 0.036, FL, -0.045);
    const At = L(0.006, 0.010, 0.071, 0, 0), Bt = L(FL - 0.006, 0.010, 0.066, FL, 0), Ct = L(FC.a, FC.q - 0.004, 0.061, FC.a, FC.q), M = L(FL * 0.5, FC.q * 0.42, 0.080);
    quad(Ag, Bg, Bm, Am, o3, g); quad(Am, Bm, Bt, At, v3(FN[0], 0.8, FN[1]), g);
    tri(At, Bt, M, up, g); tri(Bt, Ct, M, up, g); tri(Ct, At, M, up, g);
    const wall = (P, Q, y1, y2, sgn) => { // hangs from an edge of the corner down to the sheet
      const dx = Q.uv[0] - P.uv[0], dy = Q.uv[1] - P.uv[1], l = Math.hypot(dx, dy), n = [-dy / l * sgn * 0.033, dx / l * sgn * 0.033], dn = (q, y) => V(v3(q.p.x, y, q.p.z), [q.uv[0] + n[0], q.uv[1] + n[1]]);
      const mid = plan(FL * 0.5, FC.q * 0.4), m = v3((P.p.x + Q.p.x) / 2 - mid[0], 0, (P.p.z + Q.p.z) / 2 - mid[1]); quad(P, Q, dn(Q, y2), dn(P, y1), m, g);
    };
    wall(At, Ct, 0.030, 0.030, -1); wall(Ct, Bt, 0.030, 0.030, -1);
    const endc = (t, m, b, edge, a0, s) => { const e = V(edge, uvLin(a0 + 0.03 * s, -0.045)), o = v3(FD[0] * s, 0, FD[1] * s); tri(t, m, e, o, g); tri(m, b, e, o, g); }; // welded to the loose end's own edges
    endc(At, Am, Ag, R[18][4].p, 0, -1); endc(Bt, Bm, Bg, R[LAST][3].p, FL, 1);
    tri(Bt, V(v3(Bt.p.x, 0.030, Bt.p.z), uvLin(FL + 0.01, -0.03)), V(R[LAST][3].p, uvLin(FL + 0.03, -0.045)), v3(FD[0], 0, FD[1]), g); // closes the front end down to the sheet
  }

  // smooth shading inside each group, so the ends and edges read as stuffed rather than cut
  const sum = new Map(), key = (q, g) => g + q.p.toArray().map((v) => Math.round(v * 1e5)).join();
  const smooth = (list) => { for (const t of list) { const n = nrm(...t.v).normalize(); t.v.forEach((q, i) => { const e1 = t.v[(i + 1) % 3].p.clone().sub(q.p), e2 = t.v[(i + 2) % 3].p.clone().sub(q.p), k = key(q, t.g); if (!sum.has(k)) sum.set(k, v3(0, 0, 0)); sum.get(k).addScaledVector(n, e1.angleTo(e2)); }); } };
  smooth(tris);
  const nAt = (r, x) => { const j = Math.floor(r), pick = (row) => { let i = 0; while (i < row.length - 2 && x > row[i + 1].p.x) i++; const t = (x - row[i].p.x) / (row[i + 1].p.x - row[i].p.x); return sum.get(key(row[i], "body")).clone().normalize().lerp(sum.get(key(row[i + 1], "body")).clone().normalize(), t); }; return pick(R[j]).lerp(pick(R[Math.min(LAST, j + 1)]), r - j).normalize(); };
  const extra = tris.length;

  // stuffing pushing up through the tear: it wears the same stretch of the picture as the sheet below it
  {
    const B = (f, x, up) => { const r = 9 + f, n = nAt(r, x); return V(at(r, x).addScaledVector(n, up), uvSheet(sAt(r), x), up > 0.005 ? null : n); };
    const ring = [B(0.5, -0.058, -0.002), B(0.02, -0.022, -0.002), B(0.02, 0.040, -0.002), B(0.55, 0.080, -0.002), B(0.99, 0.045, -0.002), B(0.99, -0.020, -0.002)], a = B(0.5, -0.016, 0.028), b = B(0.52, 0.034, 0.034), n = nAt(9.5, 0.01);
    tri(ring[0], ring[1], a, n, "puff"); tri(ring[1], ring[2], b, n, "puff"); tri(ring[1], a, b, n, "puff"); tri(ring[2], ring[3], b, n, "puff"); tri(ring[3], ring[4], b, n, "puff"); tri(ring[4], ring[5], a, n, "puff"); tri(ring[4], a, b, n, "puff"); tri(ring[5], ring[0], a, n, "puff");
  }
  // the toggle on the tied cord, its back face left out
  {
    const o = at(12, PINCH), n = nAt(12, PINCH), x = v3(0.97, 0.2, 0).addScaledVector(n, -v3(0.97, 0.2, 0).dot(n)).normalize(), y = n.clone().cross(x), c = (a, b, h) => o.clone().addScaledVector(x, a * 0.019).addScaledVector(y, b * 0.008).addScaledVector(n, h);
    const f = (P, ref, w, h) => { const t = [[0, 0], [w, 0], [w, h], [0, h]].map(([a, b]) => uv(RECT.tog[0] + a, RECT.tog[1] + b)); quad(...P.map((p, i) => V(p, t[i])), ref, "tog" + tris.length); };
    const lo = -0.003, hi = 0.013;
    f([c(-1, -0.7, hi), c(1, -0.7, hi), c(1, 0.7, hi), c(-1, 0.7, hi)], n, 34, 12);
    for (const s of [-1, 1]) { f([c(-1, s * 0.7, hi), c(1, s * 0.7, hi), c(1, s, lo), c(-1, s, lo)], y.clone().multiplyScalar(s), 34, 14); f([c(s, -0.7, hi), c(s, 0.7, hi), c(s, 1, lo), c(s, -1, lo)], x.clone().multiplyScalar(s), 8, 10); }
  }
  smooth(tris.slice(extra));

  const pos = [], nor = [], tuv = [], idx = [], seen = new Map();
  for (const t of tris) for (const q of t.v) {
    const n = q.n || sum.get(key(q, t.g)).clone().normalize(), k = [...q.p.toArray(), ...n.toArray(), ...q.uv].map((v) => v.toFixed(5)).join();
    if (!seen.has(k)) { seen.set(k, pos.length / 3); pos.push(...q.p.toArray()); nor.push(...n.toArray()); tuv.push(...q.uv); }
    idx.push(seen.get(k));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(tuv, 2)); geo.setIndex(idx);
  geo.computeBoundingBox(); const bb = geo.boundingBox; geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  return geo;
}

export default function make(step) {
  if (step === "under") return null;
  const [map, normalMap] = paint(), group = new THREE.Group();
  const mesh = new THREE.Mesh(build(), new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.95, metalness: 0 }));
  mesh.name = "sleeping-bag"; group.name = "sleeping-bag"; group.add(mesh);
  return group;
}
