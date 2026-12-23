import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// A rolled closed-cell foam sleeping mat, strapped, lying along X.
// Everything below is in millimetres until the meshes are scaled to metres.

const N = 13;            // sides of the roll
const S = N - 3;         // where the outer layer leaves the roll
const T = 10;            // foam thickness
const END = 80;          // angle of the free edge, degrees from +Z toward +Y
const L = 550;
const TEX = 1024;

// texture regions [x, y, w, h] in canvas pixels
const R_OUT = [0, 0, 680, 680];
const R_CAP = [[682, 0, 340, 340], [682, 342, 340, 340]];   // left end, right end
const R_IN = [0, 690, 680, 150];
const R_UNDER = [0, 848, 680, 90];
const R_EDGE = [0, 946, 680, 28];
const R_STRAP = [692, 694, 320, 56];
const R_BUCKLE = [692, 762, 120, 90];
const CAP_S = 1.52, CAP_OFF = 6;   // px per mm on the ends; axis sits left of centre

// ---------- cross-sections ----------
const ang = i => (END + i * 360 / N) * Math.PI / 180;
const polar = (r, i) => [r * Math.cos(ang(i)), r * Math.sin(ang(i))];   // [z, y] from the axis

// x, radius of the roll, lift of the free layer at S+1, S+2, tip
const RINGS = [
  { x: -275, R: 86, lift: [2, 6, 12] },
  { x: -182, R: 89, lift: [1.6, 4.5, 10] },
  { x: -151, R: 80, cy: 86, lift: [0.8, 1.4, 2.2] },
  { x: -125, R: 80, cy: 86, lift: [0.8, 1.4, 2.2] },
  { x: -94, R: 88, lift: [1.6, 4.5, 10] },
  { x: 62, R: 89, lift: [3, 9, 17] },
  { x: 275, R: 95, loose: [[94, 36], [79, 80], [101, 69]] },
];

function section(ring) {
  const base = i => ring.R - T + T * i / N;
  const P = [], Q = [], U = [];
  for (let i = 0; i <= S; i++) P[i] = polar(base(i), i);
  for (let k = 1; k <= 3; k++) P[S + k] = ring.loose ? ring.loose[k - 1].slice() : polar(base(S + k) + ring.lift[k - 1], S + k);
  Q[S] = polar(base(S) - T, S);
  for (let i = S + 1; i <= N; i++) {
    // inner face: one thickness inside the free layer, mitred at the bend
    const nrm = (a, b) => { const tz = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tz, ty); return [ty / l, -tz / l]; };
    const n0 = nrm(P[i - 1], P[i]), n1 = i < N ? nrm(P[i], P[i + 1]) : n0;
    let mz = n0[0] + n1[0], my = n0[1] + n1[1]; const ml = Math.hypot(mz, my); mz /= ml; my /= ml;
    const k = T / Math.max(0.72, mz * n0[0] + my * n0[1]);
    Q[i] = [P[i][0] - mz * k, P[i][1] - my * k];
  }
  U[0] = Q[S];
  U[1] = polar(base(S + 1.5) - T, S + 1.5);
  U[2] = P[0];
  const cy = (ring.cy ?? ring.R) - 2;
  return { x: ring.x, R: ring.R, cy, P, Q, U };
}
const SEC = RINGS.map(section);
// crumbs gone from the rims: a few corners of each end sit a little in or short
const NICKS = [{ 2: [3, 5], 6: [0, 4], 9: [4, 0], 12: [2, 6] }, { 1: [4, 3], 5: [2, 6], 8: [0, 5], 11: [3, 0] }];
[0, 1].forEach(side => {
  const s = SEC[side ? SEC.length - 1 : 0];
  for (const [i, [dr, dx]] of Object.entries(NICKS[side])) {
    const p = s.P[i], k = 1 - dr / Math.hypot(p[0], p[1]);
    s.P[i] = [p[0] * k, p[1] * k, (side ? -1 : 1) * dx];
  }
});
const world = (sec, p) => new THREE.Vector3(sec.x + (p[2] ?? 0), Math.max(0, sec.cy + p[1]), p[0]);
const uvr = (r, u, v) => [(r[0] + u * r[2]) / TEX, 1 - (r[1] + v * r[3]) / TEX];

