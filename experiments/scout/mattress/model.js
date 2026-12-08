import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// A used-up double mattress, 1.40 x 1.90 x 0.24 m, lying flat on the ground.
// Head at -Z, foot at +Z. One texture atlas (2048 px), one material.

const HW = 0.7, HL = 0.95, T = 0.24, R = 0.035; // half width, half length, thickness, edge radius
const S = 850; // atlas pixels per metre
const AT = 2048;
const HC = [0.26, 0.40]; // centre of the torn hole in the top
const FOAM_Y = 0.175, PAD_Y = 0.07;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function mulberry(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };

// ---------- atlas layout ----------
// top: x 0..1190, y 0..1615.  +x side strip X 1190..1394, -x side strip X 1394..1598 (both y 0..1615, rotated)
// +z end strip y 1615..1819, -z end strip y 1819..2023 (x 0..1190)
// swatches x 1600..2048: foam slab (0..400, with hole window), raw foam (400..600), felt (600..900),
// rust (900..1100), webbing (1100..1250), bottom (1250..1700)
const topUV = (x, z) => [(x + HW) * S, (z + HL) * S];
const foamUV = (x, z) => [1824 + (x - HC[0]) * 540, 200 + (z - HC[1]) * 540];

// ---------- the two ragged holes (cover, and the smaller one in the foam) ----------
function holes() {
  const r = mulberry(11), A = [], B = [], N = 18;
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const n1 = 1 + (r() - 0.5) * 0.45 + (k % 5 === 0 ? 0.2 : 0);
    const n2 = 1 + (r() - 0.5) * 0.45 + (k % 7 === 0 ? 0.15 : 0);
    const ax = HC[0] + 0.27 * Math.sign(c) * Math.pow(Math.abs(c), 0.7) * n1;
    const az = HC[1] + 0.2 * Math.sign(s) * Math.pow(Math.abs(s), 0.7) * n2;
    A.push([ax, az]);
    B.push([HC[0] + 0.03 + (ax - HC[0]) * 0.74 * (0.92 + r() * 0.16), HC[1] + (az - HC[1]) * 0.72 * (0.92 + r() * 0.16)]);
  }
  return { A, B };
}

// ---------- tuft lattice ----------
const PX = 0.175, PZ = 0.19;
const tufts = [];
for (let i = 1; i <= 7; i++) for (let j = 1; j <= 9; j++) if ((i + j) % 2 === 0) tufts.push([-HW + PX * i, -HL + PZ * j]);

