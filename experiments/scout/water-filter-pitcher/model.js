import * as THREE from "three";

// A water filter pitcher left standing until the lid broke. Length along X (spout +X, handle -X).
const S = 1024;                      // texture size
const N = 16;                        // sides of the jug
const CX = 0.018;                    // middle of the jug (the handle takes the other end)
const FILTER_X = 0.035;              // filter cylinder
const FLOOR_EDGE = 0.188, FLOOR_SEAT = 0.170;

// atlas: [x, y, w, h] in canvas pixels
const R = {
  body: [0, 0, 1024, 480],
  lid: [4, 488, 392, 340],
  skirt: [4, 838, 392, 50],
  base: [4, 896, 196, 124],
  cart: [404, 488, 360, 240],
  cap: [772, 488, 244, 244],
  floor: [404, 740, 300, 220],
  handle: [724, 740, 296, 280],
};
const uvIn = (r, s, t) => [(r[0] + s * r[2]) / S, 1 - (r[1] + t * r[3]) / S];

/* ---------- shape ---------- */
function ringPoint(i, y, a, b, spout = 0, lift = 0) {
  const t = (i / N) * Math.PI * 2;
  const c = Math.cos(t), s = Math.sin(t), e = 2 / 2.7;
  let x = CX + a * Math.sign(c) * Math.abs(c) ** e;
  const z = b * Math.sign(s) * Math.abs(s) ** e;
  const k = i % N;
  const near = Math.min(k, N - k);             // 0 at the spout
  const w = near === 0 ? 1 : near === 1 ? 0.46 : 0;
  x += spout * w;
  return new THREE.Vector3(x, y + lift * w, z);
}
// jug profile rings: [y, halfLength, halfWidth, spout, lift]
const P = [
  [0.000, 0.0690, 0.0440, 0, 0],
  [0.008, 0.0735, 0.0475, 0, 0],
  [FLOOR_EDGE, 0.0805, 0.0535, 0, 0],
  [0.238, 0.0825, 0.0550, 0.020, 0.004],
  [0.2445, 0.0850, 0.0565, 0.024, 0.006],
];
// column 0 of the grid is the back (behind the handle), so the seam hides there
const rings = P.map(([y, a, b, sp, li]) =>
  Array.from({ length: N + 1 }, (_, j) => ringPoint(j + N / 2, y, a, b, sp, li)));

const around = (() => {
  const r = rings[2], L = [0];
  for (let j = 1; j <= N; j++) L.push(L[j - 1] + r[j].distanceTo(r[j - 1]));
  return L.map((l) => l / L[N]);
})();

function geo(pos, uv, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// a grid of rows of points; closed rows get their seam normals joined
function grid(rows, uvs, closed, flip) {
  const pos = [], uv = [], idx = [], n = rows[0].length;
  rows.forEach((row, i) => row.forEach((p, j) => { pos.push(p.x, p.y, p.z); uv.push(...uvs(i, j)); }));
  for (let i = 0; i < rows.length - 1; i++)
    for (let j = 0; j < n - 1; j++) {
      const a = i * n + j, b = a + 1, c = a + n, d = c + 1;
      if (flip) idx.push(a, b, c, b, d, c);
      else idx.push(a, c, b, b, c, d);
    }
  const g = geo(pos, uv, idx);
  if (closed) {
    const nm = g.attributes.normal, v = new THREE.Vector3(), w = new THREE.Vector3();
    for (let i = 0; i < rows.length; i++) {
      v.fromBufferAttribute(nm, i * n); w.fromBufferAttribute(nm, i * n + n - 1);
      v.add(w).normalize();
      nm.setXYZ(i * n, v.x, v.y, v.z); nm.setXYZ(i * n + n - 1, v.x, v.y, v.z);
    }
  }
  return g;
}
// flat polygon, no centre point
function poly(points, uvf, up) {
  const pos = [], uv = [], idx = [];
  points.forEach((p) => { pos.push(p.x, p.y, p.z); uv.push(...uvf(p)); });
  const tris = THREE.ShapeUtils.triangulateShape(points.map((p) => new THREE.Vector2(p.x, p.z)), []);
  const A = new THREE.Vector3(), B = new THREE.Vector3();
  for (const [i, j, k] of tris) {
    A.subVectors(points[j], points[i]); B.subVectors(points[k], points[i]);
    if ((A.cross(B).y > 0) === up) idx.push(i, j, k);
    else idx.push(i, k, j);
  }
  return geo(pos, uv, idx);
}
// outward winding check for a closed-ish shell: flip if normals point at the middle
function outward(g, centre) {
  const p = g.attributes.position, n = g.attributes.normal;
  const v = new THREE.Vector3(), m = new THREE.Vector3();
  let d = 0;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); m.fromBufferAttribute(n, i);
    d += m.dot(v.sub(centre(v)));
  }
  if (d < 0) {
    const ix = g.index.array;
    for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
    g.computeVertexNormals();
  }
  return g;
}

