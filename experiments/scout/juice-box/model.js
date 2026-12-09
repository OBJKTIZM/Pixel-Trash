import * as THREE from "three";

// Juice box, squeezed, its straw pushed through the foil and bent over.
// Metres. Y up, origin on the ground under the middle, front faces +Z.

const HW = 0.032, HD = 0.020, C = 0.0025, H = 0.102;
const LEVELS = [0, 0.008, 0.040, 0.072, 0.097, 0.102];
const SC = 3000; // atlas pixels per metre
const SIZE = 512;
const FIN_H = 0.0025;
const SKX = 0.0015, SKZ = -0.0008; // the top leans a little
const HOLE = [-0.010, 0.004]; // straw hole, nominal x,z on the top

// ---------- atlas layout (pixels) ----------
const R_FRONT = [0, 0, 192, 309];
const R_BACK = [192, 0, 192, 309];
const R_SIDE = [384, 0, 120, 309];
const R_TOP = [0, 320, 192, 120];
const R_BOTTOM = [0, 445, 192, 67];
const R_STRAW = [200, 320, 100, 192];
const R_WRAP = [312, 330, 60, 170];

function rng(s) {
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

const FONT = "'Arial Black', Impact, 'Helvetica Neue', Arial, sans-serif";

function fitText(g, txt, x, y, maxW, px, weight = "900") {
  g.font = `${weight} ${px}px ${FONT}`;
  let w = g.measureText(txt).width;
  if (w > maxW) {
    px = Math.floor((px * maxW) / w);
    g.font = `${weight} ${px}px ${FONT}`;
  }
  g.fillText(txt, x, y);
}

function orange(g, cx, cy, r, r2) {
  const gr = g.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
  gr.addColorStop(0, "#ffc247");
  gr.addColorStop(0.55, "#f58a0a");
  gr.addColorStop(1, "#bf4a05");
  g.fillStyle = gr;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fill();
  for (let i = 0; i < 110; i++) {
    const a = r2() * 6.283, d = Math.sqrt(r2()) * r * 0.95;
    g.fillStyle = `rgba(120,40,0,${0.1 + r2() * 0.1})`;
    g.beginPath();
    g.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 0.9, 0, 6.283);
    g.fill();
  }
  g.fillStyle = "rgba(255,255,255,0.4)";
  g.beginPath();
  g.ellipse(cx - r * 0.38, cy - r * 0.42, r * 0.22, r * 0.13, -0.7, 0, 6.283);
  g.fill();
  // leaves and stem
  g.fillStyle = "#2f8a35";
  g.beginPath();
  g.moveTo(cx, cy - r + 3);
  g.bezierCurveTo(cx + 12, cy - r - 24, cx + 36, cy - r - 20, cx + 40, cy - r - 8);
  g.bezierCurveTo(cx + 28, cy - r + 2, cx + 12, cy - r + 6, cx, cy - r + 3);
  g.fill();
  g.fillStyle = "#1f6a28";
  g.beginPath();
  g.moveTo(cx, cy - r + 3);
  g.bezierCurveTo(cx - 8, cy - r - 20, cx - 28, cy - r - 22, cx - 34, cy - r - 10);
  g.bezierCurveTo(cx - 22, cy - r + 0, cx - 8, cy - r + 6, cx, cy - r + 3);
  g.fill();
  g.fillStyle = "#5a3a12";
  g.fillRect(cx - 1.5, cy - r - 5, 3, 9);
}

function slice(g, cx, cy, r) {
  g.fillStyle = "#e57f06";
  g.beginPath();
  g.arc(cx, cy, r, 0, 6.283);
  g.fill();
  g.fillStyle = "#fff0c0";
  g.beginPath();
  g.arc(cx, cy, r - 3, 0, 6.283);
  g.fill();
  g.fillStyle = "#ffae22";
  g.beginPath();
  g.arc(cx, cy, r - 6, 0, 6.283);
  g.fill();
  g.strokeStyle = "#fff0c0";
  g.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283 + 0.2;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
    g.stroke();
  }
  g.fillStyle = "#fff0c0";
  g.beginPath();
  g.arc(cx, cy, 3, 0, 6.283);
  g.fill();
}

