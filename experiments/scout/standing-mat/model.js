// Standing mat: a rubber anti-fatigue mat from behind a counter.
// 760 x 480 x 16 mm slab with a ramped edge, one corner curled up 45 mm,
// one corner torn off through the drain holes, and a split in from the front.
import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

const W = 0.76, D = 0.48, T = 0.016;
const HX = W / 2, HZ = D / 2;

// Drain holes: 11 x 7.
const PITCH = 0.062, HOLE = 0.0195;
const HOLES = [];
for (let j = 0; j < 7; j++)
  for (let i = 0; i < 11; i++)
    HOLES.push({ x: -0.31 + i * PITCH, z: -0.186 + j * PITCH, i, j });

// Outline, counter-clockwise seen from above: [outer x, z, inner x, z, kind].
// "kind" says what the face running to the next point is.
const OUTLINE = [
  // front-left corner, torn off through the holes
  [-0.380, 0.012, -0.356, 0.011, "tear"],
  [-0.341, 0.036, -0.337, 0.033, "tear"],
  [-0.320, 0.072, -0.316, 0.068, "tear"],
  [-0.283, 0.089, -0.279, 0.085, "tear"],
  [-0.262, 0.133, -0.258, 0.129, "tear"],
  [-0.222, 0.148, -0.218, 0.144, "tear"],
  [-0.202, 0.193, -0.198, 0.189, "tear"],
  [-0.165, 0.208, -0.162, 0.204, "tear"],
  [-0.147, 0.240, -0.146, 0.216, "ramp"],
  // front-right corner (curled)
  [0.348, 0.240, 0.337, 0.216, "ramp"],
  [0.371, 0.231, 0.350, 0.210, "ramp"],
  [0.380, 0.208, 0.356, 0.197, "ramp"],
  // split, in from the right side
  [0.380, -0.022, 0.356, -0.025, "split"],
  [0.270, -0.034, 0.270, -0.034, "split"],
  [0.380, -0.041, 0.356, -0.038, "ramp"],
  // back-right corner
  [0.380, -0.208, 0.356, -0.197, "ramp"],
  [0.371, -0.231, 0.350, -0.210, "ramp"],
  [0.348, -0.240, 0.337, -0.216, "ramp"],
  // back-left corner
  [-0.348, -0.240, -0.337, -0.216, "ramp"],
  [-0.371, -0.231, -0.350, -0.210, "ramp"],
  [-0.380, -0.208, -0.356, -0.197, "ramp"],
];

// The curl: lift grows from a diagonal hinge out to the front-right corner.
const CURL = 0.17, S = Math.SQRT1_2;
const curlD = (x, z) => (x - HX) * S + (z - HZ) * S + CURL;
const CUTS = [0, 0.36 * CURL, 0.66 * CURL];
const TIP = curlD(0.371, 0.231);
const lift = (x, z) => {
  const d = curlD(x, z);
  return d <= 0 ? 0 : 0.045 * Math.pow(d / TIP, 2);
};

// ---------------------------------------------------------------- texture
const TW = 1024, TH = 1024;
const PPM = TW / W;                 // top: px per metre
const TOPH = Math.round(D * PPM);   // 647
const BOT = { x: 0, y: 664, s: 0.5 };
const WALL = { x: 528, y: 668, w: 488, h: 40 };
const DARK = { x: 528, y: 730, w: 488, h: 40 };

const fract = v => v - Math.floor(v);
const hash = (x, y) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.13 + 7, y * 2.13 + 3) * 0.3 + noise(x * 4.7 + 1, y * 4.7 + 9) * 0.15;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

// Where someone stood: two soft, turned ovals.
const FEET = [
  { x: -0.082, z: 0.028, a: 0.060, b: 0.125, r: -0.25 },
  { x: 0.090, z: 0.042, a: 0.060, b: 0.120, r: 0.32 },
];
function worn(x, z) {
  let w = 0;
  const wob = (fbm(x * 28, z * 28) - 0.5) * 0.45;
  for (const f of FEET) {
    const c = Math.cos(f.r), s = Math.sin(f.r);
    const u = (x - f.x) * c + (z - f.z) * s, v = -(x - f.x) * s + (z - f.z) * c;
    w = Math.max(w, 1 - smooth(0.6, 1.25, Math.hypot(u / f.a, v / f.b) + wob));
  }
  return w;
}

