// Old tin seaside pail, one of a set of toys from an abandoned house.
// 160 across the rim, 150 tall, wire bail lying against the side, out of one ear.
// All working units are millimetres; the geometry is written out in metres.
import * as THREE from "three";

const N = 16;                         // sides
const STEP = (Math.PI * 2) / N;
const TEX = 512;
const DEG = Math.PI / 180;

// ---------- noise ----------
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const fade = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return mix(
    mix(mix(c(0, 0, 0), c(1, 0, 0), u), mix(c(0, 1, 0), c(1, 1, 0), u), v),
    mix(mix(c(0, 0, 1), c(1, 0, 1), u), mix(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
// noise at a feature size in mm, centred on 0
const nz = (p, size, seed = 0) => noise(p.x / size + seed * 7.3, p.y / size + seed * 3.1, p.z / size + seed * 5.7) - 0.5;
const sm = (a, b, x) => fade(Math.min(1, Math.max(0, (x - a) / (b - a))));
const blend = (c, d, t) => [mix(c[0], d[0], t), mix(c[1], d[1], t), mix(c[2], d[2], t)];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// ---------- printed band ----------
const BAND = { lo: 38, hi: 96, r: 66, s: 4 };
function makePrint() {
  const W = Math.round(Math.PI * 2 * BAND.r * BAND.s), H = (BAND.hi - BAND.lo) * BAND.s;
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("2d", { willReadFrequently: true });
  g.scale(BAND.s, BAND.s);
  const X = (deg) => (deg * DEG + Math.PI) * BAND.r;
  const BRICK = "#93604f", BLUE = "#4f6a7e", STAR = "#865a50", CREAM = "#c3bba4", SAND = "#9a8560";

  function scallop(x, y, R, tilt, ink) {
    g.save(); g.translate(x, y); g.rotate(tilt * DEG);
    const hy = R * 0.5, L = R * 1.04, a0 = -58 * DEG, a1 = 58 * DEG, n = 6;
    const pt = (a, k) => [Math.sin(a) * L * k, hy - Math.cos(a) * L * k];
    g.fillStyle = ink;
    g.beginPath();
    g.moveTo(-R * 0.3, hy + 2.5); g.lineTo(-R * 0.24, hy - 3);
    g.lineTo(...pt(a0, 0.92));
    for (let i = 0; i < n; i++) {
      const m = a0 + ((i + 0.5) / n) * (a1 - a0), e = a0 + ((i + 1) / n) * (a1 - a0);
      g.quadraticCurveTo(...pt(m, 1.14), ...pt(e, i === n - 1 ? 0.92 : 0.99));
    }
    g.lineTo(R * 0.24, hy - 3); g.lineTo(R * 0.3, hy + 2.5);
    g.closePath(); g.fill();
    g.fillStyle = CREAM;                       // ribs
    for (let i = 1; i < n; i++) {
      const a = a0 + (i / n) * (a1 - a0);
      g.beginPath(); g.moveTo(0, hy - 2);
      g.lineTo(...pt(a - 2.6 * DEG, 0.94)); g.lineTo(...pt(a + 2.6 * DEG, 0.94));
      g.fill();
    }
    g.restore();
  }
  function whelk(x, y, R, tilt, ink) {
    g.save(); g.translate(x, y); g.rotate(tilt * DEG); g.scale(R / 20, R / 20);
    g.fillStyle = ink;
    g.beginPath();                             // spire to tail
    g.moveTo(0, -21);
    g.bezierCurveTo(4, -17, 6, -13, 5, -11);
    g.bezierCurveTo(10, -10, 11, -6, 9, -4);
    g.bezierCurveTo(17, -1, 15, 11, 3, 16);
    g.lineTo(-2, 22);
    g.bezierCurveTo(-3, 17, -4, 16, -7, 13);
    g.bezierCurveTo(-15, 7, -15, -1, -9, -4);
    g.bezierCurveTo(-11, -7, -8, -11, -5, -11);
    g.bezierCurveTo(-6, -14, -3, -17, 0, -21);
    g.fill();
    g.strokeStyle = CREAM; g.lineCap = "round";
    for (const [w, a, b, c] of [[1.5, [-4, -11], [0, -9.5], [5, -11]], [1.9, [-8, -4], [0, -1], [8.5, -4]]]) {
      g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...b, ...c); g.stroke();
    }
    g.fillStyle = CREAM;                       // mouth
    g.beginPath(); g.moveTo(5, 1); g.bezierCurveTo(12, 4, 8, 11, 1, 15); g.bezierCurveTo(5, 9, 2, 5, 5, 1); g.fill();
    g.restore();
  }
  function starfish(x, y, R, tilt) {
    g.save(); g.translate(x, y); g.rotate(tilt * DEG);
    const P = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r];
    g.fillStyle = STAR; g.beginPath();
    g.moveTo(...P(-36 * DEG, R * 0.4));
    for (let i = 0; i < 5; i++) {
      const a = i * 72 * DEG;
      g.quadraticCurveTo(...P(a - 15 * DEG, R * 0.55), ...P(a - 7 * DEG, R * 0.93));
      g.quadraticCurveTo(...P(a, R * 1.09), ...P(a + 7 * DEG, R * 0.93));
      g.quadraticCurveTo(...P(a + 15 * DEG, R * 0.55), ...P(a + 36 * DEG, R * 0.4));
    }
    g.fill();
    g.fillStyle = CREAM;
    for (let i = 0; i < 5; i++) {
      const a = i * 72 * DEG;
      for (const [k, r] of [[0.28, 1.5], [0.52, 1.25], [0.74, 1.0]]) { g.beginPath(); g.arc(...P(a, R * k), r, 0, 7); g.fill(); }
    }
    g.beginPath(); g.arc(0, 0, 1.8, 0, 7); g.fill();
    g.restore();
  }
  const bubbles = (x, y) => {
    g.fillStyle = BLUE;
    for (const [dx, dy, r] of [[0, 4, 2.6], [3.5, -3, 1.8], [-1.5, -8.5, 1.3]]) { g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); }
  };

  const mid = (BAND.hi - BAND.lo) / 2;
  // pinstripes top and bottom
  g.fillStyle = BRICK; g.fillRect(0, 3.2, X(180), 2);
  g.fillStyle = BLUE; g.fillRect(0, mid * 2 - 5.2, X(180), 2);
  // sandy ripple the shells sit on
  g.strokeStyle = SAND; g.lineWidth = 2.2; g.lineCap = "round";
  for (const [a, w, y] of [[-78, 17, 49], [-31, 13, 47], [29, 15, 49], [84, 12, 47], [149, 18, 48], [-148, 14, 49]]) {
    g.beginPath(); g.moveTo(X(a) - w / 2, y); g.quadraticCurveTo(X(a), y - 3, X(a) + w / 2, y); g.stroke();
  }
  starfish(X(2), mid + 1.5, 23, 9);
  scallop(X(-48), mid + 0.5, 19, -10, BRICK);
  whelk(X(47), mid, 19, 24, BLUE);
  whelk(X(-100), mid + 1, 17, -30, BLUE);
  scallop(X(103), mid + 1, 18, 12, BRICK);
  scallop(X(-160), mid, 16, 7, BLUE);
  whelk(X(160), mid, 17, 40, BRICK);
  bubbles(X(-24), mid - 4); bubbles(X(26), mid - 8); bubbles(X(76), mid + 3);
  bubbles(X(-75), mid - 3); bubbles(X(134), mid); bubbles(X(-130), mid + 2);
  return { W, H, d: g.getImageData(0, 0, W, H).data };
}

