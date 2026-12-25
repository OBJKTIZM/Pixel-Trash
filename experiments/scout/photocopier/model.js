import * as THREE from "three";

// A floor-standing office photocopier, junked. Metres, Y up, front +Z.
// One canvas atlas: every face is unwrapped into a "chart" that knows where
// each of its texels sits on the machine, so dirt and rust run across faces.

const X0 = -0.21, X1 = 0.32;          // cabinet sides (tray sticks out on the left)
const ZF = 0.22, ZB = -0.325;         // cabinet front and back
const Y_BASE = 0.07, Y_CAB = 0.12, Y_SCAN = 0.80, Y_TOP = 0.915;

const DOOR = { x: X0 + 0.022, y: 0.438, w: 0.375, h: 0.318, t: 0.016, swing: 15, sag: 13.5 };
const BAY = { x0: X0 + 0.028, x1: X0 + 0.400, y0: 0.446, y1: 0.750, d: 0.20 };
const PAPER = { x0: X0 + 0.028, x1: X1 - 0.028, y0: 0.142, y1: 0.272, d: 0.40 };
const DRAW = { x0: X0 + 0.030, x1: X1 - 0.030, y0: 0.290, y1: 0.420, out: 0.011 };

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------------------------------------------------------------- noise */
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const sm = (t) => t * t * (3 - 2 * t);
function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = sm(x - ix), fy = sm(y - iy), fz = sm(z - iz);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(ix, iy, iz), hash(ix + 1, iy, iz), fx), l(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), fx), fy),
    l(l(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), fx), l(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), fx), fy),
    fz);
}
const fbm = (x, y, z) => noise(x, y, z) * 0.57 + noise(x * 2.13 + 7, y * 2.13, z * 2.13) * 0.29 + noise(x * 4.7, y * 4.7 + 3, z * 4.7) * 0.14;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const step = (a, b, v) => sm(clamp((v - a) / (b - a)));
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

/* ---------------------------------------------------------------- charts and parts */
const charts = [];
const parts = new Map();
function part(name) {
  if (!parts.has(name)) parts.set(name, []);
  return parts.get(name);
}
function chart(mat, density = 1, extra = {}) {
  const c = { mat, density, u0: 1e9, v0: 1e9, u1: -1e9, v1: -1e9, pos: null, details: null, ...extra };
  charts.push(c);
  return c;
}
function grow(c, u, v) {
  c.u0 = Math.min(c.u0, u); c.v0 = Math.min(c.v0, v);
  c.u1 = Math.max(c.u1, u); c.v1 = Math.max(c.v1, v);
}
function tri(name, c, verts) {          // verts: [{p, n, u, v}]
  for (const q of verts) grow(c, q.u, q.v);
  part(name).push({ c, verts });
}

// A flat polygon (optionally with holes), wound either way; `out` says which side is outside.
function face(name, pts, out, mat, opts = {}) {
  const n = V(0, 0, 0);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    n.x += (a.y - b.y) * (a.z + b.z);
    n.y += (a.z - b.z) * (a.x + b.x);
    n.z += (a.x - b.x) * (a.y + b.y);
  }
  n.normalize();
  if (n.dot(out) < 0) n.negate();
  const U = opts.u ? opts.u.clone() : (Math.abs(n.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0).cross(n).normalize());
  U.addScaledVector(n, -U.dot(n)).normalize();
  const Vv = n.clone().cross(U).normalize();
  const c = opts.chart || chart(mat, opts.density ?? 1, opts.extra);
  const p0 = pts[0], u00 = p0.dot(U), v00 = p0.dot(Vv);
  const design = opts.design || ((p) => p);
  if (!c.pos) {
    c.U = U; c.V = Vv; c.N = n;
    c.pos = (u, v) => design(p0.clone().addScaledVector(U, u - u00).addScaledVector(Vv, v - v00));
  }
  const holes = opts.holes || [];
  const to2 = (p) => new THREE.Vector2(p.dot(U), p.dot(Vv));
  const all = pts.concat(...holes);
  const idx = THREE.ShapeUtils.triangulateShape(pts.map(to2), holes.map((h) => h.map(to2)));
  for (const t of idx) {
    let [a, b, d] = t.map((i) => all[i]);
    if (b.clone().sub(a).cross(d.clone().sub(a)).dot(n) < 0) [b, d] = [d, b];
    tri(name, c, [a, b, d].map((p) => ({ p, n: opts.normals ? opts.normals(p) : n, u: p.dot(U), v: p.dot(Vv) })));
  }
  return c;
}

// Cylinder / tube along `axis`, with smooth sides and optional end caps.
function cylinder(name, centre, axis, r, len, sides, mat, opts = {}) {
  const A = axis.clone().normalize();
  const S = Math.abs(A.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0).cross(A).normalize();
  const T = A.clone().cross(S).normalize();
  const phase = opts.phase ?? 0;
  const dirAt = (a) => S.clone().multiplyScalar(Math.cos(a)).addScaledVector(T, Math.sin(a));
  const at = (a, h) => centre.clone().addScaledVector(dirAt(a), r).addScaledVector(A, h);
  const design = opts.design || ((p) => p);
  const c = chart(mat, opts.density ?? 1, { r, len, ...(opts.extra || {}) });
  c.pos = (u, v) => design(at(phase + u / r, v));
  for (let i = 0; i < sides; i++) {
    const a0 = phase + (i / sides) * Math.PI * 2, a1 = phase + ((i + 1) / sides) * Math.PI * 2;
    const q = (a, h) => ({ p: at(a, h), n: dirAt(a), u: (a - phase) * r, v: h });
    const k = [q(a0, -len / 2), q(a1, -len / 2), q(a1, len / 2), q(a0, len / 2)];
    tri(name, c, [k[0], k[1], k[2]]);
    tri(name, c, [k[0], k[2], k[3]]);
  }
  for (const [want, sign, m] of [[opts.capA, -1, opts.capMat], [opts.capB, 1, opts.capMat]]) {
    if (!want) continue;
    const pts = [];
    for (let i = 0; i < sides; i++) pts.push(at(phase + (i / sides) * Math.PI * 2, sign * len / 2));
    face(name, pts, A.clone().multiplyScalar(sign), m || mat, { density: opts.capDensity ?? opts.density ?? 1, design, extra: { centre: centre.clone(), r } });
  }
  return c;
}

