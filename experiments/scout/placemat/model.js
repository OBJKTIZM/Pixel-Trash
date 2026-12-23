import * as THREE from "three";

// A woven straw placemat, 440 x 310 mm, warped up at the +X end, the front left
// corner folded over, the binding split at the raised end. Lengths are in mm
// here and turned into metres at the end. One sheet, one atlas, one normal map.

const SIZE = 1024, K = 2.25;               // atlas size, pixels per mm
const HW = 220, HD = 155, R = 18, BIND = 15;
const MAT = { px: 16, py: 16 };            // top face: x, z = -220, -155
const UNDER = { px: 16, py: 752, x0: -226, z0: 66, w: 112, h: 95 }; // folded corner
const STRAW = { px: 320, py: 752, w: 46, h: 104 };   // loose straws, cutout
const TAPE = { px: 480, py: 760, len: 120, w: 19 };  // loose binding end
const SPLIT = { z0: 6, z1: 104 };

/* ---------- noise ---------- */
function hash(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let u = x - xi, v = y - yi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.3, y * 2.3, s + 1) * 0.3 + noise(x * 5.1, y * 5.1, s + 2) * 0.15;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const scale = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}

/* ---------- the folded corner ---------- */
const A = [-120, HD], B = [-HW, 72];                    // crease ends
const CN = (() => { const dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz); let n = [-dz / l, dx / l];
  if ((-HW - A[0]) * n[0] + (HD - A[1]) * n[1] < 0) n = [-n[0], -n[1]]; return n; })();
const reflect = (p) => { const d = (p[0] - A[0]) * CN[0] + (p[1] - A[1]) * CN[1]; return [p[0] - 2 * d * CN[0], p[1] - 2 * d * CN[1]]; };
const CORNER = [[-202, HD], [-HW + 5.3, HD - 5.3], [-HW, HD - R]];
const TIP = CORNER.map(reflect);

/* ---------- paint ---------- */
const STRAWC = [154, 137, 100], BROWN = [104, 79, 55], TAPEC = [92, 69, 49];

// ribbed weave: cords along X, bound by thin warp threads
function weave(x, z) {
  const pitch = 6.2;
  const wob = (noise(x / 55, z / 23, 3) - 0.5) * 1.6;
  const r = (z + HD + wob) / pitch, i = Math.floor(r), f = r - i;
  const round = Math.sin(Math.PI * f);                    // cord cross section
  let c = STRAWC;
  // two brown stripes near each long side
  const az = Math.abs(z);
  const stripe = Math.max(smooth(106, 108, az) * (1 - smooth(123, 125, az)), smooth(91, 93, az) * (1 - smooth(97, 99, az)));
  c = mix(c, BROWN, stripe * 0.85);
  const tone = 0.93 + hash(i, 1, 5) * 0.11 + (noise(x / 26, i * 7.3, 9) - 0.5) * 0.13;
  c = scale(c, tone * (0.81 + 0.25 * Math.pow(round, 0.7)));
  let h = round * 0.9;
  // warp threads, every other cord shows them
  const step = 8.4, wx = (x + (i & 1) * step / 2 + (hash(i, 2, 6) - 0.5) * 2.4 + 1000) / step, wf = (wx - Math.floor(wx)) * step;
  const th = 1 - smooth(0.4, 1.3, Math.abs(wf - step / 2));
  if (th > 0) { c = mix(c, BROWN, th * 0.4 * (0.6 + 0.4 * round) * (0.5 + noise(x / 30, z / 12, 7))); h += th * 0.15; }
  return { c, h };
}

function sdMat(x, z) { // signed distance to the rounded outline, negative inside
  const qx = Math.abs(x) - (HW - R), qz = Math.abs(z) - (HD - R);
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - R;
}

