import * as THREE from "three";

// A used basket coffee filter, lying open with its old grounds. Units are metres.

const N = 40;                       // half-pleats round the wall (20 pleats)
const TAU = Math.PI * 2;
const BASE_R = 0.040;
const S_RING = [BASE_R, 0.066, 0.090, 0.108];   // distance from the middle of the flat sheet
const DEPTH = [0, 0.0017, 0.0027, 0.0031];      // how far a pleat stands in or out
const FLOOR = 0.0006;
const TEX = 512, DC = 208, PPM = 1870;          // sheet centre and pixels per metre in the atlas
const GC = 421, GPPM = 2200, CAKE = [-0.005, -0.004];

function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y);
  let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => 0.55 * noise(x, y) + 0.3 * noise(x * 2.3 + 7, y * 2.3 + 3) + 0.15 * noise(x * 5.1 + 1, y * 5.1 + 9);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// column angles, a little uneven
const R = rng(11);
const ANG = Array.from({ length: N }, (_, i) => (i + (R() - 0.5) * 0.3) * TAU / N);
const AMP = Array.from({ length: N }, () => 0.75 + R() * 0.45);
const LIFT = Array.from({ length: N }, () => (R() - 0.5) * 0.0022);

// the soft uneven waves of the flopped wall
const wave = (a) => 0.62 * Math.sin(2 * a - 1.3) + 0.42 * Math.sin(3 * a + 3.4);

// radius and height of the unpleated wall at each ring
const radius = (ring, w) => [BASE_R, 0.0550 + 0.0015 * w, 0.0682 + 0.0036 * w, 0.0797 + 0.0040 * w][ring];
const height = (ring, w) => [FLOOR, 0.0225 - 0.0010 * w, 0.0430 - 0.0058 * w, 0.0500 - 0.0098 * w][ring];

function wallPoint(i, ring, turn = 0) {
  const a = ANG[i] + turn;
  const w = wave(ANG[i]);
  const r = radius(ring, w) + (i % 2 ? -1 : 1) * DEPTH[ring] * AMP[i];
  const y = height(ring, w) + (ring === 3 ? LIFT[i] : 0);
  const s = S_RING[ring];
  return {
    p: new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a)),
    uv: [(DC + s * PPM * Math.cos(a)) / TEX, 1 - (DC + s * PPM * Math.sin(a)) / TEX],
  };
}

// a point lying just outside the wall, at an angle and a distance up the sheet
function outside(deg, s, gap) {
  const a = deg * Math.PI / 180, w = wave(a);
  const k = s < S_RING[2] ? 1 : 2;
  const t = (s - S_RING[k]) / (S_RING[k + 1] - S_RING[k]);
  const r = radius(k, w) + (radius(k + 1, w) - radius(k, w)) * t + DEPTH[k + 1] + gap;
  const y = height(k, w) + (height(k + 1, w) - height(k, w)) * t;
  return new THREE.Vector3(r * Math.cos(a), y, r * Math.sin(a));
}

