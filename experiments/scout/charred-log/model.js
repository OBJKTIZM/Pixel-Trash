import * as THREE from "three";

// A burnt log lying along X: sawn end at +X, burnt blunt point at -X.
// It is shaped and painted with the sawn end at -X, then mirrored at the end.
const R = 0.085;
const TEX = 1024;

// ---------- noise ----------
function hash(x, y, z, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041) ^ Math.imul(s + 7, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k, s);
  return L(
    L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
    L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
// distance to the nearest border between cells: the cracked skin of charred wood
function cellEdge(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let a = 9, b = 9, id = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const cx = xi + i, cy = yi + j, cz = zi + k;
    const dx = cx + hash(cx, cy, cz, 1) - x, dy = cy + hash(cx, cy, cz, 2) - y, dz = cz + hash(cx, cy, cz, 3) - z;
    const d = Math.sqrt(dx * dx * dx * dx + dy * dy * dy * dy + dz * dz * dz * dz);
    if (d < a) { b = a; a = d; id = hash(cx, cy, cz, 4); } else if (d < b) b = d;
  }
  return [Math.sqrt(b) - Math.sqrt(a), id];
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

// ---------- shape ----------
// Twelve columns around, from the underside; 90 degrees is the top, 0 the front.
const ANG = [270, 303, 336, 9, 42, 70, 90, 110, 138, 171, 204, 237];
const GROWN = [1.0, 1.01, 0.985, 1.015, 1.0, 0.99, 0.975, 0.995, 1.005, 0.98, 1.01, 0.995];
//              x,     radius, hollow, front rim, back rim
const RINGS = [
  { x: -0.310, r: 1.000, d: 0.0, f: 42, b: 138 },
  { x: -0.188, r: 0.990, d: 0.20, f: 45, b: 135 },
  { x: -0.105, r: 0.985, d: 0.78, f: 47, b: 130 },
  { x: 0.025, r: 0.975, d: 1.0, f: 22, b: 137 },
  { x: 0.130, r: 0.945, d: 0.86, f: 45, b: 129 },
  { x: 0.232, r: 0.790, d: 0.34, f: 40, b: 140 },
  { x: 0.283, r: 0.500, d: 0.0, f: 42, b: 138 },
];
// how ragged the burnt end is, column by column
const JAG5 = [0.0, -0.010, 0.006, 0.022, -0.004, -0.022, 0.004, -0.016, 0.010, -0.006, 0.016, -0.008];
const JAG6 = [-0.008, -0.022, 0.0, 0.028, 0.012, -0.034, -0.012, -0.03, 0.016, -0.016, 0.004, -0.018];

function buildPoints() {
  const rings = RINGS.map((g, i) => ANG.map((a0, j) => {
    let a = a0;
    if (j === 4) a = g.f;
    if (j === 8) a = g.b;
    const r = R * g.r * GROWN[j];
    const t = a * Math.PI / 180;
    let x = g.x, y = r * Math.sin(t), z = r * Math.cos(t);
    let hollow = 0, rim = 0;
    if (j >= 5 && j <= 7) {
      const floor = [[0.010, 0.039], [-0.008, 0.004], [0.008, -0.040]][j - 5];
      y += (floor[0] - y) * g.d;
      z += (floor[1] - z) * g.d;
      hollow = g.d;
    }
    if (j === 4 || j === 8) rim = g.d;
    if (i === 5) x += JAG5[j];
    if (i === 6) { x += JAG6[j]; y -= 0.006; }
    y = Math.max(y, -0.0805);
    return { p: new THREE.Vector3(x, y, z), hollow, rim };
  }));
  const apex = { p: new THREE.Vector3(0.306, -0.016, 0.016), hollow: 0, rim: 0 };
  return { rings, apex };
}

export default function make() {
  const { rings, apex } = buildPoints();
  const N = ANG.length;

  // texture coordinates: along the log by surface length, around by the deepest section
  const around = [0];
  for (let j = 0; j < N; j++) around.push(around[j] + rings[3][j].p.distanceTo(rings[3][(j + 1) % N].p));
  const vAt = around.map((s) => s / around[N]);
  const along = rings.map(() => new Array(N).fill(0));
  const tipLen = [];
  for (let j = 0; j < N; j++) {
    for (let i = 1; i < rings.length; i++) along[i][j] = along[i - 1][j] + rings[i][j].p.distanceTo(rings[i - 1][j].p);
    tipLen.push(along[rings.length - 1][j] + rings[rings.length - 1][j].p.distanceTo(apex.p));
  }
  const maxLen = Math.max(...tipLen);
  const SIDE_H = 740, PAD = 8;
  const uvSide = (len, v) => [PAD + (len / maxLen) * (TEX - 2 * PAD), PAD + v * (SIDE_H - 2 * PAD)];
  const CAP = { cx: 136, cy: 884, s: 124 / (R * 1.03) };
  const uvCap = (p) => [CAP.cx + p.z * CAP.s, CAP.cy - p.y * CAP.s];

  const tris = [];
  const corner = (v, px) => ({ ...v, px });
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < N; j++) {
    const k = (j + 1) % N;
    const a = corner(rings[i][j], uvSide(along[i][j], vAt[j]));
    const b = corner(rings[i + 1][j], uvSide(along[i + 1][j], vAt[j]));
    const c = corner(rings[i + 1][k], uvSide(along[i + 1][k], vAt[j + 1]));
    const d = corner(rings[i][k], uvSide(along[i][k], vAt[j + 1]));
    // split each quad along its shorter diagonal
    if (a.p.distanceTo(c.p) <= b.p.distanceTo(d.p)) tris.push({ v: [a, b, c], cap: false }, { v: [a, c, d], cap: false });
    else tris.push({ v: [a, b, d], cap: false }, { v: [b, c, d], cap: false });
  }
  const last = rings.length - 1;
  for (let j = 0; j < N; j++) {
    const k = (j + 1) % N;
    tris.push({ v: [
      corner(rings[last][j], uvSide(along[last][j], vAt[j])),
      corner(apex, uvSide((tipLen[j] + tipLen[k]) / 2, (vAt[j] + vAt[j + 1]) / 2)),
      corner(rings[last][k], uvSide(along[last][k], vAt[j + 1])),
    ], cap: false });
  }
  for (let j = 1; j < N - 1; j++) {
    tris.push({ v: [rings[0][0], rings[0][j], rings[0][j + 1]].map((v) => corner(v, uvCap(v.p))), cap: true });
  }

  // normals: smooth round the log, hard at the sawn face and the hollow's rims
  const faceN = tris.map((t) => new THREE.Triangle(t.v[0].p, t.v[1].p, t.v[2].p).getNormal(new THREE.Vector3()));
  const faceA = tris.map((t) => new THREE.Triangle(t.v[0].p, t.v[1].p, t.v[2].p).getArea());
  const touching = new Map();
  const key = (p) => `${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`;
  tris.forEach((t, f) => t.v.forEach((v) => {
    const k = key(v.p);
    if (!touching.has(k)) touching.set(k, []);
    touching.get(k).push(f);
  }));
  const limit = Math.cos(50 * Math.PI / 180);
  // a fully smooth up-ness for the paint, so ash does not break at the creases
  tris.forEach((t) => {
    t.up = t.v.map((v) => {
      const n = new THREE.Vector3();
      for (const g of touching.get(key(v.p))) if (!tris[g].cap) n.addScaledVector(faceN[g], Math.sqrt(faceA[g]));
      return n.normalize().y;
    });
  });
  const pos = [], nor = [], uv = [];
  tris.forEach((t, f) => {
    t.n = t.v.map((v) => {
      const n = new THREE.Vector3();
      for (const g of touching.get(key(v.p))) {
        if (tris[g].cap !== t.cap) continue;
        if (faceN[g].dot(faceN[f]) >= limit) n.addScaledVector(faceN[g], Math.sqrt(faceA[g]));
      }
      return n.normalize();
    });
    t.v.forEach((v, c) => {
      pos.push(v.p.x, v.p.y, v.p.z);
      nor.push(t.n[c].x, t.n[c].y, t.n[c].z);
      uv.push(v.px[0] / TEX, 1 - v.px[1] / TEX);
    });
  });

  const { map, normalMap } = paint(tris);

  // mirror, so the sawn end and its rings sit at +X
  for (let i = 0; i < pos.length; i += 3) { pos[i] = -pos[i]; nor[i] = -nor[i]; }
  for (const [list, size] of [[pos, 3], [nor, 3], [uv, 2]]) {
    for (let t = 0; t < list.length; t += size * 3) {
      for (let c = 0; c < size; c++) [list[t + size + c], list[t + size * 2 + c]] = [list[t + size * 2 + c], list[t + size + c]];
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeBoundingBox();
  geo.translate(0, -geo.boundingBox.min.y, 0);

  const mat = new THREE.MeshStandardMaterial({
    map, normalMap, normalScale: new THREE.Vector2(1, 1), roughness: 0.93, metalness: 0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "log";
  const group = new THREE.Group();
  group.name = "charred log";
  group.add(mesh);
  return group;
}

// ---------- paint ----------
// Every texel is coloured from the point on the log it covers, so nothing stretches or seams.
function paint(tris) {
  const rgb = new Float32Array(TEX * TEX * 3);
  const height = new Float32Array(TEX * TEX);
  const done = new Uint8Array(TEX * TEX);

  for (let pass = 0; pass < 2; pass++) {
    const slack = pass === 0 ? 0 : 4; // second pass bleeds past the edges
    for (const t of tris) {
      const [A, B, C] = t.v.map((v) => v.px);
      const area = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
      if (Math.abs(area) < 1e-6) continue;
      const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]) - slack)), x1 = Math.min(TEX - 1, Math.ceil(Math.max(A[0], B[0], C[0]) + slack));
      const y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]) - slack)), y1 = Math.min(TEX - 1, Math.ceil(Math.max(A[1], B[1], C[1]) + slack));
      const len = [Math.hypot(C[0] - B[0], C[1] - B[1]), Math.hypot(A[0] - C[0], A[1] - C[1]), Math.hypot(B[0] - A[0], B[1] - A[1])];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = y * TEX + x;
        if (done[i]) continue;
        const px = x + 0.5, py = y + 0.5;
        const w0 = ((B[0] - px) * (C[1] - py) - (C[0] - px) * (B[1] - py)) / area;
        const w1 = ((C[0] - px) * (A[1] - py) - (A[0] - px) * (C[1] - py)) / area;
        const w2 = 1 - w0 - w1;
        const m = Math.abs(area);
        if (w0 < -slack * len[0] / m - 1e-6 || w1 < -slack * len[1] / m - 1e-6 || w2 < -slack * len[2] / m - 1e-6) continue;
        const w = [w0, w1, w2];
        let X = 0, Y = 0, Z = 0, hollow = 0, rim = 0, ny = 0;
        for (let c = 0; c < 3; c++) {
          const v = t.v[c];
          X += v.p.x * w[c]; Y += v.p.y * w[c]; Z += v.p.z * w[c];
          hollow += v.hollow * w[c]; rim += v.rim * w[c]; ny += t.up[c] * w[c];
        }
        const s = t.cap ? capColour(Y, Z, x, y) : sideColour(X, Y, Z, clamp(hollow), clamp(rim), ny, x, y);
        rgb[i * 3] = s[0]; rgb[i * 3 + 1] = s[1]; rgb[i * 3 + 2] = s[2];
        height[i] = s[3];
        done[i] = 1;
      }
    }
  }

  const colour = document.createElement("canvas");
  const bumps = document.createElement("canvas");
  colour.width = colour.height = bumps.width = bumps.height = TEX;
  const cg = colour.getContext("2d"), bg = bumps.getContext("2d");
  const ci = cg.createImageData(TEX, TEX), bi = bg.createImageData(TEX, TEX);
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const i = y * TEX + x;
    for (let c = 0; c < 3; c++) ci.data[i * 4 + c] = done[i] ? rgb[i * 3 + c] : [48, 44, 41][c];
    ci.data[i * 4 + 3] = 255;
    const h = (xx, yy) => {
      const k = Math.min(TEX - 1, Math.max(0, yy)) * TEX + Math.min(TEX - 1, Math.max(0, xx));
      return done[k] ? height[k] : height[i];
    };
    const dx = done[i] ? (h(x + 1, y) - h(x - 1, y)) * 0.5 : 0;
    const dy = done[i] ? (h(x, y + 1) - h(x, y - 1)) * 0.5 : 0;
    const n = new THREE.Vector3(-dx, dy, 1).normalize();
    bi.data[i * 4] = (n.x * 0.5 + 0.5) * 255;
    bi.data[i * 4 + 1] = (n.y * 0.5 + 0.5) * 255;
    bi.data[i * 4 + 2] = (n.z * 0.5 + 0.5) * 255;
    bi.data[i * 4 + 3] = 255;
  }
  cg.putImageData(ci, 0, 0);
  bg.putImageData(bi, 0, 0);
  const map = new THREE.CanvasTexture(colour);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(bumps);
  normalMap.anisotropy = 8;
  return { map, normalMap };
}

