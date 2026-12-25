import * as THREE from "three";

// A folded-steel toolbox with a roof-shaped lid. Metres out, millimetres inside.
const HL = 237;   // body half length (bead adds 3)
const HD = 104;   // body half depth
const H = 115;    // body height, up to the rim
const LD = 107;   // lid half depth
const LL = 240;   // lid half length
const S = 0.001;
const TEX = 1024;

// Lid cross-section, front to back: [z, y above the seam].
const PROF = [
  [109.8, 0], [109.8, 6], [107, 9], [107, 21], [72, 40], [36, 59],
  [8, 59], [-36, 59], [-107, 21], [-107, 0],
];
const PANEL = [0, 1, 2, 3, 3, 4, 4, 5, 6]; // smoothing panel of each segment
const ARC = PROF.reduce((a, p, i) => (i ? [...a, a[i - 1] + Math.hypot(p[0] - PROF[i - 1][0], p[1] - PROF[i - 1][1])] : [0]), []);
const LEN = ARC[ARC.length - 1];

// Atlas regions: pixel corner, the millimetres at its lower left, and pixels per millimetre.
const R = {
  lid:    { x: 0,   y: 0,   w: 712, h: 408, a0: -245, b0: -1,   s: 1.45 },
  front:  { x: 0,   y: 412, w: 712, h: 186, a0: -245, b0: -2,   s: 1.45 },
  back:   { x: 0,   y: 602, w: 712, h: 186, a0: -245, b0: -2,   s: 1.45 },
  bottom: { x: 0,   y: 792, w: 488, h: 220, a0: -244, b0: -110, s: 1.0 },
  endR:   { x: 716, y: 0,   w: 308, h: 178, a0: -111, b0: -2,   s: 1.38 },
  endL:   { x: 716, y: 181, w: 308, h: 178, a0: -111, b0: -2,   s: 1.38 },
  lidR:   { x: 716, y: 362, w: 308, h: 92,  a0: -111, b0: -2,   s: 1.38 },
  lidL:   { x: 716, y: 457, w: 308, h: 92,  a0: -111, b0: -2,   s: 1.38 },
  steel:  { x: 716, y: 553, w: 150, h: 150, a0: -83,  b0: -83,  s: 0.9 },
  dim:    { x: 871, y: 553, w: 153, h: 150, a0: -340, b0: -10,  s: 0.22, sy: 1.0 },
  tray:   { x: 716, y: 707, w: 308, h: 108, a0: -236, b0: -104, s: 0.65 },
  trayW:  { x: 716, y: 819, w: 308, h: 40,  a0: -340, b0: -4,   s: 0.45, sy: 1.0 },
  rim:    { x: 716, y: 863, w: 308, h: 40,  a0: -245, b0: -20,  s: 0.63, sy: 1.0 },
};

// ---------- geometry ----------

