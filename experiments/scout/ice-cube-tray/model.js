import * as THREE from "three";

// Junk ice cube tray. Worked in millimetres, scaled to metres at the end.
// Front (+Z) is the yellowed side; the +X end has lifted and lost its front cup.

const HALF = 128, HALFW = 57.5, TOP = 38, CHAMFER = 9, SKIRT = 6;
const CUP_X = 230 / 7, WEB = 3, ROW_IN = 3.5, ROW_OUT = 45.5;
const BOT_X = 12.6, BOT_Z = 16.6, FOOT = 2.2;
const KNOT0 = 13, KNOT1 = 87;
// the +X front corner of the rim has snapped away with its cup: the jagged edge left behind
const BITE = [[101, 47], [HALF, 50.5]];
const SIZE = 512, TW = 48, TH = 50;

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// the warp: flat under the first four cups, then curling up to the +X end
const warp = x => x <= KNOT0 ? 0 : x <= KNOT1 ? (x - KNOT0) * 0.075 : (KNOT1 - KNOT0) * 0.075 + (x - KNOT1) * 0.17;
const slope = x => x < KNOT1 ? 0.075 * smooth(KNOT0 - 25, KNOT0 + 25, x) : lerp(0.075, 0.17, smooth(KNOT1 - 5, KNOT1 + 35, x));

const cups = [];
for (const row of [-1, 1]) for (let i = 0; i < 7; i++) {
  const x0 = -HALF + 4 + i * (CUP_X + WEB);
  cups.push({ row, i, x0, x1: x0 + CUP_X, cx: x0 + CUP_X / 2, cz: row * (ROW_IN + ROW_OUT) / 2 });
}

// which cups hold mineral crust, which one is gone; the rest share three plain tiles
const CRUST = { "-1,1": 0, "-1,4": 1, "1,0": 2, "1,3": 3 };
const BROKEN = "1,6";
cups.forEach((c, n) => {
  const key = c.row + "," + c.i;
  c.broken = key === BROKEN;
  c.tile = c.broken ? 4 : key in CRUST ? CRUST[key] : 5 + ((n * 5) % 7) % 3;
});
const tileAt = n => ({ x: (n % 2) * 256, y: 240 + Math.floor(n / 2) * 54 });

// broken cup: how far down each wall survives (0 = rim, 1 = floor), as [along, depth] per wall
const BREAK = [
  [[0, 0.62], [0.42, 0.8], [1, 0.3]],
  [[0, 0.3], [1, 0]],
  [[0, 0], [1, 0.48]],
  [[0, 0.48], [0.55, 0.2], [1, 0.62]],
];

/* ---------- texture ---------- */

function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z, s) {
  x /= s; y /= s; z /= s;
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = smooth(0, 1, x - ix), fy = smooth(0, 1, y - iy), fz = smooth(0, 1, z - iz);
  const at = (a, b, c) => hash(ix + a, iy + b, iz + c);
  return lerp(
    lerp(lerp(at(0, 0, 0), at(1, 0, 0), fx), lerp(at(0, 1, 0), at(1, 1, 0), fx), fy),
    lerp(lerp(at(0, 0, 1), at(1, 0, 1), fx), lerp(at(0, 1, 1), at(1, 1, 1), fx), fy), fz);
}
const fbm = (x, y, z, s) => noise(x, y, z, s) * 0.55 + noise(x + 31, y + 7, z + 13, s / 2.3) * 0.3 + noise(x + 5, y + 41, z + 3, s / 5.1) * 0.15;

const BLUE = [122, 149, 166], CHALK = [186, 192, 188], YELLOW = [152, 139, 93];
const BROWN = [116, 86, 56], DEEP = [83, 60, 41], LIME = [163, 143, 106];
const mix = (c, d, a) => { for (let k = 0; k < 3; k++) c[k] = lerp(c[k], d[k], a); };

// plain old plastic at a point in the tray (mm), plus the yellow side
function plastic(x, y, z, px, py) {
  const c = BLUE.slice();
  const slow = fbm(x, y, z, 34) - 0.5, grain = noise(px, py, 0, 1.6) - 0.5;
  for (let k = 0; k < 3; k++) c[k] *= 1 + slow * 0.13 + grain * 0.075;
  const side = smooth(4, 56, z + (fbm(x, 0, z, 26) - 0.5) * 34) * (0.45 + 0.55 * smooth(-90, 40, x + (noise(x, y, z, 40) - 0.5) * 90)) * (0.68 + 0.6 * fbm(x, y, z + 80, 19));
  mix(c, YELLOW, Math.min(0.88, side * 1.05));
  return c;
}

