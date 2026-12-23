import * as THREE from "three";

// Baseline of the waste oil tank: a low red box on castors, one gone, with a tall pipe and an oily funnel.
// The same painting, dents, tilt and bent handle, on fewer corners. Metres. Y up, the front faces +Z.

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
let R = rng(20261209); // started again for every build, so each is painted alike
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

/* ---------------------------------------------------------------- small parts: rings of corners */
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Collects triangles for one part. rect: the patch of the texture, [x, y, w, h], a piece is painted from.
function builder(size) {
  const pos = [], nrm = [], uv = [], idx = [];
  const add = (p, n, u, v) => { pos.push(p.x, p.y, p.z); nrm.push(n.x, n.y, n.z); uv.push(u, v); return pos.length / 3 - 1; };
  const px = ([x, y, w, h], u, v) => [(x + 2 + u * (w - 4)) / size, 1 - (y + 2 + (1 - v) * (h - 4)) / size];
  // a ring: n corners round centre c, on axes a and b (a x b points along the part)
  const ring = (c, a, b, r, n, turn = 0) => Array.from({ length: n }, (_, i) => {
    const t = ((i + turn) / n) * Math.PI * 2;
    return c.clone().addScaledVector(a, Math.cos(t) * r).addScaledVector(b, Math.sin(t) * r);
  });
  // the skin between rings, first to last. lean: how far each corner's normal turns to its own flat face
  const skin = (rings, rect, { lean = 0.25, vs, hard = false, along = false } = {}) => {
    const n = rings[0].length, mid = rings.map((r) => r.reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(1 / n));
    const at = (k, i) => rings[k][i % n];
    const faceN = (k, i) => {
      const d1 = at(k + 1, i + 1).clone().sub(at(k, i)), d2 = at(k + 1, i).clone().sub(at(k, i + 1)), f = d1.cross(d2).normalize();
      const out = at(k, i).clone().add(at(k + 1, i + 1)).sub(mid[k]).sub(mid[k + 1]);
      return f.dot(out) < 0 ? f.negate() : f;
    };
    const K = rings.length - 1, F = Array.from({ length: K }, (_, k) => Array.from({ length: n }, (_, i) => faceN(k, i)));
    for (let k = 0; k < K; k++) for (let i = 0; i < n; i++) {
      const c = [[k, 0], [k, 1], [k + 1, 0], [k + 1, 1]].map(([kk, e]) => {
        const s = V(0, 0, 0);
        for (const q of hard ? [k] : [kk - 1, kk]) if (q >= 0 && q < K) s.add(F[q][(i + e) % n]).add(F[q][(i + e + n - 1) % n]);
        s.normalize().multiplyScalar(1 - lean).addScaledVector(F[k][i], lean).normalize();
        const v = vs ? vs[kk] : 1 - kk / K;
        return add(at(kk, i + e), s, ...(along ? px(rect, 1 - v, (i + e) / n) : px(rect, (i + e) / n, v)));
      });
      quad(c, F[k][i]);
    }
  };
  const P = (i) => V(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  const tri = (a, b, c, out) => {
    const A = P(a), f = P(b).sub(A).cross(P(c).sub(A));
    f.dot(out) < 0 ? idx.push(a, c, b) : idx.push(a, b, c);
  };
  const quad = ([a, b, c, d], out) => { tri(a, b, c, out); tri(b, d, c, out); };
  // a flat face over a ring, n - 2 triangles, painted as a disc from the middle of the patch
  const cap = (r, out, rect, size = 0.94) => {
    const n = r.length, m = r.reduce((s, p) => s.add(p), V(0, 0, 0)).multiplyScalar(1 / n), o = out.clone().normalize();
    const a = r[0].clone().sub(m), R0 = a.length(); a.normalize(); const b = o.clone().cross(a);
    const ids = r.map((p) => { const d = p.clone().sub(m); return add(p, o, ...px(rect, 0.5 + (d.dot(a) / R0) * 0.5 * size, 0.5 + (d.dot(b) / R0) * 0.5 * size)); });
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { tri(ids[lo], ids[lo + 1], ids[hi], o); lo++; if (hi - lo > 1) { tri(ids[lo], ids[hi - 1], ids[hi], o); hi--; } }
  };
  // one flat four-cornered face, centre c, half its width a and half its height b
  const plate = (c, a, b, out, rect, uv = [0, 0, 1, 1]) => {
    const n = out.clone().normalize(), at = (i, j) => add(c.clone().addScaledVector(a, i).addScaledVector(b, j), n, ...px(rect, i < 0 ? uv[0] : uv[2], j < 0 ? uv[1] : uv[3]));
    quad([at(-1, -1), at(1, -1), at(-1, 1), at(1, 1)], n);
  };
  // the named faces of a box: +x -x +y -y +z -z, on its own axes
  const box = (c, [w, h, d], faces, rect, m = new THREE.Matrix4()) => {
    const [a, b, e] = [X, Y, Z].map((v) => v.clone().transformDirection(m));
    for (const f of faces.split(" ")) {
      const s = f[0] === "+" ? 1 : -1, [o, u, v, k, p, q] = f[1] === "x" ? [a, e, b, w, d, h] : f[1] === "y" ? [b, a, e, h, w, d] : [e, a, b, d, w, h];
      plate(c.clone().addScaledVector(o, (s * k) / 2), u.clone().multiplyScalar(p / 2), v.clone().multiplyScalar(q / 2), o.clone().multiplyScalar(s), rect);
    }
  };
  // a tube through points, its rings cut on the slant at each bend. ref: a direction the first corner leans to
  const tube = (pts, r, n, rect, { ref = X, turn = 0, lean = 0.3 } = {}) => {
    const rings = pts.map((p, k) => {
      const d0 = p.clone().sub(pts[Math.max(k - 1, 0)]).normalize(), d1 = pts[Math.min(k + 1, pts.length - 1)].clone().sub(p).normalize();
      const din = k ? d0 : d1, mid = d0.clone().add(d1).normalize(), a = ref.clone().addScaledVector(din, -ref.dot(din)).normalize(), b = din.clone().cross(a);
      return ring(p, a, b, r, n, turn).map((q) => q.addScaledVector(din, -q.clone().sub(p).dot(mid) / din.dot(mid)));
    });
    const len = pts.map((p, k) => (k ? p.distanceTo(pts[k - 1]) : 0)); for (let k = 1; k < len.length; k++) len[k] += len[k - 1];
    skin(rings, rect, { lean, along: true, vs: len.map((l) => 1 - l / len[len.length - 1]) });
    return rings;
  };
  const mesh = (name, mat) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.name = name; return m;
  };
  return { add, px, ring, skin, cap, tri, quad, plate, box, tube, mesh };
}
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);

