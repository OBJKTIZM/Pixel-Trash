import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Atlas cells on a 512 px texture (x, y, w, h in canvas pixels).
const ATLAS = 512;
const CELL = {
  fur: [0, 0, 256, 256],
  pad: [256, 0, 128, 128],
  black: [384, 0, 128, 128],
  patch: [256, 128, 128, 128],
  stuff: [384, 128, 128, 128],
  ribbon: [0, 256, 128, 128],
};

function rng(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    return c;
  }
  return new OffscreenCanvas(size, size);
}

function drawAtlas() {
  const cv = makeCanvas(ATLAS);
  const g = cv.getContext("2d");
  const R = rng(7);

  // Fur: faded honey-brown with short strokes and worn pale blotches.
  let [x, y, w, h] = CELL.fur;
  g.fillStyle = "#b08250"; g.fillRect(x, y, w, h);
  for (let i = 0; i < 5000; i++) {
    const px = x + R() * w, py = y + R() * h, len = 5 + R() * 10;
    const lighter = R() < 0.5;
    g.strokeStyle = lighter ? "rgba(222,184,128,0.35)" : "rgba(86,56,30,0.35)";
    g.lineWidth = 1 + R();
    g.beginPath(); g.moveTo(px, py); g.lineTo(px + (R() - 0.5) * 3, py + len); g.stroke();
  }
  for (let i = 0; i < 14; i++) {
    g.fillStyle = "rgba(205,184,148,0.22)";
    g.beginPath();
    g.ellipse(x + R() * w, y + R() * h, 12 + R() * 22, 8 + R() * 16, R() * 3, 0, 7);
    g.fill();
  }
  for (let i = 0; i < 10; i++) {
    g.fillStyle = "rgba(50,34,22,0.18)";
    g.beginPath();
    g.ellipse(x + R() * w, y + R() * h, 8 + R() * 16, 6 + R() * 12, R() * 3, 0, 7);
    g.fill();
  }

  // Pad / inner ear felt.
  [x, y, w, h] = CELL.pad;
  g.fillStyle = "#c8a77a"; g.fillRect(x, y, w, h);
  for (let i = 0; i < 700; i++) {
    g.fillStyle = R() < 0.5 ? "rgba(235,215,175,0.3)" : "rgba(110,80,50,0.25)";
    g.fillRect(x + R() * w, y + R() * h, 2, 2);
  }

  // Black glass / thread-hole.
  [x, y, w, h] = CELL.black;
  g.fillStyle = "#101010"; g.fillRect(x, y, w, h);

  // Plaid patch with stitched border.
  [x, y, w, h] = CELL.patch;
  g.fillStyle = "#4f6f84"; g.fillRect(x, y, w, h);
  g.fillStyle = "rgba(220,205,170,0.5)";
  for (let i = 8; i < w; i += 26) { g.fillRect(x + i, y, 5, h); g.fillRect(x, y + i, w, 5); }
  g.fillStyle = "rgba(20,30,40,0.35)";
  for (let i = 20; i < w; i += 26) { g.fillRect(x + i, y, 3, h); g.fillRect(x, y + i, w, 3); }
  g.strokeStyle = "#e8dcc0"; g.lineWidth = 3; g.setLineDash([9, 6]);
  g.strokeRect(x + 12, y + 12, w - 24, h - 24);
  g.setLineDash([]);

  // Stuffing and thread.
  [x, y, w, h] = CELL.stuff;
  g.fillStyle = "#d9d2bf"; g.fillRect(x, y, w, h);
  for (let i = 0; i < 500; i++) {
    g.strokeStyle = R() < 0.5 ? "rgba(255,255,245,0.5)" : "rgba(140,130,110,0.4)";
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x + R() * w, y + R() * h);
    g.lineTo(x + R() * w, y + R() * h); g.stroke();
  }

  // Faded red ribbon.
  [x, y, w, h] = CELL.ribbon;
  g.fillStyle = "#9c3a34"; g.fillRect(x, y, w, h);
  g.fillStyle = "rgba(230,190,170,0.25)";
  for (let i = 0; i < w; i += 8) g.fillRect(x + i, y, 2, h);
  for (let i = 0; i < 12; i++) {
    g.fillStyle = "rgba(60,40,30,0.25)";
    g.beginPath(); g.ellipse(x + R() * w, y + R() * h, 8, 5, R() * 3, 0, 7); g.fill();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Cheap hash noise for grime.
function hash(a, b, c) {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

function tint(geo, cellName, dirty) {
  const [cx, cy, cw, ch] = CELL[cellName];
  const inset = 4;
  const u0 = (cx + inset) / ATLAS, u1 = (cx + cw - inset) / ATLAS;
  const v1 = 1 - (cy + inset) / ATLAS, v0 = 1 - (cy + ch - inset) / ATLAS;
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
    let f = 1, r = 1, gg = 1, b = 1;
    if (dirty) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const low = Math.min(1, Math.max(0, y / 0.3));
      f = (0.55 + 0.45 * low) * (0.86 + 0.14 * hash(Math.round(x * 90), Math.round(y * 90), Math.round(z * 90)));
      r = f; gg = f * 0.94; b = f * 0.86;
    }
    col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return geo;
}

const fur = [], hard = [];

// Add an ellipsoid. c centre, r radii, e euler rotation, parent matrix optional.
function ell(list, cell, c, r, e, seg, parent, dirty = true) {
  const g = new THREE.SphereGeometry(1, seg[0], seg[1]);
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...c),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...e)),
    new THREE.Vector3(...r)
  );
  if (parent) m.premultiply(parent);
  g.applyMatrix4(m);
  list.push(tint(g, cell, dirty));
}

