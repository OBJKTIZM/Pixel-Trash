// Lint roller: a used sticky roll on a faded blue handle, its outer sheet peeling off.
// Built in millimetres along X (free end at -X, handle at +X), scaled to metres at the end.
import * as THREE from "three";

const SIZE = 512;
const R = 25;            // roll radius (50 mm across)
const ROLL = 102;        // roll length
const SIDES = 14;
const AXIS = R * Math.cos(Math.PI / SIDES); // axis height: the roll lies on one flat
const PEEL = (Math.PI * 2) / SIDES;         // the sheet leaves the roll at this corner (front, above the middle)

// atlas regions [x, y, w, h] in canvas pixels
const A_ROLL = [0, 0, 512, 290];
const A_SHEET = [0, 294, 288, 218];
const A_GRIP = [292, 294, 220, 126];
const A_END = [336, 468, 42];          // centre x, y, radius
const A_CAPSIDE = [386, 426, 124, 22];
const A_CAPTOP = [448, 481, 29];

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// value noise, repeating every `wrap` cells along x
function hash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function noise(x, y, wrap = 1e9) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const x0 = ((xi % wrap) + wrap) % wrap, x1 = (x0 + 1) % wrap;
  const a = hash(x0, yi), b = hash(x1, yi), c = hash(x0, yi + 1), d = hash(x1, yi + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function dab(g, x, y, rx, ry, turn, style) {
  g.fillStyle = style;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  g.fill();
}

function hair(g, rand, x, y, len, width, style) {
  let a = rand() * Math.PI * 2;
  const bend = (rand() - 0.5) * 2.6;
  g.strokeStyle = style;
  g.lineWidth = width;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(x, y);
  const x1 = x + Math.cos(a) * len * 0.4, y1 = y + Math.sin(a) * len * 0.4;
  a += bend;
  const x2 = x1 + Math.cos(a) * len * 0.35, y2 = y1 + Math.sin(a) * len * 0.35;
  a += (rand() - 0.5) * 2;
  g.bezierCurveTo(x1, y1, x2, y2, x2 + Math.cos(a) * len * 0.3, y2 + Math.sin(a) * len * 0.3);
  g.stroke();
}

const FLUFF = [[104, 98, 92], [128, 123, 117], [86, 80, 76], [142, 134, 122], [110, 112, 120]];

// matted fluff: a soft grey felt of tiny dabs, gathered where the noise is high, then hairs over it
function matted(g, rand, box, dens, nDabs, nHairs, shifts) {
  const [bx, by, bw, bh] = box;
  const spot = (min) => {
    for (let k = 0; k < 40; k++) {
      const x = rand() * bw, y = rand() * bh;
      if (dens(x, y) > min + rand() * (1 - min)) return [bx + x, by + y];
    }
    return null;
  };
  for (let i = 0; i < nDabs; i++) {
    const p = spot(0.05);
    if (!p) continue;
    const c = FLUFF[(rand() * FLUFF.length) | 0];
    const r = 0.8 + rand() * rand() * 5, turn = rand() * 3.14, a = 0.14 + rand() * 0.28;
    for (const s of shifts) dab(g, p[0] + s, p[1], r, r * (0.35 + rand() * 0.3), turn, rgba(c, a));
  }
  for (let i = 0; i < nHairs; i++) {
    const p = spot(0.12);
    if (!p) continue;
    const long = rand() < 0.14;
    const len = long ? 45 + rand() * 50 : 8 + rand() * 22;
    const col = rand() < 0.16 ? [78, 56, 40] : rand() < 0.2 ? [146, 140, 130] : [58, 54, 52];
    const w = long ? 1.7 : 1.1 + rand() * 0.7;
    const state = (rand() * 1e9) | 0;
    for (const s of shifts) hair(g, rng(state), p[0] + s, p[1], len, w, rgba(col, 0.5 + rand() * 0.35));
  }
}

// ragged far edge of the sheet still on the roll (canvas x for a canvas y)
const PEEL_X = 512 / SIDES;
const tornX = (y) => 174 + (noise(y / 34, 3.3) - 0.5) * 38 + (noise(y / 9, 7.1) - 0.5) * 13 + (noise(y / 3, 1.7) - 0.5) * 4;

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = SIZE;
  const g = cv.getContext("2d");
  const rand = rng(41);

  // ---- roll: grubby white paper ----
  g.fillStyle = "#b8b1a1";
  g.fillRect(0, 0, 512, 292);

  // the clean band: fresh paper where a sheet came away
  const cleanPath = () => {
    g.moveTo(PEEL_X, -2);
    for (let y = -2; y <= 292; y += 2) g.lineTo(tornX(y), y);
    g.lineTo(PEEL_X, 292);
    g.closePath();
  };
  g.fillStyle = "#c7c2b3";
  g.beginPath(); cleanPath(); g.fill();

  g.save();
  g.beginPath(); g.rect(0, 0, 512, 292); cleanPath(); g.clip("evenodd");
  const dens = (x, y) => {
    const n = noise(x / 64, y / 58, 8) * 0.65 + noise(x / 21.333, y / 19, 24) * 0.35;
    const edge = Math.min(1, Math.min(y, 290 - y) / 60 + 0.35); // the ends of the roll pick up less
    return Math.max(0, Math.min(1, (n - 0.28) * 2.4)) * edge;
  };
  // a felted grey under everything
  for (let y = 0; y < 292; y += 3) for (let x = 0; x < 512; x += 3) {
    g.fillStyle = rgba([102, 96, 88], (dens(x, y) * 0.6 + 0.12).toFixed(3));
    g.fillRect(x, y, 3, 3);
  }
  matted(g, rand, A_ROLL, dens, 6500, 300, [-512, 0, 512]);
  // a few thick clots of fluff
  for (const [cx, cy, s] of [[262, 116, 1.25], [352, 208, 1], [478, 70, 0.9], [224, 232, 0.8], [418, 130, 0.7]]) {
    for (let i = 0; i < 170; i++) {
      const a = rand() * 6.283, d = Math.pow(rand(), 0.8) * 25 * s;
      dab(g, cx + Math.cos(a) * d * 1.3, cy + Math.sin(a) * d * 0.8, 1 + rand() * 3.5, 0.8 + rand() * 1.6,
        a + (rand() - 0.5), rgba(FLUFF[(rand() * 3) | 0], 0.22 + rand() * 0.22));
    }
    for (let i = 0; i < 14; i++) hair(g, rand, cx + (rand() - 0.5) * 30 * s, cy + (rand() - 0.5) * 20 * s, 10 + rand() * 24, 0.9, "rgba(60,54,50,0.55)");
  }
  g.restore();

  // the sheet's thickness: broken, uneven shade beside its torn edge
  for (let y = -2; y <= 292; y += 1.5) {
    const s = noise(y / 17, 12.5);
    dab(g, tornX(y) - 2, y, 1.5 + s * 3, 1.6, 0, rgba([96, 86, 72], 0.06 + s * 0.2));
    dab(g, tornX(y) + 2, y, 1.6, 1.6, 0, rgba([232, 228, 216], 0.28 - s * 0.22));
  }
  g.fillStyle = "rgba(96,86,72,0.22)";
  g.fillRect(PEEL_X, 0, 3, 292);
  // ends of the paper go a little yellow with age
  for (const [y0, y1] of [[0, 20], [290, 270]]) {
    const gr = g.createLinearGradient(0, y0, 0, y1);
    gr.addColorStop(0, "rgba(140,112,70,0.3)");
    gr.addColorStop(1, "rgba(140,112,70,0)");
    g.fillStyle = gr;
    g.fillRect(0, Math.min(y0, y1), 512, 20);
  }

  // ---- the peeling sheet (top of the region leaves the roll, bottom is the torn end) ----
  const [sx, sy, sw, sh] = A_SHEET;
  g.save();
  g.beginPath(); g.rect(sx, sy - 2, sw, sh + 2); g.clip();
  g.fillStyle = "#b5ae9e";
  g.fillRect(sx, sy - 2, sw, sh + 2);
  const sdens = (x, y) => {
    const n = noise(x / 46 + 9, y / 40) * 0.65 + noise(x / 16, y / 15 + 4) * 0.35;
    return Math.max(0, Math.min(1, (n - 0.27) * 2.5)) * Math.min(1, 0.45 + y / 90);
  };
  for (let y = 0; y < sh; y += 3) for (let x = 0; x < sw; x += 3) {
    g.fillStyle = rgba([102, 96, 88], (sdens(x, y) * 0.52 + 0.05).toFixed(3));
    g.fillRect(sx + x, sy + y, 3, 3);
  }
  matted(g, rand, A_SHEET, sdens, 2600, 110, [0]);
  for (const [cx, cy, s] of [[84, 78, 1.1], [196, 140, 0.9], [130, 170, 0.6]]) {
    for (let i = 0; i < 150; i++) {
      const a = rand() * 6.283, d = Math.pow(rand(), 0.8) * 27 * s;
      dab(g, sx + cx + Math.cos(a) * d * 1.3, sy + cy + Math.sin(a) * d * 0.8, 1 + rand() * 3.5, 0.8 + rand() * 1.6,
        a + (rand() - 0.5), rgba(FLUFF[(rand() * 3) | 0], 0.22 + rand() * 0.22));
    }
    for (let i = 0; i < 12; i++) hair(g, rand, sx + cx + (rand() - 0.5) * 30 * s, sy + cy + (rand() - 0.5) * 20 * s, 10 + rand() * 24, 0.9, "rgba(60,54,50,0.55)");
  }
  const fold = g.createLinearGradient(0, sy, 0, sy + 26);
  fold.addColorStop(0, "rgba(84,74,60,0.34)");
  fold.addColorStop(0.3, "rgba(236,232,220,0.3)");
  fold.addColorStop(1, "rgba(236,232,220,0)");
  g.fillStyle = fold;
  g.fillRect(sx, sy - 2, sw, 28);
  // one crease where it bent on its way down, fading out before the far side
  for (let x = 6; x < sw * 0.8; x += 3) {
    const y = sy + 138 + (noise(x / 55, 2) - 0.5) * 16 - x * 0.04;
    const a = 0.3 * noise(x / 26, 6) * (1 - x / (sw * 0.8));
    dab(g, sx + x, y, 3, 1.4, 0, rgba([80, 70, 58], a));
    dab(g, sx + x, y + 2.6, 3, 1.4, 0, rgba([240, 236, 224], a * 1.3));
  }
  g.restore();

  // ---- handle: faded blue plastic ----
  const [gx, gy, gw, gh] = A_GRIP;
  const mm = gw / 122;
  g.save();
  g.beginPath(); g.rect(gx, gy - 2, gw, gh + 4); g.clip();
  g.fillStyle = "#55728c";
  g.fillRect(gx, gy - 2, gw, gh + 4);
  // chalky on the upper side
  const chalk = g.createLinearGradient(0, gy, 0, gy + gh);
  chalk.addColorStop(0, "rgba(176,188,196,0.12)");
  chalk.addColorStop(0.25, "rgba(168,178,184,0.4)");
  chalk.addColorStop(0.55, "rgba(176,188,196,0)");
  g.fillStyle = chalk;
  g.fillRect(gx, gy, gw, gh);
  // old dirt in the neck and where the hand went
  const grime = (cx, cy, rx, ry, n, a) => {
    for (let i = 0; i < n; i++) {
      const t = rand() * 6.283, d = Math.sqrt(rand());
      dab(g, gx + cx * mm + Math.cos(t) * d * rx, gy + cy + Math.sin(t) * d * ry, 1 + rand() * 3, 1 + rand() * 2, 0, rgba([98, 82, 58], a * (0.4 + rand())));
    }
  };
  grime(7, 63, 15, 70, 260, 0.11);
  grime(55, 6, 45, 14, 80, 0.07);
  grime(55, 122, 45, 14, 80, 0.07);
  // ribbed thumb pad on the top face
  const top = gy + gh * 0.25;
  const pad = (x0, x1, y, h, style) => {
    g.fillStyle = style;
    g.beginPath(); g.roundRect(gx + x0 * mm, y - h / 2, (x1 - x0) * mm, h, h / 2); g.fill();
  };
  pad(33, 72, top + 1.5, 27, "rgba(190,204,214,0.55)");
  pad(33, 72, top - 0.5, 26, "#34495e");
  for (let i = 0; i < 5; i++) {
    const x = gx + (40 + i * 6.2) * mm;
    g.fillStyle = "rgba(14,24,34,0.6)"; g.fillRect(x, top - 10, 3, 20);
    g.fillStyle = "rgba(160,178,192,0.6)"; g.fillRect(x + 3, top - 10, 2.5, 20);
  }
  // hanging hole through the end, seen from either flat
  for (const f of [0.25, 0.75]) {
    const x = gx + 108 * mm, y = gy + gh * f;
    dab(g, x, y + 1.5, 11, 12.5, 0, "rgba(186,200,210,0.65)");
    dab(g, x, y - 0.5, 10, 11.5, 0, "#1f2a35");
    dab(g, x, y + 2, 7.5, 8, 0, "#131a21");
  }
  g.restore();

  // ---- roll end: layers of paper, cardboard core, spokes of the spindle ----
  const [ex, ey, er] = A_END;
  dab(g, ex, ey, er + 3, er + 3, 0, "#c6bfae");
  for (let r = er * 0.7; r < er - 2; r += 2.5 + rand() * 2.5) {
    g.strokeStyle = rgba([112, 98, 76], 0.16 + rand() * 0.2); g.lineWidth = 1;
    g.beginPath(); g.arc(ex, ey, r, 0, 6.283); g.stroke();
  }
  for (let i = 0; i < 160; i++) {
    const t = rand() * 6.283, d = er * (0.84 + rand() * 0.2);
    dab(g, ex + Math.cos(t) * d, ey + Math.sin(t) * d, 1 + rand() * 3, 1 + rand() * 2, t, rgba([110, 98, 80], 0.08 + rand() * 0.14));
  }
  dab(g, ex, ey, er * 0.68, er * 0.68, 0, "#8d775a");   // cardboard core
  dab(g, ex, ey, er * 0.57, er * 0.57, 0, "#2b3036");   // hollow
  g.strokeStyle = "#52677c"; g.lineWidth = 6;
  for (let i = 0; i < 3; i++) {
    const t = i * 2.094 - 1.571;
    g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + Math.cos(t) * er * 0.55, ey + Math.sin(t) * er * 0.55); g.stroke();
  }

  // ---- end cap on the spindle ----
  const [kx, ky, kw, kh] = A_CAPSIDE;
  g.fillStyle = "#567693";
  g.fillRect(kx - 2, ky - 2, kw + 4, kh + 4);
  const [tx, ty, tr] = A_CAPTOP;
  dab(g, tx, ty, tr + 3, tr + 3, 0, "#64839d");
  dab(g, tx, ty + 1.5, tr * 0.56, tr * 0.56, 0, "rgba(178,192,202,0.6)");
  dab(g, tx, ty - 0.5, tr * 0.54, tr * 0.54, 0, "#45617b");
  for (let i = 0; i < 70; i++) {
    const t = rand() * 6.283, d = tr * (0.75 + rand() * 0.3);
    dab(g, tx + Math.cos(t) * d, ty + Math.sin(t) * d, 1 + rand() * 2.5, 1 + rand() * 1.5, t, rgba([98, 82, 58], 0.08 + rand() * 0.12));
  }

  // ---- fine grain and slow unevenness everywhere, then the torn outline of the sheet ----
  const img = g.getImageData(0, 0, SIZE, SIZE);
  const d = img.data;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = (y * SIZE + x) * 4;
    const k = 1 + (noise(x / 1.6, y / 1.6) - 0.5) * 0.075 + (noise(x / 37, y / 37) - 0.5) * 0.07;
    d[i] *= k; d[i + 1] *= k; d[i + 2] *= k;
    if (x >= sx && x < sx + sw && y >= sy) {
      const u = (x - sx) / sw, v = (y - sy) / sh;
      // torn end, one corner ripped right away, and a short rip in from the side
      let end = 0.955 + (noise(u * 9, 2.2) - 0.5) * 0.11 + (noise(u * 31, 5.5) - 0.5) * 0.045;
      const corner = 0.44 + u * 1.25 + (noise(u * 22, 8.8) - 0.5) * 0.11;
      end = Math.min(end, corner);
      const rip = u > 0.8 && Math.abs(v - (0.56 + (1 - u) * 0.35) - (noise(u * 40, 4) - 0.5) * 0.04) < (u - 0.8) * 0.32;
      if (v > end || rip) d[i + 3] = 0;
    }
  }
  g.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---- geometry ----
