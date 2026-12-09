import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Atlas regions on a 512 canvas: [x, y, w, h]
const R = {
  rubber: [0, 0, 256, 256],
  metal: [256, 0, 256, 256],
  glass: [0, 256, 128, 128],
  strap: [128, 256, 128, 128],
  cap: [256, 256, 128, 128],
  flange: [384, 256, 128, 128],
};

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const rnd = rng(7);
  const speckle = (r, n, cols, size) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(rnd() * cols.length) | 0];
      g.globalAlpha = 0.15 + rnd() * 0.4;
      const s = 1 + rnd() * size * 0.6;
      g.fillRect(r[0] + rnd() * r[2], r[1] + rnd() * r[3], s, s);
    }
    g.globalAlpha = 1;
  };
  // rubber: perished olive-black
  let r = R.rubber;
  g.fillStyle = "#3b3f2c"; g.fillRect(...r);
  for (let i = 0; i < 12; i++) { // mottled patches
    g.fillStyle = i % 2 ? "#4a4e36" : "#2c3022"; g.globalAlpha = 0.35;
    g.beginPath(); g.ellipse(r[0] + rnd() * 256, r[1] + rnd() * 256, 20 + rnd() * 50, 15 + rnd() * 40, rnd() * 3, 0, 6.3); g.fill();
  }
  g.globalAlpha = 1;
  speckle(r, 1500, ["#8a8466", "#1a1c12", "#6b5a3c", "#555a40"], 3);
  g.strokeStyle = "#17190f"; g.lineWidth = 1.2; // perished cracks
  for (let i = 0; i < 30; i++) {
    let x = r[0] + rnd() * 256, y = r[1] + rnd() * 256;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 4; k++) { x += (rnd() - 0.5) * 26; y += (rnd() - 0.5) * 26; g.lineTo(x, y); }
    g.stroke();
  }
  // dirt rising from the bottom of the shell (v=0 is the chin side -> image bottom)
  let grad = g.createLinearGradient(0, r[1] + 256, 0, r[1] + 150);
  grad.addColorStop(0, "rgba(80,62,40,0.65)"); grad.addColorStop(1, "rgba(80,62,40,0)");
  g.fillStyle = grad; g.fillRect(...r);
  // metal: olive paint, chipped, rusty
  r = R.metal;
  g.fillStyle = "#59603f"; g.fillRect(...r);
  speckle(r, 1200, ["#7a8057", "#3e4429", "#6d4a2a"], 4);
  g.fillStyle = "#222418"; // two dark bands (ridges)
  g.fillRect(r[0], r[1] + 60, 256, 10); g.fillRect(r[0], r[1] + 190, 256, 10);
  g.fillStyle = "#c9b45a"; g.globalAlpha = 0.85; // faded yellow band
  g.fillRect(r[0], r[1] + 110, 256, 24); g.globalAlpha = 1;
  g.fillStyle = "#2a2a1c"; g.font = "bold 18px sans-serif"; g.textBaseline = "middle";
  g.fillText("Z-7  ZORN  FLT 40", r[0] + 6, r[1] + 123);
  g.fillText("Z-7  ZORN  FLT 40", r[0] + 134, r[1] + 123);
  for (let i = 0; i < 28; i++) { // rust blooms
    g.fillStyle = i % 3 ? "#7a3c1c" : "#a8582a"; g.globalAlpha = 0.5;
    g.beginPath(); g.ellipse(r[0] + rnd() * 256, r[1] + rnd() * 256, 3 + rnd() * 14, 3 + rnd() * 10, rnd() * 3, 0, 6.3); g.fill();
  }
  g.globalAlpha = 1;
  // glass: dark greenish, cracked, highlight
  r = R.glass;
  grad = g.createRadialGradient(r[0] + 64, r[1] + 64, 4, r[0] + 64, r[1] + 64, 70);
  grad.addColorStop(0, "#5a6b5c"); grad.addColorStop(1, "#1b221d");
  g.fillStyle = grad; g.fillRect(...r);
  g.fillStyle = "rgba(220,235,220,0.35)";
  g.beginPath(); g.ellipse(r[0] + 40, r[1] + 40, 22, 9, -0.7, 0, 6.3); g.fill();
  g.strokeStyle = "rgba(210,225,210,0.8)"; g.lineWidth = 1.5;
  for (let k = 0; k < 6; k++) {
    g.beginPath(); g.moveTo(r[0] + 88, r[1] + 30);
    let x = r[0] + 88, y = r[1] + 30;
    for (let m = 0; m < 4; m++) { x += (rnd() - 0.7) * 30; y += 8 + rnd() * 22; g.lineTo(x, y); }
    g.stroke();
    if (k > 1) break;
  }
  speckle(r, 200, ["#c8c8b0", "#000"], 2);
  // strap: khaki canvas webbing with stitch lines
  r = R.strap;
  g.fillStyle = "#6e6445"; g.fillRect(...r);
  g.strokeStyle = "rgba(0,0,0,0.18)"; g.lineWidth = 1;
  for (let y = 0; y < 128; y += 3) { g.beginPath(); g.moveTo(r[0], r[1] + y); g.lineTo(r[0] + 128, r[1] + y); g.stroke(); }
  g.strokeStyle = "#2c281a"; g.setLineDash([5, 4]);
  g.beginPath(); g.moveTo(r[0], r[1] + 14); g.lineTo(r[0] + 128, r[1] + 14); g.moveTo(r[0], r[1] + 114); g.lineTo(r[0] + 128, r[1] + 114); g.stroke();
  g.setLineDash([]);
  speckle(r, 500, ["#3a321e", "#a29a78"], 3);
  g.fillStyle = "rgba(60,45,30,0.4)"; g.fillRect(r[0], r[1] + 80, 128, 48);
  // cap: perforated front of the filter
  r = R.cap;
  g.fillStyle = "#4a5035"; g.fillRect(...r);
  g.fillStyle = "#1a1a12";
  const cx = r[0] + 64, cy = r[1] + 64;
  g.beginPath(); g.arc(cx, cy, 14, 0, 6.3); g.fill();
  for (let ring = 1; ring <= 3; ring++) {
    const n = ring * 7, rad = 14 + ring * 14;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283;
      g.beginPath(); g.arc(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, 4, 0, 6.3); g.fill();
    }
  }
  speckle(r, 200, ["#6d4a2a", "#7a8057"], 3);
  // flange: darker, worn rubber
  r = R.flange;
  g.fillStyle = "#26281c"; g.fillRect(...r);
  speckle(r, 400, ["#4a4a38", "#0d0e08", "#7a6e4c"], 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function regionUV(geom, region, vertexIdx) {
  const uv = geom.attributes.uv;
  const [x, y, w, h] = region;
  const pad = 3;
  const set = (i) => {
    const u = (x + pad + uv.getX(i) * (w - 2 * pad)) / 512;
    const v = 1 - (y + pad + (1 - uv.getY(i)) * (h - 2 * pad)) / 512;
    uv.setXY(i, u, v);
  };
  if (vertexIdx) vertexIdx.forEach(set);
  else for (let i = 0; i < uv.count; i++) set(i);
  return geom;
}

// cylinder with separate regions for side / top cap / bottom cap
function cyl(rt, rb, h, seg, regSide, regTop, regBot, openEnded = false) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, openEnded);
  const idx = g.index.array;
  const sets = g.groups.map((gr) => {
    const s = new Set();
    for (let i = gr.start; i < gr.start + gr.count; i++) s.add(idx[i]);
    return [...s];
  });
  const regs = [regSide, regTop, regBot];
  const uv = g.attributes.uv;
  // convert uv to atlas in group-aware way (vertices are unshared between groups)
  sets.forEach((vs, k) => regionUV(g, regs[k], vs));
  g.clearGroups();
  return g;
}

