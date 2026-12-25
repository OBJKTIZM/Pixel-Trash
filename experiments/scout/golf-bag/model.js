import * as THREE from "three";

// Golf bag lying on its side. Planned parts and triangles:
//   foot 68      end disc 12, bevel 28, side 28: the round foot outline
//   tube 28      one straight strip, 14 sides
//   collar 124   step 28, side 28, rolled lip 28, inner wall 28, floor 12: the open rim
//   divider 6    holds the clubs up, thickness shows in the opening
//   long pocket 66   bulge, sagging lip and a real trough where the zip burst
//   short pocket 26  bulge
//   strap 44     pad 36, webbing 8
//   clubs 128    shafts 42, two iron heads 40, wood head 46
// Seams, zips, stitches, ribs, grooves and rust are paint and a normal map.

const T = 1024;
const N = 14;
const A0 = -90 + 180 / N;                 // rings start here, so a flat side lies on the ground
const R = 0.111, RC = 0.125;
const H = RC * Math.cos(Math.PI / N);     // axis height above the ground
const rad = (d) => (d * Math.PI) / 180;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- texture layout: x, y, w, h in px; sx, sy px per unit; my runs upward ----------
const S = 870;
const REG = {
  body: { x: 8, y: 8, w: 625, h: 606, sx: S, sy: 606 },          // my = 0..1 round the tube
  collar: { x: 647, y: 8, w: 94, h: 606, sx: 850, sy: 606 },
  lip: { x: 755, y: 8, w: 24, h: 606, sx: 24, sy: 606 },
  inner: { x: 793, y: 8, w: 60, h: 606, sx: 60, sy: 606 },
  foot: { x: 867, y: 8, w: 84, h: 606, sx: 850, sy: 606 },
  long: { x: 8, y: 630, w: 426, h: 178, sx: S, sy: S },
  short: { x: 450, y: 630, w: 252, h: 178, sx: S, sy: S },
  cap: { x: 718, y: 630, w: 150, h: 150, sx: 150, sy: 150 },
  trough: { x: 884, y: 630, w: 130, h: 60, sx: 130, sy: 60 },
  floor: { x: 884, y: 706, w: 74, h: 74, sx: 74, sy: 74 },
  divider: { x: 972, y: 706, w: 42, h: 74, sx: 42, sy: 74 },
  pad: { x: 8, y: 830, w: 610, h: 55, sx: 610, sy: 55 },
  web: { x: 8, y: 900, w: 125, h: 36, sx: 125, sy: 36 },
  shaft: { x: 150, y: 900, w: 165, h: 24, sx: 165, sy: 24 },
  wood: { x: 332, y: 900, w: 288, h: 112, sx: 288, sy: 112 },
  face: { x: 640, y: 830, w: 144, h: 105, sx: 1500, sy: 1500 },
  sole: { x: 8, y: 944, w: 100, h: 72, sx: 1000, sy: 1000 },
  rim: { x: 640, y: 952, w: 288, h: 24, sx: 288, sy: 24 },
  back: { x: 800, y: 830, w: 144, h: 105, sx: 1500, sy: 1500 },
};
const uv = (n, mx, my) => { const r = REG[n]; return [(r.x + mx * r.sx) / T, 1 - (r.y + r.h - my * r.sy) / T]; };

// ---------- pockets: rows as [angle, radius, v in metres] ----------
const LX = [-0.352, -0.334, -0.272, -0.19, -0.1, -0.018, 0.042, 0.062];
const SX = [0.1, 0.116, 0.212, 0.306, 0.322];
const LU = [0, 0.052, 0.114, 0.196, 0.286, 0.368, 0.428, 0.48];
const SU = [0, 0.045, 0.141, 0.235, 0.28];

// ---------- noise ----------
const tab = new Float32Array(65536);
{ let s = 90417; for (let i = 0; i < 65536; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; tab[i] = ((s >>> 8) & 65535) / 65535; } }
const vn = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y); let a = x - xi, b = y - yi;
  a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
  const p = (i, j) => tab[((i & 255) << 8) | (j & 255)];
  return lerp(lerp(p(xi, yi), p(xi + 1, yi), a), lerp(p(xi, yi + 1), p(xi + 1, yi + 1), a), b);
};
const fbm = (x, y) => vn(x, y) * 0.5 + vn(x * 2.1 + 17, y * 2.1 + 5) * 0.27 + vn(x * 4.3 + 41, y * 4.3 + 9) * 0.15 + vn(x * 9 + 3, y * 9 + 77) * 0.08;

const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const GREEN = hex(0x4c5346), VINYL = hex(0x3f453b), BLACK = hex(0x2d2c2a), SUN = hex(0x8c8a7d), SUNK = hex(0x5c5a54);
const SOIL = hex(0x574c3f), STEEL = hex(0x6a6863), RUST = hex(0x4b3930), BONE = hex(0x918c7d), ZIP = hex(0x67645a), DIM = hex(0x23241f);