function begin(g, rect) {
  g.save();
  g.translate(rect[0], rect[1]);
  g.beginPath();
  g.rect(0, 0, rect[2], rect[3]);
  g.clip();
}

function drawFront(g) {
  const [, , W, Hh] = R_FRONT;
  const r2 = rng(11);
  begin(g, R_FRONT);
  const bg = g.createLinearGradient(0, 0, 0, Hh);
  bg.addColorStop(0, "#ffd043");
  bg.addColorStop(0.55, "#ff9b1f");
  bg.addColorStop(1, "#e6601a");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, Hh);
  // sunburst
  g.fillStyle = "rgba(255,244,190,0.22)";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.283;
    g.beginPath();
    g.moveTo(96, 175);
    g.lineTo(96 + Math.cos(a) * 260, 175 + Math.sin(a) * 260);
    g.lineTo(96 + Math.cos(a + 0.2) * 260, 175 + Math.sin(a + 0.2) * 260);
    g.fill();
  }
  // brand band
  g.fillStyle = "#0f405e";
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(W, 0);
  g.lineTo(W, 62);
  g.bezierCurveTo(140, 74, 90, 52, 0, 68);
  g.fill();
  g.fillStyle = "#08283d";
  g.fillText("", 0, 0);
  g.textAlign = "center";
  g.fillStyle = "#08283d";
  fitText(g, "SUNPIP", W / 2 + 2, 43, 164, 40);
  g.fillStyle = "#fff3cf";
  fitText(g, "SUNPIP", W / 2, 41, 164, 40);
  g.fillStyle = "#ffc247";
  g.font = `700 11px ${FONT}`;
  g.fillText("ORANGE BURST", W / 2, 58);
  // fruit
  orange(g, 92, 162, 56, r2);
  slice(g, 146, 232, 27);
  // wavy ribbon
  g.fillStyle = "#fff6dc";
  g.beginPath();
  g.moveTo(0, 252);
  g.bezierCurveTo(50, 238, 110, 268, W, 250);
  g.lineTo(W, 268);
  g.bezierCurveTo(110, 286, 50, 256, 0, 270);
  g.fill();
  // bottom band
  g.fillStyle = "#2c7d33";
  g.beginPath();
  g.moveTo(0, 268);
  g.bezierCurveTo(50, 256, 110, 286, W, 266);
  g.lineTo(W, Hh);
  g.lineTo(0, Hh);
  g.fill();
  g.fillStyle = "#f7f1d6";
  fitText(g, "100% JUICE", W / 2, 292, 140, 20);
  g.font = `700 9px ${FONT}`;
  g.fillStyle = "#cfe8b0";
  g.fillText("NO ADDED SUGAR", W / 2, 303);
  // sticker
  g.fillStyle = "#d8261c";
  g.beginPath();
  g.arc(32, 232, 20, 0, 6.283);
  g.fill();
  g.fillStyle = "#fff";
  g.font = `900 15px ${FONT}`;
  g.fillText("200", 32, 233);
  g.font = `900 9px ${FONT}`;
  g.fillText("ml", 32, 244);
  g.restore();
}

