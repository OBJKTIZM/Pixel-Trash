import * as THREE from "three";

// Wind-up emergency radio, found as junk. Metres, Y up, front faces +Z.

const HL = 0.092;   // half length of the body
const CX = 0.064;   // where the grey end caps begin
const CH = 0.006;   // rounding on the outer end edges

// cap and shell sections: half depth, bottom, top, top radius, bottom chamfer
const CAP   = { hd: 0.037, y0: 0.000, y1: 0.105, r: 0.015, c: 0.008 };
const SHELL = { hd: 0.034, y0: 0.003, y1: 0.101, r: 0.013, c: 0.007 };
const FACE  = { hd: 0.031, y0: 0.006, y1: 0.099, r: 0.010, c: 0.005 };

function ring({ hd, y0, y1, r, c }) {   // [z, y]
  const k = r * (1 - Math.SQRT1_2);
  return [
    [hd - c, y0], [hd, y0 + c], [hd, y1 - r], [hd - k, y1 - k], [hd - r, y1],
    [-(hd - r), y1], [-(hd - k), y1 - k], [-hd, y1 - r], [-hd, y0 + c], [-(hd - c), y0],
  ];
}
const RN = [ // outward normals round the section, [z, y]
  [0, -1], [1, 0], [1, 0], [0.707, 0.707], [0, 1], [0, 1], [-0.707, 0.707], [-1, 0], [-1, 0], [0, -1],
];

// ---------- atlas ----------
const SX = 352 / (2 * HL);            // px per metre along the length
const X = (x) => (x + HL) * SX;       // front and top
const XB = (x) => (HL - x) * SX;      // back, read from behind
const capRing = ring(CAP);
const ARC = [0];
for (let i = 1; i < 10; i++) {
  ARC[i] = ARC[i - 1] + Math.hypot(capRing[i][0] - capRing[i - 1][0], capRing[i][1] - capRing[i - 1][1]);
}
const STRIP = { front: [200, 0, 0, 3], top: [332, 204, 3, 6], back: [336, 508, 6, 9] }; // py at first point, py at last, first, last
const stripOf = (seg) => (seg < 3 ? "front" : seg < 6 ? "top" : seg < 9 ? "back" : "bottom");
function stripPy(name, i) {
  const [a, b, i0, i1] = STRIP[name];
  return a + (b - a) * (ARC[i] - ARC[i0]) / (ARC[i1] - ARC[i0]);
}
const frontPy = (y) => stripPy("front", 1) + (y - CAP.c) / (capRing[2][1] - CAP.c) * (stripPy("front", 2) - stripPy("front", 1));
const backPy  = (y) => stripPy("back", 8) + (y - CAP.c) / (capRing[2][1] - CAP.c) * (stripPy("back", 7) - stripPy("back", 8));
const topPy   = (z) => stripPy("top", 4) + (capRing[4][0] - z) / (2 * capRing[4][0]) * (stripPy("top", 5) - stripPy("top", 4));

const END_R = { x0: 360, y0: 2 }, END_L = { x0: 360, y0: 186 };
const EW = 119, EH = 178;             // end face in px
const PANEL = { x: 358, y: 368, w: 150, h: 48 };
const LENS = { x: 389, y: 453, r: 31 };
const HUB = { x: 457, y: 453, r: 31 };
const GREY_SW = [362, 492, 414, 508];
const METAL_SW = [428, 492, 506, 508];
const SHADE_SW = [488, 424, 508, 482];
const ARM_SW = [490, 200, 506, 216];
const BREAK_SW = [490, 236, 506, 254];

