// A third of a broken dinner plate. Built in plate coordinates: r is the distance from the plate's
// centre (mm), a the angle off the shard's middle (degrees). It is shaped with the rim at -Z, then turned
// so the rim faces the front and rests on the ground with the point raised behind.
import * as THREE from "three";

const RAD = Math.PI / 180;
const polar = (r, a, y) => ({ r, a, y, x: r * Math.sin(a * RAD), d: r * Math.cos(a * RAD) });

// ---- outline and profile -------------------------------------------------
const TIP = { x: 5, d: 28 };
const tipT = { ...TIP, y: 9, r: 28, a: 10 }, tipB = { ...tipT, y: 4 };

// Top (glazed face): flat centre, the well's curve, the broad rim.
const flat = [polar(84, -27, 9), polar(84, 2, 9), polar(84, 32, 9)];
const well = [polar(101, -35, 17), polar(101, -13, 17), polar(101, 8, 17), polar(101, 27, 17)];
const rimY = 22;
const rim = [polar(130, -36, rimY), polar(130, -18.5, rimY), polar(130, -1.5, rimY),
  polar(121.5, 7.5, 20.6), // the chip's deepest point
  polar(130, 15.5, rimY), polar(130, 33, rimY)];
// Underside, with the foot ring as part of it.
const footIn = [polar(76, -26, 4), polar(76, 2, 4), polar(76, 31, 4)];
const footA = [polar(78.5, -26.5, 0), polar(78.5, 2, 0), polar(78.5, 31.3, 0)];
const footB = [polar(86, -28, 0), polar(86, 2, 0), polar(86, 32, 0)];
const wellB = [polar(102, -35, 11.4), polar(102, -3, 11.4), polar(102, 27, 11.4)];
const rimB = [0, 1, 2, 4, 5].map((i) => polar(130, rim[i].a, 17));

// ---- texture layout (512 px) ----------------------------------------------
const S = 512;
const TOP = { s: 3.05, x0: -78, d1: 132, px: 6, py: 4 };          // planar, 3 px per mm
const BOT = { s: 1.3, x0: -78, d1: 132, px: 6, py: 344 };
const ROW_R = { px: 232, py: 346, w: 272, h: 46 };                 // right broken edge
const ROW_L = { px: 232, py: 398, w: 272, h: 46 };                 // left broken edge
const ROW_RIM = { px: 232, py: 452, w: 272, h: 24 };               // glazed rim edge
const ROW_CHIP = { px: 232, py: 482, w: 120, h: 26 };              // raw clay in the chip

const planar = (m) => (p) => [m.px + (p.x - m.x0) * m.s, m.py + (m.d1 - p.d) * m.s];
const topUV = planar(TOP), botUV = planar(BOT);
const DEPTH = 13; // mm of edge height shown in a broken row
const profileTop = (r) => (r < 84 ? 9 : r < 101 ? 9 + ((r - 84) / 17) * 8 : 17 + ((r - 101) / 29) * 5);
const edgeUV = (row) => (p) => [row.px + 4 + ((p.r - 28) / 102) * (row.w - 8),
  row.py + 4 + (Math.max(0, profileTop(p.r) - p.y) / DEPTH) * (row.h - 8)];
const rimUV = (p) => [ROW_RIM.px + 4 + ((p.a + 36) / 69) * (ROW_RIM.w - 8), ROW_RIM.py + (p.y > 19 ? 3 : ROW_RIM.h - 3)];
const chipUV = (p) => [ROW_CHIP.px + 4 + ((p.a + 1.5) / 17) * (ROW_CHIP.w - 8), ROW_CHIP.py + (p.y > 19 ? 4 : ROW_CHIP.h - 4)];

// ---- mesh ------------------------------------------------------------------
// Joins two lines of points; order says which line steps next ("a" or "b").
function strip(out, A, B, order, uv, flip) {
  let i = 0, j = 0;
  for (const c of order) {
    const tri = c === "a" ? [A[i], A[i + 1], B[j]] : [A[i], B[j + 1], B[j]];
    if (c === "a") i++; else j++;
    if (flip) tri.reverse();
    out.push({ p: tri, uv: tri.map(uv) });
  }
}