// triangles with smooth normals along the paper and hard ones at the folds
function build(tris, creaseDeg) {
  const normals = tris.map(([a, b, c]) =>
    new THREE.Vector3().subVectors(b.p, a.p).cross(new THREE.Vector3().subVectors(c.p, a.p)));
  const key = (v) => `${v.p.x.toFixed(6)},${v.p.y.toFixed(6)},${v.p.z.toFixed(6)}`;
  const at = new Map();
  tris.forEach((t, f) => t.forEach((v) => {
    const k = key(v);
    if (!at.has(k)) at.set(k, []);
    at.get(k).push(f);
  }));
  const limit = Math.cos(creaseDeg * Math.PI / 180);
  const pos = [], nor = [], uv = [];
  tris.forEach((t, f) => {
    const own = normals[f].clone().normalize();
    t.forEach((v) => {
      const sum = new THREE.Vector3();
      at.get(key(v)).forEach((g) => {
        if (own.dot(normals[g].clone().normalize()) > limit) sum.add(normals[g]);
      });
      sum.normalize();
      pos.push(v.p.x, v.p.y, v.p.z);
      nor.push(sum.x, sum.y, sum.z);
      uv.push(...v.uv);
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

function paperTriangles() {
  const tris = [];
  const P = [];
  for (let ring = 0; ring < 4; ring++) P.push(Array.from({ length: N }, (_, i) => wallPoint(i, ring)));

  // flat bottom: a 20-sided sheet, no centre point
  const base = [];
  for (let i = 0; i < N; i += 2) base.push(P[0][i]);
  base[0].p.y = 0;
  let lo = 0, hi = base.length - 1;
  while (hi - lo > 1) {
    tris.push([base[lo], base[lo + 1], base[hi]]);
    lo++;
    if (hi - lo > 1) { tris.push([base[lo], base[hi - 1], base[hi]]); hi--; }
  }

  // the tear: column T splits from the rim down to the first ring
  const T = 6;
  const leftHigh = wallPoint(T, 2, -0.062), leftRim = wallPoint(T, 3, -0.105);
  leftHigh.p.y -= 0.002;
  leftRim.p.y -= 0.004;
  leftRim.p.x *= 1.015; leftRim.p.z *= 1.015;

  // wall
  for (let j = 0; j < N / 2; j++) {
    const i0 = 2 * j, i1 = 2 * j + 1, i2 = (2 * j + 2) % N;
    tris.push([P[0][i0], P[1][i0], P[1][i1]]);
    tris.push([P[0][i0], P[1][i1], P[0][i2]]);
    tris.push([P[1][i1], P[1][i2], P[0][i2]]);
  }
  for (let ring = 1; ring < 3; ring++) {
    for (let i = 0; i < N; i++) {
      const k = (i + 1) % N;
      if (i === T || i === T + 1) continue;
      let a = P[ring][i], b = P[ring][k], c = P[ring + 1][k], d = P[ring + 1][i];
      if (i === T - 1) {
        c = ring === 1 ? leftHigh : leftRim;
        if (ring === 2) b = leftHigh;
      }
      tris.push([a, d, c], [a, c, b]);
    }
  }

  // the two half-pleats beside the tear, with their corner folded over to the outside
  const tip = P[1][T], mid = P[2][T + 1], end = P[3][T + 2];
  const k7 = P[1][T + 1], k8 = P[1][T + 2], h8 = P[2][T + 2];
  tris.push([tip, mid, k7], [k7, mid, k8], [k8, mid, h8], [mid, end, h8]);

  // where the corner lands: its own shape mirrored in the crease, with the point curling away
  const lies = (v, deg, up, gap) => ({ p: outside(deg, up, gap), uv: v.uv });
  const e = lies(P[2][T], 70, 0.069, 0.0075);
  const f = lies(P[3][T], 83, 0.068, 0.0135);
  const g = lies(P[3][T + 1], 76, 0.095, 0.011);
  tris.push([tip, e, mid], [e, f, g], [e, g, mid], [mid, g, end]);
  return tris;
}

function groundsTriangles() {
  const q = rng(5);
  const make = (n, radius, y, turn) => Array.from({ length: n }, (_, i) => {
    const a = (i + turn + (q() - 0.5) * 0.35) * TAU / n;
    const r = radius * (0.88 + q() * 0.24);
    const x = CAKE[0] + r * Math.cos(a), z = CAKE[1] + r * Math.sin(a);
    const h = y(a) * (0.85 + q() * 0.3);
    return { a, p: new THREE.Vector3(x, h, z), uv: gUV(x, z) };
  });
  const gUV = (x, z) => [(GC + (x - CAKE[0]) * GPPM) / TEX, 1 - (GC + (z - CAKE[1]) * GPPM) / TEX];
  // heaped a little toward the back left
  const heap = (a) => 1 + 0.35 * Math.cos(a - 3.9);
  const foot = make(14, 0.0325, () => FLOOR + 0.0005, 0);
  const shoulder = make(9, 0.0225, (a) => 0.0082 * heap(a), 0.4);
  const centre = { p: new THREE.Vector3(CAKE[0] - 0.003, 0.0078, CAKE[1] - 0.002), uv: gUV(CAKE[0] - 0.003, CAKE[1] - 0.002) };
  const tris = [];
  let i = 0, j = 0;
  while (i < foot.length || j < shoulder.length) {
    const fa = i < foot.length ? (i + 1) / foot.length : 9;
    const sa = j < shoulder.length ? (j + 1) / shoulder.length : 9;
    const a = foot[i % 14], b = shoulder[j % 9];
    if (fa <= sa) { tris.push([a, b, foot[(i + 1) % 14]]); i++; }
    else { tris.push([a, b, shoulder[(j + 1) % 9]]); j++; }
  }
  for (let k = 0; k < 9; k++) tris.push([shoulder[k], centre, shoulder[(k + 1) % 9]]);
  return tris;
}

function paint() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(TEX, TEX);
  const paper = [197, 188, 169];
  const coffee = [101, 67, 37];
  const mix = (c, to, t) => { for (let k = 0; k < 3; k++) c[k] += (to[k] - c[k]) * t; };
  const column = (a) => {           // position among the columns, e.g. 3.4
    const step = TAU / N;
    let i = Math.floor(a / step);
    const at = (n) => ANG[((n % N) + N) % N] + Math.floor(n / N) * TAU;
    while (a < at(i)) i--;
    while (a >= at(i + 1)) i++;
    return i + (a - at(i)) / (at(i + 1) - at(i));
  };

  // the colour of the paper at one pixel of the flat sheet
  const sheet = (x, y) => {
    const dx = x + 0.5 - DC, dy = y + 0.5 - DC;
    const px = Math.hypot(dx, dy);
    const s = px / PPM;
    let a = Math.atan2(dy, dx); if (a < 0) a += TAU;
    const c = paper.slice();

    // old paper: slow unevenness and a fine grain
    const slow = fbm(x / 55, y / 55) - 0.5;
    mix(c, [182, 165, 134], clamp(slow * 0.9));
    const grain = (noise(x / 1.6, y / 1.6) - 0.5) * 13 + (hash(x, y) - 0.5) * 7 + slow * 9;
    for (let k = 0; k < 3; k++) c[k] += grain;

    // pleats: light on the ridges, shade in the folds, a fine crimp between
    const col = column(a);
    const near = Math.round(col);
    const away = Math.abs(col - near) * (TAU / N) * px;       // pixels from the fold
    const reach = smooth(BASE_R - 0.001, BASE_R + 0.02, s);
    const ridge = ((near % 2) + 2) % 2 === 0;
    const line = 1 - smooth(0.3, 2.6, away);
    if (ridge) mix(c, [229, 222, 205], line * 0.55 * reach);
    else mix(c, [132, 119, 97], line * 0.5 * reach);
    const half = Math.abs(col - Math.floor(col) - 0.5) * (TAU / N) * px;
    mix(c, [150, 138, 115], (1 - smooth(0.2, 1.7, half)) * 0.27 * smooth(0.05, 0.085, s));
    // the soft crease round the bottom
    const sector = TAU / 20;
    const flat = BASE_R * PPM * Math.cos(sector / 2) / Math.cos((((a % sector) + sector) % sector) - sector / 2);
    mix(c, [150, 136, 110], (1 - smooth(0.5, 4.5, Math.abs(px - flat))) * 0.34);

    // one coffee stain, climbing the pleats on the left and back
    const around = Math.atan2(Math.sin(a - 3.55), Math.cos(a - 3.55));
    const side = 1 - smooth(0.55, 1.85, Math.abs(around + (fbm(s * 90, a * 3) - 0.5) * 0.7));
    const wick = ridge ? 0 : (1 - smooth(0, 6, away)) * 0.007;
    const rag = (fbm(a * 7, 2.3) - 0.5) * 0.026 + (fbm(x / 11, y / 11) - 0.5) * 0.013;
    const top = 0.030 + 0.064 * side + (rag + wick) * (0.35 + side);
    const inside = 1 - smooth(top - 0.0045, top + 0.0016, s);
    const climb = smooth(0.038, 0.098, s);
    const blotch = 0.78 + 0.45 * fbm(x / 19 + 4, y / 19);
    const here = smooth(0.02, 0.35, side);
    mix(c, coffee, clamp(inside * here * (0.77 - 0.43 * climb) * blotch));
    // the dried tide line, stronger low down
    const spread = 0.0017 + 0.0036 * noise(x / 23, y / 23 + 5);
    const tide = Math.exp(-(((s - top + 0.0025) / spread) ** 2));
    mix(c, [112, 78, 46], clamp(tide * here * (0.54 - 0.22 * climb) * smooth(0.22, 0.72, fbm(x / 26 + 9, y / 26))));
    // the wet floor round the grounds
    const damp = 1 - smooth(0.028, 0.041, s + (fbm(x / 14, y / 14) - 0.5) * 0.018);
    mix(c, coffee, damp * 0.46 * blotch);
    return c;
  };

  for (let y = 0; y < TEX; y++) {
    for (let x = 0; x < TEX; x++) {
      const c = sheet(x, y);

      // the grounds, in their own corner of the sheet
      const gx = x + 0.5 - GC, gy = y + 0.5 - GC;
      const gr = Math.hypot(gx, gy);
      if (gr < 90) {
        const g = [60, 42, 29];
        mix(g, [96, 70, 47], smooth(0.42, 0.78, fbm(x / 17 + 30, y / 17)));
        mix(g, [38, 26, 18], smooth(0.5, 0.75, fbm(x / 9, y / 9 + 40)) * 0.8);
        const crumb = (noise(x / 2.1, y / 2.1) - 0.5) * 34 + (hash(x, y) - 0.5) * 20;
        for (let k = 0; k < 3; k++) g[k] += crumb;
        // the cake thins out raggedly into the damp paper under it
        const under = sheet(DC + (CAKE[0] + gx / GPPM) * PPM - 0.5, DC + (CAKE[1] + gy / GPPM) * PPM - 0.5);
        const ragged = gr + (fbm(x / 7, y / 7) - 0.5) * 26;
        mix(g, [112, 80, 52], smooth(45, 59, ragged));
        mix(g, under, smooth(55, 68, ragged));
        for (let k = 0; k < 3; k++) c[k] = g[k];
      }

      const o = (y * TEX + x) * 4;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // a dry crack across the cake, thinning from its edge
  const q = rng(21);
  let x = GC + 58, y = GC + 22;
  ctx.strokeStyle = "rgba(24,15,9,0.75)";
  ctx.lineCap = "round";
  for (let i = 0; i < 14; i++) {
    ctx.lineWidth = 2.4 * (1 - i / 15);
    ctx.beginPath(); ctx.moveTo(x, y);
    x -= 4 + q() * 3; y += (q() - 0.65) * 7;
    ctx.lineTo(x, y); ctx.stroke();
  }

  // the folded corner shows a cleaner face, and the crease and torn edges are worn
  const flat = (i, ring) => [DC + S_RING[ring] * PPM * Math.cos(ANG[i]), DC + S_RING[ring] * PPM * Math.sin(ANG[i])];
  const line = (pts, style, width) => {
    ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineJoin = "round";
    ctx.beginPath(); pts.forEach(([u, v], i) => (i ? ctx.lineTo(u, v) : ctx.moveTo(u, v))); ctx.stroke();
  };
  const crease = [flat(6, 1), flat(7, 2), flat(8, 3)], torn = [flat(6, 1), flat(6, 2), flat(6, 3)];
  ctx.fillStyle = "rgba(240,234,218,0.34)";
  ctx.beginPath();
  [flat(6, 1), flat(6, 2), flat(6, 3), flat(7, 3), flat(8, 3), flat(7, 2)]
    .forEach(([u, v], i) => (i ? ctx.lineTo(u, v) : ctx.moveTo(u, v)));
  ctx.fill();
  const at = (deg, s) => [DC + s * PPM * Math.cos(deg * Math.PI / 180), DC + s * PPM * Math.sin(deg * Math.PI / 180)];
  const under = [at(54, 0.066), at(70, 0.067), at(83, 0.065), at(82, 0.090), at(72, 0.108)];
  line(under, "rgba(100,82,58,0.05)", 20);
  line(under, "rgba(100,82,58,0.06)", 11);
  line([at(54, 0.072), at(65, 0.104)], "rgba(116,100,76,0.34)", 2.5);
  line(crease, "rgba(110,96,74,0.2)", 10);
  line(crease, "rgba(110,96,74,0.3)", 3.5);
  line(torn, "rgba(110,94,70,0.24)", 5);
  for (let i = 0; i < 90; i++) {
    const t = q() * 1.999, k = Math.floor(t), f = t - k;
    const u = torn[k][0] + (torn[k + 1][0] - torn[k][0]) * f + (q() - 0.5) * 5;
    const v = torn[k][1] + (torn[k + 1][1] - torn[k][1]) * f + (q() - 0.5) * 5;
    ctx.fillStyle = q() < 0.65 ? "rgba(236,230,214,0.45)" : "rgba(126,110,86,0.3)";
    ctx.fillRect(u - 1, v - 1, 1 + q() * 1.5, 1 + q() * 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const material = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.96, metalness: 0, side: THREE.DoubleSide });
  const group = new THREE.Group();
  group.name = "coffee-filter";
  const filter = new THREE.Mesh(build(paperTriangles(), 33), material);
  filter.name = "filter";
  const grounds = new THREE.Mesh(build(groundsTriangles(), 50), material);
  grounds.name = "grounds";
  group.add(filter, grounds);
  return group;
}
