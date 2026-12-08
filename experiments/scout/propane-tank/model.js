import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Junked 20 lb (9 kg) propane cylinder: faded cream paint, rusted feet and
// seam, a dented side, a bent collar. About 0.32 m wide, 0.48 m tall.

const TEX = 1024;
const BODY_H = 768; // canvas rows 0..768 are the body paint, 768..1024 is bare steel
const Y_MIN = 0.05;
const Y_MAX = 0.402;

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function worldToRow(y) {
  return BODY_H * (1 - (y - Y_MIN) / (Y_MAX - Y_MIN));
}

function makeTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = TEX;
  const g = c.getContext("2d");
  const R = rng(7);

  // ---- body paint: faded cream ----
  g.fillStyle = "#cfc8b0";
  g.fillRect(0, 0, TEX, BODY_H);
  // mottled grime, wraps horizontally
  for (let i = 0; i < 900; i++) {
    const x = R() * TEX, y = R() * BODY_H, r = 8 + R() * 40;
    const a = 0.015 + R() * 0.03;
    g.fillStyle = R() < 0.5 ? `rgba(90,80,55,${a})` : `rgba(235,230,210,${a})`;
    for (const ox of [-TEX, 0, TEX]) {
      g.beginPath(); g.ellipse(x + ox, y, r, r * (0.5 + R()), 0, 0, 7); g.fill();
    }
  }
  // vertical grime runs from the top shoulder
  for (let i = 0; i < 70; i++) {
    const x = R() * TEX, y0 = R() * 200, len = 60 + R() * 320;
    const gr = g.createLinearGradient(0, y0, 0, y0 + len);
    gr.addColorStop(0, "rgba(70,55,35,0.22)"); gr.addColorStop(1, "rgba(70,55,35,0)");
    g.fillStyle = gr; g.fillRect(x, y0, 3 + R() * 6, len);
  }

  // stencilled PROPANE, front centre (u = 0.5), above the seam
  g.save();
  g.fillStyle = "#3b3a36";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 78px Arial, Helvetica, sans-serif";
  g.fillText("PROPANE", TEX / 2, worldToRow(0.285));
  g.restore();
  // yellow warning label below the seam
  const lx = TEX / 2 - 115, ly = worldToRow(0.205), lw = 230, lh = worldToRow(0.115) - ly;
  g.fillStyle = "#d9b32a"; g.fillRect(lx, ly, lw, lh);
  g.fillStyle = "#1c1b19"; g.fillRect(lx, ly, lw, 14); g.fillRect(lx, ly + lh - 14, lw, 14);
  // flame icon
  g.fillStyle = "#b32a1c";
  const cx = TEX / 2, fy = ly + lh - 30, ft = ly + 24;
  g.beginPath();
  g.moveTo(cx + 4, ft);
  g.quadraticCurveTo(cx + 12, ft + 40, cx + 40, ft + 75);
  g.quadraticCurveTo(cx + 52, fy - 20, cx, fy);
  g.quadraticCurveTo(cx - 52, fy - 15, cx - 36, ft + 78);
  g.quadraticCurveTo(cx - 28, ft + 60, cx - 16, ft + 62);
  g.quadraticCurveTo(cx - 12, ft + 30, cx + 4, ft);
  g.fill();
  g.fillStyle = "#1c1b19";
  for (let i = 0; i < 4; i++) g.fillRect(lx + 14, ly + 40 + i * 18, 52 - i * 6, 5);
  for (let i = 0; i < 4; i++) g.fillRect(lx + lw - 66 + i * 6, ly + 40 + i * 18, 52 - i * 6, 5);
  // label wear: peeled corner and scratches
  g.fillStyle = "#cfc8b0";
  g.beginPath(); g.moveTo(lx + lw - 50, ly); g.lineTo(lx + lw, ly); g.lineTo(lx + lw, ly + 40); g.closePath(); g.fill();
  g.fillStyle = "rgba(120,100,70,0.35)"; g.fillRect(lx, ly, lw, lh);

  // small back-side blue stripe/band for a second look (back at u = 0 / 1)
  g.fillStyle = "rgba(60,90,120,0.55)";
  for (const bx of [0, TEX - 130]) g.fillRect(bx, worldToRow(0.34), 130, 70);

  // seam + rust
  const rustCol = (a) => `rgba(${130 + R() * 40 | 0},${58 + R() * 25 | 0},${24},${a})`;
  const seamRow = worldToRow(0.23);
  g.fillStyle = "rgba(90,45,20,0.55)"; g.fillRect(0, seamRow - 7, TEX, 14);
  for (let i = 0; i < 120; i++) { // rust drips down from the seam
    const x = R() * TEX, len = 20 + R() * 150;
    const gr = g.createLinearGradient(0, seamRow, 0, seamRow + len);
    gr.addColorStop(0, rustCol(0.7)); gr.addColorStop(1, rustCol(0));
    g.fillStyle = gr; g.fillRect(x, seamRow, 2 + R() * 5, len);
  }
  // rust blooms: bottom dome, top shoulder, random blisters
  const bloom = (x, y, r, a) => {
    for (const ox of [-TEX, 0, TEX]) {
      const gr = g.createRadialGradient(x + ox, y, 0, x + ox, y, r);
      gr.addColorStop(0, rustCol(a)); gr.addColorStop(0.6, rustCol(a * 0.6)); gr.addColorStop(1, rustCol(0));
      g.fillStyle = gr; g.beginPath(); g.arc(x + ox, y, r, 0, 7); g.fill();
    }
  };
  for (let i = 0; i < 200; i++) bloom(R() * TEX, BODY_H * (0.86 + R() * 0.14), 8 + R() * 26, 0.6);
  for (let i = 0; i < 60; i++) bloom(R() * TEX, BODY_H * (R() * 0.08), 6 + R() * 18, 0.5);
  for (let i = 0; i < 90; i++) bloom(R() * TEX, BODY_H * (0.1 + R() * 0.75), 3 + R() * 9, 0.55);
  // large scraped-to-bare-metal patch near the dent side
  for (let i = 0; i < 5; i++) bloom(640 + R() * 120, worldToRow(0.17) + R() * 60 - 30, 25 + R() * 20, 0.6);
  // scratches
  g.lineWidth = 1.5;
  for (let i = 0; i < 60; i++) {
    const x = R() * TEX, y = R() * BODY_H;
    g.strokeStyle = R() < 0.6 ? "rgba(70,60,50,0.5)" : "rgba(235,235,225,0.45)";
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 90, y + (R() - 0.5) * 30); g.stroke();
  }

  // ---- bare steel / rusty dark metal, rows 768..1024 ----
  g.fillStyle = "#4a4640"; g.fillRect(0, BODY_H, TEX, TEX - BODY_H);
  for (let i = 0; i < 1400; i++) {
    const x = R() * TEX, y = BODY_H + R() * (TEX - BODY_H), r = 2 + R() * 14;
    g.fillStyle = R() < 0.55 ? `rgba(110,60,32,${0.1 + R() * 0.25})` : `rgba(20,18,16,${0.1 + R() * 0.25})`;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  for (let i = 0; i < 150; i++) {
    const x = R() * TEX, y = BODY_H + R() * (TEX - BODY_H);
    g.fillStyle = `rgba(150,80,35,${0.2 + R() * 0.3})`; g.fillRect(x, y, 2 + R() * 3, 8 + R() * 30);
  }

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// Region of the steel strip all non-body parts sample from.
function steelUV(geo) {
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    uv.setXY(i, 0.2 + 0.6 * (0.5 + p.getX(i) * 1.2 + p.getZ(i) * 0.6), 0.03 + 0.2 * Math.min(1, Math.max(0, p.getY(i) * 1.8)));
  }
  uv.needsUpdate = true;
  return geo;
}

