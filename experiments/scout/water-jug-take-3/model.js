import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// One-gallon water jug, take 3. Found junk: a squared, blow-moulded jug with NO handle, carried
// by its body. Thin milky polyethylene gone cloudy and yellow, a wall pushed in, the small blue
// screw cap on. The body is one translucent surface drawn from both sides. The paper label is its
// own opaque patch, printed on its front only: its inner face is plain white, so nothing shows
// through from behind. Metres. Y up, front +Z, origin under the middle.
//
// Texture (512 px): body wrap x 0..512, y 0..256 | label art x 0..197, y 260..445 |
// plain label back x 215..265, y 262..312 | foot underside x 270..510, y 262..312 | cap y 452..511.

const TEX = 512;
const BODY_W = 512, BODY_H = 256; // body wrap
const H_TOP = 0.27;
const N = 12;

function rnd(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// rounded-square ring, 12 points, corners on the diagonals
function ringPoint(k, hw, round) {
  const th = THREE.MathUtils.degToRad(-45 + k * 30);
  const c = Math.cos(th), s = Math.sin(th);
  const e = THREE.MathUtils.lerp(0.4, 1.0, round);
  return [hw * Math.sign(c) * Math.pow(Math.abs(c), e), hw * Math.sign(s) * Math.pow(Math.abs(s), e)];
}

// arc length along the wrap
const UCUM = (() => {
  const c = [0];
  for (let k = 1; k <= N; k++) {
    const [x0, z0] = ringPoint(k - 1, 0.075, 0), [x1, z1] = ringPoint(k % N, 0.075, 0);
    c.push(c[k - 1] + Math.hypot(x1 - x0, z1 - z0));
  }
  return c;
})();
const PERIM = UCUM[N];
const uOf = (k) => 1 - UCUM[k] / PERIM;
const pxX = (arc) => (1 - arc / PERIM) * BODY_W;
const cy = (y) => (1 - y / H_TOP) * BODY_H;

// label: 96 x 90 mm, drawn at 2.05 px/mm
const LS = 2.05, LW = 96, LH = 90, LX = 0, LY = 260;
const LAB_Y0 = 0.085, LAB_Y1 = 0.175;

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const r = rnd(11);

  // --- thin milky natural plastic, yellowed; the alpha channel is the translucency
  g.fillStyle = "rgba(224,212,172,0.50)";
  g.fillRect(0, 0, BODY_W, BODY_H);
  let grad = g.createLinearGradient(0, 0, 0, BODY_H);
  grad.addColorStop(0, "rgba(186,150,64,0.20)");
  grad.addColorStop(0.45, "rgba(230,216,170,0.0)");
  grad.addColorStop(0.86, "rgba(120,92,50,0.14)");
  grad.addColorStop(1, "rgba(80,62,38,0.50)");
  g.fillStyle = grad;
  g.fillRect(0, 0, BODY_W, BODY_H);

  // cloudy blotches
  for (let i = 0; i < 130; i++) {
    const x = r() * BODY_W, y = r() * BODY_H * 0.95, rad = 8 + r() * 30;
    const warm = r() > 0.45;
    const a = 0.04 + r() * 0.08;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, warm ? `rgba(176,136,56,${a})` : `rgba(246,242,226,${a * 1.6})`);
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // grip ribs: thicker plastic in the grooves
  for (const y of [0.030, 0.056, 0.082, 0.108, 0.134, 0.160]) {
    const py = cy(y);
    g.fillStyle = "rgba(112,86,36,0.30)";
    g.fillRect(0, py, BODY_W, 2);
    g.fillStyle = "rgba(255,250,232,0.34)";
    g.fillRect(0, py + 2, BODY_W, 3);
  }
  // mould parting line at each corner, the foot seam
  for (const k of [0, 3, 6, 9]) {
    const px = (1 - UCUM[k] / PERIM) * BODY_W;
    g.fillStyle = "rgba(255,250,236,0.30)";
    g.fillRect(px - 1, 0, 2, BODY_H);
  }
  g.fillStyle = "rgba(80,62,34,0.40)";
  g.fillRect(0, cy(0.010), BODY_W, 4);
  // a tide-mark ring of old residue seen through the wall
  g.strokeStyle = "rgba(120,90,40,0.34)";
  g.lineWidth = 3;
  g.beginPath();
  for (let x = 0; x <= BODY_W; x += 8) {
    const y = cy(0.05) + Math.sin(x * 0.07) * 2 + (r() - 0.5) * 2;
    x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
  }
  g.stroke();

  // stress-whitened creases round the pushed-in wall (+X face, k 1..2)
  const dentU = pxX((UCUM[1] + UCUM[2]) / 2);
  {
    const dg = g.createRadialGradient(dentU, cy(0.10), 0, dentU, cy(0.10), 60);
    dg.addColorStop(0, "rgba(96,72,30,0.34)");
    dg.addColorStop(1, "rgba(96,72,30,0)");
    g.fillStyle = dg;
    g.fillRect(dentU - 60, cy(0.10) - 60, 120, 120);
  }
  g.strokeStyle = "rgba(255,252,240,0.5)";
  g.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    g.beginPath();
    g.moveTo(dentU, cy(0.10));
    g.lineTo(dentU + Math.cos(a) * (28 + r() * 22), cy(0.10) + Math.sin(a) * (24 + r() * 16));
    g.stroke();
  }

  // scuffs and grime
  g.strokeStyle = "rgba(255,255,246,0.34)";
  g.lineWidth = 1;
  for (let i = 0; i < 50; i++) {
    const x = r() * BODY_W, y = 20 + r() * 200, l = 6 + r() * 28;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + l, y + (r() - 0.5) * 6);
    g.stroke();
  }
  for (let i = 0; i < 18; i++) {
    const x = r() * BODY_W, y = 6 + r() * 26, l = 14 + r() * 70;
    const gr = g.createLinearGradient(0, y, 0, y + l);
    gr.addColorStop(0, "rgba(96,76,40,0.26)");
    gr.addColorStop(1, "rgba(96,76,40,0)");
    g.fillStyle = gr;
    g.fillRect(x, y, 2 + r() * 4, l);
  }
  for (let i = 0; i < 320; i++) {
    g.fillStyle = `rgba(58,46,28,${0.1 + r() * 0.3})`;
    g.fillRect(r() * BODY_W, 214 + r() * 42, 1 + r() * 3, 1 + r() * 3);
  }

  // --- clear the lower strip, then the label, plain back and underside patches
  g.clearRect(0, 258, TEX, 194);

  // label art, opaque, millimetres at true proportions
  g.save();
  g.translate(LX, LY);
  g.scale(LS, LS);
  g.fillStyle = "#e8e3d0";
  g.fillRect(0, 0, LW, LH);
  g.fillStyle = "#4e83a6";
  g.fillRect(0, 0, LW, 14);
  g.fillRect(0, LH - 10, LW, 10);
  g.fillStyle = "#a6c8d8";
  g.fillRect(0, 14, LW, 3);
  g.fillStyle = "#3d78a2";
  g.beginPath();
  g.moveTo(LW / 2, 20);
  g.quadraticCurveTo(LW / 2 + 16, 43, LW / 2, 50);
  g.quadraticCurveTo(LW / 2 - 16, 43, LW / 2, 20);
  g.fill();
  g.fillStyle = "#e9f1f4";
  g.beginPath();
  g.ellipse(LW / 2 - 5, 40, 2.4, 4.2, 0.4, 0, 7);
  g.fill();
  g.textAlign = "center";
  g.fillStyle = "#2f5470";
  g.font = "bold 11px sans-serif";
  g.fillText("CLEAR SPRING", LW / 2, 63);
  g.font = "bold 9px sans-serif";
  g.fillText("1 GALLON", LW / 2, 74);
  // grime and scuffs on the paper
  g.fillStyle = "rgba(150,118,56,0.22)";
  for (let i = 0; i < 40; i++) g.fillRect(r() * LW, r() * LH, 1 + r() * 4, 1 + r() * 2);
  g.fillStyle = "rgba(224,212,172,0.9)";
  g.fillRect(4, 56, 90, 1.6);
  // a torn corner: cut away to nothing, so the label's alpha test lets the plastic show
  g.globalCompositeOperation = "destination-out";
  g.beginPath();
  g.moveTo(LW - 24, 0); g.lineTo(LW + 1, 0); g.lineTo(LW + 1, 30); g.lineTo(LW - 8, 20); g.lineTo(LW - 14, 9);
  g.closePath();
  g.fill();
  g.globalCompositeOperation = "source-over";
  g.restore();

  // the label's plain back: opaque milky white, no print
  g.fillStyle = "#f2efe4";
  g.fillRect(215, 262, 50, 50);
  // foot underside strip: a little thicker, so a little more opaque
  g.fillStyle = "rgba(214,198,150,0.54)";
  g.fillRect(270, 262, 240, 50);
  for (let i = 0; i < 150; i++) {
    g.fillStyle = `rgba(110,86,44,${0.06 + r() * 0.12})`;
    g.fillRect(270 + r() * 240, 262 + r() * 50, 2 + r() * 6, 1 + r() * 2);
  }

  // --- cap: faded blue, ridged, opaque. y 452..511
  g.fillStyle = "#4b7897";
  g.fillRect(0, 452, TEX, 60);
  for (let x = 0; x < TEX; x += 14) {
    g.fillStyle = "rgba(18,40,60,0.30)";
    g.fillRect(x, 452, 4, 40);
  }
  g.fillStyle = "rgba(220,226,214,0.18)";
  for (let i = 0; i < 120; i++) g.fillRect(r() * TEX, 452 + r() * 60, 2 + r() * 8, 1 + r() * 3);
  g.fillStyle = "#6f98b4";
  g.fillRect(0, 496, TEX, 16);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const PX = 1 / TEX;
