// A dry two-tier garden fountain in plain weathered concrete, broken and left in an overgrown yard.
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
const SB = lengths(BASIN), SU = lengths(UPPER), SP = lengths(POST), SS = lengths(STEM);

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
  const [r, y] = along(BASIN, SB, s);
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
  area(R.basin, (u, v) => paintBasin(u * TAU, v * SB[BASIN_WALL]));
  area(R.upper, (u, v) => paintUpper(u * TAU, v * SU[SU.length - 1]));
  area(R.post, (u, v) => paintPost(u * TAU, v * SP[SP.length - 1]));
  area(R.stem, (u, v) => paintStem(u * TAU, v * SS[SS.length - 1]));
  area(R.floor, (u, v) => paintFloor((u - 0.5) * 0.69, (0.5 - v) * 0.69, leaves));
  area(R.scale, paintScale);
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

// Collects triangles; vertices at one place within one smoothing group share a normal.
class Builder {
  constructor() { this.tris = []; }
  tri(a, b, c, group) {
    const va = new THREE.Vector3(...a.p), vb = new THREE.Vector3(...b.p), vc = new THREE.Vector3(...c.p);
    const n = vb.clone().sub(va).cross(vc.clone().sub(va));
    if (n.length() < 1e-9) return;
    this.tris.push({ v: [a, b, c], n: n.normalize(), group });
  }
  quad(a, b, c, d, group) { this.tri(a, b, c, group); this.tri(a, c, d, group); }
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
        const n = t.group === null ? t.n : sum.get(key(v, t.group)).clone().normalize();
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

// Joins two rings of different counts, lower ring first (both run the same way round).
function zip(b, lower, upper, group) {
  let i = 0, j = 0;
  const n = lower.length - 1, m = upper.length - 1;
  while (i < n || j < m) {
    if (j >= m || (i < n && (i + 1) / n <= (j + 1) / m)) { b.tri(lower[i], lower[i + 1], upper[j], group); i++; }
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

function basin(b) {
  // break line: columns across the front where a curved piece has gone
  const breakFrom = -0.37, breakTo = 0.37;
  const cuts = [null, 0.218, 0.192, 0.198, 0.186, 0.226, null];
  const at = [0, 0.11, 0.30, 0.50, 0.68, 0.88, 1];
  const angles = at.map((t, i) => ({ th: breakFrom + (breakTo - breakFrom) * t, cut: cuts[i] }));
  const rest = 18;
  for (let i = 1; i < rest; i++) angles.push({ th: breakTo + (TAU + breakFrom - breakTo) * i / rest, cut: null });
  angles.push({ th: TAU + breakFrom, cut: null });

  const cols = angles.map(({ th, cut }) => ({ cut, th, v: column(BASIN, SB, BASIN_TOP, th, cut, null, 0.022) }));
  const smax = SB[BASIN_WALL];
  const uvStrip = (v, shift) => atlas(R.basin, (v.th - shift) / TAU, v.s / smax);
  const uvFloor = (v) => atlas(R.floor, v.p[0] / 0.69 + 0.5, 0.5 - v.p[2] / 0.69);
  const groupOf = (k) => (k < 2 ? "foot" + k : k < 5 ? "belly" : "lip");

  for (let i = 0; i < cols.length - 1; i++) {
    const A = cols[i], B = cols[i + 1];
    const shift = A.th >= TAU - 1e-6 ? TAU : 0;
    // the strip wraps at angle 0; split the column that straddles it so the paint never runs backwards
    const pieces = [];
    const seam = (A.th < 0 && B.th > 1e-6) ? 0 : (A.th < TAU && B.th > TAU + 1e-6) ? TAU : null;
    if (seam === null) pieces.push([A.v, B.v, A.th < -1e-6 ? -TAU : shift]);
    else {
      const t = (seam - A.th) / (B.th - A.th);
      const M = A.v.map((a, k) => {
        const c = B.v[k];
        return { p: a.p.map((q, n) => q + (c.p[n] - q) * t), th: seam, s: a.s + (c.s - a.s) * t };
      });
      pieces.push([A.v, M, seam - TAU], [M, B.v, seam]);
    }
    const broken = A.cut !== null || B.cut !== null;
    for (const [L, Rr, sh] of pieces) {
      for (let k = 0; k < BASIN.length - 1; k++) {
        const q = [L[k], Rr[k], Rr[k + 1], L[k + 1]];
        if (k === BASIN_TOP && broken) continue;
        if (k >= BASIN_WALL) {
          if (k === BASIN_WALL) b.quad(...q.map((v) => ({ p: v.p, uv: uvFloor(v) })), "floor");
          continue;   // the last band runs to the pedestal with fewer corners, below
        }
        b.quad(...q.map((v) => ({ p: v.p, uv: uvStrip(v, sh) })), groupOf(k));
      }
    }
    if (broken) {
      // rough broken face, with a middle row knocked up and down
      const u0 = i / 6, u1 = (i + 1) / 6;
      const mid = (C, n) => {
        const o = C.v[BASIN_TOP].p, q = C.v[BASIN_TOP + 1].p;
        const j = C.cut === null ? 0 : [0, 0.014, -0.012, 0.013, -0.011, 0.012, 0][n];
        const k = 1 + j * 0.8;          // knocked in or out as well as up or down
        return [(o[0] + q[0]) / 2 * k, (o[1] + q[1]) / 2 + j, (o[2] + q[2]) / 2 * k];
      };
      const vx = (p, u, v) => ({ p, uv: atlas(R.broken, u, v) });
      const o0 = vx(A.v[BASIN_TOP].p, u0, 0), o1 = vx(B.v[BASIN_TOP].p, u1, 0);
      const m0 = vx(mid(A, i), u0, 0.5), m1 = vx(mid(B, i + 1), u1, 0.5);
      const n0 = vx(A.v[BASIN_TOP + 1].p, u0, 1), n1 = vx(B.v[BASIN_TOP + 1].p, u1, 1);
      b.quad(o0, o1, m1, m0, null);
      b.quad(m0, m1, n1, n0, null);
    }
  }
  // floor: from the last wall ring in to the pedestal
  const outerRing = cols.map((c) => ({ p: c.v[11].p, uv: uvFloor(c.v[11]) }));
  const n = 8;
  const innerRing = [];
  for (let i = 0; i <= n; i++) {
    const p = P(angles[0].th + TAU * i / n, BASIN[12][0], BASIN[12][1]);
    innerRing.push({ p, uv: uvFloor({ p }) });
  }
  zip(b, outerRing, innerRing, "floor");
  // the face it rests on
  const foot = cols.slice(0, -1).map((c) => ({ p: c.v[0].p, uv: atlas(R.bottom, c.v[0].p[0] / 0.52 + 0.5, c.v[0].p[2] / 0.52 + 0.5) }));
  for (let i = 1; i < foot.length - 1; i++) b.tri(foot[0], foot[i + 1], foot[i], null);
}

function lathe(b, prof, len, area, sides, hard, name) {
  let g = 0;
  for (let k = 0; k < prof.length - 1; k++) {
    if (hard.includes(k)) g++;
    for (let i = 0; i < sides; i++) {
      const v = (ii, kk) => ({ p: P(TAU * ii / sides, prof[kk][0], prof[kk][1]), uv: atlas(area, ii / sides, len[kk] / len[len.length - 1]) });
      b.quad(v(i, k), v(i + 1, k), v(i + 1, k + 1), v(i, k + 1), name + g);
    }
  }
}

function upperBowl(b) {
  const sides = 24;
  const pull = [0, 0.025, 0.070, 0.100, 0.105, 0.070, 0];   // how far each ring is drawn in at a notch
  const dip = [0, 0, 0.003, 0.011, 0.011, 0.002, 0];
  const cols = [];
  for (let i = 0; i <= sides; i++) {
    const th = TAU * i / sides;
    const notch = i % 3 === 0;
    const chip = i === 1 ? 0.069 : i === 2 ? 0.080 : null;   // a bite out of the front lobe
    const v = column(UPPER, SU, UPPER_TOP, th, chip, (r, y, k) => [r * (notch ? 1 - pull[k] : 1), y - (notch ? dip[k] : 0)]);
    cols.push({ th, v, cut: chip });
  }
  const smax = SU[SU.length - 1];
  const vx = (v) => ({ p: v.p, uv: atlas(R.upper, v.th / TAU, v.s / smax) });
  for (let i = 0; i < sides; i++) {
    const A = cols[i], B = cols[i + 1];
    const broken = A.cut !== null || B.cut !== null;
    for (let k = 1; k < UPPER.length - 2; k++) {
      if (k === UPPER_TOP && broken) continue;
      b.quad(vx(A.v[k]), vx(B.v[k]), vx(B.v[k + 1]), vx(A.v[k + 1]), k < UPPER_TOP ? "out" : k < 4 ? "top" : "in");
    }
    if (broken) {
      const q = (p, u, v) => ({ p, uv: atlas(R.broken, u, v) });
      const u0 = 0.55 + (i % 3) * 0.12;
      b.quad(q(A.v[UPPER_TOP].p, u0, 0.2), q(B.v[UPPER_TOP].p, u0 + 0.12, 0.2),
        q(B.v[UPPER_TOP + 1].p, u0 + 0.12, 0.65), q(A.v[UPPER_TOP + 1].p, u0, 0.65), null);
    }
  }
  // underside and floor meet narrower joints with fewer corners
  const ring = (k, n) => {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const th = TAU * i / n;
      out.push({ p: P(th, UPPER[k][0], UPPER[k][1]), uv: atlas(R.upper, i / n, SU[k] / smax) });
    }
    return out;
  };
  zip(b, ring(0, 12), cols.map((c) => vx(c.v[1])), "out");
  const last = UPPER.length - 1;
  zip(b, cols.map((c) => vx(c.v[last - 1])), ring(last, 8), "in");
}

function pineCone(b) {
  const K = 8, J = 4, y0 = 0.146, H = 0.178;
  const prof = [[0, 0.034], [0.22, 0.062], [0.45, 0.067], [0.72, 0.050], [1, 0.022]];
  const radius = (v) => {
    let i = 1;
    while (i < prof.length - 1 && prof[i][0] < v) i++;
    const t = (v - prof[i - 1][0]) / (prof[i][0] - prof[i - 1][0]);
    return prof[i - 1][1] + (prof[i][1] - prof[i - 1][1]) * t;
  };
  const pt = (j, a, out = 0, dj = 0) => P(a * Math.PI / K, radius((j + dj) / J) + out, y0 + H * (j + dj) / J);
  const v = (p, u, w) => ({ p, uv: atlas(R.scale, u, w) });
  for (let j = 0; j <= J - 2; j++) {
    for (let i = 0; i < K; i++) {
      const a = 2 * i + (j % 2);
      const bot = v(pt(j, a), 0.5, 0), rt = v(pt(j + 1, a + 1), 1, 0.5), lf = v(pt(j + 1, a - 1), 0, 0.5);
      const top = v(pt(j + 2, a), 0.5, 1);
      const tip = v(pt(j + 1, a, 0.0125 - j * 0.0012, 0.34), 0.5, 0.62);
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

export default function make() {
  const material = new THREE.MeshStandardMaterial({ map: makeTexture(), roughness: 0.95, metalness: 0 });

  const low = new Builder();
  basin(low);
  lathe(low, POST, SP, R.post, 14, [1, 2, 5], "post");

  const up = new Builder();
  upperBowl(up);
  lathe(up, STEM, SS, R.stem, 8, [1, 3], "stem");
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