function build() {
  const top = [], bot = [], edges = [], glaze = [], chip = [];
  // glazed face
  strip(top, [tipT], flat, "bb", topUV);
  strip(top, flat, well, "babab", topUV);
  strip(top, well, rim, "babbabab", topUV);
  // underside (wound the other way)
  strip(bot, [tipB], footIn, "bb", botUV, true);
  strip(bot, footIn, footA, "abab", botUV, true);
  strip(bot, footA, footB, "abab", botUV, true);
  strip(bot, footB, wellB, "abab", botUV, true);
  strip(bot, wellB, rimB, "babbab", botUV, true);
  // broken edges: walls run anticlockwise seen from above, "a" steps the underside
  const last = (l) => l[l.length - 1];
  const rightB = [tipB, last(footIn), last(footA), last(footB), last(wellB), last(rimB)];
  const rightT = [tipT, last(flat), last(well), last(rim)];
  strip(edges, rightB, rightT, "abaaabab", edgeUV(ROW_R));
  const leftB = [rimB[0], wellB[0], footB[0], footA[0], footIn[0], tipB];
  const leftT = [rim[0], well[0], flat[0], tipT];
  strip(edges, leftB, leftT, "abaaabab", edgeUV(ROW_L));
  // rim edge, right to left; the chip bites only into the upper side
  const [b0, b1, b2, b4, b5] = rimB;
  strip(glaze, [b5, b4], [rim[5], rim[4]], "ab", rimUV);
  strip(chip, [b4, b2], [rim[4], rim[3], rim[2]], "bab", chipUV);
  strip(glaze, [b2, b1, b0], [rim[2], rim[1], rim[0]], "abab", rimUV);

  const pos = [], nor = [], uvs = [];
  const cx = (rim[0].x + rim[5].x) / 2, cz = (130 + TIP.d) / 2;
  const vec = (p) => new THREE.Vector3((p.x - cx) / 1000, p.y / 1000, (cz - p.d) / 1000);
  // smooth within a group, hard where faces meet at more than the crease angle
  for (const [group, crease] of [[top, 50], [bot, 30], [edges, 1], [glaze, 32], [chip, 60]]) {
    const faces = group.map((f) => {
      const v = f.p.map(vec);
      const n = new THREE.Vector3().crossVectors(v[1].clone().sub(v[0]), v[2].clone().sub(v[0]));
      return { ...f, v, n, u: n.clone().normalize() };
    });
    const min = Math.cos(crease * RAD);
    for (const f of faces) f.v.forEach((v, k) => {
      const n = new THREE.Vector3();
      for (const g of faces) if (g.u.dot(f.u) >= min && g.v.some((w) => w.distanceTo(v) < 1e-6)) n.add(g.n);
      n.normalize();
      pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z);
      uvs.push(f.uv[k][0] / S, 1 - f.uv[k][1] / S);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  // A third of a plate can't balance on its bit of foot ring: tip it outward about the ring
  // until the underside of the rim touches the ground too, then set it on y = 0.
  g.rotateX(-Math.atan2(rimB[2].y - footB[1].y, rimB[2].d - footB[1].d));
  g.rotateY(Math.PI); // the face leans towards the front
  g.computeBoundingBox();
  const { min, max } = g.boundingBox;
  g.translate(-(min.x + max.x) / 2, -min.y, -(min.z + max.z) / 2);
  return g;
}

// ---- paint -----------------------------------------------------------------
const hash = (x, y, s = 0) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s + 7, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (x, y, s = 0) => {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.3, y * 2.3, s + 1) * 0.3 + noise(x * 5.1, y * 5.1, s + 2) * 0.15;
const clamp = (v) => Math.max(0, Math.min(1, v));
const ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, to, t) => { for (let k = 0; k < 3; k++) c[k] += (to[k] - c[k]) * clamp(t); };

const GLAZE = [185, 181, 170], CLAY = [172, 137, 98], DIRT = [112, 86, 54], STAIN = [98, 68, 40],
  BLUE = [92, 110, 128], DARK = [72, 56, 38], LIGHT = [216, 213, 202], CRAZE = [118, 106, 88];

function grain(c, x, y, amount = 1) {
  const k = 1 + amount * ((noise(x / 1.6, y / 1.6, 11) - 0.5) * 0.11 + (noise(x / 38, y / 38, 12) - 0.5) * 0.15);
  for (let i = 0; i < 3; i++) c[i] *= k;
  c[2] *= 1 - amount * (noise(x / 55, y / 55, 13) - 0.5) * 0.06;
}

// glazed faces: barely any grain, only a slow soft unevenness
function calm(c, x, y) {
  const k = 1 + (noise(x / 1.8, y / 1.8, 11) - 0.5) * 0.028 + (fbm(x / 70, y / 70, 12) - 0.5) * 0.11;
  for (let i = 0; i < 3; i++) c[i] *= k;
  c[2] *= 1 - (noise(x / 90, y / 90, 13) - 0.5) * 0.03;
}

// distance from a point to a line of points, in mm on the plan
function lineDist(x, d, line) {
  let best = 1e9;
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], ex = b.x - a.x, ed = b.d - a.d;
    const t = clamp(((x - a.x) * ex + (d - a.d) * ed) / (ex * ex + ed * ed));
    best = Math.min(best, Math.hypot(x - a.x - ex * t, d - a.d - ed * t));
  }
  return best;
}

