import * as THREE from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// Oblong plastic laundry basket, 600 x 420 x 270 mm. One thin double-sided shell:
// tapered walls, rolled rim, cutout slots and hand-holds; snapped grip and split at +X.

const S = 1024;                       // texture size
const ZS = 0.012;                     // where the split is, across the +X end
const BOT = { y: 0.012, a: 0.243, b: 0.158, r: 0.062 };
const TOP = { y: 0.244, a: 0.278, b: 0.188, r: 0.084 };
const lerp = (a, b, t) => a + (b - a) * t;

function wallLevel(y) {
  const t = (y - BOT.y) / (TOP.y - BOT.y);
  return { y, a: lerp(BOT.a, TOP.a, t), b: lerp(BOT.b, TOP.b, t), r: lerp(BOT.r, TOP.r, t) };
}
const rimLevel = (y, o) => ({ y, a: TOP.a + o, b: TOP.b + o, r: TOP.r + o });

const LEVELS = [
  { y: 0.010, a: BOT.a - 0.022, b: BOT.b - 0.022, r: BOT.r - 0.020 },   // floor, recessed inside the foot
  { y: 0, a: BOT.a - 0.007, b: BOT.b - 0.007, r: BOT.r - 0.006 },          // the foot it stands on
  wallLevel(0.012), wallLevel(0.080), wallLevel(0.180), wallLevel(0.244),
  rimLevel(0.265, 0.002), rimLevel(0.270, 0.012), rimLevel(0.263, 0.021), rimLevel(0.242, 0.022),
];
// the split, level by level: half-gap, how far the front piece sprang out and sagged,
// how far the back piece was pushed in, and the jag of the break
const GAP = [0, 0, 0, 0.0055, 0.012, 0.017, 0.018, 0.018, 0.018, 0.018];
const OUT = [0, 0, 0, 0.007, 0.019, 0.029, 0.030, 0.030, 0.030, 0.030];
const SAG = [0, 0, 0, 0.001, 0.007, 0.015, 0.018, 0.018, 0.018, 0.017];
const IN = [0, 0, 0, 0.002, 0.004, 0.008, 0.009, 0.009, 0.009, 0.009];
const JAG = [0, 0, 0, -0.014, 0.010, -0.003, 0, 0, 0, 0];

// one ring of 19 columns: split, two front corners, far end, two back corners, split again
function ring(L) {
  const { a, b, r } = L;
  const pts = [[a, ZS]];
  const arc = (cx, cz, from) => {
    for (let i = 0; i <= 3; i++) {
      const t = from + (i / 3) * Math.PI / 2;
      pts.push([cx + Math.cos(t) * r, cz + Math.sin(t) * r]);
    }
  };
  arc(a - r, b - r, 0);
  arc(-(a - r), b - r, Math.PI / 2);
  pts.push([-a, 0]);
  arc(-(a - r), -(b - r), Math.PI);
  arc(a - r, -(b - r), Math.PI * 1.5);
  pts.push([a, ZS]);
  return pts;
}

// ---------- layout ----------
// Arc length along one ring, then columns in texture pixels. The flat faces get the same
// scale at every height (so slots stay straight); the plain corners take up the taper.
// (jag and gap move the split columns' texture with them, so the end faces never shear)
function columns(L, jag = 0, gap = 0) {
  const pts = ring(L);
  pts[0][1] += jag + gap; pts[18][1] += jag - gap;
  const at = [0];
  for (let i = 1; i < 19; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, at };
}
const MIDL = wallLevel(0.125);
const { pts: MID, at: MIDAT } = columns(MIDL);
const PPM_U = (S / 2 - 6) / 0.475;
const CENTRE = [(MIDAT[4] + MIDAT[5]) / 2, (MIDAT[13] + MIDAT[14]) / 2];
const midPx = (i, half) => S / 2 + (MIDAT[i] - CENTRE[half]) * PPM_U;