function paint() {
  const col = new Uint8ClampedArray(T * T * 4), ht = new Float32Array(T * T);
  for (let i = 0; i < T * T; i++) { col[i * 4] = 70; col[i * 4 + 1] = 74; col[i * 4 + 2] = 64; col[i * 4 + 3] = 255; }
  const txt = (s, w, h, font) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: true });
    g.font = font; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(s, w / 2, h / 2 + 1);
    const d = g.getImageData(0, 0, w, h).data;
    return (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[((y | 0) * w + (x | 0)) * 4 + 3] / 255);
  };
  const gym = txt("GYM 07", 150, 40, "bold 34px Arial, Helvetica, sans-serif");
  const five = txt("5", 30, 34, "bold 28px Arial, Helvetica, sans-serif");
  let c = [0, 0, 0], h = 0;
  const mix = (k, t) => { t = clamp(t); for (let i = 0; i < 3; i++) c[i] += (k[i] - c[i]) * t; };
  const mul = (m) => { c[0] *= m; c[1] *= m; c[2] *= m; };
  const line = (d, w, depth) => { // soft groove: dark in it, a light edge beside it
    const g = Math.exp(-(d * d) / (w * w)); const l = Math.exp(-((d - 1.9 * w) ** 2) / (w * w));
    mul(1 - 0.42 * depth * g + 0.16 * depth * l); h -= 1.3 * depth * g;
  };
  const stitch = (d, along) => { if (Math.abs(d) < 1) { const on = ((along % 7) + 7) % 7 < 4.6; mul(on ? 1.2 : 0.8); h += on ? 0.5 : -0.4; } };
  const cloth = (px, py) => { const w = ((px >> 1) + (py >> 1)) & 1; h += w ? 0.16 : -0.16; mul(w ? 1.018 : 0.982); };
  const grain = (px, py, a) => { mul(1 + (tab[(px * 311 + py * 7919) & 65535] - 0.5) * a + (fbm(px / 55, py / 55) - 0.5) * 0.2); };
  const dAng = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
  // sun along the upper side, soil along the lower side
  const age = (th, px, py, sun, k = 1) => {
    const n = fbm(px / 34, py / 34), n2 = fbm(px / 9 + 30, py / 9);
    const up = 1 - ss(8, 70, dAng(th, 88) + (n - 0.5) * 50);
    mix(sun, up * (0.46 + 0.3 * n) * k);
    const dn = 1 - ss(28, 92, dAng(th, -90) + (n - 0.5) * 56 + (n2 - 0.5) * 26);
    mix(SOIL, dn * (0.62 + 0.4 * n2));
  };
  const rust = (d, px, py, w) => { // film from a joint or edge at distance d (px), fading over w
    const n = fbm(px / 17, py / 17), n2 = fbm(px / 5 + 9, py / 5);
    const k = 1 - ss(0.15, 1, d / w + (n - 0.5) * 0.95 + (n2 - 0.5) * 0.45);
    mix(RUST, k * 0.92); mul(1 - k * 0.12 * n2); h -= k * (n2 - 0.5) * 0.7;
  };
  const zip = (d, along) => { // half or whole zip, d px from its line
    const a = Math.abs(d); if (a > 9) return; mix(BLACK, 1 - ss(6.5, 9, a));
    if (a < 3) { const on = ((along % 4) + 4) % 4 < 2.2; mix(ZIP, on ? 0.85 : 0.1); h += on ? 0.9 : -0.6; }
  };
  const box = (x, th, x0, x1, a0, a1) => Math.hypot(Math.max(x0 - x, 0, x - x1), rad(Math.max(a0 - th, 0, th - a1)) * R);

  const F = {
    body(mx, my, px, py) {
      const x = mx - 0.368, th = A0 + my * 360; c = GREEN.slice();
      const ends = Math.min(mx, 0.718 - mx) * S, vin = ends < 40;
      if (vin) c = VINYL.slice(); else cloth(px, py);
      const spine = rad(dAng(th, 116)) * R * S; if (spine < 15 && !vin) c = VINYL.slice();
      grain(px, py, 0.07);
      line(ends - 40, 1.5, 0.9); stitch(ends - 45, py); stitch(ends - 35, py);
      if (!vin) { line(spine - 15, 1.3, 0.7); stitch(spine - 10, px); }
      age(th, px, py, SUN);
      const d = Math.min(box(x, th, LX[0], LX[7], -6, 76), box(x, th, SX[0], SX[4], -4, 74));
      mul(1 - 0.42 * Math.exp(-d / 0.011)); mul(1 - 0.4 * Math.exp(-ends / 7));
    },
    collar(mx, my, px, py) {
      c = BLACK.slice(); grain(px, py, 0.08); line((mx - 0.034) * 850, 1.8, 0.9); line((mx - 0.045) * 850, 1.8, 0.9);
      age(A0 + my * 360, px, py, SUNK, 1.15); mul(1 - 0.35 * Math.exp(-mx / 0.006));
    },
    lip(mx, my, px, py) { c = BLACK.slice(); grain(px, py, 0.08); mix(SUNK, 0.7 * (1 - Math.abs(mx - 0.4) * 2)); age(A0 + my * 360, px, py, SUNK); },
    inner(mx, my, px, py) { c = BLACK.slice(); grain(px, py, 0.08); mul(lerp(0.85, 0.3, ss(0, 0.7, mx))); },
    foot(mx, my, px, py) {
      c = BLACK.slice(); grain(px, py, 0.08); for (const g of [0.036, 0.05, 0.064]) line((mx - g) * 850, 1.8, 0.85);
      age(A0 + my * 360, px, py, SUNK, 1.15); mul(1 - 0.45 * Math.exp(-(0.099 - mx) / 0.004));
    },
    cap(mx, my, px, py) {
      const x = mx - 0.5, y = my - 0.5, r = Math.hypot(x, y) * 150; c = BLACK.slice(); grain(px, py, 0.08);
      line(r - 56, 1.8, 0.9); line(r - 24, 1.8, 0.7); const n = fbm(px / 20, py / 20);
      mix(SUNK, 0.3 * ss(0.05, 0.5, y + (n - 0.5) * 0.4)); mix(SOIL, 0.85 * ss(0.02, 0.42, -y + (n - 0.5) * 0.45));
    },
    long(mx, my, px, py) {
      c = GREEN.slice(); cloth(px, py); grain(px, py, 0.07);
      const v = my * S, u = mx * S, e = Math.min(mx, 0.48 - mx);
      line(v - 40, 1.4, 0.7); stitch(v - 45, px);
      const th = my < 0.148 ? lerp(-8, 45, my / 0.148) : lerp(62, 78, (my - 0.16) / 0.045);
      // slack folds running from the two ends of the burst
      for (const [cx, s] of [[0.055, 1], [0.425, -1]]) {
        const dx = (mx - cx) * s, dy = 0.15 - my; if (dx > -0.02 && dy > 0) {
          const q = Math.atan2(dy, dx + 0.02), f = Math.sin(q * 9 + fbm(px / 40, py / 40) * 5) * Math.exp(-Math.hypot(dx, dy) / 0.07) * ss(0.004, 0.02, dy);
          h += f * 1.6; mul(1 + f * 0.1);
        }
      }
      age(th, px, py, SUN, 0.95);
      mul(1 - 0.36 * Math.exp(-my / 0.012)); mul(1 - 0.3 * Math.exp(-(0.205 - my) / 0.008)); mul(1 - 0.32 * Math.exp(-e / 0.01));
      mix(SOIL, 0.62 * (1 - ss(0.01, 0.075, my + (fbm(px / 22, py / 22) - 0.5) * 0.07)));
      const nn = (fbm(px / 7, py / 7) - 0.5) * 3;
      if (mx > 0.05 && mx < 0.43) { zip(v - 0.148 * S + 3 + nn * 0.4, u); zip(v - 0.16 * S - 3, u); }
      if (mx > 0.05 && mx < 0.43 && my > 0.148 && my < 0.16) mix(BLACK, 0.9);
    },
    short(mx, my, px, py) {
      c = GREEN.slice(); cloth(px, py); grain(px, py, 0.07);
      const v = my * S, u = mx * S, e = Math.min(mx, 0.28 - mx);
      line(v - 38, 1.4, 0.7); stitch(v - 43, px);
      const p = gym(u - 0.14 * S + 75, 40 - (v - 65 + 20));
      mix(BONE, p * (0.4 + 0.75 * fbm(px / 8, py / 8)));
      age(lerp(-4, 74, my / 0.2), px, py, SUN, 0.95);
      mul(1 - 0.36 * Math.exp(-my / 0.012)); mul(1 - 0.3 * Math.exp(-(0.2 - my) / 0.008)); mul(1 - 0.32 * Math.exp(-e / 0.01));
      mix(SOIL, 0.55 * (1 - ss(0.01, 0.06, my + (fbm(px / 22, py / 22) - 0.5) * 0.07)));
      if (mx > 0.032 && mx < 0.248) zip(v - 140, u);
      if (Math.abs(mx - 0.236) < 0.004 && v < 140 && v > 116) { mix(ZIP, 0.9); h += 1; }
    },
    trough(mx, my, px, py) { c = DIM.slice(); mul(1.25 - 0.75 * Math.exp(-(((my - 0.5) / 0.25) ** 2))); grain(px, py, 0.1); },
    floor(mx, my, px, py) { c = [15, 15, 14]; grain(px, py, 0.1); },
    divider(mx, my, px, py) { c = BLACK.slice(); grain(px, py, 0.08); if (mx < 0.7) mul(lerp(0.45, 1, mx / 0.7)); else mix(SUNK, 0.35); },
    pad(mx, my, px, py) {
      const u = mx * 610, v = my * 55, e = Math.min(v, 55 - v); c = VINYL.slice(); mul(1.08); grain(px, py, 0.07);
      if (e < 5) c = BLACK.slice(); line(e - 6, 1.3, 0.8); stitch(e - 10, u);
      for (const q of [0.12, 0.88]) line((mx - q) * 610, 1.6, 0.9);
      for (const q of [0.31, 0.5, 0.69]) line((mx - q) * 610, 2.4, 0.55);
      const n = fbm(px / 26, py / 26); mix(SUN, 0.2 * (1 - Math.abs(my - 0.5) * 2) * n * 1.6); mix(SOIL, (1 - ss(0, 15, e + (n - 0.5) * 20)) * 0.7);
    },
    web(mx, my, px, py) {
      c = BLACK.slice(); mul(1.15); grain(px, py, 0.09); if (py & 2) mul(0.94);
      const x = mx * 125, y = my * 36; // stitched box at the anchor
      if (x < 24) { stitch(Math.min(Math.abs(x - 20), Math.abs(x - 5)), py); stitch(Math.min(Math.abs(y - 5), Math.abs(y - 31)), px); }
      if (x > 34 && x < 43) { c = STEEL.slice(); mul(1 + 0.25 * Math.cos((x - 38) * 0.7)); mix(RUST, 0.55); h += 1; }
      mix(SOIL, 0.45 * ss(0.4, 1, mx) * fbm(px / 9, py / 9) * 1.6);
    },
    shaft(mx, my, px, py) {
      c = STEEL.slice(); grain(px, py, 0.05);
      if (mx > 0.72 && mx < 0.78) { c = BLACK.slice(); } else rust(Math.abs(1 - mx) * 165, px, py, 62);
      mix(SOIL, 0.25 * fbm(px / 12, py / 12)); mul(lerp(0.4, 1, ss(0.02, 0.35, mx)));
    },
    face(mx, my, px, py) { // my: up the blade, mx: heel to toe
      c = STEEL.slice(); mul(1.08); grain(px, py, 0.05); const b = my * 1500, a = mx * 1500;
      if (a > 34 && a < 104 && b > 12 && b < 72) { const g = ((b % 8) + 8) % 8; if (g < 2.2) { mul(0.66); h -= 0.8; } else if (g < 3.4) mul(1.1); }
      rust(Math.min(a, b * 1.1, Math.max(0, 128 - a)), px, py, 25);
    },
    back(mx, my, px, py) {
      c = STEEL.slice(); grain(px, py, 0.05); const b = my * 1500, a = mx * 1500;
      line(b - 34 - a * 0.05, 2, 1); if (b > 36 + a * 0.05) mul(0.9);
      mix(BLACK, 0.6 * five(a - 58, 34 - (b - 2)));
      rust(Math.min(a, b * 1.3, Math.max(0, 128 - a)), px, py, 25);
    },
    sole(mx, my, px, py) {
      c = STEEL.slice(); mul(0.88); grain(px, py, 0.05); const x = mx * 1000;
      rust(Math.max(0, x - 6), px, py, 84);
    },
    rim(mx, my, px, py) { c = STEEL.slice(); grain(px, py, 0.06); rust(10, px, py, 34); },
    wood(mx, my, px, py) { // mx round from the heel, my 0 crown .. 1 sole
      const y = my * 112; c = my < 0.56 ? hex(0x3b3935) : STEEL.slice(); grain(px, py, 0.06); if (my >= 0.56) mul(0.88);
      const face = mx > 0.115 && mx < 0.385;
      if (face && my > 0.25 && my < 0.76) { c = STEEL.slice(); grain(px, py, 0.05); if (mx > 0.17 && mx < 0.33 && (y % 7) < 2) mul(0.68); }
      if (!face) line(y - 63, 1.8, 0.9);
      if (my < 0.56 && !face) mix(SUNK, 0.35 * fbm(px / 24, py / 24));
      if (face) rust(Math.min(Math.abs(mx - 0.115), Math.abs(mx - 0.385)) * 288 + 6, px, py, 34);
      else rust(my > 0.56 ? 4 + Math.min(mx, 1 - mx) * 36 : (63 - y) * 1.5 + 8, px, py, 26);
    },
  };
  const M = 6;
  for (const n in REG) {
    const r = REG[n];
    for (let py = r.y - M; py < r.y + r.h + M; py++) for (let px = r.x - M; px < r.x + r.w + M; px++) {
      if (px < 0 || py < 0 || px >= T || py >= T) continue;
      const cx = clamp(px + 0.5, r.x, r.x + r.w), cy = clamp(py + 0.5, r.y, r.y + r.h);
      h = 0; F[n]((cx - r.x) / r.sx, (r.y + r.h - cy) / r.sy, px, py);
      const i = py * T + px; col[i * 4] = c[0]; col[i * 4 + 1] = c[1]; col[i * 4 + 2] = c[2]; ht[i] = h;
    }
  }
  const nor = new Uint8ClampedArray(T * T * 4);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
    const i = y * T + x, g = (a, b) => ht[clamp(b, 0, T - 1) * T + clamp(a, 0, T - 1)];
    const dx = (g(x + 1, y) - g(x - 1, y)) * 0.42, dy = (g(x, y + 1) - g(x, y - 1)) * 0.42, l = Math.hypot(dx, dy, 1);
    nor[i * 4] = 127.5 - (dx / l) * 127.5; nor[i * 4 + 1] = 127.5 + (dy / l) * 127.5; nor[i * 4 + 2] = 127.5 + 127.5 / l; nor[i * 4 + 3] = 255;
  }
  const tex = (data, srgb) => {
    const cv = document.createElement("canvas"); cv.width = cv.height = T;
    cv.getContext("2d").putImageData(new ImageData(data, T, T), 0, 0);
    const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  return { map: tex(col, true), normalMap: tex(nor, false) };
}