// crazing: the borders of jittered cells
function crackle(x, d) {
  const size = 4.5;
  x += (noise(x / 3, d / 3, 31) - 0.5) * 2.8 + (noise(x / 13, d / 13, 35) - 0.5) * 5;
  d += (noise(x / 3, d / 3, 32) - 0.5) * 2.8 + (noise(x / 13, d / 13, 36) - 0.5) * 4;
  const i = Math.floor(x / size), j = Math.floor(d / size);
  const near = [];
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const px = (i + a + hash(i + a, j + b, 33)) * size, pd = (j + b + hash(i + a, j + b, 34)) * size;
    near.push([Math.hypot(x - px, d - pd), px, pd]);
  }
  near.sort((p, q) => p[0] - q[0]);
  const [f1, ax, ad] = near[0];
  return Math.min(...near.slice(1).map(([f, bx, bd]) => (f * f - f1 * f1) / (2 * Math.hypot(bx - ax, bd - ad))));
}

function paintTop(x, y) {
  const mx = (x - TOP.px) / TOP.s + TOP.x0, d = TOP.d1 - (y - TOP.py) / TOP.s;
  const r = Math.hypot(mx, d), a = Math.atan2(mx, d) / RAD;
  const c = [...GLAZE];
  calm(c, x, y);
  const rough = fbm(mx / 7, d / 7, 2), fine = noise(mx / 1.5, d / 1.5, 3);
  // the faded blue band, thin, worn through in places
  const off = Math.abs(r - 118 + (noise(mx / 9, d / 9, 4) - 0.5) * 0.5);
  const band = 1 - ramp(1.5, 2.4, off + (fine - 0.5) * 0.7);
  mix(c, BLUE, band * (0.5 + 0.5 * ramp(0.2, 0.65, fbm(mx / 11, d / 11, 5))));
  // the shade where the well turns up, and a soft highlight on the rim's two folds
  mix(c, DARK, 0.1 * (1 - ramp(0, 5, Math.abs(r - 87))));
  mix(c, LIGHT, 0.28 * (1 - ramp(0, 2.6, Math.abs(r - 101))));
  mix(c, LIGHT, 0.4 * (1 - ramp(0.4, 2, 130 - r)));
  // brown dirt caught in the well's curve, heaviest toward the left end
  const inWell = 1 - ramp(3, 13, Math.abs(r - 90 - (rough - 0.5) * 9));
  const where = 0.22 + 0.78 * (1 - ramp(-22, 16, a + (rough - 0.5) * 22));
  mix(c, DIRT, inWell * where * (0.25 + 1.1 * ramp(0.28, 0.72, fbm(mx / 4, d / 4, 6))) * (0.85 + 0.3 * fine));
  // the glaze's fine crackle, holding a little dirt, at the left end of the rim only
  const end = (1 - ramp(-24, -11, a + (rough - 0.5) * 12)) * ramp(86, 100, r + (rough - 0.5) * 14);
  if (end > 0.01) {
    mix(c, DIRT, end * 0.08 * ramp(0.35, 0.75, fbm(mx / 12, d / 12, 8)));
    const line = 1 - ramp(0.06, 0.42, crackle(mx, d));
    mix(c, CRAZE, line * end * (0.08 + 0.55 * ramp(0.25, 0.75, noise(mx / 6, d / 6, 9))));
  }
  // stain soaked in from the broken edges
  const edge = Math.min(lineDist(mx, d, [tipT, flat[2], well[3], rim[5]]), lineDist(mx, d, [rim[0], well[0], flat[0], tipT]));
  const reach = 1.2 + 6.5 * Math.pow(fbm(mx / 10, d / 10, 14), 2);
  mix(c, STAIN, (1 - ramp(0, reach, edge)) * (0.45 + 0.4 * fine));
  // the glaze's own thickness along the break
  mix(c, LIGHT, 0.2 * (1 - ramp(0.2, 0.8, edge)));
  // glaze flaked off round the chip, showing clay, with a shaded lip
  const bite = Math.hypot((mx - rim[3].x) / 1.35, d - rim[3].d - 2.5) + (fbm(mx / 3.2, d / 3.2, 16) - 0.5) * 7;
  mix(c, STAIN, 0.6 * (1 - ramp(6.6, 8.4, bite)));
  if (bite < 7) {
    const clay = [158, 130, 100];
    grain(clay, x, y, 1.6);
    mix(clay, STAIN, 0.5 * ramp(0.45, 0.8, fbm(mx / 3, d / 3, 17)));
    mix(c, clay, 1 - ramp(5.6, 6.8, bite));
  }
  return c;
}

