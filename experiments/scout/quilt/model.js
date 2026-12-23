// A patchwork quilt folded in four and dropped. 780 x 560 x 190 mm.
// One closed cloth skin: three layers and a top layer with one front corner
// flopped back to show the lining; a rounded fold on +X, loose hems on the other sides.
// It is laid out with the fold on -X and mirrored when the mesh is made.
import * as THREE from "three";

const TEX = 1024;
const PPM = 700;           // texture pixels per metre
const PATCH = 0.105;       // one patchwork square

// ---------------------------------------------------------------- noise
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = t => t * t * (3 - 2 * t);
  const u = s(x - xi), v = s(y - yi), w = s(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(
    l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
    l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.55 + noise(x * 2.3, y * 2.3, z * 2.3) * 0.3 + noise(x * 5.1, y * 5.1, z * 5.1) * 0.15;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- shape
const XS = [-1, -0.8, -0.34, 0.0, 0.72, 1];
const ZS = [-1, -0.74, -0.14, 0.70, 1];
// boundary loop of the top grid, anticlockwise seen from above, starting front left
const LOOP = [];
for (let i = 0; i <= 5; i++) LOOP.push([i, 4]);
for (let j = 3; j >= 0; j--) LOOP.push([5, j]);
for (let i = 4; i >= 0; i--) LOOP.push([i, 0]);
for (let j = 1; j <= 3; j++) LOOP.push([0, j]);
const N = LOOP.length; // 18

// the crease of the turned-back corner: A on the front edge, B on the right edge
const A = [0.004, 0.262], B = [0.362, -0.040];
// the free edge of the flap between them: side, rounded tip, side
const FL = [[-0.018, 0.112], [0.082, -0.082], [0.228, -0.082]];
const CUT = { 3: 0, 4: 0.27, 5: 0.51, 6: 0.74, 7: 1 }; // loop index -> place along A..B

// rings from the ground up: height and how far inside the outline, on hem sides and on the fold
const RING_Y  = [0.000, 0.020, 0.044, 0.064, 0.084, 0.103, 0.119, 0.124, 0.142, 0.153];
const IN_HEM  = [0.028, 0.002, 0.022, 0.000, 0.024, 0.006, 0.022, 0.032, 0.008, 0.040];
const IN_FOLD = [0.060, 0.024, 0.007, 0.000, 0.005, 0.000, 0.003, 0.009, 0.024, 0.066];
const RING_V  = [0.000, 0.036, 0.064, 0.090, 0.116, 0.142, 0.163, 0.176, 0.204, 0.235];

function outline() {
  return LOOP.map(([i, j], k) => {
    let x = XS[i] * 0.39, z = ZS[j] * 0.28;
    const cornerX = i === 0 || i === 5, cornerZ = j === 0 || j === 4;
    let nx = cornerX ? Math.sign(XS[i]) : 0, nz = cornerZ ? Math.sign(ZS[j]) : 0;
    if (cornerX && cornerZ) { x -= nx * 0.022; z -= nz * 0.022; nx *= 0.72; nz *= 0.72; }
    let fold = i === 0 ? (cornerZ ? 0.85 : 1) : 0;
    // long soft curves along the sides
    if (j === 4 && i > 0 && i < 5) z += [0, -0.004, 0.006, -0.012][i] || 0;
    if (j === 0 && i > 0 && i < 5) z += [0, 0.008, -0.006, 0.004, 0.012][i] || 0;
    if (i === 0 && j === 2) x -= 0.004;
    if (i === 5 && j === 1) x -= 0.012;
    return { x, z, nx, nz, fold, k, i, j };
  });
}

function ringPoint(o, r) {
  const hem = 1 - o.fold;
  const ins = IN_HEM[r] * hem + IN_FOLD[r] * o.fold;
  let x = o.x - o.nx * ins, z = o.z - o.nz * ins, y = RING_Y[r];
  // each layer lies a little differently: pushed out or drawn back, sagging
  const layer = r === 0 ? 0 : r <= 2 ? 1 : r <= 4 ? 2 : r <= 6 ? 3 : 4;
  const shift = [[0, 0], [0, 0], [-0.016, -0.004], [0.002, 0.008], [-0.012, -0.012]][layer];
  x += shift[0] * hem; z += shift[1] * hem;
  if (r > 0 && r < 9) {
    const wob = Math.sin(o.k * 1.25 + layer * 2.1);
    x += o.nx * wob * 0.006 * hem; z += o.nz * wob * 0.006 * hem;
    y += Math.sin(o.k * 0.9 + layer * 1.7) * 0.006 * hem;
    // the loose end: one layer slumping, another slid out
    if (o.i === 5 && o.j === 1 && (r === 5 || r === 6)) { y -= 0.016; x += 0.008; }
    if (o.i === 5 && o.j === 2 && r === 3) { y -= 0.008; x += 0.006; }
    if (o.i === 2 && o.j === 4 && (r === 3 || r === 4)) { y -= 0.009; z += 0.004; }
  }
  return [x, y, z];
}

function lerp2(t) { return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; }

function build() {
  const O = outline();
  const rings = [];
  for (let r = 0; r < 10; r++) rings.push(O.map(o => ringPoint(o, r)));

  // layer four: its corner is gone, its edge there is the crease
  for (const [ks, t] of Object.entries(CUT)) {
    const k = +ks, p = lerp2(t), end = t === 0 || t === 1;
    const out = end ? 0 : 1;
    rings[7][k] = [p[0] - 0.006 * out, 0.122, p[1] - 0.006 * out];
    const fat = k === 5 ? 0.012 : 0.010;
    rings[8][k] = [p[0] + fat * out, end ? 0.146 : 0.152, p[1] + fat * out];
    rings[9][k] = [p[0], 0.155, p[1]];
    // the shelf of layer three under it lies flat
    if (!end) rings[6][k] = [rings[6][k][0], 0.120 + (k === 5 ? -0.005 : 0), rings[6][k][2]];
  }

  rings[6][3] = [A[0] - 0.004, 0.119, A[1] + 0.008];

  // top grid of layer four (low: what the flap lies on)
  const top = [];
  const HUMP = {
    "1,1": 0.172, "2,1": 0.157, "3,1": 0.173, "4,1": 0.160,
    "1,2": 0.176, "2,2": 0.175, "3,2": 0.160, "4,2": 0.164,
    "1,3": 0.158, "2,3": 0.174, "3,3": 0.168, "4,3": 0.166,
  };
  for (let i = 0; i <= 5; i++) {
    top.push([]);
    for (let j = 0; j <= 4; j++) {
      const k = LOOP.findIndex(q => q[0] === i && q[1] === j);
      if (k >= 0) top[i][j] = rings[9][k];
      else {
        let x = XS[i] * 0.39, z = ZS[j] * 0.28;
        if (i === 4 && j === 3) { x = 0.165; z = 0.090; }
        if (i === 3 && j === 3) [x, z] = FL[0];
        if (i === 3 && j === 2) [x, z] = FL[1];
        if (i === 4 && j === 2) [x, z] = FL[2];
        top[i][j] = [x, HUMP[`${i},${j}`], z];
      }
    }
  }
  // the flap's own top and the middle of its rim
  const flapKey = (i, j) => i >= 3 && j >= 2;
  const RAISE = { "3,2": 0.177, "4,2": 0.173, "5,2": 0.160, "3,3": 0.178, "4,3": 0.184, "5,3": 0.168, "3,4": 0.160, "4,4": 0.169, "5,4": 0.173 };
  const ROLL = { "4,4": 0.014, "5,4": 0.019, "5,3": 0.014 }; // draw the top of the crease in
  const high = (i, j) => { const p = top[i][j], d = ROLL[`${i},${j}`] || 0; return [p[0] - d, RAISE[`${i},${j}`], p[2] - d]; };

  // ---------------- vertices and triangles
  const tris = [];
  const T = (group, a, b, c) => tris.push({ group, v: [a, b, c] });
  const Q = (group, a, b, c, d) => { T(group, a, b, c); T(group, a, c, d); };

  const topUV = p => [(p[0] + 0.40) * PPM + 8, (p[2] + 0.29) * PPM + 400];
  const flapUV = p => [(p[0] + 0.03) * PPM + 590, (p[2] + 0.10) * PPM + 420];

  // distance along the outer outline
  const along = [0];
  for (let k = 1; k <= N; k++) {
    const a = rings[3][k - 1], b = rings[3][k % N];
    along.push(along[k - 1] + Math.hypot(b[0] - a[0], b[2] - a[2]));
  }
  const half = 9;
  const sideUV = (seg, k, r) => {
    const s = seg < half ? 0 : 1;
    const u = along[k] - (s ? along[half] : 0);
    return [u * PPM + 12, 190 + s * 196 - RING_V[r] * PPM];
  };
  // cloth coordinates: the top carries on down over the sides
  const sideCloth = (k, r) => {
    const o = O[k], d = RING_V[9] - RING_V[r];
    const creased = r >= 7 && CUT[k] > 0 && CUT[k] < 1;
    const p = r >= 7 ? rings[9][k] : ringPoint(o, 9);
    return [p[0] + (creased ? 0.64 : o.nx) * d, p[2] + (creased ? 0.77 : o.nz) * d];
  };

  const isCutSeg = k => k >= 3 && k <= 6;
  for (let r = 0; r < 9; r++) {
    for (let k = 0; k < N; k++) {
      const n = (k + 1) % N;
      const shelf = isCutSeg(k) && r === 6;
      const raised = isCutSeg(k) && r === 8;
      const V = (kk, idx, rr) => {
        let p = rings[rr][idx];
        if (raised && rr === 9) p = high(...LOOP[idx]);
        if (shelf) return { p, uv: topUV(p), c: [p[0], p[2]], h: 9, e: 0, kind: "patch", shade: rr === 7 ? 0.74 : 0.98 };
        // the rolled fold shows the back of the quilt, the same cloth as the flap
        const roll = isCutSeg(k) && r >= 7;
        return { p, uv: sideUV(k, kk, rr), c: sideCloth(idx, rr), h: rr, e: 1 - O[idx].fold, kind: roll ? "lining" : "side", shade: roll && rr === 7 ? 0.78 : 1 };
      };
      const a = V(k, k, r), b = V(k + 1, n, r), c = V(k + 1, n, r + 1), d = V(k, k, r + 1);
      const group = shelf ? "shelf" : isCutSeg(k) && r >= 7 ? "flap" : "soft";
      Q(group, a, b, c, d);
    }
  }

  // top surface
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 4; j++) {
      const flap = flapKey(i, j);
      const V = (ii, jj) => {
        const p = flap ? high(ii, jj) : top[ii][jj];
        return { p, uv: flap ? flapUV(p) : topUV(p), c: [p[0], p[2]], h: 9, e: 0, kind: flap ? "lining" : "patch", shade: 1 };
      };
      const a = V(i, j + 1), b = V(i + 1, j + 1), c = V(i + 1, j), d = V(i, j);
      const group = flap ? "flap" : "soft";
      if ((i === 4 && j === 3) || (i === 0 && j === 0) || (i === 1 && j === 2) || (i === 2 && j === 1)) {
        T(group, a, b, d); T(group, b, c, d);
      } else Q(group, a, b, c, d);
    }
  }

  // the two free edges of the flap: a rounded, bound rim
  const path = [[3, 4, -0.3, 0.1], [3, 3, -1, 0], [3, 2, -0.7, -0.7], [4, 2, 0, -1], [5, 2, 0.1, -0.3]];
  let run = 0;
  const rim = path.map(([i, j, nx, nz], s) => {
    const lo = top[i][j], hi = high(i, j);
    const mid = [lo[0] + nx * 0.011, (lo[1] + hi[1]) / 2 + 0.001, lo[2] + nz * 0.011];
    if (s) run += Math.hypot(lo[0] - top[path[s - 1][0]][path[s - 1][1]][0], lo[2] - top[path[s - 1][0]][path[s - 1][1]][2]);
    const mk = (p, v) => ({ p, uv: [604 + run * 600, 768 - v * PPM], c: [p[0], p[2]], h: 9, e: 0, kind: "binding", shade: v === 0 ? 0.6 : 1 });
    return [mk(lo, 0), mk(mid, 0.022), mk(hi, 0.044)];
  });
  for (let s = 0; s < rim.length - 1; s++) {
    for (let v = 0; v < 2; v++) {
      const P = rim[s], R = rim[s + 1];
      T("flap", R[v], P[v], P[v + 1]);
      T("flap", R[v], P[v + 1], R[v + 1]);
    }
  }
  // close the two ends of the crease
  const endV = (p, v) => ({ p, uv: [960 + p[1] * 200, 640 + v * 40], c: [p[0], p[2]], h: 9, e: 0, kind: "binding", shade: 0.85 });
  {
    const a8 = endV(rings[8][3], 0), lo = endV(rim[0][0].p, 0), mid = endV(rim[0][1].p, 1), hi = endV(rim[0][2].p, 0.3);
    lo.uv = [950, 650]; a8.uv = [990, 690]; mid.uv = [950, 690]; hi.uv = [990, 650];
    T("flap", a8, hi, mid); T("flap", a8, mid, lo);
    const b8 = endV(rings[8][7], 0), l2 = endV(rim[4][0].p, 0), m2 = endV(rim[4][1].p, 1), h2 = endV(rim[4][2].p, 0.3);
    b8.uv = [990, 690]; l2.uv = [950, 650]; m2.uv = [950, 690]; h2.uv = [990, 650];
    T("flap", b8, l2, m2); T("flap", b8, m2, h2);
  }

  // underside
  const base = rings[0];
  const shape = base.map(p => new THREE.Vector2(p[0], p[2]));
  for (const f of THREE.ShapeUtils.triangulateShape(shape, [])) {
    let [a, b, c] = f.map(i => base[i]);
    const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    if (ny > 0) [b, c] = [c, b];
    const V = p => ({ p, uv: [(p[0] + 0.40) * 300 + 8, (p[2] + 0.29) * 300 + 830], c: [p[0], p[2]], h: 9, e: 0, kind: "lining", shade: 0.8 });
    T("bottom", V(a), V(b), V(c));
  }

  // height of the top surface under a point
  const surface = (x, z) => {
    for (const t of tris) {
      if (t.v[0].kind !== "patch" || t.group !== "soft") continue;
      const [a, b, c] = t.v.map(q => q.p);
      const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d;
      const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) return u * a[1] + v * b[1] + (1 - u - v) * c[1];
    }
    return 0.165;
  };

  // ---------------- stuffing pushing out of a split seam
  const stuff = [];
  const centre = [SPLIT.x, SPLIT.z];
  const ca = Math.cos(SPLIT.turn), sa = Math.sin(SPLIT.turn);
  const at = (l, w) => [centre[0] + l * ca - w * sa, centre[1] + l * sa + w * ca];
  // l, w of the eight points round the slit, anticlockwise seen from above
  const slit = [[-0.084, 0.002], [-0.045, 0.019], [0.002, 0.024], [0.047, 0.018], [0.080, 0.000], [0.043, -0.017], [-0.004, -0.020], [-0.050, -0.016]];
  // the swelling middle, then wisps that lie out over the cloth
  const puff = [[-0.072, 0.006, 0.010], [-0.042, 0.030, 0.021], [0.004, 0.022, 0.013], [0.036, 0.034, 0.022], [0.066, 0.000, 0.011], [0.040, -0.026, 0.019], [-0.004, -0.022, 0.012], [-0.042, -0.029, 0.021]];
  const wisp = { 1: [-0.050, 0.045, 0.004], 7: [-0.058, -0.039, 0.002] };
  const sv = (l, w, lift) => {
    const [x, z] = at(l, w);
    const p = [x, surface(x, z) + lift, z];
    return { p, uv: [950 + l * 500, 490 + w * 500], c: [x, z], h: 9, e: 0, kind: "stuff", shade: lift < 0 ? 0.55 : 1 };
  };
  const s0 = slit.map(([l, w]) => sv(l, w, -0.003));
  const s1 = puff.map(([l, w, y]) => sv(l, w, y));
  const c0 = sv(-0.024, 0.006, 0.027), c1 = sv(0.020, -0.004, 0.022);
  const S = (a, b, c) => stuff.push({ group: "stuff", v: [a, b, c] });
  for (let i = 0; i < 8; i++) {
    const n = (i + 1) % 8;
    S(s0[i], s0[n], s1[n]); S(s0[i], s1[n], s1[i]);
  }
  S(s1[0], s1[1], c0); S(s1[1], s1[2], c0); S(s1[2], c1, c0); S(s1[2], s1[3], c1); S(s1[3], s1[4], c1);
  S(s1[4], s1[5], c1); S(s1[5], s1[6], c1); S(s1[6], c0, c1); S(s1[6], s1[7], c0); S(s1[7], s1[0], c0);
  // thin tongues of fibre lying flat on the cloth
  for (const [i, [l, w, lift]] of Object.entries(wisp)) {
    const k = +i, a = s1[(k + 7) % 8], b = s1[(k + 1) % 8], m = s1[k], tip = sv(l, w, lift);
    const mid = q => ({ ...q, p: q.p.map((v, j) => v * 0.55 + m.p[j] * 0.45), uv: q.uv.map((v, j) => v * 0.55 + m.uv[j] * 0.45), c: q.c });
    const a2 = mid(a), b2 = mid(b);
    S(m, a2, tip); S(b2, m, tip);
  }

  return { tris, stuff };
}