class Part {
  constructor() { this.t = []; this.g = 0; }
  // Triangle seen counter-clockwise from outside. uvp are the points used for mapping.
  tri(p, region, map, group, uvp = p, soft = []) {
    const r = R[region];
    const uv = uvp.map((q) => {
      const [a, b] = map(q);
      const px = r.x + Math.min(r.w - 1, Math.max(1, (a - r.a0) * r.s));
      const py = r.y + r.h - Math.min(r.h - 1, Math.max(1, (b - r.b0) * (r.sy ?? r.s)));
      return [px / TEX, 1 - py / TEX];
    });
    const g = group ?? `f${this.g++}`;
    this.t.push({ p, uv, g: p.map((_, i) => soft[i] ?? g) });
  }
  quad(a, b, c, d, region, map, group, uvp, soft = []) {
    const u = uvp ?? [a, b, c, d];
    const g = group ?? `f${this.g++}`;
    this.tri([a, b, c], region, map, g, [u[0], u[1], u[2]], [soft[0], soft[1], soft[2]]);
    this.tri([a, c, d], region, map, g, [u[0], u[2], u[3]], [soft[0], soft[2], soft[3]]);
  }
  geometry(origin = [0, 0, 0]) {
    const key = (g, v) => `${g}|${v[0].toFixed(2)},${v[1].toFixed(2)},${v[2].toFixed(2)}`;
    const sum = new Map();
    const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    for (const t of this.t) {
      A.fromArray(t.p[0]); B.fromArray(t.p[1]); C.fromArray(t.p[2]);
      const n = B.clone().sub(A).cross(C.clone().sub(A)); // area weighted
      t.p.forEach((v, i) => {
        const k = key(t.g[i], v);
        sum.set(k, (sum.get(k) || new THREE.Vector3()).add(n));
      });
    }
    const pos = [], nor = [], uv = [];
    for (const t of this.t) {
      t.p.forEach((v, i) => {
        pos.push((v[0] - origin[0]) * S, (v[1] - origin[1]) * S, (v[2] - origin[2]) * S);
        const n = sum.get(key(t.g[i], v)).clone().normalize();
        nor.push(n.x, n.y, n.z);
        uv.push(...t.uv[i]);
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  }
}

const mapFront = (p) => [p[0], p[1]];
const mapBack = (p) => [-p[0], p[1]];
const mapEndR = (p) => [-p[2], p[1]];
const mapEndL = (p) => [p[2], p[1]];
const mapTop = (p) => [p[0], p[2]];

// Eight-cornered outline, counter-clockwise from above, starting at the front left.
function ring(hl, hd, y, c = 7) {
  return [
    [-hl + c, y, hd], [hl - c, y, hd], [hl, y, hd - c], [hl, y, -hd + c],
    [hl - c, y, -hd], [-hl + c, y, -hd], [-hl, y, -hd + c], [-hl, y, hd - c],
  ];
}
const SIDES = [
  ["front", mapFront], ["front", mapFront], ["endR", mapEndR], ["endR", mapEndR],
  ["back", mapBack], ["back", mapBack], ["endL", mapEndL], ["endL", mapEndL],
];

// A tube along a path, with its ends left open (they are buried in a bracket or plate).
function tube(part, pts, radii, sides, region, map, caps = false) {
  const V = pts.map((p) => new THREE.Vector3(...p));
  const rings = [];
  let side = null;
  for (let i = 0; i < V.length; i++) {
    const dIn = i > 0 ? V[i].clone().sub(V[i - 1]).normalize() : null;
    const dOut = i < V.length - 1 ? V[i + 1].clone().sub(V[i]).normalize() : null;
    const d = (dIn && dOut ? dIn.clone().add(dOut) : dIn || dOut).normalize();
    if (!side) side = Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    side.sub(d.clone().multiplyScalar(side.dot(d))).normalize();
    const up = d.clone().cross(side);
    const r = Array.isArray(radii) ? radii[i] : radii;
    rings.push(Array.from({ length: sides }, (_, k) => {
      const a = (k / sides) * Math.PI * 2;
      return V[i].clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).toArray();
    }));
  }
  const g = `tube${part.g++}`;
  for (let i = 0; i < V.length - 1; i++) {
    for (let k = 0; k < sides; k++) {
      const j = (k + 1) % sides;
      part.quad(rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k], region, map, g);
    }
  }
  if (caps) {
    const a = rings[0], b = rings[rings.length - 1];
    for (let k = 1; k < sides - 1; k++) {
      part.tri([a[0], a[k + 1], a[k]], region, map);
      part.tri([b[0], b[k], b[k + 1]], region, map);
    }
  }
}

// A box from a centre and three half-axes (right handed). "skip" names hidden faces.
function box(part, c, ax, ay, az, region, map, skip = "") {
  const P = (i, j, k) => [0, 1, 2].map((n) => c[n] + i * ax[n] + j * ay[n] + k * az[n]);
  const faces = {
    F: [P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)],
    B: [P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1)],
    R: [P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1)],
    L: [P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)],
    T: [P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)],
    U: [P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)],
  };
  for (const [name, f] of Object.entries(faces)) if (!skip.includes(name)) part.quad(...f, region, map);
}