// weave plus the bound edge
function cloth(x, z, split) {
  let { c, h } = weave(x, z);
  const d = -sdMat(x, z); // depth in from the edge
  let tapeAmt = 1 - smooth(BIND - 0.6, BIND + 0.6, d);
  if (split && x > 150) {
    const zz = z + (noise(x / 3, z / 6, 21) - 0.5) * 9;
    const open = smooth(SPLIT.z0 - 3, SPLIT.z0 + 3, zz) * (1 - smooth(SPLIT.z1 - 3, SPLIT.z1 + 3, zz));
    tapeAmt *= 1 - open;
    // bare cord ends, paler, and the shadow where the tape sat
    const bare = open * (1 - smooth(BIND - 1, BIND + 3, d));
    c = mix(c, scale(c, 1.14), bare);
    c = scale(c, 1 - 0.38 * open * Math.exp(-(((d - BIND - 1) / 2.6) ** 2)));
  }
  // shadow the tape throws on the weave
  c = scale(c, 1 - 0.22 * (1 - smooth(0, 4, d - BIND)) * smooth(-1, 0.5, d - BIND));
  if (tapeAmt > 0) {
    const along = Math.abs(x) - (HW - BIND) > Math.abs(z) - (HD - BIND) ? z : x;
    let t = scale(TAPEC, 0.95 + noise(along / 1.3, d / 1.3, 31) * 0.1 + (noise(along / 40, d / 9, 32) - 0.5) * 0.16);
    t = scale(t, 0.78 + 0.3 * Math.sin(Math.PI * clamp(d / BIND * 0.85 + 0.08)));
    let th = 0.7 + 1.1 * Math.sin(Math.PI * clamp(d / BIND));
    const dash = ((along + 1000) % 7) < 4.6 ? 1 : 0;
    const st = dash * (1 - smooth(0.5, 1.2, Math.abs(d - 11.5)));
    t = mix(t, [168, 146, 108], st * 0.6); th -= st * 0.25;
    t = mix(t, scale(t, 0.62), 1 - smooth(0, 1.2, Math.abs(d - BIND + 0.8)));
    c = mix(c, t, tapeAmt); h = h + (th - h) * tapeAmt;
  }
  return { c, h };
}

// plate ring: broken, uneven, heavy on the back left
function ringStain(c, x, z, cx, cz, rad, gain, seed) {
  const dx = x - cx, dz = z - cz, dist = Math.hypot(dx, dz);
  if (Math.abs(dist - rad) > 34) return c;
  const a = Math.atan2(dz, dx), ca = Math.cos(a), sa = Math.sin(a);
  const lobe = 0.5 + 0.5 * Math.cos(a - (-2.35));               // strong side
  const patch = noise(ca * 2.6 + 9, sa * 2.6 + 9, seed);
  const str = clamp(0.2 + lobe * 0.85 + (patch - 0.5) * 0.95) * gain;
  const width = 5 + 22 * lobe * (0.25 + 1.2 * noise(ca * 3 + 3, sa * 3 + 3, seed + 1));
  const rr = dist - rad + (fbm(x / 17, z / 17, seed + 2) - 0.5) * 9 + (noise(x / 3.5, z / 3.5, seed + 3) - 0.5) * 4;
  const body = Math.exp(-(((rr + width * 0.35) / (width * 0.75)) ** 2));
  const rim = Math.exp(-(((rr - 1.5) / 2.6) ** 2)) * smooth(0.42, 0.66, noise(ca * 3.3 + 21, sa * 3.3 + 21, seed + 4));
  const mott = (0.68 + 0.7 * smooth(0.25, 0.75, fbm(x / 19, z / 19, seed + 6))) * (0.7 + 0.6 * fbm(x / 4, z / 4, seed + 5));
  c = mix(c, [74, 50, 31], clamp(body * str * mott * 0.74));
  c = mix(c, [54, 36, 23], clamp(rim * str * 0.7 * (0.4 + noise(x / 6, z / 6, seed + 7))));
  // the faint wash left inside the ring on the strong side
  if (dist < rad) c = mix(c, [96, 72, 46], smooth(rad - 34, rad - 4, dist) * lobe * lobe * gain * 0.3 * fbm(x / 20, z / 20, seed + 8) * 1.6);
  return c;
}

