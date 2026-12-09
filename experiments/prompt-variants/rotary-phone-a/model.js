import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Rotary phone, faded red, found as junk. Metres, Y up, front +Z, origin on the ground.
// One 512 px texture: top-left 256x256 is the dial, the bottom half is the body's dirty paint.

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const r = rng(7);
  g.fillStyle = "#222";
  g.fillRect(0, 0, 512, 512);

  // ---------- body paint, bottom half (canvas y 256..512; v=0 is the bottom edge) ----------
  const bodyTop = 256, bodyH = 256;
  const grad = g.createLinearGradient(0, bodyTop, 0, 512);
  grad.addColorStop(0, "#8c4236"); // upper surfaces: sun-faded red
  grad.addColorStop(0.6, "#6a2820");
  grad.addColorStop(1, "#30221d"); // dirt at the foot
  g.fillStyle = grad;
  g.fillRect(0, bodyTop, 512, bodyH);
  // blotchy fading
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "190,150,130" : "50,30,25"},${0.05 + r() * 0.1})`;
    const x = r() * 512, y = bodyTop + r() * bodyH, w = 20 + r() * 70;
    g.beginPath(); g.ellipse(x, y, w, w * (0.3 + r() * 0.5), r() * 3, 0, 6.3); g.fill();
  }
  // rust drips
  for (let i = 0; i < 14; i++) {
    const x = r() * 512, y = bodyTop + r() * 120, l = 30 + r() * 90;
    const gr = g.createLinearGradient(0, y, 0, y + l);
    gr.addColorStop(0, "rgba(110,60,25,0.55)"); gr.addColorStop(1, "rgba(110,60,25,0)");
    g.fillStyle = gr; g.fillRect(x, y, 3 + r() * 5, l);
  }
  // chips showing dark underlay, scratches
  for (let i = 0; i < 14; i++) {
    g.fillStyle = r() < 0.7 ? "#2a2220" : "#8a8c86";
    const x = r() * 512, y = bodyTop + r() * bodyH, w = 2 + r() * 5;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + r() * 4); g.lineTo(x + r() * 4, y + w); g.fill();
  }
  g.lineWidth = 1;
  for (let i = 0; i < 60; i++) {
    g.strokeStyle = `rgba(${r() < 0.5 ? "20,15,12" : "220,200,190"},${0.2 + r() * 0.3})`;
    const x = r() * 512, y = bodyTop + r() * bodyH, a = r() * 6.3, l = 8 + r() * 40;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // dust speckle
  for (let i = 0; i < 1500; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "200,190,170" : "30,20,18"},${0.08 + r() * 0.14})`;
    g.fillRect(r() * 512, bodyTop + r() * bodyH, 1 + r() * 2, 1 + r() * 2);
  }

  // ---------- dial, top-left 256x256 ----------
  const S = 256, cx = 128, cy = 128;
  g.save();
  g.beginPath(); g.rect(0, 0, S, S); g.clip();
  g.fillStyle = "#1c1a18"; g.fillRect(0, 0, S, S);
  // outer worn chrome ring
  const ring = g.createRadialGradient(cx, cy, 100, cx, cy, 127);
  ring.addColorStop(0, "#8d8a82"); ring.addColorStop(0.5, "#c3c0b6"); ring.addColorStop(1, "#6c6962");
  g.fillStyle = ring; g.beginPath(); g.arc(cx, cy, 127, 0, 6.3); g.fill();
  // number plate (yellowed card)
  g.fillStyle = "#cfc29a"; g.beginPath(); g.arc(cx, cy, 116, 0, 6.3); g.fill();
  const pos = (k, rad) => {
    const a = (60 + 30 * k) * Math.PI / 180;
    return [cx + Math.cos(a) * rad, cy - Math.sin(a) * rad];
  };
  const digits = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
  g.fillStyle = "#2a2622"; g.font = "bold 26px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  digits.forEach((d, k) => { const [x, y] = pos(k, 80); g.fillText(d, x, y + 1); });
  // finger wheel with holes (even-odd)
  g.beginPath();
  g.arc(cx, cy, 106, 0, 6.3);
  g.arc(cx, cy, 42, 0, 6.3, true);
  for (let k = 0; k < 10; k++) { const [x, y] = pos(k, 80); g.moveTo(x + 19, y); g.arc(x, y, 19, 0, 6.3, true); }
  const wheel = g.createRadialGradient(cx, cy, 40, cx, cy, 106);
  wheel.addColorStop(0, "#5a5852"); wheel.addColorStop(0.5, "#8a877e"); wheel.addColorStop(1, "#4d4b46");
  g.fillStyle = wheel; g.fill("evenodd");
  // hole edges
  g.strokeStyle = "rgba(20,18,16,0.7)"; g.lineWidth = 2;
  for (let k = 0; k < 10; k++) { const [x, y] = pos(k, 80); g.beginPath(); g.arc(x, y, 19, 0, 6.3); g.stroke(); }
  // centre card label
  g.fillStyle = "#d9cfae"; g.beginPath(); g.arc(cx, cy, 36, 0, 6.3); g.fill();
  g.strokeStyle = "#6a1f1a"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 31, 0, 6.3); g.stroke();
  g.fillStyle = "#3a2a24"; g.font = "bold 13px Arial, sans-serif";
  g.fillText("TEL", cx, cy - 8); g.fillText("21-555", cx, cy + 9);
  // grime on dial
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(${r() < 0.5 ? "60,45,30" : "170,150,110"},${0.06 + r() * 0.1})`;
    const a = r() * 6.3, d = r() * 110;
    g.beginPath(); g.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 8 + r() * 24, 4 + r() * 14, r() * 3, 0, 6.3); g.fill();
  }
  for (let i = 0; i < 25; i++) {
    g.strokeStyle = `rgba(230,225,210,${0.15 + r() * 0.25})`; g.lineWidth = 1;
    const a = r() * 6.3, d = r() * 100, aa = r() * 6.3, l = 6 + r() * 28;
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(aa) * l, y + Math.sin(aa) * l); g.stroke();
  }
  // rust speckle on the chrome ring
  for (let i = 0; i < 90; i++) {
    const a = r() * 6.3, d = 108 + r() * 18;
    g.fillStyle = `rgba(120,60,25,${0.3 + r() * 0.4})`;
    g.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2 + r() * 3, 2 + r() * 3);
  }
  g.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// Planar projection of the body's paint onto positions (world metres) into the bottom half.
function bodyUV(geo) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  g.clearGroups();
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let a, b;
    if (ay >= ax && ay >= az) { a = x; b = z * 0.9 + 0.1; }
    else if (ax >= az) { a = z * 1.2; b = y; }
    else { a = x; b = y; }
    uv[i * 2] = THREE.MathUtils.clamp((a + 0.16) / 0.32, 0.01, 0.99);
    uv[i * 2 + 1] = THREE.MathUtils.clamp(0.02 + (b / 0.2) * 0.46, 0.01, 0.49);
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

export default function make() {
  const tex = makeTexture();
  const group = new THREE.Group();
  group.name = "rotary phone";

  const paint = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.05 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1b1a18, roughness: 0.85 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x8c8a80, roughness: 0.45, metalness: 0.7 });
  const dialMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, metalness: 0.2 });

  // ----- body: side profile (z, y) extruded across x -----
  const W = 0.21;
  const prof = [[-0.105, 0], [0.12, 0], [0.12, 0.03], [0.10, 0.045], [0.0, 0.112], [-0.045, 0.118], [-0.105, 0.085]];
  const shape = new THREE.Shape(prof.map(([z, y]) => new THREE.Vector2(z, y)));
  const bodyG = new THREE.ExtrudeGeometry(shape, { depth: W, bevelEnabled: false, steps: 1 });
  bodyG.translate(0, 0, -W / 2);
  bodyG.rotateY(-Math.PI / 2);

  // cradle prongs
  const parts = [bodyUV(bodyG)];
  for (const sx of [-1, 1]) {
    const pr = new THREE.BoxGeometry(0.034, 0.04, 0.06);
    pr.translate(sx * 0.078, 0.1125, -0.04);
    parts.push(bodyUV(pr));
  }

  // handset: two cups and a grip, resting a little askew
  const hs = [];
  for (const sx of [-1, 1]) {
    const cup = new THREE.CylinderGeometry(0.024, 0.036, 0.056, 8, 1);
    cup.translate(sx * 0.078, 0.16, -0.04);
    hs.push(bodyUV(cup));
  }
  const grip = new THREE.CylinderGeometry(0.014, 0.014, 0.156, 6, 1);
  grip.rotateZ(Math.PI / 2);
  grip.scale(1, 0.95, 1.15);
  grip.translate(0, 0.172, -0.04);
  hs.push(bodyUV(grip));
  const handset = mergeGeometries(hs);
  handset.translate(0, 0, 0.04);
  handset.rotateY(0.06);
  handset.translate(0, 0, -0.04);
  parts.push(handset);

  const bodyMesh = new THREE.Mesh(mergeGeometries(parts), paint);
  bodyMesh.name = "body and handset";
  group.add(bodyMesh);

  // ----- dial on the sloped front -----
  const dz = 0.05, dy = 0.0785;
  const tilt = Math.atan2(0.1, 0.067); // angle of the face normal from +Z
  const dialGroup = new THREE.Group();
  dialGroup.position.set(0, dy, dz);
  dialGroup.rotation.x = -tilt;
  const face = new THREE.CircleGeometry(0.047, 20);
  const fuv = face.attributes.uv;
  for (let i = 0; i < fuv.count; i++) fuv.setXY(i, fuv.getX(i) * 0.5, 0.5 + fuv.getY(i) * 0.5);
  face.translate(0, 0, 0.003);
  dialGroup.add(new THREE.Mesh(face, dialMat));
  // metal rim
  const rim = new THREE.CylinderGeometry(0.0485, 0.0485, 0.006, 16, 1, true);
  rim.rotateX(Math.PI / 2);
  rim.translate(0, 0, 0.0015);
  dialGroup.add(new THREE.Mesh(rim, metal));
  // finger stop
  const stop = new THREE.BoxGeometry(0.008, 0.016, 0.006);
  const sa = -55 * Math.PI / 180;
  stop.rotateZ(sa - Math.PI / 2 + Math.PI / 2);
  stop.translate(Math.cos(sa) * 0.045, Math.sin(sa) * 0.045, 0.006);
  dialGroup.add(new THREE.Mesh(stop, metal));
  group.add(dialGroup);

  // ----- cut cord: leaves the left cup, falls down the side and lies on the ground, frayed end -----
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.108, 0.165, -0.04),
    new THREE.Vector3(-0.14, 0.14, -0.04),
    new THREE.Vector3(-0.15, 0.06, -0.02),
    new THREE.Vector3(-0.135, 0.006, 0.03),
    new THREE.Vector3(-0.1, 0.004, 0.1),
    new THREE.Vector3(-0.11, 0.004, 0.17),
  ]);
  const cord = new THREE.Mesh(new THREE.TubeGeometry(curve, 7, 0.004, 4, false), rubber);
  cord.name = "cut cord";
  group.add(cord);

  return group;
}