// How full of dirt each hole is: packed in the middle, open near the edges.
for (const h of HOLES) {
  const r = Math.hypot(h.x / 0.235, (h.z - 0.025) / 0.16) + (hash(h.i, h.j + 40) - 0.5) * 0.38;
  h.fill = 1 - smooth(0.72, 1.42, r);
  h.grease = smooth(0.2, 0.65, hash(h.i + 11, h.j + 5)) * h.fill;
}

// Nearest hole to a point, if inside it.
function holeAt(x, z) {
  const i = Math.round((x + 0.31) / PITCH), j = Math.round((z + 0.186) / PITCH);
  if (i < 0 || i > 10 || j < 0 || j > 6) return null;
  const h = HOLES[j * 11 + i];
  const dx = x - h.x, dz = z - h.z, r = Math.hypot(dx, dz);
  return { h, dx, dz, r };
}
// Is the hole still open here (you can see through)?
function isOpen(q, x, z) {
  if (!q || q.r >= HOLE) return false;
  const h = q.h;
  if (h.fill > 0.86) return false;
  if (h.fill < 0.12) return true;
  const ox = (hash(h.i + 3, h.j) - 0.5) * 0.012, oz = (hash(h.i, h.j + 3) - 0.5) * 0.012;
  const rad = HOLE * (1.3 - h.fill * 1.25) * (0.72 + fbm(x * 130, z * 130) * 0.6);
  return Math.hypot(q.dx - ox, q.dz - oz) < rad;
}

const RUBBER = [66, 65, 63];
const DIRT = [112, 103, 89];
const GREASE = [47, 40, 30];

function segDist(x, z, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az;
  const t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz));
  return [Math.hypot(x - ax - vx * t, z - az - vz * t), t];
}

