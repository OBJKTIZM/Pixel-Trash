import * as THREE from "three";

// Shaggy bath mat, 680 x 450 mm, 25 mm pile, rucked into one fold near the +X end,
// with the front corner of that end flipped over to show its rubber back.
// Everything below is laid out in millimetres and scaled to metres at the end.

const T = 25; // pile and backing together

// Side profile of the mat's middle layer: x, height of the middle, how much it takes the skew
const PROF = [
  [-320, 12.5, 0], [-275, 12.5, 0], [-30, 12.5, 0.4], [12, 25, 1], [42, 56, 1],
  [76, 77.5, 1], [112, 67, 1], [145, 33, 1], [180, 12.5, 0.5], [272, 12.5, 0], [320, 12.5, 0],
];
const ARC = [0];
for (let i = 1; i < PROF.length; i++)
  ARC.push(ARC[i - 1] + Math.hypot(PROF[i][0] - PROF[i - 1][0], PROF[i][1] - PROF[i - 1][1]));
const HALF = ARC[ARC.length - 1] / 2;

// The fold is taller at the front and dies down toward the back, running a little askew
const rise = (z) => 0.68 + 0.32 * ((z + 225) / 450);
const skew = (z) => 24 * ((225 - z) / 450);

function seg(x) {
  let i = 0;
  while (i < PROF.length - 2 && x > PROF[i + 1][0]) i++;
  return [i, (x - PROF[i][0]) / (PROF[i + 1][0] - PROF[i][0])];
}
const arcAt = (x) => { const [i, t] = seg(x); return ARC[i] + (ARC[i + 1] - ARC[i]) * t - HALF; };

// A point of the mat: x along its length (flat), z across, h above its underside
function P(x, z, h) {
  const at = (i) => [PROF[i][0] + skew(z) * PROF[i][2], 12.5 + (PROF[i][1] - 12.5) * rise(z)];
  const normal = (i) => {
    let nx = 0, ny = 0;
    for (const [a, b] of [[i - 1, i], [i, i + 1]]) {
      if (a < 0 || b >= PROF.length) continue;
      const p = at(a), q = at(b), l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      nx -= (q[1] - p[1]) / l; ny += (q[0] - p[0]) / l;
    }
    const l = Math.hypot(nx, ny);
    return [nx / l, ny / l];
  };
  const [i, t] = seg(x);
  const a = at(i), b = at(i + 1), na = normal(i), nb = normal(i + 1);
  const mx = a[0] + (b[0] - a[0]) * t, my = a[1] + (b[1] - a[1]) * t;
  const nx = na[0] + (nb[0] - na[0]) * t, ny = na[1] + (nb[1] - na[1]) * t;
  return [mx + nx * (h - 12.5), my + ny * (h - 12.5), z];
}

/* ------------------------------ texture ------------------------------ */

const S = 1024;
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const hash = (x, y) => {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
};
const noise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  let u = x - xi, v = y - yi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x, y) => 0.57 * noise(x, y) + 0.29 * noise(x * 2.3 + 9, y * 2.3 + 4) + 0.14 * noise(x * 5.1 + 3, y * 5.1 + 7);
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const col = new Float32Array(S * S * 3);
const hgt = new Float32Array(S * S);

const PILE = [153, 134, 133];
const MATTED = [112, 108, 104];
const MOULD = [33, 34, 29];
const RUBBER = [178, 171, 154];

function mix(i, c, a) {
  for (let k = 0; k < 3; k++) col[i * 3 + k] += (c[k] - col[i * 3 + k]) * a;
}
function each(x0, y0, x1, y1, fn) {
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(S, Math.ceil(y1)); y++)
    for (let x = Math.max(0, Math.floor(x0)); x < Math.min(S, Math.ceil(x1)); x++) fn(x, y, y * S + x);
}
// a soft round dab, kept inside a box
function dab(cx, cy, r, c, a, box) {
  each(Math.max(box[0], cx - r), Math.max(box[1], cy - r), Math.min(box[2], cx + r), Math.min(box[3], cy + r), (x, y, i) => {
    const d = Math.hypot(x - cx, y - cy) / r;
    if (d < 1) mix(i, c, a * (1 - d * d) * (0.6 + 0.8 * noise(x / 2.2, y / 2.2)));
  });
}