// Stack of horizontal rings (same point count): walls between them.
function rings(name, list, mat, opts = {}) {
  const n = list[0].length;
  const mid = V(0, 0, 0);
  for (const r of list) for (const p of r) mid.add(p);
  mid.divideScalar(list.length * n);
  for (let k = 0; k < list.length - 1; k++) {
    for (let i = 0; i < n; i++) {
      if (opts.skip && opts.skip(k, i)) continue;
      const a = list[k][i], b = list[k][(i + 1) % n], c = list[k + 1][(i + 1) % n], d = list[k + 1][i];
      const centre = a.clone().add(b).add(c).add(d).multiplyScalar(0.25);
      const out = centre.clone().sub(mid);
      const e = b.clone().sub(a);
      const side = V(e.z, 0, -e.x);                 // horizontal normal of the edge
      if (side.lengthSq() > 1e-10) {
        side.normalize();
        if (side.dot(V(out.x, 0, out.z)) < 0) side.negate();
      }
      const flat = Math.abs(a.y - d.y) < 1e-5;
      const hint = flat ? V(0, 1, 0) : side.clone().add(V(0, 0.01 * Math.sign(out.y), 0));
      const pts = [a, b, c, d].filter((p, j, s) => p.distanceTo(s[(j + 1) % s.length]) > 1e-6);
      face(name, pts, hint, mat, { density: opts.density, design: opts.design });
    }
  }
}
const ring = (y, x0, x1, z0, z1) => [V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0)];
// front vertical corners chamfered by c
const ring6 = (y, x0, x1, z0, z1, c) => [V(x0 + c, y, z1), V(x1 - c, y, z1), V(x1, y, z1 - c), V(x1, y, z0), V(x0, y, z0), V(x0, y, z1 - c)];

/* ---------------------------------------------------------------- the machine */
function buildCabinet() {
  const c = 0.014;
  const lo = ring6(Y_CAB, X0, X1, ZB, ZF, c), hi = ring6(Y_SCAN, X0, X1, ZB, ZF, c);
  const dens = [1, 1, 1.0, 0.8, 1.0, 1];
  for (let i = 1; i < 6; i++) {
    const a = lo[i], b = lo[(i + 1) % 6], cc = hi[(i + 1) % 6], d = hi[i];
    const e = b.clone().sub(a), out = V(-e.z, 0, e.x).normalize();
    const mid = a.clone().add(b).multiplyScalar(0.5);
    if (out.dot(V(mid.x - 0.055, 0, mid.z + 0.05)) < 0) out.negate();
    const ch = face("cabinet", [a, b, cc, d], out, "shell", { density: dens[i] });
    if (i === 2) ch.details = rightDetails;
    if (i === 3) ch.details = backDetails;
    if (i === 4) ch.details = leftDetails;
  }
  const rect = (r, z) => [V(r.x0, r.y0, z), V(r.x1, r.y0, z), V(r.x1, r.y1, z), V(r.x0, r.y1, z)];
  const front = face("cabinet", [V(X0 + c, Y_CAB, ZF), V(X1 - c, Y_CAB, ZF), V(X1 - c, Y_SCAN, ZF), V(X0 + c, Y_SCAN, ZF)],
    V(0, 0, 1), "shell", { holes: [rect(PAPER, ZF), rect(BAY, ZF)], density: 1.25 });
  front.details = frontDetails;
  face("cabinet", lo, V(0, -1, 0), "dark", { density: 0.3 });

  // the two bays: walls face inward
  const bay = (r, floorDensity) => {
    const z = ZF - r.d, o = { density: 0.55, extra: { bay: r } };
    face("cabinet", rect(r, z), V(0, 0, 1), "inside", o);
    face("cabinet", [V(r.x0, r.y0, ZF), V(r.x1, r.y0, ZF), V(r.x1, r.y0, z), V(r.x0, r.y0, z)], V(0, 1, 0), "inside", { ...o, density: floorDensity });
    face("cabinet", [V(r.x0, r.y1, ZF), V(r.x1, r.y1, ZF), V(r.x1, r.y1, z), V(r.x0, r.y1, z)], V(0, -1, 0), "inside", { ...o, density: 0.3 });
    for (const [x, s] of [[r.x0, 1], [r.x1, -1]]) {
      face("cabinet", [V(x, r.y0, ZF), V(x, r.y0, z), V(x, r.y1, z), V(x, r.y1, ZF)], V(s, 0, 0), "inside", o);
    }
  };
  bay(PAPER, 0.6);
  bay(BAY, 0.5);

  // slide rails in the empty drawer bay: top face, inner face, front end
  for (const [x, s] of [[PAPER.x0, 1], [PAPER.x1, -1]]) {
    const xi = x + s * 0.016, y0 = 0.196, y1 = 0.214, z0 = ZF - PAPER.d, z1 = ZF - 0.012;
    face("cabinet", [V(x, y1, z0), V(xi, y1, z0), V(xi, y1, z1), V(x, y1, z1)], V(0, 1, 0), "rail", { density: 0.6 });
    face("cabinet", [V(xi, y0, z0), V(xi, y0, z1), V(xi, y1, z1), V(xi, y1, z0)], V(s, 0, 0), "rail", { density: 0.6 });
    face("cabinet", [V(x, y0, z1), V(xi, y0, z1), V(xi, y1, z1), V(x, y1, z1)], V(0, 0, 1), "rail", { density: 0.6 });
  }

  // grey plinth under the cabinet
  const p = (y) => ring(y, X0 + 0.010, X1 - 0.010, ZB + 0.010, ZF - 0.010);
  rings("cabinet", [p(Y_BASE), p(Y_CAB)], "dark", { density: 0.8 });
  face("cabinet", p(Y_BASE), V(0, -1, 0), "dark", { density: 0.3 });
}

function buildInsides() {
  const xa = BAY.x0, xb = BAY.x1, len = xb - xa, cx = (xa + xb) / 2;
  const roll = (y, z, r, mat) => cylinder("cabinet", V(cx, y, z), V(1, 0, 0), r, len, 10, mat, { density: 0.8, extra: { bay: BAY } });
  roll(0.705, ZF - 0.075, 0.030, "roller");
  roll(0.633, ZF - 0.050, 0.021, "steel");
  roll(0.560, ZF - 0.085, 0.034, "roller");
  // sloped paper guide under the rollers
  face("cabinet", [V(xa, 0.446, ZF - 0.02), V(xb, 0.446, ZF - 0.02), V(xb, 0.535, ZF - 0.155), V(xa, 0.535, ZF - 0.155)],
    V(0, 0.5, 1), "guide", { density: 0.8, extra: { bay: BAY } });
  // jam-clearing knob, faded green
  cylinder("knob", V(xb - 0.050, 0.633, ZF - 0.020), V(0, 0, 1), 0.027, 0.030, 12, "green", { capB: true, density: 1.4 });
}

