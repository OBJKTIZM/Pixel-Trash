import * as THREE from "three";

// A heavy curtain fallen from its rail. Heading at -X, hem at +X.
// One continuous sheet: 24 columns across, rows along the length.
const NC = 24;
const ROWS = [0, 0.055, 0.125, 0.215, 0.32, 0.42, 0.52, 0.62, 0.72, 0.80, 0.87, 0.94, 1];
const MORPH = [0, 0, 0, 0.65, 1, 1, 1, 1, 1, 1, 1, 1, 1]; // pleats -> long folds
const PLEAT_H = [0, 0.047, 0.060, 0.064]; // row 0: stitched flat
const PLEAT_W = [0.385, 0.395, 0.43, 0.47];

// four long folds, rows 3..12, all leaning over towards +Z:
// back foot z, width from foot to lip, height, and how it meanders
const FOLDS = [
  { f: [-0.205, -0.232, -0.244, -0.252, -0.250, -0.246, -0.250, -0.258, -0.266, -0.272],
    W: [0.060, 0.070, 0.074, 0.074, 0.072, 0.072, 0.072, 0.072, 0.072, 0.072],
    h: [0.050, 0.064, 0.074, 0.066, 0.056, 0.064, 0.058, 0.044, 0.030, 0.019], sway: [0.010, 9, 2.1] },
  { f: [-0.098, -0.122, -0.134, -0.138, -0.136, -0.134, -0.138, -0.142, -0.146, -0.150],
    W: [0.080, 0.096, 0.104, 0.106, 0.106, 0.102, 0.096, 0.086, 0.078, 0.072],
    h: [0.108, 0.146, 0.166, 0.158, 0.170, 0.154, 0.128, 0.092, 0.050, 0.024], sway: [0.029, 11, -1.9] },
  { f: null, // tucked under the big fold's lip
    W: [0.070, 0.076, 0.080, 0.078, 0.078, 0.078, 0.078, 0.078, 0.078, 0.078],
    h: [0.054, 0.068, 0.072, 0.064, 0.072, 0.066, 0.056, 0.044, 0.030, 0.019], sway: [0.029, 11, -1.9] },
  { f: [0.100, 0.102, 0.110, 0.122, 0.128, 0.124, 0.130, 0.142, 0.150, 0.152],
    W: [0.066, 0.074, 0.078, 0.080, 0.080, 0.078, 0.078, 0.078, 0.078, 0.078],
    h: [0.046, 0.058, 0.062, 0.074, 0.066, 0.074, 0.062, 0.044, 0.030, 0.018], sway: [0.014, 8, 0.4] },
];
const EDGE_L = [-0.235, -0.270, -0.278, -0.285, -0.282, -0.280, -0.284, -0.292, -0.305, -0.312];
const EDGE_R = [0.232, 0.262, 0.270, 0.288, 0.292, 0.284, 0.290, 0.298, 0.308, 0.308];

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

function hemX(c) { return 0.603 + 0.020 * Math.sin(c * 0.40 + 0.9) + 0.011 * Math.sin(c * 0.83 + 2.4); }

// height of the cloth that follows column "from", at position z
function under(pts, from, z) {
  let y = 0;
  for (let c = from; c < NC && c < from + 5; c++) {
    const a = pts[c], b = pts[c + 1];
    if (!a || !b) break;
    if ((z - a[0]) * (z - b[0]) <= 0 && a[0] !== b[0]) y = Math.max(y, lerp(a[1], b[1], (z - a[0]) / (b[0] - a[0])));
  }
  return y;
}

