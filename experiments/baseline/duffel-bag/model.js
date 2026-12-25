import * as THREE from "three";

// A canvas sports duffel, half full and slumped. Everything here is in millimetres until the last step.
// The bag's skin is one surface, skin(x, c): x runs along the bag, c is the distance round it, measured from the
// middle of the underside, up the front, over the zip (c = 400) and down the back to 800.
// The mesh puts free corners on that surface; the texture and the normal map are painted in the same x and c.

const SIZE = 1024, TOP = 400;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const step01 = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- noise ----------
function hash(x, y) { let n = (x * 374761393 + y * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; }
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b);
}
const fbm = (x, y, n = 4) => { let s = 0, a = 0.5, t = 0; for (let k = 0; k < n; k++) { s += a * noise(x + k * 17.3, y + k * 9.1); t += a; a *= 0.5; x *= 2.03; y *= 2.03; } return s / t; };
function random(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }

// ---------- the shape ----------
function curve(knots) {   // smooth curve through [x, value] pairs
  return x => {
    let i = 0; while (i < knots.length - 2 && x > knots[i + 1][0]) i++;
    const p1 = knots[i], p2 = knots[i + 1], p0 = knots[i - 1] || p1, p3 = knots[i + 2] || p2;
    const t = clamp((x - p1[0]) / (p2[0] - p1[0])), d = p2[0] - p1[0];
    const m1 = (p2[1] - p0[1]) / (p2[0] - p0[0]) * d, m2 = (p3[1] - p1[1]) / (p3[0] - p1[0]) * d;
    return (2 * t ** 3 - 3 * t * t + 1) * p1[1] + (t ** 3 - 2 * t * t + t) * m1 + (3 * t * t - 2 * t ** 3) * p2[1] + (t ** 3 - t * t) * m2;
  };
}
const height = curve([[-300, 186], [-235, 210], [-150, 206], [-65, 164], [10, 130], [80, 138], [150, 158], [220, 160], [300, 138]]);
const half = curve([[-300, 135], [-225, 149], [-140, 143], [-60, 136], [10, 127], [70, 144], [130, 138], [215, 151], [300, 130]]);

const section = (() => {   // one round slice, by distance round it: flat below, fullest low down
  const f = [[0, 0], [0.4, 0], [0.74, 0.005], [0.95, 0.17], [1, 0.42], [0.89, 0.69], [0.62, 0.89], [0.3, 0.98]];
  const ring = [...f, [0, 1], ...f.slice(1).reverse().map(([a, b]) => [-a, b])], n = ring.length, pts = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < 24; k++) {
    const t = k / 24, q = j => ring[(i + j + n) % n];
    pts.push([0, 1].map(d => 0.5 * (2 * q(0)[d] + (q(1)[d] - q(-1)[d]) * t + (2 * q(-1)[d] - 5 * q(0)[d] + 4 * q(1)[d] - q(2)[d]) * t * t + (3 * q(0)[d] - q(-1)[d] - 3 * q(1)[d] + q(2)[d]) * t ** 3)));
  }
  const len = [0]; pts.push(pts[0]);
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot((pts[i][0] - pts[i - 1][0]) * 145, (pts[i][1] - pts[i - 1][1]) * 175));
  return c => {
    const s = ((c % 800) + 800) % 800 / 800 * len[len.length - 1];
    let lo = 0, hi = len.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (len[m] <= s) lo = m; else hi = m; }
    const t = (s - len[lo]) / (len[hi] - len[lo]);
    return [mix(pts[lo][0], pts[hi][0], t), mix(pts[lo][1], pts[hi][1], t)];
  };
})();

