import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const TEX = 1024;
const R0 = [0, 0, 512, 512];        // tank body paint
const R1 = [512, 0, 512, 512];      // tubes, plates, forks
const R2 = [0, 512, 512, 512];      // pipe and funnel
const RUBBER = [512, 512, 512, 256];
const MESH = [640, 768, 256, 256];
const PATCH = [960, 780, 48, 48];   // cut end of the hose

// tank body numbers (metres)
const HW = 0.2, Y0 = 0.13, Y1 = 0.5, RAD = 0.05, HL = 0.31;

// ---------- small helpers ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const R = rng(20261209);
const rr = (a, b) => a + (b - a) * R();
const pick = (a) => a[(R() * a.length) | 0];
const gauss = () => (R() + R() + R() - 1.5) / 1.5;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};

function ringPoints(hw, y0, y1, r) {
  const k = Math.SQRT1_2, ym = (y0 + y1) / 2;
  const f = [
    [0, y1], [hw - r, y1], [hw - r + r * k, y1 - r + r * k], [hw, y1 - r], [hw, ym],
    [hw, y0 + r], [hw - r + r * k, y0 + r - r * k], [hw - r, y0], [0, y0],
  ];
  const b = [];
  for (let i = f.length - 2; i >= 1; i--) b.push([-f[i][0], f[i][1]]);
  return f.concat(b);
}
const NOMINAL = ringPoints(HW, Y0, Y1, RAD);
const U = (() => {
  const d = [0];
  for (let i = 1; i <= 16; i++) {
    const a = NOMINAL[i - 1], b = NOMINAL[i % 16];
    d.push(d[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1]));
  }
  return d.map((v) => v / d[16]);
})();
const uFront = (y) => U[4] + (U[5] - U[4]) * ((0.315 - y) / 0.135);

function mapUV(geo, rect, pad = 2) {
  const [rx, ry, rw, rh] = rect;
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = Math.min(1, Math.max(0, uv.getX(i))), v = Math.min(1, Math.max(0, uv.getY(i)));
    uv.setXY(i, (rx + pad + u * (rw - 2 * pad)) / TEX, 1 - (ry + pad + (1 - v) * (rh - 2 * pad)) / TEX);
  }
  return geo;
}

// ---------- painting ----------
const DARKR = ["#3b2314", "#4a2a17", "#5c3318", "#2e1b10"];
const MIDR = ["#7a4421", "#8b5a2b", "#6b3a1c"];
const ORNG = ["#b8641f", "#c97a35"];

function region(ctx, rect, fn) {
  const [x, y, w, h] = rect;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.translate(x, y);
  fn(ctx, w, h); ctx.restore();
}
function specks(ctx, w, h, n, cols, smin, smax, a) {
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = a * rr(0.4, 1); ctx.fillStyle = pick(cols);
    const s = rr(smin, smax);
    ctx.fillRect(R() * w, R() * h, s, s * rr(0.6, 1.4));
  }
  ctx.globalAlpha = 1;
}
function blots(ctx, w, h, n, cols, rmin, rmax, a) {
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = R() * h, r = rr(rmin, rmax), c = pick(cols);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
}
function rust(ctx, cx, cy, rad, n, sx = 1, sy = 1) {
  for (let i = 0; i < n; i++) {
    const a = R() * 6.283, d = Math.pow(R(), 0.7) * rad;
    const core = 1 - d / rad;
    ctx.globalAlpha = rr(0.08, 0.32);
    ctx.fillStyle = core > 0.5 ? pick(DARKR) : R() < 0.14 ? pick(ORNG) : pick(MIDR);
    const s = rr(1, 4);
    ctx.fillRect(cx + Math.cos(a) * d * sx, cy + Math.sin(a) * d * sy, s, s * rr(0.5, 1.5));
  }
  ctx.globalAlpha = 1;
}
function chip(ctx, x, y, s) {
  for (let i = 0; i < s * 3; i++) {
    const a = R() * 6.283, d = s * rr(0.9, 1.25);
    ctx.globalAlpha = 0.3; ctx.fillStyle = "#d9c9b2";
    ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, rr(1, 2.5), rr(1, 2));
  }
  ctx.globalAlpha = 1;
  rust(ctx, x, y, s, s * 6);
}
function streak(ctx, x, y, ang, len, wd, col, a) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(0.6, rgba(col, a * 0.5)); g.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, -wd / 2, len, wd);
  ctx.fillRect(0, -wd / 2 + rr(-1, 1), len * rr(0.4, 0.8), wd * 0.6);
  ctx.restore();
}
function scratches(ctx, w, h, n, lo, hi, ang0, spread) {
  ctx.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    const x = rr(lo, hi) * w, y = R() * h, a = ang0 + gauss() * spread, l = rr(6, 38);
    ctx.strokeStyle = R() < 0.6 ? "rgba(232,218,196,0.28)" : "rgba(28,18,12,0.4)";
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
  }
}
const RUSTC = ["#4a2a17", "#5c3318", "#7a4421", "#3b2314"];