// ---------- geometry helpers ----------
function geo(pos, uv, idx, nor) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  if (idx) g.setIndex(idx);
  if (nor) g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  else g.computeVertexNormals();
  return idx ? g.toNonIndexed() : g;
}

// the bite: [u along the band, v from the free edge back] in the band between two rings
const BITE_BAND = 4;
const BX = x => (x - RINGS[4].x) / (RINGS[5].x - RINGS[4].x);
const BITE = [[BX(-52), 0], [BX(-41), 0.55], [BX(-19), 0.82], [BX(-2), 0.66], [BX(19), 0.88], [BX(41), 0.56], [BX(52), 0]];

// one smooth group of the roll: a strip of the cross-section swept along X
function sweep(pts, region, vs, biteSide) {
  const n = pts(SEC[0]).length, W = SEC.length;
  const pos = [], uv = [], idx = [];
  for (let a = 0; a < W; a++) {
    const p = pts(SEC[a]);
    for (let j = 0; j < n; j++) {
      pos.push(...world(SEC[a], p[j]).toArray());
      uv.push(...uvr(region, (SEC[a].x + L / 2) / L, vs[j]));
    }
  }
  for (let a = 0; a < W - 1; a++) for (let j = 0; j < n - 1; j++) {
    const i0 = a * n + j, i1 = (a + 1) * n + j, i2 = i1 + 1, i3 = i0 + 1;
    idx.push(i0, i1, i2, i0, i2, i3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const nor = Array.from(g.attributes.normal.array);

  if (biteSide) {
    // swap the tip quad of one band for a notched polygon
    const tip = biteSide === "outer" ? n - 1 : 0, back = biteSide === "outer" ? n - 2 : 1;
    const j = Math.min(tip, back);
    idx.splice((BITE_BAND * (n - 1) + j) * 6, 6);
    const poly = [[0, 1], [1, 1], [1, 0], ...BITE.slice().reverse(), [0, 0]];
    const corner = (b, row) => (BITE_BAND + b) * n + row;
    const start = pos.length / 3;
    for (const [u, v] of poly) {
      const w = [[corner(0, tip), (1 - u) * (1 - v)], [corner(1, tip), u * (1 - v)], [corner(0, back), (1 - u) * v], [corner(1, back), u * v]];
      for (const [arr, src, size] of [[pos, pos, 3], [uv, uv, 2], [nor, nor, 3]])
        for (let c = 0; c < size; c++) arr.push(w.reduce((s, [k, f]) => s + src[k * size + c] * f, 0));
    }
    const tris = THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p[0] * 150, p[1] * 40)), []);
    const at = k => new THREE.Vector3().fromArray(pos, (start + k) * 3);
    for (const t of tris) {
      const fn = at(t[1]).sub(at(t[0])).cross(at(t[2]).sub(at(t[0])));
      const want = new THREE.Vector3().fromArray(nor, (start + t[0]) * 3);
      const o = fn.dot(want) > 0 ? t : [t[0], t[2], t[1]];
      idx.push(...o.map(k => start + k));
    }
  }
  return geo(pos, uv, idx, nor);
}

// the cut face along the free edge, following the bite
function freeEdge() {
  const rows = [];
  SEC.forEach((s, a) => {
    rows.push({ x: s.x, o: world(s, s.P[N]), i: world(s, s.Q[N]) });
    if (a === BITE_BAND) {
      const t = SEC[a + 1];
      for (const [u, v] of BITE) {
        const mix = (f, g) => world(s, f).lerp(world(t, g), u);
        rows.push({
          x: s.x + (t.x - s.x) * u,
          o: mix(s.P[N], t.P[N]).lerp(mix(s.P[N - 1], t.P[N - 1]), v),
          i: mix(s.Q[N], t.Q[N]).lerp(mix(s.Q[N - 1], t.Q[N - 1]), v),
        });
      }
    }
  });
  const pos = [], uv = [];
  for (let k = 0; k < rows.length - 1; k++) {
    const a = rows[k], b = rows[k + 1];
    const ua = (a.x + L / 2) / L, ub = (b.x + L / 2) / L;
    const q = [[a.o, ua, 0], [b.o, ub, 0], [b.i, ub, 1], [a.i, ua, 1]];
    for (const m of [0, 1, 2, 0, 2, 3]) { pos.push(...q[m][0].toArray()); uv.push(...uvr(R_EDGE, q[m][1], q[m][2])); }
  }
  return geo(pos, uv);
}

