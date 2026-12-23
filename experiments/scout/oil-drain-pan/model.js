import * as THREE from "three";

// Old oil drain pan: round shallow plastic basin, rolled rim, pinched spout (+Z),
// two flat hand grips (±X), one crack at the +X grip.

const DEG = Math.PI / 180;
const TEX = 1024;
const S = 1190; // texture px per metre on the walls and rim
const HALF = 696; // px width of half a turn

// angles in degrees, 0 = front (+Z), 90 = +X
const WALL = [0, 22, 45, 68, 90, 112, 135, 158, 180, 202, 225, 248, 270, 292, 315, 338];
const TOP = [0, 3.2, 13, 28, 50, 72, 77, 103, 108, 130, 155, 180, 205, 230, 252, 257, 283, 288, 310, 332, 347, 356.8];
const CRACK = [90.5, 93.5, 96.5];
const LIP = [...TOP, ...CRACK].sort((a, b) => a - b);

const near = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const warp = (a) => 0.0058 * Math.sin(2 * a * DEG + 0.5) + 0.0022 * Math.sin(3 * a * DEG + 2.2);

function ringPoint(ring, a) {
  const spout = near(a, 0) < 4, throat = !spout && near(a, 0) < 15;
  const grip = Math.abs(near(a, 90) - 13) < 1 || Math.abs(near(a, 270) - 13) < 1 || near(a, 90) < 12;
  let r, y, k = 1; // k = how much of the warp it takes
  if (ring === "A") { r = 0.153; y = 0; k = 0; }
  if (ring === "F") { r = 0.141; y = 0.011; k = 0; }
  if (ring === "B") { r = spout ? 0.203 : 0.1835; y = spout ? 0.102 : 0.108; k = 0.5; }
  if (ring === "C") { r = spout ? 0.238 : throat ? 0.205 : 0.199; y = spout ? 0.103 : 0.108; }
  if (ring === "D") { r = spout ? 0.240 : throat ? 0.206 : 0.200; y = spout ? 0.113 : 0.125; }
  if (ring === "E") { r = spout ? 0.224 : throat ? 0.186 : 0.180; y = spout ? 0.108 : 0.128; }
  let flatX = null;
  if (grip) {
    // flat tab: straight outer edge at |x| = 0.216
    if (ring === "C" || ring === "D") flatX = 0.216;
    if (ring === "D") y = 0.126;
    if (ring === "C") y = 0.111;
  }
  let x = r * Math.sin(a * DEG), z = r * Math.cos(a * DEG);
  if (flatX !== null) {
    x = Math.sign(x) * flatX;
    z = flatX / Math.abs(Math.tan(a * DEG)) * Math.sign(Math.cos(a * DEG));
    if (!isFinite(z) || near(a, 90) < 0.1 || near(a, 270) < 0.1) z = 0;
  }
  y += warp(a) * k;
  // the crack: a nick in the grip's edge, and the far side of it has sagged
  if (ring === "C" || ring === "D" || ring === "B") {
    if (a === 93.5) { x -= 0.022; y -= 0.006; z -= 0.002; }
    if (ring !== "B") {
      if (a === 96.5) y -= 0.0075;
      if (a === 103) y -= 0.0065;
      if (a === 90.5) y += 0.001;
    }
  }
  if (ring === "E" && a === 103) y -= 0.0025;
  return new THREE.Vector3(x, y, z);
}

// ---------- noise ----------
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return L(
    L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
    L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (p, f, s = 0) =>
  0.55 * noise(p.x * f + s, p.y * f, p.z * f) +
  0.3 * noise(p.x * f * 2.3, p.y * f * 2.3 + s, p.z * f * 2.3) +
  0.15 * noise(p.x * f * 5.1, p.y * f * 5.1, p.z * f * 5.1 + s);
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; };
const shade = (c, k) => { c[0] *= k; c[1] *= k; c[2] *= k; };

// ---------- paint ----------
const BASE = [55, 56, 59];
const OIL = [34, 21, 10];
const OILTHIN = [68, 43, 20];
const DUST = [112, 98, 77];

// dried runs down the outside: angle (deg), half width (m), lowest height, strength
const RUNS = [
  [-1.5, 0.0085, 0.006, 1.0], [5.5, 0.0045, 0.052, 0.95], [-8.5, 0.0055, 0.038, 0.9],
  [13, 0.0035, 0.07, 0.85], [-19, 0.0032, 0.062, 0.8],
];

// height of the oil's tide line up the inner wall
const tide = (a, p) => 0.057 + 0.01 * Math.sin(a * DEG - 2.2) + 0.026 * (fbm(p, 21, 3) - 0.5) + 0.011 * (fbm(p, 75, 9) - 0.5);

