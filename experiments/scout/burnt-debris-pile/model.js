import * as THREE from "three";

// A burnt room, flattened: one closed ash-and-plaster heap, charred boards,
// broken plaster, a buckled metal sheet and two mattress coils.

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TEX = 1024;

/* ---------- noise ---------- */
const hash = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const h = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return lerp(
    lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v),
    lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const fbm = (P, f, s = 0) =>
  noise(P.x * f + s, P.y * f, P.z * f) * 0.57 + noise(P.x * f * 2.1, P.y * f * 2.1 + s, P.z * f * 2.1) * 0.28 +
  noise(P.x * f * 4.3, P.y * f * 4.3, P.z * f * 4.3 + s) * 0.15;

const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

const CHAR = rgb(0x242120), CHAR_HI = rgb(0x332f2d), CRACK = rgb(0x0e0c0c);
const ASH = rgb(0x7b7772), ASH_HI = rgb(0x9b978f), ASH_DK = rgb(0x45413f);
const WOOD = rgb(0x755539), WOOD_DK = rgb(0x523a27);
const PLASTER = rgb(0x968e7f), CHALK = rgb(0x7e7870);
const RUST = rgb(0x5f4535), RUST_DK = rgb(0x413027), RUST_HI = rgb(0x755b48);
const METAL = rgb(0x66645f);

/* fine grain and a slow unevenness, everywhere */
const grain = (c, P) => mul(c, 1 + (noise(P.x * 420, P.y * 420, P.z * 420) - 0.5) * 0.13 + (fbm(P, 7, 3) - 0.5) * 0.17);

/* ---------- charts ---------- */
function chart(mesh, density, shade) {
  const c = { mesh, density, shade, tris: [] };
  charts.push(c);
  return c;
}
let charts = [];
const tri = (c, p, q, n) => c.tris.push({ p, q, n: n || null });
const faceN = (p) => V().subVectors(p[1], p[0]).cross(V().subVectors(p[2], p[0])).normalize();

function creaseNormals(list, angle) {
  const key = (v) => `${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)}`;
  const at = new Map();
  for (const t of list) {
    t.f = faceN(t.p);
    for (let i = 0; i < 3; i++) {
      const a = V().subVectors(t.p[(i + 1) % 3], t.p[i]), b = V().subVectors(t.p[(i + 2) % 3], t.p[i]);
      const k = key(t.p[i]);
      if (!at.has(k)) at.set(k, []);
      at.get(k).push({ f: t.f, w: a.angleTo(b) });
    }
  }
  const cos = Math.cos((angle * Math.PI) / 180);
  for (const t of list) {
    t.n = t.p.map((p) => {
      const n = V();
      for (const o of at.get(key(p))) if (o.f.dot(t.f) > cos) n.addScaledVector(o.f, o.w);
      return n.normalize();
    });
  }
}

/* ---------- the heap ---------- */
const heapTris = [];
function heightAt(x, z) {
  let best = 0;
  for (const [a, b, c] of heapTris) {
    const d = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    if (Math.abs(d) < 1e-9) continue;
    const l1 = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / d;
    const l2 = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / d;
    const l3 = 1 - l1 - l2;
    if (l1 >= -1e-4 && l2 >= -1e-4 && l3 >= -1e-4) best = Math.max(best, l1 * a.y + l2 * b.y + l3 * c.y);
  }
  return best;
}

// the painted pieces lying in the heap: [x, z, turn, length, width, kind]
const PAINTED = [
  [-0.12, 0.33, 0.25, 0.27, 0.07, 0], [0.04, 0.27, -0.55, 0.19, 0.055, 0], [-0.40, -0.02, 1.25, 0.23, 0.065, 0],
  [0.40, -0.14, 2.5, 0.2, 0.075, 0], [0.12, -0.34, 0.15, 0.3, 0.06, 0], [-0.27, 0.24, -0.2, 0.1, 0.075, 1],
  [0.16, 0.36, 0.7, 0.085, 0.06, 1], [0.44, 0.13, -0.4, 0.1, 0.075, 1], [-0.05, -0.27, 0.9, 0.12, 0.08, 1],
  [-0.46, 0.17, 0.3, 0.075, 0.05, 1], [0.27, 0.22, 1.9, 0.17, 0.04, 0],
  [-0.22, -0.31, -0.35, 0.22, 0.07, 0], [0.3, -0.28, 0.6, 0.16, 0.055, 0], [-0.43, -0.17, 0.8, 0.12, 0.08, 1],
  [0.02, -0.37, -0.2, 0.09, 0.065, 1], [-0.08, 0.06, 0.9, 0.2, 0.06, 0], [0.07, 0.02, -0.3, 0.085, 0.065, 1],
  [0.44, 0.0, 1.45, 0.18, 0.05, 0],
];
const HOLLOWS = [[-0.17, 0.17, 0.17], [0.25, -0.02, 0.15], [0.03, -0.2, 0.13], [0.2, 0.31, 0.11]];