function section(r) {
  const pts = [];
  const m = MORPH[r];
  let pleat = null, fold = null;
  if (m < 1) {
    const H = PLEAT_H[r], W = PLEAT_W[r], p = W / 8;
    pleat = [];
    for (let c = 0; c <= NC; c++) {
      const j = Math.floor(c / 3), k = c % 3;
      const z = -W / 2 + p * (j + [0, 0.27, 0.93][k]);
      let y = k === 0 ? 0 : H * (k === 1 ? 0.84 : 1);
      if (r === 0 && k > 0) y = k === 1 ? 0.004 : 0.008;
      pleat.push([z, y]);
    }
  }
  if (m > 0) {
    const i = r - 3, u = ROWS[r];
    fold = new Array(NC + 1);
    fold[0] = [EDGE_L[i], 0];
    fold[NC] = [EDGE_R[i], 0];
    const foot = (k) => {
      const f = FOLDS[k];
      const z = f.f ? f.f[i] : FOLDS[1].f[i] + FOLDS[1].W[i] - 0.036;
      return z + f.sway[0] * Math.sin(u * f.sway[1] + f.sway[2]) * smooth(0.18, 0.36, u);
    };
    for (let k = 3; k >= 0; k--) { // front first, so each lip can settle on what lies beyond it
      const f = FOLDS[k], z0 = foot(k), W = f.W[i], h = f.h[i];
      const lipZ = z0 + W;
      const rest = k === 3 ? 0 : under(fold, k * 6 + 7, lipZ);
      const lipY = clamp(rest + 0.008, Math.max(0.013, h * 0.24), h * 0.62);
      fold[k * 6 + 1] = [z0, h * 0.04];
      fold[k * 6 + 2] = [z0 + W * 0.13, h * 0.74];
      fold[k * 6 + 3] = [z0 + W * 0.50, h];
      fold[k * 6 + 4] = [lipZ, lipY];
      fold[k * 6 + 5] = [z0 + W * 0.50, Math.min(0.012, lipY * 0.5)];
    }
    for (let k = 1; k < 4; k++) fold[k * 6] = [(fold[k * 6 - 1][0] + fold[k * 6 + 1][0]) / 2, 0];
  }
  for (let c = 0; c <= NC; c++) {
    const a = pleat ? pleat[c] : fold[c], b = fold ? fold[c] : pleat[c];
    pts.push([lerp(a[0], b[0], m), lerp(a[1], b[1], m)]);
  }
  return pts;
}

function buildGrid() {
  const grid = [];
  for (let r = 0; r < ROWS.length; r++) {
    const u = ROWS[r];
    const sec = section(r);
    const row = sec.map(([z, y], c) => {
      let x = -0.572 + u * 1.175;
      if (r === ROWS.length - 1) x = hemX(c);
      else if (r === ROWS.length - 2) x = lerp(x, hemX(c) - 0.070, 0.8);
      else if (r === ROWS.length - 3) x = lerp(x, hemX(c) - 0.150, 0.4);
      // gentle sway of the whole drop, and folds that do not run dead straight
      const sway = 0.008 * Math.sin(u * 6.2 - 0.6) * smooth(0.12, 0.4, u);
      const floor = r >= ROWS.length - 2 ? 0.011 : r === ROWS.length - 3 ? 0.004 : 0;
      const skin = c > 0 && c < NC ? Math.max(0, 0.004 - y * 0.25) : 0;
      return new THREE.Vector3(x, y + floor + skin, z + sway);
    });
    grid.push(row);
  }
  // hem turned under: gives the edge its weight
  grid.push(grid[grid.length - 1].map((p) => new THREE.Vector3(p.x - 0.026, Math.max(0, p.y - 0.012), p.z)));
  return grid;
}

/* ---------- paint ---------- */

function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), sx), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), sx), sy);
}
const fbm = (x, y) => noise(x, y) * 0.57 + noise(x * 2.3 + 17, y * 2.3 + 5) * 0.29 + noise(x * 5.1 + 3, y * 5.1 + 41) * 0.14;
const mix = (col, to, t) => { for (let i = 0; i < 3; i++) col[i] = lerp(col[i], to[i], t); };

