import * as THREE from "three";

// Used oil-absorbent mat, 450 x 380 mm, built in millimetres on its flat
// (u, v) coordinates; the same coordinates are the UVs, so nothing stretches.
const W = 450, H = 380, TEX = 1024;
const COLS = [-225, -168, -102, -34, 30, 85, 155, 225];
const ROWS = [-190, -155, -100, -35, 60, 125, 190]; // +v is the front (+Z)

// The torn left edge: [v, u], front half ragged, one small piece missing.
const TEAR = [
  [-35, -224], [-6, -214], [20, -219], [38, -209], [50, -178], [73, -188],
  [82, -217], [125, -207], [160, -221], [190, -213],
];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

function hash(x, y) {
  let n = (x * 374761393 + y * 668265263) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(i, j), hash(i + 1, j), sx), lerp(hash(i, j + 1), hash(i + 1, j + 1), sx), sy);
}
const fbm = (x, y) => noise(x, y) * 0.57 + noise(x * 2.1 + 9, y * 2.1 + 5) * 0.29 + noise(x * 4.3 + 3, y * 4.3 + 17) * 0.14;

function tearAt(v) {
  if (v <= TEAR[0][0]) return TEAR[0][1];
  for (let k = 1; k < TEAR.length; k++) {
    const [v0, u0] = TEAR[k - 1], [v1, u1] = TEAR[k];
    if (v <= v1) return lerp(u0, u1, (v - v0) / (v1 - v0));
  }
  return TEAR[TEAR.length - 1][1];
}

// How the sheet slumps: two soft ridges, a lazy ripple, a curled back edge.
function ridge(u, v, ax, ay, bx, by, height, width) {
  const dx = bx - ax, dy = by - ay;
  const t = ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy);
  const d = Math.hypot(u - ax - dx * clamp(t), v - ay - dy * clamp(t));
  return height * Math.exp(-((d / width) ** 2)) * (1 - 0.4 * smooth(0.6, 1.1, t));
}
function place(u, v) {
  let y = Math.max(
    ridge(u, v, -178, -35, 35, -108, 30, 38),
    ridge(u, v, -105, 190, 0, 50, 30, 36),
    ridge(u, v, 75, -175, 170, -15, 25, 40),
    ridge(u, v, 30, 190, 45, 120, 13, 34),
  );
  y += 8 * smooth(0.45, 0.85, noise(u / 85 + 4.2, v / 85 + 1.7));
  let x = u, z = v;
  // back edge curls up and over towards the middle
  const t = clamp((-100 - v) / 90), w = Math.exp(-(((u + 110) / 105) ** 2));
  y = lerp(y, y * 0.4, t * w) + 37 * t ** 1.7 * w;
  z += 30 * t ** 2 * w;
  // right edge lifts a little, the back right corner too
  y += 13 * smooth(150, 225, u) * Math.exp(-(((v + 40) / 70) ** 2));
  y += 19 * smooth(90, 225, u) * smooth(-80, -190, v);
  // crumpling draws the outline in here and there
  x -= 9 * Math.exp(-(((v + 80) / 55) ** 2)) * (u / 225);
  z -= 11 * Math.exp(-(((u - 40) / 70) ** 2)) * smooth(20, 190, v);
  return [x, 2 + y, z];
}