function charPattern(u, v, P) {
  // alligatored char: small uneven blocks, a little longer along the grain
  const su = (u + (noise(u * 45, v * 45, 2) - 0.5) * 0.012) / 0.05;
  const sv = (v + (noise(u * 45, v * 45, 9) - 0.5) * 0.01) / 0.027;
  const iu = Math.floor(su), iv = Math.floor(sv);
  let f1 = 9, f2 = 9, id = 0, dy = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cu = iu + i + 0.15 + hash(iu + i, iv + j, 11) * 0.7, cv = iv + j + 0.15 + hash(iu + i, iv + j, 12) * 0.7;
    const d = Math.sqrt(Math.sqrt((su - cu) ** 4 + (sv - cv) ** 4));
    if (d < f1) { f2 = f1; f1 = d; id = hash(iu + i, iv + j, 3); dy = sv - cv; }
    else if (d < f2) f2 = d;
  }
  let c = mix(CHAR, CHAR_HI, smooth(0.3, 0.75, fbm(P, 9, 5)) * 0.6 + id * 0.2);
  c = mul(c, 1 - dy * 0.16);                                  // lit top edge of each block
  return mix(c, CRACK, (1 - smooth(0.03, 0.2, f2 - f1)) * (0.5 + 0.5 * smooth(0.36, 0.66, fbm(P, 12, 13))));
}

function heapShade(u, v, P, N) {
  // charcoal ground, ash settled on the flats and packed in the hollows
  let c = mix(CHAR, ASH_DK, smooth(0.46, 0.76, fbm(P, 4.2, 11)) * 0.7);
  const top = smooth(0.7, 0.96, N.y) * smooth(0.5, 0.72, fbm(P, 6.5, 23) + P.y * 0.22);
  c = mix(c, ASH, top * 0.7);
  let hol = 0;
  for (const [hx, hz, r] of HOLLOWS) {
    const d = Math.hypot(P.x - hx, P.z - hz) + (fbm(P, 17, 4) - 0.5) * 0.15;
    hol = Math.max(hol, 1 - smooth(r * 0.45, r * 1.05, d));
  }
  c = mix(c, ASH, hol * 0.92);
  c = mix(c, ASH_HI, smooth(0.45, 0.9, hol) * smooth(0.4, 0.7, fbm(P, 13, 8)));
  c = grain(c, P);
  // pieces half sunk in the ash
  for (let i = 0; i < PAINTED.length; i++) {
    const [px, pz, a, L, W, kind] = PAINTED[i];
    const dx = P.x - px, dz = P.z - pz;
    if (dx * dx + dz * dz > 0.05) continue;
    const ca = Math.cos(a), sa = Math.sin(a);
    let x = dx * ca - dz * sa, y = dx * sa + dz * ca;
    const rag = (fbm(P, 38, i) - 0.5) * (kind ? 0.03 : 0.022);
    const taper = kind ? Math.abs(x + y * 0.8) * 0.28 : smooth(L * 0.15, L * 0.5, x) * W * 0.35;
    const out = Math.max(Math.abs(x) - L / 2, Math.abs(y) - W / 2 + taper) + rag;
    // shadow on the near side, soft
    const sh = Math.max(Math.abs(x) - L / 2, Math.abs(y - 0.016) - W / 2 + taper) + rag;
    if (out > 0) { c = mul(c, 1 - 0.34 * (1 - smooth(0, 0.022, sh))); continue; }
    let p = kind
      ? grain(mix(CHALK, PLASTER, smooth(0.35, 0.7, fbm(P, 9, i + 30))), P)
      : grain(charPattern(x + i, y, P), P);
    if (!kind) p = mix(p, ASH, smooth(-0.022, 0.0, out) * smooth(0.44, 0.68, fbm(P, 20, i)) * 0.85);
    else p = mix(mul(p, 0.86), ASH_DK, smooth(0.36, 0.66, fbm(P, 14, i + 60)) * 0.85);
    const edge = smooth(-0.012, 0, out);
    p = mul(p, y > 0 ? 1 - edge * 0.3 : 1 + edge * 0.22);
    c = mix(c, p, smooth(0, 0.004, -out));
  }
  // a little shade where the foot meets the ground
  return mul(c, 0.72 + 0.28 * smooth(0, 0.07, P.y));
}

