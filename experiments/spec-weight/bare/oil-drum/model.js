import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// 55-gallon (200 L) steel drum: 0.876 m tall, 0.598 m across the chimes.
const S = 26; // sides around
const TEX = 1024;
const BODY_H = 560; // canvas rows used by the wrapped body band
const PX_M = 556; // texels per metre for the planar patches
const R = 0.292; // body radius

// ---------- profile (radius, height), listed from the bottom up ----------
const bottomPts = [[0, 0.022], [0.262, 0.0]];
const lowChime = [[0.262, 0.0], [0.299, 0.007], [0.299, 0.04], [R, 0.052]];
const H1 = 0.29, H2 = 0.59, HR = 0.306;
const bodyPts = [
  [R, 0.052], [R, 0.15], [R, H1 - 0.035], [HR, H1 - 0.02], [HR, H1 + 0.02], [R, H1 + 0.035],
  [R, 0.38], [R, 0.44], [R, 0.50],
  [R, H2 - 0.035], [HR, H2 - 0.02], [HR, H2 + 0.02], [R, H2 + 0.035],
  [R, 0.70], [R, 0.78], [R, 0.83],
];
const topChime = [[R, 0.83], [0.299, 0.84], [0.299, 0.866], [0.288, 0.874], [0.272, 0.858]];
const lidPts = [[0.272, 0.858], [0.14, 0.852], [0, 0.856]];

// ---------- dents ----------
const polar = (deg, rad, y) => [rad * Math.sin((deg * Math.PI) / 180), y, rad * Math.cos((deg * Math.PI) / 180)];
const DENTS = [
  { c: polar(-32, R, 0.43), rad: 0.17, depth: 0.052, dy: 0 },   // big side dent
  { c: polar(48, R, 0.76), rad: 0.09, depth: 0.016, dy: 0 },    // small ding up high
  { c: polar(34, 0.29, 0.866), rad: 0.11, depth: 0.026, dy: -0.014 }, // crushed top rim
];
function deform(x, y, z) {
  for (const d of DENTS) {
    const dx = x - d.c[0], dy = y - d.c[1], dz = z - d.c[2];
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist >= d.rad) continue;
    const f = 0.5 * (1 + Math.cos((Math.PI * dist) / d.rad));
    const r = Math.hypot(x, z);
    if (r < 1e-4) continue;
    const k = (r - d.depth * f) / r;
    x *= k; z *= k; y += d.dy * f;
  }
  return [x, y, z];
}

