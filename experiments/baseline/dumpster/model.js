// Dumpster baseline: the dumpster from experiments/scout/dumpster in as few triangles as look the same at 3 m.
// make() is the baseline, make("under") one step too far. Metres, Y up, front +Z.
// The painting is the detailed model's own. The dents live in a normal map, baked from its dented walls.
import * as THREE from "three";

const AT = 2048, PPM = 560;

// Atlas regions. (a, b) are metric: a across (x or z), b = y (or local z for lids).
// sa = +1/-1 says which way a runs along the picture as seen from outside.
const REG = {
  front: { x: 0, y: 0, w: 1030, h: 600, aL: -0.92, sa: 1, bB: 0.08 },
  back: { x: 1040, y: 0, w: 1008, h: 780, aL: 0.9, sa: -1, bB: 0.08 },
  left: { x: 0, y: 610, w: 740, h: 780, aL: -0.66, sa: 1, bB: 0.08 },
  right: { x: 750, y: 790, w: 740, h: 780, aL: 0.66, sa: -1, bB: 0.08 },
  lidTop: { x: 1500, y: 790, w: 540, h: 780, aL: 0.47, sa: -1, bB: -0.01 },
  lidUnder: { x: 1010, y: 1580, w: 520, h: 420, aL: -0.47, sa: 1, bB: -0.01, pa: 553, pb: 304 },
  lidEdge: { x: 1010, y: 2004, w: 520, h: 44 },
  interior: { x: 0, y: 1580, w: 1000, h: 468 },
  rail: { x: 1540, y: 1580, w: 500, h: 80 },
  pocket: { x: 1540, y: 1670, w: 500, h: 140 },
  gen: { x: 1540, y: 1820, w: 500, h: 228 },
};
const pxy = (Rg, a, b) => [
  Rg.x + (a - Rg.aL) * Rg.sa * (Rg.pa || PPM),
  Rg.y + Rg.h - (b - Rg.bB) * (Rg.pb || PPM),
];
const ruv = (Rg, fu, fv) => [(Rg.x + fu * Rg.w) / AT, 1 - (Rg.y + (1 - fv) * Rg.h) / AT];

// ------------------------------- helpers ----------------------------------
function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function mkCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w; c.height = h; return c;
  }
  return new OffscreenCanvas(w, h);
}
const rgb = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
function soft(g, x, y, rad, c, a) {
  const gr = g.createRadialGradient(x, y, 0, x, y, rad);
  gr.addColorStop(0, rgba(c, a)); gr.addColorStop(1, rgba(c, 0));
  g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
}
function dot(g, x, y, s, c, a) { g.fillStyle = rgba(c, a); g.fillRect(x, y, s, s); }
function disc(g, x, y, s, c, a) { g.fillStyle = rgba(c, a); g.beginPath(); g.arc(x, y, s, 0, 6.2832); g.fill(); }
function blobPts(x, y, rad, r, n = 10, irr = 0.45) {
  const p = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832 + (r() - 0.5) * 0.4, k = rad * (1 - irr + r() * irr * 1.6);
    p.push([x + Math.cos(a) * k, y + Math.sin(a) * k * (0.7 + r() * 0.5)]);
  }
  return p;
}
function pathPts(g, p) { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); g.closePath(); }
function nzf(r) {
  const p = [r() * 6.28, r() * 6.28, r() * 6.28], f = [0.02 + r() * 0.02, 0.07 + r() * 0.05, 0.21 + r() * 0.1];
  return (t) => (Math.sin(t * f[0] + p[0]) * 0.5 + Math.sin(t * f[1] + p[1]) * 0.3 + Math.sin(t * f[2] + p[2]) * 0.2) * 0.5 + 0.5;
}
function edgesOf(poly) {
  const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
  return poly.map((A, i) => {
    const B = poly[(i + 1) % poly.length], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
    let nx = -dy / L, ny = dx / L;
    if ((cx - A[0]) * nx + (cy - A[1]) * ny < 0) { nx = -nx; ny = -ny; }
    const kind = ny < -0.7 ? "bottom" : ny > 0.7 ? "top" : "side";
    return { A, B, L, tx: dx / L, ty: dy / L, nx, ny, kind };
  });
}

// rust palette: dark brown heart, mid brown, broken orange flecks
const RUST_D = [54, 28, 12], RUST_M = [98, 52, 22], RUST_O = [170, 86, 30], STEEL = [138, 130, 118];

function rustPatch(g, x, y, rad, r, dens = 1) {
  const n = Math.floor(rad * rad * 0.07 * dens) + 12;
  for (let i = 0; i < n; i++) {
    const a = r() * 6.2832, d = Math.min(rad * 1.5, rad * Math.sqrt(-2 * Math.log(r() + 1e-6)) * 0.42), t = d / rad;
    const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * 0.85;
    const sz = 1.2 + r() * (5 - 3 * Math.min(t, 1));
    disc(g, px, py, sz, t < 0.55 ? RUST_D : RUST_M, 0.1 + r() * 0.2);
    if (r() < 0.05 + 0.1 * t) dot(g, px, py, 1 + r() * 2, RUST_O, 0.3 + r() * 0.35);
    if (r() < 0.12) dot(g, px, py, 1, [12, 8, 4], 0.6);
  }
}
function rustRun(g, x, y, len, r, w0) {
  let cx = x, cy = y; const a0 = 0.16 + r() * 0.22, steps = Math.floor(len / 2);
  for (let s = 0; s < steps; s++) {
    const t = s / steps, w = Math.max(0.8, w0 * (1 - 0.75 * t)), a = a0 * Math.pow(1 - t, 1.3);
    cx += (r() - 0.5) * 0.7; cy += 2;
    g.fillStyle = rgba(r() < 0.1 ? RUST_M : RUST_D, a); g.fillRect(cx - w / 2, cy, w, 2.4);
  }
  if (r() < 0.5) disc(g, cx, cy, 1.5 + r() * 2, RUST_D, a0 * 0.35);
}
function scratch(g, x, y, len, ang, c, a, w) {
  g.strokeStyle = rgba(c, a); g.lineWidth = w; g.beginPath(); g.moveTo(x, y);
  g.lineTo(x + Math.cos(ang) * len * 0.5 + 0.6, y + Math.sin(ang) * len * 0.5);
  g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); g.stroke();
}
function stencil(g, txt, x, y, size, c, a, sp = 0, align = "left") {
  g.font = `bold ${size}px sans-serif`; g.textBaseline = "middle"; g.textAlign = "left"; g.fillStyle = rgba(c, a);
  let w = 0; for (const ch of txt) w += g.measureText(ch).width + sp;
  let cx = align === "center" ? x - w / 2 : x;
  for (const ch of txt) { g.fillText(ch, cx, y); cx += g.measureText(ch).width + sp; }
}