function buildHeap() {
  const ring = (list) => list.map(([deg, r, y]) => {
    const a = (deg * Math.PI) / 180;
    return { a: deg, p: V(Math.cos(a) * r * 0.55, y, Math.sin(a) * r * 0.43) };
  });
  // angles run from +X toward +Z (the front)
  const r0 = ring([[0, 0.95, 0], [24, 0.85, 0], [49, 1.05, 0], [76, 0.92, 0], [103, 1.02, 0], [128, 0.88, 0], [153, 1.02, 0],
    [180, 0.93, 0], [206, 1.03, 0], [232, 0.9, 0], [259, 1.0, 0], [285, 0.92, 0], [311, 1.04, 0], [337, 0.88, 0]]);
  const r1 = ring([[6, 0.78, 0.08], [31, 0.64, 0.06], [56, 0.82, 0.095], [80, 0.66, 0.085], [108, 0.8, 0.07], [135, 0.64, 0.115], [158, 0.81, 0.09],
    [186, 0.72, 0.13], [212, 0.79, 0.125], [240, 0.68, 0.17], [266, 0.8, 0.15], [291, 0.7, 0.17], [316, 0.82, 0.09], [342, 0.66, 0.105]]);
  const r2 = ring([[12, 0.45, 0.115], [52, 0.51, 0.195], [90, 0.34, 0.145], [132, 0.4, 0.12], [172, 0.52, 0.23],
    [222, 0.46, 0.275], [268, 0.42, 0.2], [308, 0.5, 0.24], [348, 0.47, 0.13]]);
  const r3 = ring([[55, 0.14, 0.215], [175, 0.2, 0.185], [295, 0.14, 0.255]]);
  const faces = [];
  const stitch = (A, B) => {
    const n = A.length, m = B.length;
    let i = 0, j = 0;
    const ang = (R, k) => R[k % R.length].a + 360 * Math.floor(k / R.length);
    while (i < n || j < m) {
      if (j >= m || (i < n && ang(A, i + 1) <= ang(B, j + 1))) { faces.push([A[i % n].p, B[j % m].p, A[(i + 1) % n].p]); i++; }
      else { faces.push([A[i % n].p, B[j % m].p, B[(j + 1) % m].p]); j++; }
    }
  };
  stitch(r0, r1); stitch(r1, r2); stitch(r2, r3);
  faces.push([r3[0].p, r3[2].p, r3[1].p]);
  for (const f of faces) if (faceN(f).y < 0) [f[1], f[2]] = [f[2], f[1]];
  heapTris.push(...faces);

  // unwrap: keep each point's bearing, lay it out at its distance over the surface
  const uvOf = new Map();
  const walk = (R, prev, prevLen) => R.map((o) => {
    let best = null, bd = 1e9;
    prev.forEach((q, i) => { const d = q.p.distanceTo(o.p); if (d < bd) { bd = d; best = i; } });
    return prevLen[best] + bd;
  });
  const L3 = r3.map((o) => Math.hypot(o.p.x, o.p.z));
  const L2 = walk(r2, r3, L3), L1 = walk(r1, r2, L2), L0 = walk(r0, r1, L1);
  [[r0, L0], [r1, L1], [r2, L2], [r3, L3]].forEach(([R, L]) => R.forEach((o, i) => {
    const h = Math.hypot(o.p.x, o.p.z);
    uvOf.set(o.p, [(o.p.x / h) * L[i], (o.p.z / h) * L[i]]);
  }));
  const c = chart("heap", 560, heapShade);
  for (const f of faces) tri(c, f, f.map((p) => uvOf.get(p)));
  creaseNormals(c.tris, 60);

  // the face it rests on
  const base = chart("heap", 90, (u, v, P) => grain(mix(CHAR, ASH_DK, fbm(P, 6, 2) * 0.6), P));
  const pts = r0.map((o) => new THREE.Vector2(o.p.x, o.p.z));
  for (const t of THREE.ShapeUtils.triangulateShape(pts, [])) {
    const p = t.map((i) => r0[i].p);
    if (faceN(p).y > 0) p.reverse();
    tri(base, p, p.map((q) => [q.x, q.z]));
  }
}

