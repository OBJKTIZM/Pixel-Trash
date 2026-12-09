import * as THREE from "three";

// Detergent box, as found: faded board, spout torn open, corners crushed, base swollen by damp.
// Metres. Y up, origin on the ground under the middle, front faces +Z.

const HX = 0.1, HZ = 0.04, H = 0.244;
const XS = [-0.1, -0.05, 0, 0.05, 0.1];
const ZS = [-0.04, 0, 0.04];
const YS = [0, 0.012, 0.04, 0.10, 0.17, 0.222, H];

// Atlas regions in a 512 px texture (about 1 px per mm)
const R = {
  front: { x: 2, y: 2, w: 200, h: 244 },
  back: { x: 206, y: 2, w: 200, h: 244 },
  sideL: { x: 410, y: 2, w: 80, h: 244 },
  sideR: { x: 2, y: 252, w: 80, h: 244 },
  top: { x: 86, y: 252, w: 200, h: 80 },
  bottom: { x: 86, y: 336, w: 200, h: 80 },
  flapOut: { x: 290, y: 252, w: 50, h: 44 },
  flapIn: { x: 344, y: 252, w: 50, h: 44 },
  wall: { x: 400, y: 252, w: 50, h: 30 },
  floor: { x: 400, y: 286, w: 50, h: 40 },
};
const uv = (r, s, t) => [(r.x + s * r.w) / 512, 1 - (r.y + t * r.h) / 512];

// ---------- deformation: swollen base, bowed panels, crushed corners, jitter ----------
function hash(x, y, z) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
function crush(p, c, R0, d) {
  const r = Math.hypot(p.x - c[0], p.y - c[1], p.z - c[2]);
  if (r >= R0) return;
  let w = 1 - r / R0;
  w = w * w * (3 - 2 * w);
  p.x += w * d[0]; p.y += w * d[1]; p.z += w * d[2];
}
function deform(a) {
  const [x, y, z] = a;
  const p = new THREE.Vector3(x, y, z);
  // damp swell at the base
  const sw = Math.exp(-Math.pow((y - 0.022) / 0.034, 2));
  p.x *= 1 + 0.02 * sw;
  p.z *= 1 + 0.085 * sw;
  // big panels sag inwards a little
  if (Math.abs(z) > 0.039) p.z -= Math.sign(z) * 0.0026 * (1 - (x / HX) * (x / HX)) * Math.sin(Math.PI * y / H);
  // a slight slump to the right
  p.x += 0.003 * (y / H) * (y / H);
  // crushed corners
  crush(p, [-0.1, H, 0.04], 0.075, [0.017, -0.017, -0.013]);
  crush(p, [0.1, 0.0, 0.04], 0.05, [-0.007, 0.007, -0.006]);
  crush(p, [0.1, H, -0.04], 0.05, [-0.006, -0.008, 0.006]);
  // small jitter so the board is not machine-straight
  const j = 0.0012;
  p.x += (hash(x, y, z) - 0.5) * j * 2;
  p.z += (hash(z, x, y) - 0.5) * j * 2;
  p.y += y < 0.0005 ? hash(y, z, x) * j : (hash(y, z, x) - 0.5) * j * 2;
  return p;
}

// ---------- geometry ----------
const P = [], U = [];
function tri(a, b, c, ua, ub, uc, hint) {
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  if (n[0] * hint[0] + n[1] * hint[1] + n[2] * hint[2] < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
  for (const [q, u] of [[a, ua], [b, ub], [c, uc]]) {
    const v = deform(q);
    P.push(v.x, v.y, v.z);
    U.push(u[0], u[1]);
  }
}
function quad(a, b, c, d, ua, ub, uc, ud, hint) {
  tri(a, b, c, ua, ub, uc, hint);
  tri(a, c, d, ua, uc, ud, hint);
}
// a grid face: pt(i,j) raw point, map(point) -> uv
function grid(ni, nj, pt, map, hint, skip) {
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    if (skip && skip(i, j)) continue;
    const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
    quad(a, b, c, d, map(a), map(b), map(c), map(d), hint);
  }
}

