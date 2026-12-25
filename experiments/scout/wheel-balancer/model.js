import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";

// Junk wheel balancer. Metres, Y up, front +Z, shaft out of the right side (+X).

const TEX = 1024;
// cabinet plan
const X0 = -0.475, X1 = 0.13, ZF = 0.29, ZK = -0.3, ZB = -0.13, RC = 0.045;
const CAB_H = 0.84;
// shaft and guard
const SY = 0.77, SZ = 0.04;
const GY = 0.86, GR = 0.38;
// door opening
const DX0 = -0.4, DX1 = 0.055, DY0 = 0.1, DY1 = 0.72;
// display face
const FACE_Y0 = 0.958, FACE_Y1 = 1.185, FACE_Z1 = -0.16;
const FACE_LEN = Math.hypot(FACE_Y1 - FACE_Y0, FACE_Z1 - ZB);
// display windows: metres from the face's left edge and from its top
const DISP = [
  { a: 0.03, b: 0.21, t: 0.028, u: 0.108 },
  { a: 0.242, b: 0.422, t: 0.028, u: 0.108 },
];
const POCKETS = [
  [-0.415, -0.305, -0.092, 0.018],
  [-0.275, -0.165, -0.092, 0.018],
  [-0.135, 0.068, -0.092, 0.018],
  [-0.415, -0.165, 0.062, 0.205],
  [-0.125, 0.068, 0.062, 0.205],
];

// atlas areas [x, y, w, h]
const A = {
  wrap: [0, 0, 1024, 372],
  door: [0, 384, 292, 388],
  face: [304, 384, 500, 190],
  plain: [816, 384, 208, 200],
  tray: [304, 592, 348, 264],
  thread: [668, 592, 128, 256],
  steel: [812, 600, 208, 200],
  dark: [812, 816, 208, 56],
  guard: [0, 872, 600, 150],
  cavity: [616, 872, 180, 120],
  glass: [812, 884, 120, 80],
};

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const uvPx = (px, py) => [px / TEX, 1 - py / TEX];
const inArea = (k, s, t) => {
  const [x, y, w, h] = A[k];
  return uvPx(x + 3 + s * (w - 6), y + 3 + t * (h - 6));
};

// ---------- mesh building ----------
class Part {
  constructor(crease = 38) { this.p = []; this.u = []; this.crease = crease; }
  tri(a, b, c, ua, ub, uc, out) {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (n.length() < 1e-8) return;
    if (out && n.dot(out) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }
    for (const v of [a, b, c]) this.p.push(v.x, v.y, v.z);
    this.u.push(...ua, ...ub, ...uc);
  }
  quad(a, b, c, d, ua, ub, uc, ud, out) {
    this.tri(a, b, c, ua, ub, uc, out);
    this.tri(a, c, d, ua, uc, ud, out);
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.computeVertexNormals();
    return toCreasedNormals(g, (this.crease * Math.PI) / 180);
  }
}

// ---------- outlines ----------
const C45 = Math.SQRT1_2;
function frontLine(d) {
  const x0 = X0 - d, x1 = X1 + d, zf = ZF + d, r = Math.max(0.012, RC + d);
  return [
    [x1, ZB], [x1, zf - r], [x1 - r + r * C45, zf - r + r * C45], [x1 - r, zf],
    [x0 + r, zf], [x0 + r - r * C45, zf - r + r * C45], [x0, zf - r], [x0, ZB],
  ];
}
function rearLine(d, zk = ZK, zfront = ZB, chamfer = 0) {
  const x0 = X0 - d, x1 = X1 + d, r = RC, c = chamfer;
  return [
    [x0 + c, zfront], [x0, zfront - c], [x0, zk + r], [x0 + r - r * C45, zk + r - r * C45], [x0 + r, zk],
    [x1 - r, zk], [x1 - r + r * C45, zk + r - r * C45], [x1, zk + r], [x1, zfront - c], [x1 - c, zfront],
  ];
}
const WRAP = [...frontLine(0), ...rearLine(0).slice(2, 8)];
const WRAP_S = [0];
for (let i = 1; i <= WRAP.length; i++) {
  const a = WRAP[i - 1], b = WRAP[i % WRAP.length];
  WRAP_S.push(WRAP_S[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
}
const PERIM = WRAP_S[WRAP.length];
const WSC = 1018 / PERIM;                         // px per metre round the cabinet
const WVS = 366 / CAB_H;
const wrapPx = (s, y) => [3 + (PERIM - s) * WSC, 3 + (CAB_H - y) * WVS];
const wrapUV = (s, y) => uvPx(...wrapPx(s, y));
const frontS = (x) => WRAP_S[3] + (X1 - RC - x);  // distance round to a point on the front face

const trayH = (z) => lerp(0.958, 0.89, THREE.MathUtils.clamp((z - ZB) / (ZF + 0.014 - ZB), 0, 1));
const trayUV = (x, z) => inArea("tray", (x - (X0 - 0.02)) / (X1 - X0 + 0.04), (z - ZB) / (ZF + 0.02 - ZB));
const plainUV = (s, t) => inArea("plain", THREE.MathUtils.clamp(s, 0, 1), THREE.MathUtils.clamp(t, 0, 1));
const faceUV = (ax, down) => inArea("face", ax / (X1 - X0), down / FACE_LEN);
const facePt = (ax, down, inset = 0) => {
  const k = 1 - down / FACE_LEN;
  const slope = Math.atan2(ZB - FACE_Z1, FACE_Y1 - FACE_Y0);
  return V(X0 + ax, lerp(FACE_Y0, FACE_Y1, k) - Math.sin(slope) * inset,
    lerp(ZB, FACE_Z1, k) - Math.cos(slope) * inset);
};

function triangulate(outer, holes) {
  const o = outer.map((p) => new THREE.Vector2(p[0], p[1]));
  const h = holes.map((hh) => hh.map((p) => new THREE.Vector2(p[0], p[1])));
  const tris = THREE.ShapeUtils.triangulateShape(o, h);
  const all = o.concat(...h);
  return tris.map((t) => t.map((i) => [all[i].x, all[i].y]));
}

// ---------- cabinet ----------
function cabinet() {
  const P = new Part(50);
  const n = WRAP.length;
  const cx = (X0 + X1) / 2, cz = (ZF + ZK) / 2;
  const inset = (p) => [p[0] - Math.sign(p[0] - cx) * 0.012, p[1] - Math.sign(p[1] - cz) * 0.012];
  const levels = [[0, true], [0.02, false], [CAB_H, false]];
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < n; i++) {
      if (k === 1 && i === 3) continue;            // front face, done with the door opening
      const a = WRAP[i], b = WRAP[(i + 1) % n];
      const at = (p, l) => { const q = l[1] ? inset(p) : p; return V(q[0], l[0], q[1]); };
      const out = V((a[0] + b[0]) / 2 - cx, 0, (a[1] + b[1]) / 2 - cz);
      const y0 = levels[k][0], y1 = levels[k + 1][0];
      P.quad(at(a, levels[k]), at(b, levels[k]), at(b, levels[k + 1]), at(a, levels[k + 1]),
        wrapUV(WRAP_S[i], y0), wrapUV(WRAP_S[i + 1], y0), wrapUV(WRAP_S[i + 1], y1), wrapUV(WRAP_S[i], y1), out);
    }
  }
  // front face round the door
  const fx0 = X0 + RC, fx1 = X1 - RC;
  for (const t of triangulate([[fx0, 0.02], [fx1, 0.02], [fx1, CAB_H], [fx0, CAB_H]],
    [[[DX0, DY0], [DX0, DY1], [DX1, DY1], [DX1, DY0]]])) {
    const v = t.map((p) => V(p[0], p[1], ZF)), u = t.map((p) => wrapUV(frontS(p[0]), p[1]));
    P.tri(...v, ...u, V(0, 0, 1));
  }
  // door reveal
  const d = 0.014;
  const ring = [[DX0, DY0], [DX1, DY0], [DX1, DY1], [DX0, DY1]];
  const mid = V((DX0 + DX1) / 2, (DY0 + DY1) / 2, ZF - d / 2);
  for (let i = 0; i < 4; i++) {
    const a = ring[i], b = ring[(i + 1) % 4];
    const c = V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ZF - d / 2);
    P.quad(V(a[0], a[1], ZF), V(b[0], b[1], ZF), V(b[0], b[1], ZF - d), V(a[0], a[1], ZF - d),
      inArea("dark", 0, 0), inArea("dark", 1, 0), inArea("dark", 1, 1), inArea("dark", 0, 1), mid.clone().sub(c));
  }
  // underside
  for (const t of triangulate(WRAP.map(inset), [])) {
    P.tri(...t.map((p) => V(p[0], 0, p[1])), ...t.map((p) => plainUV((p[0] - X0) / 0.61, (p[1] - ZK) / 0.6)), V(0, -1, 0));
  }
  return P;
}

