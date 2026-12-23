import * as THREE from "three";

// A lump of furnace slag, about 220 x 170 x 120 mm.
// Flow toward +X: rope skin on top, the broken side faces +Z with one long scoop.

const S = 512; // texture size

// ---------- noise ----------
const hash = (x, y, z) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return lerp(
    lerp(lerp(c(0, 0, 0), c(1, 0, 0), u), lerp(c(0, 1, 0), c(1, 1, 0), u), v),
    lerp(lerp(c(0, 0, 1), c(1, 0, 1), u), lerp(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
}
// noise at a feature size in metres
const nz = (p, size, o = 0) => noise(p.x / size + o, p.y / size + o * 1.7, p.z / size - o);

// ---------- shape ----------
// Seven sections along the flow. Each runs from the front foot, up the break,
// over the skin and down the back.
//          x      footZ  edge z,y      scoop y  up     down   depth   T1 z,y         T2 z,y          T3 z,y          BM z,y          backZ
const COLS = [
  [-0.110,  0.040,  0.030, 0.058,  0.026, 0.004, 0.003, 0.001,  0.008, 0.072,  -0.018, 0.070,  -0.040, 0.052,  -0.050, 0.026,  -0.036],
  [-0.082,  0.074,  0.050, 0.096,  0.030, 0.021, 0.010, 0.013,  0.022, 0.108,  -0.016, 0.109,  -0.054, 0.086,  -0.074, 0.042,  -0.062],
  [-0.044,  0.085,  0.058, 0.095,  0.036, 0.032, 0.017, 0.028,  0.028, 0.107,  -0.014, 0.106,  -0.057, 0.082,  -0.081, 0.038,  -0.070],
  [-0.008,  0.083,  0.050, 0.108,  0.044, 0.037, 0.019, 0.034,  0.020, 0.120,  -0.022, 0.119,  -0.062, 0.092,  -0.085, 0.046,  -0.074],
  [ 0.030,  0.080,  0.052, 0.094,  0.050, 0.031, 0.019, 0.029,  0.022, 0.103,  -0.018, 0.102,  -0.057, 0.076,  -0.078, 0.036,  -0.068],
  [ 0.072,  0.063,  0.040, 0.084,  0.054, 0.017, 0.012, 0.013,  0.014, 0.092,  -0.016, 0.089,  -0.044, 0.064,  -0.061, 0.030,  -0.050],
  [ 0.110,  0.032,  0.022, 0.044,  0.028, 0.004, 0.004, 0.000,  0.006, 0.051,  -0.010, 0.049,  -0.024, 0.036,  -0.031, 0.018,  -0.022],
];
const bow = (z) => 0.022 * (1 - Math.min(1, (z / 0.075) ** 2)); // ropes arc downstream

function buildVerts() {
  return COLS.map(([x, fz, ez, ey, sy, up, dn, d, z1, y1, z2, y2, z3, y3, zm, ym, bz], i) => {
    const line = (y) => lerp(fz, ez, y / ey);
    const V = (z, y, bent = 0) => new THREE.Vector3(x + (i > 0 && i < 6 ? (bow(z) - 0.011) * bent : 0), y, z);
    const a = sy - dn, b = sy + up;
    return [
      V(fz, 0),
      V(line(a) + 0.003, a),
      V(line(sy) - d, sy),
      V(line(b) + 0.004, b),
      V(ez, ey, 0.4),
      V(z1, y1, 1),
      V(z2, y2, 1),
      V(z3, y3, 0.5),
      V(zm, ym),
      V(bz, 0),
    ];
  });
}

// ---------- texture islands: [axisU, axisV, u0, v0, pxPerM U, pxPerM V, x, y] ----------
const ISL = {
  brk:    (p) => [4 + (p.x + 0.12) * 1400, 4 + (0.125 - p.y) * 1560],
  top:    (p) => [4 + (p.x + 0.12) * 1400, 208 + (p.z + 0.09) * 1500],
  back:   (p) => [346 + (0.11 - p.y) * 1300, 4 + (p.x + 0.12) * 1150],
  left:   (p) => [346 + (p.z + 0.06) * 1250, 290 + (0.075 - p.y) * 1250],
  right:  (p) => [346 + (0.05 - p.z) * 1250, 394 + (0.06 - p.y) * 1250],
  bottom: (p) => [4 + (p.x + 0.12) * 1400, 470 + (p.z + 0.09) * 220],
};

function buildFaces(V) {
  const tris = []; // {p:[3], isl, group, kind}
  const add = (a, b, c, isl, group, kind) => tris.push({ p: [a, b, c], isl, group, kind });
  const rowInfo = [
    ["brk", "lower", "break"], ["brk", "scoop", "scoop"], ["brk", "scoop", "scoop"], ["brk", "upper", "break"],
    ["top", "skin", "skin"], ["top", "skin", "skin"], ["top", "skin", "skin"],
    ["back", "skin", "skin"], ["back", "skin", "skin"],
  ];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) {
    const a = V[i][j], b = V[i + 1][j], c = V[i + 1][j + 1], d = V[i][j + 1];
    const [isl, g, k] = rowInfo[j];
    if (a.distanceTo(c) <= b.distanceTo(d)) { add(a, b, c, isl, g, k); add(a, c, d, isl, g, k); }
    else { add(a, b, d, isl, g, k); add(b, c, d, isl, g, k); }
  }
  const cap = (col, isl, dir) => {
    const flat = col.map((v) => new THREE.Vector2(v.z, v.y));
    for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) {
      let [a, b, c] = t.map((n) => col[n]);
      const nx = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).x;
      if (nx * dir < 0) [b, c] = [c, b];
      add(a, b, c, isl, "skin", "skin");
    }
  };
  cap(V[0], "left", -1);
  cap(V[6], "right", 1);
  const ring = [...V.map((c) => c[0]), ...V.map((c) => c[9]).reverse()];
  const flat = ring.map((v) => new THREE.Vector2(v.x, v.z));
  for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) {
    let [a, b, c] = t.map((n) => ring[n]);
    const ny = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).y;
    if (ny > 0) [b, c] = [c, b];
    add(a, b, c, "bottom", "bottom", "bottom");
  }
  return tris;
}

