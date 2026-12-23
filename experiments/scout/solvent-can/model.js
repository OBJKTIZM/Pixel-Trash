// A one-gallon rectangular steel can of paint thinner, left as junk. Units in the numbers below are millimetres.
import * as THREE from "three";

const MM = 0.001, TEX = 512, S = 1.15;             // S: texture px per mm on the walls
const HW = 80.7, HD = 48.2, R = 9, O = 1.8;        // wall half width and depth, corner radius, seam stand-out
const TOP_Y = 237.5, NECK = { x: -52, z: 0, r: 16.5 }, CAP = { r: 20, y0: 249, y1: 265 };
const HANDLE = [[-27, TOP_Y], [-18, 244.5], [43, 244.5], [52, TOP_Y]], HANDLE_W = 7.5;

// The rounded rectangle, seen from above, with each point's flat-face normal. p1→p2 is the front.
const P = [
  [-HW, HD - R, -1, 0], [-HW + R, HD, 0, 1], [HW - R, HD, 0, 1], [HW, HD - R, 1, 0],
  [HW, -HD + R, 1, 0], [HW - R, -HD, 0, -1], [-HW + R, -HD, 0, -1], [-HW, -HD + R, -1, 0],
];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Wall strips in the atlas: the profile points each covers, and where it sits.
const STRIPS = {
  front: { pts: [0, 1, 2, 3], px: 2, py: 2 },
  back: { pts: [4, 5, 6, 7], px: 202, py: 2 },
  right: { pts: [3, 4], px: 402, py: 2 },
  left: { pts: [7, 0], px: 2, py: 284, turned: true },
};
for (const s of Object.values(STRIPS)) {
  s.u = { [s.pts[0]]: 0 };
  let u = 0;
  for (let i = 1; i < s.pts.length; i++) { u += dist(P[s.pts[i - 1]], P[s.pts[i]]); s.u[s.pts[i]] = u; }
  s.len = u;
}
const stripPx = (s, u, y) => s.turned ? [s.px + y * S, s.py + u * S] : [s.px + u * S, s.py + (240 - y) * S];
const flatU = (x) => R * Math.SQRT2 + (x + HW - R);            // front strip u for an x on the front face
const backU = (x) => R * Math.SQRT2 + (HW - R - x);

const TOPR = { px: 2, py: 381, s: 1.15 };
const topPx = (x, z) => [TOPR.px + (x + 82.5) * TOPR.s, TOPR.py + (z + 50) * TOPR.s];
const BOT = { px: 420, py: 452, s: 0.5 };
const botPx = (x, z) => [BOT.px + (x + 82.5) * BOT.s, BOT.py + (50 - z) * BOT.s];
const CAPT = { px: 200, py: 381, s: 2 };
const capTopPx = (x, z) => [CAPT.px + (x + 20) * CAPT.s, CAPT.py + (z + 20) * CAPT.s];
const CAPS = { px: 290, py: 381, w: 200, h: 24 }, NECKS = { px: 290, py: 412, w: 160, h: 16 }, HAND = { px: 290, py: 436, w: 120, h: 24 };

// ---------- paint ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const hash = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t), a = f(x - xi), b = f(y - yi), c = f(z - zi);
  const at = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return lerp(lerp(lerp(at(0, 0, 0), at(1, 0, 0), a), lerp(at(0, 1, 0), at(1, 1, 0), a), b),
    lerp(lerp(at(0, 0, 1), at(1, 0, 1), a), lerp(at(0, 1, 1), at(1, 1, 1), a), b), c);
}
// noise over the surface point p, `size` mm across
const n1 = (p, size, seed = 0) => noise(p[0] / size + seed * 17.3, p[1] / size + seed * 5.1, p[2] / size + seed * 9.7);
const fbm = (p, size, seed = 0) => n1(p, size, seed) * 0.55 + n1(p, size / 2.3, seed + 1) * 0.3 + n1(p, size / 5.5, seed + 2) * 0.15;

const RED = [136, 68, 52], CREAM = [193, 180, 148], STEEL = [132, 133, 126];
const RUST = [86, 55, 36], RUST_DARK = [57, 39, 28], RUST_PALE = [121, 87, 57];