// Colour and alpha of the top (and the ramp) at a point on the mat.
function topTexel(x, z, px, py) {
  const w = worn(x, z);
  // plain rubber: slow unevenness, fine pebble grain that wears away
  let c = mix(RUBBER, [80, 78, 74], smooth(0.35, 0.75, fbm(x * 9 + 3, z * 9)) * 0.55);
  c = mix(c, [58, 58, 57], smooth(0.45, 0.8, fbm(x * 15, z * 15 + 8)) * 0.6);
  const peb = (noise(px / 2.6, py / 2.6) - 0.5) * 17 + (hash(px, py) - 0.5) * 8;
  // worn smooth: darker, evener, with a soft polish in the middle
  c = mix(c, [45, 44, 42], w);
  const sheen = smooth(0.55, 1, w) * (0.45 + 0.55 * smooth(0.35, 0.7, fbm(x * 9 + 5, z * 30)));
  c = mix(c, [82, 79, 74], sheen * 0.48);
  let g = peb * (1 - w * 0.9);
  c = [c[0] + g, c[1] + g, c[2] + g];

  // edge: a soft highlight where the flat turns down, darker toward the floor
  const ex = HX - Math.abs(x), ez = HZ - Math.abs(z), e = Math.min(ex, ez);
  const lipD = Math.abs(e - 0.025);
  c = mix(c, [99, 96, 90], (1 - smooth(0.0006, 0.005, lipD)) * (0.2 + 0.4 * fbm(x * 30, z * 30)));
  if (e < 0.022) c = mix(c, [44, 43, 42], (1 - smooth(0.002, 0.022, e)) * 0.6);

  // dust and grease trodden round the filled holes
  const q = holeAt(x, z);
  if (q && q.h.fill > 0.05 && q.r > HOLE) {
    const halo = 1 - smooth(HOLE, PITCH / 2, q.r + fbm(x * 75, z * 75) * 0.007 - 0.001);
    const col = q.h.grease > 0.4 ? [42, 38, 31] : [112, 104, 90];
    c = mix(c, col, halo * q.h.fill * 0.72 * (1 - w * 0.9));
  }
  if (q && q.h.fill > 0.45 && q.r > HOLE - 0.002) {
    const over = HOLE + (fbm(x * 120 + 4, z * 120) - 0.55) * 0.02 * q.h.fill;
    const col = fbm(x * 45, z * 45 + 4) < 0.46 || q.h.grease < 0.5 ? [92, 85, 72] : [45, 40, 31];
    c = mix(c, col, (1 - smooth(over - 0.002, over + 0.002, q.r)) * 0.85 * (1 - w * 0.7));
  }
  // grey dirt tracked into the middle, soft
  const mid = 1 - smooth(0.3, 1.15, Math.hypot(x / 0.24, (z - 0.02) / 0.16));
  c = mix(c, [101, 95, 84], smooth(0.5, 0.82, fbm(x * 24 + 2, z * 24 + 6)) * mid * (1 - w) * 0.55);

  // the split runs on past the notch as a hairline, thinning to nothing
  {
    const along = clamp((0.272 - x) / 0.025);
    const wob = (noise(x * 160, 3) - 0.5) * 0.005 * along;
    const [d, t] = segDist(x, z + wob, 0.272, -0.0343, 0.247, -0.058);
    const wd = 0.0013 * (1 - t) + 0.0002;
    c = mix(c, [20, 19, 18], (1 - smooth(wd * 0.5, wd + 0.001, d)) * (1 - t * 0.5));
  }

  let a = 255;
  if (q && q.r < HOLE + 0.0035) {
    const h = q.h;
    if (q.r >= HOLE) {
      // rounded-over lip of the hole: lit on the near side, shaded on the far
      const s = q.dz / q.r;
      c = mix(c, s > 0 ? [112, 109, 102] : [26, 25, 24], Math.abs(s) * (1 - smooth(HOLE, HOLE + 0.0035, q.r)) * 0.7 * (1 - q.h.fill * 0.6));
    } else {
      const open = isOpen(q, x, z);
      // the far wall of the hole, seen as a dark crescent
      const wall = Math.hypot(q.dx - 0.005, q.dz - 0.016) > HOLE;
      if (h.fill > 0.12) {
        const n = fbm(x * 260, z * 260), m = fbm(x * 70 + 9, z * 70);
        let f = mix([119, 111, 97], [88, 80, 68], smooth(0.3, 0.7, m));
        f = mix(f, [150, 142, 126], smooth(0.55, 0.8, n) * 0.55);
        f = mix(f, GREASE, clamp(h.grease * smooth(0.3, 0.6, fbm(x * 40, z * 40 + 4)) * 1.2));
        f = mix(f, [44, 41, 36], (1 - h.fill) * 0.5);
        const gr = (hash(px + 7, py) - 0.5) * 16;
        f = [f[0] + gr, f[1] + gr, f[2] + gr];
        // sunk below the top: shadow under the far rim
        const sh = smooth(-0.002, 0.003, Math.hypot(q.dx - 0.002, q.dz - 0.0075) - HOLE);
        c = mix(f, [20, 19, 17], sh * 0.85);
        if (open) { if (wall) c = [27, 26, 24]; else a = 0; }
      } else if (wall) {
        c = mix([17, 17, 16], [40, 39, 37], smooth(0.0, 0.012, Math.hypot(q.dx - 0.005, q.dz - 0.016) - HOLE));
      } else {
        a = 0;
        c = [30, 29, 28];
      }
    }
  }
  return [c[0], c[1], c[2], a];
}

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = TW; canvas.height = TH;
  const g = canvas.getContext("2d");
  const img = g.createImageData(TW, TH);
  const put = (px, py, r, gg, b, a = 255) => {
    const k = (py * TW + px) * 4;
    img.data[k] = r; img.data[k + 1] = gg; img.data[k + 2] = b; img.data[k + 3] = a;
  };
  for (let k = 0; k < TW * TH; k++) put(k % TW, (k / TW) | 0, 50, 49, 47);

  for (let py = 0; py < TOPH; py++)
    for (let px = 0; px < TW; px++) {
      const x = (px + 0.5) / PPM - HX, z = (py + 0.5) / PPM - HZ;
      put(px, py, ...topTexel(x, z, px, py));
    }

  // underside: plain, the same holes
  const bw = TW * BOT.s, bh = Math.round(TOPH * BOT.s);
  for (let py = 0; py < bh; py++)
    for (let px = 0; px < bw; px++) {
      const x = (px + 0.5) / (PPM * BOT.s) - HX, z = (py + 0.5) / (PPM * BOT.s) - HZ;
      const n = (fbm(x * 12, z * 12) - 0.5) * 16 + (hash(px, py) - 0.5) * 9;
      let c = [56 + n, 54 + n, 51 + n], a = 255;
      const q = holeAt(x, z);
      if (q && q.r < HOLE) {
        if (isOpen(q, x, z)) a = 0;
        else c = [88 + n, 81 + n, 70 + n];
      }
      put(BOT.x + px, BOT.y + py, c[0], c[1], c[2], a);
    }

  // torn face: rough dull rubber, gaps where the tear runs through a hole
  const tear = tearSegments();
  const total = tear.reduce((s, t) => s + t.len, 0);
  for (let py = -4; py < WALL.h + 4; py++)
    for (let px = -4; px < WALL.w + 4; px++) {
      let s = clamp((px + 0.5) / WALL.w) * total, x = 0, z = 0;
      for (const t of tear) {
        const u = clamp(s / t.len);
        x = t.a[0] + (t.b[0] - t.a[0]) * u; z = t.a[1] + (t.b[1] - t.a[1]) * u;
        if (s <= t.len) break;
        s -= t.len;
      }
      const up = 1 - clamp((py + 0.5) / WALL.h);
      const n = (fbm(px / 9, py / 7) - 0.5) * 30 + (hash(px, py) - 0.5) * 12;
      let c = [52 + n, 50 + n, 47 + n];
      c = mix(c, [96, 92, 85], smooth(0.72, 1, up + (noise(px / 6, 2) - 0.5) * 0.3) * 0.6);
      c = mix(c, [26, 25, 23], (1 - smooth(0.0, 0.35, up)) * 0.6);
      const q = holeAt(x, z);
      let a = 255;
      if (q && q.r < HOLE * 0.98) {
        if (isOpen(q, x, z)) a = 0;
        else c = mix([92, 84, 72], [44, 40, 34], 1 - up);
      }
      put(WALL.x + px, WALL.y + py, c[0], c[1], c[2], a);
    }

  // inside the split
  for (let py = -4; py < DARK.h + 4; py++)
    for (let px = -4; px < DARK.w + 4; px++) {
      const up = 1 - clamp((py + 0.5) / DARK.h);
      const n = (fbm(px / 8, py / 6) - 0.5) * 14;
      const c = mix([20 + n, 19 + n, 18 + n], [54 + n, 52 + n, 49 + n], up);
      put(DARK.x + px, DARK.y + py, c[0], c[1], c[2]);
    }

  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function tearSegments() {
  const out = [];
  OUTLINE.forEach((p, i) => {
    if (p[4] !== "tear") return;
    const q = OUTLINE[(i + 1) % OUTLINE.length];
    const a = [p[0], p[1]], b = [q[0], q[1]];
    out.push({ i, a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]) });
  });
  return out;
}