// ---------- paint ----------
// ropes: [position along the flow, half width, height] - uneven on purpose
const ROPES = [
  [-0.083, 0.016, 1.0], [-0.058, 0.010, 0.7], [-0.038, 0.0105, 0.6], [-0.010, 0.018, 1.0],
  [0.015, 0.008, 0.6], [0.034, 0.012, 0.85], [0.052, 0.007, 0.45], [0.071, 0.0135, 0.9], [0.091, 0.008, 0.5],
];
function ropes(p) {
  const s = p.x - bow(p.z) + 0.011 + 0.004 * nz(p, 0.035, 3) + 0.0014 * nz(p, 0.011, 5);
  const fat = 1.04 + 0.14 * nz(p, 0.026, 7);
  let h = 0, k = 0;
  for (const [c, w, a] of ROPES) {
    const t = (s - c) / (w * fat);
    if (Math.abs(t) >= 1) continue;
    const arch = 1 - t * t;
    h = Math.max(h, a * w * 0.42 * arch);
    k = Math.max(k, arch);
  }
  // the skin goes slack and plain toward the back and the toe
  const fade = smooth(-0.070, -0.026, p.z + 0.018 * nz(p, 0.03, 9)) * (1 - 0.55 * smooth(0.05, 0.095, p.x));
  return { h: h * fade, k, cover: fade };
}

function makeBubbles(tris) {
  // place on the break by casting along z
  const ray = new THREE.Ray(), hit = new THREE.Vector3();
  const at = (x, y) => {
    ray.origin.set(x, y, 1); ray.direction.set(0, 0, -1);
    for (const t of tris) if (t.isl === "brk" && ray.intersectTriangle(...t.p, false, hit)) return hit.clone();
    return null;
  };
  // [x, y, radius] in mm
  const list = [
    // big ones gathered high on the left
    [-70, 76, 10], [-52, 70, 6], [-57, 84, 4.5], [-39, 81, 8], [-26, 88, 4], [-84, 66, 5], [-73, 62, 3],
    [-20, 97, 6.5], [-8, 91, 3], [-46, 89, 2.5], [-31, 74, 3], [-64, 91, 2.5], [-88, 80, 3.5], [3, 98, 3.5], [-61, 76, 3], [-45, 74, 3.5], [-80, 58, 2.5], [-34, 91, 2.2], [-13, 98, 2.4],
    [-12, 82, 2.2], [-60, 61, 2.4], [-18, 86, 2], [-78, 87, 2.2],
    // a second, looser cluster low in the middle
    [-30, 17, 9], [-13, 13, 5.5], [-45, 11, 4.5], [-16, 25, 3], [2, 17, 7], [15, 11, 3.5], [-56, 18, 3], [-4, 30, 2.5],
    [12, 27, 2.2], [-40, 23, 2.2], [-22, 8, 3], [8, 8, 3.2], [-52, 8, 2.4], [-23, 23, 2.6],
    // a third run on the right, so the whole broken side is frothy
    [11, 91, 5.2], [22, 88, 2.8], [30, 87, 3.6], [44, 83, 2.6], [16, 99, 2.4],
    [31, 16, 7.5], [43, 11, 4], [51, 23, 3.2], [25, 30, 3.6], [38, 31, 2.2], [59, 10, 2.8], [45, 29, 1.8],
    // a few strays
    [52, 74, 4], [60, 69, 2.2], [34, 80, 2.5], [-72, 12, 3.2], [46, 20, 2.6], [-24, 50, 2.4], [38, 63, 1.8],
  ];
  return list.map(([x, y, r]) => ({ c: at(x / 1000, y / 1000), r: r / 1000 })).filter((b) => {
    if (!b.c) return false;
    const [lo, hi] = lips(b.c.x);
    return b.c.y < lo - b.r * 0.9 || b.c.y > hi + b.r * 0.9;
  });
}

