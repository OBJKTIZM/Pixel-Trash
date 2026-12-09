import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const S = 512;
// atlas rectangles in canvas pixels [x0, y0, x1, y1], top-left origin
const BODY = [6, 6, 250, 250];
const DIAL = [258, 2, 510, 254];
const CORD = [6, 262, 250, 506];
const METAL = [262, 262, 506, 506];

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function rectUV(r) {
  return [r[0] / S, 1 - r[3] / S, r[2] / S, 1 - r[1] / S];
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d");
  const R = rng(7);

  // bakelite body: faded olive green, grimy, rusty streaks
  g.fillStyle = "#566244";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 120; i++) {
    const x = R() * 256, y = R() * 256, r = 6 + R() * 30;
    g.fillStyle = R() < 0.5 ? "rgba(20,24,12,0.07)" : "rgba(150,160,110,0.05)";
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  for (let i = 0; i < 30; i++) {            // rust and damp streaks
    const x = R() * 256, y = R() * 200;
    const gr = g.createLinearGradient(x, y, x, y + 40 + R() * 56);
    gr.addColorStop(0, "rgba(120,60,24,0.40)");
    gr.addColorStop(1, "rgba(120,60,24,0)");
    g.fillStyle = gr; g.fillRect(x, y, 2 + R() * 6, 100);
  }
  g.strokeStyle = "rgba(205,210,175,0.35)"; g.lineWidth = 1;
  for (let i = 0; i < 18; i++) {            // scratches
    const x = R() * 256, y = R() * 256, a = R() * 6.28, l = 6 + R() * 30;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.strokeStyle = "rgba(10,10,6,0.7)"; g.lineWidth = 1.5;   // crack
  g.beginPath(); g.moveTo(190, 0); g.lineTo(178, 50); g.lineTo(190, 92); g.lineTo(172, 150); g.stroke();
  g.fillStyle = "rgba(220,215,185,0.35)";                   // chipped paint, worn bare
  for (let i = 0; i < 24; i++) { g.fillRect(R() * 256, R() * 256, 2 + R() * 7, 2 + R() * 4); }

  // dial face, 256 px circle
  g.save(); g.translate(256, 0); g.beginPath(); g.rect(0, 0, 256, 256); g.clip();
  g.fillStyle = "#3b3d38"; g.fillRect(0, 0, 256, 256);
  g.translate(128, 128);
  g.fillStyle = "#8d8e86"; g.beginPath(); g.arc(0, 0, 127, 0, 7); g.fill();     // metal wheel
  g.strokeStyle = "#4b4c47"; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 123, 0, 7); g.stroke();
  const stopDeg = -60;                        // finger stop sits here (clockwise from 3 o'clock)
  g.font = "bold 28px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  for (let k = 1; k <= 10; k++) {
    const a = (stopDeg - 30 * k - 14) * Math.PI / 180 - 0.25 * 0;
    const x = Math.cos(a) * 88, y = Math.sin(a) * 88;
    g.fillStyle = "#17181a"; g.beginPath(); g.arc(x, y, 23, 0, 7); g.fill();
    g.fillStyle = "#d9d7c4"; g.fillText(String(k % 10), x, y + 1);
  }
  g.fillStyle = "#c9c4a8"; g.beginPath(); g.arc(0, 0, 44, 0, 7); g.fill();          // number card
  g.strokeStyle = "#6a6755"; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 44, 0, 7); g.stroke();
  g.save(); g.rotate(-95 * Math.PI / 180);
  g.fillStyle = "#6b3b2a"; g.font = "bold 17px sans-serif"; g.fillText("VOXLIN", 0, -9);
  g.font = "13px sans-serif"; g.fillText("5-2047", 0, 11); g.restore();
  g.restore();

  // cord: dark rubber, cloth fray flecks
  g.fillStyle = "#26231f"; g.fillRect(0, 256, 256, 256);
  for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(${90 + R() * 40},${80 + R() * 30},60,0.2)`; g.fillRect(R() * 256, 256 + R() * 256, 2, 8); }

  // metal: scuffed steel
  g.fillStyle = "#6f716c"; g.fillRect(256, 256, 256, 256);
  for (let i = 0; i < 160; i++) { g.fillStyle = R() < 0.5 ? "rgba(255,255,255,0.10)" : "rgba(40,30,20,0.18)"; g.fillRect(256 + R() * 256, 256 + R() * 256, 12 + R() * 30, 1 + R() * 2); }
  for (let i = 0; i < 20; i++) { g.fillStyle = "rgba(130,70,30,0.35)"; g.beginPath(); g.arc(256 + R() * 256, 256 + R() * 256, 3 + R() * 9, 0, 7); g.fill(); }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// planar projection per dominant normal axis into an atlas rectangle
function boxProject(geo, rect) {
  const [u0, v0, u1, v1] = rectUV(rect);
  geo.computeBoundingBox();
  const b = geo.boundingBox, p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  const sz = b.getSize(new THREE.Vector3());
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let a, c, sa, sc;
    if (ay >= ax && ay >= az) { a = p.getX(i) - b.min.x; c = p.getZ(i) - b.min.z; sa = sz.x; sc = sz.z; }
    else if (ax >= az) { a = p.getZ(i) - b.min.z; c = p.getY(i) - b.min.y; sa = sz.z; sc = sz.y; }
    else { a = p.getX(i) - b.min.x; c = p.getY(i) - b.min.y; sa = sz.x; sc = sz.y; }
    uv.setXY(i, u0 + (a / (sa || 1)) * (u1 - u0), v0 + (c / (sc || 1)) * (v1 - v0));
  }
}

function prep(geo) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
  g.clearGroups();
  return g;
}

export default function make() {
  const group = new THREE.Group();
  const map = makeTexture();
  const bakelite = new THREE.MeshStandardMaterial({ map, roughness: 0.5, metalness: 0.0 });
  const metalMat = new THREE.MeshStandardMaterial({ map, roughness: 0.4, metalness: 0.35 });

  const parts = [];
  const add = (geo, rect, matrix) => {
    let g = prep(geo);
    if (matrix) g.applyMatrix4(matrix);
    g.computeVertexNormals();
    boxProject(g, rect);
    parts.push(g);
  };

  // base: side profile (z, y) extruded across x
  const sh = new THREE.Shape();
  const prof = [[-0.11, 0], [0.11, 0], [0.11, 0.035], [0.095, 0.045], [-0.025, 0.095], [-0.09, 0.1], [-0.11, 0.085]];
  prof.forEach(([z, y], i) => (i ? sh.lineTo(z, y) : sh.moveTo(z, y)));
  let base = new THREE.ExtrudeGeometry(sh, { depth: 0.22, bevelEnabled: false });
  base.translate(0, 0, -0.11);
  base.rotateY(-Math.PI / 2);
  add(base, BODY);

  // handset (tilted a little, askew on its cradle)
  const pivot = new THREE.Vector3(0.066, 0.098, -0.06);
  const hm = new THREE.Matrix4()
    .makeTranslation(pivot.x, pivot.y, pivot.z)
    .multiply(new THREE.Matrix4().makeRotationY(0.1))
    .multiply(new THREE.Matrix4().makeRotationZ(-0.05))
    .multiply(new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z));
  for (const sx of [-1, 1]) {
    const cup = new THREE.CylinderGeometry(0.029, 0.036, 0.052, 8, 1);
    add(cup, BODY, new THREE.Matrix4().multiplyMatrices(hm, new THREE.Matrix4().makeTranslation(sx * 0.066, 0.124, -0.06)));
  }
  const handle = new THREE.CylinderGeometry(0.014, 0.014, 0.14, 6, 1);
  handle.rotateZ(Math.PI / 2);
  add(handle, BODY, new THREE.Matrix4().multiplyMatrices(hm, new THREE.Matrix4().makeTranslation(0, 0.152, -0.06)));

  // finger stop on the dial rim
  const th = Math.atan2(0.05, 0.12);
  const dm = new THREE.Matrix4().makeTranslation(0.0, 0.0737, 0.0365).multiply(new THREE.Matrix4().makeRotationX(th));
  add(new THREE.BoxGeometry(0.012, 0.018, 0.014), METAL,
    new THREE.Matrix4().multiplyMatrices(dm, new THREE.Matrix4().makeTranslation(0.0475, 0.006, 0.033)));

  // dangling cord, torn off
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.1, 0.035, -0.05), new THREE.Vector3(-0.15, 0.028, -0.05),
    new THREE.Vector3(-0.2, 0.008, -0.02), new THREE.Vector3(-0.26, 0.006, 0.04), new THREE.Vector3(-0.31, 0.006, 0.03)]);
  const cord = prep(new THREE.TubeGeometry(curve, 4, 0.007, 5, false));
  cord.computeVertexNormals();
  boxProject(cord, CORD);
  parts.push(cord);

  const body = new THREE.Mesh(mergeGeometries(parts, false), bakelite);
  group.add(body);

  // dial wheel
  const disc = prep(new THREE.CylinderGeometry(0.052, 0.052, 0.008, 16, 1));
  const [du0, dv0, du1, dv1] = rectUV(DIAL);
  const [mu0, mv0, mu1, mv1] = rectUV(METAL);
  const nn = disc.attributes.normal, uv = disc.attributes.uv;
  for (let i = 0; i < disc.attributes.position.count; i++) {
    if (nn.getY(i) > 0.5) {
      const rot = 0; // dial face rotation fix
      const x = uv.getX(i) - 0.5, y = uv.getY(i) - 0.5;
      uv.setXY(i, du0 + (0.5 + x) * (du1 - du0), dv0 + (0.5 + y) * (dv1 - dv0));
    } else uv.setXY(i, mu0 + (mu1 - mu0) * 0.5, mv0 + (mv1 - mv0) * 0.5);
  }
  disc.applyMatrix4(dm);
  group.add(new THREE.Mesh(disc, metalMat));

  group.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  return group;
}
