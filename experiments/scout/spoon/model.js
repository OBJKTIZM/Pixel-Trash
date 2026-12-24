import * as THREE from "three";

// A table spoon, silver plate over brass. Lengths are in millimetres here and
// turned into metres at the end. Long axis X: bowl at -X, handle end at +X.
const TEX = 512, PPM = 3.5;          // texels per mm, the same everywhere
const BX = -66, BA = 34, BB = 21;     // bowl centre, half length, half width

// Egg-shaped rim, broader toward the neck. No point at 0 degrees: the gap there
// is the root of the neck.
const ANG = [13, 37, 64, 94, 126, 156, 180, 204, 234, 266, 296, 323, 347];
const egg = (deg) => {
  const t = deg * Math.PI / 180;
  return [BX + BA * Math.cos(t), BB * Math.sin(t) * (1 + 0.11 * Math.cos(t))];
};
const RIM = ANG.map(egg);
const inset = ([x, z], d) => {
  const dx = x - BX, dz = z, r = Math.hypot(dx, dz), k = 1 - d / r;
  return [BX + dx * k, dz * k];
};

// neck and handle: x, half width, top height, thickness
const ST = [
  [-25, 4.3, 16.4, 3.6],
  [-16, 3.6, 20.8, 3.8],
  [ -6, 3.9, 23.3, 3.5],
  [  8, 4.7, 23.0, 3.1],
  [ 29, 6.1, 19.0, 2.8],
  [ 55, 8.7, 11.6, 2.6],
  [ 87, 11.2, 3.9, 2.5],
  [ 96, 8.8, 2.8, 2.5],
  [100, 4.0, 2.5, 2.5],
];

// ---------------------------------------------------------------- paint
function hash(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, s) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j;
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const p = hash(i, j, s), q = hash(i + 1, j, s), r = hash(i, j + 1, s), t = hash(i + 1, j + 1, s);
  return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b;
}
const fbm = (x, y, s) => 0.55 * noise(x, y, s) + 0.3 * noise(x * 2.3, y * 2.3, s + 1) + 0.15 * noise(x * 5.1, y * 5.1, s + 2);
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; };

function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz));
  return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t);
}
function polyDist(px, pz, pts, closed) {
  let d = 1e9;
  for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) d = Math.min(d, segDist(px, pz, pts[i], pts[(i + 1) % pts.length]));
  return d;
}
// outline of neck and handle, root to root round the end
const LINE = [RIM[0], ...ST.map((s) => [s[0], s[1]]), ...ST.map((s) => [s[0], -s[1]]).reverse(), RIM[RIM.length - 1]];
const widthAt = (x) => {
  const p = [[RIM[0][0], RIM[0][1]], ...ST];
  if (x <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) if (x <= p[i][0]) {
    const t = (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0]);
    return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t;
  }
  return 0;
};

const SILVER = [128, 123, 113], YELLOW = [134, 108, 66], BROWN = [92, 70, 46],
  BLACK = [37, 32, 28], BRIGHT = [190, 186, 174], BRASS = [156, 118, 62];

// plain old plate: fine grain and a slow unevenness
function plate(x, z, px, py, seed) {
  const c = SILVER.slice();
  const slow = fbm(x / 17, z / 13, seed) - 0.5;
  c[0] += slow * 30; c[1] += slow * 28; c[2] += slow * 23;
  mix(c, [132, 118, 92], smooth(0.52, 0.8, fbm(x / 11, z / 9, seed + 7)) * 0.35);
  const g = (noise(px / 1.6, py / 1.6, seed + 3) - 0.5) * 13 + (hash(px, py, seed + 4) - 0.5) * 6;
  c[0] += g; c[1] += g; c[2] += g;
  return c;
}
// yellow-brown film creeping in from the edges
function edges(c, d, x, z, reach, seed) {
  const n = smooth(0.28, 0.72, fbm(x / 7, z / 7, seed)), m = fbm(x / 2.2, z / 2.2, seed + 5);
  const far = reach * (0.1 + 1.45 * n + 0.6 * m);
  mix(c, YELLOW, (1 - smooth(0, far, d)) * (0.5 + 0.38 * n));
  mix(c, BROWN, (1 - smooth(0, far * 0.6, d)) * smooth(0.45, 0.8, m) * 0.65);
}
// plate worn through to brass at the tip of the bowl
function brass(c, x, z, px, py) {
  const n = fbm(x / 3.4, z / 3.4, 61) - 0.5;
  const d = Math.hypot((x - (BX - BA)) / 14.5, (z - 2) / 15) + n * 0.75;
  mix(c, BROWN, (1 - smooth(0.9, 1.3, d)) * 0.7);
  const b = BRASS.slice();
  const g = (noise(px / 1.7, py / 1.7, 62) - 0.5) * 16 + (fbm(x / 6, z / 6, 63) - 0.5) * 36;
  b[0] += g; b[1] += g * 0.85; b[2] += g * 0.55;
  mix(c, b, (1 - smooth(0.66, 1.08, d + (fbm(x / 1.4, z / 1.4, 64) - 0.5) * 0.45)) * 0.95);
}

