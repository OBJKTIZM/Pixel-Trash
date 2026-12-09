import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Atlas regions in canvas pixels [x0, y0, x1, y1] on a 512 x 512 texture.
const R = {
  front: [0, 0, 352, 256],
  end: [352, 0, 512, 256],
  lid: [0, 256, 352, 512],
  lead: [352, 256, 512, 320],
  cap: [352, 320, 512, 384],
  handle: [352, 384, 512, 448],
  corr: [352, 448, 512, 512],
};

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const rand = rng(7);
  const fill = (r, col) => { g.fillStyle = col; g.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); };
  const noise = (r, n, cols, size) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(rand() * cols.length) | 0];
      g.globalAlpha = 0.15 + rand() * 0.3;
      g.fillRect(r[0] + rand() * (r[2] - r[0]), r[1] + rand() * (r[3] - r[1]), 1 + rand() * size, 1 + rand() * size);
    }
    g.globalAlpha = 1;
  };
  const clip = (r, fn) => { g.save(); g.beginPath(); g.rect(r[0], r[1], r[2] - r[0], r[3] - r[1]); g.clip(); fn(); g.restore(); };

  // Front / back long face: dark case, printed label, grime, cracks.
  fill(R.front, "#23272a");
  clip(R.front, () => {
    noise(R.front, 500, ["#3a3f42", "#101214", "#4a4a44"], 6);
    // label panel
    g.fillStyle = "#c9a227"; g.fillRect(34, 62, 284, 132);
    g.fillStyle = "#1f3f6e"; g.fillRect(34, 62, 284, 44);
    g.fillStyle = "#e8e2cf"; g.font = "bold 34px sans-serif"; g.textBaseline = "middle";
    g.fillText("VOLTARO", 46, 85);
    g.fillStyle = "#1a1a1a"; g.font = "bold 38px sans-serif";
    g.fillText("12V  540 CCA", 46, 134);
    g.font = "bold 17px sans-serif"; g.fillText("HEAVY DUTY  SEALED  GRP 24", 46, 164);
    for (let i = 0; i < 24; i++) { g.fillStyle = "#1a1a1a"; g.fillRect(46 + i * 4, 176, 1 + (i % 3), 12); }
    // label wear: scratches and scuffs
    g.globalAlpha = 0.6; g.fillStyle = "#3b3a30";
    for (let i = 0; i < 14; i++) g.fillRect(34 + rand() * 280, 62 + rand() * 130, 6 + rand() * 40, 2 + rand() * 6);
    g.globalAlpha = 1;
    // label torn corner
    g.fillStyle = "#23272a"; g.beginPath(); g.moveTo(318, 62); g.lineTo(270, 62); g.lineTo(318, 105); g.fill();
    // crack
    g.strokeStyle = "#07080a"; g.lineWidth = 3; g.beginPath();
    g.moveTo(300, 256); g.lineTo(285, 225); g.lineTo(297, 210); g.lineTo(272, 190); g.stroke();
    // acid drips and rust streaks from the top
    for (let i = 0; i < 9; i++) {
      g.fillStyle = i % 3 === 0 ? "#6a4a2a" : "#7d8a6e"; g.globalAlpha = 0.45;
      const x = 20 + rand() * 310; g.fillRect(x, 0, 3 + rand() * 6, 20 + rand() * 60);
    }
    g.globalAlpha = 1;
    // dirt at the bottom
    const gr = g.createLinearGradient(0, 160, 0, 256);
    gr.addColorStop(0, "rgba(40,30,18,0)"); gr.addColorStop(1, "rgba(40,30,18,0.7)");
    g.fillStyle = gr; g.fillRect(0, 160, 352, 96);
  });

  // End face (short side): plain case with dirt and a moulded rib.
  fill(R.end, "#2a2e31");
  clip(R.end, () => {
    noise(R.end, 200, ["#3a3f42", "#111", "#4a4a44"], 6);
    g.fillStyle = "#1b1e20"; g.fillRect(380, 90, 110, 26); g.fillRect(380, 150, 110, 12);
    const gr = g.createLinearGradient(0, 160, 0, 256);
    gr.addColorStop(0, "rgba(40,30,18,0)"); gr.addColorStop(1, "rgba(40,30,18,0.7)");
    g.fillStyle = gr; g.fillRect(352, 160, 160, 96);
  });

  // Lid (top and underside share it): dark with moulded marks, dirt.
  fill(R.lid, "#2b2f31");
  clip(R.lid, () => {
    noise(R.lid, 600, ["#454a4c", "#101214", "#5a574c"], 5);
    // (uv x 0..352, y 256..512 maps to lid x -0.121..0.121, z back..front)
    g.fillStyle = "#e8e2cf"; g.font = "bold 40px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("+", 54, 450); g.fillText("−", 298, 450);
    // missing cap shows a dark hole
    g.fillStyle = "#050607"; g.beginPath(); g.arc(201, 384, 17, 0, 7); g.fill();
    // spilled corrosion / bleach crust
    g.globalAlpha = 0.55; g.fillStyle = "#c8d2c4";
    g.beginPath(); g.ellipse(70, 468, 44, 22, 0.3, 0, 7); g.fill();
    g.fillStyle = "#6a8f7a"; g.beginPath(); g.ellipse(76, 474, 24, 10, 0.2, 0, 7); g.fill();
    g.globalAlpha = 1;
    // lid wear: pale scuffed edges
    g.strokeStyle = "#5f6264"; g.lineWidth = 6; g.strokeRect(259 - 256 + 0, 256, 352, 256);
  });

  // Lead terminal metal
  fill(R.lead, "#7a7d7e");
  noise(R.lead, 80, ["#a9aaa6", "#4f5253", "#6d6f6a"], 5);
  // Corroded terminal: white / green crust
  fill(R.corr, "#8b9a90");
  noise(R.corr, 140, ["#d7e0d6", "#4f8a70", "#b6c4b4", "#6a7a70"], 7);
  // Caps: pale worn plastic
  fill(R.cap, "#7b756a");
  noise(R.cap, 100, ["#9a9384", "#4a463e", "#1c1c1a"], 5);
  // Handle plastic
  fill(R.handle, "#17191a");
  noise(R.handle, 60, ["#3a3e40", "#2a2c2e"], 4);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Remap a geometry's uvs into an atlas region (canvas pixels, y down).