/* ---------------------------------------------------------------- the body */
function buildBody(B) {
  // the detailed body's seven rings of 16, kept to read its smooth normals and its dent
  const xs = [[-HL, 0.028], [-0.295, 0.006], [-0.1, 0], [0, 0], [0.1, 0], [0.295, 0.006], [HL, 0.028]], pos = [], idx = [];
  const at = (x, d, i) => {
    let [z, y] = ringPoints(HW - d, Y0 + d, Y1 - d, RAD)[i];
    if (z > HW - 0.03) z -= 0.022 * Math.max(0, 1 - Math.abs(x - 0.02) / 0.16) * Math.max(0, 1 - Math.abs(y - 0.3) / 0.14);
    return V(x, y, z);
  };
  for (const [x, d] of xs) for (let i = 0; i < 16; i++) pos.push(...at(x, d, i).toArray());
  for (let s = 0; s < 6; s++) for (let i = 0; i < 16; i++) { const a = s * 16 + i, b = s * 16 + (i + 1) % 16; idx.push(a, b, a + 16, b, b + 16, a + 16); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const nrm = (s, i) => V(0, 0, 0).fromBufferAttribute(g.attributes.normal, s * 16 + (i % 16));

  // twelve corners round, two pieces to each rounded edge; the texture's join runs under the tank
  const COL = [7, 9, 10, 11, 13, 14, 15, 1, 2, 3, 5, 6, 7], uAt = (i, k) => (k === 12 ? 1 : U[i] - U[7] + (i < 7 ? 1 : 0));
  const uv = (u, x) => B.px(R0, u, (x + HL) / (2 * HL));
  const rows = [[-HL, 0.028, 0], [-0.295, 0.003, 1], [0.295, 0.003, 5], [HL, 0.028, 6]];
  const grid = rows.map(([x, d, s]) => COL.map((i, k) => B.add(at(x, d, i), nrm(s, i), ...uv(uAt(i, k), x))));
  for (let r = 0; r < 3; r++) for (let k = 0; k < 12; k++) {
    const out = nrm(r === 0 ? 0 : r === 1 ? 3 : 6, COL[k]).add(nrm(r === 0 ? 0 : r === 1 ? 3 : 6, COL[k + 1]));
    const [a, b, c, d] = [grid[r][k], grid[r][k + 1], grid[r + 1][k], grid[r + 1][k + 1]];
    if (r === 1 && COL[k] === 3) { // the front, with three corners in the dent
      const [L, C, Q] = [[-0.1, 2], [0, 3], [0.1, 4]].map(([x, s]) => B.add(at(x, 0, 4), nrm(s, 4), ...uv(uAt(4, 9), x)));
      for (const t of [[a, b, L], [a, L, C], [L, b, C], [a, C, c], [b, d, C], [c, C, Q], [C, d, Q], [c, Q, d]]) B.tri(...t, Z);
    } else B.quad([a, b, c, d], out);
  }
  for (const [r, side] of [[0, -1], [3, 1]]) {
    const o = V(side, 0, 0), x = rows[r][0], ids = COL.slice(0, 12).map((i) => {
      const p = at(x, rows[r][1], i);
      return B.add(p, o, ...B.px(R0, 0.25 + 0.18 * (p.z / HW) - U[7] + 1, 0.88 + (0.08 * (p.y - (Y0 + Y1) / 2)) / ((Y1 - Y0) / 2)));
    });
    let lo = 0, hi = 11;
    while (hi - lo > 1) { B.tri(ids[lo], ids[lo + 1], ids[hi], o); lo++; if (hi - lo > 1) { B.tri(ids[lo], ids[hi - 1], ids[hi], o); hi--; } }
  }
  // rails: their upper side is hidden, the outer edge drawn up to meet the tank's round corner
  for (const s of [-1, 1]) {
    B.box(V(0, 0.12, s * 0.15), [0.56, 0.02, 0.04], `-y +x -x ${s > 0 ? "-z" : "+z"}`, R1);
    B.plate(V(0, 0.123, s * 0.17), V(0.28, 0, 0), V(0, 0.013, 0), V(0, 0, s), R1);
  }
}

/* ---------------------------------------------------------------- pipe and funnel */
// The detailed profile, for the painting's heights and the smooth normals
const PROFILE = [
  [0.032, 0.5], [0.032, 0.64], [0.043, 0.64], [0.043, 0.675], [0.032, 0.675], [0.032, 1.095],
  [0.05, 1.145], [0.125, 1.22], [0.2, 1.26], [0.206, 1.275], [0.194, 1.275], [0.19, 1.267],
  [0.125, 1.225], [0.055, 1.165], [0.03, 1.14], [0.0, 1.14],
];
const FV = (() => {
  const c = [0];
  for (let j = 1; j < PROFILE.length; j++) c.push(c[j - 1] + Math.hypot(PROFILE[j][0] - PROFILE[j - 1][0], PROFILE[j][1] - PROFILE[j - 1][1]));
  return c.map((v) => v / c[c.length - 1]);
})();
// the rim is dented and bent down on one side
function funnelDent(p) {
  const ang = Math.atan2(p.x, p.z), da = Math.abs(Math.atan2(Math.sin(ang - 1.0), Math.cos(ang - 1.0)));
  const dd = Math.max(0, 1 - da / 0.5), wy = Math.min(1, Math.max(0, (p.y - 1.225) / 0.05)), r = Math.hypot(p.x, p.z);
  const k = (r - 0.018 * dd * wy) / (r || 1);
  return V(p.x * k, p.y - 0.03 * dd * wy, p.z * k);
}
function buildFunnel(B, S, under) {
  const src = new THREE.LatheGeometry(PROFILE.map(([r, y]) => new THREE.Vector2(r, y)), 16), sp = src.attributes.position, n = PROFILE.length;
  for (let i = 0; i < sp.count; i++) { const q = funnelDent(V(0, 0, 0).fromBufferAttribute(sp, i)); sp.setXYZ(i, q.x, q.y, q.z); }
  src.computeVertexNormals();
  const nAt = (c, j) => { const f = (cc) => V(0, 0, 0).fromBufferAttribute(src.attributes.normal, cc * n + j); return c % 16 ? f(c) : f(0).add(f(16)); };
  // a row of the funnel: every step-th of 16 columns, its normals and painting read from the detailed rows js
  const nrm = [];
  const row = (r, y, js, step) => Array.from({ length: 16 / step + 1 }, (_, k) => {
    const c = k * step, t = (c / 16) * Math.PI * 2, v = V(0, 0, 0);
    for (const j of js) v.add(nAt(c, j)); v.normalize();
    const id = B.add(funnelDent(V(r * Math.sin(t), y, r * Math.cos(t))), v, ...B.px(R2, c / 16, js.reduce((s, j) => s + FV[j], 0) / js.length));
    nrm[id] = v; return id;
  });
  const tri = (a, b, c) => B.tri(a, b, c, nrm[a].clone().add(nrm[b]).add(nrm[c]));
  const same = (a, b) => { for (let k = 0; k < a.length - 1; k++) { tri(a[k], a[k + 1], b[k]); tri(a[k + 1], b[k + 1], b[k]); } };
  const halve = (a, b) => { for (let k = 0; k < b.length - 1; k++) { tri(a[2 * k], a[2 * k + 1], b[k]); tri(a[2 * k + 1], b[k + 1], b[k]); tri(a[2 * k + 1], a[2 * k + 2], b[k + 1]); } };
  const foot = row(0.0326, 0.513, [0], 2), top = row(0.0326, 1.095, [5], 2), neck = row(0.0505, 1.145, [6], 2), bowl = row(0.125, 1.22, [7], 1);
  // the rolled rim: under it, its widest line, its inner lip ("under" has the widest line and the lip alone)
  const lip = under ? [0.198, 1.275] : [0.194, 1.275];
  const rim = under ? [row(0.2055, 1.265, [8, 9], 1)] : [row(0.2, 1.26, [8], 1), row(0.206, 1.274, [9], 1)];
  same(foot, top); same(top, neck); halve(bowl, neck);
  [bowl, ...rim, row(...lip, [10], 1)].forEach((r, i, all) => i && same(all[i - 1], r));
  // inside, straight from the lip to the screen; nothing under the screen can be seen
  const a = row(...lip, [10, 11], 1), b = row(0.088, 1.197, [12, 13], 1), m = row(0.125, 1.2255, [12], 1);
  // at the dent two more corners hold the inner wall up, or the outer one comes through it
  same(a.slice(0, 2), b.slice(0, 2)); same(a.slice(4), b.slice(4));
  for (const t of [[a[1], a[2], m[2]], [a[1], m[2], b[1]], [m[2], b[2], b[1]], [a[2], a[3], m[3]], [a[2], m[3], m[2]], [m[2], m[3], b[2]], [m[3], b[3], b[2]], [a[3], a[4], m[3]], [m[3], a[4], b[4]], [m[3], b[4], b[3]]]) tri(...t);
  // the screen, sagging in the middle
  const c = S.add(V(0, 1.181, 0), Y, ...S.px(MESH, 0.5, 0.5));
  const ids = Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return S.add(V(0.088 * Math.sin(t), 1.197, 0.088 * Math.cos(t)), Y, ...S.px(MESH, 0.5 + 0.5 * Math.sin(t), 0.5 - 0.5 * Math.cos(t))); });
  ids.forEach((id, i) => S.tri(id, ids[(i + 1) % 16], c, Y));
}

