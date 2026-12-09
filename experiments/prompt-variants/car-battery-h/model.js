import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Atlas regions in pixels (x0, y0, x1, y1), top-left origin, 512 x 512
const R = {
  side: [0, 0, 320, 205],      // long face (front/back), with label
  end: [320, 0, 512, 205],     // short face
  lid: [0, 210, 320, 430],     // lid top
  dark: [320, 210, 512, 300],  // plain plastic, sides of lid, base, handles
  lead: [320, 300, 512, 360],  // grey lead
  crust: [320, 360, 512, 420], // corrosion
  caps: [0, 432, 320, 512],    // cell-cap strip top
  ledge: [320, 424, 512, 512], // rusty foot ledge
};

function remap(g, r) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (r[0] + u * (r[2] - r[0])) / 512, 1 - (r[1] + (1 - v) * (r[3] - r[1])) / 512);
  }
  return g;
}

// faces order: +x, -x, +y, -y, +z, -z
function box(w, h, d, x, y, z, rects, opt = {}) {
  let g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const def = rects.all || R.dark;
  const faces = ["px", "nx", "py", "ny", "pz", "nz"];
  for (let f = 0; f < 6; f++) {
    const r = rects[faces[f]] || def;
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      const u = uv.getX(i), v = uv.getY(i);
      uv.setXY(i, (r[0] + u * (r[2] - r[0])) / 512, 1 - (r[1] + (1 - v) * (r[3] - r[1])) / 512);
    }
  }
  if (opt.rotZ) g.rotateZ(opt.rotZ);
  if (opt.rotX) g.rotateX(opt.rotX);
  g.translate(x, y, z);
  return g.toNonIndexed();
}