// ---------------------- painted-steel panel painter -----------------------
function paintSteel(g, cv, Rg, poly, o) {
  const r = o.r, X = Rg.x, Y = Rg.y, W = Rg.w, H = Rg.h;
  g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip();
  const E = edgesOf(poly), ys = poly.map((p) => p[1]), xs = poly.map((p) => p[0]);
  const top = Math.min(...ys), bot = Math.max(...ys), left = Math.min(...xs), right = Math.max(...xs);
  const PH = bot - top, PW = right - left, area = PW * PH;
  const k = area / 600000; // scale counts to a panel's area
  // 1. base colour, paler up top where the sun hits, darker low
  let gr = g.createLinearGradient(0, top, 0, bot);
  gr.addColorStop(0, rgb(o.c0)); gr.addColorStop(0.5, rgb(o.c1)); gr.addColorStop(1, rgb(o.c2));
  g.fillStyle = gr; g.fillRect(X, Y, W, H);
  const blot = [[128, 146, 124], [22, 34, 26], [100, 96, 52], [104, 124, 100], [40, 52, 34], [74, 88, 90], [150, 150, 130]];
  for (let i = 0; i < 90 * Math.max(0.4, k); i++) {
    soft(g, X + r() * W, Y + r() * H, 30 + r() * 190, blot[(r() * blot.length) | 0], 0.07 + r() * 0.2);
  }
  for (let i = 0; i < 34; i++) {
    const x = X + r() * W, w = 8 + r() * 42, y = top + r() * PH * 0.6, h = 100 + r() * 400, c = r() < 0.55 ? [16, 24, 18] : [140, 150, 128];
    const lg = g.createLinearGradient(x, 0, x + w, 0);
    lg.addColorStop(0, rgba(c, 0)); lg.addColorStop(0.5, rgba(c, 0.05 + r() * 0.07)); lg.addColorStop(1, rgba(c, 0));
    g.fillStyle = lg; g.fillRect(x, y, w, h);
  }
  for (let i = 0; i < 22 * Math.max(0.3, k); i++) { // tide marks where water dried
    const y = top + r() * PH, x = left + r() * PW * 0.8, w = 80 + r() * 400;
    const lg = g.createLinearGradient(0, y, 0, y + 26);
    lg.addColorStop(0, "rgba(0,0,0,0)"); lg.addColorStop(0.5, rgba(r() < 0.5 ? [20, 16, 8] : [150, 140, 100], 0.1 + r() * 0.1)); lg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = lg; g.fillRect(x, y, w, 26);
  }
  // 2. fine grain
  for (let i = 0; i < area / 40; i++) {
    const x = left + r() * PW, y = top + r() * PH, s = 1 + ((r() * 3.5) | 0), q = r();
    if (q < 0.4) dot(g, x, y, s, [255, 255, 235], 0.04 + r() * 0.09);
    else if (q < 0.85) dot(g, x, y, s, [0, 0, 0], 0.05 + r() * 0.12);
    else dot(g, x, y, s, [120, 100, 40], 0.08 + r() * 0.1);
  }
  // pressed seams, welds and bolts
  const fit = [];
  for (const sy of o.seams || []) {
    const py = pxy(Rg, 0, sy)[1];
    const sg = g.createLinearGradient(0, py, 0, py + 10);
    sg.addColorStop(0, "rgba(0,0,0,.5)"); sg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = sg; g.fillRect(left, py, PW, 10);
    g.fillStyle = "rgba(235,240,225,.11)"; g.fillRect(left, py - 3, PW, 2);
    g.fillStyle = "rgba(0,0,0,.4)"; g.fillRect(left, py - 1, PW, 1.6);
    for (let x = left + 26; x < right - 16; x += 52 + r() * 40) {
      disc(g, x, py + 1, 4.5, [20, 20, 16], 0.55); disc(g, x, py, 3.6, [150, 146, 134], 0.55); dot(g, x - 1, py - 2, 2, [240, 240, 230], 0.4);
      fit.push([x, py]);
    }
  }
  for (const wx of o.welds || []) {
    const px = pxy(Rg, wx, 0)[0];
    for (let y = top + 8; y < bot - 4; y += 3) {
      disc(g, px + (r() - 0.5) * 2, y, 2.4, r() < 0.5 ? [10, 14, 10] : [150, 152, 140], 0.22);
    }
    g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(px + 3, top, 3, PH);
    fit.push([px, top + 6], [px, bot - 6]);
  }
  // 3. print, then fade and chip it
  const snap = mkCanvas(W, H); snap.getContext("2d").drawImage(cv, X, Y, W, H, 0, 0, W, H);
  if (o.print) {
    g.save(); o.print(g, Rg, r); g.restore();
    g.globalAlpha = o.fade ?? 0.42; g.drawImage(snap, X, Y); g.globalAlpha = 1;
    for (let i = 0; i < (o.chipPrint || 90); i++) {
      const p = blobPts(X + r() * W, Y + r() * H, 3 + r() * 16, r, 9, 0.55);
      g.save(); pathPts(g, p); g.clip(); g.drawImage(snap, X, Y); g.restore();
    }
    // strokes of print flaking along straight lines
    for (let i = 0; i < 40; i++) {
      const x = X + r() * W, y = Y + r() * H;
      g.save(); g.beginPath(); g.rect(x, y, 14 + r() * 50, 2 + r() * 5); g.clip(); g.drawImage(snap, X, Y); g.restore();
    }
  }
  // 4. grime: lower third, under the rim, runs of dirt, specks
  gr = g.createLinearGradient(0, bot - PH * 0.45, 0, bot);
  gr.addColorStop(0, "rgba(30,22,12,0)"); gr.addColorStop(1, "rgba(26,18,9,.66)");
  g.fillStyle = gr; g.fillRect(left, bot - PH * 0.45, PW, PH * 0.45 + 2);
  gr = g.createLinearGradient(0, top, 0, top + 80);
  gr.addColorStop(0, "rgba(14,10,6,.6)"); gr.addColorStop(1, "rgba(14,10,6,0)");
  g.fillStyle = gr; g.fillRect(left, top, PW, 80);
  for (let i = 0; i < 110; i++) {
    const x = left + r() * PW, y0 = top + r() * PH * 0.7, len = 60 + r() * 260;
    const lg = g.createLinearGradient(0, y0, 0, y0 + len);
    lg.addColorStop(0, "rgba(20,14,8,0)"); lg.addColorStop(0.2, rgba([20, 14, 8], 0.05 + r() * 0.09)); lg.addColorStop(1, "rgba(20,14,8,0)");
    g.fillStyle = lg; g.fillRect(x, y0, 1 + r() * 3.5, len);
  }
  for (let i = 0; i < 4200 * k + 800; i++) {
    const x = left + r() * PW, y = bot - Math.pow(r(), 2.2) * PH * 0.55;
    dot(g, x, y, 1 + ((r() * 3) | 0), r() < 0.7 ? [18, 12, 6] : [96, 80, 50], 0.12 + r() * 0.3);
  }
  // 5. worn edges, broken bands of bare steel and rust
  for (const e of E) {
    const maxW = e.kind === "bottom" ? 92 : e.kind === "top" ? 62 : 36, nz = nzf(r);
    for (let s = 0; s < e.L; s += 2) {
      const n = nz(s), wmax = maxW * (0.1 + 1.4 * Math.max(0, n - 0.22));
      const cnt = 1 + (wmax > 12 ? 3 : 0) + (e.kind === "bottom" ? 2 : 0);
      for (let q = 0; q < cnt; q++) {
        const d = Math.pow(r(), 1.5) * wmax, x = e.A[0] + e.tx * s + e.nx * d + (r() - 0.5) * 3, y = e.A[1] + e.ty * s + e.ny * d + (r() - 0.5) * 3, ft = d / wmax;
        const sz = 1.4 + r() * 4.5 * (1 - ft * 0.5);
        if (ft < 0.3) disc(g, x, y, sz, STEEL, 0.55 + r() * 0.3);
        else if (ft < 0.75) disc(g, x, y, sz, r() < 0.75 ? RUST_D : RUST_M, 0.35 + r() * 0.3);
        else disc(g, x, y, sz, [88, 54, 28], 0.14 + r() * 0.12);
      }
      if (wmax > 14 && r() < 0.12) { // pale lifted edge of the paint
        const d = wmax * (0.75 + r() * 0.3), x = e.A[0] + e.tx * s + e.nx * d, y = e.A[1] + e.ty * s + e.ny * d;
        g.fillStyle = "rgba(205,202,182,.38)"; g.fillRect(x, y, 3 + r() * 6, 1.2);
      }
      if (wmax > 10 && r() < 0.05) fit.push([e.A[0] + e.tx * s, e.A[1] + e.ty * s]);
    }
  }
  // 6. rust: heavy at the foot and under the rim, at seams, round bolts and chips
  for (const e of E) {
    if (e.kind === "side") continue;
    const nz = nzf(r), hmax = e.kind === "bottom" ? 130 : 70;
    for (let s = 0; s < e.L; s += 3) {
      const h = (e.kind === "bottom" ? 34 : 18) + hmax * Math.pow(nz(s), 1.3);
      for (let q = 0; q < 10; q++) {
        const d = Math.pow(r(), 2.1) * h, x = e.A[0] + e.tx * s + e.nx * d + (r() - 0.5) * 4, y = e.A[1] + e.ty * s + e.ny * d, t = d / h;
        disc(g, x, y, 1.5 + r() * (6 - 3 * t), t < 0.5 ? RUST_D : RUST_M, 0.14 + r() * 0.3);
        if (r() < 0.04 + 0.1 * t) dot(g, x, y, 1 + r() * 2, RUST_O, 0.35 + r() * 0.3);
        if (r() < 0.08) dot(g, x, y, 1, [10, 6, 3], 0.65);
      }
      if (r() < 0.012) rustPatch(g, e.A[0] + e.tx * s + e.nx * 20, e.A[1] + e.ty * s + e.ny * 20, 14 + r() * 28, r, 1);
    }
  }
  for (const f of fit) if (r() < 0.8) rustPatch(g, f[0], f[1] + 2, 6 + r() * 16, r, 1);
  for (const sy of o.seams || []) {
    const py = pxy(Rg, 0, sy)[1];
    for (let i = 0; i < 12; i++) rustPatch(g, left + r() * PW, py + 3 + r() * 5, 8 + r() * 30, r, 0.9);
  }
  // chips: irregular, pale lifted edge, rust inside
  for (let i = 0; i < 130 * Math.max(0.5, k); i++) {
    const e = E[(r() * E.length) | 0], s = r() * e.L, d = Math.pow(r(), 1.8) * 160;
    let x = e.A[0] + e.tx * s + e.nx * d, y = e.A[1] + e.ty * s + e.ny * d;
    if (r() < 0.35) { x = left + r() * PW; y = top + r() * PH; }
    const rad = 2.5 + Math.pow(r(), 2) * 13, p = blobPts(x, y, rad, r, 9, 0.6);
    g.save(); pathPts(g, p); g.strokeStyle = "rgba(200,196,170,.5)"; g.lineWidth = 1.3; g.stroke();
    g.fillStyle = rgba(r() < 0.4 ? STEEL : RUST_D, 0.85); g.fill(); g.restore();
    rustPatch(g, x, y, rad * 0.9, r, 0.8);
    if (r() < 0.5) fit.push([x, y + rad]);
  }
  // places where the paint broke through mid-panel: a cluster of chips, a bloom of rust, runs below
  for (let i = 0; i < (o.breakouts ?? 16) * Math.max(0.5, k); i++) {
    const x = left + r() * PW, y = top + Math.pow(r(), 0.8) * PH, rad = 14 + r() * 40;
    for (let q = 0; q < 8; q++) { const p = blobPts(x + (r() - 0.5) * rad * 1.8, y + (r() - 0.5) * rad * 1.4, 2 + r() * 8, r, 8, 0.6); g.save(); pathPts(g, p); g.strokeStyle = "rgba(200,196,170,.45)"; g.lineWidth = 1.2; g.stroke(); g.fillStyle = rgba(r() < 0.5 ? STEEL : RUST_D, 0.8); g.fill(); g.restore(); }
    rustPatch(g, x, y, rad, r, 0.9);
    for (let q = 0; q < 3; q++) fit.push([x + (r() - 0.5) * rad, y + rad * 0.3]);
  }
  // runs streaking down from every rim, seam and fitting
  const starts = [];
  for (const e of E) if (e.kind === "top") for (let s = 6; s < e.L; s += 10 + r() * 14) starts.push([e.A[0] + e.tx * s + e.nx * 8, e.A[1] + e.ty * s + e.ny * 8, 1]);
  for (const f of fit) starts.push([f[0], f[1] + 3, 0.6]);
  for (let i = 0; i < 100 * Math.max(0.5, k); i++) starts.push([left + r() * PW, top + r() * PH * 0.7, 0.5]);
  for (const s of starts) {
    if (r() > 0.85 && s[2] < 1) continue;
    rustRun(g, s[0], s[1], 35 + Math.pow(r(), 1.7) * 320, r, 2 + r() * 5 * s[2]);
  }
  // 7. scratches and scuffs, mostly low and horizontal
  for (let i = 0; i < 260 * Math.max(0.5, k); i++) {
    const x = left + r() * PW, y = bot - Math.pow(r(), 1.5) * PH * 0.85, dark = r() < 0.3;
    scratch(g, x, y, 8 + r() * 50, (r() - 0.5) * 0.7 + (r() < 0.2 ? 1.2 : 0), dark ? [0, 0, 0] : [205, 205, 185], dark ? 0.4 : (0.3 + r() * 0.2) * (o.pale ?? 1), 0.8 + r() * 1.2);
  }
  // 8. rust-through holes at the foot (real cutouts)
  const holes = o.holes || [];
  for (const hh of holes) {
    const x = left + hh[0] * PW, y = bot - hh[1], rad = hh[2], base = blobPts(x, y, rad, r, 11, 0.5);
    g.save(); pathPts(g, blobPts(x, y, rad * 1.5, r, 11, 0.5)); g.fillStyle = "rgba(30,14,6,.88)"; g.fill();
    for (let i = 0; i < 40; i++) disc(g, x + (r() - 0.5) * rad * 3.4, y + (r() - 0.5) * rad * 3, 1.5 + r() * 4, r() < 0.5 ? RUST_D : RUST_M, 0.3);
    g.globalCompositeOperation = "destination-out"; pathPts(g, base); g.fillStyle = "#000"; g.fill(); g.restore();
  }
  g.restore();
}

