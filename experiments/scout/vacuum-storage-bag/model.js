import * as THREE from "three";

// Vacuum storage bag, lying flat over a squashed duvet. 0.8 long (X), 0.6 wide (Z), 0.12 thick.
// One shell: a 9 x 6 grid for the top (the duvet's big folds), a skirt round the sealed rim,
// a flat bottom, and a low valve disc that rides the top. Second shape: breathed back, puffed to ~0.22.

// ---- the grid -------------------------------------------------------------------------------
const XS = [-0.40, -0.31, -0.18, -0.05, 0.08, 0.20, 0.30, 0.355, 0.40];
const ZS = [-0.30, -0.21, -0.07, 0.07, 0.21, 0.30];
const NX = 9, NZ = 6;

// heights, rows j = 0..5 (z back to front), columns i = 0..8 (x left to right)
const HA = [
  [0.006, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.006],
  [0.008, 0.050, 0.086, 0.100, 0.082, 0.094, 0.030, 0.040, 0.008],
  [0.008, 0.062, 0.108, 0.120, 0.098, 0.112, 0.032, 0.040, 0.008],
  [0.008, 0.056, 0.094, 0.088, 0.066, 0.086, 0.028, 0.040, 0.008],
  [0.008, 0.044, 0.074, 0.092, 0.074, 0.064, 0.026, 0.014, 0.024],
  [0.006, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.024, 0.034],
];
const HB = [
  [0.006, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.006],
  [0.008, 0.100, 0.170, 0.195, 0.190, 0.165, 0.075, 0.040, 0.008],
  [0.008, 0.125, 0.205, 0.222, 0.218, 0.195, 0.085, 0.040, 0.008],
  [0.008, 0.120, 0.200, 0.218, 0.208, 0.188, 0.080, 0.040, 0.008],
  [0.008, 0.095, 0.165, 0.188, 0.180, 0.150, 0.065, 0.014, 0.024],
  [0.006, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.024, 0.034],
];

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// small fixed wobble so the folds are not on a ruled grid (same in both shapes)
const JIT = (() => {
  const r = rng(77), t = [];
  for (let j = 0; j < NZ; j++) { t.push([]); for (let i = 0; i < NX; i++) t[j].push([(r() - 0.5) * 0.024, (r() - 0.5) * 0.03]); }
  return t;
})();

function gridPositions(puffed) {
  const H = puffed ? HB : HA, P = [];
  for (let j = 0; j < NZ; j++) {
    const row = [];
    for (let i = 0; i < NX; i++) {
      let x = XS[i], z = ZS[j];
      if (i >= 1 && i <= 5 && j >= 1 && j <= 4) { x += JIT[j][i][0]; z += JIT[j][i][1]; }
      if (i === 0 && j === 0) { x = -0.372; z = -0.272; }
      if (i === 8 && j === 0) { x = 0.372; z = -0.272; }
      if (i === 0 && j === 5) { x = -0.372; z = 0.272; }
      if (i === 8 && j === 5) { x = 0.385; z = 0.285; }
      if (puffed && i >= 1 && i <= 6 && j >= 1 && j <= 4) { x *= 0.965; z *= 0.955; }
      row.push([x, H[j][i], z]);
    }
    P.push(row);
  }
  return P;
}

// the sealed rim, clockwise seen from above
const RING = [];
for (let i = 0; i <= 8; i++) RING.push([i, 0]);
for (let j = 1; j <= 5; j++) RING.push([8, j]);
for (let i = 7; i >= 0; i--) RING.push([i, 5]);
for (let j = 4; j >= 1; j--) RING.push([0, j]);
const NR = RING.length; // 26

// valve: centre on the film between the duvet's end and the zip
const VC = { x: 0.322, z: 0.0 };
const VR_BASE = 0.026, VR_TOP = 0.019;

