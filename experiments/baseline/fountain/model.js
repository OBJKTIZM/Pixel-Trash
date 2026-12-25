// Baseline of the dry two-tier garden fountain: the same paint on as few triangles as still look as detailed.
import * as THREE from "three";

const TAU = Math.PI * 2;
const ATLAS = 1024;
const TILT_Z = 0.085, TILT_X = 0.03;   // the upper bowl has settled a few degrees
const PIVOT = 0.855;                    // where the upper bowl sits on the pedestal

// Atlas areas: x, y, width, height (canvas pixels), with clear space between them.
const R = {
  basin: [6, 6, 1012, 322],
  upper: [6, 342, 1012, 222],
  floor: [6, 580, 344, 344],
  post: [364, 580, 420, 336],
  stem: [798, 580, 220, 110],
  scale: [798, 704, 96, 96],
  broken: [798, 816, 220, 100],
  bottom: [6, 940, 200, 78],
  dish: [904, 700, 104, 104],     // the upper bowl's flat floor, seen from above
};

// Profiles as [radius, height], walked up the outside, over the rim and down the inside.
const BASIN = [
  [0.250, 0.000], [0.236, 0.050], [0.188, 0.074], [0.312, 0.110], [0.390, 0.176], [0.404, 0.256], [0.433, 0.285], [0.413, 0.311],
  [0.382, 0.311], [0.364, 0.289], [0.340, 0.205], [0.282, 0.162], [0.112, 0.150],
];
const BASIN_TOP = 7;     // index of the outer top point
const BASIN_WALL = 10;   // last point painted on the wrapped strip; the floor is projected from above
const UPPER = [
  [0.066, -0.009], [0.172, 0.024], [0.230, 0.068], [0.243, 0.102],
  [0.217, 0.103], [0.170, 0.060], [0.050, 0.043],
];
const UPPER_TOP = 3;
const POST = [[0.122, 0.146], [0.106, 0.214], [0.062, 0.254], [0.093, 0.405], [0.050, 0.752], [0.090, 0.817], [0.064, 0.862]];
const STEM = [[0.060, 0.034], [0.029, 0.066], [0.025, 0.112], [0.051, 0.137], [0.028, 0.153]];

function lengths(p) {
  const s = [0];
  for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return s;
}
// What is built of the basin: the outer rings and the rim as they were, then one straight inner wall to the floor.
const WALL = [...BASIN.slice(0, 9), [0.317, 0.160]];
const SB = lengths(WALL), SU = lengths(UPPER), SP = lengths(POST), SS = lengths(STEM);

// ---------- noise ----------
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(xi, yi, zi), hash(xi + 1, yi, zi), fx), l(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), fx), fy),
    l(l(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), fx), l(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), fx), fy),
    fz);
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// ---------- paint ----------
const CONCRETE = [119, 114, 105];
const DAMP = [73, 68, 58];
const MOSS = [90, 98, 76];
const TIDE = [66, 60, 50];
const LIME = [163, 160, 145];

// Plain concrete: fine sandy grain and a slow soft unevenness, then the grey-green shaded side.
function concrete(x, y, z) {
  const grain = (noise(x * 370, y * 370, z * 370) - 0.5) * 0.17 + (noise(x * 150 + 9, y * 150, z * 150) - 0.5) * 0.09;
  const slow = (noise(x * 6 + 3, y * 6, z * 6) - 0.5) * 0.10 + (noise(x * 17, y * 17 + 5, z * 17) - 0.5) * 0.045;
  let c = shade(CONCRETE, 1 + grain + slow);
  const r = Math.hypot(x, z) || 1;
  const side = smooth(0.15, 1.0, (-x * 0.92 - z * 0.39) / r);
  c = mix(c, shade(MOSS, 1 + grain), side * (0.20 + 0.22 * noise(x * 11, y * 11, z * 11 + 4)));
  return c;
}
// Damp film: amount 0..1, with a ragged soft edge made of fine noise.
function damp(c, x, y, z, amount) {
  if (amount <= 0) return c;
  return mix(c, DAMP, Math.min(1, amount) * (0.78 + 0.44 * noise(x * 45, y * 45, z * 45)) * 0.72);
}
const ragged = (x, y, z) => (noise(x * 24, y * 24, z * 24) - 0.5) * 0.045 + (noise(x * 80, y * 80, z * 80) - 0.5) * 0.018;
// A moulded groove painted with a soft dark line and a soft light lip under it.
function groove(c, d, w) {
  c = shade(c, 1 - 0.26 * Math.exp(-((d / w) ** 2)));
  return shade(c, 1 + 0.13 * Math.exp(-(((d + 1.8 * w) / w) ** 2)));
}