function buildDrawer() {
  const { x0, x1, y0, y1, out } = DRAW, z = ZF + out;
  const q = (zz, i) => [V(x0 + i, y0 + i, zz), V(x1 - i, y0 + i, zz), V(x1 - i, y1 - i, zz), V(x0 + i, y1 - i, zz)];
  const back = q(ZF - 0.002, 0), fr = q(z, 0.006);
  const f = face("drawer", fr, V(0, 0, 1), "shell", { density: 1.25 });
  f.details = drawerDetails;
  const outs = [V(0, -1, 0.4), V(1, 0, 0.4), V(0, 1, 0.4), V(-1, 0, 0.4)];
  for (let i = 0; i < 4; i++) face("drawer", [back[i], back[(i + 1) % 4], fr[(i + 1) % 4], fr[i]], outs[i], "shell", { density: 0.8 });
}

const doorQ = new THREE.Quaternion()
  .setFromAxisAngle(V(0, 1, 0), -DOOR.swing * Math.PI / 180)
  .multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -DOOR.sag * Math.PI / 180));
const hinge = V(DOOR.x, DOOR.y, ZF + 0.004);

function buildDoor() {
  const { w, h, t } = DOOR;
  const design = (p) => p.clone().add(hinge);      // paint as if the door were shut
  const q = (z, i) => [V(i, i, z), V(w - i, i, z), V(w - i, h - i, z), V(i, h - i, z)];
  const a = q(0, 0), b = q(t - 0.006, 0), c = q(t, 0.007);
  const f = face("door", c, V(0, 0, 1), "shell", { density: 1.25, design, extra: { door: true } });
  f.details = doorFront;
  const back = face("door", a, V(0, 0, -1), "liner", { density: 0.9, design, extra: { door: true, inner: true } });
  back.details = doorBack;
  const outs = [V(0, -1, 0), V(1, 0, 0), V(0, 1, 0), V(-1, 0, 0)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    face("door", [a[i], a[j], b[j], b[i]], outs[i], "shell", { density: 0.7, design, extra: { door: true } });
    face("door", [b[i], b[j], c[j], c[i]], outs[i].clone().add(V(0, 0, 1)), "shell", { density: 0.7, design, extra: { door: true } });
  }
  // lower hinge, still holding; the upper one has snapped off
  cylinder("cabinet", V(DOOR.x - 0.006, DOOR.y + 0.022, ZF + 0.006), V(0, 1, 0), 0.0085, 0.044, 8, "steel", { capB: true, density: 1 });
  cylinder("cabinet", V(DOOR.x - 0.006, DOOR.y + DOOR.h - 0.032, ZF + 0.004), V(0, 1, 0), 0.0075, 0.016, 8, "steel", { capB: true, density: 1 });
}

function buildScanner() {
  const x0 = X0 - 0.004, x1 = X1 + 0.004, z0 = ZB - 0.002, z1 = ZF + 0.004;
  const r0 = ring6(Y_SCAN, x0, x1, z0, z1, 0.016), r1 = ring6(Y_TOP - 0.014, x0, x1, z0, z1, 0.016);
  const r2 = ring6(Y_TOP, x0 + 0.012, x1 - 0.012, z0 + 0.012, z1 - 0.012, 0.009);
  rings("cabinet", [r0, r1, r2], "shell", { density: 0.9 });
  face("cabinet", r2, V(0, 1, 0), "shell", { density: 1 });
  face("cabinet", r0, V(0, -1, 0), "shell", { density: 0.35 });
}

const LID = { x0: X0 + 0.004, x1: X1 - 0.010, z0: ZB + 0.008, z1: 0.092 };
function buildLid() {
  const { x0, x1, z0, z1 } = LID, k = 0.010, c = 0.016;
  const r = (y, i) => ring(y, x0 + i, x1 - i, z0 + i, z1 - i);
  const list = [r(Y_TOP, k), r(Y_TOP + 0.018, k), r(Y_TOP + 0.018, 0), r(1.000 - c, 0), r(1.000, c)];
  rings("lid", list, "shell", { density: 0.85 });
  const top = face("lid", list[4], V(0, 1, 0), "shell", { density: 1.1, extra: { lidTop: true } });
  top.details = lidDetails;
  face("lid", list[0], V(0, -1, 0), "liner", { density: 0.25 });
}

// control panel: a sloped wedge on the front right of the top, overhanging a little
const PANEL = { x0: 0.000, x1: X1 - 0.006, zb: 0.098, zf: 0.250, yb: 0.962, yf: 0.918 };
const panelUp = V(0, PANEL.yb - PANEL.yf, PANEL.zb - PANEL.zf).normalize();
const panelN = V(1, 0, 0).cross(panelUp).normalize();
function buildPanel() {
  const { x0, x1, zb, zf, yb, yf } = PANEL;
  const prof = [[zb, Y_TOP - 0.001], [zb, yb], [zf, yf], [zf, 0.892], [ZF, 0.868]];
  const L = prof.map(([z, y]) => V(x0, y, z)), R = prof.map(([z, y]) => V(x1, y, z));
  face("cabinet", L, V(-1, 0, 0), "panel", { density: 0.9 });
  face("cabinet", R, V(1, 0, 0), "panel", { density: 0.9 });
  const outs = [V(0, 0, -1), panelUp.clone().cross(V(-1, 0, 0)), V(0, 0, 1), V(0, -1, 0.4)];
  outs[1] = panelN;
  for (let i = 0; i < 4; i++) {
    const c = face("cabinet", [L[i], R[i], R[i + 1], L[i + 1]], outs[i], "panel", { density: i === 1 ? 2.3 : 0.8 });
    if (i === 1) c.details = panelDetails;
  }
  // the big round start key
  const o = V((x0 + x1) / 2 + 0.108, 0, 0);
  const slopeLen = Math.hypot(zf - zb, yb - yf);
  const centre = V(o.x, yf, zf).addScaledVector(panelUp, slopeLen * 0.62).addScaledVector(panelN, 0.004);
  cylinder("cabinet", centre, panelN, 0.0185, 0.009, 12, "green", { capB: true, density: 2 });
}