// ---------- texture ----------
function noisyBlob(g, cx, cy, rad, rough, r, n = 16) {
  g.beginPath();
  const p1 = r() * 6, p2 = r() * 6, p3 = r() * 6, N = n * 2;
  for (let k = 0; k <= N; k++) {
    const a = (k % N) / N * Math.PI * 2, rr = rad * (1 + rough * (0.28 * Math.sin(2 * a + p1) + 0.18 * Math.sin(3 * a + p2) + 0.1 * Math.sin(5 * a + p3)) + (r() - 0.5) * 0.04);
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.85;
    k ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.closePath();
}

function drawTop(g, r) {
  const W = 2 * HW * S, H = 2 * HL * S;
  g.save();
  g.beginPath(); g.rect(0, 0, W, H); g.clip();
  g.fillStyle = "#cfc5a8"; g.fillRect(0, 0, W, H);
  // broad dirty clouds
  for (let q = 0; q < 120; q++) {
    const X = r() * W, Y = r() * H, rad = 60 + r() * 220;
    const gr0 = g.createRadialGradient(X, Y, 0, X, Y, rad);
    const dark = r() < 0.7;
    gr0.addColorStop(0, dark ? "rgba(95,78,48,0.16)" : "rgba(235,228,205,0.14)"); gr0.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr0; g.fillRect(X - rad, Y - rad, 2 * rad, 2 * rad);
  }
  // faded blue ticking
  for (let x = 0; x < W; x += 34) {
    g.fillStyle = "rgba(110,128,148,0.22)"; g.fillRect(x, 0, 12, H);
    g.fillStyle = "rgba(95,112,135,0.30)"; g.fillRect(x + 15, 0, 3, H);
  }
  // quilting: dashed diamonds
  const px = PX * S, pz = PZ * S;
  g.lineCap = "round"; g.setLineDash([10, 7]); g.strokeStyle = "#776e59"; g.lineWidth = 2.5;
  g.beginPath();
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 10; j++) {
    if ((i + j) % 2) continue;
    const X = i * px, Y = j * pz;
    g.moveTo(X, Y); g.lineTo(X + px, Y + pz);
    g.moveTo(X, Y); g.lineTo(X + px, Y - pz);
  }
  g.stroke(); g.setLineDash([]);
  // tufts: soft shadow + button
  for (const [tx, tz] of tufts) {
    const [X, Y] = topUV(tx, tz);
    const gr = g.createRadialGradient(X, Y, 2, X, Y, 62);
    gr.addColorStop(0, "rgba(55,45,30,0.42)"); gr.addColorStop(1, "rgba(55,45,30,0)");
    g.fillStyle = gr; g.fillRect(X - 62, Y - 62, 124, 124);
    g.fillStyle = "#8f866f"; g.beginPath(); g.arc(X, Y, 10, 0, 7); g.fill();
    g.strokeStyle = "#4e4838"; g.lineWidth = 2; g.stroke();
    g.fillStyle = "rgba(255,255,240,0.5)"; g.beginPath(); g.arc(X - 3, Y - 3, 3, 0, 7); g.fill();
    // thread star
    g.strokeStyle = "#4e4838"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(X - 6, Y); g.lineTo(X + 6, Y); g.moveTo(X, Y - 6); g.lineTo(X, Y + 6); g.stroke();
  }
  // two pulled-out buttons: dark puckered holes
  for (const k of [6, 19]) {
    const [tx, tz] = tufts[k]; const [X, Y] = topUV(tx, tz);
    g.fillStyle = "#3d3426"; g.beginPath(); g.ellipse(X, Y, 13, 9, 0.5, 0, 7); g.fill();
    g.strokeStyle = "rgba(60,45,25,0.5)"; g.lineWidth = 4; g.stroke();
  }
  // water stains with tide marks
  const stain = (mx, mz, rad, a) => {
    const [X, Y] = topUV(mx, mz);
    noisyBlob(g, X, Y, rad, 0.5, r, 22);
    g.fillStyle = `rgba(150,112,55,${a})`; g.fill();
    g.strokeStyle = `rgba(105,70,28,${a + 0.3})`; g.lineWidth = 5; g.stroke();
    noisyBlob(g, X + 6, Y + 4, rad * 0.62, 0.5, r, 18);
    g.fillStyle = `rgba(125,88,40,${a * 0.8})`; g.fill();
    g.strokeStyle = `rgba(95,62,25,${a + 0.1})`; g.lineWidth = 2.5; g.stroke();
  };
  stain(-0.22, -0.32, 150, 0.32);
  stain(0.38, -0.55, 95, 0.3);
  stain(-0.45, 0.55, 120, 0.3);
  stain(0.05, 0.05, 60, 0.18);
  // mould: clusters of dark green-black spots
  const mould = (mx, mz, n, spread) => {
    const [X, Y] = topUV(mx, mz);
    for (let k = 0; k < n; k++) {
      const a = r() * 6.28, d = Math.pow(r(), 0.7) * spread;
      const rr = 3 + r() * 12;
      g.fillStyle = `rgba(${28 + r() * 20},${40 + r() * 20},${28 + r() * 10},${0.2 + r() * 0.3})`;
      g.beginPath(); g.arc(X + Math.cos(a) * d, Y + Math.sin(a) * d * 0.8, rr, 0, 7); g.fill();
    }
  };
  mould(0.45, -0.82, 70, 110); mould(-0.62, 0.35, 55, 90); mould(-0.1, 0.82, 40, 80); mould(0.62, 0.05, 30, 60);
  // cigarette burns
  for (const [bx, bz] of [[-0.35, 0.2], [-0.05, -0.62], [0.52, 0.78]]) {
    const [X, Y] = topUV(bx, bz);
    g.fillStyle = "#2a1f15"; g.beginPath(); g.arc(X, Y, 8, 0, 7); g.fill();
    g.strokeStyle = "rgba(90,55,25,0.8)"; g.lineWidth = 5; g.stroke();
  }
  // sewn-in label near the foot edge
  {
    const [X, Y] = topUV(-0.42, 0.83);
    g.fillStyle = "#ece8dc"; g.fillRect(X - 40, Y - 28, 80, 56);
    g.strokeStyle = "#9a9588"; g.lineWidth = 2; g.strokeRect(X - 40, Y - 28, 80, 56);
    g.fillStyle = "#7a766b";
    for (let k = 0; k < 6; k++) g.fillRect(X - 32, Y - 21 + k * 8, 36 + (k * 17) % 28, 3);
    g.fillStyle = "#b8352c"; g.fillRect(X - 32, Y + 21, 18, 4);
  }
  // grime gathering at the borders
  const bw = 0.17 * S;
  for (const [x0, y0, x1, y1] of [[0, 0, bw, 0], [W, 0, W - bw, 0], [0, 0, 0, bw], [0, H, 0, H - bw]]) {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, "rgba(72,56,34,0.5)"); gr.addColorStop(1, "rgba(72,56,34,0)");
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  // darker welt line right at the edge (the piping seam)
  g.strokeStyle = "rgba(70,60,42,0.85)"; g.lineWidth = 7; g.strokeRect(0, 0, W, H);
  g.strokeStyle = "#6e6650"; g.lineWidth = 2; g.setLineDash([9, 6]); g.strokeRect(20, 20, W - 40, H - 40); g.setLineDash([]);
  g.restore();
}