function paintBasin(th, s) {
  const [r, y] = along(WALL, SB, s);
  const x = r * Math.sin(th), z = r * Math.cos(th);
  let c = concrete(x, y, z);
  const j = ragged(x, y, z);
  if (s < SB[BASIN_TOP]) {
    c = damp(c, x, y, z, smooth(0.125, 0.0, y + j) * 0.85);                       // rising from the foot
    c = damp(c, x, y, z, Math.exp(-(((s - SB[2]) / 0.028) ** 2)) * 0.8);           // in the neck fold
    c = damp(c, x, y, z, Math.exp(-(((s - SB[5] + 0.006) / 0.016) ** 2)) * 0.55);  // under the rolled rim
    c = groove(c, s - (SB[4] + 0.045), 0.0045);
    c = groove(c, s - (SB[1] - 0.012), 0.004);
  } else if (s > SB[8]) {
    // one soft tide line, its height and weight drifting a little
    const h = 0.243 + (noise(x * 9, 2, z * 9) - 0.5) * 0.010 + j * 0.16;
    const w = 0.0075 + 0.007 * noise(x * 14 + 7, 1, z * 14);
    const d = y - h;
    const band = Math.exp(-((d / (d > 0 ? w * 0.7 : w * 1.9)) ** 2));
    c = mix(c, TIDE, band * (0.70 + 0.30 * noise(x * 30, y * 30, z * 30)));
    c = shade(c, 1 - 0.14 * smooth(h + 0.004, h - 0.012, y));
    c = damp(c, x, y, z, smooth(0.205, 0.160, y) * 0.35);                           // dirt where wall meets floor
  }
  return c;
}

function paintUpper(th, s) {
  const [r, y] = along(UPPER, SU, s);
  const x = r * Math.sin(th), z = r * Math.cos(th);
  let c = concrete(x, y + PIVOT, z);
  const j = ragged(x, y + PIVOT, z);
  if (s < SU[UPPER_TOP]) {
    // flutes that run down from each notch of the scalloped lip
    const step = TAU / 8;
    const a = angDiff(th, Math.round((th - step / 2) / step) * step + step / 2 - angDiff(0, 0));
    const d = a * r;
    const fade = smooth(SU[0] + 0.02, SU[1], s) * smooth(SU[3], SU[3] - 0.02, s);
    c = shade(c, 1 - 0.24 * fade * Math.exp(-((d / 0.007) ** 2)) + 0.12 * fade * Math.exp(-(((d - 0.012) / 0.007) ** 2)));
    c = damp(c, x, y, z, smooth(SU[1] + 0.02, SU[0], s + j) * 0.75);
    c = groove(c, s - (SU[2] + 0.008), 0.0035);
  } else if (s > SU[4]) {
    const h = 0.074 + (noise(x * 13, 5, z * 13) - 0.5) * 0.006 + j * 0.09;
    const w = 0.0055 + 0.0045 * noise(x * 19, 3, z * 19);
    const d = y - h;
    const band = Math.exp(-((d / (d > 0 ? w * 0.75 : w * 1.9)) ** 2));
    c = mix(c, TIDE, band * (0.70 + 0.30 * noise(x * 40, y * 40, z * 40)));
    c = shade(c, 1 - 0.13 * smooth(h + 0.003, h - 0.008, y));
  }
  // pale lime film from the lip, in two places
  for (const [at, half, len, seed] of [[-0.62, 0.105, 0.25, 1], [0.98, 0.075, 0.22, 7]]) {
    const lat = angDiff(th, at) * 0.235 + (noise(s * 22, seed, 0) - 0.5) * 0.028;
    const down = SU[3] + 0.012 - s;            // distance below the lip
    const inward = s - (SU[3] + 0.012);        // a little over the top
    const run = noise(lat * 95 + seed * 9, s * 7, seed);
    const fine = noise(lat * 260, s * 30, seed + 3);
    const reach = len * (0.45 + 0.75 * noise(lat * 55, seed, 2));
    let k = smooth(half, half * 0.25, Math.abs(lat));
    k *= down >= 0 ? smooth(reach, reach * 0.3, down) : smooth(0.022, 0.002, inward) * 0.8;
    k *= 0.42 + 0.75 * smooth(0.3, 0.72, run) + 0.2 * (fine - 0.5);
    c = mix(c, LIME, Math.min(0.82, Math.max(0, k)));
  }
  return c;
}