// per half: ten columns, their u in pixels
function halfU(pts, half) {
  const o = half * 9, dir = half ? -1 : 1, u = new Array(10);
  u[4] = S / 2 - dir * pts[o + 4][0] * PPM_U;
  u[5] = S / 2 - dir * pts[o + 5][0] * PPM_U;
  for (const [j, ref] of [[0, 1], [1, 1], [8, 8], [9, 8]]) {
    const end = Math.sign(pts[o + j][0]);
    u[j] = midPx(o + ref, half) + end * (pts[o + j][1] - MID[o + ref][1]) * PPM_U;
  }
  for (const [j, p, q] of [[2, 1, 4], [3, 1, 4], [6, 5, 8], [7, 5, 8]]) u[j] = lerp(u[p], u[q], (j - p) / (q - p));
  return u;
}
const MIDU = [halfU(MID, 0), halfU(MID, 1)];

const prof = [0];
for (let i = 1; i < LEVELS.length; i++) {
  const p = LEVELS[i - 1], q = LEVELS[i];
  prof.push(prof[i - 1] + Math.hypot(q.a - p.a, q.y - p.y));
}
const ROW = 340, PPM_V = (ROW - 8) / prof[prof.length - 1];
const lvlPx = (k, half) => half * ROW + ROW - 4 - prof[k] * PPM_V;
const FLOOR = { cx: 260, cy: 852, ppm: 1000 };

// ---------- geometry ----------
function buildGeometry() {
  const pos = [], uv = [], idx = [];
  const rings = LEVELS.map((L, k) => {
    const pts = ring(L).map(([x, z]) => [x, L.y, z]);
    const f = pts[0], bk = pts[18];
    f[0] += OUT[k]; f[1] -= SAG[k]; f[2] += GAP[k] + JAG[k];
    bk[0] -= IN[k]; bk[2] += -GAP[k] + JAG[k];
    // the rest of the sprung front corner leans out with the break
    pts[1][0] += OUT[k] * 0.30; pts[1][1] -= SAG[k] * 0.25;
    return pts;
  });
  for (let half = 0; half < 2; half++) {
    const us = LEVELS.map((L, k) => halfU(columns(L, JAG[k], GAP[k]).pts, half));
    const base = pos.length / 3, n = 10;
    for (let k = 0; k < LEVELS.length; k++)
      for (let j = 0; j < n; j++) {
        const i = half * 9 + j;
        pos.push(...rings[k][i]);
        uv.push(us[k][j] / S, 1 - lvlPx(k, half) / S);
      }
    for (let k = 0; k < LEVELS.length - 1; k++)
      for (let j = 0; j < n - 1; j++) {
        const p = base + k * n + j, q = p + 1, s = p + n, t = s + 1;
        // columns run +X -> +Z -> -X, so this winding faces outward
        idx.push(p, t, q, p, s, t);
      }
  }
  const shell = new THREE.BufferGeometry();
  shell.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  shell.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  shell.setIndex(idx);

  // floor: the bottom ring, no centre point, facing down
  const outline = rings[0].slice(0, 18).map(p => new THREE.Vector2(p[0], p[2]));
  const tris = THREE.ShapeUtils.triangulateShape(outline, []);
  const fpos = [], fuv = [];
  for (const tri of tris) {
    let [i, j, l] = tri;
    const A = outline[i], B = outline[j], C = outline[l];
    const cross = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x);
    if (cross < 0) [j, l] = [l, j];       // counter-clockwise in x,z faces -Y
    for (const v of [outline[i], outline[j], outline[l]]) {
      fpos.push(v.x, LEVELS[0].y, v.y);
      fuv.push((FLOOR.cx + v.x * FLOOR.ppm) / S, 1 - (FLOOR.cy + v.y * FLOOR.ppm) / S);
    }
  }
  const floor = new THREE.BufferGeometry();
  floor.setAttribute("position", new THREE.Float32BufferAttribute(fpos, 3));
  floor.setAttribute("uv", new THREE.Float32BufferAttribute(fuv, 2));
  floor.computeVertexNormals();

  const a = toCreasedNormals(shell, THREE.MathUtils.degToRad(72));
  const out = new THREE.BufferGeometry();
  for (const name of ["position", "normal", "uv"]) {
    const size = name === "uv" ? 2 : 3;
    const arr = new Float32Array(a.attributes[name].count * size + floor.attributes[name].count * size);
    arr.set(a.attributes[name].array, 0);
    arr.set(floor.attributes[name].array, a.attributes[name].count * size);
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  return out;
}