function door() {
  const P = new Part(32);
  const z = ZF - 0.014;
  const gx = [0, 0.27, 0.64, 1], gy = [0, 0.2, 0.45, 0.68, 1];
  const dent = { "2,2": 0.046, "1,2": 0.022, "2,1": 0.02, "1,1": 0.006, "2,3": 0.008 };
  const pt = (i, j) => V(lerp(DX0, DX1, gx[i]), lerp(DY0, DY1, gy[j]), z - (dent[i + "," + j] || 0));
  const uv = (i, j) => inArea("door", gx[i], 1 - gy[j]);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
    // split so the creases run into the hollow
    const r = (i + j) % 2 ? [q[1], q[2], q[3], q[0]] : q;
    P.quad(...r.map((c) => pt(...c)), ...r.map((c) => uv(...c)), V(0, 0, 1));
  }
  return P;
}

// ---------- tray ----------
function tray() {
  const P = new Part(40);
  const rings = [
    frontLine(0).map((p) => V(p[0], CAB_H, p[1])),
    frontLine(0.016).map((p) => V(p[0], trayH(p[1]) - 0.038, p[1])),
    frontLine(0.016).map((p) => V(p[0], trayH(p[1]) - 0.009, p[1])),
    frontLine(-0.014).map((p) => V(p[0], trayH(p[1]) + 0.002, p[1])),
    frontLine(-0.03).map((p) => V(p[0], trayH(p[1]) - 0.018, p[1])),
  ];
  const run = [0];
  for (let i = 1; i < 8; i++) run.push(run[i - 1] + rings[0][i].distanceTo(rings[0][i - 1]));
  const hint = [V(0, -0.6, 0), V(0, 0, 0), V(0, 1, 0), V(0, 1, 0)];
  for (let k = 0; k < 4; k++) for (let i = 0; i < 7; i++) {
    const v = [rings[k][i], rings[k][i + 1], rings[k + 1][i + 1], rings[k + 1][i]];
    const mx = (v[0].x + v[1].x) / 2 - (X0 + X1) / 2, mz = (v[0].z + v[1].z) / 2 - 0.08;
    const radial = V(mx, 0, mz).normalize();
    const out = k === 3 ? radial.multiplyScalar(-0.5).add(hint[k]) : radial.add(hint[k]);
    const uvs = v.map((q) => {
      if (k >= 2) return trayUV(q.x, q.z);
      // the outer edge takes its own flat strip
      return inArea("plain", run[i + (q === v[1] || q === v[2] ? 1 : 0)] / run[7], 0.55 + (q.y - 0.84) * 1.5);
    });
    P.quad(...v, ...uvs, out);
  }
  // little end pieces where the lip stands proud of the panel
  for (const i of [0, 7]) {
    const [a, b, c] = [rings[0][i], rings[1][i], rings[2][i]];
    const d = V(a.x, trayH(ZB), ZB);
    const u = [plainUV(0, 0), plainUV(0.1, 0), plainUV(0.1, 0.1), plainUV(0, 0.1)];
    P.quad(a, b, c, d, ...u, V(0, 0, -1));
  }
  // floor with pockets
  const fl = frontLine(-0.03);
  const holes = POCKETS.map(([a, b, c, d]) => [[a, c], [b, c], [b, d], [a, d]]);
  const fy = (z) => trayH(z) - 0.018;
  for (const t of triangulate(fl, holes)) {
    P.tri(...t.map((p) => V(p[0], fy(p[1]), p[1])), ...t.map((p) => trayUV(p[0], p[1])), V(0, 1, 0));
  }
  for (const [a, b, c, d] of POCKETS) {
    const top = [[a, c], [b, c], [b, d], [a, d]];
    const e = 0.012;
    const bot = [[a + e, c + e], [b - e, c + e], [b - e, d - e], [a + e, d - e]];
    const T = top.map((p) => V(p[0], fy(p[1]), p[1]));
    const B = bot.map((p) => V(p[0], fy(p[1]) - 0.024, p[1]));
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const out = V((a + b) / 2 - (top[i][0] + top[j][0]) / 2, 0.02, (c + d) / 2 - (top[i][1] + top[j][1]) / 2);
      P.quad(T[i], T[j], B[j], B[i], trayUV(...top[i]), trayUV(...top[j]), trayUV(...bot[j]), trayUV(...bot[i]), out);
    }
    P.quad(...B, ...bot.map((p) => trayUV(...p)), V(0, 1, 0));
  }
  return P;
}