function segDist(px, pz, line) {
  let best = 1e9, along = 0, run = 0, total = 0;
  for (let i = 1; i < line.length; i++) total += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i];
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    const t = Math.min(1, Math.max(0, ((px - ax) * dx + (pz - az) * dz) / (len * len)));
    const d = Math.hypot(px - ax - dx * t, pz - az - dz * t);
    if (d < best) { best = d; along = (run + t * len) / total; }
    run += len;
  }
  return [best, along];
}
const CRACKS = [
  { line: [[73, 58.5], [77.5, 54], [83, 51], [86.5, 47], [88, 44.5]], w: 1.1 },
  { line: [[92, 4.5], [88.5, 1], [84, -1.2], [78, -2]], w: 0.7 },
];
function crack(c, x, z) {
  const wx = x + (noise(x, 0, z, 3) - 0.5) * 0.8, wz = z + (noise(x, 9, z, 3) - 0.5) * 0.8;
  for (const k of CRACKS) {
    const [d, t] = segDist(wx, wz, k.line);
    const w = k.w * (1 - t * 0.8);
    mix(c, [205, 211, 208], (1 - smooth(w, w + 1.6, d)) * 0.32 * (1 - t));
    mix(c, [58, 56, 50], (1 - smooth(w * 0.35, w * 0.35 + 0.6, d)) * (1 - t * t * 0.7));
  }
}

function deckColour(x, z, px, py) {
  const c = plastic(x, TOP, z, px, py);
  // chalky bloom, heavy in places and leaving the rest plain
  const patch = smooth(0.47, 0.72, fbm(x + 60, 0, z, 44) + (noise(x, 3, z, 5) - 0.5) * 0.22);
  mix(c, CHALK, patch * (0.5 + 0.4 * noise(x, 8, z, 2.4)));
  // rounded lip round each cup, and along the outer edge
  for (const cup of cups) {
    const dx = Math.max(cup.x0 - x, x - cup.x1), dz = Math.max(ROW_IN - cup.row * z, cup.row * z - ROW_OUT);
    const d = Math.hypot(Math.max(dx, 0), Math.max(dz, 0));
    if (d < 3.2 && Math.max(dx, dz) > -1.5) {
      mix(c, [222, 230, 232], (1 - smooth(0.2, 1.5, d)) * 0.5);
      mix(c, [78, 96, 106], smooth(0.9, 1.7, d) * (1 - smooth(1.7, 3, d)) * 0.24);
    }
  }
  if (Math.abs(x) <= HALF + 0.1) {
    const edge = Math.min(HALFW - Math.abs(z), HALF - Math.abs(x), (HALFW - Math.abs(z) + HALF - Math.abs(x) - CHAMFER) * 0.707);
    mix(c, [214, 222, 222], (1 - smooth(0.6, 2.4, edge)) * 0.42);
    mix(c, [80, 98, 108], smooth(2.2, 3.2, edge) * (1 - smooth(3.2, 5, edge)) * 0.26);
  } else {
    // three moulded grip ridges on each tab
    const u = Math.abs(x) - HALF;
    for (const r of [3.5, 6.5, 9.5]) if (Math.abs(z) < 16) {
      const fade = 1 - smooth(12, 16, Math.abs(z));
      mix(c, [220, 228, 228], (1 - smooth(0.3, 1, Math.abs(u - r))) * 0.55 * fade);
      mix(c, [70, 88, 98], (1 - smooth(0.3, 1, Math.abs(u - r - 1.3))) * 0.42 * fade);
    }
  }
  mix(c, [204, 209, 204], (1 - smooth(0.6, 2.8, biteDist(x, z) + (noise(x, 5, z, 2.5) - 0.5) * 1.6)) * 0.8);
  crack(c, x, z);
  return c;
}
const biteDist = (x, z) => z > 0 && x > KNOT1 - 2 ? segDist(x, z, [[KNOT1, HALFW], ...BITE])[0] : 99;

// wall k of a cup: t along it (0..1), d down it (0..1)
const corner = (cup, k, deep) => {
  const sx = [-1, 1, 1, -1][k % 4], sz = [-1, -1, 1, 1][k % 4];
  // a warped tray sits on four feet: the outer corners of the first and fourth cups.
  // the other floors clear the ground a little, so their thin skin never fights with it
  const foot = (cup.i === 0 && sx < 0) || (cup.i === 3 && sx > 0) ? 0 : FOOT;
  return [cup.cx + sx * lerp(CUP_X / 2, BOT_X, deep), lerp(TOP, foot, deep), cup.cz + sz * lerp((ROW_OUT - ROW_IN) / 2, BOT_Z, deep)];
};