const mix = (c, d, t) => [lerp(c[0], d[0], t), lerp(c[1], d[1], t), lerp(c[2], d[2], t)];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// height of the scoop's two lips at a place along the lump
function lips(x) {
  let i = 0;
  while (i < 5 && x > COLS[i + 1][0]) i++;
  const a = COLS[i], b = COLS[i + 1], t = clamp((x - a[0]) / (b[0] - a[0]));
  const sy = lerp(a[4], b[4], t);
  return [sy - lerp(a[6], b[6], t), sy + lerp(a[5], b[5], t)];
}
const wob = (p) => 1 + 0.16 * nz(p, 0.007, 41);
// height in metres, for the normal map
function height(p, kind, bubbles) {
  const rough = kind === "skin" || kind === "bottom" ? 1 : 0.3; // glass stays smoother
  let h = rough * (0.00035 * nz(p, 0.012, 21) + 0.00012 * nz(p, 0.0045, 22));
  if (kind === "skin") {
    const r = ropes(p);
    h += r.h + r.cover * 0.0005 * nz(p, 0.0065, 23);
  } else if (kind !== "bottom") {
    for (const b of bubbles) {
      const d = p.distanceTo(b.c) * wob(p);
      if (d < b.r) h -= b.r * 0.34 * (1 - (d / b.r) ** 2);
    }
    if (kind === "scoop") h += ripple(p) * 0.0005;
  }
  return h;
}
// shell-like ripples spreading from where the piece was struck off, below and to the right
const HIT = new THREE.Vector3(0.052, -0.012, 0.06);
function ripple(p) {
  const d = p.distanceTo(HIT) + 0.006 * nz(p, 0.04, 31) + 0.0015 * nz(p, 0.012, 32);
  const R = [0.024, 0.040, 0.054, 0.072, 0.083, 0.104, 0.126, 0.170];
  let i = 0;
  while (i < R.length - 2 && d > R[i + 1]) i++;
  const t = clamp((d - R[i]) / (R[i + 1] - R[i]));
  // each step swells slowly, then drops over a short edge
  const w = (t < 0.8 ? smooth(0, 0.8, t) : 1 - smooth(0.8, 1, t)) * 2 - 1;
  return w * smooth(0.018, 0.034, d) * clamp(0.7 + 0.7 * nz(p, 0.045, 33));
}