// ---------- upright panel ----------
function panel() {
  const P = new Part(40);
  const lv = [
    { y: CAB_H, d: 0, zk: ZK, zf: ZB, c: 0 },
    { y: FACE_Y0, d: 0, zk: ZK, zf: ZB, c: 0 },
    { y: FACE_Y1, d: 0, zk: -0.282, zf: FACE_Z1, c: 0 },
    { y: 1.202, d: -0.016, zk: -0.266, zf: FACE_Z1 - 0.018, c: 0 },
  ];
  const rings = lv.map((l) => rearLine(l.d, l.zk, l.zf, l.c).map((p) => V(p[0], l.y, p[1])));
  const n = rings[0].length;
  const run = [0];
  for (let i = 1; i < n; i++) run.push(run[i - 1] + rings[0][i].distanceTo(rings[0][i - 1]));
  for (let k = 0; k < 3; k++) for (let i = 0; i < n - 1; i++) {
    const v = [rings[k][i], rings[k][i + 1], rings[k + 1][i + 1], rings[k + 1][i]];
    const out = V((v[0].x + v[1].x) / 2 - (X0 + X1) / 2, k === 2 ? 0.3 : 0, (v[0].z + v[1].z) / 2 + 0.22);
    const s0 = run[i] / run[n - 1], s1 = run[i + 1] / run[n - 1];
    const t = (y) => (1.21 - y) / 0.38;
    P.quad(...v, plainUV(s0, t(v[0].y)), plainUV(s1, t(v[1].y)), plainUV(s1, t(v[2].y)), plainUV(s0, t(v[3].y)), out);
  }
  // top
  const top = rings[3];
  for (const t of triangulate(top.map((v) => [v.x, v.z]), [])) {
    P.tri(...t.map((p) => V(p[0], 1.202, p[1])), ...t.map((p) => plainUV((p[0] - X0) / 0.61, (p[1] + 0.3) / 0.3)), V(0, 1, 0));
  }
  // front: the lower strip, then the display face with one window broken out
  const low = [V(X0, CAB_H, ZB), V(X1, CAB_H, ZB), V(X1, FACE_Y0, ZB), V(X0, FACE_Y0, ZB)];
  P.quad(...low, plainUV(0, 0.95), plainUV(1, 0.95), plainUV(1, 0.7), plainUV(0, 0.7), V(0, 0, 1));
  const W = X1 - X0, D = DISP[1];
  const outer = [[0, 0], [W, 0], [W, FACE_LEN], [0, FACE_LEN]];
  const hole = [[D.a, D.t], [D.a, D.u], [D.b, D.u], [D.b, D.t]];
  for (const t of triangulate(outer, [hole])) {
    P.tri(...t.map((p) => facePt(p[0], p[1])), ...t.map((p) => faceUV(p[0], p[1])), V(0, 0.1, 1));
  }
  // cavity behind the broken window
  const deep = 0.028;
  const F = hole.map((p) => facePt(p[0], p[1]));
  const B = hole.map((p) => facePt(p[0], p[1], deep));
  const cu = [inArea("cavity", 0, 0), inArea("cavity", 0, 1), inArea("cavity", 1, 1), inArea("cavity", 1, 0)];
  P.quad(...B, ...cu, V(0, 0.1, 1));
  const mid = facePt((D.a + D.b) / 2, (D.t + D.u) / 2, deep / 2);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const c = F[i].clone().add(F[j]).add(B[i]).add(B[j]).multiplyScalar(0.25);
    P.quad(F[i], F[j], B[j], B[i], inArea("dark", 0, 0), inArea("dark", 1, 0), inArea("dark", 1, 1), inArea("dark", 0, 1), mid.clone().sub(c));
  }
  // glass still held in the frame
  const shard = (pts) => P.tri(...pts.map((p) => facePt(p[0], p[1], 0.004)),
    ...pts.map((p) => inArea("glass", (p[0] - D.a) / (D.b - D.a), (p[1] - D.t) / (D.u - D.t))), V(0, 0.1, 1));
  const { a, b, t, u } = D;
  shard([[a, t], [a + 0.09, t], [a, t + 0.062]]);
  shard([[a, u], [a, u - 0.022], [a + 0.098, u]]);
  shard([[b, u], [b - 0.06, u], [b, t + 0.012]]);
  shard([[b - 0.075, t], [b - 0.018, t], [b - 0.05, t + 0.03]]);
  return P;
}

// ---------- shaft, cone, wing nut ----------
// profile: [x, r] along the shaft, going outwards
function revolve(P, profile, sides, uvf, y = SY, z = SZ, phase = 0) {
  const at = (x, r, i) => {
    const a = (i / sides) * Math.PI * 2 + phase;
    return V(x, y + Math.sin(a) * r, z + Math.cos(a) * r);
  };
  for (let k = 0; k < profile.length - 1; k++) {
    const [x0, r0] = profile[k], [x1, r1] = profile[k + 1];
    for (let i = 0; i < sides; i++) {
      const a = ((i + 0.5) / sides) * Math.PI * 2 + phase;
      // outward normal of the band in (x, radius)
      const out = V(r0 - r1, Math.sin(a) * (x1 - x0), Math.cos(a) * (x1 - x0));
      P.quad(at(x0, r0, i), at(x0, r0, i + 1), at(x1, r1, i + 1), at(x1, r1, i),
        uvf(k, i / sides, x0, r0, i), uvf(k, (i + 1) / sides, x0, r0, i + 1),
        uvf(k + 1, (i + 1) / sides, x1, r1, i + 1), uvf(k + 1, i / sides, x1, r1, i), out);
    }
  }
}
function cap(P, x, r, sides, dir, uvf, y = SY, z = SZ, phase = 0) {
  const pts = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + phase;
    pts.push(V(x, y + Math.sin(a) * r, z + Math.cos(a) * r));
  }
  for (let i = 1; i < sides - 1; i++) {
    const v = [pts[0], pts[i], pts[i + 1]];
    P.tri(...v, ...v.map((q) => uvf((q.z - z) / r, (q.y - y) / r)), V(dir, 0, 0));
  }
}
const discUV = (cx, cy, rad) => (a, b) => inArea("steel", cx + a * rad, cy - b * rad);
const bandUV = (v0, v1, n) => (k, s) => inArea("steel", s, lerp(v0, v1, k / n));