function paint(p, surf, a, ex) {
  const c = BASE.slice();
  // slow unevenness and fine grain
  const slow = fbm(p, 14, 11) - 0.5;
  shade(c, 1 + slow * 0.2 + (noise(p.x * 620, p.y * 620, p.z * 620) - 0.5) * 0.11);
  mix(c, [82, 80, 77], smooth(0.5, 0.8, fbm(p, 9, 41)) * 0.34); // sun-faded patches
  const r = Math.hypot(p.x, p.z);
  const da = ((a + 180) % 360) - 180; // signed from the spout

  // oil with soft ragged thick and thin parts
  const oilAt = (amt) => {
    const t = fbm(p, 26, 5);
    const col = OIL.slice();
    mix(col, OILTHIN, smooth(0.4, 0.68, t));
    shade(col, 0.93 + 0.14 * noise(p.x * 260, p.y * 260, p.z * 260));
    mix(c, col, clamp(amt));
  };

  if (surf === "floor" || surf === "inner") {
    const h = tide(a, p);
    if (surf === "floor") {
      oilAt(0.96);
      // dust settled in it, more toward the back and edges
      const d = smooth(0.46, 0.74, fbm(p, 19, 23) + 0.12 * smooth(0.07, 0.14, r) - 0.06 * (p.z / 0.14));
      mix(c, DUST, d * 0.52 * (0.55 + 0.9 * noise(p.x * 300, 0, p.z * 300)));
      // a darker pool where the last of it dried
      const pool = smooth(0.075, 0.035, Math.hypot(p.x + 0.025, p.z - 0.04) + 0.05 * (fbm(p, 28, 31) - 0.5));
      mix(c, [24, 15, 8], pool * 0.82);
      const rim = Math.hypot(p.x + 0.025, p.z - 0.04) + 0.05 * (fbm(p, 28, 31) - 0.5);
      mix(c, [110, 80, 46], smooth(0.012, 0, Math.abs(rim - 0.07)) * 0.4 * fbm(p, 40, 2));
      // grit: a few crumbs of different sizes, gathered in drifts, not sprinkled evenly
      const drift = smooth(0.48, 0.7, fbm(p, 24, 57) + 0.1 * smooth(0.08, 0.14, r));
      for (const [g, keep, seed] of [[150, 0.86, 3], [330, 0.9, 8]]) {
        const jx = p.x * g + (noise(p.z * 90, seed, 0) - 0.5) * 1.6, jz = p.z * g + (noise(p.x * 90, seed, 4) - 0.5) * 1.6;
        const gx = Math.floor(jx), gz = Math.floor(jz);
        if (hash(gx, seed, gz) < 1 - (1 - keep) * 2.6 * drift) continue;
        const size = 0.18 + 0.32 * hash(gx, seed + 1, gz);
        const k = smooth(size, size * 0.3, Math.hypot(jx - gx - 0.5, jz - gz - 0.5) + 0.25 * (noise(p.x * 800, 0, p.z * 800) - 0.5));
        mix(c, hash(gx, seed + 2, gz) > 0.4 ? [134, 118, 92] : [14, 10, 7], k * 0.75);
      }
    } else {
      const d = h - p.y; // positive below the tide
      oilAt(smooth(-0.002, 0.003, d) * (0.62 + 0.34 * smooth(0.012, 0.045, d)));
      // thicker crust where the oil stood, broken along its length
      const w = 0.001 + 0.009 * smooth(0.3, 0.75, fbm(p, 38, 8));
      mix(c, [34, 21, 9], smooth(w, 0, Math.abs(d - 0.002)) * (0.45 + 0.55 * smooth(0.3, 0.6, fbm(p, 24, 61))));
      mix(c, [66, 45, 25], smooth(0.012, 0, Math.abs(d + 0.004)) * 0.6 * smooth(0.4, 0.7, fbm(p, 55, 4)));
      // fainter older line above
      mix(c, [70, 46, 24], smooth(0.004, 0, Math.abs(p.y - h - 0.02 - 0.008 * (fbm(p, 30, 71) - 0.5))) * 0.5 * smooth(0.42, 0.66, fbm(p, 15, 13)));
      // dust caught in the corner
      mix(c, DUST, smooth(0.03, 0.011, p.y) * smooth(0.4, 0.75, fbm(p, 34, 19)) * 0.6);
      shade(c, 0.82 + 0.18 * smooth(0.011, 0.045, p.y));
    }
  }

  // oil poured out through the spout: inner channel, lip and its sides
  const arc = da * DEG * 0.215;
  if ((surf === "inner" || surf === "rim") && Math.abs(da) < 26) {
    const w = 0.02 + 0.016 * smooth(0.13, 0.04, p.y) + 0.012 * (fbm(p, 40, 77) - 0.5);
    const k = smooth(w, w * 0.15, Math.abs(arc + 0.012 * (fbm(p, 45, 2) - 0.5))) * (0.55 + 0.7 * smooth(0.3, 0.65, fbm(p, 55, 66)));
    const streak = 0.55 + 0.6 * noise(arc * 260, p.y * 25, r * 25);
    mix(c, OILTHIN, k * 0.75 * clamp(streak));
    mix(c, OIL, k * clamp((streak - 0.55) * 1.8) * 0.9);
  }

  // dried runs over the lip and down the outside
  if ((surf === "outer" || surf === "under" || surf === "rim") && Math.abs(da) < 28) {
    for (const [ra, w, low, str] of RUNS) {
      const wob = 0.008 * (noise(p.y * 34, ra, 1) - 0.5);
      const s = (da - ra) * DEG * (r > 0.1 ? r : 0.2) + wob;
      const ragged = 1.4 * w * (0.7 + 0.7 * noise(p.y * 90, ra * 3, 5)) + 0.0025 * (noise(p.x * 300, p.y * 300, p.z * 300) - 0.5);
      let body = smooth(ragged, ragged * 0.45, Math.abs(s)) * smooth(low - 0.004, low + 0.012, p.y);
      const bead = smooth(w * 1.15, w * 0.4, Math.hypot(s, (p.y - low - 0.005) * 0.7));
      if (surf === "rim") body *= 0.9;
      const k = clamp(Math.max(body * (0.72 + 0.28 * smooth(low + 0.05, low, p.y)), bead)) * str;
      mix(c, OILTHIN, k * 0.95);
      mix(c, OIL, k * clamp(smooth(ragged * 0.7, 0, Math.abs(s)) * 0.7 + bead * 0.6));
    }
    // smeared film under the lip
    const film = smooth(0.075, 0.108, p.y) * smooth(0.075, 0.015, Math.abs(arc) + 0.04 * (fbm(p, 30, 88) - 0.5));
    mix(c, [58, 38, 19], film * 0.72);
  }

  if (surf === "rim") {
    // moulded edges: faded highlight on the crown of the roll, soft line inboard
    mix(c, [126, 124, 119], smooth(0.0045, 0, Math.abs(ex.fromD)) * 0.5 * (0.5 + fbm(p, 35, 15)));
    mix(c, [110, 108, 103], smooth(0.0032, 0, ex.toE) * 0.4);
    // hand grips: a sunk pad with raised ridges
    for (const [ga, sx] of [[90, 1], [270, -1]]) {
      if (near(a, ga) > 16) continue;
      const u = p.z, v = p.x * sx; // along the grip, out from the centre
      const du = Math.abs(u) - 0.033, dv = Math.abs(v - 0.1975) - 0.0105;
      const sd = Math.hypot(Math.max(du, 0), Math.max(dv, 0)) + Math.min(Math.max(du, dv), 0) - 0.002;
      if (sd < 0) shade(c, 0.78);
      if (Math.abs(sd) < 0.0022) shade(c, v < 0.1975 ? 0.62 : 1.38);
      if (sd < -0.002) {
        const t = ((u + 0.0335) / 0.0134) % 1;
        if (t > 0.18 && t < 0.45) shade(c, 1.62);
        else if (t >= 0.45 && t < 0.72) shade(c, 0.62);
      }
      // grime from hands
      mix(c, [52, 37, 23], smooth(0.5, 0.8, fbm(p, 48, 29)) * 0.45 * smooth(0.05, 0.02, Math.abs(u)));
    }
  }

  if (surf === "outer") {
    shade(c, 0.86 + 0.14 * smooth(0.108, 0.09, p.y)); // shadow under the rim
    // settled dirt around the foot
    const foot = smooth(0.042, 0.004, p.y + 0.03 * (fbm(p, 32, 37) - 0.5));
    mix(c, [112, 95, 73], foot * (0.3 + 0.45 * smooth(0.35, 0.7, fbm(p, 55, 39))));
    // moulding parting step near the foot
    mix(c, [108, 107, 103], smooth(0.0022, 0, Math.abs(p.y - 0.016)) * 0.5);
    mix(c, [34, 34, 35], smooth(0.0022, 0, Math.abs(p.y - 0.0128)) * 0.5);
  }
  if (surf === "under") shade(c, 0.78);

  // the crack
  if (ex.crack !== null) {
    const { d, len, t } = ex.crack;
    const w = (0.0038 * Math.max(0, 1 - t) + 0.0004) * (0.75 + 0.5 * noise(t * 9, 0, 2));
    if (t < len) {
      mix(c, [128, 124, 116], smooth(0.0022, 0, Math.abs(d - w - 0.0012)) * 0.55 * Math.max(0, 1 - t));
      mix(c, [9, 8, 7], smooth(w, w * 0.5, Math.abs(d)));
    }
  }
  return c;
}