function paintPost(th, s) {
  const [r, y] = along(POST, SP, s);
  const x = r * Math.sin(th), z = r * Math.cos(th);
  let c = concrete(x, y, z);
  const j = ragged(x, y, z);
  c = damp(c, x, y, z, smooth(0.30, 0.15, y + j * 1.6) * 0.85);
  c = damp(c, x, y, z, Math.exp(-(((s - SP[2]) / 0.022) ** 2)) * 0.6);
  c = damp(c, x, y, z, smooth(0.775, 0.84, y + j) * 0.45);
  c = groove(c, s - (SP[1] - 0.014), 0.004);
  c = groove(c, s - (SP[4] - 0.012), 0.0045);
  c = groove(c, s - (SP[4] - 0.045), 0.0045);
  c = groove(c, s - (SP[2] + 0.028), 0.004);
  return c;
}

function paintStem(th, s) {
  const [r, y] = along(STEM, SS, s);
  const x = r * Math.sin(th), z = r * Math.cos(th);
  let c = concrete(x, y + PIVOT, z);
  c = damp(c, x, y, z, Math.exp(-(((s - SS[1]) / 0.022) ** 2)) * 0.65);
  c = groove(c, s - (SS[3] - 0.012), 0.003);
  return c;
}

// Dry fallen leaves lying flat on the basin floor, thicker in some corners than others.
function makeLeaves() {
  let seed = 12;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const tones = [[86, 73, 60], [101, 90, 71], [91, 79, 65], [76, 66, 55], [105, 94, 74], [95, 83, 68]];
  const leaves = [];
  const drifts = [[0.1, 0.23, 0.22, 16], [-1.8, 0.23, 0.30, 24], [2.1, 0.23, 0.20, 10], [-0.7, 0.21, 0.5, 8]];
  for (const [a, rad, spread, n] of drifts) {
    for (let i = 0; i < n; i++) {
      const aa = a + (rnd() - 0.5) * spread * 8 * rnd();
      const rr = Math.min(0.31, Math.max(0.12, rad + (rnd() - 0.5) * 0.13));
      const len = 0.021 + rnd() * 0.018;
      leaves.push({ x: rr * Math.sin(aa), z: rr * Math.cos(aa), rot: rnd() * TAU, len, wid: len * (0.42 + rnd() * 0.2),
        tone: tones[Math.floor(rnd() * tones.length)], bend: (rnd() - 0.5) * 0.5 });
    }
  }
  return leaves;
}

function paintFloor(x, z, leaves) {
  const rr = Math.hypot(x, z);
  const y = 0.156;
  let c = concrete(x, y, z);
  // settled dirt round the pedestal and along the wall
  c = damp(c, x, y, z, smooth(0.17, 0.115, rr + ragged(x, y, z)) * 0.7 + smooth(0.27, 0.34, rr + ragged(x, y, z)) * 0.35);
  let near = 0;
  for (const l of leaves) near += Math.exp(-((x - l.x) ** 2 + (z - l.z) ** 2) / 0.0007);
  const crumbs = noise(x * 150, 7, z * 150);
  c = mix(c, [86, 79, 67], Math.min(1, near * 0.3) * (0.25 + 0.55 * smooth(0.4, 0.75, crumbs)));
  for (const l of leaves) {
    const dx = x - l.x, dz = z - l.z;
    if (Math.abs(dx) > 0.06 || Math.abs(dz) > 0.06) continue;
    const ca = Math.cos(l.rot), sa = Math.sin(l.rot);
    const u = (dx * ca + dz * sa) / l.len;                 // -1 stalk .. 1 tip
    const v0 = (-dx * sa + dz * ca) / l.wid - l.bend * (u * u - 0.4);
    const edgeN = (noise(x * 190, 0, z * 190) - 0.5) * 0.42;
    const half = Math.max(0, 1 - u * u) * (1 - 0.22 * u);
    const inside = half - Math.abs(v0) + edgeN * half;
    const stalk = u < -0.85 && u > -1.35 && Math.abs(v0) < 0.11;
    // soft shadow under the leaf
    const sh = half - Math.abs(v0 - 0.28);
    if (sh > -0.25 && Math.abs(u) < 1) c = shade(c, 1 - 0.14 * smooth(-0.25, 0.25, sh));
    const cover = stalk ? 0.8 : smooth(-0.06, 0.14, inside);
    if (cover <= 0) continue;
    let lc = shade(l.tone, 1 + (noise(x * 130, 3, z * 130) - 0.5) * 0.18 + (v0 > 0 ? 0.03 : -0.04));
    lc = shade(lc, 1 - 0.15 * Math.exp(-((v0 / 0.09) ** 2)) * smooth(1, 0.6, u));   // midrib
    c = mix(c, lc, cover);
  }
  return c;
}