// ---------- lathe with its own uvs, normals and dents ----------
function lathe(pts, segs, uvFn, def) {
  const pos = [], uv = [], idx = [];
  const rows = pts.length;
  for (let j = 0; j < rows; j++) {
    for (let k = 0; k <= segs; k++) {
      const phi = Math.PI + (2 * Math.PI * k) / segs; // seam at the back, front is u = 0.5
      const x0 = pts[j][0] * Math.sin(phi), z0 = pts[j][0] * Math.cos(phi), y0 = pts[j][1];
      const p = def ? def(x0, y0, z0) : [x0, y0, z0];
      pos.push(p[0], p[1], p[2]);
      uv.push(...uvFn(x0, y0, z0, k / segs, j));
    }
  }
  const W = segs + 1;
  for (let j = 0; j < rows - 1; j++) {
    for (let k = 0; k < segs; k++) {
      const a = j * W + k, b = a + 1, c = a + W, d = c + 1;
      if (pts[j][0] > 0) idx.push(a, b, c);
      if (pts[j + 1][0] > 0) idx.push(b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let j = 0; j < rows; j++) { // close the seam smoothly
    const i0 = j * W, i1 = j * W + segs;
    const v = new THREE.Vector3(n.getX(i0) + n.getX(i1), n.getY(i0) + n.getY(i1), n.getZ(i0) + n.getZ(i1)).normalize();
    n.setXYZ(i0, v.x, v.y, v.z); n.setXYZ(i1, v.x, v.y, v.z);
  }
  return g;
}

// ---------- texture layout ----------
const cyl = [...lowChime, ...bodyPts.slice(1), ...topChime.slice(1)];
const cum = [0];
for (let i = 1; i < cyl.length; i++) cum.push(cum[i - 1] + Math.hypot(cyl[i][0] - cyl[i - 1][0], cyl[i][1] - cyl[i - 1][1]));
const LEN = cum[cum.length - 1];
// cumulative arc length at a section's first point
const sStart = (sec) => cum[cyl.findIndex((p) => p[0] === sec[0][0] && p[1] === sec[0][1])];
function sOfY(y) { // arc length where the body reaches height y (before the top fold)
  for (let i = 1; i < cyl.length; i++) {
    const y0 = cyl[i - 1][1], y1 = cyl[i][1];
    if (y >= y0 && y <= y1 && y1 > y0) return cum[i - 1] + ((y - y0) / (y1 - y0)) * (cum[i] - cum[i - 1]);
  }
  return 0;
}
const cy = (y) => BODY_H * (1 - sOfY(y) / LEN);
const cx = (deg) => TEX / 2 + (deg / 360) * TEX;
const LID = { x: 0, y: 580 }, BOT = { x: 360, y: 580 };
const STEEL = { x: 860, y: 640 };
const BUNG1 = [-0.116, 0.138], BUNG2 = [0.138, -0.1];

function cylUV(secStartS) {
  let acc = secStartS; // arc length along the wrapped band, row by row
  let last = -1, prev = null;
  return (x, y, z, u, j) => {
    return [u, 0, j];
  };
}

function bodySection(pts) {
  // v from cumulative length; recompute per row
  const s0 = sStart(pts);
  const seg = [0];
  for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const uvFn = (x, y, z, u, j) => [u, 1 - BODY_H / TEX + ((s0 + seg[j]) / LEN) * (BODY_H / TEX)];
  return lathe(pts, S, uvFn, deform);
}
const planar = (o, px, pz) => (x, y, z) => [(o.x + (x + 0.305) * PX_M) / TEX, 1 - (o.y + (z + 0.305) * PX_M) / TEX];

// ---------- painting ----------
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function makeTexture() {
  const rnd = mulberry(11);
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const wrap = (fn) => { for (const dx of [-TEX, 0, TEX]) fn(dx); };
  const rustBlotch = (x, y, r, a) => wrap((dx) => {
    const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
    gr.addColorStop(0, `rgba(${110 + rnd() * 40 | 0},${48 + rnd() * 25 | 0},20,${a})`);
    gr.addColorStop(0.6, `rgba(95,45,22,${a * 0.5})`);
    gr.addColorStop(1, "rgba(90,40,20,0)");
    g.fillStyle = gr; g.fillRect(x + dx - r, y - r, r * 2, r * 2);
  });
  const speckle = (x0, y0, w, h, n, cols, maxs) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(rnd() * cols.length) | 0];
      const s = 1 + rnd() * maxs;
      g.fillRect(x0 + rnd() * w, y0 + rnd() * h, s * (1 + rnd() * 0.6), s);
    }
  };

  // body band: paint
  const paint = g.createLinearGradient(0, 0, 0, BODY_H);
  paint.addColorStop(0, "#456c7c"); paint.addColorStop(1, "#2f4c5d");
  g.fillStyle = paint; g.fillRect(0, 0, TEX, TEX);
  for (let i = 0; i < 70; i++) { // sun fade blotches
    const x = rnd() * TEX, y = rnd() * BODY_H, r = 30 + rnd() * 90;
    wrap((dx) => { const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, r); const l = rnd() < 0.5; gr.addColorStop(0, l ? "rgba(200,215,210,0.07)" : "rgba(10,20,25,0.09)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x + dx - r, y - r, r * 2, r * 2); });
  }
  speckle(0, 0, TEX, BODY_H, 9000, ["rgba(255,255,255,0.05)", "rgba(0,0,0,0.07)", "rgba(180,200,200,0.05)"], 4);
  // roll marks, faint horizontal lines
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(0,0,0,0.05)"; g.fillRect(0, rnd() * BODY_H, TEX, 1 + rnd() * 2); }

  // stencil
  g.save();
  g.fillStyle = "rgba(226,224,208,0.88)"; g.textAlign = "center"; g.textBaseline = "middle";
  const ty = cy(0.5), tx = cx(30);
  g.font = "bold 100px 'Arial Black', Impact, sans-serif"; g.fillText("OIL", tx, ty);
  g.font = "bold 34px Arial, sans-serif"; g.fillText("55 GAL  200 L", tx, ty + 70);
  g.fillRect(tx - 100, ty + 44, 200, 5);
  g.font = "bold 24px Arial, sans-serif"; g.fillText("NO. 4172", tx, ty - 76);
  g.restore();
  // paint chips eating the lettering
  for (let i = 0; i < 700; i++) { g.fillStyle = "rgba(55,86,100,0.75)"; const s = 1 + rnd() * 3.5; g.fillRect(tx - 130 + rnd() * 260, ty - 90 + rnd() * 200, s * 1.2, s); }

  // bare-steel scuffs on hoops and around the big dent
  const bands = [[H1 - 0.035, H1 + 0.035], [H2 - 0.035, H2 + 0.035]];
  for (const [a, b] of bands) {
    const y0 = cy(b), y1 = cy(a);
    for (let i = 0; i < 380; i++) {
      const y = y0 + rnd() * (y1 - y0), x = rnd() * TEX;
      g.fillStyle = rnd() < 0.5 ? "rgba(150,148,140,0.7)" : "rgba(115,60,30,0.8)";
      g.fillRect(x, y, 2 + rnd() * 8, 1 + rnd() * 2);
    }
    for (let i = 0; i < 10; i++) rustBlotch(rnd() * TEX, y0 + rnd() * (y1 - y0), 18 + rnd() * 25, 0.5);
    // rust runs
    for (let i = 0; i < 38; i++) {
      const x = rnd() * TEX, len = 20 + rnd() * 110, w = 1.5 + rnd() * 4;
      const gr = g.createLinearGradient(0, y1, 0, y1 + len); gr.addColorStop(0, "rgba(120,55,25,0.55)"); gr.addColorStop(1, "rgba(120,55,25,0)");
      g.fillStyle = gr; g.fillRect(x, y1 - 4, w, len);
    }
  }
  const dentX = cx(-32), dentY = cy(0.43);
  for (let i = 0; i < 18; i++) rustBlotch(dentX + (rnd() - 0.5) * 120, dentY + (rnd() - 0.5) * 120, 12 + rnd() * 24, 0.5);
  for (let i = 0; i < 160; i++) { g.strokeStyle = rnd() < 0.6 ? "rgba(170,168,160,0.8)" : "rgba(60,30,15,0.7)"; g.lineWidth = 1 + rnd() * 1.5; const x = dentX + (rnd() - 0.5) * 110, y = dentY + (rnd() - 0.5) * 110; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.2) * 30, y + (rnd() - 0.5) * 12); g.stroke(); }
  // lower body: rust creeping up from the bottom chime
  for (let i = 0; i < 230; i++) { const h = Math.pow(rnd(), 2.2); rustBlotch(rnd() * TEX, cy(0.0) - h * (cy(0) - cy(0.3)), 8 + rnd() * 34, 0.55 * (1 - h * 0.6)); }
  speckle(0, cy(0.12), TEX, cy(0) - cy(0.12), 3500, ["rgba(125,60,28,0.8)", "rgba(80,38,20,0.8)", "rgba(150,85,40,0.7)"], 3);
  // chimes: worn paint and rust
  for (const [a, b, dens] of [[0.0, 0.054, 1], [0.828, 0.874, 0.9]]) {
    const y0 = cy(b), y1 = cy(a);
    g.fillStyle = "rgba(110,52,24,0.75)"; g.fillRect(0, y0 - 4, TEX, y1 - y0 + 8);
    speckle(0, y0 - 4, TEX, y1 - y0 + 8, 2600, ["rgba(150,80,35,0.8)", "rgba(70,35,18,0.8)", "rgba(165,160,150,0.5)", "rgba(190,110,50,0.6)"], 4);
    for (let i = 0; i < 30; i++) rustBlotch(rnd() * TEX, y0 + rnd() * (y1 - y0), 14 + rnd() * 20, 0.6 * dens);
  }
  // runs from the top chime
  for (let i = 0; i < 46; i++) {
    const x = rnd() * TEX, len = 25 + rnd() * 150, w = 1.5 + rnd() * 5, y = cy(0.83);
    const gr = g.createLinearGradient(0, y, 0, y + len); gr.addColorStop(0, "rgba(125,58,26,0.6)"); gr.addColorStop(1, "rgba(125,58,26,0)");
    g.fillStyle = gr; g.fillRect(x, y, w, len);
  }
  // crushed rim: bare steel
  const rimX = cx(34), rimY = cy(0.86);
  for (let i = 0; i < 12; i++) rustBlotch(rimX + (rnd() - 0.5) * 80, rimY + (rnd() - 0.5) * 20, 10 + rnd() * 16, 0.6);
  speckle(rimX - 45, rimY - 14, 90, 30, 300, ["rgba(170,168,160,0.85)", "rgba(110,55,28,0.9)"], 3);
  // scratches
  for (let i = 0; i < 130; i++) {
    g.strokeStyle = rnd() < 0.7 ? "rgba(180,185,180,0.45)" : "rgba(40,25,20,0.5)"; g.lineWidth = 0.8 + rnd();
    const x = rnd() * TEX, y = cy(0.06) - rnd() * (cy(0.06) - cy(0.82)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 70, y + (rnd() - 0.5) * 14); g.stroke();
  }

  // lid and bottom patches (planar)
  const patch = (o, base, edge) => {
    g.fillStyle = base; g.fillRect(o.x, o.y, 340, 340);
    speckle(o.x, o.y, 340, 340, 5000, ["rgba(255,255,255,0.05)", "rgba(0,0,0,0.08)"], 4);
    const cxp = o.x + 170, cyp = o.y + 170;
    // rust ring near the chime
    for (let i = 0; i < 90; i++) { const a = rnd() * 6.283, rr = 0.235 + rnd() * 0.06; rustBlotch(cxp + Math.cos(a) * rr * PX_M, cyp + Math.sin(a) * rr * PX_M, 8 + rnd() * 16, 0.55); }
    return [cxp, cyp];
  };
  const [lx, ly] = patch(LID, "#3e6070");
  for (let i = 0; i < 40; i++) rustBlotch(LID.x + rnd() * 340, LID.y + rnd() * 340, 10 + rnd() * 30, 0.22); // pooled water stains
  const bungMark = (b, rr) => {
    const px = lx + b[0] * PX_M, py = ly + b[1] * PX_M;
    for (let i = 0; i < 9; i++) rustBlotch(px + (rnd() - 0.5) * 30, py + (rnd() - 0.5) * 30, rr + rnd() * 14, 0.5);
  };
  bungMark(BUNG1, 24); bungMark(BUNG2, 18);
  // crushed rim on the lid edge
  const ca = (34 * Math.PI) / 180;
  for (let i = 0; i < 10; i++) rustBlotch(lx + Math.sin(ca) * 0.26 * PX_M + (rnd() - 0.5) * 60, ly + Math.cos(ca) * 0.26 * PX_M + (rnd() - 0.5) * 40, 12 + rnd() * 14, 0.55);
  patch(BOT, "#4a2f22");
  for (let i = 0; i < 60; i++) rustBlotch(BOT.x + rnd() * 340, BOT.y + rnd() * 340, 12 + rnd() * 30, 0.5);

  // bare steel patch for the bungs
  const sg = g.createLinearGradient(STEEL.x - 140, STEEL.y, STEEL.x + 140, STEEL.y);
  sg.addColorStop(0, "#4e504f"); sg.addColorStop(0.5, "#5f615f"); sg.addColorStop(1, "#464847");
  g.fillStyle = sg; g.fillRect(STEEL.x - 140, STEEL.y - 60, 280, 120);
  speckle(STEEL.x - 140, STEEL.y - 60, 280, 120, 800, ["rgba(110,60,30,0.5)", "rgba(60,60,60,0.3)", "rgba(255,255,255,0.15)"], 4);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

