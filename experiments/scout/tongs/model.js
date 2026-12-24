import * as THREE from "three";

// Kitchen tongs lying on their side. Long axis on X, tips at +X, spring bend at -X.
// Arm A (-Z) is straight; arm B (+Z) is twisted. Work in millimetres, output in metres.

const MM = 0.001, S = 512, DEG = Math.PI / 180;

// ---------- noise ----------
const hash = (x, y, s) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const vnoise = (x, y, s) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x, y, s) => vnoise(x, y, s) * 0.55 + vnoise(x * 2.1, y * 2.1, s + 1) * 0.3 + vnoise(x * 4.3, y * 4.3, s + 2) * 0.15;
const clamp = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; };

// ---------- texture ----------
const BASE = [128, 130, 125];
const TEA = [116, 90, 56], TEA_D = [84, 62, 40];
const GREASE_H = [102, 72, 42], GREASE_M = [62, 42, 26], GREASE_D = [33, 25, 18];

// atlas: arm strips at 2 px/mm, head panels at 4.7 px/mm
const ARM_X = 6, ARM_SC = 2;
const ROW = { outA: 24, outB: 70, inA: 116, inB: 162, edgeA: 193, edgeB: 209 };
const HEAD_SC = 4.7;
const PANEL = { outA: [0, 222], inA: [256, 222], outB: [0, 367], inB: [256, 367] };
const headPx = (key, u, v) => [PANEL[key][0] + 14 + u * HEAD_SC, PANEL[key][1] + 72 - v * HEAD_SC];

function plain(x, y) {
  const c = BASE.slice();
  const soft = (fbm(x / 55, y / 40, 3) - 0.5) * 24;
  const grain = (vnoise(x / 1.6, y / 1.4, 11) - 0.5) * 11 + (vnoise(x / 9, y / 1.3, 13) - 0.5) * 7;
  const warm = (vnoise(x / 80, y / 60, 17) - 0.5) * 6;
  c[0] += soft + grain + warm; c[1] += soft + grain; c[2] += soft + grain - warm;
  return c;
}

// soft pressed line: light on the upper side, dark on the lower
function ridge(c, dist, fade) {
  const hi = Math.exp(-(((dist - 0.9) / 0.65) ** 2)), lo = Math.exp(-(((dist + 0.8) / 0.75) ** 2));
  mix(c, [180, 182, 176], hi * 0.65 * fade);
  mix(c, [64, 64, 60], lo * 0.65 * fade);
}

// s: mm from the back of the bend, b: mm above the arm's middle
function armPaint(x, y, s, b, face, seed) {
  const c = plain(x, y);
  if (face === "out") ridge(c, b, smooth(50, 60, s) * (1 - smooth(196, 214, s)));
  // tea stains round the joint
  const n = fbm(s / 9, b / 6, seed), fine = fbm(s / 2.6, b / 2.4, seed + 5);
  const reach = 1 - smooth(22, 58, s + (n - 0.5) * 34);
  const edge = smooth(3.5, 9.5, Math.abs(b));
  const film = reach * (0.48 + 0.52 * smooth(0.34, 0.68, n * 0.7 + fine * 0.3 + edge * 0.16));
  mix(c, TEA, clamp(film * 0.88));
  mix(c, TEA_D, clamp(reach * smooth(0.52, 0.76, fine * 0.6 + n * 0.4 + edge * 0.14) * 0.8));
  // the seam where the flanges begin, one ragged band
  const seam = Math.exp(-(((s - 29 - (fine - 0.5) * 8) / (3 + n * 4)) ** 2));
  mix(c, TEA_D, seam * smooth(0.25, 0.6, fine + edge * 0.25) * 0.8);
  // a faint tide past it
  const tide = (1 - smooth(46, 84, s + (n - 0.5) * 40)) * smooth(0.5, 0.8, fbm(s / 15, b / 8, seed + 9));
  mix(c, TEA, tide * 0.3);
  return c;
}