function drawBack(g) {
  const [, , W, Hh] = R_BACK;
  const r2 = rng(23);
  begin(g, R_BACK);
  g.fillStyle = "#f4e7c6";
  g.fillRect(0, 0, W, Hh);
  g.fillStyle = "#f58a0a";
  g.fillRect(0, 0, W, 38);
  g.textAlign = "center";
  g.fillStyle = "#fff3cf";
  fitText(g, "SUNPIP", W / 2 + 14, 27, 100, 24);
  // nutrition box
  g.strokeStyle = "#2a2118";
  g.lineWidth = 1.6;
  g.strokeRect(62, 52, 112, 130);
  g.fillStyle = "#2a2118";
  g.textAlign = "left";
  g.font = `900 11px ${FONT}`;
  g.fillText("NUTRITION", 67, 66);
  g.fillRect(62, 71, 112, 4);
  g.font = `600 7px Arial, sans-serif`;
  const rows = ["Per 200 ml", "Energy  340 kJ", "Fat     0 g", "Sugars  16 g", "Protein 1 g", "Salt    0.01 g", "Vitamin C 60 mg"];
  rows.forEach((t, i) => {
    g.fillText(t, 67, 87 + i * 12);
    g.fillRect(66, 91 + i * 12, 104, 0.7);
  });
  // text blocks
  g.fillStyle = "rgba(42,33,24,0.65)";
  for (let i = 0; i < 6; i++) g.fillRect(62, 196 + i * 5, 70 + r2() * 40, 2);
  // barcode
  g.fillStyle = "#fff";
  g.fillRect(100, 236, 76, 40);
  g.fillStyle = "#111";
  let bx = 104;
  while (bx < 172) {
    const bw = 0.8 + r2() * 2.4;
    g.fillRect(bx, 240, bw, 28);
    bx += bw + 0.8 + r2() * 2.4;
  }
  g.font = `600 6px monospace`;
  g.fillText("5 012345 678900", 106, 274);
  // recycle mark
  g.strokeStyle = "#2a2118";
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(78, 255, 11, 0, 6.283);
  g.stroke();
  g.fillStyle = "#2a2118";
  g.font = `900 9px ${FONT}`;
  g.textAlign = "center";
  g.fillText("R", 78, 259);
  // inkjet date
  g.fillStyle = "rgba(20,20,30,0.85)";
  g.font = `700 8px monospace`;
  g.textAlign = "left";
  g.fillText("BB 11 2031", 62, 298);
  g.restore();
}

function drawSide(g) {
  const [, , W, Hh] = R_SIDE;
  begin(g, R_SIDE);
  const bg = g.createLinearGradient(0, 0, 0, Hh);
  bg.addColorStop(0, "#ffb92e");
  bg.addColorStop(1, "#e45d18");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, Hh);
  g.fillStyle = "#0f405e";
  g.fillRect(0, 0, W, 34);
  // folded ear at the top
  g.fillStyle = "rgba(0,0,0,0.18)";
  g.beginPath();
  g.moveTo(0, 34);
  g.lineTo(W, 34);
  g.lineTo(W / 2, 4);
  g.fill();
  g.strokeStyle = "rgba(255,255,255,0.4)";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(0, 34);
  g.lineTo(W / 2, 4);
  g.lineTo(W, 34);
  g.stroke();
  // vertical brand name
  g.save();
  g.translate(W / 2 + 4, 180);
  g.rotate(-Math.PI / 2);
  g.textAlign = "center";
  g.fillStyle = "#08283d";
  fitText(g, "SUNPIP", 2, 16, 190, 44);
  g.fillStyle = "#fff3cf";
  fitText(g, "SUNPIP", 0, 14, 190, 44);
  g.restore();
  g.fillStyle = "#fff3cf";
  g.textAlign = "center";
  g.font = `700 10px ${FONT}`;
  g.fillText("200 ml", W / 2, 300);
  g.fillStyle = "#2c7d33";
  g.fillRect(0, 48, 8, 240);
  g.restore();
}