const capPoly = s => [...s.P, ...[N, N - 1, N - 2, S].map(i => s.Q[i]), s.U[1]];
const capPx = (side, p) => {
  const r = R_CAP[side], m = side ? -1 : 1;   // seen from outside, +Z is left on the right-hand end
  return [r[0] + r[2] / 2 + m * (p[0] - CAP_OFF) * CAP_S, r[1] + r[3] / 2 - p[1] * CAP_S];
};
function cap(side) {
  const s = SEC[side ? SEC.length - 1 : 0];
  const poly = capPoly(s);
  const tris = THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p[0], p[1])), []);
  const pos = [], uv = [], nor = [], dir = side ? 1 : -1;
  for (const t of tris) {
    const v = t.map(k => world(s, poly[k]));
    const flip = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).x * dir < 0;
    for (const m of flip ? [0, 2, 1] : [0, 1, 2]) {
      const px = capPx(side, poly[t[m]]);
      pos.push(...v[m].toArray()); uv.push(px[0] / TEX, 1 - px[1] / TEX); nor.push(dir, 0, 0);
    }
  }
  return geo(pos, uv, null, nor);
}

// ---------- straps ----------
function strapBand() {
  const s = SEC[2];
  const loop = s.P.map((p, i) => {
    const r = Math.hypot(p[0], p[1]), k = (r + (i > S ? 2.8 : 2.4)) / r;
    return [p[0] * k, p[1] * k];
  });
  loop.push(loop[0]);
  const pos = [], uv = [], idx = [], n = loop.length;
  [-153, -123].forEach((x, a) => loop.forEach((p, j) => {
    pos.push(x, s.cy + p[1], p[0]);
    uv.push(...uvr(R_STRAP, j / (n - 1), a));
  }));
  for (let j = 0; j < n - 1; j++) idx.push(j, n + j, n + j + 1, j, n + j + 1, j + 1);
  return geo(pos, uv, idx);
}

function buckle() {
  const s = SEC[2], th = 32 * Math.PI / 180;
  const out = new THREE.Vector3(0, Math.sin(th), Math.cos(th)), along = new THREE.Vector3(0, Math.cos(th), -Math.sin(th));
  const side = new THREE.Vector3(1, 0, 0);
  const c = new THREE.Vector3(-138, s.cy, 0).addScaledVector(out, 81);
  const pt = (i, j, k) => c.clone().addScaledVector(side, i * (k ? 17 : 20)).addScaledVector(along, j * (k ? 17 : 21)).addScaledVector(out, k ? 11 : 0);
  const faces = [
    [pt(-1, -1, 1), pt(1, -1, 1), pt(1, 1, 1), pt(-1, 1, 1), 0, 1],
    [pt(-1, -1, 0), pt(1, -1, 0), pt(1, -1, 1), pt(-1, -1, 1), 0.86, 1],
    [pt(1, 1, 0), pt(-1, 1, 0), pt(-1, 1, 1), pt(1, 1, 1), 0.86, 1],
    [pt(1, -1, 0), pt(1, 1, 0), pt(1, 1, 1), pt(1, -1, 1), 0.86, 1],
    [pt(-1, 1, 0), pt(-1, -1, 0), pt(-1, -1, 1), pt(-1, 1, 1), 0.86, 1],
  ];
  const pos = [], uv = [];
  for (const [a, b, d, e, v0, v1] of faces) {
    const q = [[a, 0, v1], [b, 1, v1], [d, 1, v0], [e, 0, v0]];
    for (const m of [0, 1, 2, 0, 2, 3]) { pos.push(...q[m][0].toArray()); uv.push(...uvr(R_BUCKLE, q[m][1], q[m][2])); }
  }
  return geo(pos, uv);
}

