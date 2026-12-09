import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Worn-out sitting teddy bear: one ear chewed, one eye gone (stitched over), a patch, a split seam with stuffing.
const S = 512;
const CELLS = {
  fur: [0, 0, 256, 256],
  light: [256, 0, 256, 256],
  dark: [0, 256, 128, 128],
  scar: [128, 256, 128, 128],
  patch: [256, 256, 256, 256],
};

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function drawTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const r = rng(7);
  const furCell = (x0, y0, w, h, base, hi, lo, dirt) => {
    g.save();
    g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    g.fillStyle = base; g.fillRect(x0, y0, w, h);
    // soft wrapped mottling so the cell tiles
    for (let i = 0; i < 40; i++) {
      const x = x0 + r() * w, y = y0 + r() * h, rad = 14 + r() * 34;
      const col = r() < 0.5 ? hi : lo;
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
        gr.addColorStop(0, col + "55"); gr.addColorStop(1, col + "00");
        g.fillStyle = gr; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
      }
    }
    // short fur strokes
    for (let i = 0; i < 1800; i++) {
      const x = x0 + r() * w, y = y0 + r() * h, a = 1.2 + (r() - 0.5) * 0.9, l = 4 + r() * 6;
      g.strokeStyle = (r() < 0.5 ? hi : lo) + (r() < 0.5 ? "66" : "44");
      g.lineWidth = 1;
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); g.stroke();
      }
    }
    // grime blotches
    for (let i = 0; i < dirt; i++) {
      const x = x0 + r() * w, y = y0 + r() * h, rad = 10 + r() * 30;
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        const gr = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
        gr.addColorStop(0, "#2a1e1488"); gr.addColorStop(1, "#2a1e1400");
        g.fillStyle = gr; g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
      }
    }
    g.restore();
  };
  furCell(...CELLS.fur, "#8e5e38", "#b58656", "#5a3a20", 14);
  furCell(...CELLS.light, "#c4a478", "#e0c698", "#8a6c48", 10);
  // dark (nose, eye, mouth)
  const [dx, dy, dw, dh] = CELLS.dark;
  g.fillStyle = "#1b1310"; g.fillRect(dx, dy, dw, dh);
  const dg = g.createRadialGradient(dx + 50, dy + 40, 2, dx + 64, dy + 64, 70);
  dg.addColorStop(0, "#4a3c36"); dg.addColorStop(1, "#1b131000");
  g.fillStyle = dg; g.fillRect(dx, dy, dw, dh);
  // scar: fur with black X stitches over a missing eye
  const [sx, sy, sw, sh] = CELLS.scar;
  furCell(sx, sy, sw, sh, "#7a4e2e", "#9a6c42", "#4a2e18", 6);
  g.strokeStyle = "#120d0a"; g.lineWidth = 7; g.lineCap = "round";
  g.beginPath(); g.moveTo(sx + 36, sy + 36); g.lineTo(sx + 92, sy + 92); g.moveTo(sx + 92, sy + 36); g.lineTo(sx + 36, sy + 92); g.stroke();
  // patch: faded red cloth with stitched border
  const [px, py, pw, ph] = CELLS.patch;
  g.fillStyle = "#8a3a2c"; g.fillRect(px, py, pw, ph);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = r() < 0.5 ? "#a04c3a55" : "#6a2a2055";
    g.fillRect(px + r() * pw, py + r() * ph, 6, 1.5);
  }
  g.strokeStyle = "#d8cdb0"; g.lineWidth = 5; g.setLineDash([14, 9]);
  g.beginPath(); g.arc(px + pw / 2, py + ph / 2, 96, 0, Math.PI * 2); g.stroke();
  g.setLineDash([]);
  g.strokeStyle = "#3a1812"; g.lineWidth = 3;
  g.beginPath(); g.arc(px + pw / 2, py + ph / 2, 60, 0.4, 2.6); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function remap(geo, cell) {
  const [x0, y0, w, h] = CELLS[cell], inset = 3;
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const cy = y0 + inset + (1 - uv.getY(i)) * (h - 2 * inset);
    uv.setXY(i, (x0 + inset + uv.getX(i) * (w - 2 * inset)) / S, 1 - cy / S);
  }
}