// --------------------------- plastic lid painters --------------------------
function crackPath(r) {
  const pts = []; let x = -0.2, z = 1.36, a = -2.0;
  for (let i = 0; i < 26; i++) { pts.push([x, z]); a += (r() - 0.5) * 0.7; x += Math.cos(a) * 0.035; z += Math.sin(a) * 0.035; }
  const pts2 = []; x = -0.44; z = 0.55; a = 0.3;
  for (let i = 0; i < 16; i++) { pts2.push([x, z]); a += (r() - 0.5) * 0.8; x += Math.cos(a) * 0.03; z += Math.sin(a) * 0.03 + 0.004; }
  return [pts, pts2];
}
function paintLid(g, cv, Rg, under, r, cracks) {
  const X = Rg.x, Y = Rg.y, W = Rg.w, H = Rg.h;
  g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip();
  const pm = (a, b) => pxy(Rg, a, b);
  const outline = [[-0.44, 0.02], [0.44, 0.02], [0.44, 1.36], [-0.22, 1.36], [-0.44, 1.137]].map(([a, b]) => pm(a, b));
  const E = edgesOf(outline), ys = outline.map((p) => p[1]), xs = outline.map((p) => p[0]);
  const top = Math.min(...ys), bot = Math.max(...ys), left = Math.min(...xs), right = Math.max(...xs), PW = right - left, PH = bot - top;
  const c0 = under ? [46, 48, 50] : [100, 102, 98], c1 = under ? [34, 36, 38] : [72, 74, 72], c2 = under ? [24, 24, 24] : [50, 52, 50];
  let gr = g.createLinearGradient(0, top, 0, bot);
  gr.addColorStop(0, rgb(c0)); gr.addColorStop(0.5, rgb(c1)); gr.addColorStop(1, rgb(c2));
  g.fillStyle = gr; g.fillRect(X, Y, W, H);
  const bl = under ? [[70, 72, 74], [12, 12, 12], [80, 66, 44]] : [[190, 192, 182], [30, 32, 32], [150, 150, 140], [86, 74, 52], [62, 66, 64]];
  for (let i = 0; i < (under ? 80 : 130); i++) soft(g, X + r() * W, Y + r() * H, 25 + r() * 120, bl[(r() * bl.length) | 0], 0.08 + r() * 0.2);
  for (let i = 0; i < 28; i++) {
    const x = left + r() * PW, w = 6 + r() * 30, y = top + r() * PH * 0.5, h = 100 + r() * 300, c = r() < 0.6 ? [14, 14, 12] : [170, 172, 160];
    const lg = g.createLinearGradient(x, 0, x + w, 0);
    lg.addColorStop(0, rgba(c, 0)); lg.addColorStop(0.5, rgba(c, 0.05 + r() * 0.07)); lg.addColorStop(1, rgba(c, 0));
    g.fillStyle = lg; g.fillRect(x, y, w, h);
  }
  for (let i = 0; i < PW * PH / 36; i++) {
    const x = left + r() * PW, y = top + r() * PH, s = 1 + ((r() * 3.5) | 0), q = r();
    dot(g, x, y, s, q < 0.45 ? [236, 236, 224] : [0, 0, 0], 0.05 + r() * 0.1);
  }
  // moulded ribs and frame: light on one edge, shadow on the other
  const line = (a0, b0, a1, b1, wd) => { const p = pm(a0, b0), q = pm(a1, b1); g.lineWidth = wd; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); };
  g.lineCap = "butt";
  const bands = under ? [] : [0.38, 0.74, 1.1];
  for (const bz of bands) {
    g.strokeStyle = "rgba(0,0,0,.45)"; line(-0.43, bz - 0.012, 0.43, bz - 0.012, 5);
    g.strokeStyle = "rgba(235,235,225,.2)"; line(-0.43, bz + 0.012, 0.43, bz + 0.012, 3);
  }
  const fr = under ? 0.09 : 0.035;
  g.strokeStyle = "rgba(0,0,0,.5)"; line(-0.44 + fr, 0.02 + fr, 0.44 - fr, 0.02 + fr, 5); line(0.44 - fr, 0.02 + fr, 0.44 - fr, 1.36 - fr, 5);
  g.strokeStyle = "rgba(235,235,225,.22)"; line(-0.44 + fr, 1.36 - fr, 0.44 - fr, 1.36 - fr, 3); line(-0.44 + fr, 0.02 + fr, -0.44 + fr, 1.36 - fr, 3);
  if (under) { // underside ribs, a grid of stiffeners
    for (let a = -0.36; a < 0.4; a += 0.18) { g.strokeStyle = "rgba(120,122,124,.14)"; line(a, 0.05, a, 1.33, 7); g.strokeStyle = "rgba(0,0,0,.26)"; line(a + 0.012, 0.05, a + 0.012, 1.33, 4); }
    for (let b = 0.2; b < 1.3; b += 0.2) { g.strokeStyle = "rgba(120,122,124,.12)"; line(-0.42, b, 0.42, b, 7); g.strokeStyle = "rgba(0,0,0,.26)"; line(-0.42, b + 0.012, 0.42, b + 0.012, 4); }
  } else { // faded moulded text
    const p = pm(-0.0, 0.58); g.save(); g.translate(p[0], p[1]); g.rotate(0); stencil(g, "MAX LOAD 40 KG", 0, 0, 20, [190, 190, 180], 0.35, 3, "center"); g.restore();
    const q = pm(0.0, 0.92); g.save(); g.translate(q[0], q[1]); stencil(g, "HOLLOW CREEK", 0, 0, 24, [200, 200, 190], 0.3, 4, "center"); g.restore();
  }
  // grime, pooled where water stood (low by the hinge on top)
  gr = g.createLinearGradient(0, bot - PH * 0.4, 0, bot);
  gr.addColorStop(0, "rgba(20,16,10,0)"); gr.addColorStop(1, `rgba(20,16,10,${under ? 0.5 : 0.55})`);
  g.fillStyle = gr; g.fillRect(left, bot - PH * 0.4, PW, PH * 0.4 + 2);
  for (let i = 0; i < 90; i++) {
    const x = left + r() * PW, y0 = top + r() * PH * 0.7, len = 40 + r() * 220;
    const lg = g.createLinearGradient(0, y0, 0, y0 + len);
    lg.addColorStop(0, "rgba(24,18,10,0)"); lg.addColorStop(0.2, rgba([24, 18, 10], 0.05 + r() * 0.1)); lg.addColorStop(1, "rgba(24,18,10,0)");
    g.fillStyle = lg; g.fillRect(x, y0, 1 + r() * 3.5, len);
  }
  for (let i = 0; i < 2500; i++) { const x = left + r() * PW, y = bot - Math.pow(r(), 2) * PH * 0.6; dot(g, x, y, 1 + ((r() * 3) | 0), [20, 14, 8], 0.12 + r() * 0.28); }
  // water stains and leaf-brown blotches
  for (let i = 0; i < 14; i++) soft(g, left + r() * PW, top + r() * PH, 20 + r() * 50, under ? [86, 66, 40] : [92, 76, 48], 0.1 + r() * 0.14);
  if (!under) { // algae where water stood, near the hinge and low corners
    for (let i = 0; i < 160; i++) { const x = left + r() * PW, y = bot - Math.pow(r(), 2.2) * PH * 0.28; disc(g, x, y, 1.5 + r() * 4, [66, 94, 46], 0.12 + r() * 0.2); }
    for (let i = 0; i < 9; i++) { const x = left + r() * PW, y = top + r() * PH * 0.8; const p = blobPts(x, y, 3 + r() * 6, r, 8, 0.5); pathPts(g, p); g.fillStyle = "rgba(226,226,214,.55)"; g.fill(); }
  } else { // rust stain running from the hinge end
    for (let i = 0; i < 26; i++) rustRun(g, left + r() * PW, bot - 70 - r() * 50, 50 + r() * 180, r, 2 + r() * 5);
    for (let i = 0; i < 3; i++) rustPatch(g, left + (0.2 + 0.3 * i) * PW, bot - 14, 14 + r() * 14, r, 1);
  }
  // worn pale edges
  for (const e of E) {
    const nz = nzf(r);
    for (let s = 0; s < e.L; s += 2) {
      const wmax = 20 * (0.1 + 1.4 * Math.max(0, nz(s) - 0.25));
      for (let q = 0; q < 2; q++) {
        const d = Math.pow(r(), 1.5) * wmax, x = e.A[0] + e.tx * s + e.nx * d, y = e.A[1] + e.ty * s + e.ny * d;
        disc(g, x, y, 1.2 + r() * 3, under ? [96, 98, 98] : [168, 170, 162], 0.35 + r() * 0.3);
      }
    }
  }
  // cracks: dark core, pale stress halo, a real slit cut through
  const cr = cracks;
  for (const path of cr) {
    const P = path.map(([a, b]) => pm(a, b));
    g.lineJoin = "round"; g.strokeStyle = "rgba(210,210,198,.2)"; g.lineWidth = 11; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
    g.strokeStyle = "rgba(6,6,6,.9)"; g.lineWidth = 4; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke();
    for (let i = 1; i < P.length; i += 2) { // crazing
      for (let q = 0; q < 3; q++) {
        const a = r() * 6.28, l = 6 + r() * 18; g.strokeStyle = r() < 0.7 ? "rgba(0,0,0,.4)" : "rgba(220,220,210,.25)"; g.lineWidth = 1;
        g.beginPath(); g.moveTo(P[i][0], P[i][1]); g.lineTo(P[i][0] + Math.cos(a) * l, P[i][1] + Math.sin(a) * l); g.stroke();
      }
    }
    g.save(); g.globalCompositeOperation = "destination-out"; g.strokeStyle = "#000"; g.lineWidth = 2.6;
    g.beginPath(); P.slice(0, Math.floor(P.length * 0.8)).forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.restore();
  }
  // crazing round the broken corner
  const bc = pm(-0.33, 1.25);
  for (let i = 0; i < 60; i++) {
    const a = r() * 6.28, d = r() * 70, x = bc[0] + Math.cos(a) * d, y = bc[1] + Math.sin(a) * d, l = 5 + r() * 16, b = r() * 6.28;
    g.strokeStyle = r() < 0.7 ? "rgba(0,0,0,.35)" : "rgba(220,220,210,.25)"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); g.stroke();
  }
  // scratches and scuffs
  for (let i = 0; i < 130; i++) {
    const x = left + r() * PW, y = bot - Math.pow(r(), 1.4) * PH, dk = r() < 0.4;
    scratch(g, x, y, 8 + r() * 44, (r() - 0.5) * 0.9, dk ? [0, 0, 0] : [214, 214, 204], dk ? 0.35 : 0.12 + r() * 0.1, 0.8 + r() * 0.6);
  }
  g.restore();
}