// faces are lists of [position, [canvas x, canvas y]]; corners at the same place within a smooth group share a normal
function mesh(name, groups, material) {
  const pos = [], nor = [], uv = [];
  for (const tris of groups) {
    const sum = new Map();
    const key = (p) => p.map((v) => v.toFixed(3)).join();
    for (const t of tris) {
      const [a, b, c] = t.map((q) => new THREE.Vector3(...q[0]));
      const n = b.sub(a).cross(c.sub(a)); // area weighted
      for (const q of t) {
        const k = key(q[0]);
        if (!sum.has(k)) sum.set(k, new THREE.Vector3());
        sum.get(k).add(n);
      }
    }
    for (const t of tris) for (const [p, [cx, cy]] of t) {
      const n = sum.get(key(p)).clone().normalize();
      pos.push(p[0] / 1000, p[1] / 1000, p[2] / 1000);
      nor.push(n.x, n.y, n.z);
      uv.push(cx / SIZE, 1 - cy / SIZE);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const m = new THREE.Mesh(geo, material);
  m.name = name;
  return m;
}

const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];
const at = (x, ry, rz, t) => [x, AXIS + ry * Math.sin(t), rz * Math.cos(t)];

// a tube along X through rings [x, ry, rz]; uvOf(ring, side) gives the canvas point
function tube(rings, sides, uvOf) {
  const tris = [];
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < sides; i++) {
    const t0 = (i / sides) * Math.PI * 2, t1 = ((i + 1) / sides) * Math.PI * 2;
    const v = (r, t, s) => [at(...rings[r], t), uvOf(r, s)];
    tris.push(...quad(v(k, t0, i), v(k + 1, t0, i), v(k + 1, t1, i + 1), v(k, t1, i + 1)));
  }
  return tris;
}