function segment(a, b, r, sides = 5) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.CylinderGeometry(r, r, dir.length(), sides, 1);
  g.applyMatrix4(new THREE.Matrix4().compose(
    new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5),
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()),
    new THREE.Vector3(1, 1, 1)));
  return g;
}

export default function make() {
  const group = new THREE.Group();
  const map = makeTexture();

  // ---------- body (lathe, two welded halves) ----------
  const prof = [
    [0.0, 0.05], [0.075, 0.05], [0.125, 0.065], [0.152, 0.095], [0.16, 0.14], [0.16, 0.19],
    [0.16, 0.222], [0.1635, 0.23], [0.16, 0.238], [0.16, 0.27], [0.16, 0.31],
    [0.15, 0.345], [0.125, 0.375], [0.085, 0.393], [0.05, 0.4], [0.0, 0.402],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.LatheGeometry(prof, 20);
  body.rotateY(Math.PI); // front (+Z) lands at u = 0.5

  // dent on the front-left flank, pressed in
  {
    const p = body.attributes.position;
    const ca = Math.atan2(-0.9, 0.55), cy = 0.19; // direction in x/z
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const r = Math.hypot(x, z);
      if (r < 0.1 || y > 0.3) continue;
      let da = Math.atan2(x, z) - Math.atan2(-0.8, 0.6);
      da = Math.atan2(Math.sin(da), Math.cos(da));
      const d2 = (da * 0.16) ** 2 + (y - cy) ** 2;
      const k = 1 - 0.03 * Math.exp(-d2 / 0.0016) / r;
      p.setXYZ(i, x * k, y, z * k);
    }
    body.computeVertexNormals();
  }
  // uv: wrap angle -> u (mirrored fix), height -> v in the body region
  {
    const p = body.attributes.position, uv = body.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const v = 0.25 + 0.75 * Math.min(1, Math.max(0, (p.getY(i) - Y_MIN) / (Y_MAX - Y_MIN)));
      uv.setXY(i, uv.getX(i), v);
    }
  }
  const bodyMat = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.35 });
  const bodyMesh = new THREE.Mesh(body, bodyMat);
  bodyMesh.name = "body";
  group.add(bodyMesh);

  // ---------- steel parts: foot ring, collar, legs ----------
  const steel = [];
  // foot ring (lathe, closed profile)
  const ringProf = [[0.14, 0.0], [0.15, 0.0], [0.15, 0.03], [0.14, 0.06], [0.13, 0.055], [0.135, 0.03], [0.133, 0.0]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const foot = new THREE.LatheGeometry(ringProf, 20);
  // squash one side: the ring has been trodden flat
  {
    const p = foot.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      if (z < -0.08 && x > 0.02) p.setY(i, p.getY(i) * 0.85 + 0.003);
    }
  }
  steel.push(foot);
  // notches in foot ring read as feet: three small blocks
  // collar ring (slightly bent)
  const ringR = 0.098, ringY = 0.468;
  const ring = new THREE.TorusGeometry(ringR, 0.011, 5, 20);
  ring.rotateX(Math.PI / 2);
  {
    const p = ring.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const a = Math.atan2(x, z);
      const d = Math.atan2(Math.sin(a - 2.2), Math.cos(a - 2.2));
      p.setY(i, p.getY(i) + 0.016 * Math.exp(-d * d / 0.25) - 0.004 * Math.cos(a * 2));
    }
  }
  ring.translate(0, ringY, 0);
  steel.push(ring);
  // legs welded from shoulder to collar
  const legAngles = [0.7, 2.3, 3.9, 5.5];
  legAngles.forEach((a, i) => {
    const top = new THREE.Vector3(Math.sin(a) * ringR, ringY - 0.004, Math.cos(a) * ringR);
    const bot = new THREE.Vector3(Math.sin(a) * 0.128, 0.372, Math.cos(a) * 0.128);
    if (i === 1) top.y += 0.016; // follows the bent section
    steel.push(segment(bot, top, 0.0095, 5));
  });
  // little bar across, at the valve side, protects the stem
  steel.push(segment(new THREE.Vector3(-0.085, 0.425, -0.02), new THREE.Vector3(0.085, 0.425, -0.02), 0.004, 4));
  // valve neck (steel) on the dome
  const neck = new THREE.CylinderGeometry(0.026, 0.032, 0.03, 8);
  neck.translate(0, 0.412, 0);
  steel.push(neck);
  steel.forEach(steelUV);
  const steelMat = new THREE.MeshStandardMaterial({ map, roughness: 0.75, metalness: 0.45 });
  const steelMesh = new THREE.Mesh(mergeGeometries(steel), steelMat);
  steelMesh.name = "steel";
  group.add(steelMesh);

  // ---------- brass valve ----------
  const brass = [];
  const vb = new THREE.CylinderGeometry(0.02, 0.024, 0.032, 8); vb.translate(0, 0.44, 0.0); brass.push(vb);
  const outlet = new THREE.CylinderGeometry(0.011, 0.013, 0.04, 6);
  outlet.rotateX(Math.PI / 2); outlet.translate(0, 0.442, 0.035); brass.push(outlet);
  const outNut = new THREE.CylinderGeometry(0.0155, 0.0155, 0.012, 6);
  outNut.rotateX(Math.PI / 2); outNut.translate(0, 0.442, 0.058); brass.push(outNut);
  const relief = new THREE.CylinderGeometry(0.008, 0.01, 0.025, 6);
  relief.rotateZ(Math.PI / 2); relief.translate(-0.028, 0.44, 0); brass.push(relief);
  const stem = new THREE.CylinderGeometry(0.006, 0.006, 0.03, 5); stem.translate(0, 0.468, 0); brass.push(stem);
  const brassMat = new THREE.MeshStandardMaterial({ color: 0x9a7a3a, roughness: 0.5, metalness: 0.8 });
  const brassMesh = new THREE.Mesh(mergeGeometries(brass), brassMat);
  brassMesh.name = "valve";
  group.add(brassMesh);

  // ---------- red triangular hand wheel (OPD), tilted a bit ----------
  const wheel = new THREE.CylinderGeometry(0.052, 0.052, 0.012, 3);
  wheel.rotateY(Math.PI / 6);
  wheel.translate(0, 0, 0);
  wheel.rotateZ(0.12);
  wheel.translate(0, 0.472, 0);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x9c2a1c, roughness: 0.55, metalness: 0.1, flatShading: true });
  const wheelMesh = new THREE.Mesh(wheel, wheelMat);
  wheelMesh.name = "handwheel";
  group.add(wheelMesh);

  group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return group;
}