// ---------- bungs ----------
function bung(cx0, cz, big, ang) {
  const rf = big ? 0.05 : 0.032, rp = big ? 0.03 : 0.018, hy = 0.858;
  const uvFn = () => [STEEL.x / TEX, 1 - STEEL.y / TEX];
  const flange = lathe([[rf, -0.002], [rf, 0.008], [rf * 0.82, 0.011], [0, 0.011]], big ? 14 : 10, uvFn);
  const plug = lathe([[rp, 0.011], [rp, 0.022], [0, 0.022]], 6, uvFn);
  const m = mergeGeometries([flange, plug]);
  m.rotateY(ang);
  m.translate(cx0, hy - 0.002 + (big ? 0 : 0), cz);
  return m;
}

export default function make() {
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.25 });
  const parts = [
    lathe(bottomPts, S, planar(BOT), null),
    bodySection(lowChime),
    bodySection(bodyPts),
    bodySection(topChime),
    lathe(lidPts, S, planar(LID), deform),
    bung(BUNG1[0], BUNG1[1], true, 0.3),
    bung(BUNG2[0], BUNG2[1], false, 0.1),
  ];
  const geo = mergeGeometries(parts);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "oil-drum";
  const group = new THREE.Group();
  group.name = "oil-drum";
  group.add(mesh);
  return group;
}
