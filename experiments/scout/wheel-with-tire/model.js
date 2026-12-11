import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Wheel with tire: a 195/65R15 tire on a 15 x 6 steel rim, standing on its tread,
// axle along Z, outer face toward +Z. The tire is flat at the bottom (squashed 40 mm,
// sidewalls bulging); the rim is untouched. Units: metres (built in mm).

const K = 0.001;
const CY = 277; // axle height above ground, mm (317 tire radius minus 40 squash)
const TR = 317; // tire outer radius, mm
const SQ = 40; // squash, mm
const S = 0.8; // texture scale for the face views, px per mm

// ring angles, degrees from the bottom of the wheel: denser near the flat spot
const PSI = (() => {
  const s = [11, 22, 31, 47, 63, 79, 95, 111, 127, 143, 159];
  const a = [-180];
  for (let i = s.length - 1; i >= 0; i--) a.push(-s[i]);
  a.push(0);
  for (const v of s) a.push(v);
  a.push(180);
  return a;
})();
const NC = PSI.length;

// ---------------------------------------------------------------- random

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let R = mulberry32(90210);
const rr = (a, b) => a + (b - a) * R();
const gauss = () => R() + R() + R() - 1.5;
const TAU = Math.PI * 2;

// ---------------------------------------------------------------- geometry

function lathe(rows, uvFn, place) {
  const nr = rows.length;
  const pos = new Float32Array(nr * NC * 3);
  const uv = new Float32Array(nr * NC * 2);
  for (let i = 0; i < nr; i++) {
    for (let j = 0; j < NC; j++) {
      const psi = PSI[j];
      const th = ((-90 + psi) * Math.PI) / 180;
      const r = rows[i].r;
      const x = r * Math.cos(th);
      const y = r * Math.sin(th);
      const z = rows[i].z;
      const p = place(x, y, z, r, psi);
      const k = (i * NC + j) * 3;
      pos[k] = p[0] * K;
      pos[k + 1] = p[1] * K;
      pos[k + 2] = p[2] * K;
      const t = uvFn(x, y, z, psi, rows[i]);
      uv[(i * NC + j) * 2] = t[0] / 1024;
      uv[(i * NC + j) * 2 + 1] = 1 - t[1] / 1024;
    }
  }
  const idx = [];
  for (let i = 0; i < nr - 1; i++) {
    for (let j = 0; j < NC - 1; j++) {
      const a = i * NC + j;
      const b = a + 1;
      const c = a + NC;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// smooth normals; vertices that share a position (seams, ring joins) share a normal
function weldNormals(geos) {
  const sums = new Map();
  const key = (x, y, z) => Math.round(x * 2e4) + "," + Math.round(y * 2e4) + "," + Math.round(z * 2e4);
  for (const g of geos) {
    g.computeVertexNormals();
    const p = g.attributes.position;
    const n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const k = key(p.getX(i), p.getY(i), p.getZ(i));
      let s = sums.get(k);
      if (!s) sums.set(k, (s = [0, 0, 0]));
      s[0] += n.getX(i);
      s[1] += n.getY(i);
      s[2] += n.getZ(i);
    }
  }
  for (const g of geos) {
    const p = g.attributes.position;
    const n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const s = sums.get(key(p.getX(i), p.getY(i), p.getZ(i)));
      const l = Math.hypot(s[0], s[1], s[2]) || 1;
      n.setXYZ(i, s[0] / l, s[1] / l, s[2] / l);
    }
  }
}

// tire placement: axle at CY, flat spot at the bottom, sidewalls bulging there
function squash(x, y, z, r, psi) {
  const d = Math.abs(psi);
  const g = d < 40 ? Math.pow(Math.cos(((Math.PI / 2) * d) / 40), 2) : 0;
  const w = Math.min(1, Math.max(0, (r - 210) / (TR - 210)));
  let yy = y + CY + w * SQ * g;
  yy = Math.max(yy, 0);
  const bulge = 18 * g * Math.sin(Math.PI * w);
  const zz = z + Math.sign(z) * bulge;
  const xx = x * (1 + 0.03 * g * w);
  return [xx, yy, zz];
}
const plain = (x, y, z) => [x, y + CY, z];

// texture mapping
const faceFront = (x, y) => [256 + x * S, 256 - y * S];
const faceBack = (x, y) => [768 - x * S, 256 - y * S];
const treadMap = (x, y, z, psi) => [((psi + 180) / 360) * 1024, 576 - z * 1.05];

function buildTire() {
  const front = [
    { r: 206, z: 76.5 },
    { r: 238, z: 97.5 },
    { r: 280, z: 98 },
    { r: 304, z: 92 },
    { r: 314, z: 64 },
  ];
  const back = front.map((p) => ({ r: p.r, z: -p.z })).reverse();
  const tread = [
    { r: 314, z: 64 },
    { r: 316.5, z: 32 },
    { r: 317, z: 0 },
    { r: 316.5, z: -32 },
    { r: 314, z: -64 },
  ];
  const gf = lathe(front, faceFront, squash);
  const gt = lathe(tread, treadMap, squash);
  const gb = lathe(back, faceBack, squash);
  return [gf, gt, gb];
}

function buildRim() {
  // barrel: front lip, bead seat, well, back; the disc is welded in at the front of the well
  const barrel = [
    { r: 209, z: 80 },
    { r: 192, z: 84 },
    { r: 180, z: 42 },
    { r: 180, z: -45 },
    { r: 192, z: -84 },
    { r: 209, z: -80 },
  ];
  const disc = [
    { r: 30, z: 52 },
    { r: 72, z: 52 },
    { r: 86, z: 38 },
    { r: 180, z: 42 },
  ];
  const gb = lathe(barrel, faceFront, plain);
  const gd = lathe(disc, faceFront, plain);
  return [gb, gd];
}

// ---------------------------------------------------------------- texture

function makeCanvas() {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = c.height = 1024;
    return c;
  }
  return new OffscreenCanvas(1024, 1024);
}