function hub() {
  const P = new Part(40);
  revolve(P, [[X1, 0.064], [X1 + 0.018, 0.064], [X1 + 0.027, 0.052], [X1 + 0.027, 0.022]], 12,
    (k, s) => inArea("steel", s, [0.98, 0.84, 0.76, 0.58][k]));
  return P;
}
function shaft() {
  const P = new Part(40);
  const x0 = X1 + 0.027;
  revolve(P, [[x0, 0.023], [0.465, 0.023], [0.476, 0.016]], 10,
    (k, s, x) => inArea("thread", s, (x - x0) / (0.476 - x0)));
  cap(P, 0.476, 0.016, 10, 1, discUV(0.75, 0.25, 0.09));
  return P;
}
function cone() {
  const P = new Part(40);
  const x = 0.318;
  revolve(P, [[x, 0.023], [x, 0.068], [x + 0.014, 0.068], [x + 0.08, 0.035]], 12,
    (k, s) => inArea("steel", s, [0.02, 0.18, 0.24, 0.55][k]));
  return P;
}
function wingNut() {
  const P = new Part(40);
  const x = 0.398;
  const hubUV = (k, s) => inArea("steel", s, [0.62, 0.66, 0.9, 0.96][k]);
  revolve(P, [[x, 0.035], [x + 0.03, 0.035], [x + 0.038, 0.027]], 8, hubUV);
  cap(P, x + 0.038, 0.027, 8, 1, discUV(0.3, 0.3, 0.12));
  const outline = [[0.402, 0.03], [0.404, 0.09], [0.418, 0.104], [0.437, 0.094], [0.429, 0.03]];
  const th = 0.0075;
  for (const ang of [0.95, 0.95 + Math.PI]) {
    const rad = V(0, Math.sin(ang), Math.cos(ang)), side = V(0, Math.cos(ang), -Math.sin(ang));
    const pt = (p, s) => V(p[0], SY, SZ).addScaledVector(rad, p[1]).addScaledVector(side, s * th);
    const u = (p) => inArea("steel", 0.1 + (p[0] - 0.4) * 9, 0.55 + p[1] * 2);
    for (const s of [-1, 1]) for (let i = 1; i < 4; i++) {
      const v = [outline[0], outline[i], outline[i + 1]];
      P.tri(...v.map((p) => pt(p, s)), ...v.map(u), side.clone().multiplyScalar(s));
    }
    for (let i = 0; i < 4; i++) {
      const a = outline[i], b = outline[i + 1];
      const out = V(-(b[1] - a[1]), 0, 0).addScaledVector(rad, b[0] - a[0]);
      P.quad(pt(a, -1), pt(b, -1), pt(b, 1), pt(a, 1), u(a), u(b), u([b[0] + 0.004, b[1]]), u([a[0] + 0.004, a[1]]), out);
    }
  }
  return P;
}

// ---------- guard ----------
// cross-section: x and radius, by distance from the open inner edge to the rim
const PROF = [[0.2, GR - 0.01], [0.374, GR], [0.4, GR - 0.024], [0.402, GR - 0.095]];
const PLEN = [0];
for (let i = 1; i < PROF.length; i++) {
  PLEN.push(PLEN[i - 1] + Math.hypot(PROF[i][0] - PROF[i - 1][0], PROF[i][1] - PROF[i - 1][1]));
}
const FULL = PLEN[3];
function profAt(s) {
  let i = 0;
  while (i < 2 && s > PLEN[i + 1]) i++;
  const t = (s - PLEN[i]) / (PLEN[i + 1] - PLEN[i]);
  return [lerp(PROF[i][0], PROF[i + 1][0], t), lerp(PROF[i][1], PROF[i + 1][1], t), i];
}
// [angle from the front, how far the shell still reaches]
const COLS = [
  [20, FULL], [34, FULL], [48, FULL], [53, 0.165], [62, 0.112], [69, 0.15], [79, 0.098], [87, 0.182], [91, FULL],
  [107, FULL], [123, FULL], [139, FULL], [155, FULL], [171, FULL], [187, FULL],
];
const PHI0 = 20, PHI1 = 187;
const guardPx = (deg, s) => {
  const [x, y, w, h] = A.guard;
  return [x + 3 + ((deg - PHI0) / (PHI1 - PHI0)) * (w - 6), y + 3 + (s / FULL) * (h - 6)];
};
const gPt = (deg, s, off = 0) => {
  const [x, r, seg] = profAt(s);
  const a = (deg * Math.PI) / 180;
  const rr = seg < 2 ? r - off : r;
  return V(seg < 2 ? x : x - off, GY + Math.sin(a) * rr, Math.cos(a) * rr);
};
function guard() {
  const P = new Part(42);
  const uv = (d, s) => uvPx(...guardPx(d, s));
  const out = (deg, seg) => {
    const a = (deg * Math.PI) / 180;
    const rad = V(0, Math.sin(a), Math.cos(a));
    return seg === 0 ? rad : seg === 1 ? rad.add(V(1, 0, 0)) : V(1, 0, 0);
  };
  const levels = (end) => [0, Math.min(PLEN[1], end), Math.min(PLEN[2], end), end];
  for (let c = 0; c < COLS.length - 1; c++) {
    const [d0, e0] = COLS[c], [d1, e1] = COLS[c + 1];
    const l0 = levels(e0), l1 = levels(e1);
    for (let k = 0; k < 3; k++) {
      P.quad(gPt(d0, l0[k]), gPt(d1, l1[k]), gPt(d1, l1[k + 1]), gPt(d0, l0[k + 1]),
        uv(d0, l0[k]), uv(d1, l1[k]), uv(d1, l1[k + 1]), uv(d0, l0[k + 1]), out((d0 + d1) / 2, k));
    }
  }
  // the wall's thickness along the rim, the break and both ends
  const t = 0.007;
  const lip = (a, b) => {
    const [d0, s0] = a, [d1, s1] = b;
    const q = [gPt(d0, s0), gPt(d1, s1), gPt(d1, s1, t), gPt(d0, s0, t)];
    const e = uvPx(...guardPx(d0, 0.004)), f = uvPx(...guardPx(d1, 0.004));
    const g = uvPx(...guardPx(d1, 0.012)), h = uvPx(...guardPx(d0, 0.012));
    P.quad(...q, e, f, g, h);
  };
  for (let c = 0; c < COLS.length - 1; c++) {
    lip([COLS[c][0], COLS[c][1]], [COLS[c + 1][0], COLS[c + 1][1]]);
  }
  for (const d of [PHI0, PHI1]) for (let k = 0; k < 3; k++) lip([d, PLEN[k]], [d, PLEN[k + 1]]);
  return P;
}

