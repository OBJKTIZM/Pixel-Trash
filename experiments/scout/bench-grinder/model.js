import * as THREE from "three";
import { toCreasedNormals, mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Bench grinder, 400 x 260 x 230 mm. Axis along X, working side +Z.
const AY = 0.155;                 // shaft height
const ZC = 0.0155;                // shifts the box's middle over the origin
const D2R = Math.PI / 180;

// ---------- texture atlas: name -> [x, y, w, h] in a 1024 canvas ----------
const AT = {
  barrel: [4, 4, 432, 596],
  wheel:  [446, 4, 248, 248],
  inner:  [446, 262, 248, 248],
  brk:    [446, 520, 160, 80],
  side:   [706, 4, 300, 300],
  rim:    [706, 314, 90, 586],
  foot:   [4, 620, 690, 150],
  stone:  [4, 786, 690, 52],
  rest:   [810, 314, 100, 100],
  rod:    [810, 424, 200, 80],
  edge:   [810, 514, 200, 40],
  frame:  [810, 564, 200, 40],
  glass:  [810, 614, 120, 100],
  bezel:  [810, 724, 90, 90],
  rocker: [920, 724, 90, 90],
  arm:    [4, 854, 200, 100],
  paint:  [220, 854, 120, 100],
};
const uv = (r, s, t) => { const [x, y, w, h] = AT[r]; return [(x + s * w) / 1024, 1 - (y + t * h) / 1024]; };

// ---------- geometry helpers ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
class Part {
  constructor() { this.p = []; this.u = []; }
  tri(a, b, c, ua, ub, uc, hint) {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.dot(hint) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    for (const q of [a, b, c]) this.p.push(q.x, q.y, q.z);
    this.u.push(...ua, ...ub, ...uc);
  }
  quad(a, b, c, d, ua, ub, uc, ud, hint) {
    this.tri(a, b, c, ua, ub, uc, hint);
    this.tri(a, c, d, ua, uc, ud, hint);
  }
  geo(crease) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.computeVertexNormals();
    return toCreasedNormals(g, crease * D2R);
  }
}

// a box from centre, half sizes and three axes; skip lists faces left out
function box(part, c, hx, hy, hz, region, skip = [], ax = V(1, 0, 0), ay = V(0, 1, 0), az = V(0, 0, 1)) {
  const P = (i, j, k) => c.clone().addScaledVector(ax, i * hx).addScaledVector(ay, j * hy).addScaledVector(az, k * hz);
  const U = [uv(region, 0, 1), uv(region, 1, 1), uv(region, 1, 0), uv(region, 0, 0)];
  const faces = {
    "+x": [[P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1)], ax],
    "-x": [[P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1)], ax.clone().negate()],
    "+y": [[P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1)], ay],
    "-y": [[P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1)], ay.clone().negate()],
    "+z": [[P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1)], az],
    "-z": [[P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1)], az.clone().negate()],
  };
  for (const k in faces) if (!skip.includes(k)) { const [q, n] = faces[k]; part.quad(...q, ...U, n); }
}

// thin rod along a path
function rod(part, pts, r, sides, region, capEnd = false) {
  const rings = [];
  let prevN = null;
  for (let i = 0; i < pts.length; i++) {
    const d0 = i > 0 ? pts[i].clone().sub(pts[i - 1]).normalize() : null;
    const d1 = i < pts.length - 1 ? pts[i + 1].clone().sub(pts[i]).normalize() : null;
    const t = (d0 && d1) ? d0.clone().add(d1).normalize() : (d0 || d1);
    let n = prevN ? prevN.clone() : V(1, 0, 0);
    n.addScaledVector(t, -n.dot(t)).normalize();
    prevN = n;
    const b = t.clone().cross(n);
    rings.push(Array.from({ length: sides }, (_, k) => {
      const a = (k / sides) * Math.PI * 2;
      return pts[i].clone().addScaledVector(n, Math.cos(a) * r).addScaledVector(b, Math.sin(a) * r);
    }));
  }
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < sides; k++) {
    const k2 = (k + 1) % sides;
    const q = [rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]];
    const hint = q[0].clone().add(q[1]).add(q[2]).add(q[3]).multiplyScalar(0.25)
      .sub(pts[i].clone().add(pts[i + 1]).multiplyScalar(0.5));
    part.quad(...q, uv(region, k / sides, i / pts.length), uv(region, (k + 1) / sides, i / pts.length),
      uv(region, (k + 1) / sides, (i + 1) / pts.length), uv(region, k / sides, (i + 1) / pts.length), hint);
  }
  if (capEnd) {
    const last = rings[rings.length - 1];
    const d = pts[pts.length - 1].clone().sub(pts[pts.length - 2]);
    for (let k = 1; k < sides - 1; k++)
      part.tri(last[0], last[k], last[k + 1], uv(region, 0, 0), uv(region, 1, 0), uv(region, 1, 1), d);
  }
}