// ---------------------------------------------------------------- mesh
// Point where a->b crosses the curl line d = c, or null.
function cross(a, b, c) {
  const da = curlD(a[0], a[1]) - c, db = curlD(b[0], b[1]) - c;
  if (da * db >= 0) return null;
  const t = da / (da - db);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

// Outline with the curl lines added to the outer and inner rings together.
function ringWithCuts() {
  const out = [];
  OUTLINE.forEach((p, i) => {
    const q = OUTLINE[(i + 1) % OUTLINE.length];
    const o0 = [p[0], p[1]], o1 = [q[0], q[1]], i0 = [p[2], p[3]], i1 = [q[2], q[3]];
    out.push({ o: o0, i: i0, kind: p[4] });
    const hits = [];
    for (const c of CUTS) {
      const o = cross(o0, o1, c), n = cross(i0, i1, c);
      if (o && n) hits.push({ o, i: n, kind: p[4], t: Math.hypot(o[0] - o0[0], o[1] - o0[1]) });
    }
    hits.sort((a, b) => a.t - b.t).forEach(h => out.push(h));
  });
  return out;
}

function clip(poly, c, keepBelow) {
  const out = [];
  const side = p => (curlD(p[0], p[1]) - c) * (keepBelow ? 1 : -1);
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length];
    const sa = side(a), sb = side(b);
    if (sa <= 1e-9) out.push(a);
    if ((sa < -1e-9 && sb > 1e-9) || (sa > 1e-9 && sb < -1e-9)) {
      const t = sa / (sa - sb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  });
  return out;
}

