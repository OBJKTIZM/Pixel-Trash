import * as THREE from "three";

// A 15 x 6 inch pressed steel wheel, lying face up: the baseline of the scout's steel rim.
// Metres, Y up, origin on the ground under the middle, +Z front. One mesh, one material,
// one 1024 texture (colour + normal). The disc's holes are cut out in the texture.
const W = 1024;
const STRIP_H = 320; // barrel strip: top 320 px of the canvas
const DCX = 352, DCY = 672; // disc picture: a 704 px square below the strip
const DS = 352 / 0.1535; // pixels per metre on the disc
const SIDES = 20;

// Barrel profile (radius, height), back flange (on the ground) to front flange.
const PROFILE = [
  [0.2045, 0.0000], // 0 back lip tip, curled outward
  [0.2075, 0.0050], // 1 back roll
  [0.2025, 0.0090], // 2 back flange wall
  [0.1905, 0.0130], // 3 back bead seat start
  [0.1905, 0.0310], // 4 back bead seat end
  [0.1730, 0.0380], // 5 hump
  [0.1530, 0.0500], // 6 well start
  [0.1530, 0.1300], // 7 well end
  [0.1730, 0.1420], // 8 flare
  [0.1905, 0.1490], // 9 front bead seat start
  [0.1905, 0.1670], // 10 front bead seat end
  [0.2025, 0.1710], // 11 front flange wall
  [0.2075, 0.1750], // 12 front roll
  [0.2045, 0.1800], // 13 front lip tip
];
const SMOOTH = [0, 1, 1, 1, 0, 1, 0, 0, 1, 0, 0, 1, 1, 0];

const HUB_R = 0.08, HUB_Y = 0.135, RIM_R = 0.1525, RIM_Y = 0.105;
const LUG_PCD = 0.0572, LUG_R = 0.0105, BORE_R = 0.033, VENT_PCD = 0.114, VENT_R = 0.022;
const BEND_COL = 12;