// ---------- arm ----------
function tube(P, pts, r, sides) {
  const rings = [];
  let n = null;
  for (let i = 0; i < pts.length; i++) {
    const t = pts[Math.min(i + 1, pts.length - 1)].clone().sub(pts[Math.max(i - 1, 0)]).normalize();
    n = n ? n.clone().addScaledVector(t, -n.dot(t)).normalize() : V(0, 1, 0).addScaledVector(t, -t.y).normalize();
    const b = t.clone().cross(n);
    rings.push(Array.from({ length: sides }, (_, k) => {
      const a = (k / sides) * Math.PI * 2;
      return pts[i].clone().addScaledVector(n, Math.cos(a) * r).addScaledVector(b, Math.sin(a) * r);
    }));
  }
  const last = rings[rings.length - 1];
  for (let k = 1; k < sides - 1; k++) {
    const u = inArea("dark", 0.5, 0.5);
    P.tri(last[0], last[k], last[k + 1], u, u, u, pts[pts.length - 1].clone().sub(pts[pts.length - 2]));
  }
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < sides; k++) {
    const j = (k + 1) % sides;
    const v = [rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]];
    const out = v[0].clone().add(v[1]).multiplyScalar(0.5).sub(pts[i]);
    const s0 = k / sides, s1 = (k + 1) / sides, l = i / (pts.length - 1), m = (i + 1) / (pts.length - 1);
    P.quad(...v, inArea("dark", l, s0), inArea("dark", l, s1), inArea("dark", m, s1), inArea("dark", m, s0), out);
  }
}
function arm() {
  const P = new Part(65);
  const gp = (deg, x) => {
    const a = (deg * Math.PI) / 180;
    return V(x, GY + Math.sin(a) * (GR + 0.008), Math.cos(a) * (GR + 0.008));
  };
  tube(P, [
    V(X1 + 0.012, 0.69, -0.215), V(0.17, 0.69, -0.22), V(0.175, 0.72, -0.29), V(0.175, 0.81, -0.352),
    V(0.176, 0.95, -0.372), V(0.192, 1.075, -0.34), gp(134, 0.245), gp(108, 0.29),
  ], 0.018, 6);
  const uvf = () => inArea("dark", 0.5, 0.5);
  revolve(P, [[X1, 0.044], [X1 + 0.024, 0.044]], 8, uvf, 0.69, -0.215);
  cap(P, X1 + 0.024, 0.044, 8, 1, uvf, 0.69, -0.215);
  return P;
}

