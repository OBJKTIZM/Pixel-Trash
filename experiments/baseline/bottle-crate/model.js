import * as THREE from "three";

// Bottle crate, baseline. 400 x 290 x 300 mm. Length along X, front (a long side) faces +Z.
const L = 0.4, W = 0.3, H = 0.29;
const HX = 0.196, HZ = 0.146; // body half sizes (the lip and foot band reach 0.2 / 0.15)
const IX = 0.191, IZ = 0.141; // inside half sizes
const SL = 0.05, S0 = 0.195, S1 = 0.245; // hand slot
const DY0 = 0.018, DY1 = 0.2; // floor, divider top

// ---- atlas layout (1024 x 1024), pixel rects
const R = {
  A: [0, 0, 340, 512],       // end outsides
  B: [342, 0, 340, 512],     // long wall insides, grimy
  E: [684, 0, 340, 256],     // floor top, with drain holes
  H: [684, 256, 340, 256],   // end insides
  C: [0, 512, 655, 512],     // long side outsides, with print
  D: [676, 512, 174, 512],   // divider sides, grime at the foot
  F: [870, 512, 82, 512],    // plain top faces and edges
  G: [954, 512, 70, 512],    // underside
};
// canvas position of a texture coordinate inside a rect (4 px margin)
const atU = ([x, , w], u) => x + 4 + u * (w - 8);
const atV = ([, y, , h], v) => y + h - 4 - v * (h - 8);

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d");
  g.fillStyle = "#47739c"; g.fillRect(0, 0, 1024, 1024);

  function hole(rect) {
    const x0 = atU(rect, 0.5 - SL / W), x1 = atU(rect, 0.5 + SL / W), y0 = atV(rect, S1 / H), y1 = atV(rect, S0 / H);
    g.clearRect(x0, y0, x1 - x0, y1 - y0);
  }
  function midRib(rect) {
    const [x, , w] = rect, y0 = atV(rect, 0.145 / H), y1 = atV(rect, 0.13 / H);
    g.fillStyle = "rgba(140,176,206,0.08)"; g.fillRect(x, y0, w, y1 - y0);
    g.fillStyle = "rgba(175,204,226,0.32)"; g.fillRect(x, y0, w, 4);
    g.fillStyle = "rgba(22,42,66,0.25)"; g.fillRect(x, y1 - 2, w, 4);
  }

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
    midRib(R.A);
    // the frame round the hand slot: lit on top and sides, shadow under it
    const fx0 = atU(R.A, 0.5 - 0.07 / W), fx1 = atU(R.A, 0.5 + 0.07 / W), fy0 = atV(R.A, (S1 + 0.014) / H), fy1 = atV(R.A, (S0 - 0.014) / H);
    g.fillStyle = "rgba(150,185,212,0.1)"; g.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0);
    g.fillStyle = "rgba(180,208,228,0.45)"; g.fillRect(fx0, fy0, fx1 - fx0, 5);
    g.fillStyle = "rgba(170,200,222,0.3)"; g.fillRect(fx0, fy0, 4, fy1 - fy0); g.fillRect(fx1 - 4, fy0, 4, fy1 - fy0);
    g.fillStyle = "rgba(22,42,66,0.4)"; g.fillRect(fx0, fy1 - 3, fx1 - fx0, 6);
    hole(R.A);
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
    midRib(R.C);
    // a few long scrapes
    g.strokeStyle = "rgba(235,238,236,0.4)"; g.lineWidth = 2;
    for (let i = 0; i < 9; i++) { const sx = x + 30 + rnd() * (w - 150), sy = y + 250 + rnd() * 230;
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + 30 + rnd() * 70, sy + (rnd() - 0.5) * 12); g.stroke(); }
  }
  // B: insides, dark and grimy
  for (const rect of [R.B, R.H]) { const [x, y, w, h] = rect;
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
    if (rect === R.H) hole(R.H);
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
      g.beginPath(); g.ellipse(cx, cy, 15, 14, 0, 0, 6.283); g.fill();
      g.globalAlpha = 1; g.fillStyle = "#050504";
      g.beginPath(); g.ellipse(cx, cy, 11, 10.5, 0, 0, 6.283); g.fill();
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

  // G: underside, three stiffeners and the shadow between them
  { const [x, y, w, h] = R.G;
    g.fillStyle = "#4a7096"; g.fillRect(x, y, w, h);
    dabs(x, y, w, h, "#1a1612", 120, 0.2, 2, 6);
    for (const z of [-0.07, 0, 0.07]) {
      const px = atU(R.G, 0.5 + z / W);
      g.fillStyle = "rgba(20,36,56,0.7)"; g.fillRect(px - 3, y, 6, h);
      g.fillStyle = "#6890b2"; g.fillRect(px - 1, y, 2, h);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---- geometry. A face gets its picture from its position, as the detailed model did.
function uvAt([x, y, z], n, key) {
  const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]);
  let u, v;
  if (ax >= ay && ax >= az) { u = n[0] > 0 ? (W / 2 - z) / W : (z + W / 2) / W; v = y / H; }
  else if (az >= ay) { u = n[2] > 0 ? (x + L / 2) / L : (L / 2 - x) / L; v = y / H; }
  else if (key === "G") { u = (z + W / 2) / W; v = (x + L / 2) / L; }
  else { u = (x + L / 2) / L; v = (z + W / 2) / W; }
  u = Math.min(1, Math.max(0, u)); v = Math.min(1, Math.max(0, v));
  return [atU(R[key], u) / 1024, 1 - atV(R[key], v) / 1024];
}
const V = (p) => new THREE.Vector3(...p);
function part() {
  const pos = [], nor = [], uv = [];
  const tri = (a, b, c, key, want) => {
    const n = V(b).sub(V(a)).cross(V(c).sub(V(a))).normalize();
    if (n.dot(V(want)) < 0) { [b, c] = [c, b]; n.negate(); }
    for (const p of [a, b, c]) { pos.push(...p); nor.push(n.x, n.y, n.z); uv.push(...uvAt(p, want, key)); }
  };
  const quad = (a, b, c, d, key, want) => { tri(a, b, c, key, want); tri(a, c, d, key, want); };
  const mesh = (name, mat) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    return m;
  };
  return { tri, quad, mesh };
}