function breakDepth(k, t) {
  const line = BREAK[k];
  for (let i = 1; i < line.length; i++) if (t <= line[i][0]) return lerp(line[i - 1][1], line[i][1], (t - line[i - 1][0]) / (line[i][0] - line[i - 1][0]));
  return line[line.length - 1][1];
}

function wallColour(cup, seed, k, t, d, px, py) {
  const a = corner(cup, k, d), b = corner(cup, k + 1, d);
  const x = lerp(a[0], b[0], t), y = a[1], z = lerp(a[2], b[2], t);
  const c = plastic(x, y, z, px, py);
  mix(c, CHALK, (1 - smooth(0.05, 0.42, d + (noise(x, y, z, 7) - 0.5) * 0.3)) * smooth(0.45, 0.72, fbm(x + 60, y, z, 40)) * 0.5);
  // soft shade into the bottom and corners
  const shade = smooth(0.15, 1, d) * 0.2 + (1 - smooth(0, 0.14, Math.min(t, 1 - t))) * 0.13;
  mix(c, [52, 66, 76], shade);
  mix(c, [224, 231, 232], (1 - smooth(0.015, 0.08, d)) * 0.34);
  if (seed !== null) {
    // hard water left standing: a ragged tide band with a pale lime lip
    const tide = 0.33 + seed * 0.03 - (k === 0 ? 0.15 : 0) + (noise(x, seed * 20, z, 17) - 0.5) * 0.34 + (noise(x, y, z, 4.5) - 0.5) * 0.22;
    // the front outer wall of a front cup is seen from outside, so it stays nearly clean
    const weight = cup.row === 1 && k === 2 ? 0.25 : 1;
    const inside = smooth(tide - 0.04, tide + 0.1, d);
    mix(c, BROWN, inside * (0.76 + 0.24 * fbm(x, y, z, 9)) * weight);
    mix(c, DEEP, smooth(0.45, 0.75, fbm(x + 11, y, z, 8)) * smooth(tide + 0.1, 1, d) * 0.8 * weight);
    mix(c, LIME, (1 - smooth(0.015, 0.11, Math.abs(d - tide))) * (0.3 + 0.5 * noise(x, y, z, 3.2)) * weight);
  }
  if (cup.broken) {
    const edge = breakDepth(k, t) - d;
    mix(c, [184, 194, 196], (1 - smooth(0.01, 0.06, edge + (noise(x, y, z, 2.5) - 0.5) * 0.06)) * 0.5);
  }
  return c;
}

function floorColour(cup, seed, u, v, px, py) {
  const x = cup.cx + (u - 0.5) * 2 * BOT_X, z = cup.cz + (v - 0.5) * 2 * BOT_Z;
  const c = plastic(x, 0, z, px, py);
  const edge = Math.min(u, 1 - u, v, 1 - v);
  mix(c, [52, 66, 76], 0.2 + (1 - smooth(0, 0.2, edge)) * 0.14);
  if (seed !== null) {
    mix(c, BROWN, 0.68 + 0.3 * fbm(x, seed, z, 9));
    mix(c, DEEP, smooth(0.42, 0.72, fbm(x + 11, seed, z, 9) + (1 - smooth(0, 0.3, edge)) * 0.12) * 0.85);
    mix(c, LIME, smooth(0.54, 0.74, fbm(x + 47, seed * 9, z + 20, 11)) * 0.62);
  }
  return c;
}

