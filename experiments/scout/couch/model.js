import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// A worn three-seat couch with rolled arms and a tufted back, left to rot.
// Metres. Y up, origin on the ground under the middle, front faces +Z.

const T = 2048;

// ---------- small helpers ----------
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
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
function hash3(x, y, z) {
  const s = Math.sin(Math.round(x * 4000) * 12.9898 + Math.round(y * 4000) * 78.233 + Math.round(z * 4000) * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

function makeCanvas(w, h) {
  if (typeof document !== "undefined") {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  return new OffscreenCanvas(w, h);
}

// ---------- the atlas: where each surface lives in the one texture ----------
// pixel zones (x, y, w, h). 600 px per metre on the fabric.
const Z = {
  front: [0, 0, 1320, 600],
  sideR: [1320, 0, 600, 600],
  top: [0, 600, 1320, 600],
  sideL: [1320, 600, 600, 600],
  roll: [0, 1200, 600, 600],
  back: [600, 1200, 1320, 600],
  wood: [0, 1800, 700, 248],
  brick: [700, 1800, 400, 248],
  foam: [1100, 1800, 400, 248],
  dark: [1500, 1800, 548, 248],
};
const P = {
  front: (x, y) => [((x + 1.1) / 2.2) * 1320, (1 - y) * 600],
  sideR: (z, y) => [1320 + (0.5 - z) * 600, (1 - y) * 600],
  top: (x, z) => [((x + 1.1) / 2.2) * 1320, 600 + (z + 0.5) * 600],
  sideL: (z, y) => [1320 + (z + 0.5) * 600, 600 + (1 - y) * 600],
  back: (x, y) => [600 + ((1.1 - x) / 2.2) * 1320, 1200 + (1 - y) * 600],
};
function inZone(zone, px, py) {
  const [x0, y0, w, h] = zone;
  return [clamp(px, x0 + 3, x0 + w - 3), clamp(py, y0 + 3, y0 + h - 3)];
}
function toUV(px, py) {
  return [px / T, 1 - py / T];
}
// face: 0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z ; p = world-ish position
function fabricPix(face, p) {
  switch (face) {
    case 0: return inZone(Z.sideR, ...P.sideR(p.z, p.y));
    case 1: return inZone(Z.sideL, ...P.sideL(p.z, p.y));
    case 2:
    case 3: return inZone(Z.top, ...P.top(p.x, p.z));
    case 4: return inZone(Z.front, ...P.front(p.x, p.y));
    default: return inZone(Z.back, ...P.back(p.x, p.y));
  }
}
function remapUV(g, zone) {
  const [x0, y0, w, h] = zone;
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const px = x0 + 4 + uv.getX(i) * (w - 8);
    const py = y0 + 4 + (1 - uv.getY(i)) * (h - 8);
    const [u, v] = toUV(px, py);
    uv.setXY(i, u, v);
  }
}
function addWhite(g) {
  const n = g.attributes.position.count;
  const c = new Float32Array(n * 3).fill(1);
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
}
function smoothNormals(g) {
  g.computeVertexNormals();
  const pos = g.attributes.position;
  const nor = g.attributes.normal;
  const map = new Map();
  for (let i = 0; i < pos.count; i++) {
    const k = Math.round(pos.getX(i) * 5000) + "," + Math.round(pos.getY(i) * 5000) + "," + Math.round(pos.getZ(i) * 5000);
    let e = map.get(k);
    if (!e) map.set(k, (e = [0, 0, 0]));
    e[0] += nor.getX(i);
    e[1] += nor.getY(i);
    e[2] += nor.getZ(i);
  }
  for (let i = 0; i < pos.count; i++) {
    const k = Math.round(pos.getX(i) * 5000) + "," + Math.round(pos.getY(i) * 5000) + "," + Math.round(pos.getZ(i) * 5000);
    const e = map.get(k);
    const l = Math.hypot(e[0], e[1], e[2]) || 1;
    nor.setXYZ(i, e[0] / l, e[1] / l, e[2] / l);
  }
}

// ---------- the soft, rounded block every cushion is made from ----------
// tweak(p, face) may move a local point. info gives centre (for the uv), rotation, ao.
function roundedBox({ w, h, d, sx, sy, sz, r, center, rot = [0, 0, 0], tweak, ao }) {
  const g = new THREE.BoxGeometry(w, h, d, sx, sy, sz);
  const pos = g.attributes.position;
  const counts = [(sz + 1) * (sy + 1), (sz + 1) * (sy + 1), (sx + 1) * (sz + 1), (sx + 1) * (sz + 1), (sx + 1) * (sy + 1), (sx + 1) * (sy + 1)];
  const faceOf = new Int8Array(pos.count);
  let k = 0;
  counts.forEach((c, f) => { for (let i = 0; i < c; i++) faceOf[k++] = f; });
  const remap = (i, n, half) => {
    if (i <= 0) return -half;
    if (i >= n) return half;
    if (n <= 2) return 0;
    const ih = half - r;
    return ih * ((2 * (i - 1)) / (n - 2) - 1);
  };
  const hx = w / 2, hy = h / 2, hz = d / 2;
  const ihx = hx - r, ihy = hy - r, ihz = hz - r;
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const ix = Math.round((pos.getX(i) / w + 0.5) * sx);
    const iy = Math.round((pos.getY(i) / h + 0.5) * sy);
    const iz = Math.round((pos.getZ(i) / d + 0.5) * sz);
    p.set(remap(ix, sx, hx), remap(iy, sy, hy), remap(iz, sz, hz));
    const cx = clamp(p.x, -ihx, ihx), cy = clamp(p.y, -ihy, ihy), cz = clamp(p.z, -ihz, ihz);
    let vx = p.x - cx, vy = p.y - cy, vz = p.z - cz;
    const l = Math.hypot(vx, vy, vz);
    if (l > 1e-6) {
      p.set(cx + (vx / l) * r, cy + (vy / l) * r, cz + (vz / l) * r);
    }
    if (tweak) tweak(p, faceOf[i]);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  smoothNormals(g);
  // uv + shade, measured before the part is turned
  const uv = g.attributes.uv;
  const nor = g.attributes.normal;
  const col = new Float32Array(pos.count * 3);
  const wp = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    wp.set(pos.getX(i) + center[0], pos.getY(i) + center[1], pos.getZ(i) + center[2]);
    const [px, py] = fabricPix(faceOf[i], wp);
    const [u, v] = toUV(px, py);
    uv.setXY(i, u, v);
    const t = (pos.getY(i) + hy) / h;
    let c = 0.74 + 0.26 * smooth(0, 0.35, t);
    c *= 1 - 0.14 * smooth(0.45, 0.9, Math.abs(nor.getX(i)));
    c *= 0.62 + 0.38 * smooth(0.12, 0.42, wp.y);
    if (ao) c *= ao(pos.getX(i), pos.getY(i), pos.getZ(i), nor.getX(i), nor.getY(i), nor.getZ(i));
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = c;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...center),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], "YXZ")),
    new THREE.Vector3(1, 1, 1)
  );
  return { g, m };
}

