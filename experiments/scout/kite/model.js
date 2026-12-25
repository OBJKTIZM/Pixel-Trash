import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// A diamond kite lying back-up, propped on its bowed cross spar and its foot.
// The nose points to -Z, the foot and tail to +Z.

const HALF = 0.31;            // half width
const ZN = -0.38, ZF = 0.38;  // nose and foot
const ZC = -0.13;             // where the spars cross
const R = 0.0065;             // spar radius
const LOW = 0.0012;           // cloth lying on the ground
const MID = 0.083;            // cloth height under the crossing

// ---------- texture atlas ----------
const TS = 1024, PPM = 1200;  // texture size, pixels per metre of sail
const px = x => 8 + (x + HALF) * PPM;
const pz = z => 8 + (z - ZN) * PPM;
const RECT = {
  wood:  [770, 4, 830, 940],
  tail:  [850, 4, 890, 940],
  flap:  [900, 8, 970, 220],
  fringe:[780, 960, 1016, 1016],
  bowR:  [900, 240, 1016, 340],
  bowC:  [900, 360, 1016, 460],
  twine: [900, 480, 1016, 560],
  split: [900, 600, 1016, 700],
};

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

function hash(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, s) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(ix, iy, s), hash(ix + 1, iy, s), u),
              lerp(hash(ix, iy + 1, s), hash(ix + 1, iy + 1, s), u), v);
}
const fbm = (x, y, s) => (noise(x, y, s) * 4 + noise(x * 2.1, y * 2.1, s + 1) * 2 + noise(x * 4.3, y * 4.3, s + 2)) / 7;

const RED = [126, 64, 53], CREAM = [158, 150, 132], WOOD = [108, 91, 74], MUD = [90, 78, 62];
const mix = (c, d, t) => [lerp(c[0], d[0], t), lerp(c[1], d[1], t), lerp(c[2], d[2], t)];
const scale = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

function segDist(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
  const t = clamp(((x - ax) * dx + (y - ay) * dy) / (L * L));
  return { d: Math.hypot(x - ax - dx * t, y - ay - dy * t), along: t * L, t };
}

// the tear in the lower right quarter, cut along the weave: (x, z) on the flat sail
const TEAR = {
  apex: [0.038, 0.022],
  u1: [0.134, 0.010],
  m1: [0.228, 0.004],
  k: [0.044, 0.156],
  m2: [0.115, 0.188],
};