function buildGeometry() {
  const flat = [], pos = [];
  const add = (u, v, p = place(u, v)) => { flat.push([u, v]); pos.push(p); return flat.length - 1; };
  const nx = COLS.length - 1, ny = ROWS.length - 1;
  const id = [];
  for (let j = 0; j <= ny; j++) {
    id[j] = [];
    for (let i = 0; i <= nx; i++) {
      const a = nx - i, b = ny - j;
      if (a + b < 2) continue; // that corner is the folded flap
      let u = COLS[i], v = ROWS[j];
      if (i > 0 && i < nx && j > 0 && j < ny) { // break up the grid
        u += (hash(i, j + 40) - 0.5) * 22;
        v += (hash(i + 70, j) - 0.5) * 20;
      }
      if (a === 1 && b === 1) { u = 155; v = 125; }
      if (i === 0) u = tearAt(v);
      id[j][i] = add(u, v);
    }
  }
  let tris = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = nx - 1 - i, b = ny - 1 - j; // cell counted from the folded corner
    const p = id[j][i], q = id[j][i + 1], r = id[j + 1][i], s = id[j + 1][i + 1];
    if (a === 0 && b === 0) continue;
    if (a + b === 1) { // only the half on the sheet side of the crease
      tris.push([p, r, q]);
      continue;
    }
    // split each cell along the diagonal that bends least
    const d1 = Math.abs(pos[p][1] - pos[s][1]), d2 = Math.abs(pos[q][1] - pos[r][1]);
    if (d1 < d2) tris.push([p, r, s], [p, s, q]);
    else tris.push([p, r, q], [q, r, s]);
  }

  // extra points along the torn edge
  for (let j = 0; j < ny; j++) {
    const a = id[j][0], b = id[j + 1][0];
    const va = flat[a][1], vb = flat[b][1];
    const extra = TEAR.map(([v]) => v).filter((v) => v > va + 8 && v < vb - 8);
    if (!extra.length) continue;
    const k = tris.findIndex((t) => t.includes(a) && t.includes(b));
    const c = tris[k].find((n) => n !== a && n !== b);
    const chain = [a, ...extra.map((v) => add(tearAt(v), v)), b];
    tris.splice(k, 1);
    for (let m = 0; m < chain.length - 1; m++) tris.push([c, chain[m], chain[m + 1]]);
  }

  // height of the sheet under a plan point, so the flap rests on it
  const sheet = tris.slice();
  const under = (x, z) => {
    for (const [a, b, c] of sheet) {
      const A = pos[a], B = pos[b], C = pos[c];
      const d = (B[2] - C[2]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[2] - C[2]);
      const l1 = ((B[2] - C[2]) * (x - C[0]) + (C[0] - B[0]) * (z - C[2])) / d;
      const l2 = ((C[2] - A[2]) * (x - C[0]) + (A[0] - C[0]) * (z - C[2])) / d;
      const l3 = 1 - l1 - l2;
      if (l1 >= -0.001 && l2 >= -0.001 && l3 >= -0.001) return l1 * A[1] + l2 * B[1] + l3 * C[1];
    }
    return 2;
  };

  // the folded corner: a rounded roll, then back over the top of the sheet
  const crease = [id[ny][nx - 2], id[ny - 1][nx - 1], id[ny - 2][nx]];
  const corner = [W / 2, H / 2];
  const [p0, p2] = [flat[crease[0]], flat[crease[2]]];
  const len = Math.hypot(p2[0] - p0[0], p2[1] - p0[1]);
  let n = [-(p2[1] - p0[1]) / len, (p2[0] - p0[0]) / len];
  if ((corner[0] - p0[0]) * n[0] + (corner[1] - p0[1]) * n[1] < 0) n = [-n[0], -n[1]];
  const dist = (q) => (q[0] - p0[0]) * n[0] + (q[1] - p0[1]) * n[1];
  const D = dist(corner);
  const fold = (q, lift, side) => {
    const s = dist(q);
    const foot = [q[0] - n[0] * s, q[1] - n[1] * s];
    const base = place(foot[0], foot[1]);
    const off = side === "apex" ? 11 : side === "top" ? -2 : -(s - 24);
    const x = base[0] + n[0] * off, z = base[2] + n[1] * off;
    const y = side === "apex" ? base[1] + lift : Math.max(under(x, z), side === "top" ? base[1] : 2) + lift;
    return [x, y, z];
  };
  const ends = [[], []]; // the flap's two free edges, for its shade
  const rowsDef = [[12, 13, "apex"], [27, 25, "top"], [60, [10, 17, 23], "over"]];
  let prev = crease;
  for (const [s, lift, side] of rowsDef) {
    const row = crease.map((c, k) => {
      const f = flat[c];
      const q = [f[0] + (corner[0] - f[0]) * (s / D), f[1] + (corner[1] - f[1]) * (s / D)];
      return add(q[0], q[1], fold(q, Array.isArray(lift) ? lift[k] : lift, side));
    });
    for (let k = 0; k < 2; k++) {
      // same winding as the sheet: it is one surface carried over the fold
      tris.push([prev[k], prev[k + 1], row[k]], [prev[k + 1], row[k + 1], row[k]]);
    }
    prev = row;
    ends[0].push(pos[row[0]]);
    ends[1].push(pos[row[2]]);
  }
  const tip = add(corner[0], corner[1], fold(corner, 31, "over"));
  tris.push([prev[0], prev[1], tip], [prev[1], prev[2], tip]);
  const edge = [pos[crease[0]], ...ends[0], pos[tip], ...ends[1].reverse(), pos[crease[2]]].map((p) => [p[0], p[2]]);

  // face every triangle the same way as the flat sheet (up, in u, v)
  for (const t of tris) {
    const [a, b, c] = t.map((i) => flat[i]);
    if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) [t[1], t[2]] = [t[2], t[1]];
  }

  // centre on the origin
  const xs = pos.map((p) => p[0]), zs = pos.map((p) => p[2]), ys = pos.map((p) => p[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const low = Math.min(...ys) - 2;

  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos.flatMap((p) => [(p[0] - cx) / 1000, (p[1] - low) / 1000, (p[2] - cz) / 1000]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(flat.flatMap(([u, v]) => [(u + W / 2) / W, 1 - (v + H / 2) / H]), 2));
  g.setIndex(tris.flat());
  g.computeVertexNormals();
  return { geometry: g, edge };
}

// Ultrasonic bond dimples on a diamond lattice; returns 0..1 depth.
const PITCH_U = 34, PITCH_V = 30;
function dimple(u, v) {
  const row = Math.round(v / (PITCH_V / 2));
  let best = 9;
  for (let r = row - 1; r <= row + 1; r++) {
    const shift = (r & 1) * PITCH_U / 2;
    const cu = Math.round((u - shift) / PITCH_U) * PITCH_U + shift;
    best = Math.min(best, Math.hypot((u - cu) / 7.5, (v - r * PITCH_V / 2) / 5.5));
  }
  return 1 - smooth(0.25, 1.15, best);
}
// shallow pressed channels joining the dimples into diamonds
function quilt(u, v) {
  const a = u / PITCH_U + v / PITCH_V, b = u / PITCH_U - v / PITCH_V;
  const d = Math.min(Math.abs(a - Math.round(a)), Math.abs(b - Math.round(b)));
  return 1 - smooth(0.02, 0.17, d);
}

// Boot sole print, partly off the right edge: a soft grime shape with heavy
// cross bars, side lugs and a heel, broken up so it never reads as printed.
function tread(u, v) {
  const c = Math.cos(0.5), s = Math.sin(0.5);
  const du = u - 170, dv = v + 52;
  const x = du * c + dv * s + (noise(u / 14, v / 14) - 0.5) * 7;
  const y = -du * s + dv * c + (noise(u / 14 + 9, v / 14) - 0.5) * 7; // along the sole
  const waist = 13 * Math.exp(-(((y - 30) / 24) ** 2));
  const sole = Math.hypot(x / (50 - waist), y / 112);
  const mask = 1 - smooth(0.82, 1.1, sole + (fbm(u / 17, v / 17) - 0.5) * 0.45);
  if (mask <= 0) return 0;
  const block = (lo, hi) => smooth(lo - 4, lo + 3, y) * (1 - smooth(hi - 3, hi + 4, y));
  let lug = 0;
  for (const [lo, hi, half] of [[-98, -82, 30], [-72, -55, 27], [-44, -28, 29], [-16, -2, 24], [50, 68, 33], [78, 95, 26]]) {
    const bent = y - (x / 40) ** 2 * (y < 20 ? 7 : -6);
    const bar = smooth(lo - 3, lo + 3, bent) * (1 - smooth(hi - 3, hi + 3, bent));
    lug = Math.max(lug, bar * (1 - smooth(half - 8, half, Math.abs(x))));
  }
  const side = smooth(33, 39, Math.abs(x)) * smooth(0.2, 0.5, Math.sin(y / 4.6) * 0.5 + 0.5) * block(-85, 90);
  lug = Math.max(lug, side * 0.8) * (1 - block(14, 40));
  const patchy = smooth(0.15, 0.55, fbm(u / 34 + 2, v / 34 + 30));
  return mask * (lug * 0.75 + 0.3) * (0.6 + 0.4 * patchy);
}

// Soft shade on the sheet just under the free edge of the folded corner.
function flapShade(u, v, edge) {
  if ((u - 85) * 130 + (v - 190) * 140 >= 0) return 0; // beyond the crease line
  let d = 1e9;
  for (let k = 1; k < edge.length; k++) {
    const [ax, ay] = edge[k - 1], dx = edge[k][0] - ax, dy = edge[k][1] - ay;
    const t = clamp(((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy));
    d = Math.min(d, Math.hypot(u - ax - dx * t, v - ay - dy * t));
  }
  return 1 - smooth(0, 11, d);
}

function paint(flapEdge) {
  const color = document.createElement("canvas"), normal = document.createElement("canvas");
  color.width = color.height = normal.width = normal.height = TEX;
  const cg = color.getContext("2d"), ng = normal.getContext("2d");
  const ci = cg.createImageData(TEX, TEX), ni = ng.createImageData(TEX, TEX);
  const height = new Float32Array(TEX * TEX);

  const mix = (c, to, a) => { for (let k = 0; k < 3; k++) c[k] = lerp(c[k], to[k], a); };

  for (let py = 0; py < TEX; py++) for (let px = 0; px < TEX; px++) {
    const u = (px + 0.5) / TEX * W - W / 2, v = (py + 0.5) / TEX * H - H / 2;
    const dp = dimple(u, v), ql = quilt(u, v);
    const felt = noise(px / 2.3, py / 2.3) - 0.5, fibre = noise(px / 7 + 11, py / 2) + noise(px / 2, py / 7 + 31) - 1;
    const slow = fbm(u / 95 + 2, v / 95 + 7) - 0.5;
    const c = [158, 157, 150];
    const shade = 1 + felt * 0.09 + fibre * 0.045 + slow * 0.17 - dp * 0.075 - ql * 0.015
      + (dimple(u, v - 3.5) - dp) * 0.065; // light lower lip, dark upper
    for (let k = 0; k < 3; k++) c[k] *= shade;

    // the oil: a warped pool with a paler halo that wicked further
    const wu = u + (fbm(u / 48, v / 48) - 0.5) * 72, wv = v + (fbm(u / 48 + 31, v / 48 + 13) - 0.5) * 72;
    const fine = (fbm(u / 11 + 5, v / 11) - 0.5);
    const lobe = (cu, cv, ru, rv) => Math.hypot((wu - cu) / ru, (wv - cv) / rv);
    let d = Math.min(lobe(-55, 8, 88, 72), lobe(2, 42, 56, 45), lobe(-92, -28, 46, 40));
    d += fine * 0.2;
    const halo = 1 - smooth(1.3, 1.62, d + (noise(u / 6, v / 6) - 0.5) * 0.12);
    mix(c, [134 * shade, 111 * shade, 77 * shade], halo * (0.5 + 0.16 * smooth(1.25, 1.5, d) + dp * 0.12));
    const soak = 1 - smooth(0.82, 1.22, d);
    mix(c, [88 + felt * 16, 61 + felt * 12, 37 + felt * 9], soak * 0.94);
    const core = 1 - smooth(0.35, 1.02, d + (fbm(u / 24 + 40, v / 24) - 0.5) * 0.55);
    const k0 = shade * (1 + slow * 0.3);
    mix(c, [34 * k0, 26 * k0, 19 * k0], core * 0.93);
    // a few drips that landed apart from the pool
    for (const [du, dv, r] of [[62, -38, 13], [86, -22, 6], [-150, 62, 8], [44, 108, 5]]) {
      const q = Math.hypot(u - du, v - dv) / r + fine * 0.8;
      mix(c, [112, 88, 58], (1 - smooth(1, 2, q)) * 0.45);
      mix(c, [46, 34, 23], (1 - smooth(0.55, 1.15, q)) * 0.9);
    }

    const boot = tread(u, v) * (0.75 + 0.5 * noise(u / 3.5, v / 3.5));
    mix(c, [68, 60, 49], clamp(boot * 0.86));

    const hang = flapShade(u, v, flapEdge) * 0.11;
    for (let k = 0; k < 3; k++) c[k] *= 1 - hang;

    // frayed, torn edge: alpha cuts loose fibres past the mesh outline
    let alpha = 255;
    const edge = tearAt(v);
    if (v > -38) {
      const inset = u - edge;
      const rag = 1.2 + noise(v / 6.5, 3) * 6 + noise(v / 2.2, u / 14) * 4;
      const on = smooth(-38, -20, v);
      if (inset < rag * on) alpha = 0;
      const fray = (1 - smooth(rag, rag + 9, inset)) * on;
      mix(c, [182, 180, 170], fray * (core > 0.3 ? 0.08 : 0.35) * (0.4 + noise(u / 7, v / 1.6)));
    }
    // the cut factory edge catches a little shade, so the mat has thickness
    const rim = Math.min(W / 2 - u, H / 2 - Math.abs(v), u + W / 2);
    const thick = 1 - smooth(1, 5, rim);
    for (let k = 0; k < 3; k++) c[k] *= 1 - thick * 0.16;

    const at = (py * TEX + px) * 4;
    ci.data[at] = c[0]; ci.data[at + 1] = c[1]; ci.data[at + 2] = c[2]; ci.data[at + 3] = alpha;
    // height in mm
    height[py * TEX + px] = -dp * 2.1 - ql * 0.55 + felt * 0.35 + fibre * 0.18 + (fbm(u / 30, v / 30) - 0.5) * 1.6;
  }

  const sx = W / TEX * 2, sy = H / TEX * 2;
  for (let py = 0; py < TEX; py++) for (let px = 0; px < TEX; px++) {
    const h = (x, y) => height[clamp(y, 0, TEX - 1) * TEX + clamp(x, 0, TEX - 1)];
    const gx = (h(px + 1, py) - h(px - 1, py)) / sx, gy = (h(px, py + 1) - h(px, py - 1)) / sy;
    const l = Math.hypot(gx, gy, 1), at = (py * TEX + px) * 4;
    ni.data[at] = (-gx / l) * 127.5 + 127.5;
    ni.data[at + 1] = (gy / l) * 127.5 + 127.5;
    ni.data[at + 2] = (1 / l) * 127.5 + 127.5;
    ni.data[at + 3] = 255;
  }
  cg.putImageData(ci, 0, 0);
  ng.putImageData(ni, 0, 0);

  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(normal);
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

export default function make() {
  const { geometry, edge } = buildGeometry();
  const { map, normalMap } = paint(edge);
  const material = new THREE.MeshStandardMaterial({
    map, normalMap, roughness: 0.9, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5,
  });
  const pad = new THREE.Mesh(geometry, material);
  pad.name = "pad";
  pad.castShadow = pad.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "absorbent pad";
  group.add(pad);
  return group;
}
