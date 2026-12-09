import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Abandoned teddy bear, sitting, about 0.31 m tall. Y up, origin on the ground
// under the middle, front faces +Z. One mesh, one 1024 px atlas, one material.

const W = 1024;
// atlas cells in pixels: x, y, w, h (y down)
const CELL = {
  fur: [0, 0, 512, 512],
  fabric: [512, 0, 256, 256],
  dark: [768, 0, 256, 256],
  patch: [512, 256, 256, 256],
  stuff: [768, 256, 256, 256],
  ear: [0, 512, 256, 256],
};

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = W;
  const g = c.getContext("2d");
  const r = rng(7);
  g.fillStyle = "#222";
  g.fillRect(0, 0, W, W);

  // fur: faded honey brown, strokes, dirt that gathers low (v end of the cell)
  const [fx, fy, fw, fh] = CELL.fur;
  g.fillStyle = "#8c6a42";
  g.fillRect(fx, fy, fw, fh);
  for (let i = 0; i < 9000; i++) {
    const x = fx + r() * fw, y = fy + r() * fh;
    const l = 55 + r() * 25, a = 0.18 + r() * 0.2;
    g.strokeStyle = r() < 0.5 ? `hsla(32,38%,${l - 14}%,${a})` : `hsla(36,34%,${l + 4}%,${a})`;
    g.lineWidth = 1 + r() * 1.5;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 6, y + 5 + r() * 9);
    g.stroke();
  }
  // grime blotches, darker toward the bottom of the cell
  for (let i = 0; i < 70; i++) {
    const x = fx + r() * fw, y = fy + Math.pow(r(), 0.6) * fh;
    const rad = 14 + r() * 50;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const a = 0.1 + 0.22 * (y - fy) / fh;
    gr.addColorStop(0, `rgba(40,30,22,${a})`);
    gr.addColorStop(1, "rgba(40,30,22,0)");
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // a pale, dried water stain and a rusty smear
  let gr = g.createRadialGradient(fx + 330, fy + 190, 10, fx + 330, fy + 190, 70);
  gr.addColorStop(0, "rgba(190,170,130,0.0)");
  gr.addColorStop(0.8, "rgba(190,170,130,0.35)");
  gr.addColorStop(1, "rgba(190,170,130,0)");
  g.fillStyle = gr;
  g.fillRect(fx + 250, fy + 110, 160, 160);
  gr = g.createRadialGradient(fx + 120, fy + 330, 0, fx + 120, fy + 330, 55);
  gr.addColorStop(0, "rgba(110,50,24,0.5)");
  gr.addColorStop(1, "rgba(110,50,24,0)");
  g.fillStyle = gr;
  g.fillRect(fx + 60, fy + 270, 120, 120);

  // fabric: muzzle and paw pads, paler and rubbed grey-tan
  const [ax, ay, aw, ah] = CELL.fabric;
  g.fillStyle = "#b39a76";
  g.fillRect(ax, ay, aw, ah);
  for (let i = 0; i < 1500; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "80,66,48" : "210,195,165"},${0.1 + r() * 0.15})`;
    g.fillRect(ax + r() * aw, ay + r() * ah, 2, 2 + r() * 4);
  }
  for (let i = 0; i < 12; i++) {
    const x = ax + r() * aw, y = ay + r() * ah, rad = 20 + r() * 30;
    const q = g.createRadialGradient(x, y, 0, x, y, rad);
    q.addColorStop(0, "rgba(50,40,30,0.3)");
    q.addColorStop(1, "rgba(50,40,30,0)");
    g.fillStyle = q;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  // dark: nose, eyes, mouth, thread
  const [dx, dy, dw, dh] = CELL.dark;
  g.fillStyle = "#16120f";
  g.fillRect(dx, dy, dw, dh);
  g.fillStyle = "rgba(255,255,255,0.12)";
  g.fillRect(dx + 100, dy + 60, 50, 30);

  // patch: faded blue plaid, stitched edge
  const [px, py, pw, ph] = CELL.patch;
  g.fillStyle = "#4d6578";
  g.fillRect(px, py, pw, ph);
  g.fillStyle = "rgba(210,220,225,0.45)";
  for (let i = 0; i < pw; i += 48) {
    g.fillRect(px + i, py, 14, ph);
    g.fillRect(px, py + i, pw, 14);
  }
  g.fillStyle = "rgba(20,25,35,0.35)";
  for (let i = 24; i < pw; i += 48) g.fillRect(px + i, py, 6, ph);
  g.strokeStyle = "#2a2018";
  g.lineWidth = 4;
  g.setLineDash([14, 10]);
  g.strokeRect(px + 22, py + 22, pw - 44, ph - 44);
  g.setLineDash([]);
  g.fillStyle = "rgba(60,45,30,0.25)";
  g.fillRect(px, py, pw, ph);

  // stuffing: dingy off-white wadding
  const [sx, sy, sw, sh] = CELL.stuff;
  g.fillStyle = "#d8d0bc";
  g.fillRect(sx, sy, sw, sh);
  for (let i = 0; i < 500; i++) {
    g.strokeStyle = `rgba(${r() < 0.5 ? "150,140,120" : "245,240,225"},0.5)`;
    g.lineWidth = 1.5;
    const x = sx + r() * sw, y = sy + r() * sh;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 24, y + (r() - 0.5) * 24);
    g.stroke();
  }

  // inner ear: dusty pink fabric
  const [ex, ey, ew, eh] = CELL.ear;
  g.fillStyle = "#a9776b";
  g.fillRect(ex, ey, ew, eh);
  for (let i = 0; i < 800; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "70,45,40" : "220,180,170"},0.18)`;
    g.fillRect(ex + r() * ew, ey + r() * eh, 2, 3);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function hash3(x, y, z) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