/* ---------- boards and plaster: a cut outline given a thickness ---------- */
function slab(mesh, outline, T, matrix, opts) {
  // outline: [x, z] pairs
  let o = outline.slice();
  let area = 0;
  for (let i = 0; i < o.length; i++) {
    const a = o[i], b = o[(i + 1) % o.length];
    area += a[0] * -b[1] - b[0] * -a[1];
  }
  if (area < 0) o.reverse();
  const top = o.map(([x, z]) => V(x, T / 2, z).applyMatrix4(matrix));
  const bot = o.map(([x, z]) => V(x, -T / 2, z).applyMatrix4(matrix));
  const edgeDist = (x, z) => {
    let d = 1e9;
    for (let i = 0; i < o.length; i++) {
      const a = o[i], b = o[(i + 1) % o.length];
      const ex = b[0] - a[0], ez = b[1] - a[1];
      const t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez));
      d = Math.min(d, Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t));
    }
    return d;
  };
  const tris = THREE.ShapeUtils.triangulateShape(o.map(([x, z]) => new THREE.Vector2(x, -z)), []);
  const faceChart = (pts, sign) => {
    const c = chart(mesh, opts.density, (u, v, P, N) => opts.face(u, v, P, N, edgeDist(u, v), sign));
    for (const t of tris) {
      const p = t.map((i) => pts[i]);
      const q = t.map((i) => o[i]);
      const up = V(0, sign, 0).transformDirection(matrix);
      if (faceN(p).dot(up) < 0) { p.reverse(); q.reverse(); }
      tri(c, p, q.map(([x, z]) => [x, z]));
    }
  };
  faceChart(top, 1);
  if (opts.bottom) faceChart(bot, -1);
  // sides, one strip around
  const inv = matrix.clone().invert(), local = V();
  const s = chart(mesh, opts.density, (u, v, P, N) => opts.side(u, v, P, N, T, local.copy(P).applyMatrix4(inv)));
  let run = 0;
  for (let i = 0; i < o.length; i++) {
    const j = (i + 1) % o.length;
    const len = Math.hypot(o[j][0] - o[i][0], o[j][1] - o[i][1]);
    if (!(opts.skip || []).includes(i)) {
      tri(s, [bot[i], bot[j], top[j]], [[run, 0], [run + len, 0], [run + len, T]]);
      tri(s, [bot[i], top[j], top[i]], [[run, 0], [run + len, T], [run, T]]);
    }
    run += len;
  }
}

function between(a, b, roll) {
  const X = V().subVectors(b, a).normalize();
  const Z = V().crossVectors(X, V(0, 1, 0)).normalize();
  const Y = V().crossVectors(Z, X);
  const m = new THREE.Matrix4().makeBasis(X, Y, Z);
  m.multiply(new THREE.Matrix4().makeRotationX(roll));
  m.setPosition(V().addVectors(a, b).multiplyScalar(0.5));
  return m;
}

function board(A, B, W, T, roll, ends, extra = {}) {
  const a = V(...A), b = V(...B);
  const L = a.distanceTo(b);
  const o = ends(L / 2, W / 2);
  const m = between(a, b, roll);
  const seed = a.x * 13 + b.z * 7;
  const unburnt = extra.unburnt; // [from x, towards +1/-1]
  const skin = (u, v, P, ed, pu = u) => {
    let c = charPattern(pu + seed, v, P);
    const ash = 1 - smooth(0.0, 0.022, ed + (fbm(P, 24, 6) - 0.5) * 0.04);
    const endAsh = smooth(L / 2 - 0.15, L / 2, Math.abs(u) + (fbm(P, 15, 9) - 0.5) * 0.12);
    c = mix(c, ASH, clamp(ash * smooth(0.36, 0.66, fbm(P, 8, 15)) * 0.85 + endAsh * smooth(0.42, 0.68, fbm(P, 22, 14)) * 0.85));
    if (unburnt) {
      const k = (u - unburnt[0]) * unburnt[1] + (fbm(P, 14, 40) - 0.5) * 0.13;
      if (k > -0.05) {
        const g = noise(u * 5, v * 150 + noise(u * 9, v * 20, 1) * 4, 3);
        let w = mix(WOOD_DK, WOOD, smooth(0.25, 0.75, g));
        w = mix(w, CHAR, smooth(0.55, 0.75, fbm(P, 9, 50)) * 0.45);   // smoke
        const scorched = mix(w, CHAR, 0.6);
        c = mix(c, scorched, smooth(-0.05, -0.005, k));
        c = mix(c, w, smooth(-0.005, 0.05, k));
      }
    }
    return grain(c, P);
  };
  slab("boards", o, T, m, {
    density: 620,
    bottom: extra.bottom,
    face: (u, v, P, N, ed) => skin(u, v, P, ed),
    side: (u, v, P, N, th, l) => {
      const c = skin(l.x, v + 0.007, P, 0.05, u + 3);
      return mix(c, ASH, smooth(T * 0.6, T, v + (fbm(P, 30, 2) - 0.5) * 0.02) * smooth(0.35, 0.65, fbm(P, 9, 16)) * 0.55);
    },
  });
}