function place(g, m) {
  g.applyMatrix4(m);
  return g;
}

// ---------- the texture ----------
function drawTexture() {
  const cv = makeCanvas(T, T);
  const ctx = cv.getContext("2d");
  const R = rng(1234);

  // fabric: faded teal and rust plaid, woven
  const FW = 2048, FH = 1800;
  const img = ctx.createImageData(FW, FH);
  const d = img.data;
  const S = 120;
  for (let y = 0; y < FH; y++) {
    for (let x = 0; x < FW; x++) {
      const gx = x % S, gy = y % S;
      let r = 92, g = 116, b = 108;
      const wideX = gx < 30, wideY = gy < 30;
      if (wideX && wideY) { r = 58; g = 82; b = 80; }
      else if (wideX || wideY) { r = 72; g = 98; b = 94; }
      const lineX = gx > 70 && gx < 75, lineY = gy > 70 && gy < 75;
      if (lineX || lineY) { r = 176; g = 112; b = 74; }
      const thread = ((x >> 1) + (y >> 1)) & 1 ? 1.05 : 0.94;
      const n = 0.93 + R() * 0.12;
      const f = thread * n;
      const i = (y * FW + x) * 4;
      d[i] = clamp(r * f, 0, 255);
      d[i + 1] = clamp(g * f, 0, 255);
      d[i + 2] = clamp(b * f, 0, 255);
      d[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const blot = (px, py, rx, ry, rgb, a, rot = 0) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.scale(1, ry / rx);
    const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.6, `rgba(${rgb},${a * 0.6})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = gr;
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.restore();
  };
  const inside = (zone) => [zone[0] + 10 + R() * (zone[2] - 20), zone[1] + 10 + R() * (zone[3] - 20)];

  // general grime and sun-faded patches in each fabric zone
  for (const key of ["front", "sideR", "top", "sideL", "roll", "back"]) {
    const zone = Z[key];
    ctx.save();
    ctx.beginPath();
    ctx.rect(...zone);
    ctx.clip();
    const count = zone[2] > 1000 ? 34 : 12;
    for (let i = 0; i < count; i++) {
      const [px, py] = inside(zone);
      blot(px, py, 40 + R() * 110, 30 + R() * 90, "58,44,28", 0.18 + R() * 0.22, R() * 3);
    }
    for (let i = 0; i < count / 2; i++) {
      const [px, py] = inside(zone);
      blot(px, py, 60 + R() * 130, 50 + R() * 80, "200,196,170", 0.1 + R() * 0.12, R() * 3);
    }
    ctx.restore();
  }
  // the lower edge of everything is dirtier, and speckled with mould
  const lowGrime = (zone, fromY) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(...zone);
    ctx.clip();
    const y0 = zone[1] + (1 - fromY) * 600;
    const y1 = zone[1] + 600;
    const gr = ctx.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, "rgba(40,30,20,0)");
    gr.addColorStop(1, "rgba(40,30,20,0.62)");
    ctx.fillStyle = gr;
    ctx.fillRect(zone[0], y0, zone[2], y1 - y0);
    for (let i = 0; i < 90; i++) {
      const px = zone[0] + R() * zone[2];
      const py = y0 + (0.3 + R() * 0.7) * (y1 - y0);
      blot(px, py, 5 + R() * 16, 4 + R() * 12, R() < 0.5 ? "30,44,26" : "22,22,18", 0.5 + R() * 0.3, R() * 3);
    }
    ctx.restore();
  };
  lowGrime(Z.front, 0.3);
  lowGrime(Z.sideR, 0.3);
  lowGrime(Z.sideL, 0.3);
  lowGrime(Z.back, 0.35);

  // front of the seat cushions and the base edge are rubbed pale
  for (let i = 0; i < 12; i++) {
    const [px, py] = P.front(-0.8 + R() * 1.6, 0.34 + R() * 0.12);
    blot(px, py, 40 + R() * 40, 12 + R() * 8, "190,180,150", 0.2, 0);
  }

  const water = (px, py, r, a = 0.35) => {
    ctx.save();
    blot(px, py, r * 1.2, r * 0.9, "86,62,34", a * 0.9, 0.4);
    blot(px + r * 0.3, py - r * 0.2, r * 0.7, r * 0.5, "70,50,28", a * 0.7, 1.0);
    ctx.strokeStyle = `rgba(70,48,24,${a * 0.7})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(px, py, r * 1.0, r * 0.78, 0.4, 0.3, Math.PI * 1.55);
    ctx.stroke();
    ctx.restore();
  };
  const burn = (px, py, r) => {
    blot(px, py, r * 2.2, r * 2.2, "40,26,14", 0.55);
    ctx.fillStyle = "rgb(14,10,8)";
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * 0.85, 0.3, 0, Math.PI * 2);
    ctx.fill();
  };
  const hole = (px, py, rx, ry, rot, wood) => {
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    // frayed lip
    ctx.fillStyle = "rgb(150,138,104)";
    ctx.beginPath();
    for (let a = 0; a < 20; a++) {
      const t = (a / 20) * Math.PI * 2;
      const j = 1.18 + R() * 0.22;
      ctx.lineTo(Math.cos(t) * rx * j, Math.sin(t) * ry * j);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgb(20,14,10)";
    ctx.beginPath();
    for (let a = 0; a < 16; a++) {
      const t = (a / 16) * Math.PI * 2;
      const j = 0.92 + R() * 0.16;
      ctx.lineTo(Math.cos(t) * rx * j, Math.sin(t) * ry * j);
    }
    ctx.closePath();
    ctx.fill();
    if (wood) {
      ctx.fillStyle = "rgb(112,80,48)";
      ctx.fillRect(-rx * 0.8, -ry * 0.18, rx * 1.6, ry * 0.36);
      ctx.fillStyle = "rgb(74,52,30)";
      ctx.fillRect(-rx * 0.8, ry * 0.08, rx * 1.6, ry * 0.1);
    }
    ctx.restore();
  };

  // ---- the damage, placed in world coordinates ----
  // a water ring in the dip of the middle seat, a burn on the left one
  water(...P.top(0.02, 0.12), 80, 0.3);
  water(...P.top(-0.6, -0.05), 40, 0.22);
  burn(...P.top(-0.45, 0.25), 7);
  burn(...P.top(-0.33, 0.18), 4);
  // the right seat cushion split along the front, stuffing out
  hole(...P.top(0.62, 0.3), 46, 13, -0.35);
  blot(...P.top(0.62, 0.3), 120, 60, "30,22,14", 0.3);
  // big dark stain on the back cushions' faces and a pale sun patch
  water(...P.front(-0.5, 0.7), 70, 0.3);
  blot(...P.front(0.55, 0.66), 120, 90, "212,206,176", 0.3);
  burn(...P.front(0.0, 0.82), 6);
  // arm: burn on the left roll, split in the right arm with the frame showing
  hole(...P.sideR(0.12, 0.22), 62, 34, 0.1, true);
  blot(...P.sideR(0.12, 0.22), 130, 80, "30,22,14", 0.3);
  water(...P.sideL(0.1, 0.22), 60, 0.28);
  // front of the base, a long scrape and a split seam
  ctx.strokeStyle = "rgba(190,180,150,0.7)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const [px, py] = P.front(0.2 + i * 0.012, 0.16 + i * 0.015);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + 110 + R() * 60, py + 14 + R() * 8);
    ctx.stroke();
  }
  // a hole in the back panel
  hole(...P.back(-0.35, 0.4), 40, 30, 0.2);
  water(...P.back(0.4, 0.5), 80, 0.3);

  // roll zone: wear on the top, and the spiral on the end caps
  blot(300, 1330, 70, 150, "200,196,170", 0.3);
  ctx.strokeStyle = "rgba(34,30,24,0.8)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let a = 0; a < 18; a += 0.15) {
    const rr = 4 + a * 3.6;
    const x = 300 + Math.cos(a) * rr;
    const y = 1725 + Math.sin(a) * rr;
    if (a === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // wood
  {
    const [x0, y0, w, h] = Z.wood;
    ctx.fillStyle = "rgb(104,72,42)";
    ctx.fillRect(x0, y0, w, h);
    for (let i = 0; i < 160; i++) {
      const y = y0 + R() * h;
      ctx.strokeStyle = `rgba(${R() < 0.5 ? "58,38,20" : "150,110,70"},${0.15 + R() * 0.3})`;
      ctx.lineWidth = 1 + R() * 2;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.bezierCurveTo(x0 + w * 0.3, y + R() * 8 - 4, x0 + w * 0.6, y + R() * 8 - 4, x0 + w, y + R() * 6 - 3);
      ctx.stroke();
    }
    blot(x0 + 200, y0 + 100, 40, 28, "40,26,14", 0.6);
    blot(x0 + 480, y0 + 160, 30, 22, "40,26,14", 0.5);
    blot(x0 + w / 2, y0 + h / 2, 260, 80, "30,20,10", 0.2);
  }
  // brick
  {
    const [x0, y0, w, h] = Z.brick;
    ctx.fillStyle = "rgb(138,70,50)";
    ctx.fillRect(x0, y0, w, h);
    for (let i = 0; i < 260; i++) {
      const lum = R();
      ctx.fillStyle = lum < 0.5 ? `rgba(90,44,32,${0.2 + R() * 0.3})` : `rgba(190,130,100,${0.1 + R() * 0.25})`;
      ctx.fillRect(x0 + R() * w, y0 + R() * h, 2 + R() * 10, 2 + R() * 8);
    }
    for (let i = 0; i < 8; i++) blot(x0 + R() * w, y0 + R() * h, 28 + R() * 30, 20 + R() * 20, "170,166,150", 0.25);
  }
  // foam
  {
    const [x0, y0, w, h] = Z.foam;
    ctx.fillStyle = "rgb(176,150,84)";
    ctx.fillRect(x0, y0, w, h);
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = R() < 0.5 ? `rgba(120,96,48,${0.3 + R() * 0.3})` : `rgba(220,198,130,${0.3 + R() * 0.3})`;
      ctx.beginPath();
      ctx.arc(x0 + R() * w, y0 + R() * h, 2 + R() * 6, 0, Math.PI * 2);
      ctx.fill();
    }
    blot(x0 + w / 2, y0 + h / 2, 160, 90, "70,52,28", 0.3);
  }
  // dark lining, buttons
  {
    const [x0, y0, w, h] = Z.dark;
    ctx.fillStyle = "rgb(36,40,38)";
    ctx.fillRect(x0, y0, w, h);
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = `rgba(90,100,96,${0.1 + R() * 0.2})`;
      ctx.fillRect(x0 + R() * w, y0 + R() * h, 3, 2);
    }
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// ---------- the couch ----------
export default function make() {
  const parts = [];
  const add = (g) => { parts.push(g); return g; };

  const W_IN = 1.66; // between the arms
  const BASE_TOP = 0.3;
  const LEG_H = 0.13;

  // base box
  {
    const { g, m } = roundedBox({ w: W_IN + 0.04, h: 0.17, d: 0.95, sx: 4, sy: 2, sz: 2, r: 0.03, center: [0, LEG_H + 0.085, 0] });
    add(place(g, m));
  }
  // back panel
  {
    const { g, m } = roundedBox({ w: W_IN + 0.04, h: 0.67, d: 0.15, sx: 4, sy: 4, sz: 2, r: 0.045, center: [0, 0.465, -0.4] });
    add(place(g, m));
  }
  // arms (box + rolled top)
  for (const s of [-1, 1]) {
    const { g, m } = roundedBox({ w: 0.22, h: 0.44, d: 0.95, sx: 2, sy: 4, sz: 6, r: 0.04, center: [s * 0.94, 0.35, 0] });
    add(place(g, m));
    // the roll
    const R0 = 0.115, L = 1.0;
    const c = new THREE.CylinderGeometry(R0, R0, L, 10, 1, false);
    c.rotateX(Math.PI / 2); // axis along z
    const pos = c.attributes.position, uv = c.attributes.uv, nor = c.attributes.normal;
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      let px, py;
      if (Math.abs(nor.getZ(i)) > 0.9) {
        px = 300 + x * 600;
        py = 1725 - y * 600;
      } else {
        const th = Math.atan2(y, x);
        px = (z + 0.5) * 600;
        py = 1200 + (th + Math.PI) * R0 * 600 + 8;
      }
      [px, py] = inZone(Z.roll, px, py);
      const [u, v] = toUV(px, py);
      uv.setXY(i, u, v);
      const l = 0.8 + 0.2 * smooth(-0.8, 0.6, y / R0);
      col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = l;
    }
    c.setAttribute("color", new THREE.BufferAttribute(col, 3));
    c.translate(s * 0.94, 0.575, 0);
    add(c);
  }

  // seat cushions
  const seatDefs = [
    { x: -0.553, h: 0.17, dy: 0, rot: [0, 0, 0.0], kind: "left" },
    { x: 0.0, h: 0.125, dy: -0.01, rot: [0, 0, 0], kind: "mid" },
    { x: 0.553, h: 0.17, dy: 0, rot: [0, 0.05, -0.02], kind: "right" },
  ];
  for (const s of seatDefs) {
    const w = 0.55, d = 0.78;
    const tweak = (p, face) => {
      const nx = (2 * p.x) / w, nz = (2 * p.z) / d;
      const prof = Math.max(0, (1 - nx * nx) * (1 - nz * nz));
      if (p.y > 0) {
        p.y += (p.y / (s.h / 2)) * 0.022 * prof;
        if (s.kind === "mid") p.y -= 0.045 * Math.exp(-((p.x * p.x) / 0.03 + ((p.z - 0.12) * (p.z - 0.12)) / 0.05));
        if (s.kind === "right") {
          // front edge sags where it split, back corner puffed
          p.y -= 0.03 * smooth(0.05, 0.4, p.z) * smooth(-0.1, 0.25, p.x) * (p.y / (s.h / 2));
        }
        if (s.kind === "left") {
          p.y -= 0.02 * smooth(0.1, 0.4, p.z) * smooth(-0.1, -0.28, p.x);
        }
      }
      // a slight belly on the sides
      p.x *= 1 + 0.015 * (1 - Math.abs(p.y) / (s.h / 2 + 0.001)) * Math.sign(p.x) * Math.sign(p.x);
    };
    const { g, m } = roundedBox({
      w, h: s.h, d, sx: 4, sy: 2, sz: 5, r: 0.05,
      center: [s.x + (s.kind === "right" ? 0.004 : 0), BASE_TOP + s.h / 2 - 0.012 + s.dy, 0.09 + (s.kind === "right" ? 0.012 : 0)],
      rot: s.rot, tweak,
    });
    add(place(g, m));
  }

  // back cushions, tufted, each leaning its own way
  const backDefs = [
    { x: -0.553, y: 0.69, z: -0.2, rot: [-0.15, 0.0, 0.0], h: 0.46 },
    { x: 0.0, y: 0.665, z: -0.2, rot: [-0.2, 0.0, 0.0], h: 0.44 },
    { x: 0.55, y: 0.615, z: -0.15, rot: [-0.5, 0.14, -0.08], h: 0.46 },
  ];
  const btnPts = [[0, 0.09], [-0.1125, -0.09], [0.1125, -0.09]];
  for (const b of backDefs) {
    const w = 0.55, d = 0.2;
    const bulge = (x, y) => 0.028 * Math.max(0, 1 - ((2 * x) / w) ** 2) * Math.max(0, 1 - ((2 * y) / b.h) ** 2);
    const tweak = (p, face) => {
      if (face === 4) {
        p.z += bulge(p.x, p.y);
        for (const [bx, by] of btnPts) {
          const dd = Math.hypot(p.x - bx, p.y - by);
          p.z -= 0.034 * Math.max(0, 1 - dd / 0.14);
        }
      }
      if (face === 5) p.z -= bulge(p.x, p.y) * 0.3;
      // the tops are slumped a little
      if (p.y > 0) p.y -= 0.03 * smooth(-0.1, 0.3, Math.abs(p.x)) * (p.y / (b.h / 2));
    };
    const center = [b.x, b.y, b.z];
    const { g, m } = roundedBox({ w, h: b.h, d, sx: 6, sy: 6, sz: 2, r: 0.05, center, rot: b.rot, tweak });
    add(place(g, m));
    for (const [bx, by] of btnPts) {
      const zs = d / 2 + bulge(bx, by) - 0.034 + 0.004;
      const cone = new THREE.ConeGeometry(0.022, 0.026, 6, 1, false);
      cone.rotateX(Math.PI / 2); // apex +z
      cone.translate(bx, by, zs);
      cone.setAttribute("color", new THREE.BufferAttribute(new Float32Array(cone.attributes.position.count * 3).fill(0.9), 3));
      remapUV(cone, Z.dark);
      cone.applyMatrix4(m);
      add(cone);
    }
  }

  // legs. The front left one is gone: bricks hold the corner, the leg lies in front.
  const legs = [[-0.93, 0.38], [0.93, 0.38], [-0.93, -0.38], [0.93, -0.38]];
  legs.forEach(([x, z], i) => {
    if (i === 0) return;
    const g = new THREE.CylinderGeometry(0.04, 0.026, LEG_H + 0.01, 6, 1, false);
    g.translate(x, (LEG_H + 0.01) / 2 - 0.005, z);
    addWhite(g);
    remapUV(g, Z.wood);
    add(g);
  });
  // the broken leg on the ground
  {
    const g = new THREE.CylinderGeometry(0.04, 0.026, 0.14, 6, 1, false);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) > 0.05) pos.setY(i, pos.getY(i) - 0.018 * hash3(pos.getX(i), pos.getY(i), pos.getZ(i)) - 0.005 * (pos.getX(i) > 0 ? 1 : 0));
    }
    g.computeVertexNormals();
    g.rotateZ(Math.PI / 2);
    g.rotateY(0.6);
    g.translate(-0.55, 0.036, 0.78);
    addWhite(g);
    remapUV(g, Z.wood);
    add(g);
  }
  // bricks
  [[-0.87, 0.0, 0.4, 0.2, 0], [-0.865, 0.065, 0.4, 0.2, Math.PI / 2 + 0.05]].forEach(([x, yb, z, ry]) => {
    const g = new THREE.BoxGeometry(0.22, 0.064, 0.105);
    g.rotateY(yb > 0 ? 0.12 : -0.04);
    g.translate(x, yb + 0.032, z);
    addWhite(g);
    remapUV(g, Z.brick);
    add(g);
  });

  // stuffing: lumps out of the split cushion and the torn arm
  const lump = (x, y, z, sx, sy, sz, seed) => {
    let g = new THREE.IcosahedronGeometry(1, 0);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const j = 0.75 + 0.5 * hash3(pos.getX(i) + seed, pos.getY(i), pos.getZ(i));
      pos.setXYZ(i, pos.getX(i) * sx * j, pos.getY(i) * sy * j, pos.getZ(i) * sz * j);
    }
    g.computeVertexNormals();
    g.translate(x, y, z);
    addWhite(g);
    remapUV(g, Z.foam);
    add(g);
  };
  // top of the right seat: world point of the tear
  lump(0.64, 0.455, 0.31, 0.07, 0.035, 0.04, 1);
  lump(0.55, 0.452, 0.3, 0.05, 0.03, 0.035, 2);
  lump(0.6, 0.47, 0.27, 0.035, 0.03, 0.03, 3);
  // right arm
  lump(1.045, 0.22, 0.2, 0.035, 0.06, 0.08, 4);
  lump(1.04, 0.26, 0.06, 0.03, 0.04, 0.06, 5);
  lump(1.05, 0.16, 0.15, 0.04, 0.03, 0.07, 6);

  // fold everything into one mesh, one material, one texture
  const flat = parts.map((g) => {
    let q = g.index ? g.toNonIndexed() : g;
    if (!q.attributes.color) addWhite(q);
    // keep only the attributes we agree on
    for (const k of Object.keys(q.attributes)) if (!["position", "normal", "uv", "color"].includes(k)) q.deleteAttribute(k);
    return q;
  });
  const geo = mergeGeometries(flat, false);
  const mat = new THREE.MeshStandardMaterial({
    map: drawTexture(),
    vertexColors: true,
    roughness: 0.92,
    metalness: 0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "couch";
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const group = new THREE.Group();
  group.name = "couch";
  group.add(mesh);
  return group;
}