function buildBody() {
  const b = new Part();
  // Outer shell: foot fold, wall, rolled rim, rim top.
  const prof = [[-3.5, 0], [0, 4], [0, H - 10], [3, H - 6], [2.2, H], [-4, H]];
  const rings = prof.map(([o, y]) => ring(HL + o, HD + o, y));
  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < 8; j++) {
      const k = (j + 1) % 8;
      const q = [rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]];
      if (i === rings.length - 2) b.quad(...q, "rim", (p) => (j % 4 === 2 ? [p[2], p[0] > 0 ? HL - p[0] : HL + p[0]] : [p[0], HD - Math.abs(p[2])]));
      else b.quad(...q, ...SIDES[j]);
    }
  }
  const base = rings[0];
  for (let i = 1; i < 7; i++) b.tri([base[0], base[i + 1], base[i]], "bottom", mapTop);
  // Dim inside.
  const top = rings[rings.length - 1], low = ring(HL - 4, HD - 4, 10);
  const inMap = (p) => [p[0] + p[2], p[1]];
  for (let j = 0; j < 8; j++) {
    const k = (j + 1) % 8;
    b.quad(low[k], low[j], top[j], top[k], "dim", inMap);
  }
  for (let i = 1; i < 7; i++) b.tri([low[0], low[i], low[i + 1]], "dim", (p) => [p[0], 0]);
  // Hinge barrel along the back.
  tube(b, [[-205, H - 1, -LD - 1.5], [205, H - 1, -LD - 1.5]], 4.5, 5, "rim", (p) => [p[0], p[1] - H + 3], true);
  return b;
}

function buildTray() {
  const t = new Part();
  const y0 = H - 36, y1 = H - 11;
  const rect = (hx, z0, z1, y) => [[-hx, y, z1], [hx, y, z1], [hx, y, z0], [-hx, y, z0]];
  const oT = rect(231, -99, 42, y1), iT = rect(227, -95, 38, y1);
  const oB = rect(231, -99, 42, y0 - 2), iB = rect(227, -95, 38, y0);
  const wm = (p) => [p[0] + p[2], p[1] - y0];
  for (let j = 0; j < 4; j++) {
    const k = (j + 1) % 4;
    t.quad(oT[j], oT[k], iT[k], iT[j], "rim", (p) => [p[0] + p[2], -12]);
    t.quad(iB[k], iB[j], iT[j], iT[k], "trayW", wm);
    if (j === 0) t.quad(oB[j], oB[k], oT[k], oT[j], "trayW", wm);
  }
  t.quad(iB[0], iB[1], iB[2], iB[3], "tray", mapTop);
  return t;
}

// The hollow knocked into the lid's front right top corner.
const dentWeight = ([x, y, z]) => {
  const d2 = ((x - 238) / 80) ** 2 + ((y - 59) / 52) ** 2 + ((z - 36) / 66) ** 2;
  return d2 >= 1 ? 0 : (1 - d2) ** 1.3;
};
function dent(p) {
  const w = dentWeight(p);
  return [p[0] - 14 * w, p[1] - 25 * w, p[2] - 16 * w];
}