// ---------- painting ----------
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function makeNoise(rand) {
  const g = Array.from({ length: 64 * 64 }, rand);
  const at = (i, j) => g[((j & 63) << 6) | (i & 63)];
  const s = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = s(x - i), v = s(y - j);
    const a = at(i, j) + (at(i + 1, j) - at(i, j)) * u;
    const b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u;
    return a + (b - a) * v;
  };
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const rand = rng(41), noise = makeNoise(rand);

  const RED = "#843a32", GREY = "#46474a";
  const box = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const rr = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const text = (s, x, y, size, c, w = 600) => {
    g.fillStyle = c; g.font = `${w} ${size}px Helvetica, Arial, sans-serif`;
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, x, y);
  };
  // a pressed or raised edge: light above, dark below
  const edged = (x, y, w, h, r, fill) => {
    rr(x, y - 1.5, w, h, r, "rgba(235,205,195,0.30)");
    rr(x, y + 1.8, w, h, r, "rgba(25,10,8,0.45)");
    rr(x, y, w, h, r, fill);
  };

  // base colours
  box(0, 0, 512, 512, GREY);
  const l = X(-CX), r = X(CX);
  box(l, 0, r - l, 512, RED);

  // sun-faded on top, only the red: chalky greyish brick, running slowly down
  const bleach = (y, h, stops) => {
    const gr = g.createLinearGradient(0, y, 0, y + h);
    for (const [t, a] of stops) gr.addColorStop(t, `rgba(125,90,83,${a})`);
    g.fillStyle = gr; g.fillRect(l, y, r - l, h);
  };
  bleach(0, 128, [[0, 0.96], [0.2, 0.8], [0.45, 0.45], [0.72, 0.15], [1, 0]]);
  bleach(204, 128, [[0, 0.95], [0.3, 1], [0.75, 1], [1, 0.96]]);
  bleach(336, 118, [[0, 0.96], [0.22, 0.75], [0.55, 0.3], [1, 0]]);
  for (let i = 0; i < 380; i++) { // soft uneven fading
    const y = i % 3 === 0 ? 4 + rand() * 70 : 212 + rand() * 112;
    disc(l + 12 + rand() * (r - l - 24), y, 3 + rand() * 10, rand() < 0.5 ? "rgba(142,114,108,0.08)" : "rgba(104,70,60,0.08)");
  }
  for (let i = 0; i < 90; i++) { // dirt dulling the lower front and back
    const y = i % 2 ? 90 + rand() * 100 : 410 + rand() * 90;
    disc(l + 14 + rand() * (r - l - 28), y, 5 + rand() * 12, "rgba(82,62,50,0.06)");
  }

  // grain and slow unevenness
  const img = g.getImageData(0, 0, 512, 512), d = img.data;
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const k = (y * 512 + x) * 4;
    const m = 1 + (noise(x / 46, y / 46) - 0.5) * 0.13 + (noise(x / 17 + 9, y / 17) - 0.5) * 0.06
      + (noise(x / 1.7, y / 1.7) - 0.5) * 0.11;
    d[k] *= m; d[k + 1] *= m; d[k + 2] *= m;
  }
  g.putImageData(img, 0, 0);

  // seams where the ends meet the shell
  for (const x of [l, r]) {
    box(x - 2, 0, 1.5, 512, "rgba(210,205,200,0.20)");
    box(x - 0.5, 0, 2, 512, "rgba(20,12,10,0.55)");
  }

  // ---- front: speaker ----
  const sx = X(-0.0305), sy = frontPy(0.049), sr = 56;
  disc(sx, sy - 1.5, sr + 4, "rgba(225,190,180,0.35)");
  disc(sx, sy + 2, sr + 4, "rgba(30,8,6,0.45)");
  disc(sx, sy, sr + 3, "#74322d");
  disc(sx, sy, sr - 3, "#642c28");
  for (let y = -43; y <= 43; y += 10.75) {
    const w = 2 * Math.sqrt(48 * 48 - y * y);
    box(sx - w / 2, sy + y - 4, w, 1.6, "rgba(222,180,168,0.5)");
    rr(sx - w / 2, sy + y - 2.5, w, 5, 2.5, "#231a19");
  }

  // ---- front: tuning scale ----
  const dx = X(0.006), dw = X(0.058) - dx, dy = frontPy(0.084), dh = frontPy(0.053) - dy;
  edged(dx - 3, dy - 3, dw + 6, dh + 6, 6, "#333336");
  rr(dx, dy, dw, dh, 3, "#aaa591");
  const mid = dx + dw / 2;
  text("FM", dx + 9, dy + 10, 8, "#2c2b28", 700);
  ["88", "94", "100", "108"].forEach((s, i) => text(s, dx + 25 + i * 20, dy + 10, 9, "#2c2b28"));
  text("AM", dx + 9, dy + dh - 10, 8, "#2c2b28", 700);
  ["54", "70", "100", "160"].forEach((s, i) => text(s, dx + 25 + i * 20, dy + dh - 10, 9, "#2c2b28"));
  for (let i = 0; i <= 24; i++) box(dx + 8 + i * (dw - 16) / 24, dy + dh / 2 - (i % 4 ? 2 : 4), 1, i % 4 ? 4 : 8, "#4a473f");
  box(dx + 53.5, dy + 2, 2, dh - 4, "#7e2a22");
  const haze = g.createLinearGradient(0, dy, 0, dy + dh);
  haze.addColorStop(0, "rgba(180,178,170,0.05)"); haze.addColorStop(1, "rgba(150,142,126,0.42)");
  g.fillStyle = haze; g.fillRect(dx, dy, dw, dh);

  text("BRAMLEC", mid, frontPy(0.0445), 13, "#d2c2b4", 700);

  // ---- front: knobs ----
  const knob = (x, y, rad, label) => {
    disc(x, y + 3, rad + 1.5, "rgba(20,6,5,0.5)");
    disc(x, y, rad + 1, "#232325");
    disc(x, y - 1, rad - 1, "#4c4d50");
    g.strokeStyle = "rgba(15,15,16,0.7)"; g.lineWidth = 1.4;
    for (let a = 0; a < 6.28; a += 6.2832 / 22) {
      g.beginPath(); g.moveTo(x + Math.cos(a) * (rad - 4), y - 1 + Math.sin(a) * (rad - 4));
      g.lineTo(x + Math.cos(a) * (rad - 1), y - 1 + Math.sin(a) * (rad - 1)); g.stroke();
    }
    disc(x, y - 1.5, rad - 5, "#56575a");
    box(x - 1.2, y - rad + 5, 2.4, rad * 0.55, "#c4bfb2");
    text(label, x, y + rad + 9, 8.5, "#d2c2b4", 700);
  };
  knob(X(0.018), frontPy(0.030), 16, "VOL");
  knob(X(0.046), frontPy(0.030), 16, "TUNE");

  // ---- top: under the panel, and two keys ----
  rr(X(-0.047), topPy(0.0235), X(0.047) - X(-0.047), topPy(-0.0065) - topPy(0.0235), 4, "rgba(40,16,12,0.45)");

  // ---- back: battery door, winding arrow, screws ----
  const door = (x, y, w, h) => {
    g.lineWidth = 1.6;
    g.strokeStyle = "rgba(225,185,172,0.35)"; g.beginPath(); g.roundRect(x, y - 1.3, w, h, 6); g.stroke();
    g.strokeStyle = "rgba(28,8,6,0.6)"; g.beginPath(); g.roundRect(x, y + 0.6, w, h, 6); g.stroke();
  };
  door(XB(-0.012), backPy(0.072), XB(-0.056) - XB(-0.012), backPy(0.020) - backPy(0.072));
  text("BATTERY", XB(-0.034), backPy(0.060), 9, "#c9b4a8");
  for (let i = 0; i < 4; i++) {
    const y = backPy(0.036) + i * 5;
    box(XB(-0.024), y - 1, XB(-0.044) - XB(-0.024), 1, "rgba(225,185,172,0.35)");
    box(XB(-0.024), y, XB(-0.044) - XB(-0.024), 1.6, "rgba(28,8,6,0.55)");
  }
  const hx = XB(0.015), hy = backPy(0.052);
  disc(hx, hy + 2, 47, "rgba(30,8,6,0.35)");
  g.strokeStyle = "#c9b4a8"; g.lineWidth = 2;
  g.beginPath(); g.arc(hx, hy, 52, -0.75, 0.75); g.stroke();
  g.fillStyle = "#c9b4a8"; g.beginPath();
  const ax = hx + Math.cos(0.75) * 52, ay = hy + Math.sin(0.75) * 52;
  g.moveTo(ax - 7, ay + 5); g.lineTo(ax + 2, ay - 4); g.lineTo(ax + 4, ay + 4); g.fill();
  text("WIND", XB(0.051), backPy(0.072), 10, "#c9b4a8", 700);
  for (const [x, y] of [[0.055, 0.017], [0.055, 0.086], [-0.055, 0.086], [-0.055, 0.009]]) {
    const px = XB(x), py = backPy(y);
    disc(px, py, 5, "#2a1a18"); disc(px, py - 0.5, 3.4, "#706660");
    box(px - 3, py - 1, 6, 1.4, "#2a201e");
  }

  // ---- grime: beside the grey ends, round the grille and knobs ----
  const dab = (x, y, a) => disc(x, y, 0.8 + rand() * 2.8, `rgba(${rand() < 0.5 ? "62,46,36" : "84,70,55"},${a})`);
  for (const [x, dir] of [[l, 1], [r, -1]]) {
    for (let i = 0; i < 1500; i++) {
      const y = rand() * 512, wide = 3 + 13 * noise(y / 27, x / 9);
      dab(x + dir * Math.pow(rand(), 1.8) * wide, y, 0.17);
    }
  }
  const collar = (x, y, rad, spread, n) => {
    for (let i = 0; i < n; i++) {
      const a = rand() * 6.2832, under = 0.55 + 0.45 * Math.sin(a); // heavier below
      const q = rad + Math.pow(rand(), 1.6) * spread * (0.3 + under * noise(a * 2.5, rad / 7));
      dab(x + Math.cos(a) * q, y + Math.sin(a) * q, 0.07 + 0.13 * under);
    }
  };
  collar(sx, sy, sr + 2, 13, 750);
  collar(X(0.018), frontPy(0.030), 17, 9, 220);
  collar(X(0.046), frontPy(0.030), 17, 9, 220);

  // ---- end faces ----
  const ez = (e, z, side) => e.x0 + (side > 0 ? FACE.hd - z : z + FACE.hd) / (2 * FACE.hd) * EW;
  const ey = (e, y) => e.y0 + (FACE.y1 - y) / (FACE.y1 - FACE.y0) * EH;
  // torch end: recess round the lens, label
  const lx = ez(END_R, 0, 1), ly = ey(END_R, 0.053);
  disc(lx, ly + 2, 57, "rgba(8,8,9,0.4)");
  text("LIGHT", lx, ey(END_R, 0.089), 11, "#bdb8ac", 700);
  // socket end: rubber flap and strap slot
  const fx = END_L.x0 + 24, fy = ey(END_L, 0.066);
  edged(fx, fy, 72, 62, 9, "#38393b");
  [["USB", 14], ["5V", 32], ["EAR", 50]].forEach(([s, o]) => {
    disc(fx + 20, fy + o, 6, "#17171a"); text(s, fx + 48, fy + o, 10, "#aaa599", 700);
  });
  edged(END_L.x0 + 42, ey(END_L, 0.087), 36, 8, 4, "#19191b");

  // ---- lens and bezel face ----
  const { x: cx, y: cy, r: cr } = LENS;
  const inner = cr * 0.77;
  disc(cx, cy, cr + 3, "#3b3c3f");
  g.lineWidth = 2; g.strokeStyle = "rgba(200,198,190,0.35)";
  g.beginPath(); g.arc(cx, cy, cr - 3, 3.5, 5.9); g.stroke();
  disc(cx, cy, inner + 1, "#1d1e20");
  const gl = g.createRadialGradient(cx - 3, cy - 4, 2, cx, cy, inner);
  gl.addColorStop(0, "#c3c6bd"); gl.addColorStop(0.3, "#8f958f"); gl.addColorStop(1, "#5d6462");
  disc(cx, cy, inner - 1, gl);
  g.lineWidth = 1.2; g.strokeStyle = "rgba(215,218,208,0.35)";
  for (const k of [9, 15, 20]) { g.beginPath(); g.arc(cx, cy, k, 0, 7); g.stroke(); }
  disc(cx, cy, 4.5, "#a89f7e"); disc(cx, cy, 2, "#6c654f");
  // cracks: from one knocked edge, thinning away
  const crack = (pts, w) => {
    for (let i = 1; i < pts.length; i++) {
      const wi = w * (1 - (i - 1) / pts.length);
      for (const [o, c, k] of [[1, "rgba(35,38,38,0.8)", 1], [0, "rgba(232,236,228,0.95)", 0.75]]) {
        g.strokeStyle = c; g.lineWidth = wi * k; g.beginPath();
        g.moveTo(cx + pts[i - 1][0] + o, cy + pts[i - 1][1] + o); g.lineTo(cx + pts[i][0] + o, cy + pts[i][1] + o); g.stroke();
      }
    }
  };
  crack([[14, -19], [6, -10], [1, -2], [-7, 5], [-12, 13]], 1.9);
  crack([[14, -19], [12, -7], [14, 2]], 1.3);
  crack([[6, -10], [-3, -11]], 1.0);
  disc(cx + 14, cy - 19, 2.2, "rgba(215,218,205,0.8)");

  // ---- crank hub ----
  disc(HUB.x, HUB.y, HUB.r + 3, "#47484b");
  g.lineWidth = 2;
  g.strokeStyle = "rgba(12,12,13,0.6)"; g.beginPath(); g.arc(HUB.x, HUB.y, 22, 0, 7); g.stroke();
  g.strokeStyle = "rgba(190,188,182,0.25)"; g.beginPath(); g.arc(HUB.x, HUB.y - 1.5, 22, 3.3, 6.1); g.stroke();
  disc(HUB.x, HUB.y, 8, "#2c2c2e");

  // ---- swatches ----
  const sw = ([a, b, c, e], col) => box(a - 6, b - 4, c - a + 12, e - b + 8, col);
  sw(GREY_SW, "#424346");
  sw(SHADE_SW, "#38393c");
  sw(METAL_SW, "#8d8c87");
  sw(ARM_SW, "#67686b");
  for (let y = 194; y < 222; y += 2) box(500 + rand() * 4, y, 12, 2, "#b3b0a6");
  sw(BREAK_SW, "#a3a19a");
  for (let i = 0; i < 160; i++) {
    disc(422 + rand() * 90, 488 + rand() * 24, 1 + rand() * 3, rand() < 0.5 ? "rgba(190,190,184,0.18)" : "rgba(70,66,60,0.18)");
  }

  // ---- solar panel, dusty ----
  const p = PANEL;
  box(p.x - 3, p.y - 3, p.w + 6, p.h + 6, "#2e2f32");
  box(p.x + 5, p.y + 5, p.w - 10, p.h - 10, "#182130");
  for (let i = 1; i < 6; i++) box(p.x + 5 + i * (p.w - 10) / 6 - 1, p.y + 5, 2, p.h - 10, "#66717c");
  for (let i = 1; i < 3; i++) box(p.x + 5, p.y + 5 + i * (p.h - 10) / 3, p.w - 10, 1, "rgba(120,130,140,0.55)");
  const du = g.createLinearGradient(0, p.y, 0, p.y + p.h);
  du.addColorStop(0, "rgba(160,160,154,0.14)"); du.addColorStop(0.55, "rgba(160,160,154,0.22)"); du.addColorStop(1, "rgba(164,160,150,0.55)");
  g.fillStyle = du; g.fillRect(p.x + 3, p.y + 3, p.w - 6, p.h - 6);
  g.save(); g.beginPath(); g.rect(p.x, p.y, p.w, p.h); g.clip();
  for (let i = 0; i < 900; i++) {
    const t = rand(), x = p.x + rand() * p.w;
    const y = p.y + p.h - Math.pow(t, 2.2) * p.h * (0.5 + noise(x / 22, 3));
    disc(x, y, 0.8 + rand() * 3, "rgba(172,170,162,0.09)");
  }
  g.restore();

  // ---- dried mud along the bottom ----
  const mud = (x0, x1, base, hgt, seed, dipAt = -999) => {
    g.save(); g.beginPath(); g.rect(x0, base - 70, x1 - x0, 74); g.clip();
    const top = (x) => hgt * (1 - 0.5 * Math.exp(-(((x - dipAt) / 50) ** 2))) * (0.35 + 1.5 * noise(x / 34 + seed, seed) + 0.6 * (noise(x / 8, seed + 7) - 0.5));
    for (let x = x0; x < x1; x += 2) {
      const h = top(x);
      const gr = g.createLinearGradient(0, base - h, 0, base);
      gr.addColorStop(0, "rgba(128,111,85,0)"); gr.addColorStop(0.36, "rgba(128,111,85,0.88)"); gr.addColorStop(1, "rgba(101,85,64,0.98)");
      g.fillStyle = gr; g.fillRect(x, base - h, 2, h + 4);
    }
    for (let i = 0; i < (x1 - x0) * 7; i++) {
      const x = x0 + rand() * (x1 - x0), h = top(x), t = Math.pow(rand(), 1.3);
      const c = ["136,119,93", "108,91,68", "154,139,112", "86,72,54"][(rand() * 4) | 0];
      disc(x, base - t * h * 1.12, 0.7 + rand() * 2.6 * (1 - t * 0.6), `rgba(${c},${0.45 * (1 - t * 0.55)})`);
    }
    g.restore();
  };
  mud(0, 352, 200, 25, 2, X(0.032));                 // front
  mud(0, 352, 508, 25, 11);                // back and underneath
  mud(END_R.x0 - 4, END_R.x0 + EW + 4, END_R.y0 + EH, 26, 23);
  mud(END_L.x0 - 4, END_L.x0 + EW + 4, END_L.y0 + EH, 26, 31);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- geometry ----------