// point on a circle round the shaft: angle from +Z towards +Y
const P = (x, r, a) => V(x, AY + r * Math.sin(a * D2R), r * Math.cos(a * D2R));

// ---------- motor barrel ----------
function barrel(part) {
  const prof = [[-0.161, 0.020], [-0.109, 0.050], [-0.094, 0.069], [0.094, 0.069], [0.109, 0.050], [0.161, 0.020]];
  const N = 14;
  const U = (x, a) => uv("barrel", (x + 0.161) / 0.322, (180 - a) / 360);
  for (let i = 0; i < prof.length - 1; i++) {
    const [x0, r0] = prof[i], [x1, r1] = prof[i + 1];
    for (let k = 0; k < N; k++) {
      const a0 = -180 + (k * 360) / N, a1 = -180 + ((k + 1) * 360) / N, am = (a0 + a1) / 2;
      part.quad(P(x0, r0, a0), P(x1, r1, a0), P(x1, r1, a1), P(x0, r0, a1),
        U(x0, a0), U(x1, a0), U(x1, a1), U(x0, a1),
        V((r0 - r1) * 3, Math.sin(am * D2R), Math.cos(am * D2R)));
    }
  }
}

// ---------- cast foot ----------
const FOOT = [ // y, half width, half depth, corner
  [0.000, 0.114, 0.093, 0.026],
  [0.015, 0.112, 0.091, 0.026],
  [0.036, 0.086, 0.073, 0.024],
  [0.112, 0.068, 0.048, 0.018],
];
const FZ = -0.004;
function foot(part) {
  const ring = ([y, w, d, c]) => [ // starts at the back, runs left, front, right
    V(-w + c, y, FZ - d), V(-w, y, FZ - d + c), V(-w, y, FZ + d - c), V(-w + c, y, FZ + d),
    V(w - c, y, FZ + d), V(w, y, FZ + d - c), V(w, y, FZ - d + c), V(w - c, y, FZ - d),
  ];
  const rings = FOOT.map(ring);
  const lens = [0];
  for (let k = 0; k < 8; k++) lens.push(lens[k] + rings[1][k].distanceTo(rings[1][(k + 1) % 8]));
  // u: perimeter, with the front face's middle at 0.5
  const mid = (lens[3] + lens[4]) / 2, total = lens[8];
  const off = 0.5 - mid / total;
  const U = (k, y) => uv("foot", lens[k] / total + off, 1 - y / 0.112);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 8; k++) {
    const k2 = (k + 1) % 8;
    const q = [rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]];
    const c = q[0].clone().add(q[1]).add(q[2]).add(q[3]).multiplyScalar(0.25);
    const hint = V(c.x, 0.03, c.z - FZ);
    let ua = U(k, FOOT[i][0]), ub = U(k + 1, FOOT[i][0]), uc = U(k + 1, FOOT[i + 1][0]), ud = U(k, FOOT[i + 1][0]);
    // keep the back faces inside the strip
    if (ub[0] * 1024 > AT.foot[0] + AT.foot[2] + 1) {
      const du = AT.foot[2] / 1024; ua = [ua[0] - du, ua[1]]; ub = [ub[0] - du, ub[1]]; uc = [uc[0] - du, uc[1]]; ud = [ud[0] - du, ud[1]];
    }
    part.quad(...q, ua, ub, uc, ud, hint);
  }
  const b = rings[0];
  for (let k = 1; k < 7; k++)
    part.tri(b[0], b[k], b[k + 1], uv("paint", 0.1, 0.1), uv("paint", 0.9, 0.2), uv("paint", 0.6, 0.9), V(0, -1, 0));
}