function headPaint(x, y, u, v, inner, seed) {
  const c = plain(x, y);
  // three pressed flutes running out to the scallops
  if (u > 6 && u < 43) {
    for (const k of [-1, 0, 1]) {
      const line = k * (2.6 + smooth(8, 38, u) * 6.4);
      ridge(c, (v - line) * (inner ? -0.8 : 0.8), smooth(8, 18, u) * (1 - smooth(36, 43, u)) * (inner ? 0.8 : 1));
    }
  }
  const n = fbm(u / 8, v / 7, seed), fine = fbm(u / 2.2, v / 2.2, seed + 4);
  const start = (inner ? 25 : 29) + (n - 0.5) * 18 + (fine - 0.5) * 5 - Math.abs(v) * 0.16;
  const g = smooth(start - 5, start + 6, u);
  mix(c, GREASE_H, g * 0.78);
  mix(c, GREASE_M, smooth(start - 1, start + 8, u + (fine - 0.5) * 8) * 0.9);
  mix(c, GREASE_D, smooth(start + 3, start + 11, u + (n - 0.5) * 10 + (fine - 0.5) * 9) * 0.95);
  // thinner baked film further back, gathered in the hollow and along the rims
  const halo = smooth(start - 17, start - 2, u) * smooth(0.46, 0.74, fine * 0.55 + n * 0.45 + smooth(8, 15, Math.abs(v)) * 0.12);
  mix(c, GREASE_H, halo * (inner ? 0.6 : 0.4));
  // dry sheen mottling inside the crust
  if (g > 0.5) mix(c, [108, 80, 50], smooth(0.62, 0.86, vnoise(u / 1.3, v / 1.3, seed + 8)) * 0.2 * g);
  return c;
}

function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const ctx = cv.getContext("2d");
  const img = ctx.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let c;
      const px = x + 0.5, py = y + 0.5;
      if (py < 220) {
        const s = (px - ARM_X) / ARM_SC;
        const row = py < 47 ? "outA" : py < 93 ? "outB" : py < 139 ? "inA" : py < 185 ? "inB" : py < 201 ? "edgeA" : "edgeB";
        const b = (ROW[row] - py) / ARM_SC;
        const face = row.startsWith("out") ? "out" : row.startsWith("in") ? "in" : "edge";
        const seed = { outA: 21, outB: 41, inA: 61, inB: 81, edgeA: 101, edgeB: 121 }[row];
        c = armPaint(x, y, s, face === "edge" ? b * 2 : b, face, seed);
      } else {
        const inner = px >= 256, second = py >= 367;
        const key = (inner ? "in" : "out") + (second ? "B" : "A");
        const u = (px - PANEL[key][0] - 14) / HEAD_SC, v = (PANEL[key][1] + 72 - py) / HEAD_SC;
        c = headPaint(x, y, u, v, inner, (inner ? 200 : 140) + (second ? 30 : 0));
      }
      const i = (y * S + x) * 4;
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- shape ----------
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => add(a, b, -1);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// frame at a point: o = outward (away from the other arm), up = across the arm, after twisting
function frame(tx, tz, twist) {
  const o = unit([-tz, 0, tx]), up = [0, 1, 0], c = Math.cos(twist * DEG), s = Math.sin(twist * DEG);
  return { o: add([o[0] * c, 0, o[2] * c], up, s), up: add([-o[0] * s, 0, -o[2] * s], up, c) };
}

const tris = [];
// each corner is [position, atlas pixel]; "out" says which way the face should look
function tri(group, out, a, b, c) {
  const n = cross(sub(b[0], a[0]), sub(c[0], a[0]));
  if (dot(n, out) < 0) [b, c] = [c, b];
  tris.push({ group, v: [a, b, c] });
}
const quad = (group, out, a, b, c, d) => { tri(group, out, a, b, c); tri(group, out, a, c, d); };

// head outline, mm along (u) and across (v), counter-clockwise
// three blunt scallops with shallow notches between them
const OUTLINE = [[0, -7], [16, -13.6], [34, -15], [45.5, -10.5], [42.5, -5.6], [47.6, -2.4], [47.6, 2.4], [42.5, 5.6], [45.5, 10.5], [34, 15], [16, 13.6], [0, 7]];
const SPINE = [[0, 96, 42], [16, 111.8, 44.8], [34, 129.8, 44.8], [48, 143.5, 43]];
function spine(u) {
  let i = 0;
  while (i < SPINE.length - 2 && u > SPINE[i + 1][0]) i++;
  const [u0, x0, z0] = SPINE[i], [u1, x1, z1] = SPINE[i + 1], t = (u - u0) / (u1 - u0);
  return [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];
}