function builder() {
  const pos = [], nor = [], uv = [];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const tri = (a, b, c) => {
    const e = sub(b.p, a.p), f = sub(c.p, a.p);
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const s = [0, 1, 2].map((i) => a.n[i] + b.n[i] + c.n[i]);
    if (n[0] * s[0] + n[1] * s[1] + n[2] * s[2] < 0) [b, c] = [c, b];
    for (const v of [a, b, c]) {
      pos.push(...v.p);
      const m = Math.hypot(...v.n);
      nor.push(v.n[0] / m, v.n[1] / m, v.n[2] / m);
      uv.push(v.t[0] / 512, 1 - v.t[1] / 512);
    }
  };
  return {
    tri,
    quad(a, b, c, d) { tri(a, b, c); tri(a, c, d); },
    mesh(name, mat) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      const m = new THREE.Mesh(geo, mat);
      m.name = name; m.castShadow = m.receiveShadow = true;
      return m;
    },
  };
}
const inSw = ([a, b, c, d], u, v) => [a + (c - a) * u, b + (d - b) * v];

function body() {
  const B = builder();
  // one band between two sections; nA / nB give the normal at each side
  const band = (xa, A, xb, Bb, nA, nB, ua = xa, ub = xb) => {
    const ra = ring(A), rb = ring(Bb);
    for (let s = 0; s < 10; s++) {
      const t = (s + 1) % 10, name = stripOf(s);
      const vert = (rg, x, u, i, nf) => {
        const [z, y] = rg[i];
        let tex;
        if (name === "bottom") tex = [XB(u), i === 9 ? 494 : 506];
        else tex = [name === "back" ? XB(u) : X(u), stripPy(name, i)];
        return { p: [x, y, z], n: nf(RN[i]), t: tex };
      };
      B.quad(vert(ra, xa, ua, s, nA), vert(rb, xb, ub, s, nB), vert(rb, xb, ub, t, nB), vert(ra, xa, ua, t, nA));
    }
  };
  const radial = (n) => [0, n[1], n[0]];
  const axial = (d) => () => [d, 0, 0];
  const soft = (d) => (n) => [d * 0.85, n[1] * 0.52, n[0] * 0.52];

  band(-CX, SHELL, CX, SHELL, radial, radial);
  for (const d of [-1, 1]) {
    band(d * CX, SHELL, d * CX, CAP, axial(-d), axial(-d), d * CX, d * (CX + 0.0035));   // step
    band(d * CX, CAP, d * (HL - CH), CAP, radial, radial);
    band(d * (HL - CH), CAP, d * HL, FACE, radial, soft(d));                            // rounded edge
    // end face
    const e = d > 0 ? END_R : END_L;
    const vs = ring(FACE).map(([z, y]) => ({
      p: [d * HL, y, z], n: [d, 0, 0],
      t: [e.x0 + (d > 0 ? FACE.hd - z : z + FACE.hd) / (2 * FACE.hd) * EW, e.y0 + (FACE.y1 - y) / (FACE.y1 - FACE.y0) * EH],
    }));
    for (let i = 1; i < 9; i++) B.tri(vs[0], vs[i], vs[i + 1]);
  }

  // torch bezel and lens, 12 sides
  const yc = 0.053, x1 = HL + 0.006;
  const at = (x, rad, a) => [x, yc + rad * Math.sin(a), -rad * Math.cos(a)];
  const lensT = (rad, a) => [LENS.x + Math.cos(a) * rad / 0.026 * LENS.r, LENS.y - Math.sin(a) * rad / 0.026 * LENS.r];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, b = ((i + 1) / 12) * Math.PI * 2;
    const side = (x, rad, q, u, v) => ({ p: at(x, rad, q), n: [0.12, Math.sin(q), -Math.cos(q)], t: inSw(GREY_SW, u, v) });
    B.quad(side(HL, 0.028, a, i / 12, 1), side(HL, 0.028, b, (i + 1) / 12, 1), side(x1, 0.026, b, (i + 1) / 12, 0), side(x1, 0.026, a, i / 12, 0));
    const face = (rad, q) => ({ p: at(x1, rad, q), n: [1, 0, 0], t: lensT(rad, q) });
    B.quad(face(0.026, a), face(0.026, b), face(0.020, b), face(0.020, a));
    const glass = (q) => ({ p: at(x1, 0.020, q), n: [1, Math.sin(q) * 0.35, -Math.cos(q) * 0.35], t: lensT(0.020, q) });
    B.tri(glass(a), glass(b), { p: [x1 + 0.002, yc, 0], n: [1, 0, 0], t: lensT(0, 0) });
  }

  // solar panel
  const y0 = SHELL.y1, y1 = y0 + 0.0035;
  const corners = (hx, za, zb, y) => [[-hx, y, zb], [hx, y, zb], [hx, y, za], [-hx, y, za]];
  const lo = corners(0.046, -0.0065, 0.0225, y0), hi = corners(0.044, -0.005, 0.021, y1);
  const P = PANEL;
  const top = [[P.x, P.y + P.h], [P.x + P.w, P.y + P.h], [P.x + P.w, P.y], [P.x, P.y]];
  B.quad(...hi.map((p, i) => ({ p, n: [0, 1, 0], t: top[i] })));
  const sides = [[0, 0.6, 1], [1, 0.6, 0], [0, 0.6, -1], [-1, 0.6, 0]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, n = sides[i];
    B.quad(
      { p: lo[i], n, t: inSw(GREY_SW, 0, 1) }, { p: lo[j], n, t: inSw(GREY_SW, 1, 1) },
      { p: hi[j], n, t: inSw(GREY_SW, 1, 0) }, { p: hi[i], n, t: inSw(GREY_SW, 0, 0) },
    );
  }
  return B;
}