function paintBody(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, w, 0);
  [[0, "#a8503f"], [0.1, "#9c4636"], [0.28, "#85332b"], [0.5, "#5a211c"], [0.72, "#7a2c25"], [0.9, "#9a4435"], [1, "#a8503f"]]
    .forEach(([s, c]) => g.addColorStop(s, c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  blots(ctx, w, h, 40, ["#c27c66", "#b86a55"], 30, 90, 0.22);
  blots(ctx, w, h, 60, ["#3a1d14", "#2c1a12", "#50301e"], 25, 80, 0.28);
  specks(ctx, w, h, 9000, ["#c88672", "#6f2b24", "#8f382d", "#4b1d19", "#a85a49", "#7c7064"], 1, 3.5, 0.4);

  // stencilled words, chipped
  const t = document.createElement("canvas"); t.width = w; t.height = h;
  const tc = t.getContext("2d");
  tc.translate(U[4] * w, h * 0.46); tc.rotate(-Math.PI / 2);
  tc.textAlign = "center"; tc.textBaseline = "middle"; tc.fillStyle = "#d8cfb4";
  tc.font = 'bold 40px Impact, "Arial Black", sans-serif'; tc.fillText("USED OIL", 0, -16);
  tc.font = 'bold 22px Impact, "Arial Black", sans-serif'; tc.fillText("NO WATER", 0, 22);
  tc.setTransform(1, 0, 0, 1, 0, 0);
  tc.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 1100; i++) { tc.globalAlpha = rr(0.4, 0.9); const s = rr(1, 5); tc.fillRect(R() * w, R() * h, s, s * rr(0.5, 2)); }
  for (let i = 0; i < 60; i++) { tc.globalAlpha = 0.8; const s = rr(6, 18); tc.fillRect(R() * w, R() * h, s, s * rr(0.4, 1.2)); }
  ctx.globalAlpha = 0.92; ctx.drawImage(t, 0, 0); ctx.globalAlpha = 1;

  // grime, heavy low down
  const gg = ctx.createLinearGradient(0, 0, w, 0);
  [[0, 0], [0.2, 0.02], [0.36, 0.3], [0.5, 0.62], [0.64, 0.3], [0.8, 0.02], [1, 0]]
    .forEach(([s, a]) => gg.addColorStop(s, `rgba(24,14,9,${a})`));
  ctx.fillStyle = gg; ctx.fillRect(0, 0, w, h);
  blots(ctx, w, h, 50, ["#2a1a10", "#3b2a1c"], 15, 55, 0.25);
  for (const y of [0, h]) {
    const eg = ctx.createLinearGradient(0, y, 0, y + (y ? -50 : 50));
    eg.addColorStop(0, "rgba(22,13,8,0.55)"); eg.addColorStop(1, "rgba(22,13,8,0)");
    ctx.fillStyle = eg; ctx.fillRect(0, y ? y - 50 : 0, w, 50);
  }

  // worn corners: bare steel and rust in a broken band
  const corners = [U[2] * w, U[6] * w, (1 - U[6]) * w, (1 - U[2]) * w];
  corners.forEach((cx, ci) => {
    const bottom = ci === 1 || ci === 2, wd = bottom ? 16 : 9;
    for (let k = 0; k < (bottom ? 2600 : 1500); k++) {
      const x = cx + gauss() * wd, y = R() * h;
      ctx.globalAlpha = rr(0.15, 0.5);
      ctx.fillStyle = R() < 0.35 ? pick(["#6e6a63", "#55504a", "#8a857b"]) : R() < 0.15 ? pick(ORNG) : pick(RUSTC);
      const s = rr(1, 3.4); ctx.fillRect(x, y, s, s * rr(0.6, 1.6));
    }
    ctx.globalAlpha = 1;
    for (let k = 0; k < (bottom ? 45 : 28); k++) chip(ctx, cx + gauss() * (wd + 6), R() * h, rr(4, 12));
    const dir = ci < 2 ? 0 : Math.PI;
    for (let k = 0; k < (bottom ? 60 : 80); k++) {
      streak(ctx, cx + gauss() * 4, R() * h, ci === 0 || ci === 1 ? 0 : Math.PI, rr(25, bottom ? 90 : 210), rr(1, 3.5), pick(RUSTC), rr(0.35, 0.65));
    }
  });
  // end edges
  for (const top of [true, false]) {
    for (let k = 0; k < 2400; k++) {
      const y = top ? Math.abs(gauss()) * 22 : h - Math.abs(gauss()) * 22;
      ctx.globalAlpha = rr(0.15, 0.5);
      ctx.fillStyle = R() < 0.3 ? pick(["#6e6a63", "#55504a"]) : R() < 0.12 ? pick(ORNG) : pick(RUSTC);
      const s = rr(1, 3.4); ctx.fillRect(R() * w, y, s, s * rr(0.6, 1.6));
    }
    ctx.globalAlpha = 1;
    for (let k = 0; k < 40; k++) chip(ctx, R() * w, top ? rr(0, 22) : h - rr(0, 22), rr(4, 11));
    for (let k = 0; k < 70; k++) streak(ctx, R() * w, top ? rr(10, 26) : h - rr(10, 26), top ? Math.PI / 2 : -Math.PI / 2, rr(20, 130), rr(1, 3), pick(RUSTC), rr(0.3, 0.6));
  }
  // rust under the tank where water sits
  for (let k = 0; k < 7; k++) rust(ctx, rr(0.38, 0.62) * w, R() * h, rr(20, 50), 600, 1, 1.4);
  // scattered chips, mostly low
  for (let k = 0; k < 70; k++) chip(ctx, rr(0.14, 0.78) * w, R() * h, rr(3, 9));
  // oil round the pipe's flange, running both ways
  const fx = (1 - 0.012) * w, fy = h * 0.5;
  for (const ox of [0, -w]) {
    for (let k = 0; k < 700; k++) {
      const a = R() * 6.283, d = Math.pow(R(), 0.8) * 44;
      ctx.globalAlpha = rr(0.25, 0.7); ctx.fillStyle = pick(["#07050a", "#0b0806", "#120d09"]);
      const s = rr(2, 6); ctx.fillRect(fx + ox + Math.cos(a) * d * 0.9, fy + Math.sin(a) * d * 1.3, s, s);
    }
    ctx.globalAlpha = 1;
    for (let k = 0; k < 26; k++) streak(ctx, fx + ox + rr(-6, 6), fy + rr(-45, 45), R() < 0.7 ? Math.PI : 0, rr(40, 200), rr(1.5, 5), "#080606", rr(0.5, 0.85));
  }
  // sticky stain round the drain
  const dx = uFront(0.22) * w, dy = (1 - 0.82) * h;
  for (let k = 0; k < 500; k++) {
    const a = R() * 6.283, d = Math.pow(R(), 0.8) * 34;
    ctx.globalAlpha = rr(0.2, 0.6); ctx.fillStyle = pick(["#120b07", "#2a1a0e", "#05040a"]);
    const s = rr(1.5, 5); ctx.fillRect(dx + Math.cos(a) * d, dy + Math.sin(a) * d * 1.2, s, s);
  }
  ctx.globalAlpha = 1;
  for (let k = 0; k < 14; k++) streak(ctx, dx + rr(-10, 10), dy + rr(-14, 14), 0, rr(30, 110), rr(1.5, 3.5), "#0b0705", 0.7);
  rust(ctx, dx, dy, 22, 300);
  // scratches and scuffs, mostly low, along the drag
  scratches(ctx, w, h, 220, 0.28, 0.74, Math.PI / 2, 0.35);
  scratches(ctx, w, h, 60, 0.0, 1.0, Math.PI / 2, 0.5);
  specks(ctx, w, h, 2500, ["#d9cdb8", "#2b1a12", "#8a7e6e"], 1, 2, 0.25);
}