// ---------- mesh builder: normals smooth inside one group, faces turned to `out` ----------
class Build {
  constructor() { this.t = []; }
  tri(g, out, ...v) {
    const [a, b, c] = v.map((q) => q.p), n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.length() < 1e-10) return;
    const m = a.clone().add(b).add(c).divideScalar(3);
    if (n.dot(typeof out === "function" ? out(m) : out) < 0) { v = [v[0], v[2], v[1]]; n.negate(); }
    this.t.push({ g, v, n });
  }
  quad(g, out, a, b, c, d) { this.tri(g, out, a, b, c); this.tri(g, out, a, c, d); }
  mesh(name, mat) {
    const sum = new Map(), key = (g, p) => g + "|" + p.toArray().map((q) => Math.round(q * 1e4)).join();
    for (const { g, v, n } of this.t) for (const q of v) { const k = key(g, q.p); if (!sum.has(k)) sum.set(k, new THREE.Vector3()); sum.get(k).add(n); }
    const P = [], U = [], NN = [], I = [], idx = new Map();
    for (const { g, v } of this.t) for (const q of v) {
      const k = key(g, q.p) + "|" + q.t.map((s) => s.toFixed(5)).join();
      if (!idx.has(k)) { idx.set(k, P.length / 3); P.push(...q.p.toArray()); U.push(...q.t); NN.push(...sum.get(key(g, q.p)).clone().normalize().toArray()); }
      I.push(idx.get(k));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(NN, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I);
    const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = m.receiveShadow = true; return m;
  }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const pol = (x, th, r) => V(x, H + Math.sin(rad(th)) * r, Math.cos(rad(th)) * r); // angle from the front, up
const vt = (p, t) => ({ p, t });
const radial = (m) => V(0, m.y - H, m.z);

function bag(mat) {
  const b = new Build();
  const slant = (th) => 0.42 - 0.03 * Math.cos(rad(th - 15));
  const ring = (reg, x, r, mx) => Array.from({ length: N + 1 }, (_, k) => {
    const th = A0 + (k * 360) / N; return vt(pol(typeof x === "function" ? x(th) : x, th, r), uv(reg, mx, k / N));
  });
  const strip = (g, out, p, q) => { for (let k = 0; k < N; k++) b.quad(g, out, p[k], q[k], q[k + 1], p[k + 1]); };
  const disc = (g, out, reg, x, r) => {
    const p = Array.from({ length: N }, (_, k) => { const th = A0 + (k * 360) / N; return vt(pol(x, th, r), uv(reg, 0.5 + 0.49 * Math.cos(rad(th)), 0.5 + 0.49 * Math.sin(rad(th)))); });
    for (let k = 1; k < N - 1; k++) b.tri(g, out, p[0], p[k], p[k + 1]);
  };
  // foot
  disc("fc", V(-1, 0, 0), "cap", -0.45, 0.112);
  strip("f", radial, ring("foot", -0.45, 0.112, 0), ring("foot", -0.434, RC, 0.021));
  strip("f", radial, ring("foot", -0.434, RC, 0.021), ring("foot", -0.368, R, 0.0988));
  // tube
  strip("t", radial, ring("body", -0.368, R, 0), ring("body", 0.35, R, 0.718));
  // collar, open rim, inside
  strip("cs", V(-1, 0, 0), ring("collar", 0.35, R, 0), ring("collar", 0.357, RC, 0.016));
  strip("c", radial, ring("collar", 0.357, RC, 0.016), ring("collar", slant, RC, 0.108));
  strip("c", V(1, 0, 0), ring("lip", slant, RC, 0), ring("lip", (t) => slant(t) + 0.004, 0.109, 1));
  strip("i", (m) => radial(m).negate(), ring("inner", (t) => slant(t) + 0.004, 0.109, 0), ring("inner", 0.29, 0.101, 1));
  disc("fl", V(1, 0, 0), "floor", 0.29, 0.101);
  // divider
  const D = (x, y, z, mx, my) => vt(V(x, H + y, z), uv("divider", mx, my));
  const zf = 0.1065, zb = 0.101, x1 = 0.386, x0 = 0.29;
  b.quad("d1", V(0, 1, 0), D(x0, 0, -zb, 0, 0), D(x1, 0, -zf, 0.7, 0), D(x1, 0, zf, 0.7, 1), D(x0, 0, zb, 0, 1));
  b.quad("d2", V(1, 0, 0), D(x1, 0, -zf, 0.75, 0), D(x1, -0.007, -zf, 1, 0), D(x1, -0.007, zf, 1, 1), D(x1, 0, zf, 0.75, 1));
  b.quad("d3", V(0, -1, 0), D(x0, -0.007, -zb, 0, 0), D(x1, -0.007, -zf, 0.7, 0), D(x1, -0.007, zf, 0.7, 1), D(x0, -0.007, zb, 0, 1));

  // pockets
  const pocket = (g, reg, X, U, rows, gus, e0, e1, vTop) => {
    const n = X.length - 1, out = (m) => { const c = pol(clamp(m.x, X[1] + 0.03, X[n - 1] - 0.03), 34, 0.09); return m.clone().sub(c); };
    const P = rows.map((r) => r.map(([a, q, v], i) => vt(pol(X[i + 1], a, q), uv(reg, U[i + 1], v))));
    const G = gus && gus.map((r) => r.map(([a, q, v], i) => vt(pol(X[i + 1], a, q), uv(reg, U[i + 1], v))));
    const lay = (Q) => { for (let j = 0; j < Q.length - 1; j++) for (let i = 0; i < n - 2; i++) b.quad(g, out, Q[j][i], Q[j][i + 1], Q[j + 1][i + 1], Q[j + 1][i]); };
    lay(P); if (G) lay(G);
    for (const [i, k] of [[0, 0], [n - 2, n]]) {
      const lo = vt(pol(X[k], e0, 0.105), uv(reg, U[k], 0.03)), hi = vt(pol(X[k], e1, 0.105), uv(reg, U[k], vTop - 0.03));
      const c = P.map((r) => r[i]);
      b.tri(g, out, c[0], lo, c[1]); b.tri(g, out, c[1], lo, c[2]); b.tri(g, out, c[2], lo, hi); b.tri(g, out, c[2], hi, c[3]);
      if (G) b.tri(g, out, G[0][i], hi, G[1][i]); else b.tri(g, out, c[3], hi, c[4]);
    }
    return { P, G };
  };
  const row = (v, ...ar) => ar.map(([a, q]) => [a, q, v]);
  const L = pocket("lp", "long", LX, LU, [
    row(0, ...Array(6).fill([-8, 0.105])),
    row(0.045, [0, 0.146], [-2, 0.154], [-4, 0.159], [-5, 0.161], [-3, 0.156], [0, 0.146]),
    row(0.1, [27, 0.155], [22, 0.168], [16, 0.176], [14, 0.178], [20, 0.17], [27, 0.155]),
    row(0.148, [58, 0.146], [45, 0.157], [35, 0.165], [35, 0.166], [47, 0.156], [58, 0.146]),
  ], [
    row(0.16, [58, 0.146], [62, 0.144], [65, 0.14], [65, 0.14], [62, 0.144], [58, 0.146]),
    row(0.205, ...Array(6).fill([78, 0.105])),
  ], 7, 63, 0.205);
  // the burst: a dim trough between the sagging lip and the edge left standing
  const lip = L.P[3], top = L.G[0], tu = [0, 0.16, 0.38, 0.62, 0.84, 1];
  const deep = [0, 54, 48, 46, 52, 0].map((a, i) => a && vt(pol(LX[i + 1], a, i === 1 || i === 4 ? 0.124 : 0.113), uv("trough", tu[i], 0.5)));
  for (const [e, my] of [[lip, 0], [top, 1]]) {
    const q = e.map((s, i) => vt(s.p, uv("trough", tu[i], my))), g = "tr" + my;
    b.tri(g, radial, q[0], q[1], deep[1]); b.tri(g, radial, q[4], q[5], deep[4]);
    for (let i = 1; i < 4; i++) b.quad(g, radial, q[i], q[i + 1], deep[i + 1], deep[i]);
  }
  pocket("sp", "short", SX, SU, [
    row(0, [-6, 0.105], [-6, 0.105], [-6, 0.105]),
    row(0.042, [2, 0.137], [0, 0.144], [2, 0.137]),
    row(0.1, [33, 0.148], [32, 0.158], [33, 0.148]),
    row(0.16, [63, 0.137], [65, 0.143], [63, 0.137]),
    row(0.2, [74, 0.105], [74, 0.105], [74, 0.105]),
  ], null, 8, 60, 0.2);
  return b.mesh("bag", mat);
}

function strap(mat) {
  const b = new Build();
  const P = [[0.325, 0.095, 0.1058], [0.325, 0.045, 0.142], [0.308, 0.004, 0.186], [0.25, 0.001, 0.229], [0.145, 0.001, 0.254], [0.03, 0.001, 0.258],
    [-0.09, 0.001, 0.243], [-0.19, 0.001, 0.208], [-0.25, 0.004, 0.166], [-0.268, 0.045, 0.132], [-0.27, 0.092, 0.1055]].map((p) => V(...p));
  const nr = P.map((_, i) => (i === 0 || i === 10 ? V(0, 0.3, 1) : i === 1 || i === 9 ? V(0, 0.55, 0.85) : V(0, 1, 0)).normalize());
  const wd = [0.018, 0.018, 0.019, 0.031, 0.032, 0.032, 0.032, 0.031, 0.019, 0.018, 0.018];
  const th = [0, 0, 0, 0.02, 0.023, 0.023, 0.023, 0.02, 0, 0, 0];
  const st = P.map((p, i) => {
    const t = P[Math.min(10, i + 1)].clone().sub(P[Math.max(0, i - 1)]), w = t.cross(nr[i]).normalize().multiplyScalar(wd[i]);
    return { l: p.clone().add(w), r: p.clone().sub(w), c: p.clone().addScaledVector(nr[i], th[i]), n: nr[i] };
  });
  const len = [0]; for (let i = 3; i <= 8; i++) len.push(len[len.length - 1] + P[i].distanceTo(P[i - 1]));
  for (let i = 2; i < 8; i++) {
    const [u, v] = [len[i - 2] / len[6], len[i - 1] / len[6]], a = st[i], d = st[i + 1], q = (p, x, y) => vt(p, uv("pad", x, y));
    b.quad("p", V(0, 1, 0), q(a.l, u, 0), q(d.l, v, 0), q(d.c, v, 0.5), q(a.c, u, 0.5));
    b.quad("p", V(0, 1, 0), q(a.c, u, 0.5), q(d.c, v, 0.5), q(d.r, v, 1), q(a.r, u, 1));
    b.quad("u", V(0, -1, 0), q(a.l, u, 0), q(d.l, v, 0), q(d.r, v, 1), q(a.r, u, 1));
  }
  for (const [i, j, u, v] of [[0, 1, 0, 0.5], [1, 2, 0.5, 1], [10, 9, 0, 0.5], [9, 8, 0.5, 1]]) {
    const q = (p, x, y) => vt(p, uv("web", x, y));
    b.quad("w" + (i > 5), st[i].n, q(st[i].l, u, 0), q(st[j].l, v, 0), q(st[j].r, v, 1), q(st[i].r, u, 1));
  }
  return b.mesh("strap", mat);
}

// pts: shaft points, the last is where it enters the head; toe: which way the toe points
function club(name, mat, pts, toe, kind) {
  const b = new Build(); pts = pts.map(([x, y, z]) => V(x, H + y, z));
  const end = pts[pts.length - 1], s = end.clone().sub(pts[pts.length - 2]).normalize();
  const t = V(...toe); t.addScaledVector(s, -t.dot(s)).normalize();
  const f = s.clone().cross(t); // a left-handed set
  const hos = end.clone().addScaledVector(s, -0.055), line = [...pts.slice(0, -1), hos, end.clone().addScaledVector(s, 0.006)];
  const rr = line.map((_, i) => (i === line.length - 1 ? 0.0088 : 0.0062)), uu = line.map((_, i) => (i === 0 ? 0 : i === line.length - 1 ? 1 : i === line.length - 2 ? 0.76 : 0.5));
  const rings = line.map((p, i) => [0, 1, 2, 3].map((k) => {
    const a = (k * 2 * Math.PI) / 3 + 0.5; return vt(p.clone().addScaledVector(t, Math.cos(a) * rr[i]).addScaledVector(f, Math.sin(a) * rr[i]), uv("shaft", uu[i], k / 3));
  }));
  for (let i = 0; i < line.length - 1; i++) { const mid = line[i].clone().add(line[i + 1]).multiplyScalar(0.5); for (let k = 0; k < 3; k++) b.quad("s", (m) => { const d = m.clone().sub(mid); return d.addScaledVector(s, -d.dot(s)); }, rings[i][k], rings[i + 1][k], rings[i + 1][k + 1], rings[i][k + 1]); }
  // head frame: a runs heel to toe, h up from the sole, leaning 28 degrees to the shaft
  const A = t.clone().multiplyScalar(0.88).addScaledVector(s, 0.47), B = t.clone().multiplyScalar(0.47).addScaledVector(s, -0.88);
  const at = (a, h, n, a0, h0) => end.clone().addScaledVector(A, a - a0).addScaledVector(B, h - h0).addScaledVector(f, n);
  if (kind === "iron") {
    const o = [[-0.006, 0.006, 0.014], [0.042, 0, 0.017], [0.074, 0.006, 0.016], [0.084, 0.046, 0.006], [0.072, 0.058, 0.005], [0.01, 0.03, 0.006]];
    const F = o.map(([a, h]) => at(a, h, 0.008 - h * 0.35, 0.001, 0.02)), K = o.map(([a, h, d]) => at(a, h, 0.008 - h * 0.35 - d, 0.001, 0.02));
    const mid = at(0.04, 0.025, -0.005, 0.001, 0.02), out = (m) => m.clone().sub(mid);
    for (let k = 1; k < 5; k++) {
      b.tri("a", f, ...[0, k, k + 1].map((i) => vt(F[i], uv("face", o[i][0] + 0.008, o[i][1] + 0.003))));
      b.tri("b", f.clone().negate(), ...[0, k, k + 1].map((i) => vt(K[i], uv("back", o[i][0] + 0.008, o[i][1] + 0.003))));
    }
    for (let k = 0; k < 6; k++) { const j = (k + 1) % 6, u = k / 6, v = (k + 1) / 6; b.quad("r" + (k === 2 || k === 3 ? 2 : k), out, vt(F[k], uv("rim", u, 0)), vt(F[j], uv("rim", v, 0)), vt(K[j], uv("rim", v, 1)), vt(K[k], uv("rim", u, 1))); }
  } else {
    const o = [[-0.012, -0.002], [0.008, 0.03], [0.092, 0.031], [0.112, 0.004], [0.106, -0.035], [0.082, -0.064], [0.038, -0.063], [0.003, -0.037]];
    const R3 = [[0.053, 0.74, 0.25], [0.032, 1, 0.5], [0.003, 0.82, 0.76]], ca = 0.048, cn = -0.013;
    const g = R3.map(([h, k, v]) => Array.from({ length: 9 }, (_, i) => { const q = o[i % 8]; return vt(at(ca + (q[0] - ca) * k, h, cn + (q[1] - cn) * (i % 8 === 1 || i % 8 === 2 ? Math.max(k, 0.9) : k), 0.008, 0.042), uv("wood", i / 8, v)); }));
    const mid = at(ca, 0.028, cn, 0.008, 0.042), out = (m) => m.clone().sub(mid);
    for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) b.quad(i === 1 ? "wf" : "w", out, g[r][i], g[r][i + 1], g[r + 1][i + 1], g[r + 1][i]);
    for (let i = 0; i < 8; i++) b.tri("w", out, g[0][i], g[0][i + 1], vt(at(ca, 0.064, cn, 0.008, 0.042), uv("wood", (i + 0.5) / 8, 0)));
    for (let i = 1; i < 7; i++) b.tri("w", out, ...[0, i, i + 1].map((k) => vt(g[2][k].p, uv("sole", 0.046 + (o[k][0] - ca) * 0.68, 0.036 + (o[k][1] - cn) * 0.68))));
  }
  return b.mesh(name, mat);
}