function plain(x, c) {   // the bag without its folds
  const [a, b] = section(c), h = height(x);
  let z = a * half(x) + 7 * Math.exp(-(((x - 20) / 90) ** 2)), y = b * h;
  const open = x > 90 && x < 296 ? Math.sin(Math.PI * (x - 90) / 206) ** 0.75 : 0;
  if (open) {
    const cc = ((c % 800) + 800) % 800;
    if (cc < TOP) { const f = step01(235, 400, cc); z += open * f * 56; y -= open * f * 34; }
    else { const f = step01(540, 400, cc); z -= open * f * 26; y += open * f * 11; }
  }
  const X = x + step01(-170, -300, x) * mix(10, -14, y / 190) + step01(150, 300, x) * mix(9, -40, y / 140);
  return new THREE.Vector3(X, y, z);
}
// Folds: from (x, c) to (x, c), depth, width, bow. Steep on one side, with a soft ridge along the other.
const FOLDS = [
  // hanging from the sag, front and back
  [-22, 392, -78, 226, 21, 18, 11], [28, 392, 64, 190, 23, 19, -12], [4, 330, -14, 150, 12, 13, 7], [-95, 345, -138, 205, 10, 13, 8], [-52, 262, -4, 196, 8, 10, 5], [92, 300, 70, 214, 8, 11, 5],
  [-4, 408, -55, 585, 20, 18, 10], [40, 410, 74, 590, 18, 17, -9], [12, 480, 8, 640, 7, 16, 5],
  // along the zip
  [-232, 350, -45, 360, 10, 13, 6], [98, 334, 262, 322, 14, 17, -9], [-215, 448, -58, 440, 9, 13, -5], [100, 462, 262, 470, 11, 16, 6],
  // short puckers at the zip
  [-262, 391, -256, 352, 5, 8, 2], [-196, 391, -204, 358, 4, 7, 2], [-141, 391, -137, 346, 6, 9, -3], [-70, 391, -80, 360, 5, 8, 2], [60, 391, 66, 356, 5, 8, -2],
  [-238, 409, -240, 446, 5, 8, 2], [-160, 409, -152, 450, 5, 8, 2], [-96, 409, -100, 440, 4, 7, 2], [72, 409, 80, 446, 5, 8, 2],
  [142, 390, 136, 340, 6, 9, 3], [226, 390, 236, 338, 6, 10, -3],
  // gathers at the end seams
  [-300, 182, -238, 190, 6, 10, 3], [-300, 268, -222, 258, 7, 11, 4], [-300, 330, -250, 322, 5, 9, 2], [-300, 520, -230, 530, 6, 10, 3], [-300, 610, -245, 604, 5, 9, 2],
  [300, 262, 158, 200, 18, 16, 11], [300, 205, 236, 186, 7, 10, 3], [300, 318, 246, 296, 6, 10, 3], [300, 540, 170, 590, 12, 18, 9], [300, 480, 240, 500, 6, 10, 3],
  // creases where the wall slumps onto the ground
  [62, 150, 262, 138, 14, 12, -8], [-225, 166, -52, 142, 12, 12, 7], [80, 655, 240, 662, 8, 13, 5], [-190, 650, -40, 660, 7, 12, 5]
].map(([x1, c1, x2, c2, deep, wide, bow]) => { const l = Math.hypot(x2 - x1, c2 - c1); return { x1, c1, dx: (x2 - x1) / l, dc: (c2 - c1) / l, l, deep, wide, bow }; });
function folds(x, c) {
  let d = 0;
  for (const f of FOLDS) {
    const px = x - f.x1, pc = c - f.c1, t = (px * f.dx + pc * f.dc) / f.l;
    if (t <= -0.04 || t >= 1) continue;
    const s = pc * f.dx - px * f.dc + f.bow * Math.sin(Math.PI * t);
    if (Math.abs(s) > f.wide * 4) continue;
    const ends = step01(-0.04, 0.16, t) * step01(1, 0.62, t), w = s < 0 ? f.wide : f.wide * 0.38;
    d += ends * f.deep * (0.45 * Math.exp(-(((s + 1.9 * f.wide) / f.wide) ** 2)) - Math.exp(-((s / w) ** 2)));
  }
  return d;
}
function crumple(x, c) {   // fine creases, only where the canvas bunches: the sag, beside the open zip, the end seams
  const where = Math.max(step01(120, 20, Math.abs(x - 8)) * step01(130, 190, Math.min(c, 800 - c)), step01(60, 130, x) * step01(110, 50, Math.abs(c - 385)), step01(238, 292, Math.abs(x)) * 0.8);
  if (where < 0.02) return 0;
  const n = fbm(x / 21 + (c - 400) / 95 * Math.sign(c - 400) + fbm(x / 60, c / 60, 2) * 1.5, c / 130 + 11, 2);   // long and hanging, not veins
  return where * 13 * (n - 0.5);
}
function out(x, c) {   // which way the plain skin faces
  const cc = c, lo = cc >= TOP && cc < TOP + 1 ? cc : cc - 1, hi = cc < TOP && cc > TOP - 1 ? cc : cc + 1;
  const a = plain(Math.min(x + 1, 300), c).sub(plain(Math.max(x - 1, -300), c)), b = plain(x, hi).sub(plain(x, lo));
  return b.cross(a).normalize().negate();
}
function skin(x, c) { const p = plain(x, c); p.addScaledVector(out(x, c), folds(x, c)); p.y = Math.max(0, p.y); return p; }

// ---------- the picture ----------
const BODY = { x: 304, y: 110 };                                     // where (x 0, c 0) sits in the texture
const PANEL = { L: { x: 640, y: 4 }, R: { x: 640, y: 236 } };         // 300 by 224 each
const DARK = { x: 640, y: 470, w: 240, h: 150 }, CLOTH = { x: 890, y: 470, w: 130, h: 150 };
const HOOK = { x: 640, y: 640, w: 90, h: 42 }, RING = { x: 740, y: 640, w: 66, h: 66 }, FRAY = { x: 820, y: 640, w: 120, h: 80 };
const LONG = { x: 2, y: 818, w: 1020, h: 56 }, BACK = { x: 2, y: 886, w: 500, h: 56 }, FRONT = { x: 518, y: 886, w: 500, h: 56 };
const endOf = (side, y, z) => [PANEL[side].x + 150 + (side === "L" ? z : -z), PANEL[side].y + 218 - y];