function build() {
  const pos = [], uv = [];
  const vert = (p, y, t) => { pos.push(p[0], y + lift(p[0], p[1]), p[1]); uv.push(t[0] / TW, 1 - t[1] / TH); };
  const topUV = p => [(p[0] + HX) * PPM, (p[1] + HZ) * PPM];
  const botUV = p => [BOT.x + (p[0] + HX) * PPM * BOT.s, BOT.y + (p[1] + HZ) * PPM * BOT.s];
  const ring = ringWithCuts();

  // top and underside, sliced along the curl lines
  for (const top of [true, false]) {
    const poly = ring.map(r => (top ? r.i : r.o));
    const pieces = [clip(poly, CUTS[0], true)];
    for (let k = 0; k < CUTS.length; k++) {
      let s = clip(poly, CUTS[k], false);
      if (k + 1 < CUTS.length) s = clip(s, CUTS[k + 1], true);
      pieces.push(s);
    }
    for (const piece of pieces) {
      const tris = THREE.ShapeUtils.triangulateShape(piece.map(p => new THREE.Vector2(p[0], p[1])), []);
      for (const tri of tris) {
        let [a, b, c] = tri.map(n => piece[n]);
        const ny = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]);
        if ((ny < 0) === top) [b, c] = [c, b];
        for (const p of [a, b, c]) vert(p, top ? T : 0, (top ? topUV : botUV)(p));
      }
    }
  }

  // ramped edge, torn face and the sides of the split
  const tear = tearSegments();
  const total = tear.reduce((s, t) => s + t.len, 0);
  let run = 0;
  ring.forEach((a, k) => {
    const b = ring[(k + 1) % ring.length];
    let ua, ub, va, vb;
    if (a.kind === "ramp") {
      ua = topUV(a.o); ub = topUV(b.o); va = topUV(a.i); vb = topUV(b.i);
    } else if (a.kind === "tear") {
      const len = Math.hypot(b.o[0] - a.o[0], b.o[1] - a.o[1]);
      const x0 = WALL.x + (run / total) * WALL.w, x1 = WALL.x + ((run + len) / total) * WALL.w;
      run += len;
      ua = [x0, WALL.y + WALL.h]; ub = [x1, WALL.y + WALL.h]; va = [x0, WALL.y]; vb = [x1, WALL.y];
    } else {
      ua = [DARK.x, DARK.y + DARK.h]; ub = [DARK.x + DARK.w, DARK.y + DARK.h];
      va = [DARK.x, DARK.y]; vb = [DARK.x + DARK.w, DARK.y];
    }
    vert(a.o, 0, ua); vert(b.o, 0, ub); vert(b.i, T, vb);
    vert(a.o, 0, ua); vert(b.i, T, vb); vert(a.i, T, va);
  });

  let geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo = toCreasedNormals(geo, THREE.MathUtils.degToRad(28));
  return geo;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: paint(), alphaTest: 0.5, roughness: 0.82, metalness: 0 });
  const mesh = new THREE.Mesh(build(), mat);
  mesh.name = "standing_mat";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "standing_mat";
  group.add(mesh);
  return group;
}