function buildTray() {
  const prof = [[0, 0.636], [-0.106, 0.674], [-0.110, 0.724], [-0.095, 0.725], [-0.091, 0.695], [0, 0.664]];
  const za = -0.235, zc = 0.125;
  const A = prof.map(([x, y]) => V(X0 + x, y, zc)), B = prof.map(([x, y]) => V(X0 + x, y, za));
  face("tray", A, V(0, 0, 1), "shell", { density: 0.8 });
  face("tray", B, V(0, 0, -1), "shell", { density: 0.8 });
  const outs = [V(-0.3, -1, 0), V(-1, 0, 0), V(0, 1, 0), V(1, 0.2, 0), V(0.3, 1, 0)];
  for (let i = 0; i < 5; i++) {
    const c = face("tray", [A[i], A[i + 1], B[i + 1], B[i]], outs[i], "shell", { density: i === 4 ? 1.1 : 0.7 });
    if (i === 4) c.details = trayDetails;
  }
  // two gussets underneath
  for (const z of [0.085, -0.195]) {
    const a = [V(X0, 0.568, z + 0.008), V(X0 - 0.078, 0.665, z + 0.008), V(X0, 0.639, z + 0.008)];
    const b = a.map((p) => V(p.x, p.y, z - 0.008));
    face("tray", a, V(0, 0, 1), "dark", { density: 0.6 });
    face("tray", b, V(0, 0, -1), "dark", { density: 0.6 });
    face("tray", [a[0], a[1], b[1], b[0]], V(-1, -1, 0), "dark", { density: 0.6 });
  }
}

const castors = [];
function buildCastors() {
  const spots = [["castor_front_left", X0 + 0.058, ZF - 0.062, 24], ["castor_front_right", X1 - 0.058, ZF - 0.062, -38],
    ["castor_back_left", X0 + 0.058, ZB + 0.062, -70], ["castor_back_right", X1 - 0.058, ZB + 0.062, 105]];
  const R = 0.030;
  for (const [name, x, z, deg] of spots) {
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), deg * Math.PI / 180);
    const axis = V(1, 0, 0).applyQuaternion(q), back = V(0, 0, -1).applyQuaternion(q);
    const origin = V(x, 0, z);
    const at = (s, y, t) => origin.clone().addScaledVector(axis, s).addScaledVector(back, t).add(V(0, y, 0));
    const trail = 0.012;
    cylinder(name, at(0, R, trail), axis, R, 0.026, 10, "rubber", { capA: true, capB: true, density: 0.9, phase: Math.PI / 2 });
    // fork: swivel block and two cheeks
    const b = (y) => [at(-0.020, y, -0.016), at(0.020, y, -0.016), at(0.020, y, 0.024), at(-0.020, y, 0.024)];
    rings(name, [b(0.051), b(Y_BASE)], "steel", { density: 0.7 });
    face(name, b(0.051), V(0, -1, 0), "steel", { density: 0.4 });
    for (const s of [-1, 1]) {
      const xs = s * 0.016;
      const cheek = [at(xs, 0.051, -0.014), at(xs, 0.051, 0.022), at(xs, R - 0.006, trail + 0.007), at(xs, R - 0.006, trail - 0.007)];
      face(name, cheek, axis.clone().multiplyScalar(s), "steel", { density: 0.7 });
      face(name, cheek, axis.clone().multiplyScalar(-s), "steel", { density: 0.35 });
    }
    castors.push([name, origin]);
  }
}

function buildCord() {
  // what's left of the power lead, cut short at the back
  const d = V(0.15, -0.8, -0.35).normalize();
  const c = V(0.235, 0.188, ZB - 0.001).addScaledVector(d, 0.018);
  cylinder("cabinet", c, d, 0.0075, 0.050, 5, "rubber", { capB: true, density: 0.8 });
}

/* ---------------------------------------------------------------- painted detail */
const INK = "rgba(52,50,45,";
function pen(ctx, chartInfo) {
  const { d, px, py } = chartInfo;
  const X = (u) => px(u), Y = (v) => py(v);
  const P = {
    rect(u0, v0, u1, v1, fill, r = 0) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(X(u0), Y(v1), (u1 - u0) * d, (v1 - v0) * d, r * d);
      ctx.fill();
    },
    line(pts, stroke, width = 1.5) {
      ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineCap = "round";
      ctx.beginPath();
      pts.forEach(([u, v], i) => i ? ctx.lineTo(X(u), Y(v)) : ctx.moveTo(X(u), Y(v)));
      ctx.stroke();
    },
    // a shut line between two panels
    seam(u0, v0, u1, v1) {
      const horiz = Math.abs(v1 - v0) < Math.abs(u1 - u0);
      const o = 1.6 / d;
      P.line([[u0, v0], [u1, v1]], INK + "0.62)", 2);
      P.line([[u0 + (horiz ? 0 : o), v0 - (horiz ? o : 0)], [u1 + (horiz ? 0 : o), v1 - (horiz ? o : 0)]], "rgba(228,224,208,0.55)", 1.2);
    },
    // a raised key or plate: light top edge, dark bottom edge
    key(u0, v0, u1, v1, fill, r = 0.002) {
      const o = 1.5 / d;
      P.rect(u0, v0 - o, u1, v1 - o, "rgba(20,19,17,0.7)", r);
      P.rect(u0, v0 + o, u1, v1 + o, "rgba(225,222,208,0.55)", r);
      P.rect(u0, v0, u1, v1, fill, r);
    },
    slot(u0, v0, u1, v1, r = 0.002) {
      const o = 1.4 / d;
      P.rect(u0, v0 - o, u1, v1 - o, "rgba(232,228,212,0.6)", r);
      P.rect(u0, v0 + o, u1, v1 + o, "rgba(40,37,32,0.6)", r);
      P.rect(u0, v0, u1, v1, "rgba(58,54,47,0.92)", r);
    },
    text(str, u, v, size, fill, opts = {}) {
      ctx.fillStyle = fill;
      ctx.font = `${opts.weight || 600} ${size * d}px Arial, Helvetica, sans-serif`;
      ctx.textAlign = opts.align || "center"; ctx.textBaseline = "middle";
      ctx.letterSpacing = `${(opts.space || 0) * d}px`;
      ctx.fillText(str, X(u), Y(v));
      ctx.letterSpacing = "0px";
    },
    disc(u, v, r, fill) { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(X(u), Y(v), r * d, 0, 7); ctx.fill(); },
  };
  return P;
}