function paint(ringL, ringR) {
  const cv = document.createElement("canvas"); cv.width = cv.height = SIZE;
  const g = cv.getContext("2d", { willReadFrequently: true }), rnd = random(77);
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const line = (c, w, pts, dash = []) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = dash.length ? "butt" : "round"; g.lineJoin = "round"; g.setLineDash(dash); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.setLineDash([]); };
  const thread = (x, y, a, l, w, c) => { let p = [[x, y]]; for (let k = 0; k < 5; k++) { a += (rnd() - 0.5) * 0.7; x += Math.cos(a) * l / 5; y += Math.sin(a) * l / 5; p.push([x, y]); } line(c, w, p); };
  const PALE = () => { const v = 138 + rnd() * 34 | 0; return `rgb(${v},${v - 7},${v - 22})`; };

  // --- flat colours first
  rect("#3a4353", 0, 0, 632, 812);
  rect("#343435", 632, 0, 392, 462);
  rect("#08090b", 632, 462, 254, 170); rect("#6c6b68", 886, 462, 138, 170);

  // straps sewn to the canvas: up from under the bag to the handles
  const B = (x, c) => [x + BODY.x, c + BODY.y];
  function sewn(x, c1, c2, boxAt) {
    const [px, py] = B(x - 19, Math.min(c1, c2)), h = Math.abs(c2 - c1);
    rect("rgba(8,10,16,0.35)", px - 4, py, 46, h + (boxAt < 300 ? 0 : 3)); rect("rgba(8,10,16,0.5)", px - 2, py, 42, h);
    rect("#3c3b3b", px, py, 38, h); rect("#5a5957", px, py, 2, h); rect("#5a5957", px + 36, py, 2, h);
    line("rgba(150,146,136,0.6)", 1.2, [[px + 6, py], [px + 6, py + h]], [4, 3]); line("rgba(150,146,136,0.6)", 1.2, [[px + 32, py], [px + 32, py + h]], [4, 3]);
    if (boxAt) { const [a, b] = B(x - 13, boxAt - 17); line("rgba(172,167,154,0.85)", 1.6, [[a, b], [a + 26, b], [a + 26, b + 34], [a, b + 34], [a, b], [a + 26, b + 34], [a + 26, b], [a, b + 34]], [4, 2.4]); }
  }
  sewn(-95, -110, 300, 276); sewn(95, -110, 300, 276); sewn(95, 468, 700, 494);
  sewn(-95, 528, 700, 0);
  { // where the back handle tore off: canvas that never faded, holes, broken threads, the strap's ragged stump
    const [px, py] = B(-114, 466); rect("#252d3c", px, py, 38, 62);
    for (let k = 0; k < 38; k += 2) rect("#3c3b3b", px + k, py + 54 + rnd() * 9, 2, 14);
    for (let k = 0; k < 16; k++) { const e = rnd() < 0.5, x = px + 5 + (e ? rnd() * 28 : rnd() < 0.5 ? 0 : 28), y = py + (e ? (rnd() < 0.5 ? 8 : 44) : 8 + rnd() * 36); rect("#0b0f18", x, y, 2, 2); if (k % 2) thread(x, y, rnd() * 6.3, 8 + rnd() * 9, 1.5, PALE()); }
    for (let k = 0; k < 14; k++) thread(px + 2 + rnd() * 34, py + 60, -1.57 + (rnd() - 0.5), 8 + rnd() * 9, 1.4, "#77746c");
  }
  // the zip
  rect("rgba(8,10,16,0.35)", 0, 510 - 18, 632, 36); rect("#2d2d2f", 0, 510 - 14, 632, 28);
  line("rgba(150,146,136,0.5)", 1.2, [[0, 499], [632, 499]], [4, 3]); line("rgba(150,146,136,0.5)", 1.2, [[0, 521], [632, 521]], [4, 3]);
  rect("#1b1b1c", 0, 506, 632, 8); for (let x = 1; x < 632; x += 4) rect("#908b80", x, 507, 2.2, 6);
  { const [x, y] = B(84, 400); rect("#0f1013", x - 11, y - 9, 22, 19); rect("#8d897f", x - 9, y - 8, 18, 15); rect("#b3aea2", x - 9, y - 8, 18, 3); rect("rgba(8,8,10,0.7)", x - 6, y - 37, 13, 33); rect("#86827a", x - 5, y - 36, 10, 31); rect("#aaa599", x - 5, y - 36, 2.5, 31); rect("#2b2b2c", x - 2, y - 32, 5, 9); }
  // seams at the ends, on the skin
  for (const s of [-1, 1]) { const x = BODY.x + s * 300; rect("#23232a", Math.min(x, x - s * 6), 0, 6, 812); line("rgba(150,150,150,0.5)", 1.2, [[x - s * 11, 0], [x - s * 11, 812]], [4, 3]); }

  // --- end panels
  for (const [side, ring] of [["L", ringL], ["R", ringR]]) {
    const p = ring.map(v => endOf(side, v.y, v.z)), mid = p.reduce((a, b) => [a[0] + b[0] / p.length, a[1] + b[1] / p.length], [0, 0]);
    const inset = k => [...p, p[0]].map(q => [mix(q[0], mid[0], k), mix(q[1], mid[1], k)]);
    line("#1d1d1e", 13, inset(0.03)); line("#59585a", 5, inset(0.015)); line("rgba(150,146,136,0.6)", 1.3, inset(0.13), [4, 3]);
    if (side === "R") {   // the tab that holds the ring
      const [x, y] = endOf("R", 137, 50); rect("rgba(5,5,5,0.55)", x - 17, y - 3, 34, 47); rect("#504f4e", x - 14, y, 28, 40); line("rgba(180,175,160,0.8)", 1.5, [[x - 10, y + 5], [x + 10, y + 5], [x + 10, y + 20], [x - 10, y + 20], [x - 10, y + 5]], [4, 2.4]);
    }
  }
  // --- gray cloth: soft folds
  g.save(); g.beginPath(); g.rect(CLOTH.x - 4, CLOTH.y - 8, CLOTH.w + 8, CLOTH.h + 16); g.clip();
  g.filter = "blur(3px)";
  for (const [x1, y1, x2, y2] of [[10, 0, 60, 150], [50, -5, 74, 150], [96, 0, 80, 150], [130, 30, 60, 120], [0, 70, 70, 130]]) {
    const o = ([x, y], k) => [CLOTH.x + x + k, CLOTH.y + y];
    line("rgba(40,40,42,0.6)", 7, [o([x1, y1], 0), o([(x1 + x2) / 2 + 8, (y1 + y2) / 2], 0), o([x2, y2], 0)]); line("rgba(190,188,182,0.5)", 6, [o([x1, y1], 9), o([(x1 + x2) / 2 + 8, (y1 + y2) / 2], 9), o([x2, y2], 9)]);
  }
  g.filter = "none"; g.restore();

  // --- loose straps
  for (const s of [LONG, BACK, FRONT]) {
    rect("#3b3a3a", s.x - 2, s.y - 5, s.w + 4, s.h + 10);
    for (let x = s.x; x < s.x + s.w; x += 3) rect("rgba(0,0,0,0.13)", x, s.y, 1.3, s.h);
    for (const k of [0.2, 0.8]) rect("rgba(10,10,10,0.35)", s.x, s.y + s.h * k - 2, s.w, 4);
    rect("#646260", s.x - 2, s.y - 5, s.w + 4, 9); rect("#646260", s.x - 2, s.y + s.h - 4, s.w + 4, 9);
  }
  for (const x of [30, 985]) { const y = LONG.y; line("rgba(178,172,158,0.85)", 2, [[x - 16, y + 9], [x + 16, y + 9], [x + 16, y + 47], [x - 16, y + 47], [x - 16, y + 9], [x + 16, y + 47]], [6, 3]); }
  { const y = LONG.y; rect("#121213", 246, y - 5, 40, 66); rect("#4d4c4b", 249, y - 5, 34, 66); rect("#1a1a1a", 258, y + 6, 6, 44); rect("#1a1a1a", 269, y + 6, 6, 44); }   // the slide that sets its length

  // --- wear, dot by dot
  const img = g.getImageData(0, 0, SIZE, SIZE), a = img.data, H = new Float32Array(SIZE * SIZE);
  const tint = (i, col, k) => { for (let n = 0; n < 3; n++) a[i + n] = mix(a[i + n], col[n], k); };
  const MUD = [124, 104, 79], MUD2 = [92, 75, 56], SUN = [140, 145, 149];
  for (let py = 0; py < SIZE; py++) for (let px = 0; px < SIZE; px++) {
    const i = (py * SIZE + px) * 4;
    let light = 1 + ((px + py) % 2 ? 0.028 : -0.028) + (hash(px, py) - 0.5) * 0.075 + (fbm(px / 85, py / 85, 3) - 0.5) * 0.24;
    let mud = 0, crumb = fbm(px / 9 + 40, py / 9, 3);
    if (px < 632 && py < 812) {
      const x = px - BODY.x, c = py - BODY.y, d = folds(x, c) + crumple(x, c) + (fbm(x / 34 + 9, c / 34, 3) - 0.5) * 7;
      H[py * SIZE + px] = d;
      light *= 1 + clamp(d / 30, -0.42, 0.1);
      const top = Math.abs(c - 398), ragged = fbm(x / 46 + 3, c / 30 + 8, 4) - 0.5;
      const sun = step01(125, 25, top + ragged * 130 - d * 1.2) * (0.74 + ragged * 0.6);
      const torn = x > -114 && x < -76 && c > 466 && c < 528;
      tint(i, SUN, clamp(sun) * (top < 14 ? 0.3 : torn ? 0.15 : 0.85));
      const up = c < 106 ? 0 : c > 694 ? 0 : Math.min(c - 106, 694 - c), endL = step01(-190, -300, x);
      const reach = 50 + 95 * endL + (fbm(x / 52, c / 90 + 5, 4) - 0.5) * 120;
      mud = step01(reach + 14, reach - 24, up) * (0.72 + 0.5 * (crumb - 0.5));
      if (up === 0) mud *= 0.75;
    } else if (px >= 636 && px < 944 && py < 462) {
      const left = py < 232, y = (left ? 222 : 454) - py, u = px - 790;
      const reach = left ? 104 + (fbm(u / 48 + 2, y / 80, 4) - 0.5) * 150 : 22 + (fbm(u / 40, y / 60 + 7, 4) - 0.5) * 60;
      mud = step01(reach + 18, reach - 34, y) * (left ? 0.86 : 0.7) * (1 + 0.6 * (crumb - 0.5));
      let d = (fbm(u / 60 + 4, y / 40, 3) - 0.5) * 26;   // soft dents, and creases that run down from the seam
      for (const [k, w, dd] of left ? [[-70, 12, 5], [38, 14, 6]] : [[-48, 13, 9], [14, 11, 8], [70, 14, 9]]) { const s = u - k - (y - 90) * k / 210; d -= dd * Math.exp(-((s / (s < 0 ? w : w * 0.5)) ** 2)) * step01(40, 110, y); }
      H[py * SIZE + px] = d; light *= 1 + clamp(d / 40, -0.3, 0.16);
    } else if (px >= CLOTH.x - 4 && py >= 462 && py < 632) {
      const e = Math.hypot((px - CLOTH.x - 65) / 65, (py - CLOTH.y - 75) / 75); light *= mix(1, 0.3, step01(0.55, 1.05, e));
    }
    if (py >= 812) light *= 1 + (fbm(px / 40, py / 30, 3) - 0.5) * 0.35;
    if (mud > 0) tint(i, crumb > 0.5 ? MUD : [mix(MUD2[0], MUD[0], crumb * 2), mix(MUD2[1], MUD[1], crumb * 2), mix(MUD2[2], MUD[2], crumb * 2)], clamp(mud));
    for (let n = 0; n < 3; n++) a[i + n] = clamp(a[i + n] * light, 0, 255);
  }
  g.putImageData(img, 0, 0);

  // --- the corner worn through: a ragged dark hole across the seam, pale threads round it
  function hole(cx, cy, rx, ry, from, to) {
    const rim = []; for (let k = 0; k <= 26; k++) { const t = mix(from, to, k / 26), r = 0.88 + rnd() * 0.22; rim.push([cx + Math.cos(t) * rx * r, cy + Math.sin(t) * ry * r]); }
    g.filter = "blur(5px)"; g.fillStyle = "rgba(160,155,142,0.85)"; g.beginPath(); rim.forEach(([x, y]) => g.lineTo(cx + (x - cx) * 1.35, cy + (y - cy) * 1.35)); g.fill();
    g.filter = "blur(0.7px)"; g.fillStyle = "#15161a"; g.beginPath(); rim.forEach(p => g.lineTo(...p)); g.fill(); g.filter = "none";
    for (let k = -3; k <= 3; k++) if (k % 3) thread(cx + (from > 0 ? -1 : 1) * rx * (0.42 + k * 0.1), cy - ry * 0.9, 1.57, ry * 1.8, 1.7, PALE());   // the weave that still holds
    for (const [x, y] of rim) if (rnd() < 0.62) { const inward = Math.atan2(cy - y, cx - x); thread(x + (rnd() - 0.5) * 5, y + (rnd() - 0.5) * 5, inward + (rnd() - 0.5) * 2 + (rnd() < 0.4 ? Math.PI : 0), 8 + rnd() * 12, 1.8 + rnd() * 0.8, PALE()); }
  }
  { const [x, y] = B(300, 158); hole(x, y, 44, 29, Math.PI / 2, Math.PI * 1.5); const s = skin(300, 158), q = endOf("R", s.y, s.z); hole(q[0] - 2, q[1], 28, 29, -Math.PI / 2, Math.PI / 2); }

  // --- cut-outs
  const clear = r => g.clearRect(r.x - 4, r.y - 4, r.w + 8, r.h + 8);
  clear(HOOK); clear(RING); clear(FRAY);
  { const { x, y } = RING; for (const [c, w, o] of [["#4f4b46", 12, 0], ["#8f8a80", 6, -1.5]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x + 33 + o, y + 33 + o, 25, 0, 7); g.stroke(); } }
  { const { x, y } = HOOK, h = [[x + 38, y + 21], [x + 44, y + 8], [x + 70, y + 8], [x + 82, y + 21], [x + 72, y + 34], [x + 52, y + 34]];
    rect("#4a4641", x, y, 13, 42); rect("#8a857b", x, y + 2, 7, 38); rect("#5a554f", x + 12, y + 12, 28, 18); rect("#97928a", x + 12, y + 14, 28, 6); line("#4f4b46", 12, h); line("#8f8a80", 5, h.map(p => [p[0], p[1] - 2])); }
  for (let k = 0; k < 9; k++) thread(FRAY.x + 2, FRAY.y + 20 + k * 5, (k - 4) * 0.09, 45 + rnd() * 65, 4.4, PALE());
  // the back handle's torn end
  g.globalCompositeOperation = "destination-out";
  for (let k = 0; k < 66; k += 3) { const w = 7 + rnd() * 17; rect("#000", BACK.x + BACK.w - w, BACK.y - 5 + k, w + 16, 3.2); }
  g.globalCompositeOperation = "source-over";
  for (let k = 0; k < 20; k++) thread(BACK.x + BACK.w - 27, BACK.y + 2 + k * 2.75, (rnd() - 0.5) * 0.3, 16 + rnd() * 11, 2.6, PALE());

  // --- normal map, from the height of the folds in millimetres (one dot is one millimetre)
  const nc = document.createElement("canvas"); nc.width = nc.height = SIZE;
  const ng = nc.getContext("2d"), o = ng.createImageData(SIZE, SIZE), at = (x, y) => H[clamp(y, 0, SIZE - 1) * SIZE + clamp(x, 0, SIZE - 1)];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const edge = x < 2 || (x > 629 && x < 639) || x > 940 || (y > 228 && y < 236 && x > 632) || (y > 458 && x > 630) || y > 808;
    const nx = edge ? 0 : (at(x - 1, y) - at(x + 1, y)) / 2, ny = edge ? 0 : (at(x, y + 1) - at(x, y - 1)) / 2, l = Math.hypot(nx, ny, 1), i = (y * SIZE + x) * 4;
    o.data[i] = (nx / l * 0.5 + 0.5) * 255; o.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; o.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; o.data[i + 3] = 255;
  }
  ng.putImageData(o, 0, 0);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nc); normalMap.colorSpace = THREE.NoColorSpace; normalMap.anisotropy = 8;
  return { map, normalMap };
}