function plaster(x, z, yaw, tiltX, tiltZ, lift, o, T, paintSeed) {
  const y = heightAt(x, z) + lift;
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tiltX, yaw, tiltZ, "YXZ"));
  m.setPosition(x, y, z);
  slab("plaster", o, T, m, {
    density: 560,
    face: (u, v, P, N, ed) => {
      // the old painted wall face
      let c = mix(PLASTER, mul(PLASTER, 0.88), fbm(P, 11, paintSeed));
      const soot = smooth(-0.07, 0.06, u * 0.8 + v * 0.5 + (fbm(P, 16, paintSeed + 2) - 0.5) * 0.14);
      c = mix(c, ASH_DK, soot * 0.85);
      c = mix(c, CHAR, smooth(0.02, 0.1, u * 0.8 + v * 0.5 + (fbm(P, 22, 7) - 0.5) * 0.1) * 0.7);
      // one hairline, in from a corner and thinning to nothing
      const [cx, cz] = o[0];
      const t = clamp(((u - cx) * -cx + (v - cz) * -cz) / (cx * cx + cz * cz));
      const bend = (noise(t * 5, paintSeed, 0) - 0.5) * 0.02 * t;
      const d = Math.hypot(u - cx * (1 - t) - bend, v - cz * (1 - t) + bend);
      if (t < 0.8) c = mix(c, ASH_DK, (1 - smooth(0.0006, 0.0032 * (1 - t), d)) * (1 - t * 0.8));
      // old paint flaked back to the chalk in one patch
      const flake = Math.hypot(u + cx * 0.3, (v - cz * 0.5) * 1.4) + (fbm(P, 30, paintSeed + 5) - 0.5) * 0.07;
      c = mix(c, CHALK, (1 - smooth(0.022, 0.034, flake)) * 0.8);
      c = mix(c, CHALK, 1 - smooth(0.0, 0.014, ed + (fbm(P, 34, 1) - 0.5) * 0.034));
      return grain(c, P);
    },
    side: (u, v, P, N, th) => {
      let c = mix(CHALK, ASH_DK, smooth(0.4, 0.7, fbm(P, 28, paintSeed)) * 0.7);
      c = mix(c, PLASTER, smooth(th - 0.009, th - 0.004, v) * 0.6);
      c = mix(c, CRACK, smooth(th * 0.36, th * 0.12, v) * 0.45);   // backing paper and lath shadow
      return grain(c, P);
    },
  });
}