function paintTube(ctx, w, h) {
  ctx.fillStyle = "#7c2e25"; ctx.fillRect(0, 0, w, h);
  blots(ctx, w, h, 40, ["#a85a49", "#b8705c"], 30, 90, 0.2);
  blots(ctx, w, h, 60, ["#3a1d14", "#2c1a12", "#50301e"], 25, 80, 0.3);
  specks(ctx, w, h, 9000, ["#c88672", "#6f2b24", "#8f382d", "#4b1d19", "#6e6a63", "#7c7064"], 1, 3.5, 0.4);
  for (let k = 0; k < 45; k++) rust(ctx, R() * w, R() * h, rr(14, 46), 450, 1.6, 1);
  for (let k = 0; k < 120; k++) chip(ctx, R() * w, R() * h, rr(3, 10));
  for (let k = 0; k < 120; k++) streak(ctx, R() * w, R() * h, 0, rr(30, 190), rr(1, 3), pick(RUSTC), rr(0.3, 0.6));
  scratches(ctx, w, h, 260, 0, 1, 0, 0.5);
  blots(ctx, w, h, 40, ["#1a100a"], 20, 60, 0.3);
  specks(ctx, w, h, 3000, ["#d9cdb8", "#2b1a12", "#8a7e6e"], 1, 2, 0.25);
}