function paintInterior(g, Rg, r) {
  const X = Rg.x, Y = Rg.y, W = Rg.w, H = Rg.h, WH = H * 0.66;
  g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip();
  // walls (top two thirds): old green paint gone black with grime, rust at the lower edge
  let gr = g.createLinearGradient(0, Y, 0, Y + WH);
  gr.addColorStop(0, "rgb(50,58,44)"); gr.addColorStop(0.55, "rgb(30,34,26)"); gr.addColorStop(1, "rgb(16,16,12)");
  g.fillStyle = gr; g.fillRect(X, Y, W, WH);
  // floor (bottom third): packed dirt, rust flakes, a dried puddle
  gr = g.createLinearGradient(0, Y + WH, 0, Y + H);
  gr.addColorStop(0, "rgb(44,38,28)"); gr.addColorStop(1, "rgb(30,26,20)");
  g.fillStyle = gr; g.fillRect(X, Y + WH, W, H - WH);
  for (let i = 0; i < 110; i++) soft(g, X + r() * W, Y + r() * H, 20 + r() * 110, [[90, 70, 40], [10, 10, 8], [60, 76, 56], [120, 100, 70], [70, 54, 34]][(r() * 5) | 0], 0.1 + r() * 0.22);
  for (let i = 0; i < 100; i++) { // wet vertical stains on the walls
    const x = X + r() * W, y0 = Y + r() * WH * 0.6, len = 60 + r() * 240, lg = g.createLinearGradient(0, y0, 0, y0 + len);
    const c = r() < 0.5 ? [6, 6, 5] : [100, 58, 24];
    lg.addColorStop(0, rgba(c, 0)); lg.addColorStop(0.3, rgba(c, 0.12 + r() * 0.22)); lg.addColorStop(1, rgba(c, 0));
    g.fillStyle = lg; g.fillRect(x, y0, 2 + r() * 8, len);
  }
  for (let i = 0; i < 26000; i++) dot(g, X + r() * W, Y + r() * H, 1 + ((r() * 3) | 0), r() < 0.5 ? [0, 0, 0] : [180, 168, 136], 0.06 + r() * 0.14);
  for (let i = 0; i < 40; i++) rustPatch(g, X + r() * W, Y + r() * WH, 10 + r() * 40, r, 0.8);
  for (let i = 0; i < 22; i++) rustPatch(g, X + r() * W, Y + WH + r() * (H - WH), 10 + r() * 36, r, 0.7);
  // floor: dirt drifts, a dried puddle ring, leaf bits and flakes
  for (let i = 0; i < 40; i++) soft(g, X + r() * W, Y + WH + r() * (H - WH), 18 + r() * 60, [128, 108, 76], 0.16 + r() * 0.12);
  for (let i = 0; i < 6; i++) { const x = X + 80 + r() * (W - 160), y = Y + WH + 30 + r() * (H - WH - 60), rad = 30 + r() * 70; g.strokeStyle = "rgba(14,12,8,.4)"; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, rad, rad * 0.45, 0, 0, 6.28); g.stroke(); soft(g, x, y, rad, [18, 16, 12], 0.25); }
  for (let i = 0; i < 160; i++) { const x = X + r() * W, y = Y + WH + r() * (H - WH); disc(g, x, y, 1.5 + r() * 4, r() < 0.5 ? [110, 66, 30] : [150, 130, 96], 0.5); }
  g.restore();
}

