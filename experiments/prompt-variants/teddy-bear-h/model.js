import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Worn sitting teddy bear, about 0.42 m tall. One 512 px atlas:
// fur on the left three quarters, a plaid repair patch in the top-right corner.
const W = 512;
const FUR = [0, 0, 368, 512];      // pixel rect x, y, w, h (canvas, y down)
const PATCH = [384, 0, 128, 128];
const STUFF = [384, 128, 128, 128];

function rnd(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = W;
  const g = c.getContext("2d");
  const r = rnd(7);
  // fur base
  g.fillStyle = "#94683a";
  g.fillRect(0, 0, W, W);
  // fur strokes, wrapped horizontally inside the fur rect so it tiles around spheres
  const fw = FUR[2];
  for (let i = 0; i < 9000; i++) {
    const x = r() * fw, y = r() * W;
    const l = 6 + r() * 12, a = Math.PI / 2 + (r() - 0.5) * 0.9;
    const t = r();
    g.strokeStyle = t < 0.5 ? `rgba(${200 + r() * 30},${150 + r() * 30},${90 + r() * 30},0.35)`
                            : `rgba(${50 + r() * 30},${30 + r() * 20},${15 + r() * 15},0.35)`;
    g.lineWidth = 1 + r() * 1.5;
    for (const ox of [-fw, 0, fw]) {
      g.beginPath();
      g.moveTo(x + ox, y);
      g.lineTo(x + ox + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
  }
  // grime blotches and worn pale spots (clipped to fur rect)
  g.save();
  g.beginPath(); g.rect(FUR[0], FUR[1], FUR[2], FUR[3]); g.clip();
  for (let i = 0; i < 40; i++) {
    const x = r() * fw, y = r() * W, rad = 25 + r() * 70;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const dark = r() < 0.7;
    gr.addColorStop(0, dark ? "rgba(35,25,15,0.38)" : "rgba(210,180,130,0.25)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.restore();
  // plaid patch
  const [px, py, pw, ph] = PATCH;
  g.fillStyle = "#7a2f2a"; g.fillRect(px, py, pw, ph);
  g.fillStyle = "rgba(220,200,150,0.55)";
  for (let i = 8; i < pw; i += 24) { g.fillRect(px + i, py, 6, ph); g.fillRect(px, py + i, pw, 6); }
  g.fillStyle = "rgba(30,40,70,0.45)";
  for (let i = 0; i < pw; i += 24) { g.fillRect(px + i, py, 8, ph); }
  g.strokeStyle = "#d8cdb0"; g.lineWidth = 3; g.setLineDash([9, 7]);
  g.strokeRect(px + 7, py + 7, pw - 14, ph - 14);
  g.setLineDash([]);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = "rgba(30,20,10,0.12)";
    g.beginPath(); g.arc(px + r() * pw, py + r() * ph, 3 + r() * 6, 0, 7); g.fill();
  }
  // stuffing: dirty cream wadding
  g.fillStyle = "#e6d9b8"; g.fillRect(STUFF[0], STUFF[1], STUFF[2], STUFF[3]);
  for (let i = 0; i < 500; i++) {
    g.strokeStyle = r() < 0.5 ? "rgba(255,250,235,0.5)" : "rgba(150,125,90,0.35)";
    g.lineWidth = 1.5;
    const x = STUFF[0] + r() * 128, y = STUFF[1] + r() * 128, a = r() * 6.28;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function uvRect(geo, rect) {
  const [x, y, w, h] = rect;
  const u0 = x / W, u1 = (x + w) / W, v1 = 1 - y / W, v0 = 1 - (y + h) / W;
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  }
}

function hash3(x, y, z) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

export default function make() {
  const furList = [], hardList = [];
  const E = new THREE.Euler(), Q = new THREE.Quaternion(), M = new THREE.Matrix4();
  const V = new THREE.Vector3(), col = new THREE.Color();

  function mat(pos, rot, scale) {
    return new THREE.Matrix4().compose(
      new THREE.Vector3(...pos),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], "YXZ")),
      new THREE.Vector3(...scale));
  }

  // add(): geometry, local matrix, optional parent matrix, tint colour, kind
  function add(geo, local, parent, tint, kind = "fur", dirt = true, uv = FUR) {
    const g = geo.index ? geo : geo;
    const m = new THREE.Matrix4();
    if (parent) m.copy(parent);
    m.multiply(local);
    g.applyMatrix4(m);
    if (kind === "fur") uvRect(g, uv);
    const n = g.attributes.position.count, cols = new Float32Array(n * 3);
    col.set(tint);
    for (let i = 0; i < n; i++) {
      V.fromBufferAttribute(g.attributes.position, i);
      let k = 1;
      if (dirt) {
        k = 0.62 + 0.38 * THREE.MathUtils.smoothstep(V.y, 0.0, 0.3);   // darker near the ground
        k *= 0.82 + 0.18 * hash3(Math.round(V.x * 60), Math.round(V.y * 60), Math.round(V.z * 60));
        if (V.z < -0.05) k *= 0.9;
      }
      cols[i * 3] = col.r * k; cols[i * 3 + 1] = col.g * k; cols[i * 3 + 2] = col.b * k;
    }
    g.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    (kind === "fur" ? furList : hardList).push(g);
  }
  const sph = (w, h) => new THREE.SphereGeometry(1, w, h);

  // ---- body and limbs ----
  add(sph(10, 7), mat([0, 0.15, -0.01], [0.05, 0, 0], [0.12, 0.14, 0.105]), null, "#ffffff");
  // legs, splayed forward; soles face +Z
  for (const s of [-1, 1]) {
    const lm = mat([s * 0.095, 0.058, 0.115], [0, s * -0.22, 0], [0.058, 0.056, 0.088]);
    add(sph(8, 5), new THREE.Matrix4(), lm, "#ffffff");
    // foot pad
    add(sph(6, 3), mat([0, 0.002, 0.86], [0, 0, 0], [0.62, 0.55, 0.22]), lm, "#c9a373", "fur", true);
  }
  // arms hanging at the sides, tilted out and forward
  const armM = [];
  for (const s of [-1, 1]) {
    const am = mat([s * 0.128, 0.2, 0.035], [-0.55, 0, s * 0.3], [1, 1, 1]);
    armM.push(am);
    add(sph(8, 5), mat([0, -0.03, 0], [0, 0, 0], [0.046, 0.092, 0.046]), am, "#ffffff");
  }
  // torn seam on one arm: dark cavity and stuffing tufts
  {
    const am = armM[0];
    add(sph(6, 3), mat([0, -0.01, 0.040], [0, 0, 0], [0.011, 0.034, 0.008]), am, "#2a1a10", "fur", false);
    const tufts = [[0.0, 0.012, 0.050, 0.019], [0.012, -0.012, 0.048, 0.015], [-0.010, -0.030, 0.049, 0.014]];
    for (const [x, y, z, r] of tufts)
      add(sph(5, 3), mat([x, y, z], [0, 0.4, 0], [r, r * 0.8, r]), am, "#ffffff", "fur", false, STUFF);
  }

  // ---- head (tilted a little, like it is listening) ----
  const hp = [0, 0.255, 0];
  const headP = new THREE.Matrix4()
    .multiply(new THREE.Matrix4().makeTranslation(...hp))
    .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.04, -0.18, 0.1)))
    .multiply(new THREE.Matrix4().makeTranslation(-hp[0], -hp[1], -hp[2]));
  add(sph(12, 8), mat([0, 0.335, 0.015], [0, 0, 0], [0.108, 0.093, 0.098]), headP, "#ffffff");
  add(sph(8, 5), mat([0, 0.318, 0.095], [0.1, 0, 0], [0.052, 0.041, 0.047]), headP, "#d2ae7e");   // muzzle, paler
  add(sph(6, 4), mat([0, 0.343, 0.14], [0, 0, 0], [0.021, 0.015, 0.014]), headP, "#15100d", "hard", false); // nose
  // ears: left whole, right chewed and drooping
  add(sph(8, 4), mat([0.082, 0.405, 0.0], [0, 0.2, -0.3], [0.042, 0.042, 0.022]), headP, "#ffffff");
  add(sph(6, 3), mat([0.081, 0.403, 0.015], [0, 0.2, -0.3], [0.026, 0.026, 0.01]), headP, "#c9a06c", "fur", true);
  add(sph(8, 4), mat([-0.088, 0.392, -0.004], [0, -0.2, 0.75], [0.036, 0.031, 0.02]), headP, "#ffffff");
  add(sph(6, 3), mat([-0.085, 0.39, 0.01], [0, -0.2, 0.75], [0.02, 0.018, 0.009]), headP, "#c9a06c", "fur", true);
  // eyes: one black bead, one gone, replaced by a crossed thread stitch
  add(sph(6, 4), mat([0.047, 0.36, 0.088], [0, 0, 0], [0.015, 0.016, 0.012]), headP, "#050505", "hard", false);
  for (const a of [0.7, -0.7])
    add(new THREE.BoxGeometry(1, 1, 1), mat([-0.047, 0.36, 0.095], [0, -0.2, a], [0.034, 0.006, 0.006]), headP, "#1c1612", "hard", false);
  // mouth stitch under the nose
  add(new THREE.BoxGeometry(1, 1, 1), mat([0, 0.31, 0.139], [0.25, 0, 0], [0.004, 0.026, 0.004]), headP, "#1c1612", "hard", false);

  // ---- repair patch on the belly ----
  {
    const pg = new THREE.BoxGeometry(1, 1, 1);
    // box UVs are per face 0..1; the +Z face is what shows
    add(pg, mat([0.03, 0.13, 0.091], [-0.05, 0, 0.18], [0.07, 0.065, 0.01]), null, "#e0d5c0", "fur", true, PATCH);
  }

  // ---- merge ----
  const furGeo = mergeGeometries(furList.map(g => g.toNonIndexed ? g.toNonIndexed() : g), false);
  const hardGeo = mergeGeometries(hardList.map(g => g.toNonIndexed ? g.toNonIndexed() : g), false);

  const map = makeTexture();
  const fur = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.95, metalness: 0 });
  const hard = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.05 });

  const group = new THREE.Group();
  const a = new THREE.Mesh(furGeo, fur); a.name = "fur";
  const b = new THREE.Mesh(hardGeo, hard); b.name = "eyes-nose-thread";
  group.add(a, b);
  group.name = "teddy bear";
  return group;
}