// ---------- the mesh ----------
class Part {
  constructor(name) { this.name = name; this.p = []; this.n = []; this.uv = []; this.idx = []; this.pos = []; }
  corner(p, n, u) { this.pos.push(p.clone()); this.p.push(p.x / 1000, p.y / 1000, p.z / 1000); this.n.push(n.x, n.y, n.z); this.uv.push(u[0] / SIZE, 1 - u[1] / SIZE); return this.pos.length - 1; }
  face(a, b, c) {   // turned so that it faces the way its corners' normals do
    const f = this.pos[b].clone().sub(this.pos[a]).cross(this.pos[c].clone().sub(this.pos[a])); let d = 0;
    for (const i of [a, b, c]) d += f.x * this.n[i * 3] + f.y * this.n[i * 3 + 1] + f.z * this.n[i * 3 + 2];
    d >= 0 ? this.idx.push(a, b, c) : this.idx.push(a, c, b);
  }
  mesh(material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2)); g.setIndex(this.idx);
    const m = new THREE.Mesh(g, material); m.name = this.name; m.castShadow = m.receiveShadow = true; return m;
  }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Lines of corners along the bag, each with its own places: on the valleys and ridges of the big folds, and where the
// outline turns. [x] takes the line's own c; [x, c] moves off it.
const LINES = [
  [106, -300, -170, -20, 150, 300],
  [160, -300, -205, -70, 60, 175, 300],
  [222, -300, -200, [-74, 238], -8, [61, 222], 175, 300],
  [290, -300, -215, -112, [-50, 300], 0, [44, 300], 120, 215, 300],
  [348, -300, -225, -130, -60, [36, 345], [110, 334], [180, 326], [250, 324], 300],
  [TOP, -300, -225, -130, -55, 10, 90, 145, 200, 252, 300],
  [452, -300, -225, -120, -10, 60, 125, 190, 250, 300],
  [540, -300, -200, [-44, 536], 12, [64, 540], 180, 300],
  [640, -300, -190, 0, 180, 300],
  [694, -300, -150, 30, 180, 300]
];