// shaggy pile: short fat noodles of yarn lying every which way
function pile(box, scale, amount) {
  const [x0, y0, x1, y1] = box;
  const tint = new Float32Array(S * S);
  each(x0, y0, x1, y1, (x, y, i) => { hgt[i] = 0; });
  const step = 7.2 * scale;
  for (let gy = y0 - step; gy < y1 + step; gy += step)
    for (let gx = x0 - step; gx < x1 + step; gx += step) {
      const cx = gx + (rnd() - 0.5) * step, cy = gy + (rnd() - 0.5) * step;
      const ang = noise(cx / 60, cy / 60) * 5 + rnd() * 2.6;
      const L = (3 + rnd() * 3.5) * scale, w = (3.6 + rnd() * 1.4) * scale;
      const dx = Math.cos(ang), dy = Math.sin(ang), top = 0.55 + rnd() * 0.45, tn = rnd() - 0.5;
      each(Math.max(x0, cx - L - w), Math.max(y0, cy - L - w), Math.min(x1, cx + L + w), Math.min(y1, cy + L + w), (x, y, i) => {
        const t = Math.max(-L, Math.min(L, (x - cx) * dx + (y - cy) * dy));
        const d = Math.hypot(x - cx - dx * t, y - cy - dy * t) / w;
        const h = (1 - d * d) * top * (0.8 + 0.2 * (t / L));
        if (h > hgt[i]) { hgt[i] = h; tint[i] = tn; }
      });
    }
  each(x0, y0, x1, y1, (x, y, i) => {
    const k = 1 + (hgt[i] - 0.45) * 0.27 * amount + tint[i] * 0.09 + (noise(x / 1.7, y / 1.7) - 0.5) * 0.07;
    const slow = 1 + (fbm(x / 130, y / 130) - 0.5) * 0.14;
    for (let c = 0; c < 3; c++) col[i * 3 + c] = PILE[c] * k * slow;
  });
}

// how far the mildew reaches in from the front edge, at length x (mm)
const reach = (x) => 22 + 105 * Math.pow(fbm(x / 85 + 2.3, 0.7), 2) + 40 * Math.exp(-(((x + 190) / 90) ** 2));