// ---------- paint ----------
const BLUE = [86, 112, 130], CREAM = [190, 182, 160];
const RUST = [93, 62, 43], RUST_D = [73, 50, 36], RUST_L = [106, 76, 55];
const GRIME = [96, 86, 72];

function grain(c, p) {
  const k = 1 + nz(p, 1.7, 1) * 0.075 + nz(p, 4.5, 2) * 0.035 + nz(p, 34, 3) * 0.11;
  return mul(c, k);
}
function rustColour(p) {
  let c = blend(RUST, RUST_D, sm(-0.02, 0.3, nz(p, 9, 4)));
  c = blend(c, RUST_L, sm(0.0, 0.32, nz(p, 6, 5)));
  c = mul(c, 1 + nz(p, 1.5, 6) * 0.2 - sm(0.22, 0.4, nz(p, 2.4, 7)) * 0.14);
  return c;
}
// lay rust over c: a is 0..1 coverage; the soft edge also leaves a brown stain
function rustOver(c, p, d) {
  // d: signed mm inside the ragged edge (positive = rusted)
  const e = d + nz(p, 6, 8) * 7 + nz(p, 2.4, 9) * 3.2;
  c = blend(c, [99, 91, 82], sm(-9, 1, e) * 0.5);
  return blend(c, rustColour(p), sm(-4, 3.2, e) * 0.96);
}
// runs from the rim: angle (deg), length (mm), half width (mm)
const RUNS = [[-118, 17, 3.0], [-66, 25, 3.6], [-54, 13, 2.4], [-9, 12, 2.6], [21, 22, 2.8], [29, 9, 2.0], [73, 14, 3.2], [128, 27, 4.2], [171, 12, 3.0]];