/* ---------- the buckled sheet ---------- */
function buildSheet() {
  const nx = 5, ny = 4;                       // points
  const W = 0.54, H = 0.40;
  // height of each point above the sheet's own plane: a kink across it and one corner folded back
  const lift = [
    [0.000, -0.012, 0.006, -0.006, 0.014],
    [0.018, 0.000, 0.062, -0.016, -0.008],
    [-0.012, 0.056, 0.004, -0.032, 0.016],
    [0.044, -0.004, -0.028, 0.02, 0.095],
  ];
  const skew = [
    [[0, 0], [0.006, -0.008], [0, 0.006], [-0.004, -0.004], [-0.014, 0.012]],
    [[0.012, 0], [0, 0], [0.02, 0], [0, 0], [0.008, 0]],
    [[-0.006, 0], [0, 0], [-0.012, 0.006], [0, 0], [-0.006, 0]],
    [[0.02, -0.014], [0, 0.008], [-0.01, -0.016], [0, 0.004], [-0.055, -0.045]],
  ];
  const local = (i, j) => [(i / (nx - 1) - 0.5) * W + skew[j][i][0], (j / (ny - 1) - 0.5) * H + skew[j][i][1]];
  // j = 0 is the low, buried edge; j = ny-1 is the raised back edge
  const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.66, 0.46, 0.14, "YXZ"));
  m.setPosition(-0.235, 0.237, -0.185);
  const P = [];
  for (let j = 0; j < ny; j++) {
    P.push([]);
    for (let i = 0; i < nx; i++) {
      const [u, v] = local(i, j);
      P[j].push(V(u, lift[j][i], -v).applyMatrix4(m));
    }
  }
  const c = chart("sheet", 640, (u, v, Pw) => {
    const edge = Math.min(W / 2 - Math.abs(u), H / 2 - Math.abs(v));
    // smoke-darkened tin, paler where the heat took the coating
    let col = mix(METAL, mul(METAL, 0.72), smooth(0.35, 0.7, fbm(Pw, 6, 61)));
    col = mix(col, rgb(0x827e76), smooth(0.56, 0.74, fbm(Pw, 4.5, 77)) * 0.7);
    // two pressed ribs
    for (const r of [-0.09, 0.07]) {
      const d = u - r - v * 0.04;
      if (Math.abs(d) < 0.017 && Math.abs(v) < H / 2 - 0.025) {
        const k = Math.sin((d / 0.017) * Math.PI);
        col = mul(col, 1 + k * 0.22 * smooth(0.025, 0.06, H / 2 - Math.abs(v)));
      }
    }
    // rust: one ragged band from the edges, running down to the low edge
    const n = fbm(Pw, 17, 70), fine = noise(u * 90, v * 90, 4) - 0.5;
    const run = noise(u * 34, v * 3.5, 8);
    const side = smooth(-0.01, 0.1, u);       // heavier toward one end
    let w = 0.014 + side * 0.04 + (n - 0.5) * 0.085;
    w += smooth(0.0, -H / 2, v) * 0.045;
    const fromTop = H / 2 - v;
    const drip = 0.03 + smooth(0.45, 0.8, run) * 0.16 * side;
    let r = 1 - smooth(w - 0.014, w + 0.012, edge + fine * 0.022);
    r = Math.max(r, (1 - smooth(drip * 0.35, drip, fromTop + fine * 0.02)) * 0.92);
    let rc = mix(RUST_DK, RUST, smooth(0.28, 0.62, fbm(Pw, 26, 80)));
    rc = mix(rc, RUST_HI, smooth(0.55, 0.78, fbm(Pw, 14, 81)) * 0.75);
    rc = mul(rc, 1 - smooth(0.68, 0.85, noise(u * 160, v * 160, 5)) * 0.2);
    col = mix(col, mix(col, RUST_DK, 0.55), (1 - smooth(w, w + 0.04, edge + fine * 0.03)) * 0.55);
    col = mix(col, rc, r);
    for (const [hu, hv] of [[-0.19, 0.155], [-0.06, 0.163], [0.11, 0.152], [0.2, 0.16], [-0.225, 0.02]]) {
      const d = Math.hypot(u - hu, v - hv);
      col = mix(col, RUST_DK, (1 - smooth(0.004, 0.015, d + (noise(u * 200, v * 200, 6) - 0.5) * 0.008)) * 0.7);
      col = mix(col, CRACK, 1 - smooth(0.0028, 0.0048, d));
    }
    // soot climbing from the fire
    const soot = 1 - smooth(-H / 2 + 0.02, -H / 2 + 0.17, v + (fbm(Pw, 11, 90) - 0.5) * 0.14);
    col = mix(col, CHAR, soot * 0.72);
    return grain(col, Pw);
  });
  for (let j = 0; j < ny - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const id = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
      const split = (i + j) % 2 ? [[0, 1, 3], [1, 2, 3]] : [[0, 1, 2], [0, 2, 3]];
      for (const s of split) {
        const k = s.map((n) => id[n]);
        tri(c, k.map(([a, b]) => P[b][a]), k.map(([a, b]) => local(a, b)));
      }
    }
  }
  creaseNormals(c.tris, 32);
}

/* ---------- mattress coils ---------- */
function coil(A, B, R, turns, per) {
  // A, B: [x, z, height of the axis above the heap there]
  const a0 = V(A[0], heightAt(A[0], A[1]) + A[2], A[1]), a1 = V(B[0], heightAt(B[0], B[1]) + B[2], B[1]);
  const base = a0, H = a0.distanceTo(a1);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V().subVectors(a1, a0).normalize());
  const N = Math.round(turns * per);
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const a = t * turns * Math.PI * 2;
    const waist = R * (1 - 0.32 * Math.sin(Math.PI * t));       // hourglass
    const y = H * (t * t * (3 - 2 * t) * 0.45 + t * 0.55);      // end turns lie flatter
    pts.push(V(Math.cos(a) * waist, y, Math.sin(a) * waist).applyQuaternion(q).add(base));
  }
  const r = 0.011;
  const under = r - Math.min(...pts.map((p) => p.y));            // never through the ground
  if (under > 0) for (const p of pts) p.y += under;
  const rings = [];
  let side = null, run = 0;
  const along = [];
  for (let i = 0; i <= N; i++) {
    const T = V().subVectors(pts[Math.min(N, i + 1)], pts[Math.max(0, i - 1)]).normalize();
    if (!side) side = V(0, 1, 0).applyQuaternion(q);
    side.addScaledVector(T, -side.dot(T)).normalize();
    const other = V().crossVectors(T, side);
    if (i) run += pts[i].distanceTo(pts[i - 1]);
    along.push(run);
    rings.push([0, 1, 2].map((k) => {
      const a = (k / 3) * Math.PI * 2;
      const n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
      return { p: pts[i].clone().addScaledVector(n, r), n };
    }));
  }
  const c = chart("springs", 520, (u, v, P) => {
    let col = mix(RUST_DK, RUST, smooth(0.3, 0.65, fbm(P, 30, 100)));
    col = mix(col, RUST_HI, 0.35 + 0.65 * smooth(0.45, 0.7, fbm(P, 17, 101)));
    col = mix(col, CHAR, (1 - smooth(base.y + 0.02, base.y + 0.09, P.y + (fbm(P, 20, 4) - 0.5) * 0.06)) * 0.75);
    return grain(col, P);
  });
  const C = r * 2 * Math.PI;
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < 3; k++) {
      const l = (k + 1) % 3;
      const a = rings[i][k], b = rings[i + 1][k], d = rings[i + 1][l], e = rings[i][l];
      const v0 = (k / 3) * C, v1 = ((k + 1) / 3) * C;
      const add = (s, uv) => {
        if (faceN(s.map((o) => o.p)).dot(V().addVectors(s[0].n, s[1].n).add(s[2].n)) < 0) { s.reverse(); uv.reverse(); }
        tri(c, s.map((o) => o.p), uv, s.map((o) => o.n));
      };
      add([a, b, d], [[along[i], v0], [along[i + 1], v0], [along[i + 1], v1]]);
      add([a, d, e], [[along[i], v0], [along[i + 1], v1], [along[i], v1]]);
    }
  }
  // the cut end of the wire
  const end = rings[N].map((o) => o.p);
  const out = V().subVectors(pts[N], pts[N - 1]);
  if (faceN(end).dot(out) < 0) end.reverse();
  tri(c, end, [[run, 0], [run + 0.01, 0], [run + 0.005, 0.01]]);
}