function segDist(x, z, pts) {
  let best = 1e9;
  for (let k = 0; k + 1 < pts.length; k++) {
    const [ax, az] = pts[k], dx = pts[k + 1][0] - ax, dz = pts[k + 1][1] - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

function paintTop() {
  const K = 1.4, box = [0, 0, Math.round(2 * HALF * K), Math.round(450 * K)];
  pile(box, K, 1);
  each(...box, (x, y, i) => {
    const mx = x / K - HALF, mz = y / K - 225;
    // darker in the two valleys of the fold, paler along its crest
    const sx = mx <= -40 ? mx : mx - 24 * ((225 - mz) / 450) * 0.8;
    const bell = (c, w) => Math.exp(-(((sx - c) / w) ** 2));
    const shade = 1 - 0.17 * bell(-18, 24) - 0.15 * bell(182, 17) + 0.07 * bell(70, 30);
    for (let c = 0; c < 3; c++) col[i * 3 + c] *= shade;
    // matted flat and grey where feet stood
    const e = Math.hypot((mx + 112) / 165, (mz - 8) / 122) + (fbm(mx / 48, mz / 48) - 0.5) * 1.1 + (fbm(mx / 13, mz / 13) - 0.5) * 0.45;
    const m = smooth(1.15, 0.6, e);
    if (m > 0) {
      const tuft = hgt[i];
      hgt[i] = hgt[i] * (1 - 0.7 * m) + 0.3 * m * noise(x / 9, y / 3.2);
      mix(i, MATTED, m * 0.8);
      const lay = noise((x + y * 0.35) / 17, (y - x * 0.35) / 3.2) - 0.5;
      const dirt = smooth(0.42, 0.75, fbm(mx / 26 + 5, mz / 26));
      for (let c = 0; c < 3; c++) col[i * 3 + c] *= 1 + m * (lay * 0.2 - dirt * 0.14 + (tuft - 0.45) * 0.1);
    }
    // contact shadow round the flipped corner
    const gap = segDist(mx, mz, [[180, 225], [199, 104], [229, 84], [320, 105]]);
    if (gap < 24) for (let c = 0; c < 3; c++) col[i * 3 + c] *= 1 - 0.24 * smooth(24, 4, gap);
    // a damp wash under the mildew
    const d = 225 - mz, r = reach(mx);
    const w = smooth(r * 1.25, r * 0.15, d + (fbm(mx / 17, mz / 17) - 0.5) * 34);
    if (w > 0) {
      mix(i, [88, 84, 70], w * 0.55);
      mix(i, MOULD, w * w * smooth(0.36, 0.72, fbm(mx / 12 + 8, mz / 12)) * 0.75);
    }
    // the dried rim, only in places
    const edge = d - r * 0.98 + (fbm(mx / 14 + 3, mz / 14) - 0.5) * 26;
    const rim = Math.exp(-((edge / 5) ** 2)) * smooth(0.5, 0.68, noise(mx / 55, 3.3));
    if (rim > 0.02) mix(i, [86, 72, 60], rim * 0.55);
  });
  for (let n = 0; n < 1900; n++) {
    const mx = -340 + rnd() * 560, r = reach(mx);
    const d = r * Math.pow(rnd(), 1.7) * 1.05;
    const big = rnd() < 0.05;
    dab((mx + HALF) * K, (225 - d + 225) * K, (big ? 7 + rnd() * 7 : 1.5 + rnd() * 3.5) * K, MOULD,
      (big ? 0.35 : 0.3 + rnd() * 0.45) * (1 - 0.5 * d / r) * smooth(0.25, 0.55, fbm(mx / 60, 11)) * 1.3, box);
  }
}

// the edge of the mat: h runs from the underside (0) to the top of the pile
const RIMH = 26, RIMK = 0.92;
const rimRuns = []; // {x, y, w, front, flip, mx0, mx1}
let rimX = 0, rimRow = 0;
function rimSlot(len) {
  const w = len * RIMK;
  if (rimX + w > S) { rimX = 0; rimRow++; }
  const slot = { x: rimX, y: 968 + rimRow * 28, w };
  rimX += w;
  return slot;
}
function paintRims() {
  for (let row = 0; row <= rimRow; row++) pile([0, 966 + row * 28, S, Math.min(S, 966 + (row + 1) * 28)], 1, 0.9);
  for (const r of rimRuns) {
    each(r.x, r.y - 2, r.x + r.w, r.y + RIMH + 2, (x, y, i) => {
      const t = (x - r.x) / r.w, mx = r.mx0 + (r.mx1 - r.mx0) * t;
      let up = 1 - (y - r.y) / RIMH; // 0 at the foot of the edge
      if (r.flip) up = 1 - up;
      if (r.front > 0) {
        const a = r.front * smooth(0.28, 0.66, fbm(mx / 34 + (1 - up) * 0.4, up * 1.6 + 2));
        mix(i, [86, 82, 68], r.front * 0.35);
        mix(i, MOULD, a * 0.8);
      }
      // the rubber backing, seen as a thin ragged line
      const lip = smooth(0.25, 0.13, up + (noise(x / 5, row(y)) - 0.5) * 0.1);
      if (lip > 0) {
        mix(i, RUBBER, lip * 0.9);
        mix(i, [112, 98, 76], lip * smooth(0.4, 0.75, fbm(x / 22, 5)) * 0.7);
        if (r.front > 0) mix(i, MOULD, lip * r.front * smooth(0.4, 0.7, fbm(x / 13, 9)) * 0.8);
        hgt[i] *= 1 - lip;
      }
    });
  }
  function row(y) { return Math.floor((y - 968) / 28) * 7.3; }
}

function rubber(box, toMM) {
  each(...box, (x, y, i) => {
    const [mx, mz] = toMM(x, y);
    const slow = 1 + (fbm(mx / 75, mz / 75) - 0.5) * 0.16;
    const g = 1 + (noise(x / 1.6, y / 1.6) - 0.5) * 0.085;
    for (let c = 0; c < 3; c++) col[i * 3 + c] = RUBBER[c] * slow * g;
    mix(i, [150, 132, 100], smooth(0.46, 0.8, fbm(mx / 52 + 4, mz / 52 + 1)) * 0.6);
    hgt[i] = 0.22 * noise(x / 3, y / 3);
  });
}

// flipped corner: planar, FK px per mm
const FK = 1.85, FX = 520, FY = 656;
const flapPx = (x, z) => [FX + (x - 170) * FK, FY + (z - 70) * FK];

function paintBack() {
  const K = 0.7;
  rubber([0, 648, Math.round(2 * HALF * K) + 2, 966], (x, y) => [x / K - HALF, (y - 650) / K - 225]);
  const flap = [500, 648, 815, 966];
  rubber(flap, (x, y) => [(x - FX) / FK + 170, (y - FY) / FK + 70]);
  rubber([820, 648, 960, 966], (x, y) => [x * 0.7, y * 0.7]); // the rolled fold

  // grime and creases where the backing is stretched round the fold
  each(...flap, (x, y, i) => {
    const mx = (x - FX) / FK + 170, mz = (y - FY) / FK + 70;
    const in_ = ((320 - mx) * 120 + (105 - mz) * 140) / 184.4; // mm in from the fold line
    const near = smooth(34, 4, in_ + (fbm(mx / 16, mz / 16) - 0.5) * 22);
    mix(i, [120, 103, 78], near * 0.45);
  });
  each(820, 648, 960, 966, (x, y, i) => {
    const across = Math.exp(-(((x - 870 - (fbm(y / 40, 2) - 0.5) * 26) / 17) ** 2));
    mix(i, [120, 103, 78], across * smooth(0.25, 0.75, fbm(x / 23, y / 37)) * 0.75);
    mix(i, [104, 90, 70], smooth(850, 828, x) * 0.7);
    const round = 0.82 + 0.26 * smooth(828, 886, x) - 0.1 * smooth(886, 915, x);
    for (let c = 0; c < 3; c++) col[i * 3 + c] *= round;
    hgt[i] += across * 0.5 * noise(x / 16, y / 3.5);
    mix(i, [105, 90, 70], across * smooth(0.62, 0.85, noise(x / 19, y / 3.5)) * 0.4);
  });

  // a corner of the backing has crumbled away, down to the woven base
  each(...flap, (x, y, i) => {
    const mx = (x - FX) / FK + 170, mz = (y - FY) / FK + 70;
    const e = Math.hypot((mx - 208) / 50, (mz - 94) / 43) + (fbm(mx / 11, mz / 11) - 0.5) * 0.95;
    // grime gathered round the break
    if (e > 1) mix(i, [132, 112, 84], smooth(1.6, 1.0, e) * 0.45);
    if (e < 1.13 && e >= 1) { mix(i, [232, 227, 212], 0.55); hgt[i] = 0.9; }
    if (e < 1) {
      const weave = (Math.sin((mx + mz) * 1.45) * Math.sin((mx - mz) * 1.45)) * 0.5 + (noise(x / 2, y / 2) - 0.5) * 0.6;
      const k = 1 + weave * 0.26 + (fbm(mx / 14, mz / 14) - 0.5) * 0.25;
      const base = [126, 108, 92];
      for (let c = 0; c < 3; c++) col[i * 3 + c] = base[c] * k;
      // the shadow under the broken lip
      mix(i, [66, 54, 44], smooth(0.75, 1.0, e) * 0.55);
      hgt[i] = 0.1 + weave * 0.15;
    }
  });
  for (let n = 0; n < 90; n++) { // crumbs of rubber still stuck to the weave
    const a = rnd() * 6.283, q = 0.55 + rnd() * 0.65;
    const [px, py] = flapPx(208 + Math.cos(a) * 50 * q, 94 + Math.sin(a) * 43 * q);
    dab(px, py, 1.6 + rnd() * 3.4, [208, 201, 184], 0.85, flap);
  }
  // hairlines running on from the break
  for (const [sx, sz, ex, ez] of [[240, 117, 278, 141], [203, 132, 193, 166]]) {
    for (let t = 0; t <= 1; t += 0.012) {
      const wob = (fbm(t * 7, sx) - 0.5) * 9;
      const [px, py] = flapPx(sx + (ex - sx) * t + wob * 0.6, sz + (ez - sz) * t - wob * 0.6);
      dab(px, py, 2.4 * (1 - t) + 0.6, [86, 72, 56], 0.6 * (1 - t * 0.7), flap);
    }
  }
}

function textures() {
  paintTop();
  paintRims();
  paintBack();
  const make = (fill) => {
    const c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d"), img = g.createImageData(S, S);
    for (let i = 0; i < S * S; i++) { fill(i, img.data, i * 4); img.data[i * 4 + 3] = 255; }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 8;
    return t;
  };
  const map = make((i, d, o) => { for (let k = 0; k < 3; k++) d[o + k] = Math.max(0, Math.min(255, col[i * 3 + k])); });
  map.colorSpace = THREE.SRGBColorSpace;
  const normalMap = make((i, d, o) => {
    const x = i % S, y = (i / S) | 0;
    const nx = -(hgt[y * S + Math.min(S - 1, x + 1)] - hgt[y * S + Math.max(0, x - 1)]) * 1.3;
    const ny = (hgt[Math.min(S - 1, y + 1) * S + x] - hgt[Math.max(0, y - 1) * S + x]) * 1.3;
    const l = Math.hypot(nx, ny, 1);
    d[o] = 127.5 + (127.5 * nx) / l; d[o + 1] = 127.5 + (127.5 * ny) / l; d[o + 2] = 127.5 + 127.5 / l;
  });
  return { map, normalMap };
}

/* ------------------------------ shape ------------------------------ */

function build() {
  const tris = []; // {p: [3 points], uv: [3 px pairs], g: smoothing group}
  const tri = (a, b, c, hint, g) => {
    const u = [0, 1, 2].map((k) => b.p[k] - a.p[k]), v = [0, 1, 2].map((k) => c.p[k] - a.p[k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const list = n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0 ? [a, c, b] : [a, b, c];
    tris.push({ p: list.map((q) => q.p), uv: list.map((q) => q.uv), g });
  };
  const quad = (a, b, c, d, hint, g) => { tri(a, b, c, hint, g); tri(a, c, d, hint, g); };

  // the plan of the mat: 11 cross lines, 4 points on each
  const cols = PROF.map((p) => p[0]);
  const zFront = (x) => (x <= 180 ? 225 : 225 - ((x - 180) * 120) / 140);
  const grid = cols.map((x) => {
    const zf = zFront(x);
    return [[x, -225], [x, -180], [x, Math.min(180, zf - 45)], [x, zf]];
  });
  const last = cols.length - 1;
  grid[0][0] = [-307, -212]; grid[0][3] = [-307, 212]; grid[last][0] = [307, -212];
  grid[last][3] = [316, 110];

  // outline, going round, then pulled in for the top shoulder and the foot
  const ring = [];
  for (let i = 0; i <= last; i++) ring.push([i, 0]);
  ring.push([last, 1], [last, 2], [last, 3]);
  for (let i = last - 1; i >= 0; i--) ring.push([i, 3]);
  ring.push([0, 2], [0, 1]);
  const N = ring.length, at = (k) => grid[ring[(k + N) % N][0]][ring[(k + N) % N][1]];
  const out = ring.map((_, k) => {
    let nx = 0, nz = 0;
    for (const [a, b] of [[at(k - 1), at(k)], [at(k), at(k + 1)]]) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      nx += (b[1] - a[1]) / l; nz -= (b[0] - a[0]) / l;
    }
    const l = Math.hypot(nx, nz);
    return [nx / l, nz / l];
  });
  const offset = (k, d) => [at(k)[0] + out[k][0] * d, at(k)[1] + out[k][1] * d];
  const index = new Map(ring.map(([i, j], k) => [i + "," + j, k]));
  const plan = (i, j, inset) => (index.has(i + "," + j) ? offset(index.get(i + "," + j), -inset) : grid[i][j]);

  const topUV = ([x, z]) => [(arcAt(x) + HALF) * 1.4, (z + 225) * 1.4];
  const backUV = ([x, z]) => [(arcAt(x) + HALF) * 0.7, 650 + (z + 225) * 0.7];
  const top = (i, j) => { const q = plan(i, j, 12); return { p: P(q[0], q[1], T), uv: topUV(q) }; };
  const foot = (i, j) => { const q = plan(i, j, 7); return { p: P(q[0], q[1], 0), uv: backUV(q) }; };

  for (let i = 0; i < last; i++)
    for (let j = 0; j < 3; j++) quad(top(i, j), top(i + 1, j), top(i + 1, j + 1), top(i, j + 1), [0, 1, 0], "mat");

  // underside
  const down = [0, -1, 0];
  for (let i = 1; i < last - 1; i++) quad(foot(i, 0), foot(i + 1, 0), foot(i + 1, 3), foot(i, 3), down, "under");
  for (const [e, n] of [[0, 1], [last, last - 1]]) {
    const poly = [foot(n, 0), foot(e, 0), foot(e, 1), foot(e, 2), foot(e, 3), foot(n, 3)];
    for (let k = 1; k < 5; k++) tri(poly[0], poly[k], poly[k + 1], down, "under");
  }

  // soft edge all round, except where the corner folds over
  const foldStart = index.get(last + ",3"), foldEnd = index.get("8,3");
  const rimPoint = (k, h) => {
    const q = offset(k, h === 0 ? -7 : h === T ? -12 : (hash(k, 91) - 0.5) * 7);
    return P(q[0], q[1], h);
  };
  const strip = (k0, k1, pts0, pts1, heights, front, flip, hintXZ, g) => {
    const len = Math.hypot(pts1[0][0] - pts0[0][0], pts1[0][1] - pts0[0][1], pts1[0][2] - pts0[0][2]);
    const s = rimSlot(len);
    rimRuns.push({ x: s.x, y: s.y, w: s.w, front, flip, mx0: pts0[0][0], mx1: pts1[0][0] });
    for (let r = 0; r < pts0.length - 1; r++) {
      const v = (h) => s.y + RIMH * (flip ? heights[h] : 1 - heights[h]);
      quad(
        { p: pts0[r], uv: [s.x + 0.6, v(r)] }, { p: pts1[r], uv: [s.x + s.w - 0.6, v(r)] },
        { p: pts1[r + 1], uv: [s.x + s.w - 0.6, v(r + 1)] }, { p: pts0[r + 1], uv: [s.x + 0.6, v(r + 1)] },
        [hintXZ[0], r === 0 ? -0.2 : 0.4, hintXZ[1]], g);
    }
  };
  for (let k = 0; k < N; k++) {
    const k1 = (k + 1) % N;
    if (k >= foldStart && k < foldEnd) continue;
    const a = at(k), b = at(k1);
    const front = a[1] > 100 && b[1] > 100 && out[k][1] + out[k1][1] > 0.8 ? 0.9 : ring[k][0] === 0 && a[1] >= 0 ? 0.35 : 0;
    strip(k, k1, [rimPoint(k, 0), rimPoint(k, 11), rimPoint(k, T)], [rimPoint(k1, 0), rimPoint(k1, 11), rimPoint(k1, T)],
      [0, 0.42, 1], front, false, [out[k][0] + out[k1][0], out[k][1] + out[k1][1]], "mat");
  }

  // the flipped corner: a fat roll of backing along the fold line
  const line = [120 / Math.hypot(120, 140), 140 / Math.hypot(120, 140)];
  const fold = [foldEnd, foldEnd - 1, foldStart]; // A, middle, B
  const sect = fold.map((k, n) => {
    const q = at(k), end = n !== 1;
    const o = (d, y) => [q[0] + line[0] * d, y, q[1] + line[1] * d];
    const flapTop = o(end ? -27 : -18, end ? 33 : 43);
    return [rimPoint(k, 0), end ? rimPoint(k, 11) : o(10, 11), o(end ? -6 : 4, end ? 27 : 32), flapTop];
  });
  const hintLine = (y) => [line[0], y, line[1]];
  for (let n = 0; n < 2; n++) {
    const along = [662, 790, 918];
    const across = [828, 852, 886, 915];
    for (let r = 0; r < 3; r++)
      quad(
        { p: sect[n][r], uv: [across[r], along[n]] }, { p: sect[n + 1][r], uv: [across[r], along[n + 1]] },
        { p: sect[n + 1][r + 1], uv: [across[r + 1], along[n + 1]] }, { p: sect[n][r + 1], uv: [across[r + 1], along[n]] },
        hintLine([-0.6, 0.1, 0.9][r]), "flap");
  }
  // close the two ends of the roll against the mat's edge
  for (const [n, k] of [[0, foldEnd], [2, foldStart]]) {
    const s = rimSlot(30), shoulder = rimPoint(k, T);
    rimRuns.push({ x: s.x, y: s.y, w: s.w, front: 0, flip: false, mx0: 0, mx1: 30 });
    const v = (p, u) => ({ p, uv: [s.x + u * s.w, s.y + RIMH * (1 - Math.min(1, p[1] / 44))] });
    const hint = n === 0 ? [-1, 0, 0.3] : [0.3, 0, -1];
    tri(v(shoulder, 0.1), v(sect[n][1], 0.9), v(sect[n][2], 0.9), hint, "flapedge");
    tri(v(shoulder, 0.1), v(sect[n][2], 0.9), v(sect[n][3], 0.4), hint, "flapedge");
  }
  const flat = (x, y, z) => ({ p: [x, y, z], uv: flapPx(x, z) });
  const A = sect[0][3], M = sect[1][3], B = sect[2][3];
  const C1 = [198, 40, 108], C2 = [229, 46, 86];
  const up = [0, 1, 0];
  tri(flat(...A), flat(...M), flat(...C1), up, "flap");
  tri(flat(...M), flat(...C2), flat(...C1), up, "flap");
  tri(flat(...M), flat(...B), flat(...C2), up, "flap");
  // the flap's pile edge, lying on the mat
  const under = [rimPoint(foldEnd, T), [183, 24, 98], [222, 24, 68], rimPoint(foldStart, T)];
  const upper = [A, C1, C2, B];
  const hints = [[-1, -0.25], [-0.6, -0.8], [0.15, -1]];
  for (let n = 0; n < 3; n++)
    strip(0, 0, [upper[n], under[n]], [upper[n + 1], under[n + 1]], [1, 0], 0, true, hints[n], "flapedge");

  return tris;
}

export default function make() {
  seed = 7; rimX = 0; rimRow = 0; rimRuns.length = 0; col.fill(0); hgt.fill(0);
  const tris = build();
  const { map, normalMap } = textures();

  // smooth normals inside each group, weighted by corner angle
  const key = (p, g) => g + ":" + p.map((v) => Math.round(v * 10)).join(",");
  const sum = new Map();
  const faces = tris.map((t) => {
    const [a, b, c] = t.p.map((p) => new THREE.Vector3(...p));
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    const v = [a, b, c];
    t.p.forEach((p, k) => {
      const e1 = v[(k + 1) % 3].clone().sub(v[k]), e2 = v[(k + 2) % 3].clone().sub(v[k]);
      const id = key(p, t.g);
      if (!sum.has(id)) sum.set(id, new THREE.Vector3());
      sum.get(id).addScaledVector(n, e1.angleTo(e2));
    });
    return n;
  });

  // lowest point rests on the ground, footprint centred
  const box = new THREE.Box3();
  for (const t of tris) for (const p of t.p) box.expandByPoint(new THREE.Vector3(...p));
  const c = box.getCenter(new THREE.Vector3());
  const pos = [], nor = [], uv = [];
  tris.forEach((t, f) => {
    t.p.forEach((p, k) => {
      pos.push((p[0] - c.x) / 1000, (p[1] - box.min.y) / 1000, (p[2] - c.z) / 1000);
      const n = sum.get(key(p, t.g)).clone().normalize();
      if (n.dot(faces[f]) < 0.25) n.copy(faces[f]);
      nor.push(n.x, n.y, n.z);
      uv.push(t.uv[k][0] / S, 1 - t.uv[k][1] / S);
    });
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.93, metalness: 0 });
  mat.normalScale.set(0.85, 0.85);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "bath mat";
  const group = new THREE.Group();
  group.name = "bath mat";
  group.add(mesh);
  return group;
}
