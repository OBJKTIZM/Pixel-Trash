import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Worn-out car battery, ~0.26 x 0.17 x 0.2 m. Front (long label side) faces +Z.
const S = 512;
const R = {
  case:  [0, 0, 256, 256],
  label: [256, 0, 256, 170],
  back:  [256, 170, 256, 170],
  top:   [0, 256, 256, 164],
  lead:  [256, 344, 64, 64],
  crust: [320, 344, 64, 64],
  strip: [384, 344, 64, 64],
  cap:   [448, 344, 64, 64],
  lug:   [0, 430, 64, 64],
};

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const speckle = (x, y, w, h, n, cols, size = 2) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(rnd() * cols.length) | 0];
      g.fillRect(x + rnd() * w, y + rnd() * h, 1 + rnd() * size, 1 + rnd() * size);
    }
  };
  g.fillStyle = "#222"; g.fillRect(0, 0, S, S);

  // case: dark grey-black polypropylene, grime, dust, light streaks
  let [x, y, w, h] = R.case;
  g.fillStyle = "#2c2e2d"; g.fillRect(x, y, w, h);
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "rgba(255,255,255,0.025)" : "rgba(0,0,0,0.06)"; g.fillRect(x + i * 16, y, 8, h); }
  speckle(x, y, w, h, 900, ["#343634", "#232423", "#3c3c37"], 2);
  let gr = g.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, "rgba(90,80,60,0.0)"); gr.addColorStop(1, "rgba(90,80,60,0.45)");
  g.fillStyle = gr; g.fillRect(x, y, w, h);
  // acid streaks running down
  for (let i = 0; i < 5; i++) {
    const sx = x + 20 + rnd() * 210;
    g.fillStyle = "rgba(190,200,170,0.28)";
    g.fillRect(sx, y, 3 + rnd() * 6, 60 + rnd() * 120);
  }

  // front label
  [x, y, w, h] = R.label;
  g.fillStyle = "#2c2e2d"; g.fillRect(x, y, w, h);
  g.fillStyle = "#d4b13a"; g.fillRect(x + 10, y + 10, w - 20, h - 20);
  g.fillStyle = "#1c2a55"; g.fillRect(x + 10, y + 10, w - 20, 52);
  g.fillStyle = "#e8e2c8"; g.font = "bold 34px sans-serif"; g.textBaseline = "middle";
  g.fillText("AMPERA", x + 22, y + 37);
  g.fillStyle = "#1a1a1a"; g.font = "bold 22px sans-serif";
  g.fillText("12V  540 CCA", x + 22, y + 90);
  g.font = "13px sans-serif"; g.fillText("HEAVY DUTY  -  SEALED", x + 22, y + 118);
  g.fillStyle = "#1a1a1a";
  for (let i = 0; i < 30; i++) g.fillRect(x + 22 + i * 5.4, y + 134, 1 + (i % 3), 18);
  // label wear: peeled corner, scratches, stains
  speckle(x, y, w, h, 500, ["#b89a30", "#c4a838", "#8a7a30"], 2);
  g.fillStyle = "#2c2e2d";
  g.beginPath(); g.moveTo(x + w - 10, y + 10); g.lineTo(x + w - 60, y + 10); g.lineTo(x + w - 40, y + 40); g.lineTo(x + w - 10, y + 52); g.fill();
  g.fillStyle = "rgba(210,220,190,0.45)";
  g.fillRect(x + 40, y + 62, 14, 100); g.fillRect(x + 150, y + 90, 9, 80);
  g.strokeStyle = "rgba(0,0,0,0.65)"; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(x + 120, y + 4); g.lineTo(x + 134, y + 50); g.lineTo(x + 124, y + 92); g.lineTo(x + 150, y + 140); g.lineTo(x + 140, y + 166); g.stroke();

  // back
  [x, y, w, h] = R.back;
  g.fillStyle = "#2c2e2d"; g.fillRect(x, y, w, h);
  speckle(x, y, w, h, 700, ["#343634", "#232423", "#3c3c37"], 2);
  g.fillStyle = "#7d7a66"; g.fillRect(x + 60, y + 50, 130, 40);
  g.fillStyle = "#2a2a2a"; g.font = "12px sans-serif"; g.fillText("AMPERA  LOT 0417", x + 70, y + 70);
  gr = g.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, "rgba(90,80,60,0)"); gr.addColorStop(1, "rgba(90,80,60,0.45)");
  g.fillStyle = gr; g.fillRect(x, y, w, h);

  // top cover: signs, dust, crust splash (front of the top is the bottom of this patch)
  [x, y, w, h] = R.top;
  g.fillStyle = "#34363a"; g.fillRect(x, y, w, h);
  speckle(x, y, w, h, 800, ["#3c3f43", "#2b2d30", "#4a4a44"], 2);
  g.fillStyle = "#d6d0b4"; g.font = "bold 38px sans-serif"; g.textBaseline = "middle";
  g.fillText("+", x + 72, y + 128); g.fillText("-", x + 160, y + 128);
  g.fillStyle = "rgba(205,225,200,0.5)";
  g.beginPath(); g.ellipse(x + 44, y + 122, 30, 20, 0.3, 0, 7); g.fill();
  g.fillStyle = "rgba(180,170,150,0.15)"; g.fillRect(x, y, w, h);

  // lead
  [x, y, w, h] = R.lead;
  g.fillStyle = "#7c7f84"; g.fillRect(x, y, w, h);
  speckle(x, y, w, h, 120, ["#9a9da2", "#5e6166", "#6d6a62"], 3);
  // crust
  [x, y, w, h] = R.crust;
  g.fillStyle = "#c9d8c8"; g.fillRect(x, y, w, h);
  speckle(x, y, w, h, 200, ["#e9efe4", "#7fb59a", "#4f9a85", "#a9c6b2"], 5);
  // strip
  [x, y, w, h] = R.strip;
  g.fillStyle = "#3a3c3a"; g.fillRect(x, y, w, h); speckle(x, y, w, h, 100, ["#4a4c4a", "#2a2b2a"], 3);
  // cap
  [x, y, w, h] = R.cap;
  g.fillStyle = "#b9a24a"; g.fillRect(x, y, w, h); speckle(x, y, w, h, 100, ["#d2bd62", "#8a7a30", "#6a5e28"], 3);
  g.fillStyle = "#4a3f15"; g.fillRect(x + 28, y, 8, h);
  // lugs
  [x, y, w, h] = R.lug;
  g.fillStyle = "#26282a"; g.fillRect(x, y, w, h); speckle(x, y, w, h, 100, ["#3a3c3d", "#17181a"], 3);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// remap a geometry's UVs: one rect for all faces, or six rects for a box (px,nx,py,ny,pz,nz)