const noise = (v) => Math.sin(v.x * 9.1 + v.y * 5.3) * Math.sin(v.z * 8.3 + v.y * 4.1 + 1.3);
const parts = [];

// ellipsoid with lumps, optional deform on unit-sphere positions, then placed by matrix
function blob(cell, matrix, { w = 10, h = 6, lump = 0.04, deform } = {}) {
  const geo = new THREE.SphereGeometry(1, w, h);
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(1 + lump * noise(v));
    if (deform) deform(v);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  finish(geo, cell, matrix);
}
function finish(geo, cell, matrix) {
  remap(geo, cell);
  geo.applyMatrix4(matrix);
  const ng = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(ng.attributes)) if (!["position", "normal", "uv"].includes(k)) ng.deleteAttribute(k);
  parts.push(ng);
}
const M = (pos, quat, scl) => new THREE.Matrix4().compose(pos, quat || new THREE.Quaternion(), scl || new THREE.Vector3(1, 1, 1));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const qTo = (dir, axis = V(0, 1, 0)) => new THREE.Quaternion().setFromUnitVectors(axis, dir.clone().normalize());
const qE = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));

function disc(cell, matrix, seg = 8) {
  const geo = new THREE.CircleGeometry(1, seg);
  finish(geo, cell, matrix);
}