function paintAtlas() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TS;
  const g = cv.getContext("2d");
  const img = g.createImageData(TS, TS), D = img.data;
  const put = (x, y, c, a = 255) => {
    const i = (y * TS + x) * 4;
    D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = a;
  };
  // fine grain and slow unevenness shared by everything
  const aged = (c, x, y, k = 1) => {
    const fine = (noise(x / 2.2, y / 2.2, 11) - 0.5) * 0.14 + (hash(x >> 1, y >> 1, 12) - 0.5) * 0.05;
    const slow = (fbm(x / 105, y / 105, 13) - 0.5) * 0.25;
    return scale(c, 1 + (fine + slow) * k);
  };
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) put(x, y, WOOD);

  // ----- the sail -----
  const lips = [["apex", "u1"], ["u1", "m1"], ["apex", "k"], ["k", "m2"]]
    .map(([a, b]) => [px(TEAR[a][0]), pz(TEAR[a][1]), px(TEAR[b][0]), pz(TEAR[b][1])]);
  const tip = [[px(0), pz(ZN)], [px(HALF), pz(ZC)], [px(0), pz(ZF)], [px(-HALF), pz(ZC)]];
  for (let y = 0; y < 932; y++) for (let x = 0; x < 764; x++) {
    const mx = (x - 8) / PPM - HALF, mz = (y - 8) / PPM + ZN;
    const right = mx > 0, low = mz > ZC;
    const isRed = right === low; // top left and bottom right are red
    let c = isRed ? RED : CREAM;
    // weave
    c = scale(c, 1 + (noise(x / 1.4, y / 9, 21) - 0.5) * 0.04 + (noise(x / 9, y / 1.4, 22) - 0.5) * 0.04);

    // distance in pixels to the outline, and the corner patches
    let edge = 1e9, along = 0;
    for (let i = 0; i < 4; i++) {
      const a = tip[i], b = tip[(i + 1) % 4], r = segDist(x, y, a[0], a[1], b[0], b[1]);
      if (r.d < edge) { edge = r.d; along = r.along; }
    }
    let corner = 1e9;
    for (const t of tip) corner = Math.min(corner, Math.abs(x - t[0]) + Math.abs(y - t[1]));

    // soft creases running out from the lashings
    const ang = Math.atan2(mz - ZC, mx);
    const rad = Math.hypot(mx, mz - ZC);
    const crease = (noise(ang * 7, rad * 5, 31) - 0.5) * smooth(0.02, 0.12, rad);
    c = scale(c, 1 + crease * 0.13);
    // shade along the spars, where the cloth is sewn round them
    const seam = Math.min(Math.abs(x - px(0)), Math.abs(y - pz(ZC)));
    c = scale(c, 1 - 0.13 * (1 - smooth(5, 22, seam)));

    // sun bleach and grey stain along the left side
    const lx = -mx;
    if (lx > -0.01) {
      const toEdge = edge / PPM;
      const n = fbm(x / 70, y / 70, 41), n2 = fbm(x / 26, y / 26, 45);
      const reach = smooth(0.135, 0.015, toEdge + (n - 0.5) * 0.11) * smooth(0.0, 0.07, lx);
      c = mix(c, isRed ? [148, 120, 112] : [170, 168, 157], reach * 0.82);
      const stain = smooth(0.42, 0.70, fbm(x / 45, y / 95, 43) * 0.7 + n2 * 0.3)
        * smooth(0.13, 0.01, toEdge + (n2 - 0.5) * 0.06) * smooth(0.0, 0.05, lx);
      c = mix(c, [98, 95, 88], stain * 0.78);
    }

    // hem: a folded band with a soft shadow and stitches
    const hem = edge;
    if (hem < 24) {
      c = scale(c, 0.91);
      if (hem < 5) c = scale(c, 1.07);
    }
    c = scale(c, 1 - 0.16 * Math.exp(-((hem - 25) ** 2) / 7) + 0.07 * Math.exp(-((hem - 20) ** 2) / 6));
    if (Math.abs(hem - 15) < 1.3 && (along % 13) < 7) c = scale(c, 0.82);
    // reinforcing patches at the four corners
    if (corner < 70) c = scale(c, 0.88);
    c = scale(c, 1 - 0.14 * Math.exp(-((corner - 71) ** 2) / 8));

    // mud soaked up from the foot, one soft edge
    const wob = (fbm(x / 80, y / 80, 51) - 0.5) * 0.11 + (fbm(x / 17, y / 17, 52) - 0.5) * 0.028;
    const h = mz + wob - Math.abs(mx) * 0.10;  // wicks a little higher up the middle
    const wet = smooth(0.070, 0.135, h);
    if (wet > 0) {
      const deep = smooth(0.11, 0.34, h);
      c = mix(c, [c[0] * 0.16 + MUD[0] * 0.84, c[1] * 0.16 + MUD[1] * 0.84, c[2] * 0.16 + MUD[2] * 0.84],
              wet * (0.70 + deep * 0.24));
      c = scale(c, 1 - deep * 0.08 + (fbm(x / 22, y / 22, 53) - 0.5) * 0.18 * wet);
    }
    c = scale(c, 1 - 0.10 * Math.exp(-((h - 0.120) ** 2) / 0.0002)); // faint tide

    c = aged(c, x, y);

    // fray along the torn lips
    let alpha = 255;
    for (let i = 0; i < 4; i++) {
      const L = lips[i], r = segDist(x, y, L[0], L[1], L[2], L[3]);
      if (r.d > 20) continue;
      const ragged = 1.5 + 4.5 * noise(r.along / 26, i * 7, 61);
      if (r.d < ragged) {
        if (noise(r.along / 3.2, i * 3, 62) < 0.55) alpha = 0;
        c = mix(c, [176, 164, 146], 0.09);
      } else if (r.d < ragged + 4) c = mix(c, [186, 172, 154], 0.06);
    }
    put(x, y, c, alpha);
  }

  // ----- wood -----
  for (let y = RECT.wood[1] - 4; y < RECT.wood[3] + 4; y++) for (let x = RECT.wood[0] - 6; x < RECT.wood[2] + 6; x++) {
    let c = scale(WOOD, 1 + (noise(x / 2.2, y / 46, 71) - 0.5) * 0.24 + (noise(x / 7, y / 130, 72) - 0.5) * 0.16);
    c = mix(c, [122, 116, 104], smooth(0.45, 0.75, fbm(x / 30, y / 90, 73)) * 0.45);
    const v = (y - RECT.wood[1]) / (RECT.wood[3] - RECT.wood[1]);
    c = mix(c, MUD, smooth(0.76, 0.9, v + (fbm(x / 9, y / 30, 74) - 0.5) * 0.14) * 0.7);
    put(x, y, aged(c, x, y, 0.8));
  }
  // ----- tail ribbon: mud at the foot end, a ragged tip -----
  for (let y = RECT.tail[1] - 4; y < RECT.tail[3] + 4; y++) for (let x = RECT.tail[0] - 6; x < RECT.tail[2] + 6; x++) {
    const v = (y - RECT.tail[1]) / (RECT.tail[3] - RECT.tail[1]);
    const u = (x - RECT.tail[0]) / (RECT.tail[2] - RECT.tail[0]);
    let c = scale([156, 146, 126], 1 + (noise(x / 9, y / 1.5, 81) - 0.5) * 0.07);
    c = scale(c, 1 - 0.14 * smooth(0.28, 0.5, Math.abs(u - 0.5)));
    c = mix(c, MUD, smooth(0.48, 0.14, v + (fbm(x / 16, y / 40, 82) - 0.5) * 0.3) * 0.85);
    c = mix(c, [112, 108, 98], smooth(0.48, 0.72, fbm(x / 22, y / 55, 84)) * 0.55);
    c = aged(c, x, y);
    const notch = 0.985 - 0.035 * (1 - Math.abs(u - 0.5) * 2) - 0.012 * noise(x / 3, 1, 83);
    put(x, y, c, v > notch ? 0 : 255);
  }
  // ----- torn flap: straight along the weave, its end pulled into long threads -----
  {
    const [x0, y0, x1, y1] = RECT.flap;
    for (let y = y0 - 8; y < y1 + 4; y++) for (let x = x0 - 6; x < x1 + 6; x++) {
      const u = (x - x0) / (x1 - x0), v = (y - y0) / (y1 - y0);
      let c = scale(RED, 1 + (noise(x / 1.4, y / 9, 21) - 0.5) * 0.05 + (noise(x / 14, y / 40, 91) - 0.5) * 0.18);
      c = aged(c, x, y);
      const side = Math.min(u, 1 - u) * (x1 - x0);
      let a = side < 1 + 4 * noise(y / 30, u > 0.5 ? 2 : 1, 92) ? 0 : 255;
      const cloth = 0.66 + 0.10 * noise(x / 22, 3, 93);
      if (v > cloth) {
        const k = Math.floor((x - x0 + 3 * Math.sin(y / 17)) / 9);
        const off = ((x - x0 + 3 * Math.sin(y / 17)) % 9 + 9) % 9;
        a = off < 3.6 && v < cloth + 0.08 + 0.3 * hash(k, 1, 94) ? 255 : 0;
        c = mix(c, [170, 150, 134], 0.15);
      }
      put(x, y, c, a);
    }
  }
  // ----- long limp threads left along the torn edges -----
  {
    const [x0, y0, x1, y1] = RECT.fringe, W = x1 - x0, H = y1 - y0;
    for (let y = y0 - 4; y < y1 + 4; y++) for (let x = x0; x < x1; x++) put(x, y, mix(RED, [170, 150, 134], 0.2), y < y0 + 2 ? 255 : 0);
    for (let t = 0; t < 9; t++) {
      let tx = x0 + [6, 17, 52, 79, 90, 128, 171, 186, 218][t] + hash(t, 1, 96) * 5;
      const len = H * (0.22 + 0.78 * hash(t, 2, 96) ** 1.2), lean = (hash(t, 3, 96) - 0.5) * 1.5;
      for (let d = 0; d < len; d++) {
        tx += lean * (d / len) + 0.35 * Math.sin(d / 9 + t);
        const c = aged(scale(mix(RED, [172, 152, 136], 0.16), 0.92 + 0.16 * hash(t, 4, 96)), x0 + t * 7, y0 + d);
        for (let w = 0; w < (d < len * 0.4 ? 6 : 4); w++) {
          const qx = Math.round(tx) + w;
          if (qx >= x0 && qx < x1) put(qx, y0 + d, c);
        }
      }
    }
  }
  // ----- bows: one soft loop of cloth, knot end at the left -----
  for (const [name, base] of [["bowR", [132, 76, 70]], ["bowC", [150, 141, 121]]]) {
    const [x0, y0, x1, y1] = RECT[name];
    for (let y = y0 - 6; y < y1 + 6; y++) for (let x = x0 - 6; x < x1 + 6; x++) {
      const u = (x - x0) / (x1 - x0), v = (y - y0) / (y1 - y0), dy = v - 0.5;
      let c = scale(base, 1 + (noise(dy / (u + 0.25) * 9, name === "bowR" ? 1 : 9, 101) - 0.5) * 0.26 * smooth(0.6, 0.15, u));
      // the hollow of the loop, and the light on its rolled rim
      const slot = Math.hypot((u - 0.60) / 0.24, dy / 0.17);
      c = scale(c, 1 - 0.17 * smooth(1.4, 0.45, slot) + 0.06 * Math.exp(-((slot - 1.5) ** 2) / 0.12));
      c = scale(c, 1 - 0.18 * smooth(0.2, 0.0, u));
      c = mix(c, [112, 104, 90], smooth(0.45, 0.75, fbm(x / 25, y / 25, 103)) * 0.45);
      // narrow at the knot, round at the far end
      const half = u < 0.62 ? lerp(0.17, 0.49, Math.sin(clamp(u / 0.62) * Math.PI / 2))
                            : 0.49 * Math.sqrt(Math.max(0, 1 - ((u - 0.62) / 0.38) ** 2));
      put(x, y, aged(c, x, y), Math.abs(dy) > half && u > 0.02 ? 0 : 255);
    }
  }
  // ----- twine lashing -----
  {
    const [x0, y0, x1, y1] = RECT.twine;
    for (let y = y0 - 6; y < y1 + 6; y++) for (let x = x0 - 6; x < x1 + 6; x++) {
      let c = [138, 126, 104];
      const turn = ((x + y * 0.55) % 17) / 17;
      c = scale(c, 0.74 + 0.36 * Math.sin(turn * Math.PI));
      put(x, y, aged(c, x, y));
    }
  }
  // ----- split wood at the break: a little paler -----
  {
    const [x0, y0, x1, y1] = RECT.split;
    for (let y = y0 - 6; y < y1 + 6; y++) for (let x = x0 - 6; x < x1 + 6; x++) {
      put(x, y, aged(scale([180, 157, 122], 1 + (noise(x / 40, y / 4, 111) - 0.5) * 0.3), x, y));
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- geometry helpers ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UV = (x, y) => [x / TS, 1 - y / TS];
const sheetUV = (x, z) => UV(px(x), pz(z));
const rectUV = (name, u, v) => {
  const [x0, y0, x1, y1] = RECT[name];
  return UV(lerp(x0, x1, u), lerp(y0, y1, v));
};

class Part {
  constructor() { this.p = []; this.uv = []; this.i = []; this.n = []; }
  add(pos, uv, normal) {
    this.p.push(pos.x, pos.y, pos.z); this.uv.push(...uv);
    this.n.push(normal || null);
    return this.n.length - 1;
  }
  tri(a, b, c) { this.i.push(a, b, c); }
  // wind a triangle so that its front looks up
  triUp(a, b, c) {
    const P = k => V(this.p[k * 3], this.p[k * 3 + 1], this.p[k * 3 + 2]);
    const n = P(b).sub(P(a)).cross(P(c).sub(P(a)));
    if (n.y >= 0) this.tri(a, b, c); else this.tri(a, c, b);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.i);
    g.computeVertexNormals();
    const nor = g.attributes.normal;
    this.n.forEach((n, k) => { if (n) nor.setXYZ(k, n.x, n.y, n.z); });
    return g;
  }
}

// ---------- the frame's lines ----------
const spineY = z => lerp(MID, LOW, (z - ZC) / (ZF - ZC));
// right half of the cross spar: an even bow down to the tip
const RIGHT = [0, 0.25, 0.5, 0.75, 1].map(s => ({
  s, p: V(HALF * s, LOW + (MID - LOW) * (1 - s * s), ZC),
}));
// left half: snapped near the end, the outer piece hanging
const LEFT = [
  { s: 0,    p: V(0, MID, ZC) },
  { s: 0.33, p: V(-0.103, 0.079, ZC) },
  { s: 0.64, p: V(-0.198, 0.067, ZC) },
  { s: 0.72, p: V(-0.215, 0.040, ZC + 0.010) },
  { s: 1,    p: V(-0.287, LOW, ZC + 0.048) },
];

function sag(s, c, depth) {
  const across = s < 0.5 ? Math.sin(Math.PI * s) : 0.45 + 0.55 * Math.sin(Math.PI * s);
  return depth * Math.sin(Math.PI * c) * across;
}

// a quarter as a ruled sheet from the spar to the nose or foot
function quarter(spar, endZ, depth) {
  const part = new Part(), side = spar === LEFT ? -1 : 1;
  const E = V(0, spineY(endZ), endZ);
  const rows = [0, 0.32, 0.66];
  const grid = spar.map(({ s, p }) => rows.map(c => {
    const q = p.clone().lerp(E, c);
    q.y = Math.max(LOW, q.y - sag(s, c, depth));
    const [rx, rz] = [side * HALF * s * (1 - c), lerp(ZC, endZ, c)];
    if (s === 1) { q.x -= side * 0.011 * Math.sin(Math.PI * c); }  // the hem pulls in
    return part.add(q, sheetUV(rx, rz));
  }));
  const end = part.add(E, sheetUV(0, endZ));
  for (let k = 0; k < spar.length - 1; k++) {
    for (let r = 0; r < rows.length - 1; r++) {
      part.triUp(grid[k][r], grid[k + 1][r], grid[k + 1][r + 1]);
      part.triUp(grid[k][r], grid[k + 1][r + 1], grid[k][r + 1]);
    }
    part.triUp(grid[k][rows.length - 1], grid[k + 1][rows.length - 1], end);
  }
  return part.geometry();
}

// the torn lower right quarter
function torn(depth) {
  const sparY = s => LOW + (MID - LOW) * (1 - s * s);
  const at = (s, c, drop = 1) => {
    const y = Math.max(LOW, ((1 - c) * sparY(s) + c * LOW - sag(s, c, depth)) * drop);
    const x = HALF * s * (1 - c), z = lerp(ZC, ZF, c);
    return { pos: V(x, y, z), uv: sheetUV(x, z) };
  };
  const atXZ = ([x, z], drop) => {
    const c = (z - ZC) / (ZF - ZC);
    return at(x / (HALF * (1 - c)), c, drop);
  };
  const part = new Part();
  const put = v => part.add(v.pos, v.uv);
  const C = put(at(0, 0)), P1 = put(at(0.25, 0)), P2 = put(at(0.5, 0)), P3 = put(at(0.75, 0)), W = put(at(1, 0));
  const m1 = put(atXZ(TEAR.m1, 0.42)), u1 = put(atXZ(TEAR.u1, 0.6)), apex = put(atXZ(TEAR.apex, 0.85));
  const Iu = put(at(0.60, 0.14));
  [[C, P1, Iu], [P1, P2, Iu], [P2, P3, Iu], [P3, W, Iu], [W, m1, Iu], [m1, u1, Iu], [u1, apex, Iu], [apex, C, Iu]]
    .forEach(t => part.triUp(...t));
  const k = put(atXZ(TEAR.k, 0.65)), m2 = put(atXZ(TEAR.m2, 0.55)), F = put(at(0, 1));
  const S1 = put(at(0, 0.32)), S2 = put(at(0, 0.66)), Il = put(at(0.46, 0.68));
  [[C, apex, S1], [apex, k, S1], [S1, k, S2], [k, Il, S2], [k, m2, Il], [m2, F, Il], [F, S2, Il]]
    .forEach(t => part.triUp(...t));

  const P = i => V(part.p[i * 3], part.p[i * 3 + 1], part.p[i * 3 + 2]);
  const out = [part.geometry()];
  // rows run from the torn edge down to the free end
  const strip = (name, rows, u0 = 0, u1 = 1) => {
    const q = new Part();
    const ids = rows.map(([a, b, v]) => [q.add(a, rectUV(name, u0, v)), q.add(b, rectUV(name, u1, v))]);
    for (let i = 0; i < ids.length - 1; i++) {
      q.triUp(ids[i][0], ids[i][1], ids[i + 1][1]);
      q.triUp(ids[i][0], ids[i + 1][1], ids[i + 1][0]);
    }
    out.push(q.geometry());
  };
  const fringe = (a, b, dx, dz, u0, u1) => {
    const A = P(a), B = P(b);
    A.y += 0.0005; B.y += 0.0005;
    strip("fringe", [[A, B, 0], [V(A.x + dx, LOW, A.z + dz), V(B.x + dx, LOW, B.z + dz), 1]], u0, u1);
  };
  fringe(apex, u1, 0.006, 0.046, 0, 0.55);
  fringe(u1, m1, -0.004, 0.050, 1, 0.45);
  fringe(apex, k, 0.040, 0.006, 0.9, 0.2);
  fringe(k, m2, 0.004, -0.044, 0.35, 0.8);
  // two limp flaps: one hangs from the upper edge, one from the inner edge
  const hangA = P(u1).lerp(P(apex), 0.05), hangB = P(u1).lerp(P(m1), 0.62);
  const from = (p, dx, dz, y) => V(p.x + dx, y ?? p.y + 0.0022, p.z + dz);
  strip("flap", [
    [from(hangA, 0, -0.012), from(hangB, 0, -0.012), 0],
    [from(hangA, 0.010, 0.046, 0.010), from(hangB, -0.004, 0.044, 0.008), 0.4],
    [from(hangA, 0.038, 0.118, LOW + 0.002), from(hangB, 0.006, 0.106, LOW + 0.002), 1],
  ]);
  const sideA = P(apex).lerp(P(k), 0.92), sideB = P(apex).lerp(P(k), 0.52);
  strip("flap", [
    [from(sideA, -0.012, 0), from(sideB, -0.012, 0), 0],
    [from(sideA, 0.022, 0.008, 0.008), from(sideB, 0.024, 0.016, 0.010), 0.45],
    [from(sideA, 0.048, 0.030, LOW + 0.001), from(sideB, 0.052, 0.046, LOW + 0.001), 1],
  ]);
  return out;
}

// a thin round stick; ends can be broken into a pale point
function stick(points, radii, v0, v1, broken = {}) {
  const part = new Part(), N = 5;
  const lens = [0];
  for (let k = 1; k < points.length; k++) lens.push(lens[k - 1] + points[k].distanceTo(points[k - 1]));
  const total = lens[lens.length - 1];
  const rings = points.map((p, k) => {
    const t = V(0, 0, 0).subVectors(points[Math.min(k + 1, points.length - 1)], points[Math.max(k - 1, 0)]).normalize();
    const side = V(0, 1, 0).cross(t).normalize();
    const up = t.clone().cross(side).normalize();
    const dirs = Array.from({ length: N }, (_, j) => {
      const a = Math.PI + j / N * Math.PI * 2;
      return up.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a));
    });
    const v = lerp(v0, v1, lens[k] / total);
    const ring = [];
    for (let j = 0; j <= N; j++) {
      const d = dirs[j % N];
      ring.push(part.add(p.clone().addScaledVector(d, radii[k]), rectUV("wood", j / N, v), d));
    }
    return { ring, t, p, dirs };
  });
  for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < N; j++) {
    const a = rings[k].ring, b = rings[k + 1].ring;
    part.tri(a[j], b[j], b[j + 1]); part.tri(a[j], b[j + 1], a[j + 1]);
  }
  const end = (r, rad, far, length) => {
    const out = r.t.clone().multiplyScalar(far ? 1 : -1);
    if (length) {   // splintered: a long off-centre point
      const tipPos = r.p.clone().addScaledVector(out, length).addScaledVector(r.dirs[2], rad * 0.7);
      for (let j = 0; j < N; j++) {
        const a = r.p.clone().addScaledVector(r.dirs[j], rad);
        const b = r.p.clone().addScaledVector(r.dirs[(j + 1) % N], rad);
        const n = b.clone().sub(a).cross(tipPos.clone().sub(a)).normalize();
        if (n.dot(r.dirs[j].clone().add(r.dirs[(j + 1) % N])) < 0) n.negate();
        const A = part.add(a, rectUV("split", j / N, 0.1), n), B = part.add(b, rectUV("split", (j + 1) / N, 0.1), n);
        const T = part.add(tipPos, rectUV("split", 0.5, 0.9), n);
        if (b.clone().sub(a).cross(tipPos.clone().sub(a)).dot(n) > 0) part.tri(A, B, T); else part.tri(B, A, T);
      }
    } else {
      const ids = r.dirs.map((d, j) => part.add(r.p.clone().addScaledVector(d, rad), rectUV("wood", 0.2 + (j % 2) * 0.6, 0.02 + (j > 1) * 0.02), out));
      for (let j = 1; j < N - 1; j++) {
        if (far) part.tri(ids[0], ids[j + 1], ids[j]); else part.tri(ids[0], ids[j], ids[j + 1]);
      }
    }
  };
  end(rings[0], radii[0], false, broken.start);
  end(rings[rings.length - 1], radii[radii.length - 1], true, broken.end);
  return part.geometry();
}