function drawTop(g) {
  const [X, Y, W, Hh] = R_TOP;
  const r2 = rng(5);
  begin(g, R_TOP);
  g.fillStyle = "#ece2cb";
  g.fillRect(0, 0, W, Hh);
  g.fillStyle = "#0f405e";
  g.fillRect(0, Hh - 14, W, 14);
  // fin crimp (z -0.0175 .. -0.0085 -> rows 3 .. 33)
  g.fillStyle = "#cfc4aa";
  g.fillRect(0, 3, W, 30);
  for (let y = 4; y < 33; y += 3) {
    g.fillStyle = (y / 3) % 2 < 1 ? "rgba(90,75,50,0.35)" : "rgba(255,255,255,0.5)";
    g.fillRect(0, y, W, 1.4);
  }
  // foil patch round the straw hole
  const hx = (HOLE[0] + HW) * SC, hy = (HOLE[1] + HD) * SC;
  const fg = g.createRadialGradient(hx - 4, hy - 4, 1, hx, hy, 15);
  fg.addColorStop(0, "#f2f2f0");
  fg.addColorStop(0.6, "#b9bcbd");
  fg.addColorStop(1, "#8a8e90");
  g.fillStyle = fg;
  g.beginPath();
  g.arc(hx, hy, 14, 0, 6.283);
  g.fill();
  g.strokeStyle = "rgba(60,60,60,0.5)";
  g.lineWidth = 1;
  g.beginPath();
  g.arc(hx, hy, 14, 0, 6.283);
  g.stroke();
  g.fillStyle = "#1e1710";
  g.beginPath();
  g.arc(hx, hy, 6.5, 0, 6.283);
  g.fill();
  // torn foil petals
  g.fillStyle = "#cfd2d3";
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283 + 0.3;
    g.beginPath();
    g.moveTo(hx + Math.cos(a - 0.3) * 7, hy + Math.sin(a - 0.3) * 7);
    g.lineTo(hx + Math.cos(a) * 10.5, hy + Math.sin(a) * 10.5);
    g.lineTo(hx + Math.cos(a + 0.3) * 7, hy + Math.sin(a + 0.3) * 7);
    g.fill();
  }
  g.restore();
}

function drawBottom(g) {
  begin(g, R_BOTTOM);
  g.fillStyle = "#8d8167";
  g.fillRect(0, 0, R_BOTTOM[2], R_BOTTOM[3]);
  g.restore();
}

function drawStraw(g) {
  const [, , W, Hh] = R_STRAW;
  begin(g, R_STRAW);
  g.fillStyle = "#f3eadb";
  g.fillRect(0, 0, W, Hh);
  // stripes across the length (rows 12 .. 160)
  for (let y = 12; y < 160; y += 14) {
    g.fillStyle = "#d63a2a";
    g.fillRect(0, y, W, 7);
  }
  g.fillStyle = "rgba(60,40,20,0.2)";
  g.fillRect(0, 0, W, Hh);
  g.fillStyle = "#e9dfcb";
  g.fillRect(0, 175, W, 17);
  g.restore();
}

function drawWrap(g) {
  const [, , W, Hh] = R_WRAP;
  const r2 = rng(31);
  begin(g, R_WRAP);
  const gr = g.createLinearGradient(0, 0, W, 0);
  gr.addColorStop(0, "#c9cfcf");
  gr.addColorStop(0.5, "#e6e9e6");
  gr.addColorStop(1, "#bfc5c4");
  g.fillStyle = gr;
  g.fillRect(0, 0, W, Hh);
  g.fillStyle = "rgba(190,40,30,0.5)";
  g.fillRect(0, 20, W, 5);
  g.fillRect(0, 120, W, 5);
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = r2() > 0.5 ? "rgba(255,255,255,0.6)" : "rgba(70,70,60,0.35)";
    g.lineWidth = 0.8;
    const y = r2() * Hh;
    g.beginPath();
    g.moveTo(r2() * W, y);
    g.lineTo(r2() * W, y + (r2() - 0.5) * 24);
    g.stroke();
  }
  g.fillStyle = "rgba(140,100,40,0.35)";
  g.fillRect(0, Hh - 40, W, 40);
  g.restore();
}