function colour(p, kind, bubbles) {
  const slow = nz(p, 0.042, 1) * 0.6 + nz(p, 0.017, 2) * 0.4;
  let c;
  if (kind === "skin" || kind === "bottom") {
    c = mix([46, 47, 50], [54, 50, 48], smooth(-0.3, 0.6, nz(p, 0.06, 4)));
    c = shade(c, 1 + 0.13 * slow);
    if (kind === "skin") {
      const r = ropes(p);
      // dark down in the folds, worn light along the crests
      const fold = 1 - smooth(0.0, 0.62, r.k), crest = smooth(0.55, 1, r.k);
      c = shade(c, 1 + r.cover * (0.2 * crest - 0.52 * fold));
      c = mix(c, [82, 86, 91], r.cover * crest * 0.3);
    }
  } else {
    c = mix([33, 39, 42], [33, 51, 55], smooth(-0.35, 0.55, nz(p, 0.038, 6)));
    c = shade(c, 1 + 0.16 * slow);
    const [lo, hi] = lips(p.x);
    const inScoop = smooth(-0.0016, 0.0016, p.y - lo) * smooth(-0.0016, 0.0016, hi - p.y);
    if (inScoop > 0) {
      const g = smooth(-0.5, 0.5, nz(p, 0.033, 8) + 0.35 * nz(p, 0.011, 9));
      let gl = mix([28, 45, 52], [39, 74, 76], g);
      const w = ripple(p), t = clamp((p.y - lo) / Math.max(0.001, hi - lo));
      gl = shade(gl, 1 + 0.17 * w);
      gl = mix(gl, [82, 122, 121], 0.28 * smooth(0.45, 1, w));
      gl = shade(gl, 1.12 - 0.55 * smooth(0.2, 0.85, t));
      c = mix(c, gl, inScoop);
    }
    // the lower lip is a worn glassy edge, bright here and gone there
    const keen = 1 - smooth(0.0005, 0.0045, Math.abs(p.y - lo));
    c = mix(c, [72, 96, 100], keen * smooth(-0.4, 0.6, nz(p, 0.03, 52)) * 0.55);
    let pit = null, best = 1.3;
    for (const b of bubbles) {
      const d = (p.distanceTo(b.c) * wob(p)) / b.r;
      if (d < best) { best = d; pit = b; }
    }
    if (pit) {
      // lit from above: shadow under the upper lip, a glint on the lower wall
      const v = clamp((p.y - pit.c.y) / pit.r, -1, 1);
      const inside = mix([52, 70, 74], [8, 10, 12], smooth(-0.85, 0.05, v));
      c = mix(c, inside, 1 - smooth(0.76, 1.08, best));
      const lip = smooth(0.85, 1.02, best) * (1 - smooth(1.02, 1.3, best));
      c = mix(c, [74, 94, 98], lip * 0.6 * smooth(0.0, 0.8, -v)); // only the lower lip catches light
    }
  }
  // rust-brown staining, one ragged band round the foot, climbing in two places
  const climb = 0.022 * Math.exp(-(((p.x + 0.07) / 0.03) ** 2)) + 0.019 * Math.exp(-(((p.x - 0.045) / 0.022) ** 2));
  const top = 0.020 + climb + 0.008 * nz(p, 0.028, 11);
  const edge = p.y + 0.0055 * nz(p, 0.009, 12) + 0.0025 * nz(p, 0.0035, 13);
  // underneath, only the side that lay in the wet is stained
  const m = (1 - smooth(top - 0.011, top + 0.008, edge)) * (kind === "bottom" ? smooth(-0.04, 0.05, p.z + 0.03 * nz(p, 0.04, 18)) : 1);
  if (m > 0) {
    let rust = mix([78, 56, 44], [110, 78, 55], smooth(-0.5, 0.6, nz(p, 0.014, 14) + 0.4 * nz(p, 0.005, 15)));
    rust = shade(rust, 1 - 0.14 * smooth(0.35, 0.8, nz(p, 0.0026, 16)));
    const thick = 0.68 + 0.3 * (1 - smooth(0, top, p.y)) + 0.16 * nz(p, 0.008, 17);
    const l = (c[0] + c[1] + c[2]) / 150;
    c = mix(c, shade(rust, clamp(0.55 + 0.45 * l, 0.5, 1.15)), m * clamp(thick));
  }
  c = shade(c, 1 - 0.22 * (1 - smooth(0, 0.01, p.y)));
  return c;
}