function sun(th) { return Math.pow(Math.max(0, Math.cos(angDiff(th, 68 * DEG))), 2); }

function paintWall(p, print) {
  const th = Math.atan2(p.x, p.z), y = p.y;
  const bleach = sun(th) * (0.85 + nz(p, 40, 10) * 0.4);
  let c = blend(BLUE, [132, 148, 154], bleach * 0.4);
  if (y > BAND.lo && y < BAND.hi) {
    let paper = blend(CREAM, [198, 193, 178], bleach * 0.6);
    // 2x2 samples of the print
    let ink = [0, 0, 0], a = 0;
    for (let i = 0; i < 4; i++) {
      const px = Math.floor(((th + Math.PI) * BAND.r + (i & 1 ? 0.22 : -0.22)) * BAND.s);
      const py = Math.floor((BAND.hi - y + (i & 2 ? 0.16 : -0.16)) * BAND.s);
      const o = (Math.min(print.H - 1, Math.max(0, py)) * print.W + ((px % print.W) + print.W) % print.W) * 4;
      const al = print.d[o + 3] / 255;
      ink[0] += print.d[o] * al; ink[1] += print.d[o + 1] * al; ink[2] += print.d[o + 2] * al; a += al;
    }
    if (a > 0) paper = blend(paper, mul(ink, 1 / a), (a / 4) * (1 - Math.min(0.78, bleach * 0.82)));
    c = paper;
  }
  c = grain(c, p);
  // lap seam down the back
  const s = angDiff(th, 171 * DEG) * 68;
  c = mul(c, 1 + 0.11 * Math.exp(-(((s + 1.6) / 1.3) ** 2)) - 0.17 * Math.exp(-(((s - 0.9) / 1.2) ** 2)));
  // shade under the rolled rim and in the groove above the foot ring
  c = mul(c, 1 - 0.26 * sm(136, 142, y));
  c = blend(c, GRIME, sm(32, 8, y) * 0.3);
  // rust round the foot
  const foot = 15 + nz(p, 27, 11) * 17 + nz(p, 11, 12) * 8;
  c = rustOver(c, p, foot - y);
  // rust creeping under the rim, and its runs
  const lip = 7 + nz(p, 22, 13) * 8 + nz(p, 9, 14) * 5;
  c = rustOver(c, p, y - (142 - Math.max(1.5, lip)));
  for (const [deg, len, w] of RUNS) {
    const t = (142 - y) / (len + 6);
    if (t < -0.1 || t > 1) continue;
    const dx = angDiff(th, deg * DEG) * (55 + y * 0.15) + nz(p, 7, 15) * 3;
    const wid = w * (1.15 - 0.55 * Math.max(0, t));
    const a = Math.exp(-((dx / wid) ** 2)) * (1 - sm(0.35, 1, t));
    c = blend(c, blend(RUST, RUST_L, 0.3 + nz(p, 3, 16)), a * 0.82);
  }
  return c;
}
function paintFoot(p) {
  let c = grain(BLUE, p);
  c = blend(c, rustColour(p), 0.9 + nz(p, 8, 17) * 0.2);
  // light on the ring's crown, dark in the groove above it
  c = mul(c, 1 + 0.12 * Math.exp(-(((p.y - 3.5) / 1.4) ** 2)) - 0.3 * sm(5, 7, p.y));
  return c;
}
function paintRim(p, t) {
  const th = Math.atan2(p.x, p.z);
  let c = grain(blend(BLUE, [132, 148, 154], 0.05 + sun(th) * 0.25), p);
  const cover = sm(-0.2, 0.05, nz(p, 19, 18) + nz(p, 6, 19) * 0.55 + nz(p, 2.2, 20) * 0.25);
  c = blend(c, rustColour(p), 0.64 + cover * 0.33);
  // t runs 0..3: under, outer face, crown, inner lip
  c = mul(c, 1 - 0.2 * sm(0.5, 0, t) + 0.07 * Math.exp(-(((t - 1.6) / 0.45) ** 2)) - 0.12 * sm(2.4, 3, t));
  return c;
}
function paintInner(p) {
  let c = grain([108, 108, 101], p);
  c = blend(c, GRIME, sm(-0.12, 0.25, nz(p, 31, 21) + nz(p, 9, 22) * 0.4) * 0.55);
  c = blend(c, GRIME, sm(55, 16, p.y) * 0.65);
  const lip = 6 + nz(p, 18, 23) * 8;
  c = rustOver(c, p, p.y - (146 - lip));
  return mul(c, 0.55 + 0.42 * sm(10, 140, p.y));
}
function paintSand(p) {
  let c = [150, 135, 109];
  c = mul(c, 1 + nz(p, 1.6, 24) * 0.3 + nz(p, 4, 25) * 0.13 + nz(p, 22, 26) * 0.2);
  const rr = Math.hypot(p.x, p.z);
  c = blend(c, GRIME, sm(36, 55, rr) * 0.55);
  return mul(c, 0.93);
}
function paintUnder(p) {
  const rr = Math.hypot(p.x, p.z);
  let c = grain([104, 104, 98], p);
  c = rustOver(c, p, rr - 43);
  return c;
}
// ears: (s, t) are mm across and up the tab from the wire's hole
function paintEar(p, s, t) {
  let c = grain(mul(BLUE, 0.86), p);
  const d = Math.hypot(s, t);
  // a little rust creeping in from the tab's lower edge and round the hole
  c = rustOver(c, p, Math.max(-6 - t + nz(p, 9, 30) * 6, 4.6 - d + nz(p, 5, 31) * 5));
  // pressed boss round the hole, lit from above
  c = mul(c, 1 + Math.exp(-(((d - 4.8) / 1.3) ** 2)) * 0.22 * (t / (d + 0.1)));
  return blend(c, [34, 30, 27], sm(4.0, 2.8, d));
}
function paintWire(p) {
  let c = grain([122, 120, 113], p);
  c = blend(c, [104, 90, 74], sm(-0.05, 0.3, nz(p, 26, 27)) * 0.7);
  return c;
}