function post(r0, r1, h, x, y, z) {
  let g = new THREE.CylinderGeometry(r0, r1, h, 8, 1);
  remap(g, R.lead);
  g.translate(x, y + h / 2, z);
  return g.toNonIndexed();
}

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const rnd = rng(7);
  const rect = (r, col) => { g.fillStyle = col; g.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); };
  const speckle = (r, n, cols, size) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = cols[(rnd() * cols.length) | 0];
      g.fillRect(r[0] + rnd() * (r[2] - r[0]), r[1] + rnd() * (r[3] - r[1]), 1 + rnd() * size, 1 + rnd() * size);
    }
  };
  const clip = (r, fn) => { g.save(); g.beginPath(); g.rect(r[0], r[1], r[2] - r[0], r[3] - r[1]); g.clip(); fn(); g.restore(); };

  g.fillStyle = "#222"; g.fillRect(0, 0, 512, 512);

  // plain plastic
  for (const k of ["dark", "end", "side", "lid"]) {
    rect(R[k], "#2b2f33");
    speckle(R[k], 700, ["#34393d", "#202327", "#3a3f43"], 3);
  }

  // long side: body + label
  clip(R.side, () => {
    // label
    g.fillStyle = "#c9b27a"; g.fillRect(28, 36, 264, 120);
    g.fillStyle = "#b0402a"; g.fillRect(28, 36, 264, 34);
    g.fillStyle = "#f1e6c8"; g.font = "bold 26px sans-serif"; g.textBaseline = "middle";
    g.fillText("VOLTARA", 40, 54);
    g.fillStyle = "#2a2a2a"; g.font = "bold 40px sans-serif"; g.fillText("12V  60Ah", 40, 100);
    g.font = "14px sans-serif"; g.fillText("COLD CRANK 520A", 40, 134);
    // peeled corner
    g.fillStyle = "#2b2f33"; g.beginPath(); g.moveTo(292, 36); g.lineTo(250, 36); g.lineTo(292, 74); g.fill();
    // scuffs and stains on label
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(60,40,20,${0.05 + rnd() * 0.15})`; g.fillRect(28 + rnd() * 264, 36 + rnd() * 120, 2 + rnd() * 30, 1 + rnd() * 3); }
    // acid streaks running down from top
    for (let i = 0; i < 6; i++) {
      const x = 200 + rnd() * 110, len = 40 + rnd() * 120;
      const gr = g.createLinearGradient(0, 0, 0, len);
      gr.addColorStop(0, "rgba(200,205,185,0.7)"); gr.addColorStop(1, "rgba(200,205,185,0)");
      g.fillStyle = gr; g.fillRect(x, 0, 3 + rnd() * 6, len);
    }
    // grime at bottom
    const gb = g.createLinearGradient(0, 130, 0, 205);
    gb.addColorStop(0, "rgba(40,28,18,0)"); gb.addColorStop(1, "rgba(60,40,22,0.7)");
    g.fillStyle = gb; g.fillRect(0, 130, 320, 75);
    // crack lines near the right end
    g.strokeStyle = "#0e0e0e"; g.lineWidth = 2; g.beginPath();
    g.moveTo(300, 170); g.lineTo(280, 184); g.lineTo(290, 196); g.moveTo(280, 184); g.lineTo(262, 188); g.stroke();
  });
  clip(R.end, () => {
    const gb = g.createLinearGradient(0, 120, 0, 205);
    gb.addColorStop(0, "rgba(40,28,18,0)"); gb.addColorStop(1, "rgba(60,40,22,0.7)");
    g.fillStyle = gb; g.fillRect(320, 120, 192, 85);
    g.fillStyle = "#6a7a58"; g.font = "bold 18px sans-serif"; g.textBaseline = "middle";
    g.fillText("+ 12V -", 380, 100);
    g.fillStyle = "rgba(190,195,170,0.55)";
    for (let i = 0; i < 5; i++) g.fillRect(335 + rnd() * 160, 0, 3 + rnd() * 5, 30 + rnd() * 70);
  });

  // lid top
  clip(R.lid, () => {
    g.fillStyle = "#1d2023";
    g.fillRect(0, 210, 320, 6);
    // polarity marks near posts (posts at front side of lid: bottom of this region)
    g.font = "bold 46px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#c7c1ae";
    g.fillText("-", 51, 346); g.fillText("+", 269, 346);
    g.textAlign = "left";
    // dust, leaked acid crust
    for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(200,205,185,${0.08 + rnd() * 0.2})`; g.beginPath(); g.arc(R.lid[0] + rnd() * 320, 215 + rnd() * 210, 1 + rnd() * 6, 0, 7); g.fill(); }
    g.fillStyle = "rgba(60,40,25,0.4)"; g.fillRect(0, 210, 320, 220 * 0.1);
  });

  // lead
  rect(R.lead, "#7c7f82");
  speckle(R.lead, 300, ["#9a9da0", "#5e6164", "#8a8d8f"], 3);

  // corrosion crust
  rect(R.crust, "#b8c2b0");
  speckle(R.crust, 500, ["#dfe6d6", "#7f9e8c", "#3d8c7a", "#f1f3ea", "#5aa08f"], 4);

  // cell caps strip
  rect(R.caps, "#23272a");
  for (let i = 0; i < 6; i++) {
    const cx = 28 + i * 53, cy = 472;
    g.fillStyle = "#14161a"; g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.fill();
    g.fillStyle = "#3a3f43"; g.beginPath(); g.arc(cx, cy, 16, 0, 7); g.fill();
    g.fillStyle = "#1b1d20"; g.fillRect(cx - 12, cy - 2, 24, 4);
  }
  speckle(R.caps, 200, ["#34393d", "#c8cdb8"], 3);

  // rusty ledge
  rect(R.ledge, "#6a3a22");
  speckle(R.ledge, 600, ["#8a4a26", "#4a2a18", "#a05a2c", "#2b2f33"], 4);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export default function make() {
  const L = 0.25, W = 0.172, bodyH = 0.14, lidH = 0.032;
  const parts = [];

  // body: long faces carry the label, ends carry the plain texture
  parts.push(box(L - 0.004, bodyH, W - 0.004, 0, bodyH / 2, 0, {
    all: R.dark, pz: R.side, nz: R.side, px: R.end, nx: R.end,
  }));
  // lid, slightly wider than the body
  parts.push(box(L, lidH, W, 0, bodyH + lidH / 2, 0, {
    all: R.dark, py: R.lid, pz: R.dark, nz: R.dark,
  }));
  // raised cell-cap strip along the back of the lid
  parts.push(box(0.17, 0.012, 0.05, 0, bodyH + lidH + 0.006, -0.03, {
    all: R.dark, py: R.caps,
  }));
  // foot ledges along the bottom of both long sides
  for (const s of [1, -1]) {
    parts.push(box(L + 0.004, 0.018, 0.012, 0, 0.009, s * (W / 2 + 0.002), { all: R.ledge }));
  }
  // terminals (positive thicker, toward the +x end), at the front of the lid
  const top = bodyH + lidH;
  parts.push(post(0.0125, 0.0165, 0.02, 0.085, top, 0.052)); // +
  parts.push(post(0.0112, 0.0145, 0.02, -0.085, top, 0.052)); // -
  // corrosion crust crusting the positive post
  const crust = new THREE.CylinderGeometry(0.019, 0.022, 0.012, 7, 1);
  remap(crust, R.crust);
  crust.translate(0.085, top + 0.006, 0.052);
  parts.push(crust.toNonIndexed());
  // crust blob on the lid
  const blob = new THREE.IcosahedronGeometry(0.016, 0);
  remap(blob, R.crust);
  blob.scale(1.5, 0.35, 1);
  blob.translate(0.062, top + 0.003, 0.07);
  parts.push(blob.toNonIndexed());

  // handles at both ends: left intact, right broken and drooping
  // intact (-x end)
  const hx = -0.113;
  parts.push(box(0.01, 0.014, 0.012, hx, top + 0.007, 0.034, { all: R.dark }));
  parts.push(box(0.01, 0.014, 0.012, hx, top + 0.007, -0.034, { all: R.dark }));
  parts.push(box(0.012, 0.01, 0.09, hx, top + 0.019, 0, { all: R.dark }));
  // broken (+x end): one stub left, bar swings down
  const hx2 = 0.113;
  parts.push(box(0.01, 0.014, 0.012, hx2, top + 0.007, -0.034, { all: R.dark }));
  parts.push(box(0.012, 0.01, 0.09, hx2 + 0.008, top + 0.012, 0.012, { all: R.dark }, { rotX: 0.0 }));

  const geo = mergeGeometries(parts);
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.8, metalness: 0.0 });
  const mesh = new THREE.Mesh(geo, mat);
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
