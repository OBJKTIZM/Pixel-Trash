import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Bread tray: 650 long (X), 560 wide (Z), 150 tall (Y). Front faces +Z.
// One atlas texture (1024): strips for the bands, grid walls, grid floor and solid plastic.

const N = 1024;
const S = 787.7; // px per metre for walls and solid plastic
const K = 1575; // px per metre for band strips
const F = 700; // px per metre for the floor
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const REG = {
  bandOut: { x: 0, y: 0, w: 1024, h: 72 },
  bandEnd: { x: 0, y: 72, w: 1024, h: 72 },
  bandIn: { x: 0, y: 144, w: 1024, h: 72 },
  floorTop: { x: 0, y: 216, w: 455, h: 392 },
  floorBot: { x: 0, y: 608, w: 455, h: 392 },
  wallOut: { x: 512, y: 216, w: 512, h: 72 },
  wallIn: { x: 512, y: 288, w: 512, h: 72 },
  crackOut: { x: 512, y: 360, w: 512, h: 72 },
  crackIn: { x: 512, y: 432, w: 512, h: 72 },
  solidOut: { x: 512, y: 504, w: 512, h: 120 },
  solidIn: { x: 512, y: 624, w: 512, h: 120 },
};

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------- texture
function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = N;
  const c = cv.getContext("2d", { willReadFrequently: true });
  const mk = document.createElement("canvas");
  mk.width = mk.height = N;
  const m = mk.getContext("2d", { willReadFrequently: true });
  m.fillStyle = "#000";
  m.fillRect(0, 0, N, N);
  const rnd = rng(11);

  const GREEN = [104, 138, 106];
  const GREEN_D = [78, 108, 82];
  const GREEN_L = [152, 178, 150];
  const INNER = [52, 68, 55];
  const GRIME = [50, 44, 32];
  const WHITE = [226, 231, 222];
  const rgba = (col, a) => `rgba(${col[0]},${col[1]},${col[2]},${a})`;
  const clip = (r) => {
    c.beginPath();
    c.rect(r.x, r.y, r.w, r.h);
    c.clip();
  };
  const base = (r, c0, c1) => {
    c.save();
    clip(r);
    const g = c.createLinearGradient(0, r.y, 0, r.y + r.h);
    g.addColorStop(0, rgba(c0, 1));
    g.addColorStop(1, rgba(c1, 1));
    c.fillStyle = g;
    c.fillRect(r.x, r.y, r.w, r.h);
    c.restore();
  };
  const speck = (r, n, cols, a) => {
    c.save();
    clip(r);
    for (let i = 0; i < n; i++) {
      c.fillStyle = rgba(cols[(rnd() * cols.length) | 0], a * (0.4 + rnd() * 0.6));
      c.fillRect(r.x + rnd() * r.w, r.y + rnd() * r.h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    c.restore();
  };
  const blot = (r, n, col, r0, r1, a, zone) => {
    c.save();
    clip(r);
    const z = zone || r;
    for (let i = 0; i < n; i++) {
      const x = z.x + rnd() * z.w;
      const y = z.y + rnd() * z.h;
      const rad = r0 + rnd() * (r1 - r0);
      const g = c.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, rgba(col, a * (0.5 + rnd() * 0.5)));
      g.addColorStop(1, rgba(col, 0));
      c.fillStyle = g;
      c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    c.restore();
  };
  const scuff = (r, zone, n, len, col, a) => {
    c.save();
    clip(r);
    c.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const x = zone.x + rnd() * zone.w;
      const y = zone.y + rnd() * zone.h;
      const ang = rnd() * Math.PI;
      const l = len * (0.3 + rnd() * 0.7);
      c.strokeStyle = rgba(col, a * (0.4 + rnd() * 0.6));
      c.lineWidth = 0.6 + rnd() * 0.9;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(ang) * l, y + Math.sin(ang) * l * 0.6);
      c.stroke();
    }
    c.restore();
  };
  const rr = (ctx, x, y, w, h, rad) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, rad);
  };
  // punch holes in the mask and shade the bars around them
  const punch = (holes, ox, oy, rad) => {
    for (const [x, y, w, h] of holes) {
      m.fillStyle = "#fff";
      rr(m, ox + x, oy + y, w, h, rad);
      m.fill();
      c.fillStyle = "rgba(205,225,200,0.30)";
      c.fillRect(ox + x, oy + y + h, w, 1.2); // lit lower bar
      c.fillStyle = "rgba(20,35,24,0.40)";
      c.fillRect(ox + x, oy + y - 1.4, w, 1.4); // shadowed upper bar
      c.fillStyle = "rgba(20,35,24,0.22)";
      c.fillRect(ox + x - 1.2, oy + y, 1.2, h);
    }
  };
  const ear = (cx, cy, s, fill, shadow, light) => {
    for (const [dx, dy, col] of [[1.2, 1.2, shadow], [-1, -1, light], [0, 0, fill]]) {
      c.save();
      c.translate(cx + dx, cy + dy);
      c.strokeStyle = col;
      c.fillStyle = col;
      c.lineWidth = 2 * s;
      c.beginPath();
      c.moveTo(0, 28 * s);
      c.lineTo(0, -22 * s);
      c.stroke();
      for (let i = 0; i < 4; i++) {
        const y = 16 * s - i * 9 * s;
        for (const side of [-1, 1]) {
          c.save();
          c.translate(side * 3 * s, y);
          c.rotate(side * 0.7);
          c.beginPath();
          c.ellipse(0, -6 * s, 3 * s, 7 * s, 0, 0, Math.PI * 2);
          c.fill();
          c.restore();
        }
      }
      c.beginPath();
      c.ellipse(0, -26 * s, 3 * s, 7 * s, 0, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  };
  const mould = (txt, x, y, size, fill) => {
    c.font = `bold ${size}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.letterSpacing = "3px";
    c.fillStyle = "rgba(28,48,32,0.6)";
    c.fillText(txt, x + 1.5, y + 1.5);
    c.fillStyle = "rgba(196,214,190,0.55)";
    c.fillText(txt, x - 1, y - 1);
    c.fillStyle = fill;
    c.fillText(txt, x, y);
    c.letterSpacing = "0px";
  };

  // ------- bands (outer, long sides)
  {
    const r = REG.bandOut;
    base(r, [118, 150, 118], [96, 128, 98]);
    speck(r, 5000, [GREEN_L, GREEN_D, WHITE], 0.10);
    blot(r, 14, GREEN_L, 30, 90, 0.16);
    c.fillStyle = "rgba(190,210,185,0.35)";
    c.fillRect(r.x, r.y, r.w, 3);
    c.fillStyle = "rgba(25,45,30,0.4)";
    c.fillRect(r.x, r.y + r.h - 4, r.w, 4);
    mould("WESTLARK BAKERS", 512, r.y + 36, 40, "rgba(112,146,114,1)");
    ear(296, r.y + 36, 0.9, "rgba(112,146,114,1)", "rgba(28,48,32,0.6)", "rgba(196,214,190,0.55)");
    ear(728, r.y + 36, 0.9, "rgba(112,146,114,1)", "rgba(28,48,32,0.6)", "rgba(196,214,190,0.55)");
    scuff(r, { x: 0, y: r.y, w: 1024, h: 9 }, 60, 18, WHITE, 0.22);
    scuff(r, { x: 0, y: r.y + 60, w: 1024, h: 12 }, 40, 14, WHITE, 0.18);
    scuff(r, { x: 20, y: r.y, w: 120, h: 72 }, 16, 14, WHITE, 0.22);
    scuff(r, { x: 880, y: r.y, w: 120, h: 72 }, 16, 14, WHITE, 0.22);
    blot(r, 8, GRIME, 14, 40, 0.18, { x: 0, y: r.y + 52, w: 1024, h: 20 });
  }
  // ------- bands (outer, ends)
  {
    const r = REG.bandEnd;
    base(r, [116, 148, 116], [94, 126, 96]);
    speck(r, 5000, [GREEN_L, GREEN_D, WHITE], 0.10);
    blot(r, 12, GREEN_L, 30, 90, 0.15);
    c.fillStyle = "rgba(190,210,185,0.35)";
    c.fillRect(r.x, r.y, r.w, 3);
    c.fillStyle = "rgba(25,45,30,0.4)";
    c.fillRect(r.x, r.y + r.h - 4, r.w, 4);
    mould("No.14", 250, r.y + 36, 38, "rgba(110,144,112,1)");
    ear(776, r.y + 36, 0.9, "rgba(110,144,112,1)", "rgba(28,48,32,0.6)", "rgba(196,214,190,0.55)");
    scuff(r, { x: 0, y: r.y, w: 1024, h: 9 }, 50, 18, WHITE, 0.22);
    scuff(r, { x: 0, y: r.y + 60, w: 1024, h: 12 }, 35, 14, WHITE, 0.18);
    scuff(r, { x: 380, y: r.y, w: 260, h: 72 }, 30, 12, WHITE, 0.25); // thumb wear round the slot
  }
  // ------- bands (inner)
  {
    const r = REG.bandIn;
    base(r, [66, 84, 66], [48, 58, 44]);
    speck(r, 5000, [GREEN, GRIME, WHITE], 0.10);
    blot(r, 22, GRIME, 14, 50, 0.30);
    blot(r, 10, WHITE, 10, 30, 0.08);
    c.fillStyle = "rgba(160,190,150,0.25)";
    c.fillRect(r.x, r.y, r.w, 3);
  }

  // ------- wall grid strips
  const wallHoles = [];
  for (let i = 0; i < 22; i++) {
    const px = i * (512 / 22);
    for (const [y, h] of [[3, 27], [34, 27]]) wallHoles.push([px + 2.4, y, 512 / 22 - 4.8, h]);
  }
  const crackLine = [[471, 0], [466, 9], [473, 17], [464, 27], [469, 36], [459, 45], [465, 54], [457, 64]];
  const wallStrip = (r, inner, crack) => {
    if (inner) {
      base(r, [62, 80, 63], [46, 56, 42]);
      speck(r, 3000, [GREEN, GRIME, WHITE], 0.10);
      blot(r, 14, GRIME, 10, 30, 0.35);
    } else {
      base(r, [112, 146, 114], [96, 128, 98]);
      speck(r, 3000, [GREEN_L, GREEN_D, WHITE], 0.10);
      blot(r, 8, GREEN_L, 20, 60, 0.14);
      scuff(r, { x: r.x, y: r.y, w: r.w, h: r.h }, 14, 10, WHITE, 0.15);
    }
    punch(wallHoles.map(([x, y, w, h]) => [x, y, w, h]), r.x, r.y, 3);
    if (crack) {
      m.strokeStyle = "#fff";
      m.lineWidth = 3;
      m.lineJoin = "round";
      m.beginPath();
      crackLine.forEach(([x, y], i) => (i ? m.lineTo(r.x + x, r.y + y) : m.moveTo(r.x + x, r.y + y)));
      m.stroke();
      m.fillStyle = "#fff";
      m.beginPath();
      m.moveTo(r.x + 476, r.y);
      m.lineTo(r.x + 492, r.y);
      m.lineTo(r.x + 492, r.y + 24);
      m.lineTo(r.x + 483, r.y + 19);
      m.lineTo(r.x + 480, r.y + 10);
      m.fill();
      c.save();
      clip(r);
      c.lineWidth = 1.2;
      for (const [off, col] of [[2.5, "rgba(235,242,230,0.55)"], [-2.5, "rgba(15,28,18,0.45)"]]) {
        c.strokeStyle = col;
        c.beginPath();
        crackLine.forEach(([x, y], i) => (i ? c.lineTo(r.x + x + off, r.y + y) : c.moveTo(r.x + x + off, r.y + y)));
        c.stroke();
      }
      c.restore();
    }
  };
  wallStrip(REG.wallOut, false, false);
  wallStrip(REG.wallIn, true, false);
  wallStrip(REG.crackOut, false, true);
  wallStrip(REG.crackIn, true, true);

  // ------- floor grid
  const floorHoles = [];
  for (let i = 0; i < 20; i++) {
    for (let j = 0; j < 17; j++) {
      const x = i * 22.75 + 2.8;
      const y = j * 23.06 + 2.8;
      if (x < 9 || x + 17.1 > 446 || y < 9 || y + 17.4 > 384) continue;
      floorHoles.push([x, y, 17.1, 17.4]);
    }
  }
  {
    let r = REG.floorTop;
    base(r, [58, 74, 60], [44, 54, 42]);
    speck(r, 9000, [GREEN, GRIME, WHITE], 0.10);
    blot(r, 40, GRIME, 14, 50, 0.32);
    punch(floorHoles, r.x, r.y, 2.5);
    r = REG.floorBot;
    base(r, [104, 136, 106], [90, 120, 92]);
    speck(r, 9000, [GREEN_L, GREEN_D, GRIME], 0.12);
    blot(r, 24, GRIME, 14, 40, 0.20);
    scuff(r, r, 50, 10, WHITE, 0.15);
    punch(floorHoles, r.x, r.y, 2.5);
  }

  // ------- solid plastic (elevation of the whole tray, 650 x 150 mm)
  {
    let r = REG.solidOut;
    base(r, [124, 156, 124], [90, 120, 92]);
    speck(r, 7000, [GREEN_L, GREEN_D, WHITE], 0.10);
    blot(r, 16, GREEN_L, 30, 80, 0.15);
    blot(r, 14, GRIME, 14, 40, 0.28, { x: r.x, y: r.y + 85, w: r.w, h: 35 });
    scuff(r, { x: r.x, y: r.y + 96, w: r.w, h: 24 }, 60, 14, WHITE, 0.22);
    scuff(r, { x: r.x, y: r.y, w: 34, h: 120 }, 35, 12, WHITE, 0.25);
    scuff(r, { x: r.x + 410, y: r.y, w: 102, h: 120 }, 50, 12, WHITE, 0.25);
    scuff(r, { x: r.x, y: r.y, w: r.w, h: 8 }, 25, 14, WHITE, 0.2);
    r = REG.solidIn;
    base(r, [70, 90, 70], [46, 56, 44]);
    speck(r, 7000, [GREEN, GRIME, WHITE], 0.10);
    blot(r, 24, GRIME, 14, 44, 0.32);
  }

  // ------- finish: holes become alpha 0 (colour kept), upload as a data texture
  const img = c.getImageData(0, 0, N, N);
  const mask = m.getImageData(0, 0, N, N).data;
  const data = new Uint8Array(img.data.length);
  data.set(img.data);
  for (let i = 0; i < N * N; i++) if (mask[i * 4] > 127) data[i * 4 + 3] = 0;
  const tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------- geometry helpers
function setUV(geo, fn) {
  const p = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    n.fromBufferAttribute(nrm, i);
    const [px, py] = fn(v, n);
    uv[i * 2] = px / N;
    uv[i * 2 + 1] = py / N;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

function clean(geo) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  g.clearGroups();
  for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
  return g;
}

function solidFn(inward) {
  return (p, n) => {
    const r = inward && inward(n) ? REG.solidIn : REG.solidOut;
    let u, v;
    if (Math.abs(n.y) > 0.6) {
      u = (p.x + 0.325) * S;
      v = 4 + (p.z + 0.28) * 200;
    } else {
      u = Math.abs(n.x) > Math.abs(n.z) ? (p.z + 0.28) * S : (p.x + 0.325) * S;
      v = (0.15 - p.y) * S + 1;
    }
    return [r.x + clamp(u, 2, r.w - 2), r.y + clamp(v, 2, r.h - 2)];
  };
}

function box(w, h, d, cx, cy, cz) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(cx, cy, cz);
  return clean(setUV(g, solidFn(null)));
}

// a flat quad with its own uv function
function quad(pts, n, fn) {
  const g = new THREE.BufferGeometry();
  const pos = [];
  for (const p of pts) pos.push(p[0], p[1], p[2]);
  const a = new THREE.Vector3(...pts[0]);
  const b = new THREE.Vector3(...pts[1]);
  const cc = new THREE.Vector3(...pts[2]);
  const geo = new THREE.Vector3().crossVectors(b.sub(a), cc.sub(new THREE.Vector3(...pts[0])));
  const nn = new THREE.Vector3(...n);
  const flip = geo.dot(nn) < 0;
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([...n, ...n, ...n, ...n], 3));
  g.setIndex(flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]);
  setUV(g, fn);
  return clean(g);
}

const PX = 0.325, PZ = 0.28; // outer half sizes
const POST = 0.028; // post width
const BAND_Y0 = 0.099, BAND_H = 0.045, BAND_T = 0.012;
const TOP = 0.144;

function post(sx, sz, chip) {
  const cx = sx * (PX - POST / 2);
  const cz = sz * (PZ - POST / 2);
  const h = POST / 2, ch = 0.005;
  const sh = new THREE.Shape();
  const pts = [[-h + ch, -h], [h - ch, -h], [h, -h + ch], [h, h - ch], [h - ch, h], [-h + ch, h], [-h, h - ch], [-h, -h + ch]];
  pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: TOP, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.translate(cx, 0, cz);
  if (chip) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < TOP - 0.001) continue;
      const dx = (p.getX(i) - cx) * sx;
      const dz = (p.getZ(i) - cz) * sz;
      if (dx + dz > 0.008) p.setY(i, dx > dz ? TOP - 0.046 : TOP - 0.028);
    }
    g.computeVertexNormals();
  }
  const inward = (n) => -sx * n.x - sz * n.z > 0.3;
  return clean(setUV(g, solidFn(inward)));
}

// R = viewer-right along the wall, N = outward normal
function band(R, Nn, outerDist, len, strips, off, chip, slot) {
  const sh = new THREE.Shape();
  const H = BAND_H;
  let pts;
  if (chip) {
    pts = [[0, 0], [len, 0], [len, 0.014], [len - 0.014, 0.022], [len - 0.010, 0.031], [len - 0.026, 0.034], [len - 0.034, H], [0, H]];
    if (chip === "left") pts = pts.map(([x, y]) => [len - x, y]).reverse();
  } else pts = [[0, 0], [len, 0], [len, H], [0, H]];
  pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  if (slot) {
    const cx = len / 2, cy = 0.0225, r = 0.011, a = cx - 0.065 + r, b = cx + 0.065 - r;
    const hole = new THREE.Path();
    hole.moveTo(a, cy - r);
    hole.lineTo(b, cy - r);
    hole.absarc(b, cy, r, -Math.PI / 2, Math.PI / 2, false);
    hole.lineTo(a, cy + r);
    hole.absarc(a, cy, r, Math.PI / 2, Math.PI * 1.5, false);
    sh.holes.push(hole);
  }
  const g = new THREE.ExtrudeGeometry(sh, { depth: BAND_T, bevelEnabled: false, curveSegments: 5 });
  setUV(g, (p, n) => {
    if (n.z > 0.9) return [strips[0].x + clamp((off + p.x * 1000) * 1.575, 1, 1022), strips[0].y + clamp((45 - p.y * 1000) * 1.575, 1, 70)];
    if (n.z < -0.9) return [strips[1].x + clamp((off + p.x * 1000) * 1.575, 1, 1022), strips[1].y + clamp((45 - p.y * 1000) * 1.575, 1, 70)];
    return [REG.solidOut.x + 10 + p.x * 500, REG.solidOut.y + 10 + p.y * 1000];
  });
  const up = new THREE.Vector3(0, 1, 0);
  const origin = Nn.clone().multiplyScalar(outerDist - BAND_T).addScaledVector(R, -len / 2);
  origin.y = BAND_Y0;
  g.applyMatrix4(new THREE.Matrix4().makeBasis(R, up, Nn).setPosition(origin));
  return clean(g);
}

// see-through wall plane (grid is in the texture)
function wallPlane(kind, inner) {
  const y0 = 0.0185, y1 = 0.1;
  const long = kind === "f" || kind === "b";
  const D = long ? (inner ? 0.2735 : 0.2775) : inner ? 0.3185 : 0.3225;
  const half = long ? 0.299 : 0.254;
  const cracked = kind === "f" || kind === "r";
  const reg = inner ? (cracked ? REG.crackIn : REG.wallIn) : cracked ? REG.crackOut : REG.wallOut;
  let pts, n, px;
  if (kind === "f") {
    pts = [[-half, y0, D], [half, y0, D], [half, y1, D], [-half, y1, D]];
    n = [0, 0, 1];
    px = (p) => (p.x + 0.325) * S;
  } else if (kind === "b") {
    pts = [[-half, y0, -D], [half, y0, -D], [half, y1, -D], [-half, y1, -D]];
    n = [0, 0, -1];
    px = (p) => (p.x + 0.297) * S;
  } else if (kind === "r") {
    pts = [[D, y0, -half], [D, y0, half], [D, y1, half], [D, y1, -half]];
    n = [1, 0, 0];
    px = (p) => 489 + (p.z - 0.252) * S;
  } else {
    pts = [[-D, y0, -half], [-D, y0, half], [-D, y1, half], [-D, y1, -half]];
    n = [-1, 0, 0];
    px = (p) => (p.z + 0.252) * S;
  }
  return quad(pts, n, (p) => [reg.x + clamp(px(p), 1, 510), reg.y + clamp((0.1 - p.y) * S, 1, 70)]);
}

function floorPlane(top) {
  const hx = 0.3135, hz = 0.2685;
  const y = top ? 0.0175 : 0.0155;
  const reg = top ? REG.floorTop : REG.floorBot;
  return quad([[-hx, y, -hz], [hx, y, -hz], [hx, y, hz], [-hx, y, hz]], [0, top ? 1 : -1, 0], (p) => [
    reg.x + clamp((p.x + 0.325) * F, 1, reg.w - 1),
    reg.y + clamp((p.z + 0.28) * F, 1, reg.h - 1),
  ]);
}

// ---------------------------------------------------------------- model
export default function make() {
  const parts = [];
  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  const nX = X.clone().negate(), nZ = Z.clone().negate();

  // corner posts (the front-right one has its top broken off), and stacking pegs on the others
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const chip = sx === 1 && sz === 1;
      parts.push(post(sx, sz, chip));
      if (!chip) parts.push(box(0.016, 0.006, 0.016, sx * (PX - POST / 2), TOP + 0.003, sz * (PZ - POST / 2)));
    }
  }

  // top bands: long sides (594), ends with hand slots (504)
  const LONG = 0.594, END = 0.504;
  parts.push(band(X, Z, PZ, LONG, [REG.bandOut, REG.bandIn], 28, "right", false)); // front, chipped at right
  parts.push(band(nX, nZ, PZ, LONG, [REG.bandOut, REG.bandIn], 28, null, false)); // back
  parts.push(band(nZ, X, PX, END, [REG.bandEnd, REG.bandIn], 73, "left", true)); // right end, chipped at +z
  parts.push(band(Z, nX, PX, END, [REG.bandEnd, REG.bandIn], 73, null, true)); // left end

  // see-through walls, outer and inner skins a few mm apart
  for (const k of ["f", "b", "r", "l"]) {
    parts.push(wallPlane(k, false));
    parts.push(wallPlane(k, true));
  }

  // floor grid and the rail round its edge, two runners underneath
  parts.push(floorPlane(true), floorPlane(false));
  parts.push(box(LONG, 0.02, BAND_T, 0, 0.01, PZ - BAND_T / 2));
  parts.push(box(LONG, 0.02, BAND_T, 0, 0.01, -PZ + BAND_T / 2));
  parts.push(box(BAND_T, 0.02, END, PX - BAND_T / 2, 0.01, 0));
  parts.push(box(BAND_T, 0.02, END, -PX + BAND_T / 2, 0.01, 0));
  parts.push(box(LONG, 0.0145, 0.022, 0, 0.00725, 0.13));
  parts.push(box(LONG, 0.0145, 0.022, 0, 0.00725, -0.13));

  const geo = mergeGeometries(parts, false);
  geo.computeBoundingSphere();
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    roughness: 0.62,
    metalness: 0,
    side: THREE.DoubleSide,
    alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "bread-tray";
  const g = new THREE.Group();
  g.name = "bread tray";
  g.add(mesh);
  return g;
}