const CHAR = [43, 39, 37];
const CHAR_DEEP = [23, 21, 20];
const ASH = [164, 159, 150];
const ASH_DIM = [116, 111, 104];
const BARK = [119, 104, 87];
const BARK_DARK = [56, 46, 37];
const SCORCH = [64, 49, 37];
const INNER = [150, 123, 92];

// the lowest point the bark's ragged top reaches along the log
function barkTop(X) {
  return X < -0.17 ? 0.031 - (X + 0.31) * 0.08 : 0.020 - (X + 0.17) * 0.50;
}

function sideColour(X, Y, Z, hollow, rim, ny, px, py) {
  const slow = noise(X * 22, Y * 30, Z * 30, 11);
  const mid = noise(X * 70, Y * 90, Z * 90, 12);
  const fine = noise(X * 260, Y * 420, Z * 420, 13);
  const streak = noise(X * 28, Y * 260, Z * 260, 14);
  const grain = (hash(px >> 1, py >> 1, 0, 5) - 0.5) * 0.06 + (hash(px, py, 1, 6) - 0.5) * 0.03;

  // charcoal, plain over much of the log
  let c = mix(CHAR, CHAR_DEEP, smooth(0.45, 0.75, slow) * 0.55);
  c = mix(c, [64, 57, 51], smooth(0.5, 0.8, noise(X * 14, Y * 26, Z * 26, 15)) * 0.45);
  c = c.map((v) => v * (1 + (streak - 0.5) * 0.22 + (mid - 0.5) * 0.14));
  let h = (streak - 0.5) * 0.5 + (mid - 0.5) * 0.6;

  // crocodile cracking, gathered at the burnt end and inside the hollow
  const burnt = Math.max(smooth(0.055, 0.15, X + (slow - 0.5) * 0.11), smooth(0.25, 0.75, hollow + rim * 0.5));
  if (burnt > 0.01) {
    const wx = (mid - 0.5) * 0.55 + (fine - 0.5) * 0.12;
    const [e, id] = cellEdge(X / 0.031 + wx, Y / 0.0195 + wx, Z / 0.0195 - wx);
    // some cracks are wide and dark, others barely open
    const open = 0.45 + 0.55 * smooth(0.3, 0.7, noise(X * 40, Y * 55, Z * 55, 16));
    const groove = (1 - smooth(0.01, 0.13, e)) * burnt * open;
    c = c.map((v) => v * (1 + (id - 0.5) * 0.16 * burnt));
    c = mix(c, [9, 8, 8], groove * 0.85);
    // the blocks' shoulders catch a dull sheen
    c = mix(c, [86, 81, 76], smooth(0.1, 0.18, e) * (1 - smooth(0.18, 0.36, e)) * burnt * 0.3);
    h += smooth(0.0, 0.26, e) * 3.0 * burnt * open;
  }

  // grey-brown bark along the underside at the sawn end
  const ragged = (noise(X * 45, Y * 55, Z * 55, 21) - 0.5) * 0.038 + (fine - 0.5) * 0.008;
  const over = Y - barkTop(X) - ragged;
  const scorch = (1 - smooth(0.0, 0.035, over)) * (1 - smooth(0.02, 0.09, X));
  c = mix(c, SCORCH, scorch * 0.8);
  const bark = 1 - smooth(-0.004, 0.002, over);
  if (bark > 0) {
    // short corky plates, long with the log, parted by furrows of changing width
    const bend = (noise(X * 90, Y * 130, Z * 130, 22) - 0.5) * 0.55 + (fine - 0.5) * 0.2;
    const [e, id] = cellEdge(X / 0.05 + bend * 0.5, Y / 0.0125 + bend, Z / 0.0125 - bend);
    const gape = noise(X * 55, Y * 110, Z * 110, 25);
    const furrow = 1 - smooth(0.02, 0.08 + gape * 0.3, e);
    const plate = noise(X * 170, Y * 260, Z * 260, 23);
    let b = mix(BARK, [134, 127, 116], smooth(0.35, 0.75, noise(X * 30, Y * 55, Z * 55, 24)));
    b = b.map((v) => v * (1 + (id - 0.5) * 0.22 + (plate - 0.5) * 0.28));
    b = mix(b, BARK_DARK, furrow * (0.35 + gape * 0.6));
    b = mix(b, SCORCH, smooth(-0.022, -0.002, over) * 0.55);
    c = mix(c, b, bark);
    h = h * (1 - bark) + (smooth(0.0, 0.35, e) * 2.6 + plate * 2.0 + 3.0) * bark;
  }
  // the broken top edge of the bark stands proud: a thin shade just above it
  c = mix(c, [22, 18, 15], smooth(0.0, 0.002, over) * (1 - smooth(0.003, 0.008, over)) * (1 - smooth(0.0, 0.06, X)) * 0.6);

  // one plate of bark flaked away, on the front low down
  {
    const jx = (noise(X * 80, Y * 80, Z * 80, 31) - 0.5) * 0.016 + (fine - 0.5) * 0.004;
    const jy = (noise(X * 80, Y * 80, Z * 80, 32) - 0.5) * 0.016 + (fine - 0.5) * 0.004;
    const plateDist = (yy) => {
      const dx = X + 0.213 + jx, dy = yy + 0.031 + jy;
      // a skewed, rounded-off slab
      return Math.max(Math.abs(dx + dy * 0.45) / 0.050, Math.abs(dy - dx * 0.18) / 0.027, (Math.abs(dx) / 0.050 + Math.abs(dy) / 0.027) / 1.62);
    };
    if (Z > 0.02) {
      const d = plateDist(Y);
      const inside = 1 - smooth(0.95, 1.03, d);
      if (inside > 0) {
        let w = mix(INNER, [112, 88, 64], smooth(0.35, 0.7, noise(X * 20, Y * 190, Z * 190, 33)));
        w = w.map((v) => v * (1 + (slow - 0.5) * 0.2));
        // shadow cast by the bark's edge along the top of the scar
        w = mix(w, [46, 36, 28], smooth(0.012, 0.0, (1 - smooth(0.9, 1.05, plateDist(Y + 0.009))) > 0.5 ? 1 : 0) * 0.75);
        c = mix(c, w, inside);
        h = h * (1 - inside) + (streak * 0.8) * inside;
      }
      // the lower lip catches the light
      const lip = smooth(0.98, 1.05, d) * (1 - smooth(1.08, 1.2, d)) * smooth(-0.025, -0.045, Y) * bark;
      c = mix(c, [168, 152, 130], lip * 0.7);
    }
  }

  // the hollow's walls are burnt deepest
  c = mix(c, CHAR_DEEP, smooth(0.1, 0.7, hollow) * (0.65 + 0.25 * smooth(0.008, 0.024, Y) * smooth(0.06, 0.045, Y)));

  // ash lying in the hollow
  const soft = noise(X * 34, Y * 48, Z * 48, 41);
  const dab = noise(X * 150, Y * 170, Z * 170, 42);
  const drift = (soft - 0.5) * 0.45 + (mid - 0.5) * 0.3 + (dab - 0.5) * 0.15;
  const bed = smooth(0.42, 0.98, hollow + drift) * smooth(0.036, -0.006, Y - drift * 0.03);
  const bedAsh = clamp(bed * smooth(0.28, 0.72, soft * 0.62 + mid * 0.26 + dab * 0.12) * 1.1);
  const wallAsh = smooth(0.2, 0.9, hollow) * smooth(0.52, 0.8, soft * 0.5 + mid * 0.3 + dab * 0.2) * 0.45;
  c = mix(c, ASH_DIM, clamp(bed * 0.45 + wallAsh));
  c = mix(c, ASH, bedAsh * (0.82 + fine * 0.18));
  h *= 1 - bedAsh * 0.8;

  // ash on the upper edges: both rims, and the top of the burnt point
  const rimNear = smooth(0.62, 0.99, rim + (dab - 0.5) * 0.3 + (soft - 0.5) * 0.24) * smooth(0.1, 0.45, rim);
  const tipTop = smooth(0.17, 0.27, X + (soft - 0.5) * 0.08) * smooth(0.25, 0.85, ny + (dab - 0.5) * 0.5);
  const edge = clamp(Math.max(rimNear, tipTop * smooth(0.3, 0.65, soft * 0.6 + dab * 0.4)));
  c = mix(c, ASH, edge * (0.55 + 0.45 * smooth(0.3, 0.75, mid * 0.5 + fine * 0.5)));
  // a thin bloom over the very tip
  c = mix(c, ASH_DIM, smooth(0.255, 0.3, X) * smooth(0.35, 0.7, dab) * 0.55);

  // the crack across the hollow: up the front from a point, over the floor, thinning away past the back rim
  if (Y > -0.035) {
    // distance travelled: up the front wall, across the hollow, down the back
    const s = Z > 0.06 ? Y + 0.035 : Z > -0.06 ? 0.095 + (0.06 - Z) : 0.215 + (0.063 - Y);
    const run = s / 0.265;
    if (run > 0 && run < 1) {
      const centre = 0.027 + (noise(Y * 38, Z * 38, 0.5, 51) - 0.5) * 0.018 + (noise(Y * 190, Z * 190, 0.5, 52) - 0.5) * 0.004 - Z * 0.1;
      const w = 0.0031 * smooth(0.0, 0.38, run) * (1 - 0.72 * smooth(0.38, 0.95, run)) * (0.75 + noise(Y * 90, Z * 90, 0.5, 53) * 0.5);
      const d = X - centre;
      const k = smooth(0.0, 0.12, run) * smooth(1.0, 0.85, run);
      const cr = (1 - smooth(w * 0.55, w + 0.0009, Math.abs(d))) * k;
      const lip = smooth(w, w + 0.0016, d) * (1 - smooth(w + 0.002, w + 0.006, d)) * k;
      c = mix(c, [150, 144, 135], lip * 0.45);
      c = mix(c, [9, 8, 7], cr);
      h -= cr * 6;
    }
  }

  const v = 1 + grain + (fine - 0.5) * 0.08 + (slow - 0.5) * 0.08;
  return [clamp(c[0] * v, 0, 255), clamp(c[1] * v, 0, 255), clamp(c[2] * v, 0, 255), h];
}