function frontDetails(P) {               // u = x, v = y
  // shut line above the door and between sections
  P.seam(X0 + 0.014, 0.772, X1 - 0.014, 0.772);
  P.seam(X0 + 0.014, 0.431, X1 - 0.014, 0.431);
  P.seam(BAY.x1 + 0.009, 0.431, BAY.x1 + 0.009, 0.772);
  const cx = (BAY.x1 + 0.009 + X1 - 0.014) / 2;
  P.text("VELDMARK", cx, 0.722, 0.0150, "rgba(66,64,58,0.92)", { weight: 700, space: 0.0004 });
  P.text("C-2240", cx, 0.695, 0.012, "rgba(78,76,69,0.85)");
  for (let i = 0; i < 8; i++) P.slot(cx - 0.036, 0.464 + i * 0.0125, cx + 0.036, 0.469 + i * 0.0125, 0.0025);
}
function drawerDetails(P) {
  const cx = (DRAW.x0 + DRAW.x1) / 2;
  P.slot(cx - 0.085, 0.381, cx + 0.085, 0.403, 0.008);             // grip
  P.line([[cx - 0.078, 0.383], [cx + 0.078, 0.383]], "rgba(150,145,130,0.55)", 2.5);
  P.key(DRAW.x1 - 0.092, 0.340, DRAW.x1 - 0.028, 0.374, "rgb(196,192,176)", 0.003);   // size card
  P.text("A4", DRAW.x1 - 0.060, 0.357, 0.022, "rgba(58,56,50,0.9)", { weight: 700 });
  P.slot(DRAW.x0 + 0.026, 0.322, DRAW.x0 + 0.040, 0.374, 0.003);   // paper level window
  P.text("1", DRAW.x0 + 0.064, 0.348, 0.022, "rgba(70,68,61,0.85)");
}
function doorFront(P) {                 // local door coords
  const { w, h } = DOOR;
  P.slot(w - 0.052, h - 0.118, w - 0.026, h - 0.030, 0.007);       // hand grip
  P.seam(0.030, h - 0.050, w - 0.075, h - 0.050);
  P.text("FRONT COVER", 0.034, h - 0.030, 0.0115, "rgba(74,72,65,0.8)", { align: "left" });
}
function doorBack(P) {                  // seen from behind: u = -local x
  const { w, h } = DOOR;
  const R = (a, b, c, e) => [-c, b, -a, e];
  for (const r of [R(0.022, 0.022, w - 0.022, h - 0.022)]) {
    P.seam(r[0], r[1], r[2], r[1]); P.seam(r[0], r[3], r[2], r[3]);
    P.seam(r[0], r[1], r[0], r[3]); P.seam(r[2], r[1], r[2], r[3]);
  }
  for (let i = 1; i < 5; i++) P.key(...R(i * w / 5 - 0.004, 0.038, i * w / 5 + 0.004, 0.185), "rgb(128,125,113)", 0.003);
  P.key(...R(0.075, 0.210, 0.300, 0.282), "rgb(176,172,156)", 0.002);
  P.text("CLEARING A MISFEED", -0.1875, 0.266, 0.0125, "rgba(52,50,44,0.9)", { weight: 700 });
  P.text("1 OPEN   2 TURN KNOB", -0.1875, 0.244, 0.0105, "rgba(58,56,50,0.85)");
  P.text("3 PULL SHEET OUT", -0.1875, 0.226, 0.0105, "rgba(58,56,50,0.85)");
}
function lidDetails(P) {                // top: u = x, v = -z
  const { x0, x1, z0, z1 } = LID;
  P.seam(x0 + 0.040, -(z1 - 0.045), x1 - 0.040, -(z1 - 0.045));
  for (const x of [x0 + 0.07, x1 - 0.07]) P.key(x - 0.028, -(z0 + 0.052), x + 0.028, -(z0 + 0.026), "rgb(150,146,132)", 0.004);
}
function rightDetails(P) {              // u = -z, v = y
  P.seam(-ZF + 0.016, 0.431, -ZB - 0.004, 0.431);
  P.seam(-ZF + 0.016, 0.772, -ZB - 0.004, 0.772);
  P.seam(0.090, 0.135, 0.090, 0.431);
  for (let i = 0; i < 11; i++) P.slot(0.150 + i * 0.0135, 0.505, 0.156 + i * 0.0135, 0.625, 0.003);
  P.disc(0.280, 0.740, 0.0065, INK + "0.6)");
  P.disc(0.280, 0.741, 0.0042, "rgb(122,118,106)");
}
function leftDetails(P) {               // u = z, v = y
  P.seam(ZB + 0.004, 0.431, ZF - 0.016, 0.431);
  P.seam(ZB + 0.004, 0.772, ZF - 0.016, 0.772);
  P.slot(-0.228, 0.670, 0.118, 0.712, 0.006);                      // paper exit
  P.line([[-0.215, 0.679], [0.105, 0.679]], "rgba(128,123,110,0.5)", 2);
  for (let i = 0; i < 9; i++) P.slot(-0.250 + i * 0.0135, 0.470, -0.244 + i * 0.0135, 0.550, 0.003);
}
function backDetails(P) {               // u = -x, v = y
  const L = -X1, R = -X0;
  P.seam(L + 0.004, 0.431, R - 0.004, 0.431);
  P.seam(L + 0.004, 0.772, R - 0.004, 0.772);
  for (let i = 0; i < 14; i++) P.slot(L + 0.070 + i * 0.015, 0.595, L + 0.077 + i * 0.015, 0.715, 0.003);
  P.key(-0.262, 0.165, -0.208, 0.215, "rgb(66,64,59)", 0.004);      // cord inlet
  P.key(R - 0.200, 0.320, R - 0.070, 0.380, "rgb(160,156,142)", 0.002);
  P.text("VELDMARK C-2240", R - 0.135, 0.363, 0.0105, "rgba(48,46,41,0.9)", { weight: 700 });
  P.text("220-240 V  50 Hz  6 A", R - 0.135, 0.346, 0.009, "rgba(55,53,47,0.85)");
  P.text("SERIAL 048317", R - 0.135, 0.332, 0.009, "rgba(55,53,47,0.85)");
  for (const [u, v] of [[L + 0.025, 0.750], [R - 0.025, 0.750], [L + 0.025, 0.452], [R - 0.025, 0.452]]) {
    P.disc(u, v, 0.006, INK + "0.55)"); P.disc(u, v + 0.001, 0.0038, "rgb(112,104,92)");
  }
}
function trayDetails(P, c) {
  const { u0, u1, v0, v1 } = c;
  const w = u1 - u0, h = v1 - v0;
  // ribs run the way the paper slides
  const alongU = true;
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    if (w > h) P.key(u0 + w * t - 0.003, v0 + 0.015, u0 + w * t + 0.003, v1 - 0.012, "rgb(178,174,159)", 0.003);
    else P.key(u0 + 0.008, v0 + h * t - 0.003, u1 - 0.010, v0 + h * t + 0.003, "rgb(178,174,159)", 0.003);
  }
}
function panelDetails(P, c) {
  const u0 = c.u0, v0 = c.v0, W = c.u1 - c.u0, H = c.v1 - c.v0;
  const U = (a) => u0 + a, W2 = (b) => v0 + b;
  const pale = "rgba(196,192,176,0.92)";
  // screen
  P.key(U(0.012), W2(H - 0.074), U(0.110), W2(H - 0.014), "rgb(44,43,40)", 0.004);
  P.rect(U(0.018), W2(H - 0.068), U(0.104), W2(H - 0.020), "rgb(62,76,68)", 0.002);
  for (let i = 0; i < 16; i++) P.rect(U(0.018), W2(H - 0.068), U(0.104), W2(H - 0.068 + 0.030 * (i + 1) / 16), "rgba(160,162,146,0.022)");
  // mode keys
  ["SIZE", "ZOOM", "SORT"].forEach((s, i) => {
    const x = 0.012 + i * 0.034;
    P.key(U(x), W2(0.035), U(x + 0.029), W2(0.050), "rgb(150,146,133)");
    P.text(s, U(x + 0.0145), W2(0.021), 0.0095, pale);
  });
  // number pad
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
  keys.forEach((k, i) => {
    const x = 0.124 + (i % 3) * 0.026, y = H - 0.034 - Math.floor(i / 3) * 0.026;
    P.key(U(x), W2(y), U(x + 0.021), W2(y + 0.019), "rgb(170,166,151)", 0.003);
    P.text(k, U(x + 0.0105), W2(y + 0.0095), 0.0135, "rgb(40,39,35)", { weight: 700 });
  });
  // start and stop (the start key itself is modelled)
  const sx = (c.u1 - u0) / 2 + 0.108;
  P.disc(U(sx), W2(H * 0.62), 0.024, "rgba(34,33,30,0.8)");
  P.text("COPY", U(sx), W2(H * 0.62 + 0.035), 0.012, pale, { weight: 700 });
  P.key(U(sx - 0.019), W2(0.025), U(sx + 0.019), W2(0.040), "rgb(132,84,68)", 0.004);
  P.text("STOP", U(sx), W2(0.012), 0.0095, pale);
}