/* ---------- pack, paint, assemble ---------- */
function bake() {
  const PAD = 3;
  for (const c of charts) {
    let a = 1e9, b = 1e9, d = -1e9, e = -1e9;
    for (const t of c.tris) for (const [u, v] of t.q) { a = Math.min(a, u); b = Math.min(b, v); d = Math.max(d, u); e = Math.max(e, v); }
    c.min = [a, b]; c.size = [d - a, e - b];
  }
  const tryPack = (s) => {
    let x = 0, y = 0, row = 0;
    const list = charts.map((c) => {
      const k = c.density * s;
      let w = c.size[0] * k, h = c.size[1] * k, fit = k;
      const max = TEX - PAD * 2;
      if (w > max) { fit = k * (max / w); w = max; h = c.size[1] * fit; }
      return { c, k: fit, w: Math.ceil(w) + PAD * 2, h: Math.ceil(h) + PAD * 2 };
    }).sort((p, q) => q.h - p.h);
    for (const r of list) {
      if (x + r.w > TEX) { x = 0; y += row; row = 0; }
      r.x = x; r.y = y; x += r.w; row = Math.max(row, r.h);
    }
    return y + row <= TEX ? list : null;
  };
  let s = 1.6, list = null;
  while (!(list = tryPack(s))) s *= 0.97;
  for (const r of list) { r.c.k = r.k; r.c.off = [r.x + PAD, r.y + PAD]; }

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const g = canvas.getContext("2d");
  const img = g.createImageData(TEX, TEX);
  const done = new Uint8Array(TEX * TEX);
  const px = (c, q) => [(q[0] - c.min[0]) * c.k + c.off[0], (q[1] - c.min[1]) * c.k + c.off[1]];
  const P = V(), N = V();
  for (const pass of [0, 1]) {
    for (const c of charts) {
      for (const t of c.tris) {
        const [a, b, d] = t.q.map((q) => px(c, q));
        const den = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1]);
        if (Math.abs(den) < 1e-6) continue;
        const grow = pass ? PAD : 0;
        const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], d[0]) - grow)), x1 = Math.min(TEX - 1, Math.ceil(Math.max(a[0], b[0], d[0]) + grow));
        const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], d[1]) - grow)), y1 = Math.min(TEX - 1, Math.ceil(Math.max(a[1], b[1], d[1]) + grow));
        // slack per barycentric weight, in pixels of its opposite edge's height
        const h = [Math.hypot(b[0] - d[0], b[1] - d[1]), Math.hypot(d[0] - a[0], d[1] - a[1]), Math.hypot(a[0] - b[0], a[1] - b[1])]
          .map((len) => (len / Math.abs(den)) * (pass ? PAD : 0.02));
        const n = t.n || [faceN(t.p), faceN(t.p), faceN(t.p)];
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const i = y * TEX + x;
            if (done[i]) continue;
            const l1 = ((b[1] - d[1]) * (x + 0.5 - d[0]) + (d[0] - b[0]) * (y + 0.5 - d[1])) / den;
            const l2 = ((d[1] - a[1]) * (x + 0.5 - d[0]) + (a[0] - d[0]) * (y + 0.5 - d[1])) / den;
            const l3 = 1 - l1 - l2;
            if (l1 < -h[0] || l2 < -h[1] || l3 < -h[2]) continue;
            P.set(0, 0, 0).addScaledVector(t.p[0], l1).addScaledVector(t.p[1], l2).addScaledVector(t.p[2], l3);
            N.set(0, 0, 0).addScaledVector(n[0], l1).addScaledVector(n[1], l2).addScaledVector(n[2], l3).normalize();
            const u = (x + 0.5 - c.off[0]) / c.k + c.min[0], v = (y + 0.5 - c.off[1]) / c.k + c.min[1];
            const col = c.shade(u, v, P, N);
            img.data[i * 4] = col[0]; img.data[i * 4 + 1] = col[1]; img.data[i * 4 + 2] = col[2]; img.data[i * 4 + 3] = 255;
            done[i] = 1;
          }
        }
      }
    }
  }
  for (let i = 0; i < TEX * TEX; i++) if (!done[i]) { img.data[i * 4] = 50; img.data[i * 4 + 1] = 47; img.data[i * 4 + 2] = 45; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, px };
}

