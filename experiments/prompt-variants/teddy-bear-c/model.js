import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Sitting, worn teddy bear, about 0.36 m tall. One material, one 512 px atlas.
// Atlas regions (pixels, y down): fur 0-384 x 0-384, dark 384-512 x 0-128,
// light 384-512 x 128-256, stuffing 384-512 x 256-384, patch 0-128 x 384-512.
const S = 512;
const R = {
  fur: [0, 0, 384, 384],
  dark: [392, 8, 504, 120],
  light: [392, 136, 504, 248],
  stuff: [392, 264, 504, 376],
  patch: [8, 392, 120, 504],
};

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const r = rng(7);
  g.fillStyle = "#4a3a2c";
  g.fillRect(0, 0, S, S);

  // fur: faded tan, with fibre flecks
  g.fillStyle = "#a07c52";
  g.fillRect(0, 0, 384, 384);
  for (let i = 0; i < 5000; i++) {
    const x = r() * 384, y = r() * 384, l = 3 + r() * 6, a = r() * Math.PI;
    const t = r();
    g.strokeStyle = t < 0.4 ? "rgba(70,48,28,0.35)" : t < 0.8 ? "rgba(200,164,116,0.4)" : "rgba(235,215,180,0.35)";
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // grime blotches and a damp stain
  for (let i = 0; i < 26; i++) {
    const x = r() * 384, y = r() * 384, rad = 14 + r() * 40;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, "rgba(50,34,20,0.38)"); gr.addColorStop(1, "rgba(50,34,20,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 6; i++) {
    const x = r() * 384, y = r() * 384, rad = 30 + r() * 40;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, "rgba(110,120,60,0.28)"); gr.addColorStop(1, "rgba(110,120,60,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // bald, rubbed patches
  for (let i = 0; i < 6; i++) {
    const x = r() * 384, y = r() * 384, rad = 10 + r() * 16;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, "rgba(176,150,112,0.8)"); gr.addColorStop(1, "rgba(176,150,112,0)");
    g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  const flat = (rect, col) => { g.fillStyle = col; g.fillRect(rect[0], rect[1], rect[2] - rect[0], rect[3] - rect[1]); };
  flat(R.dark, "#1c1410");
  // shine spot on the dark region (used by the eye)
  g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(R.dark[0] + 70, R.dark[1] + 20, 18, 18);
  flat(R.light, "#cdb18a");
  for (let i = 0; i < 400; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(120,90,60,0.3)" : "rgba(240,225,200,0.3)";
    g.fillRect(R.light[0] + r() * 112, R.light[1] + r() * 112, 2, 2);
  }
  flat(R.stuff, "#d9d3c4");
  for (let i = 0; i < 300; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(150,140,120,0.35)" : "rgba(255,255,250,0.5)";
    g.fillRect(R.stuff[0] + r() * 112, R.stuff[1] + r() * 112, 3, 2);
  }
  flat(R.patch, "#7a3b34");
  g.strokeStyle = "rgba(230,210,170,0.8)"; g.lineWidth = 2; g.setLineDash([6, 5]);
  g.strokeRect(R.patch[0] + 10, R.patch[1] + 10, 92, 92);
  g.setLineDash([]);
  for (let i = 0; i < 300; i++) {
    g.fillStyle = "rgba(40,20,20,0.22)";
    g.fillRect(R.patch[0] + r() * 112, R.patch[1] + r() * 112, 2, 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Remap a geometry's UVs into an atlas region.
function toRegion(geo, rect) {
  const uv = geo.attributes.uv;
  const u0 = rect[0] / S, u1 = rect[2] / S, v0 = 1 - rect[3] / S, v1 = 1 - rect[1] / S;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  }
  return geo;
}

function ball(rx, ry, rz, pos, rot, rect, w = 10, h = 7) {
  const g = new THREE.SphereGeometry(1, w, h);
  g.scale(rx, ry, rz);
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...pos),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
    new THREE.Vector3(1, 1, 1)
  );
  g.applyMatrix4(m);
  return toRegion(g, rect);
}

export default function make() {
  const parts = [];
  const add = (...a) => parts.push(ball(...a));

  // body: pear shape, slumped forward a little
  add(0.1, 0.115, 0.092, [0, 0.145, -0.005], [0.08, 0, 0], R.fur, 12, 8);
  // belly patch of lighter, worn fur
  add(0.062, 0.07, 0.04, [0, 0.14, 0.062], [0.05, 0, 0], R.light, 8, 6);

  // head, tilted a little to one side
  add(0.088, 0.08, 0.082, [0.004, 0.292, 0.012], [0.06, 0, -0.07], R.fur, 12, 8);
  // snout and nose
  add(0.04, 0.032, 0.036, [0.006, 0.273, 0.081], [0.1, 0, -0.07], R.light, 8, 6);
  add(0.015, 0.011, 0.011, [0.007, 0.286, 0.113], [0, 0, 0], R.dark, 6, 4);
  // ears (one is bent over, the other upright)
  add(0.03, 0.03, 0.017, [-0.066, 0.352, 0.0], [0, 0, 0.2], R.fur, 8, 5);
  add(0.017, 0.017, 0.008, [-0.066, 0.352, 0.011], [0, 0, 0.2], R.light, 6, 4);
  add(0.03, 0.03, 0.017, [0.075, 0.347, -0.005], [0, 0.15, -0.5], R.fur, 8, 5);
  add(0.017, 0.017, 0.008, [0.075, 0.347, 0.006], [0, 0.15, -0.5], R.light, 6, 4);
  // eye: one left, one gone (dark socket only)
  add(0.011, 0.011, 0.007, [-0.03, 0.304, 0.084], [0, 0, 0], R.dark, 6, 4);
  add(0.012, 0.012, 0.004, [0.042, 0.298, 0.078], [0, 0, 0], R.dark, 5, 3);

  // arms, one hanging, one resting forward
  add(0.036, 0.075, 0.04, [-0.118, 0.18, 0.02], [0.2, 0, 0.35], R.fur, 8, 6);
  add(0.036, 0.075, 0.04, [0.12, 0.17, 0.045], [-0.5, 0, -0.5], R.fur, 8, 6);
  // legs sticking forward, with foot pads
  add(0.05, 0.05, 0.075, [-0.075, 0.05, 0.075], [0, 0.18, 0], R.fur, 10, 6);
  add(0.05, 0.05, 0.075, [0.075, 0.05, 0.075], [0, -0.18, 0], R.fur, 10, 6);
  add(0.036, 0.004, 0.044, [-0.083, 0.05, 0.146], [-1.45, 0.18, 0], R.light, 8, 3);
  add(0.036, 0.004, 0.044, [0.083, 0.05, 0.146], [-1.45, -0.18, 0], R.light, 8, 3);
  // stubby tail
  add(0.025, 0.025, 0.025, [0, 0.06, -0.098], [0, 0, 0], R.fur, 6, 4);

  // a sewn-on patch on the left of the belly
  add(0.034, 0.034, 0.006, [-0.078, 0.097, 0.088], [-1.35, 0, 0.3], R.patch, 4, 2);
  // torn seam on the right flank, stuffing pushing out
  add(0.03, 0.024, 0.022, [0.066, 0.1, 0.082], [0, 0.3, 0.3], R.stuff, 7, 5);
  add(0.018, 0.016, 0.014, [0.052, 0.12, 0.094], [0, 0, 0], R.stuff, 6, 4);
  // thread bits at the missing eye
  add(0.002, 0.014, 0.002, [0.04, 0.3, 0.086], [0, 0, 0.5], R.dark, 4, 2);
  add(0.002, 0.014, 0.002, [0.044, 0.3, 0.086], [0, 0, -0.6], R.dark, 4, 2);

  const geo = mergeGeometries(parts, false);
  geo.computeBoundingBox();
  // drop so the lowest point rests on the ground
  geo.translate(0, -geo.boundingBox.min.y, 0);

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.95,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "teddy-bear";
  const group = new THREE.Group();
  group.name = "teddy-bear";
  group.add(mesh);
  return group;
}