function bag() {
  const body = new Part("body"), at = {};
  const put = (x, c, shift = 0) => { const k = `${x},${c},${shift}`; return at[k] ??= { x, c, i: body.corner(skin(x, c), out(x, c), [x + BODY.x, c + BODY.y - shift]) }; };
  const rows = LINES.map(([c, ...xs]) => xs.map(v => Array.isArray(v) ? v : [v, c]));
  const row = (r, side) => rows[r].map(([x, c]) => put(x, r === 5 && x > 90 && x < 300 ? c + side * 0.01 : c));
  function sew(a, b) {   // join two lines, turning each diagonal the way that follows the folds
    const cost = (p, q) => { const m = skin((p.x + q.x) / 2, (p.c + q.c) / 2); return body.pos[p.i].clone().add(body.pos[q.i]).multiplyScalar(0.5).distanceTo(m) * 5 + Math.abs(p.x - q.x); };
    let i = 0, j = 0;
    while (i < a.length - 1 || j < b.length - 1) {
      const goA = j === b.length - 1 || (i < a.length - 1 && cost(a[i + 1], b[j]) <= cost(a[i], b[j + 1]));
      if (goA) { body.face(a[i].i, a[i + 1].i, b[j].i); i++; } else { body.face(a[i].i, b[j + 1].i, b[j].i); j++; }
    }
  }
  for (let r = 0; r < 9; r++) sew(row(r, 1), row(r + 1, r === 4 ? -1 : 1));
  // the underside, from the back edge to the front one: the same picture, one turn lower
  sew(rows[9].map(([x, c]) => { const v = put(x, c, 800); return { ...v, c: v.c - 800 }; }), row(0, 1));

  // the two ends, each with one corner in the middle: pushed out on the full one, sunk in on the slack one
  const rings = {};
  const ends = [["L", -300, "full end", V(-318, 92, 4)], ["R", 300, "slack end", V(270, 80, -8)]].map(([side, x, name, mid]) => {
    const part = new Part(name), ring = rings[side] = LINES.map(([c]) => skin(x, c)), s = Math.sign(x);
    const m = part.corner(mid, V(s, 0.05, 0).normalize(), endOf(side, mid.y, mid.z));
    const ids = ring.map(p => part.corner(p, V(s, (p.y - mid.y) / 100 * (s < 0 ? 0.28 : -0.12) + (s > 0 ? 0.2 : 0), p.z / 130 * (s < 0 ? 0.28 : 0.1)).normalize(), endOf(side, p.y, p.z)));
    ids.forEach((id, k) => part.face(m, id, ids[(k + 1) % ids.length])); return part;
  });

  // the dark inside, and the cloth in it
  const inside = new Part("inside"), uvIn = p => [clamp(DARK.x + (p.x - 70), DARK.x, DARK.x + DARK.w), clamp(DARK.y + 75 - p.z, DARK.y, DARK.y + DARK.h)];
  const front = row(5, -1).filter(v => v.x >= 90), back = row(5, 1).filter(v => v.x > 90 && v.x < 300);
  const floor = [V(128, 78, 4), V(195, 60, 10), V(246, 72, 4)], F = floor.map(p => inside.corner(p, V(0, 1, 0), uvIn(p)));
  const lip = v => { const p = body.pos[v.i]; return inside.corner(p, V(195 - p.x, 60, 6 - p.z).normalize(), uvIn(p)); };
  const near = p => p.x < 170 ? 0 : p.x < 225 ? 1 : 2;
  const loop = [...front.map(v => ({ i: lip(v), p: body.pos[v.i] })), ...back.reverse().map(v => ({ i: lip(v), p: body.pos[v.i] }))];
  loop.forEach((v, k) => { const w = loop[(k + 1) % loop.length], a = near(v.p), b = near(w.p); inside.face(v.i, w.i, F[a]); if (a !== b) inside.face(w.i, F[b], F[a]); });

  const cloth = new Part("cloth"), cu = (x, z) => [CLOTH.x + (x - 118) / 142 * CLOTH.w, CLOTH.y + (58 - z) / 92 * CLOTH.h];
  const foot = [[118, 78, -22], [150, 84, 56], [214, 78, 58], [258, 80, 22], [226, 86, -32]], crest = [[158, 129, -12], [212, 137, -4]];
  const fi = foot.map(p => cloth.corner(V(...p), V((p[0] - 188) / 70, 0.7, (p[2] - 12) / 45).normalize(), cu(p[0], p[2])));
  const ci = crest.map((p, k) => cloth.corner(V(...p), V(k ? 0.3 : -0.3, 1, 0.1).normalize(), cu(p[0], p[2])));
  [[0, 1, 0], [1, 2, 1], [2, 3, 1], [3, 4, 1], [4, 0, 0]].forEach(([p, q, k]) => cloth.face(fi[p], fi[q], ci[k]));
  cloth.face(fi[1], ci[1], ci[0]); cloth.face(fi[4], ci[0], ci[1]);
  return { parts: [body, ...ends, inside, cloth], rings };
}