const SPLIT = { x: -0.165, z: 0.085, turn: -0.12 };

// ---------------------------------------------------------------- paint
const CREAM = [184, 176, 154];
const DYES = [[101, 115, 126], [116, 98, 82], [144, 111, 105]]; // blue, brown, rose
const BINDING = [99, 108, 117];
const LINING = [173, 166, 147];

function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

// distance in plan to the flap's free edge
function flapEdge(x, z) {
  const line = [A, ...FL, B];
  let best = 9;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1];
    const t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2));
    best = Math.min(best, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t));
  }
  return best;
}

// returns colour and relief (metres) for one texel
function shadeTexel(kind, px, py, p, c, h, e, shade) {
  const [x, y, z] = p;
  let col, relief = 0, light = 1;

  if (kind === "stuff") {
    const f = noise(x * 260 + noise(x * 60, y * 60, z * 60) * 5, y * 110, z * 90);
    const g = fbm(x * 55, y * 55, z * 55);
    col = [190, 188, 178];
    const hollow = smooth(0.36, 0.56, noise(x * 75 + 7, y * 75, z * 75));
    light = (0.74 + 0.24 * g + (f - 0.5) * 0.34) * (0.76 + 0.28 * hollow);
    relief = g * 0.008 + f * 0.0015;
  } else {
    let seam = 1, inGroove = 0;
    const patch = (cx, cz) => {
      const gx = cx / PATCH + 0.72 + (noise(cx * 9, cz * 9, 3) - 0.5) * 0.05;
      const gz = cz / PATCH + 0.34 + (noise(cx * 9, cz * 9, 8) - 0.5) * 0.05;
      const a = Math.floor(gx), b = Math.floor(gz);
      const fx = gx - a, fz = gz - b;
      const d = Math.min(fx, 1 - fx, fz, 1 - fz) * PATCH; // metres to the seam
      return { a, b, fx, fz, d };
    };
    const q = patch(c[0], c[1]);
    const puffy = Math.pow(Math.sin(Math.PI * q.fx) * Math.sin(Math.PI * q.fz), 0.45);
    const stitch = (d, s) => Math.abs(d - 0.009) < 0.0017 && ((s / 0.011) % 1 + 1) % 1 < 0.6;
    const alongSeam = Math.min(q.fx, 1 - q.fx) < Math.min(q.fz, 1 - q.fz) ? c[1] : c[0];

    if (kind === "lining") {
      col = LINING.slice();
      relief = puffy * 0.0045;
      light = 0.95 + 0.07 * puffy;
      if (q.d < 0.0045) light *= 0.90;
      if (stitch(q.d - 0.002 + 0.006, alongSeam)) light *= 0.84;
    } else if (kind === "binding") {
      col = BINDING.slice();
      relief = Math.sin(px * 0.9) * 0.0001;
      if (((px / 8) % 1) < 0.6 && Math.abs(py - 746) < 1.6) light = 1.28;
    } else {
      if (((q.a + q.b) & 1) === 0) col = CREAM.slice();
      else col = DYES[(((q.a - q.b - 1) / 2) % 3 + 3) % 3].slice();
      // each square a shade of its own
      light = 0.96 + 0.08 * hash(q.a, q.b, 5);
      light *= 0.93 + 0.11 * puffy;
      relief = puffy * 0.0050;
      if (q.d < 0.0035) light *= 0.80;
      else if (q.d < 0.006) light *= 1.05;
      if (stitch(q.d, alongSeam)) { light *= 1.14; relief -= 0.0006; }
    }

    // flap: hem along its free edges
    if (kind === "lining" && y > 0.1) {
      const dEdge = flapEdge(x, z);
      if (dEdge < 0.022) { col = BINDING.slice(); relief = 0.0035 * Math.sin(Math.PI * dEdge / 0.022); light = 1.0; }
      else if (dEdge < 0.027) light *= 0.82;
      else if (dEdge < 0.033 && ((x + z) / 0.011 % 1 + 1) % 1 < 0.6) light *= 0.86;
    }

    if (kind === "side") {
      // valleys between the layers, deepest on the hem sides
      for (const g of [2, 4, 6.5]) {
        const w = g === 6.5 ? 0.55 : 0.34;
        const k = Math.exp(-((h - g) * (h - g)) / (w * w));
        const depth = g === 4 ? 0.16 + 0.34 * e : 0.04 + 0.44 * e;
        seam *= 1 - depth * k;
        inGroove = Math.max(inGroove, k);
      }
      if (h < 0.7) seam *= 0.72 + 0.4 * h;
      // the bound hem of each layer
      if (e > 0.45) {
        for (const g of [1, 3, 5, 8]) {
          const d = Math.abs(h - g - (noise(x * 14, g, z * 14) - 0.5) * 0.22);
          if (d < 0.27) {
            col = BINDING.slice();
            light = 1.04 - d * 0.3;
            relief = 0.0025 * (1 - d / 0.27);
            if (Math.abs(d - 0.17) < 0.04 && (((x + z) / 0.012) % 1 + 1) % 1 < 0.6) light = 1.24;
          } else if (d < 0.36) light *= 0.80;
        }
      }
      light *= seam;
      // paler where the layer bulges
      light *= 1 + 0.05 * (1 - inGroove);
    } else if (kind === "patch") {
      // soft rounded folds: pale tops, darker valleys
      light *= 1 + clamp((y - 0.163) * 6, -0.09, 0.07);
      // the shadow under the flap's free edges
      if (y > 0.13) light *= 1 - 0.30 * (1 - smooth(0.006, 0.045, flapEdge(x, z)));
    }

    // the split seam: open shadow and loose threads round the stuffing
    if (y > 0.13 && kind === "patch") {
      const ca = Math.cos(SPLIT.turn), sa = Math.sin(SPLIT.turn);
      const l = (x - SPLIT.x) * ca + (z - SPLIT.z) * sa, w = -(x - SPLIT.x) * sa + (z - SPLIT.z) * ca;
      const r = Math.hypot(l / 0.104, w / 0.040) + (noise(x * 120, 1, z * 120) - 0.5) * 0.14;
      col = mix(col, [66, 58, 50], 0.85 * (1 - smooth(0.70, 1.15, r)));
      // frayed lip of pale cloth
      // the seam runs on a little, still parting
      if (Math.abs(l) < 0.17 && Math.abs(w + 0.003 * Math.sin(l * 40)) < 0.0062 * (1 - Math.abs(l) / 0.17)) light *= 0.50;
    }

    // grey dirt on the outer fold
    const dn = fbm(x * 17 + 4, y * 22, z * 14);
    const dirt = smooth(0.0, 1.0, (-x - 0.250) / 0.100 + (dn - 0.5) * 1.8);
    if (dirt > 0) {
      const speck = 0.85 + 0.3 * noise(x * 90, y * 90, z * 90);
      col = mix(col, [91, 88, 81], clamp(dirt * 0.74 * speck));
    }

    // yellow-brown water stain over the right end
    const wn = fbm(x * 11 + 9, y * 9 + 2, z * 11) - 0.5;
    const wet = (x - 0.175 - z * 0.14) / 0.10 + wn * 1.25 + (noise(x * 45, y * 45, z * 45) - 0.5) * 0.3;
    if (wet > -0.1) {
      const body = smooth(-0.08, 0.14, wet);
      const tone = 0.38 + 0.20 * fbm(x * 24, y * 24, z * 24);
      col = mix(col, [132, 108, 62], body * tone);
      // a darker dried edge, in places only
      const where = smooth(0.40, 0.62, noise(x * 13 + 2, y * 13, z * 13));
      const rim = Math.exp(-Math.pow((wet - 0.14) / 0.13, 2)) * where;
      col = mix(col, [100, 76, 44], rim * 0.6);
    }
  }

  // age: slow soft unevenness and a fine woven grain
  light *= 0.92 + 0.16 * fbm(x * 9 + 20, y * 12, z * 9);
  const weave = ((px >> 1) + (py >> 1)) & 1 ? 0.012 : -0.012;
  light *= 1 + weave + (hash(px, py, 11) - 0.5) * 0.07;
  relief += (hash(px >> 1, py >> 1, 17) - 0.5) * 0.00035;
  light *= shade;
  return [col[0] * light, col[1] * light, col[2] * light, relief];
}