function paintAtlas() {
  const cv = mkCanvas(AT, AT), g = cv.getContext("2d");
  g.fillStyle = "#2b2a22"; g.fillRect(0, 0, AT, AT);
  const poly = (Rg, pts) => pts.map(([a, b]) => pxy(Rg, a, b));
  const FP = [[-0.8, 0.1], [0.8, 0.1], [0.828, 1.04], [-0.828, 1.04]];
  const BP = [[-0.8, 0.1], [0.8, 0.1], [0.84, 1.44], [-0.84, 1.44]];
  const SP = [[-0.57, 0.1], [0.57, 0.1], [0.62, 1.04], [-0.62, 1.44]];

  // FRONT: graffiti, hauler stencil, torn sticker
  paintSteel(g, cv, REG.front, poly(REG.front, FP), {
    r: mulberry32(11), c0: [68, 86, 64], c1: [48, 64, 46], c2: [28, 38, 28], nBlot: 90, seams: [0.5, 0.82], welds: [-0.32, 0.4],
    holes: [[0.12, 52, 15], [0.31, 30, 10], [0.7, 62, 20], [0.9, 46, 9]], fade: 0.55, chipPrint: 170,
    print(g2, Rg) {
      const X = Rg.x, Y = Rg.y;
      stencil(g2, "HOLLOW CREEK WASTE", X + 110, Y + 82, 50, [226, 224, 204], 0.85, 7);
      stencil(g2, "4 CU YD  ·  CALL 555 0142", X + 120, Y + 132, 30, [226, 224, 204], 0.8, 4);
      g2.save(); g2.translate(X + 520, Y + 310); g2.rotate(-0.07); g2.transform(1, 0, -0.2, 1, 0, 0);
      g2.font = "900 215px sans-serif"; g2.textAlign = "center"; g2.textBaseline = "middle"; g2.lineJoin = "round";
      g2.fillStyle = rgba([40, 18, 8], 0.8); g2.fillText("ZEKO", 12, 14);
      g2.lineWidth = 15; g2.strokeStyle = rgba([12, 12, 12], 0.92); g2.strokeText("ZEKO", 0, 0);
      g2.fillStyle = rgba([232, 214, 170], 0.92); g2.fillText("ZEKO", 0, 0);
      g2.lineWidth = 4; g2.strokeStyle = rgba([220, 110, 40], 0.8); g2.strokeText("ZEKO", -3, -3);
      g2.restore();
      for (const dx of [-220, -90, 40, 200]) { // drips
        const x = X + 520 + dx, y = Y + 410; g2.fillStyle = rgba([232, 214, 170], 0.85); g2.fillRect(x, y, 7, 30 + Math.abs(dx) % 50); disc(g2, x + 3.5, y + 34 + Math.abs(dx) % 50, 5, [232, 214, 170], 0.85);
      }
      g2.strokeStyle = rgba([232, 214, 170], 0.85); g2.lineWidth = 12; g2.lineCap = "round"; g2.beginPath(); g2.moveTo(X + 260, Y + 450); g2.bezierCurveTo(X + 440, Y + 500, X + 640, Y + 400, X + 800, Y + 470); g2.stroke();
      g2.save(); g2.translate(X + 800, Y + 220); g2.rotate(0.15); g2.font = "900 70px sans-serif"; g2.textAlign = "center"; g2.lineWidth = 8; g2.strokeStyle = rgba([10, 10, 10], 0.9); g2.strokeText("kx", 0, 0); g2.fillStyle = rgba([196, 60, 44], 0.9); g2.fillText("kx", 0, 0); g2.restore();
      g2.strokeStyle = rgba([60, 120, 190], 0.8); g2.lineWidth = 5; g2.beginPath(); for (let i = 0; i < 9; i++) { g2.lineTo(X + 860 + (i % 2) * 40, Y + 330 + i * 12); } g2.stroke();
      // torn sticker bottom-right
      const sx = X + 780, sy = Y + 470;
      g2.beginPath(); g2.moveTo(sx, sy); g2.lineTo(sx + 130, sy + 6); g2.lineTo(sx + 138, sy + 70); g2.lineTo(sx + 96, sy + 84); g2.lineTo(sx + 60, sy + 70); g2.lineTo(sx + 6, sy + 82); g2.closePath();
      g2.fillStyle = rgba([196, 164, 40], 0.9); g2.fill(); stencil(g2, "NO HOT", sx + 14, sy + 24, 26, [30, 24, 10], 0.85, 2); stencil(g2, "ASHES", sx + 14, sy + 52, 26, [30, 24, 10], 0.85, 2);
    },
  });
  // BACK: bare, with stencil numbers and a tag
  paintSteel(g, cv, REG.back, poly(REG.back, BP), {
    r: mulberry32(22), c0: [56, 74, 56], c1: [40, 54, 40], c2: [24, 34, 26], nBlot: 100, seams: [0.55, 0.92], welds: [-0.4, 0.45],
    holes: [[0.08, 50, 14], [0.4, 40, 11], [0.58, 66, 22], [0.83, 48, 12]], fade: 0.5,
    print(g2, Rg) {
      const X = Rg.x, Y = Rg.y;
      stencil(g2, "KEEP CLEAR", X + 504, Y + 140, 66, [226, 222, 200], 0.8, 10, "center");
      stencil(g2, "0472", X + 130, Y + 620, 82, [226, 222, 200], 0.8, 8);
      g2.save(); g2.translate(X + 700, Y + 450); g2.rotate(-0.12); g2.font = "900 120px sans-serif"; g2.textAlign = "center"; g2.lineWidth = 11; g2.strokeStyle = rgba([10, 10, 10], 0.9); g2.strokeText("RIOT", 0, 0); g2.fillStyle = rgba([210, 90, 50], 0.85); g2.fillText("RIOT", 0, 0); g2.restore();
    },
  });
  // LEFT and RIGHT sides
  paintSteel(g, cv, REG.left, poly(REG.left, SP), {
    r: mulberry32(33), c0: [62, 80, 60], c1: [44, 60, 44], c2: [26, 36, 27], nBlot: 80, seams: [0.5, 0.82], welds: [0.1],
    holes: [[0.15, 56, 14], [0.5, 44, 10], [0.74, 64, 18]], fade: 0.52,
    print(g2, Rg) {
      const X = Rg.x, Y = Rg.y;
      stencil(g2, "No 117", X + 160, Y + 470, 120, [226, 222, 200], 0.8, 6);
      stencil(g2, "DO NOT OVERFILL", X + 120, Y + 650, 40, [226, 222, 200], 0.8, 6);
      g2.strokeStyle = rgba([226, 222, 200], 0.8); g2.lineWidth = 8; g2.beginPath(); g2.moveTo(X + 560, Y + 560); g2.lineTo(X + 560, Y + 420); g2.lineTo(X + 520, Y + 460); g2.moveTo(X + 560, Y + 420); g2.lineTo(X + 600, Y + 460); g2.stroke();
      g2.save(); g2.translate(X + 400, Y + 300); g2.rotate(0.1); g2.font = "900 90px sans-serif"; g2.textAlign = "center"; g2.lineWidth = 9; g2.strokeStyle = rgba([10, 10, 10], 0.9); g2.strokeText("moth", 0, 0); g2.fillStyle = rgba([90, 150, 200], 0.85); g2.fillText("moth", 0, 0); g2.restore();
    },
  });
  paintSteel(g, cv, REG.right, poly(REG.right, SP), {
    r: mulberry32(44), c0: [70, 88, 66], c1: [50, 66, 48], c2: [28, 38, 28], nBlot: 80, seams: [0.5, 0.82], welds: [-0.1],
    holes: [[0.2, 50, 13], [0.62, 42, 11], [0.88, 66, 20]], fade: 0.52,
    print(g2, Rg) {
      const X = Rg.x, Y = Rg.y;
      stencil(g2, "HOLLOW", X + 120, Y + 330, 100, [226, 222, 200], 0.8, 14);
      stencil(g2, "CREEK", X + 150, Y + 440, 100, [226, 222, 200], 0.8, 14);
      stencil(g2, "WASTE", X + 150, Y + 550, 100, [226, 222, 200], 0.8, 14);
      stencil(g2, "CAP 4 YD", X + 140, Y + 640, 40, [226, 222, 200], 0.8, 6);
      const sx = X + 520, sy = Y + 150; g2.beginPath(); g2.moveTo(sx, sy); g2.lineTo(sx + 120, sy + 8); g2.lineTo(sx + 116, sy + 100); g2.lineTo(sx + 50, sy + 90); g2.lineTo(sx + 4, sy + 104); g2.closePath(); g2.fillStyle = rgba([190, 60, 50], 0.85); g2.fill();
      stencil(g2, "LOT", sx + 18, sy + 32, 28, [240, 230, 210], 0.85, 3); stencil(g2, "B 9", sx + 18, sy + 66, 28, [240, 230, 210], 0.85, 3);
    },
  });
  // light plastic lid: top and underside
  const cracks = crackPath(mulberry32(5));
  paintLid(g, cv, REG.lidTop, false, mulberry32(55), cracks);
  paintLid(g, cv, REG.lidUnder, true, mulberry32(56), cracks);
  // lid edge strip
  {
    const Rg = REG.lidEdge, r = mulberry32(57);
    g.save(); g.beginPath(); g.rect(Rg.x, Rg.y, Rg.w, Rg.h); g.clip();
    g.fillStyle = "rgb(46,48,48)"; g.fillRect(Rg.x, Rg.y, Rg.w, Rg.h);
    for (let i = 0; i < 40; i++) soft(g, Rg.x + r() * Rg.w, Rg.y + r() * Rg.h, 10 + r() * 30, r() < 0.5 ? [150, 152, 146] : [10, 10, 10], 0.15);
    for (let i = 0; i < 2000; i++) dot(g, Rg.x + r() * Rg.w, Rg.y + r() * Rg.h, 1 + ((r() * 2) | 0), r() < 0.5 ? [220, 220, 210] : [0, 0, 0], 0.1 + r() * 0.15);
    g.restore();
  }
  paintInterior(g, REG.interior, mulberry32(66));
  // rail, pockets and general steel: green remnants, bare steel and a lot of rust
  const rect = (Rg) => [[Rg.x + 4, Rg.y + 4], [Rg.x + Rg.w - 4, Rg.y + 4], [Rg.x + Rg.w - 4, Rg.y + Rg.h - 4], [Rg.x + 4, Rg.y + Rg.h - 4]];
  paintSteel(g, cv, REG.rail, rect(REG.rail), { r: mulberry32(77), c0: [62, 52, 36], c1: [54, 44, 30], c2: [44, 36, 26], nBlot: 20, holes: [], breakouts: 0, pale: 0.15 });
  paintSteel(g, cv, REG.pocket, rect(REG.pocket), { r: mulberry32(78), c0: [76, 92, 70], c1: [56, 66, 48], c2: [36, 36, 28], nBlot: 20, holes: [], breakouts: 0, pale: 0.15 });
  // pocket inside: darker lower half
  { const Rg = REG.pocket; g.save(); g.beginPath(); g.rect(Rg.x, Rg.y + Rg.h * 0.5, Rg.w, Rg.h * 0.5); g.clip(); g.fillStyle = "rgba(6,5,4,.72)"; g.fillRect(Rg.x, Rg.y + Rg.h * 0.5, Rg.w, Rg.h * 0.5); g.restore(); }
  paintSteel(g, cv, REG.gen, rect(REG.gen), { r: mulberry32(79), c0: [62, 80, 60], c1: [48, 60, 44], c2: [40, 34, 24], nBlot: 30, holes: [], breakouts: 0, pale: 0.15 });

  // per-pixel noise so nothing is flat
  const id = g.getImageData(0, 0, AT, AT), d = id.data, nr = mulberry32(99);
  for (let y = 0; y < AT; y++) {
    for (let x = 0; x < AT; x++) {
      const i = (y * AT + x) * 4; if (d[i + 3] === 0) continue;
      const n = (nr() - 0.5) * 12;
      d[i] = Math.max(0, Math.min(255, d[i] + n)); d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n)); d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
  }
  g.putImageData(id, 0, 0);
  return cv;
}