// A flat strap: a wide face, and a back that swells to a low ridge, so it has a real edge from every side.
// Three sides a piece instead of four. Every end is either sunk in, clipped, or torn, so none is closed.
function strap(part, pts, wide, thick, r) {
  const P = pts.map(p => V(p[0], p[1], p[2])), len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + P[i].distanceTo(P[i - 1]));
  const rowsOf = P.map((p, i) => {
    const t = P[Math.min(i + 1, P.length - 1)].clone().sub(P[Math.max(i - 1, 0)]).normalize(), given = pts[i][3];
    let w = Array.isArray(given) ? V(...given) : V(0, 1, 0).cross(t).normalize().applyAxisAngle(t, given || 0);
    w.addScaledVector(t, -w.dot(t)).normalize();
    const n = t.clone().cross(w).normalize(), u = r.x + len[i] / len[len.length - 1] * r.w, y = q => { q.y = Math.max(0.4, q.y); return q; };
    const a = y(p.clone().addScaledVector(w, -wide / 2)), b = y(p.clone().addScaledVector(w, wide / 2)), c = y(p.clone().addScaledVector(n, -thick));
    const lean = (k, s) => n.clone().multiplyScalar(k).addScaledVector(w, s).normalize();
    return [part.corner(a, lean(1, -0.3), [u, r.y]), part.corner(b, lean(1, 0.3), [u, r.y + r.h]), part.corner(a, lean(-0.7, -0.7), [u, r.y]), part.corner(c, lean(-1, 0), [u, r.y + r.h / 2]), part.corner(b, lean(-0.7, 0.7), [u, r.y + r.h])];
  });
  for (let i = 1; i < rowsOf.length; i++) { const p = rowsOf[i - 1], q = rowsOf[i]; for (const [a, b] of [[0, 1], [2, 3], [3, 4]]) { part.face(p[a], p[b], q[b]); part.face(p[a], q[b], q[a]); } }
  return part;
}