const bodyUV = (row) => (i, j) => uvIn(R.body, around[j], 1 - rings[row + i][j].y / 0.252);
const axis = (v) => new THREE.Vector3(CX, v.y, 0);

const planar = (r, x0, x1, z0, z1) => (p) => uvIn(r, (p.x - x0) / (x1 - x0), (p.z - z0) / (z1 - z0));
const BASE_BOX = [CX - 0.072, CX + 0.072, -0.047, 0.047];
const LID_BOX = [CX - 0.088, CX + 0.022, -0.059, 0.059];
const FLOOR_BOX = [CX - 0.082, CX + 0.082, -0.055, 0.055];
const CAP_BOX = [FILTER_X - 0.031, FILTER_X + 0.031, -0.031, 0.031];

function jugParts() {
  const parts = [];
  parts.push(outward(grid(rings.slice(0, 2), bodyUV(0), true), () => new THREE.Vector3(CX, 0.05, 0)));
  parts.push(outward(grid(rings.slice(1, 4), bodyUV(1), true), axis));
  parts.push(outward(grid(rings.slice(3, 5), bodyUV(3), true), axis));
  parts.push(poly(rings[0].slice(0, N), planar(R.base, ...BASE_BOX), false));
  return parts;
}

// inner reservoir floor: from the wall down to the seat of the filter
const cartAng = (k) => Math.PI + (k / 10) * Math.PI * 2;
const cartRing = (y, r) => Array.from({ length: 11 }, (_, k) =>
  new THREE.Vector3(FILTER_X + r * Math.cos(cartAng(k)), y, r * Math.sin(cartAng(k))));