function strip(len, h, o, r) {
  const c = document.createElement("canvas"); c.width = len; c.height = h;
  const k = c.getContext("2d");
  k.fillStyle = "#cdc4aa"; k.fillRect(0, 0, len, h);
  // woven border fabric: fine vertical lines and a few horizontal ones
  for (let x = 0; x < len; x += 6) { k.fillStyle = `rgba(90,80,60,${0.05 + (x % 12 ? 0.04 : 0)})`; k.fillRect(x, 0, 2, h); }
  for (let y = 36; y < h - 30; y += 22) { k.fillStyle = "rgba(100,120,140,0.2)"; k.fillRect(0, y, len, 5); }
  // dirt: heavier near the ground
  const gr = k.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, "rgba(80,65,45,0.10)"); gr.addColorStop(0.55, "rgba(80,65,45,0.2)"); gr.addColorStop(1, "rgba(50,38,25,0.7)");
  k.fillStyle = gr; k.fillRect(0, 0, len, h);
  // water marks / mould
  for (let n = 0; n < o.stains; n++) {
    const x = r() * len, rad = 20 + r() * 50;
    k.fillStyle = "rgba(120,88,40,0.22)"; k.beginPath(); k.ellipse(x, h * (0.3 + r() * 0.6), rad, rad * 0.5, 0, 0, 7); k.fill();
    k.strokeStyle = "rgba(100,70,30,0.35)"; k.lineWidth = 3; k.stroke();
  }
  for (let n = 0; n < o.mould; n++) {
    k.fillStyle = `rgba(35,48,32,${0.15 + r() * 0.3})`; k.beginPath(); k.arc(r() * len, h * (0.5 + r() * 0.5), 3 + r() * 10, 0, 7); k.fill();
  }
  // piping: cord band at the top and bottom edges, with stitching beside it
  for (const y0 of [0, h - 11]) {
    k.fillStyle = "#e1d9c2"; k.fillRect(0, y0, len, 11);
    k.fillStyle = "rgba(60,50,35,0.35)"; k.fillRect(0, y0 + (y0 ? 0 : 9), len, 2);
  }
  k.strokeStyle = "#6e6650"; k.lineWidth = 2; k.setLineDash([9, 6]);
  for (const y of [18, h - 18]) { k.beginPath(); k.moveTo(0, y); k.lineTo(len, y); k.stroke(); }
  k.setLineDash([]);
  // metal vent eyelets
  for (const t of o.vents) {
    const x = t * S, y = 102;
    k.fillStyle = "rgba(40,30,20,0.35)"; k.beginPath(); k.arc(x, y + 2, 15, 0, 7); k.fill();
    k.fillStyle = "#8d8f8a"; k.beginPath(); k.arc(x, y, 13, 0, 7); k.fill();
    k.fillStyle = "#17120d"; k.beginPath(); k.arc(x, y, 7.5, 0, 7); k.fill();
    k.strokeStyle = "#c9cbc4"; k.lineWidth = 2; k.beginPath(); k.arc(x, y, 12, 3.6, 5.2); k.stroke();
    k.fillStyle = "rgba(140,70,30,0.45)"; k.beginPath(); k.arc(x + 5, y + 5, 7, 0, 7); k.fill();
  }
  // handle bar-tacks (stitched rectangles where the strap is sewn on)
  for (const t of o.handles) for (const dt of [-0.07, 0.07]) {
    const x = (t + dt) * S;
    k.fillStyle = "rgba(60,50,35,0.25)"; k.fillRect(x - 14, 82, 28, 40);
    k.strokeStyle = "#5a5342"; k.lineWidth = 2; k.strokeRect(x - 14, 82, 28, 40);
    for (let q = 86; q < 120; q += 5) { k.beginPath(); k.moveTo(x - 14, q); k.lineTo(x + 14, q + 3); k.stroke(); }
  }
  // a handle ripped off: stub and torn hole
  if (o.ripped != null) {
    const x = o.ripped * S;
    k.fillStyle = "#2c241a"; k.beginPath(); k.ellipse(x, 102, 30, 22, 0.2, 0, 7); k.fill();
    k.strokeStyle = "#8d8671"; k.lineWidth = 3; k.stroke();
    k.fillStyle = "#8b8777"; k.fillRect(x - 6, 96, 24, 10);
    for (let q = 0; q < 14; q++) { k.strokeStyle = "rgba(150,140,115,0.8)"; k.lineWidth = 1.5; k.beginPath(); const a = r() * 6.28; k.moveTo(x + Math.cos(a) * 28, 102 + Math.sin(a) * 20); k.lineTo(x + Math.cos(a) * 38, 102 + Math.sin(a) * 28); k.stroke(); }
  }
  // split seam with foam spilling out
  if (o.slit != null) {
    const x = o.slit * S, y = 108;
    k.fillStyle = "rgba(90,70,40,0.35)"; k.beginPath(); k.ellipse(x, y, 118, 44, 0, 0, 7); k.fill();
    k.fillStyle = "#c79a45"; k.beginPath(); k.ellipse(x, y, 92, 17, 0, 0, 7); k.fill();
    k.fillStyle = "#2a2015"; k.beginPath(); k.ellipse(x - 6, y + 3, 70, 8, 0, 0, 7); k.fill();
    k.strokeStyle = "#5a5040"; k.lineWidth = 3; k.beginPath(); k.ellipse(x, y, 92, 17, 0, 0, 7); k.stroke();
    for (let q = 0; q < 26; q++) { const a = r() * 6.28; k.strokeStyle = "rgba(205,195,165,0.9)"; k.lineWidth = 1.6; k.beginPath(); k.moveTo(x + Math.cos(a) * 92, y + Math.sin(a) * 17); k.lineTo(x + Math.cos(a) * 106, y + Math.sin(a) * 28); k.stroke(); }
  }
  return c;
}