function paintPipe(ctx, w, h, fv) {
  const Y = (f) => (1 - f) * h;
  // red paint gone dull, dark steel showing
  ctx.fillStyle = "#5a2a22"; ctx.fillRect(0, 0, w, h);
  blots(ctx, w, h, 60, ["#8a4636", "#3a2018", "#6a2e24", "#2a1a14"], 20, 70, 0.3);
  specks(ctx, w, h, 9000, ["#a05545", "#3d1c16", "#6e6a63", "#4b2a20", "#8a7e6e"], 1, 3.5, 0.4);
  // rust at the collar, the clamp, the lip
  for (const [fa, fb] of [[fv[1], fv[4]], [fv[8], fv[10]], [0, 0.04]]) {
    for (let k = 0; k < 4000; k++) {
      ctx.globalAlpha = rr(0.15, 0.5);
      ctx.fillStyle = R() < 0.1 ? pick(ORNG) : R() < 0.6 ? pick(RUSTC) : pick(MIDR);
      const y = Y(rr(fa, fb) + gauss() * 0.01), s = rr(1, 3.4);
      ctx.fillRect(R() * w, y, s, s * rr(0.6, 1.5));
    }
  }
  ctx.globalAlpha = 1;
  for (let k = 0; k < 90; k++) chip(ctx, R() * w, Y(rr(0, fv[9])), rr(3, 9));
  for (let k = 0; k < 90; k++) streak(ctx, R() * w, Y(rr(fv[1], fv[8])), Math.PI / 2, rr(25, 160), rr(1, 3), pick(RUSTC), rr(0.3, 0.55));
  // oil: thin low on the pipe, thick up at the funnel, black and pooled inside
  const og = ctx.createLinearGradient(0, h, 0, 0);
  og.addColorStop(0, "rgba(10,8,7,0.12)");
  og.addColorStop(fv[5], "rgba(10,8,7,0.45)");
  og.addColorStop(fv[7], "rgba(8,6,5,0.8)");
  og.addColorStop(fv[11], "rgba(6,5,5,0.94)");
  og.addColorStop(1, "rgba(5,4,4,0.98)");
  ctx.fillStyle = og; ctx.fillRect(0, 0, w, h);
  // runs down the pipe, dozens, some long
  for (let k = 0; k < 150; k++) {
    const f = rr(fv[5] * 0.5, fv[9]);
    streak(ctx, R() * w, Y(f), Math.PI / 2, rr(25, f > fv[5] ? 260 : 120), rr(1, 6), "#050403", rr(0.55, 0.95));
  }
  // bare, worn lip showing through the oil
  for (let k = 0; k < 1200; k++) {
    ctx.globalAlpha = rr(0.1, 0.4); ctx.fillStyle = pick(["#6e6a63", "#8a7e6e", "#4b4036"]);
    const s = rr(1, 2.6); ctx.fillRect(R() * w, Y(rr(fv[8], fv[10])), s, s);
  }
  ctx.globalAlpha = 1;
  // sheen on the oil
  for (let k = 0; k < 220; k++) {
    ctx.globalAlpha = rr(0.05, 0.18); ctx.fillStyle = pick(["#7d8aa0", "#9aa0a8", "#6c7a64"]);
    const s = rr(1, 4); ctx.fillRect(R() * w, Y(rr(fv[7], 1)), s * 2, s);
  }
  ctx.globalAlpha = 1;
  scratches(ctx, w, h, 100, 0, 1, Math.PI / 2, 0.4);
  specks(ctx, w, h, 2500, ["#2b1a12", "#8a7e6e", "#0a0806"], 1, 2, 0.3);
}