function head(name, side, centreY, twistAt) {
  const key = side < 0 ? "A" : "B";
  const at = (u, v, inner) => {
    const [x, z] = spine(u);
    const [xa, za] = spine(Math.max(0, u - 6)), [xb, zb] = spine(Math.min(48, u + 6));
    // the path runs towards -X on arm A, which mirrors the tangent's x and keeps o outward
    const f = frame(side * (xb - xa), zb - za, twistAt(u));
    const flip = side < 0 ? -1 : 1; // keeps +v pointing up on both arms
    let a = 0;
    const cup = v === 0 && u > 0 ? (u < 20 ? 3 : 2.6) : 0;
    if (inner) a = u === 0 ? (v === 0 ? 2 : 4.5) : 2.2;
    let p = [x, centreY(u), side * (z - (side > 0 ? 3.5 * clamp(u / 30) : 0))];
    p = add(p, f.up, v);
    p = add(p, f.o, cup - a);
    return { p, f, flip };
  };
  const corner = (u, v, inner, uvU = u, uvV = v) => [at(u, v, inner).p, headPx((inner ? "in" : "out") + key, uvU, uvV)];
  for (const inner of [false, true]) {
    const g = (inner ? "in" : "out") + key;
    const out = (u) => { const f = at(u, 0, false).f; return inner ? [-f.o[0], -f.o[1], -f.o[2]] : f.o; };
    const C = (i) => corner(OUTLINE[i][0], OUTLINE[i][1], inner);
    const M = (u) => corner(u, 0, inner);
    quad(g, out(8), C(0), C(1), M(16), M(0));
    quad(g, out(8), M(0), M(16), C(10), C(11));
    quad(g, out(25), C(1), C(2), M(34), M(16));
    quad(g, out(25), M(16), M(34), C(9), C(10));
    for (let i = 2; i < 9; i++) tri(g, out(38), M(34), C(i), C(i + 1));
  }
  // rim: the 2 mm edge
  for (let i = 0; i < OUTLINE.length - 1; i++) {
    const p = OUTLINE[i], q = OUTLINE[i + 1];
    const du = q[0] - p[0], dv = q[1] - p[1], l = Math.hypot(du, dv);
    const nu = dv / l, nv = -du / l;
    const f = at((p[0] + q[0]) / 2, 0, false).f;
    const along = unit(sub(at(Math.min(48, p[0] + 2), 0, false).p, at(Math.max(0, p[0] - 2), 0, false).p));
    const out = add([along[0] * nu, along[1] * nu, along[2] * nu], f.up, nv);
    quad("rim" + key + i, out,
      corner(p[0], p[1], false), corner(q[0], q[1], false),
      corner(q[0], q[1], true, q[0] - nu * 2.2, q[1] - nv * 2.2).map((e, k) => k ? headPx("out" + key, q[0] - nu * 2.2, q[1] - nv * 2.2) : e),
      corner(p[0], p[1], true).map((e, k) => k ? headPx("out" + key, p[0] - nu * 2.2, p[1] - nv * 2.2) : e));
  }
}

