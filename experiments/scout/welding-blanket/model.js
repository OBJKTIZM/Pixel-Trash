import * as THREE from "three";

// A welding blanket, slumped: one end folded back, two broad folds, one corner turned over.
// The cloth is one surface drawn from both sides, with a narrow hem wall for its thickness.
// Cloth coordinates: a runs along the length (from the folded-back end), b across (+b is the front).

const T = 0.007;            // thickness at the hem
const C = 0.20;             // leg of the turned corner
const TEX = 1024, SHEET_H = 700;

// columns: [x, top height, skew across the width, which height profile]
// each broad fold is a rounded hump of six pieces that lands flat on the ground
const hump = (peak, u) => T + (peak - T) * Math.pow(0.5 * (1 + Math.cos(Math.PI * u)), 0.64);
const A1 = 0.156, B1 = 0.128;
const COLS = [
  [-0.270, 0.021,  0.050, 'f'],   // free end of the folded-back part
  [-0.466, 0.058,  0.012, 'f'],
  [-0.550, 0.073,  0.004, 'f'],
  [-0.625, 0.092,  0.000, 'f'],   // the rolled fold
  [-0.682, 0.090,  0.000, 'f'],
  [-0.714, 0.068,  0.000, 'f'],
  [-0.720, 0.039,  0.000, 'f'],
  [-0.700, 0.016,  0.000, 'f'],
  [-0.660, T,      0.000, 'f'],   // back on the ground
  [-0.520, 0.015,  0.000, 'f'],
  [-0.390, 0.022,  0.004, 'f'],
  [-0.250, T,      0.030, 'A'],
  [-0.188, hump(A1, -0.67), 0.050, 'A'],
  [-0.127, hump(A1, -0.35), 0.068, 'A'],
  [-0.060, A1,              0.074, 'A'],
  [ 0.006, hump(A1,  0.35), 0.066, 'A'],
  [ 0.068, hump(A1,  0.67), 0.042, 'A'],
  [ 0.130, T,      0.006, 'B'],
  [ 0.190, hump(B1, -0.67), -0.030, 'B'],
  [ 0.242, hump(B1, -0.35), -0.052, 'B'],
  [ 0.302, B1,              -0.064, 'B'],
  [ 0.362, hump(B1,  0.35), -0.060, 'B'],
  [ 0.418, hump(B1,  0.67), -0.040, 'B'],
  [ 0.478, T,     -0.012, 'B'],
  [ 0.590, T,     -0.003, 'B'],
  [ 0.720, T,      0.000, 'B'],
];
const G0 = 8;                     // the column where the cloth comes back to the ground
const ROWS = [-0.54, -0.45, -0.33, -0.19, -0.04, 0.12, 0.25, 0.34, 0.45, 0.54];
const HALF = 0.54, W = 2 * HALF;
const PROFILE = {
  f: [[-1, 0.58], [-0.7, 0.92], [-0.35, 1.00], [0.15, 0.82], [0.63, 1.00], [0.85, 0.82], [1, 0.55]],
  A: [[-1, 0.10], [-0.83, 0.52], [-0.6, 0.91], [-0.35, 0.99], [0.1, 0.92], [0.45, 0.98], [0.63, 0.88], [0.83, 0.54], [1, 0.12]],
  B: [[-1, 0.08], [-0.83, 0.36], [-0.6, 0.62], [-0.35, 0.74], [0.22, 0.98], [0.46, 1.00], [0.63, 0.88], [0.83, 0.55], [1, 0.14]],
};
const interp = (pts, v) => {
  if (v <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i], [x0, y0] = pts[i - 1];
    if (v <= x1) return y0 + (y1 - y0) * (v - x0) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const rr = (a, b) => a + (b - a) * rnd();
const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 0.9;

const N = COLS.length - 1, M = ROWS.length - 1;

// cloth length coordinate of every column, measured along the fold profile
const A = [0];
for (let i = 1; i <= N; i++) {
  A.push(A[i - 1] + Math.hypot(COLS[i][0] - COLS[i - 1][0], COLS[i][1] - COLS[i - 1][1]));
}
const L = A[N];

function sheetPoint(i, j) {
  const [x, h, skew, p] = COLS[i];
  const b = ROWS[j], v = b / HALF;
  const y = h <= T ? T : T + (h - T) * interp(PROFILE[p], v);
  let px = x + skew * v;
  // the edges of the cloth are a little slack, never dead straight
  const e = Math.pow(Math.abs(v), 3);
  let pz = b + e * (0.017 * Math.sin(i * 0.83 + (v > 0 ? 0.4 : 2.9)) - Math.sign(v) * 0.22 * (y - T));
  if (i === N) px += 0.014 * Math.sin(j * 0.9 + 0.5);
  if (i === 0) px += 0.012 * Math.sin(j * 1.3 + 2.0);
  return new THREE.Vector3(px, y, pz);
}

function paint() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext('2d');
  const SX = TEX / L, SY = SHEET_H / W;
  const OCHRE = '#6b5f4b', PALE = '#7d7360';

  const dab = (x, y, r, rgb, al) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rgb},${al})`);
    gr.addColorStop(0.55, `rgba(${rgb},${al * 0.7})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  };
  const line = (pts, width, style, dash) => {
    g.strokeStyle = style; g.lineWidth = width; g.lineCap = 'round';
    g.setLineDash(dash || []);
    g.beginPath();
    pts.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke();
    g.setLineDash([]);
  };
  const hemStrip = (x0, y0, x1, y1, ix, iy) => {
    // (ix, iy) points from the edge into the cloth
    const at = (d) => [[x0 + ix * d, y0 + iy * d], [x1 + ix * d, y1 + iy * d]];
    line(at(0.026), 0.052, 'rgba(48,42,32,0.16)');
    line(at(0.056), 0.008, 'rgba(34,29,21,0.30)');
    line(at(0.050), 0.005, 'rgba(150,142,120,0.22)');
    for (const d of [0.010, 0.043]) {
      line(at(d + 0.0028), 0.004, 'rgba(38,32,23,0.55)', [0.016, 0.011]);
      line(at(d), 0.004, 'rgba(132,123,102,0.85)', [0.016, 0.011]);
    }
    line(at(0.002), 0.006, 'rgba(146,138,116,0.20)');
  };
  const eyelet = (x, y) => {
    dab(x + 0.004, y + 0.005, 0.042, '35,27,15', 0.55);
    g.fillStyle = '#34322d'; g.beginPath(); g.arc(x, y, 0.0265, 0, 7); g.fill();
    const gr = g.createLinearGradient(x - 0.02, y - 0.02, x + 0.02, y + 0.02);
    gr.addColorStop(0, '#77746c'); gr.addColorStop(0.5, '#5b5850'); gr.addColorStop(1, '#3f3c36');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, 0.0235, 0, 7); g.fill();
    dab(x - 0.012, y + 0.014, 0.014, '95,70,52', 0.45);
    g.fillStyle = '#2d281f'; g.beginPath(); g.arc(x, y, 0.0105, 0, 7); g.fill();
  };

  // ---- the sheet, drawn in metres of cloth
  g.save();
  g.beginPath(); g.rect(0, 0, TEX, SHEET_H); g.clip();
  g.setTransform(SX, 0, 0, SY, 0, 0);
  g.fillStyle = OCHRE; g.fillRect(0, 0, L, W);
  const under = A[G0];                      // the folded-back end shows the underside
  g.fillStyle = PALE; g.fillRect(0, 0, under, W);
  // slow unevenness
  for (let k = 0; k < 260; k++) {
    const light = rnd() < 0.5;
    dab(rr(0, L), rr(0, W), rr(0.05, 0.17), light ? '160,152,132' : '52,46,36', rr(0.04, 0.08));
  }
  // scorching, gathered in the middle
  const aOfX = (x) => interp(COLS.slice(G0).map((c, i) => [c[0], A[G0 + i]]), x);
  const by = (b) => b + HALF;
  const patches = [[-0.04, 0.15, 0.11, 0.09], [-0.01, -0.10, 0.11, 0.11], [0.27, 0.07, 0.10, 0.09], [0.13, -0.01, 0.12, 0.10]];
  for (const [x, b, sx, sy] of patches) {
    const cx = aOfX(x), cy = by(b);
    for (let k = 0; k < 150; k++) {
      dab(cx + gauss() * sx, cy + gauss() * sy, rr(0.014, 0.046), rnd() < 0.55 ? '48,42,35' : '80,76,69', rr(0.08, 0.16));
    }
    for (let k = 0; k < 55; k++) {
      dab(cx + gauss() * sx * 0.55, cy + gauss() * sy * 0.55, rr(0.012, 0.034), '34,28,21', rr(0.07, 0.14));
    }
  }
  // the hem
  hemStrip(0, 0, L, 0, 0, 1);
  hemStrip(0, W, L, W, 0, -1);
  hemStrip(0, 0, 0, W, 1, 0);
  hemStrip(L, 0, L, W, -1, 0);
  // grime along the front hem
  for (let k = 0; k < 1300; k++) {
    const x = rr(A[G0] - 0.05, L);
    const depth = Math.abs(gauss()) * (0.060 + 0.040 * Math.sin(x * 7.3) * Math.sin(x * 3.1 + 1));
    dab(x, W - depth, rr(0.010, 0.034), rnd() < 0.75 ? '40,32,21' : '70,62,48', rr(0.09, 0.20));
  }
  for (let k = 0; k < 160; k++) {
    dab(rr(0.14, A[G0]), W - Math.abs(gauss()) * 0.04, rr(0.010, 0.028), '70,60,43', rr(0.05, 0.11));
  }
  // eyelets
  const E = 0.032;
  const n = 6;
  for (let k = 0; k <= n; k++) {
    const x = E + (L - 2 * E) * k / n;
    eyelet(x, E);
    if (k < n) eyelet(k === 3 ? x - 0.05 : x, W - E);
  }
  for (let k = 1; k < 3; k++) {
    eyelet(E, E + (W - 2 * E) * k / 3);
    eyelet(L - E, E + (W - 2 * E) * k / 3);
  }
  eyelet(L - 0.058, W - 0.062);           // the one the corner tore through

  // the soft shadow under the turned corner
  for (let k = 0; k <= 14; k++) {
    dab(k / 14 * C, W - C - 0.014, 0.030, '36,30,21', 0.34);
    dab(C + 0.014, W - C + k / 14 * C, 0.030, '36,30,21', 0.34);
  }

  // ---- burn holes: scorched ring, then the cloth gone
  const holes = [[-0.040, 0.175, 0.044], [0.318, 0.075, 0.035], [-0.005, -0.135, 0.030]];
  for (const [x, b, r] of holes) {
    const cx = aOfX(x), cy = by(b);
    for (let k = 0; k < 46; k++) {
      const t = rr(0, 6.283), d = r * rr(0.9, 1.9);
      dab(cx + Math.cos(t) * d, cy + Math.sin(t) * d, r * rr(0.45, 0.9), '42,33,23', rr(0.18, 0.34));
    }
    dab(cx, cy, r * 2.0, '30,23,16', 0.92);
    const ragged = (k0, rgb) => {
      g.fillStyle = rgb; g.beginPath();
      const first = r * k0;
      for (let k = 0; k <= 14; k++) {
        const t = k / 14 * 6.283, d = k % 14 ? r * k0 * rr(0.66, 1.24) : first;
        g[k ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * d, cy + Math.sin(t) * d);
      }
      g.fill();
    };
    ragged(1.16, '#1b1611');
    ragged(0.84, '#2e2920');
    dab(cx + r * 0.2, cy + r * 0.38, r * 0.5, '84,76,60', 0.3);      // cloth lying underneath
  }

  // ---- the long tear, from the front edge inward
  const tx = aOfX(0.115);
  const spine = [[tx + 0.015, W + 0.02], [tx - 0.008, W - 0.07], [tx - 0.016, W - 0.14], [tx - 0.048, W - 0.21], [tx - 0.058, W - 0.29], [tx - 0.088, W - 0.37]];
  const half = [0.046, 0.032, 0.023, 0.016, 0.008, 0.0];
  const L1 = [], R1 = [];
  for (let s = 0; s < spine.length - 1; s++) {
    for (let k = 0; k < 4; k++) {
      const f = k / 4;
      const x = spine[s][0] + (spine[s + 1][0] - spine[s][0]) * f;
      const y = spine[s][1] + (spine[s + 1][1] - spine[s][1]) * f;
      const w = half[s] + (half[s + 1] - half[s]) * f;
      L1.push([x - w * rr(0.75, 1.25), y + rr(-0.005, 0.005)]);
      R1.push([x + w * rr(0.75, 1.25), y + rr(-0.005, 0.005)]);
    }
  }
  const tip = spine[spine.length - 1];
  for (const side of [L1, R1]) for (const p of side) dab(p[0], p[1], rr(0.014, 0.026), '40,31,20', rr(0.40, 0.62));
  line([...L1, tip], 0.007, 'rgba(118,108,86,0.6)');
  line([...R1, tip], 0.007, 'rgba(118,108,86,0.6)');
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = '#000'; g.beginPath();
  [...L1, tip, ...R1.slice().reverse()].forEach((p, k) => g[k ? 'lineTo' : 'moveTo'](p[0], p[1]));
  g.fill();
  g.globalCompositeOperation = 'source-over';
  // loose threads across the mouth of the tear
  for (let k = 1; k < 17; k++) {
    const side = k % 2 ? L1 : R1, dir = k % 2 ? 1 : -1;
    const p = side[k];
    line([[p[0] - dir * 0.004, p[1]], [p[0] + dir * rr(0.012, 0.032), p[1] + rr(-0.016, 0.016)]], 0.0045, 'rgb(108,97,76)');
  }

  // ---- the front right corner, torn off through its eyelet
  const torn = [[0.228, 0], [0.190, 0.006], [0.158, 0.052], [0.122, 0.036], [0.092, 0.092], [0.078, 0.064], [0.056, 0.060], [0.046, 0.112], [0.026, 0.092], [0.018, 0.168], [0, 0.205]]
    .map(([x, d]) => [L - x, W - d]);
  for (const p of torn) dab(p[0], p[1], rr(0.020, 0.032), '56,45,29', 0.48);
  line(torn, 0.008, 'rgba(62,54,40,0.8)');
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = '#000'; g.beginPath();
  g.moveTo(L + 0.03, W + 0.05); g.lineTo(L - 0.24, W + 0.05); g.lineTo(L - 0.228, W);
  for (const p of torn) g.lineTo(p[0], p[1]);
  g.lineTo(L + 0.03, torn[torn.length - 1][1]);
  g.fill();
  g.globalCompositeOperation = 'source-over';
  // loose threads, bunched and bent, never in a row
  for (const k of [1, 2, 2, 4, 5, 5, 5, 7, 8, 9, 9]) {
    const p = torn[k], q = torn[k + 1], f = rr(0, 0.4);
    const x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f;
    const t = rr(0.1, 1.45), len = rr(0.007, 0.022);
    const mx = x + Math.cos(t) * len * 0.6, my = y + Math.sin(t) * len * 0.6;
    line([[x - 0.004, y - 0.004], [mx, my], [mx + Math.cos(t + rr(-0.9, 0.9)) * len * 0.5, my + Math.sin(t + rr(-0.9, 0.9)) * len * 0.5]], 0.0042, 'rgb(86,77,60)');
  }
  g.restore();

  // ---- the turned corner: underside of the front right corner, in its own patch
  const oy = SHEET_H + 24;
  g.save();
  g.beginPath(); g.rect(0, oy - 8, C * SX + 16, C * SY + 16); g.clip();
  g.setTransform(SX, 0, 0, SY, 0, oy);
  g.fillStyle = OCHRE; g.fillRect(-0.05, -0.05, C + 0.1, C + 0.1);
  for (let k = 0; k < 24; k++) dab(rr(0, C), rr(0, C), rr(0.04, 0.1), rnd() < 0.5 ? '160,152,132' : '52,46,36', rr(0.04, 0.08));
  hemStrip(-0.05, C, C + 0.05, C, 0, -1);
  hemStrip(0, -0.05, 0, C + 0.05, 1, 0);
  for (let k = 0; k < 60; k++) dab(rr(0, C), C - Math.abs(gauss()) * 0.04, rr(0.008, 0.024), '52,42,28', rr(0.06, 0.13));
  eyelet(0.040, C - 0.040);
  g.restore();

  // ---- fine weave grain over everything
  const img = g.getImageData(0, 0, TEX, TEX), d = img.data;
  const col = [], row = [];
  for (let k = 0; k < TEX; k++) { col.push(rr(-1, 1)); row.push(rr(-1, 1)); }
  for (let y = 0; y < TEX; y += 2) {
    for (let x = 0; x < TEX; x += 2) {
      const weave = ((x >> 1) + (y >> 1)) % 2 ? 1 : -1;
      const k = 1 + weave * 0.040 + (rnd() - 0.5) * 0.055 + col[x >> 1] * 0.014 + row[y >> 1] * 0.018;
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
        const o = ((y + dy) * TEX + x + dx) * 4;
        d[o] *= k; d[o + 1] *= k; d[o + 2] *= k;
      }
    }
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function build() {
  const pos = [], nor = [], uv = [], idx = [];
  const SX = TEX / L, SY = SHEET_H / W;
  const sheetUV = (a, b) => [a * SX / TEX, 1 - (b + HALF) * SY / TEX];
  const cornerUV = (a, b) => [a * SX / TEX, 1 - (SHEET_H + 24 + (b - (HALF - C)) * SY) / TEX];
  const vert = (p, n, t) => {
    pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(t[0], t[1]);
    return pos.length / 3 - 1;
  };
  // a face wound so that its front looks along `want`
  const tri = (a, b, c, want) => {
    const P = (k) => new THREE.Vector3(pos[3 * k], pos[3 * k + 1], pos[3 * k + 2]);
    const n = P(b).sub(P(a)).cross(P(c).sub(P(a)));
    if (n.dot(want) < 0) idx.push(a, c, b); else idx.push(a, b, c);
  };

  // ---- the sheet
  const P = [], AB = [];
  for (let i = 0; i <= N; i++) {
    P.push([]); AB.push([]);
    for (let j = 0; j <= M; j++) { P[i].push(sheetPoint(i, j)); AB[i].push([A[i], ROWS[j]]); }
  }
  // the folded-back end's front corner is cut on the diagonal: its tip is the part turned over
  const P1 = P[1][M], P2 = P[0][M - 2];
  P[0][M - 1] = P1.clone().lerp(P2, 0.5);
  P[0][M] = P1.clone();                     // closes up to nothing
  AB[0][M - 2] = [0, HALF - C];
  AB[0][M - 1] = [C / 2, HALF - C / 2];
  AB[0][M] = [C, HALF];

  const faces = [];
  const k = (i, j) => i * (M + 1) + j;
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = P[i][j], b = P[i + 1][j], c = P[i][j + 1], d = P[i + 1][j + 1];
    if (a.distanceTo(d) <= b.distanceTo(c)) faces.push(k(i, j), k(i, j + 1), k(i + 1, j + 1), k(i, j), k(i + 1, j + 1), k(i + 1, j));
    else faces.push(k(i, j), k(i, j + 1), k(i + 1, j), k(i + 1, j), k(i, j + 1), k(i + 1, j + 1));
  }
  // drop the triangles that closed up
  const at = (q) => P[Math.floor(q / (M + 1))][q % (M + 1)];
  for (let f = faces.length - 3; f >= 0; f -= 3) {
    const [a, b, c] = [at(faces[f]), at(faces[f + 1]), at(faces[f + 2])];
    if (b.clone().sub(a).cross(c.clone().sub(a)).length() < 1e-7) faces.splice(f, 3);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(P.flat().flatMap((p) => [p.x, p.y, p.z]), 3));
  sg.setIndex(faces);
  sg.computeVertexNormals();
  const sn = sg.getAttribute('normal');
  for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
    const n = new THREE.Vector3().fromBufferAttribute(sn, k(i, j));
    if (n.lengthSq() < 0.5) n.set(0, 1, 0);
    vert(P[i][j], n, sheetUV(...AB[i][j]));
  }
  idx.push(...faces);

  // ---- the hem wall
  // which way is "into the cloth" round the rolled fold
  const ROLL = { 3: [0.2, -1], 4: [0.55, -0.83], 5: [0.95, -0.3], 6: [1, 0.15], 7: [0.6, 0.45] };
  const inward = (i) => (ROLL[i] ? new THREE.Vector3(...ROLL[i], 0).normalize() : new THREE.Vector3(0, -1, 0));
  const wall = (p, q, out, dp, dq, ta, tb, tc, td) => {
    // p-q is the top edge, dp/dq the way down through the cloth
    const lift = (d) => out.clone().addScaledVector(d, -0.8).normalize();
    const p2 = p.clone().addScaledVector(dp, T).addScaledVector(out, 0.002);
    const q2 = q.clone().addScaledVector(dq, T).addScaledVector(out, 0.002);
    p2.y = Math.max(p2.y, 0); q2.y = Math.max(q2.y, 0);
    const a = vert(p, lift(dp), ta), b = vert(q, lift(dq), tb);
    const c = vert(q2, out, td), d = vert(p2, out, tc);
    tri(a, b, c, out); tri(a, c, d, out);
  };
  const edge = (i0, j0, i1, j1, out, ia, ib) => {
    const t0 = AB[i0][j0], t1 = AB[i1][j1];
    const at = (t, s) => sheetUV(t[0] + ia * s, t[1] + ib * s);
    wall(P[i0][j0], P[i1][j1], out, inward(i0), inward(i1),
      at(t0, 0.004), at(t1, 0.004), at(t0, 0.018), at(t1, 0.018));
  };
  const Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0);
  const NZ = Z.clone().negate();
  for (let i = 0; i < N; i++) edge(i, 0, i + 1, 0, NZ, 0, 1);
  for (let i = 1; i < N - 2; i++) edge(i, M, i + 1, M, Z, 0, -1);
  for (let j = 0; j < M - 2; j++) edge(N, j, N, j + 1, X, -1, 0);
  for (let j = 0; j < M - 2; j++) edge(0, j, 0, j + 1, X, 1, 0);

  // ---- the turned corner: a soft bend, then the tip lying back on the cloth
  const out = new THREE.Vector3(1, 0, 1).normalize();
  const F = [P1, P[0][M - 1], P2];
  const bend = [[0.006, 0.010], [0.022, 0.024], [0.006, 0.010]];
  const G = F.map((p, n) => p.clone().addScaledVector(out, bend[n][0]).add(new THREE.Vector3(0, bend[n][1], 0)));
  const under = P[1][M - 2];
  const tipP = new THREE.Vector3(under.x + 0.016, under.y + 0.024, under.z + 0.012);
  const fAB = [[C, HALF], [C / 2, HALF - C / 2], [0, HALF - C]];
  const gAB = [[C - 0.012, HALF], [C / 2 - 0.028, HALF - C / 2 + 0.028], [0, HALF - C + 0.012]];
  const pts = [...F, ...G, tipP], abs = [...fAB, ...gAB, [0, HALF]];
  const fl = [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4], [3, 4, 6], [4, 5, 6]];
  // smooth normals over the little flap, all looking up
  const fn = pts.map(() => new THREE.Vector3());
  for (const [a, b, c] of fl) {
    const n = pts[b].clone().sub(pts[a]).cross(pts[c].clone().sub(pts[a]));
    if (n.y < 0) n.negate();
    for (const q of [a, b, c]) fn[q].add(n);
  }
  const vi = pts.map((p, n) => vert(p, fn[n].normalize(), cornerUV(...abs[n])));
  for (const [a, b, c] of fl) tri(vi[a], vi[b], vi[c], new THREE.Vector3(0, 1, 0));
  const down = new THREE.Vector3(0, -1, 0);
  const lower = (t) => cornerUV(Math.max(t[0], 0.016), Math.min(t[1], HALF - 0.016));
  const upper = (t) => cornerUV(Math.max(t[0], 0.004), Math.min(t[1], HALF - 0.004));
  const back = new THREE.Vector3(-1, 0, 0.25).normalize(), side = new THREE.Vector3(0.25, 0, -1).normalize();
  for (const [a, b, o] of [[0, 3, side], [3, 6, side], [6, 5, back], [5, 2, back]]) {
    wall(pts[a], pts[b], o, down, down, upper(abs[a]), upper(abs[b]), lower(abs[a]), lower(abs[b]));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

export default function make() {
  seed = 7;
  const geo = build();
  geo.rotateY(THREE.MathUtils.degToRad(6));
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  const mat = new THREE.MeshStandardMaterial({
    map: paint(), roughness: 0.93, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5,
  });
  const blanket = new THREE.Mesh(geo, mat);
  blanket.name = 'blanket';
  const group = new THREE.Group();
  group.name = 'welding blanket';
  group.add(blanket);
  return group;
}