// a torn length of webbing: centre points with a width direction, ragged at the end
function tail(path, widths, u0) {
  const pos = [], uv = [], idx = [];
  const n = path.length;
  path.forEach((p, i) => {
    for (const k of [-1, 1]) {
      const c = new THREE.Vector3(...p).addScaledVector(new THREE.Vector3(...widths[i]).normalize(), k * 14);
      if (i === n - 1) {   // torn askew: one corner runs on further than the other
        const d = new THREE.Vector3(...p).sub(new THREE.Vector3(...path[i - 1])).normalize();
        c.addScaledVector(d, k > 0 ? 7 : -6);
      }
      pos.push(c.x, Math.max(0.8, c.y), c.z);
      uv.push(...uvr(R_STRAP, u0 + 0.5 * i / (n - 1), k > 0 ? 1 : 0));
    }
  });
  for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  return geo(pos, uv, idx);
}

function brokenTails() {
  // lies on the faces of the roll, from underneath, then the torn end comes away
  const on = (i, x) => { const R = 92, t = ang(i); return [x, 89 + (R + 1.8) * Math.sin(t), (R + 1.8) * Math.cos(t)]; };
  // the front one still runs up over the loose flap and ends torn, standing off it
  const front = tail(
    [on(8, 134), on(9, 136), on(10, 138), [141, 126, 90.5], [171, 114, 99]],
    [[1, 0, 0], [1, 0, 0], [1, 0, 0], [1, -0.12, 0], [0.35, 1, -0.1]], 0.02);
  const back = tail(
    [on(6, 140), on(5, 140), [116, 56, -90]],
    [[1, 0, 0], [1, 0, 0], [1, 0.4, 0]], 0.42);
  return mergeGeometries([front, back]);
}

// ---------- paint ----------
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.13, y * 2.13) * 0.3 + noise(x * 4.7, y * 4.7) * 0.15;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const GREEN = [86, 93, 61], CUT = [106, 112, 80], PALE = [146, 146, 112], SILVER = [172, 174, 168];
const DIRT = [67, 55, 39], DUST = [128, 114, 88], DARK = [31, 30, 22];