function paint(tris) {
  const rgb = new Uint8ClampedArray(TEX * TEX * 4);
  const hgt = new Float32Array(TEX * TEX);
  const done = new Uint8Array(TEX * TEX);
  for (let i = 0; i < TEX * TEX; i++) rgb.set([CREAM[0], CREAM[1], CREAM[2], 255], i * 4);
  const PAD = 3;
  for (const t of tris) {
    const [a, b, c] = t.v;
    const [ax, ay] = a.uv, [bx, by] = b.uv, [cx, cy] = c.uv;
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(den) < 1e-6) continue;
    const area = Math.abs(den);
    const ha = area / Math.hypot(bx - cx, by - cy), hb = area / Math.hypot(cx - ax, cy - ay), hc = area / Math.hypot(ax - bx, ay - by);
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, cx) - PAD)), x1 = Math.min(TEX - 1, Math.ceil(Math.max(ax, bx, cx) + PAD));
    const y0 = Math.max(0, Math.floor(Math.min(ay, by, cy) - PAD)), y1 = Math.min(TEX - 1, Math.ceil(Math.max(ay, by, cy) + PAD));
    for (let py = y0; py <= y1; py++) {
      for (let px = x0; px <= x1; px++) {
        const qx = px + 0.5, qy = py + 0.5;
        let u = ((by - cy) * (qx - cx) + (cx - bx) * (qy - cy)) / den;
        let v = ((cy - ay) * (qx - cx) + (ax - cx) * (qy - cy)) / den;
        let w = 1 - u - v;
        const inside = u >= -1e-4 && v >= -1e-4 && w >= -1e-4;
        const idx = py * TEX + px;
        if (!inside) {
          if (u * ha < -PAD || v * hb < -PAD || w * hc < -PAD || done[idx]) continue;
        }
        const L = f => a[f] * u + b[f] * v + c[f] * w;
        const p = [0, 1, 2].map(i => a.p[i] * u + b.p[i] * v + c.p[i] * w);
        const cl = [0, 1].map(i => a.c[i] * u + b.c[i] * v + c.c[i] * w);
        const s = shadeTexel(a.kind, px, py, p, cl, L("h"), L("e"), clamp(L("shade"), 0.4, 1.1));
        rgb[idx * 4] = s[0]; rgb[idx * 4 + 1] = s[1]; rgb[idx * 4 + 2] = s[2];
        hgt[idx] = s[3];
        if (inside) done[idx] = 2; else if (!done[idx]) done[idx] = 1;
      }
    }
  }

  const nrm = new Uint8ClampedArray(TEX * TEX * 4);
  for (let y = 0; y < TEX; y++) {
    for (let x = 0; x < TEX; x++) {
      const i = y * TEX + x;
      const at = (xx, yy) => {
        const j = Math.max(0, Math.min(TEX - 1, yy)) * TEX + Math.max(0, Math.min(TEX - 1, xx));
        return done[j] ? hgt[j] : hgt[i];
      };
      let dx = (at(x + 2, y) - at(x - 2, y)) / 4 * PPM * 0.9;
      let dy = (at(x, y + 2) - at(x, y - 2)) / 4 * PPM * 0.9;
      dx = clamp(dx, -0.8, 0.8); dy = clamp(dy, -0.8, 0.8);
      const l = Math.hypot(dx, dy, 1);
      nrm.set([128 - dx / l * 127, 128 - dy / l * 127, 128 + 127 / l, 255], i * 4);
    }
  }

  const toTexture = (data, srgb) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = TEX;
    canvas.getContext("2d").putImageData(new ImageData(data, TEX, TEX), 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.flipY = false;
    tex.anisotropy = 8;
    if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  return { map: toTexture(rgb, true), normalMap: toTexture(nrm, false) };
}