// ---------- wheel guards ----------
const A0 = 55, A1 = 305, NG = 14, RG = 0.086, T = 0.004;
const NOTCH = [0.020, -0.004]; // z, y from the shaft
function guard(part, s) {
  const xi = s * 0.146, xo = s * 0.200, xii = s * 0.150, xoi = s * 0.196, ri = RG - T;
  const n0 = (x) => V(x, AY + NOTCH[1], NOTCH[0]);
  const sideUV = (r, p) => uv(r, ((s > 0 ? -p.z : p.z) + 0.086) / 0.172, (AY + 0.086 - p.y) / 0.172);
  const ang = (i, n) => A0 + ((A1 - A0) * i) / n;
  // outer skin
  for (let i = 0; i < NG; i++) {
    const a = ang(i, NG), b = ang(i + 1, NG), m = (a + b) / 2;
    part.quad(P(xi, RG, a), P(xo, RG, a), P(xo, RG, b), P(xi, RG, b),
      uv("rim", s > 0 ? 0 : 1, i / NG), uv("rim", s > 0 ? 1 : 0, i / NG), uv("rim", s > 0 ? 1 : 0, (i + 1) / NG), uv("rim", s > 0 ? 0 : 1, (i + 1) / NG),
      V(0, Math.sin(m * D2R), Math.cos(m * D2R)));
    for (const [x, dir] of [[xo, s], [xi, -s]]) {
      const p0 = n0(x), p1 = P(x, RG, a), p2 = P(x, RG, b);
      part.tri(p0, p1, p2, sideUV("side", p0), sideUV("side", p1), sideUV("side", p2), V(dir, 0, 0));
    }
  }
  // inner skin, half as many steps: it only shows through the opening
  const NI = NG / 2; // 7 steps still clear the wheel
  for (let i = 0; i < NI; i++) {
    const a = ang(i, NI), b = ang(i + 1, NI), m = (a + b) / 2;
    part.quad(P(xii, ri, a), P(xoi, ri, a), P(xoi, ri, b), P(xii, ri, b),
      uv("inner", 0.2, i / NI), uv("inner", 0.8, i / NI), uv("inner", 0.8, (i + 1) / NI), uv("inner", 0.2, (i + 1) / NI),
      V(0, -Math.sin(m * D2R), -Math.cos(m * D2R)));
    for (const [x, dir] of [[xoi, -s], [xii, s]]) {
      const p0 = n0(x), p1 = P(x, ri, a), p2 = P(x, ri, b);
      part.tri(p0, p1, p2, sideUV("inner", p0), sideUV("inner", p1), sideUV("inner", p2), V(dir, 0, 0));
    }
  }
  // the cut edges: show the wall's thickness
  const E = [uv("edge", 0, 0), uv("edge", 1, 0), uv("edge", 1, 1), uv("edge", 0, 1)];
  for (const [x, xx] of [[xo, xoi], [xi, xii]]) {
    for (const [a, sgn] of [[A0, 1], [A1, -1]]) {
      const p = P(x, RG, a), q = P(xx, ri, a);
      const d = V(0, p.y - (AY + NOTCH[1]), p.z - NOTCH[0]).normalize();
      const hint = V(0, -d.z * sgn, d.y * sgn);
      part.quad(n0(x), p, q, n0(xx), ...E, hint);
    }
  }
  for (const [a, sgn] of [[A0, -1], [A1, 1]]) {
    const hint = V(0, Math.cos(a * D2R) * sgn, -Math.sin(a * D2R) * sgn);
    part.quad(P(xi, RG, a), P(xo, RG, a), P(xoi, ri, a), P(xii, ri, a), ...E, hint);
  }
}