function paint() {
  const color = document.createElement("canvas"), bump = document.createElement("canvas");
  color.width = color.height = bump.width = bump.height = TEX;
  const g = color.getContext("2d", { willReadFrequently: true });
  const img = g.createImageData(TEX, TEX);
  const H = new Float32Array(TEX * TEX);

  const put = (x, y, c, h = 0) => {
    const k = (y * TEX + x) * 4;
    img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
    H[y * TEX + x] = h;
  };
  // fine grain and a slow unevenness on every plain area
  const grain = (c, x, y, amt = 1) => {
    const k = 1 + ((noise(x / 1.7, y / 1.7) - 0.5) * 0.11 + (fbm(x / 90 + 3, y / 90) - 0.5) * 0.17) * amt;
    return [c[0] * k, c[1] * k, c[2] * k];
  };
  const fill = (r, f) => { for (let y = r[1]; y < r[1] + r[3]; y++) for (let x = r[0]; x < r[0] + r[2]; x++) { const [c, h] = f(x - r[0], y - r[1], x, y); put(x, y, c, h); } };

  // ground-in dirt: heaviest under the roll, ragged and soft up the front and back
  const dirtAt = (deg, xm, x, y) => {
    let d = Math.abs(((deg + 90) % 360 + 540) % 360 - 180);   // degrees from the bottom
    d += (fbm(x / 62 + 11, y / 62) - 0.5) * 80 + (fbm(x / 17, y / 17 + 5) - 0.5) * 30;
    d -= smooth(150, 270, Math.abs(xm)) * 16;                  // a bit higher at the ends
    return 1 - smooth(48, 108, d);
  };
  const dirty = (c, a, x, y) => {
    const m = fbm(x / 11 + 40, y / 11);
    let out = mix(c, DIRT, clamp(a * (0.55 + m * 0.75)) * 0.92);
    out = mix(out, DUST, a * smooth(0.52, 0.78, fbm(x / 34 + 9, y / 24 + 2)) * 0.5);
    return mix(out, DARK, a * a * smooth(0.6, 0.8, fbm(x / 6 + 2, y / 9)) * 0.45);
  };

  // outer face (v runs once round the spiral)
  fill(R_OUT, (u, v, x, y) => {
    const i = v / R_OUT[3] * N, deg = END + i * 360 / N, xm = u / R_OUT[2] * L - L / 2;
    let c = grain(GREEN, x, y);
    // a little sun fade over the top
    c = mix(c, [124, 126, 100], smooth(0.2, 1, Math.sin(deg * Math.PI / 180)) * 0.2 * (0.5 + fbm(x / 70, y / 70)));
    const a = dirtAt(deg, xm, x, y);
    c = dirty(c, a, x, y);
    // shade in the step under the free edge
    c = mix(c, DARK, (1 - smooth(0, 16, v)) * 0.45);
    return [c, (noise(x / 2.2, y / 2.2) - 0.5) * 0.35];
  });

  // inner side: dirty silver-grey
  fill(R_IN, (u, v, x, y) => {
    let c = grain(SILVER, x, y, 1.1);
    c = mix(c, [184, 185, 178], smooth(0.55, 0.8, fbm(x / 46, y / 20 + 8)) * 0.5);
    const edge = 1 - smooth(0, 70, v + (fbm(x / 30 + 6, y / 30) - 0.5) * 70);   // grime at the free edge
    const endg = 1 - smooth(0, 60, Math.min(u, R_IN[2] - u) + (fbm(x / 24, y / 24) - 0.5) * 60);
    c = mix(c, [101, 89, 66], clamp(Math.max(edge * 0.55, endg) * (0.3 + fbm(x / 9, y / 9))) * 0.65);
    c = mix(c, DARK, smooth(110, 150, v) * 0.5);
    return [c, (noise(x / 2.5, y / 2.5) - 0.5) * 0.3];
  });

  // the layer beneath, seen only in the gap and the bite
  fill(R_UNDER, (u, v, x, y) => {
    const t = v / R_UNDER[3];          // 0 deep where the layer leaves, 1 at the step
    let c = grain([60, 65, 44], x, y);
    c = mix(c, DARK, (1 - smooth(0, 0.55, t)) * 0.8 + 0.18);
    return [c, 0];
  });

  // cut face of the free edge: torn, paler foam
  fill(R_EDGE, (u, v, x, y) => {
    let c = grain(CUT, x, y, 1.6);
    c = mix(c, PALE, smooth(0.38, 0.72, fbm(x / 13, y / 9)) * 0.9);
    c = mix(c, DIRT, smooth(0.55, 0.8, fbm(x / 26 + 4, y / 30)) * 0.6);
    const lip = v / R_EDGE[3];
    if (lip > 0.76) c = mix(c, SILVER, 0.75);
    if (lip < 0.12) c = mix(c, PALE, 0.5);
    return [c, (fbm(x / 4, y / 4) - 0.5) * 1.2];
  });

  // the two ends: a spiral of layers, silver film on the inner side of each
  [0, 1].forEach(side => {
    const s = SEC[side ? SEC.length - 1 : 0], r = R_CAP[side], m = side ? -1 : 1;
    fill(r, (u, v, x, y) => {
      const z = m * (u - r[2] / 2) / CAP_S + CAP_OFF, up = -(v - r[3] / 2) / CAP_S;
      const rad = Math.hypot(z, up), th = Math.atan2(up, z) * 180 / Math.PI;
      const frac = (((th - END) % 360) + 360) % 360 / 360;
      const outer = s.R - T + T * frac;
      const wob = (fbm(x / 38 + side * 7, y / 38) - 0.5) * (side ? 5 : 2.6);
      const depth = outer - rad + wob;              // mm in from the outer face
      const p = ((depth % T) + T) % T;              // mm into this layer
      const layer = Math.floor(depth / T);
      let c = grain(CUT, x, y, 1.2), h = 1;
      c = mix(c, GREEN, hash(layer + 20, side) * 0.5);
      if (rad > outer - T * 6.6) {
        const gapW = side ? 2.3 + fbm(x / 25, y / 25 + 3) * 2.4 : 1.8;
        // film just outside the gap on the inner face of the layer
        c = mix(c, SILVER, smooth(T - gapW - 3.3, T - gapW - 2.2, p) * (0.8 + fbm(x / 9, y / 9) * 0.2));
        const gap = depth > 1.5 ? smooth(T - gapW - 0.5, T - gapW + 0.4, p) * (1 - smooth(T - 0.3, T, p)) : 0;
        c = mix(c, DARK, gap * 0.92);
        h = 1 - gap + Math.sin(clamp(p / (T - gapW)) * Math.PI) * 0.25;
      }
      const hole = 1 - smooth(13, 17, rad + wob);
      c = mix(c, DARK, hole * 0.95); h -= hole * 1.5;
      const a = dirtAt(th, m * 275, x, y) * smooth(10, 70, rad);
      c = dirty(c, a * 0.9, x, y);
      return [c, h];
    });
  });

  // webbing and buckle
  fill(R_STRAP, (u, v, x, y) => {
    let c = grain([52, 49, 36], x, y, 1.3);
    c = mix(c, [82, 76, 56], ((u + v) % 4 < 2 ? 0.28 : 0) + smooth(0.55, 0.8, fbm(x / 30, y / 20)) * 0.3);
    const rib = v < 6 || v > R_STRAP[3] - 7;
    if (rib) c = mix(c, DARK, 0.45);
    if ((v > 8 && v < 11) || (v > R_STRAP[3] - 12 && v < R_STRAP[3] - 9)) c = mix(c, [110, 102, 76], u % 9 < 6 ? 0.55 : 0);
    return [c, (u % 4 < 2 ? 0.25 : 0) - (rib ? 0.5 : 0)];
  });
  fill(R_BUCKLE, (u, v, x, y) => {
    let c = grain([40, 40, 36], x, y), h = 0;
    const w = R_BUCKLE[2], ht = R_BUCKLE[3];
    const rim = Math.min(u, w - u, v, ht - v);
    c = mix(c, [112, 108, 92], (1 - smooth(0, 9, rim)) * 0.55);
    const slot = Math.max(Math.abs(u - w / 2) - w * 0.27, Math.abs(v - ht * 0.3) - 6);
    const slot2 = Math.max(Math.abs(u - w / 2) - w * 0.27, Math.abs(v - ht * 0.68) - 10);
    const s = 1 - smooth(-1, 2, Math.min(slot, slot2));
    c = mix(c, [14, 14, 11], s); h -= s;
    c = mix(c, DUST, smooth(0.55, 0.8, fbm(x / 14, y / 14)) * 0.3);
    return [c, h];
  });
  g.putImageData(img, 0, 0);

  // the free layer's cut face on each end, painted where it really is
  [0, 1].forEach(side => {
    const s = SEC[side ? SEC.length - 1 : 0];
    const P = [S, S + 1, S + 2, N].map(i => capPx(side, s.P[i])), Q = [S, S + 1, S + 2, N].map(i => capPx(side, s.Q[i]));
    g.save();
    g.beginPath();
    [...P, ...Q.slice().reverse()].forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
    g.closePath(); g.clip();
    const r = R_CAP[side];
    const lay = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
    g.fillStyle = lay(CUT, 1); g.fillRect(...r);
    for (let k = 0; k < 2600; k++) {
      g.fillStyle = lay(rnd() < 0.5 ? PALE : DIRT, 0.05 + rnd() * 0.16);
      g.beginPath(); g.arc(r[0] + rnd() * r[2], r[1] + rnd() * r[3], 0.8 + rnd() * 1.8, 0, 7); g.fill();
    }
    g.lineJoin = "round";
    g.strokeStyle = lay(SILVER, 0.95); g.lineWidth = 9;
    g.beginPath(); Q.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
    g.strokeStyle = lay(GREEN, 0.9); g.lineWidth = 5;
    g.beginPath(); P.forEach((p, k) => k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
    g.restore();
  });

  // crumbs of foam lost along the edges: ragged little pits, in clusters
  const dab = (x, y, r, c, a) => {
    g.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${a})`;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  };
  const pit = (x, y, size) => {
    for (let k = 0; k < 9; k++) {
      const dx = (rnd() - 0.5) * size * 1.7, dy = (rnd() - 0.5) * size * 1.7, rr = size * (0.25 + rnd() * 0.35);
      dab(x + dx, y + dy - 1, rr * 0.8, DARK, 0.34);
      dab(x + dx, y + dy + 1, rr * 0.6, PALE, 0.26);
    }
    const x0 = Math.round(x), y0 = Math.round(y), q = Math.ceil(size);
    for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) {
      const px = x0 + i, py = y0 + j;
      if (px >= 0 && py >= 0 && px < TEX && py < TEX && Math.hypot(i, j) < size) H[py * TEX + px] -= (1 - Math.hypot(i, j) / size) * 2 * rnd();
    }
  };
  g.save(); g.beginPath(); g.rect(...R_OUT); g.clip();
  for (const ux of [0, R_OUT[2]]) {
    for (let c = 0; c < 9; c++) {
      const v0 = rnd() * R_OUT[3], len = 14 + rnd() * 60, big = 4 + rnd() * 6;
      for (let k = 0; k < len / 4; k++) pit(ux + (ux ? -1 : 1) * rnd() * big * 0.8, v0 + rnd() * len, 2 + rnd() * big);
    }
  }
  for (let c = 0; c < 9; c++) {                 // along the free edge
    const u0 = rnd() * R_OUT[2], len = 12 + rnd() * 44;
    for (let k = 0; k < len / 5; k++) pit(u0 + rnd() * len, R_OUT[3] - 2 - rnd() * 4, 2.5 + rnd() * 6);
  }
  g.restore();
  // and round the rim of each end
  [0, 1].forEach(side => {
    const s = SEC[side ? SEC.length - 1 : 0];
    g.save(); g.beginPath(); g.rect(...R_CAP[side]); g.clip();
    for (let c = 0; c < 8; c++) {
      const i0 = rnd() * (N - 1), len = 0.3 + rnd() * 0.9;
      for (let k = 0; k < len * 9; k++) {
        const i = Math.min(N, i0 + rnd() * len), a = Math.floor(Math.min(i, N - 1)), f = i - a;
        const p = [s.P[a][0] + (s.P[a + 1][0] - s.P[a][0]) * f, s.P[a][1] + (s.P[a + 1][1] - s.P[a][1]) * f];
        const q = capPx(side, [p[0] * 0.985, p[1] * 0.985]);
        pit(q[0], q[1], 2 + rnd() * 5);
      }
    }
    g.restore();
  });

  // normal map from the height field
  const bg = bump.getContext("2d");
  const nm = bg.createImageData(TEX, TEX);
  const at = (x, y) => H[clamp(y, 0, TEX - 1) * TEX + clamp(x, 0, TEX - 1)];
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const dx = (at(x + 2, y) - at(x - 2, y)) * 0.42, dy = (at(x, y + 2) - at(x, y - 2)) * 0.42;
    const l = Math.hypot(dx, dy, 1), k = (y * TEX + x) * 4;
    nm.data[k] = 128 - 127 * dx / l; nm.data[k + 1] = 128 + 127 * dy / l; nm.data[k + 2] = 128 + 127 / l; nm.data[k + 3] = 255;
  }
  bg.putImageData(nm, 0, 0);

  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(bump);
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

export default function make() {
  seed = 7;
  const { map, normalMap } = paint();
  const foam = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.93, metalness: 0, name: "foam" });
  const web = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.82, metalness: 0, side: THREE.DoubleSide, name: "webbing" });

  const outerV = Array.from({ length: N + 1 }, (_, i) => i / N);
  const roll = mergeGeometries([
    sweep(s => s.P, R_OUT, outerV, "outer"),
    freeEdge(),
    sweep(s => [N, N - 1, N - 2, S].map(i => s.Q[i]), R_IN, [0, 0.36, 0.7, 1], "inner"),
    sweep(s => s.U, R_UNDER, [0, 0.5, 1]),
    cap(0), cap(1),
  ]);

  const group = new THREE.Group();
  group.name = "sleeping mat";
  const add = (name, g, m) => {
    g.scale(0.001, 0.001, 0.001);
    const mesh = new THREE.Mesh(g, m);
    mesh.name = name; mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  };
  add("roll", roll, foam);
  add("strap", mergeGeometries([strapBand(), buckle()]), web);
  add("broken strap", brokenTails(), web);
  return group;
}
