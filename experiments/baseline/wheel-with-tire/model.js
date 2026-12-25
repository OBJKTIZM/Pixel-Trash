import * as THREE from "three";

// Wheel with tire, baseline: a 195/65R15 tire on a 15 x 6 steel rim, standing flat on its
// tread, axle along Z, outer face toward +Z. The tire's skin runs on over the rim's flange,
// whose step is painted; the rim is the well inside it and one flat disc with its holes cut
// out in the texture. Units: metres (built in mm). Painting code from the detailed model.

const K = 0.001;
const CY = 277; // axle height above ground, mm (317 tire radius minus 40 squash)
const TR = 317; // tire outer radius, mm
const SQ = 40; // squash, mm
const S = 0.8; // texture scale for the face views, px per mm
const N = 20; // sides

// tire columns, degrees from the bottom: one at the end of the flat patch, the rest even
const TIRE = [0, 27];
for (let i = 1; i <= 9; i++) TIRE.push(27 + 17 * i);
for (let i = 8; i >= 1; i--) TIRE.push(360 - 27 - 17 * i);
TIRE.push(333);
// the shoulder makes the flat patch's outline, so there it eases up in two steps
const FOOT = [0, 21, 32, ...TIRE.slice(2, -1), 328, 339];
// the opening is round, so its columns are even
const OPEN = Array.from({ length: N }, (_, i) => (i * 360) / N);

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

const rad = (d) => (d * Math.PI) / 180;
const faceFront = (x, y) => [256 + x * S, 256 - y * S];
const faceBack = (x, y) => [768 - x * S, 256 - y * S];

class Mesher {
  constructor() {
    this.p = [];
    this.n = [];
    this.t = [];
    this.i = [];
  }
  vert(p, n, t) {
    const l = Math.hypot(...n);
    this.p.push(p[0] * K, p[1] * K, p[2] * K);
    this.n.push(n[0] / l, n[1] / l, n[2] / l);
    this.t.push(t[0] / 1024, 1 - t[1] / 1024);
    return this.p.length / 3 - 1;
  }
  // wound to agree with the corners' normals
  tri(a, b, c) {
    const v = (arr, i) => new THREE.Vector3().fromArray(arr, i * 3);
    const A = v(this.p, a);
    const f = v(this.p, b).sub(A).cross(v(this.p, c).sub(A));
    const m = v(this.n, a).add(v(this.n, b)).add(v(this.n, c));
    if (f.dot(m) < 0) this.i.push(a, c, b);
    else this.i.push(a, b, c);
  }
  // a band between two closed rings, each a list of [corner, degrees]; the counts may differ
  band(r0, r1) {
    let i = 0;
    let j = 0;
    while (i < r0.length - 1 || j < r1.length - 1) {
      const a = i < r0.length - 1 ? r0[i][1] + r0[i + 1][1] : Infinity;
      const b = j < r1.length - 1 ? r1[j][1] + r1[j + 1][1] : Infinity;
      if (a <= b) this.tri(r0[i][0], r1[j][0], r0[++i][0]);
      else this.tri(r0[i][0], r1[j][0], r1[++j][0]);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.t, 2));
    g.setIndex(this.i);
    return g;
  }
}

const LIP = { r: 192.5, z: 84 }; // the rim's front and back edge
const SEAT = { r: 180, z: 43 }; // where the disc is welded in

// a corner of the tire: ring radius, z and lean of the normal, all easing into the squash
function tireCorner(ring, deg, side) {
  const a = deg > 180 ? deg - 360 : deg;
  const d = Math.abs(a);
  const g = d < 40 ? Math.cos((Math.PI / 2) * (d / 40)) ** 2 : 0;
  const r = ring.r + ring.dr * g;
  const w = Math.min(1, Math.max(0, (r - 210) / (TR - 210)));
  const s = Math.sin(rad(a));
  const c = -Math.cos(rad(a));
  const p = [
    r * s * (1 + 0.03 * g * w),
    ring.flat && d < 25 ? 0 : CY + r * c + w * SQ * g,
    side * (ring.z + ring.dz * g),
  ];
  const na = rad(ring.flat && d < 40 ? a * (d < 25 ? 0.45 : 0.8) : a);
  const n = [ring.nr * Math.sin(na), -ring.nr * Math.cos(na), side * ring.nz];
  return { p, n, x: r * s, y: r * c };
}