function floorPart() {
  const outer = rings[2].slice(0, N), inner = cartRing(FLOOR_SEAT, 0.030).slice(0, 10);
  const pts = [...outer, ...inner], uvf = planar(R.floor, ...FLOOR_BOX);
  const pos = [], uv = [], idx = [];
  pts.forEach((p) => { pos.push(p.x, p.y, p.z); uv.push(...uvf(p)); });
  // stitch the 16 to the 10 by walking both rings together
  let i = 0, j = 0;
  while (i < N || j < 10) {
    const o = i % N, q = N + (j % 10);
    if (j >= 10 || (i < N && (i + 1) / N <= (j + 1) / 10)) { idx.push(o, q, (i + 1) % N); i++; }
    else { idx.push(o, q, N + ((j + 1) % 10)); j++; }
  }
  const g = geo(pos, uv, idx);
  // face up
  const n = g.attributes.normal;
  let d = 0; for (let k = 0; k < n.count; k++) d += n.getY(k);
  if (d < 0) { for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
  return g;
}

function filterParts() {
  const profile = [[0.122, 0.0235], [0.131, 0.030], [FLOOR_SEAT, 0.030], [0.228, 0.0265]];
  const rows = profile.map(([y, r]) => cartRing(y, r));
  const uvf = (row) => (i, j) => uvIn(R.cart, j / 10, 1 - (rows[row + i][j].y - 0.120) / 0.110);
  const c = () => (v) => new THREE.Vector3(FILTER_X, v.y, 0);
  return [
    outward(grid(rows.slice(0, 2), uvf(0), true), () => new THREE.Vector3(FILTER_X, 0.14, 0)),
    outward(grid(rows.slice(1, 3), uvf(1), true), c()),
    outward(grid(rows.slice(2, 4), uvf(2), true), c()),
    poly(rows[3].slice(0, 10), planar(R.cap, ...CAP_BOX), true),
    poly(rows[0].slice(0, 10), planar(R.cap, ...CAP_BOX), false),
  ];
}

// where the jug wall is at the back, for a height and a z
function backWallX(y, z) {
  let lo = 1; while (lo < 3 && P[lo + 1][0] < y) lo++;
  const f = (y - P[lo][0]) / (P[lo + 1][0] - P[lo][0]);
  const row = rings[lo].map((p, j) => p.clone().lerp(rings[lo + 1][j], f));
  for (const [j, k] of [[0, 1], [N, N - 1]]) {
    const a = row[j], b = row[k];
    if ((z - a.z) * (z - b.z) <= 0) return a.x + (b.x - a.x) * ((z - a.z) / (b.z - a.z || 1));
  }
  return row[0].x;
}

function handlePart() {
  // centre line of the grip in X/Y, with half depth and half width
  const path = [
    [-0.062, 0.229, 0.0100, 0.0180],
    [-0.093, 0.2375, 0.0090, 0.0170],
    [-0.114, 0.222, 0.0090, 0.0160],
    [-0.1155, 0.185, 0.0090, 0.0150],
    [-0.108, 0.115, 0.0085, 0.0145],
    [-0.093, 0.079, 0.0085, 0.0145],
    [-0.060, 0.064, 0.0100, 0.0160],
  ];
  const sec = [[1, 0.55], [0, 1], [-1, 0.55], [-1, -0.55], [0, -1], [1, -0.55]]; // [depth, width]
  const rows = path.map(([x, y, d, w], i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    const t = new THREE.Vector2(b[0] - a[0], b[1] - a[1]).normalize();
    const nx = t.y, ny = -t.x;
    const row = sec.map(([u, v]) => new THREE.Vector3(x + nx * u * d, y + ny * u * d, v * w));
    if (i === 0 || i === path.length - 1) row.forEach((p) => { p.x = backWallX(p.y, p.z); });
    row.push(row[0].clone());
    return row;
  });
  const g = grid(rows, (i, j) => uvIn(R.handle, j / 6, i / (path.length - 1)), true);
  return outward(g, (v) => {
    let best = null, bd = 1e9;
    for (let i = 0; i < path.length - 1; i++) {
      const a = new THREE.Vector3(path[i][0], path[i][1], 0), b = new THREE.Vector3(path[i + 1][0], path[i + 1][1], 0);
      const q = new THREE.Line3(a, b).closestPointToPoint(v, true, new THREE.Vector3());
      const dd = q.distanceTo(v); if (dd < bd) { bd = dd; best = q; }
    }
    return best;
  });
}

// the half of the lid that stayed on, snapped across
const BREAK = [[0.012, -0.036], [-0.007, -0.017], [0.003, 0.004], [-0.015, 0.026]]; // [dx from CX, z]
function lidParts() {
  const lv = [[0.2446, 0.0852, 0.0577], [0.2560, 0.0815, 0.0540], [0.2650, 0.0690, 0.0430]];
  const half = lv.map(([y, a, b]) => Array.from({ length: 9 }, (_, i) => ringPoint(4 + i, y, a, b)));
  const skirtUV = (row) => (i, j) => uvIn(R.skirt, j / 8, 1 - (row + i) / 2);
  const c = () => new THREE.Vector3(CX, 0.235, 0);
  const lidUV = planar(R.lid, ...LID_BOX);
  const brk = BREAK.map(([dx, z]) => new THREE.Vector3(CX + dx, lv[2][0], z));
  const parts = [
    outward(grid(half.slice(0, 2), skirtUV(0), false), c),
    outward(grid(half.slice(1, 3), skirtUV(1), false), c),
    poly([...half[2], ...brk], lidUV, true),
  ];
  // thickness along the break
  const edge = [half[0][8], half[1][8], half[2][8], ...brk, half[2][0], half[1][0], half[0][0]];
  const low = edge.map((p, i) => {
    const q = p.clone();
    if (i === 0 || i === edge.length - 1) q.z *= 0.95;
    else { q.y -= 0.0036; if (i === 1 || i === edge.length - 2) q.z *= 0.96; }
    return q;
  });
  const eu = (i, j) => uvIn(R.skirt, 0.05 + 0.9 * (j / (edge.length - 1)), 0.06 + i * 0.05);
  parts.push(grid([edge, low], eu, false, true));
  return parts;
}

/* ---------- paint ---------- */
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash(xi + dx, yi + dy, zi + dz);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
    L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
// noise in world units: size is the blob size in metres
const nz = (p, size, o = 0) => noise(p[0] / size + o, p[1] / size + o * 1.7, p[2] / size + o * 2.3);
const fbm = (p, size, o = 0) => 0.57 * nz(p, size, o) + 0.29 * nz(p, size / 2.3, o + 5) + 0.14 * nz(p, size / 5, o + 9);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// cloudy plastic gone yellow, with the film and the scale line where water stood
function clearPlastic(p, thick = 0) {
  const y = p[1];
  const soft = fbm(p, 0.05, 1) - 0.5;
  let col = mix([206, 190, 128], [190, 188, 140], sm(0.35, 0.65, fbm(p, 0.035, 3)));
  col = col.map((v) => v * (1 + soft * 0.16));
  let a = 0.27 + soft * 0.14 + thick;
  // dust haze settled higher up
  const haze = sm(0.5, 0.75, fbm(p, 0.028, 7)) * sm(0.11, 0.2, y);
  col = mix(col, [204, 196, 168], haze * 0.6); a += haze * 0.08;
  // lip and foot, where the plastic is thick
  const lip = sm(0.232, 0.242, y);
  col = mix(col, [190, 186, 134], lip); a = a + (0.62 - a) * lip;
  const foot = 1 - sm(0.006, 0.016, y);
  col = mix(col, [156, 150, 94], foot); a = a + (0.7 - a) * foot;
  // faint wash under the old water level
  const level = 0.1085 + (fbm(p, 0.06, 11) - 0.5) * 0.003;
  const under = (1 - sm(level - 0.002, level + 0.001, y)) * sm(level - 0.04, level, y);
  col = mix(col, [178, 164, 108], under * 0.55); a += under * 0.12;
  // algae film, lower third, ragged soft top
  const top = 0.072 + (fbm(p, 0.034, 13) - 0.5) * 0.044 + (nz(p, 0.006, 4) - 0.5) * 0.012;
  let al = 1 - sm(top - 0.022, top + 0.010, y);
  al *= 0.55 + 0.30 * sm(0.3, 0.7, fbm(p, 0.020, 17));
  al = Math.min(1, al + (1 - sm(0.004, 0.046, y + (fbm(p, 0.02, 15) - 0.5) * 0.02)) * 0.4);
  if (al > 0) {
    let g = mix([100, 102, 48], [102, 84, 44], sm(0.34, 0.70, fbm(p, 0.034, 19)));
    g = mix(g, [68, 66, 32], (1 - sm(0.004, 0.040, y)) * 0.7);
    g = g.map((v) => v * (1 + (fbm(p, 0.006, 23) - 0.5) * 0.28));
    col = mix(col, g, al);
    a = a + (0.90 - a) * al * (0.85 + 0.3 * nz(p, 0.004, 2));
  }
  // chalky scale: heavy in places at the level, thin elsewhere, fading downward
  const d = y - level + (nz(p, 0.005, 27) - 0.5) * 0.0016;
  const w = 0.0008 + 0.0056 * sm(0.3, 0.75, fbm(p, 0.026, 29));
  let sc = d > 0 ? 1 - sm(0, w * 0.6 + 0.0006, d) : 1 - sm(0, w * 2.4, -d);
  sc *= 0.30 + 0.70 * sm(0.28, 0.66, fbm(p, 0.006, 31));
  sc *= 0.45 + 0.75 * sm(0.25, 0.7, fbm(p, 0.035, 33));
  sc = Math.min(1, sc * 1.2);
  col = mix(col, [224, 213, 176], sc); a = a + (0.88 - a) * sc;
  return [col, a];
}

// distance from a point to a segment in 2D, with how far along it is
function seg(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return [Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), t];
}
// a painted groove: dark line with a light lip beside it
function groove(col, sd, w = 0.0007) {
  const dark = 1 - sm(w * 0.4, w * 1.3, Math.abs(sd));
  const light = 1 - sm(w * 0.4, w * 1.3, Math.abs(sd - w * 1.9));
  col = mix(col, [138, 132, 116], dark * 0.75);
  return mix(col, [244, 240, 228], light * 0.6);
}
const chalk = (p) => {
  const soft = fbm(p, 0.045, 41) - 0.5;
  const col = mix([210, 208, 196], [197, 190, 168], sm(0.4, 0.7, fbm(p, 0.03, 43)));
  return col.map((v) => v * (1 + soft * 0.13));
};