// ---------- stone wheels ----------
const RW = 0.075, NW = 18;
function wheel(part, s, broken) {
  const xa = s * 0.161, xb = s * 0.185; // motor side, outer side
  let out = []; // outline as [radius, angle], going round
  let arc;
  if (!broken) {
    for (let k = 0; k < NW; k++) out.push([RW, k * 20 + 10]);
    arc = NW;
  } else {
    for (let a = 110; a <= 350; a += 20) out.push([RW, a]);
    arc = out.length - 1;
    // the break: from the rim at -10 degrees back to the rim at 110
    out.push([0.055, 0], [0.045, 24], [0.028, 42], [0.040, 72], [0.036, 90], [0.058, 101]);
  }
  const pt = (x, [r, a]) => P(x, r, a);
  const contour = out.map(([r, a]) => new THREE.Vector2(r * Math.cos(a * D2R), r * Math.sin(a * D2R)));
  const faces = THREE.ShapeUtils.triangulateShape(contour, []);
  const faceUV = (i, dir) => uv("wheel", 0.5 + (dir > 0 ? -1 : 1) * contour[i].x / (2 * RW), 0.5 - contour[i].y / (2 * RW));
  for (const f of faces) for (const [x, dir] of [[xb, s], [xa, -s]])
    part.tri(pt(x, out[f[0]]), pt(x, out[f[1]]), pt(x, out[f[2]]), faceUV(f[0], dir), faceUV(f[1], dir), faceUV(f[2], dir), V(dir, 0, 0));
  const n = out.length;
  for (let i = 0; i < n; i++) {
    const p = out[i], q = out[(i + 1) % n];
    const onRim = i < arc;
    const c0 = contour[i], c1 = contour[(i + 1) % n];
    // outline is counter-clockwise: outward in the (z, y) plane
    const hint = V(0, -(c1.x - c0.x), c1.y - c0.y);
    const r = onRim ? "stone" : "brk";
    const u0 = onRim ? i / NW : (i - arc) / (n - arc), u1 = onRim ? (i + 1) / NW : (i + 1 - arc) / (n - arc);
    part.quad(pt(xa, p), pt(xb, p), pt(xb, q), pt(xa, q),
      uv(r, u0, s > 0 ? 0 : 1), uv(r, u0, s > 0 ? 1 : 0), uv(r, u1, s > 0 ? 1 : 0), uv(r, u1, s > 0 ? 0 : 1), hint);
  }
}
// ---------- tool rests ----------
function toolRest(part, s) {
  box(part, V(s * 0.173, 0.1305, 0.104), 0.025, 0.0035, 0.025, "rest");
  // bent strap from the foot of the guard up to the plate (side view outline)
  const out = [[0.044, 0.081], [0.092, 0.099], [0.092, 0.127], [0.107, 0.127], [0.107, 0.089], [0.046, 0.066]];
  const xa = s * 0.166, xb = s * 0.180;
  const c = out.map(([z, y]) => new THREE.Vector2(z, y));
  const au = (z, y) => uv("arm", Math.min(1, Math.max(0, (z - 0.044) / 0.064)), (0.127 - y) / 0.062);
  for (const f of THREE.ShapeUtils.triangulateShape(c, [])) for (const [x, d] of [[xa, -s], [xb, s]])
    part.tri(...f.map((i) => V(x, out[i][1], out[i][0])), ...f.map((i) => au(out[i][0], out[i][1])), V(d, 0, 0));
  for (const [i, j, nz, ny] of [[0, 1, -0.35, 1], [1, 2, -1, 0], [3, 4, 1, 0], [4, 5, 0.3, -1], [5, 0, -1, -0.15]]) {
    const p = out[i], q = out[j];
    part.quad(V(xa, p[1], p[0]), V(xb, p[1], p[0]), V(xb, q[1], q[0]), V(xa, q[1], q[0]),
      uv("arm", 0.05, 0.1), uv("arm", 0.3, 0.1), uv("arm", 0.3, 0.9), uv("arm", 0.05, 0.9), V(0, ny, nz));
  }
}