function grain(c, p, px, py, amount = 1) {
  const slow = (fbm(p, 62, 40) - 0.5) * 0.17, fine = (hash(px, py, 7) - 0.5) * 0.055 + (n1(p, 2.6, 50) - 0.5) * 0.05;
  const k = 1 + (slow + fine) * amount;
  return [c[0] * k, c[1] * k, c[2] * k];
}
// lay rust over a colour; `a` is how much, 0..1, already soft and broken
function rust(c, p, a) {
  if (a <= 0.004) return c;
  let r = mix(RUST, RUST_DARK, smooth(0.45, 0.72, fbm(p, 9, 21)));
  r = mix(r, RUST_PALE, smooth(0.55, 0.75, fbm(p, 5, 33)) * 0.8);
  const k = 1 + (n1(p, 1.8, 60) - 0.5) * 0.3;
  r = [r[0] * k, r[1] * k, r[2] * k];
  const thin = mix(c, [118, 80, 52], smooth(0, 0.5, a) * 0.75);   // a browned halo before the solid rust
  return mix(thin, r, smooth(0.3, 0.85, a));
}
// soft patch of extra rust around a spot
const spot = (dx, dy, rx, ry) => clamp(1 - Math.hypot(dx / rx, dy / ry));

// The dried run down the front: centre and half width by height (x in mm from the middle of the face).
const RUN = [[240, -52, 13], [228, -53, 11], [212, -58, 6.5], [190, -54, 9], [166, -51, 11.5], [150, -52, 6], [122, -48, 4], [98, -47, 6.5], [84, -48, 3], [70, -49, 7], [61, -49, 4], [55, -49, 0]];
const FINGER = [[214, -55, 3], [196, -44, 4.5], [176, -39, 3.5], [158, -38, 4.5], [151, -38, 0]];
function along(path, y) {
  if (y > path[0][0] || y < path[path.length - 1][0]) return null;
  let i = 1;
  while (path[i][0] > y) i++;
  const [y0, x0, w0] = path[i - 1], [y1, x1, w1] = path[i], t = (y0 - y) / (y0 - y1);
  return [lerp(x0, x1, t), lerp(w0, w1, t)];
}
// how far inside the run a point is, in mm (negative: outside)
function runDepth(x, y, p) {
  let d = -99;
  for (const path of [RUN, FINGER]) {
    const a = along(path, y);
    if (a) d = Math.max(d, a[1] - Math.abs(x - a[0] + (n1(p, 17, 71) - 0.5) * 9));
  }
  return d + (fbm(p, 11, 70) - 0.5) * 10 + (n1(p, 2.8, 72) - 0.5) * 3;
}

