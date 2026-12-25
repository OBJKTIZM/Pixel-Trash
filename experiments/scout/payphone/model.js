import * as THREE from "three";

// Wall payphone torn from its wall and set down upright on its flat bottom.
// Everything is laid out in millimetres:
// x = across, s = up the phone, d = out from the back.
// World: X = x, Y = s, Z = d - MID, so the face looks to +Z.

const MID = 104; // half the depth, door and all
const XL = -45, XR = 95, W = XR - XL; // the box; the handset takes the rest, out to x = -97
const CH = 9;                         // chamfer on the two long front edges
const HOLE = { x0: -28, x1: 68, s0: 34, s1: 134, floor: 60 };
const HAND = 146; // depth of the handset's middle, well forward of the upper front
// the coin door: hinged on the left, swung out, kinked, sagging off its top hinge
const DOOR = { a: 58, crease: 60, sag: 11, t: 4 };
const LOCK = { u: 74, v: 73, r: 10.5 }; // on the door's bent outer leaf, facing out
// side profile of the box: [s, depth, inset of each side]
const SECT = [
  [0, 135, 2], [5, 140, 0], [208, 140, 0], [232, 112, 0],
  [508, 112, 0], [522, 108, 4], [530, 99, 13],
];

function depthAt(s) {
  for (let i = 1; i < SECT.length; i++) {
    const [a, da] = SECT[i - 1], [b, db] = SECT[i];
    if (s <= b) return da + (db - da) * (s - a) / (b - a);
  }
  return SECT[SECT.length - 1][1];
}

// ---------------------------------------------------------------- noise

function hash(x, y, k) {
  let h = (x * 374761393 + y * 668265263 + k * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, k = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, k), b = hash(xi + 1, yi, k), c = hash(xi, yi + 1, k), e = hash(xi + 1, yi + 1, k);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + e) * fx * fy;
}
const fbm = (x, y, k = 0) =>
  noise(x, y, k) * 0.55 + noise(x * 2.1, y * 2.1, k + 1) * 0.3 + noise(x * 4.7, y * 4.7, k + 2) * 0.15;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

// ---------------------------------------------------------------- texture

const ENAMEL = [39, 40, 39];
const STEEL = [132, 128, 118];
const STAINLESS = [142, 140, 132];

// atlas panels: pixel origin, pixels per mm, size in mm
const P = {
  front: { x: 0, y: 0, k: 1.9, w: 140, h: 532 },
  right: { x: 270, y: 0, k: 1.6, w: 140, h: 532 },
  left: { x: 498, y: 0, k: 1.6, w: 140, h: 532 },
  back: { x: 726, y: 0, k: 1.1, w: 140, h: 532 },
  bottom: { x: 270, y: 862, k: 1.15, w: 140, h: 140 },
  top: { x: 436, y: 862, k: 1.15, w: 140, h: 120 },
  doorOut: { x: 602, y: 862, k: 1.55, w: 96, h: 100 },
  doorIn: { x: 756, y: 862, k: 1.2, w: 96, h: 100 },
  inside: { x: 876, y: 862, k: 1, w: 144, h: 156 },
  cup: { x: 726, y: 594, k: 1, w: 150, h: 70 },
  grip: { x: 726, y: 672, k: 1, w: 150, h: 70 },
  steel: { x: 726, y: 750, k: 1, w: 150, h: 104 },
  cord: { x: 886, y: 0, k: 1, w: 60, h: 400 },
  lock: { x: 886, y: 410, k: 4.6, w: 26, h: 26 },
  cap: { x: 886, y: 540, k: 2, w: 62, h: 62 },
};

// slow unevenness and fine grain, the same everywhere
function plain(base, u, v, k, i, j, amt = 1) {
  const slow = (fbm(u / 55, v / 55, k) - 0.5) * 0.24 + (fbm(u / 17, v / 17, k + 5) - 0.5) * 0.09;
  const grain = (noise(i / 1.7, j / 1.7, k + 9) - 0.5) * 0.17;
  const f = 1 + (slow + grain) * amt;
  return [base[0] * f, base[1] * f, base[2] * f];
}

// one continuous ragged band of dull rust; t > 0 is inside it
function rustColour(c, t, u, v, i, j) {
  if (t <= -1) return c;
  const halo = clamp(t + 1) * 0.45;
  c = mix(c, [68, 51, 39], halo);
  const a = clamp(t * 1.5);
  if (a > 0) {
    let r = mix([67, 48, 37], [106, 77, 55], clamp((fbm(u / 9, v / 9, 31) - 0.3) * 2.2));
    r = mix(r, [122, 93, 67], clamp((fbm(u / 4, v / 4, 37) - 0.6) * 3));
    const pit = noise(i / 2.2, j / 2.2, 41);
    if (pit > 0.72) r = mix(r, [60, 40, 28], (pit - 0.72) * 2);
    r = mix(r, [r[0] * 1.14, r[1] * 1.12, r[2] * 1.1], clamp(noise(i / 1.5, j / 1.5, 43) - 0.55) * 2);
    c = mix(c, r, a * 0.96);
  }
  return c;
}

// bare steel rubbed through along a fold; dist = mm from the fold
function edgeWear(c, dist, along, u, v, k, heavy = 0) {
  const big = clamp((fbm(along / 34, k * 3.1, 51) - 0.48) * 3.4 + heavy * 0.8);
  const width = big * 5.2 - 0.1;
  const t = clamp((width - dist) / 2.4 + (fbm(u / 3.5, v / 3.5, 53) - 0.55) * 2.2) * clamp(big * 3 + 0.3);
  if (t <= 0) return c;
  let st = mix([122, 118, 108], [94, 80, 64], clamp((fbm(u / 8, v / 8, 57) - 0.45) * 3));
  return mix(c, st, t * (0.5 + 0.45 * big));
}

const bottomRust = (along, v, u) =>
  (49 + (fbm(along / 22, 2.2, 61) - 0.5) * 48 + (fbm(u / 6, v / 6, 63) - 0.5) * 30 - v) / 7;