function handle() {
  const B = builder();
  const path = [[-0.057, 0.098], [-0.0535, 0.1185], [-0.044, 0.126], [0.044, 0.126], [0.0535, 0.1185], [0.057, 0.098]];
  const T = 0.004, z0 = -0.021, z1 = -0.008;
  const segN = [];
  for (let i = 0; i < path.length - 1; i++) {
    const dx = path[i + 1][0] - path[i][0], dy = path[i + 1][1] - path[i][1], m = Math.hypot(dx, dy);
    segN.push([-dy / m, dx / m]);
  }
  const jn = path.map((_, i) => {
    const a = segN[Math.max(0, i - 1)], b = segN[Math.min(segN.length - 1, i)];
    const k = 1 + a[0] * b[0] + a[1] * b[1];
    return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
  });
  const pt = (i, o, z) => [path[i][0] + jn[i][0] * o * T, path[i][1] + jn[i][1] * o * T, z];
  for (let i = 0; i < path.length - 1; i++) {
    const u0 = i / 5, u1 = (i + 1) / 5;
    const face = (oa, za, ob, zb, nf, sw) => {
      const v = (j, o, z, u, w) => ({ p: pt(j, o, z), n: nf(jn[j]), t: inSw(sw, u, w) });
      B.quad(v(i, oa, za, u0, 0), v(i + 1, oa, za, u1, 0), v(i + 1, ob, zb, u1, 1), v(i, ob, zb, u0, 1));
    };
    face(1, z0, 1, z1, (n) => [n[0], n[1], 0], GREY_SW);
    face(-1, z0, -1, z1, (n) => [-n[0], -n[1], 0], SHADE_SW);
    face(-1, z1, 1, z1, () => [0, 0, 1], GREY_SW);
    face(-1, z0, 1, z0, () => [0, 0, -1], GREY_SW);
  }
  return B;
}