// ---------- geometry ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const polar = (r, th, y) => V(Math.sin(th) * r, y, Math.cos(th) * r);

// the dent: pushes the rim in, front left, fading down the wall
const DENT = -32 * DEG;
function dented(p) {
  const d = Math.abs(angDiff(Math.atan2(p.x, p.z), DENT));
  const w = d < 62 * DEG ? Math.cos((d / (62 * DEG)) * Math.PI / 2) ** 2 : 0;
  const h = p.y >= 141 ? 1 : p.y >= 108 ? mix(0.5, 1, (p.y - 108) / 33) : p.y >= 7 ? 0.5 * (p.y - 7) / 101 : 0;
  if (w === 0 || h === 0) return p.clone();
  const r = Math.hypot(p.x, p.z), k = (r - 30 * w * h) / r;
  return V(p.x * k, p.y - 9 * w * h * sm(100, 142, p.y), p.z * k);
}

export default function make() {
  const tris = { pail: [], handle: [] };
  // a corner: q = rest position (painted), p = built position, uv in texture pixels
  const corner = (q, u, v, extra = {}) => ({ q, p: extra.p || dented(q), u, v, ...extra });
  const tri = (list, group, paint, a, b, c) => list.push({ group, paint, c: [a, b, c] });
  const pail = tris.pail;

  // texture columns, a little wider at the front
  const weights = [...Array(N)].map((_, j) => 1 + 0.3 * Math.cos((j + 0.5) * STEP));
  const total = weights.reduce((a, b) => a + b, 0);
  const col = [4];
  for (const w of weights) col.push(col[col.length - 1] + (w / total) * (TEX - 8));
  // column j runs from angle j*STEP; j = 0 starts at the front

  // a band of the lathe between two profile points
  function band(group, paint, a, b, va, vb, ta, tb) {
    for (let j = 0; j < N; j++) {
      const c = (pt, jj, v, t) => corner(polar(pt[0], jj * STEP, pt[1]), col[jj], v, { t });
      const A = c(a, j, va, ta), B = c(a, j + 1, va, ta), C = c(b, j + 1, vb, tb), D = c(b, j, vb, tb);
      tri(pail, group, paint, A, B, C);
      tri(pail, group, paint, A, C, D);
    }
  }

  const FOOT = [[56, 0], [58.4, 3.5], [55.6, 7]];
  const WALL_LO = [55.6, 7], WALL_HI = [76.3, 142];
  const wallR = (y) => mix(WALL_LO[0], WALL_HI[0], (y - 7) / 135);
  const RIM = [WALL_HI, [80, 145.6], [77.4, 150], [73.8, 146.6]];
  const SAND_R = 53.2;

  // outer wall: texture rows 4..262. A middle ring only where the dent bends it.
  const wv = (y) => mix(262, 4, (y - 7) / 135);
  const midCols = new Set([13, 14, 15, 0]), MID = 108;
  for (let j = 0; j < N; j++) {
    const c = (jj, y) => corner(polar(wallR(y), jj * STEP, y), col[jj], wv(y));
    const l = midCols.has(j), r = midCols.has((j + 1) % N);
    const A = c(j, 7), B = c(j + 1, 7), C = c(j + 1, 142), D = c(j, 142);
    const T = (x, y, z) => tri(pail, "wall", "wall", x, y, z);
    if (l && r) {
      const L = c(j, MID), R = c(j + 1, MID);
      T(A, B, R); T(A, R, L); T(L, R, C); T(L, C, D);
    } else if (r) {
      const R = c(j + 1, MID);
      T(A, B, R); T(A, R, D); T(R, C, D);
    } else if (l) {
      const L = c(j, MID);
      T(A, B, L); T(L, B, C); T(L, C, D);
    } else { T(A, B, C); T(A, C, D); }
  }

  // foot ring: rows 302..318
  band("foot", "foot", FOOT[0], FOOT[1], 318, 310);
  band("foot", "foot", FOOT[1], FOOT[2], 310, 302);
  // rolled rim: rows 266..298
  for (let i = 0; i < 3; i++) band("rim", "rim", RIM[i], RIM[i + 1], 298 - i * 10.6, 298 - (i + 1) * 10.6, i, i + 1);

  // inside wall, with a sand surface banked a little to the back
  const sandY = [...Array(N)].map((_, j) => 15.5 - Math.cos(j * STEP + 0.5) * 3.2 + (hash(j, 3, 9) - 0.5) * 1.8);
  for (let j = 0; j < N; j++) {
    const top = (jj) => corner(polar(RIM[3][0], jj * STEP, RIM[3][1]), col[jj], 324);
    const bot = (jj) => corner(polar(SAND_R, jj * STEP, sandY[jj % N]), col[jj], 420);
    const A = top(j), B = top(j + 1), C = bot(j + 1), D = bot(j);
    tri(pail, "inner", "inner", A, B, C);
    tri(pail, "inner", "inner", A, C, D);
  }
  // flat polygons with no centre point, zipped across
  function cap(group, paint, ring, up, cx, cy, rad) {
    const c = (j) => {
      const q = ring[j % N];
      return corner(q, cx + (q.x / 60) * rad, cy - (q.z / 60) * rad);
    };
    let lo = 0, hi = N - 1;
    const order = [];
    while (hi - lo > 1) {
      order.push([lo, lo + 1, hi]); lo++;
      if (hi - lo > 1) { order.push([lo, hi - 1, hi]); hi--; }
    }
    for (const [a, b, d] of order) {
      if (up) tri(pail, group, paint, c(a), c(b), c(d));
      else tri(pail, group, paint, c(a), c(d), c(b));
    }
  }
  cap("sand", "sand", sandY.map((y, j) => polar(SAND_R, j * STEP, y)), true, 46, 467, 42);
  cap("under", "under", [...Array(N)].map((_, j) => polar(FOOT[0][0], j * STEP, 0)), false, 138, 467, 42);

  // distance from the axis to the built wall at this angle and height
  const wallMesh = new THREE.Mesh(toGeometry(pail.filter((t) => t.group === "wall")), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const ray = new THREE.Raycaster();
  function surface(th, y) {
    const from = polar(200, th, y);
    ray.set(from, V(-from.x, 0, -from.z).normalize());
    const hit = ray.intersectObject(wallMesh)[0];
    return hit ? 200 - hit.distance : wallR(y);
  }

  // ears: a small rounded tab either side
  const EAR_Y = 130;
  const outline = [[-5.5, 8], [5.5, 8], [9.5, 0], [6, -10], [-6, -10], [-9.5, 0]]; // across, up
  function ear(side, ox) {
    const th = side * 90 * DEG;
    const right = V(Math.cos(th), 0, -Math.sin(th));
    const out = V(Math.sin(th), 0, Math.cos(th));
    const face = surface(th, EAR_Y) + 4.2;
    const at = (s, t, depth) => out.clone().multiplyScalar(depth).addScaledVector(right, s).add(V(0, EAR_Y + t, 0));
    const c = (s, t, depth) => {
      const q = at(s, t, depth);
      return corner(q, ox + s * 1.55, 448 - t * 1.55, { p: q, s, t });
    };
    const base = outline.map(([s, t]) => {
      const flat = at(s, t, 75);
      const r = surface(Math.atan2(flat.x, flat.z), EAR_Y + t) - 0.6;
      const q = polar(r, Math.atan2(flat.x, flat.z), EAR_Y + t);
      return corner(q, ox + s * 2.4, 448 - t * 2.4, { p: q, s: s * 1.5, t: t * 1.5 });
    });
    const top = outline.map(([s, t]) => c(s * 0.66, t * 0.66, face));
    const n = outline.length;
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n;
      // outline runs clockwise seen from outside
      tri(pail, "ear" + side, "ear", base[i], top[k], base[k]);
      tri(pail, "ear" + side, "ear", base[i], top[i], top[k]);
    }
    for (let i = 1; i < n - 1; i++) tri(pail, "ear" + side, "ear", top[0], top[i + 1], top[i]);
    return face;
  }
  ear(1, 212);
  const leftFace = ear(-1, 270);

  // bail: held in the left ear, lying against the front, bent, free at the right
  // [angle, height, stand-off from the wall]; it has slipped out of the right ear
  const WR = 2.4;
  const path = [
    [-86, 127.5, 6.5], [-73, 117, 1.2], [-58, 108, 0.8], [-43, 103, 0.8], [-27, 101, 1.0],
    [-10, 100, 1.5], [9, 111, 3.5], [25, 106, 1.2], [42, 102, 1.0],
    [58, 101, 1.5], [73, 101, 4], [87, 100, 9], [98, 100, 15], [100, 112, 15],
  ].map(([deg, y, off]) => polar(surface(deg * DEG, y) + WR + off, deg * DEG, y));
  path.unshift(polar(leftFace - 2.5, -90 * DEG, EAR_Y));
  tube(path, WR, 3);

  function tube(pts, radius, sides) {
    const tangents = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      return b.clone().sub(a).normalize();
    });
    let normal = V(0, 1, 0);
    const lengths = [0];
    for (let i = 1; i < pts.length; i++) lengths.push(lengths[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const len = lengths[lengths.length - 1];
    const rings = pts.map((p, i) => {
      const t = tangents[i];
      normal = normal.clone().addScaledVector(t, -normal.dot(t)).normalize();
      const bi = t.clone().cross(normal).normalize();
      return [...Array(sides + 1)].map((_, k) => {
        const a = (k / sides) * Math.PI * 2;
        const q = p.clone().addScaledVector(normal, Math.cos(a) * radius).addScaledVector(bi, Math.sin(a) * radius);
        return corner(q, 190 + (lengths[i] / len) * 316, 482 + (k / sides) * 22, { p: q });
      });
    });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < sides; k++) {
      const A = rings[i][k], B = rings[i][k + 1], C = rings[i + 1][k + 1], D = rings[i + 1][k];
      tri(tris.handle, "wire", "wire", A, B, C);
      tri(tris.handle, "wire", "wire", A, C, D);
    }
    const first = rings[0], last = rings[rings.length - 1];
    for (let k = 1; k < sides - 1; k++) {
      tri(tris.handle, "end0", "wire", first[0], first[k + 1], first[k]);
      tri(tris.handle, "end1", "wire", last[0], last[k], last[k + 1]);
    }
  }

  // ---------- bake the texture: every texel is painted from its place on the pail ----------
  const print = makePrint();
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  const img = g.createImageData(TEX, TEX);
  const painters = {
    wall: (q) => paintWall(q, print), foot: paintFoot, rim: (q, e) => paintRim(q, e.t),
    inner: paintInner, sand: paintSand, under: paintUnder,
    ear: (q, e) => paintEar(q, e.s, e.t), wire: paintWire,
  };
  const done = new Uint8Array(TEX * TEX);
  const all = [...tris.pail, ...tris.handle];
  // first a padded pass for the gutters, then the exact one on top
  for (const margin of [2.5, 0.02]) {
    for (const { paint, c } of all) {
      const [a, b, d] = c;
      const den = (b.v - d.v) * (a.u - d.u) + (d.u - b.u) * (a.v - d.v);
      if (Math.abs(den) < 1e-6) continue;
      const x0 = Math.max(0, Math.floor(Math.min(a.u, b.u, d.u) - margin)), x1 = Math.min(TEX - 1, Math.ceil(Math.max(a.u, b.u, d.u) + margin));
      const y0 = Math.max(0, Math.floor(Math.min(a.v, b.v, d.v) - margin)), y1 = Math.min(TEX - 1, Math.ceil(Math.max(a.v, b.v, d.v) + margin));
      const area = Math.abs(den);
      const ha = area / Math.hypot(b.u - d.u, b.v - d.v), hb = area / Math.hypot(a.u - d.u, a.v - d.v), hd = area / Math.hypot(a.u - b.u, a.v - b.v);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        let wa = ((b.v - d.v) * (px - d.u) + (d.u - b.u) * (py - d.v)) / den;
        let wb = ((d.v - a.v) * (px - d.u) + (a.u - d.u) * (py - d.v)) / den;
        let wd = 1 - wa - wb;
        const off = Math.min(wa * ha, wb * hb, wd * hd);
        if (off < -margin) continue;
        if (margin > 1 && done[y * TEX + x] && off < 0) continue;
        wa = Math.max(0, wa); wb = Math.max(0, wb); wd = Math.max(0, wd);
        const s = wa + wb + wd; wa /= s; wb /= s; wd /= s;
        const q = V(0, 0, 0).addScaledVector(a.q, wa).addScaledVector(b.q, wb).addScaledVector(d.q, wd);
        const e = {};
        for (const k of ["t", "s"]) if (a[k] !== undefined) e[k] = a[k] * wa + b[k] * wb + d[k] * wd;
        const col_ = painters[paint](q, e);
        const o = (y * TEX + x) * 4;
        img.data[o] = col_[0]; img.data[o + 1] = col_[1]; img.data[o + 2] = col_[2]; img.data[o + 3] = 255;
        done[y * TEX + x] = 1;
      }
    }
  }
  // grow each area into the gutter so no stray tone bleeds in at a seam
  for (let pass = 0; pass < 7; pass++) {
    const grown = [];
    for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
      const i = y * TEX + x;
      if (done[i]) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx, yy = y + dy, k = yy * TEX + xx;
        if (xx < 0 || yy < 0 || xx >= TEX || yy >= TEX || !done[k]) continue;
        img.data.copyWithin(i * 4, k * 4, k * 4 + 4);
        grown.push(i);
        break;
      }
    }
    for (const i of grown) done[i] = 1;
  }
  // the rest takes a mid tone
  for (let i = 0; i < TEX * TEX; i++) if (!done[i]) img.data.set([96, 96, 92, 255], i * 4);
  g.putImageData(img, 0, 0);

  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.56, metalness: 0.22 });

  const group = new THREE.Group();
  group.name = "sand pail";
  for (const name of ["pail", "handle"]) {
    const geo = toGeometry(tris[name]);
    geo.scale(0.001, 0.001, 0.001);
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

// flat list of triangles to geometry; normals are smoothed within a named group only
function toGeometry(list) {
  const key = (t, c) => `${t.group}:${Math.round(c.p.x * 100)},${Math.round(c.p.y * 100)},${Math.round(c.p.z * 100)}`;
  const sums = new Map();
  for (const t of list) {
    const [a, b, c] = t.c.map((k) => k.p);
    const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    t.c.forEach((k, i) => {
      const u = t.c[(i + 1) % 3].p.clone().sub(k.p), v = t.c[(i + 2) % 3].p.clone().sub(k.p);
      const id = key(t, k);
      if (!sums.has(id)) sums.set(id, new THREE.Vector3());
      sums.get(id).addScaledVector(n, u.angleTo(v));
    });
  }
  const pos = [], nor = [], uv = [];
  for (const t of list) for (const c of t.c) {
    const n = sums.get(key(t, c)).clone().normalize();
    pos.push(c.p.x, c.p.y, c.p.z);
    nor.push(n.x, n.y, n.z);
    uv.push(c.u / TEX, 1 - c.v / TEX);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return geo;
}