export default function make(step) {
  const under = step === "under";
  R = rng(20261209);
  const cv = makeTexture(), cx = cv.getContext("2d");
  region(cx, R2, (x, w, h) => paintPipe(x, w, h, FV));
  // the body's painting, moved round so its join runs under the tank and not along the top
  {
    const t = document.createElement("canvas"); t.width = 508; t.height = 512;
    const tc = t.getContext("2d"), d = U[7] * 508;
    tc.drawImage(cv, 2, 0, 508, 512, -d, 0, 508, 512); tc.drawImage(cv, 2, 0, 508, 512, 508 - d, 0, 508, 512);
    cx.drawImage(t, 0, 0, 2, 512, 510, 0, 2, 512); cx.drawImage(t, 506, 0, 2, 512, 0, 0, 2, 512); cx.drawImage(t, 2, 0);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mMain = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0.22, side: THREE.DoubleSide });
  const mGloss = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.2, side: THREE.DoubleSide });
  const mRubber = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0, side: THREE.DoubleSide });

  const root = new THREE.Group(), rig = new THREE.Group();
  root.name = "waste oil tank baseline"; rig.name = "tilted";
  root.add(rig);
  // the missing castor lets that corner drop: the detailed model's tilt and place
  rig.quaternion.set(0.03672791460030099, 0, -0.023930120968692535, 0.9990387427920585);
  rig.position.set(0.00616, 0.00334, -0.04697);
  const part = (name, mat, fn) => { const b = builder(TEX); fn(b); rig.add(b.mesh(name, mat)); };
  // a round piece on the axis up, from c, h long
  const drum = (b, c, up, r, h, n, rect, { r1 = r, top = true, foot = false, turn = 0.5, lean = 0.2 } = {}) => {
    const a = Math.abs(up.y) > 0.9 ? Z : Y, e = up.clone().cross(a).normalize(), f = e.clone().cross(up).normalize();
    const lo = b.ring(c, f, e, r, n, turn), hi = b.ring(c.clone().addScaledVector(up, h), f, e, r1, n, turn);
    b.skin([hi, lo], rect, { lean });
    if (top) b.cap(hi, up, rect);
    if (foot) b.cap(lo, up.clone().negate(), rect);
  };

  part("tank", mMain, buildBody);

  /* castors, one gone */
  const castor = (name, x, z, yaw) => {
    const q = new THREE.Matrix4().makeRotationY(yaw), at = (a, y, c) => V(a, y, c).applyMatrix4(q).add(V(x, 0, z));
    part(name, mMain, (b) => {
      b.box(at(0, 0.105, 0), [0.05, 0.01, 0.06], "+x -x +z -z -y", R1, q);
      for (const s of [-1, 1]) b.box(at(0, 0.0685, s * 0.02), [0.05, 0.063, 0.004], `+x -x ${s > 0 ? "+z" : "-z"}`, R1, q);
    });
    part(`${name} wheel`, mRubber, (b) => drum(b, at(0, 0.04, -0.013), Z.clone().transformDirection(q), 0.0403, 0.026, WHEEL, RUBBER, { foot: true, turn: 0.5 }));
  };
  const WHEEL = 9;
  castor("back left castor", -0.23, -0.15, 0.5); castor("back right castor", 0.23, -0.15, -0.35); castor("front left castor", -0.23, 0.15, 0.1);
  part("broken castor", mMain, (b) => {
    b.box(V(0.23, 0.105, 0.15), [0.05, 0.01, 0.06], "+x -x +z -z -y", R1, new THREE.Matrix4().makeRotationZ(0.12));
    drum(b, V(0.234, 0.022, 0.15), Y, 0.0125, 0.08, 3, R1, { r1: 0.01, top: false, foot: true });
    b.box(V(0.25, 0.075, 0.17), [0.05, 0.05, 0.004], "+z +x -y", R1, new THREE.Matrix4().makeRotationZ(0.9));
  });

  /* pipe, funnel and screen */
  const s = builder(TEX);
  part("funnel", mGloss, (b) => buildFunnel(b, s, under));
  rig.add(s.mesh("screen", mRubber));
  for (const nm of ["funnel", "screen"]) rig.getObjectByName(nm).position.z = -0.015;
  part("collar", mGloss, (b) => {
    const at = (y, r) => b.ring(V(0, y, -0.015), Z, X, r, 8, 0), v = (j) => FV[j];
    b.skin([at(0.675, 0.0438), at(0.64, 0.0438)], R2, { lean: 0.2, vs: [v(3), v(2)] });
    for (const [y, o] of [[0.675, Y], [0.64, Y.clone().negate()]]) b.cap(at(y, 0.0438), o, COLLAR);
  });
  part("flange", mMain, (b) => {
    drum(b, V(0, 0.499, -0.015), Y, 0.0605, 0.015, 10, R1);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      b.box(V(Math.cos(a) * 0.047, 0.52, -0.015 + Math.sin(a) * 0.047), [0.014, 0.012, 0.014], ["+y +z -z +x", "+y +x -x +z", "+y +z -z -x", "+y +x -x -z"][i], R1);
    }
  });
  part("filler cap", mMain, (b) => drum(b, V(0.2, 0.499, 0.08), Y, 0.04, 0.021, 9, R1, { r1: 0.0355 }));

  /* drain tap and the hose, cut short */
  part("drain tap", mMain, (b) => {
    drum(b, V(0.2, 0.22, 0.194), Z, 0.0205, 0.031, 7, R1);
    b.box(V(0.2, 0.25, 0.225), [0.055, 0.01, 0.008], "+x -x +y -y +z", R1, new THREE.Matrix4().makeRotationZ(0.5));
  });
  part("drain hose", mRubber, (b) => {
    const pts = [[0.2, 0.22, 0.222], [0.201, 0.2145, 0.2405], [0.242, 0.195, 0.246], [0.2625, 0.163, 0.245], [0.268, 0.125, 0.245]].map((p) => V(...p));
    const rs = b.tube(pts, 0.0137, 5, RUBBER, { ref: V(1, 1, 0).normalize() });
    b.cap(rs[4], pts[4].clone().sub(pts[3]), PATCH, 1);
  });

  /* push handle, one leg bent in; the grip hides the bar's middle */
  part("push handle", mMain, (b) => {
    const legs = [
      [[-0.29, 0.34, -0.15], [-0.353, 0.43, -0.15], [-0.353, 0.785, -0.16], [-0.35, 0.905, -0.149], [-0.339, 0.978, -0.066]],
      [[-0.341, 0.978, 0.055], [-0.333, 0.918, 0.143], [-0.312, 0.804, 0.161], [-0.3, 0.687, 0.16], [-0.323, 0.569, 0.155], [-0.333, 0.452, 0.15], [-0.29, 0.34, 0.15]],
    ];
    for (const l of legs) b.tube(l.map((p) => V(...p)), 0.0128, 3, R1, { ref: X, lean: 0.35 });
  });
  part("grip", mRubber, (b) => drum(b, V(-0.34, 0.975, -0.085), Z, 0.0165, 0.17, 6, RUBBER, { foot: true, turn: 0 }));
  return root;
}
const COLLAR = [R2[0], R2[1] + 512 * (1 - FV[4]) - 4, 512, 40]; // the rusty band the collar is painted from