function aerial() {
  const B = builder();
  const z = -0.016, x = -0.078;
  const bend = [x, 0.148, z];
  const a = 0.92; // bent over, inwards
  const tip = [x + Math.sin(a) * 0.062, bend[1] + Math.cos(a) * 0.062, z];
  const rings = [
    { c: [x, 0.103, z], ang: 0, r: 0.0034 },
    { c: bend, ang: a / 2, r: 0.0030 },
    { c: tip, ang: a, r: 0.0026 },
  ].map(({ c, ang, r }) => [0, 1, 2].map((i) => {
    const q = (i / 3) * Math.PI * 2 + Math.PI / 2;
    const n = [Math.cos(q) * Math.cos(ang), -Math.cos(q) * Math.sin(ang), Math.sin(q)];
    return { p: [c[0] + n[0] * r, c[1] + n[1] * r, c[2] + n[2] * r], n };
  }));
  for (let s = 0; s < 2; s++) for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3;
    const v = (rg, k, u, w) => ({ ...rg[k], t: inSw(METAL_SW, u, w) });
    B.quad(v(rings[s], i, s / 2, i / 3), v(rings[s], j, s / 2, (i + 1) / 3), v(rings[s + 1], j, (s + 1) / 2, (i + 1) / 3), v(rings[s + 1], i, (s + 1) / 2, i / 3));
  }
  const up = [Math.sin(a), Math.cos(a), 0];
  B.tri(...rings[2].map((v, i) => ({ p: v.p, n: up, t: inSw(METAL_SW, i / 2, i % 2) })));
  return B;
}