export default function make() {
  charts = [];
  heapTris.length = 0;
  buildHeap();

  const H = heightAt;
  const on = (x, z, up = 0.012) => [x, H(x, z) + up, z];

  // long board across the front left, one end on the ground, its other end burnt to points
  board([-0.6, 0.016, 0.3], on(0.08, 0.09, 0.02), 0.115, 0.028, 0.12,
    (l, w) => [[-l, -w], [-0.03, -w], [0.015, -w * 0.05], [0.07, -w], [l - 0.12, -w], [l, -w * 0.45], [l - 0.07, -w * 0.1], [l - 0.025, w * 0.7], [l - 0.1, w], [-l + 0.02, w]],
    { bottom: true, unburnt: [-0.2, -1] });
  // joist stub leaning up out of the right side
  board(on(0.14, 0.13, 0.0), [0.53, 0.245, -0.12], 0.085, 0.055, -0.15,
    (l, w) => [[-l, -w], [l - 0.09, -w], [l, -w * 0.3], [l - 0.06, 0], [l - 0.025, w], [-l, w]],
    { bottom: true });
  // thin board lying out past the front right
  board([0.6, 0.014, 0.27], on(0.09, 0.23, 0.014), 0.095, 0.024, -0.06,
    (l, w) => [[-l, -w * 0.2], [-l + 0.09, -w], [l - 0.03, -w], [l, w * 0.6], [l - 0.04, w], [-l + 0.06, w * 0.5]],
    { bottom: true });
  // short burnt end poking out at the back right
  board(on(0.1, -0.12, 0.0), [0.34, 0.07, -0.475], 0.11, 0.028, 0.3,
    (l, w) => [[-l, -w], [l - 0.02, -w], [l - 0.09, -w * 0.2], [l, w * 0.35], [l - 0.06, w], [-l, w]],
    { bottom: true });

  plaster(-0.3, 0.09, 0.5, 0.18, 0.2, 0.026,
    [[-0.13, -0.07], [-0.02, -0.088], [0.045, -0.098], [0.135, -0.005], [0.06, 0.095], [-0.095, 0.062]], 0.036, 3);
  plaster(0.35, 0.09, -0.7, 0.2, -0.36, 0.028,
    [[-0.082, -0.072], [0.095, -0.045], [0.07, 0.012], [0.045, 0.082], [-0.095, 0.03]], 0.034, 8);
  plaster(-0.07, -0.34, 2.9, 0.42, 0.1, 0.022,
    [[-0.1, -0.05], [0.012, -0.082], [0.095, -0.04], [0.02, 0.07]], 0.032, 12);

  buildSheet();

  coil([0.115, -0.035, -0.012], [0.21, -0.045, 0.205], 0.086, 3, 7);
  coil([-0.275, 0.29, 0.058], [-0.05, 0.325, 0.06], 0.072, 2.75, 7);

  const { tex, px } = bake();
  const solid = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.93, metalness: 0 });
  const thin = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0.15, side: THREE.DoubleSide });

  const group = new THREE.Group();
  group.name = "burnt debris pile";
  for (const name of ["heap", "boards", "plaster", "sheet", "springs"]) {
    const pos = [], nor = [], uv = [];
    for (const c of charts.filter((c) => c.mesh === name)) {
      for (const t of c.tris) {
        const n = t.n || [faceN(t.p), faceN(t.p), faceN(t.p)];
        for (let i = 0; i < 3; i++) {
          pos.push(t.p[i].x, t.p[i].y, t.p[i].z);
          nor.push(n[i].x, n[i].y, n[i].z);
          const [x, y] = px(c, t.q[i]);
          uv.push(x / TEX, 1 - y / TEX);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(geo, name === "sheet" ? thin : solid);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