const SHOULDER = { r: 315.5, dr: 0, z: 65, dz: 4, nr: 0.985, nz: 0.17, flat: true };
const WALL = { r: 303, dr: -7, z: 95, dz: 15, nr: 0.7, nz: 0.72 };
const BEAD = { r: 242, dr: 0, z: 99, dz: 15, nr: -0.29, nz: 0.957 };

function buildTire() {
  const m = new Mesher();
  const ring = (def, side) => {
    const v = (def.flat ? FOOT : TIRE).map((deg) => {
      const k = tireCorner(def, deg, side);
      return [m.vert(k.p, k.n, (side > 0 ? faceFront : faceBack)(k.x, k.y)), deg];
    });
    return [...v, [v[0][0], 360]];
  };
  for (const side of [1, -1]) {
    const rows = [ring(SHOULDER, side), ring(WALL, side), ring(BEAD, side)];
    const lip = OPEN.map((deg) => {
      const x = LIP.r * Math.sin(rad(deg));
      const y = -LIP.r * Math.cos(rad(deg));
      return [m.vert([x, CY + y, side * LIP.z], [(-0.5 * x) / LIP.r, (-0.5 * y) / LIP.r, side * 0.86], (side > 0 ? faceFront : faceBack)(x, y)), deg];
    });
    rows.push([...lip, [lip[0][0], 360]]);
    for (let i = 0; i < 3; i++) m.band(rows[i], rows[i + 1]);
  }
  // tread: one band, its picture laid out by angle, the seam at the top
  const order = [...FOOT.filter((d) => d >= 180).map((d) => d - 360), ...FOOT.filter((d) => d <= 180)];
  const edge = (side) => order.map((deg) => {
    const k = tireCorner(SHOULDER, deg, side);
    return [m.vert(k.p, k.n, [((deg + 180) / 360) * 1024, 576 - side * 67]), deg];
  });
  m.band(edge(1), edge(-1));
  return m.geometry();
}

// the well's own strip of texture: round it across, front lip to back lip down
const Y0 = 664;
const Y1 = 702; // the disc
const Y2 = 814;

function buildRim() {
  const m = new Mesher();
  const ring = (r, z, nr, nz, v) => Array.from({ length: N + 1 }, (_, j) => {
    const a = rad((j * 360) / N);
    const [s, c] = [Math.sin(a), -Math.cos(a)];
    return [m.vert([r * s, CY + r * c, z], [nr * s, nr * c, nz], [(j / N) * 1024, v]), j];
  });
  const front = ring(LIP.r, LIP.z, -0.75, 0.66, Y0);
  const seat = ring(SEAT.r, SEAT.z, -0.99, 0.14, Y1);
  const back = ring(LIP.r, -LIP.z, -0.88, -0.47, Y2);
  m.band(front, seat);
  m.band(seat, back);
  // the disc: one flat face
  const d = OPEN.map((deg) => {
    const x = SEAT.r * Math.sin(rad(deg));
    const y = -SEAT.r * Math.cos(rad(deg));
    return m.vert([x, CY + y, SEAT.z], [0, 0, 1], faceFront(x, y));
  });
  for (let a = 0, b = N - 1; b - a > 1; ) {
    m.tri(d[a], d[a + 1], d[b]);
    a++;
    if (b - a > 1) m.tri(d[a], d[b - 1], d[b]);
    b--;
  }
  return m.geometry();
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

  // cut the holes: the bore, the lug holes and the vents go through
  c.globalCompositeOperation = "destination-out";
  c.fillStyle = "#000";
  for (const [x, y, r] of [[cx, cy, 30], ...lugs.map((p) => [...p, 11]), ...vents.map((p) => [...p, 27])]) {
    c.beginPath();
    c.arc(x, y, r * S, 0, TAU);
    c.fill();
  }
  c.globalCompositeOperation = "source-over";
  for (const ctx of [c, h]) ctx.restore();
}

// the rim's flange, printed on the tire's skin: a copy for the back, and the dark gap round both
function paintFlange(c, h) {
  for (const ctx of [c, h]) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(768, 256, 209 * S, 0, TAU);
    ctx.arc(768, 256, 184 * S, 0, TAU, true);
    ctx.clip("evenodd");
    ctx.translate(1024, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(ctx.canvas, 0, 0, 512, 512, 0, 0, 512, 512);
    ctx.restore();
  }
  for (const cx of [256, 768]) {
    for (const [w, a] of [[5, 0.15], [2.4, 0.3]]) {
      c.strokeStyle = `rgba(6,5,4,${a})`;
      c.lineWidth = w * S;
      c.beginPath();
      c.arc(cx, 256, 210 * S, 0, TAU);
      c.stroke();
    }
  }
}