function wear(g, rect, seed, o = {}) {
  const [X, Y, W, Hh] = rect;
  const r2 = rng(seed);
  g.save();
  g.beginPath();
  g.rect(X, Y, W, Hh);
  g.clip();
  g.fillStyle = `rgba(206,192,165,${o.fade ?? 0.17})`;
  g.fillRect(X, Y, W, Hh);
  const gr = g.createLinearGradient(0, Y + Hh * 0.55, 0, Y + Hh);
  gr.addColorStop(0, "rgba(50,38,26,0)");
  gr.addColorStop(1, `rgba(50,38,26,${o.grime ?? 0.5})`);
  g.fillStyle = gr;
  g.fillRect(X, Y, W, Hh);
  // scuffed, rubbed-through edges
  g.strokeStyle = "rgba(235,225,205,0.55)";
  g.lineWidth = 2;
  g.strokeRect(X + 1, Y + 1, W - 2, Hh - 2);
  // blotches and tide marks
  for (let i = 0; i < (o.stains ?? 2); i++) {
    const sx = X + r2() * W, sy = Y + Hh * (0.45 + r2() * 0.5), sr = 10 + r2() * 18;
    g.save();
    g.translate(sx, sy);
    g.rotate(r2() * 3);
    g.scale(1, 0.45 + r2() * 0.4);
    const sg = g.createRadialGradient(0, 0, 1, 0, 0, sr);
    sg.addColorStop(0, "rgba(100,72,36,0.2)");
    sg.addColorStop(0.85, "rgba(100,72,36,0.14)");
    sg.addColorStop(0.95, "rgba(80,55,25,0.24)");
    sg.addColorStop(1, "rgba(80,55,25,0)");
    g.fillStyle = sg;
    g.beginPath();
    g.arc(0, 0, sr, 0, 6.283);
    g.fill();
    g.restore();
  }
  // grit
  for (let i = 0; i < 650; i++) {
    g.fillStyle = r2() > 0.45 ? `rgba(40,30,20,${0.12 + r2() * 0.2})` : `rgba(255,250,235,${0.15 + r2() * 0.25})`;
    g.fillRect(X + r2() * W, Y + r2() * Hh, 1 + r2() * 1.4, 1 + r2() * 1.4);
  }
  // scratches
  g.lineWidth = 0.7;
  for (let i = 0; i < 16; i++) {
    g.strokeStyle = `rgba(245,238,220,${0.3 + r2() * 0.3})`;
    const sx = X + r2() * W, sy = Y + r2() * Hh, a = -1.2 + r2() * 0.8, l = 8 + r2() * 28;
    g.beginPath();
    g.moveTo(sx, sy);
    g.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l);
    g.stroke();
  }
  // creases
  (o.creases || []).forEach(([x1, y1, x2, y2]) => {
    g.strokeStyle = "rgba(40,30,20,0.4)";
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(X + x1, Y + y1);
    g.lineTo(X + x2, Y + y2);
    g.stroke();
    g.strokeStyle = "rgba(255,248,230,0.7)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(X + x1, Y + y1 - 1.6);
    g.lineTo(X + x2, Y + y2 - 1.6);
    g.stroke();
  });
  g.restore();
}