export default function make() {
  parts.length = 0;

  // ---- body (pear shaped, sits on its base)
  const bodyC = V(0, 0.113, 0), bodyR = V(0.098, 0.113, 0.088);
  blob("fur", M(bodyC, null, bodyR), {
    w: 12, h: 7,
    deform: (v) => { if (v.y < 0) { const k = 1 + 0.14 * -v.y; v.x *= k; v.z *= k; if (v.y < -0.8) v.y = -0.8; } },
  });
  const onBody = (dir, off = 1.004) => {
    const u = dir.clone().normalize();
    const pos = V(u.x * bodyR.x, u.y * bodyR.y, u.z * bodyR.z).multiplyScalar(off).add(bodyC);
    const n = V(u.x / bodyR.x, u.y / bodyR.y, u.z / bodyR.z).normalize();
    return { pos, q: qTo(n, V(0, 0, 1)) };
  };

  // ---- head (tilted, a bit forward)
  const headM = M(V(0.004, 0.292, 0.012), qE(0.1, 0.18, -0.13));
  const hm = (pos, quat, scl) => headM.clone().multiply(M(pos, quat, scl));
  blob("fur", hm(V(0, 0, 0), null, V(0.087, 0.079, 0.077)), { w: 11, h: 6, lump: 0.03 });
  // snout
  blob("light", hm(V(0, -0.024, 0.07), null, V(0.043, 0.033, 0.036)), { w: 9, h: 5, lump: 0.02 });
  // nose
  blob("dark", hm(V(0, -0.008, 0.104), null, V(0.016, 0.011, 0.011)), { w: 7, h: 4, lump: 0 });
  // mouth line
  {
    const g = new THREE.BoxGeometry(0.0028, 0.015, 0.003);
    finish(g, "dark", hm(V(0, -0.0285, 0.1055), qE(0.12, 0, 0)));
  }
  // eye (right side of bear present, left gone)
  blob("dark", hm(V(0.034, 0.016, 0.07), null, V(0.0105, 0.0105, 0.008)), { w: 6, h: 4, lump: 0 });
  disc("scar", hm(V(-0.034, 0.016, 0.0735), qE(0, -0.45, 0), V(0.0145, 0.0145, 1)), 8);
  // ears: intact one (bear's left = +x) with inner dome, chewed one (-x)
  const earA = (side, scl, rz, deform) => {
    const q = qE(0, side * 0.5, side * rz);
    const m = hm(V(side * 0.062, 0.064, -0.006), q, scl);
    blob("fur", m, { w: 8, h: 4, lump: 0.03, deform });
    return m;
  };
  const eL = earA(1, V(0.033, 0.033, 0.015), -0.3);
  const dome = eL.clone().multiply(M(V(0, 0, 0.78), null, V(0.62, 0.62, 0.26)));
  blob("light", dome, { w: 6, h: 3, lump: 0 });
  earA(-1, V(0.034, 0.03, 0.014), 0.55, (v) => { if (v.y > 0.2) v.y = 0.2 + (v.y - 0.2) * 0.2; if (v.x < -0.1 && v.y > 0) v.y *= 0.6; });

  // ---- legs: stubby, pointing forward and out, flat foot pads
  for (const s of [1, -1]) {
    const dir = V(s * 0.3, 0.22, 0.93).normalize();
    const R = V(0.044, 0.078, 0.041);
    const q = qTo(dir);
    const c = V(s * 0.08, 0.044, 0.09);
    blob("fur", M(c, q, R), { w: 8, h: 4, lump: 0.03, deform: (v) => { if (v.y > 0.72) v.y = 0.72; } });
    const g = new THREE.CircleGeometry(1, 8); g.rotateX(-Math.PI / 2);
    const cp = c.clone().add(dir.clone().multiplyScalar(R.y * 0.72));
    finish(g, "light", M(cp, q, V(R.x * 0.694, 1, R.z * 0.694)));
  }

  // ---- arms: one hanging, one reaching out
  {
    const sh = V(0.1, 0.178, 0.014);
    const dir = V(0.33, -0.85, 0.4).normalize();
    blob("fur", M(sh.clone().add(dir.clone().multiplyScalar(0.05)), qTo(dir), V(0.031, 0.062, 0.033)), { w: 8, h: 4, lump: 0.03 });
    const sh2 = V(-0.082, 0.18, 0.012);
    const dir2 = V(-0.5, -0.35, 0.78).normalize();
    blob("fur", M(sh2.clone().add(dir2.clone().multiplyScalar(0.04)), qTo(dir2), V(0.032, 0.064, 0.034)), { w: 8, h: 4, lump: 0.03 });
  }

  // ---- damage on the belly: red patch, split seam with stuffing
  {
    const p = onBody(V(0.5, -0.15, 0.85));
    disc("patch", M(p.pos, p.q, V(0.03, 0.03, 1)), 10);
    const s = onBody(V(-0.3, 0.1, 0.95), 1.003);
    disc("dark", M(s.pos, s.q.clone().multiply(qE(0, 0, 0.5)), V(0.026, 0.005, 1)), 8);
    const base = s.pos.clone();
    for (const [dx, dy, dz, r] of [[-0.004, 0.003, 0.006, 0.014], [0.014, 0.004, 0.004, 0.011], [0.004, 0.012, 0.003, 0.01]]) {
      const geo = new THREE.IcosahedronGeometry(1, 0);
      const uvs = new Float32Array(geo.attributes.position.count * 2).fill(0.5);
      geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
      finish(geo, "light", M(base.clone().add(V(dx, dy, dz)), qE(dx * 90, dy * 80, 0), V(r, r * 0.8, r * 0.9)));
    }
  }

  // ---- merge, vertex colours: dirt near the ground, light noise
  const geo = mergeGeometries(parts, false);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    let k = 0.62 + 0.38 * THREE.MathUtils.smoothstep(v.y, 0.0, 0.11);
    k *= 0.93 + 0.07 * noise(v.clone().multiplyScalar(30));
    col[i * 3] = k; col[i * 3 + 1] = k * 0.98; col[i * 3 + 2] = k * 0.95;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshStandardMaterial({ map: drawTexture(), vertexColors: true, roughness: 0.95, metalness: 0 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "teddy bear";
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