function swatches(g, r, holeB) {
  // foam slab, with its own hole window
  g.fillStyle = "#c2a15c"; g.fillRect(1600, 0, 448, 400);
  const foam = (x0, y0, w, h, n) => {
    for (let q = 0; q < n; q++) {
      const x = x0 + r() * w, y = y0 + r() * h, rad = 2 + r() * 8;
      const v = r();
      g.fillStyle = v < 0.4 ? "rgba(120,85,35,0.5)" : v < 0.7 ? "rgba(225,205,150,0.4)" : "rgba(110,75,30,0.3)";
      g.beginPath(); g.ellipse(x, y, rad, rad * (0.5 + r() * 0.5), r() * 3, 0, 7); g.fill();
    }
  };
  foam(1600, 0, 448, 400, 2600);
  for (let q = 0; q < 14; q++) { const x = 1600 + r() * 448, y = r() * 400; g.fillStyle = "rgba(90,65,35,0.22)"; g.beginPath(); g.arc(x, y, 12 + r() * 30, 0, 7); g.fill(); }
  g.fillStyle = "#bf9d55"; g.fillRect(1600, 400, 448, 200); foam(1600, 400, 448, 200, 1500);
  // felt pad
  g.fillStyle = "#5b5140"; g.fillRect(1600, 600, 448, 300);
  for (let q = 0; q < 2600; q++) {
    const x = 1600 + r() * 448, y = 600 + r() * 300, a = r() * 6.28, l = 4 + r() * 14;
    g.strokeStyle = r() < 0.5 ? "rgba(36,30,22,0.45)" : "rgba(120,108,86,0.4)"; g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // rust
  g.fillStyle = "#7c4a29"; g.fillRect(1600, 900, 448, 200);
  for (let q = 0; q < 1800; q++) {
    const x = 1600 + r() * 448, y = 900 + r() * 200;
    g.fillStyle = ["rgba(170,95,45,0.45)", "rgba(80,42,22,0.5)", "rgba(190,120,60,0.35)", "rgba(40,30,25,0.4)"][(r() * 4) | 0];
    g.fillRect(x, y, 2 + r() * 8, 1 + r() * 3);
  }
  // webbing
  g.fillStyle = "#8d887a"; g.fillRect(1600, 1100, 448, 150);
  for (let y = 1100; y < 1250; y += 5) { g.fillStyle = y % 10 ? "rgba(60,55,45,0.25)" : "rgba(210,200,175,0.2)"; g.fillRect(1600, y, 448, 2); }
  g.fillStyle = "rgba(50,40,28,0.3)"; for (let q = 0; q < 40; q++) g.fillRect(1600 + r() * 448, 1100, 20 + r() * 40, 150);
  // underside: dirty, coarse cloth
  g.fillStyle = "#9d957f"; g.fillRect(1600, 1250, 448, 450);
  for (let q = 0; q < 1600; q++) { g.fillStyle = `rgba(${40 + r() * 60},${35 + r() * 50},${25 + r() * 30},0.14)`; g.fillRect(1600 + r() * 448, 1250 + r() * 450, 3 + r() * 20, 3 + r() * 20); }
  // cut the window in the foam slab where the pit is
  g.save(); g.globalCompositeOperation = "destination-out";
  g.beginPath(); holeB.forEach(([x, z], k) => { const [X, Y] = foamUV(x, z); k ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath();
  g.fillStyle = "#000"; g.fill(); g.restore();
}

function makeAtlas() {
  const r = mulberry(5);
  const { A, B } = holes();
  const cv = document.createElement("canvas"); cv.width = cv.height = AT;
  const g = cv.getContext("2d");
  g.fillStyle = "#6b6455"; g.fillRect(0, 0, AT, AT);
  drawTop(g, r);
  const longLen = 2 * HL * S, shortLen = 2 * HW * S, H = T * S;
  const sPX = strip(longLen, H, { vents: [0.25, 0.95, 1.65], handles: [0.53, 1.37], slit: 0.2, stains: 6, mould: 40 }, r);
  const sNX = strip(longLen, H, { vents: [0.25, 0.95, 1.65], handles: [0.53], ripped: 1.37, stains: 5, mould: 55 }, r);
  const sPZ = strip(shortLen, H, { vents: [0.35, 1.05], handles: [], stains: 3, mould: 30 }, r);
  const sNZ = strip(shortLen, H, { vents: [0.35, 1.05], handles: [], stains: 3, mould: 45 }, r);
  const drawRot = (c, X0) => { g.save(); g.translate(X0 + H, 0); g.rotate(Math.PI / 2); g.drawImage(c, 0, 0); g.restore(); };
  drawRot(sPX, 1190); drawRot(sNX, 1394);
  g.drawImage(sPZ, 0, 1615); g.drawImage(sNZ, 0, 1819);
  swatches(g, r, B);
  // fine grain over everything
  const img = g.getImageData(0, 0, AT, AT), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (r() - 0.5) * 16;
    d[i] = clamp(d[i] + n, 0, 255); d[i + 1] = clamp(d[i + 1] + n, 0, 255); d[i + 2] = clamp(d[i + 2] + n, 0, 255);
  }
  g.putImageData(img, 0, 0);
  // torn rim: stained, frayed edge, then cut away
  const path = () => { g.beginPath(); A.forEach(([x, z], k) => { const [X, Y] = topUV(x, z); k ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); };
  g.save(); g.beginPath(); g.rect(0, 0, 2 * HW * S, 2 * HL * S); g.clip();
  path(); g.strokeStyle = "rgba(95,65,28,0.55)"; g.lineWidth = 46; g.lineJoin = "round"; g.stroke();
  path(); g.strokeStyle = "rgba(60,40,18,0.6)"; g.lineWidth = 18; g.stroke();
  for (let q = 0; q < 170; q++) {
    const [x, z] = A[(r() * A.length) | 0]; const [X, Y] = topUV(x, z);
    const a = r() * 6.28, l = 6 + r() * 22;
    g.strokeStyle = r() < 0.5 ? "rgba(225,215,185,0.9)" : "rgba(205,160,70,0.9)"; g.lineWidth = 1.4 + r();
    g.beginPath(); g.moveTo(X + Math.cos(a) * 10, Y + Math.sin(a) * 10); g.lineTo(X + Math.cos(a) * (10 + l), Y + Math.sin(a) * (10 + l)); g.stroke();
  }
  g.globalCompositeOperation = "destination-out"; path(); g.fillStyle = "#000"; g.fill();
  g.restore();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { tex, A, B };
}

// ---------- body ----------
function proj(x, y, z) {
  const cx = clamp(x, -HW + R, HW - R), cy = clamp(y, R, T - R), cz = clamp(z, -HL + R, HL - R);
  const dx = x - cx, dy = y - cy, dz = z - cz, d = Math.hypot(dx, dy, dz);
  if (d < 1e-9) return { p: [x, y, z], n: [0, 1, 0] };
  const k = R / d;
  return { p: [cx + dx * k, cy + dy * k, cz + dz * k], n: [dx / d, dy / d, dz / d] };
}

function dimpleSum(x, z) {
  let s = 0;
  for (const [tx, tz] of tufts) { const d2 = (x - tx) ** 2 + (z - tz) ** 2; if (d2 < 0.04) s += Math.exp(-d2 / (0.07 * 0.07)); }
  return s;
}
function topH(x, z) {
  const a = Math.cos(Math.PI * (x + HW) / PX), b = Math.cos(Math.PI * (z + HL) / PZ);
  let h = -0.011 * a * b;
  h -= 0.02 * dimpleSum(x, z);
  h -= 0.03 * Math.exp(-((x * x) / 0.2 + ((z + 0.1) ** 2) / 0.5));              // sag where people lay
  h -= 0.012 * Math.exp(-(((x - HC[0]) / 0.3) ** 2 + ((z - HC[1]) / 0.25) ** 2)); // dip round the tear
  h += 0.01 * Math.sin(x * 3.1 + 1.2) * Math.sin(z * 2.3) + 0.012 * smooth(0.3, 0.95, z) * smooth(0.0, 0.7, x) * 0 - 0.02 * smooth(0.2, 0.7, -x) * smooth(0.5, 0.95, z);
  return h;
}

function buildBody() {
  const P = [], UV = [], COL = [], IDX = [];
  const piping = 0.007;
  function grid(us, vs, fn, out) {
    const base = P.length / 3, nu = us.length;
    for (let j = 0; j < vs.length; j++) for (let i = 0; i < nu; i++) {
      const o = fn(us[i], vs[j]);
      P.push(...o.p); UV.push(o.uv[0] / AT, 1 - o.uv[1] / AT); COL.push(o.ao, o.ao, o.ao);
    }
    const V = (i, j) => base + j * nu + i;
    const mi = Math.max(0, (nu >> 1) - 1), mj = Math.max(0, (vs.length >> 1) - 1);
    const pt = (i, j) => { const q = (V(i, j)) * 3; return new THREE.Vector3(P[q], P[q + 1], P[q + 2]); };
    const n = pt(mi + 1, mj).sub(pt(mi, mj)).cross(pt(mi, mj + 1).sub(pt(mi, mj)));
    const flip = n.dot(new THREE.Vector3(...out)) < 0;
    for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < nu - 1; i++) {
      const a = V(i, j), b = V(i + 1, j), c = V(i + 1, j + 1), d = V(i, j + 1);
      if (!flip) IDX.push(a, b, c, a, c, d); else IDX.push(a, c, b, a, d, c);
    }
  }
  const aoY = (y) => 0.5 + 0.5 * smooth(0, 0.1, y);
  const edge = (v, m) => Math.abs(Math.abs(v) - m) < 1e-9;

  // top
  const xs = [-HW, -HW + R], zs = [-HL, -HL + R];
  for (let m = 1; m <= 15; m++) xs.push(-HW + 0.0875 * m);
  for (let m = 1; m <= 19; m++) zs.push(-HL + 0.095 * m);
  xs.push(HW - R, HW); zs.push(HL - R, HL);
  grid(xs, zs, (x, z) => {
    const q = proj(x, T, z); const p = q.p.slice();
    if (edge(x, HW) || edge(z, HL)) for (let k = 0; k < 3; k++) p[k] += q.n[k] * piping;
    const dist = Math.min(HW - Math.abs(x), HL - Math.abs(z));
    const e = smooth(R, R + 0.12, dist);
    p[1] += topH(x, z) * e;
    const ao = 1 - 0.2 * clamp(dimpleSum(x, z), 0, 1) * e - (dist < 0.05 ? 0.08 : 0);
    return { p, uv: topUV(x, z), ao };
  }, [0, 1, 0]);

  const ys = [0, R, 0.09, 0.15, T - R, T];
  const bulge = (y, along, lim) => 0.011 * Math.sin(Math.PI * clamp((y - R) / (T - 2 * R), 0, 1)) * smooth(0, 0.3, lim - Math.abs(along) - R);
  const side = (sx, lines, uvf) => grid(lines, ys, (t, y) => {
    const x = sx * HW, z = t;
    const q = proj(x, y, z); const p = q.p.slice();
    if (y === 0 || y === T) for (let k = 0; k < 3; k++) p[k] += q.n[k] * piping;
    else p[0] += sx * bulge(y, z, HL);
    return { p, uv: uvf(z, y), ao: aoY(y) };
  }, [sx, 0, 0]);
  const zl = [-HL, -HL + R, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, HL - R, HL];
  side(1, zl, (z, y) => [1190 + y * S, (HL - z) * S]);
  side(-1, zl, (z, y) => [1394 + y * S, (z + HL) * S]);
  const xl = [-HW, -HW + R, -0.35, 0, 0.35, HW - R, HW];
  const endf = (sz, uvf) => grid(xl, ys, (x, y) => {
    const z = sz * HL;
    const q = proj(x, y, z); const p = q.p.slice();
    if (y === 0 || y === T) for (let k = 0; k < 3; k++) p[k] += q.n[k] * piping;
    else p[2] += sz * bulge(y, x, HW);
    return { p, uv: uvf(x, y), ao: aoY(y) };
  }, [0, 0, sz]);
  endf(1, (x, y) => [(x + HW) * S, 1615 + (T - y) * S]);
  endf(-1, (x, y) => [(HW - x) * S, 1819 + (T - y) * S]);
  // underside
  grid([-HW, -HW + R, HW - R, HW], [-HL, -HL + R, HL - R, HL], (x, z) => {
    const q = proj(x, 0, z); const p = q.p.slice();
    if (edge(x, HW) || edge(z, HL)) for (let k = 0; k < 3; k++) p[k] += q.n[k] * piping;
    return { p, uv: [1824 + x * 100, 1450 + z * 100], ao: 0.5 };
  }, [0, -1, 0]);

  // one corner (foot, -x) has curled up where the springs gave way
  for (let i = 0; i < P.length; i += 3) {
    const d = Math.hypot(P[i] + HW, P[i + 2] - HL);
    P[i + 1] += 0.075 * (1 - smooth(0, 0.75, d)) ** 1.5;
  }
  // smooth normals, welded by position
  const nv = P.length / 3, acc = new Map(), key = (i) => `${Math.round(P[i * 3] * 2000)},${Math.round(P[i * 3 + 1] * 2000)},${Math.round(P[i * 3 + 2] * 2000)}`;
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
  for (let t = 0; t < IDX.length; t += 3) {
    va.fromArray(P, IDX[t] * 3); vb.fromArray(P, IDX[t + 1] * 3); vc.fromArray(P, IDX[t + 2] * 3);
    const n = vb.sub(va).cross(vc.sub(va));
    for (let k = 0; k < 3; k++) {
      const kk = key(IDX[t + k]); let e = acc.get(kk); if (!e) { e = new THREE.Vector3(); acc.set(kk, e); } e.add(n);
    }
  }
  const N = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) { const n = acc.get(key(i)).clone().normalize(); N[i * 3] = n.x; N[i * 3 + 1] = n.y; N[i * 3 + 2] = n.z; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(N, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(COL, 3));
  geo.setIndex(IDX);
  return geo.toNonIndexed();
}

// ---------- small parts ----------
function finish(geo, uvf, colf) {
  const pos = geo.attributes.position, n = pos.count, uv = new Float32Array(n * 2), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const [X, Y] = uvf(x, y, z, i);
    uv[i * 2] = X / AT; uv[i * 2 + 1] = 1 - Y / AT;
    const c = colf ? colf(x, y, z) : 1;
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = c;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  if (geo.index) geo = geo.toNonIndexed();
  for (const k of Object.keys(geo.attributes)) if (!["position", "normal", "uv", "color"].includes(k)) geo.deleteAttribute(k);
  return geo;
}

function coil(cx, cz, y0, h, tiltX, tiltZ) {
  class Helix extends THREE.Curve {
    getPoint(t, tg = new THREE.Vector3()) {
      const a = t * Math.PI * 2 * 2.25, rad = 0.05 - 0.016 * Math.sin(Math.PI * t);
      return tg.set(Math.cos(a) * rad, t * h, Math.sin(a) * rad);
    }
  }
  const g = new THREE.TubeGeometry(new Helix(), 20, 0.006, 3, false);
  g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tiltX, 0, tiltZ)));
  g.translate(cx, y0, cz);
  return finish(g, (x, y, z, i) => [1650 + (i % 40) * 8, 960 + ((i / 40) | 0) % 30 * 4], (x, y) => 0.55 + 0.45 * smooth(PAD_Y, FOAM_Y, y));
}