/* ---------------------------------------------------------------- paint */
const BASE = {
  shell: [186, 183, 169], dark: [80, 80, 76], panel: [76, 76, 73], liner: [142, 139, 126], inside: [66, 61, 54],
  rail: [100, 95, 84], roller: [67, 62, 56], steel: [112, 108, 99], guide: [112, 107, 96], rubber: [52, 51, 48], green: [96, 118, 96],
};
const RUST = [101, 78, 61], RUST2 = [121, 97, 74], RUSTD = [76, 61, 50];

function baseColour(c, P, n, px, py) {
  let col = BASE[c.mat];
  if (c.mat === "shell") {
    // old plastic: yellowest on top and on the window side (+X)
    const top = step(0.45, 1.0, P.y) * 0.55 + (n.y > 0.7 ? 0.45 : 0);
    const sun = n.x > 0.7 ? 0.55 : 0;
    const t = clamp(top + sun + (fbm(P.x * 2.3 + 4, P.y * 2.3, P.z * 2.3) - 0.5) * 0.9);
    col = mix([180, 178, 167], [193, 186, 165], t);
  }
  const slow = (fbm(P.x * 7, P.y * 7, P.z * 7) - 0.5) * 0.11 + (fbm(P.x * 19 + 9, P.y * 19, P.z * 19) - 0.5) * 0.05;
  const grain = (hash(px >> 1, py >> 1, 7) - 0.5) * 0.065 + (hash(px, py, 13) - 0.5) * 0.035;
  const k = 1 + slow + grain;
  return [col[0] * k, col[1] * k, col[2] * k];
}

// toner: grey hand smudges. One long faint drag down the door's grip edge,
// and a light powdering on the frame that is gone 70 mm out from the opening.
function doorSmear(P) {                // P is on the door as if it were shut
  const lx = P.x - DOOR.x, ly = P.y - DOOR.y;
  const centre = DOOR.w - 0.026 - 0.020 * Math.sin(clamp(ly / DOOR.h) * Math.PI);
  const dx = lx - centre;
  const across = Math.exp(-((dx / (dx < 0 ? 0.036 : 0.028)) ** 2));
  const along = step(0.020, 0.130, ly) * (0.65 + 0.35 * step(0.10, 0.22, ly));
  const streak = noise(dx * 110, ly * 11, 4);
  const cloud = fbm(P.x * 38, P.y * 38, 2);
  return across * along * (0.48 + 0.24 * streak) * (0.35 + 1.3 * cloud) * 1.08;
}
function framePowder(P) {
  const ox = Math.max(BAY.x0 - P.x, 0, P.x - BAY.x1), oy = Math.max(BAY.y0 - P.y, 0, P.y - BAY.y1);
  const d = Math.hypot(ox, oy);
  if (d > 0.078) return 0;
  const reach = 1 - step(0.004, 0.070 + (fbm(P.x * 30, P.y * 30, 7) - 0.5) * 0.016, d);
  // more where fingers go: beside the grip, and along the lower lip
  const hand = 0.70 + 0.45 * Math.max(
    Math.exp(-(((P.x - BAY.x1) / 0.070) ** 2 + ((P.y - 0.66) / 0.10) ** 2)),
    Math.exp(-(((P.y - BAY.y0) / 0.040) ** 2)) * step(0.25, 0.70, fbm(P.x * 11, 1, 3)));
  const seam = Math.max(...[[P.y, 0.431], [P.y, 0.772], [P.x, BAY.x1 + 0.009], [P.x, BAY.x1], [P.y, BAY.y1]]
    .map(([a, b]) => Math.exp(-(((a - b) / 0.0050) ** 2))));
  const cloud = fbm(P.x * 34, P.y * 34, P.z * 34), dust = noise(P.x * 190, P.y * 190, P.z * 190);
  return reach * hand * ((0.15 + 1.15 * cloud) * (0.70 + 0.6 * dust) * 0.64 + seam * 0.34);
}