function frame() {
  const out = [];
  // spine, straight from nose to foot
  const foot = V(0, spineY(ZF) - LOW + R, ZF + 0.006), nose = V(0, spineY(ZN) - LOW + R, ZN - 0.006);
  out.push(stick([nose, foot], [R, R], 0, 1));
  // cross spar, lashed on top of the spine
  const lift = s => R * (1 + 0.9 * (1 - smooth(0, 0.5, s)));
  const right = RIGHT.map(({ s, p }) => p.clone().add(V(s === 1 ? 0.006 : 0, lift(s) - (s === 1 ? LOW : 0), 0)));
  const leftIn = LEFT.slice(0, 3).map(({ s, p }) => p.clone().add(V(0, lift(s), 0)));
  out.push(stick([...leftIn.slice().reverse(), ...right.slice(1)], Array(7).fill(R), 0.02, 0.5, { start: 0.034 }));
  // the broken outer piece, hanging just under the stump
  const a = LEFT[3].p.clone().add(V(-0.004, R + 0.001, 0.001));
  const b = LEFT[4].p.clone().add(V(-0.006, R - LOW, 0.003));
  out.push(stick([a, b], [R, R], 0.5, 0.62, { start: 0.022 }));

  // twine wound round the crossing
  const k = new Part(), c = V(0, MID + R * 1.5, ZC);
  const ring = [V(0.021, -0.002, 0), V(0, -0.002, 0.025), V(-0.021, -0.002, 0), V(0, -0.002, -0.025)];
  const top = c.clone().add(V(0, 0.015, 0)), bot = c.clone().add(V(0, -0.012, 0));
  for (let j = 0; j < 4; j++) {
    const p = c.clone().add(ring[j]), q = c.clone().add(ring[(j + 1) % 4]);
    for (const [apexPt, flip] of [[top, false], [bot, true]]) {
      const A = k.add(p, rectUV("twine", 0, 0.5)), B = k.add(q, rectUV("twine", 1, 0.5));
      const T = k.add(apexPt, rectUV("twine", 0.5, flip ? 1 : 0));
      if (flip) k.tri(A, B, T); else k.tri(A, T, B);
    }
  }
  out.push(k.geometry());
  return out;
}