function paintBroken(a, b) {
  const x = a * 0.5, y = b * 0.11;
  let c = [105, 96, 82];
  c = shade(c, 1 + (noise(x * 330, y * 330, 1) - 0.5) * 0.18 + (noise(x * 70, y * 70, 2) - 0.5) * 0.14);
  const stone = noise(x * 120 + 4, y * 120, 6);
  c = mix(c, [84, 77, 68], smooth(0.66, 0.78, stone) * 0.65);
  c = mix(c, [118, 111, 98], smooth(0.34, 0.22, stone) * 0.45);
  return c;
}

// One carved scale of the pine cone: dark where it tucks under its neighbours, worn lighter at the tip.
function paintScale(u, v) {          // u, v in 0..1, v up
  const dia = 1 - (Math.abs(u - 0.5) + Math.abs(v - 0.5)) * 2;   // 0 on the diamond edge
  let c = shade(CONCRETE, 1 + (noise(u * 34, v * 34, 8) - 0.5) * 0.17 + (noise(u * 11, v * 11, 2) - 0.5) * 0.08);
  c = mix(c, DAMP, smooth(0.36, 0.0, dia) * (v > 0.5 ? 0.82 : 0.62));
  c = shade(c, 1 + 0.17 * Math.exp(-(((u - 0.5) / 0.17) ** 2 + ((v - 0.60) / 0.15) ** 2)));
  c = shade(c, 1 - 0.16 * smooth(0.66, 0.95, v));
  return c;
}

function along(p, s, t) {
  let i = 1;
  while (i < p.length - 1 && s[i] < t) i++;
  const k = Math.min(1, Math.max(0, (t - s[i - 1]) / (s[i] - s[i - 1])));
  return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k];
}

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = ATLAS;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = `rgb(${CONCRETE.join(",")})`;
  ctx.fillRect(0, 0, ATLAS, ATLAS);
  const img = ctx.getImageData(0, 0, ATLAS, ATLAS);
  const PAD = 5;
  // fn gets (u, v) across the area, v upwards; a margin is painted round each area so nothing bleeds in
  const area = ([x0, y0, w, h], fn) => {
    for (let py = Math.max(0, y0 - PAD); py < Math.min(ATLAS, y0 + h + PAD); py++) {
      for (let px = Math.max(0, x0 - PAD); px < Math.min(ATLAS, x0 + w + PAD); px++) {
        const u = (px + 0.5 - x0) / w, v = 1 - (py + 0.5 - y0) / h;
        const c = fn(u, Math.min(1, Math.max(0, v)));
        const i = (py * ATLAS + px) * 4;
        img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
      }
    }
  };
  const leaves = makeLeaves();
  area(R.basin, (u, v) => paintBasin(SEAM + u * TAU, v * SB[SB.length - 1]));
  area(R.upper, (u, v) => paintUpper(TURN * Math.PI / 180 + u * TAU, v * SU[SU.length - 1]));
  area(R.post, (u, v) => paintPost(u * TAU, v * SP[SP.length - 1]));
  area(R.stem, (u, v) => paintStem(u * TAU, v * SS[SS.length - 1]));
  area(R.floor, (u, v) => paintFloor((u - 0.5) * 0.69, (0.5 - v) * 0.69, leaves));
  area(R.scale, paintScale);
  area(R.dish, (u, v) => {
    const x = (u - 0.5) * 0.3, z = (0.5 - v) * 0.3;
    const k = Math.min(1, Math.max(0, (0.170 - Math.hypot(x, z)) / 0.120));
    return paintUpper(Math.atan2(x, z), SU[5] + (SU[6] - SU[5]) * k);
  });
  area(R.broken, paintBroken);
  area(R.bottom, (u, v) => damp(concrete(u * 0.5, 0, v * 0.2), u * 0.5, 0, v * 0.2, 0.6));
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- geometry ----------
const atlas = (area, u, v) => [(area[0] + u * area[2]) / ATLAS, 1 - (area[1] + (1 - v) * area[3]) / ATLAS];
const P = (th, r, y) => [r * Math.sin(th), y, r * Math.cos(th)];
const mod = (a) => ((a % TAU) + TAU) % TAU;