// the rim's outline, walked once round
const OUTLINE = [
  [-HALF, HALFW - CHAMFER], [-HALF + CHAMFER, HALFW], [KNOT0, HALFW], [KNOT1, HALFW], ...BITE,
  [HALF, -HALFW + CHAMFER], [HALF - CHAMFER, -HALFW], [KNOT1, -HALFW], [KNOT0, -HALFW], [-HALF + CHAMFER, -HALFW], [-HALF, -HALFW + CHAMFER],
];
const RUN = [0];
for (let i = 1; i <= OUTLINE.length; i++) {
  const a = OUTLINE[i - 1], b = OUTLINE[i % OUTLINE.length];
  RUN.push(RUN[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
}
const PERIMETER = RUN[OUTLINE.length];

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const g = canvas.getContext("2d");
  const img = g.createImageData(SIZE, SIZE);
  const put = (px, py, c) => {
    const o = (py * SIZE + px) * 4;
    img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
  };
  for (let o = 0; o < img.data.length; o += 4) { img.data.set(BLUE, o); img.data[o + 3] = 255; }

  // deck, seen from above
  for (let py = 0; py < 214; py++) for (let px = 0; px < SIZE; px++) {
    const x = (px + 0.5) / SIZE * 280 - 140, z = (py + 0.5) / (SIZE / 280) - HALFW;
    put(px, py, deckColour(x, z, px, py));
  }
  // skirt under the rim
  for (let py = 216; py < 236; py++) for (let px = 0; px < SIZE; px++) {
    const s = (px + 0.5) / SIZE * PERIMETER;
    let i = 0;
    while (i < OUTLINE.length - 1 && RUN[i + 1] < s) i++;
    const a = OUTLINE[i], b = OUTLINE[(i + 1) % OUTLINE.length], t = (s - RUN[i]) / (RUN[i + 1] - RUN[i]);
    const x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t), d = Math.min(1, Math.max(0, (py - 218) / 15));
    const c = plastic(x, TOP - d * SKIRT, z, px, py);
    mix(c, [224, 231, 230], (1 - smooth(0.05, 0.35, d)) * 0.4);
    mix(c, [68, 82, 90], smooth(0.45, 1, d) * 0.22);
    crack(c, x, z - d * SKIRT * 0.4 * Math.sign(z));
    put(px, py, c);
  }
  // cups: four walls and a floor in a row of tiles
  for (let n = 0; n < 8; n++) {
    const cup = cups.find(c => c.tile === n);
    if (!cup) continue;
    const at = tileAt(n), seed = n < 4 ? n : null;
    for (let py = 0; py < TH + 2; py++) for (let px = 0; px < TW * 5; px++) {
      const k = Math.floor(px / TW);
      const u = Math.min(1, Math.max(0, (px % TW - 1) / (TW - 2)));
      const v = Math.min(1, Math.max(0, (py - 1) / (TH - 2)));
      let c;
      if (k < 4) {
        // undo the taper so marks keep their shape on the wall
        const narrow = k % 2 ? BOT_Z / ((ROW_OUT - ROW_IN) / 2) : BOT_X / (CUP_X / 2);
        const half = lerp(1, narrow, v) / 2;
        const t = Math.min(1, Math.max(0, (u - 0.5 + half) / (2 * half)));
        c = wallColour(cup, seed, k, t, v, at.x + px, at.y + py);
      } else c = floorColour(cup, seed, u, v, at.x + px, at.y + py);
      put(at.x + px, at.y + py, c);
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------- mesh ---------- */

export default function make() {
  const pos = [], nor = [], uv = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const bent = p => [p[0], p[1] + warp(p[0]), p[2]];

  // v: {p:[x,y,z] before the warp, t:[px,py] on the canvas}; `out` says which way the face should look
  function tri(a, b, c, out, smoothDeck) {
    let pa = bent(a.p), pb = bent(b.p), pc = bent(c.p);
    const u = sub(pb, pa), v = sub(pc, pa);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...n);
    let order = [a, b, c];
    if (out && n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) { order = [a, c, b]; n[0] *= -1; n[1] *= -1; n[2] *= -1; }
    for (const q of order) {
      const p = bent(q.p);
      pos.push(p[0] / 1000, p[1] / 1000, p[2] / 1000);
      if (smoothDeck) {
        const s = slope(q.p[0]), l = Math.hypot(s, 1);
        nor.push(-s / l, 1 / l, 0);
      } else nor.push(n[0] / len, n[1] / len, n[2] / len);
      uv.push(q.t[0] / SIZE, 1 - q.t[1] / SIZE);
    }
  }

  // --- the flat rim ---
  const D = (x, z) => ({ p: [x, TOP, z], t: [(x + 140) / 280 * SIZE, (z + HALFW) * SIZE / 280] });
  const UP = [0, 1, 0];
  const deck = (a, b, c) => tri(a, b, c, UP, true);
  // stitch two runs of points into a strip, taking the shorter diagonal each step
  function strip(A, B) {
    let i = 0, j = 0;
    const d = (a, b) => Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]);
    while (i < A.length - 1 || j < B.length - 1) {
      if (j >= B.length - 1 || (i < A.length - 1 && d(A[i + 1], B[j]) < d(A[i], B[j + 1]))) deck(A[i], A[i + 1], B[j]), i++;
      else deck(A[i], B[j + 1], B[j]), j++;
    }
  }
  const xs = cups.filter(c => c.row === 1).flatMap(c => [c.x0, c.x1]);
  for (const s of [1, -1]) {
    const tail = s === 1 ? BITE : [[HALF - CHAMFER, HALFW], [HALF, HALFW - CHAMFER]];
    const outer = [[-HALF, HALFW - CHAMFER], [-HALF + CHAMFER, HALFW], [KNOT0, HALFW], [KNOT1, HALFW], ...tail];
    strip(outer.map(([x, z]) => D(x, s * z)), xs.map(x => D(x, s * ROW_OUT)));
  }
  strip(xs.map(x => D(x, ROW_IN)), xs.map(x => D(x, -ROW_IN)));
  for (const c of cups.filter(c => c.i < 6)) {
    const a = D(c.x1, c.row * ROW_IN), b = D(c.x1 + WEB, c.row * ROW_IN), d = D(c.x1, c.row * ROW_OUT), e = D(c.x1 + WEB, c.row * ROW_OUT);
    deck(a, b, e); deck(a, e, d);
  }
  for (const s of [-1, 1]) {
    const end = [D(s * HALF, s === 1 ? BITE[1][1] : HALFW - CHAMFER), D(s * HALF, -HALFW + CHAMFER)];
    const inner = [ROW_OUT, ROW_IN, -ROW_IN, -ROW_OUT].map(z => D(s * (HALF - 4), z));
    strip(end, inner);
    // tab
    const a = D(s * HALF, -27), b = D(s * HALF, 27), c = D(s * 140, 20), d = D(s * 140, -20);
    deck(a, b, c); deck(a, c, d);
  }

  // --- the short skirt under the rim ---
  const ring = OUTLINE.map((p, i) => i);
  for (const i of ring) {
    // one quad across each end, chamfers and long runs round the rest
    const a = OUTLINE[i], b = OUTLINE[(i + 1) % OUTLINE.length];
    const S = (p, run, low) => ({ p: [p[0], TOP - (low ? SKIRT : 0), p[1]], t: [run / PERIMETER * SIZE, low ? 233 : 219] });
    const out = [b[1] - a[1], 0, -(b[0] - a[0])];
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (out[0] * mid[0] + out[2] * mid[1] < 0) { out[0] *= -1; out[2] *= -1; }
    const A = S(a, RUN[i]), B = S(b, RUN[i + 1]), Al = S(a, RUN[i], true), Bl = S(b, RUN[i + 1], true);
    tri(A, Al, Bl, out); tri(A, Bl, B, out);
  }

  // --- the cups: one thin skin each, seen from both sides ---
  for (const cup of cups) {
    const at = tileAt(cup.tile);
    const W = (k, t, d) => {
      const a = corner(cup, k, d), b = corner(cup, k + 1, d);
      const narrow = k % 2 ? BOT_Z / ((ROW_OUT - ROW_IN) / 2) : BOT_X / (CUP_X / 2);
      const u = 0.5 + (t - 0.5) * lerp(1, narrow, d);
      return { p: [lerp(a[0], b[0], t), a[1], lerp(a[2], b[2], t)], t: [at.x + k * TW + 1 + u * (TW - 2), at.y + 1 + d * (TH - 2)] };
    };
    for (let k = 0; k < 4; k++) {
      // winding faces into the cup: top, down, across, up
      if (!cup.broken) {
        tri(W(k, 0, 0), W(k, 0, 1), W(k, 1, 1));
        tri(W(k, 0, 0), W(k, 1, 1), W(k, 1, 0));
      } else {
        const edge = BREAK[k].map(([t, d]) => W(k, t, d));
        const L = W(k, 0, 0), R = W(k, 1, 0);
        const d0 = BREAK[k][0][1], d1 = BREAK[k][BREAK[k].length - 1][1];
        if (BREAK[k].length === 3) {
          tri(L, edge[0], edge[1]); tri(L, edge[1], R); tri(R, edge[1], edge[2]);
        } else if (d0 === 0) tri(L, edge[1], R);
        else if (d1 === 0) tri(L, edge[0], R);
      }
    }
    if (!cup.broken) {
      const F = k => {
        const p = corner(cup, k, 1), u = [0, 1, 1, 0][k], v = [0, 0, 1, 1][k];
        return { p, t: [at.x + 4 * TW + 1 + u * (TW - 2), at.y + 1 + v * (TH - 2)] };
      };
      tri(F(0), F(3), F(2)); tri(F(0), F(2), F(1));
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.72, metalness: 0, side: THREE.DoubleSide });
  const tray = new THREE.Mesh(geo, mat);
  tray.name = "ice cube tray";
  const group = new THREE.Group();
  group.name = "ice cube tray";
  group.add(tray);
  return group;
}
