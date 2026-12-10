import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Bottle crate, 400 x 300 x 290 mm. Length along X, front (a long side) faces +Z.
const L = 0.4, W = 0.3, H = 0.29;
const HX = 0.196, HZ = 0.146; // outer body half sizes (the lip and base ring reach 0.2 / 0.15)
const T = 0.005;               // wall thickness
const IX = HX - T, IZ = HZ - T; // inside half sizes (0.191, 0.141)

// ---- atlas layout (1024 x 1024), pixel rects
const R = {
  A: [0, 0, 340, 512],       // end outsides
  B: [342, 0, 340, 512],     // wall insides, grimy
  E: [684, 0, 340, 512],     // floor top, with drain holes
  C: [0, 512, 655, 512],     // long side outsides, with print
  D: [676, 512, 174, 512],   // divider sides, grime at the foot
  F: [870, 512, 154, 512],   // plain top faces, edges, underside
};
function region(name) {
  const [x, y, w, h] = R[name], p = 4;
  return {
    u0: (x + p) / 1024, u1: (x + w - p) / 1024,
    v0: 1 - (y + h - p) / 1024, v1: 1 - (y + p) / 1024,
  };
}

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d");
  g.fillStyle = "#47739c"; g.fillRect(0, 0, 1024, 1024);

  const dabs = (x, y, w, h, col, n, a, s0, s1) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    for (let i = 0; i < n; i++) {
      g.globalAlpha = a * (0.4 + rnd() * 0.6);
      g.fillStyle = col;
      const s = s0 + rnd() * (s1 - s0);
      g.fillRect(x + rnd() * w, y + rnd() * h, s * (0.5 + rnd() * 2), s);
    }
    g.restore();
  };
  const blueBase = (x, y, w, h) => {
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, "#6b93b4"); gr.addColorStop(0.25, "#5483ab"); gr.addColorStop(1, "#46698a");
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    dabs(x, y, w, h, "#7ea3c0", 900, 0.10, 2, 6);
    dabs(x, y, w, h, "#2f4f70", 900, 0.10, 2, 6);
    dabs(x, y, w, h, "#9cb6c8", 140, 0.10, 6, 16); // sun bleach
  };
  const ribs = (x, y, w, h, step) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    for (let px = x + step / 2; px < x + w; px += step) {
      g.globalAlpha = 0.28; g.fillStyle = "#26425f"; g.fillRect(px, y, 2, h);
      g.globalAlpha = 0.18; g.fillStyle = "#a9c3d6"; g.fillRect(px + 2, y, 2, h);
    }
    g.restore();
  };
  const scuffEdges = (x, y, w, h, sides) => {
    const bandw = 26;
    if (sides.l) dabs(x, y, bandw, h, "#e4e8e6", 220, 0.35, 1, 4);
    if (sides.r) dabs(x + w - bandw, y, bandw, h, "#e4e8e6", 220, 0.35, 1, 4);
    if (sides.b) dabs(x, y + h - 30, w, 30, "#d9ddd8", 300, 0.35, 1, 4);
    if (sides.t) dabs(x, y, w, 24, "#e9ecea", 260, 0.35, 1, 4);
  };
  const grimeBottom = (x, y, w, h, frac, col) => {
    const gr = g.createLinearGradient(0, y + h * (1 - frac), 0, y + h);
    gr.addColorStop(0, "rgba(40,34,26,0)"); gr.addColorStop(1, col);
    g.fillStyle = gr; g.fillRect(x, y + h * (1 - frac), w, h * frac);
  };

  // A: ends
  { const [x, y, w, h] = R.A;
    blueBase(x, y, w, h); ribs(x, y, w, h, 26);
    g.globalAlpha = 0.18; g.fillStyle = "#c8d6df"; g.fillRect(x, y, w, 40); g.globalAlpha = 1; // bleached top band
    grimeBottom(x, y, w, h, 0.12, "rgba(36,30,24,0.7)");
    scuffEdges(x, y, w, h, { l: 1, r: 1, b: 1, t: 1 });
    dabs(x, y + 80, w, 120, "#dfe5e6", 80, 0.25, 1, 3); // scuffs round the handle
  }
  // C: long outsides with moulded print
  { const [x, y, w, h] = R.C;
    blueBase(x, y, w, h); ribs(x, y, w, h, 29);
    g.globalAlpha = 0.18; g.fillStyle = "#c8d6df"; g.fillRect(x, y, w, 46); g.globalAlpha = 1;
    // print panel, moulded flat so the ribs stop
    const px = x + 70, py = y + 92, pw = w - 140, ph = 130;
    g.fillStyle = "#5a86ac"; g.fillRect(px, py, pw, ph);
    g.strokeStyle = "rgba(25,45,70,0.5)"; g.lineWidth = 3; g.strokeRect(px, py, pw, ph);
    g.strokeStyle = "rgba(190,210,225,0.4)"; g.strokeRect(px + 3, py + 3, pw, ph);
    g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 76px Impact, 'Arial Black', sans-serif";
    g.fillStyle = "rgba(190,212,228,0.55)"; g.fillText("FIZZBERRY", px + pw / 2 + 2, py + 52 + 2);
    g.fillStyle = "rgba(24,46,74,0.65)"; g.fillText("FIZZBERRY", px + pw / 2, py + 52);
    g.font = "bold 22px Arial, sans-serif";
    g.fillStyle = "rgba(24,46,74,0.6)"; g.fillText("24 BOTTLE CRATE  ·  RETURNABLE", px + pw / 2, py + 108);
    // faded patches over the print
    dabs(px, py, pw, ph, "#7fa3be", 260, 0.22, 3, 10);
    scuffEdges(x, y, w, h, { l: 1, r: 1, b: 1, t: 1 });
    dabs(x, y + 220, w, 40, "#dfe5e6", 160, 0.3, 1, 3); // scuffed mid rib
    grimeBottom(x, y, w, h, 0.12, "rgba(36,30,24,0.7)");
    // a few long scrapes
    g.strokeStyle = "rgba(235,238,236,0.4)"; g.lineWidth = 2;
    for (let i = 0; i < 9; i++) { const sx = x + 30 + rnd() * (w - 150), sy = y + 250 + rnd() * 230;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 30 + rnd() * 70, sy + (rnd() - 0.5) * 12); g.stroke(); }
  }
  // B: insides, dark and grimy
  { const [x, y, w, h] = R.B;
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, "#35567a"); gr.addColorStop(0.4, "#233a52"); gr.addColorStop(1, "#14110d");
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    dabs(x, y, w, h, "#1a1612", 800, 0.10, 2, 8);
    dabs(x, y, w, h, "#5d84a6", 300, 0.07, 2, 6);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    for (let i = 0; i < 40; i++) { // drips of dirt
      const sx = x + rnd() * w, sh = 40 + rnd() * 200;
      const dg = g.createLinearGradient(0, y + h - sh - 20, 0, y + h);
      dg.addColorStop(0, "rgba(50,40,28,0)"); dg.addColorStop(1, "rgba(50,40,28,0.45)");
      g.fillStyle = dg; g.fillRect(sx, y + h - sh - 20, 3 + rnd() * 6, sh + 20);
    }
    g.restore();
    grimeBottom(x, y, w, h, 0.55, "rgba(24,18,10,0.85)");
  }
  // E: floor with drain holes, grime
  { const [x, y, w, h] = R.E;
    g.fillStyle = "#2b2a26"; g.fillRect(x, y, w, h);
    dabs(x, y, w, h, "#4a4a42", 700, 0.15, 2, 7);
    dabs(x, y, w, h, "#17140f", 700, 0.18, 2, 8);
    dabs(x, y, w, h, "#3d5c7c", 160, 0.12, 2, 6);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
      const wx = -IX + (i + 0.5) * (2 * IX / 6), wz = -IZ + (j + 0.5) * (2 * IZ / 4);
      const u = (wx + L / 2) / L, v = (wz + W / 2) / W;
      const cx = x + u * w, cy = y + (1 - v) * h;
      g.globalAlpha = 0.6; g.fillStyle = "#4b4a42";
      g.beginPath(); g.ellipse(cx, cy, 15, 28, 0, 0, 6.283); g.fill();
      g.globalAlpha = 1; g.fillStyle = "#050504";
      g.beginPath(); g.ellipse(cx, cy, 11, 21, 0, 0, 6.283); g.fill();
    }
  }
  // D: divider sides, blue above, grime at the foot (v from 0 to 1 is height 0 to 290 mm)
  { const [x, y, w, h] = R.D;
    const gr = g.createLinearGradient(0, y, 0, y + h);
    gr.addColorStop(0, "#5f8cb2");
    gr.addColorStop(0.31, "#4a7096");
    gr.addColorStop(0.5, "#2f4a64");
    gr.addColorStop(0.8, "#1e1a14");
    gr.addColorStop(1, "#1d1913");
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    dabs(x, y, w, h, "#1a1612", 400, 0.10, 2, 6);
    dabs(x, y, w, h, "#86a9c4", 300, 0.07, 2, 6);
  }
  // F: plain tops, edges, underside
  { const [x, y, w, h] = R.F;
    g.fillStyle = "#5983ab"; g.fillRect(x, y, w, h);
    dabs(x, y, w, h, "#9ab8cc", 300, 0.14, 2, 8);
    dabs(x, y, w, h, "#2f4f70", 250, 0.12, 2, 6);
    dabs(x, y, w, h, "#e0e5e3", 260, 0.28, 1, 4);
    dabs(x, y, w, h, "#2a241b", 120, 0.20, 2, 8);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- geometry helpers
function applyUV(geo, map) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    let key, u, v;
    if (ax >= ay && ax >= az) { key = nx > 0 ? "px" : "nx"; u = nx > 0 ? (W / 2 - z) / W : (z + W / 2) / W; v = y / H; }
    else if (az >= ay) { key = nz > 0 ? "pz" : "nz"; u = nz > 0 ? (x + L / 2) / L : (L / 2 - x) / L; v = y / H; }
    else { key = ny > 0 ? "py" : "ny"; u = (x + L / 2) / L; v = (z + W / 2) / W; }
    const r = region(map[key] || map.all || "F");
    u = Math.min(1, Math.max(0, u)); v = Math.min(1, Math.max(0, v));
    uv.setXY(i, r.u0 + u * (r.u1 - r.u0), r.v0 + v * (r.v1 - r.v0));
  }
}
const parts = [];
function box(x0, x1, y0, y1, z0, z1, map) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed();
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  applyUV(g, map);
  parts.push(g);
}