// canvas layout (1024 x 1024): top 0..768, skirt strip 776..796, underside 804..1004
const CW = 1024, CTH = 768;
const topU = (x) => (x + 0.4) / 0.8;
const topY = (z) => ((z + 0.3) / 0.6) * CTH;
const botY = (z) => 804 + ((z + 0.3) / 0.6) * 200;
const toV = (cy) => 1 - cy / CW;

function bil(P, fx, fz) {
  const a = P[2][6], b = P[2][7], c = P[3][6], d = P[3][7];
  const w = [(1 - fx) * (1 - fz), fx * (1 - fz), (1 - fx) * fz, fx * fz];
  return [0, 1, 2].map((k) => a[k] * w[0] + b[k] * w[1] + c[k] * w[2] + d[k] * w[3]);
}

function buildGeometry() {
  const PA = gridPositions(false), PB = gridPositions(true);
  const posA = [], posB = [], uv = [], idx = [];
  const add = (a, b, u, v) => { posA.push(a[0], a[1], a[2]); posB.push(b[0], b[1], b[2]); uv.push(u, v); return posA.length / 3 - 1; };

  // top
  const top = [];
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const a = PA[j][i];
    top[j * NX + i] = add(a, PB[j][i], topU(a[0]), toV(topY(a[2])));
  }
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) {
    const a = top[j * NX + i], b = top[j * NX + i + 1], c = top[(j + 1) * NX + i], d = top[(j + 1) * NX + i + 1];
    if ((i + j) % 2 === 0) idx.push(a, c, b, b, c, d);
    else idx.push(a, c, d, a, d, b);
  }

  // skirt: one column per rim point, plus a repeat so the print can wrap
  const cum = [0];
  for (let k = 1; k <= NR; k++) {
    const p = PA[RING[k % NR][1]][RING[k % NR][0]], q = PA[RING[k - 1][1]][RING[k - 1][0]];
    cum.push(cum[k - 1] + Math.hypot(p[0] - q[0], p[2] - q[2]));
  }
  const total = cum[NR];
  const skT = [], skB = [];
  for (let k = 0; k <= NR; k++) {
    const [i, j] = RING[k % NR], a = PA[j][i], b = PB[j][i], u = cum[k] / total;
    skT.push(add(a, b, u, toV(776)));
    skB.push(add([a[0], 0, a[2]], [b[0], 0, b[2]], u, toV(796)));
  }
  for (let k = 0; k < NR; k++) idx.push(skT[k], skT[k + 1], skB[k], skT[k + 1], skB[k + 1], skB[k]);

  // flat bottom, fanned
  const bot = [];
  for (let k = 0; k < NR; k++) {
    const [i, j] = RING[k], a = PA[j][i], b = PB[j][i];
    bot.push(add([a[0], 0, a[2]], [b[0], 0, b[2]], topU(a[0]), toV(botY(a[2]))));
  }
  for (let k = 1; k < NR - 1; k++) idx.push(bot[0], bot[k], bot[k + 1]);

  // valve disc: conforms to the top in both shapes, so it rides the puff
  const fx0 = (VC.x - XS[6]) / (XS[7] - XS[6]), fz0 = (VC.z - ZS[2]) / (ZS[3] - ZS[2]);
  const vert = (r, th, dy) => {
    const fx = fx0 + (r * Math.cos(th)) / (XS[7] - XS[6]), fz = fz0 + (r * Math.sin(th)) / (ZS[3] - ZS[2]);
    const a = bil(PA, fx, fz), b = bil(PB, fx, fz);
    return add([a[0], a[1] + dy, a[2]], [b[0], b[1] + dy, b[2]], topU(a[0]), toV(topY(a[2])));
  };
  const vb = [], vt = [];
  for (let k = 0; k < 8; k++) { const th = (k * Math.PI) / 4; vb.push(vert(VR_BASE, th, -0.003)); vt.push(vert(VR_TOP, th, 0.011)); }
  const vc = vert(0, 0, 0.002); // the open stem: the cap is gone
  for (let k = 0; k < 8; k++) {
    const n = (k + 1) % 8;
    idx.push(vt[k], vt[n], vb[k], vt[n], vb[n], vb[k]);
    idx.push(vc, vt[n], vt[k]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(posA, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const gb = new THREE.BufferGeometry();
  gb.setAttribute("position", new THREE.Float32BufferAttribute(posB, 3));
  gb.setIndex(idx);
  gb.computeVertexNormals();
  const mp = new THREE.Float32BufferAttribute(posB, 3); mp.name = "puffed";
  const mn = new THREE.Float32BufferAttribute(gb.getAttribute("normal").array.slice(), 3); mn.name = "puffed";
  geo.morphAttributes.position = [mp];
  geo.morphAttributes.normal = [mn];

  return { geo, cutU: [cum[12] / total, cum[14] / total] };
}

// ---- textures -------------------------------------------------------------------------------
function cv(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }

function paint(cutU) {
  const W = CW, TH = CTH;
  const R = rng(20261210);
  const rn = (a, b) => a + (b - a) * R();
  const col = cv(W, W), g = col.getContext("2d");
  const hc = cv(W, W), h = hc.getContext("2d");
  const DX0 = 46, DX1 = 900, DY0 = 44, DY1 = 724;

  // ---------- creases (shared by height and dirt) ----------
  const creases = [];
  const inside = () => { for (;;) { const x = rn(10, 1010), y = rn(8, 760); if ((x > DX0 && x < DX1 && y > DY0 && y < DY1) || R() < 0.2) return [x, y]; } };
  for (let c = 0; c < 46; c++) {
    const [cx, cy] = inside(), base = rn(0, Math.PI), n = Math.floor(rn(12, 26));
    for (let k = 0; k < n; k++) {
      const a = base + rn(-1.3, 1.3), len = rn(10, 52);
      creases.push([cx + rn(-60, 60), cy + rn(-50, 50), a, len]);
    }
  }
  for (let k = 0; k < 320; k++) { const [x, y] = inside(); creases.push([x, y, rn(0, Math.PI * 2), rn(8, 44)]); }

  const folds = [];
  for (let k = 0; k < 16; k++) {
    let x = rn(DX0, DX1), y = rn(DY0, DY1), a = rn(0.2, 1.1) * (R() < 0.5 ? 1 : -1) + (R() < 0.5 ? 0 : Math.PI);
    const pts = [[x, y]];
    for (let s = 0; s < 5; s++) { a += rn(-0.45, 0.45); x += Math.cos(a) * rn(50, 120); y += Math.sin(a) * rn(50, 120); pts.push([x, y]); }
    folds.push([pts, rn(10, 26)]);
  }

  // ---------- height map ----------
  h.fillStyle = "#808080"; h.fillRect(0, 0, W, W);
  const fc = cv(W, W), f = fc.getContext("2d");
  f.lineCap = "round"; f.lineJoin = "round";
  // quilt seams sunk, pillows between them
  f.strokeStyle = "rgba(0,0,0,0.5)"; f.lineWidth = 5;
  for (let x = DX0 + 170; x < DX1; x += 170) { f.beginPath(); f.moveTo(x, DY0); f.lineTo(x, DY1); f.stroke(); }
  for (let y = DY0 + 170; y < DY1; y += 170) { f.beginPath(); f.moveTo(DX0, y); f.lineTo(DX1, y); f.stroke(); }
  for (const [pts, w] of folds) {
    f.strokeStyle = "rgba(255,255,255,0.34)"; f.lineWidth = w;
    f.beginPath(); pts.forEach((p, k) => (k ? f.lineTo(p[0], p[1]) : f.moveTo(p[0], p[1]))); f.stroke();
    f.strokeStyle = "rgba(0,0,0,0.30)"; f.lineWidth = w * 0.7;
    f.beginPath(); pts.forEach((p, k) => (k ? f.lineTo(p[0] + 9, p[1] + 7) : f.moveTo(p[0] + 9, p[1] + 7))); f.stroke();
  }
  const hasFilter = typeof h.filter === "string";
  if (hasFilter) h.filter = "blur(6px)";
  h.drawImage(fc, 0, 0);
  if (hasFilter) h.filter = "none";
  h.lineCap = "round";
  for (const [x, y, a, len] of creases) {
    const nx = -Math.sin(a), ny = Math.cos(a), kx = rn(-3, 3), ky = rn(-3, 3);
    const mx = x + Math.cos(a) * len * 0.5 + kx, my = y + Math.sin(a) * len * 0.5 + ky;
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len;
    h.lineWidth = 1.3; h.strokeStyle = "rgba(255,255,255,0.55)";
    h.beginPath(); h.moveTo(x + nx, y + ny); h.lineTo(mx + nx, my + ny); h.lineTo(ex + nx, ey + ny); h.stroke();
    h.strokeStyle = "rgba(0,0,0,0.6)";
    h.beginPath(); h.moveTo(x - nx, y - ny); h.lineTo(mx - nx, my - ny); h.lineTo(ex - nx, ey - ny); h.stroke();
  }
  // double zip ridge with a split near the front corner
  const zipX = topU(0.355) * W;
  const zipRun = (fn) => { fn(40, 636); fn(672, 730); };
  for (const dx of [-7, 7]) zipRun((a, b) => {
    h.strokeStyle = "rgba(255,255,255,0.9)"; h.lineWidth = 5; h.beginPath(); h.moveTo(zipX + dx, a); h.lineTo(zipX + dx, b); h.stroke();
    h.strokeStyle = "rgba(0,0,0,0.5)"; h.lineWidth = 2; h.beginPath(); h.moveTo(zipX + dx + 4, a); h.lineTo(zipX + dx + 4, b); h.stroke();
  });
  // valve disc, rim and open stem
  const vx = topU(VC.x) * W, vy = topY(VC.z);
  const disc = (r, c) => { h.fillStyle = c; h.beginPath(); h.arc(vx, vy, r, 0, Math.PI * 2); h.fill(); };
  disc(34, "#909090"); disc(24, "#a8a8a8"); disc(14, "#e0e0e0"); disc(9, "#303030");
  // water spots
  for (let k = 0; k < 24; k++) {
    const [x, y] = inside(), r = rn(5, 18);
    h.strokeStyle = "rgba(255,255,255,0.25)"; h.lineWidth = 1.5; h.beginPath(); h.arc(x, y, r, 0, Math.PI * 2); h.stroke();
  }
  // skirt strip and underside: the underside is the top, squashed
  h.fillStyle = "#808080"; h.fillRect(0, TH, W, 40);
  h.drawImage(hc, 0, 0, W, TH, 0, 804, W, 200);

  // ---------- colour ----------
  // 1. the film margin, chalky and yellowed
  g.fillStyle = "#a8ada3"; g.fillRect(0, 0, W, W);
  for (let k = 0; k < 40; k++) {
    const x = rn(0, W), y = rn(0, TH), r = rn(30, 120), gr = g.createRadialGradient(x, y, 0, x, y, r);
    const c = R() < 0.5 ? "rgba(214,208,170," : "rgba(150,156,150,";
    gr.addColorStop(0, c + rn(0.15, 0.3) + ")"); gr.addColorStop(1, c + "0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // duvet under the film: faded cream with sage-blue stripes, quilted in boxes
  g.save();
  g.beginPath(); g.roundRect(DX0, DY0, DX1 - DX0, DY1 - DY0, 30); g.clip();
  g.fillStyle = "#d2c196"; g.fillRect(DX0, DY0, DX1 - DX0, DY1 - DY0);
  for (let k = 0; k < 14; k++) {
    if (k % 2 === 0) continue;
    for (let s = 0; s < 8; s++) {
      g.fillStyle = `rgb(${Math.floor(rn(84, 112))},${Math.floor(rn(124, 150))},${Math.floor(rn(146, 170))})`;
      g.fillRect(DX0 + k * 64 + rn(-2, 2), DY0 + s * 85, 64 + rn(-3, 3), 86);
    }
  }
  // sun fade, uneven
  for (let k = 0; k < 90; k++) {
    const x = rn(DX0, DX1), y = rn(DY0, DY1), r = rn(40, 200), gr = g.createRadialGradient(x, y, 0, x, y, r);
    const c = R() < 0.55 ? "rgba(244,238,220," : "rgba(130,108,76,";
    gr.addColorStop(0, c + rn(0.08, 0.22) + ")"); gr.addColorStop(1, c + "0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // quilt boxes: puffed middles, stitched seams
  for (let bx = 0; bx < 5; bx++) for (let by = 0; by < 4; by++) {
    const x0 = DX0 + bx * 170, y0 = DY0 + by * 170, cx = x0 + 85, cy = y0 + 85, gr = g.createRadialGradient(cx, cy, 10, cx, cy, 130);
    gr.addColorStop(0, "rgba(255,250,235,0.14)"); gr.addColorStop(1, "rgba(60,48,36,0.2)");
    g.fillStyle = gr; g.fillRect(x0, y0, 170, 170);
  }
  g.setLineDash([9, 7]); g.strokeStyle = "rgba(70,66,56,0.4)"; g.lineWidth = 2;
  for (let x = DX0 + 170; x < DX1; x += 170) { g.beginPath(); g.moveTo(x, DY0); g.lineTo(x, DY1); g.stroke(); }
  for (let y = DY0 + 170; y < DY1; y += 170) { g.beginPath(); g.moveTo(DX0, y); g.lineTo(DX1, y); g.stroke(); }
  g.setLineDash([]);
  // 5. stains: tide marks with darker rims, soaked up from the low side
  for (let k = 0; k < 7; k++) {
    const cx = rn(DX0 + 80, DX1 - 80), cy = rn(300, DY1 - 20), n = 14, rad = rn(50, 130), pts = [];
    for (let s = 0; s < n; s++) { const a = (s / n) * Math.PI * 2, r = rad * rn(0.65, 1.1); pts.push([cx + Math.cos(a) * r * 1.4, cy + Math.sin(a) * r * 0.8]); }
    g.beginPath(); pts.forEach((p, s) => (s ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
    g.fillStyle = "rgba(168,132,82,0.26)"; g.fill();
    g.strokeStyle = "rgba(108,78,40,0.4)"; g.lineWidth = rn(2, 4); g.stroke();
  }
  // mildew: grey-green fur, black pepper, packed along seams and the low side
  for (let c = 0; c < 32; c++) {
    const cx = rn(DX0 + 10, DX1 - 10), cy = R() < 0.6 ? rn(380, DY1 - 10) : rn(DY0, DY1), r = rn(25, 100);
    const n = Math.floor(r * 1.2);
    for (let s = 0; s < n; s++) {
      const a = rn(0, Math.PI * 2), d = r * Math.sqrt(R()) * 0.9, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.7, rr = rn(2, 11) * (1 - d / (r * 1.4));
      const t = R();
      g.fillStyle = t < 0.4 ? `rgba(54,62,42,${rn(0.3, 0.6)})` : t < 0.8 ? `rgba(112,128,96,${rn(0.25, 0.5)})` : `rgba(26,28,22,${rn(0.4, 0.7)})`;
      g.beginPath(); g.arc(x, y, Math.max(1, rr), 0, Math.PI * 2); g.fill();
    }
  }
  g.restore();
  // 2. milky film over everything
  g.fillStyle = "rgba(224,229,227,0.30)"; g.fillRect(0, 0, W, TH);
  // low side and edges: dirt packed along the rim and the side it lies on
  const edge = (x0, y0, x1, y1, rect, a) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, `rgba(76,62,44,${a})`); gr.addColorStop(1, "rgba(76,62,44,0)");
    g.fillStyle = gr; g.fillRect(...rect);
  };
  edge(0, 0, 0, 70, [0, 0, W, 70], 0.5); edge(0, TH, 0, TH - 110, [0, TH - 110, W, 110], 0.65);
  edge(0, 0, 80, 0, [0, 0, 80, TH], 0.55); edge(W, 0, W - 60, 0, [W - 60, 0, 60, TH], 0.45);
  // 3. dirt in the creases
  g.lineCap = "round";
  for (const [x, y, a, len] of creases) {
    g.strokeStyle = `rgba(66,54,40,${rn(0.05, 0.15)})`; g.lineWidth = rn(1.5, 3);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  for (const [pts, w] of folds) {
    g.strokeStyle = "rgba(70,58,42,0.16)"; g.lineWidth = w * 0.4;
    g.beginPath(); pts.forEach((p, k) => (k ? g.lineTo(p[0] + 9, p[1] + 7) : g.moveTo(p[0] + 9, p[1] + 7))); g.stroke();
  }
  // 6. scuffs: milky patches and scratches
  for (let k = 0; k < 34; k++) {
    const x = rn(0, W), y = rn(0, TH), r = rn(30, 140), gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(238,241,238,${rn(0.22, 0.5)})`); gr.addColorStop(1, "rgba(238,241,238,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let k = 0; k < 380; k++) {
    const x = rn(0, W), y = rn(0, TH), a = rn(-0.5, 0.5) + (R() < 0.3 ? 1.1 : 0), len = rn(14, 90);
    g.strokeStyle = `rgba(246,246,240,${rn(0.1, 0.3)})`; g.lineWidth = rn(0.8, 1.4);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  // water spots on the film
  for (let k = 0; k < 34; k++) {
    const x = rn(0, W), y = rn(0, TH), r = rn(5, 24);
    g.fillStyle = "rgba(210,205,190,0.12)"; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = `rgba(104,92,70,${rn(0.2, 0.42)})`; g.lineWidth = rn(1, 2.2); g.beginPath(); g.arc(x, y, r, rn(0, 1), Math.PI * rn(1.5, 2) + 1); g.stroke();
  }
  // 7. print, faded, cracked and flaking all through
  const pc = cv(W, TH), p = pc.getContext("2d");
  p.fillStyle = "#2c5aa6"; p.strokeStyle = "#2c5aa6"; p.textBaseline = "alphabetic";
  p.font = "bold 124px Arial, Helvetica, sans-serif"; if ("letterSpacing" in p) p.letterSpacing = "8px";
  p.fillText("NESTAIR", 96, 232);
  p.font = "bold 38px Arial, Helvetica, sans-serif"; if ("letterSpacing" in p) p.letterSpacing = "9px";
  p.fillText("SPACE SAVER BAG", 102, 292);
  p.fillRect(102, 312, 560, 12);
  p.font = "26px Arial, Helvetica, sans-serif"; if ("letterSpacing" in p) p.letterSpacing = "3px";
  p.fillText("JUMBO  80 x 60 cm   reusable   double zip seal", 102, 368);
  // compress icon: a box with two arrows pressing in
  p.lineWidth = 9; p.strokeRect(700, 150, 140, 150);
  for (const s of [1, -1]) { p.beginPath(); p.moveTo(770 - 34, 225 - s * 62); p.lineTo(770 + 34, 225 - s * 62); p.lineTo(770, 225 - s * 14); p.closePath(); p.fill(); }
  p.font = "bold 22px Arial, Helvetica, sans-serif"; p.fillText("AIR OUT", 710, 334);
  // along the zip flange and the lower margin
  p.save(); p.translate(1004, 640); p.rotate(-Math.PI / 2); p.font = "bold 20px Arial, Helvetica, sans-serif"; if ("letterSpacing" in p) p.letterSpacing = "3px";
  p.fillText("NESTAIR   NESTAIR   NESTAIR   NESTAIR   NESTAIR", 0, 0); p.restore();
  p.font = "bold 20px Arial, Helvetica, sans-serif"; if ("letterSpacing" in p) p.letterSpacing = "4px";
  p.fillText("SPACE SAVER   *   SPACE SAVER   *   SPACE SAVER   *   SPACE SAVER   *   SPACE SAVER", 70, 752);
  p.fillRect(60, 18, 820, 8);
  // flake it
  p.globalCompositeOperation = "destination-out";
  for (let k = 0; k < 17000; k++) { p.fillStyle = `rgba(0,0,0,${rn(0.4, 1)})`; p.beginPath(); p.arc(rn(0, W), rn(0, TH), rn(0.5, 2.4), 0, Math.PI * 2); p.fill(); }
  for (let k = 0; k < 160; k++) {
    const x = rn(0, W), y = rn(0, TH), a = rn(0, Math.PI), len = rn(8, 46);
    p.strokeStyle = "rgba(0,0,0,0.8)"; p.lineWidth = rn(0.8, 1.8); p.beginPath(); p.moveTo(x, y); p.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); p.stroke();
  }
  for (let k = 0; k < 18; k++) {
    const x = rn(0, W), y = rn(0, TH), r = rn(30, 110), gr = p.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(0,0,0,${rn(0.3, 0.7)})`); gr.addColorStop(1, "rgba(0,0,0,0)"); p.fillStyle = gr; p.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.globalAlpha = 0.7; g.drawImage(pc, 0, 0); g.globalAlpha = 1;
  // zip: two raised ridges, grooved between, grime in the track, split at the front corner
  zipRun((a, b) => {
    g.fillStyle = "rgba(96,92,80,0.45)"; g.fillRect(zipX - 5, a, 10, b - a);
    for (const dx of [-7, 7]) { g.fillStyle = "rgba(226,224,212,0.9)"; g.fillRect(zipX + dx - 3, a, 6, b - a); g.fillStyle = "rgba(90,84,70,0.45)"; g.fillRect(zipX + dx + 3, a, 2, b - a); }
  });
  for (let k = 0; k < 160; k++) { g.fillStyle = `rgba(60,50,36,${rn(0.15, 0.45)})`; g.fillRect(zipX + rn(-11, 11), rn(40, 730), rn(1, 3), rn(2, 6)); }
  // grime where the track ends at the split
  for (const y of [636, 672]) { const gr = g.createRadialGradient(zipX, y, 0, zipX, y, 26); gr.addColorStop(0, "rgba(60,48,34,0.55)"); gr.addColorStop(1, "rgba(60,48,34,0)"); g.fillStyle = gr; g.fillRect(zipX - 26, y - 26, 52, 52); }
  // valve: a low disc with its cap gone, the stem open and dark
  const ring = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(vx, vy, r, 0, Math.PI * 2); g.fill(); };
  ring(34, "#a9a89a"); ring(24, "#c4c2b0"); ring(14, "#d9d6c4"); ring(10, "#bdb9a4"); ring(8, "#26231d");
  g.strokeStyle = "rgba(70,60,44,0.5)"; g.lineWidth = 2; g.beginPath(); g.arc(vx, vy, 24, 0, Math.PI * 2); g.stroke();
  const smear = g.createRadialGradient(vx + 8, vy + 14, 2, vx + 8, vy + 14, 34); smear.addColorStop(0, "rgba(70,56,38,0.4)"); smear.addColorStop(1, "rgba(70,56,38,0)");
  g.fillStyle = smear; g.fillRect(vx - 40, vy - 30, 90, 90);
  // 2'. fine grain all over: specks and fibres, a little lighter and darker
  for (let k = 0; k < 80000; k++) {
    const x = rn(0, W), y = rn(0, TH), s = rn(1, 3.6);
    g.fillStyle = R() < 0.5 ? `rgba(250,250,242,${rn(0.06, 0.22)})` : `rgba(40,34,26,${rn(0.06, 0.22)})`;
    g.fillRect(x, y, s, s * rn(0.6, 1.4));
  }
  for (let k = 0; k < 3200; k++) {
    const x = rn(0, W), y = rn(0, TH), a = rn(0, Math.PI * 2), len = rn(4, 14);
    g.strokeStyle = R() < 0.5 ? "rgba(248,246,236,0.2)" : "rgba(50,42,30,0.2)"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
  }
  // brittle seam: the rim, a little frayed
  for (let k = 0; k < 220; k++) {
    const side = Math.floor(rn(0, 4)), t = rn(0, 1), x = side === 0 ? t * W : side === 1 ? t * W : side === 2 ? 0 : W, y = side === 0 ? 0 : side === 1 ? TH : t * TH;
    g.fillStyle = `rgba(236,236,224,${rn(0.3, 0.7)})`; g.fillRect(side >= 2 ? (side === 2 ? 0 : W - 4) : x, side < 2 ? (side === 0 ? 0 : TH - 4) : y, side >= 2 ? 4 : rn(3, 9), side < 2 ? 4 : rn(3, 9));
  }
  // skirt strip
  g.fillStyle = "#b5b3a0"; g.fillRect(0, TH, W, 40);
  for (let k = 0; k < 2600; k++) { g.fillStyle = R() < 0.5 ? "rgba(240,238,226,0.25)" : "rgba(50,42,30,0.3)"; g.fillRect(rn(0, W), rn(TH, TH + 36), rn(1, 4), rn(1, 3)); }
  g.fillStyle = "rgba(60,50,36,0.3)"; g.fillRect(0, TH + 18, W, 22);

  // underside: seen through the film from below, darker and dirtier
  g.drawImage(col, 0, 0, W, TH, 0, 804, W, 200);
  g.fillStyle = "rgba(34,28,20,0.4)"; g.fillRect(0, 804, W, 200);
  for (let k = 0; k < 40; k++) {
    const x = rn(0, W), y = rn(804, 1004), r = rn(20, 90), gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(70,56,36,0.4)"); gr.addColorStop(1, "rgba(70,56,36,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // fix the strip and underside between the regions, then cut the torn corner through every layer
  const cutTop = (c) => {
    const poly = [[1024, 636], [1000, 650], [990, 668], [1012, 690], [972, 708], [982, 728], [950, 742], [944, 768], [1030, 780], [1030, 630]];
    c.beginPath(); poly.forEach((q, k) => (k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath();
  };
  g.save(); cutTop(g); g.strokeStyle = "rgba(244,244,236,0.8)"; g.lineWidth = 7; g.stroke(); g.restore();
  g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000";
  g.save(); cutTop(g); g.fill(); g.restore();
  g.save(); g.translate(0, 804); g.scale(1, 200 / TH); cutTop(g); g.fill(); g.restore();
  g.fillRect(cutU[0] * W - 2, TH, (cutU[1] - cutU[0]) * W + 4, 40);
  g.globalCompositeOperation = "source-over";

  // ---------- the maps ----------
  const colorMap = new THREE.CanvasTexture(col);
  colorMap.colorSpace = THREE.SRGBColorSpace; colorMap.anisotropy = 4;

  const hd = h.getImageData(0, 0, W, W).data, nc = cv(W, W), n = nc.getContext("2d"), out = n.createImageData(W, W);
  const H = (x, y) => hd[(Math.min(W - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 4] / 255;
  const S = 2.4;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const nx = (H(x - 1, y) - H(x + 1, y)) * S, ny = (H(x, y + 1) - H(x, y - 1)) * S, l = Math.hypot(nx, ny, 1), o = (y * W + x) * 4;
    out.data[o] = (nx / l * 0.5 + 0.5) * 255; out.data[o + 1] = (ny / l * 0.5 + 0.5) * 255; out.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[o + 3] = 255;
  }
  n.putImageData(out, 0, 0);
  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.colorSpace = THREE.NoColorSpace; normalMap.anisotropy = 4;
  return { colorMap, normalMap };
}

export default function make() {
  const { geo, cutU } = buildGeometry();
  const { colorMap, normalMap } = paint(cutU);
  const mat = new THREE.MeshStandardMaterial({
    map: colorMap, normalMap, normalScale: new THREE.Vector2(1, 1),
    roughness: 0.5, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "vacuum storage bag";
  mesh.morphTargetInfluences = [0];
  const group = new THREE.Group();
  group.name = "vacuum storage bag";
  group.add(mesh);
  return group;
}
