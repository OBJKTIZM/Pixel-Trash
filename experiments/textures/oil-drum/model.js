import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { weather } from "/experiments/textures/kit/wear.js";
import { material } from "/experiments/textures/kit/materials.js";

// The bare oil drum (experiments/spec-weight/bare/oil-drum) with its shape and texture layout untouched, painted by the kit.
export const steps = ["lowest"], ages = [0, 0.5, 1];

// 55-gallon (200 L) steel drum: 0.876 m tall, 0.598 m across the chimes.
const S = 26; // sides around
const TEX = 1024;
const BODY_H = 560; // canvas rows used by the wrapped body band
const PX_M = 556; // texels per metre for the planar patches
const R = 0.292; // body radius

// ---------- profile (radius, height), listed from the bottom up ----------
const bottomPts = [[0, 0.022], [0.262, 0.0]];
const lowChime = [[0.262, 0.0], [0.299, 0.007], [0.299, 0.04], [R, 0.052]];
const H1 = 0.29, H2 = 0.59, HR = 0.306;
const bodyPts = [
  [R, 0.052], [R, 0.15], [R, H1 - 0.035], [HR, H1 - 0.02], [HR, H1 + 0.02], [R, H1 + 0.035],
  [R, 0.38], [R, 0.44], [R, 0.50],
  [R, H2 - 0.035], [HR, H2 - 0.02], [HR, H2 + 0.02], [R, H2 + 0.035],
  [R, 0.70], [R, 0.78], [R, 0.83],
];
const topChime = [[R, 0.83], [0.299, 0.84], [0.299, 0.866], [0.288, 0.874], [0.272, 0.858]];
const lidPts = [[0.272, 0.858], [0.14, 0.852], [0, 0.856]];

// ---------- dents ----------
const polar = (deg, rad, y) => [rad * Math.sin((deg * Math.PI) / 180), y, rad * Math.cos((deg * Math.PI) / 180)];
const DENTS = [
  { c: polar(-32, R, 0.43), rad: 0.17, depth: 0.052, dy: 0 },   // big side dent
  { c: polar(48, R, 0.76), rad: 0.09, depth: 0.016, dy: 0 },    // small ding up high
  { c: polar(34, 0.29, 0.866), rad: 0.11, depth: 0.026, dy: -0.014 }, // crushed top rim
];
function deform(x, y, z) {
  for (const d of DENTS) {
    const dx = x - d.c[0], dy = y - d.c[1], dz = z - d.c[2];
    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (dist >= d.rad) continue;
    const f = 0.5 * (1 + Math.cos((Math.PI * dist) / d.rad));
    const r = Math.hypot(x, z);
    if (r < 1e-4) continue;
    const k = (r - d.depth * f) / r;
    x *= k; z *= k; y += d.dy * f;
  }
  return [x, y, z];
}