// dried food: crusted lumps with a smear dragged toward the edge
const FOOD = [
  // x, z, rx, rz, colour, amount
  [132, 46, 25, 19, [92, 55, 33], 1],
  [154, 64, 13, 10, [108, 67, 36], 0.95],
  [112, 72, 9, 7, [132, 104, 58], 0.95],
  [149, 24, 6, 5, [90, 54, 32], 0.9],
  [101, 37, 4.5, 4, [132, 104, 58], 0.85],
];
function food(c, h, x, z) {
  if (x < 60 || x > 200 || z < -10 || z > 125) return { c, h };
  // smear, soft at both ends
  const sm = segDist(x, z, 135, 50, 170, 88) + (fbm(x / 7, z / 7, 41) - 0.5) * 14;
  const along = clamp(((x - 135) * 35 + (z - 50) * 38) / (35 * 35 + 38 * 38));
  c = mix(c, [112, 70, 38], (1 - smooth(3, 17 - 9 * along, sm)) * (1 - along * 0.7) * 0.6 * (0.6 + 0.8 * noise(x / 2.5, (z - x) / 9, 42)));
  // faint greasy halo
  const halo = Math.hypot(x - 133, (z - 50) * 1.15) + (fbm(x / 13, z / 13, 43) - 0.5) * 26;
  c = mix(c, [110, 78, 44], (1 - smooth(20, 46, halo)) * 0.3);
  c = mix(c, [86, 58, 34], Math.exp(-(((halo - 38) / 3) ** 2)) * 0.28 * smooth(0.45, 0.7, noise(x / 22, z / 22, 44)));
  FOOD.forEach(([fx, fz, rx, rz, col, amt], i) => {
    const q = Math.hypot((x - fx) / rx, (z - fz) / rz) + (fbm(x / 6.5, z / 6.5, 50 + i) - 0.5) * 0.95;
    if (q > 1.5) return;
    const m = (1 - smooth(0.82, 1.08, q)) * amt;
    let col2 = scale(col, 0.8 + 0.42 * fbm(x / 3.2, z / 3.2, 60 + i));
    col2 = mix(col2, scale(col, 0.52), smooth(0.55, 0.95, q) * smooth(0.35, 0.65, noise(x / 8, z / 8, 70 + i)));
    col2 = mix(col2, [146, 120, 82], smooth(0.56, 0.8, noise(x / 4.5, z / 4.5, 80 + i)) * (1 - smooth(0.2, 0.7, q)) * 0.6);
    c = scale(c, 1 - 0.25 * Math.exp(-(((q - 1.1) / 0.16) ** 2)) * amt);
    c = mix(c, col2, m);
    h += m * (0.9 * Math.sqrt(clamp(1 - q * q * 0.8)) + fbm(x / 2.5, z / 2.5, 90 + i) * 1.1);
  });
  return { c, h };
}

function age(c, x, z) { // slow unevenness, fine grain, greyed
  const g = (c[0] + c[1] + c[2]) / 3;
  c = mix(c, [g, g, g], 0.07);
  const slow = 1 + (fbm(x / 75, z / 75, 11) - 0.5) * 0.2;
  const fine = 1 + (noise(x * 1.1, z * 1.1, 12) - 0.5) * 0.1;
  c = scale(c, slow * fine);
  // handled, grimy edge
  const d = -sdMat(x, z);
  return mix(c, [82, 66, 46], (1 - smooth(0, 34, d + (fbm(x / 14, z / 14, 13) - 0.5) * 30)) * 0.2);
}

function topPixel(x, z) {
  let { c, h } = cloth(x, z, true);
  c = ringStain(c, x, z, -22, -2, 118, 1, 100);
  c = ringStain(c, x, z, -4, 6, 116, 0.34, 120);
  ({ c, h } = food(c, h, x, z));
  c = age(c, x, z);
  // shade under the folded corner
  const t = TIP[1];
  const sd = Math.min(segDist(x, z, A[0], A[1], TIP[0][0], TIP[0][1]), segDist(x, z, TIP[0][0], TIP[0][1], t[0], t[1]),
    segDist(x, z, t[0], t[1], TIP[2][0], TIP[2][1]), segDist(x, z, TIP[2][0], TIP[2][1], B[0], B[1]));
  if ((x - A[0]) * CN[0] + (z - A[1]) * CN[1] < 0) c = scale(c, 1 - 0.34 * (1 - smooth(0, 13, sd)));
  // end cut ragged where the binding gave way
  let a = 255;
  if (x > HW - 16 && z > SPLIT.z0 && z < SPLIT.z1) {
    const bulge = smooth(SPLIT.z0, SPLIT.z0 + 14, z) * (1 - smooth(SPLIT.z1 - 14, SPLIT.z1, z));
    const cut = bulge * (2 + 10 * hash(Math.floor((z + HD) / 3.1), 7, 2));
    if (x > HW - cut) a = 0;
  }
  return { c, h, a };
}

function underPixel(x, z) { // the back of the mat, paler and cleaner
  let { c, h } = cloth(x, z, false);
  c = age(mix(c, [178, 164, 132], 0.2), x, z);
  const s = (x - A[0]) * CN[0] + (z - A[1]) * CN[1]; // distance past the crease
  c = scale(c, 1 + 0.12 * Math.exp(-(((s - 6) / 5) ** 2)) - 0.2 * Math.exp(-(((s - 15) / 4) ** 2)));
  return { c, h, a: 255 };
}

