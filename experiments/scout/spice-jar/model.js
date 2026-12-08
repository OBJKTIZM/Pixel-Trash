import * as THREE from "three";

// Old paprika shaker jar: glass body (14 sides) with a worn paper label, a tilted
// half-full spice fill, and a faded red shaker cap with a sifter and a flap.
// One 512 px atlas: body+label (top), cap side, cap top, spice fill.

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const BODY_H = 0.095;          // body rect covers y 0..0.095 -> rows 300..0
const yRow = (y) => 300 - (y / BODY_H) * 300;

function drawAtlas() {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 512;
  const g = c.getContext("2d");
  const r = rng(7);
  g.clearRect(0, 0, 512, 512);

  // ---- body: clear glass (low alpha) ----
  g.fillStyle = "rgba(150,190,178,0.22)";
  g.fillRect(0, 0, 512, 300);
  // thick glass base
  g.fillStyle = "rgba(110,150,140,0.55)";
  g.fillRect(0, yRow(0.007), 512, 300 - yRow(0.007));
  // shoulder/neck slightly denser
  g.fillStyle = "rgba(120,165,150,0.18)";
  g.fillRect(0, 0, 512, yRow(0.07));
  // baked glass highlights (kept narrow and soft)
  for (const [x, w, a] of [[196, 7, 0.38], [214, 3, 0.25], [318, 4, 0.18]]) {
    g.fillStyle = `rgba(255,255,255,${a})`;
    g.fillRect(x, yRow(0.066), w, yRow(0.012) - yRow(0.066));
  }
  g.fillStyle = "rgba(255,255,255,0.45)";
  g.fillRect(190, yRow(0.092), 6, yRow(0.072) - yRow(0.092));

  // spice dust crusted on the shoulder and neck (inside and out)
  for (let i = 0; i < 700; i++) {
    const y = 0.093 - Math.pow(r(), 1.6) * 0.03;
    const x = r() * 512;
    g.fillStyle = `rgba(${150 + r() * 40},${50 + r() * 25},${20 + r() * 15},${0.5 + r() * 0.4})`;
    g.fillRect(x, yRow(y), 1 + r() * 2, 1 + r() * 1.5);
  }

  // ---- label (wraps the front, gap at the back seam) ----
  const L = 40, R = 472, T = yRow(0.058), B = yRow(0.008);
  const grd = g.createLinearGradient(L, 0, R, 0);
  grd.addColorStop(0, "#b9a681"); grd.addColorStop(0.5, "#ddcfa8"); grd.addColorStop(1, "#b5a27c");
  g.fillStyle = grd;
  g.fillRect(L, T, R - L, B - T);
  // top + bottom red bands
  g.fillStyle = "#8a2418";
  g.fillRect(L, T, R - L, 14);
  g.fillRect(L, B - 16, R - L, 16);
  g.fillStyle = "#e0cfa0";
  g.fillRect(L, T + 17, R - L, 2);
  g.fillRect(L, B - 19, R - L, 2);

  g.textAlign = "center";
  g.fillStyle = "#6e1a10";
  g.font = "bold 22px Arial, Helvetica, sans-serif";
  g.fillText("SMOKED", 256, T + 46);
  g.font = "bold 46px Arial, Helvetica, sans-serif";
  g.fillStyle = "#8a2418";
  g.fillText("PAPRIKA", 256, T + 92);
  // small diamonds + rule
  g.fillStyle = "#6e1a10";
  for (const dx of [-84, 84]) {
    g.beginPath(); g.moveTo(256 + dx, T + 33); g.lineTo(256 + dx + 5, T + 38); g.lineTo(256 + dx, T + 43); g.lineTo(256 + dx - 5, T + 38); g.fill();
  }
  g.fillRect(190, T + 100, 132, 2);
  g.font = "bold 14px Arial, Helvetica, sans-serif";
  g.fillText("NET WT 2 OZ (56 g)", 256, T + 120);
  // chili mark above the name's right shoulder is skipped; side panels:
  g.font = "bold 18px Arial, Helvetica, sans-serif";
  g.fillStyle = "#6e1a10";
  g.fillText("HEARTH & ASH", 100, T + 66);
  g.fillText("SPICE CO.", 412, T + 66);
  g.font = "10px Arial, Helvetica, sans-serif";
  g.fillText("GROUND PEPPERS", 100, T + 84);
  g.fillText("NO ADDITIVES", 412, T + 84);

  // age: speckle, foxing, stain, scratches
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${60 + r() * 40},${40 + r() * 20},${20},${0.06 + r() * 0.16})`;
    g.fillRect(L + r() * (R - L), T + r() * (B - T), 1 + r() * 2, 1 + r() * 2);
  }
  let sg = g.createRadialGradient(330, T + 90, 4, 330, T + 90, 46);
  sg.addColorStop(0, "rgba(80,45,15,0.42)"); sg.addColorStop(1, "rgba(80,45,15,0)");
  g.fillStyle = sg; g.fillRect(270, T + 40, 120, 100);
  sg = g.createLinearGradient(0, B - 40, 0, B);
  sg.addColorStop(0, "rgba(70,40,15,0)"); sg.addColorStop(1, "rgba(70,40,15,0.45)");
  g.fillStyle = sg; g.fillRect(L, B - 40, R - L, 40);
  g.strokeStyle = "rgba(60,40,25,0.35)"; g.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    const x = 170 + r() * 190, y = T + 20 + r() * 100;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14 + r() * 26, y + (r() - 0.5) * 8); g.stroke();
  }
  // torn lower-right corner and a peeled top-left bite (back to clear glass)
  const tears = [
    [[390, B], [462, B], [472, B - 38], [452, B - 24], [430, B - 40], [410, B - 18]],
    [[L + 118, T], [L + 190, T], [L + 170, T + 14], [L + 150, T + 8], [L + 136, T + 24]],
  ];
  for (const poly of tears) {
    g.globalCompositeOperation = "destination-out";
    g.beginPath(); poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
    g.globalCompositeOperation = "source-over";
    g.fillStyle = "rgba(150,190,178,0.22)";
    g.beginPath(); poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
    g.strokeStyle = "rgba(235,225,190,0.9)"; g.lineWidth = 1.5; g.stroke();
  }

  // ---- cap side (x 0..256, rows 304..354) ----
  g.fillStyle = "#9a3425"; g.fillRect(0, 304, 256, 50);
  for (let x = 0; x < 256; x += 5) {
    g.fillStyle = (x / 5) % 2 ? "rgba(0,0,0,0.22)" : "rgba(255,200,170,0.10)";
    g.fillRect(x, 304, 2, 50);
  }
  const cg = g.createLinearGradient(0, 304, 0, 354);
  cg.addColorStop(0, "rgba(255,230,200,0.12)"); cg.addColorStop(0.7, "rgba(0,0,0,0)"); cg.addColorStop(1, "rgba(40,25,10,0.5)");
  g.fillStyle = cg; g.fillRect(0, 304, 256, 50);
  for (let i = 0; i < 110; i++) { // paint chips showing pale plastic
    g.fillStyle = `rgba(215,190,160,${0.3 + r() * 0.5})`;
    g.fillRect(r() * 256, 304 + r() * 50, 1 + r() * 2, 1 + r() * 1.5);
  }

  // ---- cap top (circle at 400,404 radius 100 = 17.5 mm) ----
  g.fillStyle = "#9a3425";
  g.fillRect(300, 304, 200, 200);
  g.fillStyle = "#b24a38";
  g.beginPath(); g.arc(400, 404, 100, 0, 7); g.fill();
  g.fillStyle = "#8c2c1f";
  g.beginPath(); g.arc(400, 404, 92, 0, 7); g.fill();
  // sifter insert (radius 71 px)
  g.fillStyle = "#7a261b";
  g.beginPath(); g.arc(400, 404, 71, 0, 7); g.fill();
  g.strokeStyle = "#5a190f"; g.lineWidth = 3; g.stroke();
  // sifter holes, back half
  g.fillStyle = "#1a0d09";
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (1.12 + i * 0.126);
    g.beginPath(); g.arc(400 + Math.cos(a) * 42, 400 + Math.sin(a) * 42, 6.5, 0, 7); g.fill();
  }
  g.beginPath(); g.arc(400, 392, 6, 0, 7); g.fill();
  // hinge line and flap (front half)
  g.fillStyle = "#6a2017"; g.fillRect(332, 403, 136, 3);
  g.fillStyle = "#a63b2b";
  g.beginPath(); g.arc(400, 406, 62, 0, Math.PI); g.fill();
  g.fillStyle = "#c1604a"; g.fillRect(380, 436, 40, 38);
  g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(380, 470, 40, 4);
  // grime and chips on the cap top
  for (let i = 0; i < 220; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 98;
    g.fillStyle = r() < 0.5 ? `rgba(40,25,15,${0.1 + r() * 0.25})` : `rgba(215,190,160,${0.2 + r() * 0.4})`;
    g.fillRect(400 + Math.cos(a) * d, 404 + Math.sin(a) * d, 1 + r() * 3, 1 + r() * 2);
  }
  g.fillStyle = "rgba(160,60,25,0.55)";  // spice dusted on the cap
  for (let i = 0; i < 120; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 90;
    g.fillRect(400 + Math.cos(a) * d, 404 + Math.sin(a) * d, 1 + r() * 2.5, 1 + r() * 2);
  }

  // ---- spice fill (x 0..256, rows 360..512) ----
  g.fillStyle = "#a63f1b"; g.fillRect(0, 360, 256, 152);
  for (let i = 0; i < 2600; i++) {
    const k = r();
    g.fillStyle = k < 0.4 ? `rgb(${120 + r() * 30},${35 + r() * 15},${15})`
      : k < 0.8 ? `rgb(${185 + r() * 40},${75 + r() * 25},${30 + r() * 15})`
      : `rgb(${215 + r() * 30},${120 + r() * 30},${50})`;
    g.fillRect(r() * 256, 360 + r() * 152, 1 + r() * 2.5, 1 + r() * 2);
  }
  return c;
}

function remap(geo, fn) {
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const [u, v] = fn(p.getX(i), p.getY(i), p.getZ(i), uv.getX(i), uv.getY(i));
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}
const U = (px) => px / 512;
const V = (row) => 1 - row / 512;
const clamp01 = (t) => Math.min(1, Math.max(0, t));

export default function make() {
  const tex = new THREE.CanvasTexture(drawAtlas());
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const solid = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0, side: THREE.DoubleSide });
  const glass = new THREE.MeshStandardMaterial({
    map: tex, transparent: true, roughness: 0.12, metalness: 0.05,
    side: THREE.DoubleSide, depthWrite: false,
  });

  const root = new THREE.Group();
  root.name = "spice-jar";
  const SEG = 14;

  // ---- glass body ----
  const prof = [[0.0172, 0], [0.0222, 0.0035], [0.0225, 0.0055], [0.0225, 0.068], [0.0212, 0.0765],
    [0.0172, 0.0835], [0.0165, 0.0905]].map(([x, y]) => new THREE.Vector2(x, y));
  const body = new THREE.LatheGeometry(prof, SEG);
  body.rotateY(Math.PI);
  remap(body, (x, y, z, u) => [u, V(yRow(y))]);
  const bodyMesh = new THREE.Mesh(body, glass);
  bodyMesh.renderOrder = 2;
  root.add(bodyMesh);

  // ---- spice fill: half full, surface tipped ----
  const spice = new THREE.CylinderGeometry(0.0205, 0.0205, 0.062, 12, 1);
  const sp = spice.attributes.position;
  const rnd = rng(3);
  for (let i = 0; i < sp.count; i++) {
    if (sp.getY(i) > 0) sp.setY(i, 0.0305 + 0.0042 * (sp.getX(i) / 0.0205) + (rnd() - 0.5) * 0.0012);
  }
  spice.translate(0, 0.0035 + 0.031, 0);
  remap(spice, (x, y, z, u, v) => [U(u * 255), V(360 + v * 150)]);
  root.add(new THREE.Mesh(spice, solid));

  // ---- shaker cap (slightly cocked) ----
  const cap = new THREE.Group();
  cap.position.y = 0.083;
  cap.rotation.set(0.035, 0.4, -0.05);
  const capProf = [[0.0196, 0], [0.0196, 0.0135], [0.0186, 0.0158], [0.0175, 0.0163]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const capSide = new THREE.LatheGeometry(capProf, SEG);
  remap(capSide, (x, y, z, u) => [U(u * 255), V(354 - clamp01(y / 0.0165) * 49)]);
  cap.add(new THREE.Mesh(capSide, solid));

  const planar = (x, y, z) => [U(400 + x * 5714), V(404 + z * 5714)];
  const top = new THREE.CircleGeometry(0.0175, SEG);
  top.rotateX(-Math.PI / 2);
  top.translate(0, 0.0163, 0);
  remap(top, planar);
  cap.add(new THREE.Mesh(top, solid));

  const insert = new THREE.CylinderGeometry(0.0124, 0.0132, 0.0014, 12, 1);
  insert.translate(0, 0.0163 + 0.0007, 0);
  remap(insert, planar);
  cap.add(new THREE.Mesh(insert, solid));

  const flap = new THREE.BoxGeometry(0.0075, 0.0012, 0.0068);
  flap.translate(0, 0.0163 + 0.0014 + 0.0006, 0.0102);
  remap(flap, planar);
  cap.add(new THREE.Mesh(flap, solid));
  root.add(cap);

  return root;
}