// ---------------------------------------------------------------- mesh
function geometry(tris) {
  const key = (g, p) => g + "|" + p.map(v => Math.round(v * 1e4)).join(",");
  const sum = new Map();
  const vec = p => new THREE.Vector3(...p);
  for (const t of tris) {
    const [a, b, c] = t.v.map(q => vec(q.p));
    const n = b.clone().sub(a).cross(c.clone().sub(a)); // area weighted
    // weight by corner angle so long thin faces do not drag the shading
    const P = [a, b, c];
    n.normalize();
    t.v.forEach((q, i) => {
      const e1 = P[(i + 1) % 3].clone().sub(P[i]), e2 = P[(i + 2) % 3].clone().sub(P[i]);
      const w = e1.angleTo(e2);
      const k = key(t.group, q.p);
      if (!sum.has(k)) sum.set(k, new THREE.Vector3());
      sum.get(k).addScaledVector(n, w);
    });
  }
  const pos = [], nor = [], uv = [];
  for (const t of tris) {
    // mirrored in x, so the winding turns over too
    for (const q of [t.v[0], t.v[2], t.v[1]]) {
      pos.push(-q.p[0], q.p[1], q.p[2]);
      const n = sum.get(key(t.group, q.p)).clone().normalize();
      nor.push(-n.x, n.y, n.z);
      uv.push(q.uv[0] / TEX, q.uv[1] / TEX);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export default function make() {
  const { tris, stuff } = build();
  const { map, normalMap } = paint([...tris, ...stuff]);
  const material = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.96, metalness: 0 });
  const group = new THREE.Group();
  group.name = "quilt";
  const body = new THREE.Mesh(geometry(tris), material);
  body.name = "quilt_body";
  const tuft = new THREE.Mesh(geometry(stuff), material);
  tuft.name = "stuffing";
  group.add(body, tuft);
  return group;
}