function box(list, cell, c, s, e, parent) {
  const g = new THREE.BoxGeometry(...s);
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...c),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...e)),
    new THREE.Vector3(1, 1, 1)
  );
  if (parent) m.premultiply(parent);
  g.applyMatrix4(m);
  list.push(tint(g, cell, false));
}

export default function make() {
  const group = new THREE.Group();
  const tex = drawAtlas();

  const BODY = { c: [0, 0.122, 0], r: [0.108, 0.122, 0.095] };

  // Body, a little pear shaped.
  ell(fur, "fur", BODY.c, BODY.r, [0, 0, 0], [12, 8]);

  // Legs sit forward and splay a little. Feet pads face front.
  for (const s of [-1, 1]) {
    ell(fur, "fur", [s * 0.068, 0.045, 0.098], [0.046, 0.045, 0.072], [0, s * 0.2, 0], [8, 6]);
    ell(fur, "pad", [s * 0.068 + s * 0.014, 0.05, 0.166], [0.03, 0.034, 0.008], [0.1, s * 0.2, 0], [6, 4]);
  }

  // Arms, one hangs, one rests forward.
  ell(fur, "fur", [0.106, 0.172, 0.03], [0.036, 0.062, 0.036], [-0.35, 0, 0.22], [8, 6]);
  ell(fur, "fur", [-0.106, 0.172, 0.03], [0.036, 0.062, 0.036], [-0.5, 0, -0.22], [8, 6]);
  // Stuffing tuft poking out at a split seam on the left arm.
  ell(fur, "stuff", [-0.13, 0.15, 0.05], [0.018, 0.015, 0.015], [0, 0, 0], [6, 4], null, false);
  ell(fur, "stuff", [-0.14, 0.166, 0.044], [0.014, 0.012, 0.012], [0, 0, 0], [6, 4], null, false);

  // Sewn-on belly patch, projected on the body so it sits flush.
  {
    const g = new THREE.PlaneGeometry(1, 1, 4, 4);
    const p = g.attributes.position;
    const [cx, cy, cz] = BODY.c, [rx, ry, rz] = BODY.r;
    for (let i = 0; i < p.count; i++) {
      const th = 0.28 + p.getX(i) * 0.62, ph = -0.12 + p.getY(i) * 0.7;
      const k = 1.025;
      p.setXYZ(i,
        cx + rx * k * Math.sin(th) * Math.cos(ph),
        cy + ry * k * Math.sin(ph),
        cz + rz * k * Math.cos(th) * Math.cos(ph));
    }
    g.computeVertexNormals();
    fur.push(tint(g, "patch", false));
  }

  // Neck bow, faded ribbon.
  ell(fur, "ribbon", [0, 0.205, 0.069], [0.013, 0.012, 0.012], [0, 0, 0], [6, 4], null, false);
  for (const s of [-1, 1]) {
    ell(fur, "ribbon", [s * 0.022, 0.205, 0.066], [0.027, 0.017, 0.008], [0, -s * 0.2, s * 0.15], [8, 4], null, false);
  }

  // Head group: tilted a little on the neck.
  const pivot = new THREE.Vector3(0, 0.215, 0.02);
  const hm = new THREE.Matrix4()
    .makeTranslation(pivot.x, pivot.y, pivot.z)
    .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.05, -0.2, 0.12)))
    .multiply(new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z));

  ell(fur, "fur", [0, 0.285, 0.02], [0.085, 0.075, 0.075], [0, 0, 0], [14, 9], hm);
  ell(fur, "fur", [0, 0.263, 0.083], [0.04, 0.032, 0.036], [0, 0, 0], [8, 6], hm);

  // Ears: right one perky, left one smaller and drooping.
  ell(fur, "fur", [0.055, 0.334, 0.0], [0.03, 0.03, 0.016], [0, 0.4, 0], [8, 5], hm);
  ell(fur, "pad", [0.056, 0.334, 0.011], [0.019, 0.019, 0.008], [0, 0.4, 0], [6, 4], hm, false);
  ell(fur, "fur", [-0.057, 0.328, 0.0], [0.026, 0.03, 0.016], [0, -0.4, 0.45], [8, 5], hm);
  ell(fur, "pad", [-0.056, 0.327, 0.011], [0.016, 0.019, 0.008], [0, -0.4, 0.45], [6, 4], hm, false);

  // Nose and mouth stitching.
  ell(hard, "black", [0, 0.273, 0.113], [0.015, 0.011, 0.011], [0, 0, 0], [6, 4], hm, false);
  box(hard, "black", [0, 0.256, 0.1165], [0.003, 0.02, 0.004], [0, 0, 0], hm);
  box(hard, "black", [0.0085, 0.246, 0.112], [0.003, 0.016, 0.004], [0, -0.3, 1.0], hm);
  box(hard, "black", [-0.0085, 0.246, 0.112], [0.003, 0.016, 0.004], [0, 0.3, -1.0], hm);

  // Eyes: left button, right one lost, stitched over with an X.
  ell(hard, "black", [0.034, 0.31, 0.082], [0.011, 0.011, 0.008], [0, 0.4, 0], [6, 4], hm, false);
  ell(hard, "black", [-0.034, 0.31, 0.082], [0.014, 0.014, 0.004], [0, -0.4, 0], [6, 4], hm, false);
  box(fur, "stuff", [-0.034, 0.31, 0.087], [0.036, 0.005, 0.003], [0, -0.4, 0.8], hm);
  box(fur, "stuff", [-0.034, 0.31, 0.087], [0.036, 0.005, 0.003], [0, -0.4, -0.8], hm);

  const furMat = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 1, metalness: 0 });
  const hardMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, metalness: 0 });

  const fm = new THREE.Mesh(mergeGeometries(fur.map(g => (g.index ? g.toNonIndexed() : g))), furMat);
  fm.name = "bear";
  const hm2 = new THREE.Mesh(mergeGeometries(hard.map(g => (g.index ? g.toNonIndexed() : g))), hardMat);
  hm2.name = "bear-hard";
  group.add(fm, hm2);
  group.name = "teddy bear";
  return group;
}