// the well, unrolled: the flange's own rust laid down the front wall and the back lip,
// and between them the dark rusty brown the detailed model shows there
function paintWell(c, h) {
  const top = Y0 - 10;
  const H = Y2 + 10 - top;
  const sc = c.getImageData(0, 0, 512, 512).data;
  const sh = h.getImageData(0, 0, 512, 512).data;
  const at = (a, r) => ((Math.round(256 + Math.cos(a) * r * S) + 512 * Math.round(256 - Math.sin(a) * r * S)) * 4);
  const mean = [0, 0, 0];
  for (let k = 0; k < 720; k++) for (let i = 0; i < 3; i++) mean[i] += sc[at((k / 720) * TAU, 180) + i] / 720;
  const ci = c.getImageData(0, top, 1024, H);
  const hi = h.getImageData(0, top, 1024, H);
  for (let y = 0; y < H; y++) {
    const v = y + top;
    const mm = (v < Y1 ? v - Y0 : v - Y2) / 0.88; // distance from the nearer lip
    const t = (Math.abs(mm) / 22) % 2;
    const r = 194 - 13 * (t < 1 ? t : 2 - t);
    const k = v < Y1 ? 1 : Math.max(0.16, Math.min(1, 1 - (Y2 - 14 - v) / 30));
    for (let x = 0; x < 1024; x++) {
      const s = at(-Math.PI / 2 + (x / 1024) * TAU, r);
      const o = (y * 1024 + x) * 4;
      for (let i = 0; i < 3; i++) {
        ci.data[o + i] = mean[i] + (sc[s + i] - mean[i]) * k;
        hi.data[o + i] = 128 + (sh[s + i] - 128) * k;
      }
      ci.data[o + 3] = hi.data[o + 3] = 255;
    }
  }
  c.putImageData(ci, 0, top);
  h.putImageData(hi, 0, top);
  // rust, grime and bare spots in the deep part
  for (let k = 0; k < 1500; k++) {
    const x = R() * 1024;
    const y = rr(Y1 + 2, Y2 - 8);
    const q = R();
    c.fillStyle = q < 0.12 ? `rgba(118,106,94,${rr(0.1, 0.25)})` : q < 0.5 ? `rgba(96,52,26,${rr(0.2, 0.5)})` : `rgba(16,11,8,${rr(0.2, 0.5)})`;
    c.beginPath();
    c.ellipse(x, y, rr(1, 5), rr(0.8, 2.6), 0, 0, TAU);
    c.fill();
    if (q < 0.5) {
      h.fillStyle = "rgba(100,100,100,0.4)";
      h.fillRect(x - 1, y - 1, 3, 2);
    }
  }
  // the weld line
  c.fillStyle = "rgba(20,12,8,0.55)";
  c.fillRect(0, Y1 - 2, 1024, 4);
}

// slopes taken out of the mesh, as an outward lean at each distance from the axle:
// the hub's step on the disc, and the flange, which faces out while the skin under it leans in
function lean(mm) {
  if (mm < 30 || mm > 210) return 0;
  if (mm < 72) return (0.4 * (mm - 30)) / 42;
  if (mm < 86) return 0.45;
  if (mm < 180) return 0.4 * (1 - (mm - 86) / 94);
  if (mm < 192) return 0;
  return 0.7 * Math.min(1, (mm - 192) / 13);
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

  paintFlange(c, h);
  paintWell(c, h);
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
      let nx = (g[y * W + xm] - g[y * W + xp]) * str;
      let ny = (g[yp * W + x] - g[ym * W + x]) * str;
      if (y < 512) {
        const dx = x - (x < 512 ? 256 : 768);
        const dy = y - 256;
        const d = Math.hypot(dx, dy) || 1;
        const q = lean(d / S);
        nx += (q * dx) / d;
        ny -= (q * dy) / d;
      }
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

export default function make(step) {
  if (step === "under") return null;
  const { map, normalMap } = buildTextures();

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

  const tire = new THREE.Mesh(buildTire(), tireMat);
  tire.name = "tire";
  const rim = new THREE.Mesh(buildRim(), rimMat);
  rim.name = "rim";

  const group = new THREE.Group();
  group.name = "wheel with tire";
  group.add(tire, rim);
  return group;
}