const painters = {
  body(s, t) {
    let j = 0; while (j < N - 1 && around[j + 1] < s) j++;
    const f = (s - around[j]) / (around[j + 1] - around[j]);
    const y = (1 - t) * 0.252;
    let i = 0; while (i < P.length - 2 && P[i + 1][0] < y) i++;
    const g = Math.min(1, Math.max(0, (y - P[i][0]) / (P[i + 1][0] - P[i][0])));
    const a = rings[i][j].clone().lerp(rings[i][j + 1], f), b = rings[i + 1][j].clone().lerp(rings[i + 1][j + 1], f);
    a.lerp(b, g);
    return clearPlastic([a.x, y, a.z]);
  },
  base(s, t) {
    const x = BASE_BOX[0] + s * (BASE_BOX[1] - BASE_BOX[0]), z = BASE_BOX[2] + t * (BASE_BOX[3] - BASE_BOX[2]);
    const [col, a] = clearPlastic([x, 0.006, z]);
    return [col, Math.min(0.92, a)];
  },
  floor(s, t) {
    const x = FLOOR_BOX[0] + s * (FLOOR_BOX[1] - FLOOR_BOX[0]), z = FLOOR_BOX[2] + t * (FLOOR_BOX[3] - FLOOR_BOX[2]);
    let [col, a] = clearPlastic([x, 0.19, z], 0.22);
    col = mix(col, [176, 168, 116], 0.45);
    const near = Math.hypot(x - FILTER_X, z);
    // the moulded collar that holds the filter
    const seat = 1 - sm(0.036, 0.038, near);
    col = mix(col, [226, 218, 180], seat * 0.6); a += seat * 0.25;
    col = groove(col, near - 0.037, 0.001);
    // old water dried round the collar
    const dry = sm(0.45, 0.72, fbm([x, 0.19, z], 0.018, 47)) * (1 - sm(0.040, 0.066, near)) * (1 - seat);
    col = mix(col, [218, 206, 168], dry); a += dry * 0.25;
    return [col, a];
  },
  handle(s, t) {
    const ang = s * Math.PI * 2;
    const len = t * 0.25;
    const p = [-0.1 + 0.01 * Math.cos(ang), 0.23 - len * 0.7, 0.014 * Math.sin(ang)];
    const soft = fbm(p, 0.045, 51) - 0.5;
    let col = mix([200, 184, 122], [186, 184, 136], sm(0.35, 0.65, fbm(p, 0.03, 53))).map((v) => v * (1 + soft * 0.18));
    let a = 0.50 + soft * 0.14;
    // moulded edges catch the light
    const edge = Math.max(0, 1 - Math.abs(((s * 6) % 3) - 0) * 6, 1 - Math.abs(((s * 6) % 3) - 3) * 6);
    col = mix(col, [228, 218, 176], edge * 0.6); a += edge * 0.14;
    // where it joins the wall, thicker and grimy
    const end = 1 - sm(0.015, 0.10, Math.min(t, 1 - t) + (nz(p, 0.008, 3) - 0.5) * 0.04);
    col = mix(col, [150, 136, 80], end * 0.75); a += end * 0.25;
    return [col, a];
  },
  lid(s, t) {
    const x = LID_BOX[0] + s * (LID_BOX[1] - LID_BOX[0]), z = LID_BOX[2] + t * (LID_BOX[3] - LID_BOX[2]);
    const p = [x, 0.264, z];
    let col = chalk(p);
    // refill flap seam and a change-the-filter dial
    const qx = Math.abs(x - (CX - 0.022)) - 0.006, qz = Math.abs(z) - 0.022;
    const flap = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - 0.008;
    if (x < CX - 0.004) col = groove(col, flap);
    const dx = x - (CX - 0.052), r = Math.hypot(dx, z);
    if (r < 0.0125) col = mix(col, [176, 180, 170], 1 - sm(0.0095, 0.0105, r));
    col = groove(col, r - 0.0115, 0.0009);
    const an = Math.atan2(z, dx);
    if (r > 0.0062 && r < 0.0092 && Math.abs(((an / (Math.PI / 4)) % 1 + 1) % 1 - 0.5) < 0.11) col = mix(col, [86, 88, 82], 0.75);
    const [hd] = seg(dx, z, [0, 0], [-0.0045, -0.006]);
    col = mix(col, [84, 86, 80], 1 - sm(0.0007, 0.0014, hd));
    // one hairline from the break, thinning to nothing
    const crack = [[CX + 0.003, 0.004], [CX - 0.006, 0.010], [CX - 0.011, 0.020], [CX - 0.020, 0.025]];
    for (let k = 0; k < 3; k++) {
      const [d, u] = seg(x + (nz(p, 0.004, 8) - 0.5) * 0.0016, z, crack[k], crack[k + 1]);
      const w = 0.00065 * (1 - (k + u) / 3.1);
      col = mix(col, [92, 84, 66], (1 - sm(w * 0.5, w * 1.4, d)) * 0.85);
    }
    return [col, 1];
  },
  skirt(s, t) {
    const ang = Math.PI / 2 + s * Math.PI;
    const p = [CX + 0.083 * Math.cos(ang), 0.245 + (1 - t) * 0.02, 0.056 * Math.sin(ang)];
    let col = chalk(p);
    // yellowed where it sat on the jug
    const g = sm(0.62, 0.98, t + (fbm(p, 0.012, 57) - 0.5) * 0.45);
    col = mix(col, [172, 156, 108], g * 0.65);
    if (t > 0.25) col = groove(col, (t - 0.5) * 0.022, 0.0008);
    return [col, 1];
  },
  cart(s, t) {
    const ang = cartAng(s * 10);
    const y = 0.120 + (1 - t) * 0.110;
    const p = [FILTER_X + 0.03 * Math.cos(ang), y, 0.03 * Math.sin(ang)];
    let col = chalk(p).map((v) => v * 0.96);
    // faded blue-grey upper shell with its intake slots
    if (y > 0.189) {
      col = mix([112, 138, 144], [132, 146, 142], fbm(p, 0.02, 61));
      const u = ((s * 20) % 1 + 1) % 1;
      if (y > 0.195 && y < 0.220) {
        const slot = 1 - sm(0.16, 0.24, Math.abs(u - 0.5));
        col = mix(col, [52, 64, 66], slot * 0.85);
        col = mix(col, [180, 196, 194], (1 - sm(0.04, 0.12, Math.abs(u - 0.79))) * 0.6);
      }
    }
    col = groove(col, y - 0.189, 0.0011);
    col = groove(col, y - 0.139, 0.0009);
    // the carbon end has yellowed
    const wet = 1 - sm(0.128, 0.150, y + (fbm(p, 0.012, 63) - 0.5) * 0.024);
    col = mix(col, [166, 152, 102], wet * 0.6);
    return [col, 1];
  },
  cap(s, t) {
    const x = (s - 0.5) * 0.062, z = (t - 0.5) * 0.062;
    const p = [x, 0.23, z], r = Math.hypot(x, z);
    let col = mix([120, 146, 152], [140, 154, 148], fbm(p, 0.02, 67));
    col = groove(col, r - 0.020, 0.001);
    for (const k of [-1, 0, 1]) {
      const [d] = seg(x, z, [-0.010 + Math.abs(k) * 0.003, k * 0.0085], [0.010 - Math.abs(k) * 0.003, k * 0.0085]);
      col = mix(col, [186, 200, 196], (1 - sm(0.0028, 0.0038, d)) * 0.55);
      col = mix(col, [48, 60, 62], 1 - sm(0.0015, 0.0025, d));
    }
    return [col, 1];
  },
};

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const ctx = cv.getContext("2d");
  const img = ctx.createImageData(S, S), D = img.data;
  for (const [name, [x0, y0, w, h]] of Object.entries(R)) {
    for (let py = y0 - 4; py < y0 + h + 4; py++)
      for (let px = x0 - 4; px < x0 + w + 4; px++) {
        if (px < 0 || py < 0 || px >= S || py >= S) continue;
        const s = Math.min(1, Math.max(0, (px + 0.5 - x0) / w)), t = Math.min(1, Math.max(0, (py + 0.5 - y0) / h));
        const [col, a] = painters[name](s, t);
        // fine grain, 2 px
        const gr = 1 + (hash(px >> 1, py >> 1, 7) - 0.5) * 0.075 + (hash(px, py, 11) - 0.5) * 0.035;
        const k = (py * S + px) * 4;
        D[k] = col[0] * gr; D[k + 1] = col[1] * gr; D[k + 2] = col[2] * gr;
        D[k + 3] = Math.min(1, Math.max(0, a)) * 255;
      }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function merge(parts) {
  const pos = [], nor = [], uv = [], idx = [];
  let base = 0;
  for (const g of parts) {
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    for (const i of g.index.array) idx.push(i + base);
    base += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(idx);
  return out;
}

export default function make() {
  const map = makeTexture();
  const clear = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.3, metalness: 0 });
  const chalky = new THREE.MeshStandardMaterial({ map, side: THREE.DoubleSide, roughness: 0.82, metalness: 0 });
  const group = new THREE.Group();
  group.name = "water filter pitcher";
  const add = (name, parts, mat, order = 0) => {
    const m = new THREE.Mesh(merge(parts), mat);
    m.name = name; m.renderOrder = order; group.add(m); return m;
  };
  add("filter", filterParts(), chalky);
  add("reservoir", [floorPart()], clear, 1);
  add("jug", [...jugParts(), handlePart()], clear, 2);
  add("lid", lidParts(), chalky);
  return group;
}