function paintRubber(ctx, w, h) {
  ctx.fillStyle = "#1c1815"; ctx.fillRect(0, 0, w, h);
  blots(ctx, w, h, 30, ["#4a443c", "#2a2420", "#5b5246"], 15, 50, 0.3);
  specks(ctx, w, h, 4500, ["#6d665c", "#0e0b09", "#3a342e", "#8a8174"], 1, 3, 0.4);
  ctx.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    const x = R() * w, y = R() * h, a = R() * 6.283, l = rr(8, 36);
    ctx.strokeStyle = "rgba(125,112,96,0.45)";
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
  }
  for (let k = 0; k < 12; k++) streak(ctx, R() * w, R() * h, Math.PI / 2, rr(20, 90), rr(2, 6), "#8a7e6e", 0.18);
  blots(ctx, w, h, 20, ["#0a0705"], 20, 50, 0.4);
}

function paintMesh(ctx, w, h) {
  ctx.fillStyle = "#0f0b09"; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < w; i += 10) {
    ctx.fillStyle = rgba(pick(["#6b4a2e", "#4c3a2a", "#7a5232", "#3b2a1c"]), 0.9);
    ctx.fillRect(i, 0, 2.5, h);
    ctx.fillStyle = rgba(pick(["#6b4a2e", "#4c3a2a", "#7a5232", "#3b2a1c"]), 0.9);
    ctx.fillRect(0, i, w, 2.5);
  }
  for (let k = 0; k < 14; k++) rust(ctx, R() * w, R() * h, rr(14, 40), 300);
  blots(ctx, w, h, 20, ["#050403"], 10, 40, 0.7);
  specks(ctx, w, h, 800, ["#9aa0a8", "#8a7e6e"], 1, 2, 0.15);
  // leaves and gunk caught on the screen
  for (let k = 0; k < 5; k++) {
    ctx.fillStyle = rgba(pick(["#2a2418", "#3a3020"]), 0.8);
    ctx.fillRect(rr(20, w - 40), rr(20, h - 40), rr(8, 22), rr(4, 10));
  }
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#222"; ctx.fillRect(0, 0, TEX, TEX);
  region(ctx, R0, (x, w, h) => paintBody(x, w, h));
  region(ctx, R1, (x, w, h) => paintTube(x, w, h));
  region(ctx, RUBBER, (x, w, h) => paintRubber(x, w, h));
  region(ctx, MESH, (x, w, h) => paintMesh(x, w, h));
  region(ctx, PATCH, (x, w, h) => {
    x.fillStyle = "#b9a98f"; x.beginPath(); x.arc(w / 2, h / 2, w / 2, 0, 6.283); x.fill();
    x.fillStyle = "#0c0a09"; x.beginPath(); x.arc(w / 2, h / 2, w * 0.3, 0, 6.283); x.fill();
  });
  return c;
}

