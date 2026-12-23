import * as THREE from "three";

// A bedsheet dropped and dragged: twisted to a rope at -X, spread to a hemmed end at +X.
// One continuous sheet. u runs from the rope tip (0) to the hem (1), v across (-1..1).

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function hash(x, y) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(xi, yi), hash(xi + 1, yi), sx), lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), sx), sy);
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.13 + 7, y * 2.13 + 3) * 0.3 + noise(x * 4.7 + 1, y * 4.7 + 9) * 0.15;

// smooth curve through [u, value] keys
function curve(keys) {
  return (u) => {
    const n = keys.length;
    if (u <= keys[0][0]) return keys[0][1];
    if (u >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0;
    while (u > keys[i + 1][0]) i++;
    const [u0, a] = keys[i], [u1, b] = keys[i + 1];
    const slope = (k) => {
      const p = keys[Math.max(0, k - 1)], q = keys[Math.min(n - 1, k + 1)];
      return (q[1] - p[1]) / (q[0] - p[0]);
    };
    const t = (u - u0) / (u1 - u0), d = u1 - u0, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * d * slope(i) + (-2 * t3 + 3 * t2) * b + (t3 - t2) * d * slope(i + 1);
  };
}

const spineX = curve([[0, -0.745], [0.1, -0.615], [0.2, -0.485], [0.3, -0.35], [0.45, -0.15], [0.7, 0.24], [1, 0.745]]);
const spineZ = curve([[0, 0.135], [0.1, 0.035], [0.2, -0.04], [0.3, -0.045], [0.45, -0.005], [0.7, 0.01], [1, 0]]);
const halfL = curve([[0.3, 0.07], [0.4, 0.125], [0.52, 0.225], [0.65, 0.325], [0.8, 0.4], [0.92, 0.43], [1, 0.46]]);
const halfR = curve([[0.3, 0.07], [0.4, 0.13], [0.52, 0.235], [0.65, 0.33], [0.8, 0.405], [0.92, 0.445], [1, 0.45]]);
const ropeR = curve([[0, 0.05], [0.028, 0.031], [0.065, 0.049], [0.13, 0.05], [0.2, 0.054], [0.265, 0.074], [0.33, 0.068], [0.45, 0.05]]);

const U_RING = [0, 0.028, 0.054, 0.08, 0.106, 0.132, 0.158, 0.184, 0.21, 0.236, 0.26, 0.284, 0.308];
const U_FAN = [0.355, 0.4, 0.45, 0.51, 0.575, 0.645, 0.715, 0.785, 0.85, 0.905, 0.942, 0.972, 1.0];
const NRING = 9;
const RIP_V = 0.21, RIP_U = 0.585;

// the three rope-like folds: where they lie across the sheet, how high, where they die
const foldC = {
  A: (u) => -0.585 + 0.07 * Math.sin((u - 0.4) * 6.5),
  B: (u) => -0.13 - 0.09 * ss(0.5, 0.9, u) + 0.035 * Math.sin(u * 11),
  C: (u) => 0.52 + 0.06 * Math.sin((u - 0.6) * 5),
};
const foldH = {
  A: (u) => 0.082 * ss(0.31, 0.45, u) * (1 - ss(0.7, 0.97, u)),
  B: (u) => 0.118 * ss(0.31, 0.43, u) * (1 - ss(0.66, 0.9, u)),
  C: (u) => 0.088 * ss(0.31, 0.47, u) * (1 - ss(0.66, 0.955, u)),
};
const leanB = (u) => ss(0.42, 0.55, u) * (1 - ss(0.73, 0.86, u));

// fan columns: [kind, index]
const COLS = [
  ["edge", -1],
  ["A", 0], ["A", 1], ["A", 2], ["A", 3], ["A", 4],
  ["B", 0], ["B", 1], ["B", 2], ["B", 3], ["B", 4],
  ["rip", 0], ["rip", 1],
  ["C", 0], ["C", 1], ["C", 2], ["C", 3], ["C", 4],
  ["flat", 0.83],
  ["edge", 1],
];

function colShape(kind, k, u) {
  if (kind === "edge") return [k, 0];
  if (kind === "flat") return [k, 0];
  if (kind === "rip") return [RIP_V, 0];
  if (kind === "B") {
    const l = leanB(u);
    const dv = lerp([-0.18, -0.1, 0, 0.1, 0.18][k], [-0.17, -0.11, 0.035, 0.175, 0.05][k], l);
    const hh = lerp([0, 0.7, 1, 0.7, 0][k], [0, 0.78, 1, 0.55, 0.02][k], l);
    return [foldC.B(u) + dv, hh * foldH.B(u)];
  }
  const dv = [-0.15, -0.085, 0, 0.085, 0.15][k];
  return [foldC[kind](u) + dv, [0, 0.72, 1, 0.72, 0][k] * foldH[kind](u)];
}

// how far the hem end is bowed back along x
const bow = (v) => -0.042 * v * v + 0.016 * Math.sin(2.6 * v + 0.6) - (v < -0.7 ? 0.03 * ss(-0.7, -1, v) : 0);

function fanPoint(ci, u) {
  const [kind, k] = COLS[ci];
  const [v, h] = colShape(kind, k, u);
  const half = v < 0 ? halfL(u) : halfR(u);
  let x = spineX(u) + bow(v) * ss(0.55, 1, u);
  let z = spineZ(u) + v * half;
  const ground = 0.004 + 0.011 * noise(x * 7 + 3, z * 7 + 11) * (1 - ss(0.9, 1, u));
  let y = ground + h;
  // soft waver of the long side edges
  if (kind === "edge") {
    z += k * 0.014 * Math.sin(u * 17 + k * 2) * ss(0.45, 0.6, u) * (1 - ss(0.88, 1, u));
    y = 0.004 + (k > 0 ? 0.022 * Math.exp(-(((u - 0.72) / 0.09) ** 2)) : 0);
  }
  // the rolled hem
  if (Math.abs(u - 0.972) < 0.001) y += 0.011;
  // the rip opens toward the hem, one lip curling up
  if (kind === "rip") {
    const g = clamp((u - RIP_U) / (1 - RIP_U));
    const open = Math.pow(g, 0.85);
    // a tear wanders as it runs: both lips follow the same crooked line
    const at = U_FAN.indexOf(u);
    z += [0, 0, 0, 0, 0, -0.022, 0.014, -0.02, 0.012, -0.012, -0.004, 0, 0.004][at] || 0;
    if (k === 0) { z -= 0.036 * open; y += 0.004 * g; }
    else {
      const flap = ss(0.72, 1, u);
      z += 0.06 * open + 0.035 * flap;
      y += 0.03 * g + 0.055 * flap;
      x -= 0.07 * flap;
    }
  }
  if (kind === "C" && k === 0) { y += 0.016 * ss(0.78, 1, u); x -= 0.012 * ss(0.78, 1, u); }
  return new THREE.Vector3(x, y, z);
}

// ring columns for the twisted rope: v -1..1, the two side edges meeting underneath
function ringPoint(i, u) {
  const v = -1 + (2 * i) / NRING;
  const j = i % NRING;
  const lobe = [1.22, 0.98, 0.79][j % 3];
  const R = ropeR(u);
  const twist = Math.PI * 2.05 * (1 - u / 0.308);
  const th = Math.PI / 2 - v * Math.PI + twist * (u > 0.308 ? 0 : 1);
  const r = R * lobe;
  // every ring rests on the ground
  let low = 1e9;
  for (let n = 0; n < NRING; n++) {
    const a = Math.PI / 2 + Math.PI - (2 * Math.PI * n) / NRING + twist;
    low = Math.min(low, R * [1.22, 0.98, 0.79][n % 3] * Math.sin(a) * 0.93);
  }
  const p = new THREE.Vector3(spineX(u), Math.sin(th) * r * 0.93 - low, spineZ(u) + Math.cos(th) * r * 1.05);
  if (u === 0) {
    // the loose corners sticking out of the tip
    p.x -= [0.0, 0.028, -0.008, 0.012, 0.05, 0.0, 0.01, -0.008, 0.022][j];
    p.z += [0, 0.006, 0, 0, -0.012, 0, 0, 0, 0.01][j];
  }
  return p;
}

function cloth(u, v, ci) {
  // blend from rope to spread, unrolling
  const t = ss(0.3, 0.485, u);
  const fan = fanPoint(ci, u);
  if (t >= 1) return fan;
  const R = ropeR(u);
  const a = Math.PI / 2 - clamp(v, -1, 1) * Math.PI;
  const kind = COLS[ci][0];
  const lobe = 1 + 0.2 * Math.cos(v * Math.PI * 3);
  const ring = new THREE.Vector3(spineX(u), R * 1.1 + Math.sin(a) * R * lobe * 0.95, spineZ(u) + Math.cos(a) * R * lobe * 1.1);
  // the underside of the gathered cloth settles onto the ground
  ring.y = Math.max(0.002, ring.y - R * 0.16);
  return ring.lerp(fan, t);
}

export default function make() {
  // ---- where each column falls across the cloth, by real arc length
  const acc = new Array(COLS.length).fill(0);
  let rows = 0;
  for (const u of U_FAN.slice(2)) {
    const d = [0];
    for (let i = 1; i < COLS.length; i++) {
      const a = fanPoint(i - 1, u), b = fanPoint(i, u);
      const same = COLS[i][0] === "rip" && COLS[i][1] === 1;
      d.push(d[i - 1] + (same ? 0 : Math.hypot(b.y - a.y, b.z - a.z)));
    }
    for (let i = 0; i < COLS.length; i++) acc[i] += d[i] / d[COLS.length - 1];
    rows++;
  }
  const TV = acc.map((a) => a / rows);

  // texture x: arc length along the spine
  const lenAt = [];
  { let s = 0, px = spineX(0), pz = spineZ(0);
    for (let i = 0; i <= 200; i++) {
      const x = spineX(i / 200), z = spineZ(i / 200);
      s += Math.hypot(x - px, z - pz); px = x; pz = z; lenAt.push(s);
    } }
  const TOTAL = lenAt[200];
  const TU = (u) => { const f = clamp(u) * 200, i = Math.min(199, Math.floor(f)); return lerp(lenAt[i], lenAt[i + 1], f - i) / TOTAL; };

  // ---- mesh
  const pos = [], uv = [], idx = [];
  const add = (p, tu, tv) => { pos.push(p.x, p.y, p.z); uv.push(tu, tv); return pos.length / 3 - 1; };

  const ring = U_RING.map((u) => {
    const row = [];
    for (let i = 0; i <= NRING; i++) row.push({ id: add(ringPoint(i, u), TU(u), i / NRING), s: i / NRING });
    return row;
  });
  const fan = U_FAN.map((u) => {
    const row = [];
    for (let i = 0; i < COLS.length; i++) {
      const v = colShape(COLS[i][0], COLS[i][1], u)[0];
      row.push({ id: add(cloth(u, v, i), TU(u), TV[i]), s: TV[i] });
    }
    return row;
  });

  const P = (i) => new THREE.Vector3(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
  const tri = (a, b, c) => {
    const A = P(a), B = P(b), C = P(c);
    if (B.sub(A).cross(C.sub(A)).length() > 1e-9) idx.push(a, b, c);
  };
  // quads between two rows of equal length, split along the shorter diagonal
  const strip = (r0, r1, skip) => {
    for (let i = 0; i < r0.length - 1; i++) {
      if (i === skip) continue;
      const a = r0[i].id, d = r0[i + 1].id, b = r1[i].id, c = r1[i + 1].id;
      if (P(a).distanceTo(P(c)) <= P(d).distanceTo(P(b))) { tri(a, d, c); tri(a, c, b); }
      else { tri(a, d, b); tri(d, c, b); }
    }
  };
  for (let r = 0; r < ring.length - 1; r++) strip(ring[r], ring[r + 1], -1);
  // join the ten points of the rope to the twenty of the spread
  {
    const a = ring[ring.length - 1], b = fan[0];
    let i = 0, j = 0;
    while (i < a.length - 1 || j < b.length - 1) {
      const na = i < a.length - 1 ? a[i + 1].s : 2, nb = j < b.length - 1 ? b[j + 1].s : 2;
      if (na <= nb) { tri(a[i].id, a[i + 1].id, b[j].id); i++; }
      else { tri(a[i].id, b[j + 1].id, b[j].id); j++; }
    }
  }
  const ripStrip = COLS.findIndex((c) => c[0] === "rip");
  for (let r = 0; r < fan.length - 1; r++) strip(fan[r], fan[r + 1], ripStrip);

  // the gathered tip, drawn in on itself
  {
    const c = new THREE.Vector3();
    for (let i = 0; i < NRING; i++) c.add(P(ring[0][i].id));
    c.divideScalar(NRING);
    c.x += 0.022;
    const mid = add(c, 0.03, 0.5);
    for (let i = 0; i < NRING; i++) tri(mid, ring[0][i + 1].id, ring[0][i].id);
  }

  // rest on the ground
  let minY = 1e9;
  for (let i = 1; i < pos.length; i += 3) minY = Math.min(minY, pos[i]);
  for (let i = 1; i < pos.length; i += 3) pos[i] -= minY;

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // one normal where two vertices share a place (rope seam, closed part of the rip)
  {
    const n = geo.attributes.normal, groups = new Map();
    for (let i = 0; i < n.count; i++) {
      const key = [0, 1, 2].map((k) => Math.round(pos[i * 3 + k] * 2000)).join(",");
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(i);
    }
    const s = new THREE.Vector3(), t = new THREE.Vector3();
    for (const g of groups.values()) {
      if (g.length < 2) continue;
      s.set(0, 0, 0);
      for (const i of g) s.add(t.fromBufferAttribute(n, i));
      s.normalize();
      for (const i of g) n.setXYZ(i, s.x, s.y, s.z);
    }
  }

  const { map, normalMap } = paint(TU, TV, TOTAL);
  const mat = new THREE.MeshStandardMaterial({
    map, normalMap, normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.94, metalness: 0, side: THREE.DoubleSide, alphaTest: 0.5,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "sheet";
  mesh.castShadow = mesh.receiveShadow = true;
  const group = new THREE.Group();
  group.name = "bedsheet";
  group.add(mesh);
  return group;
}

// ---------------------------------------------------------------- paint
function paint(TU, TV, TOTAL) {
  const N = 1024;
  const WIDE = 1.0; // metres of cloth across the texture
  const mmX = (TOTAL * 1000) / N, mmY = (WIDE * 1000) / N;

  // texture row <-> column position
  const colIndex = (kind, k) => COLS.findIndex((c) => c[0] === kind && c[1] === k);
  const tvTop = { A: TV[colIndex("A", 2)], B: TV[colIndex("B", 2)], C: TV[colIndex("C", 2)] };
  const tvFeet = {
    A: [TV[colIndex("A", 0)], TV[colIndex("A", 4)]],
    B: [TV[colIndex("B", 0)], TV[colIndex("B", 4)]],
    C: [TV[colIndex("C", 0)], TV[colIndex("C", 4)]],
  };
  const tvRip = TV[colIndex("rip", 0)];

  const uFromTx = new Float32Array(N);
  { let u = 0;
    for (let x = 0; x < N; x++) { const t = (x + 0.5) / N; while (u < 1 && TU(u) < t) u += 0.001; uFromTx[x] = u; } }

  const img = new Uint8ClampedArray(N * N * 4);
  const height = new Float32Array(N * N);

  // creases: [u0, tv0, u1, tv1, bend, strength] — long, thinning to nothing at both ends
  const creases = [
    [0.4, 0.45, 0.82, 0.21, 0.05, 1], [0.43, 0.5, 0.93, 0.52, -0.035, 0.8], [0.45, 0.58, 0.8, 0.75, 0.03, 0.9],
    [0.42, 0.33, 0.63, 0.04, -0.03, 0.7], [0.52, 0.67, 0.9, 0.93, -0.04, 0.8], [0.71, 0.3, 0.93, 0.36, 0.02, 0.6],
    [0.48, 0.44, 0.7, 0.38, 0.015, 0.7], [0.66, 0.84, 0.94, 0.8, 0.025, 0.55],
  ];

  const base = [130, 141, 150];
  const stripe = [95, 112, 132];
  const pale = [173, 179, 179];
  const dirtA = [103, 85, 66], dirtB = [68, 56, 45];
  const yellow = [141, 124, 87], rim = [102, 82, 55];
  const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; };

  for (let y = 0; y < N; y++) {
    const tv = 1 - (y + 0.5) / N;
    const acrossMM = tv * WIDE * 1000;
    for (let x = 0; x < N; x++) {
      const tu = (x + 0.5) / N;
      const u = uFromTx[x];
      const alongMM = tu * TOTAL * 1000;
      const c = [base[0], base[1], base[2]];
      let h = 0;

      // slow unevenness of old cotton
      const slow = fbm(alongMM / 190, acrossMM / 190) - 0.5;
      const shade = 1 + slow * 0.13;

      // worn pinstripes: a broad one and a hair beside it
      const sw = acrossMM + (noise(alongMM / 140, acrossMM / 90) - 0.5) * 5;
      const ph = ((sw % 34) + 34) % 34;
      const worn = 0.35 + 0.65 * ss(0.22, 0.6, fbm(alongMM / 85 + 20, acrossMM / 60));
      let s = ss(2.2, 0.8, Math.abs(ph - 7) - 2.6) * 0.82 + ss(1.6, 0.3, Math.abs(ph - 15.5) - 0.6) * 0.6;
      mix(c, stripe, clamp(s) * worn * 0.85);
      mix(c, pale, ss(1.8, 0.4, Math.abs(ph - 25) - 1) * 0.35 * worn);

      // paler on the fold tops, darker down in the valleys
      for (const f of ["A", "B", "C"]) {
        const hh = foldH[f](u) / 0.065;
        if (hh <= 0.02) continue;
        const d = Math.abs(tv - tvTop[f]);
        mix(c, pale, clamp(1 - d / 0.055) ** 1.3 * 0.55 * Math.min(1, hh));
        for (let e = 0; e < 2; e++) {
          const dv = Math.abs(tv - tvFeet[f][e]);
          const deep = f === "B" && e === 1 ? 0.7 + 0.25 * leanB(u) : 0.52;
          const k = clamp(1 - dv / 0.055) * deep * Math.min(1, hh);
          c[0] *= 1 - k * 0.55; c[1] *= 1 - k * 0.52; c[2] *= 1 - k * 0.46;
        }
      }

      // drawn creases
      for (const [u0, v0, u1, v1, bend, k] of creases) {
        if (u <= u0 || u >= u1) continue;
        const t = (u - u0) / (u1 - u0);
        const line = lerp(v0, v1, t) + bend * Math.sin(Math.PI * t);
        const d = (tv - line) * WIDE * 1000;
        if (Math.abs(d) > 30) continue;
        const env = Math.sin(Math.PI * t) ** 0.8 * k;
        const dark = Math.exp(-(((d + 6) / 6) ** 2)) * env;
        const light = Math.exp(-(((d - 7) / 8) ** 2)) * env;
        c[0] *= 1 - dark * 0.15; c[1] *= 1 - dark * 0.14; c[2] *= 1 - dark * 0.12;
        mix(c, pale, light * 0.42);
        h += (light - dark * 0.6) * 2.2;
      }

      const fromHem = (1 - tu) * TOTAL * 1000;
      // narrow hems down the two long sides
      const fromSide = Math.min(tv, 1 - tv) * WIDE * 1000;
      if (fromSide < 30 && u > 0.33) {
        const fold = Math.exp(-(((fromSide - 19) / 3) ** 2));
        mix(c, pale, ss(20, 14, fromSide) * 0.25);
        c[0] *= 1 - fold * 0.25; c[1] *= 1 - fold * 0.23; c[2] *= 1 - fold * 0.2;
        h += ss(20, 14, fromSide) * 2 - fold;
      }

      // the twist of the rope, in shadow along its grooves
      const rw = 1 - ss(0.27, 0.4, u);
      if (rw > 0) {
        const g = 0.5 + 0.5 * Math.cos((tv * NRING / 3 - 2 / 3) * Math.PI * 2);
        const k = g ** 2.5 * 0.34 * rw;
        c[0] *= 1 - k * 0.9; c[1] *= 1 - k * 0.86; c[2] *= 1 - k * 0.76;
        const top = (1 - g) ** 3;
        mix(c, pale, top * 0.3 * rw);
        const lines = Math.exp(-((((tv * 27 + noise(alongMM / 60, tv * 7) * 0.8) % 1) - 0.5) ** 2) * 30);
        c[0] *= 1 - lines * 0.07 * rw; c[1] *= 1 - lines * 0.07 * rw; c[2] *= 1 - lines * 0.06 * rw;
        // grime in the gathered end
        const gr = ss(0.12, 0.0, u) * (0.35 + 0.5 * fbm(alongMM / 30, acrossMM / 22));
        mix(c, [112, 103, 90], gr * 0.55);
      }

      // brown dirt dragged along the wide end: a ragged band, streaked along the pull
      if (fromHem < 600) {
        const reach = 60 + 330 * clamp(fbm(acrossMM / 150 + 4, 1.7) * 1.7 - 0.35) ** 1.3 + 100 * (fbm(acrossMM / 30, 8.1) - 0.5);
        const drag = fbm(alongMM / 120 + 31, acrossMM / 14);
        const blot = fbm(alongMM / 42 + 5, acrossMM / 36 + 2);
        let m = ss(reach * 1.25, reach * 0.15, fromHem + (blot - 0.5) * 110);
        m *= 0.55 + 0.75 * blot;
        m += ss(0.52, 0.75, drag) * ss(reach * 2.3, reach * 0.4, fromHem) * 0.55;
        m += ss(48, 0, fromHem + (blot - 0.5) * 50) * 0.4;
        m = clamp(m * 1.1) * 0.9;
        const col = [...dirtA];
        mix(col, dirtB, ss(0.4, 0.75, fbm(alongMM / 70 + 9, acrossMM / 55)));
        mix(c, col, m);
      }

      // the deep hem along the wide end, two rows of stitching
      if (fromHem < 95) {
        const band = ss(84, 78, fromHem);
        mix(c, pale, 0.08 * band);
        const fold = Math.exp(-(((fromHem - 83) / 4) ** 2));
        c[0] *= 1 - fold * 0.3; c[1] *= 1 - fold * 0.28; c[2] *= 1 - fold * 0.25;
        mix(c, pale, Math.exp(-(((fromHem - 75) / 5) ** 2)) * 0.2);
        for (const at of [68, 57]) {
          const line = Math.exp(-(((fromHem - at) / 2.2) ** 2));
          const dash = ((acrossMM % 13) + 13) % 13 < 8.5 ? 1 : 0.25;
          c[0] *= 1 - line * dash * 0.36; c[1] *= 1 - line * dash * 0.33; c[2] *= 1 - line * dash * 0.3;
          h -= line * 1.4;
        }
        h += band * 2.5 - fold * 1.5;
      }
      // one yellowed stain in the middle, with a dried rim in places
      {
        const dx = alongMM - TU(0.67) * TOTAL * 1000, dy = (tv - 0.475) * WIDE * 1000;
        const r = Math.hypot(dx / 1.12, dy) + (fbm(alongMM / 62 + 2, acrossMM / 62 + 14) - 0.5) * 130 + (noise(alongMM / 17, acrossMM / 17) - 0.5) * 22;
        const R = 88;
        if (r < R + 24) {
          const body = ss(R + 7, R - 14, r);
          mix(c, yellow, body * (0.32 + 0.56 * clamp(fbm(alongMM / 40, acrossMM / 40 + 30) * 2.2 - 0.6)));
          const edge = Math.exp(-(((r - R + 6) / 8) ** 2)) * ss(0.4, 0.66, fbm(alongMM / 90 + 50, acrossMM / 90));
          mix(c, rim, edge * 0.85);
        }
        // a fainter tide beside it
        const r2 = Math.hypot(dx - 92, dy + 50) + (fbm(alongMM / 40, acrossMM / 40) - 0.5) * 60;
        mix(c, yellow, ss(44, 22, r2) * 0.3);
      }

      // weave and grain
      const g = (noise(alongMM / 2.6, acrossMM / 2.6) - 0.5) * 0.085 + (hash(x, y) - 0.5) * 0.045 +
        (noise(alongMM / 30, acrossMM / 3.2) - 0.5) * 0.035 + (noise(alongMM / 3.2, acrossMM / 30) - 0.5) * 0.035;
      h += (noise(alongMM / 3, acrossMM / 3) - 0.5) * 0.5;
      h += (fbm(alongMM / 120, acrossMM / 45) - 0.5) * 2.4;

      // the rip: ragged, frayed lips
      let alpha = 255;
      const fromRip = (tv - tvRip) * WIDE * 1000;
      if (u > RIP_U - 0.02 && Math.abs(fromRip) < 34) {
        const g2 = clamp((u - RIP_U) / (1 - RIP_U));
        const cut = ss(0, 0.2, g2) * (3 + 7 * fbm(alongMM / 26, fromRip > 0 ? 3 : 41)) + (noise(alongMM / 7, fromRip > 0 ? 9 : 2) - 0.5) * 6 * ss(0, 0.2, g2);
        const d = Math.abs(fromRip);
        const thread = hash(Math.floor(alongMM / 4), fromRip > 0 ? 5 : 6) > 0.62;
        if (d < cut && !(thread && d > cut - 8)) alpha = 0;
        const edge = ss(cut + 11, cut + 1, d) * ss(-0.05, 0.08, (u - RIP_U) * 3);
        mix(c, pale, edge * 0.45 * noise(alongMM / 4, acrossMM / 2));
        const shadow = ss(cut + 26, cut + 8, d) * (1 - edge) * g2;
        c[0] *= 1 - shadow * 0.14; c[1] *= 1 - shadow * 0.13; c[2] *= 1 - shadow * 0.11;
      }

      const i = (y * N + x) * 4;
      const m = shade * (1 + g);
      img[i] = c[0] * m; img[i + 1] = c[1] * m; img[i + 2] = c[2] * m; img[i + 3] = alpha;
      height[y * N + x] = h;
    }
  }

  const canvas = (size) => { const c = document.createElement("canvas"); c.width = c.height = size; return c; };
  const cv = canvas(N);
  cv.getContext("2d").putImageData(new ImageData(img, N, N), 0, 0);
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  const M = 512;
  const nimg = new Uint8ClampedArray(M * M * 4);
  const at = (x, y) => {
    x = clamp(x, 0, M - 1); y = clamp(y, 0, M - 1);
    const i = y * 2 * N + x * 2;
    return (height[i] + height[i + 1] + height[i + N] + height[i + N + 1]) / 4;
  };
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) {
    const dx = ((at(x + 1, y) - at(x - 1, y)) / (2 * mmX * 2)) * 1.6;
    const dy = ((at(x, y - 1) - at(x, y + 1)) / (2 * mmY * 2)) * 1.6;
    const l = Math.hypot(dx, dy, 1);
    const i = (y * M + x) * 4;
    nimg[i] = 127.5 - (dx / l) * 127.5;
    nimg[i + 1] = 127.5 - (dy / l) * 127.5;
    nimg[i + 2] = 127.5 + (1 / l) * 127.5;
    nimg[i + 3] = 255;
  }
  const ncv = canvas(M);
  ncv.getContext("2d").putImageData(new ImageData(nimg, M, M), 0, 0);
  const normalMap = new THREE.CanvasTexture(ncv);
  normalMap.anisotropy = 4;
  return { map, normalMap };
}