const sinf = (f) => Math.sin(f), cosf = (f) => Math.cos(f);
const phi = (i) => (i % SIDES) * (2 * Math.PI) / SIDES;

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(ix, iy, s) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(s, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
function fbm(x, y, s) {
  return (0.5 * vnoise(x, y, s) + 0.25 * vnoise(x * 2, y * 2, s + 1) + 0.125 * vnoise(x * 4, y * 4, s + 2) + 0.0625 * vnoise(x * 8, y * 8, s + 3)) / 0.9375;
}
// noise that wraps across the strip's width
function wnoise(x, y, s, sc) {
  const u = x / W;
  return (1 - u) * fbm(x * sc, y * sc, s) + u * fbm((x - W) * sc, y * sc, s);
}

/* ------------------------------------------------------------------ geometry */

const MID = 14; // sides of the bead seats' inner edges and the well; the flanges have SIDES
const FAT = 1.008; // the 14-sided rings stand a little wider, so the average width stays

function bendWeight(i) {
  const d = Math.min(Math.abs(i - BEND_COL), SIDES - Math.abs(i - BEND_COL));
  return [1, 0.55, 0.1][d] || 0;
}

const WOB = [0, -0.0009, -0.0004, -0.0011, -0.0006, 0, -0.0010, -0.0003, -0.0012, -0.0005,
  0, -0.0008, -0.0004, -0.0010, -0.0007, 0, -0.0011, -0.0004, -0.0009, -0.0006];

function stripY() {
  const cum = [0];
  for (let p = 1; p < PROFILE.length; p++) {
    cum.push(cum[p - 1] + Math.hypot(PROFILE[p][0] - PROFILE[p - 1][0], PROFILE[p][1] - PROFILE[p - 1][1]));
  }
  return cum.map((c) => 4 + (c / cum[cum.length - 1]) * (STRIP_H - 8));
}

const unit = (r, y) => { const l = Math.hypot(r, y); return [r / l, y / l]; };

// The barrel's rings, back (on the ground) to front. r, y: place; p: the detailed profile point
// whose height in the strip it takes; n: sides; bend: [in, down] at the crushed column.
const RINGS = {
  A: { r: 0.2065, y: 0.0000, p: 0, n: SIDES, wob: 1 },
  B: { r: 0.2072, y: 0.0090, p: 2, n: SIDES, wob: 1 },
  C: { r: 0.1905, y: 0.0135, p: 3, n: SIDES },
  D: { r: 0.1905 * FAT, y: 0.0310, p: 4, n: MID },
  E: { r: 0.1530 * FAT, y: 0.0480, p: 6, n: MID },
  F: { r: 0.1530 * FAT, y: 0.1320, p: 7, n: MID },
  G: { r: 0.1905 * FAT, y: 0.1490, p: 9, n: MID },
  H: { r: 0.1905, y: 0.1670, p: 10, n: SIDES, bend: [0.004, 0] },
  I: { r: 0.2072, y: 0.1710, p: 11, n: SIDES, wob: 1, bend: [0.020, 0.008] },
  J: { r: 0.2065, y: 0.1800, p: 13, n: SIDES, wob: 1, bend: [0.030, 0.016] },
};

function ringAt(name, k) {
  const q = RINGS[name], i = k % q.n;
  const w = q.n === SIDES ? bendWeight(i) : 0;
  let r = q.r, y = q.y;
  if (q.wob) r += WOB[i];
  if (q.bend) { r -= q.bend[0] * w; y -= q.bend[1] * w; }
  return [r, y];
}

// Bands between two rings. Normals are (out, up) pairs: a given pair keeps the detailed model's
// rounded shading; null takes the band's own slope, a hard fold.
const BANDS = [
  ["A", "B", [0.86, -0.51], [0.47, 0.88]],
  ["B", "C", [0.47, 0.88], [0.90, 0.44]],
  ["C", "D", [0.90, 0.44], [1, 0]],
  ["D", "E", null, null],
  ["E", "F", [1, 0], [1, 0]],
  ["F", "G", null, null],
  ["G", "H", [1, 0], [1, 0]],
  ["H", "I", null, [0.47, -0.88]],
  ["I", "J", [0.60, -0.80], [0.86, 0.51]],
];

function buildRim() {
  const pos = [], nor = [], uv = [], idx = [];
  const ys = stripY();
  const vert = (x, y, z, n, u, v) => {
    pos.push(x, y, z); nor.push(n[0], n[1], n[2]); uv.push(u, v);
    return pos.length / 3 - 1;
  };
  // join two rings of any side counts, by angle, facing out (the detailed barrel faces in)
  const zip = (lo, hi) => {
    let i = 0, j = 0;
    const n = lo.length - 1, m = hi.length - 1;
    while (i < n || j < m) {
      if (j >= m || (i < n && (i + 1) / n <= (j + 1) / m + 1e-9)) { idx.push(lo[i], hi[j], lo[i + 1]); i++; }
      else { idx.push(hi[j], hi[j + 1], lo[i]); j++; }
    }
  };
  const shared = {};
  for (const [a, b, na, nb] of BANDS) {
    const ring = (name, given, other, isLow) => {
      const q = RINGS[name];
      const key = name + (given ? given.join() : "");
      if (given && shared[key]) return shared[key];
      const out = [];
      for (let k = 0; k <= q.n; k++) {
        const f = (k / q.n) * 2 * Math.PI;
        const [r, y] = ringAt(name, k);
        let nn = given;
        if (!nn) {
          const o = ringAt(other, Math.round((k / q.n) * RINGS[other].n));
          const lo = isLow ? [r, y] : o, hi = isLow ? o : [r, y];
          nn = unit(hi[1] - lo[1], -(hi[0] - lo[0]));
        }
        out.push(vert(r * Math.sin(f), y, -r * Math.cos(f), [nn[0] * Math.sin(f), nn[1], -nn[0] * Math.cos(f)], k / q.n, 1 - ys[q.p] / W));
      }
      if (given) shared[key] = out;
      return out;
    };
    zip(ring(a, na, b, true), ring(b, nb, a, false));
  }

  // the disc: a flat 10-sided hub and one shallow cone out to the well's 14 corners
  const HN = 10, rimR = RINGS.E.r;
  const slope = (HUB_Y - RIM_Y) / (RIM_R - HUB_R);
  const disc = (r, y, f, n) => {
    const x = r * Math.sin(f), z = -r * Math.cos(f);
    return vert(x, y, z, n, (DCX + x * DS) / W, 1 - (DCY + z * DS) / W);
  };
  const hub = [];
  for (let k = 0; k < HN; k++) hub.push(disc(HUB_R, HUB_Y, (k / HN) * 2 * Math.PI, [0, 1, 0]));
  for (let k = 1; k < HN - 1; k++) idx.push(hub[0], hub[k + 1], hub[k]);
  const coneRing = (r, y, n) => {
    const out = [];
    for (let k = 0; k <= n; k++) {
      const f = (k / n) * 2 * Math.PI, l = Math.hypot(slope, 1);
      out.push(disc(r, y, f, [(slope * Math.sin(f)) / l, 1 / l, (-slope * Math.cos(f)) / l]));
    }
    return out;
  };
  zip(coneRing(rimR, RIM_Y, MID), coneRing(HUB_R, HUB_Y, HN));

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/* ------------------------------------------------------------------ texture */

function paint() {
  const R = mulberry32(20261211);
  const rr = (a, b) => a + (b - a) * R();
  const gauss = () => (R() + R() + R() + R() - 2) / 0.577;
  const C = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;

  const cv = document.createElement("canvas"); cv.width = cv.height = W;
  const hv = document.createElement("canvas"); hv.width = hv.height = W;
  const cc = cv.getContext("2d"), hc = hv.getContext("2d");
  cc.fillStyle = C(36, 35, 34); cc.fillRect(0, 0, W, W);
  hc.fillStyle = C(128, 128, 128); hc.fillRect(0, 0, W, W);

  const ys = stripY();
  const Y = (p) => ys[p];

  const circ = (ctx, x, y, s) => { ctx.beginPath(); ctx.arc(x, y, s * 0.5, 0, 6.2832); ctx.fill(); };
  // a dab on colour, and on height if hg given; wraps across the strip's seam
  function dab(x, y, s, col, a, hg, ha) {
    const put = (px) => {
      cc.globalAlpha = a; cc.fillStyle = col; circ(cc, px, y, s);
      if (hg !== undefined) { hc.globalAlpha = ha === undefined ? a : ha; hc.fillStyle = C(hg, hg, hg); circ(hc, px, y, s); }
    };
    put(x);
    if (y < STRIP_H) { if (x < s) put(x + W); else if (x > W - s) put(x - W); }
  }
  function spk(x, y, w, h, col, a) {
    cc.globalAlpha = a; cc.fillStyle = col;
    cc.fillRect(x, y, w, h);
    if (y < STRIP_H) { if (x < w) cc.fillRect(x + W, y, w, h); else if (x > W - w) cc.fillRect(x - W, y, w, h); }
  }
  function blotch(x, y, r, col, a) {
    const put = (px) => {
      const g = cc.createRadialGradient(px, y, 0, px, y, r);
      g.addColorStop(0, col.replace("rgb(", "rgba(").replace(")", `,${a})`));
      g.addColorStop(1, col.replace("rgb(", "rgba(").replace(")", ",0)"));
      cc.globalAlpha = 1; cc.fillStyle = g; cc.fillRect(px - r, y - r, r * 2, r * 2);
    };
    put(x);
    if (y < STRIP_H) { if (x < r) put(x + W); else if (x > W - r) put(x - W); }
  }
  function rustCol() {
    const t = R();
    if (t < 0.55) return C(rr(45, 70), rr(24, 36), rr(12, 20));
    if (t < 0.9) return C(rr(85, 118), rr(44, 60), rr(20, 30));
    if (t < 0.98) return C(rr(122, 150), rr(62, 80), rr(26, 36));
    return C(rr(172, 205), rr(88, 112), rr(30, 42));
  }
  function line(x0, y0, x1, y1, col, a, w, hg) {
    const draw = (ox) => {
      cc.globalAlpha = a; cc.strokeStyle = col; cc.lineWidth = w;
      cc.beginPath(); cc.moveTo(x0 + ox, y0); cc.lineTo(x1 + ox, y1); cc.stroke();
      if (hg !== undefined) {
        hc.globalAlpha = a; hc.strokeStyle = C(hg, hg, hg); hc.lineWidth = w;
        hc.beginPath(); hc.moveTo(x0 + ox, y0); hc.lineTo(x1 + ox, y1); hc.stroke();
      }
    };
    draw(0);
    if (y0 < STRIP_H) { draw(W); draw(-W); }
  }
  // thin rust run: wider and darker at the top, fading out
  function run(x, y, dx, dy, len, w0) {
    let px = x, py = y;
    const steps = Math.max(3, len / 3 | 0);
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const nx = px + dx * 3 + gauss() * 0.5 * (dy !== 0 ? 1 : 0) * 0.6, ny = py + dy * 3 + gauss() * 0.5 * (dx !== 0 ? 1 : 0) * 0.6;
      line(px, py, nx, ny, rustCol(), 0.34 * (1 - t) + 0.04, Math.max(0.8, w0 * (1 - t * 0.7)), 104);
      px = nx; py = ny;
    }
  }

  /* ---------- strip ---------- */
  // 1 base: blotches of sun fade and dirt, paler toward the front flange
  for (let n = 0; n < 90; n++) {
    const x = R() * W, y = rr(0, STRIP_H);
    const front = y > Y(9);
    if (R() < (front ? 0.65 : 0.4)) blotch(x, y, rr(25, 110), C(rr(72, 98), rr(66, 90), rr(56, 78)), rr(0.1, 0.25));
    else blotch(x, y, rr(25, 100), C(8, 8, 8), rr(0.15, 0.3));
  }
  // well and under the flanges: dark, grimy
  for (let n = 0; n < 70; n++) {
    const y = rr(Y(5), Y(8));
    blotch(R() * W, y, rr(20, 60), C(14, 11, 8), rr(0.2, 0.4));
  }
  // 2 grain
  for (let n = 0; n < 26000; n++) {
    const x = R() * W, y = R() * STRIP_H, s = 1 + (R() * 3 | 0);
    if (R() < 0.5) spk(x, y, s, s, C(rr(70, 105), rr(66, 98), rr(58, 90)), rr(0.12, 0.3));
    else spk(x, y, s, s, C(6, 6, 6), rr(0.15, 0.35));
  }
  // broad tone: dusty, sun-bleached patches and darker damp ones, over strip and disc
  {
    const id = cc.getImageData(0, 0, W, W), d = id.data;
    for (let y = 0; y < W; y++) {
      for (let x = 0; x < W; x++) {
        if (y >= STRIP_H && x >= 704) continue;
        const strip = y < STRIP_H;
        const f1 = strip ? wnoise(x, y, 71, 0.007) : fbm(x * 0.007, y * 0.007, 72);
        const f2 = strip ? wnoise(x, y, 73, 0.045) : fbm(x * 0.045, y * 0.045, 74);
        const dust = Math.min(1, Math.max(0, (f1 - 0.48) * 4.5)) * 0.38;
        const tone = 0.7 + 0.7 * f2;
        const o = (y * W + x) * 4;
        d[o] = d[o] * tone * (1 - dust) + 100 * dust;
        d[o + 1] = d[o + 1] * tone * (1 - dust) + 95 * dust;
        d[o + 2] = d[o + 2] * tone * (1 - dust) + 88 * dust;
      }
    }
    cc.putImageData(id, 0, 0);
  }
  // 3 grime: dust on the flange tops, dark in seams and the well, brown wash low down
  const seams = [3, 4, 6, 7, 9, 10];
  for (const p of seams) {
    for (let n = 0; n < 160; n++) dab(R() * W, Y(p) + gauss() * 3, rr(3, 9), C(rr(18, 34), rr(14, 24), rr(8, 14)), rr(0.12, 0.28), 100);
  }
  for (let n = 0; n < 900; n++) {
    const y = rr(Y(5), Y(8));
    dab(R() * W, y, rr(4, 14), C(rr(34, 52), rr(26, 38), rr(16, 24)), rr(0.05, 0.14));
  }
  for (let n = 0; n < 700; n++) {
    const y = rr(Y(10), Y(13));
    dab(R() * W, y, rr(3, 10), C(rr(96, 120), rr(86, 106), rr(70, 90)), rr(0.04, 0.1));
  }

  // 5 rust: ragged patches grown by noise, heaviest on seats, shoulders and lips
  // rust weight by place along the profile: lips and flange walls, bead seats, then little in the hump and well
  const zoneW = [[Y(0) - 4, Y(2), 0.95], [Y(2), Y(3), 0.85], [Y(3), Y(4), 0.52], [Y(4), Y(6), 0.22], [Y(6), Y(8), 0.1], [Y(8), Y(9), 0.18], [Y(9), Y(10), 0.52], [Y(10), Y(11), 0.85], [Y(11), Y(13) + 4, 0.95]];
  const wAt = (y) => { for (const [a, b2, w] of zoneW) if (y >= a && y < b2) return w; return 0.1; };
  const sstep = (e0, e1, v) => { const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
  function stripRust(count) {
    for (let n = 0; n < count; n++) {
      const x = R() * W, y = rr(Y(0) - 4, Y(13) + 4);
      const f = wnoise(x, y, 11, 0.012);
      const f2 = wnoise(x, y, 17, 0.05);
      // nearness to a corner or edge pushes the patch on
      let edge = 0;
      for (const p of [0, 1, 2, 3, 4, 9, 10, 11, 12, 13]) edge = Math.max(edge, Math.exp(-Math.abs(y - Y(p)) / 7));
      const val = wAt(y) * 1.25 + (f - 0.5) * 1.7 + (f2 - 0.5) * 0.5 + edge * 0.2;
      const c = sstep(0.5, 0.95, val);
      if (c < 0.04 || R() > c + 0.1) continue;
      dab(x, y, rr(4, 11), rustCol(), (rr(0.08, 0.22)) * c + 0.02, 100, 0.12);
    }
  }
  // soft dark-brown hearts under the patches
  for (let n = 0; n < 500; n++) {
    const x = R() * W, y = rr(Y(0), Y(13));
    const f = wnoise(x, y, 11, 0.012);
    const val = wAt(y) * 1.25 + (f - 0.5) * 1.7;
    if (val < 0.85) continue;
    blotch(x, y, rr(10, 30), C(rr(60, 85), rr(32, 44), rr(16, 24)), rr(0.12, 0.3));
  }
  stripRust(42000);
  // the bent flange: paint cracked right off
  const bx = (BEND_COL / SIDES) * W;
  for (let n = 0; n < 2600; n++) {
    const x = bx + gauss() * 36, y = rr(Y(10), Y(13) + 3);
    dab(x, y, rr(3, 9), rustCol(), rr(0.12, 0.32), 96, 0.15);
  }
  for (let n = 0; n < 260; n++) dab(bx + gauss() * 45, Y(12) + gauss() * 6, rr(3, 8), C(rr(120, 150), rr(116, 145), rr(108, 135)), rr(0.2, 0.45), 160);
  // valve hole in the well: dark with a rust halo
  const vx = 3 * 51.2, vy = (Y(6) + Y(7)) / 2;
  for (let n = 0; n < 160; n++) dab(vx + gauss() * 14, vy + gauss() * 9, rr(3, 8), rustCol(), rr(0.2, 0.45), 90);
  dab(vx, vy, 14, C(4, 4, 4), 0.95, 30, 1);

  // 4 worn edges: bare steel then rust, in broken bands
  function wearBand(y, half, density) {
    for (let x = 0; x < W; x += 2) {
      const f = wnoise(x, y, 31, 0.03);
      if (f < 0.42 && R() < 0.8) continue;
      for (let n = 0; n < density; n++) {
        const yy = y + gauss() * half * 0.5;
        const t = R();
        const col = t < 0.4 ? C(rr(110, 138), rr(106, 134), rr(98, 124)) : rustCol();
        dab(x + gauss() * 2, yy, rr(1.5, 5), col, rr(0.3, 0.7), t < 0.4 ? 150 : 98, 0.4);
      }
    }
  }
  for (const [p, hf, d] of [[0, 7, 3], [1, 8, 3], [2, 5, 2], [3, 4, 2], [4, 4, 2], [9, 4, 2], [10, 5, 2], [11, 5, 3], [12, 8, 3], [13, 8, 3]]) wearBand(Y(p), hf, d);
  // paint chips with a pale lifted edge, rust inside
  function chip(cx, cy, r) {
    for (let n = 0; n < 30; n++) {
      const a = R() * 6.2832, d = Math.sqrt(R()) * r;
      dab(cx + Math.cos(a) * d * 1.5, cy + Math.sin(a) * d, rr(r * 0.4, r * 0.9), rustCol(), rr(0.35, 0.7), 96, 0.5);
    }
    for (let n = 0; n < 40; n++) {
      const a = R() * 6.2832, d = r * rr(0.85, 1.25);
      dab(cx + Math.cos(a) * d * 1.5, cy + Math.sin(a) * d, rr(1, 3), C(rr(90, 120), rr(84, 112), rr(74, 100)), rr(0.3, 0.6), 170, 0.6);
    }
  }
  for (let n = 0; n < 220; n++) {
    const p = [1, 2, 3, 3.5, 4, 4.5, 9, 9.5, 10, 10.5, 11, 12][(R() * 12) | 0];
    const yy = p % 1 ? (Y(p - 0.5) + Y(p + 0.5)) / 2 : Y(p);
    chip(R() * W, yy + gauss() * 5, rr(3, 12));
  }
  // long bare scrapes where the tyre irons and the tyre beads dragged
  for (let n = 0; n < 60; n++) {
    const y = rr(Y(3), Y(4)) , y2 = rr(Y(9), Y(10)), yy = R() < 0.5 ? y : y2, x = R() * W, l = rr(20, 90);
    for (let k = 0; k < l; k += 2) dab(x + k, yy + gauss() * 0.8, rr(1.5, 3), C(rr(120, 150), rr(116, 145), rr(108, 135)), rr(0.25, 0.5), 165, 0.5);
  }
  // blisters: paint bubbles on the barrel
  for (let n = 0; n < 160; n++) {
    const x = R() * W, y = rr(Y(3), Y(12));
    const s = rr(3, 8);
    dab(x, y, s, C(rr(60, 80), rr(54, 70), rr(46, 60)), 0.3, 190, 0.7);
    dab(x + 1, y + 1, s * 0.6, C(8, 8, 8), 0.25, 110, 0.5);
  }
  // rust runs from the rims, seams and lips
  const runStarts = [[2, 1], [3, 1], [4, 1], [11, -1], [10, -1], [9, -1], [12, -1]];
  for (let n = 0; n < 150; n++) {
    const [p, d] = runStarts[(R() * runStarts.length) | 0];
    const x = R() < 0.4 ? bx + gauss() * 60 : R() * W;
    run(x, Y(p) + gauss() * 3, 0, d, rr(15, R() < 0.2 ? 130 : 70), rr(1, 3));
  }
  // 6 scratches along the strip
  for (let n = 0; n < 220; n++) {
    const x = R() * W, y = rr(Y(0), Y(13)), l = rr(8, 50), a = gauss() * 0.25;
    const pale = R() < 0.6;
    line(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, pale ? C(rr(120, 150), rr(116, 145), rr(108, 135)) : C(10, 9, 8), rr(0.2, 0.5), rr(0.8, 1.6), pale ? 100 : 80);
  }
  // a faded paint dot on the front flange, chipped
  for (let n = 0; n < 60; n++) dab(300 + gauss() * 14, Y(10) + 8 + gauss() * 5, rr(3, 8), C(rr(150, 170), rr(130, 150), rr(50, 70)), rr(0.2, 0.4), 140);

  /* ---------- disc ---------- */
  cc.save(); hc.save();
  cc.beginPath(); cc.rect(0, STRIP_H, 704, 704); cc.clip();
  hc.beginPath(); hc.rect(0, STRIP_H, 704, 704); hc.clip();
  const D = (r, f) => [DCX + r * DS * Math.sin(f), DCY - r * DS * Math.cos(f)];
  const lugs = [], vents = [];
  for (let k = 0; k < 5; k++) {
    lugs.push(D(LUG_PCD, (k * 2 * Math.PI) / 5));
    vents.push(D(VENT_PCD, Math.PI / 5 + (k * 2 * Math.PI) / 5));
  }
  const lugPx = LUG_R * DS, ventPx = VENT_R * DS, borePx = BORE_R * DS, hubPx = HUB_R * DS, rimPx = RIM_R * DS;
  function edgeDist(x, y) {
    const dx = x - DCX, dy = y - DCY, r = Math.hypot(dx, dy);
    let d = Math.min(Math.abs(r - hubPx), rimPx - r, Math.abs(r - borePx));
    for (const [lx, ly] of lugs) d = Math.min(d, Math.abs(Math.hypot(x - lx, y - ly) - lugPx));
    for (const [vx2, vy2] of vents) d = Math.min(d, Math.abs(Math.hypot(x - vx2, y - vy2) - ventPx));
    return d;
  }
  const inDisc = (x, y) => Math.hypot(x - DCX, y - DCY) <= rimPx + 2;
  const rnd = () => { const a = R() * 6.2832, r = Math.sqrt(R()) * (rimPx + 4); return [DCX + Math.cos(a) * r, DCY + Math.sin(a) * r]; };

  // 1 base fade: the hub and cone take the sun
  cc.globalAlpha = 1;
  for (let n = 0; n < 110; n++) {
    const [x, y] = rnd();
    if (R() < 0.6) blotch(x, y, rr(25, 120), C(rr(74, 100), rr(68, 92), rr(58, 80)), rr(0.1, 0.26));
    else blotch(x, y, rr(25, 100), C(8, 8, 8), rr(0.15, 0.3));
  }
  for (let n = 0; n < 40; n++) { const [x, y] = rnd(); blotch(x, y, rr(30, 80), C(rr(90, 112), rr(84, 104), rr(70, 90)), rr(0.08, 0.16)); }
  // 2 grain
  for (let n = 0; n < 60000; n++) {
    const [x, y] = rnd(), s = 1 + (R() * 3 | 0);
    if (R() < 0.5) spk(x, y, s, s, C(rr(70, 108), rr(66, 100), rr(58, 92)), rr(0.12, 0.3));
    else spk(x, y, s, s, C(6, 6, 6), rr(0.15, 0.35));
  }
  // 3 grime: dark in the corners where cone meets hub and barrel, round the holes, dust on the flat hub
  for (let n = 0; n < 9000; n++) {
    const [x, y] = rnd(), d = edgeDist(x, y);
    if (R() < Math.exp(-d / 22)) dab(x, y, rr(3, 10), C(rr(16, 32), rr(12, 22), rr(7, 14)), rr(0.12, 0.3), 100);
  }
  for (let n = 0; n < 1600; n++) {
    const [x, y] = rnd();
    if (Math.hypot(x - DCX, y - DCY) < hubPx) dab(x, y, rr(4, 14), C(rr(96, 120), rr(86, 108), rr(70, 90)), rr(0.04, 0.1));
  }
  // weld bead where the disc meets the barrel: a dark rusty ring
  for (let n = 0; n < 1400; n++) {
    const a = R() * 6.2832, r = rimPx - rr(0, 7);
    dab(DCX + Math.cos(a) * r, DCY + Math.sin(a) * r, rr(2, 6), R() < 0.4 ? C(rr(30, 40), rr(26, 34), rr(22, 30)) : rustCol(), rr(0.3, 0.6), R() < 0.5 ? 150 : 96, 0.5);
  }

  // 5 rust, ragged, growing out of the edges only, shaped by a noise mask
  for (let n = 0; n < 60000; n++) {
    const [x, y] = rnd();
    const d = edgeDist(x, y);
    const f = fbm(x * 0.017, y * 0.017, 41);
    const lim = 4 + f * 26;
    if (d > lim || f < 0.36) continue;
    const k = Math.exp(-d / (6 + f * 14)) * Math.min(1, (f - 0.36) * 6);
    if (R() > k) continue;
    dab(x, y, rr(3, 8), rustCol(), rr(0.1, 0.3) * k + 0.03, 98, 0.15);
  }
  // the lug seats are chewed bare by the nuts: a ring of rust and bright metal round each lug hole
  for (const [lx, ly] of lugs) {
    for (let n = 0; n < 420; n++) {
      const a = R() * 6.2832, r = lugPx * rr(1.0, 2.3 + 0.8 * R());
      const bare = R() < 0.25;
      dab(lx + Math.cos(a) * r, ly + Math.sin(a) * r, rr(2, 6), bare ? C(rr(110, 140), rr(106, 134), rr(98, 124)) : rustCol(), rr(0.25, 0.6), bare ? 150 : 94, 0.5);
    }
  }
  // chips with lifted edges, scattered
  for (let n = 0; n < 80; n++) {
    const [x, y] = rnd();
    if (edgeDist(x, y) < 6) continue;
    chip(x, y, rr(2.5, 8));
  }
  // blisters
  for (let n = 0; n < 330; n++) {
    const [x, y] = rnd(), s = rr(3, 9);
    if (edgeDist(x, y) < s) continue;
    dab(x, y, s, C(rr(62, 84), rr(56, 74), rr(48, 62)), 0.3, 190, 0.7);
    dab(x + 1, y + 1, s * 0.6, C(8, 8, 8), 0.25, 110, 0.5);
    if (R() < 0.25) dab(x, y, s * 0.5, rustCol(), 0.6, 85, 0.6);
  }
  // runs from the vents and lug holes, going outward
  for (let n = 0; n < 130; n++) {
    const src = R() < 0.55 ? vents[(R() * 5) | 0] : lugs[(R() * 5) | 0];
    const base = src === undefined ? 0 : 0;
    const a = R() * 6.2832, pr = (vents.includes(src) ? ventPx : lugPx);
    const sx = src[0] + Math.cos(a) * pr, sy = src[1] + Math.sin(a) * pr;
    const ang = Math.atan2(sy - DCY, sx - DCX);
    run(sx, sy, Math.cos(ang), Math.sin(ang), rr(14, R() < 0.25 ? 110 : 60), rr(1, 3));
  }
  // 6 scratches and scuffs, mostly low (toward the front, the side it was dragged on)
  for (let n = 0; n < 240; n++) {
    const [x, y] = rnd();
    const l = rr(8, 46), a = R() * 3.1416, pale = R() < 0.6;
    if (y < DCY - 80 && R() < 0.5) continue;
    line(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, pale ? C(rr(120, 150), rr(116, 145), rr(108, 135)) : C(10, 9, 8), rr(0.2, 0.5), rr(0.8, 1.6), pale ? 100 : 80);
  }
  // 7 print: the stamped size, filled with rust, and a chalk mark from the tyre shop
  cc.globalAlpha = 1;
  cc.save();
  cc.translate(DCX, DCY - VENT_PCD * DS - 2);
  cc.font = "bold 26px Arial, Helvetica, sans-serif"; cc.textAlign = "center"; cc.textBaseline = "middle";
  cc.globalAlpha = 0.55; cc.fillStyle = C(70, 44, 26); cc.fillText("15X6JJ  ET35", 0, 0);
  hc.save(); hc.translate(DCX, DCY - VENT_PCD * DS - 2); hc.font = "bold 26px Arial, Helvetica, sans-serif"; hc.textAlign = "center"; hc.textBaseline = "middle";
  hc.globalAlpha = 0.6; hc.fillStyle = C(70, 70, 70); hc.fillText("15X6JJ  ET35", 0, 0); hc.restore();
  cc.restore();
  cc.save();
  cc.translate(DCX + 14, DCY + VENT_PCD * DS + 4); cc.rotate(-0.08);
  cc.font = "bold 54px Arial, Helvetica, sans-serif"; cc.textAlign = "center"; cc.textBaseline = "middle";
  cc.globalAlpha = 0.5; cc.fillStyle = C(190, 186, 170); cc.fillText("C-17", 0, 0);
  cc.restore();
  // the chalk is mostly gone: knock it back with grit
  for (let n = 0; n < 700; n++) {
    const x = DCX - 70 + R() * 150, y = DCY + VENT_PCD * DS - 26 + R() * 62;
    dab(x, y, rr(1.5, 4), C(rr(22, 40), rr(20, 36), rr(18, 30)), rr(0.4, 0.8));
  }
  cc.restore(); hc.restore();
  cc.globalAlpha = 1; hc.globalAlpha = 1;

  // the barrel now faces out, where the detailed one faces in, which swaps its light and dark sides:
  // repaint it to the middle of the two (ledges and lips duller, the well a little lighter)
  {
    const id = cc.getImageData(0, 0, W, STRIP_H), d = id.data;
    for (let y = 0; y < STRIP_H; y++) {
      const t = sstep(0, 14, Math.min(y - Y(5), Y(8) - y));
      const k = 0.82 + 0.32 * t, sat = 0.84 + 0.16 * t;
      for (let x = 0; x < W; x++) {
        const o = (y * W + x) * 4, g = 0.3 * d[o] + 0.59 * d[o + 1] + 0.11 * d[o + 2];
        for (let c = 0; c < 3; c++) d[o + c] = (g + (d[o + c] - g) * sat) * k;
      }
    }
    cc.putImageData(id, 0, 0);
  }

  // the holes: the plate's cut edge painted round each one, then cut out of the colour
  {
    const holes = [[DCX, DCY, borePx], ...lugs.map((l) => [l[0], l[1], lugPx]), ...vents.map((v) => [v[0], v[1], ventPx])];
    const ringStroke = (x, y, r, col, a, w) => {
      cc.globalAlpha = a; cc.strokeStyle = col; cc.lineWidth = w;
      cc.beginPath(); cc.arc(x, y, r, 0, 6.2832); cc.stroke();
    };
    for (const [x, y, r] of holes) {
      ringStroke(x, y, r + 3, C(14, 10, 8), 0.5, 5);
      ringStroke(x, y, r + 6.5, C(112, 62, 30), 0.4, 2.5);
    }
    cc.globalAlpha = 1; cc.globalCompositeOperation = "destination-out";
    for (const [x, y, r] of holes) { cc.beginPath(); cc.arc(x, y, r, 0, 6.2832); cc.fill(); }
    cc.globalCompositeOperation = "source-over";
  }

  // normal map from the height canvas
  const hd = hc.getImageData(0, 0, W, W).data;
  const nv = document.createElement("canvas"); nv.width = nv.height = W;
  const nctx = nv.getContext("2d");
  const out = nctx.createImageData(W, W);
  const Hh = (x, y) => hd[((y < 0 ? 0 : y > W - 1 ? W - 1 : y) * W + ((x + W) % W)) * 4];
  const S = 3.2 / 255;
  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      const dx = (Hh(x + 1, y) - Hh(x - 1, y)) * S, dy = (Hh(x, y + 1) - Hh(x, y - 1)) * S;
      let nx = -dx, ny = dy, nz = 1;
      const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      const o = (y * W + x) * 4;
      out.data[o] = (nx * 0.5 + 0.5) * 255; out.data[o + 1] = (ny * 0.5 + 0.5) * 255; out.data[o + 2] = (nz * 0.5 + 0.5) * 255; out.data[o + 3] = 255;
    }
  }
  nctx.putImageData(out, 0, 0);
  return [cv, nv];
}

export default function make(step) {
  if (step === "under") return null;
  const [colorCv, normalCv] = paint();
  const map = new THREE.CanvasTexture(colorCv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const normalMap = new THREE.CanvasTexture(normalCv);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({
    map, normalMap, normalScale: new THREE.Vector2(1, 1), alphaTest: 0.5,
    roughness: 0.9, metalness: 0.08, side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(buildRim(), mat);
  mesh.name = "steel_rim";
  const g = new THREE.Group();
  g.name = "steel rim";
  g.add(mesh);
  return g;
}