function chunk(cx, cy, cz, sx, sy, sz, seed, rot) {
  const g = new THREE.IcosahedronGeometry(1, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.7 + 0.6 * hash3(Math.round(x * 9) + seed, Math.round(y * 9), Math.round(z * 9));
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  g.scale(sx, sy, sz); g.rotateY(rot); g.translate(cx, cy, cz);
  return finish(g, (x, y, z, i) => [1640 + ((x * 600 + seed * 13) % 360 + 360) % 360, 420 + ((y * 600 + z * 400) % 150 + 150) % 150]);
}

function handle(sx, z, y) {
  const pts = [[0, -0.07], [0.016, -0.064], [0.03, -0.03], [0.031, 0.03], [0.016, 0.064], [0, 0.07]]
    .map(([n, t]) => new THREE.Vector3(n, 0, t));
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 9, 0.006, 4, false);
  g.scale(1, 3.2, 1);
  g.scale(sx, 1, 1);
  g.translate(sx * (HW + 0.002), y, z);
  return finish(g, (x, yy, zz, i) => [1700 + (zz * 1500) % 200 + 200, 1130 + (i % 20) * 3], () => 0.9);
}

// ---------- the pit under the tear ----------
function pit(B) {
  const parts = [];
  // foam slab (alpha-cut hole), flat, planar uv
  const xs = [-0.4, -0.2, 0, 0.2, 0.4].map((v) => HC[0] + v), zs = [-0.34, -0.113, 0.113, 0.34].map((v) => HC[1] + v);
  {
    const P = [], I = [];
    for (const z of zs) for (const x of xs) P.push(x, FOAM_Y, z);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const a = j * 5 + i; I.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I); g.computeVertexNormals();
    parts.push(finish(g, (x, y, z) => foamUV(x, z), () => 0.95));
  }
  // pit walls around polygon B, from foam level down to the pad
  {
    const P = [], I = [], U = [], n = B.length;
    let per = 0;
    B.forEach(([x, z], k) => {
      const [x2, z2] = B[(k + 1) % n];
      per += Math.hypot(x2 - x, z2 - z);
    });
    let s = 0;
    B.forEach(([x, z], k) => {
      P.push(x, FOAM_Y, z, x, PAD_Y, z);
      U.push(s / per, 0, s / per, 1);
      const [x2, z2] = B[(k + 1) % n]; s += Math.hypot(x2 - x, z2 - z);
    });
    // close the loop with a duplicate pair
    P.push(B[0][0], FOAM_Y, B[0][1], B[0][0], PAD_Y, B[0][1]); U.push(1, 0, 1, 1);
    for (let k = 0; k < n; k++) { const a = k * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    // walls face inward: flip towards pit centre when needed
    g.computeVertexNormals();
    const pos = g.attributes.position, nor = g.attributes.normal;
    const idx = g.index.array.slice();
    let bad = 0;
    for (let k = 0; k < n; k++) {
      const a = k * 2, nx = nor.getX(a), nz = nor.getZ(a);
      const dx = HC[0] + 0.03 - pos.getX(a), dz = HC[1] - pos.getZ(a);
      if (nx * dx + nz * dz < 0) bad++;
    }
    if (bad > n / 2) { for (let t = 0; t < idx.length; t += 3) { const q = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = q; } g.setIndex(Array.from(idx)); g.computeVertexNormals(); }
    // uv from U array
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U.map((v, i) => (i % 2 === 0 ? (1610 + v * 420) / AT : 1 - (430 + v * 150) / AT)), 2));
    const col = new Float32Array((P.length / 3) * 3);
    for (let i = 0; i < P.length / 3; i++) { const c = i % 2 ? 0.12 : 0.55; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = c; }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    parts.push(g.toNonIndexed());
  }
  // felt pad on the floor of the pit, darker toward the walls
  {
    const gx = [-0.27, -0.09, 0.09, 0.27].map((v) => HC[0] + 0.03 + v), gz = [-0.22, 0, 0.22].map((v) => HC[1] + v);
    const P = [], I = [];
    for (const z of gz) for (const x of gx) P.push(x, PAD_Y, z);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { const a = j * 4 + i; I.push(a, a + 4, a + 1, a + 1, a + 4, a + 5); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I); g.computeVertexNormals();
    parts.push(finish(g, (x, y, z) => [1824 + (x - HC[0]) * 500, 750 + (z - HC[1]) * 500], (x, y, z) => 0.7 - 0.25 * smooth(0.07, 0.2, Math.hypot(x - HC[0] - 0.03, (z - HC[1]) * 1.2))));
  }
  // springs: a few upright, one crushed over, one snapped and bent
  const cx = HC[0] + 0.03, cz = HC[1];
  parts.push(coil(cx - 0.12, cz - 0.07, PAD_Y, 0.098, 0, 0));
  parts.push(coil(cx + 0.12, cz - 0.07, PAD_Y, 0.1, 0.05, -0.1));
  parts.push(coil(cx, cz + 0.0, PAD_Y, 0.085, -0.08, 0.14));
  parts.push(coil(cx - 0.12, cz + 0.09, PAD_Y, 0.09, 0.12, 0.05));
  parts.push(coil(cx + 0.12, cz + 0.09, PAD_Y, 0.06, 0, 0.0));
  return parts;
}