function arcText(c, h, text, cx, cy, Rpx, a0, size, raise) {
  c.font = `bold ${size}px Arial, Helvetica, sans-serif`;
  const adv = [...text].map((ch) => c.measureText(ch).width * 1.18);
  const W = adv.reduce((s, v) => s + v, 0);
  let off = 0;
  for (let i = 0; i < text.length; i++) {
    const a = a0 - (off + adv[i] / 2 - W / 2) / Rpx;
    off += adv[i];
    if (text[i] === " ") continue;
    for (const ctx of [c, h]) {
      ctx.save();
      ctx.translate(cx + Rpx * Math.cos(a), cy - Rpx * Math.sin(a));
      ctx.rotate(Math.PI / 2 - a);
      ctx.font = `bold ${size}px Arial, Helvetica, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      if (ctx === c) {
        ctx.fillStyle = "rgba(58,55,50,0.95)";
        ctx.fillText(text[i], 0, 0);
        ctx.strokeStyle = "rgba(140,128,108,0.30)";
        ctx.lineWidth = 1;
        ctx.strokeText(text[i], 0, 0);
      } else {
        ctx.fillStyle = `rgb(${raise},${raise},${raise})`;
        ctx.fillText(text[i], 0, 0);
      }
      ctx.restore();
    }
  }
  // chip the letters
  const span = W / Rpx;
  for (let k = 0; k < 26; k++) {
    const a = a0 + (R() - 0.5) * span;
    const rad = Rpx + rr(-1, size * 0.8);
    const x = cx + rad * Math.cos(a);
    const y = cy - rad * Math.sin(a);
    const s = rr(1.5, 4);
    c.fillStyle = "rgba(30,29,27,0.75)";
    c.beginPath();
    c.arc(x, y, s, 0, TAU);
    c.fill();
    h.fillStyle = "rgba(128,128,128,0.8)";
    h.beginPath();
    h.arc(x, y, s, 0, TAU);
    h.fill();
  }
}

function paintSidewall(c, h, cx, cy, back) {
  const px = (mm) => mm * S;
  const P = (rmm, a) => [cx + Math.cos(a) * px(rmm), cy - Math.sin(a) * px(rmm)];
  for (const ctx of [c, h]) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, px(322), 0, TAU);
    ctx.arc(cx, cy, px(200), 0, TAU, true);
    ctx.clip("evenodd");
  }
  c.fillStyle = "rgb(30,29,27)";
  c.fillRect(cx - 260, cy - 260, 520, 520);
  h.fillStyle = "rgb(128,128,128)";
  h.fillRect(cx - 260, cy - 260, 520, 520);

  // chalky bloom where the sun hit: the top, broad and faint
  for (let k = 0; k < 90; k++) {
    const a = Math.PI / 2 + (R() + R() - 1) * 2.4;
    const [x, y] = P(rr(205, 318), a);
    const rad = rr(10, 42);
    const gr = c.createRadialGradient(x, y, 0, x, y, rad);
    const al = rr(0.05, 0.13);
    gr.addColorStop(0, `rgba(138,126,108,${al})`);
    gr.addColorStop(1, "rgba(138,126,108,0)");
    c.fillStyle = gr;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // darker, damp patches low down, and mud near the bottom
  for (let k = 0; k < 70; k++) {
    const a = -Math.PI / 2 + gauss() * 2.2;
    const [x, y] = P(rr(205, 318), a);
    const rad = rr(8, 34);
    const gr = c.createRadialGradient(x, y, 0, x, y, rad);
    const al = rr(0.08, 0.26);
    gr.addColorStop(0, `rgba(84,68,50,${al})`);
    gr.addColorStop(1, "rgba(84,68,50,0)");
    c.fillStyle = gr;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // dust packed against the rim flange
  for (let k = 0; k < 500; k++) {
    const a = R() * TAU;
    const [x, y] = P(rr(208, 226) + Math.abs(gauss()) * 4, a);
    c.fillStyle = `rgba(${rr(96, 128) | 0},${rr(84, 112) | 0},${rr(66, 90) | 0},${rr(0.1, 0.3)})`;
    c.fillRect(x, y, rr(1, 3), rr(1, 3));
  }
  // moulded rings
  const ring = (rmm, wmm, hv, col) => {
    h.strokeStyle = `rgb(${hv},${hv},${hv})`;
    h.lineWidth = px(wmm);
    h.beginPath();
    h.arc(cx, cy, px(rmm), 0, TAU);
    h.stroke();
    if (col) {
      c.strokeStyle = col;
      c.lineWidth = Math.max(1, px(wmm) * 0.5);
      c.beginPath();
      c.arc(cx, cy, px(rmm - wmm * 0.2), 0, TAU);
      c.stroke();
    }
  };
  ring(216, 3.5, 190, "rgba(112,100,84,0.16)");
  ring(222, 1.6, 170, "rgba(112,100,84,0.12)");
  ring(296, 1.6, 168, "rgba(112,100,84,0.12)");
  ring(301, 1.6, 168, "rgba(112,100,84,0.12)");

  // lettering, raised
  if (!back) {
    arcText(c, h, "VELDRA", cx, cy, px(250), (96 * Math.PI) / 180, 24, 214);
    arcText(c, h, "TOURING  RADIAL", cx, cy, px(231), (100 * Math.PI) / 180, 12, 205);
    arcText(c, h, "195/65R15  91H", cx, cy, px(262), (-8 * Math.PI) / 180, 17, 205);
    arcText(c, h, "TUBELESS", cx, cy, px(268), (190 * Math.PI) / 180, 14, 205);
  } else {
    arcText(c, h, "VELDRA", cx, cy, px(250), (84 * Math.PI) / 180, 24, 214);
    arcText(c, h, "MAX PRESS 44 PSI", cx, cy, px(262), (200 * Math.PI) / 180, 13, 205);
    arcText(c, h, "DOT 8F2K 4519", cx, cy, px(240), (-20 * Math.PI) / 180, 12, 205);
  }

  // crazing: fine cracks running round the sidewall, more where it flexes at the bottom
  const crack = (rmm, a0, len) => {
    let a = a0;
    let rad = rmm;
    const pts = [];
    for (let s = 0; s < len; s += 0.018) {
      rad += gauss() * 0.5;
      a += 0.018 * (R() < 0.5 ? 1 : 1);
      pts.push(P(rad, a));
    }
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = "rgba(6,6,6,0.85)";
    c.lineWidth = 1;
    c.stroke();
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x + 0.8, y + 0.8) : c.moveTo(x + 0.8, y + 0.8)));
    c.strokeStyle = "rgba(125,112,94,0.16)";
    c.stroke();
    h.beginPath();
    pts.forEach(([x, y], i) => (i ? h.lineTo(x, y) : h.moveTo(x, y)));
    h.strokeStyle = "rgba(35,35,35,0.9)";
    h.lineWidth = 1.3;
    h.stroke();
  };
  for (let k = 0; k < 90; k++) crack(rr(214, 308), R() * TAU, rr(0.03, 0.22));
  for (let k = 0; k < 60; k++) crack(rr(236, 296), -Math.PI / 2 + gauss() * 1.2, rr(0.05, 0.3));
  // short cracks across the rings, between them
  for (let k = 0; k < 120; k++) {
    const a = R() < 0.5 ? R() * TAU : -Math.PI / 2 + gauss() * 1.4;
    const r0 = rr(214, 305);
    const [x0, y0] = P(r0, a);
    const [x1, y1] = P(r0 + rr(2, 7), a + rr(-0.02, 0.02));
    c.strokeStyle = "rgba(6,6,6,0.7)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
    h.strokeStyle = "rgba(40,40,40,0.8)";
    h.beginPath();
    h.moveTo(x0, y0);
    h.lineTo(x1, y1);
    h.stroke();
  }
  // fine grain
  for (let k = 0; k < 14000; k++) {
    const a = R() * TAU;
    const [x, y] = P(rr(208, 318), a);
    const light = R() < 0.5;
    c.fillStyle = light
      ? `rgba(${rr(80, 120) | 0},${rr(74, 108) | 0},${rr(62, 92) | 0},${rr(0.1, 0.35)})`
      : `rgba(0,0,0,${rr(0.15, 0.4)})`;
    const s = rr(1, 2.6);
    c.fillRect(x, y, s, s);
    if (R() < 0.3) {
      const v = (R() * 30 + 113) | 0;
      h.fillStyle = `rgba(${v},${v},${v},0.5)`;
      h.fillRect(x, y, s, s);
    }
  }
  // scuffs on the lower sidewall and shoulder: pale strokes, mostly low down
  for (let k = 0; k < 110; k++) {
    const a = -Math.PI / 2 + gauss() * 1.9;
    const [x, y] = P(rr(215, 312), a);
    const l = rr(4, 16);
    const t = R() * TAU;
    c.strokeStyle = `rgba(${rr(100, 140) | 0},${rr(92, 126) | 0},${rr(80, 106) | 0},${rr(0.12, 0.3)})`;
    c.lineWidth = rr(0.8, 1.6);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l);
    c.stroke();
  }
  for (const ctx of [c, h]) ctx.restore();
}

function paintTread(c, h) {
  const y0 = 512;
  const hgt = 128;
  c.fillStyle = "rgb(34,32,29)";
  c.fillRect(0, y0, 1024, hgt);
  h.fillStyle = "rgb(150,150,150)";
  h.fillRect(0, y0, 1024, hgt);
  // sun-faded top (u near 0 and 1), damp and muddy near the bottom (u = 0.5)
  const gr = c.createLinearGradient(0, 0, 1024, 0);
  gr.addColorStop(0, "rgba(138,126,108,0.14)");
  gr.addColorStop(0.2, "rgba(138,126,108,0.04)");
  gr.addColorStop(0.5, "rgba(84,68,50,0.20)");
  gr.addColorStop(0.8, "rgba(138,126,108,0.04)");
  gr.addColorStop(1, "rgba(138,126,108,0.14)");
  c.fillStyle = gr;
  c.fillRect(0, y0, 1024, hgt);
  for (let k = 0; k < 50; k++) {
    const x = R() * 1024;
    const y = y0 + R() * hgt;
    const rad = rr(8, 30);
    const g2 = c.createRadialGradient(x, y, 0, x, y, rad);
    g2.addColorStop(0, `rgba(120,108,92,${rr(0.04, 0.1)})`);
    g2.addColorStop(1, "rgba(120,108,92,0)");
    c.fillStyle = g2;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // grooves along the tread (two), edge fall-off for the rounded shoulders
  const grooves = [544, 608];
  for (const gy of grooves) {
    h.fillStyle = "rgb(36,36,36)";
    h.fillRect(0, gy - 5, 1024, 10);
    h.fillStyle = "rgb(90,90,90)";
    h.fillRect(0, gy - 7, 1024, 2);
    h.fillRect(0, gy + 5, 1024, 2);
    c.fillStyle = "rgba(100,86,68,0.5)";
    c.fillRect(0, gy - 3, 1024, 6);
    c.fillStyle = "rgba(4,4,4,0.55)";
    c.fillRect(0, gy - 1, 1024, 2);
  }
  for (const [ya, yb] of [[y0, y0 + 6], [y0 + hgt - 6, y0 + hgt]]) {
    h.fillStyle = "rgb(80,80,80)";
    h.fillRect(0, ya, 1024, yb - ya);
  }
  // lateral grooves in the shoulder ribs, slanted; sipes in the centre rib
  let x = 0;
  while (x < 1024) {
    const pitch = rr(20, 30);
    for (const [ya, yb, dir] of [[y0 + 4, 538, 1], [614, y0 + hgt - 4, -1]]) {
      h.strokeStyle = "rgb(48,48,48)";
      h.lineWidth = 5;
      h.beginPath();
      h.moveTo(x, ya);
      h.lineTo(x + 7 * dir, yb);
      h.stroke();
      c.strokeStyle = "rgba(96,84,68,0.5)";
      c.lineWidth = 3;
      c.stroke2 = null;
      c.beginPath();
      c.moveTo(x, ya);
      c.lineTo(x + 7 * dir, yb);
      c.stroke();
      c.strokeStyle = "rgba(4,4,4,0.5)";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x, ya);
      c.lineTo(x + 7 * dir, yb);
      c.stroke();
    }
    x += pitch;
  }
  x = 6;
  while (x < 1024) {
    h.strokeStyle = "rgb(76,76,76)";
    h.lineWidth = 2.4;
    h.beginPath();
    h.moveTo(x, 550);
    h.lineTo(x + 8, 602);
    h.stroke();
    c.strokeStyle = "rgba(6,6,6,0.6)";
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(x, 550);
    c.lineTo(x + 8, 602);
    c.stroke();
    x += rr(13, 17);
  }
  // cracks in the bottoms of the grooves
  for (const gy of grooves) {
    for (let k = 0; k < 60; k++) {
      const xx = R() * 1024;
      const l = rr(6, 30);
      c.strokeStyle = "rgba(2,2,2,0.8)";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(xx, gy + rr(-2, 2));
      c.lineTo(xx + l, gy + rr(-2, 2));
      c.stroke();
    }
  }
  // worn smooth down the middle rib, and the pressed-flat patch at the bottom
  c.fillStyle = "rgba(70,66,60,0.16)";
  c.fillRect(0, 556, 1024, 40);
  for (let k = 0; k < 140; k++) {
    const u = 512 + gauss() * 90;
    const y = rr(y0 + 4, y0 + hgt - 4);
    const rad = rr(1.5, 5);
    c.fillStyle = `rgba(${rr(70, 120) | 0},${rr(56, 96) | 0},${rr(40, 70) | 0},${rr(0.25, 0.55)})`;
    c.beginPath();
    c.arc(u, y, rad, 0, TAU);
    c.fill();
  }
  // a few pebbles caught in the grooves
  for (let k = 0; k < 16; k++) {
    const gy = grooves[(R() * 2) | 0];
    const u = R() * 1024;
    c.fillStyle = `rgba(${rr(110, 150) | 0},${rr(104, 140) | 0},${rr(96, 128) | 0},0.8)`;
    c.beginPath();
    c.arc(u, gy, rr(1.5, 2.8), 0, TAU);
    c.fill();
  }
  // grain
  for (let k = 0; k < 9000; k++) {
    const xx = R() * 1024;
    const y = y0 + R() * hgt;
    const light = R() < 0.5;
    c.fillStyle = light ? `rgba(${rr(84, 120) | 0},${rr(76, 108) | 0},${rr(62, 92) | 0},${rr(0.1, 0.35)})` : `rgba(0,0,0,${rr(0.15, 0.4)})`;
    const s = rr(1, 2.4);
    c.fillRect(xx, y, s, s);
    const v = (R() * 26 + 130) | 0;
    h.fillStyle = `rgba(${v},${v},${v},0.4)`;
    h.fillRect(xx, y, s, s);
  }
}

function paintRim(c, h) {
  const cx = 256;
  const cy = 256;
  const P = (rmm, deg) => [cx + Math.cos((deg * Math.PI) / 180) * rmm * S, cy - Math.sin((deg * Math.PI) / 180) * rmm * S];
  for (const ctx of [c, h]) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 209 * S, 0, TAU);
    ctx.clip();
  }
  c.fillStyle = "rgb(24,22,20)";
  c.fillRect(0, 0, 512, 512);
  h.fillStyle = "rgb(128,128,128)";
  h.fillRect(0, 0, 512, 512);

  const dab = (x, y, rad, col, hv, ha = 0.5) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc(x, y, rad, 0, TAU);
    c.fill();
    if (hv !== undefined) {
      h.fillStyle = `rgba(${hv},${hv},${hv},${ha})`;
      h.beginPath();
      h.arc(x, y, rad, 0, TAU);
      h.fill();
    }
  };
  const rust = (x, y, rad, k = 1) => {
    const t = R();
    if (t < 0.07) dab(x, y, rad * 0.7, `rgba(150,80,28,${0.2 * k})`, 96);
    else if (t < 0.55) dab(x, y, rad, `rgba(54,28,15,${0.3 * k})`, 84);
    else dab(x, y, rad, `rgba(88,46,22,${0.24 * k})`, 100);
  };

  // faded paint: sun-greyed at the top, damp and dirty at the bottom
  for (let k = 0; k < 60; k++) {
    const a = Math.PI / 2 + (R() + R() - 1) * 2.4;
    const [x, y] = P(rr(40, 200), (a * 180) / Math.PI);
    const rad = rr(12, 44);
    const gr = c.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(78,72,64,${rr(0.06, 0.16)})`);
    gr.addColorStop(1, "rgba(78,72,64,0)");
    c.fillStyle = gr;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let k = 0; k < 60; k++) {
    const a = -90 + gauss() * 120;
    const [x, y] = P(rr(40, 205), a);
    const rad = rr(10, 38);
    const gr = c.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(66,48,32,${rr(0.1, 0.28)})`);
    gr.addColorStop(1, "rgba(66,48,32,0)");
    c.fillStyle = gr;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // the pressed steps: hub flat, hub step, rim of the dish, drawn in the height
  for (const [rm, w, hv] of [[72, 3, 170], [86, 3, 80], [180, 4, 70], [192, 3, 160]]) {
    h.strokeStyle = `rgb(${hv},${hv},${hv})`;
    h.lineWidth = w * S;
    h.beginPath();
    h.arc(cx, cy, rm * S, 0, TAU);
    h.stroke();
  }

  // grain
  for (let k = 0; k < 16000; k++) {
    const a = R() * 360;
    const [x, y] = P(Math.sqrt(R()) * 209, a);
    const light = R() < 0.5;
    c.fillStyle = light ? `rgba(${rr(70, 110) | 0},${rr(64, 98) | 0},${rr(56, 86) | 0},${rr(0.1, 0.32)})` : `rgba(0,0,0,${rr(0.15, 0.4)})`;
    const s = rr(1, 2.4);
    c.fillRect(x, y, s, s);
    const v = (R() * 30 + 113) | 0;
    h.fillStyle = `rgba(${v},${v},${v},0.5)`;
    h.fillRect(x, y, s, s);
  }

  // hub: bare, dull steel round the bore, dark rust in the bore
  for (let k = 0; k < 500; k++) {
    const [x, y] = P(rr(30, 40), R() * 360);
    rust(x, y, rr(1.2, 3.4), 1.2);
  }
  // the broken ring of worn edges: every ridge worn to bare steel and rust
  const wornRing = (rm, spread, count, rad) => {
    for (let k = 0; k < count; k++) {
      const [x, y] = P(rm + gauss() * spread, R() * 360);
      if (R() < 0.35) dab(x, y, rad * rr(0.6, 1.2), `rgba(${rr(112, 140) | 0},${rr(104, 130) | 0},${rr(96, 120) | 0},0.34)`, 150, 0.3);
      else rust(x, y, rad * rr(0.7, 1.5));
    }
  };
  wornRing(72, 3, 200, 2.4);
  wornRing(86, 3, 180, 2.4);
  wornRing(207, 3.5, 520, 2.8);
  wornRing(199, 6, 480, 2.8);
  wornRing(188, 7, 520, 3);
  wornRing(181, 3, 300, 3);

  // lug holes: five, seated on a ring, rust all round
  const lugs = [];
  const vents = [];
  for (let k = 0; k < 5; k++) {
    lugs.push(P(57, 90 + 72 * k));
    vents.push(P(133, 126 + 72 * k));
  }
  for (const [lx, ly] of lugs) {
    for (let k = 0; k < 170; k++) {
      const a = R() * TAU;
      const d = 9 + Math.abs(gauss()) * 8;
      rust(lx + Math.cos(a) * d, ly + Math.sin(a) * d, rr(1.2, 3.2), 1.1);
    }
  }
  for (const [vx, vy] of vents) {
    for (let k = 0; k < 220; k++) {
      const a = R() * TAU;
      const d = 22 + Math.abs(gauss()) * 9;
      if (R() < 0.3) dab(vx + Math.cos(a) * d, vy + Math.sin(a) * d, rr(1, 2.6), "rgba(120,112,100,0.3)", 150, 0.3);
      else rust(vx + Math.cos(a) * d, vy + Math.sin(a) * d, rr(1.2, 3.4));
    }
  }

  // rust runs: from every ridge and hole, thin, wider at the top, fading out
  const run = (x, y, len, w) => {
    for (let t = 0; t < len; t += 1.1) {
      const f = 1 - t / len;
      const xx = x + Math.sin(t * 0.3 + x) * 0.8 + gauss() * 0.4;
      const col = R() < 0.1 ? `rgba(160,84,28,${0.2 * f})` : `rgba(70,34,16,${0.34 * f})`;
      dab(xx, y + t, w * (0.5 + f * 0.5), col, 100, 0.3 * f);
    }
  };
  for (let k = 0; k < 90; k++) {
    const a = 90 + gauss() * 150;
    const [x, y] = P(rr(186, 208), a);
    run(x, y, rr(10, 60), rr(0.8, 2));
  }
  for (const [lx, ly] of lugs) for (let k = 0; k < 4; k++) run(lx + rr(-9, 9), ly + 9, rr(8, 30), rr(0.8, 1.6));
  for (const [vx, vy] of vents) for (let k = 0; k < 6; k++) run(vx + rr(-20, 20), vy + 20, rr(10, 40), rr(0.8, 1.8));
  for (let k = 0; k < 30; k++) {
    const [x, y] = P(rr(72, 87), R() * 360);
    run(x, y, rr(6, 24), rr(0.8, 1.6));
  }

  // chips: irregular, rust inside, a pale lifted edge
  const chip = (x, y, size) => {
    const n = 6 + ((R() * 3) | 0);
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rr(-0.3, 0.3);
      const d = size * rr(0.45, 1.1);
      pts.push([x + Math.cos(a) * d * rr(1, 1.7), y + Math.sin(a) * d * rr(0.7, 1)]);
    }
    const path = () => {
      c.beginPath();
      pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py)));
      c.closePath();
    };
    path();
    c.fillStyle = R() < 0.3 ? "rgba(112,106,98,0.7)" : "rgba(84,46,24,0.72)";
    c.fill();
    c.strokeStyle = "rgba(116,110,100,0.5)";
    c.lineWidth = 0.8;
    c.stroke();
    h.beginPath();
    pts.forEach(([px, py], i) => (i ? h.lineTo(px, py) : h.moveTo(px, py)));
    h.closePath();
    h.fillStyle = "rgba(96,96,96,0.8)";
    h.fill();
    for (let k = 0; k < 4; k++) dab(x + gauss() * size, y + gauss() * size * 0.7, size * 0.3, "rgba(150,80,30,0.45)", 90);
  };
  for (let k = 0; k < 130; k++) {
    const where = R();
    let p;
    if (where < 0.45) p = P(rr(186, 209), R() * 360);
    else if (where < 0.65) p = P(rr(66, 92), R() * 360);
    else if (where < 0.85) p = lugs[(R() * 5) | 0].map((v) => v + rr(-18, 18));
    else p = P(rr(92, 180), R() * 360);
    chip(p[0], p[1], rr(1.8, 6));
  }

  // scratches: pale on paint, dark in rust
  for (let k = 0; k < 160; k++) {
    const a = R() < 0.5 ? R() * 360 : -90 + gauss() * 100;
    const [x, y] = P(rr(34, 205), a);
    const l = rr(4, 20);
    const t = R() * TAU;
    c.strokeStyle = R() < 0.65 ? `rgba(${rr(104, 140) | 0},${rr(98, 130) | 0},${rr(88, 116) | 0},${rr(0.2, 0.45)})` : `rgba(8,6,5,${rr(0.4, 0.7)})`;
    c.lineWidth = rr(0.6, 1.3);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l * 0.6);
    c.stroke();
  }

  // the well and bead seat as seen edge-on: dark, rusty, grimy
  c.strokeStyle = "rgba(48,28,16,0.8)";
  c.lineWidth = 4;
  c.beginPath();
  c.arc(cx, cy, 181 * S, 0, TAU);
  c.stroke();

  // cut the holes: the lug holes and the vents go through
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = "#000";
  for (const [lx, ly] of lugs) {
    c.beginPath();
    c.arc(lx, ly, 11 * S, 0, TAU);
    c.fill();
  }
  for (const [vx, vy] of vents) {
    c.beginPath();
    c.arc(vx, vy, 27 * S, 0, TAU);
    c.fill();
  }
  c.globalCompositeOperation = "source-over";
  for (const ctx of [c, h]) ctx.restore();
}

function buildTextures() {
  R = mulberry32(90210);
  const col = makeCanvas();
  const hgt = makeCanvas();
  const c = col.getContext("2d");
  const h = hgt.getContext("2d");
  c.fillStyle = "rgb(30,29,27)";
  c.fillRect(0, 0, 1024, 1024);
  h.fillStyle = "rgb(128,128,128)";
  h.fillRect(0, 0, 1024, 1024);
  paintSidewall(c, h, 256, 256, false);
  paintSidewall(c, h, 768, 256, true);
  paintTread(c, h);
  paintRim(c, h);

  // height canvas -> normal map
  const W = 1024;
  const src = h.getImageData(0, 0, W, W).data;
  const g = new Float32Array(W * W);
  for (let i = 0; i < W * W; i++) g[i] = src[i * 4];
  const nc = makeCanvas();
  const nctx = nc.getContext("2d");
  const out = nctx.createImageData(W, W);
  const o = out.data;
  const str = 1 / 36;
  for (let y = 0; y < W; y++) {
    const ym = Math.max(y - 1, 0);
    const yp = Math.min(y + 1, W - 1);
    for (let x = 0; x < W; x++) {
      const xm = Math.max(x - 1, 0);
      const xp = Math.min(x + 1, W - 1);
      const nx = (g[y * W + xm] - g[y * W + xp]) * str;
      const ny = (g[yp * W + x] - g[ym * W + x]) * str;
      const l = Math.hypot(nx, ny, 1);
      const k = (y * W + x) * 4;
      o[k] = ((nx / l) * 0.5 + 0.5) * 255;
      o[k + 1] = ((ny / l) * 0.5 + 0.5) * 255;
      o[k + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      o[k + 3] = 255;
    }
  }
  nctx.putImageData(out, 0, 0);

  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const normalMap = new THREE.CanvasTexture(nc);
  normalMap.colorSpace = THREE.NoColorSpace;
  normalMap.anisotropy = 4;
  return { map, normalMap };
}

// ---------------------------------------------------------------- model

export default function make() {
  const { map, normalMap } = buildTextures();

  const tireGeos = buildTire();
  const rimGeos = buildRim();
  weldNormals(tireGeos);
  weldNormals(rimGeos.slice(0, 1));
  weldNormals(rimGeos.slice(1));

  const tireMat = new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughness: 0.94,
    metalness: 0,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    map,
    normalMap,
    normalScale: new THREE.Vector2(1, 1),
    roughness: 0.78,
    metalness: 0.15,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
  });

  const tire = new THREE.Mesh(mergeGeometries(tireGeos), tireMat);
  tire.name = "tire";
  const rim = new THREE.Mesh(mergeGeometries(rimGeos), rimMat);
  rim.name = "rim";

  const group = new THREE.Group();
  group.name = "wheel with tire";
  group.add(tire, rim);
  return group;
}