function setUV(geo, r, faceFrom = 0, faceTo = null) {
  const uv = geo.attributes.uv;
  const n = faceTo === null ? uv.count : faceTo * 4;
  for (let i = faceFrom * 4; i < n; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (r[0] + u * (r[2] - r[0])) / 512, 1 - (r[1] + (1 - v) * (r[3] - r[1])) / 512);
  }
}

// Box with a region per face: order +x, -x, +y, -y, +z, -z
function box(w, h, d, regions, x, y, z) {
  const g = new THREE.BoxGeometry(w, h, d);
  regions.forEach((r, f) => setUV(g, r, f, f + 1));
  g.translate(x, y, z);
  return g;
}

function cyl(rt, rb, h, seg, region, x, y, z, open = true) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
  // open=true drops both ends of the tube; add the top cap back
  let geo = g;
  if (open) {
    const top = new THREE.CircleGeometry(rt, seg); top.rotateX(-Math.PI / 2); top.translate(0, h / 2, 0);
    geo = mergeGeometries([g, top]);
  }
  setUV(geo, region);
  geo.translate(x, y + h / 2, z);
  return geo;
}

export default function make() {
  const W = 0.236, D = 0.168, H = 0.15;       // case
  const LW = 0.244, LD = 0.176, LH = 0.036;   // lid, overhangs the case a little
  const lidY = H - 0.018 + LH / 2;            // lid bottom a little below case top
  const topY = lidY + LH / 2;

  const parts = [];
  // Case: back/front face carry the label; ends are plain.
  parts.push(box(W, H, D, [R.end, R.end, R.lid, R.lead, R.front, R.front], 0, H / 2, 0));
  // Lid
  parts.push(box(LW, LH, LD, [R.end, R.end, R.lid, R.end, R.end, R.end], 0, lidY, 0));
  // Terminals near the front edge, positive (left, thicker, corroded) and negative
  const tz = 0.056;
  parts.push(cyl(0.021, 0.025, 0.012, 8, R.lead, -0.082, topY, tz));       // base boss
  parts.push(cyl(0.0105, 0.0135, 0.03, 8, R.corr, -0.082, topY + 0.012, tz));
  parts.push(cyl(0.019, 0.023, 0.012, 8, R.lead, 0.082, topY, tz));
  parts.push(cyl(0.0085, 0.0115, 0.028, 8, R.lead, 0.082, topY + 0.012, tz));
  // Fill caps, six along the middle; the fourth one is missing
  for (let i = 0; i < 6; i++) {
    if (i === 3) continue;
    parts.push(cyl(0.0125, 0.0145, 0.008, 6, R.cap, -0.0875 + i * 0.035, topY, -0.005));
  }
  // Carry handle across the back, with one broken post (tilted bar end)
  const hz = -0.062, hy = topY;
  parts.push(box(0.014, 0.034, 0.016, Array(6).fill(R.handle), -0.065, hy + 0.017, hz));
  parts.push(box(0.014, 0.034, 0.016, Array(6).fill(R.handle), 0.065, hy + 0.017, hz));
  parts.push(box(0.144, 0.014, 0.018, Array(6).fill(R.handle), 0, hy + 0.04, hz));

  const geo = mergeGeometries(parts);
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.78, metalness: 0.05 });
  const mesh = new THREE.Mesh(geo, mat);
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