function buildLid() {
  const l = new Part(), h = new Part();
  const xs = [-LL, -LL + 6, 197, LL - 8, LL];
  // At the two ends the section shrinks a little, which makes a bevelled gable edge.
  const flat = (i, k) => {
    const x = xs[i];
    let [z, y] = PROF[k];
    if (Math.abs(x) === LL) { z -= Math.sign(z) * 4; if (y > 15) y -= 4; }
    return [x, y, z];
  };
  const G = xs.map((_, i) => PROF.map((__, k) => dent(flat(i, k))));
  for (let i = 0; i < xs.length - 1; i++) {
    for (let k = 0; k < PROF.length - 1; k++) {
      const uvp = [[xs[i], ARC[k]], [xs[i + 1], ARC[k]], [xs[i + 1], ARC[k + 1]], [xs[i], ARC[k + 1]]];
      const bevel = i === 0 || i === xs.length - 2;
      const group = `p${PANEL[k]}${bevel ? "e" + i : ""}`;
      const soft = [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]]
        .map(([m, n]) => (dentWeight(flat(m, n)) > 0.3 && n > 3 && n < 7 ? "dent" : null));
      l.quad(G[i][k], G[i + 1][k], G[i + 1][k + 1], G[i][k + 1], "lid", (p) => p, group, uvp, soft);
    }
  }
  // Gable ends.
  for (const [i, region, map] of [[0, "lidL", mapEndL], [xs.length - 1, "lidR", mapEndR]]) {
    const pts = PROF.map((_, k) => flat(i, k));
    const faces = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[2], p[1])), []);
    for (const f of faces) {
      let [a, b, c] = f.map((n) => pts[n]);
      const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
      if (nx * a[0] < 0) [b, c] = [c, b];
      l.tri([a, b, c].map(dent), region, map, `end${i}`, [a, b, c]);
    }
  }
  // Underside, seen through the gap.
  const inner = [[103, 0], [103, 10], [55, 28], [-55, 28], [-103, 10], [-103, 0]];
  const ix = 224;
  const inMap = (p) => [p[0] + p[2], 70 + p[1]];
  for (let k = 0; k < inner.length - 1; k++) {
    const [z0, y0] = inner[k], [z1, y1] = inner[k + 1];
    l.quad([ix, y0, z0], [-ix, y0, z0], [-ix, y1, z1], [ix, y1, z1], "dim", inMap);
  }
  for (const sx of [-1, 1]) {
    for (let k = 1; k < inner.length - 1; k++) {
      let tri = [inner[0], inner[k], inner[k + 1]].map(([z, y]) => [sx * ix, y, z]);
      const [a, b, c] = tri;
      const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
      if (nx * sx > 0) tri = [a, c, b];
      l.tri(tri, "dim", inMap);
    }
  }
  // The rolled edge's flat underside, a frame between outside and inside.
  const down = (a, b, c) => {
    const ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    l.tri(ny < 0 ? [a, b, c] : [a, c, b], "rim", (p) => [p[0] + p[2], 6]);
  };
  for (const [k, z] of [[0, 103], [PROF.length - 1, -103]]) {
    const out = G.map((s) => s[k]);
    const L = [-ix, 0, z], Rr = [ix, 0, z];
    down(L, out[0], out[1]);
    down(L, out[1], out[2]);
    down(L, out[2], Rr);
    down(Rr, out[2], out[3]);
    down(Rr, out[3], out[4]);
  }
  for (const [i, x] of [[0, -ix], [xs.length - 1, ix]]) {
    const a = G[i][0], b = G[i][PROF.length - 1];
    down(a, b, [x, 0, -103]);
    down(a, [x, 0, -103], [x, 0, 103]);
  }
  // Keepers for the two catches.
  const sm = (p) => [(Math.abs(p[0]) - 140) * 1.5, p[1] + p[2] - 120];
  for (const x of [-140, 140]) box(l, [x, 14, LD + 2.5], [12, 0, 0], [0, 5.5, 0], [0, 0, 2.5], "steel", sm, "B");
  // Hinge leaves. The right one still wraps the rod; the left is torn short of it.
  for (const [x, low] of [[-168, 7], [168, -3]]) {
    l.quad([x + 18, low, -LD - 2], [x - 18, low + (x < 0 ? 4 : 0), -LD - 2], [x - 18, 17, -LD - 1], [x + 18, 17, -LD - 1],
      "steel", (p) => [(p[0] - x) * 1.6, p[1] * 2]);
  }
  // Folding handle on the ridge, left a little raised towards the back.
  const up = Math.sin(0.5), back = Math.cos(0.5);
  const hp = (x, v) => [x, 64 + v * up, 15 - v * back];
  const hm = (p) => [p[0], (p[2] + p[1] - 72) * 1.2];
  tube(h, [hp(-72, 0), hp(-64, 36), hp(-42, 43), hp(42, 43), hp(64, 36), hp(72, 0)],
    [4, 4, 7.8, 7.8, 4, 4], 5, "steel", hm);
  for (const x of [-72, 72]) box(l, [x, 63, 15], [9, 0, 0], [0, 5, 0], [0, 0, 10], "steel", (p) => [p[0], p[2] + p[1] - 27], "U");
  return [l, h];
}