function crank() {
  const B = builder();
  const cx = 0.015, cy = 0.052, zb = -SHELL.hd, zf = zb - 0.006, R = 0.023;
  const at = (rad, q, z) => [cx + rad * Math.cos(q), cy + rad * Math.sin(q), z];
  const faceT = (p, rad = R) => [HUB.x - (p[0] - cx) / rad * HUB.r, HUB.y - (p[1] - cy) / rad * HUB.r];
  const cap = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, b = ((i + 1) / 10) * Math.PI * 2;
    const v = (q, z, rad, u, w) => ({ p: at(rad, q, z), n: [Math.cos(q), Math.sin(q), -0.1], t: inSw(GREY_SW, u, w) });
    B.quad(v(a, zb, R, i / 10, 1), v(b, zb, R, (i + 1) / 10, 1), v(b, zf, R - 0.0015, (i + 1) / 10, 0), v(a, zf, R - 0.0015, i / 10, 0));
    const p = at(R - 0.0015, a, zf);
    cap.push({ p, n: [0, 0, -1], t: faceT(p) });
  }
  for (let i = 1; i < 9; i++) B.tri(cap[0], cap[i], cap[i + 1]);

  // the arm, snapped off just past the hub: a slanted, ragged break
  const ang = -0.62;
  const d = [Math.cos(ang), Math.sin(ang)], s = [-d[1], d[0]];
  const P = (l, w, z) => [cx + d[0] * l + s[0] * w, cy + d[1] * l + s[1] * w, z];
  const W = 0.0062, z2 = zf - 0.0075;
  const out = [[-0.009, -W], [0.027, -W], [0.035, W], [-0.009, W]]; // inner, short corner, long corner, inner
  const top = out.map(([l, w]) => P(l, w, z2)), base = out.map(([l, w]) => P(l, w, zf));
  B.quad(...top.map((p, i) => ({ p, n: [0, 0, -1], t: inSw(ARM_SW, i === 1 || i === 2 ? 0.92 : 0.08, i > 1 ? 1 : 0) })));
  // underside: the arm overhangs the hub
  B.quad(...base.map((p, i) => ({ p, n: [0, 0, 1], t: inSw(SHADE_SW, i === 1 || i === 2 ? 0.9 : 0.4, i > 1 ? 1 : 0) })));
  const ns = [[-s[0], -s[1], 0], [d[0] * 0.91 - s[0] * 0.41, d[1] * 0.91 - s[1] * 0.41, 0], [s[0], s[1], 0], [-d[0], -d[1], 0]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, n = ns[i];
    const sw = i === 1 ? BREAK_SW : SHADE_SW;
    B.quad(
      { p: base[i], n, t: inSw(sw, 0.1, 1) }, { p: base[j], n, t: inSw(sw, 0.6, 1) },
      { p: top[j], n, t: inSw(sw, 0.6, 0) }, { p: top[i], n, t: inSw(sw, 0.1, 0) },
    );
  }
  return B;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.72, metalness: 0.0 });
  mat.name = "radio";
  const root = new THREE.Group();
  root.name = "emergency-radio";
  for (const [name, b] of [["body", body()], ["handle", handle()], ["aerial", aerial()], ["crank", crank()]]) {
    const m = b.mesh(name, mat);
    m.position.x = -0.003; // the torch bezel stands out one end
    root.add(m);
  }
  return root;
}