// The patches that aren't in the detailed model's painting: they use an empty corner of the atlas.
const EXTRA = { mouth: { x: 10, y: 1400, w: 150, h: 170 }, handle: { x: 180, y: 1400, w: 420, h: 60 } };
function paintExtras(g, cv) {
  // the mouth of a fork pocket: the cut edge of the steel and the dark behind it
  { const { x, y, w, h } = EXTRA.mouth, rx = w * 0.127, ry = h * 0.082;
    g.drawImage(cv, REG.pocket.x + 60, REG.pocket.y + 6, w, 60, x - 6, y - 6, w + 12, h + 12);
    g.fillStyle = "rgba(196,170,140,.16)"; g.fillRect(x - 6, y - 6, w + 12, h + 12);
    g.fillStyle = "rgba(10,8,5,.12)"; g.fillRect(x - 6, y - 6, w + 12, h + 12);
    { const X = x + rx, Y = y + ry, W = w - 2 * rx, H = h - 2 * ry; g.fillStyle = "rgb(9,9,8)"; g.fillRect(X, Y, W, H);
      let q = g.createLinearGradient(0, Y + H, 0, Y + H * 0.45); q.addColorStop(0, "rgba(48,46,41,1)"); q.addColorStop(1, "rgba(13,13,11,0)"); g.fillStyle = q; g.beginPath(); g.moveTo(X, Y + H); g.lineTo(X + W, Y + H); g.lineTo(X + W * 0.62, Y + H * 0.45); g.lineTo(X + W * 0.38, Y + H * 0.45); g.fill();
      g.strokeStyle = "rgba(6,5,4,.8)"; g.lineWidth = 4; g.strokeRect(X, Y, W, H); }
  }
  // the long side of the lid's handle: a bar on two posts, cut out
  { const { x, y, w, h } = EXTRA.handle; g.drawImage(cv, REG.lidEdge.x, REG.lidEdge.y, w, REG.lidEdge.h, x - 6, y - 6, w + 12, h + 12);
    g.clearRect(x + w * 0.075, y + h * 0.43, w * 0.85, h * 0.57 + 6); }
}

// ------------------------------- geometry ----------------------------------
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// Every face has its own corners, so every fold is hard; soft shading comes from the normal map.
class Part {
  constructor() { this.p = []; this.uv = []; this.n = []; }
  face(pts, uvs, normals) {   // one flat face; normals only where the shading runs round a fold
    for (let i = 1; i < pts.length - 1; i++) { const flat = nrm(crs(sub(pts[i], pts[0]), sub(pts[i + 1], pts[0])));
      for (const k of [0, i, i + 1]) { this.p.push(...pts[k]); this.uv.push(...uvs[k]); this.n.push(...(normals ? normals[k] : flat)); } }
  }
  mesh(name, material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3)); const m = new THREE.Mesh(g, material); m.name = name; return m;
  }
}
let uvSeed = 0;
function rectUV(rect) {   // a piece of a steel patch, a new one each time
  const k = ++uvSeed, f = 0.45 + ((k * 0.37) % 0.5), ou = (k * 0.61) % (1 - f), ov = (k * 0.29) % (1 - f);
  return [ruv(rect, ou, ov), ruv(rect, ou + f, ov), ruv(rect, ou + f, ov + f), ruv(rect, ou, ov + f)];
}

// ------------------ the dents, baked into a normal map ---------------------
const NT = 1024;
function dents(list) {
  return (p) => {
    const o = [0, 0, 0];
    for (const k of list) {
      const dd = (p[0] - k.c[0]) ** 2 + (p[1] - k.c[1]) ** 2 + (p[2] - k.c[2]) ** 2;
      const f = Math.exp(-dd / (k.r * k.r)) * (1 + (k.rip ? 0.3 * Math.sin(p[1] * 38 + p[0] * 29 + p[2] * 31) : 0));
      o[0] += k.d[0] * f; o[1] += k.d[1] * f; o[2] += k.d[2] * f;
    }
    return o;
  };
}
function normalCanvas() {
  const c = mkCanvas(NT, NT), g = c.getContext("2d"), img = g.createImageData(NT, NT), d = img.data;
  for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = 128; d[i + 2] = d[i + 3] = 255; }
  const put = (x, y, n) => { const i = (y * NT + x) * 4, l = Math.hypot(...n); for (let k = 0; k < 3; k++) d[i + k] = Math.round((n[k] / l * 0.5 + 0.5) * 255); };
  // a dented grid of the detailed model, drawn into the atlas at its own place: grid(s, t) gives the place and the uv
  const bake = (nu, nv, grid, skip) => {
    const P = [], U = [], N = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = grid(i / nu, j / nv); P.push(q.p); U.push(q.uv); N.push([0, 0, 0]); }
    const at = (i, j) => j * (nu + 1) + i, tris = [];
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { tris.push([at(i, j), at(i + 1, j), at(i + 1, j + 1)]); if (!skip?.(i, j)) tris.push([at(i, j), at(i + 1, j + 1), at(i, j + 1)]); }
    for (const t of tris) { const n = crs(sub(P[t[1]], P[t[0]]), sub(P[t[2]], P[t[0]])); for (const k of t) for (let q = 0; q < 3; q++) N[k][q] += n[q]; }
    const c00 = P[at(0, 0)], base = grid.flat, F = base.n, B = base.v, T = base.u;
    for (const t of tris) {
      const [a, b, c] = t.map((k) => [U[k][0] * NT, (1 - U[k][1]) * NT]), n = t.map((k) => nrm(N[k])), D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      for (let y = Math.floor(Math.min(a[1], b[1], c[1])) - 1; y <= Math.max(a[1], b[1], c[1]) + 1; y++) for (let x = Math.floor(Math.min(a[0], b[0], c[0])) - 1; x <= Math.max(a[0], b[0], c[0]) + 1; x++) {
        const px = x + 0.5 - a[0], py = y + 0.5 - a[1], s = (px * (c[1] - a[1]) - (c[0] - a[0]) * py) / D, r = ((b[0] - a[0]) * py - px * (b[1] - a[1])) / D;
        if (s < -0.02 || r < -0.02 || s + r > 1.02 || x < 0 || y < 0 || x >= NT || y >= NT) continue;
        const m = [0, 1, 2].map((q) => n[0][q] * (1 - s - r) + n[1][q] * s + n[2][q] * r);
        put(x, y, [dot3(m, T), dot3(m, B), dot3(m, F)]);
      }
    }
  };
  return { c, bake, put, done() { g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t; } };
}