function box(w, h, d, reg) {
  return regionUV(new THREE.BoxGeometry(w, h, d), reg);
}

export default function make() {
  const parts = [];
  const add = (g, m) => { if (m) g.applyMatrix4(m); parts.push(g.index ? g.toNonIndexed() : g); };

  // ---- face piece: half-ellipsoid shell, open at the back (z = 0) ----
  const S = 8, B = 5;
  const prof = [ // y, half-width, depth
    [0.000, 0.022, 0.040],
    [0.055, 0.065, 0.080],
    [0.115, 0.092, 0.095],
    [0.175, 0.090, 0.090],
    [0.225, 0.072, 0.072],
    [0.255, 0.035, 0.040],
  ];
  const pos = [], uvs = [], ind = [];
  for (let i = 0; i <= B; i++) {
    const [y, w, d] = prof[i];
    for (let j = 0; j <= S; j++) {
      const a = -Math.PI / 2 + (Math.PI * j) / S;
      let x = w * Math.sin(a), z = d * Math.cos(a);
      // snout bulge round the mouth, brow ridge above the lenses
      z += 0.045 * Math.exp(-Math.pow(x / 0.032, 2) - Math.pow((y - 0.06) / 0.045, 2));
      z += 0.014 * Math.exp(-Math.pow((y - 0.208) / 0.018, 2)) * Math.cos(a);
      pos.push(x, y, z);
      uvs.push(j / S * 0.9, i / B);
    }
  }
  for (let i = 0; i < B; i++) for (let j = 0; j < S; j++) {
    const a = i * (S + 1) + j, b = a + 1, c = a + S + 1, d = c + 1;
    ind.push(a, b, c, b, d, c);
  }
  const shell = new THREE.BufferGeometry();
  shell.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  shell.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  shell.setIndex(ind);
  regionUV(shell, R.rubber);
  shell.computeVertexNormals();
  add(shell);

  // ---- sealing flange: strips folding back from the left and right edges ----
  const fp = [], fu = [], fi = [];
  [-1, 1].forEach((side) => {
    const j = side < 0 ? 0 : S;
    const base = fp.length / 3;
    for (let i = 0; i <= B; i++) {
      const k = i * (S + 1) + j;
      const x = pos[k * 3], y = pos[k * 3 + 1];
      fp.push(x, y, 0, x * 1.1, y, -0.03);
      fu.push(0, i / B, 1, i / B);
    }
    for (let i = 0; i < B; i++) {
      const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3;
      if (side < 0) fi.push(a, c, b, b, c, d); else fi.push(a, b, c, b, d, c);
    }
  });
  const fl = new THREE.BufferGeometry();
  fl.setAttribute("position", new THREE.Float32BufferAttribute(fp, 3));
  fl.setAttribute("uv", new THREE.Float32BufferAttribute(fu, 2));
  fl.setIndex(fi);
  regionUV(fl, R.flange);
  fl.computeVertexNormals();
  add(fl);

  // ---- eyepieces: rim with a glass face, set into the shell, pointing forward-out ----
  [-1, 1].forEach((s) => {
    const x = s * 0.047, y = 0.168;
    const w = 0.09, d = 0.09;
    const z = d * Math.sqrt(Math.max(0, 1 - (x / w) ** 2)) - 0.008;
    const g = cyl(0.033, 0.039, 0.02, 8, R.flange, R.glass, R.flange);
    g.rotateX(Math.PI / 2);          // axis along +Z, top cap faces +Z
    g.rotateY(s * 0.28);             // lenses angle slightly outward
    g.rotateX(-0.12);
    g.translate(x, y, z + 0.006);
    add(g);
  });

  // ---- voicemitter / neck, filter canister ----
  const neck = cyl(0.026, 0.026, 0.045, 8, R.flange, R.flange, R.flange, true);
  neck.rotateX(Math.PI / 2); neck.rotateX(0.1); neck.translate(0, 0.062, 0.105);
  add(neck);

  const can = cyl(0.042, 0.042, 0.08, 8, R.metal, R.cap, R.metal);
  can.rotateX(Math.PI / 2); can.rotateX(0.1); can.translate(0, 0.052, 0.15);
  add(can);
  const lip = cyl(0.046, 0.046, 0.012, 8, R.flange, R.flange, R.flange, true);
  lip.rotateX(Math.PI / 2); lip.rotateX(0.1); lip.translate(0, 0.052, 0.105);
  add(lip);

  // ---- head straps: three still attached, one snapped and lying on the ground ----
  const strap = (x, y, z, ry, rz = 0, len = 0.055) => {
    const g = box(0.026, 0.004, len, R.strap);
    g.translate(0, 0, -len / 2);
    g.rotateZ(rz); g.rotateY(ry);
    g.translate(x, y, z);
    add(g);
  };
  strap(-0.097, 0.18, -0.025, -0.35);
  strap(0.097, 0.18, -0.025, 0.35);
  strap(0.087, 0.06, -0.025, 0.3);
  strap(-0.06, 0.003, -0.01, -0.5, 0, 0.09); // snapped, fallen to the floor

  const geo = mergeGeometries(parts, false);
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.85, metalness: 0.05, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);

  const group = new THREE.Group();
  group.add(mesh);
  // centre on the ground under the middle
  const bb = new THREE.Box3().setFromObject(group);
  mesh.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  return group;
}