// the sawn face: growth rings round an off-centre heart, scorched from above
function capColour(Y, Z, px, py) {
  const hy = Y + 0.012, hz = Z - 0.010;
  const ang = Math.atan2(hy, hz);
  const wob = (noise(hy * 40, hz * 40, 1.5, 61) - 0.5) * 0.009 + (noise(hy * 120, hz * 120, 2.5, 62) - 0.5) * 0.0022;
  const r = Math.hypot(hy, hz * 0.94) + wob;
  const rad = Math.hypot(Y, Z) / R;
  const slow = noise(Y * 30, Z * 30, 3.5, 63);
  const fine = noise(Y * 380, Z * 380, 4.5, 64);
  const grain = (hash(px >> 1, py >> 1, 2, 5) - 0.5) * 0.07 + (hash(px, py, 3, 6) - 0.5) * 0.04;

  let c = mix([158, 132, 101], [120, 101, 82], smooth(0.35, 0.75, slow));
  c = mix(c, [122, 89, 62], smooth(0.04, 0.022, r) * 0.65); // darker heartwood
  // rings of uneven spacing, each fading in from the pale side to a dark edge
  let acc = 0.006, ring = 0, i = 0;
  while (acc < r && i < 30) { acc += 0.0054 + hash(i, 3, 9, 66) * 0.0058; i++; }
  const gap = acc - r;
  ring = smooth(0.0032, 0.0004, gap) * (0.45 + hash(i, 5, 1, 67) * 0.55);
  c = mix(c, [72, 53, 37], ring * 0.82);
  c = mix(c, [60, 44, 32], smooth(0.0052, 0.002, r));
  let h = -ring * 0.9 + (fine - 0.5) * 0.6;

  // checks: cracks running in from the edge and thinning to nothing
  for (const [a, reach, wide] of [[1.95, 0.26, 0.0030], [-0.55, 0.55, 0.0021], [3.45, 0.68, 0.0014]]) {
    const along = Y * Math.sin(a) + Z * Math.cos(a);
    const across = -Y * Math.cos(a) + Z * Math.sin(a) + (noise(along * 90, a * 7, 0.5, 68) - 0.5) * 0.006;
    const u = (along / R - reach) / (1 - reach);
    if (u > 0) {
      const w = wide * Math.pow(clamp(u), 0.9);
      const cr = (1 - smooth(w * 0.5, w + 0.0006, Math.abs(across))) * smooth(0.0, 0.25, u);
      c = mix(c, [34, 26, 20], cr * 0.92);
      h -= cr * 3;
    }
  }

  // scorched, and charred along the top edge
  const up = Y / R + (noise(Y * 55, Z * 55, 6.5, 69) - 0.5) * 0.55 + (fine - 0.5) * 0.12;
  const edgeIn = rad + (noise(Y * 70, Z * 70, 7.5, 70) - 0.5) * 0.3;
  const sc = clamp(smooth(-0.05, 0.75, up) * smooth(0.3, 0.95, edgeIn) + smooth(0.45, 0.95, up) * 0.45);
  c = mix(c, SCORCH, sc);
  c = mix(c, CHAR_DEEP, smooth(0.4, 0.95, up) * smooth(0.6, 0.92, edgeIn));
  // bark ring round the lower half, soot ring round the upper
  const skin = smooth(0.875, 0.93, rad + (fine - 0.5) * 0.06);
  const low = smooth(0.2, -0.05, Y / R);
  const skinCol = mix(CHAR, mix(BARK, BARK_DARK, smooth(0.35, 0.65, noise(ang * 14, rad * 6, 0.5, 71))), low);
  c = mix(c, skinCol, skin);
  h += skin * 2;
  // ash on the upper edge
  const ash = smooth(0.55, 0.9, Y / R) * smooth(0.8, 0.97, rad) * smooth(0.35, 0.7, noise(Y * 140, Z * 140, 8.5, 72) * 0.6 + fine * 0.4);
  c = mix(c, ASH, ash * 0.85);

  const v = 1 + grain + (fine - 0.5) * 0.1;
  return [clamp(c[0] * v, 0, 255), clamp(c[1] * v, 0, 255), clamp(c[2] * v, 0, 255), h];
}