// ---------- geometry ----------
function buildBody() {
  const xs = [[-HL, 0.028], [-0.295, 0.006], [-0.1, 0], [0, 0], [0.1, 0], [0.295, 0.006], [HL, 0.028]];
  const rings = xs.map(([, d]) => ringPoints(HW - d, Y0 + d, Y1 - d, RAD));
  const pos = [], uv = [], idx = [];
  rings.forEach((rg, s) => {
    const x = xs[s][0];
    for (let i = 0; i <= 16; i++) {
      let [z, y] = rg[i % 16];
      // a dent in the front, low down
      if (z > HW - 0.03) z -= 0.022 * Math.max(0, 1 - Math.abs(x - 0.02) / 0.16) * Math.max(0, 1 - Math.abs(y - 0.3) / 0.14);
      pos.push(x, y, z); uv.push(U[i], (x + HL) / (2 * HL));
    }
  });
  for (let s = 0; s < xs.length - 1; s++)
    for (let i = 0; i < 16; i++) {
      const a = s * 17 + i, b = a + 1, c = a + 17, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  const side = new THREE.BufferGeometry();
  side.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  side.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  side.setIndex(idx); side.computeVertexNormals(); mapUV(side, R0);
  const parts = [side];
  [0, xs.length - 1].forEach((s) => {
    const x = xs[s][0], rg = rings[s], ym = (Y0 + Y1) / 2;
    const p = [x, ym, 0], u = [0.25, 0.88], id = [];
    rg.forEach(([z, y]) => { p.push(x, y, z); u.push(0.25 + 0.18 * (z / HW), 0.88 + 0.08 * (y - ym) / ((Y1 - Y0) / 2)); });
    for (let i = 0; i < 16; i++) {
      const a = 1 + i, b = 1 + ((i + 1) % 16);
      if (s) id.push(0, a, b); else id.push(0, b, a);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2));
    g.setIndex(id); g.computeVertexNormals(); mapUV(g, R0);
    parts.push(g);
  });
  return mergeGeometries(parts);
}

function buildFunnel() {
  const P = [
    [0.032, 0.5], [0.032, 0.64], [0.043, 0.64], [0.043, 0.675], [0.032, 0.675], [0.032, 1.095],
    [0.05, 1.145], [0.125, 1.22], [0.2, 1.26], [0.206, 1.275], [0.194, 1.275], [0.19, 1.267],
    [0.125, 1.225], [0.055, 1.165], [0.03, 1.14], [0.0, 1.14],
  ];
  const cum = [0];
  for (let j = 1; j < P.length; j++) cum.push(cum[j - 1] + Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]));
  const fv = cum.map((c) => c / cum[cum.length - 1]);
  const g = new THREE.LatheGeometry(P.map(([r, y]) => new THREE.Vector2(r, y)), 16);
  const pos = g.attributes.position, uv = g.attributes.uv, n = P.length;
  for (let i = 0; i < pos.count; i++) {
    const col = Math.floor(i / n), j = i % n;
    uv.setXY(i, col / 16, fv[j]);
    // the rim is dented and bent down on one side
    const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i);
    const ang = Math.atan2(x, z), da = Math.abs(Math.atan2(Math.sin(ang - 1.0), Math.cos(ang - 1.0)));
    const dd = Math.max(0, 1 - da / 0.5), wy = Math.min(1, Math.max(0, (y - 1.225) / 0.05));
    if (dd > 0 && wy > 0) {
      const r = Math.hypot(x, z), k = (r - 0.018 * dd * wy) / (r || 1);
      pos.setXYZ(i, x * k, y - 0.03 * dd * wy, z * k);
    }
  }
  g.computeVertexNormals();
  mapUV(g, R2);
  return { g, fv };
}

function tube(pts, r, seg, rad, closed = false) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, "centripetal"), seg, r, rad, false);
}

