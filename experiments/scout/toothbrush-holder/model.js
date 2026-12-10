import * as THREE from "three";

// Ceramic toothbrush holder: faceted tumbler with a perforated top plate,
// one old orange toothbrush left standing in it. Metres, Y up, front +Z.

const SEG = 10;
const H = 0.116;      // body height
const R = 0.046;      // plate radius
const TH = 0.05;      // plate to hole-bottom depth

// atlas layout (canvas 512): body y 0..358, plate region + swatches below
const PLATE = { x: 10, y: 369, w: 143, h: 133 };
const SW = { dark: 200, orange: 250, bristle: 300, rubber: 350, clay: 400 };
const SWY = 440;

function flip(g) {
  const i = g.index.array;
  for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; }
  g.index.needsUpdate = true;
  g.computeVertexNormals();
  return g;
}
function swatchUV(g, name) {
  const u = SW[name] / 512, v = 1 - SWY / 512;
  const uv = g.getAttribute("uv");
  for (let k = 0; k < uv.count; k++) uv.setXY(k, u, v);
  return g;
}
function plateUV(g) {
  const uv = g.getAttribute("uv"), p = g.getAttribute("position");
  for (let k = 0; k < uv.count; k++) {
    const px = PLATE.x + ((p.getX(k) + R) / (2 * R)) * PLATE.w;
    const py = PLATE.y + ((p.getZ(k) + R) / (2 * R)) * PLATE.h;
    uv.setXY(k, px / 512, 1 - py / 512);
  }
  return g;
}

// hole layout on the plate (x, z, radius)
const HOLES = [
  [-0.020, -0.004, 0.0095],   // holds the brush
  [0.004, -0.024, 0.0095],
  [0.016, 0.016, 0.0145],     // toothpaste
];