function build() {
  // front and back
  grid(4, 6, (i, j) => [XS[i], YS[j], HZ], (p) => uv(R.front, (p[0] + HX) / 0.2, 1 - p[1] / H), [0, 0, 1]);
  grid(4, 6, (i, j) => [XS[i], YS[j], -HZ], (p) => uv(R.back, (HX - p[0]) / 0.2, 1 - p[1] / H), [0, 0, -1]);
  // sides
  grid(2, 6, (i, j) => [-HX, YS[j], ZS[i]], (p) => uv(R.sideL, (p[2] + HZ) / 0.08, 1 - p[1] / H), [-1, 0, 0]);
  grid(2, 6, (i, j) => [HX, YS[j], ZS[i]], (p) => uv(R.sideR, (HZ - p[2]) / 0.08, 1 - p[1] / H), [1, 0, 0]);
  // bottom
  grid(4, 2, (i, j) => [XS[i], 0, ZS[j]], (p) => uv(R.bottom, (p[0] + HX) / 0.2, (p[2] + HZ) / 0.08), [0, -1, 0]);
  // top, with the spout cell (x 0.05..0.1, z 0..0.04) left open
  grid(4, 2, (i, j) => [XS[i], H, ZS[j]], (p) => uv(R.top, (p[0] + HX) / 0.2, (p[2] + HZ) / 0.08), [0, 1, 0],
    (i, j) => i === 3 && j === 1);

  // spout hole: four walls and a floor of powder
  const fd = 0.022, fy = H - fd;
  const full = (r) => [uv(r, 0, 0), uv(r, 1, 0), uv(r, 1, 1), uv(r, 0, 1)];
  const w = full(R.wall);
  quad([0.05, H, 0], [0.1, H, 0], [0.1, fy, 0], [0.05, fy, 0], ...w, [0, 0, 1]);
  quad([0.05, H, 0.04], [0.1, H, 0.04], [0.1, fy, 0.04], [0.05, fy, 0.04], ...w, [0, 0, -1]);
  quad([0.05, H, 0], [0.05, H, 0.04], [0.05, fy, 0.04], [0.05, fy, 0], ...w, [1, 0, 0]);
  quad([0.1, H, 0], [0.1, H, 0.04], [0.1, fy, 0.04], [0.1, fy, 0], ...w, [-1, 0, 0]);
  const f = full(R.floor);
  quad([0.05, fy, 0], [0.1, fy, 0], [0.1, fy, 0.04], [0.05, fy, 0.04], ...f, [0, 1, 0]);

  // the torn flap, bent back over the top: printed sheet below, plain board sheet above
  const th = (155 * Math.PI) / 180;
  const dir = [0, Math.sin(th), Math.cos(th)];
  const nIn = [0, -Math.cos(th), Math.sin(th)]; // faces up and back
  const at = (x, l, extra) => [x, H + dir[1] * l + (extra || 0), dir[2] * l];
  const fa = [0.05, H, 0], fb = [0.1, H, 0];
  const fc = at(0.1, 0.04), fm = at(0.077, 0.047, 0.003), fd2 = at(0.053, 0.033);
  const shape = [fa, fb, fc, fm, fd2];
  const suv = (r) => [uv(r, 0, 0), uv(r, 1, 0), uv(r, 1, 1), uv(r, 0.5, 1), uv(r, 0, 0.9)];
  const so = suv(R.flapOut), si = suv(R.flapIn);
  const off = (p, k) => [p[0] + nIn[0] * k, p[1] + nIn[1] * k, p[2] + nIn[2] * k];
  for (const [i1, i2] of [[1, 2], [2, 3], [3, 4]]) {
    tri(shape[0], shape[i1], shape[i2], so[0], so[i1], so[i2], [-nIn[0], -nIn[1], -nIn[2]]);
    tri(off(shape[0], 0.0009), off(shape[i1], 0.0009), off(shape[i2], 0.0009), si[0], si[i1], si[i2], nIn);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
  geo.computeVertexNormals();
  return geo;
}

// ---------- texture ----------
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function panel(g, r, fn) {
  g.save();
  g.beginPath(); g.rect(r.x, r.y, r.w, r.h); g.clip();
  g.translate(r.x, r.y);
  fn(g, r.w, r.h);
  g.restore();
}
function star(g, cx, cy, ro, ri, n, rot) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n, r = i % 2 ? ri : ro;
    g[i ? "lineTo" : "moveTo"](cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  g.closePath();
}
function wear(g, w, h, seed, sunLeft, noStain) {
  const rnd = rng(seed);
  // sun fade and a warm dusty cast
  g.fillStyle = "rgba(214,200,170,0.22)"; g.fillRect(0, 0, w, h);
  const sf = g.createLinearGradient(0, 0, w, 0);
  sf.addColorStop(sunLeft ? 0 : 1, "rgba(255,250,235,0.32)");
  sf.addColorStop(sunLeft ? 1 : 0, "rgba(255,250,235,0)");
  g.fillStyle = sf; g.fillRect(0, 0, w, h);
  // damp stain rising from the base, with a darker tide line
  if (noStain) { scuff(g, w, h, rnd); return; }
  const top = h - 62;
  const edge = [];
  for (let x = 0; x <= w; x += 8) edge.push(top + Math.sin(x * 0.07 + seed) * 7 + (rnd() - 0.5) * 12);
  g.beginPath(); g.moveTo(0, h);
  edge.forEach((y, i) => g.lineTo(i * 8, y));
  g.lineTo(w, h); g.closePath();
  const sg = g.createLinearGradient(0, top - 10, 0, h);
  sg.addColorStop(0, "rgba(120,90,50,0.10)"); sg.addColorStop(1, "rgba(80,58,30,0.62)");
  g.fillStyle = sg; g.fill();
  g.beginPath(); edge.forEach((y, i) => g[i ? "lineTo" : "moveTo"](i * 8, y));
  g.strokeStyle = "rgba(85,60,30,0.45)"; g.lineWidth = 1.6; g.stroke();
  // mould specks near the base
  for (let i = 0; i < 38; i++) {
    g.fillStyle = `rgba(${40 + rnd() * 30},${48 + rnd() * 30},${34},${0.25 + rnd() * 0.35})`;
    g.beginPath(); g.arc(rnd() * w, h - rnd() * 48, 0.8 + rnd() * 2.2, 0, 7); g.fill();
  }
  scuff(g, w, h, rnd);
  // dirty edges
  const eg = g.createLinearGradient(0, 0, 0, h);
  eg.addColorStop(0, "rgba(60,45,30,0.22)"); eg.addColorStop(0.1, "rgba(60,45,30,0)");
  eg.addColorStop(0.9, "rgba(60,45,30,0)"); eg.addColorStop(1, "rgba(60,45,30,0.25)");
  g.fillStyle = eg; g.fillRect(0, 0, w, h);
}
function scuff(g, w, h, rnd) {
  g.lineCap = "round";
  for (let i = 0; i < 26; i++) {
    const x = rnd() * w, y = rnd() * h, l = 6 + rnd() * 22, a = rnd() * Math.PI;
    g.strokeStyle = rnd() < 0.7 ? "rgba(235,228,210,0.30)" : "rgba(40,30,20,0.18)";
    g.lineWidth = 0.7 + rnd() * 1.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
}
function peel(g, x, y, w, h, seed) {
  // worn-through patch showing grey board
  const rnd = rng(seed);
  g.beginPath(); g.moveTo(x, y);
  for (let i = 1; i <= 6; i++) g.lineTo(x + (w * i) / 6, y + (rnd() - 0.3) * h * 0.4);
  for (let i = 6; i >= 0; i--) g.lineTo(x + (w * i) / 6 + (rnd() - 0.5) * 4, y + h * (0.6 + rnd() * 0.4));
  g.closePath(); g.fillStyle = "rgba(176,160,132,0.9)"; g.fill();
}

function drawFront(g, w, h) {
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#2f5f9c"); bg.addColorStop(1, "#4f82b8");
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  // soft bubbles
  const rb = rng(11);
  for (let i = 0; i < 22; i++) {
    g.beginPath(); g.arc(rb() * w, rb() * 150, 3 + rb() * 9, 0, 7);
    g.strokeStyle = "rgba(255,255,255,0.45)"; g.lineWidth = 1.4; g.stroke();
    g.fillStyle = "rgba(255,255,255,0.10)"; g.fill();
  }
  // orange burst
  star(g, 100, 124, 74, 58, 16, 0.1); g.fillStyle = "#e58a2c"; g.fill();
  star(g, 100, 124, 62, 52, 16, 0.1); g.fillStyle = "#f2a64a"; g.fill();
  // brand
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "900 46px Impact, 'Arial Black', sans-serif";
  g.lineWidth = 6; g.strokeStyle = "#17335f"; g.lineJoin = "round";
  g.strokeText("ZEPHA", 100, 40); g.fillStyle = "#fff"; g.fillText("ZEPHA", 100, 40);
  g.fillStyle = "#e58a2c"; g.fillRect(14, 66, 172, 17);
  g.fillStyle = "#fff"; g.font = "bold 13px Arial, sans-serif"; g.fillText("WASHING POWDER", 100, 75);
  // burst text
  g.fillStyle = "#17335f"; g.font = "900 26px Impact, 'Arial Black', sans-serif";
  g.fillText("FRESH", 100, 108); g.fillText("LINEN", 100, 134);
  g.font = "bold 11px Arial, sans-serif"; g.fillText("COLD WASH POWER", 100, 156);
  // white wave
  g.beginPath(); g.moveTo(0, 190);
  for (let x = 0; x <= w; x += 5) g.lineTo(x, 190 + Math.sin(x * 0.045) * 8);
  g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fillStyle = "#e8eef4"; g.fill();
  g.fillStyle = "#17335f"; g.font = "bold 15px Arial, sans-serif"; g.textAlign = "left";
  g.fillText("DEEP CLEAN", 16, 212); g.font = "11px Arial, sans-serif"; g.fillText("for whites and colours", 16, 227);
  g.beginPath(); g.arc(160, 213, 22, 0, 7); g.fillStyle = "#e58a2c"; g.fill();
  g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 20px Impact, sans-serif"; g.fillText("3 kg", 160, 213);
  wear(g, w, h, 5, true);
  // worn-through corner and scraped print
  peel(g, 0, 0, 38, 24, 3); peel(g, 150, 226, 50, 18, 4);
  g.strokeStyle = "rgba(240,235,220,0.45)"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(30, 6); g.lineTo(6, 44); g.stroke();
}
function drawBack(g, w, h) {
  g.fillStyle = "#6f94bd"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#e6ebef"; g.fillRect(10, 10, w - 20, h - 20);
  g.fillStyle = "#17335f"; g.textAlign = "left"; g.textBaseline = "middle";
  g.font = "900 22px Impact, 'Arial Black', sans-serif"; g.fillText("ZEPHA", 18, 28);
  g.font = "bold 11px Arial, sans-serif"; g.fillText("HOW MUCH TO USE", 18, 50);
  const rnd = rng(21);
  for (let i = 0; i < 3; i++) {
    g.fillStyle = "#e58a2c"; g.fillRect(18 + i * 58, 60, 50, 42);
    g.fillStyle = "#fff"; g.font = "bold 10px Arial, sans-serif"; g.fillText(["LIGHT", "NORMAL", "HEAVY"][i], 22 + i * 58, 70);
    g.font = "900 16px Impact, sans-serif"; g.fillText(["1 cup", "2 cups", "3 cups"][i], 22 + i * 58, 88);
  }
  g.fillStyle = "rgba(23,51,95,0.55)";
  for (let i = 0; i < 10; i++) g.fillRect(18, 114 + i * 7, 100 + rnd() * 60, 2.2);
  g.fillStyle = "#17335f"; g.font = "bold 10px Arial, sans-serif"; g.fillText("INGREDIENTS", 18, 110 - 0);
  // barcode and symbols
  g.fillStyle = "#fff"; g.fillRect(120, 184, 66, 38);
  g.fillStyle = "#111";
  for (let x = 124; x < 182; x += 2 + Math.floor(rnd() * 3)) g.fillRect(x, 188, 1 + Math.floor(rnd() * 2), 24);
  g.beginPath(); g.arc(36, 200, 11, 0, 7); g.lineWidth = 2.5; g.strokeStyle = "#17335f"; g.stroke();
  g.beginPath(); g.arc(70, 200, 11, 0, 7); g.stroke();
  g.fillStyle = "#17335f"; g.font = "bold 9px Arial, sans-serif"; g.fillText("40 C", 27, 200); g.fillText("COLD", 57, 200);
  wear(g, w, h, 8, false);
  peel(g, 150, 0, 50, 22, 9);
}
function drawSide(g, w, h, seed, sunLeft) {
  g.fillStyle = "#35639f"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#e58a2c"; g.fillRect(0, 150, w, 14);
  g.fillStyle = "#e8eef4"; g.fillRect(0, 164, w, 80);
  g.save(); g.translate(40, 80); g.rotate(-Math.PI / 2);
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 42px Impact, 'Arial Black', sans-serif";
  g.lineWidth = 5; g.strokeStyle = "#17335f"; g.strokeText("ZEPHA", 0, 0); g.fillStyle = "#fff"; g.fillText("ZEPHA", 0, 0);
  g.restore();
  g.fillStyle = "#17335f"; g.font = "bold 12px Arial, sans-serif"; g.textAlign = "center";
  g.fillText("WASHING", 40, 190); g.fillText("POWDER", 40, 205); g.fillText("3 kg", 40, 224);
  wear(g, w, h, seed, sunLeft);
}
function drawTop(g, w, h) {
  g.fillStyle = "#3d6ca6"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#e58a2c"; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10);
  g.fillStyle = "#17335f"; g.font = "900 26px Impact, 'Arial Black', sans-serif";
  g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("ZEPHA", 14, 40);
  g.fillStyle = "#fff"; g.font = "bold 10px Arial, sans-serif"; g.fillText("TEAR AT DOTTED LINE", 94, 30);
  // perforation outline round the torn spout cell
  g.setLineDash([3, 3]); g.strokeStyle = "rgba(255,255,255,0.7)"; g.lineWidth = 1.2;
  g.strokeRect(134, 44, 62, 40); g.setLineDash([]);
  // tear fibres
  g.strokeStyle = "rgba(235,225,205,0.8)"; g.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(134 + i * 8, 44); g.lineTo(136 + i * 8, 40 + (i % 3)); g.stroke(); }
  wear(g, w, h, 14, true, true);
}
function drawBottom(g, w, h) {
  g.fillStyle = "#8f7b5c"; g.fillRect(0, 0, w, h);
  const rnd = rng(31);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(60,45,25,${rnd() * 0.3})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 2 + rnd() * 6, 0, 7); g.fill(); }
}
function drawFlapOut(g, w, h) {
  g.fillStyle = "#3d6ca6"; g.fillRect(0, 0, w, h);
  g.setLineDash([3, 3]); g.strokeStyle = "rgba(255,255,255,0.7)"; g.strokeRect(2, 2, w - 4, h - 4); g.setLineDash([]);
  g.fillStyle = "#e58a2c"; g.fillRect(0, h - 10, w, 10);
  g.fillStyle = "rgba(90,65,35,0.35)"; g.fillRect(0, 0, w, h);
}
function drawFlapIn(g, w, h) {
  g.fillStyle = "#a89677"; g.fillRect(0, 0, w, h);
  const rnd = rng(41);
  for (let i = 0; i < 10; i++) { g.strokeStyle = `rgba(60,45,25,${0.1 + rnd() * 0.2})`; g.beginPath(); g.moveTo(rnd() * w, 0); g.lineTo(rnd() * w, h); g.stroke(); }
}
function drawWall(g, w, h) {
  g.fillStyle = "#6c5d46"; g.fillRect(0, 0, w, h);
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, "rgba(0,0,0,0.05)"); gr.addColorStop(1, "rgba(0,0,0,0.6)");
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(225,222,210,0.55)"; g.fillRect(0, h - 6, w, 6);
}
function drawFloor(g, w, h) {
  g.fillStyle = "#d9d4c6"; g.fillRect(0, 0, w, h);
  const rnd = rng(51);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${150 + rnd() * 80},${145 + rnd() * 80},${130 + rnd() * 70},0.7)`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 4, 0, 7); g.fill(); }
  g.fillStyle = "rgba(140,120,90,0.35)"; g.fillRect(0, 0, w, 10);
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  g.fillStyle = "#8c7a5c"; g.fillRect(0, 0, 512, 512);
  panel(g, R.front, drawFront);
  panel(g, R.back, drawBack);
  panel(g, R.sideL, (g2, w, h) => drawSide(g2, w, h, 6, true));
  panel(g, R.sideR, (g2, w, h) => drawSide(g2, w, h, 7, false));
  panel(g, R.top, drawTop);
  panel(g, R.bottom, drawBottom);
  panel(g, R.flapOut, drawFlapOut);
  panel(g, R.flapIn, drawFlapIn);
  panel(g, R.wall, drawWall);
  panel(g, R.floor, drawFloor);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const group = new THREE.Group();
  group.name = "detergent box";
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.92, metalness: 0 });
  const mesh = new THREE.Mesh(build(), mat);
  mesh.name = "box";
  group.add(mesh);
  return group;
}