function wallColour(name, u, y, p, c, px, py) {
  const s = STRIPS[name];
  c = grain(c, p, px, py);
  c = mix(c, [168, 132, 112], smooth(0.5, 0.8, fbm(p, 85, 4)) * 0.13);          // faded, chalky patches
  // the seams, painted with a soft light and dark edge
  const lift = (lo, hi) => smooth(lo - 1, lo, y) * (1 - smooth(hi, hi + 1, y));
  c = mix(c, [205, 170, 150], lift(238.6, 240) * 0.35 + lift(5.8, 7.2) * 0.3);
  c = mix(c, [42, 24, 18], smooth(225, 232, y) * (1 - smooth(232.5, 234, y)) * 0.4 + lift(8.4, 10) * 0.4);
  if (name === "left") {                                                        // the folded side seam
    const d = u - s.len * 0.42;
    c = mix(c, [202, 160, 138], clamp(1 - Math.abs(d + 1.6) / 1.8) * 0.4);
    c = mix(c, [45, 25, 18], clamp(1 - Math.abs(d - 1.2) / 2) * 0.5);
  }

  if (name === "front") {
    const x = u - R * Math.SQRT2 - (HW - R);
    const d = runDepth(x, y, p);
    if (d > -10) {
      // the halo: print softened and stained, then thinning to bare grey steel, a little of the print left as a ghost
      const stain = smooth(-10, -1, d) * smooth(0.2, 0.75, fbm(p, 18, 75));
      c = mix(c, [130, 104, 76], stain * 0.55);
      let bare = grain([126, 125, 118], p, px, py, 1.4);
      bare = mix(bare, [110, 95, 74], smooth(0.45, 0.75, fbm(p, 15, 77)) * 0.65);
      bare = mix(bare, c, 0.04 + 0.22 * smooth(0.54, 0.76, fbm([p[0] * 3, p[1] * 0.6, p[2]], 16, 78)));
      // a broken, crusted fringe of softened ink just outside the bare steel
      c = mix(c, [88, 66, 47], smooth(-4, -0.5, d) * (1 - smooth(0, 1.5, d)) * smooth(0.42, 0.68, fbm(p, 7, 79)) * 0.75);
      c = mix(c, bare, smooth(-0.7, 1, d));
      // where it dried last, a browner tide at the foot of the run
      c = mix(c, [101, 76, 50], smooth(-1, 2, d) * (1 - smooth(62, 82, y)) * 0.55);
    }
  }

  // the dent holds the light a little differently even face on
  if (name === "front") {
    const x = u - R * Math.SQRT2 - (HW - R);
    c = mix(c, [40, 24, 18], spot(x - 8, y - 122, 56, 48) * 0.24);
    c = mix(c, [236, 212, 188], spot(x - 34, y - 76, 40, 40) * 0.2);
  }

  // rust: up from the bottom seam
  const flat = [p[0], 0, p[2]];
  const climb = 4 + 15 * smooth(0.42, 0.72, fbm(flat, 52, 11))
    + 40 * spot(p[0] - 68, p[2] - 48, 36, 30) + 52 * spot(p[0] + 80, p[2] - 20, 24, 36) + 34 * spot(p[0] + 34, p[2] + 48, 46, 24);
  const ragged = (fbm(p, 17, 12) - 0.5) * 38 + (n1(p, 4.5, 13) - 0.5) * 11;
  const over = y - climb - ragged;
  let a = 1 - smooth(-9, 9, over);
  // loose dabs above the solid edge
  a = Math.max(a, (1 - smooth(4, 24, over)) * smooth(0.56, 0.76, fbm(p, 6, 18)) * 0.8);
  a = Math.max(a, (1 - smooth(8, 11, y)) * smooth(0.25, 0.5, fbm(p, 11, 14)));
  // and in the top seam, bleeding a little way down
  const inSeam = smooth(230, 234, y) * smooth(0.4, 0.62, fbm(p, 17, 15));
  const drip = smooth(0.52, 0.72, fbm([p[0] * 2.6, 0, p[2] * 2.6], 19, 16));
  const bleed = smooth(232 - 10 - 38 * drip, 232, y) * drip * smooth(0.25, 0.65, fbm([p[0] * 2, p[1] * 0.5, p[2] * 2], 8, 17));
  a = Math.max(a, inSeam * 0.95, bleed * 0.85);
  return rust(c, p, a);
}

function topColour(x, z, c, px, py) {
  const p = [x, TOP_Y, z];
  c = grain(STEEL, p, px, py, 1.2);
  const edge = Math.min(82.5 - Math.abs(x), 50 - Math.abs(z));       // mm in from the outer edge
  c = mix(c, [190, 190, 180], (1 - smooth(0.6, 2, edge)) * 0.6);
  c = mix(c, [58, 56, 50], smooth(2.2, 3.8, edge) * (1 - smooth(4.5, 8, edge)) * 0.5);
  // handle clips and the handle's soft shadow
  c = mix(c, [60, 58, 52], spot(x - 12, z - 2.5, 46, 12) * 0.6);
  for (const hx of [-27, 52]) {
    const d = Math.max(Math.abs(x - hx) - 5.5, Math.abs(z) - 9.5);
    c = mix(c, [63, 62, 56], (1 - smooth(0, 2.2, d)) * 0.75);
    c = mix(c, [152, 153, 145], 1 - smooth(-2.2, -0.6, d));
    for (const hz of [-6, 6]) c = mix(c, [66, 64, 58], 1 - smooth(1, 2.4, Math.hypot(x - hx, z - hz)));
  }
  const dn = Math.hypot(x - NECK.x, z - NECK.z);
  // the solvent's dried track from the neck to the front edge
  const t = clamp((z - 8) / 42);
  const track = 9 + 6 * t - Math.abs(x - (NECK.x + Math.sin(t * 2.2) * -1.5)) + (fbm(p, 10, 80) - 0.5) * 11;
  if (z > 4) {
    c = mix(c, [130, 104, 74], smooth(-5, 0, track) * 0.55);
    c = mix(c, [151, 150, 139], smooth(0, 3, track) * 0.75);
  }
  // rust round the neck and in the seam
  const ring = smooth(-5, 6, NECK.r + 3 + 17 * smooth(0.38, 0.72, fbm(p, 15, 22)) - dn + (n1(p, 4, 23) - 0.5) * 8);
  const seam = smooth(-3.5, 3.5, 1 + 9 * smooth(0.48, 0.74, fbm(p, 27, 24)) - edge + (fbm(p, 7, 25) - 0.5) * 9);
  c = rust(c, p, Math.max(ring * (z > 8 && track > 0 ? 0.45 : 0.95), seam * 0.92));
  return mix(c, [34, 27, 20], (1 - smooth(NECK.r, NECK.r + 4, dn)) * 0.55);
}

