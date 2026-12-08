import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Squeeze bottle (mustard style), 0.20 m tall, 6 x 4 cm, flip-top cap.
// One 512 px canvas texture: label + faded yellow plastic (lower 85%), cap colours in a strip at the top.

const TEX = 512;
const BODY_V = 0.84;      // body uses v 0..0.84
const BODY_TOP = 0.172;   // y that maps to BODY_V

function rand(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const R = rand(7);

  // plastic: faded mustard yellow, a little lighter at the shoulder
  const grad = g.createLinearGradient(0, 0, 0, TEX);
  grad.addColorStop(0, "#c9a227");
  grad.addColorStop(0.5, "#d4aa22");
  grad.addColorStop(1, "#a88a22");
  g.fillStyle = grad;
  g.fillRect(0, 0, TEX, TEX);

  // moulding seam lines at the sides (u = .25, .75)
  g.fillStyle = "rgba(90,70,10,0.35)";
  g.fillRect(127, 82, 2, 430);
  g.fillRect(383, 82, 2, 430);

  // cap strip (top 62 px): tip / lid / collar
  g.fillStyle = "#6a5418"; g.fillRect(0, 0, TEX, 10);       // dried mustard crust at the tip
  g.fillStyle = "#b8281e"; g.fillRect(0, 10, TEX, 28);      // lid
  g.fillStyle = "#9c2018"; g.fillRect(0, 38, TEX, 26);      // collar, darker
  for (let i = 0; i < 400; i++) {
    g.fillStyle = `rgba(${R() < 0.5 ? "60,40,20" : "230,200,170"},${0.1 + R() * 0.15})`;
    g.fillRect(R() * TEX, 10 + R() * 54, 2 + R() * 6, 1 + R() * 2);
  }

  // label drawing (front, centred at x = 256)
  const labelTop = 205, labelBot = 440;
  const lx = 158, lw = 196;
  g.fillStyle = "#efe4c4";
  g.fillRect(lx, labelTop, lw, labelBot - labelTop);
  g.fillStyle = "#b8281e";
  g.fillRect(lx, labelTop, lw, 22);
  g.fillRect(lx, labelBot - 22, lw, 22);
  g.fillStyle = "#3a2a10";
  g.textAlign = "center";
  g.font = "bold 46px sans-serif";
  g.fillText("ZESTO", 256, labelTop + 85);
  g.font = "bold 17px sans-serif";
  g.fillStyle = "#b8281e";
  g.fillText("HOT MUSTARD", 256, labelTop + 118);
  // sauce swirl blob
  g.fillStyle = "#d9a91c";
  g.beginPath();
  g.ellipse(256, labelTop + 160, 52, 22, 0, 0, 7);
  g.fill();
  g.fillStyle = "#b88a10";
  g.beginPath();
  g.ellipse(256, labelTop + 172, 42, 9, 0, 0, 7);
  g.fill();
  g.fillStyle = "#3a2a10";
  g.font = "16px sans-serif";
  g.fillText("500 g", 256, labelBot - 28);

  // back label (across the seam at x = 0 / 512)
  for (const off of [0, 512]) {
    g.fillStyle = "#efe4c4";
    g.fillRect(off - 56, 250, 112, 150);
    g.fillStyle = "#6b5a3a";
    for (let i = 0; i < 7; i++) g.fillRect(off - 46, 262 + i * 9, 92 - R() * 30, 4);
    g.fillStyle = "#222";
    for (let i = 0; i < 24; i++) g.fillRect(off - 40 + i * 3.4, 340, 1 + R() * 2, 44);
  }

  // label wear: peeled corner, tear
  g.fillStyle = "#d8b02a";
  g.beginPath();
  g.moveTo(lx + lw, labelBot); g.lineTo(lx + lw - 46, labelBot); g.lineTo(lx + lw, labelBot - 52); g.fill();
  g.fillStyle = "rgba(60,45,20,0.55)";
  g.beginPath();
  g.moveTo(lx + 8, labelTop + 140); g.lineTo(lx + 40, labelTop + 150); g.lineTo(lx + 12, labelTop + 165); g.fill();

  // dried mustard drips below the shoulder
  g.fillStyle = "rgba(120,85,10,0.55)";
  for (const x of [230, 262, 300]) g.fillRect(x, 84, 5 + R() * 4, 50 + R() * 40);

  // grime: darkening to the base and speckles over the body
  const dirt = g.createLinearGradient(0, 360, 0, TEX);
  dirt.addColorStop(0, "rgba(50,35,15,0)");
  dirt.addColorStop(1, "rgba(50,35,15,0.55)");
  g.fillStyle = dirt;
  g.fillRect(0, 360, TEX, 152);
  for (let i = 0; i < 1500; i++) {
    const dark = R() < 0.7;
    g.fillStyle = dark ? `rgba(55,40,20,${0.08 + R() * 0.2})` : `rgba(235,225,200,${0.06 + R() * 0.12})`;
    g.fillRect(R() * TEX, 66 + R() * 446, 1 + R() * 4, 1 + R() * 3);
  }
  // scuffs
  g.strokeStyle = "rgba(240,235,210,0.4)";
  g.lineWidth = 1.5;
  for (let i = 0; i < 18; i++) {
    const x = R() * TEX, y = 90 + R() * 400;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + R() * 20, y + (R() - 0.5) * 10); g.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function sgnPow(v, p) { return Math.sign(v) * Math.pow(Math.abs(v), p); }

// Build lofted ring geometry. Rings: {y, rx, rz, n(superellipse), dent}
function loft(rings, N, vOf, { bottom = false, top = false, flatUV = null } = {}) {
  const pos = [], uv = [], idx = [], seams = [];
  const ringStart = [];
  rings.forEach((r) => {
    ringStart.push(pos.length / 3);
    for (let i = 0; i <= N; i++) {
      const phi = -Math.PI + (2 * Math.PI * i) / N;
      const e = 2 / (r.n || 2);
      let x = r.rx * sgnPow(Math.sin(phi), e);
      let z = r.rz * sgnPow(Math.cos(phi), e);
      if (r.dent) {
        const d = Math.abs(phi - Math.PI / 2);
        const f = Math.max(0, 1 - d / (Math.PI / 3));
        x -= Math.sign(x || 1) * r.dent * f * f * 0 + (x > 0 ? -r.dent * f * f : 0);
      }
      pos.push(x, r.y, z);
      uv.push(0.5 + phi / (2 * Math.PI), vOf(r.y));
    }
    seams.push([ringStart[ringStart.length - 1], ringStart[ringStart.length - 1] + N]);
  });
  for (let k = 0; k < rings.length - 1; k++) {
    for (let i = 0; i < N; i++) {
      const a = ringStart[k] + i, b = ringStart[k + 1] + i;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const addCap = (ringIdx, up) => {
    const r = rings[ringIdx];
    const base = pos.length / 3;
    const [fu, fv] = flatUV;
    pos.push(0, r.y, 0); uv.push(fu, fv);
    for (let i = 0; i < N; i++) {
      const p = ringStart[ringIdx] + i;
      pos.push(pos[p * 3], r.y, pos[p * 3 + 2]); uv.push(fu, fv);
    }
    for (let i = 0; i < N; i++) {
      const a = base + 1 + i, b = base + 1 + ((i + 1) % N);
      if (up) idx.push(base, a, b); else idx.push(base, b, a);
    }
  };
  if (bottom) addCap(0, false);
  if (top) addCap(rings.length - 1, true);

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nrm = g.getAttribute("normal");
  for (const [a, b] of seams) {
    const x = nrm.getX(a) + nrm.getX(b), y = nrm.getY(a) + nrm.getY(b), z = nrm.getZ(a) + nrm.getZ(b);
    const l = Math.hypot(x, y, z) || 1;
    nrm.setXYZ(a, x / l, y / l, z / l);
    nrm.setXYZ(b, x / l, y / l, z / l);
  }
  return g;
}

function box(w, h, d, x, y, z, u, v) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  const a = g.getAttribute("uv");
  for (let i = 0; i < a.count; i++) a.setXY(i, u, v);
  return g;
}

export default function make() {
  const bodyV = (y) => (BODY_V * y) / BODY_TOP;
  const vTip = 1 - 5 / TEX, vLid = 1 - 24 / TEX, vCollar = 1 - 50 / TEX;

  const body = loft(
    [
      { y: 0.0, rx: 0.0255, rz: 0.0155, n: 2.6 },
      { y: 0.004, rx: 0.0292, rz: 0.0195, n: 2.6 },
      { y: 0.055, rx: 0.0300, rz: 0.0200, n: 2.6, dent: 0.0028 },
      { y: 0.095, rx: 0.0285, rz: 0.0188, n: 2.6 },
      { y: 0.130, rx: 0.0300, rz: 0.0200, n: 2.6 },
      { y: 0.150, rx: 0.0255, rz: 0.0170, n: 2.4 },
      { y: 0.1655, rx: 0.0125, rz: 0.0115, n: 2.0 },
      { y: 0.172, rx: 0.0105, rz: 0.0105, n: 2.0 },
    ],
    12,
    bodyV,
    { bottom: true, flatUV: [0.25, 0.04] }
  );

  const collar = loft(
    [
      { y: 0.168, rx: 0.0155, rz: 0.0155 },
      { y: 0.186, rx: 0.0155, rz: 0.0155 },
    ],
    8,
    () => vCollar
  );
  const lid = loft(
    [
      { y: 0.186, rx: 0.0150, rz: 0.0150 },
      { y: 0.192, rx: 0.0115, rz: 0.0115 },
      { y: 0.1955, rx: 0.0085, rz: 0.0085 },
    ],
    8,
    () => vLid
  );
  const nozzle = loft(
    [
      { y: 0.1955, rx: 0.0085, rz: 0.0085 },
      { y: 0.2, rx: 0.0085, rz: 0.0085 },
    ],
    8,
    () => vTip,
    { top: true, flatUV: [0.5, vTip] }
  );
  // thumb tab on the lid (front) and hinge block at the back
  const tab = box(0.012, 0.004, 0.0065, 0, 0.1875, 0.0165, 0.5, vLid);
  const hinge = box(0.014, 0.012, 0.005, 0, 0.18, -0.0165, 0.5, vCollar);

  const geo = mergeGeometries([body, collar, lid, nozzle, tab, hinge].map((g) => (g.index ? g : g)));
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.5,
    metalness: 0.0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "squeeze-bottle";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