// The one catch still there, unlatched: plate, dropped lever and wire loop.
function buildCatch() {
  const c = new Part();
  const x = 140, py = H - 33;
  const m = (p) => [(p[0] - x) * 1.6, (p[1] - py) * 1.6 + (p[2] - HD) * 0.8];
  box(c, [x, py + 2, HD + 1.75], [17, 0, 0], [0, 21, 0], [0, 0, 1.75], "steel", m, "B");
  const a = 0.33, dy = -Math.cos(a), dz = Math.sin(a), len = 17;
  box(c, [x, py - 3 + dy * len, HD + 5.5 + dz * len], [11, 0, 0], [0, -dy * len, -dz * len], [0, dz * 2.2, -dy * 2.2], "steel", m);
  const by = Math.cos(0.42), bz = Math.sin(0.42);
  const at = (u, v) => [x + u, py + v * by, HD + 4.5 + v * bz];
  tube(c, [at(-8, -2), at(-9, 30), at(9, 30), at(8, -2)], 2.6, 3, "steel", m);
  return c;
}

// ---------- texture ----------

function hash(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
// -1..1, soft
const fbm = (x, y) => (noise(x, y) * 0.57 + noise(x * 2.13 + 7, y * 2.13 + 3) * 0.29 + noise(x * 4.7 + 1, y * 4.7 + 9) * 0.14) * 2 - 1;
const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (e0, e1, v) => { const t = clamp((v - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

const RED = rgb(0x733631), FADE = rgb(0x7d4a41), STEEL = rgb(0x6b6761), STEEL_PALE = rgb(0x66635e);
const RUST = rgb(0x674a36), RUST_DARK = rgb(0x47352b), STAIN = rgb(0x6a4132), DUST = rgb(0x948c80);

// Fine grain and a slow unevenness, so plain areas read as old material.
function grain(c, a, b, seed, k = 1) {
  const g = (noise(a / 1.3 + seed, b / 1.3) - 0.5) * 0.09 + (noise(a / 2.6, b / 2.6 + seed) - 0.5) * 0.04;
  const s = fbm(a / 75 + seed * 3.1, b / 55) * 0.075;
  return mul(c, 1 + (g + s) * k);
}
function paint(a, b, seed) {
  const f = smooth(-0.25, 0.7, fbm(a / 120 + seed, b / 80 + seed * 2));
  return grain(mix(RED, FADE, f * 0.75), a, b, seed);
}
// One ragged band of rust: "d" is the distance in from the edge, "w" its width.
function rust(c, d, w, a, b, seed) {
  const edge = w * (1 + 0.75 * fbm(a / 38 + seed, seed)) + 7 * fbm(a / 9 + seed, b / 9) + 2.5 * fbm(a / 3, b / 3 + seed);
  c = mix(c, STAIN, smooth(edge + 16, edge - 1, d) * 0.55 * clamp(0.6 + fbm(a / 6, b / 6 + 4)));
  const m = smooth(edge + 3, edge - 3.5, d);
  if (m <= 0) return c;
  let r = mix(RUST, RUST_DARK, clamp(0.45 + 0.9 * fbm(a / 13 + 5, b / 10 + seed) - d / (w * 3)));
  r = mul(r, 1 + (noise(a / 1.6, b / 1.6 + 11) - 0.5) * 0.22);
  return mix(c, r, m * 0.96);
}
// Paint rubbed through to steel: a soft strip "w" wide from an edge.
function rub(c, d, w, a, b, seed) {
  const edge = w * clamp(0.75 + 1.1 * fbm(a / 17 + seed, b / 17)) + 2.2 * fbm(a / 4, b / 4 + seed);
  c = mix(c, STAIN, smooth(edge + 6, edge, d) * 0.6);
  let s = grain(STEEL, a, b, seed + 2);
  s = mix(s, RUST, smooth(0.05, 0.6, fbm(a / 7 + 9, b / 7)) * 0.55);
  return mix(c, s, smooth(edge + 1.5, edge - 2, d) * 0.95);
}
// A soft dark or light line, to fake a fold or a step.
const line = (c, d, w, k) => mul(c, 1 + k * smooth(w, 0, Math.abs(d)));

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

// Body walls: "a" runs along the face, "b" is height, "half" is the face's half width.
function wall(a, b, seed, half) {
  let c = paint(a, b, seed);
  c = line(c, b - (H - 11.5), 3.5, -0.2);   // shade under the rolled rim
  c = line(c, b - (H - 3.5), 2.6, 0.14);    // light on its crown
  c = line(c, b - 4.5, 1.8, 0.1);
  const side = half - Math.abs(a);
  c = rust(c, b, 17 + 13 * smooth(70, 0, side), a, b, seed);
  // corners, most where hands and knocks reach
  const w = 3.2 + 7 * smooth(45, H, b) * smooth(-0.3, 0.5, fbm(seed * 5, a > 0 ? 3 : 8)) + 5 * smooth(40, 8, b);
  c = rub(c, side - 1.5, w, a, b, seed);
  c = rub(c, H - 2 - b, 0.2 + 7 * smooth(34, 0, side), a, b, seed + 1);
  return c;
}

function stencil() {
  const cv = document.createElement("canvas");
  cv.width = 200; cv.height = 40;
  const g = cv.getContext("2d");
  g.fillStyle = "#fff";
  g.font = "bold 25px Arial, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("No. 19", 100, 21);
  g.lineWidth = 2; g.strokeStyle = "#fff";
  g.strokeRect(46, 4, 108, 33);
  return g.getImageData(0, 0, 200, 40).data;
}

function drawTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  g.fillStyle = "#7a3f38";
  g.fillRect(0, 0, TEX, TEX);
  const img = g.getImageData(0, 0, TEX, TEX);
  const st = stencil();

  const fill = (name, fn) => {
    const r = R[name];
    for (let j = 0; j < r.h; j++) {
      for (let i = 0; i < r.w; i++) {
        const a = r.a0 + (i + 0.5) / r.s, b = r.b0 + (r.h - j - 0.5) / (r.sy ?? r.s);
        const c = fn(a, b, i, j);
        const o = ((r.y + j) * TEX + r.x + i) * 4;
        img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
      }
    }
  };

  fill("front", (a, b) => {
    let c = wall(a, b, 1, HL);
    // worn stamp in the middle
    const u = Math.floor(100 + a * 1.45), v = Math.floor(20 - (b - 66) * 1.45);
    if (u >= 0 && u < 200 && v >= 0 && v < 40) {
      const m = (st[(v * 200 + u) * 4 + 3] / 255) * clamp(0.55 + fbm(a / 8, b / 8));
      c = mix(c, rgb(0xb5a48c), m * 0.7);
    }
    // where the lost catch sat: paint kept darker, two holes with rubbed rings
    const gx = Math.abs(a + 140) - 17, gy = Math.abs(b - (H - 31)) - 21;
    const inside = smooth(1.5, -1.5, Math.max(gx, gy) + 1.2 * fbm(a / 5, b / 5));
    c = mix(c, grain(rgb(0x5f2b28), a, b, 4), inside * 0.8);
    c = line(c, Math.max(gx, gy), 2, -0.2);
    for (const hy of [H - 20, H - 43]) {
      const d = Math.hypot(a + 140, b - hy) + 0.6 * fbm(a / 2.5, b / 2.5);
      c = mix(c, RUST, smooth(11, 4, d + 3 * fbm(a / 4, b / 4)) * 0.9);
      c = mix(c, STEEL, smooth(1.6, 0, Math.abs(d - 5)) * clamp((hy - b) / 4) * 0.5);
      c = mix(c, rgb(0x2e2420), smooth(5, 3.6, d));
      if (b < hy) c = mix(c, RUST, smooth(3.5, 0.5, Math.abs(a + 140 + 1.5 * fbm(b / 6, 2))) * smooth(hy - 30, hy - 5, b) * 0.55 * smooth(3, 6, d));
    }
    // soft grime under the surviving catch
    c = mix(c, STAIN, smooth(34, 8, Math.hypot((a - 140) * 1.3, b - (H - 40))) * 0.55);
    return c;
  });
  fill("back", (a, b) => {
    let c = wall(a, b, 2, HL);
    c = rust(c, H - 11 - b, 3.5, a, b, 8); // seep below the hinge
    return c;
  });
  for (const [name, seed] of [["endR", 3], ["endL", 4]]) {
    fill(name, (a, b) => {
      let c = wall(a, b, seed, HD);
      // pressed swage: a long rounded panel
      const d = segDist(a, b, -52, 64, 52, 64) - 17;
      c = mul(c, 1 + smooth(3.5, 0, Math.abs(d)) * clamp((b - 64) / 12 + Math.abs(a) * 0) * -0.2);
      c = mul(c, 1 + smooth(3.5, 0, Math.abs(d)) * clamp((64 - b) / 12) * 0.16);
      return c;
    });
  }

  // The lid unwrapped: "a" along it, "v" across from the front edge over to the back.
  fill("lid", (a, v) => {
    let c = paint(a, v, 6);
    // sun has bleached the top
    const top = smooth(ARC[3], ARC[6], v) * smooth(ARC[8], ARC[7], v);
    c = mix(c, grain(rgb(0x83574d), a, v, 6), top * 0.4);
    for (const k of [3, 5, 7, 8]) c = line(c, v - ARC[k], 2.6, 0.13);
    c = line(c, v - 9, 1.8, -0.18);
    c = line(c, v - (LEN - 9), 1.8, -0.18);
    const side = LL - Math.abs(a);
    c = rust(c, v, 13 + 6 * smooth(60, 0, side), a, v, 6);
    c = rust(c, LEN - v, 10, a, v, 7);
    // rubbed gable edges and the four fold corners
    let fold = 0;
    for (const k of [3, 5, 7, 8]) fold = Math.max(fold, smooth(20, 0, Math.abs(v - ARC[k])));
    c = rub(c, side - 4, 1.5 + 4 * smooth(-0.4, 0.5, fbm(v / 40, a > 0 ? 2 : 7)) + 10 * fold, a, v, 6);
    // scraped hollow of the dent
    const dd = Math.hypot((a - 222) * 0.9, v - ARC[5] + 5);
    c = mix(c, grain(STEEL, a, v, 9), smooth(17, 3, dd + 9 * fbm(a / 8, v / 8)) * 0.6);
    c = mix(c, RUST, smooth(11, 1, dd + 8 * fbm(a / 5 + 3, v / 5)) * 0.7);
    // front edge worn by thumbs at the middle of the lip
    c = rub(c, Math.abs(v - 1), 3.5 * smooth(95, 20, Math.abs(a)), a, v, 10);
    return c;
  });
  for (const [name, seed] of [["lidR", 11], ["lidL", 12]]) {
    fill(name, (a, b) => {
      let c = paint(a, b, seed);
      c = line(c, b - 8, 2, -0.18);
      c = line(c, b - 4, 2.5, 0.12);
      c = rust(c, b, 10, a, b, seed);
      let d = 1e9;
      const pts = [[103, 0], [103, 21], [68, 36], [32, 55], [-32, 55], [-68, 36], [-103, 21], [-103, 0]];
      for (let i = 0; i < pts.length - 1; i++) d = Math.min(d, segDist(a, b, ...pts[i], ...pts[i + 1]));
      return rub(c, d - 0.5, 2.6 + 6 * smooth(30, 0, Math.min(Math.abs(Math.abs(a) - 103), Math.abs(Math.abs(a) - 32))), a, b, seed);
    });
  }

  fill("bottom", (a, b) => {
    let c = paint(a, b, 13);
    const d = Math.min(HL - Math.abs(a), HD - Math.abs(b));
    c = rust(c, d, 30, a + b, a - b, 13);
    return rub(c, d, 4, a, b, 13);
  });
  fill("steel", (a, b) => {
    let c = grain(STEEL_PALE, a * 1.5, b * 1.5, 14, 1.2);
    c = mix(c, RUST, smooth(-0.15, 0.55, fbm(a / 24 + 2, b / 18)) * 0.65);
    return mix(c, RUST_DARK, smooth(0.25, 0.7, fbm(a / 11, b / 11 + 6)) * 0.4);
  });
  fill("dim", (a, b) => {
    let c = grain(rgb(0x3f2724), a, b, 15);
    c = mix(c, rgb(0x352a25), smooth(0, 0.5, fbm(a / 60, b / 30)));
    return mul(c, 0.75 + 0.35 * clamp(b / H));
  });
  // The tray: dull bare steel with a skin of dust, darker into its corners.
  const trayBase = (a, b) => grain(mix(rgb(0x524f4a), DUST, 0.14 + 0.16 * fbm(a / 60, b / 45)), a, b, 16);
  fill("tray", (a, b) => {
    let c = trayBase(a, b);
    const d = Math.min(227 - Math.abs(a), 38 - b, b + 95);
    c = rust(c, d, 6, a, b, 16);
    return mul(c, 0.72 + 0.28 * smooth(0, 26, d));
  });
  fill("trayW", (a, b) => mul(trayBase(a, b), 0.68 + 0.34 * clamp(b / 24)));
  fill("rim", (a, b) => {
    const c = paint(a, b, 17);
    const d = Math.abs(b - 1);
    return rub(c, d, 4 * smooth(175, 232, Math.abs(a)) + 1.5 * smooth(0.25, 0.6, fbm(a / 30, 1)), a, b, 17);
  });

  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- assembly ----------

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: drawTexture(), roughness: 0.68, metalness: 0.22 });
  const group = new THREE.Group();
  group.name = "toolbox";
  const add = (name, part, origin) => {
    const m = new THREE.Mesh(part.geometry(origin), mat);
    m.name = name;
    group.add(m);
    return m;
  };
  add("body", buildBody());
  add("tray", buildTray());
  add("catch", buildCatch());

  // The lid turns on its hinge, and sits crooked: one end has slipped up off its seat.
  const pivot = [225, 0, -LD];
  const [shell, grip] = buildLid();
  const lid = add("lid", shell, pivot);
  const hinge = [0, 64, 15]; // the handle's own hinge line, in the lid
  const handle = add("handle", grip, hinge);
  handle.position.set((hinge[0] - pivot[0]) * S, hinge[1] * S, (hinge[2] - pivot[2]) * S);
  lid.add(handle);
  lid.position.set(pivot[0] * S, H * S, pivot[2] * S);
  lid.rotation.order = "YZX";
  lid.rotation.set(THREE.MathUtils.degToRad(-25), THREE.MathUtils.degToRad(1.3), THREE.MathUtils.degToRad(-1.8));
  return group;
}