// rust round the lock, with a short run below it (du, dv from its middle)
function lockRust(du, dv, u, v) {
  const r = Math.hypot(du, dv), ang = Math.atan2(dv, du);
  let t = (LOCK.r + fbm(ang * 2.6, 4, 81) * 16 + (fbm(u / 4, v / 4, 83) - 0.5) * 16 - r) / 6;
  if (dv < 0) {
    const run = clamp(1 + dv / 44);
    t = Math.max(t, (run * 9 - Math.abs(du + (noise(v / 14, 1, 85) - 0.5) * 6)) / 6 + (fbm(u / 3, v / 12, 87) - 0.6));
  }
  return t;
}

function pixels(ctx, p, fn) {
  const x0 = Math.round(p.x), y0 = Math.round(p.y);
  const wpx = Math.round(p.w * p.k), hpx = Math.min(Math.round(p.h * p.k), 1024 - y0);
  const img = ctx.createImageData(wpx, hpx);
  for (let j = 0; j < hpx; j++) for (let i = 0; i < wpx; i++) {
    const u = (i + 0.5) / p.k, v = p.h - (j + 0.5) / p.k;
    const c = fn(u, v, i, j), o = (j * wpx + i) * 4;
    img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
  }
  ctx.putImageData(img, x0, y0);
}