function build(yB) {
  tris.length = 0;
  const NECK_Y = 10, yA = 13.6;
  // head heights: A rests flat on its edge, B hangs off the twisted arm
  const headYA = (u) => (u <= 0 ? yA : 15);
  const headYB = (u) => (u <= 0 ? yB : yB - 0.6);
  const twistB = (u) => (u <= 0 ? 56 : u <= 16 ? 56 + (u / 16) * 24 : u <= 34 ? 80 + ((u - 16) / 18) * 4 : 84);

  // path from head A, round the bend, to head B: x, z, y, half width, flange depth, web, twist, mm from the back
  const loop = (deg) => [-129.5 - 13 * Math.cos(deg * DEG), 13 * Math.sin(deg * DEG)];
  const P = [];
  const pt = (x, z, y, h, d, t, twist) => P.push({ x, z, y, h, d, t, twist });
  pt(96, -42, yA, 7, 4.5, 2, 0);
  pt(-110, -8, NECK_Y, 7.5, 4.5, 2, 0);
  for (const a of [90, 60, 30, 0, -30, -60, -90]) {
    const [x, z] = loop(Math.abs(a));
    pt(x, a === 0 ? 0 : -Math.sign(a) * z, NECK_Y, 10, 2.2, 2.2, 0);
  }
  pt(-110, 8, NECK_Y, 7.5, 4.5, 2, 0);
  pt(26, 30.4, NECK_Y + (yB - NECK_Y) * 0.55, 7.2, 4.5, 2, 6);
  pt(96, 42, yB, 7, 4.5, 2, 56);

  const back = 5; // index of the point at the back of the bend
  P[back].s = 0;
  for (let i = back + 1; i < P.length; i++) P[i].s = P[i - 1].s + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z);
  for (let i = back - 1; i >= 0; i--) P[i].s = P[i + 1].s + Math.hypot(P[i].x - P[i + 1].x, P[i].z - P[i + 1].z);

  P.forEach((p, i) => {
    const prev = P[i - 1] || p, next = P[i + 1] || p;
    const a = unit([p.x - prev.x, 0, p.z - prev.z]), b = unit([next.x - p.x, 0, next.z - p.z]);
    let tx = a[0] + b[0], tz = a[2] + b[2];
    // the two ends share their frame with the heads
    if (i === 0) [tx, tz] = [-15.8, 2.8];
    if (i === P.length - 1) [tx, tz] = [15.8, 2.8];
    const f = frame(tx, tz, p.twist);
    const c = [p.x, p.y, p.z];
    p.f = f;
    const at = (depth, v) => add(add(c, f.up, v), f.o, -depth);
    p.A = at(0, p.h); p.B = at(0, -p.h); p.C = at(p.d, -p.h); p.D = at(p.t, 0); p.E = at(p.d, p.h);
  });

  for (let i = 0; i < P.length - 1; i++) {
    const p = P[i], q = P[i + 1];
    const side = i < back ? "A" : "B";
    const f = { o: unit(add(p.f.o, q.f.o)), up: unit(add(p.f.up, q.f.up)) };
    const neg = (v) => [-v[0], -v[1], -v[2]];
    const c = (r, name, row, v) => [r[name], [ARM_X + r.s * ARM_SC, ROW[row] - v * ARM_SC]];
    const out = "out" + side, inn = "in" + side, edge = "edge" + side;
    quad("out" + side, f.o, c(p, "A", out, p.h), c(p, "B", out, -p.h), c(q, "B", out, -q.h), c(q, "A", out, q.h));
    const topV = (r) => r.d / 2;
    quad("top" + side, f.up, c(p, "A", edge, topV(p)), c(q, "A", edge, topV(q)), c(q, "E", edge, -topV(q)), c(p, "E", edge, -topV(p)));
    quad("bot" + side, neg(f.up), c(p, "B", edge, topV(p)), c(q, "B", edge, topV(q)), c(q, "C", edge, -topV(q)), c(p, "C", edge, -topV(p)));
    const flatP = p.d === p.t, flatQ = q.d === q.t;
    const g = "in" + side, n = neg(f.o);
    if (flatP && flatQ) {
      quad(g, n, c(p, "C", inn, -p.h), c(q, "C", inn, -q.h), c(q, "E", inn, q.h), c(p, "E", inn, p.h));
    } else if (flatP || flatQ) {
      const [a, b] = flatP ? [p, q] : [q, p]; // a flat, b channelled
      tri(g, n, c(a, "C", inn, -a.h), c(b, "C", inn, -b.h), c(b, "D", inn, 0));
      tri(g, n, c(a, "C", inn, -a.h), c(b, "D", inn, 0), c(a, "E", inn, a.h));
      tri(g, n, c(a, "E", inn, a.h), c(b, "D", inn, 0), c(b, "E", inn, b.h));
    } else {
      quad(g + "lo", n, c(p, "C", inn, -p.h), c(q, "C", inn, -q.h), c(q, "D", inn, 0), c(p, "D", inn, 0));
      quad(g + "hi", n, c(p, "D", inn, 0), c(q, "D", inn, 0), c(q, "E", inn, q.h), c(p, "E", inn, p.h));
    }
  }

  head("armA", -1, headYA, () => 0);
  head("armB", 1, headYB, twistB);
}

export default function make() {
  // lower the twisted arm until it touches the ground, as it would settle
  let yB = 12;
  for (let k = 0; k < 4; k++) {
    build(yB);
    let low = Infinity;
    for (const t of tris) for (const [p] of t.v) if (p[2] > 20 && p[0] > 90) low = Math.min(low, p[1]);
    yB -= low;
  }
  build(yB);

  let minY = Infinity, minX = Infinity, maxX = -Infinity;
  for (const t of tris) for (const [p] of t.v) { minY = Math.min(minY, p[1]); minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); }
  const midX = (minX + maxX) / 2;

  // normals smooth within a face group, hard between groups
  const sum = new Map();
  const keyOf = (g, p) => g + "|" + p.map((e) => Math.round(e * 50)).join(",");
  for (const t of tris) {
    const n = cross(sub(t.v[1][0], t.v[0][0]), sub(t.v[2][0], t.v[0][0]));
    for (const [p] of t.v) {
      const k = keyOf(t.group, p);
      sum.set(k, add(sum.get(k) || [0, 0, 0], n));
    }
  }
  const pos = [], nor = [], uv = [];
  for (const t of tris) {
    for (const [p, px] of t.v) {
      pos.push((p[0] - midX) * MM, (p[1] - minY) * MM, p[2] * MM);
      nor.push(...unit(sum.get(keyOf(t.group, p))));
      uv.push(px[0] / S, 1 - px[1] / S);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  const mat = new THREE.MeshStandardMaterial({ map: makeTexture(), metalness: 0.5, roughness: 0.56 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "tongs";
  const group = new THREE.Group();
  group.name = "tongs";
  group.add(mesh);
  return group;
}