export default function make() {
  parts.length = 0;
  seed = 7;
  const tex = makeTexture();

  // long walls: outside carries the print, inside is grimy
  box(-HX, HX, 0, H, IZ, HZ, { pz: "C", nz: "B", all: "F" });
  box(-HX, HX, 0, H, -HZ, -IZ, { nz: "C", pz: "B", all: "F" });
  // short walls with a hand slot each
  const SL = 0.05, S0 = 0.195, S1 = 0.245;
  for (const s of [1, -1]) {
    const a = s > 0 ? IX : -HX, b = s > 0 ? HX : -IX;
    const m = s > 0 ? { px: "A", nx: "B", all: "F" } : { nx: "A", px: "B", all: "F" };
    box(a, b, 0, S0, -IZ, IZ, m);
    box(a, b, S1, H, -IZ, IZ, m);
    box(a, b, S0, S1, -IZ, -SL, m);
    box(a, b, S0, S1, SL, IZ, m);
    // moulded frame round the slot
    const fa = s > 0 ? HX : -HX - 0.002, fb = s > 0 ? HX + 0.002 : -HX;
    const fm = { all: "F", px: "A", nx: "A" };
    box(fa, fb, S0 - 0.014, S0, -0.07, 0.07, fm);
    box(fa, fb, S1, S1 + 0.014, -0.07, 0.07, fm);
    box(fa, fb, S0, S1, -0.07, -SL, fm);
    box(fa, fb, S0, S1, SL, 0.07, fm);
    // top lip, base ring, mid rib on the short ends
    const la = s > 0 ? HX : -0.2, lb = s > 0 ? 0.2 : -HX;
    box(la, lb, 0.265, H, -HZ, HZ, { ...m, px: "A", nx: "A", all: "F" });
    box(la, lb, 0, 0.012, -HZ, HZ, { px: "A", nx: "A", all: "F" });
    const ra = s > 0 ? HX : -0.198, rb = s > 0 ? 0.198 : -HX;
    box(ra, rb, 0.13, 0.145, -HZ, HZ, { px: "A", nx: "A", all: "F" });
  }
  // lips, base ring and mid rib on the long sides
  for (const s of [1, -1]) {
    const a = s > 0 ? HZ : -0.15, b = s > 0 ? 0.15 : -HZ;
    const m = s > 0 ? { pz: "C", all: "F" } : { nz: "C", all: "F" };
    box(-0.2, 0.2, 0.265, H, a, b, m);
    box(-0.2, 0.2, 0, 0.012, a, b, m);
    const ra = s > 0 ? HZ : -0.148, rb = s > 0 ? 0.148 : -HZ;
    box(-0.198, 0.198, 0.13, 0.145, ra, rb, m);
  }
  // floor, with stiffeners under it
  box(-IX, IX, 0.01, 0.018, -IZ, IZ, { py: "E", all: "F" });
  for (const z of [-0.07, 0, 0.07]) box(-IX, IX, 0, 0.01, z - 0.0025, z + 0.0025, { all: "F" });

  // the divider grid, one moulded piece: six cells by four, lower than the walls
  const DT = 0.0015, DY0 = 0.018, DY1 = 0.2;
  const dm = { px: "D", nx: "D", pz: "D", nz: "D", py: "F", all: "F" };
  for (let i = 1; i < 6; i++) {
    const x = -IX + i * (2 * IX / 6);
    if (i === 4) continue; // snapped one, built below
    box(x - DT, x + DT, DY0, DY1, -IZ, IZ, dm);
  }
  for (let j = 1; j < 4; j++) {
    const z = -IZ + j * (2 * IZ / 4);
    box(-IX, IX, DY0, DY1, z - DT, z + DT, dm);
  }
  // the snapped divider: broken part-way, jagged top
  {
    const sh = new THREE.Shape();
    const pts = [[-IZ, DY0], [IZ, DY0], [IZ, DY1], [0.0705, DY1], [0.066, 0.16], [0.058, 0.09], [0.05, 0.035],
      [0.03, 0.05], [0.015, 0.11], [0.004, DY1], [-IZ, DY1]];
    sh.moveTo(pts[0][0], pts[0][1]);
    for (let k = 1; k < pts.length; k++) sh.lineTo(pts[k][0], pts[k][1]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 2 * DT, bevelEnabled: false });
    g.rotateY(-Math.PI / 2); // shape x -> world z, extrusion -> -x
    g.translate(-IX + 4 * (2 * IX / 6) + DT, 0, 0);
    const ng = g.toNonIndexed();
    ng.deleteAttribute("uv");
    ng.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(ng.attributes.position.count * 2), 2));
    applyUV(ng, dm);
    parts.push(ng);
  }

  const geo = mergeGeometries(parts, false);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0, side: THREE.FrontSide });
  const mesh = new THREE.Mesh(geo, mat);
  const group = new THREE.Group();
  group.add(mesh);
  group.name = "bottle crate";
  return group;
}