// canvas drawing in a panel's own mm, v upwards
function pen(ctx, p) {
  const X = u => p.x + u * p.k, Y = v => p.y + (p.h - v) * p.k, L = n => n * p.k;
  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const rr = (u, v, w, h, r) => { ctx.beginPath(); ctx.roundRect(X(u), Y(v + h), L(w), L(h), L(r)); };
  return {
    X, Y, L,
    rect(u, v, w, h, c, a = 1, r = 0) { rr(u, v, w, h, r); ctx.fillStyle = rgb(c, a); ctx.fill(); },
    circle(u, v, r, c, a = 1) { ctx.beginPath(); ctx.arc(X(u), Y(v), L(r), 0, 7); ctx.fillStyle = rgb(c, a); ctx.fill(); },
    line(u0, v0, u1, v1, w, c, a = 1) {
      ctx.beginPath(); ctx.moveTo(X(u0), Y(v0)); ctx.lineTo(X(u1), Y(v1));
      ctx.lineWidth = L(w); ctx.lineCap = "round"; ctx.strokeStyle = rgb(c, a); ctx.stroke();
    },
    // a raised thing: dark edge below, light edge above
    boss(u, v, w, h, r, c, depth = 0.9) {
      this.rect(u - 0.3, v - depth, w + 0.6, h, [8, 8, 8], 0.75, r);
      this.rect(u, v + depth * 0.7, w, h, [205, 202, 190], 0.6, r);
      this.rect(u, v, w, h, c, 1, r);
    },
    // a sunk thing
    well(u, v, w, h, r, c) {
      this.rect(u, v - 0.8, w, h, [190, 188, 176], 0.45, r);
      this.rect(u, v + 0.8, w, h, [4, 4, 4], 0.85, r);
      this.rect(u, v, w, h, c, 1, r);
    },
    text(str, u, v, size, c, a = 1, bold = true, spacing = 0) {
      ctx.fillStyle = rgb(c, a);
      ctx.font = `${bold ? "bold " : ""}${L(size)}px Helvetica, Arial, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.letterSpacing = `${L(spacing)}px`;
      ctx.fillText(str, X(u), Y(v));
      ctx.letterSpacing = "0px";
    },
    screw(u, v, r = 3) {
      this.circle(u, v - 0.5, r + 0.5, [6, 6, 6], 0.8);
      this.circle(u, v, r, [112, 108, 98]);
      this.line(u - r * 0.6, v - r * 0.35, u + r * 0.6, v + r * 0.35, r * 0.3, [30, 28, 26], 0.9);
    },
  };
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d", { willReadFrequently: true });
  g.fillStyle = "rgb(39,40,39)"; g.fillRect(0, 0, 1024, 1024);

  // ---- front
  pixels(g, P.front, (u, v, i, j) => {
    let c = plain(ENAMEL, u, v, 1, i, j);
    const x = u + XL, D = depthAt(v);
    const low = v < 210;
    c = edgeWear(c, Math.abs(u - CH), v, u, v, 2);
    c = edgeWear(c, Math.abs(u - (W - CH)), v + 700, u, v, 3);
    c = edgeWear(c, Math.abs(v - 209), u * 2, u, v, 4, 0.25);
    c = edgeWear(c, Math.abs(v - 522), u * 2 + 90, u, v, 5, 0.45);
    // round the coin box: bare edge, pry gouges down the lock side
    if (low && D) {
      const dx = Math.max(HOLE.x0 - x, x - HOLE.x1), ds = Math.max(HOLE.s0 - v, v - HOLE.s1);
      const out = Math.max(dx, ds);
      if (out > 0 && out < 3 + (x > HOLE.x1 - 2 && Math.abs(v - 88) < 28 ? 7 : 0) * fbm(v / 5, u / 5, 71))
        c = mix([150, 146, 134], [96, 82, 66], clamp((fbm(u / 4, v / 4, 73) - 0.4) * 2.5));
    }
    const t = bottomRust(u, v, u);
    return rustColour(c, t, u, v, i, j);
  });
  {
    const q = pen(g, P.front), U = x => x - XL;
    // maker's name plate and the coin slot
    q.boss(U(-31), 473, 64, 21, 2.5, [112, 108, 96]);
    q.text("KESTLIN", U(1), 486.5, 11, [30, 30, 28], 0.92, true, 0.8);
    q.text("TELEPHONE CO.", U(1), 477.5, 5, [36, 35, 32], 0.85, true, 0.3);
    q.rect(U(44), 464, 34, 40, [138, 135, 125], 1, 3);
    q.well(U(58.5), 476, 5, 25, 2.2, [6, 6, 6]);
    q.text("COINS", U(61), 470, 5.2, [38, 36, 32]);
    q.screw(U(49), 498, 2.2); q.screw(U(73), 498, 2.2);
    q.text("5 · 10 · 25", U(61), 456, 7, [176, 170, 150], 0.85);
    // instruction card in a steel frame
    q.boss(U(-27), 371, 104, 76, 3, [124, 121, 111], 1.4);
    q.rect(U(-22), 376, 94, 66, [172, 162, 134], 1, 1);
    for (let n = 0; n < 500; n++) {
      const a = hash(n, 1, 91), b = hash(n, 2, 91);
      q.circle(U(-22) + 2 + a * 90, 376 + 2 + b * b * 40, 1 + hash(n, 3, 91) * 2.5, [112, 92, 62], 0.07);
    }
    q.rect(U(-22), 427, 94, 15, [122, 62, 46], 0.95);
    q.text("TELEPHONE", U(25), 434.5, 10.5, [200, 190, 164], 1, true, 1);
    const ink = [42, 38, 32];
    q.text("LIFT HANDSET", U(25), 418, 8, ink, 0.9);
    q.text("INSERT COINS", U(25), 407, 8, ink, 0.9);
    q.text("DIAL NUMBER", U(25), 396, 8, ink, 0.9);
    q.line(U(-14), 389.5, U(64), 389.5, 0.7, ink, 0.6);
    q.text("EMERGENCY  0", U(25), 382.5, 7, [112, 46, 34], 0.95);
    // keypad plate: stainless, keys rubbed bright in the middle
    const kx = -17, ky = 244;
    q.rect(U(kx - 1), ky - 1.5, 86, 115, [8, 8, 8], 0.8, 3);
    pixels(g, { x: P.front.x + U(kx) * P.front.k, y: P.front.y + (P.front.h - ky - 112) * P.front.k, k: P.front.k, w: 84, h: 112 },
      (u, v, i, j) => plain([128, 126, 118], u * 3, v * 0.6, 93, i, j, 1.1));
    const keys = [["1", ""], ["2", "ABC"], ["3", "DEF"], ["4", "GHI"], ["5", "JKL"], ["6", "MNO"],
      ["7", "PRS"], ["8", "TUV"], ["9", "WXY"], ["∗", ""], ["0", "OPER"], ["#", ""]];
    keys.forEach(([n, l], at) => {
      const cx = U(25) + (at % 3 - 1) * 25.5, cy = 337.5 - Math.floor(at / 3) * 25;
      q.rect(cx - 11, cy - 11, 22, 22, [38, 36, 32], 0.85, 4);
      q.boss(cx - 9.5, cy - 9.5, 19, 19, 3.2, [152, 149, 140], 1.3);
      const sh = g.createRadialGradient(q.X(cx), q.Y(cy), 0, q.X(cx), q.Y(cy), q.L(10));
      sh.addColorStop(0, "rgba(232,228,212,0.85)"); sh.addColorStop(0.55, "rgba(215,210,196,0.4)"); sh.addColorStop(1, "rgba(215,210,196,0)");
      g.fillStyle = sh; g.fillRect(q.X(cx - 9), q.Y(cy + 9), q.L(18), q.L(18));
      q.text(n, cx, cy + (l ? 1.6 : 0), 11, [24, 23, 21], 0.95);
      if (l) q.text(l, cx, cy - 5.8, 4.3, [34, 32, 28], 0.9);
    });
    q.screw(U(kx + 4), ky + 4, 2); q.screw(U(kx + 80), ky + 4, 2);
    q.screw(U(kx + 4), ky + 108, 2); q.screw(U(kx + 80), ky + 108, 2);
    // coin return: hood with a swinging flap
    q.rect(U(28), 152, 48, 44, [126, 122, 112], 1, 4);
    q.well(U(33), 157, 38, 30, 3, [10, 9, 8]);
    q.boss(U(35), 166, 34, 20, 2, [132, 128, 116], 1.6);
    q.line(U(38), 184, U(66), 184, 1, [40, 38, 34], 0.8);
    q.text("PUSH", U(52), 174, 6, [44, 42, 36], 0.9);
    q.text("COIN RETURN", U(52), 201.5, 5.6, [172, 166, 148], 0.8);
  }

  // ---- sides (u runs to the right as seen from that side)
  const side = (p, isRight, k) => pixels(g, p, (u, v, i, j) => {
    const d = isRight ? W - u : u;
    let c = plain(ENAMEL, u, v, k, i, j);
    const D = depthAt(v);
    c = edgeWear(c, Math.abs(D - CH - d), v + k * 130, u, v, k, v < 90 || v > 490 ? 0.2 : 0);
    c = edgeWear(c, d, v + k * 290, u, v, k + 1, -0.1);
    c = edgeWear(c, Math.abs(v - 524), d * 3, u, v, k + 2, 0.4);
    return rustColour(c, bottomRust(u + k * 60, v, u), u, v, i, j);
  });
  side(P.right, true, 11);
  side(P.left, false, 17);
  {
    // torn remains of a sticker on the right side
    const p = P.right;
    const x0 = Math.round(p.x + 18 * p.k), y0 = Math.round(p.y + (p.h - 372) * p.k);
    const wp = Math.round(96 * p.k), hp = Math.round(100 * p.k);
    const lay = document.createElement("canvas"); lay.width = wp; lay.height = hp;
    const l = lay.getContext("2d");
    l.fillStyle = "rgb(178,166,134)"; l.fillRect(0, 0, wp, hp);
    l.fillStyle = "rgb(126,66,48)"; l.fillRect(0, 22 * p.k, wp, 26 * p.k);
    l.fillStyle = "rgb(188,176,146)";
    l.font = `bold ${17 * p.k}px Helvetica, Arial, sans-serif`; l.textAlign = "center"; l.textBaseline = "middle";
    l.fillText("CABS", 46 * p.k, 35.5 * p.k);
    l.fillStyle = "rgb(48,42,34)"; l.fillText("24 HR", 46 * p.k, 62 * p.k);
    l.font = `bold ${13 * p.k}px Helvetica, Arial, sans-serif`;
    l.fillText("555-0182", 48 * p.k, 80 * p.k);
    const art = l.getImageData(0, 0, wp, hp).data;
    const img = g.getImageData(x0, y0, wp, hp);
    for (let j = 0; j < hp; j++) for (let i = 0; i < wp; i++) {
      const u = i / p.k, v = j / p.k, o = (j * wp + i) * 4;
      // ragged outline, a torn-away corner and a torn strip across the lower part
      const inside = Math.min(u - 6, 88 - u, v - 8, 92 - v) +
        (fbm(u / 15, v / 15, 101) - 0.5) * 34 + (fbm(u / 3, v / 3, 103) - 0.5) * 7;
      const corner = (u * 0.75 - v) - 8 + (fbm(u / 9, v / 9, 105) - 0.5) * 30; // >0 = torn off
      const strip = 7 - Math.abs(v - 72 - (u - 48) * 0.45) + (fbm(u / 7, v / 7, 107) - 0.5) * 22 - Math.max(0, 40 - u) * 0.4;
      let a = clamp(inside / 1.2) * clamp(1 - corner / 1.2);
      if (a <= 0) continue;
      let c = [art[o], art[o + 1], art[o + 2]];
      const dirt = clamp((fbm(u / 22, v / 22, 109) - 0.4) * 2);
      c = mix(c, [112, 96, 70], dirt * 0.6);
      // where the face of the paper has peeled, only grey-white backing is left
      const peeled = Math.max(clamp(strip / 1.5), clamp((9 - inside) / 3), clamp((corner + 9) / 2));
      c = mix(c, [132, 126, 110], peeled * 0.93);
      const gr = 1 + (noise(i / 1.8, j / 1.8, 111) - 0.5) * 0.2;
      const thin = 0.95 - clamp((fbm(u / 6, v / 6, 113) - 0.62) * 4) * 0.6;
      for (let n = 0; n < 3; n++) img.data[o + n] = img.data[o + n] * (1 - a * thin) + c[n] * gr * a * thin;
    }
    g.putImageData(img, x0, y0);
    const q = pen(g, P.right);
    q.screw(W - 24, 482, 3.4); q.screw(W - 24, 250, 3.4);
    q.line(W - 6, 226, W - 112, 226, 0.9, [8, 8, 8], 0.6);
    const l2 = pen(g, P.left);
    // where the cord used to go in
    l2.circle(70, 56.5, 10, [8, 8, 8], 0.8); l2.circle(70, 58, 9, [118, 114, 104]);
    l2.circle(70, 58, 5.5, [10, 9, 8]);
    l2.screw(26, 482, 3.4);
  }

  // ---- back: torn from its fixings
  pixels(g, P.back, (u, v, i, j) => {
    let c = plain([46, 45, 42], u, v, 23, i, j);
    c = edgeWear(c, Math.min(u, W - u), v, u, v, 24);
    return rustColour(c, bottomRust(u + 200, v, u), u, v, i, j);
  });
  {
    const q = pen(g, P.back);
    for (const [u, v] of [[24, 470], [116, 470], [24, 80], [116, 80]]) {
      q.circle(u, v, 11, [128, 122, 108], 0.55);
      q.circle(u, v - 3, 6, [8, 8, 8]); q.rect(u - 2.5, v - 2, 5, 12, [8, 8, 8], 1, 2.5);
    }
    q.well(52, 300, 36, 26, 6, [12, 11, 10]);
  }

  pixels(g, P.bottom, (u, v, i, j) => {
    let c = plain(ENAMEL, u, v, 27, i, j);
    const edge = Math.min(u, W - u, v * 0.8, (140 - v) * 1.15);
    const t = (13 + (fbm(u / 26, v / 26, 121) - 0.42) * 55 + (fbm(u / 6, v / 6, 123) - 0.5) * 20 - edge) / 7;
    return rustColour(c, t, u, v, i, j);
  });
  pixels(g, P.top, (u, v, i, j) => {
    let c = plain(ENAMEL, u, v, 29, i, j);
    return edgeWear(c, Math.min(Math.abs(u - 13), Math.abs(u - W + 13), v, Math.abs(99 - v)), u + v, u, v, 30, 0.08);
  });

  // ---- coin box door
  pixels(g, P.doorOut, (u, v, i, j) => {
    let c = plain(ENAMEL, u, v, 33, i, j);
    c = edgeWear(c, Math.min(v, 99 - v, u), u + v, u, v, 34);
    // the pried edge: paint gone, steel bright and scored
    const t = clamp((u - 82 + (fbm(u / 7, v / 7, 131) - 0.5) * 24 + clamp(1 - Math.abs(v - 26) / 30) * 16) / 4);
    c = mix(c, mix([146, 142, 130], [94, 80, 64], clamp((fbm(u / 6, v / 6, 133) - 0.45) * 3)), t);
    const up = v + HOLE.s0 - DOOR.sag * u / 96;
    const rt = Math.max(bottomRust(u + 330, up, u), lockRust(u - LOCK.u, v - LOCK.v, u, v));
    return rustColour(c, rt, u, v, i, j);
  });
  {
    const q = pen(g, P.doorOut);
    q.circle(LOCK.u, LOCK.v - 0.8, LOCK.r + 2.5, [16, 11, 8], 0.7);
    q.line(92, 26, 68, 33, 1.3, [160, 155, 140], 0.85);
    q.line(94, 33, 76, 36, 0.8, [160, 155, 140], 0.7);
    q.line(91, 66, 79, 61, 0.9, [160, 155, 140], 0.7);
    for (const v of [16, 72]) q.boss(0.5, v, 6, 14, 2, [96, 92, 82]);
    q.text("COIN BOX", 31, 76, 7.5, [168, 162, 144], 0.75, true, 0.4);
  }
  pixels(g, P.doorIn, (u, v, i, j) => {
    let c = plain([78, 76, 68], u, v, 35, i, j, 1.3);
    c = edgeWear(c, Math.min(v, 99 - v, 96 - u), u + v, u, v, 36, 0.2);
    const up = v + HOLE.s0 - DOOR.sag * u / 96;
    const rt = Math.max(bottomRust(u + 410, up, u), lockRust(u - LOCK.u, v - LOCK.v, u, v));
    return rustColour(c, rt, u, v, i, j);
  });
  {
    const q = pen(g, P.doorIn);
    q.circle(LOCK.u, LOCK.v - 1, 9.5, [14, 10, 8], 0.7);
    q.circle(LOCK.u, LOCK.v, 8.5, [96, 80, 64]);
    q.screw(20, 80, 3); q.screw(20, 20, 3);
  }

  // ---- inside the empty coin box: dim and dusty
  pixels(g, P.inside, (u, v, i, j) => {
    let c = plain([66, 59, 49], u, v, 39, i, j, 1.4);
    return mix(c, [104, 92, 72], clamp((fbm(u / 26, v / 26, 141) - 0.42) * 2.6));
  });
  {
    const q = pen(g, P.inside);
    // the floor of the box uses the lower part: runner marks where the tin sat
    q.line(24, 14, 24, 84, 2.2, [30, 27, 23], 0.8); q.line(112, 14, 112, 84, 2.2, [30, 27, 23], 0.8);
    q.line(27, 14, 27, 84, 1, [134, 124, 104], 0.5); q.line(115, 14, 115, 84, 1, [134, 124, 104], 0.5);
    // upper part is the walls: pale cut edge along their rim
    q.rect(0, 152, 144, 4, [140, 134, 120]);
  }

  // ---- handset plastic: dull, greyed, grime held in the seams
  const plastic = (p, k, seam) => pixels(g, p, (u, v, i, j) => {
    let c = plain([47, 45, 41], u, v, k, i, j);
    c = mix(c, [74, 68, 56], clamp((fbm(u / 34, v / 34, k + 2) - 0.45) * 2.2) * 0.7);
    for (const s of seam) {
      const e = v - s;
      c = mix(c, [86, 76, 59], clamp(1 - Math.abs(e) / 6) * clamp(fbm(u / 8, v / 8, k + 4) * 2 - 0.5));
      if (Math.abs(e) < 0.9) c = [12, 11, 10];
      else if (e >= 0.9 && e < 2.2) c = mix(c, [150, 145, 132], 0.5);
    }
    return c;
  });
  plastic(P.cup, 43, [46]);
  plastic(P.grip, 45, []);
  {
    const q = pen(g, P.grip);
    q.line(0, 35, 150, 35, 0.9, [104, 96, 80], 0.45);
  }
  pixels(g, P.cap, (u, v, i, j) => plain([43, 41, 38], u, v, 47, i, j));
  {
    const q = pen(g, P.cap);
    q.circle(31, 31, 22, [56, 53, 47]);
    q.circle(31, 31, 3, [6, 6, 6]);
    for (let n = 0; n < 6; n++) q.circle(31 + 10 * Math.cos(n * Math.PI / 3), 31 + 10 * Math.sin(n * Math.PI / 3), 2.6, [6, 6, 6]);
  }

  // ---- loose steel and the armoured cord
  pixels(g, P.steel, (u, v, i, j) => {
    const c = plain([116, 112, 101], u * 0.6, v * 2, 49, i, j, 1.2);
    return mix(c, [88, 76, 62], clamp((fbm(u / 19, v / 19, 151) - 0.5) * 2.4));
  });
  pixels(g, P.cord, (u, v, i, j) => {
    const f = (v % 7) / 7;
    let c = f < 0.2 ? [40, 38, 34] : mix([138, 134, 122], [72, 68, 61], clamp((f - 0.3) * 1.5));
    c = plain(c, u, v, 53, i, j);
    return mix(c, [96, 82, 64], clamp((fbm(u / 14, v / 14, 153) - 0.5) * 2.5));
  });

  // ---- lock face
  pixels(g, P.lock, (u, v, i, j) => {
    let c = plain([132, 126, 112], u * 3, v * 3, 55, i, j);
    const r = Math.hypot(u - 13, v - 13);
    return mix(c, [96, 66, 44], clamp((r - 8 + (fbm(u / 3, v / 3, 155) - 0.5) * 9) / 3));
  });
  {
    const q = pen(g, P.lock);
    q.circle(13, 12.5, 7.4, [30, 24, 18], 0.8); q.circle(13, 13, 6.6, [146, 140, 124]);
    q.circle(13, 15, 2.2, [8, 7, 6]); q.rect(12, 8, 2, 7, [8, 7, 6]);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------------------------------------------------------------- geometry

const uvOf = (p, u, v) => [
  (p.x + clamp(u, 0.3, p.w - 0.3) * p.k) / 1024,
  1 - (p.y + (p.h - clamp(v, 0.3, p.h - 0.3)) * p.k) / 1024,
];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const world = p => [p[0] / 1000, p[1] / 1000, (p[2] - MID) / 1000];
const dir = n => n;

class Part {
  constructor() { this.m = [[], [], []]; } // enamel / plastic, metal, inside
  // corners [point, uv, normal?]; `out` says which way the face looks
  tri(mat, a, b, c, out) {
    const n = cross(sub(b[0], a[0]), sub(c[0], a[0]));
    if (Math.hypot(...n) < 1e-6) return;
    if (dot(n, out) < 0) { [b, c] = [c, b]; n[0] *= -1; n[1] *= -1; n[2] *= -1; }
    const flat = unit(n);
    for (const q of [a, b, c]) this.m[mat].push([world(q[0]), q[1], dir(q[2] || flat)]);
  }
  quad(mat, a, b, c, d, out) { this.tri(mat, a, b, c, out); this.tri(mat, a, c, d, out); }
  // flat polygon with uv from a function of the point
  face(mat, pts, uv, out) {
    for (let i = 1; i < pts.length - 1; i++)
      this.tri(mat, [pts[0], uv(pts[0])], [pts[i], uv(pts[i])], [pts[i + 1], uv(pts[i + 1])], out);
  }
  mesh(name, mats, pivot) {
    const pos = [], uv = [], nor = [], geo = new THREE.BufferGeometry();
    const o = pivot ? world(pivot) : [0, 0, 0];
    let at = 0;
    this.m.forEach((list, i) => {
      if (!list.length) return;
      for (const [p, t, n] of list) { pos.push(p[0] - o[0], p[1] - o[1], p[2] - o[2]); uv.push(...t); nor.push(...n); }
      geo.addGroup(at, list.length, i); at += list.length;
    });
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    const mesh = new THREE.Mesh(geo, mats);
    mesh.name = name;
    mesh.position.set(...o);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

const frontUV = p => uvOf(P.front, p[0] - XL, p[1]);
const steelUV = p => uvOf(P.steel, 10 + Math.abs(p[0] * 0.9 + p[2] * 0.7) % 130, 6 + Math.abs(p[1] * 0.8 + p[2] * 0.5) % 92);

// a slab standing proud of a face: outline at the base, a smaller one on top
function proud(part, mat, base, top, frontMap) {
  const mid = [0, 1, 2].map(i => (base[0][i] + base[2][i] + top[0][i] + top[2][i]) / 4);
  for (let k = 0; k < 4; k++) {
    const pts = [base[k], base[(k + 1) % 4], top[(k + 1) % 4], top[k]];
    const c = [0, 1, 2].map(i => (pts[0][i] + pts[1][i] + pts[2][i] + pts[3][i]) / 4);
    part.face(mat, pts, steelUV, sub(c, mid));
  }
  part.face(mat, top, frontMap, [0, 0, 1]);
}
const rectAt = (x0, x1, s0, s1, d0, d1 = d0) => [[x0, s0, d0], [x1, s0, d0], [x1, s1, d1], [x0, s1, d1]];

function box(part, mat, x0, x1, s0, s1, d0, d1, skip = []) {
  const F = {
    "-x": [[x0, s0, d0], [x0, s1, d0], [x0, s1, d1], [x0, s0, d1]],
    "+x": [[x1, s0, d0], [x1, s1, d0], [x1, s1, d1], [x1, s0, d1]],
    "-s": [[x0, s0, d0], [x1, s0, d0], [x1, s0, d1], [x0, s0, d1]],
    "+s": [[x0, s1, d0], [x1, s1, d0], [x1, s1, d1], [x0, s1, d1]],
    "-d": rectAt(x0, x1, s0, s1, d0),
    "+d": rectAt(x0, x1, s0, s1, d1),
  };
  const out = { "-x": [-1, 0, 0], "+x": [1, 0, 0], "-s": [0, -1, 0], "+s": [0, 1, 0], "-d": [0, 0, -1], "+d": [0, 0, 1] };
  for (const k in F) if (!skip.includes(k)) part.face(mat, F[k], steelUV, out[k]);
}

function buildBody() {
  const b = new Part();
  const ring = ([s, D, ins]) => [
    [XL + ins, s, 0], [XR - ins, s, 0], [XR - ins, s, D - CH],
    [XR - ins - CH, s, D], [XL + ins + CH, s, D], [XL + ins, s, D - CH],
  ];
  const maps = [
    p => uvOf(P.back, XR - p[0], p[1]),
    p => uvOf(P.right, W - p[2], p[1]),
    frontUV, frontUV, frontUV,
    p => uvOf(P.left, p[2], p[1]),
  ];
  const outs = [[0, 0, -1], [1, 0, 0], [0.7, 0, 0.7], [0, 0, 1], [-0.7, 0, 0.7], [-1, 0, 0]];
  for (let i = 0; i < SECT.length - 1; i++) {
    const lo = ring(SECT[i]), hi = ring(SECT[i + 1]);
    for (let k = 0; k < 6; k++) {
      const n = (k + 1) % 6;
      if (i === 1 && k === 3) { // the front with the coin box opening
        const O = [lo[4], lo[3], hi[3], hi[4]]; // bl, br, tr, tl
        const H = rectAt(HOLE.x0, HOLE.x1, HOLE.s0, HOLE.s1, 140);
        for (let e = 0; e < 4; e++) b.face(0, [O[e], O[(e + 1) % 4], H[(e + 1) % 4], H[e]], frontUV, [0, 0, 1]);
        continue;
      }
      b.face(0, [lo[k], lo[n], hi[n], hi[k]], maps[k], outs[k]);
    }
  }
  b.face(0, ring(SECT[0]), p => uvOf(P.bottom, p[0] - XL, p[2]), [0, -1, 0]);
  b.face(0, ring(SECT[SECT.length - 1]), p => uvOf(P.top, p[0] - XL, p[2]), [0, 1, 0]);

  // inside the coin box
  const { x0, x1, s0, s1, floor } = HOLE, D = 140;
  b.face(2, rectAt(x0, x1, s0, s1, floor), p => uvOf(P.inside, (p[0] - x0) * 1.42 + 4, (p[1] - s0) * 0.96), [0, 0, 1]);
  const wall = (a, c, out) => b.face(2, [[a[0], a[1], D], [c[0], c[1], D], [c[0], c[1], floor], [a[0], a[1], floor]],
    p => uvOf(P.inside, 6 + (Math.abs(p[0] - a[0]) + Math.abs(p[1] - a[1])) * 1.3, 156 - (D - p[2])), out);
  wall([x0, s0], [x1, s0], [0, 1, 0]);
  wall([x1, s0], [x1, s1], [-1, 0, 0]);
  wall([x1, s1], [x0, s1], [0, -1, 0]);
  wall([x0, s1], [x0, s0], [1, 0, 0]);

  // keypad plate, coin slot, card frame
  proud(b, 1, rectAt(-18, 68, 243, 357, 112), rectAt(-16, 66, 245, 355, 118), frontUV);
  proud(b, 1, rectAt(43, 79, 463, 505, 112), rectAt(46, 76, 466, 502, 119), frontUV);
  proud(b, 0, rectAt(-27, 77, 371, 447, 112), rectAt(-25, 75, 373, 445, 116), frontUV);
  // coin return hood, deeper at its brow
  proud(b, 1, rectAt(28, 76, 152, 196, 140), rectAt(30, 74, 154, 193, 144, 152), frontUV);

  // side cradle: a plate and a two-pronged hook under the earpiece
  box(b, 1, XL - 5, XL, 402, 424, 84, HAND + 23);
  for (const [d0, d1] of [[HAND - 23, HAND - 16], [HAND + 16, HAND + 23]]) {
    box(b, 1, -88, XL - 5, 408, 418, d0, d1, ["+x"]);
    box(b, 1, -88, -81, 418, 428, d0, d1, ["-s"]);
  }
  return b;
}

// a ring of points and their normals, for the lathe and tube shapes
function loft(part, mat, rings, uv, centre) {
  const n = rings[0].length;
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) {
    const m = (k + 1) % n;
    const c = [[i, k, k], [i, m, k + 1], [i + 1, m, k + 1], [i + 1, k, k]].map(([r, j, ju]) =>
      [rings[r][j].p, uv(ju / n, r), rings[r][j].n]);
    const mid = [0, 1, 2].map(x => (c[0][0][x] + c[1][0][x] + c[2][0][x] + c[3][0][x]) / 4);
    const cc = [0, 1, 2].map(x => (centre(i)[x] + centre(i + 1)[x]) / 2);
    part.quad(mat, c[0], c[1], c[2], c[3], sub(mid, cc));
  }
}

// a swept tube along `path` (points [x,s,d]), elliptical: ra in the x-s plane, rb through d
function tube(part, mat, path, radii, sides, uv) {
  const rings = path.map((p, i) => {
    const t = unit(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]));
    const side = unit(cross([0, 0, 1], t)), up = unit(cross(t, side));
    const [ra, rb] = radii(i);
    return Array.from({ length: sides }, (_, k) => {
      const a = k / sides * Math.PI * 2, c = Math.cos(a), q = Math.sin(a);
      return {
        p: [0, 1, 2].map(j => p[j] + side[j] * c * ra + up[j] * q * rb),
        n: unit([0, 1, 2].map(j => side[j] * c / ra + up[j] * q / rb)),
      };
    });
  });
  loft(part, mat, rings, uv, i => path[i]);
  return rings;
}

function buildHandset() {
  const h = new Part();
  const DC = HAND, N = 14;
  // the two cups, turned about an axis running into the box side
  for (const [sc, R] of [[441, 29], [281, 28]]) {
    // [x, radius]: cap face, rounded lip, side, back closing inside the grip
    const prof = [[-50, R - 5], [-55, R], [-68, R - 0.5], [-78, 0]]; // closed cone at the back, so no gap by the grip
    const bands = [[0, 1], [1, 2], [2, 3]];
    const vAt = [62, 52, 30, 6];
    for (const [a, z] of bands) {
      const slope = i => { // normal in (axis, radial)
        const dx = prof[z][0] - prof[a][0], dr = prof[z][1] - prof[a][1];
        const l = Math.hypot(dx, dr);
        return dx < 0 ? [dr / l, -dx / l] : [-dr / l, dx / l];
      };
      const rings = [a, z].map(i => Array.from({ length: N }, (_, k) => {
        const t = k / N * Math.PI * 2, [nx, nr] = slope(i);
        return {
          p: [prof[i][0], sc + prof[i][1] * Math.cos(t), DC + prof[i][1] * Math.sin(t)],
          n: unit([nx, nr * Math.cos(t), nr * Math.sin(t)]),
        };
      }));
      loft(h, 0, rings, (u, r) => uvOf(P.cup, u * 150, vAt[r ? z : a]), i => [prof[i ? z : a][0], sc, DC]);
    }
    const face = Array.from({ length: N }, (_, k) => {
      const t = k / N * Math.PI * 2;
      return [prof[0][0], sc + prof[0][1] * Math.cos(t), DC + prof[0][1] * Math.sin(t)];
    });
    h.face(0, face, p => uvOf(P.cap, 31 + (p[2] - DC) * 1.1, 31 + (p[1] - sc) * 1.1), [1, 0, 0]);
  }
  // bowed grip joining their backs
  const path = [[-63, 440, DC], [-82, 427, DC], [-87, 397, DC], [-87.5, 361, DC], [-87, 325, DC], [-82, 295, DC], [-63, 282, DC]];
  const rad = [[13, 17], [11, 16], [9.5, 14], [9.5, 13], [9.5, 14], [11, 16], [13, 17]];
  tube(h, 0, path, i => rad[i], 7, (u, r) => uvOf(P.grip, r / 6 * 150, u * 70));

  // armoured cord: a ferrule, then the stub that droops to its cut end
  const cord = [[-68, 260, DC], [-68, 248, DC], [-68, 247, DC], [-69, 228, DC], [-70.5, 209, DC - 1], [-73.5, 191, DC - 3], [-78, 174, DC - 5]];
  const len = [0, 12, 13, 34, 57, 82, 102];
  const rings = tube(h, 1, cord, i => i < 2 ? [9.5, 9.5] : [6.8, 6.8], 5, (u, r) => uvOf(P.cord, u * 60, 390 - len[r] * 2.4));
  const end = rings[rings.length - 1], tip = cord[cord.length - 1];
  const t = unit(sub(tip, cord[cord.length - 2]));
  h.face(2, end.map(v => v.p), p => uvOf(P.inside, 70 + (p[0] - tip[0]) * 2, 120 + (p[1] - tip[1]) * 2), t);
  // two cut conductors sticking out of the armour
  for (const [ox, len2, bend] of [[-2.5, 15, -5], [2.5, 10, 4]]) {
    const base = [-1.4, 0, 1.4].map((e, k) => [tip[0] + ox + e, tip[1] + (k === 1 ? 1.4 : 0), tip[2]]);
    const apex = [0, 1, 2].map(j => tip[j] + t[j] * len2 + (j === 0 ? ox + bend : 0));
    for (let k = 0; k < 3; k++) {
      const pts = [base[k], base[(k + 1) % 3], apex];
      const c = [0, 1, 2].map(j => (pts[0][j] + pts[1][j] + pts[2][j]) / 3);
      const axis = [0, 1, 2].map(j => (base[0][j] + base[1][j] + base[2][j] + apex[j]) / 4);
      h.face(1, pts, steelUV, sub(c, axis));
    }
  }
  return h;
}

function buildDoor() {
  const door = new Part();
  const rad = Math.PI / 180;
  const s0 = HOLE.s0 + 0.5, s1 = HOLE.s1 - 0.5;
  const step = (from, len, ang) => [from[0] + len * Math.cos(ang * rad), from[1] + len * Math.sin(ang * rad)];
  const hinge = [HOLE.x0, 140];
  const crease = step(hinge, DOOR.crease, DOOR.a);
  // columns: hinge, crease, free edge. The lower free corner is levered out hardest.
  const sag = u => DOOR.sag * u / 96;
  const cols = [
    { lo: hinge, hi: hinge, u: 0 },
    { lo: crease, hi: crease, u: DOOR.crease },
    { lo: step(crease, 34, 23), hi: step(crease, 36, 4), u: 96 },
  ];
  const nrm = ang => [-Math.sin(ang * rad) * DOOR.t, 0, Math.cos(ang * rad) * DOOR.t];
  const lift = [nrm(DOOR.a), nrm((DOOR.a + 15) / 2), nrm(15)];
  const inner = (c, row) => { const [x, d] = cols[c][row]; return [x, (row === "lo" ? s0 : s1) - sag(cols[c].u), d]; };
  const outer = (c, row) => inner(c, row).map((v, i) => v + lift[c][i]);
  const corner = (side, c, row) => {
    const p = side === "out" ? outer(c, row) : inner(c, row);
    return [p, uvOf(side === "out" ? P.doorOut : P.doorIn, cols[c].u, row === "lo" ? 0.5 : 99.5)];
  };
  const face = [-Math.sin(DOOR.a * rad), 0, Math.cos(DOOR.a * rad)];
  const back = face.map(v => -v);
  for (let c = 0; c < 2; c++) {
    door.quad(0, corner("out", c, "lo"), corner("out", c + 1, "lo"), corner("out", c + 1, "hi"), corner("out", c, "hi"), c ? [-0.2, 0, 1] : face);
    door.quad(0, corner("in", c, "lo"), corner("in", c + 1, "lo"), corner("in", c + 1, "hi"), corner("in", c, "hi"), c ? [0.2, 0, -1] : back);
    for (const [row, out] of [["lo", [0, -1, 0]], ["hi", [0, 1, 0]]])
      door.face(1, [inner(c, row), inner(c + 1, row), outer(c + 1, row), outer(c, row)], steelUV, out);
  }
  door.face(1, [inner(2, "lo"), inner(2, "hi"), outer(2, "hi"), outer(2, "lo")], steelUV, [1, 0, 0.2]);
  door.face(1, [inner(0, "lo"), inner(0, "hi"), outer(0, "hi"), outer(0, "lo")], steelUV, [-1, 0, 0]);

  // a frame on the bent leaf (its upper triangle is flat): u along the door, v up it,
  // n out from the outside face
  const P1 = outer(1, "lo"), P2 = outer(2, "hi"), P3 = outer(1, "hi");
  const eu = unit(sub(P2, P3)), ev = unit(sub(P3, P1));
  let en = unit(cross(eu, ev));
  if (en[2] < 0) en = en.map(x => -x);
  const on = (u, v, n) => [0, 1, 2].map(i =>
    P3[i] + (u - DOOR.crease) / (96 - DOOR.crease) * (P2[i] - P3[i]) + (1 - v / 99) * (P1[i] - P3[i]) + en[i] * n);
  const turn = a => unit([0, 1, 2].map(i => a[0] * eu[i] + a[1] * ev[i] + a[2] * en[i])); // (along u, up, out)
  // the lock barrel
  const N = 10, { u, v, r } = LOCK, cap = [];
  for (let i = 0; i < N; i++) {
    const a = i / N * Math.PI * 2, a2 = (i + 1) / N * Math.PI * 2;
    const at = (t, rr, n) => on(u + rr * Math.cos(t), v + rr * Math.sin(t), n);
    const n1 = turn([Math.cos(a), Math.sin(a), 0.25]), n2 = turn([Math.cos(a2), Math.sin(a2), 0.25]);
    const q = [at(a, r, 0), at(a2, r, 0), at(a2, r - 1.5, 6), at(a, r - 1.5, 6)];
    const c = q.map((p, k) => [p, steelUV([u + k * 9, v + i * 5, 0]), [n1, n2, n2, n1][k]]);
    door.quad(1, c[0], c[1], c[2], c[3], turn([Math.cos((a + a2) / 2), Math.sin((a + a2) / 2), 0.2]));
    cap.push([at(a, r - 1.5, 6), uvOf(P.lock, 13 + (r - 1.5) * 1.25 * Math.cos(a), 13 + (r - 1.5) * 1.25 * Math.sin(a))]);
  }
  for (let i = 1; i < N - 1; i++) door.tri(1, cap[0], cap[i], cap[i + 1], en);
  // and its bent latch tongue on the inside
  const tongue = [[u - 8, v - 5], [u + 17, v - 9], [u + 17, v - 1], [u - 8, v + 5]];
  const base = tongue.map(([a, b]) => on(a, b, -DOOR.t)), tip = tongue.map(([a, b], i) => on(a, b, -DOOR.t - (i === 1 || i === 2 ? 9 : 4)));
  door.face(1, tip, steelUV, en.map(x => -x));
  for (let k = 0; k < 4; k++) {
    const n = (k + 1) % 4;
    door.face(1, [base[k], base[n], tip[n], tip[k]], steelUV, turn([[0, -1, 0], [1, 0, 0], [0, 1, 0], [-1, 0, 0]][k]));
  }
  return door;
}

export default function make() {
  const map = paint();
  const mats = [
    new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0.12 }),
    new THREE.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.45 }),
    new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0 }),
  ];
  mats[0].name = "enamel"; mats[1].name = "steel"; mats[2].name = "inside";
  const group = new THREE.Group();
  group.name = "payphone";
  group.add(
    buildBody().mesh("body", mats),
    buildHandset().mesh("handset", mats, [XL, 418, HAND]),
    buildDoor().mesh("door", mats, [HOLE.x0, HOLE.s0, 140]),
  );
  return group;
}