function tail() {
  const out = [];
  const F = V(0, LOW + 0.002, ZF + 0.004);
  const pts = [
    [0, 0], [-0.022, 0.052], [-0.070, 0.096], [-0.130, 0.100], [-0.180, 0.070],
    [-0.228, 0.040], [-0.290, 0.040], [-0.330, 0.072], [-0.342, 0.126],
  ].map(([x, z]) => V(F.x + x * 0.84, F.y, F.z + z * 1.08));
  const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const N = 22, part = new Part(), ids = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = curve.getPointAt(t), d = curve.getTangentAt(t);
    const side = V(-d.z, 0, d.x);
    const w = i === 0 ? 0.005 : 0.0145 * (1 - 0.12 * t);
    ids.push([-1, 1].map(k => part.add(p.clone().addScaledVector(side, w * k), rectUV("tail", (k + 1) / 2, t))));
  }
  for (let i = 0; i < N; i++) {
    part.triUp(ids[i][0], ids[i][1], ids[i + 1][1]);
    part.triUp(ids[i][0], ids[i + 1][1], ids[i + 1][0]);
  }
  out.push(part.geometry());

  // four bows tied along it, each two soft loops and a knot
  const up = V(0, 1, 0);
  [[0.19, "bowR", 0.2], [0.47, "bowC", -0.18], [0.72, "bowR", 0.12], [0.94, "bowR", -0.24]].forEach(([t, mat, turn], n) => {
    const p = curve.getPointAt(t), d = curve.getTangentAt(t);
    const across = V(-d.z, 0, d.x).applyAxisAngle(up, turn);
    for (const k of [-1, 1]) {
      const b = new Part();
      // the loops droop a little towards the loose end
      const dir = across.clone().multiplyScalar(k).addScaledVector(d, 0.22 + 0.16 * ((n + (k > 0)) % 2)).normalize();
      const side = V(-dir.z, 0, dir.x);
      const size = (k > 0) === (n % 2 === 0) ? 1 : 0.9;
      const q = (l, w, y) => b.add(
        p.clone().addScaledVector(dir, l * size).addScaledVector(side, w * size).setY(y + (k > 0 ? 0 : 0.0003)),
        rectUV(mat, l / 0.070, 0.5 + w / 0.054));
      const a = q(0, -0.009, 0.0062), c = q(0, 0.009, 0.0062);
      const e = q(0.031, -0.027, 0.0046), f = q(0.031, 0.027, 0.0054);
      const g2 = q(0.070, -0.022, 0.0022), h = q(0.070, 0.022, 0.0026);
      b.triUp(a, c, f); b.triUp(a, f, e); b.triUp(e, f, h); b.triUp(e, h, g2);
      out.push(b.geometry());
    }
    const knot = new Part();
    const base = [[0.012, 0], [0, 0.011], [-0.012, 0], [0, -0.011]].map(([l, w]) =>
      knot.add(p.clone().addScaledVector(across, l).addScaledVector(d, w).setY(0.0062), rectUV(mat, 0.2, 0.5 + w * 14)));
    const peak = knot.add(p.clone().setY(0.0145), rectUV(mat, 0.3, 0.5));
    for (let j = 0; j < 4; j++) knot.triUp(base[j], base[(j + 1) % 4], peak);
    out.push(knot.geometry());
  });
  return out;
}

export default function make() {
  const map = paintAtlas();
  const mat = new THREE.MeshStandardMaterial({
    map, roughness: 0.92, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5,
  });
  const sail = [
    quarter(LEFT, ZN, 0.014),
    quarter(RIGHT, ZN, 0.018),
    quarter(LEFT, ZF, 0.030),
    ...torn(0.028),
  ];
  const group = new THREE.Group();
  group.name = "kite";
  const meshes = [["sail", sail], ["frame", frame()], ["tail", tail()]].map(([name, list]) => {
    const m = new THREE.Mesh(mergeGeometries(list), mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  });
  // stand it on the ground, centred
  const box = new THREE.Box3();
  meshes.forEach(m => { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); });
  const mid = box.getCenter(new THREE.Vector3());
  meshes.forEach(m => m.geometry.translate(-mid.x, -box.min.y, -mid.z));
  return group;
}