const uvBody = (u, y) => [u * BODY_W * PX, 1 - cy(y) * PX];
const uvPlain = (a) => [(274 + a * 232) * PX, 1 - 287 * PX];
const uvCap = (a, band) => [a * TEX * PX, 1 - (band === 0 ? 470 : band === 1 ? 482 : 504) * PX];
const uvLabel = (arcMm, yy) => [(LX + arcMm * LS) * PX, 1 - (LY + (LAB_Y1 - yy) * 1000 * LS) * PX];

const PROF = [
  // [y, half width, roundness 0..1]
  [0.000, 0.062, 0.0],
  [0.008, 0.073, 0.0],
  [0.075, 0.075, 0.0],
  [0.125, 0.075, 0.0],
  [0.175, 0.075, 0.05],
  [0.212, 0.069, 0.3],
  [0.238, 0.042, 0.85],
  [0.250, 0.0165, 1.0],
];

function buildBody() {
  const pos = [], uv = [], idx = [];
  PROF.forEach(([y, hw, rd]) => {
    for (let k = 0; k <= N; k++) {
      const [x, z] = ringPoint(k % N, hw, rd);
      pos.push(x, y, z);
      uv.push(...uvBody(uOf(k), y));
    }
  });
  const at = (i, k) => (i * (N + 1) + k) * 3;
  // the pushed-in wall: +X face (k 1,2), with the front-right corner dragged in a little
  const dent = {
    2: { 1: 0.022, 2: 0.026, 3: 0.008 },
    3: { 0: 0.004, 1: 0.046, 2: 0.050, 3: 0.016 },
    4: { 1: 0.020, 2: 0.024, 3: 0.006 },
  };
  for (const [i, ks] of Object.entries(dent)) {
    for (const [k, d] of Object.entries(ks)) {
      pos[at(+i, +k) + 0] -= d;
      pos[at(+i, +k) + 1] -= d * 0.25;
    }
  }
  for (let i = 0; i < PROF.length; i++) {
    const a = at(i, 0), b = at(i, N);
    pos[b] = pos[a]; pos[b + 1] = pos[a + 1]; pos[b + 2] = pos[a + 2];
  }
  const bodyPos = pos.slice();
  for (let i = 0; i < PROF.length - 1; i++) {
    for (let k = 0; k < N; k++) {
      const a = i * (N + 1) + k, b = a + 1, c = a + (N + 1), d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  // underside: its own ring so it takes the plain strip, not the foot's dirt
  const base = pos.length / 3;
  for (let k = 0; k < N; k++) {
    pos.push(pos[at(0, k)], pos[at(0, k) + 1], pos[at(0, k) + 2]);
    uv.push(...uvPlain(0.1 + (k / N) * 0.3));
  }
  const cb = pos.length / 3;
  pos.push(0, 0, 0);
  uv.push(...uvPlain(0.5));
  for (let k = 0; k < N; k++) idx.push(cb, base + k, base + (k + 1) % N);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return { geo: g, bodyPos, at };
}

// A point on the body's wall at fractional ring index kf and height y, pushed out `off` metres.
function wallPoint(bodyPos, at, kf, y, off) {
  let i = 0;
  while (i < PROF.length - 2 && y > PROF[i + 1][0]) i++;
  const ty = (y - PROF[i][0]) / (PROF[i + 1][0] - PROF[i][0]);
  const k0 = Math.floor(kf), tk = kf - k0;
  const P = (ii, kk) => [bodyPos[at(ii, kk)], bodyPos[at(ii, kk) + 1], bodyPos[at(ii, kk) + 2]];
  const lerp = (a, b, t) => a.map((v, n) => v + (b[n] - v) * t);
  const p = lerp(lerp(P(i, k0), P(i, k0 + 1), tk), lerp(P(i + 1, k0), P(i + 1, k0 + 1), tk), ty);
  const len = Math.hypot(p[0], p[2]);
  return [p[0] + (p[0] / len) * off, p[1], p[2] + (p[2] / len) * off];
}

// The label as two thin patches: a printed one 0.5 mm off the wall, facing out; and a plain white
// one a hair inside it, facing in, which is all you see from behind.
function buildLabel(bodyPos, at) {
  const kfs = [3.8, 4, 5, 5.2];
  const arcs = [96, 91.5, 4.5, 0];
  const rows = [LAB_Y0, LAB_Y1];
  const front = { pos: [], uv: [], idx: [] }, back = { pos: [], uv: [], idx: [] };
  rows.forEach((y) => kfs.forEach((kf, j) => {
    front.pos.push(...wallPoint(bodyPos, at, kf, y, 0.0006));
    front.uv.push(...uvLabel(arcs[j], y));
    back.pos.push(...wallPoint(bodyPos, at, kf, y, 0.0002));
    back.uv.push(...uvPlain(0.0));
  }));
  // plain back's uv: a point inside the white patch
  for (let n = 0; n < back.uv.length; n += 2) { back.uv[n] = 240 * PX; back.uv[n + 1] = 1 - 287 * PX; }
  const C = kfs.length;
  for (let j = 0; j < C - 1; j++) {
    const a = j, b = j + 1, c = j + C, d = j + 1 + C;
    front.idx.push(a, c, b, b, c, d);
    back.idx.push(a, b, c, b, d, c);
  }
  const mk = (o) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(o.pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(o.uv, 2));
    g.setIndex(o.idx);
    g.computeVertexNormals();
    return g;
  };
  return [mk(front), mk(back)];
}

function buildCap() {
  const S = 12;
  const rings = [[0.247, 0.0200, 0], [0.268, 0.0200, 1], [0.2700, 0.0170, 2]];
  const pos = [], uv = [], idx = [];
  rings.forEach(([y, r, band]) => {
    for (let k = 0; k <= S; k++) {
      const th = (k / S) * Math.PI * 2;
      pos.push(Math.cos(th) * r, y, Math.sin(th) * r);
      uv.push(...uvCap(k / S, band));
    }
  });
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < S; k++) {
    const a = i * (S + 1) + k, b = a + 1, c = a + S + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const ct = pos.length / 3;
  pos.push(0, 0.2700, 0);
  uv.push(...uvCap(0.5, 2));
  const top = (rings.length - 1) * (S + 1);
  for (let k = 0; k < S; k++) idx.push(ct, top + k + 1, top + k);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export default function make() {
  const tex = makeTexture();
  // body: one thin translucent surface, drawn from both sides
  const plastic = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.42, metalness: 0, side: THREE.DoubleSide,
    transparent: true, depthWrite: false,
  });
  const labelMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0, alphaTest: 0.5 });
  const capMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0 });
  const group = new THREE.Group();
  group.name = "water-jug";
  const { geo, bodyPos, at } = buildBody();
  const shell = new THREE.Mesh(geo, plastic);
  shell.name = "body";
  shell.renderOrder = 1;
  const [lf, lb] = buildLabel(bodyPos, at);
  const label = new THREE.Mesh(lf, labelMat);
  label.name = "label-print";
  // the label's plain back faces inward and sits in shadow inside the jug: a little self-light keeps it reading as white paper
  const labelBack = new THREE.Mesh(lb, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 }));
  labelBack.name = "label-back";
  const cap = new THREE.Mesh(buildCap(), capMat);
  cap.name = "cap";
  group.add(shell, label, labelBack, cap);
  return group;
}