function rand(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const rnd = rand(7);
  g.fillStyle = "#555"; g.fillRect(0, 0, 512, 512);

  // ---- body glaze (teal), stretched: 1 px down = 0.32 mm, 1 px across = 0.6 mm
  const grad = g.createLinearGradient(0, 0, 0, 358);
  grad.addColorStop(0, "#9fb9ad"); grad.addColorStop(0.1, "#6f9d95");
  grad.addColorStop(0.7, "#628e87"); grad.addColorStop(1, "#4d6f66");
  g.fillStyle = grad; g.fillRect(0, 0, 512, 358);
  // glaze mottling
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `rgba(${rnd() > .5 ? "255,255,255" : "20,50,50"},${0.03 + rnd() * 0.05})`;
    g.beginPath(); g.ellipse(rnd() * 512, rnd() * 358, 6 + rnd() * 28, 4 + rnd() * 24, 0, 0, 7); g.fill();
  }
  // lip band (cream) and foot
  g.fillStyle = "#cfc9b0"; g.fillRect(0, 0, 512, 22);
  g.fillStyle = "#a79f86"; g.fillRect(0, 22, 512, 3);
  g.fillStyle = "#cfc9b0"; g.fillRect(0, 332, 512, 26);
  // stripes
  g.fillStyle = "#e4dfc8";
  g.fillRect(0, 60, 512, 5); g.fillRect(0, 70, 512, 2);
  g.fillRect(0, 296, 512, 2); g.fillRect(0, 303, 512, 5);

  // printed tooth icon on the front face (u about 0.45), drawn in true proportions
  g.save(); g.translate(230, 180); g.scale(1, 1.85);
  g.fillStyle = "#ece8d4"; g.strokeStyle = "#2f4944"; g.lineWidth = 2;
  g.beginPath();
  g.moveTo(-14, -14);
  g.bezierCurveTo(-14, -22, -3, -20, 0, -16);
  g.bezierCurveTo(3, -20, 14, -22, 14, -14);
  g.bezierCurveTo(14, -6, 9, -2, 8, 10);
  g.bezierCurveTo(7, 20, 3, 20, 2, 10);
  g.lineTo(-2, 10);
  g.bezierCurveTo(-3, 20, -7, 20, -8, 10);
  g.bezierCurveTo(-9, -2, -14, -6, -14, -14);
  g.closePath(); g.fill(); g.stroke();
  g.restore();
  // little invented word under it
  g.save(); g.translate(230, 248); g.scale(1, 1.85);
  g.fillStyle = "#e4dfc8"; g.font = "bold 10px sans-serif"; g.textAlign = "center";
  g.fillText("DENTIX", 0, 0); g.restore();

  // wear: chipped glaze showing clay on the lip
  g.fillStyle = "#8a6a4c";
  g.beginPath(); g.moveTo(300, 0); g.lineTo(310, 12); g.lineTo(322, 8); g.lineTo(330, 24);
  g.lineTo(344, 20); g.lineTo(352, 0); g.closePath(); g.fill();
  g.fillStyle = "#6a4f38";
  g.beginPath(); g.moveTo(310, 12); g.lineTo(322, 8); g.lineTo(326, 16); g.lineTo(314, 18); g.fill();
  g.beginPath(); g.moveTo(60, 340); g.lineTo(75, 352); g.lineTo(96, 345); g.lineTo(100, 358); g.lineTo(54, 358); g.fillStyle = "#8a6a4c"; g.fill();
  g.fillStyle = "#8a6a4c";
  g.beginPath(); g.moveTo(404, 0); g.lineTo(410, 10); g.lineTo(424, 9); g.lineTo(436, 0); g.fill();
  g.beginPath(); g.moveTo(380, 150); g.lineTo(392, 140); g.lineTo(406, 152); g.lineTo(398, 168); g.lineTo(384, 164); g.fill();
  g.fillStyle = "#4a3a2a"; g.beginPath(); g.moveTo(388, 150); g.lineTo(396, 146); g.lineTo(400, 156); g.lineTo(390, 158); g.fill();
  for (let i = 0; i < 30; i++) {
    g.fillStyle = `rgba(138,106,76,${0.5 + rnd() * 0.4})`;
    g.fillRect(rnd() * 512, 322 + rnd() * 36, 2 + rnd() * 6, 2 + rnd() * 5);
  }
  // rust-brown stain from a leaning metal object
  for (let i = 0; i < 5; i++) {
    const x = 100 + rnd() * 30, l = 60 + rnd() * 120;
    const sg = g.createLinearGradient(0, 60, 0, 60 + l);
    sg.addColorStop(0, "rgba(120,60,25,0.45)"); sg.addColorStop(1, "rgba(120,60,25,0)");
    g.fillStyle = sg; g.fillRect(x, 60, 4 + rnd() * 8, l);
  }
  // hairline crack
  g.strokeStyle = "rgba(30,30,25,0.8)"; g.lineWidth = 1.5; g.beginPath();
  let cx = 138, cy = 22; g.moveTo(cx, cy);
  for (let i = 0; i < 14; i++) { cx += (rnd() - 0.5) * 14; cy += 14 + rnd() * 8; g.lineTo(cx, cy); }
  g.stroke();
  // limescale / water line crust near the foot, mold in the grooves
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(235,235,215,${0.12 + rnd() * 0.2})`;
    g.beginPath(); g.ellipse(rnd() * 512, 318 + rnd() * 38, 5 + rnd() * 20, 2 + rnd() * 5, 0, 0, 7); g.fill();
  }
  for (let i = 0; i < 120; i++) {
    g.fillStyle = `rgba(25,35,20,${0.1 + rnd() * 0.25})`;
    g.beginPath(); g.ellipse(rnd() * 512, 300 + rnd() * 58, 2 + rnd() * 9, 2 + rnd() * 6, 0, 0, 7); g.fill();
  }
  // grime streaks running down from the rim
  for (let i = 0; i < 26; i++) {
    const x = rnd() * 512, l = 30 + rnd() * 200;
    const sg = g.createLinearGradient(0, 25, 0, 25 + l);
    sg.addColorStop(0, "rgba(60,45,25,0.38)"); sg.addColorStop(1, "rgba(60,45,25,0)");
    g.fillStyle = sg; g.fillRect(x, 25, 2 + rnd() * 6, l);
  }
  g.fillStyle = "rgba(50,40,25,0.16)"; g.fillRect(0, 0, 512, 358);
  // overall dirt and scuffs
  for (let i = 0; i < 220; i++) {
    g.fillStyle = `rgba(70,55,35,${rnd() * 0.12})`;
    g.fillRect(rnd() * 512, rnd() * 358, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  for (let i = 0; i < 18; i++) {
    g.strokeStyle = "rgba(230,230,220,0.35)"; g.lineWidth = 1; g.beginPath();
    const x = rnd() * 512, y = 40 + rnd() * 250; g.moveTo(x, y); g.lineTo(x + 8 + rnd() * 22, y + (rnd() - .5) * 8); g.stroke();
  }

  // ---- plate (top view): teal glaze, grime around holes, toothpaste crust
  g.save(); g.beginPath(); g.rect(PLATE.x, PLATE.y, PLATE.w, PLATE.h); g.clip();
  g.fillStyle = "#668f88"; g.fillRect(PLATE.x, PLATE.y, PLATE.w, PLATE.h);
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(${rnd() > .5 ? "255,255,255" : "30,50,40"},${0.03 + rnd() * 0.06})`;
    g.beginPath(); g.ellipse(PLATE.x + rnd() * PLATE.w, PLATE.y + rnd() * PLATE.h, 5 + rnd() * 18, 5 + rnd() * 15, 0, 0, 7); g.fill();
  }
  const mp = (x, z) => [PLATE.x + ((x + R) / (2 * R)) * PLATE.w, PLATE.y + ((z + R) / (2 * R)) * PLATE.h];
  const sx = PLATE.w / (2 * R), sz = PLATE.h / (2 * R);
  for (const [x, z, r] of HOLES) {
    const [px, py] = mp(x, z);
    const rg = g.createRadialGradient(px, py, r * sx, px, py, r * sx * 2.6);
    rg.addColorStop(0, "rgba(40,45,25,0.7)"); rg.addColorStop(1, "rgba(40,45,25,0)");
    g.fillStyle = rg; g.beginPath(); g.ellipse(px, py, r * sx * 2.6, r * sz * 2.6, 0, 0, 7); g.fill();
  }
  { // dried toothpaste crust around the big hole, a smear to the front
    const [px, py] = mp(0.016, 0.016);
    g.fillStyle = "#b9c4b4";
    g.beginPath(); g.ellipse(px, py, 0.019 * sx, 0.019 * sz, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(px + 3, py + 14, 6, 11, 0.4, 0, 7); g.fill();
    g.fillStyle = "#9fc5d6"; g.beginPath(); g.ellipse(px + 5, py + 18, 3, 6, 0.4, 0, 7); g.fill();
  }
  // rim-edge shading
  g.strokeStyle = "rgba(230,225,200,0.35)"; g.lineWidth = 6;
  g.beginPath(); g.ellipse(PLATE.x + PLATE.w / 2, PLATE.y + PLATE.h / 2, PLATE.w / 2 - 1, PLATE.h / 2 - 1, 0, 0, 7); g.stroke();
  g.restore();

  // ---- swatches
  function sw(x, base, spread) {
    for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) {
      const n = (rnd() - 0.5) * spread;
      g.fillStyle = `rgb(${base[0] + n},${base[1] + n},${base[2] + n})`;
      g.fillRect(x - 20 + i, SWY - 20 + j, 1, 1);
    }
  }
  sw(SW.dark, [28, 26, 22], 8);
  sw(SW.orange, [186, 92, 44], 26);
  sw(SW.bristle, [212, 204, 168], 36);
  sw(SW.rubber, [60, 70, 72], 12);
  sw(SW.clay, [128, 98, 70], 16);
  // grime dabs on the orange swatch
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(60,40,20,${rnd() * 0.3})`; g.fillRect(SW.orange - 20 + rnd() * 40, SWY - 20 + rnd() * 40, 2 + rnd() * 5, 2 + rnd() * 5); }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function make() {
  const root = new THREE.Group();
  root.name = "toothbrush-holder";
  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.45, metalness: 0.0 });
  const add = (geo) => { const m = new THREE.Mesh(geo, mat); root.add(m); return m; };

  // ---- body: faceted tumbler with flared foot and lip
  const prof = [
    [0.040, 0.0], [0.0475, 0.010], [0.0495, 0.060], [0.0465, 0.104], [0.0495, 0.1105], [R, H],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.LatheGeometry(prof, SEG, Math.PI + Math.PI / SEG, Math.PI * 2);
  {
    const uv = body.getAttribute("uv"), p = body.getAttribute("position");
    for (let k = 0; k < uv.count; k++) uv.setY(k, 0.3 + 0.7 * (p.getY(k) / H));
  }
  add(body);

  // ---- top plate with three holes
  // shape lives in XY, rotated so shape-y becomes -z ... we feed (x, -z) pairs
  const sh = new THREE.Shape();
  for (let k = 0; k < SEG; k++) {
    const a = ((k + 0.5) / SEG) * Math.PI * 2;
    const x = R * Math.sin(a), z = R * Math.cos(a);
    k ? sh.lineTo(x, -z) : sh.moveTo(x, -z);
  }
  for (const [hx, hz, hr] of HOLES) {
    const path = new THREE.Path();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const x = hx + hr * Math.cos(a), z = hz + hr * Math.sin(a);
      k ? path.lineTo(x, -z) : path.moveTo(x, -z);
    }
    sh.holes.push(path);
  }
  const plate = new THREE.ShapeGeometry(sh);
  plate.rotateX(-Math.PI / 2);
  plate.translate(0, H, 0);
  plateUV(plate);
  add(plate);

  // ---- hole shafts (inward facing) with dark floors
  for (const [hx, hz, hr] of HOLES) {
    const tube = flip(new THREE.CylinderGeometry(hr, hr * 0.92, TH, 6, 1, true));
    tube.rotateY(Math.PI / 2 * 0); // keep vertices aligned with plate holes
    tube.translate(hx, H - TH / 2, hz);
    swatchUV(tube, "dark"); add(tube);
    const floor = new THREE.CircleGeometry(hr * 0.92, 6);
    floor.rotateX(-Math.PI / 2); floor.translate(hx, H - TH, hz);
    swatchUV(floor, "dark"); add(floor);
  }

  // ---- the old toothbrush, leaning in the first hole
  const brush = new THREE.Group();
  const box = (w, h, d, x, y, z, sw) => {
    const b = new THREE.BoxGeometry(w, h, d); b.translate(x, y, z); swatchUV(b, sw); return b;
  };
  const parts = [
    box(0.0108, 0.095, 0.0066, 0, -0.0025, 0, "orange"),               // grip, sunk 50 mm into the cup
    box(0.0098, 0.034, 0.0076, 0, 0.014, 0.0006, "rubber"),            // worn rubber thumb pad
    box(0.0062, 0.041, 0.0052, 0, 0.0655, 0, "orange"),                // neck
    box(0.0124, 0.036, 0.0060, 0, 0.1035, 0, "orange"),                // head
    box(0.0102, 0.030, 0.0100, 0.0006, 0.1060, 0.0080, "bristle"),     // bristles, splayed and yellowed
  ];
  for (const p of parts) { const m = new THREE.Mesh(p, mat); brush.add(m); }
  brush.position.set(HOLES[0][0], H, HOLES[0][1]);
  brush.rotation.set(0.0, 0.5, -0.14);
  root.add(brush);

  return root;
}