// ---------- paint ----------
function hash(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), fx), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), fx), fy);
}
// noise over the basket itself (metres), so stains carry across the unwrap seams
const noise3 = (x, y, z, f) => (vnoise(x * f + 7.3, y * f + z * f * 0.71) + vnoise(z * f + 31.7, y * f - x * f * 0.63 + 11)) / 2;
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = (e0, e1, v) => { const t = clamp((v - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; };
const shade = (c, k) => { c[0] *= k; c[1] *= k; c[2] *= k; };
// signed distance to an upright slot with round ends (negative inside)
function slot(du, dv, hw, hh) {
  const q = Math.max(Math.abs(dv) - (hh - hw), 0);
  return Math.hypot(du, q) - hw;
}
function roundBox(du, dv, hw, hh, r) {
  const qx = Math.abs(du) - hw + r, qy = Math.abs(dv) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

const BASE = [110, 143, 166];

// weathering shared by walls and floor; p = point on the basket
function age(c, x, y, z) {
  const big = noise3(x, y, z, 9), mid = noise3(x, y, z, 24), fine = noise3(x, y, z, 70);
  shade(c, 1 + (big - 0.5) * 0.13 + (mid - 0.5) * 0.07);
  // old plastic, faintly yellowed in broad soft clouds
  mix(c, [147, 143, 118], smooth(0.45, 0.8, noise3(x + 3, y, z - 2, 6)) * 0.22);
  // chalky upper side
  const up = smooth(0.17, 0.268, y);
  mix(c, [168, 180, 184], up * (0.14 + 0.40 * smooth(0.3, 0.7, noise3(x, y + 5, z, 17))));
  // one long side (the front) bleached by the sun
  const zNorm = z / lerp(BOT.b, TOP.b, clamp(y / 0.25));
  const sun = smooth(0.55, 0.99, zNorm + (mid - 0.5) * 0.25) * (1 - smooth(0.17, 0.30, Math.abs(x) + (big - 0.5) * 0.08));
  mix(c, [184, 187, 176], sun * (0.48 + 0.22 * smooth(0.02, 0.22, y) + (big - 0.5) * 0.3));
  // dirt packed into the four bottom corners, built up from blotches and small dabs
  const dx = Math.abs(x) - 0.226, dz = Math.abs(z) - 0.140;
  const speck = noise3(x, y, z, 190), dab = noise3(x - 1, y + 2, z, 46);
  const d = Math.hypot(dx, dz, y * 1.05) + (mid - 0.5) * 0.075 + (dab - 0.5) * 0.075 + (speck - 0.5) * 0.040;
  const dirt = smooth(0.150, 0.055, d);
  mix(c, [102, 87, 64], clamp(dirt * (0.9 + (dab - 0.5) * 0.9 + (speck - 0.5) * 0.6)));
  mix(c, [64, 54, 41], smooth(0.108, 0.035, d) * clamp(0.55 + (dab - 0.5) * 1.6));
}

function paintWall(px, py, half) {
  // back from pixel to a place on the basket; end faces run straight on past their columns
  const u = MIDU[half], o = half * 9;
  let j = 0;
  while (j < 8 && u[j + 1] < px) j++;
  let f = (px - u[j]) / (u[j + 1] - u[j]);
  if ((j > 0 || f > 1) && (j < 8 || f < 0)) f = clamp(f);
  const x = lerp(MID[o + j][0], MID[o + j + 1][0], f), z = lerp(MID[o + j][1], MID[o + j + 1][1], f);
  const v = (half * ROW + ROW - 4 - py) / PPM_V;
  let k = 0;
  while (k < LEVELS.length - 2 && prof[k + 1] < v) k++;
  const y = lerp(LEVELS[k].y, LEVELS[k + 1].y, clamp((v - prof[k]) / (prof[k + 1] - prof[k])));

  const c = BASE.slice();
  age(c, x, y, z);

  // cutouts, measured flat on each face
  const longFace = Math.abs(z) > 0.150 && Math.abs(x) < 0.19;
  const endFace = Math.abs(x) > 0.230 && Math.abs(z) < 0.11;
  let hole = 1, bead = 1;
  if (longFace) {
    const n = Math.max(-4, Math.min(4, Math.round(x / 0.040)));
    hole = slot(x - n * 0.040, y - 0.120, 0.0095, 0.066);
  }
  if (endFace) {
    let du = 9;
    for (const c0 of x > 0 ? [-0.068, 0.072] : [-0.072, -0.036, 0.036, 0.072]) if (Math.abs(z - c0) < Math.abs(du)) du = z - c0;
    hole = slot(du, y - 0.104, 0.0095, 0.050);
    const grip = roundBox(z, y - 0.210, 0.078, 0.024, 0.021);
    hole = Math.min(hole, grip);
    bead = grip;
  }
  // moulded details: each with a soft lit edge and a soft shaded edge
  if (hole < 0.006 && y < 0.24) {
    const lit = smooth(0.006, 0.001, hole);
    const top = y > (bead === hole ? 0.210 : 0.155);   // upper end of a slot or hand-hold
    shade(c, 1 + lit * (top ? -0.20 : 0.06));
  }
  if (bead > 0.006 && bead < 0.016) shade(c, 1 + 0.13 * Math.sin((bead - 0.006) / 0.010 * Math.PI * 2) * (y > 0.21 ? 1 : -1));
  // the broken edge itself, a little shadowed and grubby
  if (x > 0.23 && y > 0.02) {
    const n = LEVELS.findIndex(L => L.y >= y);
    const t = (y - LEVELS[n - 1].y) / (LEVELS[n].y - LEVELS[n - 1].y);
    const zb = ZS + lerp(JAG[n - 1], JAG[n], t), gap = lerp(GAP[n - 1], GAP[n], t);
    const near = 1 - smooth(0.001, 0.008, Math.abs(Math.abs(z - zb) - gap));
    mix(c, [70, 72, 72], near * 0.5 * smooth(0.02, 0.08, y));
  }
  // a plain stiffening band low on the wall
  const band = y - 0.033;
  if (Math.abs(band) < 0.006) shade(c, 1 + 0.14 * Math.sin(band / 0.006 * Math.PI));
  // shadow tucked under the roll, light along its crown, dark at its lip
  if (k < 5) shade(c, 1 - 0.20 * smooth(0.228, 0.244, y));
  if (k >= 5) {
    shade(c, 1 + 0.11 * Math.exp(-(((v - prof[7]) / 0.008) ** 2)));
    shade(c, 1 - 0.16 * smooth(prof[8] + 0.006, prof[9], v));
    shade(c, 1 - 0.12 * Math.exp(-(((v - prof[5] - 0.003) / 0.003) ** 2)));
  }
  const alpha = y < 0.242 ? clamp(0.5 + hole * PPM_U) : 1;
  return [c, alpha];
}

function paintFloor(px, py) {
  const x = (px - FLOOR.cx) / FLOOR.ppm, z = (py - FLOOR.cy) / FLOOR.ppm;
  const c = BASE.slice();
  age(c, x, 0.004, z);
  // moulded rings and two cross ribs
  for (const [w, h, r] of [[0.190, 0.112, 0.045], [0.120, 0.062, 0.028]]) {
    const d = roundBox(x, z, w, h, r);
    if (Math.abs(d) < 0.006) shade(c, 1 + 0.15 * Math.sin(d / 0.006 * Math.PI));
  }
  for (const rx of [-0.045, 0.045]) {
    const d = x - rx;
    if (Math.abs(d) < 0.005 && Math.abs(z) < 0.062) shade(c, 1 + 0.14 * Math.sin(d / 0.005 * Math.PI));
  }
  return [c, 1];
}

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const g = canvas.getContext("2d");
  const img = g.createImageData(S, S);
  for (let py = 0; py < S; py++)
    for (let px = 0; px < S; px++) {
      const [c, al] = py < ROW * 2 ? paintWall(px + 0.5, py + 0.5, py < ROW ? 0 : 1) : paintFloor(px + 0.5, py + 0.5);
      // fine grain
      const grain = 1 + (vnoise(px / 1.7, py / 1.7) - 0.5) * 0.085 + (hash(px, py) - 0.5) * 0.035;
      const o = (py * S + px) * 4;
      img.data[o] = c[0] * grain;
      img.data[o + 1] = c[1] * grain;
      img.data[o + 2] = c[2] * grain;
      // holes keep a little alpha so their colour survives for clean filtering
      img.data[o + 3] = 70 + al * 185;
    }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(), roughness: 0.78, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.6,
  });
  const mesh = new THREE.Mesh(buildGeometry(), mat);
  mesh.name = "basket";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "laundry-basket";
  group.add(mesh);
  return group;
}