function buildAtlas() {
  const cv = makeCanvas(SIZE, SIZE);
  const g = cv.getContext("2d");
  g.fillStyle = "#8d8167";
  g.fillRect(0, 0, SIZE, SIZE);
  drawFront(g);
  drawBack(g);
  drawSide(g);
  drawTop(g);
  drawBottom(g);
  drawStraw(g);
  drawWrap(g);
  wear(g, R_FRONT, 101, {
    creases: [[26, 150, 120, 188], [118, 188, 168, 176], [70, 120, 96, 170]],
    stains: 3,
  });
  wear(g, R_BACK, 202, { creases: [[40, 140, 150, 150]] });
  wear(g, R_SIDE, 303, { creases: [[10, 170, 110, 160]] });
  wear(g, R_TOP, 404, { grime: 0.2, stains: 1 });
  wear(g, R_STRAW, 505, { grime: 0.0, stains: 0, fade: 0.05 });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const uvOf = (px, py) => [px / SIZE, 1 - py / SIZE];

// ---------- carton body ----------
const PANEL = ["F", "F", "F", "R", "R", "B", "B", "B", "L", "L"];
const NOM = [
  [-(HW - C), HD], [0, HD], [HW - C, HD],
  [HW, HD - C], [HW, -(HD - C)],
  [HW - C, -HD], [0, -HD], [-(HW - C), -HD],
  [-HW, -(HD - C)], [-HW, HD - C],
];
const FPROF = [0, 0.15, 1, 0.7, 0.1, 0];
const BPROF = [0, 0.1, 1, 0.6, 0.05, 0];
const SPROF = [0, 0.2, 0.7, 1, 0.3, 0];
const SKEW = [0, 0, 0.1, 0.4, 0.85, 1];
const F_FACT = { 0: 0.35, 1: 1, 2: 0.6 };
const B_FACT = { 5: 0.3, 6: 1, 7: 0.2 };

function ringPoint(j, k) {
  const y = LEVELS[j];
  const ins = j === 5 ? 0.0015 : 0;
  let [x, z] = NOM[k];
  const nx = x, nz = z;
  x *= (HW - ins) / HW;
  z *= (HD - ins) / HD;
  if (k in F_FACT) z -= 0.0046 * FPROF[j] * F_FACT[k];
  if (k in B_FACT) z += 0.0013 * BPROF[j] * B_FACT[k];
  if (k === 3 || k === 4) x += 0.0010 * SPROF[j];
  if (k === 8 || k === 9) x -= 0.0013 * SPROF[j];
  x += SKX * SKEW[j];
  z += SKZ * SKEW[j];
  // atlas uv from the nominal position
  const py = (H - y) * SC;
  let u;
  switch (PANEL[k]) {
    case "F": u = R_FRONT[0] + (nx + HW) * SC; break;
    case "B": u = R_BACK[0] + (HW - nx) * SC; break;
    case "R": u = R_SIDE[0] + (HD - nz) * SC; break;
    default: u = R_SIDE[0] + (nz + HD) * SC;
  }
  return { p: [x, y, z], uv: uvOf(u, py) };
}

function bodyGeometry() {
  const pos = [], uv = [];
  const push = (v) => { pos.push(...v.p); uv.push(...v.uv); };
  const tri = (a, b, c, out) => {
    const e1 = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]];
    const e2 = [c.p[0] - a.p[0], c.p[1] - a.p[1], c.p[2] - a.p[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) { push(a); push(c); push(b); }
    else { push(a); push(b); push(c); }
  };
  const rings = LEVELS.map((_, j) => PANEL.map((_, k) => ringPoint(j, k)));
  for (let j = 0; j < 5; j++) {
    for (let k = 0; k < 10; k++) {
      const k2 = (k + 1) % 10;
      const A = rings[j][k], B = rings[j][k2], Cc = rings[j + 1][k2], D = rings[j + 1][k];
      let b = B, c = Cc;
      if (PANEL[k] !== PANEL[k2]) {
        b = { p: B.p, uv: A.uv };
        c = { p: Cc.p, uv: D.uv };
      }
      const out = [A.p[0] + B.p[0], 0, A.p[2] + B.p[2]];
      tri(A, b, c, out);
      tri(A, c, D, out);
    }
  }
  // top
  const top = rings[5];
  const topV = top.map((v, k) => ({
    p: v.p,
    uv: uvOf(R_TOP[0] + (NOM[k][0] + HW) * SC, R_TOP[1] + (NOM[k][1] + HD) * SC),
  }));
  for (let k = 1; k < 9; k++) tri(topV[0], topV[k], topV[k + 1], [0, 1, 0]);
  // bottom
  const bu = uvOf(96, 478);
  const bot = rings[0].map((v) => ({ p: v.p, uv: bu }));
  for (let k = 1; k < 9; k++) tri(bot[0], bot[k], bot[k + 1], [0, -1, 0]);
  // fin: a flat seal folded over the back of the top
  const fv = (x, y, z) => ({
    p: [x + SKX, y, z + SKZ],
    uv: uvOf(R_TOP[0] + (x + HW) * SC, R_TOP[1] + (z + HD) * SC),
  });
  const y0 = H, y1 = H + FIN_H;
  const bLF = fv(-0.0295, y0, -0.0085), bRF = fv(0.0295, y0, -0.0085);
  const bLB = fv(-0.0295, y0, -0.0175), bRB = fv(0.0295, y0, -0.0175);
  const tLF = fv(-0.0285, y1, -0.0105), tRF = fv(0.0285, y1, -0.0105);
  const tLB = fv(-0.0285, y1, -0.0155), tRB = fv(0.0285, y1, -0.0155);
  tri(tLF, tRF, tRB, [0, 1, 0]); tri(tLF, tRB, tLB, [0, 1, 0]);
  tri(bLF, bRF, tRF, [0, 0.4, 1]); tri(bLF, tRF, tLF, [0, 0.4, 1]);
  tri(bLB, bRB, tRB, [0, 0.4, -1]); tri(bLB, tRB, tLB, [0, 0.4, -1]);
  tri(bLF, bLB, tLB, [-1, 0, 0]); tri(bLF, tLB, tLF, [-1, 0, 0]);
  tri(bRF, bRB, tRB, [1, 0, 0]); tri(bRF, tRB, tRF, [1, 0, 0]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return { geo, rings };
}

// ---------- the bent straw ----------
function strawGeometry(base) {
  const [hx, hz] = [HOLE[0] + SKX, HOLE[1] + SKZ];
  const d = new THREE.Vector3(0.9, -0.22, 0.38).normalize();
  const hs = [-0.006, 0.0025, 0.005, 0.0067, 0.0084, 0.0102];
  const rs = [0.0021, 0.0021, 0.0027, 0.0020, 0.0027, 0.0023];
  const P = hs.map((h) => new THREE.Vector3(hx, H + h, hz));
  const elbow = P[P.length - 1].clone();
  P.push(elbow.clone().addScaledVector(d, 0.030));
  rs.push(0.0021);
  const n = P.length;
  const dirs = [];
  for (let i = 0; i < n - 1; i++) dirs.push(P[i + 1].clone().sub(P[i]).normalize());
  const pos = [], nor = [], uv = [], idx = [];
  let cum = 0;
  let uPrev = new THREE.Vector3(1, 0, 0);
  const rows = [];
  for (let i = 0; i < n; i++) {
    if (i > 0) cum += P[i].distanceTo(P[i - 1]);
    const dIn = dirs[Math.max(i - 1, 0)], dOut = dirs[Math.min(i, n - 2)];
    const t = dIn.clone().add(dOut).normalize();
    const u = uPrev.clone().sub(t.clone().multiplyScalar(uPrev.dot(t))).normalize();
    uPrev = u;
    const v = new THREE.Vector3().crossVectors(t, u);
    let s = null, k = 1;
    if (i > 0 && i < n - 1) {
      s = dOut.clone().sub(dIn).normalize();
      k = 1 / t.dot(dIn);
    }
    const row = [];
    for (let m = 0; m <= 6; m++) {
      const th = (m / 6) * Math.PI * 2;
      const w = u.clone().multiplyScalar(Math.cos(th)).addScaledVector(v, Math.sin(th));
      const wn = w.clone();
      if (s) w.addScaledVector(s, (k - 1) * w.dot(s));
      const p = P[i].clone().addScaledVector(w, rs[i]);
      const vi = pos.length / 3;
      pos.push(p.x, p.y, p.z);
      nor.push(wn.x, wn.y, wn.z);
      const pxu = R_STRAW[0] + 4 + (m / 6) * 92;
      const pyv = R_STRAW[1] + 12 + cum * 3200;
      uv.push(...uvOf(pxu, pyv));
      row.push(vi);
    }
    rows.push(row);
  }
  for (let i = 0; i < n - 1; i++) {
    for (let m = 0; m < 6; m++) {
      const a = rows[i][m], b = rows[i][m + 1], c = rows[i + 1][m + 1], e = rows[i + 1][m];
      idx.push(a, b, c, a, c, e);
    }
  }
  // end cap, flat
  const last = rows[n - 1];
  const tEnd = dirs[n - 2];
  const cap = [];
  for (let m = 0; m < 6; m++) {
    const vi = pos.length / 3;
    const src = last[m] * 3;
    pos.push(pos[src], pos[src + 1], pos[src + 2]);
    nor.push(tEnd.x, tEnd.y, tEnd.z);
    uv.push(...uvOf(250, 505));
    cap.push(vi);
  }
  for (let m = 1; m < 5; m++) idx.push(cap[0], cap[m], cap[m + 1]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  // make winding face outward (check the first side quad against its normal)
  const P0 = new THREE.Vector3().fromArray(pos, idx[0] * 3);
  const P1 = new THREE.Vector3().fromArray(pos, idx[1] * 3);
  const P2 = new THREE.Vector3().fromArray(pos, idx[2] * 3);
  const fn = P1.clone().sub(P0).cross(P2.clone().sub(P0));
  const nn = new THREE.Vector3().fromArray(nor, idx[0] * 3);
  if (fn.dot(nn) < 0) {
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    geo.setIndex(idx);
  }
  return geo;
}

// ---------- empty straw wrapper, glued to the back, its top peeling ----------
function surfBackZ(rings, x, y) {
  let j = 0;
  while (j < 4 && y > LEVELS[j + 1]) j++;
  const f = (y - LEVELS[j]) / (LEVELS[j + 1] - LEVELS[j]);
  const zAt = (jj) => {
    const b0 = rings[jj][5].p, b1 = rings[jj][6].p;
    const s = Math.min(Math.max(x / (b0[0] - b1[0] || 1), 0), 1);
    return b1[2] + (b0[2] - b1[2]) * s;
  };
  return zAt(j) + (zAt(j + 1) - zAt(j)) * f;
}

function wrapperGeometry(rings) {
  const x0 = 0.0195, x1 = 0.0260, off = 0.0009;
  const pos = [], uv = [];
  const [WX, WY, WW, WH] = R_WRAP;
  const V = (x, y, z, s, t) => ({ p: [x, y, z], uv: uvOf(WX + s * WW, WY + (1 - t) * WH) });
  const push = (v) => { pos.push(...v.p); uv.push(...v.uv); };
  const quad = (a, b, c, d) => { push(a); push(b); push(c); push(a); push(c); push(d); };
  const ys = [0.014, 0.040, 0.058];
  const row = (y, t) => [
    V(x0, y, surfBackZ(rings, x0, y) - off, 0, t),
    V(x1, y, surfBackZ(rings, x1, y) - off, 1, t),
  ];
  const r0 = row(ys[0], 0), r1 = row(ys[1], 0.3), r2 = row(ys[2], 0.55);
  quad(r0[1], r0[0], r1[0], r1[1]);
  quad(r1[1], r1[0], r2[0], r2[1]);
  // the loose top, lifted off the board and torn on a slant
  const zb = r2[0].p[2];
  const tipL = V(x0 + 0.0004, 0.092, zb - 0.0036, 0, 1);
  const tipR = V(x1 - 0.0003, 0.083, zb - 0.0026, 1, 0.85);
  quad(r2[1], r2[0], tipL, tipR);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

export default function make() {
  const group = new THREE.Group();
  group.name = "juice box";
  const tex = buildAtlas();

  const boardMat = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.62, metalness: 0.0, flatShading: true,
  });
  const strawMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.0 });
  const wrapMat = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.3, metalness: 0.0, side: THREE.DoubleSide,
  });

  const { geo, rings } = bodyGeometry();
  const body = new THREE.Mesh(geo, boardMat);
  body.name = "carton";
  group.add(body);

  const straw = new THREE.Mesh(strawGeometry(), strawMat);
  straw.name = "straw";
  group.add(straw);

  const wrap = new THREE.Mesh(wrapperGeometry(rings), wrapMat);
  wrap.name = "wrapper";
  group.add(wrap);

  return group;
}
