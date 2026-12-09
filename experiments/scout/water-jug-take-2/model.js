import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// One-gallon water jug, take 2. Found junk: thin milky polyethylene gone cloudy and yellow,
// a wall pushed in, the small blue screw cap on. The body and its hollow handle are ONE
// translucent surface (blow-moulded in one piece); the printed label and the cap are opaque.
// Metres. Y up, front +Z, origin under the middle. Handle at the back-right corner.

const TEX = 512;
const BODY_W = 456; // body wrap: canvas x 0..456, y 0..400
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

// arc length along the wrap, so print keeps its real proportions
const UCUM = (() => {
  const c = [0];
  for (let k = 1; k <= N; k++) {
    const [x0, z0] = ringPoint(k - 1, 0.075, 0), [x1, z1] = ringPoint(k % N, 0.075, 0);
    c.push(c[k - 1] + Math.hypot(x1 - x0, z1 - z0));
  }
  return c;
})();
const PERIM = UCUM[N];
const SX = BODY_W / PERIM;        // canvas px per metre, round the wall
const SY = 400 / H_TOP;           // canvas px per metre, up the wall
const uOf = (k) => 1 - UCUM[k] / PERIM; // u decreases with k so print reads left to right from the front
const ARC_FRONT = (UCUM[4] + UCUM[5]) / 2; // front centre
const pxX = (arc) => (1 - arc / PERIM) * BODY_W;
const cy = (y) => (1 - y / H_TOP) * 400;

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const r = rnd(11);

  // --- thin milky natural plastic, yellowed; the alpha channel is the translucency
  g.fillStyle = "rgba(224,212,172,0.50)";
  g.fillRect(0, 0, BODY_W, 400);
  let grad = g.createLinearGradient(0, 0, 0, 400);
  grad.addColorStop(0, "rgba(186,150,64,0.20)");
  grad.addColorStop(0.45, "rgba(230,216,170,0.0)");
  grad.addColorStop(0.86, "rgba(120,92,50,0.14)");
  grad.addColorStop(1, "rgba(80,62,38,0.50)");
  g.fillStyle = grad;
  g.fillRect(0, 0, BODY_W, 400);

  // cloudy blotches: milkier = more opaque, yellow = darker
  for (let i = 0; i < 130; i++) {
    const x = r() * BODY_W, y = r() * 380, rad = 10 + r() * 38;
    const warm = r() > 0.45;
    const a = 0.04 + r() * 0.08;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, warm ? `rgba(176,136,56,${a})` : `rgba(246,242,226,${a * 1.6})`);
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // grip ribs: thicker plastic in the grooves, so they catch light and read through
  for (const y of [0.030, 0.056, 0.082, 0.108, 0.134, 0.160]) {
    const py = cy(y);
    g.fillStyle = "rgba(112,86,36,0.30)";
    g.fillRect(0, py, BODY_W, 3);
    g.fillStyle = "rgba(255,250,232,0.34)";
    g.fillRect(0, py + 3, BODY_W, 4);
  }
  // mould parting line at each corner, the foot seam
  for (const k of [0, 3, 6, 9]) {
    const px = (1 - UCUM[k] / PERIM) * BODY_W;
    g.fillStyle = "rgba(255,250,236,0.30)";
    g.fillRect(px - 1, 0, 2, 400);
  }
  g.fillStyle = "rgba(80,62,34,0.40)";
  g.fillRect(0, cy(0.010), BODY_W, 5);
  // a tide-mark ring of old residue seen through the wall
  g.strokeStyle = "rgba(120,90,40,0.34)";
  g.lineWidth = 4;
  g.beginPath();
  for (let x = 0; x <= BODY_W; x += 8) {
    const y = cy(0.05) + Math.sin(x * 0.07) * 3 + (r() - 0.5) * 3;
    x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
  }
  g.stroke();

  // stress-whitened creases round the pushed-in wall (+X face, k 1..2)
  const dentU = pxX((UCUM[1] + UCUM[2]) / 2 * 1);
  {
    const dg = g.createRadialGradient(dentU, cy(0.10), 0, dentU, cy(0.10), 70);
    dg.addColorStop(0, "rgba(96,72,30,0.34)");
    dg.addColorStop(1, "rgba(96,72,30,0)");
    g.fillStyle = dg;
    g.fillRect(dentU - 70, cy(0.10) - 70, 140, 140);
  }
  g.strokeStyle = "rgba(255,252,240,0.5)";
  g.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    g.beginPath();
    g.moveTo(dentU, cy(0.10));
    g.lineTo(dentU + Math.cos(a) * (30 + r() * 20), cy(0.10) + Math.sin(a) * (40 + r() * 25));
    g.stroke();
  }

  // scuffs and grime
  g.strokeStyle = "rgba(255,255,246,0.34)";
  g.lineWidth = 1;
  for (let i = 0; i < 50; i++) {
    const x = r() * BODY_W, y = 30 + r() * 330, l = 6 + r() * 28;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + l, y + (r() - 0.5) * 8);
    g.stroke();
  }
  for (let i = 0; i < 18; i++) {
    const x = r() * BODY_W, y = 10 + r() * 40, l = 20 + r() * 110;
    const gr = g.createLinearGradient(0, y, 0, y + l);
    gr.addColorStop(0, "rgba(96,76,40,0.26)");
    gr.addColorStop(1, "rgba(96,76,40,0)");
    g.fillStyle = gr;
    g.fillRect(x, y, 2 + r() * 4, l);
  }
  for (let i = 0; i < 320; i++) {
    g.fillStyle = `rgba(58,46,28,${0.1 + r() * 0.3})`;
    g.fillRect(r() * BODY_W, 336 + r() * 64, 1 + r() * 3, 1 + r() * 3);
  }

  // --- the printed label: opaque film, drawn in millimetres at true proportions
  const LW = 96, LH = 96, LTOP = 0.188;
  g.save();
  g.translate(pxX(ARC_FRONT), cy(LTOP));
  g.scale(SX / 1000, SY / 1000);
  g.translate(-LW / 2, 0);
  g.fillStyle = "#e6e0cc";
  g.fillRect(0, 0, LW, LH);
  g.fillStyle = "#4e83a6";
  g.fillRect(0, 0, LW, 15);
  g.fillRect(0, LH - 11, LW, 11);
  g.fillStyle = "#a6c8d8";
  g.fillRect(0, 15, LW, 3);
  // water drop
  g.fillStyle = "#3d78a2";
  g.beginPath();
  g.moveTo(LW / 2, 22);
  g.quadraticCurveTo(LW / 2 + 17, 46, LW / 2, 53);
  g.quadraticCurveTo(LW / 2 - 17, 46, LW / 2, 22);
  g.fill();
  g.fillStyle = "#e9f1f4";
  g.beginPath();
  g.ellipse(LW / 2 - 5, 43, 2.4, 4.4, 0.4, 0, 7);
  g.fill();
  g.textAlign = "center";
  g.fillStyle = "#2f5470";
  g.font = "bold 11px sans-serif";
  g.fillText("CLEAR SPRING", LW / 2, 67);
  g.font = "bold 9px sans-serif";
  g.fillText("1 GALLON", LW / 2, 80);
  // wear: a torn corner shows the plastic, and a scuffed band across it
  g.globalCompositeOperation = "destination-out";
  g.beginPath();
  g.moveTo(LW - 24, 0); g.lineTo(LW + 1, 0); g.lineTo(LW + 1, 30); g.lineTo(LW - 8, 20); g.lineTo(LW - 14, 9);
  g.closePath();
  g.fill();
  g.globalCompositeOperation = "source-over";
  g.fillStyle = "rgba(224,212,172,0.5)"; // plastic shows where the film is torn off
  g.beginPath();
  g.moveTo(LW - 24, 0); g.lineTo(LW + 1, 0); g.lineTo(LW + 1, 30); g.lineTo(LW - 8, 20); g.lineTo(LW - 14, 9);
  g.closePath();
  g.fill();
  g.fillStyle = "rgba(224,212,172,0.55)";
  g.fillRect(4, 60, 90, 2.4);
  g.fillStyle = "rgba(150,118,56,0.22)";
  for (let i = 0; i < 40; i++) g.fillRect(r() * LW, r() * LH, 1 + r() * 4, 1 + r() * 2);
  g.restore();

  // --- plain strip (handle, foot underside): a little thicker, so a little more opaque
  g.fillStyle = "rgba(214,198,150,0.54)";
  g.fillRect(0, 405, TEX, 40);
  for (let i = 0; i < 150; i++) {
    g.fillStyle = `rgba(110,86,44,${0.06 + r() * 0.12})`;
    g.fillRect(r() * TEX, 405 + r() * 40, 2 + r() * 6, 1 + r() * 2);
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
  g.fillRect(0, 496, TEX, 16); // the top disc a little lighter

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const PX = 1 / TEX;
const uvBody = (u, y) => [u * BODY_W * PX, 1 - cy(y) * PX];
const uvPlain = (a) => [(8 + a * 490) * PX, 1 - 425 * PX];
const uvCap = (a, band) => [a * TEX * PX, 1 - (band === 0 ? 470 : band === 1 ? 482 : 504) * PX];

function buildBody() {
  // [y, half width, roundness 0..1]
  const prof = [
    [0.000, 0.062, 0.0],
    [0.008, 0.073, 0.0],
    [0.075, 0.075, 0.0],
    [0.125, 0.075, 0.0],
    [0.175, 0.075, 0.05],
    [0.212, 0.069, 0.3],
    [0.238, 0.042, 0.85],
    [0.250, 0.0165, 1.0],
  ];
  const pos = [], uv = [], idx = [];
  prof.forEach(([y, hw, rd]) => {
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
  // the handle's corner is flattened a little where the loop leaves the wall
  for (const [i, d] of [[2, 0.008], [3, 0.008], [4, 0.006], [5, 0.004]]) {
    const o = at(i, 0);
    const rad = Math.hypot(pos[o], pos[o + 2]);
    const f = (rad - d) / rad;
    pos[o] *= f; pos[o + 2] *= f;
  }
  for (let i = 0; i < prof.length; i++) {
    const a = at(i, 0), b = at(i, N);
    pos[b] = pos[a]; pos[b + 1] = pos[a + 1]; pos[b + 2] = pos[a + 2];
  }
  for (let i = 0; i < prof.length - 1; i++) {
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
  return g;
}

function buildHandle() {
  // one hollow loop in the vertical plane along the back-right diagonal. Both ends run on INTO
  // the jug's wall, wide and flared, so the loop grows out of the shoulder and the corner.
  const dir = new THREE.Vector3(1, 0, -1).normalize();
  const side = new THREE.Vector3(1, 0, 1).normalize();
  const key = [[0.046, 0.226], [0.072, 0.246], [0.098, 0.246], [0.113, 0.224], [0.116, 0.188], [0.108, 0.152], [0.090, 0.126], [0.064, 0.112]];
  const curve = new THREE.CatmullRomCurve3(key.map(([d, y]) => new THREE.Vector3().copy(dir).multiplyScalar(d).setY(y)));
  const M = 8;
  const path = curve.getSpacedPoints(M - 1);
  const S = 6;
  const pos = [], uv = [], idx = [];
  path.forEach((p, i) => {
    const t01 = i / (M - 1);
    const t = curve.getTangentAt(t01);
    const n = new THREE.Vector3().crossVectors(side, t).normalize();
    const flare = Math.pow(Math.abs(2 * t01 - 1), 2.5);
    const a = 0.0068 + 0.0070 * flare; // half thickness in the loop's plane
    const b = 0.0105 + 0.0050 * flare; // half width across it
    for (let m = 0; m < S; m++) {
      const ang = (m / S) * Math.PI * 2;
      const q = p.clone().addScaledVector(n, Math.cos(ang) * a).addScaledVector(side, Math.sin(ang) * b);
      pos.push(q.x, q.y, q.z);
      uv.push(...uvPlain(0.5 + (m / S) * 0.4 + t01 * 0.05));
    }
  });
  for (let i = 0; i < M - 1; i++) for (let m = 0; m < S; m++) {
    const a = i * S + m, b = i * S + (m + 1) % S, c = a + S, d = b + S;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function buildCap() {
  const S = 8;
  const rings = [[0.248, 0.0195, 0], [0.270, 0.0195, 1]];
  const pos = [], uv = [], idx = [];
  rings.forEach(([y, r, band], i) => {
    for (let k = 0; k <= S; k++) {
      const th = (k / S) * Math.PI * 2;
      pos.push(Math.cos(th) * r, y, Math.sin(th) * r);
      uv.push(...uvCap(k / S, band));
    }
  });
  for (let k = 0; k < S; k++) {
    const a = k, b = a + 1, c = a + S + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const ct = pos.length / 3;
  pos.push(0, 0.2706, 0);
  uv.push(...uvCap(0.5, 2));
  const top = S + 1;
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
  // body + handle: one thin translucent surface, drawn from both sides
  const plastic = new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.42, metalness: 0, side: THREE.DoubleSide,
    transparent: true, depthWrite: false,
  });
  const capMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0 });
  const group = new THREE.Group();
  group.name = "water-jug";
  const shell = new THREE.Mesh(mergeGeometries([buildBody(), buildHandle()]), plastic);
  shell.name = "body-and-handle";
  shell.renderOrder = 1;
  const cap = new THREE.Mesh(buildCap(), capMat);
  cap.name = "cap";
  group.add(shell, cap);
  return group;
}