export default function make(step) {
  if (step === "under") return null;
  seed = 7;
  // one material: two-sided for the dividers, cut-out for the hand slots
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.78, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 });
  const group = new THREE.Group();
  group.name = "bottle crate";

  // the box: one profile run round all four sides.
  // [half x, half z, height], then what the band up to the next step shows on a long side and an end, and which way it faces
  const prof = [
    [0.2, 0.15, 0, "C", "A", 1, 0],           // foot band
    [0.2, 0.15, 0.012, "F", "F", 0, 1],       // its ledge
    [HX, HZ, 0.012, "C", "A", 1, 0],          // wall
    [HX, HZ, 0.265, "F", "F", 0, -1],         // under the lip
    [0.2, 0.15, 0.265, "C", "A", 1, 0],       // lip
    [0.2, 0.15, H, "F", "F", 0, 1],           // lip top
    [IX, IZ, H, "B", "H", -1, 0],             // inside
    [IX, IZ, DY0],
  ];
  const box = part();
  for (let i = 0; i + 1 < prof.length; i++) {
    const [a, b, y, long, end, out, up] = prof[i], [c, d, t] = prof[i + 1];
    for (const s of [1, -1]) {
      box.quad([-a, y, s * b], [a, y, s * b], [c, t, s * d], [-c, t, s * d], long, [0, up, s * out]);
      box.quad([s * a, y, -b], [s * a, y, b], [s * c, t, d], [s * c, t, -d], end, [s * out, up, 0]);
    }
  }
  group.add(box.mesh("walls and lip", mat));

  // the thickness seen inside each hand slot
  const slot = part();
  for (const s of [1, -1]) {
    const a = s * IX, b = s * HX;
    slot.quad([a, S0, -SL], [b, S0, -SL], [b, S0, SL], [a, S0, SL], "F", [0, 1, 0]);
    slot.quad([a, S1, -SL], [b, S1, -SL], [b, S1, SL], [a, S1, SL], "F", [0, -1, 0]);
    for (const k of [1, -1]) slot.quad([a, S0, k * SL], [b, S0, k * SL], [b, S1, k * SL], [a, S1, k * SL], "F", [0, 0, -k]);
  }
  group.add(slot.mesh("slot edges", mat));

  const floor = part();
  floor.quad([-IX, DY0, -IZ], [IX, DY0, -IZ], [IX, DY0, IZ], [-IX, DY0, IZ], "E", [0, 1, 0]);
  floor.quad([-0.2, 0, -0.15], [0.2, 0, -0.15], [0.2, 0, 0.15], [-0.2, 0, 0.15], "G", [0, -1, 0]);
  group.add(floor.mesh("floor", mat));

  // the dividers: one two-sided face each, and a 3 mm top so the grid holds from straight above
  const grid = part(), DT = 0.0015;
  const topX = (x, z0, z1) => grid.quad([x - DT, DY1, z0], [x + DT, DY1, z0], [x + DT, DY1, z1], [x - DT, DY1, z1], "F", [0, 1, 0]);
  for (const i of [1, 2, 3, 5]) {
    const x = -IX + i * (IX / 3);
    grid.quad([x, DY0, -IZ], [x, DY0, IZ], [x, DY1, IZ], [x, DY1, -IZ], "D", [1, 0, 0]);
    topX(x, -IZ, IZ);
  }
  for (let j = 1; j < 4; j++) {
    const z = -IZ + j * (IZ / 2), y = DY1 - 0.0003; // a hair lower, so crossing tops don't fight
    grid.quad([-IX, DY0, z], [IX, DY0, z], [IX, y, z], [-IX, y, z], "D", [0, 0, 1]);
    grid.quad([-IX, y, z - DT], [IX, y, z - DT], [IX, y, z + DT], [-IX, y, z + DT], "F", [0, 1, 0]);
  }
  group.add(grid.mesh("dividers", mat));

  // the snapped one
  const snap = part(), sx = -IX + 4 * (IX / 3);
  const pts = [[-IZ, DY0], [IZ, DY0], [IZ, DY1], [0.0705, DY1], [0.05, 0.035], [0.03, 0.05], [0.015, 0.11], [0.004, DY1], [-IZ, DY1]];
  for (const t of THREE.ShapeUtils.triangulateShape(pts.map(([z, y]) => new THREE.Vector2(z, y)), []))
    snap.tri(...t.map((k) => [sx, pts[k][1], pts[k][0]]), "D", [1, 0, 0]);
  for (const [z0, z1] of [[-IZ, 0.004], [0.0705, IZ]])
    snap.quad([sx - DT, DY1, z0], [sx + DT, DY1, z0], [sx + DT, DY1, z1], [sx - DT, DY1, z1], "F", [0, 1, 0]);
  group.add(snap.mesh("snapped divider", mat));

  return group;
}