// Collects triangles. A corner brings its own normal, or shares one with its smoothing group.
class Builder {
  constructor() { this.tris = []; }
  tri(a, b, c, group) {
    const va = new THREE.Vector3(...a.p), vb = new THREE.Vector3(...b.p), vc = new THREE.Vector3(...c.p);
    const n = vb.clone().sub(va).cross(vc.clone().sub(va));
    if (n.length() < 1e-9) return;
    this.tris.push({ v: [a, b, c], n: n.normalize(), group });
  }
  quad(a, b, c, d, group) { this.tri(a, b, c, group); this.tri(a, c, d, group); }
  fan(ring, group, down = false) {      // a flat face: n corners, n - 2 triangles
    for (let i = 1; i < ring.length - 1; i++) {
      if (down) this.tri(ring[0], ring[i + 1], ring[i], group);
      else this.tri(ring[0], ring[i], ring[i + 1], group);
    }
  }
  geometry() {
    const key = (v, g) => g + ":" + v.p.map((q) => Math.round(q * 20000)).join(",");
    const sum = new Map();
    for (const t of this.tris) {
      if (t.group === null) continue;
      for (let i = 0; i < 3; i++) {
        const o = new THREE.Vector3(...t.v[i].p);
        const e1 = new THREE.Vector3(...t.v[(i + 1) % 3].p).sub(o), e2 = new THREE.Vector3(...t.v[(i + 2) % 3].p).sub(o);
        const k = key(t.v[i], t.group);
        if (!sum.has(k)) sum.set(k, new THREE.Vector3());
        sum.get(k).addScaledVector(t.n, e1.angleTo(e2));
      }
    }
    const pos = [], nor = [], uv = [];
    for (const t of this.tris) {
      for (const v of t.v) {
        const n = t.group === null ? t.n : v.n ? v.n : sum.get(key(v, t.group)).clone().normalize();
        pos.push(...v.p); nor.push(n.x, n.y, n.z); uv.push(...v.uv);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
}

// Joins two rings of different counts, lower ring first. Each corner knows its angle from the seam (a).
function zip(b, lower, upper, group) {
  let i = 0, j = 0;
  const n = lower.length - 1, m = upper.length - 1;
  while (i < n || j < m) {
    if (j >= m || (i < n && lower[i + 1].a <= upper[j + 1].a)) { b.tri(lower[i], lower[i + 1], upper[j], group); i++; }
    else { b.tri(lower[i], upper[j + 1], upper[j], group); j++; }
  }
}

// A column of a bowl: the profile at one angle, with everything above the break line pulled down onto it.
function column(prof, len, top, th, cut, shape, inLift = 0.004) {
  return prof.map(([r0, y0], k) => {
    let r = r0, y = y0, s = len[k];
    const outer = k <= top;
    const lim = cut === null ? Infinity : cut + (outer ? 0 : inLift);
    if (y0 > lim && (outer ? k > 0 : true)) {
      if (outer) {
        let i = k; while (prof[i - 1][1] > lim) i--;
        const t = (lim - prof[i - 1][1]) / (prof[i][1] - prof[i - 1][1]);
        r = prof[i - 1][0] + (prof[i][0] - prof[i - 1][0]) * t;
        s = len[i - 1] + (len[i] - len[i - 1]) * t;
      } else {
        let i = k; while (prof[i][1] > lim) i++;
        const t = (prof[i - 1][1] - lim) / (prof[i - 1][1] - prof[i][1]);
        r = prof[i - 1][0] + (prof[i][0] - prof[i - 1][0]) * t;
        s = len[i - 1] + (len[i] - len[i - 1]) * t;
      }
      y = lim;
    }
    const [rr, yy] = shape ? shape(r, y, k) : [r, y];
    return { p: P(th, rr, yy), r: rr, y: yy, th, s };
  });
}

// The basin's break, and the rim columns beside it.
const BREAK = 0.37, REST = 15;
const SEAM = BREAK + (TAU - 2 * BREAK) * 8 / REST;   // the paint's join, at a rim column round the back

// Smooth shading taken from the detailed profile: [radial, up] of the normals of its segments.
const SEG = BASIN.slice(1).map(([r, y], i) => {
  const dr = r - BASIN[i][0], dy = y - BASIN[i][1], l = Math.hypot(dr, dy);
  return [dy / l, -dr / l];
});
const avg = (...i) => i.reduce((t, k) => [t[0] + SEG[k][0], t[1] + SEG[k][1]], [0, 0]);
const nrm = (th, [nr, ny]) => new THREE.Vector3(nr * Math.sin(th), ny, nr * Math.cos(th)).normalize();

function basin(b) {
  const WIDE = [1.008, 1.008, 1.008, 1.008, 1.012, 1.005, 1.005, 1.005, 1.003, 1];   // makes up for the flat sides
  const corner = (k, th, n, r = WALL[k][0] * WIDE[k], y = WALL[k][1], s = SB[k]) => {
    const a = mod(th - SEAM);
    return { p: P(th, r, y), a, s, n: n && nrm(th, n), uv: atlas(R.basin, a / TAU, s / SB[SB.length - 1]) };
  };
  const ring = (k, count, n) => {
    const out = [];
    for (let i = 0; i <= count; i++) {
      const th = SEAM + TAU * i / count;
      const v = corner(k, th, n);
      v.a = TAU * i / count; v.uv = atlas(R.basin, i / count, SB[k] / SB[SB.length - 1]);
      out.push(v);
    }
    return out;
  };

  // foot and belly: 14 sides
  const N = 14;
  b.fan(ring(0, N, avg(0)).slice(0, -1).map((v) => ({ p: v.p, uv: atlas(R.bottom, v.p[0] / 0.52 + 0.5, v.p[2] / 0.52 + 0.5) })), null, true);
  const band = (lo, hi, group) => { for (let i = 0; i < N; i++) b.quad(lo[i], lo[i + 1], hi[i + 1], hi[i], group); };
  band(ring(0, N, avg(0)), ring(1, N, avg(0)), "foot0");
  band(ring(1, N, avg(1)), ring(2, N, avg(1)), "foot1");
  band(ring(2, N, avg(2)), ring(3, N, avg(2, 3)), "belly");
  band(ring(3, N, avg(2, 3)), ring(4, N, avg(3, 4)), "belly");

  // the rim: its own columns, with the bite across the front
  const at = [0, 0.10, 0.36, 0.66, 0.89, 1];
  const cuts = [null, 0.218, 0.190, 0.186, 0.226, null];
  const lift = [0, 0.036, 0.012, 0.032, 0.010, 0];      // the inner edge breaks higher by an uneven amount
  const list = at.map((t, i) => ({ th: -BREAK + 2 * BREAK * t, cut: cuts[i], lift: lift[i] }));
  for (let i = 1; i < REST; i++) list.push({ th: BREAK + (TAU - 2 * BREAK) * i / REST, cut: null, lift: 0 });
  list.sort((p, q) => mod(p.th - SEAM + 1e-6) - mod(q.th - SEAM + 1e-6));
  list.push({ ...list[0] });

  const NORMS = { 5: avg(5), 6: avg(5, 6), 7: avg(6, 7), 8: avg(7, 8) };
  const cols = list.map(({ th, cut, lift: up }, i) => {
    const end = i === list.length - 1;
    const v = {};
    for (const k of [5, 6, 7, 8]) {
      let c;
      if (cut !== null && k < 8) {          // pulled down onto the break, on the outer wall
        const t = (cut - WALL[4][1]) / (WALL[5][1] - WALL[4][1]);
        const r = WALL[4][0] * 1.01 + (WALL[5][0] - WALL[4][0]) * t;
        c = corner(k, th, avg(4), r, cut, SB[4] + (SB[5] - SB[4]) * t);
      } else if (cut !== null) {            // and on the inner wall
        const t = (WALL[8][1] - (cut + up)) / (WALL[8][1] - WALL[9][1]);
        c = corner(k, th, avg(8, 9), WALL[8][0] + (WALL[9][0] - WALL[8][0]) * t, cut + up, SB[8] + (SB[9] - SB[8]) * t);
      } else c = corner(k, th, NORMS[k]);
      if (end) { c.a = TAU; c.uv = atlas(R.basin, 1, c.s / SB[SB.length - 1]); }
      v[k] = c;
    }
    return { v, cut, th };
  });

  // under the rim: 14 corners below, the rim's columns above; the outer wall's normal at the rim's foot
  const under = cols.map((c) => c.cut === null ? { ...c.v[5], n: nrm(c.th, avg(4)) } : c.v[5]);
  zip(b, ring(4, N, avg(3, 4)), under, "belly");

  let bite = 0;
  for (let i = 0; i < cols.length - 1; i++) {
    const A = cols[i], B = cols[i + 1];
    const broken = A.cut !== null || B.cut !== null;
    for (let k = 5; k < 8; k++) {
      if (k === 7 && broken) continue;
      b.quad(A.v[k], B.v[k], B.v[k + 1], A.v[k + 1], "lip");
    }
    if (broken) {                           // the broken face, through the wall's thickness
      const q = (p, u, v) => ({ p, uv: atlas(R.broken, u, v) });
      const u0 = bite / 5, u1 = ++bite / 5;
      b.quad(q(A.v[7].p, u0, 0), q(B.v[7].p, u1, 0), q(B.v[8].p, u1, 1), q(A.v[8].p, u0, 1), null);
    }
  }

  // inner wall down to a flat floor
  const uvFloor = (v) => atlas(R.floor, v.p[0] / 0.69 + 0.5, 0.5 - v.p[2] / 0.69);
  const soft = [-0.45, 0.89];
  const foot = ring(9, 12, soft);
  zip(b, cols.map((c) => c.v[8]), foot, "lip");
  b.fan(foot.slice(0, -1).map((v) => ({ p: v.p, uv: uvFloor(v), n: v.n })), "floor");
}

// A turned shape. v: where each ring sits up the painting, 0..1.
function lathe(b, prof, v, area, sides, hard, name, wide) {
  let g = 0;
  const pt = (i, k) => ({ p: P(TAU * i / sides, prof[k][0] * wide, prof[k][1]), uv: atlas(area, i / sides, v[k]) });
  for (let k = 0; k < prof.length - 1; k++) {
    if (hard.includes(k)) g++;
    for (let i = 0; i < sides; i++) b.quad(pt(i, k), pt(i + 1, k), pt(i + 1, k + 1), pt(i, k + 1), name + g);
  }
}

const planar = (p) => ({ p, uv: atlas(R.bottom, p[0] / 0.52 + 0.5, p[2] / 0.52 + 0.5) });

function pedestal(b) {
  lathe(b, POST, SP.map((s) => s / SP[SP.length - 1]), R.post, 9, [1, 2, 5], "post", 1.02);
  const top = [];
  for (let i = 0; i < 9; i++) top.push(planar(P(TAU * i / 9, POST[6][0] * 1.02, POST[6][1])));
  b.fan(top, null);                        // finished top, for when the upper bowl is off
}

// The upper bowl: the scallops are on the lip's outer edge only. Under it and inside it everything is plain round.
const TURN = 30;                       // degrees: where the upper bowl's painting joins, a corner of every ring
function upperBowl(b) {
  const smax = SU[SU.length - 1], seam = TURN * Math.PI / 180;
  const uvAt = (deg, s) => atlas(R.upper, (deg - TURN) / 360, s / smax);
  const chipAt = (deg) => (deg % 360 === 15 ? 0.069 : deg % 360 === 30 ? 0.080 : null);
  // a corner on the lip: ring 3 is its outer edge, ring 4 its inner one, both pulled down at the chip
  const lip = (deg, k, shape) => {
    const chip = chipAt(deg), v = column(UPPER, SU, UPPER_TOP, deg * Math.PI / 180, chip, shape)[k];
    return { p: v.p, a: deg - TURN, deg, cut: chip, uv: uvAt(deg, v.s) };
  };
  // outer edge: each scallop is two corners out and one in
  const outer = [];
  for (let d = TURN; d <= TURN + 360; d += 15) {
    const notch = d % 45 === 0;
    outer.push(lip(d, 3, (r, y) => [r * (notch ? 0.9 : 1), y - (notch ? 0.011 : 0)]));
  }
  // inner edge: round, with the chip's own corners and one upright at each side of it
  const degs = [TURN];
  for (let i = 0; i <= 8; i++) degs.push(45 + i * 315 / 8);
  degs.push(375, 390);
  const inner = degs.map((d) => lip(d, 4, (r, y) => (chipAt(d) ? [r, y] : [0.205, 0.099])));
  // round rings, a number of sides each
  const ring = (r, y, s, n = 8) => {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const d = TURN + 360 * i / n;
      out.push({ p: P(d * Math.PI / 180, r, y), a: d - TURN, uv: uvAt(d, s) });
    }
    return out;
  };
  const low = ring(UPPER[0][0], UPPER[0][1], SU[0]), belly = ring(0.175, 0.024, SU[1]), wall = ring(0.226, 0.060, SU[2]);
  b.fan(low.slice(0, -1).map((v) => planar(v.p)), null, true);      // closed underneath, as it comes off
  for (let i = 0; i < 8; i++) {
    b.quad(low[i], low[i + 1], belly[i + 1], belly[i], "out");
    b.quad(belly[i], belly[i + 1], wall[i + 1], wall[i], "out");
  }
  zip(b, wall, outer, "out");

  // the lip's top: broken faces across the chip, stitched everywhere else
  const span = (list, from, to) => list.filter((v) => v.deg >= from && v.deg <= to);
  zip(b, span(outer, 45, 360), span(inner, 45, 360), "top");
  [[30, 45], [360, 375], [375, 390]].forEach(([from, to], i) => {
    const [A, B] = span(outer, from, to), [C, D] = span(inner, from, to);
    const q = (p, u, v) => ({ p, uv: atlas(R.broken, u, v) });
    const u0 = 0.55 + i * 0.12;
    b.quad(q(A.p, u0, 0.2), q(B.p, u0 + 0.12, 0.2), q(D.p, u0 + 0.12, 0.65), q(C.p, u0, 0.65), null);
  });

  // inside: the floor's ring has the edge's own angles, so the painted tide ring runs level round it
  const floor = degs.map((d) => {
    const th = d * Math.PI / 180;
    return { p: P(th, 0.145, 0.052), uv: uvAt(d, SU[5]), n: nrm(th, [-0.4, 0.92]) };   // one soft normal: no hard edge
  });
  for (let i = 0; i < degs.length - 1; i++) b.quad(inner[i], inner[i + 1], floor[i + 1], floor[i], "in");
  const patch = (p) => atlas(R.dish, p[0] / 0.3 + 0.5, 0.5 - p[2] / 0.3);
  b.fan(floor.slice(0, -1).map((v) => ({ p: v.p, uv: patch(v.p), n: v.n })), "floor");
}

function stem(b) {
  // the flare at its foot is one slope: it is down inside the bowl
  const prof = [[0.045, 0.050], STEM[2], STEM[3], STEM[4]];
  const s = [SS[1] * 0.5, SS[2], SS[3], SS[4]];
  lathe(b, prof, s.map((q) => q / SS[SS.length - 1]), R.stem, 6, [2], "stem", 1.05);
}

function pineCone(b) {
  const K = 6, J = 4, y0 = 0.146, H = 0.178;
  const prof = [[0, 0.034], [0.22, 0.062], [0.45, 0.068], [0.72, 0.051], [1, 0.022]];
  const radius = (v) => {
    let i = 1;
    while (i < prof.length - 1 && prof[i][0] < v) i++;
    const t = (v - prof[i - 1][0]) / (prof[i][0] - prof[i - 1][0]);
    return prof[i - 1][1] + (prof[i][1] - prof[i - 1][1]) * t;
  };
  const rows = [0, 0.24, 0.49, 0.74, 1];
  const at = (q) => { const i = Math.min(J - 1, Math.floor(q)); return rows[i] + (rows[i + 1] - rows[i]) * (q - i); };
  const pt = (j, a, out = 0, dj = 0) => P(a * Math.PI / K, radius(at(j + dj)) + out, y0 + H * at(j + dj));
  const v = (p, u, w) => ({ p, uv: atlas(R.scale, u, w) });
  for (let j = 0; j <= J - 2; j++) {
    for (let i = 0; i < K; i++) {
      const a = 2 * i + (j % 2);
      const bot = v(pt(j, a), 0.5, 0), rt = v(pt(j + 1, a + 1), 1, 0.5), lf = v(pt(j + 1, a - 1), 0, 0.5);
      const top = v(pt(j + 2, a), 0.5, 1);
      const tip = v(pt(j + 1, a, 0.0135 - j * 0.0012, 0.34), 0.5, 0.62);
      b.tri(bot, rt, tip, null); b.tri(rt, top, tip, null); b.tri(top, lf, tip, null); b.tri(lf, bot, tip, null);
    }
  }
  const apex = v([0, y0 + H + 0.022, 0], 0.5, 0.62);
  for (let i = 0; i < K; i++) {
    const a = 2 * i;                                  // foot of the cone
    b.tri(v(pt(0, a), 0.12, 0.45), v(pt(0, a + 2), 0.88, 0.45), v(pt(1, a + 1), 0.5, 0.8), null);
    const c = 2 * i + ((J - 1) % 2);                  // gaps under the crown
    b.tri(v(pt(J - 1, c), 0.5, 0.2), v(pt(J, c + 1), 0.85, 0.62), v(pt(J, c - 1), 0.15, 0.62), null);
    const d = 2 * i + (J % 2);                        // crown
    b.tri(v(pt(J, d), 0.15, 0.45), v(pt(J, d + 2), 0.85, 0.45), apex, null);
  }
}

export default function make(step) {
  if (step === "under") return null;
  const material = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.95, metalness: 0 });

  const low = new Builder();
  basin(low);
  pedestal(low);

  const up = new Builder();
  upperBowl(up);
  stem(up);
  pineCone(up);

  const body = new THREE.Mesh(low.geometry(), material);
  body.name = "basin and pedestal";
  const top = new THREE.Mesh(up.geometry(), material);
  top.name = "upper bowl";
  top.position.y = PIVOT;
  top.rotation.set(TILT_X, 0, TILT_Z);

  const turned = new THREE.Group();
  turned.rotation.y = 0.24;
  turned.add(body, top);
  const group = new THREE.Group();
  group.name = "fountain";
  group.add(turned);
  for (const m of [body, top]) { m.castShadow = true; m.receiveShadow = true; }
  return group;
}