// flat end of a tube, no centre point; dir +1 faces +X, -1 faces -X
function cap(ring, sides, dir, uvOf) {
  const v = (i) => {
    const t = (i / sides) * Math.PI * 2;
    return [at(...ring, t), uvOf(t)];
  };
  const tris = [];
  for (let i = 1; i < sides - 1; i++) tris.push(dir > 0 ? [v(0), v(i + 1), v(i)] : [v(0), v(i), v(i + 1)]);
  return tris;
}

export default function make() {
  const map = paint();
  const body = new THREE.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0 });
  const thin = new THREE.MeshStandardMaterial({ map, roughness: 0.68, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5 });
  body.name = "lint roller";
  thin.name = "peeled sheet";

  // the roll
  const rollRings = [[-ROLL, R, R], [0, R, R]];
  const [ex, ey, er] = A_END;
  const endUV = (t) => [ex + Math.cos(t) * er, ey - Math.sin(t) * er];
  const roll = mesh("roll", [
    tube(rollRings, SIDES, (r, s) => [(s / SIDES) * 512, r ? 288 : 2]),
    cap(rollRings[0], SIDES, -1, endUV),
    cap(rollRings[1], SIDES, 1, endUV),
  ], body);

  // the handle: neck, grip swell, waist, rounded butt
  const h = [[0, 8.4, 8.6], [17, 6.5, 7.5], [52, 11.5, 17], [86, 9, 12], [111, 11.5, 16.5], [122, 6.5, 9.5]];
  const [gx, gy, gw, gh] = A_GRIP;
  const handle = mesh("handle", [
    tube(h, 6, (r, s) => [gx + (h[r][0] / 122) * gw, gy + (s / 6) * gh]),
    cap(h[h.length - 1], 6, 1, (t) => [gx + gw - 5 + Math.cos(t) * 4, gy + gh * 0.5 + Math.sin(t) * 9]),
  ], body);

  // the cap that holds the roll on
  const k = [[-ROLL - 6, 8.2, 8.2], [-ROLL, 10.5, 10.5]];
  const [kx, ky, kw, kh] = A_CAPSIDE;
  const [tx, ty, tr] = A_CAPTOP;
  const endCap = mesh("cap", [
    tube(k, 10, (r, s) => [kx + (s / 10) * kw, ky + (r ? kh : 0)]),
    cap(k[0], 10, -1, (t) => [tx + Math.cos(t) * tr, ty - Math.sin(t) * tr]),
  ], body);

  // the peeled sheet: off the front of the roll, down to the ground, one corner curled up
  const lift = R + 0.25;
  const py = AXIS + lift * Math.sin(PEEL), pz = lift * Math.cos(PEEL);
  // each row: [y, z] at the free-cap side, the middle and the handle side
  const rows = [
    [[py, pz], [py, pz], [py, pz]],
    [[27, 33], [28, 34.5], [27, 32]],
    [[9, 40], [10, 45], [8, 39]],
    [[2.5, 52], [0.4, 57], [0.4, 49]],
    [[2.5, 66], [2, 73], [9, 67]],
  ];
  const xs = [-ROLL + 1, -ROLL / 2, -1];
  const [sx, sy, sw, sh] = A_SHEET;
  const along = [0, 0.22, 0.47, 0.69, 1];
  const sv = (r, c) => [[xs[c], rows[r][c][0], rows[r][c][1]], [sx + (c / 2) * sw, sy + along[r] * sh]];
  const sheetTris = [];
  for (let r = 0; r < rows.length - 1; r++) for (let c = 0; c < 2; c++) {
    sheetTris.push(...quad(sv(r + 1, c), sv(r + 1, c + 1), sv(r, c + 1), sv(r, c)));
  }
  const sheet = mesh("sheet", [sheetTris], thin);

  const group = new THREE.Group();
  group.name = "lint roller";
  group.add(roll, handle, endCap, sheet);

  // origin on the ground under the middle
  const box = new THREE.Box3().setFromObject(group);
  const c = box.getCenter(new THREE.Vector3());
  for (const m of group.children) m.geometry.translate(-c.x, -box.min.y, -c.z);
  return group;
}