function paintBowl(x, z, px, py, inner) {
  const c = plate(x, z, px, py, inner ? 11 : 23);
  const d = polyDist(x, z, RIM, true);
  edges(c, d, x, z, inner ? 6.5 : 5.5, inner ? 31 : 33);
  if (inner) {
    // black tarnish pooled in the hollow, ragged and soft
    const n = fbm(x / 7.5, z / 7.5, 41) - 0.5, m = fbm(x / 2.4, z / 2.4, 43) - 0.5;
    const r = Math.hypot((x - BX - 6) / 22, (z + 1.5) / 13.5) + n * 1.1 + m * 0.4;
    mix(c, BROWN, (1 - smooth(0.75, 1.5, r)) * 0.8);
    mix(c, BLACK, (1 - smooth(0.55, 1.12, r)) * (0.8 + 0.2 * noise(x / 1.5, z / 1.5, 44)));
    // the lip, rubbed bright
    mix(c, BRIGHT, (1 - smooth(1.0, 2.6, d)) * smooth(0.38, 0.68, fbm(x / 13, z / 13, 46)) * 0.8);
  } else {
    // the belly, rubbed on tables and drawers
    const r = Math.hypot((x - BX - 2) / 20, z / 12) + (fbm(x / 5, z / 5, 47) - 0.5) * 0.9;
    mix(c, BRIGHT, (1 - smooth(0.2, 1.1, r)) * 0.7);
  }
  brass(c, x, z, px, py);
  return c;
}

function paintHandle(x, z, px, py, top) {
  const c = plate(x, z, px, py, top ? 17 : 29);
  const d = polyDist(x, z, LINE, false);
  edges(c, d, x, z, top ? 3.4 : 4, top ? 35 : 37);
  // rubbed bright on the crest of the neck and along the middle of the grip
  const n = fbm(x / 8, z / 3, 49) - 0.5;
  const mid = 1 - smooth(0.15, 0.95, Math.abs(z) / Math.max(1, widthAt(x)) + n * 0.8);
  const along = Math.max(1 - smooth(6, 30, Math.abs(x + (top ? 2 : -4))), (1 - smooth(10, 24, Math.abs(x - (top ? 58 : 90)))) * 0.75);
  mix(c, BRIGHT, mid * along * 0.85);
  if (top) {
    // one plain line border, pressed in, black with tarnish round it
    const W = widthAt(x);
    if (x > 20) {
      const off = 2.5;
      const l = d - off, fade = smooth(20, 34, x);
      const n2 = fbm(x / 6, z / 6, 51);
      const spread = smooth(0.38, 0.72, fbm(x / 13, z / 8, 53) + smooth(62, 96, x) * 0.2);
      // tarnish gathered round the line
      const reach = 0.8 + 3.2 * spread * (0.4 + n2);
      mix(c, BROWN, (1 - smooth(0.4, reach * 1.35, Math.abs(l))) * fade * spread * 0.75);
      mix(c, BLACK, (1 - smooth(0.2, reach * 0.8, Math.abs(l))) * fade * spread * 0.7);
      // the groove: dark bed, light lower lip
      mix(c, BRIGHT, (1 - smooth(0.2, 0.6, Math.abs(l - 0.85))) * fade * 0.3);
      mix(c, BLACK, (1 - smooth(0.3, 0.65, Math.abs(l))) * fade * (0.68 + 0.3 * fbm(x / 5, z / 5, 55)));
    }
  }
  return c;
}