function paintBottom(x, y) {
  const mx = (x - BOT.px) / BOT.s + BOT.x0, d = BOT.d1 - (y - BOT.py) / BOT.s;
  const r = Math.hypot(mx, d);
  const c = [...GLAZE];
  calm(c, x, y);
  // the foot ring stands unglazed and dirty
  const foot = ramp(77, 78.6, r) * (1 - ramp(85.4, 87, r));
  mix(c, CLAY, foot);
  mix(c, DIRT, foot * ramp(0.35, 0.75, fbm(mx / 6, d / 6, 21)) * 0.8);
  mix(c, DIRT, (1 - ramp(0, 8, Math.abs(r - 75))) * ramp(0.35, 0.7, fbm(mx / 8, d / 8, 22)) * 0.6);
  const edge = Math.min(lineDist(mx, d, [tipB, footIn[2], wellB[2], rimB[4]]), lineDist(mx, d, [rimB[0], wellB[0], footIn[0], tipB]));
  mix(c, STAIN, (1 - ramp(0, 2 + 6 * fbm(mx / 9, d / 9, 23), edge)) * 0.65);
  return c;
}

// raw buff clay seen on a break: v runs from the glazed face down
function paintBreak(x, y, row) {
  const u = x - row.px, v = y - row.py - 4, deep = (v / (row.h - 8)) * DEPTH;
  const c = [...CLAY];
  grain(c, x, y, 1.8);
  mix(c, LIGHT, 0.3 * ramp(0.6, 0.85, noise(u / 9, v / 5, 41 + row.py)));
  mix(c, STAIN, ramp(0.3, 0.78, fbm(u / 22, v / 11, 42 + row.py)) * 0.75);
  mix(c, STAIN, (1 - ramp(0, 2.4, deep)) * 0.35 * noise(u / 7, v / 7, 43));
  // thin glaze skin over the top edge
  mix(c, GLAZE, 1 - ramp(0.55, 1.0, deep + (noise(u / 6, 0, 44 + row.py) - 0.5) * 0.7));
  return c;
}

function texture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d");
  const img = g.createImageData(S, S);
  const inRow = (x, y, r) => x >= r.px - 3 && x < r.px + r.w + 3 && y >= r.py - 3 && y < r.py + r.h + 3;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let c;
    if (y < 340) c = paintTop(x, y);
    else if (x < 225) c = paintBottom(x, y);
    else if (inRow(x, y, ROW_R)) c = paintBreak(x, y, ROW_R);
    else if (inRow(x, y, ROW_L)) c = paintBreak(x, y, ROW_L);
    else if (inRow(x, y, ROW_CHIP)) {
      c = [146, 119, 92];
      grain(c, x, y, 1.8);
      mix(c, STAIN, ramp(0.3, 0.75, fbm(x / 14, y / 9, 51)) * 0.7);
      mix(c, LIGHT, 0.6 * (1 - ramp(2, 6, y - ROW_CHIP.py + (noise(x / 8, 0, 52) - 0.5) * 4)));
    } else {
      c = [...GLAZE];
      calm(c, x, y);
      const v = y - ROW_RIM.py;
      mix(c, LIGHT, 0.6 * (1 - ramp(2, 8, v)));
      mix(c, DIRT, ramp(9, 22, v) * (0.15 + 0.5 * ramp(0.35, 0.75, fbm(x / 26, y / 10, 53))));
    }
    const i = (y * S + x) * 4;
    img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export default function make() {
  const mesh = new THREE.Mesh(build(), new THREE.MeshStandardMaterial({ map: texture(), roughness: 0.3, metalness: 0 }));
  mesh.name = "shard";
  const group = new THREE.Group();
  group.name = "ceramic shard";
  group.add(mesh);
  return group;
}