function paint(tris, bubbles) {
  const make = () => { const c = document.createElement("canvas"); c.width = c.height = S; return c; };
  const cc = make(), nc = make();
  const cg = cc.getContext("2d"), ng = nc.getContext("2d");
  const ci = cg.createImageData(S, S), ni = ng.createImageData(S, S);
  for (let i = 0; i < S * S; i++) {
    ci.data.set([52, 52, 54, 255], i * 4);
    ni.data.set([128, 128, 255, 255], i * 4);
  }
  const done = new Uint8Array(S * S);
  const P = new THREE.Vector3(), Q = new THREE.Vector3();
  for (const pad of [0, 1]) {
    for (const t of tris) {
      const q = t.p.map(ISL[t.isl]);
      const [[x0, y0], [x1, y1], [x2, y2]] = q;
      const den = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
      if (Math.abs(den) < 1e-6) continue;
      const bary = (x, y) => {
        const a = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / den;
        const b = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / den;
        return [a, b, 1 - a - b];
      };
      const pos = (w, out) => out.set(0, 0, 0).addScaledVector(t.p[0], w[0]).addScaledVector(t.p[1], w[1]).addScaledVector(t.p[2], w[2]);
      // world directions of +u (right) and +v (up the canvas)
      const o = pos(bary(x0, y0), new THREE.Vector3());
      const T = pos(bary(x0 + 1, y0), new THREE.Vector3()).sub(o).normalize();
      const B = pos(bary(x0, y0 - 1), new THREE.Vector3()).sub(o).normalize();
      // distance to each edge in pixels, for the padding ring
      const hgt = [[x1, y1, x2, y2], [x2, y2, x0, y0], [x0, y0, x1, y1]].map(([ax, ay, bx, by]) => Math.abs(den) / Math.hypot(bx - ax, by - ay));
      const m = pad ? 3 : 0;
      const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2) - m)), maxX = Math.min(S - 1, Math.ceil(Math.max(x0, x1, x2) + m));
      const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2) - m)), maxY = Math.min(S - 1, Math.ceil(Math.max(y0, y1, y2) + m));
      for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
        const k = y * S + x;
        if (done[k]) continue;
        const w = bary(x + 0.5, y + 0.5);
        if (w.some((v, n) => v * hgt[n] < (pad ? -3 : -0.001))) continue;
        done[k] = 1;
        pos(w, P);
        let c = colour(P, t.kind, bubbles);
        const grain = 1 + 0.075 * (hash(x, y, 7) - 0.5) + 0.07 * (hash(x >> 1, y >> 1, 8) - 0.5);
        c = shade(c, grain);
        ci.data.set([c[0], c[1], c[2], 255], k * 4);
        const e = 0.0007;
        const d = (dir) => (height(Q.copy(P).addScaledVector(dir, e), t.kind, bubbles) - height(Q.copy(P).addScaledVector(dir, -e), t.kind, bubbles)) / (2 * e);
        const n = new THREE.Vector3(-d(T), -d(B), 1).normalize();
        ni.data.set([n.x * 127.5 + 127.5, n.y * 127.5 + 127.5, n.z * 127.5 + 127.5, 255], k * 4);
      }
    }
  }
  cg.putImageData(ci, 0, 0);
  ng.putImageData(ni, 0, 0);
  const map = new THREE.CanvasTexture(cc), normalMap = new THREE.CanvasTexture(nc);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = normalMap.anisotropy = 8;
  return { map, normalMap };
}

// ---------- mesh ----------
function geometry(tris, pick) {
  // smooth normals within a smoothing group, hard edges between groups
  const key = (t, v) => `${t.group}|${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)}`;
  const sum = new Map();
  for (const t of tris) {
    const [a, b, c] = t.p;
    const fn = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    t.p.forEach((v, i) => {
      const e1 = new THREE.Vector3().subVectors(t.p[(i + 1) % 3], v), e2 = new THREE.Vector3().subVectors(t.p[(i + 2) % 3], v);
      const k = key(t, v);
      if (!sum.has(k)) sum.set(k, new THREE.Vector3());
      sum.get(k).addScaledVector(fn, e1.angleTo(e2)); // angle weighted
    });
  }
  const pos = [], nor = [], uv = [];
  for (const t of tris.filter(pick)) {
    for (const v of t.p) {
      const n = sum.get(key(t, v)).clone().normalize();
      const [x, y] = ISL[t.isl](v);
      pos.push(v.x, v.y, v.z);
      nor.push(n.x, n.y, n.z);
      uv.push(x / S, 1 - y / S);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export default function make() {
  const tris = buildFaces(buildVerts());
  const bubbles = makeBubbles(tris);
  const { map, normalMap } = paint(tris, bubbles);
  const glassy = (t) => t.kind === "scoop"; // the struck face shines most

  const skin = new THREE.Mesh(geometry(tris, (t) => !glassy(t)),
    new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.56, metalness: 0.05 }));
  skin.name = "skin";
  const broken = new THREE.Mesh(geometry(tris, glassy),
    new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.34, metalness: 0.05 }));
  broken.name = "glass";

  const group = new THREE.Group();
  group.name = "slag lump";
  group.add(skin, broken);
  return group;
}