// atlas: where each island starts, and the model point at that corner
const ISL = {
  bowlIn:  { u: 0,   v: 0,   x: -102, z: -23, w: 256, h: 176 },
  bowlOut: { u: 256, v: 0,   x: -102, z: -23, w: 256, h: 176 },
  top:     { u: 0,   v: 180, x: -43, z: -16, w: 512, h: 120 },
  bottom:  { u: 0,   v: 304, x: -43, z: -16, w: 512, h: 120 },
  side:    { u: 0,   v: 428, x: -43, z: 0,   w: 512, h: 24 },
};
function texture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  g.fillStyle = `rgb(${SILVER})`; g.fillRect(0, 0, TEX, TEX);
  const img = g.getImageData(0, 0, TEX, TEX), D = img.data;
  for (const [name, s] of Object.entries(ISL)) {
    for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) {
      const px = s.u + i, py = s.v + j;
      const x = s.x + (i + 0.5) / PPM, z = s.z + (j + 0.5) / PPM;
      let c;
      if (name === "bowlIn") c = paintBowl(x, z, px, py, true);
      else if (name === "bowlOut") c = paintBowl(x, z, px, py, false);
      else if (name === "top") c = paintHandle(x, z, px, py, true);
      else if (name === "bottom") c = paintHandle(x, z, px, py, false);
      else {
        c = plate(x, z, px, py, 71);
        const n = fbm(x / 7, z / 2, 73);
        mix(c, YELLOW, 0.36);
        mix(c, BROWN, smooth(0.5, 0.78, n) * 0.55);
        mix(c, BRIGHT, smooth(0.55, 0.3, n) * 0.35);
      }
      const k = (py * TEX + px) * 4;
      D[k] = c[0]; D[k + 1] = c[1]; D[k + 2] = c[2]; D[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------------------------------------------------------------- shape
export default function make() {
  const tris = [];   // {v:[3 points], isl, group}
  const P = (x, y, z) => ({ p: [x, y, z] });
  const tri = (group, isl, a, b, c, hint) => {
    const e = new THREE.Vector3(...b.p).sub(new THREE.Vector3(...a.p));
    const f = new THREE.Vector3(...c.p).sub(new THREE.Vector3(...a.p));
    if (e.cross(f).dot(new THREE.Vector3(...hint)) < 0) [b, c] = [c, b];
    tris.push({ v: [a, b, c], isl, group });
  };
  const quad = (group, isl, a, b, c, d, hint) => { tri(group, isl, a, b, c, hint); tri(group, isl, a, c, d, hint); };
  const UP = [0, 1, 0], DOWN = [0, -1, 0];

  // bowl rings
  const rimY = (x) => 10.6 + 1.0 * smooth(BX - 10, BX + BA, x);
  const rimO = RIM.map(([x, z]) => P(x, rimY(x), z));
  const rimI = RIM.map((q) => { const [x, z] = inset(q, 1.9); return P(x, rimY(x), z); });
  const ring = (k, sx, y) => RIM.map(([x, z]) => P(sx + (x - BX) * k, y + 0.8 * smooth(0, BA, x - BX), z * k));
  const midI = ring(0.66, BX + 1.5, 4.3), midO = ring(0.68, BX + 1.5, 1.7);
  const cI = P(BX + 4, 2.5, 0), cO = P(BX + 3, 0, 0);
  const N = RIM.length;
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    if (i < N - 1) quad("rim", "bowlIn", rimO[i], rimO[j], rimI[j], rimI[i], UP);
    quad("in", "bowlIn", rimI[i], rimI[j], midI[j], midI[i], UP);
    tri("in", "bowlIn", midI[i], midI[j], cI, UP);
    if (i < N - 1) quad("out", "bowlOut", rimO[i], rimO[j], midO[j], midO[i], DOWN);
    tri("out", "bowlOut", midO[i], midO[j], cO, DOWN);
  }

  // neck and handle
  const sec = ST.map(([x, w, y, t]) => ({
    tl: P(x, y, w), tr: P(x, y, -w), bl: P(x, y - t, w), br: P(x, y - t, -w),
  }));
  const a = rimO[0], b = rimO[N - 1], ai = rimI[0], bi = rimI[N - 1], s = sec[0];
  tri("in", "top", a, ai, s.tl, UP);
  quad("in", "top", ai, bi, s.tr, s.tl, UP);
  tri("in", "top", bi, b, s.tr, UP);
  // underneath, the neck runs on below the rim as a heel on the back of the bowl
  const hl = midO[0], hr = midO[N - 1];
  quad("out", "bottom", hl, hr, s.br, s.bl, DOWN);
  tri("side", "side", a, s.tl, s.bl, [0, 0, 1]);
  tri("side", "side", a, s.bl, hl, [0, 0, 1]);
  tri("side", "side", b, s.tr, s.br, [0, 0, -1]);
  tri("side", "side", b, s.br, hr, [0, 0, -1]);
  for (let i = 0; i < sec.length - 1; i++) {
    const p = sec[i], q = sec[i + 1];
    quad("in", "top", p.tl, p.tr, q.tr, q.tl, UP);
    quad("out", "bottom", p.bl, p.br, q.br, q.bl, DOWN);
    const dw = ST[i + 1][1] - ST[i][1], dx = ST[i + 1][0] - ST[i][0];
    quad("side", "side", p.tl, q.tl, q.bl, p.bl, [-dw, 0, dx]);
    quad("side", "side", p.tr, q.tr, q.br, p.br, [-dw, 0, -dx]);
  }
  const e = sec[sec.length - 1];
  quad("end", "side", e.tl, e.tr, e.br, e.bl, [1, 0, 0]);

  // texture coordinates, from the shape before it was bent
  const uv = (isl, v, v0) => {
    const s = ISL[isl];
    const [x, y, z] = v.p;
    let px = s.u + (x - s.x) * PPM, py = s.v + (z - s.z) * PPM;
    if (isl === "side") {
      const top = x < -20 ? 18 : 25;
      py = s.v + 3 + clamp((top - y) / 25) * 18;
    }
    return [px / TEX, 1 - py / TEX];
  };
  for (const t of tris) t.uv = t.v.map((v) => uv(t.isl, v));

  // the neck, bent a little sideways
  const PIVOT = -17, BEND = -8.5 * Math.PI / 180;
  const all = new Set(tris.flatMap((t) => t.v));
  for (const v of all) {
    const [x, y, z] = v.p;
    const k = smooth(-27, -3, x);
    if (k <= 0) continue;
    const an = BEND * k, dx = x - PIVOT;
    v.p = [PIVOT + dx * Math.cos(an) - z * Math.sin(an), y, dx * Math.sin(an) + z * Math.cos(an)];
  }

  // smooth normals inside each surface, hard edges between surfaces
  const sums = new Map();
  const key = (g, v) => {
    let m = sums.get(v); if (!m) sums.set(v, (m = {}));
    return m[g] || (m[g] = new THREE.Vector3());
  };
  for (const t of tris) {
    const [p, q, r] = t.v.map((v) => new THREE.Vector3(...v.p));
    const n = q.sub(p).cross(r.sub(p));
    for (const v of t.v) key(t.group, v).add(n);
  }
  const pos = [], nor = [], uvs = [];
  for (const t of tris) t.v.forEach((v, i) => {
    pos.push(...v.p);
    const n = key(t.group, v).clone().normalize();
    nor.push(n.x, n.y, n.z);
    uvs.push(...t.uv[i]);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  geo.scale(0.001, 0.001, 0.001);

  const mat = new THREE.MeshStandardMaterial({ map: texture(), metalness: 0.62, roughness: 0.4 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "spoon";
  const group = new THREE.Group();
  group.name = "spoon";
  group.add(mesh);
  return group;
}