export default function make() {
  const tex = paint(), base = { ...tex, normalScale: new THREE.Vector2(1, 1) };
  const cloth = new THREE.MeshStandardMaterial({ ...base, roughness: 0.92, metalness: 0 }); cloth.name = "canvas and vinyl";
  const web = cloth.clone(); web.side = THREE.DoubleSide; web.name = "strap";
  const steel = new THREE.MeshStandardMaterial({ ...base, roughness: 0.68, metalness: 0.3 }); steel.name = "steel";
  const g = new THREE.Group(); g.name = "golf bag";
  const bend = rad(20), k = 0.13;
  g.add(
    bag(cloth), strap(web),
    club("club_wood", steel, [[0.29, 0.007, 0.025], [0.64, 0.007, 0.05]], [0, -0.75, 0.66], "wood"),
    club("club_iron", steel, [[0.29, -0.087, 0.03], [0.53, -0.094, 0.034]], [0, 0.94, -0.22], "iron"),
    club("club_iron_bent", steel, [[0.29, 0.007, -0.04], [0.495, 0.007, -0.045], [0.495 + k * Math.cos(bend), 0.007 + k * Math.sin(bend), -0.048]], [0, 1, -0.4], "iron"),
  );
  // open end turned toward the viewer, then centred over the origin
  g.children.forEach((m) => { m.geometry.translate(-0.115, 0, -0.045); m.geometry.rotateY(rad(-15)); m.geometry.computeBoundingBox(); });
  return g;
}