function weather(c, P, N, col, u, v) {
  const m = c.mat;
  const n1 = fbm(P.x * 17, P.y * 17, P.z * 17), n2 = fbm(P.x * 52 + 11, P.y * 52, P.z * 52), n3 = noise(P.x * 160, P.y * 160, P.z * 160);
  const outer = m === "shell" || m === "dark" || m === "steel" || m === "rubber" || m === "rail";

  // grime gathered where faces meet, kept slight
  if (m === "shell" && !c.door) {
    const e = Math.min(u - c.u0, c.u1 - u, v - c.v0, c.v1 - v);
    col = mix(col, [112, 104, 88], (1 - step(0, 0.014, e)) * 0.16 * (0.4 + n2));
  }

  if (outer && P.y < 0.34) {
    // damp: a tide line that soaked up and dried, strong in places and lost in others
    const line = 0.212 + (n1 - 0.5) * 0.040 + (n2 - 0.5) * 0.016 + (n3 - 0.5) * 0.006;
    const under = 1 - step(line - 0.006, line + 0.005, P.y);
    const depth = clamp((line - P.y) / 0.14);
    col = mix(col, [108, 90, 66], under * (0.15 + 0.22 * depth + (n1 - 0.5) * 0.26));
    const strength = step(0.28, 0.72, fbm(P.x * 13 + 2, P.z * 13, 5));
    const wide = 0.004 + 0.016 * fbm(P.x * 21, P.z * 21, 9);
    const dl = P.y - line;
    const edge = dl > 0 ? Math.exp(-((dl / 0.004) ** 2)) : Math.exp(-((dl / wide) ** 2));
    col = mix(col, [100, 78, 54], edge * (0.14 + 0.56 * strength) * (0.6 + 0.6 * n2));
    const old = Math.exp(-(((P.y - line - 0.028 - (n1 - 0.5) * 0.04) / 0.011) ** 2));
    col = mix(col, [126, 110, 84], old * 0.26 * step(0.45, 0.75, fbm(P.x * 8, 2, P.z * 8)));

    // rust: a ragged band from the foot of each steel part, then thin runs
    const around = P.x * 1.0 + P.z * 1.0;
    const corner = Math.max(
      Math.exp(-(((P.x - X0) / 0.05) ** 2)), Math.exp(-(((P.x - X1) / 0.05) ** 2))) *
      Math.max(Math.exp(-(((P.z - ZF) / 0.06) ** 2)), Math.exp(-(((P.z - ZB) / 0.06) ** 2)));
    let rust = 0;
    if (P.y >= Y_CAB - 0.002) {
      const h = 0.014 + 0.052 * step(0.30, 0.78, fbm(around * 9, 1.5, (P.x - P.z) * 9)) + corner * 0.038;
      const n4 = fbm(P.x * 95, P.y * 95, P.z * 95);
      const d = P.y - Y_CAB + (n2 - 0.5) * 0.026 + (n4 - 0.5) * 0.026 + (n3 - 0.5) * 0.006;
      rust = 1 - step(h - 0.022, h + 0.012, d);
      // bleeding upward into a soft stain
      col = mix(col, [142, 112, 80], (1 - step(h, h + 0.045, d)) * 0.34 * (0.5 + n1));
    } else {
      const low = 1 - step(0.006, 0.030, P.y - Y_BASE + (n2 - 0.5) * 0.030);
      const run = step(0.50, 0.74, noise(around * 70, P.y * 9, (P.x - P.z) * 4)) * step(0.0, 0.035, P.y - Y_BASE);
      const lip = step(Y_CAB - 0.022, Y_CAB - 0.002, P.y + (n2 - 0.5) * 0.024);
      rust = Math.max(low, lip * 0.9, run * 0.7, step(0.56, 0.72, n1) * 0.8);
    }
    if (m === "steel") rust = Math.max(rust, step(0.34, 0.66, n1) * 0.9);
    if (m === "rubber") rust *= 0.25;
    if (m === "rail") rust *= 0.6;
    if (rust > 0) {
      let r = mix(RUSTD, RUST, step(0.3, 0.65, n2));
      r = mix(r, RUST2, step(0.55, 0.8, n1) * 0.8);
      const k = 1 + (n3 - 0.5) * 0.22;
      col = mix(col, [r[0] * k, r[1] * k, r[2] * k], clamp(rust * (0.80 + 0.3 * n2)));
    }
  } else if (m === "steel") {
    col = mix(col, RUST, step(0.48, 0.75, n1) * 0.6);
  }

  // toner round the door
  if ((m === "shell" || m === "liner") && P.y > 0.36 && P.y < 0.83 && P.z > ZF - 0.03) {
    let t;
    if (c.inner) t = doorSmear(P) * 0.55;
    else if (c.door) t = doorSmear(P);
    else t = framePowder(P);
    col = mix(col, [58, 56, 53], clamp(t, 0, 0.56));
    if (c.door && !c.inner) {
      const e = Math.min(P.x - DOOR.x, DOOR.x + DOOR.w - P.x, P.y - DOOR.y, DOOR.y + DOOR.h - P.y);
      col = mix(col, [92, 86, 74], (1 - step(0.004, 0.016, e)) * (0.22 + 0.30 * n2));
    }
  }

  // dust on the lid: pale grey haze, thick at the back, wiped near the front
  if (c.lidTop) {
    const back = step(-0.02, 0.26, -P.z);
    const patch = fbm(P.x * 9 + 3, 0, P.z * 9);
    let a = clamp(back * 0.95 + (patch - 0.5) * 1.5 + 0.08);
    // a hand has wiped through it once
    const wx = P.x - 0.050, wz = P.z + 0.085, ca = Math.cos(0.55), sa = Math.sin(0.55);
    const along = wx * ca - wz * sa, across = wx * sa + wz * ca + along * along * 1.6 + (n2 - 0.5) * 0.010;
    const swept = Math.exp(-((along / 0.105) ** 4)) * (1 - step(0.022, 0.044, Math.abs(across)));
    a *= 1 - swept * (0.55 + 0.45 * noise(across * 210, along * 14, 3));
    const grey = 138 + (n3 - 0.5) * 34 + (n2 - 0.5) * 22;
    col = mix(col, [grey, grey - 1, grey - 5], a * 0.64);
  }

  // the insides fall into shadow, with a film of spilt toner and dust
  if (c.bay) {
    const depth = clamp((ZF - P.z) / (c.bay.d * 0.95));
    const paper = c.bay === PAPER;
    const light = (paper ? 0.92 : 1.05) - depth * 0.55;
    if ((m === "inside" || m === "guide") && P.y < c.bay.y0 + 0.07) col = mix(col, [134, 128, 114], 0.35 * n1 * (1 - depth));
    if (m === "inside" && !paper) col = mix(col, [30, 29, 28], step(0.55, 0.75, n1) * 0.55);
    if (m === "roller" || m === "steel") {
      const collar = Math.min(P.x - BAY.x0, BAY.x1 - P.x);
      if (collar < 0.030) col = mix(col, [134, 129, 115], 0.85);
      else col = mix(col, [146, 140, 126], clamp((N.y) * 0.9) * 0.38 * (0.6 + n2));
      if (m === "roller" && collar >= 0.03 && Math.abs(((P.x + 2) % 0.092) - 0.046) < 0.006) col = mix(col, [118, 113, 101], 0.6);
    }
    col = [col[0] * light, col[1] * light, col[2] * light];
  }
  return col;
}