function paint() {
  const cv = document.createElement("canvas"); cv.width = cv.height = SIZE;
  const g = cv.getContext("2d");
  const img = g.createImageData(SIZE, SIZE), px = img.data;
  const H = new Float32Array(SIZE * SIZE);
  const put = (X, Y, p) => {
    const o = (Y * SIZE + X) * 4;
    px[o] = p.c[0]; px[o + 1] = p.c[1]; px[o + 2] = p.c[2]; px[o + 3] = p.a; H[Y * SIZE + X] = p.h;
  };
  const block = (ox, oy, wmm, hmm, x0, z0, fn, pad) => {
    for (let Y = oy - pad; Y < oy + Math.ceil(hmm * K) + pad; Y++)
      for (let X = ox - pad; X < ox + Math.ceil(wmm * K) + pad; X++)
        if (X >= 0 && Y >= 0 && X < SIZE && Y < SIZE) put(X, Y, fn(x0 + (X + 0.5 - ox) / K, z0 + (Y + 0.5 - oy) / K));
  };
  block(MAT.px, MAT.py, 2 * HW, 2 * HD, -HW, -HD, topPixel, 10);
  block(UNDER.px, UNDER.py, UNDER.w, UNDER.h, UNDER.x0, UNDER.z0, underPixel, 8);
  g.putImageData(img, 0, 0);

  // loose straws: drawn left (inside the split) to right
  const line = (pts, w, col) => {
    g.strokeStyle = col; g.lineWidth = w * K; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](STRAW.px + p[0] * K, STRAW.py + p[1] * K)); g.stroke();
  };
  g.save(); g.beginPath(); g.rect(STRAW.px, STRAW.py, STRAW.w * K, STRAW.h * K); g.clip();
  // z inside the patch, reach, drift, kink, width
  const straws = [[9, 14, 3, 0, 3.2], [13, 43, 11, 4, 4.0], [15, 30, -1, -2, 3.4], [33, 37, -13, -3, 4.4], [35, 19, 5, 2, 3.6],
    [38, 26, -1, 1, 3.0], [53, 45, 2, -5, 3.8], [56, 33, 13, 2, 3.4], [58, 15, -4, 0, 4.2], [78, 41, -15, -2, 3.8],
    [86, 24, 8, 3, 4.2], [89, 38, 4, -3, 3.2], [92, 13, -5, 0, 3.6], [101, 22, -2, 1, 3.0]];
  straws.forEach(([z, len, drift, kink, w], i) => {
    const pts = [[0, z], [len * 0.55, z + drift * 0.4 + kink], [len, z + drift]];
    const col = scale(STRAWC, 0.8 + hash(i, 3, 3) * 0.3);
    line(pts, w * 1.12, `rgb(${scale(col, 0.56).map(Math.round)})`);
    line(pts.map((p) => [p[0], p[1] - 0.25]), w * 0.55, `rgb(${col.map((v) => Math.round(Math.min(255, v * 1.08)))})`);
  });
  g.restore();

  // loose length of binding, frayed at the free end
  g.save(); g.translate(TAPE.px, TAPE.py);
  const L = TAPE.len * K, W = TAPE.w * K;
  g.fillStyle = `rgb(${TAPEC})`;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(L - 16, 0);
  [[L - 2, 4], [L - 22, 12], [L - 7, 19], [L - 25, 26], [L, 32], [L - 15, 37], [L - 9, W]].forEach((p) => g.lineTo(p[0], p[1]));
  g.lineTo(0, W); g.closePath(); g.fill(); g.clip();
  const gr = g.createLinearGradient(0, 0, 0, W);
  [[0, "rgba(30,20,10,.5)"], [0.12, "rgba(30,20,10,.08)"], [0.3, "rgba(225,196,150,.14)"], [0.52, "rgba(30,20,10,.26)"],
    [0.66, "rgba(225,196,150,.08)"], [1, "rgba(30,20,10,.45)"]].forEach((st) => gr.addColorStop(st[0], st[1]));
  g.fillStyle = gr; g.fillRect(0, 0, L, W);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = hash(i, 0, 77) > 0.5 ? "rgba(200,172,128,.09)" : "rgba(35,22,12,.11)";
    g.fillRect(hash(i, 1, 77) * L, hash(i, 2, 77) * W, 3, 2);
  }
  g.fillStyle = "rgba(176,154,116,.6)";
  for (let x = 2; x < L - 34; x += 7 * K) { g.fillRect(x, 7, 4.6 * K, 2.4); g.fillRect(x + 6, W - 9, 4.6 * K, 2.4); }
  g.restore();

  // normal map from the height field
  const nc = document.createElement("canvas"); nc.width = nc.height = SIZE;
  const ng = nc.getContext("2d"), ni = ng.createImageData(SIZE, SIZE), n = ni.data;
  for (let Y = 0; Y < SIZE; Y++) for (let X = 0; X < SIZE; X++) {
    const at = (x, y) => H[clamp(y, 0, SIZE - 1) * SIZE + clamp(x, 0, SIZE - 1)];
    const du = (at(X + 1, Y) - at(X - 1, Y)) * K / 2, dv = (at(X, Y - 1) - at(X, Y + 1)) * K / 2;
    const l = Math.hypot(du, dv, 1), o = (Y * SIZE + X) * 4;
    n[o] = 127.5 - du / l * 127.5; n[o + 1] = 127.5 - dv / l * 127.5; n[o + 2] = 127.5 + 127.5 / l; n[o + 3] = 255;
  }
  ng.putImageData(ni, 0, 0);
  return [cv, nc];
}