export default function make() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d");

  const rings = {};
  const ring = (name, angles, id = name) => {
    const list = angles.map((a) => ({ a, p: ringPoint(name, a) }));
    list.push({ a: 360, p: list[0].p });
    rings[id] = list;
    return list;
  };
  ring("A", WALL); ring("B", WALL); ring("F", WALL);
  ring("C", LIP); ring("D", LIP); ring("E", TOP);

  const tris = []; // {v:[{p,a,ex}], surf, group}
  const stitch = (lo, hi, surf, group, flip) => {
    let i = 0, j = 0;
    while (i < lo.length - 1 || j < hi.length - 1) {
      const takeLo = j >= hi.length - 1 || (i < lo.length - 1 && lo[i + 1].a <= hi[j + 1].a);
      let t;
      if (takeLo) { t = [lo[i], lo[i + 1], hi[j]]; i++; }
      else { t = [lo[i], hi[j + 1], hi[j]]; j++; }
      if (flip) t = [t[0], t[2], t[1]];
      tris.push({ v: t, surf, group });
    }
  };

  // v coordinate: length up the profile, per vertex
  const at = (list, a) => {
    let i = 0;
    while (i < list.length - 2 && list[i + 1].a < a) i++;
    const s = list[i], e = list[i + 1];
    return s.p.clone().lerp(e.p, clamp((a - s.a) / (e.a - s.a)));
  };
  const dist = (names, a) => {
    let d = 0;
    for (let k = 1; k < names.length; k++) d += at(rings[names[k - 1]], a).distanceTo(at(rings[names[k]], a));
    return d;
  };
  const withV = (name, chain) => rings[name].map((q) => ({ ...q, len: dist(chain, q.a) }));

  stitch(withV("A", ["A"]), withV("B", ["A", "B"]), "outer", "wall", false);
  stitch(withV("B", ["A", "B"]), withV("C", ["A", "B", "C"]), "under", "under", false);
  stitch(withV("C", ["C"]), withV("D", ["C", "D"]), "rim", "roll", false);
  stitch(withV("D", ["C", "D"]), withV("E", ["C", "D", "E"]), "rim", "roll", false);
  stitch(withV("F", ["F"]), withV("E", ["F", "E"]), "inner", "roll", true);
  const cap = (name, surf, flip) => {
    const l = rings[name].slice(0, -1);
    for (let i = 1; i < l.length - 1; i++) {
      const t = [l[0], l[i], l[i + 1]];
      tris.push({ v: flip ? [t[0], t[2], t[1]] : t, surf, group: surf });
    }
  };
  cap("F", "floor", false);
  cap("A", "bottom", true);

  // smooth normals inside a group, hard edges between groups
  const sums = new Map();
  const key = (t, q) => `${t.group}:${q.p.x.toFixed(5)},${q.p.y.toFixed(5)},${q.p.z.toFixed(5)}`;
  for (const t of tris) {
    const [a, b, c] = t.v.map((q) => q.p);
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    t.v.forEach((q, i) => {
      const o = t.v[(i + 1) % 3].p, s = t.v[(i + 2) % 3].p;
      const w = o.clone().sub(q.p).angleTo(s.clone().sub(q.p));
      const k = key(t, q);
      if (!sums.has(k)) sums.set(k, new THREE.Vector3());
      sums.get(k).addScaledVector(n, w);
    });
  }

  // UV layout in pixels: half-turn strips at the left, floor and underside discs at the right
  const rows = { // top pixel of each strip's lower edge (v = 0 sits here)
    outer: [182, 612], rim: [268, 698], inner: [426, 856],
  };
  const DISC = { floor: [861, 164, 1090], bottom: [861, 500, 1040] };
  const uvOf = (t, q, half) => {
    if (DISC[t.surf]) {
      const [cx, cy, s] = DISC[t.surf];
      return [cx + q.p.x * s, cy + (t.surf === "floor" ? q.p.z : -q.p.z) * s];
    }
    const row = t.surf === "under" ? "outer" : t.surf;
    return [2 + ((q.a - half * 180) / 180) * HALF, rows[row][half] - q.len * S];
  };

  const pos = [], nor = [], uv = [];
  const img = ctx.createImageData(TEX, TEX);
  const done = new Uint8Array(TEX * TEX);

  // crack path on the +X grip, running from the nick inward and down the wall
  const crackAt = (p, surf) => {
    if (p.x < 0.1 || Math.abs(p.z + 0.012) > 0.07) return null;
    const jag = (s) => 0.013 * (noise(s * 55, 3.3, 0) - 0.5) + 0.005 * (noise(s * 150, 1.1, 0) - 0.5) + 0.0015 * (noise(s * 600, 5, 0) - 0.5);
    let t, z0, len = 1, d;
    const nick = ringPoint("D", 93.5);
    if (surf === "rim" || surf === "inner") {
      // t runs 0 at the outer edge to 1 where it dies out on the inner wall
      const run = surf === "rim" ? Math.max(0, nick.x - p.x) : (nick.x - 0.180) + Math.max(0, 0.124 - p.y);
      t = run / 0.078; z0 = nick.z - 0.016 * t + jag(run);
      d = p.z - z0;
    } else if (surf === "under" || surf === "outer") {
      const run = Math.max(0, 0.118 - p.y);
      t = run / 0.075; z0 = nick.z - 0.006 * t + jag(run + 0.3);
      d = p.z - z0; len = 0.7;
    } else return null;
    return { d, t, len };
  };

  const tmpP = new THREE.Vector3();
  for (const t of tris) {
    const half = (t.v[0].a + t.v[1].a + t.v[2].a) / 3 >= 180 ? 1 : 0;
    const uvs = t.v.map((q) => uvOf(t, q, half));
    t.v.forEach((q, i) => {
      pos.push(q.p.x, q.p.y, q.p.z);
      const n = sums.get(key(t, q)).clone().normalize();
      nor.push(n.x, n.y, n.z);
      uv.push(uvs[i][0] / TEX, 1 - uvs[i][1] / TEX);
    });
    // paint this triangle's texels from their places on the model
    const [[x0, y0], [x1, y1], [x2, y2]] = uvs;
    const det = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
    if (Math.abs(det) < 1e-6) continue;
    const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2))), maxX = Math.min(TEX - 1, Math.ceil(Math.max(x0, x1, x2)));
    const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2))), maxY = Math.min(TEX - 1, Math.ceil(Math.max(y0, y1, y2)));
    const [P0, P1, P2] = t.v.map((q) => q.p);
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const w0 = ((y1 - y2) * (x + 0.5 - x2) + (x2 - x1) * (y + 0.5 - y2)) / det;
      const w1 = ((y2 - y0) * (x + 0.5 - x2) + (x0 - x2) * (y + 0.5 - y2)) / det;
      const w2 = 1 - w0 - w1;
      if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) continue;
      tmpP.set(0, 0, 0).addScaledVector(P0, w0).addScaledVector(P1, w1).addScaledVector(P2, w2);
      let a = (Math.atan2(tmpP.x, tmpP.z) / DEG + 360) % 360;
      const ex = { crack: crackAt(tmpP, t.surf), fromD: 1, toE: 1 };
      if (t.surf === "rim") {
        const v = w0 * t.v[0].len + w1 * t.v[1].len + w2 * t.v[2].len;
        ex.fromD = v - dist(["C", "D"], a);
        ex.toE = dist(["C", "D", "E"], a) - v;
      }
      const col = paint(tmpP, t.surf, a, ex);
      const o = (y * TEX + x) * 4;
      img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
      done[y * TEX + x] = 1;
    }
  }

  // bleed the edges so no seams show
  for (let pass = 0; pass < 4; pass++) {
    const was = done.slice();
    for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
      const i = y * TEX + x;
      if (was[i]) continue;
      for (const j of [x > 0 ? i - 1 : -1, x < TEX - 1 ? i + 1 : -1, i - TEX, i + TEX]) {
        if (j >= 0 && j < TEX * TEX && was[j]) {
          for (let k = 0; k < 4; k++) img.data[i * 4 + k] = img.data[j * 4 + k];
          done[i] = 1;
          break;
        }
      }
    }
  }
  for (let i = 0; i < TEX * TEX; i++) if (!done[i]) img.data.set([BASE[0], BASE[1], BASE[2], 255], i * 4);
  ctx.putImageData(img, 0, 0);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.58, metalness: 0 }));
  mesh.name = "pan";
  const g = new THREE.Group();
  g.name = "oil_drain_pan";
  g.add(mesh);
  return g;
}