// Print is drawn flat, at 3 px per mm, then sampled into the wall strips.
function print(name) {
  const s = STRIPS[name], k = 3, cv = document.createElement("canvas");
  cv.width = Math.ceil(s.len * k); cv.height = 240 * k;
  const g = cv.getContext("2d");
  const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
  g.fillStyle = rgb(RED); g.fillRect(0, 0, cv.width, cv.height);
  const U = name === "back" ? backU : flatU;
  const X = (x) => (name === "back" ? U(-x) : U(x)) * k;          // x to the reader's right, from the face's middle
  const Y = (y) => (240 - y) * k;
  const box = (x, y, w, h, c) => { g.fillStyle = rgb(c); g.fillRect(X(x - w / 2), Y(y + h / 2), w * k, h * k); };
  const text = (t, x, y, cap, wide, c, weight = 900) => {
    g.save();
    g.font = `${weight} ${cap * k / 0.72}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
    g.fillStyle = rgb(c); g.textAlign = "center"; g.textBaseline = "alphabetic";
    const fit = Math.min(1.25, wide * k / g.measureText(t).width);
    g.translate(X(x), Y(y - cap / 2)); g.scale(fit, 1); g.fillText(t, 0, 0); g.restore();
  };
  const INK = [46, 40, 34], DEEP = [126, 57, 43];
  if (name === "front") {
    box(0, 118, 132, 150, CREAM);
    text("DUNMORE", 0, 179, 14, 104, DEEP);
    box(0, 167.5, 116, 2.2, DEEP);
    text("PAINT", 2, 148, 28, 112, INK);
    text("THINNER", 2, 115, 27, 120, INK);
    box(0, 92, 132, 14, DEEP);
    text("MINERAL SPIRITS", 0, 92, 8.5, 112, CREAM, 700);
    g.save(); g.translate(X(-42), Y(65)); g.rotate(Math.PI / 4);
    g.fillStyle = rgb(INK); g.fillRect(-13 * k, -13 * k, 26 * k, 26 * k); g.restore();
    g.fillStyle = rgb(CREAM); g.beginPath();                     // a flame
    g.moveTo(X(-42), Y(78));
    g.bezierCurveTo(X(-40), Y(70), X(-32), Y(68), X(-34), Y(60));
    g.bezierCurveTo(X(-37), Y(52), X(-49), Y(53), X(-50), Y(61));
    g.bezierCurveTo(X(-51), Y(66), X(-48), Y(69), X(-46), Y(72));
    g.bezierCurveTo(X(-45), Y(66), X(-40), Y(68), X(-42), Y(78)); g.fill();
    text("DANGER", 18, 73, 11, 72, INK);
    text("FLAMMABLE", 18, 60, 7, 72, INK, 700);
    text("1 US GAL · 3.78 L", 18, 50, 5.5, 72, INK, 700);
  } else if (name === "back") {
    const PALE = [184, 160, 130];
    text("DUNMORE", 0, 183, 11, 82, PALE);
    text("PAINT THINNER", 0, 168, 7, 96, PALE, 700);
    box(0, 158, 112, 1.6, PALE);
    text("CAUTION · USE IN OPEN AIR", -4, 147, 6, 100, PALE, 700);
    g.globalAlpha = 0.75;
    [112, 104, 110, 62, 0, 108, 112, 90, 44].forEach((w, i) => {          // small print, too small to read
      let x = -56;
      for (let j = 0; x < -56 + w; j++) { const l = Math.min(3 + hash(i, j, 1) * 9, -56 + w - x); box(x + l / 2, 134 - i * 7.5, l, 2.6, PALE); x += l + 2.4; }
    });
    g.globalAlpha = 1;
  }
  const data = g.getImageData(0, 0, cv.width, cv.height).data;
  return (u, y) => {
    const sum = [0, 0, 0];
    for (const [du, dy] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) {
      const i = (clamp(Math.floor((240 - y + dy) * k), 0, cv.height - 1) * cv.width + clamp(Math.floor((u + du) * k), 0, cv.width - 1)) * 4;
      sum[0] += data[i] / 4; sum[1] += data[i + 1] / 4; sum[2] += data[i + 2] / 4;
    }
    return sum;
  };
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d"), img = g.createImageData(TEX, TEX);
  const set = (x, y, c) => { const i = (y * TEX + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
  const regions = [];
  const region = (px, py, w, h, f) => regions.push({ px, py, w, h, f });

  for (const [name, s] of Object.entries(STRIPS)) {
    const art = print(name);
    // the wall point under a distance u along the strip
    const at = (u, y) => {
      let i = 1;
      while (i < s.pts.length - 1 && s.u[s.pts[i]] < u) i++;
      const a = s.pts[i - 1], b = s.pts[i], t = (u - s.u[a]) / (s.u[b] - s.u[a]);
      return [lerp(P[a][0], P[b][0], t), y, lerp(P[a][1], P[b][1], t)];
    };
    const f = (dx, dy, px, py) => {
      const u = (s.turned ? dy : dx) / S, y = s.turned ? dx / S : 240 - dy / S;
      return wallColour(name, u, y, at(u, y), art(u, y), px, py);
    };
    s.turned ? region(s.px, s.py, 240 * S, s.len * S, f) : region(s.px, s.py, s.len * S, 240 * S, f);
  }
  region(TOPR.px, TOPR.py, 165 * TOPR.s, 100 * TOPR.s, (dx, dy, px, py) => topColour(dx / TOPR.s - 82.5, dy / TOPR.s - 50, null, px, py));
  region(BOT.px, BOT.py, 165 * BOT.s, 100 * BOT.s, (dx, dy, px, py) => {
    const x = dx / BOT.s - 82.5, z = 50 - dy / BOT.s, p = [x, 0, z];
    const edge = Math.min(82.5 - Math.abs(x), 50 - Math.abs(z));
    return rust(grain([112, 110, 102], p, px, py, 1.3), p, smooth(-6, 6, 9 + 24 * smooth(0.4, 0.7, fbm(p, 30, 30)) - edge + (fbm(p, 9, 31) - 0.5) * 18));
  });
  region(CAPT.px, CAPT.py, 40 * CAPT.s, 40 * CAPT.s, (dx, dy, px, py) => {
    const x = dx / CAPT.s - 20, z = dy / CAPT.s - 20, r = Math.hypot(x, z), p = [x + NECK.x, CAP.y1, z];
    let c = grain([66, 63, 57], p, px, py, 1.1);
    c = mix(c, [138, 132, 118], clamp(1 - Math.abs(r - 17.5) / 2) * 0.5);
    c = mix(c, [28, 26, 23], clamp(1 - Math.abs(r - 13.5) / 2.2) * 0.7);
    return mix(c, [110, 100, 82], smooth(0.5, 0.8, fbm(p, 14, 90)) * 0.35);        // settled dust
  });
  region(CAPS.px, CAPS.py, CAPS.w, CAPS.h, (dx, dy, px, py) => {
    const th = (dx / CAPS.w) * Math.PI * 2, h = 1 - dy / CAPS.h, p = [Math.cos(th) * 20 + NECK.x, CAP.y0 + h * 16, Math.sin(th) * 20];
    let c = grain([62, 59, 54], p, px, py, 1.1);
    const rib = ((dx / CAPS.w) * 30) % 1;
    if (h > 0.14 && h < 0.82) c = mix(c, rib < 0.5 ? [112, 107, 96] : [30, 28, 25], 0.5);
    c = mix(c, [142, 135, 120], smooth(0.84, 0.95, h) * 0.55);
    return mix(c, [101, 78, 56], smooth(0.45, 0.75, fbm(p, 12, 91)) * (1 - h) * 0.8);
  });
  region(NECKS.px, NECKS.py, NECKS.w, NECKS.h, (dx, dy, px, py) => {
    const th = (dx / NECKS.w) * Math.PI * 2, h = 1 - dy / NECKS.h, p = [Math.cos(th) * 16.5 + NECK.x, TOP_Y + h * 11.5, Math.sin(th) * 16.5];
    let c = grain(STEEL, p, px, py);
    c = mix(c, [180, 178, 166], clamp(1 - Math.abs(h - 0.45) / 0.12) * 0.55);    // thread
    c = mix(c, [48, 44, 36], clamp(1 - Math.abs(h - 0.25) / 0.14) * 0.6);
    c = rust(c, p, smooth(-0.3, 0.3, 0.25 + 0.55 * smooth(0.35, 0.65, fbm(p, 10, 92)) - h));
    return mix(c, [30, 24, 18], smooth(0.68, 1, h) * 0.6);
  });
  region(HAND.px, HAND.py, HAND.w, HAND.h, (dx, dy, px, py) => {
    const t = dx / HAND.w, p = [-27 + t * 79, 244, dy];
    let c = grain([118, 118, 111], p, px, py, 1.2);
    if (dy < 16) c = mix(c, [175, 174, 162], clamp(1 - Math.abs(Math.abs(dy - 8) - 6) / 2) * 0.5);
    else c = mix(c, [44, 42, 37], 0.35);
    const ends = 1 - smooth(0.04, 0.24, Math.min(t, 1 - t) + (fbm(p, 9, 93) - 0.5) * 0.25);
    return rust(c, p, ends * 0.9);
  });

  // margins first, so that filtering never picks up an empty pixel; then each region itself
  g.fillStyle = "rgb(120,80,62)"; g.fillRect(0, 0, TEX, TEX);
  img.data.set(g.getImageData(0, 0, TEX, TEX).data);
  for (const pad of [3, 0]) for (const r of regions) {
    const w = Math.ceil(r.w), h = Math.ceil(r.h);
    for (let y = -pad; y < h + pad; y++) for (let x = -pad; x < w + pad; x++) {
      const px = r.px + x, py = r.py + y;
      if (px < 0 || py < 0 || px >= TEX || py >= TEX || (pad && x >= 0 && y >= 0 && x < w && y < h)) continue;
      set(px, py, r.f(clamp(x + 0.5, 0, r.w), clamp(y + 0.5, 0, r.h), px, py));
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- shape ----------
// A mesh built from vertices that carry their place before damage (p), after it (q), a normal (n), a uv and a smoothing group.
function builder() {
  const tris = [];
  const v = (p, n, px, group, q) => ({ p: new THREE.Vector3(...p), q: new THREE.Vector3(...(q || p)), n: new THREE.Vector3(...n).normalize(), uv: [px[0] / TEX, 1 - px[1] / TEX], group });
  const face = (a, b, c, key) => new THREE.Vector3().subVectors(b[key], a[key]).cross(new THREE.Vector3().subVectors(c[key], a[key]));
  const tri = (a, b, c) => {
    const out = new THREE.Vector3().add(a.n).add(b.n).add(c.n);
    tris.push(face(a, b, c, "p").dot(out) >= 0 ? [a, b, c] : [a, c, b]);
  };
  const quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); };
  const geometry = () => {
    // where damage has moved a point, tilt its normal by as much as the faces round it tilted
    const key = (x) => `${x.group}|${x.p.toArray().join()}`, tilt = new Map();
    for (const t of tris) {
      const d = face(...t, "q").normalize().sub(face(...t, "p").normalize()), area = face(...t, "p").length();
      for (const x of t) {
        const e = tilt.get(key(x)) || { d: new THREE.Vector3(), w: 0 };
        e.d.addScaledVector(d, area); e.w += area; tilt.set(key(x), e);
      }
    }
    const pos = [], nor = [], uv = [];
    for (const t of tris) for (const x of t) {
      const n = x.n.clone();
      if (!x.own && x.p.distanceTo(x.q) > 0.01) { const e = tilt.get(key(x)); n.addScaledVector(e.d, 1 / e.w).normalize(); }
      pos.push(x.q.x * MM, x.q.y * MM, x.q.z * MM); nor.push(n.x, n.y, n.z); uv.push(...x.uv);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return geo;
  };
  return { v, tri, quad, geometry };
}

function body() {
  const b = builder(), { v, tri, quad } = b;
  // the crushed front right corner: how far a profile point drops and moves in above the fold
  const crush = (i, y) => (i !== 2 && i !== 3) ? [0, 0, 0] : y > 220 ? [-5, -12, -5.5] : y > 180 ? [-1.2, 0, -1.6] : [0, 0, 0];
  const X = [38, HD, 0, 1];                      // an extra point on the front top edge, where the crush ends
  const pt = (i) => (i === "x" ? X : P[i]);
  const ringIds = (top) => top ? [0, 1, "x", 2, 3, 4, 5, 6, 7] : [0, 1, 2, 3, 4, 5, 6, 7];
  const stripOf = (i, j) => (i === 7 ? "left" : i === 3 ? "right" : (i === "x" || j === "x" || i < 3) ? "front" : "back");
  const uOf = (name, i) => (i === "x" ? flatU(X[0]) : STRIPS[name].u[i]);
  const place = (i, y, off) => {
    const [x, z, nx, nz] = pt(i), p = [x + nx * off, y, z + nz * off], c = crush(i, y);
    return { p, q: [p[0] + c[0], p[1] + c[1], p[2] + c[2]], nx, nz };
  };
  // one point of the wall strips; slope is [outward, up] for its normal
  const wv = (name, i, y, off, group, slope = [1, 0]) => {
    const w = place(i, y, off);
    return v(w.p, [w.nx * slope[0], slope[1], w.nz * slope[0]], stripPx(STRIPS[name], uOf(name, i), y), group, w.q);
  };
  const band = (y0, o0, y1, o1, group, slope, top) => {
    const ids = ringIds(top);
    ids.forEach((i, k) => {
      const j = ids[(k + 1) % ids.length], s = stripOf(i, j);
      quad(wv(s, i, y0, o0, group, slope), wv(s, j, y0, o0, group, slope), wv(s, j, y1, o1, group, slope), wv(s, i, y1, o1, group, slope));
    });
  };
  band(0, O, 7, O, "seam0");
  band(7, O, 8.5, 0, "ledge0", [1.5, 1.8]);
  band(231.5, 0, 233, O, "ledge1", [1.5, -1.8], true);
  band(233, O, 240, O, "seam1", [1, 0], true);

  // the walls between the seams
  const W = (name, i, y) => wv(name, i, y, 0, "wall");
  const Y0 = 8.5, Y1 = 231.5, YM = 192;
  for (const [i, j] of [[0, 1], [4, 5], [5, 6], [6, 7], [7, 0]]) {
    const s = stripOf(i, j);
    quad(W(s, i, Y0), W(s, j, Y0), W(s, j, Y1), W(s, i, Y1));
  }
  quad(W("front", 2, Y0), W("front", 3, Y0), W("front", 3, YM), W("front", 2, YM));
  quad(W("front", 2, YM), W("front", 3, YM), W("front", 3, Y1), W("front", 2, Y1));
  tri(W("right", 3, Y0), W("right", 4, Y0), W("right", 3, YM));
  tri(W("right", 3, YM), W("right", 4, Y0), W("right", 4, Y1));
  tri(W("right", 3, YM), W("right", 4, Y1), W("right", 3, Y1));

  // the front face, with a broad shallow dent
  // its normals are set by hand, as a smooth bowl would lie: tipped toward the deepest point by `tip` degrees
  const D = (x, y, depth, tip = 0) => {
    const dx = 20 - x, dy = 102 - y, k = Math.tan((tip * Math.PI) / 180) / (Math.hypot(dx, dy) || 1);
    return Object.assign(v([x, y, HD], [dx * k, dy * k, 1], stripPx(STRIPS.front, flatU(x), y), "wall", [x, y, HD - depth]), { own: true });
  };
  const out = [W("front", 1, Y0), W("front", 2, Y0), W("front", 2, YM), W("front", 2, Y1), W("front", "x", Y1), W("front", 1, Y1)];
  const ring = [D(-20, 54, 3, 17), D(38, 58, 6, 22), D(56, 108, 7, 27), D(32, 160, 4, 22), D(-16, 146, 2.5, 16), D(-34, 98, 3, 16)];
  const mid = D(20, 102, 13);
  for (let k = 0; k < 6; k++) tri(ring[k], ring[(k + 1) % 6], mid);
  const [o1, o2, om, o2t, oxt, o1t] = out;
  quad(o1, o2, ring[1], ring[0]);
  tri(o2, ring[2], ring[1]);
  tri(o2, om, ring[2]);
  tri(om, ring[3], ring[2]);
  tri(om, o2t, ring[3]);
  tri(o2t, oxt, ring[3]);
  tri(oxt, ring[4], ring[3]);
  tri(oxt, o1t, ring[4]);
  tri(o1t, ring[5], ring[4]);
  tri(o1t, o1, ring[5]);
  tri(o1, ring[0], ring[5]);

  // the top: a lip down inside the seam, then the flat
  const IN = O - 3.6, ids = ringIds(true);
  const tv = (i, y, off, group, up = [0, 1]) => {
    const w = place(i, y, off);
    return v(w.p, [-w.nx * up[0], up[1], -w.nz * up[0]], topPx(w.p[0], w.p[2]), group, w.q);
  };
  const centre = v([36, TOP_Y, 17], [0, 1, 0], topPx(36, 17), "top");
  ids.forEach((i, k) => {
    const j = ids[(k + 1) % ids.length];
    quad(tv(i, 240, O, "lip", [2.5, 3.6]), tv(j, 240, O, "lip", [2.5, 3.6]), tv(j, TOP_Y, IN, "lip", [2.5, 3.6]), tv(i, TOP_Y, IN, "lip", [2.5, 3.6]));
    tri(tv(i, TOP_Y, IN, "top"), tv(j, TOP_Y, IN, "top"), centre);
  });

  // the bottom it rests on
  const under = P.map(([x, z, nx, nz]) => v([x + nx * O, 0, z + nz * O], [0, -1, 0], botPx(x, z), "bottom"));
  for (let k = 1; k < 7; k++) tri(under[0], under[k], under[k + 1]);

  // the neck
  const N = 8;
  for (let k = 0; k < N; k++) {
    const nv = (m, y) => {
      const a = (m / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      return v([NECK.x + c * NECK.r, y, NECK.z + s * NECK.r], [c, 0, s], [NECKS.px + (m / N) * NECKS.w, NECKS.py + (y === TOP_Y ? NECKS.h : 0)], "neck");
    };
    quad(nv(k, TOP_Y), nv(k + 1, TOP_Y), nv(k + 1, CAP.y0), nv(k, CAP.y0));
  }
  return b.geometry();
}

function cap() {
  const b = builder(), { v, tri, quad } = b, N = 12;
  const at = (m, y) => { const a = (m / N) * Math.PI * 2; return [NECK.x + Math.cos(a) * CAP.r, y, NECK.z + Math.sin(a) * CAP.r]; };
  const side = (m, y) => { const p = at(m, y); return v(p, [p[0] - NECK.x, 0, p[2] - NECK.z], [CAPS.px + (m / N) * CAPS.w, CAPS.py + (y === CAP.y0 ? CAPS.h : 0)], "side"); };
  const top = (m) => { const p = at(m, CAP.y1); return v(p, [0, 1, 0], capTopPx(p[0] - NECK.x, p[2] - NECK.z), "top"); };
  for (let k = 0; k < N; k++) quad(side(k, CAP.y0), side(k + 1, CAP.y0), side(k + 1, CAP.y1), side(k, CAP.y1));
  for (let k = 1; k < N - 1; k++) tri(top(0), top(k), top(k + 1));
  return b.geometry();
}

// A flat strap lying across the top: its face and two edges, raised between the two clips.
function handle() {
  const b = builder(), { v, tri, quad } = b, T = 2.6;
  const px = (x, w) => [HAND.px + ((x - HANDLE[0][0]) / 79) * HAND.w, HAND.py + w];
  for (let k = 0; k < 3; k++) {
    const [x0, y0] = HANDLE[k], [x1, y1] = HANDLE[k + 1];
    const n = [-(y1 - y0), x1 - x0, 0];
    const top = (x, y, z) => v([x, y, z], n, px(x, 8 + z), `t${k}`);
    quad(top(x0, y0, -HANDLE_W), top(x1, y1, -HANDLE_W), top(x1, y1, HANDLE_W), top(x0, y0, HANDLE_W));
    for (const z of [-HANDLE_W, HANDLE_W]) {
      const e = (x, y, low) => v([x, y - (low ? T : 0), z], [0, 0, z], px(x, low ? 23 : 17), `s${k}`);
      if (k === 0) tri(e(x0, y0), e(x1, y1), e(x1, y1, true));
      else if (k === 2) tri(e(x0, y0), e(x1, y1), e(x0, y0, true));
      else quad(e(x0, y0), e(x1, y1), e(x1, y1, true), e(x0, y0, true));
    }
  }
  return b.geometry();
}

export default function make() {
  const map = paint();
  const steel = new THREE.MeshStandardMaterial({ name: "printed steel", map, roughness: 0.58, metalness: 0.22 });
  const thin = steel.clone();
  thin.name = "thin steel";
  thin.side = THREE.DoubleSide;
  const group = new THREE.Group();
  group.name = "solvent can";
  for (const [name, geo, mat] of [["can", body(), steel], ["cap", cap(), thin], ["handle", handle(), thin]]) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
