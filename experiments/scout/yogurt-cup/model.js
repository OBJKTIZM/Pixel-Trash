import * as THREE from "three";

// Yogurt cup, found junk. Real size in metres; Y up, front faces +Z.
// Texture atlas 512x512: top half = cup wall wrap (front at u 0.5),
// bottom-left = foil lid, bottom-middle = flange plastic, bottom-right = yogurt.

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function drawTexture() {
  const c = makeCanvas(512, 512);
  const g = c.getContext("2d");
  const rand = rng(7);

  // ---- cup wall (0..512 x 0..256) ----
  g.fillStyle = "#e9e2d2";
  g.fillRect(0, 0, 512, 256);
  // label band: berry pink body, cream top neck
  g.fillStyle = "#c63d62";
  g.fillRect(0, 34, 512, 196);
  // darker lower band
  g.fillStyle = "#8f2a47";
  g.fillRect(0, 196, 512, 34);
  // wavy cream stripe under neck
  g.fillStyle = "#f3ecdc";
  g.beginPath();
  g.moveTo(0, 34);
  for (let x = 0; x <= 512; x += 16) g.lineTo(x, 50 + Math.sin(x / 512 * Math.PI * 8) * 7);
  g.lineTo(512, 34);
  g.closePath(); g.fill();
  // front panel (centered x=256): cream oval badge
  g.fillStyle = "#f6efdf";
  g.beginPath(); g.ellipse(256, 146, 98, 54, 0, 0, 7); g.fill();
  g.strokeStyle = "#8f2a47"; g.lineWidth = 4;
  g.beginPath(); g.ellipse(256, 146, 92, 48, 0, 0, 7); g.stroke();
  // strawberry
  g.save(); g.translate(256, 146); g.scale(0.85, 0.85); g.translate(-256, -128);
  g.fillStyle = "#d8223f";
  g.beginPath();
  g.moveTo(256, 160); g.bezierCurveTo(222, 150, 214, 112, 232, 98);
  g.bezierCurveTo(244, 90, 268, 90, 280, 98);
  g.bezierCurveTo(298, 112, 290, 150, 256, 160); g.fill();
  g.fillStyle = "#3e8a3c";
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.7;
    g.beginPath(); g.ellipse(256 + Math.cos(a) * 14, 96 + Math.sin(a) * 6, 12, 5, a, 0, 7); g.fill();
  }
  g.fillStyle = "#f6d97a";
  for (let i = 0; i < 14; i++) g.fillRect(232 + (i * 37) % 48, 104 + (i * 23) % 44, 3, 4);
  g.restore();
  // brand text
  g.fillStyle = "#f6efdf";
  g.font = "bold 28px sans-serif"; g.textAlign = "center";
  g.fillText("FARMHILL", 256, 84);
  g.fillStyle = "#8f2a47";
  g.font = "bold 13px sans-serif";
  g.fillText("STRAWBERRY", 256, 182);
  g.fillStyle = "#f3ecdc"; g.font = "bold 14px sans-serif";
  g.fillText("creamy yogurt  150 g", 256, 218);
  // small side badges (left of front and right of front)
  g.fillStyle = "#f3ecdc";
  g.beginPath(); g.arc(128, 140, 34, 0, 7); g.fill();
  g.beginPath(); g.arc(384, 140, 34, 0, 7); g.fill();
  g.fillStyle = "#8f2a47"; g.font = "bold 14px sans-serif";
  g.fillText("REAL", 128, 136); g.fillText("FRUIT", 128, 154);
  g.fillText("LOW", 384, 136); g.fillText("FAT", 384, 154);
  // back: nutrition box + barcode at x ~ 0 / 512 (wraps)
  g.fillStyle = "#f6efdf";
  g.fillRect(8, 76, 70, 100); g.fillRect(450, 76, 62, 100);
  g.fillStyle = "#222";
  for (let i = 0; i < 9; i++) g.fillRect(14, 84 + i * 10, 40 + (i * 13) % 20, 2);
  for (let x = 458; x < 506; x += 3) g.fillRect(x, 130, 1 + (x * 7) % 3, 38);
  g.fillRect(460, 84, 40, 4); g.fillRect(460, 94, 30, 3);
  // flange / neck plastic strip at very top
  g.fillStyle = "#e4dccb"; g.fillRect(0, 0, 512, 12);
  // grime: darker toward the foot and random scuffs
  const grd = g.createLinearGradient(0, 120, 0, 256);
  grd.addColorStop(0, "rgba(60,45,30,0)"); grd.addColorStop(1, "rgba(60,45,30,0.55)");
  g.fillStyle = grd; g.fillRect(0, 120, 512, 136);
  for (let i = 0; i < 70; i++) {
    g.fillStyle = `rgba(${rand() < 0.5 ? "230,224,208" : "50,36,24"},${0.1 + rand() * 0.2})`;
    g.fillRect(rand() * 512, rand() * 256, 2 + rand() * 18, 1 + rand() * 3);
  }
  // dried yogurt drip down from rim
  g.fillStyle = "rgba(244,238,224,0.95)";
  g.beginPath(); g.moveTo(330, 0); g.lineTo(352, 0); g.lineTo(346, 70); g.quadraticCurveTo(341, 84, 336, 70); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(180, 0); g.lineTo(196, 0); g.lineTo(192, 36); g.quadraticCurveTo(188, 46, 183, 36); g.closePath(); g.fill();

  // ---- foil lid (0..256 x 256..512) ----
  g.save();
  g.translate(0, 256);
  g.fillStyle = "#b9bcc0"; g.fillRect(0, 0, 256, 256);
  // printed disc (radius ~ 0.25*512 * ring) centered 128,128; lid ring edge at r~118
  g.fillStyle = "#c63d62";
  g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill();
  g.fillStyle = "#f3ecdc";
  g.beginPath(); g.arc(128, 128, 84, 0, 7); g.fill();
  g.fillStyle = "#d8223f";
  g.beginPath();
  g.moveTo(128, 168); g.bezierCurveTo(96, 156, 88, 112, 106, 98);
  g.bezierCurveTo(118, 90, 140, 90, 152, 98);
  g.bezierCurveTo(170, 112, 162, 156, 128, 168); g.fill();
  g.fillStyle = "#3e8a3c";
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.7;
    g.beginPath(); g.ellipse(128 + Math.cos(a) * 14, 96 + Math.sin(a) * 6, 12, 5, a, 0, 7); g.fill();
  }
  g.fillStyle = "#8f2a47"; g.font = "bold 22px sans-serif"; g.textAlign = "center";
  g.fillText("FARMHILL", 128, 78);
  g.font = "bold 12px sans-serif"; g.fillText("PEEL HERE", 128, 190);
  // tab: darker, near front-right edge (angle idx 2 ~ 51deg), outer
  g.fillStyle = "#e6e8ea"; g.fillRect(0, 0, 256, 6);
  // wrinkles + grime
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = `rgba(${rand() < 0.5 ? "255,255,255" : "70,70,76"},${0.15 + rand() * 0.25})`;
    g.lineWidth = 1 + rand() * 1.5;
    g.beginPath();
    const x = rand() * 256, y = rand() * 256;
    g.moveTo(x, y); g.lineTo(x + (rand() - 0.5) * 60, y + (rand() - 0.5) * 60); g.stroke();
  }
  for (let i = 0; i < 12; i++) {
    g.fillStyle = `rgba(70,50,30,${0.1 + rand() * 0.2})`;
    g.beginPath(); g.arc(rand() * 256, rand() * 256, 6 + rand() * 18, 0, 7); g.fill();
  }
  // yogurt smear on foil
  g.fillStyle = "rgba(246,238,222,0.85)";
  g.beginPath(); g.ellipse(80, 170, 30, 14, 0.5, 0, 7); g.fill();
  g.restore();

  // ---- flange plastic (256..384 x 256..512) ----
  g.fillStyle = "#e4dccb"; g.fillRect(256, 256, 128, 256);
  // ---- yogurt surface (384..512) ----
  g.fillStyle = "#f4e6df"; g.fillRect(384, 256, 128, 256);
  g.fillStyle = "rgba(210,120,140,0.5)";
  g.beginPath(); g.arc(448, 384, 30, 0, 7); g.fill();
  for (let i = 0; i < 25; i++) {
    g.fillStyle = `rgba(150,60,80,${0.2 + rand() * 0.3})`;
    g.fillRect(390 + rand() * 116, 262 + rand() * 244, 3, 3);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const N = 14;
// outer profile (radius, height)
const PROFILE = [
  [0.0210, 0.0000], // P1 underside edge
  [0.0232, 0.0035], // P2 foot chamfer
  [0.0262, 0.0130], // P3
  [0.0300, 0.0410], // P4
  [0.0336, 0.0680], // P5 upper wall
  [0.0384, 0.0712], // P7 flange outer bottom
  [0.0384, 0.0745], // P8 flange top
];
const H = 0.0745;

function buildBody() {
  const pos = [], nor = [], uv = [], idx = [];
  const theta = (i) => Math.PI * 2 * (i / N - 0.5); // front (+Z) at u = 0.5
  // base cap (underside), center + ring, facing down
  {
    const b = pos.length / 3;
    pos.push(0, 0, 0); nor.push(0, -1, 0); uv.push(0.5, 0.5 + 0.5 * 0);
    for (let i = 0; i <= N; i++) {
      const t = theta(i), r = PROFILE[0][0];
      pos.push(Math.sin(t) * r, 0, Math.cos(t) * r); nor.push(0, -1, 0);
      uv.push(i / N, 0.5 + 0.004);
    }
    // keep uv.u of center middle of each tri roughly: use center per-tri by duplicating? simple fan
    for (let i = 0; i < N; i++) idx.push(b, b + 2 + i, b + 1 + i);
  }
  for (let k = 0; k < PROFILE.length - 1; k++) {
    const [r0, y0] = PROFILE[k], [r1, y1] = PROFILE[k + 1];
    const dr = r1 - r0, dy = y1 - y0, len = Math.hypot(dr, dy);
    const nr = dy / len, ny = -dr / len;
    const b = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const t = theta(i), s = Math.sin(t), co = Math.cos(t);
      pos.push(s * r0, y0, co * r0); nor.push(s * nr, ny, co * nr); uv.push(i / N, 0.5 + 0.5 * (1 - (H - y0) / H) * 0.98 + 0.005);
      pos.push(s * r1, y1, co * r1); nor.push(s * nr, ny, co * nr); uv.push(i / N, 0.5 + 0.5 * (1 - (H - y1) / H) * 0.98 + 0.005);
    }
    for (let i = 0; i < N; i++) {
      const a = b + i * 2, c = b + i * 2 + 1, bb = b + i * 2 + 2, d = b + i * 2 + 3;
      idx.push(a, bb, d, a, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function buildLid() {
  const yTop = H + 0.0002, R = 0.0380;
  const pos = [], uv = [], idx = [];
  const peel = { 1: [0.006, 0.93, 0], 2: [0.020, 1.2, 1], 3: [0.010, 0.88, 0], 4: [0.003, 0.97, 0] };
  pos.push(0, yTop + 0.0006, 0); uv.push(0.25, 0.25);
  for (let i = 0; i < N; i++) {
    const t = Math.PI * 2 * i / N;
    const s = Math.sin(t), co = Math.cos(t);
    let r = R, y = yTop;
    const p = peel[i];
    if (p) { y += p[0]; r = R * p[1]; }
    pos.push(s * r, y, co * r);
    // uv from the original (unlifted) position, in foil quadrant 0..0.5 x 0..0.5
    uv.push(0.25 + s * 0.235, 0.25 - co * 0.235);
  }
  for (let i = 0; i < N; i++) idx.push(0, 1 + i, 1 + ((i + 1) % N));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function buildYogurt() {
  const y = 0.0655, r = 0.0332;
  const pos = [0, y, 0], nor = [0, 1, 0], uv = [0.875, 0.25], idx = [];
  for (let i = 0; i < N; i++) {
    const t = Math.PI * 2 * i / N;
    pos.push(Math.sin(t) * r, y - 0.001, Math.cos(t) * r); nor.push(0, 1, 0);
    uv.push(0.875 + Math.sin(t) * 0.1, 0.25 + Math.cos(t) * 0.2);
  }
  for (let i = 0; i < N; i++) idx.push(0, 1 + i, 1 + ((i + 1) % N));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

export default function make() {
  const tex = drawTexture();
  const plastic = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.0 });
  const foil = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.38, metalness: 0.25, side: THREE.DoubleSide });
  const cream = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0.0 });
  const grp = new THREE.Group();
  grp.name = "yogurt-cup";
  const body = new THREE.Mesh(buildBody(), plastic); body.name = "cup";
  const lid = new THREE.Mesh(buildLid(), foil); lid.name = "foil-lid";
  const yog = new THREE.Mesh(buildYogurt(), cream); yog.name = "yogurt";
  grp.add(body, lid, yog);
  return grp;
}
