import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Rusty, dented dry-powder fire extinguisher, ~0.52 m tall, 0.14 m wide.
// Body, label, rust and scuffs are painted in one 512 px canvas; the small parts use flat colours.

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const W = 512, H = 512;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d");
  const r = rng(7);
  // faded red paint
  g.fillStyle = "#9a2a20";
  g.fillRect(0, 0, W, H);
  // tonal blotches
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "70,16,12" : "170,70,50"},${0.06 + r() * 0.1})`;
    g.beginPath();
    g.ellipse(r() * W, r() * H, 8 + r() * 40, 8 + r() * 40, r() * 3, 0, 7);
    g.fill();
  }
  // label (front at u=0.5 -> x 256), v up = canvas y inverted
  const lx = 256 - 76, lw = 152, ly = 150, lh = 190;
  g.fillStyle = "#d9cfae";
  g.fillRect(lx, ly, lw, lh);
  g.fillStyle = "#222";
  g.fillRect(lx, ly, lw, 36);
  g.fillStyle = "#e8e0c4";
  g.font = "bold 26px sans-serif";
  g.textAlign = "center";
  g.fillText("FIRE", 256, ly + 27);
  // pictogram: flame
  g.fillStyle = "#b32a1a";
  g.beginPath();
  g.moveTo(256, ly + 50);
  g.bezierCurveTo(290, ly + 90, 292, ly + 120, 256, ly + 128);
  g.bezierCurveTo(226, ly + 120, 232, ly + 96, 246, ly + 86);
  g.bezierCurveTo(246, ly + 100, 252, ly + 104, 256, ly + 98);
  g.bezierCurveTo(262, ly + 85, 252, ly + 70, 256, ly + 50);
  g.fill();
  g.fillStyle = "#333";
  g.font = "bold 15px sans-serif";
  g.fillText("DRY POWDER", 256, ly + 152);
  g.font = "12px sans-serif";
  g.fillText("ABC  2 KG", 256, ly + 172);
  // text lines
  g.fillStyle = "rgba(40,40,40,0.5)";
  for (let i = 0; i < 4; i++) g.fillRect(lx + 14, ly + 134 + i * 0 - 0, 0, 0);
  // yellow band near the top and bottom
  g.fillStyle = "#c9a428";
  g.fillRect(0, 70, W, 14);
  // label damage: torn corner and stains
  g.fillStyle = "#9a2a20";
  g.beginPath();
  g.moveTo(lx + lw, ly + lh);
  g.lineTo(lx + lw - 50, ly + lh);
  g.lineTo(lx + lw, ly + lh - 40);
  g.fill();
  for (let i = 0; i < 18; i++) {
    g.fillStyle = `rgba(60,40,20,${0.08 + r() * 0.12})`;
    g.beginPath();
    g.ellipse(lx + r() * lw, ly + r() * lh, 4 + r() * 16, 4 + r() * 22, 0, 0, 7);
    g.fill();
  }
  // rust: heavy near the bottom (low y of model = canvas y large), light speckle elsewhere
  for (let i = 0; i < 380; i++) {
    const y = H - Math.pow(r(), 2.2) * H * 0.85;
    const x = r() * W;
    g.fillStyle = `rgba(${85 + r() * 35},${38 + r() * 20},${16},${0.2 + r() * 0.4})`;
    g.beginPath();
    g.ellipse(x, y, 4 + r() * 16, 3 + r() * 9, r() * 3, 0, 7);
    g.fill();
  }
  // bare-metal scratches
  g.strokeStyle = "rgba(150,140,125,0.7)";
  for (let i = 0; i < 14; i++) {
    g.lineWidth = 1 + r() * 2;
    const x = r() * W, y = 100 + r() * 350;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 40); g.stroke();
  }
  // grime streaks
  for (let i = 0; i < 30; i++) {
    g.fillStyle = `rgba(20,15,10,${0.05 + r() * 0.08})`;
    g.fillRect(r() * W, r() * H * 0.6, 3 + r() * 6, 60 + r() * 150);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const FLAT = (color, rough = 0.6, metal = 0.2) =>
  new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, flatShading: true });

export default function make() {
  const group = new THREE.Group();
  const tex = makeTexture();
  const bodyMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0.25 });

  // ---- body: lathe, front (+Z) lands at u=0.5
  const R = 0.07, y0 = 0.0, y1 = 0.40;
  const prof = [
    [0.000, 0.012], [0.040, 0.008], [0.058, 0.004], [0.062, 0.000], // base recess + foot ring
    [0.064, 0.016], [0.068, 0.030], [R, 0.05], [R, 0.34],
    [0.067, 0.370], [0.056, 0.392], [0.038, 0.408], [0.024, 0.416],
  ];
  const pts = prof.map(([x, y]) => new THREE.Vector2(x, y));
  const lathe = new THREE.LatheGeometry(pts, 18);
  lathe.rotateY(Math.PI);
  const pos = lathe.attributes.position, uv = lathe.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    uv.setY(i, y / 0.416);
    // dent on the +Z-left side of the body, and a crumple near the foot
    const dx = x - 0.06 * 0.8, dz = z - 0.03;
    const d = Math.hypot(dx, dz, (y - 0.17) * 0.9);
    if (d < 0.07 && y > 0.05 && y < 0.34) {
      const k = (1 - d / 0.07) * 0.014;
      const l = Math.hypot(x, z) || 1;
      x -= (x / l) * k; z -= (z / l) * k;
    }
    if (y < 0.05 && x > 0 && z < 0) { const l = Math.hypot(x, z); x -= (x / l) * 0.004; z -= (z / l) * 0.004; }
    pos.setXYZ(i, x, y, z);
  }
  lathe.computeVertexNormals();
  const body = new THREE.Mesh(lathe, bodyMat);
  group.add(body);

  // ---- valve head
  const steel = FLAT(0x8b8a84, 0.45, 0.7);
  const brass = FLAT(0xa5833a, 0.5, 0.6);
  const black = FLAT(0x1d1d1d, 0.8, 0.1);
  const headParts = [];
  const collar = new THREE.CylinderGeometry(0.03, 0.034, 0.03, 10);
  collar.translate(0, 0.43, 0);
  headParts.push(collar);
  const valve = new THREE.CylinderGeometry(0.03, 0.03, 0.07, 10);
  valve.translate(0, 0.48, 0);
  headParts.push(valve);
  const block = new THREE.BoxGeometry(0.06, 0.05, 0.1);
  block.translate(0, 0.505, 0.0);
  headParts.push(block);
  // outlet to the front-left (hose socket)
  const outlet = new THREE.CylinderGeometry(0.013, 0.013, 0.05, 8);
  outlet.rotateZ(Math.PI / 2);
  outlet.translate(-0.05, 0.49, 0.0);
  headParts.push(outlet);
  group.add(new THREE.Mesh(mergeGeometries(headParts.map(g => g.toNonIndexed())), brass));

  // ---- carry handle (fixed, top) and squeeze lever (lower, bent)
  const handleMat = black;
  const H = [];
  const carry = new THREE.BoxGeometry(0.02, 0.012, 0.115);
  carry.translate(0, 0.54, -0.002);
  H.push(carry);
  const back = new THREE.BoxGeometry(0.02, 0.04, 0.012);
  back.translate(0, 0.52, -0.055);
  H.push(back);
  const lever = new THREE.BoxGeometry(0.02, 0.01, 0.12);
  lever.rotateX(0.2);          // lever has been pulled down a little at the front
  lever.translate(0, 0.512, 0.1);
  H.push(lever);
  const pivot = new THREE.CylinderGeometry(0.006, 0.006, 0.03, 6);
  pivot.rotateZ(Math.PI / 2);
  pivot.translate(0, 0.52, 0.02);
  H.push(pivot);
  group.add(new THREE.Mesh(mergeGeometries(H.map(g => g.toNonIndexed())), handleMat));

  // ---- gauge on the front of the head
  const gaugeBody = new THREE.CylinderGeometry(0.019, 0.019, 0.02, 12);
  gaugeBody.rotateX(Math.PI / 2);
  gaugeBody.translate(0.0, 0.455, 0.05);
  group.add(new THREE.Mesh(gaugeBody, steel));
  const gc = document.createElement("canvas"); gc.width = gc.height = 64;
  const gg = gc.getContext("2d");
  gg.fillStyle = "#e8e4d4"; gg.fillRect(0, 0, 64, 64);
  gg.fillStyle = "#3a8a3a"; gg.beginPath(); gg.moveTo(32, 32); gg.arc(32, 32, 28, Math.PI * 1.2, Math.PI * 1.75); gg.fill();
  gg.fillStyle = "#b02020"; gg.beginPath(); gg.moveTo(32, 32); gg.arc(32, 32, 28, Math.PI * 0.8, Math.PI * 1.2); gg.fill();
  gg.strokeStyle = "#111"; gg.lineWidth = 4; gg.beginPath(); gg.moveTo(32, 32); gg.lineTo(20, 48); gg.stroke();
  const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.0165, 12),
    new THREE.MeshStandardMaterial({ map: gt, roughness: 0.3, metalness: 0 }));
  face.position.set(0, 0.455, 0.0605);
  group.add(face);

  // ---- hose: from the outlet down and around, nozzle clipped on the body
  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.07, 0.49, 0.0),
    new THREE.Vector3(-0.09, 0.455, 0.012),
    new THREE.Vector3(-0.075, 0.41, 0.03),
    new THREE.Vector3(-0.05, 0.37, 0.058),
    new THREE.Vector3(-0.01, 0.342, 0.078),
    new THREE.Vector3(0.035, 0.338, 0.071),
  ]);
  const hose = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 14, 0.0105, 6, false), black);
  group.add(hose);
  const horn = new THREE.ConeGeometry(0.024, 0.055, 8, 1, true);
  horn.rotateZ(Math.PI / 2);   // narrow end on the hose, flared mouth out
  horn.rotateY(0.53);
  horn.translate(0.065, 0.336, 0.057);
  group.add(new THREE.Mesh(horn, new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8, side: THREE.DoubleSide, flatShading: true })));

  // ---- safety pin on a ring (missing the tag, ring hangs loose)
  const pinG = [];
  const ring = new THREE.TorusGeometry(0.014, 0.0023, 5, 10);
  ring.translate(0.02, 0.495, 0.07);
  ring.rotateY(0.0);
  pinG.push(ring);
  const pinShaft = new THREE.CylinderGeometry(0.0022, 0.0022, 0.04, 5);
  pinShaft.rotateX(Math.PI / 2);
  pinShaft.translate(0.0, 0.503, 0.02);
  pinG.push(pinShaft);
  group.add(new THREE.Mesh(mergeGeometries(pinG.map(g => g.toNonIndexed())), steel));

  // ---- wall-bracket strap remnant (rusty hoop at mid height, torn off)
  const strap = new THREE.TorusGeometry(0.0715, 0.005, 4, 18, Math.PI * 1.35);
  strap.rotateX(Math.PI / 2);
  strap.rotateY(0.9);
  strap.scale(1, 3, 1);
  strap.translate(0, 0.1, 0);
  group.add(new THREE.Mesh(strap, FLAT(0x4c3a2c, 0.9, 0.3)));

  return group;
}