// ---------- the model ----------
export default function make() {
  const cv = makeTexture();
  // pipe and funnel painted after we know the profile
  const { g: funnelGeo, fv } = buildFunnel();
  region(cv.getContext("2d"), R2, (x, w, h) => paintPipe(x, w, h, fv));
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mMain = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0.22, side: THREE.DoubleSide });
  const mGloss = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide });
  const mRubber = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });

  const root = new THREE.Group(), rig = new THREE.Group();
  root.add(rig);
  const add = (geo, mat, rect, x = 0, y = 0, z = 0, parent = rig) => {
    if (rect) mapUV(geo, rect, rect === PATCH ? 0 : 2);
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m;
  };

  add(buildBody(), mMain, null);
  // rails under the body
  for (const z of [-0.15, 0.15]) add(new THREE.BoxGeometry(0.56, 0.02, 0.04), mMain, R1, 0, 0.12, z);

  // castors, one gone
  const castor = (x, z, yaw) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; rig.add(g);
    add(new THREE.BoxGeometry(0.05, 0.01, 0.06), mMain, R1, 0, 0.105, 0, g);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.05, 0.058, 0.004), mMain, R1, 0, 0.066, s * 0.02, g);
    const w = add(new THREE.CylinderGeometry(0.04, 0.04, 0.026, 10), mRubber, RUBBER, 0, 0.04, 0, g);
    w.rotation.x = Math.PI / 2;
  };
  castor(-0.23, -0.15, 0.5); castor(0.23, -0.15, -0.35); castor(-0.23, 0.15, 0.1);
  {
    const g = new THREE.Group(); g.position.set(0.23, 0, 0.15); rig.add(g);
    const pl = add(new THREE.BoxGeometry(0.05, 0.01, 0.06), mMain, R1, 0, 0.105, 0, g); pl.rotation.z = 0.12;
    add(new THREE.CylinderGeometry(0.008, 0.01, 0.07, 6), mMain, R1, 0.004, 0.057, 0, g);
    const f = add(new THREE.BoxGeometry(0.05, 0.05, 0.004), mMain, R1, 0.02, 0.075, 0.02, g); f.rotation.z = 0.9;
  }

  // pipe, collar and funnel with the dent
  add(funnelGeo, mGloss, null, 0, 0, -0.015);
  const scr = new THREE.CircleGeometry(0.088, 16); scr.rotateX(-Math.PI / 2);
  scr.attributes.position.setY(0, -0.016);
  add(scr, mRubber, MESH, 0, 1.197, -0.015);
  add(new THREE.CylinderGeometry(0.06, 0.06, 0.014, 12), mMain, R1, 0, 0.507, -0.015);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + 0.4;
    add(new THREE.BoxGeometry(0.014, 0.012, 0.014), mMain, R1, Math.cos(a) * 0.047, 0.52, -0.015 + Math.sin(a) * 0.047);
  }
  // filler plug on top
  add(new THREE.CylinderGeometry(0.035, 0.04, 0.02, 10), mMain, R1, 0.2, 0.51, 0.08);

  // drain tap and the hose, cut short
  const tap = add(new THREE.CylinderGeometry(0.02, 0.02, 0.04, 8), mMain, R1, 0.2, 0.22, 0.205);
  tap.rotation.x = Math.PI / 2;
  const lever = add(new THREE.BoxGeometry(0.055, 0.01, 0.008), mMain, R1, 0.2, 0.25, 0.225); lever.rotation.z = 0.5;
  const hosePts = [[0.2, 0.22, 0.215], [0.2, 0.215, 0.238], [0.235, 0.2, 0.245], [0.262, 0.165, 0.245], [0.268, 0.125, 0.245]];
  add(tube(hosePts, 0.013, 6, 6), mRubber, RUBBER);
  const cap = new THREE.CircleGeometry(0.013, 8);
  const cm = add(cap, mRubber, PATCH, ...hosePts[4]);
  const tang = new THREE.Vector3(...hosePts[4]).sub(new THREE.Vector3(...hosePts[3])).normalize();
  cm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tang);

  // push handle, one leg bent in
  const handle = [
    [-0.29, 0.34, -0.15], [-0.34, 0.37, -0.15], [-0.35, 0.55, -0.15], [-0.35, 0.9, -0.15], [-0.34, 0.97, -0.1],
    [-0.34, 0.975, 0.0], [-0.34, 0.97, 0.1], [-0.33, 0.9, 0.15], [-0.3, 0.7, 0.16], [-0.335, 0.47, 0.15], [-0.29, 0.34, 0.15],
  ];
  add(tube(handle, 0.011, 13, 6), mMain, R1);
  const grip = add(new THREE.CylinderGeometry(0.016, 0.016, 0.17, 6), mRubber, RUBBER, -0.34, 0.975, 0);
  grip.rotation.x = Math.PI / 2;

  // the missing castor lets that corner drop: it sits tilted
  const axis = new THREE.Vector3(-0.838, 0, 0.546).normalize();
  rig.quaternion.setFromAxisAngle(axis, -0.0877);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  rig.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  root.name = "waste oil tank";
  return root;
}