export default function make(step) {
  const under = step === "under";
  uvSeed = 0;
  const cv = paintAtlas(); paintExtras(cv.getContext("2d"), cv);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const nc = normalCanvas();

  // ---- the box: flat walls, the outer skin and a grimier one 40 mm inside it ----
  const hw = (y) => 0.8 + (0.04 * (y - 0.1)) / 1.34, zf = (y) => 0.57 + (0.05 * (y - 0.1)) / 0.94, zb = (y) => -(0.57 + (0.05 * (y - 0.1)) / 1.34);
  const Y0 = 0.1, YB = 1.44, YF = 1.04, YI = 0.16, IN = 0.04;
  const FBL = [-hw(Y0), Y0, zf(Y0)], FBR = [hw(Y0), Y0, zf(Y0)], FTL = [-hw(YF), YF, zf(YF)], FTR = [hw(YF), YF, zf(YF)];
  const BBL = [-hw(Y0), Y0, zb(Y0)], BBR = [hw(Y0), Y0, zb(Y0)], BTL = [-hw(YB), YB, zb(YB)], BTR = [hw(YB), YB, zb(YB)];
  const body = new Part();
  const wall = (Rg, ak, c, nu, nv, list) => {   // c: bottom left, bottom right, top right, top left, seen from outside
    const uv = (p) => { const q = pxy(Rg, p[ak], p[1]); return [q[0] / AT, 1 - q[1] / AT]; }, disp = dents(list);
    body.face(c, c.map(uv));
    const n = nrm(crs(sub(c[1], c[0]), sub(c[3], c[0]))), v = nrm([-n[0] * n[1], 1 - n[1] * n[1], -n[2] * n[1]]);
    const grid = (s, t) => { const p = lerp3(lerp3(c[0], c[1], s), lerp3(c[3], c[2], s), t), o = disp(p); return { p: [p[0] + o[0], p[1] + o[1], p[2] + o[2]], uv: uv(p) }; };
    grid.flat = { n, v, u: crs(v, n) };
    nc.bake(nu, nv, grid);
  };
  wall(REG.front, 0, [FBL, FBR, FTR, FTL], 10, 6, [
    { c: [-0.55, 0.38, 0.58], r: 0.24, d: [0, 0, -0.055], rip: 1 }, { c: [0.45, 0.78, 0.6], r: 0.2, d: [0, 0, -0.045] },
    { c: [0.1, 0.3, 0.585], r: 0.22, d: [0, 0, 0.025] }, { c: [-0.7, 0.93, 0.61], r: 0.18, d: [0, -0.01, -0.05], rip: 1 },
    { c: [0.72, 0.25, 0.59], r: 0.14, d: [0, 0, -0.04], rip: 1 }]);
  wall(REG.back, 0, [BBR, BBL, BTL, BTR], 8, 5, [
    { c: [0.3, 0.75, -0.6], r: 0.24, d: [0, 0, 0.05], rip: 1 }, { c: [-0.5, 1.2, -0.62], r: 0.16, d: [0, 0, 0.04] }, { c: [-0.2, 0.3, -0.58], r: 0.17, d: [0, 0, -0.025] }]);
  wall(REG.left, 2, [BBL, FBL, FTL, BTL], 8, 8, [
    { c: [-0.81, 0.78, -0.12], r: 0.3, d: [0.065, 0, 0], rip: 1 }, { c: [-0.805, 0.45, 0.35], r: 0.18, d: [0.05, 0, 0], rip: 1 }, { c: [-0.81, 0.25, -0.35], r: 0.16, d: [-0.025, 0, 0] }]);
  wall(REG.right, 2, [FBR, BBR, BTR, FTR], 8, 8, [
    { c: [0.81, 0.62, 0.05], r: 0.27, d: [0.04, 0, 0] }, { c: [0.805, 0.38, -0.3], r: 0.17, d: [-0.05, 0, 0], rip: 1 }, { c: [0.82, 0.95, 0.4], r: 0.15, d: [-0.035, -0.01, 0], rip: 1 }]);
  const flatUV = ruv(REG.gen, 0.5, 0.5);
  body.face([BBL, BBR, FBR, FBL], [flatUV, flatUV, flatUV, flatUV]);   // the underside, one plain colour

  const ix = hw(Y0) - IN, iF = zf(YI) - IN, iB = zb(YI) + IN, inside = (fu) => [[fu, 0.36], [fu + 0.5, 0.36], [fu + 0.5, 1], [fu, 1]].map(([u, v]) => ruv(REG.interior, u, v));
  const IFBL = [-ix, YI, iF], IFBR = [ix, YI, iF], IBBL = [-ix, YI, iB], IBBR = [ix, YI, iB];
  const IFTL = [-hw(YF) + IN, YF, zf(YF) - IN], IFTR = [hw(YF) - IN, YF, zf(YF) - IN], IBTL = [-hw(YB) + IN, YB, zb(YB) + IN], IBTR = [hw(YB) - IN, YB, zb(YB) + IN];
  body.face([IFBR, IFBL, IFTL, IFTR], inside(0));
  body.face([IBBL, IBBR, IBTR, IBTL], inside(0.5));
  body.face([IBBR, IFBR, IFTR, IBTR], inside(0));
  body.face([IFBL, IBBL, IBTL, IFTL], inside(0.5));
  body.face([IBBL, IFBL, IFBR, IBBR], [[0.03, 0.02], [0.03, 0.32], [0.97, 0.32], [0.97, 0.02]].map(([u, v]) => ruv(REG.interior, u, v)));

  // ---- the rolled rail: only the faces that show, from under the outer wall, over the top, to the inner wall ----
  // Each corner: degrees round the pipe (0 is up, 90 inwards, 270 outwards) and distance from its middle.
  const RAIL = under ? [[180, 0.037, 204], [270, 0.0415], [382.5, 0.04], [450, 0.04]] : [[180, 0.037, 204], [247.5, 0.04], [306, 0.042], [382.5, 0.04], [450, 0.04]];
  const loop = [BTL, BTR, FTR, FTL], rings = loop.map((p, i) => {
    const d0 = nrm(sub(p, loop[(i + 3) % 4])), d1 = nrm(sub(loop[(i + 1) % 4], p)), t = nrm([d0[0] + d1[0], d0[1] + d1[1], d0[2] + d1[2]]), mit = 1 / dot3(d0, t);
    const N = nrm([-t[0] * t[1], 1 - t[1] * t[1], -t[2] * t[1]]), Bv = nrm(crs(t, N));
    return RAIL.map(([a, r], k) => { if (k === RAIL.length - 1) return [IBTL, IBTR, IFTR, IFTL][i];
      const c = Math.cos(a * Math.PI / 180) * r, s = Math.sin(a * Math.PI / 180) * r * mit; return [p[0] + N[0] * c + Bv[0] * s, p[1] + N[1] * c + Bv[1] * s, p[2] + N[2] * c + Bv[2] * s]; });
  });
  RAIL[0][0] = RAIL[0][2];   // from here on, degrees of shading and paint: the flat turned straight down doesn't show
  const railV = (a) => (a >= 382.5 ? (a - 382.5) / 360 : (a - 22.5) / 360);
  for (let k = 0; k < RAIL.length - 1; k++) {
    const v0 = railV(RAIL[k][0]) % 1, v1 = v0 + (RAIL[k + 1][0] - RAIL[k][0]) / 360;
    for (let i = 0; i < 4; i++) { const A = rings[i], C = rings[(i + 1) % 4], w = i % 2 ? 0.7 : 0.94, o = i === 1 ? 0.27 : 0.03;
      const t = nrm(sub(loop[(i + 1) % 4], loop[i])), N = nrm([-t[0] * t[1], 1 - t[1] * t[1], -t[2] * t[1]]), Bv = crs(t, N);
      const [n0, n1] = [RAIL[k][0], RAIL[k + 1][0]].map((a) => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return [0, 1, 2].map((q) => N[q] * c + Bv[q] * s); });
      body.face([A[k], A[k + 1], C[k + 1], C[k]], [ruv(REG.rail, o, v0), ruv(REG.rail, o, v1), ruv(REG.rail, o + w, v1), ruv(REG.rail, o + w, v0)], [n0, n1, n1, n0]); }
  }
  // the pipe's eight flats, as shading: how far the flat that was here leans from the round
  { const S = NT / AT, R = REG.rail;
    for (let y = Math.floor(R.y * S); y < (R.y + R.h) * S; y++) { const a = 22.5 + 360 * (1 - ((y + 0.5) / S - R.y) / R.h), off = (Math.round(a / 45) * 45 - a) * Math.PI / 180;
      for (let x = Math.floor(R.x * S); x < (R.x + R.w) * S; x++) nc.put(x, y, [0, Math.sin(off), Math.cos(off)]); }
  }

  // ---- fork pockets: three sides, the fourth is the wall; each mouth a flat end with its rim and the dark inside painted on ----
  const mouthAt = (u, v) => [(EXTRA.mouth.x + u * EXTRA.mouth.w) / AT, 1 - (EXTRA.mouth.y + (1 - v) * EXTRA.mouth.h) / AT];
  const pocket = (side, bends) => {
    const hx = 0.055, hy = 0.085, yc = 0.41, fz = (z) => (z + 0.7) / 1.4;
    const ring = (k, z = k.z) => { const cs = Math.cos(k.roll || 0), sn = Math.sin(k.roll || 0), cx = hw(yc) - 0.01 + hx + (k.dx || 0), cy = yc + (k.dy || 0);
      return [[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy], [0, 0]].map(([ax, ay]) => { const ly = ay * (k.sy || 1); return [side * (cx + ax * cs - ly * sn), cy + ax * sn + ly * cs, z]; }); };
    const rs = bends.map((k) => ring(k)), flip = (f, u) => (side > 0 ? [f, u] : [[...f].reverse(), [...u].reverse()]);
    for (let k = 0; k < rs.length - 1; k++) for (let s = 0; s < 3; s++) { const s2 = (s + 1) % 4, u0 = fz(bends[k].z), u1 = fz(bends[k + 1].z);
      body.face(...flip([rs[k][s], rs[k][s2], rs[k + 1][s2], rs[k + 1][s]], [ruv(REG.pocket, u0, 0.55), ruv(REG.pocket, u0, 0.95), ruv(REG.pocket, u1, 0.95), ruv(REG.pocket, u1, 0.55)])); }
    for (const e of [0, rs.length - 1]) {
      const front = side > 0 === e > 0, put = (f, u) => body.face(...(front ? [f, u] : [f.reverse(), u.reverse()]));
      put(rs[e].slice(0, 4), [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => mouthAt(front ? u : 1 - u, v)));
    }
  };
  pocket(-1, [{ z: -0.66 }, { z: 0.25, dy: -0.012, roll: 0.05 }, { z: 0.66, dy: -0.075, dx: -0.03, roll: 0.3, sy: 0.9 }]);
  pocket(1, [{ z: -0.66, dy: 0.008 }, { z: 0.25, dx: 0.012, sy: 0.88 }, { z: 0.66, dy: 0.015, dx: 0.02, sy: 0.55, roll: -0.12 }]);

  // ---- skids: channels, open underneath like the detailed ones ----
  for (const x of [-0.62, 0, 0.62]) { const a = x - 0.04, b = x + 0.04, z = 0.62, h = 0.1;
    body.face([[a, 0, z], [b, 0, z], [b, h, z], [a, h, z]], rectUV(REG.gen)); body.face([[b, 0, -z], [a, 0, -z], [a, h, -z], [b, h, -z]], rectUV(REG.gen));
    body.face([[b, 0, z], [b, 0, -z], [b, h, -z], [b, h, z]], rectUV(REG.gen)); body.face([[a, 0, -z], [a, 0, z], [a, h, z], [a, h, -z]], rectUV(REG.gen));
    body.face([[a, h, z], [b, h, z], [b, h, -z], [a, h, -z]], rectUV(REG.gen)); }

  // ---- hinge: four brackets that die into the rail, the pin, and what is left of the lost lid's ----
  const HY = 1.485, HZ = -0.655;
  for (const x of [-0.7, -0.2, 0.2, 0.7]) { const a = x - 0.045, b = x + 0.045, top = 1.5, low = 1.43, back = -0.7, front = -0.62;
    const S = rectUV(REG.gen), T = rectUV(REG.gen), E = rectUV(REG.gen);
    body.face([[b, low, back], [a, low, back], [a, top, back], [b, top, back]], S);
    body.face([[b, top, back], [a, top, back], [a, top, front], [b, top, front]], T);
    body.face([[a, 1.46, front], [b, 1.46, front], [b, top, front], [a, top, front]], T);
    // a side is one triangle, its missing corner lost behind the rail; the two outermost ones make the outline from the side
    if (x === -0.7) body.face([[a, low, back], [a, low, front], [a, top, front], [a, top, back]], E); else body.face([[a, low, back], [a, top, front], [a, top, back]], [E[0], E[2], E[3]]);
    if (x === 0.7) body.face([[b, low, front], [b, low, back], [b, top, back], [b, top, front]], E); else body.face([[b, low, back], [b, top, back], [b, top, front]], [E[1], E[2], E[3]]); }
  const vee = (part, p0, p1, prof, rect, cap) => { const bit = (k) => (rect === REG.gen ? [[0.15, k], [0.85, k], [0.85, k + 0.45], [0.15, k + 0.45]].map(([u, v]) => ruv(rect, u, v)) : rectUV(rect));   // two faces with a fold between; open where the rail is
    const at = (p) => prof.map(([z, y]) => [p[0], p[1] + y, p[2] + z]), A = at(p0), C = at(p1);
    part.face([C[0], A[0], A[1], C[1]], bit(0.05)); part.face([C[1], A[1], A[2], C[2]], bit(0.5));
    if (cap) part.face([C[0], C[1], C[2]], bit(0.2));
  };
  const pin = [[-0.011, -0.011], [0, 0.011], [0.012, -0.011]];
  vee(body, [-0.02, HY, HZ], [-0.88, HY, HZ], pin, REG.gen, true);
  vee(body, [0.02, HY, HZ], [0.2, HY - 0.01, HZ], pin, REG.gen);
  vee(body, [0.74, HY - 0.035, HZ + 0.01], [0.58, HY, HZ], pin, REG.gen, true);
  vee(body, [0.72, HY - 0.032, HZ + 0.009], [0.8, HY - 0.045, HZ + 0.012], [[-0.022, -0.02], [-0.022, 0.012], [0.004, 0.026]], REG.lidEdge, true);

  // ---- the lid: its own mesh, origin on the hinge line, flipped back ----
  const lid = new Part(), X = 0.44, Z0 = 0.02, Z1 = 1.36, CX = -0.22, CZ = 1.137, YT = 0.02, YU = -0.01, SK = -0.05;
  const warp = (x, z) => 0.03 * Math.exp(-(((x + 0.44) ** 2 + (z - 1.36) ** 2) / 0.05)) - 0.012 * Math.exp(-(((x + 0.25) ** 2 + (z - 0.9) ** 2) / 0.04)) - 0.01 * (1 - (x / 0.44) ** 2);
  const plan = [[-X, Z0], [-X, CZ], [CX, Z1], [X, Z1], [X, Z0]];
  for (const [y, Rg, n] of [[YT, REG.lidTop, 1], [YU, REG.lidUnder, -1]]) {
    const uv = (x, z) => { const q = pxy(Rg, x, z); return [q[0] / AT, 1 - q[1] / AT]; }, f = plan.map(([x, z]) => [x, y + (x === CX || z === CZ ? 0.008 : 0), z]), u = plan.map(([x, z]) => uv(x, z));
    if (n < 0) { f.reverse(); u.reverse(); }
    lid.face(f, u);
    const grid = n > 0 ? (s, t) => { const x = X - 2 * X * s, z = Z0 + (Z1 - Z0) * t; return { p: [x, y + warp(x, z), z], uv: uv(x, z) }; } : (s, t) => { const x = -X + 2 * X * s, z = Z0 + (Z1 - Z0) * t; return { p: [x, y + warp(x, z), z], uv: uv(x, z) }; };
    grid.flat = { n: [0, n, 0], v: [0, 0, 1], u: [-n, 0, 0] }; nc.bake(4, 6, grid);
  }
  const strip = (a, b, y0 = SK) => lid.face([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], YT + b[2], b[1]], [a[0], YT + a[2], a[1]]], [ruv(REG.lidEdge, 0, 0.05), ruv(REG.lidEdge, 1, 0.05), ruv(REG.lidEdge, 1, 0.95), ruv(REG.lidEdge, 0, 0.95)]);
  strip([-X, Z0, 0], [-X, CZ, 0.008]); strip([CX, Z1, 0.008], [X, Z1, 0]); strip([X, Z1, 0], [X, Z0, 0]);
  // hinge knuckles: a strap that wraps round the pin, open at its ends
  for (const kx of [-0.335, 0.335]) { const a = kx - 0.07, b = kx + 0.07, prof = [[0.05, 0.022], [-0.021, 0.025], [-0.021, -0.02], [0.022, -0.012]];
    for (let k = 0; k < 3; k++) { const [z0, y0] = prof[k], [z1, y1] = prof[k + 1]; lid.face([[b, y0, z0], [b, y1, z1], [a, y1, z1], [a, y0, z0]].reverse(), rectUV(REG.lidEdge)); } }
  // the handle: a block whose two long sides are cut out, so light passes under the bar
  { const a = -0.2, b = 0.2, y0 = 0.012, y1 = 0.09, z0 = 1.2, z1 = 1.24, H = EXTRA.handle, cut = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => [(H.x + u * H.w) / AT, 1 - (H.y + (1 - v) * H.h) / AT]);
    lid.face([[a, y0, z1], [b, y0, z1], [b, y1, z1], [a, y1, z1]], cut); lid.face([[b, y0, z0], [a, y0, z0], [a, y1, z0], [b, y1, z0]], cut);
    lid.face([[a, y1, z1], [b, y1, z1], [b, y1, z0], [a, y1, z0]], rectUV(REG.lidEdge));
    lid.face([[a, y0, z0], [a, y0, z1], [a, y1, z1], [a, y1, z0]], rectUV(REG.lidEdge)); lid.face([[b, y0, z1], [b, y0, z0], [b, y1, z0], [b, y1, z1]], rectUV(REG.lidEdge)); }

  const normalMap = nc.done(), look = { map: tex, normalMap, alphaTest: 0.5, side: THREE.DoubleSide };
  const steel = new THREE.MeshStandardMaterial({ ...look, name: "steel", roughness: 0.78, metalness: 0.1 }), plastic = new THREE.MeshStandardMaterial({ ...look, name: "plastic", roughness: 0.62, metalness: 0 });
  const lidMesh = lid.mesh("lid", plastic); lidMesh.position.set(-0.445, HY, HZ); lidMesh.rotation.set(-(96 * Math.PI) / 180, 0.02, 0.035, "XYZ");
  const grp = new THREE.Group(); grp.name = "dumpster"; grp.add(body.mesh("body", steel), lidMesh);
  return grp;
}