function remapUV(geo, cell) {
  const [x, y, w, h] = CELL[cell];
  const pad = 10;
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (x + pad + u * (w - 2 * pad)) / W, 1 - (y + h - pad - v * (h - 2 * pad)) / W);
  }
}

function mat(pos = [0, 0, 0], rot = [0, 0, 0]) {
  const m = new THREE.Matrix4();
  m.compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot, "YXZ")), new THREE.Vector3(1, 1, 1));
  return m;
}

const parts = [];

// ellipsoid with a little lumpiness, in a cell of the atlas
function blob(radii, seg, cell, m, jit = 0.03) {
  const g = new THREE.SphereGeometry(1, seg[0], seg[1]);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + jit * (hash3(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50)) - 0.5) * 2;
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.scale(...radii);
  remapUV(g, cell);
  g.applyMatrix4(m);
  parts.push(g);
}

function bar(size, cell, m) {
  const g = new THREE.BoxGeometry(...size);
  remapUV(g, cell);
  g.applyMatrix4(m);
  parts.push(g);
}

export default function make() {
  const I = (a, b) => a.clone().multiply(b);

  // torso, slumping slightly forward
  blob([0.088, 0.1, 0.082], [12, 8], "fur", mat([0, 0.1, -0.004], [0.12, 0, 0]));

  blob([0.022, 0.022, 0.02], [6, 4], "fur", mat([0, 0.04, -0.082]));

  // head, tilted to one side
  const head = mat([0.008, 0.236, 0.02], [0.05, -0.1, 0.13]);
  blob([0.08, 0.071, 0.072], [12, 8], "fur", head);
  // muzzle, nose, mouth
  blob([0.035, 0.027, 0.03], [8, 5], "fabric", I(head, mat([0, -0.02, 0.056])), 0.02);
  blob([0.0135, 0.0095, 0.009], [6, 4], "dark", I(head, mat([0, -0.004, 0.085])), 0);
  bar([0.003, 0.016, 0.003], "dark", I(head, mat([0, -0.022, 0.083])));
  bar([0.016, 0.003, 0.003], "dark", I(head, mat([-0.007, -0.03, 0.082], [0, 0, 0.35])));
  bar([0.016, 0.003, 0.003], "dark", I(head, mat([0.007, -0.03, 0.082], [0, 0, -0.35])));
  // eyes: left intact, right missing (empty socket, crossed thread, button hanging)
  blob([0.009, 0.0095, 0.006], [6, 4], "dark", I(head, mat([-0.031, 0.018, 0.061])), 0);
  bar([0.02, 0.0025, 0.002], "dark", I(head, mat([0.031, 0.018, 0.067], [0, 0, 0.7])));
  bar([0.02, 0.0025, 0.002], "dark", I(head, mat([0.031, 0.018, 0.067], [0, 0, -0.7])));
  bar([0.0018, 0.032, 0.0018], "dark", I(head, mat([0.04, 0.0, 0.066], [0, 0, 0.1])));
  {
    const g = new THREE.CylinderGeometry(0.0085, 0.0085, 0.004, 8);
    g.rotateX(Math.PI / 2);
    remapUV(g, "dark");
    g.applyMatrix4(I(head, mat([0.043, -0.02, 0.066], [0.3, 0, 0.2])));
    parts.push(g);
  }
  // ears: left upright, right flopped and smaller
  const earL = I(head, mat([-0.058, 0.057, -0.006], [0, -0.25, 0.5]));
  blob([0.03, 0.03, 0.014], [8, 5], "fur", earL, 0.04);
  blob([0.019, 0.019, 0.006], [6, 3], "ear", I(earL, mat([0, 0, 0.011])), 0.02);
  const earR = I(head, mat([0.06, 0.05, -0.008], [0.1, 0.25, -1.15]));
  blob([0.026, 0.026, 0.013], [8, 5], "fur", earR, 0.04);
  blob([0.016, 0.016, 0.006], [6, 3], "ear", I(earR, mat([0, 0, 0.01])), 0.02);

  // arms: left hangs by the side, right slumped forward on the leg
  const armL = mat([-0.093, 0.125, 0.01], [-0.15, 0, -0.38]);
  blob([0.033, 0.06, 0.035], [9, 6], "fur", armL);
  const armR = mat([0.092, 0.12, 0.025], [-0.65, 0, 0.3]);
  blob([0.033, 0.06, 0.035], [9, 6], "fur", armR);

  // legs stretched forward, toes out, soles toward the viewer
  for (const s of [-1, 1]) {
    const leg = mat([s * 0.066, 0.043, 0.07], [-0.12, s * 0.28, 0]);
    blob([0.043, 0.042, 0.07], [9, 6], "fur", leg);
    blob([0.03, 0.03, 0.005], [8, 4], "fabric", I(leg, mat([0, 0.002, 0.068])), 0.01);
    // paw pad toes: three small bumps
    for (let k = -1; k <= 1; k++) {
      blob([0.009, 0.009, 0.004], [4, 3], "fabric", I(leg, mat([k * 0.017, 0.026, 0.067])), 0);
    }
    if (s < 0) {
      // sewn-on knee patch
      blob([0.03, 0.0055, 0.033], [8, 4], "patch", I(leg, mat([0.004, 0.038, 0.0], [0, 0.2, 0])), 0);
    }
  }

  // split seam on the right flank with stuffing coming out
  const rip = mat([0.066, 0.108, 0.048], [0, 1.0, 0.0]);
  blob([0.025, 0.004, 0.01], [6, 3], "dark", I(rip, mat([0, 0, 0], [0, 0, 0.2])), 0);
  const tuft = [
    [0.0, 0.008, 0.006, 0.019],
    [0.017, 0.016, 0.01, 0.015],
    [-0.016, 0.014, 0.011, 0.015],
    [0.004, 0.026, 0.017, 0.013],
  ];
  for (const [x, y, z, r] of tuft) {
    const g = new THREE.IcosahedronGeometry(1, 0);
    g.scale(r, r * 0.8, r);
    remapUV(g, "stuff");
    g.applyMatrix4(I(rip, mat([x, y, z + 0.004])));
    parts.push(g);
  }

  const merged = mergeGeometries(parts.map((g) => g.index ? g.toNonIndexed() : g));
  parts.length = 0;
  const material = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.95, metalness: 0 });
  const mesh = new THREE.Mesh(merged, material);
  mesh.name = "teddy bear";
  const group = new THREE.Group();
  group.name = "teddy bear e";
  group.add(mesh);
  return group;
}