/* ---------- shape ---------- */
export default function make() {
  const pos = [], uv = [], nor = [];
  const uvOf = (X, Y) => [X / SIZE, 1 - Y / SIZE];
  const top = (x, y, z) => ({ p: [x, y, z], f: [x, z], t: uvOf(MAT.px + (x + HW) * K, MAT.py + (z + HD) * K) });
  // p: where it is, f: where it was on the flat sheet
  const under = (x, y, z, f) => ({ p: [x, y, z], f, t: uvOf(UNDER.px + (f[0] - UNDER.x0) * K, UNDER.py + (f[1] - UNDER.z0) * K) });

  const a = top(A[0], 1.8, A[1]), b = top(B[0], 2.5, B[1]);
  const l0 = top(-HW, 4.5, -HD + R), lm = top(-HW + 5.3, 5.5, -HD + 5.3), l1 = top(-HW + R, 3.5, -HD);
  const back = [top(-130, 0, -HD), top(-40, 2.2, -HD), top(50, 1.8, -HD), top(125, 2.5, -HD), top(175, 8, -HD)];
  const front = [a, top(-40, 2.2, HD), top(50, 0, HD), top(125, 5, HD), top(175, 12, HD)];
  const f0 = top(HW - R, 18.5, HD), fm = top(HW - 5.3, 22.5, HD - 5.3), f1 = top(HW, 25, HD - R);
  const k0 = top(HW - R, 13, -HD), km = top(HW - 5.3, 16.5, -HD + 5.3), k1 = top(HW, 19, -HD + R);

  const sheet = [[b, a, back[0]], [b, back[0], l1], [b, l1, lm], [b, lm, l0]];
  for (let i = 0; i < 4; i++) sheet.push([front[i], front[i + 1], back[i + 1]], [front[i], back[i + 1], back[i]]);
  sheet.push([front[4], f0, k0], [front[4], k0, back[4]], [f0, fm, f1], [f0, f1, k1], [f0, k1, k0], [k0, k1, km]);
  const matTris = sheet.slice();

  // the rounded fold and the corner lying back on the mat
  const off = (p, d) => [p[0] + CN[0] * d, p[1] + CN[1] * d];
  const ring = (d, flat, lift) => [A, B].map((p, i) => {
    const o = i ? A : B, l = Math.hypot(o[0] - p[0], o[1] - p[1]), in_ = d * 0.8 / l; // drawn in a little at both ends
    const q = off([p[0] + (o[0] - p[0]) * in_, p[1] + (o[1] - p[1]) * in_], d);
    return under(q[0], (i ? b : a).p[1] + lift, q[1], off(p, flat));
  });
  const [am, bm] = ring(6, 6, 3.5), [at, bt] = ring(0.5, 13, 6.5);
  const au = under(a.p[0], a.p[1], a.p[2], [a.p[0], a.p[2]]), bu = under(b.p[0], b.p[1], b.p[2], [b.p[0], b.p[2]]);
  sheet.push([au, am, bm], [au, bm, bu], [am, at, bt], [am, bt, bm]);
  const tips = [8, 12, 9].map((y, i) => under(TIP[i][0], y, TIP[i][1], CORNER[i]));
  sheet.push([at, tips[0], tips[1]], [at, tips[1], tips[2]], [at, tips[2], bt]);

  // one consistent face side over the whole sheet, smooth across shared points
  const sub = (p, q) => new THREE.Vector3(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const emit = (tris) => {
    const sum = new Map(), key = (v) => v.p.map((n) => n.toFixed(2)).join();
    const faces = tris.map(([v0, v1, v2]) => {
      const up = (v1.f[1] - v0.f[1]) * (v2.f[0] - v0.f[0]) - (v1.f[0] - v0.f[0]) * (v2.f[1] - v0.f[1]);
      const t = up > 0 ? [v0, v1, v2] : [v0, v2, v1];
      const n = sub(t[1].p, t[0].p).cross(sub(t[2].p, t[0].p)).normalize();
      t.forEach((v, i) => {
        const e1 = sub(t[(i + 1) % 3].p, v.p), e2 = sub(t[(i + 2) % 3].p, v.p);
        const k = key(v); if (!sum.has(k)) sum.set(k, new THREE.Vector3());
        sum.get(k).addScaledVector(n, e1.angleTo(e2));
      });
      return t;
    });
    for (const t of faces) for (const v of t) {
      const n = sum.get(key(v)).clone().normalize();
      pos.push(v.p[0] / 1000, v.p[1] / 1000, v.p[2] / 1000); uv.push(...v.t); nor.push(n.x, n.y, n.z);
    }
  };
  emit(sheet);

  // height of the mat under a point, so loose ends lie on it
  const heightAt = (x, z) => {
    let best = null;
    for (const [p, q, r] of matTris) {
      const [x0, y0, z0] = p.p, [x1, y1, z1] = q.p, [x2, y2, z2] = r.p;
      const d = (z1 - z2) * (x0 - x2) + (x2 - x1) * (z0 - z2);
      const u = ((z1 - z2) * (x - x2) + (x2 - x1) * (z - z2)) / d, v = ((z2 - z0) * (x - x2) + (x0 - x2) * (z - z2)) / d;
      const w = 1 - u - v;
      if (u >= -1e-6 && v >= -1e-6 && w >= -1e-6) return u * y0 + v * y1 + w * y2;
      if (best === null) best = y0;
    }
    return best;
  };

  // loose straws out of the split
  const zA = 6, zB = zA + STRAW.h;
  const sv = (x, y, z) => ({ p: [x, y, z], f: [x, z], t: uvOf(STRAW.px + (x - 210) * K, STRAW.py + (z - zA) * K) });
  const s = [zA, zB].map((z) => [sv(210, heightAt(210, z) + 0.9, z), sv(HW, heightAt(HW, z) + 1.2, z)]);
  s[0].push(sv(256, 14, zA)); s[1].push(sv(256, 19, zB));
  for (let i = 0; i < 2; i++) emit([[s[0][i], s[1][i], s[1][i + 1]], [s[0][i], s[1][i + 1], s[0][i + 1]]]);

  // the binding that came away, falling from the raised end to the ground
  const path = [[212, heightAt(212, 111) + 1.4, 111], [228, heightAt(HW, 114) + 2.5, 114], [241, 15, 120], [249, 3.5, 133], [253, 0, 150]];
  let run = 0;
  const rows = path.map((p, i) => {
    const q = path[Math.max(0, i - 1)], r = path[Math.min(path.length - 1, i + 1)];
    if (i) run += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    const dx = r[0] - q[0], dz = r[2] - q[2], l = Math.hypot(dx, dz), h = TAPE.w / 2;
    const nx = -dz / l * h, nz = dx / l * h, tw = [0, 1, 4, 3, 0.8][i];
    const u = TAPE.px + run * K;
    return [
      { p: [p[0] + nx, p[1] + tw, p[2] + nz], f: [p[0] + nx, p[2] + nz], t: uvOf(u, TAPE.py + 0.5) },
      { p: [p[0] - nx, p[1], p[2] - nz], f: [p[0] - nx, p[2] - nz], t: uvOf(u, TAPE.py + TAPE.w * K - 0.5) },
    ];
  });
  for (let i = 0; i < rows.length - 1; i++) emit([[rows[i][0], rows[i][1], rows[i + 1][1]], [rows[i][0], rows[i + 1][1], rows[i + 1][0]]]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  const [cv, nc] = paint();
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({
    map, normalMap, roughness: 0.9, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "placemat";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "placemat";
  group.add(mesh);
  return group;
}