function uvRect(geo, rects) {
  const uv = geo.attributes.uv;
  const list = Array.isArray(rects[0]) ? rects : null;
  for (let i = 0; i < uv.count; i++) {
    const r = list ? list[Math.min(5, (i / 4) | 0)] : rects;
    const pad = 2;
    const u = (r[0] + pad + uv.getX(i) * (r[2] - 2 * pad)) / S;
    const v = 1 - (r[1] + pad + (1 - uv.getY(i)) * (r[3] - 2 * pad)) / S;
    uv.setXY(i, u, v);
  }
  return geo;
}

function box(w, h, d, x, y, z, rects) {
  const g = new THREE.BoxGeometry(w, h, d);
  uvRect(g, rects);
  g.translate(x, y + h / 2, z);
  return g;
}

function cyl(rt, rb, h, seg, x, y, z, rect, noBottom = true) {
  let g = new THREE.CylinderGeometry(rt, rb, h, seg);
  if (noBottom) {
    const groups = g.groups;
    const end = groups[1].start + groups[1].count;
    g.setIndex(Array.from(g.index.array.slice(0, end)));
    g.clearGroups();
  }
  uvRect(g, rect);
  g.translate(x, y + h / 2, z);
  return g;
}

export default function make() {
  const W = 0.26, D = 0.17;
  const parts = [];
  const C = R.case;

  // hold-down ledge at the foot
  parts.push(box(W + 0.01, 0.014, D + 0.012, 0, 0, 0, R.lug));
  // main case: label front, plain back
  parts.push(box(W, 0.18, D, 0, 0.014, 0, [C, C, R.top, C, R.label, R.back]));
  // top cover step and inset (chamfer look)
  parts.push(box(W + 0.004, 0.012, D + 0.004, 0, 0.194, 0, [C, C, R.top, C, C, C]));
  parts.push(box(W - 0.014, 0.008, D - 0.014, 0, 0.206, 0, R.top));
  // vent strip with cell caps
  parts.push(box(0.17, 0.006, 0.05, 0, 0.214, -0.03, R.strip));
  for (const cx of [-0.055, 0, 0.055]) parts.push(cyl(0.013, 0.014, 0.008, 6, cx, 0.220, -0.03, R.cap, true));
  // end lugs (carry grips)
  for (const s of [-1, 1]) parts.push(box(0.014, 0.022, 0.08, s * (W / 2 + 0.007), 0.15, 0, R.lug));

  // terminals on the front edge of the top
  const tz = 0.045, tx = 0.085, ty = 0.214;
  for (const s of [-1, 1]) {
    parts.push(box(0.034, 0.008, 0.034, s * tx, ty - 0.008, tz, R.strip));
    const pos = s < 0;
    // positive post a bit fatter (as on real batteries)
    parts.push(cyl(pos ? 0.011 : 0.009, pos ? 0.014 : 0.0115, 0.026, 8, s * tx, ty, tz, R.lead));
  }
  // corrosion crust, thick on the positive post, thin on the negative
  parts.push(cyl(0.017, 0.021, 0.010, 8, -tx, ty - 0.004, tz, R.crust));
  parts.push(cyl(0.012, 0.015, 0.007, 6, tx, ty - 0.004, tz, R.crust));

  const geo = mergeGeometries(parts, false);
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.8, metalness: 0.0 });
  const mesh = new THREE.Mesh(geo, mat);
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