// ---------- paint ----------
function texture() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d", { willReadFrequently: true });
  let seed = 20261224;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const rr = (a, b) => a + rnd() * (b - a);
  const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  const GREY = [103, 105, 99], BLUE = [70, 81, 93], STEEL = [108, 106, 100];
  const PANEL = [56, 57, 56], TRAY = [88, 90, 86], OXIDE = [58, 57, 55];
  const RUST = [[84, 62, 45], [95, 72, 54], [72, 54, 41], [101, 79, 58]];

  const soft = (x, y, rx, ry, c, a) => {
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, rgba(c, a));
    gr.addColorStop(0.55, rgba(c, a * 0.6));
    gr.addColorStop(1, rgba(c, 0));
    g.fillStyle = gr;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  const clip = (k, f) => {
    g.save();
    g.beginPath();
    g.rect(...A[k]);
    g.clip();
    f(...A[k]);
    g.restore();
  };
  const base = (k, c) => clip(k, (x, y, w, h) => {
    g.fillStyle = rgba(c, 1);
    g.fillRect(x, y, w, h);
    const n = Math.ceil((w * h) / 2600);
    for (let i = 0; i < n; i++) {
      const lt = rnd() < 0.5;
      soft(x + rnd() * w, y + rnd() * h, rr(25, 80), rr(25, 80), lt ? [190, 190, 180] : [35, 34, 30], rr(0.025, 0.055));
    }
  });
  const rustDab = (x, y, r, a) => soft(x, y, r, r, RUST[(rnd() * RUST.length) | 0], a);

  base("wrap", GREY);
  base("door", GREY);
  base("face", PANEL);
  base("plain", GREY);
  base("tray", TRAY);
  base("thread", STEEL);
  base("steel", STEEL);
  base("dark", OXIDE);
  base("guard", BLUE);
  base("cavity", [42, 41, 38]);
  base("glass", [38, 43, 43]);

  // thin moulded step: a dark line with a light one under it
  const groove = (x0, y0, x1, y1, a = 0.45) => {
    g.lineCap = "round";
    const v = Math.abs(x1 - x0) < Math.abs(y1 - y0);
    g.strokeStyle = rgba([30, 30, 27], a);
    g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    g.strokeStyle = rgba([190, 190, 178], a * 0.45);
    g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(x0 + (v ? 2 : 0), y0 + (v ? 0 : 2)); g.lineTo(x1 + (v ? 2 : 0), y1 + (v ? 0 : 2)); g.stroke();
  };
  const text = (s, x, y, px, c, a = 0.85, align = "center", weight = "bold") => {
    g.font = `${weight} ${px}px Arial, Helvetica, sans-serif`;
    g.textAlign = align;
    g.textBaseline = "middle";
    g.fillStyle = rgba(c, a);
    g.fillText(s, x, y);
  };
  const screw = (x, y, r) => {
    soft(x + 1, y + 1, r * 1.9, r * 1.9, [30, 30, 26], 0.45);
    g.fillStyle = rgba([118, 115, 106], 1);
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = rgba([45, 43, 39], 0.8);
    g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(x - r * 0.6, y - r * 0.3); g.lineTo(x + r * 0.6, y + r * 0.3); g.stroke();
  };

  // ---- cabinet: rust film climbing from the bottom edge, all the way round
  clip("wrap", () => {
    const yb = wrapPx(0, 0)[1];
    let h = 30, goal = 30;
    for (let x = 0; x < 1024; x += 3) {
      if (rnd() < 0.09) goal = rnd() < 0.18 ? rr(66, 104) : rr(20, 58);
      h += (goal - h) * 0.14 + rr(-3, 3);
      const hh = Math.max(10, h);
      for (let i = 0; i < 11; i++) {
        const t = Math.pow(rnd(), 1.5);
        rustDab(x + rr(-5, 5), yb - t * hh + rr(-2, 3), rr(3, 9), lerp(0.5, 0.17, t));
      }
      rustDab(x, yb - rr(0, 5), rr(5, 9), 0.6);
      if (rnd() < 0.07) {              // short soft run below a heavier spot
        const top = yb - hh - rr(2, 12);
        for (let k = 0; k < 16; k++) soft(x + rr(-1, 1), top + k * 3, 3.5, 7, RUST[0], 0.09 + k * 0.004);
      }
    }
    for (let i = 0; i < 900; i++) soft(rnd() * 1024, yb - rr(0, 22), 1.2, 1.2, [52, 39, 30], 0.3);
    // plinth step
    groove(0, wrapPx(0, 0.065)[1], 1024, wrapPx(0, 0.065)[1], 0.35);
    // door opening edge
    const [ax, ay] = wrapPx(frontS(DX0), DY1), [bx, by] = wrapPx(frontS(DX1), DY0);
    const lx = Math.min(ax, bx), w = Math.abs(bx - ax);
    g.strokeStyle = rgba([38, 38, 34], 0.55);
    g.lineWidth = 3;
    g.strokeRect(lx - 2, ay - 2, w + 4, by - ay + 4);
    // warning plate and rating above the door
    const [px, py] = wrapPx(frontS((DX0 + DX1) / 2), 0.778);
    g.fillStyle = rgba([156, 147, 122], 0.95);
    g.fillRect(px - 112, py - 25, 224, 48);
    g.strokeStyle = rgba([48, 46, 40], 0.7);
    g.lineWidth = 2;
    g.strokeRect(px - 108, py - 21, 216, 40);
    text("LOWER GUARD BEFORE SPIN", px, py - 9, 14, [42, 40, 35], 0.9);
    text("WHEEL MAX 65 kg  ·  10–24 in", px, py + 9, 13, [42, 40, 35], 0.85);
    for (let i = 0; i < 40; i++) soft(px + rr(-110, 110), py + rr(-24, 24), rr(5, 18), rr(4, 10), [104, 100, 86], 0.16);
    // side panel seams and screws
    for (const s of [WRAP_S[0] + 0.3, WRAP_S[8] + 0.25]) {
      const [sx] = wrapPx(s, 0);
      for (const y of [0.13, 0.62]) screw(sx + 40, wrapPx(s, y)[1], 4.5);
    }
    // vent slots on the back
    const [vx, vy] = wrapPx((WRAP_S[10] + WRAP_S[11]) / 2, 0.4);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = rgba([33, 33, 30], 0.85);
      g.fillRect(vx - 60, vy + i * 13, 120, 4.5);
      g.fillStyle = rgba([170, 170, 160], 0.3);
      g.fillRect(vx - 60, vy + i * 13 + 5, 120, 1.5);
    }
    // thin dust under the tray lip
    for (let x = 0; x < 1024; x += 20) soft(x, 5, 26, 12, [40, 39, 34], 0.22);
  });

  // ---- door
  clip("door", (x, y, w, h) => {
    const sx = w / (DX1 - DX0), sy = h / (DY1 - DY0);
    g.strokeStyle = rgba([35, 35, 31], 0.55);
    g.lineWidth = 4;
    g.strokeRect(x + 3, y + 3, w - 6, h - 6);
    g.strokeStyle = rgba([180, 180, 168], 0.22);
    g.lineWidth = 2;
    g.strokeRect(x + 7, y + 7, w - 14, h - 14);
    // key lock
    const kx = x + w - 30, ky = y + h * 0.2;
    soft(kx + 2, ky + 3, 19, 19, [28, 28, 25], 0.5);
    g.fillStyle = rgba([112, 110, 101], 1);
    g.beginPath(); g.arc(kx, ky, 12, 0, 7); g.fill();
    g.fillStyle = rgba([40, 39, 35], 0.9);
    g.fillRect(kx - 2, ky - 7, 4, 14);
    // hinges on the left
    for (const t of [0.12, 0.82]) {
      g.fillStyle = rgba([66, 66, 62], 0.95);
      g.fillRect(x + 4, y + h * t, 9, 36);
      groove(x + 14, y + h * t, x + 14, y + h * t + 36, 0.4);
    }
    // the dent: hollow shaded, its upper crease rubbed
    const dx = x + 0.64 * (DX1 - DX0) * sx, dy = y + (1 - 0.45) * (DY1 - DY0) * sy;
    soft(dx - 8, dy - 18, 70, 62, [42, 42, 37], 0.3);
    soft(dx + 4, dy + 42, 62, 34, [170, 170, 156], 0.14);
    for (let i = 0; i < 40; i++) {
      const t = i / 39;
      soft(lerp(dx - 52, dx + 34, t) + rr(-2, 2), lerp(dy + 16, dy - 6, t) + rr(-2, 2), rr(3, 6), 2.5, [138, 135, 124], 0.3 * Math.sin(Math.PI * t));
    }
  });

  // ---- display face
  clip("face", (x, y, w, h) => {
    const sx = w / (X1 - X0), sy = h / FACE_LEN;
    const P = (ax, down) => [x + ax * sx, y + down * sy];
    g.strokeStyle = rgba([150, 150, 140], 0.3);
    g.lineWidth = 2;
    g.strokeRect(x + 10, y + 8, w - 20, h - 16);
    const seg = (cx, cy) => {
      const W = 16, H = 17;
      const s = [[0, -H, W, 0], [W / 2, -H / 2, 0, H], [W / 2, H / 2, 0, H], [0, H, W, 0], [-W / 2, H / 2, 0, H], [-W / 2, -H / 2, 0, H], [0, 0, W, 0]];
      s.forEach(([dx, dy, lw, lh]) => {
        g.fillStyle = rgba([122, 118, 104], 0.2);
        g.fillRect(cx + dx - Math.max(lw - 4, 4) / 2, cy + dy - Math.max(lh - 4, 4) / 2, Math.max(lw - 4, 4), Math.max(lh - 4, 4));
      });
    };
    DISP.forEach((d, i) => {
      const [ax, ay] = P(d.a, d.t), [bx, by] = P(d.b, d.u);
      g.fillStyle = rgba([120, 121, 113], 1);
      g.fillRect(ax - 7, ay - 7, bx - ax + 14, by - ay + 14);
      g.fillStyle = rgba([27, 27, 26], 1);
      g.fillRect(ax - 2, ay - 2, bx - ax + 4, by - ay + 4);
      if (i === 0) {
        const cy = (ay + by) / 2;
        for (let k = 0; k < 3; k++) seg(ax + 52 + k * 30, cy);
        soft(ax + 40, ay + 14, 60, 22, [150, 152, 140], 0.08);
      }
      text(i ? "OUTER  g" : "INNER  g", (ax + bx) / 2, by + 18, 14, [170, 168, 152], 0.8);
    });
    const keys = ["a", "b", "d", "FINE", "CAL", "ALU"];
    keys.forEach((k, i) => {
      const [kx, ky] = P(0.028 + i * 0.067, 0.148);
      g.fillStyle = rgba([22, 22, 21], 0.8);
      g.fillRect(kx - 2, ky - 1, 46, 39);
      g.fillStyle = rgba([150, 141, 118], 1);
      g.fillRect(kx, ky, 42, 34);
      g.fillStyle = rgba([205, 198, 176], 0.45);
      g.fillRect(kx + 2, ky + 1, 38, 3);
      text(k, kx + 21, ky + 19, k.length > 1 ? 13 : 18, [40, 38, 33]);
    });
    for (const [ax, c, label] of [[0.485, [70, 76, 66], "START"], [0.552, [82, 60, 54], "STOP"]]) {
      const [kx, ky] = P(ax, 0.168);
      if (label === "START") screw(...P(ax, 0.045), 5);
      soft(kx, ky + 2, 27, 27, [15, 15, 14], 0.7);
      g.fillStyle = rgba(c, 1);
      g.beginPath(); g.arc(kx, ky, 19, 0, 7); g.fill();
      soft(kx - 5, ky - 6, 11, 9, [180, 176, 160], 0.14);
      soft(kx + 3, ky + 5, 17, 13, [44, 42, 35], 0.35);
      text(label, kx, ky - 29, 11, [170, 168, 152], 0.8);
    }
    for (let i = 0; i < 50; i++) soft(x + rnd() * w, y + h - rr(0, 10), rr(8, 22), rr(3, 9), [130, 124, 108], 0.07);
  });

  // ---- tray: pockets get their grime
  clip("tray", (x, y, w, h) => {
    const P = (xx, z) => [x + 3 + ((xx - (X0 - 0.02)) / (X1 - X0 + 0.04)) * (w - 6), y + 3 + ((z - ZB) / (ZF + 0.02 - ZB)) * (h - 6)];
    for (const [a, b, c, d] of POCKETS) {
      const [ax, ay] = P(a, c), [bx, by] = P(b, d);
      const pw = bx - ax, ph = by - ay;
      g.fillStyle = rgba([48, 43, 33], 0.42);
      g.fillRect(ax + 2, ay + 2, pw - 4, ph - 4);
      for (let i = 0; i < 150; i++) {
        const edge = rnd();
        const px = ax + rnd() * pw, py = ay + rnd() * ph;
        const ex = edge < 0.25 ? ax + rr(2, 14) : edge < 0.5 ? bx - rr(2, 14) : px;
        const ey = edge >= 0.5 && edge < 0.75 ? ay + rr(2, 14) : edge >= 0.75 ? by - rr(2, 14) : py;
        soft(ex, ey, rr(4, 11), rr(4, 10), rnd() < 0.6 ? [37, 32, 24] : [70, 55, 39], 0.2);
      }
      g.strokeStyle = rgba([34, 32, 27], 0.55);
      g.lineWidth = 2;
      g.strokeRect(ax, ay, pw, ph);
      g.strokeStyle = rgba([175, 174, 162], 0.3);
      g.strokeRect(ax - 2.5, ay - 2.5, pw + 5, ph + 5);
    }
    // loose balance weights left in two pockets
    for (const [xx, z, n] of [[-0.37, 0.14, 3], [-0.035, -0.035, 2]]) {
      for (let i = 0; i < n; i++) {
        const [px, py] = P(xx + i * 0.042, z + rr(-0.012, 0.012));
        soft(px + 3, py + 4, 11, 17, [20, 18, 14], 0.55);
        g.fillStyle = rgba([88, 86, 79], 0.95);
        g.beginPath(); g.roundRect(px - 6, py - 14, 12, 27, 2); g.fill();
        g.fillStyle = rgba([38, 36, 31], 0.7);
        g.fillRect(px - 6, py - 14, 12, 4);
      }
    }
  });

  // ---- panel back and sides: a label and seams
  clip("plain", (x, y, w, h) => {
    for (let i = 0; i < 30; i++) soft(x + rnd() * w, y + rnd() * 24, rr(12, 30), rr(6, 14), [150, 145, 128], 0.05);
  });

  // ---- thread: fine rings, brown film thick from the hub and fading outwards
  clip("thread", (x, y, w, h) => {
    for (let i = 0; i < h; i += 7) {
      g.fillStyle = rgba([45, 42, 37], 0.5);
      g.fillRect(x, y + i, w, 2.6);
      g.fillStyle = rgba([170, 166, 154], 0.24);
      g.fillRect(x, y + i + 2.6, w, 2);
    }
    for (let i = 0; i < 1300; i++) {
      const t = rnd();
      const amt = 0.3 - 0.12 * t;
      rustDab(x + rnd() * w, y + t * h, rr(4, 12), amt * rr(0.5, 1));
    }
    for (let i = 0; i < 40; i++) soft(x + rnd() * w, y + rr(0, 22), 14, 10, [35, 30, 24], 0.18);
  });

  // ---- turned steel: a little dull dust at the joints
  clip("steel", (x, y, w, h) => {
    for (let i = 0; i < 160; i++) soft(x + rnd() * w, y + rr(0, 0.1) * h, rr(4, 11), rr(4, 11), [50, 46, 39], 0.1);
    for (const t of [0.2, 0.84]) groove(x, y + h * t, x + w, y + h * t, 0.3);
  });

  // ---- guard: moulding line, dust on top, the break and its cracks
  clip("guard", (x, y, w, h) => {
    const rim = guardPx(0, PLEN[1] - 0.022)[1];
    groove(x, rim, x + w, rim, 0.3);
    for (let d = 45; d < 145; d += 4) {
      const [px, py] = guardPx(d, 0.09);
      soft(px, py, 30, 55, [160, 157, 143], 0.05);
    }
    for (let i = 0; i < 520; i++) {
      const d = rr(PHI0, PHI1), t = Math.pow(rnd(), 1.8);
      const [px] = guardPx(d, 0);
      soft(px, y + h - 3 - t * 34, rr(4, 13), rr(3, 9), rnd() < 0.65 ? [40, 39, 34] : [62, 57, 47], lerp(0.2, 0.07, t));
    }
    for (let i = 0; i < 120; i++) {
      const d = rnd() < 0.5 ? PHI0 + rr(0, 14) : PHI1 - rr(0, 14);
      soft(guardPx(d, 0)[0], y + rnd() * h, rr(5, 13), rr(5, 13), [45, 42, 34], 0.11);
    }
    // broken edge: barely paler
    g.lineCap = "round";
    for (let c = 2; c < 8; c++) {   // columns round the missing piece
      g.strokeStyle = rgba([123, 136, 146], 0.55);
      g.lineWidth = 3;
      g.beginPath(); g.moveTo(...guardPx(...COLS[c])); g.lineTo(...guardPx(...COLS[c + 1])); g.stroke();
    }
    const crack = (pts) => {
      const n = pts.length - 1;
      for (let i = 0; i < n; i++) {
        const [ax, ay] = guardPx(...pts[i]), [bx, by] = guardPx(...pts[i + 1]);
        g.strokeStyle = rgba([23, 27, 31], 0.92 - (i / n) * 0.4);
        g.lineWidth = lerp(3.4, 0.7, i / n);
        g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
      }
    };
    crack([[79, 0.098], [84, 0.085], [91, 0.077], [96, 0.06], [104, 0.054], [110, 0.037], [116, 0.032]]);
    crack([[62, 0.112], [59, 0.088], [60, 0.07], [55, 0.05]]);
    text("KEEP CLEAR", ...guardPx(130, 0.152), 24, [170, 168, 152], 0.6);
  });

  // ---- inside the broken display: a board with a few parts
  clip("cavity", (x, y, w, h) => {
    g.fillStyle = rgba([54, 64, 51], 0.9);
    g.fillRect(x + 16, y + 20, w - 36, h - 40);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = rgba(i % 3 ? [34, 33, 31] : [128, 112, 82], 0.95);
      g.fillRect(x + 28 + (i % 5) * 27, y + 34 + Math.floor(i / 5) * 34, i % 3 ? 18 : 10, 15);
    }
    g.strokeStyle = rgba([135, 74, 60], 0.9);
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(x + 40, y + 45); g.bezierCurveTo(x + 70, y + 110, x + 110, y + 70, x + 150, y + 112); g.stroke();
    for (let i = 0; i < 20; i++) soft(x + rnd() * w, y + rr(0.6, 1) * h, rr(10, 25), rr(6, 14), [120, 114, 100], 0.09);
  });

  // ---- glass shards
  clip("glass", (x, y, w, h) => {
    soft(x + 22, y + 14, 50, 26, [150, 160, 155], 0.22);
    for (let i = 0; i < 16; i++) soft(x + rnd() * w, y + rnd() * h, rr(6, 16), rr(5, 12), [120, 116, 100], 0.08);
  });

  // fine grain over everything
  const img = g.getImageData(0, 0, TEX, TEX);
  const d = img.data;
  const half = TEX / 2;
  const noise = new Float32Array(half * half);
  for (let i = 0; i < noise.length; i++) noise[i] = rnd() - 0.5;
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const i = (y * TEX + x) * 4;
    const n = noise[(y >> 1) * half + (x >> 1)] * 9 + (rnd() - 0.5) * 4;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export default function make() {
  const map = texture();
  const paint = new THREE.MeshStandardMaterial({ map, roughness: 0.74, metalness: 0.08 });
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.62, metalness: 0.35 });
  const plastic = new THREE.MeshStandardMaterial({ map, roughness: 0.68, metalness: 0.02, side: THREE.DoubleSide });

  const body = new THREE.Group();
  const add = (name, mat, ...parts) => {
    const geos = parts.map((p) => p.geo());
    const m = new THREE.Mesh(geos.length > 1 ? mergeGeometries(geos) : geos[0], mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    body.add(m);
  };
  add("cabinet", paint, cabinet(), panel());
  add("tray", paint, tray());
  add("door", paint, door());
  add("shaft", steel, hub(), shaft());
  add("cone", steel, cone());
  add("wing_nut", steel, wingNut());
  add("guard", plastic, guard());
  add("guard_arm", steel, arm());

  // turned a little so the shaft end comes toward the viewer, then centred
  body.rotation.y = -THREE.MathUtils.degToRad(14);
  body.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(body, true);
  const c = box.getCenter(new THREE.Vector3());
  body.position.set(-c.x, -box.min.y, -c.z);
  const root = new THREE.Group();
  root.name = "wheel_balancer";
  root.add(body);
  return root;
}