function straps() {
  const X = [1, 0, 0], x = [-1, 0, 0];
  // the front handle: up from its stitching, over, and down the front in a slack loop
  const a = skin(-95, 296), b = skin(95, 296), front = strap(new Part("front handle"), [
    [-95, a.y - 8, a.z - 4, x], [-94, a.y + 17, a.z - 1, x], [-92, a.y + 25, a.z + 11, x], [-89, a.y + 12, a.z + 25, x], [-82, 84, 153, [-1, -0.3, 0.05]], [-62, 52, 161, [-0.75, -0.65, 0.25]],
    [-27, 34, 166, [-0.3, -0.8, 0.5]], [16, 30, 167, [0, -0.8, 0.55]], [54, 42, 165, [0.5, -0.7, 0.4]], [78, 70, 159, [0.85, -0.45, 0.15]], [88, b.y + 6, b.z + 27, X], [92, b.y + 24, b.z + 13, X], [94, b.y + 17, b.z - 1, X], [95, b.y - 8, b.z - 4, X]], 38, 6, FRONT);
  // the back handle: sewn at one end, standing in a loop, its torn end down on the bag
  const c = skin(95, 474), y = q => skin(q, 396).y, back = strap(new Part("back handle"), [
    [95, c.y - 8, c.z + 2, X], [101, c.y + 26, c.z + 1, [0.9, 0, 0.45]], [108, 196, -56, [0.55, 0, 0.85]], [93, 229, -46, [0.15, 0, 1]], [58, 246, -38, [0, 0.05, 1]], [14, 240, -29, [0, 0.1, 1]],
    [-23, 214, -19, [0, 0.1, 1]], [-48, 187, -6, [0, -0.05, 1]], [-80, 182, 10, [0.1, -0.12, 1]], [-116, y(-116) + 5, 30, [0.3, -0.2, 1]], [-146, y(-146) + 3, 52, [0.5, -0.35, 1]]], 38, 6, BACK);
  // the shoulder strap: ring, clip, down to the ground and along the front
  const Z = [0, 0, -1], long = strap(new Part("shoulder strap"), [
    [303, 62, 62, Z], [317, 30, 74, [0.3, 0, -1]], [333, 9, 104, [0.9, 0, -0.45]], [338, 8, 144, 0.1], [326, 9, 184, 0.14], [296, 9, 214, 0.14], [250, 8, 230, 0.06], [196, 9, 229, 0],
    [146, 16, 219, -0.1], [92, 14, 212, -0.08], [36, 7, 218, 0], [-22, 7, 236, 0], [-84, 8, 247, -0.08], [-142, 9, 234, -0.12], [-184, 7, 206, 0]], 38, 6, LONG);
  const metal = new Part("ring and clips");
  strap(metal, [[271, 131, 50, Z], [287, 92, 54, Z]], 44, 8, RING);
  strap(metal, [[306, 57, 64, Z], [281, 103, 53, Z]], 28, 10, HOOK);
  strap(metal, [[-180, 9, 209, 0], [-218, 9, 176, 0]], 28, 8, HOOK);
  // loose threads standing off the worn corner
  const k = skin(300, 150), fray = new Part("frayed threads"), quad = (p, d, w, n) => {
    const c = (s, t) => fray.corner(p.clone().addScaledVector(d, t).addScaledVector(w, s), n, [FRAY.x + t / 30 * FRAY.w, FRAY.y + (s / 22 + 0.5) * FRAY.h]);
    const [q, r, s, u] = [c(-11, 0), c(11, 0), c(11, 30), c(-11, 30)]; fray.face(q, r, s); fray.face(q, s, u);
  };
  quad(V(k.x - 8, k.y + 8, k.z - 6), V(0.75, -0.1, 0.65).normalize(), V(-0.1, 1, 0.1).normalize(), V(0.3, 0.6, 0.7).normalize());
  quad(V(k.x - 6, k.y - 4, k.z - 8), V(0.6, -0.5, 0.65).normalize(), V(-0.7, 0.1, 0.7).normalize(), V(0.2, 0.9, 0.3).normalize());
  return [front, back, long, metal, fray];
}

export default function make(step) {
  if (step === "under") return null;
  const { parts, rings } = bag(), { map, normalMap } = paint(rings.L, rings.R);
  const material = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 1, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
  const group = new THREE.Group(); group.name = "duffel bag";
  for (const p of [...parts, ...straps()]) group.add(p.mesh(material));
  return group;
}
