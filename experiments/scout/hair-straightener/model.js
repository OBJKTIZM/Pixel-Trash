import * as THREE from "three";

// Hair straightener, half open, bent, cord torn off. Dusty-rose head, charcoal grip.
// Axis: Z along the length (tip toward +Z), Y up, X across.

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// atlas regions (canvas px): body 0..384 x 0..384 (six bands of 64 px), others on the right/bottom
const R = {
  plate: [384, 0, 128, 128],
  metal: [384, 128, 128, 128],
  cord: [384, 256, 128, 128],
  accent: [0, 384, 128, 128],
};

function makeTexture() {
  const S = 512;
  const cv = document.createElement("canvas");
  cv.width = S; cv.height = S;
  const g = cv.getContext("2d");
  const r = rng(7);
  const rr = (a, b) => a + (b - a) * r();

  // --- body: bands 0 inner, 1 right side, 2 right chamfer, 3 top, 4 left chamfer, 5 left side
  g.fillStyle = "#3b3639"; g.fillRect(0, 0, 150, 384);          // grip, charcoal
  g.fillStyle = "#c58792"; g.fillRect(150, 0, 234, 384);        // head, dusty rose
  g.fillStyle = "#b98b6e"; g.fillRect(138, 0, 28, 384);         // rose-gold ring at the step
  g.fillStyle = "#5b5256"; g.fillRect(0, 0, 384, 64);           // inner faces darker
  g.fillStyle = "#6d5f62"; g.fillRect(150, 0, 234, 64);

  // top print on the head and temperature ticks on the grip
  g.save();
  g.translate(180, 224); g.scale(1, 0.74);
  g.fillStyle = "#f3e9e4"; g.font = "bold 24px sans-serif"; g.textBaseline = "middle";
  g.fillText("VELURA", 0, 0);
  g.font = "bold 13px sans-serif"; g.fillStyle = "#e8d2d4";
  g.fillText("ION 230", 118, 2);
  g.restore();
  g.fillStyle = "#cfc6c0";
  for (let i = 0; i < 9; i++) g.fillRect(14 + i * 11, 212, 2, i % 2 ? 10 : 18);
  g.fillStyle = "#c8501e"; g.fillRect(104, 208, 18, 5);

  // grime: blotches and a darker, dirtier lower edge
  for (let i = 0; i < 1400; i++) {
    const x = r() * 384, y = r() * 384;
    g.fillStyle = `rgba(${40 + r() * 30},${28 + r() * 20},${18},${rr(0.02, 0.09)})`;
    g.beginPath(); g.ellipse(x, y, rr(3, 22), rr(2, 10), r() * 3, 0, 7); g.fill();
  }
  // mud on the sides
  for (const y0 of [64, 320]) {
    for (let i = 0; i < 30; i++) {
      g.fillStyle = `rgba(70,52,36,${rr(0.15, 0.4)})`;
      g.beginPath(); g.ellipse(r() * 384, y0 + r() * 64, rr(8, 30), rr(5, 18), r() * 3, 0, 7); g.fill();
    }
  }
  // paint loss: bare grey-white plastic on the head
  g.fillStyle = "#a6a4a0";
  for (let k = 0; k < 9; k++) {
    const cx = rr(170, 370), band = [2, 3, 3, 4, 1, 5][k % 6];
    const cy = band * 64 + rr(6, 58);
    g.beginPath(); g.moveTo(cx, cy);
    for (let a = 1; a < 7; a++) g.lineTo(cx + Math.cos(a) * rr(4, 18), cy + Math.sin(a) * rr(3, 10));
    g.fill();
  }
  // edge wear along the band seams
  for (let i = 0; i < 260; i++) {
    const y = [128, 192, 256, 320][i % 4] + rr(-5, 5), x = r() * 384;
    g.strokeStyle = `rgba(210,200,190,${rr(0.2, 0.55)})`; g.lineWidth = rr(1, 2.4);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(4, 26), y + rr(-2, 2)); g.stroke();
  }
  // scratches
  for (let i = 0; i < 160; i++) {
    g.strokeStyle = `rgba(225,215,205,${rr(0.15, 0.4)})`; g.lineWidth = 1;
    const x = r() * 384, y = r() * 384;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-30, 30), y + rr(-12, 12)); g.stroke();
  }
  // rust streaks bleeding from the pin and tip
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(${120 + r() * 40},${58 + r() * 20},24,${rr(0.15, 0.45)})`;
    const x = [r() * 30 + 128, r() * 40 + 340][i % 2];
    g.fillRect(x, 64 * ((i % 3) + 1) + rr(0, 20), rr(2, 9), rr(10, 40));
  }
  // scorch at the tip
  const sg = g.createLinearGradient(384, 0, 320, 0);
  sg.addColorStop(0, "rgba(20,12,8,0.75)"); sg.addColorStop(1, "rgba(20,12,8,0)");
  g.fillStyle = sg; g.fillRect(320, 64, 64, 320);

  // --- plate: ceramic, stained and scorched
  let [x0, y0, w, h] = R.plate;
  g.fillStyle = "#cbc6b8"; g.fillRect(x0, y0, w, h);
  for (let i = 0; i < 12; i++) { g.fillStyle = "rgba(90,80,60,0.08)"; g.fillRect(x0, y0 + i * 11, w, 2); }
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(${70 + r() * 40},${42 + r() * 20},18,${rr(0.1, 0.4)})`;
    g.beginPath(); g.ellipse(x0 + r() * w, y0 + r() * h, rr(4, 20), rr(3, 12), r() * 3, 0, 7); g.fill();
  }
  const pg = g.createLinearGradient(x0 + w, 0, x0 + w * 0.4, 0);
  pg.addColorStop(0, "rgba(25,15,8,0.8)"); pg.addColorStop(1, "rgba(25,15,8,0)");
  g.fillStyle = pg; g.fillRect(x0, y0, w, h);
  g.strokeStyle = "rgba(40,30,25,0.8)"; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(x0 + 20, y0 + 10); g.lineTo(x0 + 44, y0 + 60); g.lineTo(x0 + 38, y0 + 118); g.stroke();

  // --- metal pin: tarnished rose-gold
  [x0, y0, w, h] = R.metal;
  g.fillStyle = "#a9805f"; g.fillRect(x0, y0, w, h);
  for (let i = 0; i < 60; i++) {
    g.fillStyle = r() < 0.5 ? `rgba(110,60,25,${rr(0.2, 0.5)})` : `rgba(210,190,160,${rr(0.1, 0.3)})`;
    g.fillRect(x0 + r() * w, y0 + r() * h, rr(3, 20), rr(2, 8));
  }
  // --- cord rubber
  [x0, y0, w, h] = R.cord;
  g.fillStyle = "#222124"; g.fillRect(x0, y0, w, h);
  for (let i = 0; i < 30; i++) { g.fillStyle = `rgba(150,140,130,${rr(0.04, 0.12)})`; g.fillRect(x0 + r() * w, y0 + r() * h, rr(5, 30), 2); }
  // --- accent: switch
  [x0, y0, w, h] = R.accent;
  g.fillStyle = "#c8501e"; g.fillRect(x0, y0, w, h);
  g.fillStyle = "#e6d9c8"; g.fillRect(x0 + 40, y0 + 10, 14, h - 20);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(60,30,15,${rr(0.1, 0.35)})`; g.fillRect(x0 + r() * w, y0 + r() * h, rr(3, 15), rr(2, 8)); }

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// --- arm: lofted 6-sided section, inner flat face at y=0, outer toward +y*sign
const RINGS = [
  // z, width, height
  [-0.15, 0.030, 0.011],
  [-0.138, 0.040, 0.019],
  [-0.045, 0.044, 0.019],
  [-0.02, 0.054, 0.019],
  [0.14, 0.054, 0.019],
  [0.15, 0.040, 0.012],
];

function armGeometry(sign) {
  const pos = [], uv = [];
  const prof = (w, h) => [
    [-w / 2, 0], [w / 2, 0], [w / 2, 0.55 * h], [0.34 * w, h], [-0.34 * w, h], [-w / 2, 0.55 * h],
  ];
  const ux = (z) => (z + 0.15) / 0.30 * 384 / 512;
  const vv = (py) => 1 - py / 512;
  const tri = (a, b, c) => {
    const o = sign > 0 ? [a, b, c] : [a, c, b];
    for (const p of o) { pos.push(p[0], p[1], p[2]); uv.push(p[3], p[4]); }
  };
  const P = RINGS.map(([z, w, h]) => prof(w, h).map(([x, y]) => [x, y * sign, z]));
  for (let i = 0; i < RINGS.length - 1; i++) {
    const u0 = ux(RINGS[i][0]), u1 = ux(RINGS[i + 1][0]);
    for (let j = 0; j < 6; j++) {
      const k = (j + 1) % 6;
      const v0 = vv(j * 64), v1 = vv((j + 1) * 64);
      const a = [...P[i][j], u0, v0], b = [...P[i][k], u0, v1];
      const c = [...P[i + 1][k], u1, v1], d = [...P[i + 1][j], u1, v0];
      tri(a, b, c); tri(a, c, d);
    }
  }
  // caps: fan, back reversed
  const cap = (i, front) => {
    const u = Math.min(Math.max(ux(RINGS[i][0]), 0.02), 0.73), v = vv(224);
    const q = P[i].map((p) => [...p, u, v]);
    for (let j = 1; j < 5; j++) front ? tri(q[0], q[j], q[j + 1]) : tri(q[0], q[j + 1], q[j]);
  };
  cap(0, false); cap(RINGS.length - 1, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

function planar(geo, region, pick) {
  geo.computeBoundingBox();
  const bb = geo.boundingBox, p = geo.attributes.position;
  const uv = new Float32Array(p.count * 2);
  const [x0, y0, w, h] = region;
  for (let i = 0; i < p.count; i++) {
    const [a, b] = pick(
      (p.getX(i) - bb.min.x) / Math.max(1e-6, bb.max.x - bb.min.x),
      (p.getY(i) - bb.min.y) / Math.max(1e-6, bb.max.y - bb.min.y),
      (p.getZ(i) - bb.min.z) / Math.max(1e-6, bb.max.z - bb.min.z));
    uv[i * 2] = (x0 + a * w * 0.96 + w * 0.02) / 512;
    uv[i * 2 + 1] = 1 - (y0 + b * h * 0.96 + h * 0.02) / 512;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

export default function make() {
  const tex = makeTexture();
  const body = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.05 });
  const trim = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.35 });

  const root = new THREE.Group();
  const inner = new THREE.Group();
  inner.position.z = 0.0325; // centre the whole thing, cord included
  root.add(inner);

  const H = 0.019;          // arm height
  const PIV_Z = -0.125;     // hinge z

  // lower arm, outer face on the ground
  const lower = new THREE.Mesh(armGeometry(-1), body);
  lower.position.y = H;
  inner.add(lower);

  const lowerPlate = new THREE.BoxGeometry(0.024, 0.003, 0.13);
  planar(lowerPlate, R.plate, (x, y, z) => [z, x]);
  const lp = new THREE.Mesh(lowerPlate, trim);
  lp.position.set(0, H + 0.0015, 0.065);
  inner.add(lp);

  // hinge pin
  const pinG = new THREE.CylinderGeometry(0.010, 0.010, 0.046, 6);
  pinG.rotateZ(Math.PI / 2);
  planar(pinG, R.metal, (x, y, z) => [z, y]);
  const pin = new THREE.Mesh(pinG, trim);
  pin.position.set(0, H, PIV_Z);
  inner.add(pin);

  // upper arm, propped open and slightly twisted
  const hinge = new THREE.Group();
  hinge.position.set(0, H, PIV_Z);
  hinge.rotation.set(-0.12, 0.045, 0.02);
  inner.add(hinge);
  const frame = new THREE.Group();
  frame.position.z = -PIV_Z;
  hinge.add(frame);

  const upper = new THREE.Mesh(armGeometry(1), body);
  frame.add(upper);
  const upperPlateG = new THREE.BoxGeometry(0.024, 0.003, 0.13);
  planar(upperPlateG, R.plate, (x, y, z) => [z, 1 - x]);
  const up = new THREE.Mesh(upperPlateG, trim);
  up.position.set(0, -0.0015, 0.065);
  frame.add(up);

  // slide switch on the grip
  const swG = new THREE.BoxGeometry(0.011, 0.004, 0.022);
  planar(swG, R.accent, (x, y, z) => [z, x]);
  const sw = new THREE.Mesh(swG, body);
  sw.position.set(0.003, H + 0.002, -0.088);
  frame.add(sw);

  // cord: strain-relief boot and a torn stub
  const bootG = new THREE.CylinderGeometry(0.0075, 0.0045, 0.026, 6, 1, true);
  bootG.rotateX(Math.PI / 2);
  planar(bootG, R.cord, (x, y, z) => [x, z]);
  const boot = new THREE.Mesh(bootG, body);
  boot.position.set(0, 0.0125, -0.153);
  inner.add(boot);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.0125, -0.165),
    new THREE.Vector3(0.002, 0.008, -0.185),
    new THREE.Vector3(0.018, 0.0036, -0.205),
    new THREE.Vector3(0.045, 0.0034, -0.208),
    new THREE.Vector3(0.068, 0.0034, -0.196),
  ]);
  const cordG = new THREE.TubeGeometry(curve, 4, 0.0033, 5, false);
  const cu = cordG.attributes.uv;
  for (let i = 0; i < cu.count; i++) {
    cu.setXY(i, (R.cord[0] + 10 + cu.getX(i) * 100) / 512, 1 - (R.cord[1] + 10 + cu.getY(i) * 100) / 512);
  }
  inner.add(new THREE.Mesh(cordG, body));

  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return root;
}