// ---------- eye shields ----------
const LO = V(0, 0.2165, 0.102), HI = V(0, 0.2475, 0.064);
function shield(frame, glass, x) {
  const up = HI.clone().sub(LO);
  const h = up.length() / 2; up.normalize();
  const right = V(1, 0, 0), nor = right.clone().cross(up).normalize();
  const c = LO.clone().add(HI).multiplyScalar(0.5).setX(x);
  const at = (i, j, k) => c.clone().addScaledVector(right, i).addScaledVector(up, j).addScaledVector(nor, k);
  const ring = (w, hh, k) => [at(-w, -hh, k), at(w, -hh, k), at(w, hh, k), at(-w, hh, k)];
  const W = 0.032, Wi = 0.026, Hi = h - 0.006, t = 0.0028;
  const dirs = [up.clone().negate(), right, up, right.clone().negate()];
  for (const k of [t, -t]) {
    const o = ring(W, h, k), i = ring(Wi, Hi, k), n = nor.clone().multiplyScalar(Math.sign(k));
    for (let e = 0; e < 4; e++) {
      const f = (e + 1) % 4;
      frame.quad(o[e], o[f], i[f], i[e], uv("frame", 0, 0), uv("frame", 1, 0), uv("frame", 0.95, 1), uv("frame", 0.05, 1), n);
    }
  }
  const a = ring(W, h, t), b = ring(W, h, -t);
  for (let e = 0; e < 4; e++) {
    const f = (e + 1) % 4;
    frame.quad(a[e], a[f], b[f], b[e], uv("frame", 0, 0), uv("frame", 1, 0), uv("frame", 1, 0.5), uv("frame", 0, 0.5), dirs[e]);
  }
  const g = ring(Wi, Hi, 0);
  glass.quad(...g, uv("glass", 0, 1), uv("glass", 1, 1), uv("glass", 1, 0), uv("glass", 0, 0), nor);
}
function shieldArm(part, s, bent) {
  const x = s * 0.173;
  // boss on the guard
  box(part, V(x, AY + 0.0855, 0.020), 0.009, 0.0045, 0.010, "paint", ["-y"]);
  const pts = [V(x, AY + 0.086, 0.020), V(x, 0.2555, 0.031)];
  if (!bent) pts.push(V(x, 0.2495, 0.064));
  else pts.push(V(x, 0.2545, 0.056), V(s * 0.158, 0.236, 0.082));
  rod(part, pts, 0.0048, 3, "rod", bent);
  if (bent) { // the top bar of the lost frame stays on the arm
    const ax = V(0.86, -0.42 * s, 0.28 * s).normalize();
    const ay = V(0, 0.77, -0.64); ay.addScaledVector(ax, -ay.dot(ax)).normalize();
    box(part, V(s * 0.158, 0.2355, 0.0825), 0.019, 0.0038, 0.0032, "frame", [], ax, ay, ax.clone().cross(ay));
  }
}

// ---------- switch on the foot ----------
function switchParts(part) {
  const a = V(0, 0.036, FZ + 0.073), b = V(0, 0.112, FZ + 0.048);
  const up = b.clone().sub(a).normalize(), right = V(1, 0, 0), nor = right.clone().cross(up).normalize();
  const c = a.clone().lerp(b, 0.38);
  box(part, c.clone().addScaledVector(nor, 0.003), 0.021, 0.018, 0.005, "bezel", ["-z"], right, up, nor);
  // rocker, pressed in at the bottom (off)
  const tilt = up.clone().addScaledVector(nor, 0.22).normalize();
  const tn = right.clone().cross(tilt).normalize();
  box(part, c.clone().addScaledVector(nor, 0.0095), 0.010, 0.0125, 0.0042, "rocker", ["-z"], right, tilt, tn);
}