// ---------- lathe with its own uvs, normals and dents ----------
function lathe(pts, segs, uvFn, def) {
  const pos = [], uv = [], idx = [];
  const rows = pts.length;
  for (let j = 0; j < rows; j++) {
    for (let k = 0; k <= segs; k++) {
      const phi = Math.PI + (2 * Math.PI * k) / segs; // seam at the back, front is u = 0.5
      const x0 = pts[j][0] * Math.sin(phi), z0 = pts[j][0] * Math.cos(phi), y0 = pts[j][1];
      const p = def ? def(x0, y0, z0) : [x0, y0, z0];
      pos.push(p[0], p[1], p[2]);
      uv.push(...uvFn(x0, y0, z0, k / segs, j));
    }
  }
  const W = segs + 1;
  for (let j = 0; j < rows - 1; j++) {
    for (let k = 0; k < segs; k++) {
      const a = j * W + k, b = a + 1, c = a + W, d = c + 1;
      if (pts[j][0] > 0) idx.push(a, b, c);
      if (pts[j + 1][0] > 0) idx.push(b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let j = 0; j < rows; j++) { // close the seam smoothly
    const i0 = j * W, i1 = j * W + segs;
    const v = new THREE.Vector3(n.getX(i0) + n.getX(i1), n.getY(i0) + n.getY(i1), n.getZ(i0) + n.getZ(i1)).normalize();
    n.setXYZ(i0, v.x, v.y, v.z); n.setXYZ(i1, v.x, v.y, v.z);
  }
  return g;
}

// ---------- texture layout ----------
const cyl = [...lowChime, ...bodyPts.slice(1), ...topChime.slice(1)];
const cum = [0];
for (let i = 1; i < cyl.length; i++) cum.push(cum[i - 1] + Math.hypot(cyl[i][0] - cyl[i - 1][0], cyl[i][1] - cyl[i - 1][1]));
const LEN = cum[cum.length - 1];
// cumulative arc length at a section's first point
const sStart = (sec) => cum[cyl.findIndex((p) => p[0] === sec[0][0] && p[1] === sec[0][1])];
function sOfY(y) { // arc length where the body reaches height y (before the top fold)
  for (let i = 1; i < cyl.length; i++) {
    const y0 = cyl[i - 1][1], y1 = cyl[i][1];
    if (y >= y0 && y <= y1 && y1 > y0) return cum[i - 1] + ((y - y0) / (y1 - y0)) * (cum[i] - cum[i - 1]);
  }
  return 0;
}
const cy = (y) => BODY_H * (1 - sOfY(y) / LEN);
const cx = (deg) => TEX / 2 + (deg / 360) * TEX;
const LID = { x: 0, y: 580 }, BOT = { x: 360, y: 580 };
const STEEL = { x: 860, y: 640 };
const BUNG1 = [-0.116, 0.138], BUNG2 = [0.138, -0.1];

function cylUV(secStartS) {
  let acc = secStartS; // arc length along the wrapped band, row by row
  let last = -1, prev = null;
  return (x, y, z, u, j) => {
    return [u, 0, j];
  };
}

function bodySection(pts) {
  // v from cumulative length; recompute per row
  const s0 = sStart(pts);
  const seg = [0];
  for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const uvFn = (x, y, z, u, j) => [u, 1 - BODY_H / TEX + ((s0 + seg[j]) / LEN) * (BODY_H / TEX)];
  return lathe(pts, S, uvFn, deform);
}
const planar = (o, px, pz) => (x, y, z) => [(o.x + (x + 0.305) * PX_M) / TEX, 1 - (o.y + (z + 0.305) * PX_M) / TEX];

// ---------- painting: the kit's patches and the drum's story, all in mm ----------
const ROUND = 2000 * Math.PI * R, TALL = LEN * 1000;                    // the side unrolled, its join at the back
const up = (y) => TALL - sOfY(y) * 1000, deg = (d) => (0.5 + d / 360) * ROUND;   // a height, and a turn from the front, on the unrolled side
const across = (y, r = 0) => ({ line: [[0, y], [ROUND, y]], r });
const disc = (r, n = 40) => Array.from({ length: n }, (_, i) => [305 + r * Math.sin((i / n) * 2 * Math.PI), 305 + r * Math.cos((i / n) * 2 * Math.PI)]);

// A soft-cornered area round a point on the side: a turn from the front, a height, and half its size.
const patchOf = (d, y, w, h) => Array.from({ length: 16 }, (_, i) => [deg(d) + w * Math.cos(i / 16 * 2 * Math.PI), up(y) + h * Math.sin(i / 16 * 2 * Math.PI)]);

// The stencil, drawn once at the texture's own size and laid over the clean paint.
function stencil() {
  const c = document.createElement("canvas"); c.width = TEX; c.height = BODY_H; const g = c.getContext("2d", { willReadFrequently: true }), ty = cy(0.5), tx = cx(30);
  g.fillStyle = "#e2e0d0"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 100px 'Arial Black', Impact, sans-serif"; g.fillText("OIL", tx, ty);
  g.font = "bold 34px Arial, sans-serif"; g.fillText("55 GAL  200 L", tx, ty + 70); g.fillRect(tx - 100, ty + 44, 200, 5);
  g.font = "bold 24px Arial, sans-serif"; g.fillText("NO. 4172", tx, ty - 76);
  const d = g.getImageData(0, 0, TEX, BODY_H).data;
  return (col, x, y) => { const i = 4 * (Math.min(BODY_H - 1, Math.max(0, Math.floor((y / TALL) * BODY_H))) * TEX + Math.min(TEX - 1, Math.max(0, Math.floor((x / ROUND) * TEX)))), a = (d[i + 3] / 255) * 0.88; return a ? [226, 224, 208].map((v, k) => col[k] + (v - col[k]) * a) : col; };
}
const patches = () => ({
  side: { outline: [[0, 0], [ROUND, 0], [ROUND, TALL], [0, TALL]], material: "painted metal", paint: stencil(),
    coarse: 1.8, wraps: true,
    features: { rim: across(up(0.86), 26), seam: across(up(0.832)), upper: { area: [[0, up(H2 + 0.035)], [ROUND, up(H2 + 0.035)], [ROUND, up(H2 - 0.04)], [0, up(H2 - 0.04)]] }, lower: { area: [[0, up(H1 + 0.035)], [ROUND, up(H1 + 0.035)], [ROUND, up(H1 - 0.04)], [0, up(H1 - 0.04)]] },
       under: across(up(H1 - 0.03)),
      dent: { area: patchOf(-34, 0.43, 95, 85) }, fold: { line: [[deg(-46), up(0.47)], [deg(-34), up(0.42)], [deg(-22), up(0.4)]], r: 10 }, stencil: { area: patchOf(30, 0.495, 240, 130) } } },
  lid: { outline: disc(272), material: "painted metal", coarse: 1.8, features: { big: { at: [305 + BUNG1[0] * 1000, 305 + BUNG1[1] * 1000], r: 50 }, small: { at: [305 + BUNG2[0] * 1000, 305 + BUNG2[1] * 1000], r: 32 } } },
  base: { outline: disc(262), material: "painted metal", coarse: 1.8 },
  bung: { outline: [[0, 0], [400, 0], [400, 140], [0, 140]], material: "bare steel", colour: "#75797a" },
});
// It stood outdoors for years: rust climbed out of the wet ground, sat in the top rim and ran from it. It was rolled on its
// hoops, and something hit it low on the front left.
const story = [
  { cause: "aged", patch: "side", from: "lower", share: 0.22 },                  // the hoops it was rolled on, and the paint round them
  { cause: "aged", patch: "side", from: "upper", share: 0.14 },
  { cause: "aged", patch: "lid", share: 0.4 },                                  // the lid faced the sky
  { cause: "stood", patch: "side", deep: 150 },
  { cause: "crevice", patch: "side", from: "rim", reach: 16 },
  { cause: "ran", patch: "side", from: "seam", length: 210, runs: 44, wide: 3 },
  { cause: "ran", patch: "side", from: "under", length: 120, runs: 24, wide: 3 },
  { cause: "knocked", patch: "side", on: "upper", count: 34, size: 9 },
  { cause: "knocked", patch: "side", on: "lower", count: 34, size: 9 },
  { cause: "dragged", patch: "side", on: "upper", count: 60, long: 34 },
  { cause: "dragged", patch: "side", on: "lower", count: 60, long: 34 },
  { cause: "crevice", patch: "side", from: "under", reach: 26, stretch: [0.5, 0.6] },
  { cause: "crevice", patch: "side", from: "under", reach: 20, stretch: [0.05, 0.16] },
  { cause: "crevice", patch: "side", from: "fold", reach: 40 },
  { cause: "knocked", patch: "side", on: "dent", count: 26, size: 16 },
  { cause: "knocked", patch: "side", on: "stencil", count: 90, size: 7 },
  { cause: "dragged", patch: "side", on: "dent", count: 40, long: 40 },
  { cause: "dragged", patch: "side", on: "all", count: 90, long: 60 },
  { cause: "crevice", patch: "lid", from: "outline", reach: 30 },
  { cause: "crevice", patch: "lid", from: "big", reach: 26 },
  { cause: "stood", patch: "base", from: "all", deep: 60 },
];

const made = new Map();
function paintDrum(age) {
  if (made.has(age)) return made.get(age);
  const kit = weather(patches(), { age, seed: 11, marks: story, lived: "outdoors" }, 1.8), cv = document.createElement("canvas"); cv.width = cv.height = TEX;
  const g = cv.getContext("2d"), image = g.createImageData(TEX, TEX), D = image.data;
  // patch, its corner on the canvas, its size there, and mm to a dot across and down
  for (const [name, x0, y0, w, h, sx, sy] of [["side", 0, 0, TEX, BODY_H + 2, ROUND / TEX, TALL / BODY_H], ["lid", LID.x, LID.y, 340, 340, 1000 / PX_M, 1000 / PX_M], ["base", BOT.x, BOT.y, 340, 340, 1000 / PX_M, 1000 / PX_M], ["bung", STEEL.x - 140, STEEL.y - 60, 280, 120, 1, 1]])
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const [r, gr, b] = kit.at(name, (i + 0.5) * sx, (j + 0.5) * sy), k = 4 * ((y0 + j) * TEX + x0 + i); D[k] = r; D[k + 1] = gr; D[k + 2] = b; D[k + 3] = 255; }
  g.putImageData(image, 0, 0);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.wrapS = THREE.RepeatWrapping;
  const { metal, rough } = material("painted metal"), mat = new THREE.MeshStandardMaterial({ map: tex, roughness: rough, metalness: metal });
  mat.userData = { asked: kit.asked, shrink: kit.shrink }; made.set(age, mat); return mat;
}

// ---------- bungs ----------
function bung(cx0, cz, big, ang) {
  const rf = big ? 0.05 : 0.032, rp = big ? 0.03 : 0.018, hy = 0.858;
  const uvFn = () => [STEEL.x / TEX, 1 - STEEL.y / TEX];
  const flange = lathe([[rf, -0.002], [rf, 0.008], [rf * 0.82, 0.011], [0, 0.011]], big ? 14 : 10, uvFn);
  const plug = lathe([[rp, 0.011], [rp, 0.022], [0, 0.022]], 6, uvFn);
  const m = mergeGeometries([flange, plug]);
  m.rotateY(ang);
  m.translate(cx0, hy - 0.002 + (big ? 0 : 0), cz);
  return m;
}

export default function make(step = "lowest", { age = 1, clean = false } = {}) {
  const mat = paintDrum(clean ? 0 : age);
  const parts = [
    lathe(bottomPts, S, planar(BOT), null),
    bodySection(lowChime),
    bodySection(bodyPts),
    bodySection(topChime),
    lathe(lidPts, S, planar(LID), deform),
    bung(BUNG1[0], BUNG1[1], true, 0.3),
    bung(BUNG2[0], BUNG2[1], false, 0.1),
  ];
  const geo = mergeGeometries(parts);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "oil-drum";
  const group = new THREE.Group();
  group.name = "oil-drum";
  group.add(mesh);
  return group;
}