export default function make() {
  const { tex, B } = makeAtlas();
  const parts = [buildBody()];
  parts.push(...pit(B));
  // foam torn out of the cover, lying round the rim
  parts.push(chunk(HC[0] - 0.19, 0.205, HC[1] + 0.12, 0.07, 0.025, 0.045, 1, 0.5));
  parts.push(chunk(HC[0] + 0.1, 0.225, HC[1] + 0.2, 0.05, 0.02, 0.07, 2, 1.2));
  parts.push(chunk(HC[0] + 0.27, 0.215, HC[1] - 0.06, 0.045, 0.02, 0.035, 3, 0.2));
  // foam pushing out of the split seam on the +x side
  parts.push(chunk(HW + 0.01, 0.115, 0.75, 0.022, 0.016, 0.075, 4, 0.1));
  parts.push(chunk(HW + 0.008, 0.108, 0.7, 0.018, 0.012, 0.04, 5, 0.6));
  // webbing handles
  parts.push(handle(1, -0.42, 0.12));
  parts.push(handle(1, 0.42, 0.12));
  parts.push(handle(-1, -0.42, 0.12));
  const geo = mergeGeometries(parts, false);
  const mat = new THREE.MeshStandardMaterial({
    map: tex, vertexColors: true, roughness: 0.95, metalness: 0, alphaTest: 0.5, side: THREE.FrontSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "mattress"; mesh.castShadow = true; mesh.receiveShadow = true;
  const group = new THREE.Group(); group.name = "mattress";
  group.add(mesh);
  return group;
}