// ---------- paint ----------
function makeTexture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 1024;
  const g = cv.getContext("2d");
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const hash = (i, j) => { const h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return h - Math.floor(h); };
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
  };
  const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 11, y * 2.3 + 5) * 0.3 + noise(x * 5.1 + 3, y * 5.1 + 17) * 0.15;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

  // fill a region (plus a margin) with a grained, softly uneven tone;
  // layer(s, t, x, y) may return [colour, alpha]
  function fill(name, base, { grain = 0.035, soft = 0.07, layer } = {}) {
    const [x0, y0, w, h] = AT[name];
    const X = Math.max(0, x0 - 4), Y = Math.max(0, y0 - 4);
    const W = Math.min(1024, x0 + w + 4) - X, H = Math.min(1024, y0 + h + 4) - Y;
    const img = g.createImageData(W, H), d = img.data, bc = hex(base);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = X + i, y = Y + j;
      let c = bc;
      if (layer) {
        const l = layer(clamp((x - x0) / w), clamp((y - y0) / h), x, y);
        if (l && l[1] > 0) c = c.map((v, k) => v + (l[0][k] - v) * l[1]);
      }
      const m = 1 + (fbm(x / 55, y / 55) - 0.5) * 2 * soft + (noise(x / 1.6, y / 1.6) - 0.5) * 2 * grain + (rnd() - 0.5) * grain;
      const o = (j * W + i) * 4;
      d[o] = c[0] * m; d[o + 1] = c[1] * m; d[o + 2] = c[2] * m; d[o + 3] = 255;
    }
    g.putImageData(img, X, Y);
  }

  const PAINT = "#5c5d58";
  const rustA = hex("#43301f"), rustB = hex("#503a2b");
  const rustCol = (x, y) => {
    const k = smooth(0.35, 0.65, fbm(x / 17, y / 17));
    const pit = noise(x / 2.2, y / 2.2) > 0.72 ? 0.86 : 1;
    return rustA.map((v, i) => (v + (rustB[i] - v) * k) * pit);
  };

  g.fillStyle = PAINT;
  g.fillRect(0, 0, 1024, 1024); // no black to bleed in between regions
  fill("barrel", PAINT);
  fill("paint", PAINT);
  fill("side", PAINT);
  fill("rim", PAINT);
  fill("edge", "#575751", { layer: (s, t, x, y) => [hex("#68655f"), smooth(0.45, 0.75, fbm(x / 22, y / 9)) * 0.8] });

  // foot: paint, rust rising from the floor in one ragged band
  fill("foot", PAINT, {
    layer: (s, t, x, y) => {
      const hgt = (1 - t) * 0.112;
      const front = Math.abs(s - 0.5);
      const top = 0.014 + 0.040 * smooth(0.3, 0.75, fbm(x / 75, 3.3)) + 0.012 * smooth(0.2, 0.4, front);
      const rag = (fbm(x / 13, y / 13) - 0.5) * 0.024 + (noise(x / 4, y / 4) - 0.5) * 0.006;
      let a = smooth(-0.006, 0.009, top + rag - hgt) * (0.80 + 0.2 * fbm(x / 30, y / 30));
      // faint film creeping on above the band
      a = Math.max(a, smooth(0.045, 0.0, hgt - top) * 0.34 * smooth(0.3, 0.8, fbm(x / 26, y / 20)));
      return [rustCol(x, y), a];
    },
  });

  // rests: bare steel, brown film creeping in from the edges; the middle worn
  const restLayer = (s, t, x, y) => {
    const e = Math.min(s, 1 - s, t, 1 - t);
    const a = smooth(-0.1, 0.16, 0.20 + (fbm(x / 20, y / 20) - 0.5) * 0.55 - e);
    return [rustCol(x, y), Math.max(a * 0.9, 0.22 * fbm(x / 30, y / 30))];
  };
  fill("rest", "#59564f", { layer: restLayer });
  fill("arm", "#4f4c47", {
    layer: (s, t, x, y) => [rustCol(x, y), 0.3 + 0.6 * smooth(0.3, 0.7, fbm(x / 34, y / 26) + (t - 0.5) * 0.4)],
  });

  fill("rod", "#4a4843", { layer: (s, t, x, y) => [hex("#625f59"), smooth(0.45, 0.8, fbm(x / 20, y / 14))] });
  fill("frame", "#4e4f4a");
  fill("glass", "#a9ada2", { soft: 0.1, layer: (s, t) => [hex("#8a857a"), smooth(0.55, 1.0, t) * 0.7] });
  fill("bezel", "#33322f");
  fill("rocker", "#6d372f");

  // inside the guards: dark grit, thicker low down
  fill("inner", "#44423d", {
    grain: 0.09, soft: 0.1,
    layer: (s, t, x, y) => [hex("#2c2823"), clamp(0.25 + smooth(0.35, 0.85, t) * 0.6 + (fbm(x / 24, y / 24) - 0.5) * 0.9)],
  });

  // stone
  fill("stone", "#575149", {
    grain: 0.13, soft: 0.05,
    layer: (s, t, x, y) => [hex("#45403a"), smooth(0.34, 0.12, Math.abs(t - 0.5 + (fbm(x / 40, 2) - 0.5) * 0.2)) * 0.6],
  });
  fill("brk", "#5b554c", { grain: 0.17, soft: 0.14 });
  fill("wheel", "#575149", { grain: 0.12, soft: 0.06 });

  const [wx, wy, ww] = AT.wheel, cx = wx + ww / 2, cy = wy + ww / 2, k = ww / 0.15;
  const disc = (r, c) => { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r * k, 0, Math.PI * 2); g.fill(); };
  const ringLine = (r, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(cx, cy, r * k, 0, Math.PI * 2); g.stroke(); };
  ringLine(0.0655, 3, "rgba(40,35,30,0.20)");
  disc(0.046, "#7a735f");                       // paper blotter
  for (let i = 0; i < 700; i++) {
    const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 0.045 * k;
    g.fillStyle = rnd() < 0.5 ? "rgba(70,55,40,0.12)" : "rgba(190,182,160,0.12)";
    g.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2, 2);
  }
  ringLine(0.046, 2, "rgba(45,38,30,0.35)");
  g.fillStyle = "#34302a";
  g.textAlign = "center"; g.textBaseline = "middle";
  const text = (str, x, y, px, weight = "bold") => { g.font = `${weight} ${px}px Arial, sans-serif`; g.fillText(str, x, y); };
  text("150 × 24", cx, cy - 0.033 * k, 17);
  text("A 60 · M", cx, cy - 0.024 * k, 11);
  text("MAX 3600", cx, cy + 0.027 * k, 14);
  text("/min", cx, cy + 0.036 * k, 11);
  disc(0.022, "#5b5851");                        // flange
  ringLine(0.022, 2.5, "rgba(25,22,20,0.55)");
  ringLine(0.019, 1.5, "rgba(170,165,150,0.35)");

  // soft engraved line and screw, painted with a light and a dark edge
  const groove = (x0, y0, x1, y1) => {
    g.lineWidth = 2.2;
    g.strokeStyle = "rgba(28,28,26,0.55)"; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = "rgba(190,190,180,0.28)"; g.beginPath(); g.moveTo(x0 + 2, y0 + 1.5); g.lineTo(x1 + 2, y1 + 1.5); g.stroke();
  };
  const screw = (x, y, r, a) => {
    g.fillStyle = "rgba(30,28,25,0.55)"; g.beginPath(); g.arc(x + 1, y + 1.5, r + 1.5, 0, 6.29); g.fill();
    g.fillStyle = "#77756e"; g.beginPath(); g.arc(x, y, r, 0, 6.29); g.fill();
    g.strokeStyle = "#35332f"; g.lineWidth = r * 0.36;
    g.beginPath(); g.moveTo(x - Math.cos(a) * r * 0.8, y - Math.sin(a) * r * 0.8); g.lineTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); g.stroke();
  };

  // clamp bolt on each rest strap
  {
    const [x0, y0, w, h] = AT.arm;
    screw(x0 + ((0.0995 - 0.044) / 0.064) * w, y0 + ((0.127 - 0.097) / 0.062) * h, 14, 0.6);
  }
  // guard cover: a raised centre boss, parting line and three screws
  {
    const [x0, y0, w] = AT.side, s = w / 0.172, ox = x0 + w / 2, oy = y0 + w / 2;
    // the cover is read from both ends, so it is kept even left to right
    const arc = (r, c, lw, dx = 0, dy = 0) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.arc(ox + dx, oy + dy, r * s, 0, 6.29); g.stroke(); };
    arc(0.074, "rgba(30,30,28,0.45)", 3);
    arc(0.074, "rgba(195,195,185,0.25)", 2.5, 1.5, 2.5);
    arc(0.031, "rgba(30,30,28,0.40)", 3, 1, 1.5);
    arc(0.031, "rgba(195,195,185,0.28)", 2.5, -1, -1.5);
    for (const [a, rot] of [[90, 0.4], [215, 1.3], [325, 2.4]])
      screw(ox + Math.cos(a * D2R) * 0.060 * s, oy - Math.sin(a * D2R) * 0.060 * s, 8, rot);
  }
  // guard band: the joint between casting and cover
  {
    const [x0, y0, w, h] = AT.rim;
    groove(x0 + w * 0.26, y0 - 3, x0 + w * 0.26, y0 + h + 3);
    groove(x0 + w * 0.74, y0 - 3, x0 + w * 0.74, y0 + h + 3);
  }

  // barrel: end-bell joints, bolts and a rating plate
  {
    const [x0, y0, w, h] = AT.barrel;
    const X = (x) => x0 + ((x + 0.161) / 0.322) * w, Y = (a) => y0 + ((180 - a) / 360) * h;
    for (const x of [-0.078, 0.078]) groove(X(x), y0 - 3, X(x), y0 + h + 3);
    for (const x of [-0.086, 0.086]) for (const a of [48, -40, 140, -140]) screw(X(x), Y(a), 5.5, a * 0.05);
    const px = X(-0.043), py = Y(40), pw = X(0.043) - px, ph = Y(2) - py;
    g.fillStyle = "rgba(25,25,22,0.45)"; g.fillRect(px - 1, py, pw + 4, ph + 4);
    g.fillStyle = "#77746a"; g.fillRect(px, py, pw, ph);
    for (let i = 0; i < 500; i++) {
      g.fillStyle = rnd() < 0.55 ? "rgba(75,62,48,0.14)" : "rgba(175,172,160,0.12)";
      g.fillRect(px + rnd() * (pw - 2), py + rnd() * (ph - 2), 2, 2);
    }
    g.fillStyle = "#282724";
    text("BENCH GRINDER", px + pw / 2, py + ph * 0.17, 13);
    g.fillRect(px + 8, py + ph * 0.30, pw - 16, 1.5);
    text("250 W   230 V ~", px + pw / 2, py + ph * 0.45, 11);
    text("50 Hz  2950 /min", px + pw / 2, py + ph * 0.64, 11);
    text("WEAR EYE GUARDS", px + pw / 2, py + ph * 0.84, 10);
    for (const [ix, iy] of [[5, 5], [pw - 5, 5], [5, ph - 5], [pw - 5, ph - 5]]) screw(px + ix, py + iy, 2.5, 0.7);
  }
  // foot: parting line along the base plate, and the switch's marks
  {
    const [x0, y0, w, h] = AT.foot;
    const Y = (y) => y0 + (1 - y / 0.112) * h;
    g.strokeStyle = "rgba(35,25,18,0.45)"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x0, Y(0.015)); g.lineTo(x0 + w, Y(0.015)); g.stroke();
    g.fillStyle = "rgba(30,29,26,0.85)";
    const sx = x0 + w * 0.5 + 42;
    text("I", sx, Y(0.072), 15);
    text("O", sx, Y(0.052), 15);
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const map = makeTexture();
  const metal = new THREE.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0.2 });
  const stone = new THREE.MeshStandardMaterial({ map, roughness: 0.96, metalness: 0 });
  const clear = new THREE.MeshStandardMaterial({ map, roughness: 0.35, metalness: 0, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });

  const root = new THREE.Group();
  root.name = "bench_grinder";
  const g = new THREE.Group();
  root.add(g);
  const add = (name, geos, mat) => {
    const geo = geos.length === 1 ? geos[0] : mergeGeometries(geos);
    geo.translate(0, 0, -ZC);
    const m = new THREE.Mesh(geo, mat);
    m.name = name;
    g.add(m);
    return m;
  };
  const build = (crease, fn) => { const p = new Part(); fn(p); return p.geo(crease); };

  add("body", [
    build(40, barrel),
    build(50, foot),
    build(50, (p) => guard(p, -1)),
    build(50, (p) => guard(p, 1)),
  ], metal);
  add("wheel_left", [build(40, (p) => wheel(p, -1, false))], stone);
  add("wheel_right_broken", [build(35, (p) => wheel(p, 1, true))], stone);
  add("tool_rest_left", [build(35, (p) => toolRest(p, -1))], metal);
  add("tool_rest_right", [build(35, (p) => toolRest(p, 1))], metal);
  const glass = new Part();
  add("eye_shield_frame", [build(30, (p) => shield(p, glass, 0.170))], metal);
  add("eye_shield", [glass.geo(30)], clear);
  add("shield_arm_right", [build(40, (p) => shieldArm(p, 1, false))], metal);
  add("shield_arm_left_bent", [build(40, (p) => shieldArm(p, -1, true))], metal);
  add("switch", [build(35, switchParts)], metal);

  g.rotation.y = -15 * D2R;
  return root;
}
