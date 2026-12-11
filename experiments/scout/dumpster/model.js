import * as THREE from "three";

// ---------------------------------------------------------------------------
// A front-load dumpster, found as junk. One atlas texture (2048), two materials
// (painted steel, chalky plastic). Hinged lid is its own mesh named "lid".
// ---------------------------------------------------------------------------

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

// ------------------------------ geometry -----------------------------------
class MB {
  constructor() { this.p = []; this.uv = []; this.i = []; }
  v(x, y, z, u, v) { this.p.push(x, y, z); this.uv.push(u, v); return this.p.length / 3 - 1; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  tri(a, b, c) { this.i.push(a, b, c); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i); g.computeVertexNormals(); return g;
  }
}
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// grid patch: u runs right, v runs up as seen from outside; uvf maps a point to atlas uv
function patch(B, c00, c10, c01, c11, nu, nv, uvf, disp, onlyFirst) {
  const idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const p = lerp3(lerp3(c00, c10, i / nu), lerp3(c01, c11, i / nu), j / nv);
    const uv = uvf(p, i / nu, j / nv);
    let q = p; if (disp) { const d = disp(p); q = [p[0] + d[0], p[1] + d[1], p[2] + d[2]]; }
    idx.push(B.v(q[0], q[1], q[2], uv[0], uv[1]));
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = idx[j * (nu + 1) + i], b = a + 1, d = idx[(j + 1) * (nu + 1) + i], c = d + 1;
    if (onlyFirst && onlyFirst.has(i + "," + j)) B.tri(a, b, c); else B.quad(a, b, c, d);
  }
}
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
let uvSeed = 0;
function rectUV(rect, k) {
  const f = 0.45 + ((k * 0.37) % 0.5), ou = ((k * 0.61) % (1 - f)), ov = ((k * 0.29) % (1 - f));
  return [ruv(rect, ou, ov), ruv(rect, ou + f, ov), ruv(rect, ou + f, ov + f), ruv(rect, ou, ov + f)];
}
function Q(B, pts, uvs) {
  const ids = pts.map((p, i) => B.v(p[0], p[1], p[2], uvs[i][0], uvs[i][1]));
  B.quad(ids[0], ids[1], ids[2], ids[3]);
}
function box(B, x0, y0, z0, x1, y1, z1, rect, noBottom) {
  const P = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
  const F = [[4, 5, 6, 7], [1, 0, 3, 2], [5, 1, 2, 6], [0, 4, 7, 3], [3, 7, 6, 2], [0, 1, 5, 4]];
  F.forEach((f, i) => { if (noBottom && i === 5) return; Q(B, f.map((k) => P[k]), rectUV(rect, ++uvSeed)); });
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function cyl(B, p0, p1, rad, sides, rect) {
  const t = nrm(sub(p1, p0)); let s = nrm(crs(t, [0, 1, 0])); if (Math.abs(t[1]) > 0.95) s = nrm(crs(t, [1, 0, 0]));
  const u = nrm(crs(s, t)), ring = (p) => Array.from({ length: sides }, (_, k) => { const a = (k / sides) * 6.2832; return [p[0] + (s[0] * Math.cos(a) + u[0] * Math.sin(a)) * rad, p[1] + (s[1] * Math.cos(a) + u[1] * Math.sin(a)) * rad, p[2] + (s[2] * Math.cos(a) + u[2] * Math.sin(a)) * rad]; });
  const A = ring(p0), C = ring(p1);
  for (let k = 0; k < sides; k++) { const k2 = (k + 1) % sides; Q(B, [A[k], A[k2], C[k2], C[k]], rectUV(rect, ++uvSeed)); }
  for (const [R2, c] of [[A, p0], [C, p1]]) { const ci = B.v(c[0], c[1], c[2], ...rectUV(rect, ++uvSeed)[0]); const ids = R2.map((p) => B.v(p[0], p[1], p[2], ...rectUV(rect, uvSeed)[1])); for (let k = 0; k < sides; k++) B.tri(ci, ids[k], ids[(k + 1) % sides]); }
}

export default function make() {
  const cv = paintAtlas();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const steelMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.1, alphaTest: 0.5, side: THREE.DoubleSide });
  const plasticMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.0, alphaTest: 0.5, side: THREE.DoubleSide });

  // ---- body ----
  const hw = (y) => 0.8 + (0.04 * (y - 0.1)) / 1.34;
  const zf = (y) => 0.57 + (0.05 * (y - 0.1)) / 0.94;
  const zb = (y) => -(0.57 + (0.05 * (y - 0.1)) / 1.34);
  const Y0 = 0.1, YB = 1.44, YF = 1.04;
  const FBL = [-hw(Y0), Y0, zf(Y0)], FBR = [hw(Y0), Y0, zf(Y0)], FTL = [-hw(YF), YF, zf(YF)], FTR = [hw(YF), YF, zf(YF)];
  const BBL = [-hw(Y0), Y0, zb(Y0)], BBR = [hw(Y0), Y0, zb(Y0)], BTL = [-hw(YB), YB, zb(YB)], BTR = [hw(YB), YB, zb(YB)];
  const body = new MB();
  const uvAt = (Rg, ak) => (p) => { const q = pxy(Rg, p[ak], p[1]); return [q[0] / AT, 1 - q[1] / AT]; };
  // front, back, left, right outer skins, with dents pushed into the grid
  const dF = dents([
    { c: [-0.55, 0.38, 0.58], r: 0.24, d: [0, 0, -0.055], rip: 1 }, { c: [0.45, 0.78, 0.6], r: 0.2, d: [0, 0, -0.045] },
    { c: [0.1, 0.3, 0.585], r: 0.22, d: [0, 0, 0.025] }, { c: [-0.7, 0.93, 0.61], r: 0.18, d: [0, -0.01, -0.05], rip: 1 },
    { c: [0.72, 0.25, 0.59], r: 0.14, d: [0, 0, -0.04], rip: 1 }]);
  const dB = dents([
    { c: [0.3, 0.75, -0.6], r: 0.24, d: [0, 0, 0.05], rip: 1 }, { c: [-0.5, 1.2, -0.62], r: 0.16, d: [0, 0, 0.04] }, { c: [-0.2, 0.3, -0.58], r: 0.17, d: [0, 0, -0.025] }]);
  const dL = dents([
    { c: [-0.81, 0.78, -0.12], r: 0.3, d: [0.065, 0, 0], rip: 1 }, { c: [-0.805, 0.45, 0.35], r: 0.18, d: [0.05, 0, 0], rip: 1 }, { c: [-0.81, 0.25, -0.35], r: 0.16, d: [-0.025, 0, 0] }]);
  const dR = dents([
    { c: [0.81, 0.62, 0.05], r: 0.27, d: [0.04, 0, 0] }, { c: [0.805, 0.38, -0.3], r: 0.17, d: [-0.05, 0, 0], rip: 1 }, { c: [0.82, 0.95, 0.4], r: 0.15, d: [-0.035, -0.01, 0], rip: 1 }]);
  patch(body, FBL, FBR, FTL, FTR, 10, 6, uvAt(REG.front, 0), dF);
  patch(body, BBR, BBL, BTR, BTL, 8, 5, uvAt(REG.back, 0), dB);
  patch(body, BBL, FBL, BTL, FTL, 8, 8, uvAt(REG.left, 2), dL);
  patch(body, FBR, BBR, FTR, BTR, 8, 8, uvAt(REG.right, 2), dR);
  // floor
  patch(body, BBL, BBR, FBL, FBR, 1, 1, () => ruv(REG.gen, 0.5, 0.5), null);

  // inside: the skin's own inner face, darker and grimier, 35 mm in
  const ins = 0.04;
  const iy = (y) => y;
  const IFBL = [-hw(Y0) + ins, 0.16, zf(0.16) - ins], IFBR = [hw(Y0) - ins, 0.16, zf(0.16) - ins], IBBL = [-hw(Y0) + ins, 0.16, zb(0.16) + ins], IBBR = [hw(Y0) - ins, 0.16, zb(0.16) + ins];
  const IFTL = [-hw(YF) + ins, YF, zf(YF) - ins], IFTR = [hw(YF) - ins, YF, zf(YF) - ins], IBTL = [-hw(YB) + ins, YB, zb(YB) + ins], IBTR = [hw(YB) - ins, YB, zb(YB) + ins];
  const iuv = (fu0) => (p, u, v) => ruv(REG.interior, fu0 + u * 0.5, 0.36 + v * 0.64);
  patch(body, IFBR, IFBL, IFTR, IFTL, 6, 4, iuv(0), dF);
  patch(body, IBBL, IBBR, IBTL, IBTR, 6, 4, iuv(0.5), dB);
  patch(body, IBBR, IFBR, IBTR, IFTR, 6, 4, iuv(0), dR);
  patch(body, IFBL, IBBL, IFTL, IBTL, 6, 4, iuv(0.5), dL);
  patch(body, IBBL, IBBR, IFBL, IFBR, 3, 3, (p, u, v) => ruv(REG.interior, 0.03 + u * 0.94, 0.02 + v * 0.30));

  // rolled top rail: a mitred 8-sided tube round the opening, with dents
  const railPts = [BTL, BTR, FTR, FTL].map((p) => p.slice());
  const loop = []; for (let i = 0; i < 4; i++) { const a = railPts[i], b = railPts[(i + 1) % 4]; loop.push(a, lerp3(a, b, 0.5)); }
  const RS = 8, RR = 0.04, rails = [];
  const railDisp = dents([{ c: [-0.55, 1.05, 0.62], r: 0.2, d: [0, -0.04, -0.035] }, { c: [0.6, 1.4, -0.62], r: 0.18, d: [0, -0.03, 0.03] }, { c: [-0.84, 1.2, -0.2], r: 0.2, d: [0.03, -0.02, 0] }]);
  loop.forEach((p, i) => {
    const prev = loop[(i + loop.length - 1) % loop.length], next = loop[(i + 1) % loop.length];
    const d0 = nrm(sub(p, prev)), d1 = nrm(sub(next, p));
    const t = nrm([d0[0] + d1[0], d0[1] + d1[1], d0[2] + d1[2]]), mit = 1 / Math.max(0.5, d0[0] * t[0] + d0[1] * t[1] + d0[2] * t[2]);
    let N = [0, 1, 0]; const dotNT = N[0] * t[0] + N[1] * t[1] + N[2] * t[2]; N = nrm([N[0] - t[0] * dotNT, N[1] - t[1] * dotNT, N[2] - t[2] * dotNT]);
    const Bv = nrm(crs(t, N));
    const ring = [];
    for (let k = 0; k < RS; k++) {
      const a = ((k + 0.5) / RS) * 6.2832, c = Math.cos(a) * RR, s = Math.sin(a) * RR * mit;
      const q = [p[0] + N[0] * c + Bv[0] * s, p[1] + N[1] * c + Bv[1] * s, p[2] + N[2] * c + Bv[2] * s], d = railDisp(q);
      ring.push([q[0] + d[0], q[1] + d[1], q[2] + d[2]]);
    }
    rails.push(ring);
  });
  for (let i = 0; i < loop.length; i++) {
    const A = rails[i], C = rails[(i + 1) % loop.length], off = ((i * 0.13) % 0.5);
    for (let k = 0; k < RS; k++) {
      const k2 = (k + 1) % RS, v0 = k / RS, v1 = (k + 1) / RS;
      Q(body, [A[k], A[k2], C[k2], C[k]], [ruv(REG.rail, off, v0), ruv(REG.rail, off, v1), ruv(REG.rail, off + 0.5, v1), ruv(REG.rail, off + 0.5, v0)]);
    }
  }

  // fork pockets: hollow channels down each side, the left one bent down at the mouth, the right crushed
  function pocket(side, rings) {
    const hx = 0.055, hy = 0.085, t = 0.014, yc = 0.41;
    const rs = rings.map((k) => {
      const cx = hw(yc) - 0.01 + hx + (k.dx || 0), cy = yc + (k.dy || 0), sy = k.sy || 1, cs = Math.cos(k.roll || 0), sn = Math.sin(k.roll || 0);
      const mk = (ax, ay) => { const ly = ay * sy, rx = ax * cs - ly * sn, ry = ax * sn + ly * cs; return [side * (cx + rx), cy + ry, k.z]; };
      return { o: [mk(-hx, -hy), mk(hx, -hy), mk(hx, hy), mk(-hx, hy)], i: [mk(-hx + t, -hy + t), mk(hx - t, -hy + t), mk(hx - t, hy - t), mk(-hx + t, hy - t)] };
    });
    const fz = (z) => (z + 0.7) / 1.4;
    for (let k = 0; k < rs.length - 1; k++) for (let s = 0; s < 4; s++) {
      const s2 = (s + 1) % 4, u0 = fz(rings[k].z), u1 = fz(rings[k + 1].z);
      Q(body, [rs[k].o[s], rs[k].o[s2], rs[k + 1].o[s2], rs[k + 1].o[s]], [ruv(REG.pocket, u0, 0.55), ruv(REG.pocket, u0, 0.95), ruv(REG.pocket, u1, 0.95), ruv(REG.pocket, u1, 0.55)]);
      Q(body, [rs[k].i[s], rs[k].i[s2], rs[k + 1].i[s2], rs[k + 1].i[s]], [ruv(REG.pocket, u0, 0.05), ruv(REG.pocket, u0, 0.45), ruv(REG.pocket, u1, 0.45), ruv(REG.pocket, u1, 0.05)]);
    }
    for (const e of [rs[0], rs[rs.length - 1]]) for (let s = 0; s < 4; s++) { const s2 = (s + 1) % 4; Q(body, [e.o[s], e.o[s2], e.i[s2], e.i[s]], rectUV(REG.pocket, ++uvSeed)); }
  }
  pocket(-1, [{ z: -0.66 }, { z: -0.2 }, { z: 0.25, dy: -0.012, roll: 0.05 }, { z: 0.66, dy: -0.075, dx: -0.03, roll: 0.3, sy: 0.9 }]);
  pocket(1, [{ z: -0.66, dy: 0.008 }, { z: -0.2 }, { z: 0.25, dx: 0.012, sy: 0.88 }, { z: 0.66, dy: 0.015, dx: 0.02, sy: 0.55, roll: -0.12 }]);

  // skids under the floor
  for (const x of [-0.62, 0, 0.62]) box(body, x - 0.04, 0, -0.62, x + 0.04, 0.1, 0.62, REG.gen, true);

  // hinge brackets and the pin along the back rail
  const hingeY = 1.485, hingeZ = -0.655;
  for (const x of [-0.7, -0.2, 0.2, 0.7]) box(body, x - 0.045, 1.43, -0.7, x + 0.045, 1.5, -0.62, REG.gen, true);
  cyl(body, [-0.88, hingeY, hingeZ], [-0.02, hingeY, hingeZ], 0.011, 6, REG.gen);
  // the lost lid's hinge: a bent stub and a sheared knuckle still on its pin
  cyl(body, [0.02, hingeY, hingeZ], [0.2, hingeY - 0.01, hingeZ], 0.011, 6, REG.gen);
  cyl(body, [0.58, hingeY, hingeZ], [0.74, hingeY - 0.035, hingeZ + 0.01], 0.011, 6, REG.gen);
  cyl(body, [0.66, hingeY - 0.02, hingeZ + 0.005], [0.8, hingeY - 0.045, hingeZ + 0.012], 0.024, 6, REG.lidEdge);

  // ---- lid: its own mesh, origin on the hinge line, flipped back and cracked ----
  const L = new MB();
  const x0 = -0.44, x1 = 0.44, z0 = 0.02, z1 = 1.36, nx = 4, nz = 6, yT = 0.02, yU = -0.01;
  const warp = (x, z) => 0.03 * Math.exp(-(((x + 0.44) ** 2 + (z - 1.36) ** 2) / 0.05)) - 0.012 * Math.exp(-(((x + 0.25) ** 2 + (z - 0.9) ** 2) / 0.04)) - 0.01 * (1 - (x / 0.44) ** 2);
  const lidPlate = (y, Rg) => {
    const ids = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + ((x1 - x0) * i) / nx, z = z0 + ((z1 - z0) * j) / nz, q = pxy(Rg, x, z);
      ids.push(L.v(x, y + warp(x, z), z, q[0] / AT, 1 - q[1] / AT));
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = ids[j * (nx + 1) + i], b = a + 1, d = ids[(j + 1) * (nx + 1) + i], c = d + 1;
      if (i === 0 && j === nz - 1) L.tri(a, b, c); else L.quad(a, b, c, d);
    }
  };
  lidPlate(yT, REG.lidTop); lidPlate(yU, REG.lidUnder);
  const edgeUV = (s, t) => ruv(REG.lidEdge, s, t);
  const dz = (z1 - z0) / nz, dx = (x1 - x0) / nx, sk = -0.05;
  for (let j = 0; j < nz; j++) {
    const za = z0 + j * dz, zb2 = za + dz, s0 = j / nz, s1 = (j + 1) / nz;
    if (j !== nz - 1) { L.quad(...[[x0, yT + warp(x0, za), za, s0, 0.95], [x0, yT + warp(x0, zb2), zb2, s1, 0.95], [x0, sk, zb2, s1, 0.05], [x0, sk, za, s0, 0.05]].map((q) => L.v(q[0], q[1], q[2], ...edgeUV(q[3], q[4])))); }
    L.quad(...[[x1, yT + warp(x1, za), za, s0, 0.95], [x1, yT + warp(x1, zb2), zb2, s1, 0.95], [x1, sk, zb2, s1, 0.05], [x1, sk, za, s0, 0.05]].map((q) => L.v(q[0], q[1], q[2], ...edgeUV(q[3], q[4]))));
  }
  for (let i = 1; i < nx; i++) {
    const xa = x0 + i * dx, xb = xa + dx, s0 = i / nx, s1 = (i + 1) / nx;
    L.quad(...[[xa, yT + warp(xa, z1), z1, s0, 0.95], [xb, yT + warp(xb, z1), z1, s1, 0.95], [xb, sk, z1, s1, 0.05], [xa, sk, z1, s0, 0.05]].map((q) => L.v(q[0], q[1], q[2], ...edgeUV(q[3], q[4]))));
  }
  // knuckles on the hinge line, a handle bar across the front
  for (const kx of [-0.335, 0.335]) { cyl(L, [kx - 0.07, 0, 0], [kx + 0.07, 0, 0], 0.026, 6, REG.lidEdge); box(L, kx - 0.07, -0.012, 0, kx + 0.07, 0.022, 0.05, REG.lidEdge, true); }
  box(L, -0.2, 0.02, 1.2, -0.17, 0.065, 1.24, REG.lidEdge, true); box(L, 0.17, 0.02, 1.2, 0.2, 0.065, 1.24, REG.lidEdge, true);
  box(L, -0.2, 0.06, 1.2, 0.2, 0.09, 1.24, REG.lidEdge, true);

  const bodyMesh = new THREE.Mesh(body.geo(), steelMat); bodyMesh.name = "body";
  const lid = new THREE.Mesh(L.geo(), plasticMat); lid.name = "lid";
  lid.position.set(-0.445, hingeY, hingeZ);
  lid.rotation.set(-(96 * Math.PI) / 180, 0.02, 0.035, "XYZ");
  const grp = new THREE.Group(); grp.name = "dumpster";
  grp.add(bodyMesh, lid);
  return grp;
}