function paint(W, H, U, V, ao, grid) {
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext("2d");
  const img = g.createImageData(W, H);
  const d = img.data;
  const MX = 1.215, MY = 1.0; // metres covered by the canvas, roughly

  // lookup: texture x -> row position, texture y -> column position
  const rowAt = new Float32Array(W), colAt = new Float32Array(H);
  for (let x = 0; x < W; x++) {
    const t = (x + 0.5) / W; let r = 0;
    while (r < U.length - 2 && t > U[r + 1]) r++;
    rowAt[x] = r + clamp((t - U[r]) / (U[r + 1] - U[r]));
  }
  for (let y = 0; y < H; y++) {
    const t = (y + 0.5) / H; let c = 0;
    while (c < NC - 1 && t > V[c + 1]) c++;
    colAt[y] = c + clamp((t - V[c]) / (V[c + 1] - V[c]));
  }
  const uOfRow = (rf) => {
    const r = Math.min(Math.floor(rf), ROWS.length - 2);
    return rf >= ROWS.length - 1 ? 1 : lerp(ROWS[r], ROWS[r + 1], rf - r);
  };

  const BASE = [118, 98, 40], PALE = [182, 170, 124], DEEP = [52, 43, 19];
  const DAMP = [42, 34, 18], RIM = [36, 26, 12], DUST = [134, 128, 114], SHADE = [24, 19, 7];
  const bleachPleat = [0.95, 0.7, 1.0, 0.85, 0.6, 1.0, 0.8, 0.9];
  const bleachFold = [0.75, 1.0, 0.55, 0.95];

  // sun-rotted splits along the weave on the two most bleached folds:
  // [column, from u, to u, width in px (about 1 mm), cross threads]
  const slits = [
    [9.34, 0.43, 0.715, 10, [0.502, 0.572, 0.641]],
    [9.72, 0.56, 0.70, 4.5, []],
    [9.10, 0.66, 0.79, 5, []],
    [21.36, 0.49, 0.735, 9, [0.628]],
    [21.08, 0.63, 0.755, 4.5, []],
    [21.14, 0.362, 0.47, 4, []],
  ].map(([c, a, b, w, threads]) => {
    const ci = Math.floor(c);
    return { y: lerp(V[ci], V[ci + 1], c - ci) * H, a, b, w, threads };
  });

  for (let y = 0; y < H; y++) {
    const c = colAt[y], ci = Math.min(NC - 1, Math.floor(c)), cf = c - ci;
    for (let x = 0; x < W; x++) {
      const rf = rowAt[x], ri = Math.min(ao.length - 2, Math.floor(rf)), tf = rf - ri;
      const u = uOfRow(rf);
      const mx = (x / W) * MX, my = (y / H) * MY;
      const shade = lerp(lerp(ao[ri][ci], ao[ri][ci + 1], cf), lerp(ao[ri + 1][ci], ao[ri + 1][ci + 1], cf), tf);

      const col = BASE.slice();
      // slow unevenness
      const slow = fbm(mx * 7, my * 9) - 0.5;
      for (let i = 0; i < 3; i++) col[i] *= 1 + slow * 0.16;

      // sun bleach: long bands on the pleat tops, then on the fold tops
      const wob = (noise(mx * 9, my * 30) - 0.5) * 0.5 + (noise(mx * 40, my * 90) - 0.5) * 0.25;
      const jp = Math.floor(c / 3);
      const bp = (1 - smooth(0.6, 1.05, Math.abs(c - (jp * 3 + 1.6) + wob))) * bleachPleat[Math.min(7, jp)];
      const kf = Math.min(3, Math.floor(c / 6));
      const bf = (1 - smooth(0.3, 1.0, Math.abs(c - (kf * 6 + 3.25) + wob * 0.8))) * bleachFold[kf];
      const tm = smooth(0.14, 0.31, u);
      let bleach = lerp(bp, bf, tm);
      bleach *= 0.86 + 0.28 * noise(mx * 4 + kf * 9, my * 4);
      bleach *= 1 - 0.35 * smooth(0.86, 1, u);
      mix(col, PALE, clamp(bleach) * 0.9);

      // painted depth in the valleys
      mix(col, DEEP, clamp(shade) * 0.72);

      // hard shade under each lip, and on the cloth it lies on
      const lay = smooth(0.17, 0.3, u) * (1 - 0.55 * smooth(0.86, 1, u));
      if (lay > 0) {
        const r2 = Math.min(ri + 1, ROWS.length - 1), t2 = Math.min(1, tf);
        const at = (r, col2) => grid[r][col2];
        const pz = lerp(lerp(at(ri, ci).z, at(ri, ci + 1).z, cf), lerp(at(r2, ci).z, at(r2, ci + 1).z, cf), t2);
        for (let k = 0; k < 4; k++) {
          const lip = k * 6 + 4;
          if (c > lip + 0.12 && c < lip + 1.3) mix(col, SHADE, lay * 0.85 * smooth(0.12, 0.4, c - lip));
          if (c >= lip + 1 && c < lip + 6) {
            const past = pz - lerp(at(ri, lip).z, at(r2, lip).z, t2) + (noise(mx * 30, k) - 0.5) * 0.004;
            const wide = k === 1 ? 0.034 : 0.022;
            if (past < wide) mix(col, SHADE, lay * 0.88 * (1 - smooth(wide * 0.55, wide, past)));
          }
        }
      }

      // a few soft creases fanning out from the pinch below the pleats
      for (const [u0, c0, slope, len] of [[0.19, 6, 0.9, 0.17], [0.20, 12, -0.7, 0.2], [0.21, 18, 0.5, 0.15]]) {
        const s = (u - u0) / len;
        if (s > 0 && s < 1) {
          const off = (c - c0 - slope * s * 3) * 26;
          const k = Math.sin(s * Math.PI) * Math.exp(-off * off / 180) * (off / 9);
          for (let i = 0; i < 3; i++) col[i] *= 1 + k * 0.2;
        }
      }

      // heading tape: a woven band with two rows of stitching
      const mmU = u * 1190; // mm from the heading edge
      if (mmU < 72) {
        mix(col, [138, 125, 82], 0.55);
        const rib = Math.sin(mmU * 0.9) * 4;
        for (let i = 0; i < 3; i++) col[i] += rib;
      }
      for (const line of [8, 70]) {
        const dd = mmU - line;
        if (Math.abs(dd) < 4) {
          const dash = (my * 1000) % 11 < 8 ? 1 : 0.3;
          mix(col, dd < 0.8 ? [66, 55, 32] : [190, 178, 136], (dd < 0.8 ? 0.6 : 0.4) * dash * (1 - Math.abs(dd) / 5));
        }
      }
      // hem: deep folded band, stitched; side hems
      const fromHem = (1 - u) * 1190;
      if (u > 0.87) {
        const hs = fromHem - 85 + (noise(my * 7, 3) - 0.5) * 16;
        if (Math.abs(hs) < 9) mix(col, hs > 0 ? DEEP : PALE, (1 - Math.abs(hs) / 9) * (hs > 0 ? 0.7 : 0.35));
        if (hs < 0) mix(col, DEEP, 0.08);
        if (Math.abs(hs + 9) < 2.2 && (my * 1000) % 12 < 8) mix(col, [185, 170, 120], 0.45);
      }
      const side = Math.min(y, H - 1 - y) * (MY / H) * 1000;
      if (Math.abs(side - 24) < 4) mix(col, side > 24 ? PALE : DEEP, (1 - Math.abs(side - 24) / 4) * 0.45);

      // damp climbing from the hem, higher up some folds, with a dried rim in places
      const vv = y / H;
      const front = 0.805 - 0.17 * Math.exp(-(((vv - 0.66) / 0.14) ** 2)) - 0.09 * Math.exp(-(((vv - 0.2) / 0.11) ** 2))
        + (fbm(my * 13, mx * 3) - 0.5) * 0.17;
      const s = (u - front) * 1.19 + (fbm(mx * 22, my * 22) - 0.5) * 0.075; // metres inside the edge
      if (s > -0.03) {
        const inside = smooth(-0.026, 0.026, s);
        const deep = 0.55 + 0.22 * smooth(0.02, 0.22, s) + (fbm(mx * 14 + 9, my * 14) - 0.5) * 0.32;
        mix(col, DAMP, inside * clamp(deep));
        const rim = Math.exp(-(((s - 0.012) / 0.0085) ** 2)) * smooth(0.46, 0.7, noise(my * 11 + 5, mx * 11));
        mix(col, RIM, rim * 0.48);
      }

      // dust settled along the heading
      const dust = (1 - smooth(0.04, 0.22, u + (fbm(mx * 18, my * 14) - 0.5) * 0.09)) * (0.15 + 1.25 * fbm(mx * 30 + 7, my * 30));
      mix(col, DUST, clamp(dust * (1 - 0.5 * shade)) * 0.82);

      // weave
      const grain = (hash(x, y) - 0.5) * 11 + (noise(x / 1.4, y / 4) - 0.5) * 9 + (noise(x / 4, y / 1.4) - 0.5) * 7;
      for (let i = 0; i < 3; i++) col[i] += grain;

      // rot splits: cut clean through (the colour stays, only the alpha drops)
      let alpha = 255;
      for (const q of slits) {
        const t = (u - q.a) / (q.b - q.a);
        if (t <= 0 || t >= 1) continue;
        const half = (q.w / 2) * Math.pow(Math.sin(t * Math.PI), 0.75) * (0.7 + 0.6 * noise(x / 45, q.y + 5)) + (noise(x / 7, q.y) - 0.5) * 1.2;
        if (Math.abs(y + 0.5 - q.y - (noise(x / 60, q.y) - 0.5) * 2) < half) {
          const thread = q.threads.some((v) => Math.abs(x - v * W - (y - q.y) * 0.25) < 1.4);
          if (!thread) alpha = 30;
        }
      }

      const o = (y * W + x) * 4;
      d[o] = clamp(col[0], 0, 255); d[o + 1] = clamp(col[1], 0, 255); d[o + 2] = clamp(col[2], 0, 255); d[o + 3] = alpha;
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/* ---------- hooks ---------- */

function tube(points, radius, material) {
  const pos = [], idx = [], SIDES = 3;
  const n = points.length;
  let side = null;
  for (let i = 0; i < n; i++) {
    const t = points[Math.min(n - 1, i + 1)].clone().sub(points[Math.max(0, i - 1)]).normalize();
    if (!side) side = new THREE.Vector3(0, 0, 1).addScaledVector(t, -t.z).normalize();
    else side.addScaledVector(t, -side.dot(t)).normalize();
    const up = t.clone().cross(side);
    for (let s = 0; s < SIDES; s++) {
      const a = (s / SIDES) * Math.PI * 2;
      const p = points[i].clone().addScaledVector(side, Math.cos(a) * radius).addScaledVector(up, Math.sin(a) * radius);
      pos.push(p.x, p.y, p.z);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let s = 0; s < SIDES; s++) {
    const a = i * SIDES + s, b = i * SIDES + (s + 1) % SIDES, c = a + SIDES, d = b + SIDES;
    idx.push(a, b, c, b, d, c);
  }
  idx.push(0, 2, 1);
  const e = (n - 1) * SIDES;
  idx.push(e, e + 1, e + 2);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

export default function make() {
  const group = new THREE.Group();
  group.name = "curtain";
  const grid = buildGrid();
  const nr = grid.length;

  // texture coordinates by distance along the cloth
  const U = [0];
  for (let r = 1; r < nr; r++) {
    let s = 0;
    for (let c = 0; c <= NC; c++) s += grid[r][c].distanceTo(grid[r - 1][c]);
    U.push(U[r - 1] + s / (NC + 1));
  }
  const V = [0];
  for (let c = 1; c <= NC; c++) {
    let s = 0;
    for (let r = 0; r < nr - 1; r++) s += grid[r][c].distanceTo(grid[r][c - 1]);
    V.push(V[c - 1] + s / (nr - 1));
  }
  const ul = U[nr - 1], vl = V[NC];
  U.forEach((v, i) => (U[i] = v / ul));
  V.forEach((v, i) => (V[i] = v / vl));

  // how deep in a valley each point lies, painted as shade
  const ao = grid.map((row, r) => row.map((p, c) => {
    let top = p.y;
    for (let k = Math.max(0, c - 3); k <= Math.min(NC, c + 3); k++) top = Math.max(top, row[k].y);
    return clamp((top - p.y) / 0.075) * (r >= nr - 1 ? 0.6 : 1);
  }));

  const pos = [], uv = [], idx = [];
  for (let r = 0; r < nr; r++) for (let c = 0; c <= NC; c++) {
    const p = grid[r][c];
    pos.push(p.x, p.y, p.z);
    uv.push(U[r], 1 - V[c]);
  }
  for (let r = 0; r < nr - 1; r++) for (let c = 0; c < NC; c++) {
    const a = r * (NC + 1) + c, b = a + 1, d = a + NC + 1, e = d + 1;
    if ((r + c) % 2) idx.push(a, b, d, b, e, d);
    else idx.push(a, b, e, a, e, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    map: paint(1024, 1024, U, V, ao, grid), roughness: 0.93, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5,
  }));
  cloth.name = "cloth";
  group.add(cloth);

  const metal = new THREE.MeshStandardMaterial({ color: 0x6e6a60, roughness: 0.38, metalness: 0.6 });
  // three hooks still in the tape, each lying its own way: [column, turn, roll]
  [[4.5, 0.22, 0.15], [13.5, -0.10, 1.25], [19.5, -0.35, -0.5]].forEach(([c, turn, roll], i) => {
    const ci = Math.floor(c), f = c - ci;
    const at = (r) => grid[r][ci].clone().lerp(grid[r][ci + 1], f);
    const edge = at(0), full = at(1);
    const root = edge.clone().lerp(full, 0.65);
    const skin = (x) => lerp(edge.y, full.y, clamp((x - edge.x) / (full.x - edge.x)));
    // local: x along the curtain (towards the heading is negative), y up
    const path = [[0.012, -0.008], [-0.006, 0.008], [-0.046, 0.009], [-0.068, 0.018], [-0.069, 0.042], [-0.042, 0.047]]
      .map(([x, y]) => new THREE.Vector3(x, y, 0));
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(roll, turn, 0, "YXZ"));
    path.forEach((p, k) => {
      if (k > 1) p.sub(path[1]).applyQuaternion(q).add(path[1]);
    });
    path.forEach((p) => {
      p.add(root);
      p.y += skin(p.x) - root.y;
    });
    path.forEach((p) => { p.y = Math.max(p.y, 0.0058); });
    const hook = tube(path, 0.0058, metal);
    hook.name = "hook_" + (i + 1);
    group.add(hook);
  });

  return group;
}