// details inside the bays, painted by position
function insideMarks(c, P, col) {
  if (c.mat === "guide") {
    const a = Math.abs(((P.x + 1) % 0.036) - 0.018);
    if (a < 0.004) col = mix(col, [30, 28, 25], 0.7);
    else if (a < 0.0065) col = mix(col, [170, 164, 148], 0.5);
  }
  if (c.mat === "inside" && c.bay === PAPER && Math.abs(c.N.x) > 0.7) {
    const d = Math.abs(P.y - 0.170);
    if (d < 0.006) col = mix(col, [120, 114, 100], 0.8);
  }
  if (c.mat === "inside" && c.bay === PAPER && Math.abs(c.N.z) > 0.7) {
    const cx = (PAPER.x0 + PAPER.x1) / 2;
    for (const x of [cx - 0.13, cx + 0.13]) if (Math.abs(P.x - x) < 0.022 && Math.abs(P.y - 0.205) < 0.030) col = [140, 134, 118];
    if (Math.abs(P.x - cx) < 0.055 && Math.abs(P.y - 0.190) < 0.016) col = [36, 34, 31];
  }
  if (c.mat === "green") {
    if (c.centre && c.r > 0.02) {
      const dy = P.y - c.centre.y, dx = P.x - c.centre.x;
      if (Math.abs(dy) < 0.0045 && Math.abs(dx) < 0.020) col = mix(col, [190, 200, 176], 0.7);
      else if (dy < -0.0045 && dy > -0.0075 && Math.abs(dx) < 0.020) col = mix(col, [34, 42, 34], 0.7);
    }
    col = mix(col, [52, 50, 42], step(0.45, 0.75, fbm(P.x * 90, P.y * 90, P.z * 90)) * 0.4);
  }
  if (c.mat === "rubber" && c.centre) {
    const d = P.distanceTo(c.centre);
    if (d < 0.011) col = [112, 106, 96];
    if (d < 0.0045) col = [60, 55, 48];
  }
  return col;
}

function paintAtlas() {
  const SIZE = 1024, PAD = 3;
  let rects, scale = 900;
  for (; scale > 100; scale *= 0.985) {
    rects = charts.map((c) => ({
      c, d: scale * c.density,
      w: Math.max(4, Math.ceil((c.u1 - c.u0) * scale * c.density)) + PAD * 2,
      h: Math.max(4, Math.ceil((c.v1 - c.v0) * scale * c.density)) + PAD * 2,
    })).sort((a, b) => b.h - a.h || b.w - a.w);
    // skyline packing
    const sky = new Array(SIZE).fill(0);
    let ok = true;
    for (const r of rects) {
      if (r.w > SIZE) { ok = false; break; }
      let bx = -1, by = 1e9;
      for (let x = 0; x + r.w <= SIZE; x += 2) {
        let y = 0;
        for (let i = x; i < x + r.w && y < by; i++) if (sky[i] > y) y = sky[i];
        if (y < by) { by = y; bx = x; }
      }
      if (by + r.h > SIZE) { ok = false; break; }
      r.x = bx; r.y = by;
      sky.fill(by + r.h, bx, bx + r.w);
    }
    if (ok) break;
  }

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#8d8a7e";
  ctx.fillRect(0, 0, SIZE, SIZE);

  for (const r of rects) {
    const c = r.c, d = r.d;
    c.rect = r;
    const uAt = (i) => c.u0 + (i - PAD + 0.5) / d;
    const vAt = (j) => c.v1 - (j - PAD + 0.5) / d;
    const img = ctx.createImageData(r.w, r.h);
    for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) {
      const P = c.pos(uAt(i), vAt(j)), N = c.N || V(0, P.y - 0, 0).normalize();
      const col = baseColour(c, P, c.N || N, r.x + i, r.y + j);
      const k = (j * r.w + i) * 4;
      img.data[k] = col[0]; img.data[k + 1] = col[1]; img.data[k + 2] = col[2]; img.data[k + 3] = 255;
    }
    ctx.putImageData(img, r.x, r.y);

    if (c.details) {
      ctx.save();
      ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip();
      const px = (u) => r.x + PAD + (u - c.u0) * d, py = (v) => r.y + PAD + (c.v1 - v) * d;
      c.details(pen(ctx, { d, px, py }), c);
      ctx.restore();
    }

    const out = ctx.getImageData(r.x, r.y, r.w, r.h);
    for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) {
      const u = uAt(i), v = vAt(j), P = c.pos(u, v);
      const k = (j * r.w + i) * 4;
      let col = [out.data[k], out.data[k + 1], out.data[k + 2]];
      // cylinders have no single normal: take it from the point round the axis
      let N = c.N;
      if (!N) {
        const a = c.pos(u, v), b = c.pos(u + c.r * Math.PI, v);
        N = a.clone().sub(b).normalize();
      }
      col = insideMarks(c, P, col);
      col = weather(c, P, N, col, u, v);
      out.data[k] = col[0]; out.data[k + 1] = col[1]; out.data[k + 2] = col[2];
    }
    ctx.putImageData(out, r.x, r.y);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { tex, SIZE, PAD };
}

/* ---------------------------------------------------------------- assembly */
export default function make() {
  charts.length = 0; parts.clear(); castors.length = 0;
  buildCabinet();
  buildInsides();
  buildDrawer();
  buildDoor();
  buildScanner();
  buildLid();
  buildPanel();
  buildTray();
  buildCastors();
  buildCord();

  const { tex, SIZE, PAD } = paintAtlas();
  const material = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0.02 });
  material.name = "copier";

  const group = new THREE.Group();
  group.name = "photocopier";
  const origins = new Map([
    ["door", hinge], ["lid", V((LID.x0 + LID.x1) / 2, Y_TOP, LID.z0)], ["drawer", V((DRAW.x0 + DRAW.x1) / 2, DRAW.y0, ZF)],
    ["tray", V(X0, 0.65, -0.055)], ...castors,
  ]);
  for (const [name, list] of parts) {
    const pos = [], nor = [], uv = [];
    const o = origins.get(name) || V(0, 0, 0);
    for (const { c, verts } of list) {
      const r = c.rect;
      for (const q of verts) {
        // the door is built in its own frame, hinge at zero
        const p = name === "door" ? q.p : q.p.clone().sub(o);
        pos.push(p.x, p.y, p.z);
        nor.push(q.n.x, q.n.y, q.n.z);
        uv.push((r.x + PAD + (q.u - c.u0) * r.d) / SIZE, 1 - (r.y + PAD + (c.v1 - q.v) * r.d) / SIZE);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(g, material);
    mesh.name = name;
    mesh.position.copy(o);
    if (name === "door") mesh.quaternion.copy(doorQ);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
