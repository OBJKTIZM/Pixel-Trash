import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Burger clamshell, lid ajar, a squashed burger left inside. Metres.

// ---- texture atlas (512): left half foam, top-right lid print, bottom-right inside + food swatches
function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // foam: dirty cream
  g.fillStyle = "#c4baa0";
  g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 2600; i++) {
    const v = 170 + rnd() * 50;
    g.fillStyle = `rgba(${v},${v - 6},${v - 22},0.35)`;
    g.fillRect(rnd() * 256, rnd() * 512, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  for (let i = 0; i < 8; i++) { // grime streaks
    const x = rnd() * 256;
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, "rgba(90,70,40,0)");
    gr.addColorStop(0.5, "rgba(90,70,40,0.1)");
    gr.addColorStop(1, "rgba(90,70,40,0)");
    g.fillStyle = gr;
    g.fillRect(x, 0, 2 + rnd() * 8, 512);
  }
  for (let i = 0; i < 40; i++) { // dark stains and grease
    g.fillStyle = `rgba(70,52,30,${0.08 + rnd() * 0.16})`;
    g.beginPath();
    g.ellipse(rnd() * 256, rnd() * 512, 3 + rnd() * 10, 2 + rnd() * 7, rnd() * 3, 0, 7);
    g.fill();
  }
  // lid print (top right 256x256): faded red band with invented name
  g.fillStyle = "#c8bea6";
  g.fillRect(256, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const v = 180 + rnd() * 40;
    g.fillStyle = `rgba(${v},${v - 6},${v - 22},0.35)`;
    g.fillRect(256 + rnd() * 256, rnd() * 256, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  g.fillStyle = "#a8402e";
  g.fillRect(256 + 30, 38, 196, 34);          // top band
  g.fillRect(256 + 30, 184, 196, 34);         // bottom band
  g.fillStyle = "#d9cfae";
  g.font = "bold 30px Impact, Arial Black, sans-serif";
  g.textAlign = "center";
  g.fillText("GRILL BARN", 256 + 128, 66);
  g.fillText("HOT & FRESH", 256 + 128, 212);
  // burger icon
  g.fillStyle = "#b9742e"; g.beginPath(); g.ellipse(384, 118, 56, 28, 0, Math.PI, 0); g.fill();
  g.fillStyle = "#5b3a22"; g.fillRect(328, 124, 112, 12);
  g.fillStyle = "#7a8f3a"; g.fillRect(324, 118, 120, 6);
  g.fillStyle = "#b9742e"; g.fillRect(328, 138, 112, 16);
  // wear on print
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(214,205,180,${0.4 + rnd() * 0.5})`;
    g.fillRect(256 + rnd() * 256, 30 + rnd() * 200, 1 + rnd() * 6, 1 + rnd() * 4);
  }
  g.fillStyle = "rgba(80,60,30,0.2)";
  g.beginPath(); g.ellipse(256 + 190, 150, 26, 16, 0.5, 0, 7); g.fill();
  // inside (bottom right left half, 256..384 x 256..512): greasy foam
  g.fillStyle = "#c9bfa4";
  g.fillRect(256, 256, 128, 256);
  for (let i = 0; i < 700; i++) {
    const v = 175 + rnd() * 40;
    g.fillStyle = `rgba(${v},${v - 8},${v - 28},0.4)`;
    g.fillRect(256 + rnd() * 128, 256 + rnd() * 256, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  for (let i = 0; i < 8; i++) {
    g.fillStyle = `rgba(120,80,30,${0.15 + rnd() * 0.2})`;
    g.beginPath(); g.ellipse(256 + rnd() * 128, 256 + rnd() * 256, 10 + rnd() * 24, 8 + rnd() * 16, rnd() * 3, 0, 7); g.fill();
  }
  // swatches (right quarter, 4 rows of 64 px starting at y 256)
  const sw = ["#b87a35", "#4d2f1c", "#6f8a34", "#c9922a"]; // bun, patty, lettuce, cheese
  sw.forEach((col, i) => {
    g.fillStyle = col; g.fillRect(384, 256 + i * 64, 128, 64);
    for (let k = 0; k < 300; k++) {
      g.fillStyle = `rgba(0,0,0,${rnd() * 0.18})`;
      g.fillRect(384 + rnd() * 128, 256 + i * 64 + rnd() * 64, 2, 2);
    }
  });
  g.fillStyle = "rgba(235,215,160,0.9)"; // sesame
  for (let k = 0; k < 40; k++) g.fillRect(384 + rnd() * 128, 256 + rnd() * 60, 3, 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---- geometry helpers
function ring(hw, hd, r, y) { // 12 points, rounded-rect with 3 pts per corner
  const pts = [];
  const cx = hw - r, cz = hd - r;
  const corners = [[cx, cz, 0], [-cx, cz, 90], [-cx, -cz, 180], [cx, -cz, 270]];
  for (const [ox, oz, a0] of corners)
    for (let k = 0; k < 3; k++) {
      const a = ((a0 + k * 45) * Math.PI) / 180;
      pts.push(new THREE.Vector3(ox + r * Math.cos(a), y, oz + r * Math.sin(a)));
    }
  return pts;
}
const uvFoam = (p) => [0.25 + (p.x + p.z * 0.7) * 1.5, 0.5 + p.y * 3 + (p.z - p.x * 0.5) * 1.4];
const uvIn = (p) => [0.5 + 0.125 + p.x * 0.8, 0.25 + p.z * 1.5 + p.y * 0.5];
const uvTop = (p) => [0.75 + p.x * 4.6, 0.75 - p.z * 4.6];
const sw = (i) => () => [0.875, 0.125 * 1 + (3 - i) * 0.125 + 0.0625 - 0.0625 + 0.0 + 0.0625 - 0.0625 + 0.0625 - 0.0625];
// swatch rows: i-th 64px band from top of bottom half -> v = 0.5 - (i+0.5)/8
const swatch = (i) => () => [0.875, 0.5 - (i + 0.5) / 8];

// dir: function(centroid, tri normal) > 0 means correct
function addStrip(list, A, B, dir, uv) {
  const n = A.length, pos = [], uvs = [], idx = [];
  for (const p of [...A, ...B]) { pos.push(p.x, p.y, p.z); uvs.push(...uv(p)); }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    idx.push(i, j, n + i, j, n + j, n + i);
  }
  list.push(finish(pos, uvs, idx, dir));
}
function addFan(list, R, dir, uv) {
  const n = R.length, pos = [], uvs = [], idx = [];
  const c = new THREE.Vector3();
  R.forEach((p) => c.add(p)); c.multiplyScalar(1 / n);
  for (const p of [...R, c]) { pos.push(p.x, p.y, p.z); uvs.push(...uv(p)); }
  for (let i = 0; i < n; i++) idx.push(i, (i + 1) % n, n);
  list.push(finish(pos, uvs, idx, dir));
}
function finish(pos, uvs, idx, dir) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  // orient: check first triangle against desired direction
  const P = (i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  const a = P(idx[0]), b = P(idx[1]), c = P(idx[2]);
  const nrm = b.clone().sub(a).cross(c.clone().sub(a));
  const cen = a.clone().add(b).add(c).multiplyScalar(1 / 3);
  if (dir(cen, nrm) < 0) {
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }
    g.setIndex(idx);
  }
  g.computeVertexNormals();
  return g;
}
const OUT = (c, n) => c.x * n.x + c.z * n.z;      // radial outward (centered on axis)
const IN = (c, n) => -(c.x * n.x + c.z * n.z);
const UP = (c, n) => n.y;
const DOWN = (c, n) => -n.y;

function deform(g, f) {
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return g;
}

export default function make() {
  const tex = makeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0, side: THREE.FrontSide });
  const root = new THREE.Group();
  const HW = 0.07;

  // ---------- base tray
  const bl = [];
  const B0 = ring(0.064, 0.064, 0.012, 0.0);
  const B1 = ring(HW, HW, 0.014, 0.04);
  const B1i = ring(0.0665, 0.0665, 0.011, 0.04);
  const B0i = ring(0.058, 0.058, 0.009, 0.006);
  addStrip(bl, B0, B1, OUT, uvFoam);
  addStrip(bl, B1, B1i, UP, uvFoam);
  addStrip(bl, B1i, B0i, IN, uvIn);
  addFan(bl, B0i, UP, uvIn);
  // torn rim near front-left
  const tear = (v) => {
    const d = Math.hypot(v.x + 0.07, v.z - 0.045);
    if (d < 0.05 && v.y > 0.03) v.y -= 0.026 * (1 - d / 0.05);
  };
  const baseGeo = deform(mergeGeometries(bl), tear);
  const base = new THREE.Mesh(baseGeo, mat);
  root.add(base);

  // ---------- hinge strip (back)
  const hinge = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.006, 0.014).translate(0, 0.043, -0.068), mat);
  // uv fix: box uv in 0..1 => foam region
  const hu = hinge.geometry.attributes.uv;
  for (let i = 0; i < hu.count; i++) hu.setXY(i, hu.getX(i) * 0.3 + 0.1, hu.getY(i) * 0.3 + 0.4);
  root.add(hinge);

  // ---------- lid (local origin at hinge, lid extends +z)
  const ll = [];
  const L0 = ring(HW, HW, 0.014, 0.0);
  const L1 = ring(0.067, 0.067, 0.016, 0.027);
  const L2 = ring(0.056, 0.056, 0.02, 0.04);
  const L3 = ring(0.045, 0.045, 0.02, 0.043);
  const L0i = ring(0.0665, 0.0665, 0.011, 0.0);
  const L1i = ring(0.0635, 0.0635, 0.013, 0.036);
  addStrip(ll, L0, L1, OUT, uvFoam);
  addStrip(ll, L1, L2, OUT, uvFoam);
  addStrip(ll, L2, L3, UP, uvTop);
  addFan(ll, L3, UP, uvTop);
  addStrip(ll, L0, L1i, IN, uvIn);
  addFan(ll, L1i, DOWN, uvIn);
  // dent in lid, front-right corner
  const dent = (v) => {
    const d = Math.hypot(v.x - 0.05, v.z - 0.045);
    if (d < 0.05 && v.y > 0.02) v.y -= 0.02 * Math.pow(1 - d / 0.05, 1.0);
  };
  const lidGeo = deform(mergeGeometries(ll), dent).translate(0, 0, 0.07);
  // latch tab on lid front
  const tab = new THREE.BoxGeometry(0.03, 0.02, 0.004).translate(0, -0.006, 0.142);
  const tu = tab.attributes.uv;
  for (let i = 0; i < tu.count; i++) tu.setXY(i, tu.getX(i) * 0.2 + 0.05, tu.getY(i) * 0.2 + 0.3);
  const lid = new THREE.Group();
  lid.add(new THREE.Mesh(lidGeo, mat));
  lid.add(new THREE.Mesh(tab, mat));
  lid.position.set(0, 0.04, -0.07);
  lid.rotation.x = -0.33;
  root.add(lid);

  // ---------- burger left inside
  const bg = [];
  const oct = (r, y, ox = 0, oz = 0, n = 6) => {
    const a = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2 + 0.2;
      a.push(new THREE.Vector3(ox + r * Math.cos(t), y, oz + r * Math.sin(t)));
    }
    return a;
  };
  const bb = [oct(0.04, 0.006, -0.004, 0), oct(0.043, 0.017, -0.004, 0)];
  addStrip(bg, bb[0], bb[1], OUT2(-0.004, 0), swatch(0));
  addFan(bg, bb[1], UP, swatch(0));
  const pat = [oct(0.045, 0.017, -0.004, 0), oct(0.046, 0.025, -0.004, 0)];
  addStrip(bg, pat[0], pat[1], OUT2(-0.004, 0), swatch(1));
  addFan(bg, pat[1], UP, swatch(1));
  const crown = [oct(0.042, 0.028, 0.012, 0.012), oct(0.026, 0.044, 0.012, 0.012)];
  addStrip(bg, crown[0], crown[1], OUT2(0.012, 0.012), swatch(0));
  addFan(bg, crown[1], UP, swatch(0));
  const burgerGeo = mergeGeometries(bg);
  const burger = new THREE.Mesh(burgerGeo, mat);
  burger.position.y = 0.0;
  root.add(burger);
  root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  return root;
}
function OUT2(ox, oz) { return (c, n) => (c.x - ox) * n.x + (c.z - oz) * n.z; }
