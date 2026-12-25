// A workshop H-frame hydraulic press, left in an abandoned garage. Metres, Y up, front +Z.
import * as THREE from "three";

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const SIZE = 1024, PAD = 3;

// ---- noise ----
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const s = t => t * t * (3 - 2 * t);
  const xf = s(x - xi), yf = s(y - yi), zf = s(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const row = (j, k) => l(hash(xi, yi + j, zi + k), hash(xi + 1, yi + j, zi + k), xf);
  return l(l(row(0, 0), row(1, 0), yf), l(row(0, 1), row(1, 1), yf), zf);
}
const fbm = (p, f) => noise(p.x * f, p.y * f, p.z * f) * 0.55 +
  noise(p.x * f * 2.3 + 7, p.y * f * 2.3, p.z * f * 2.3) * 0.3 +
  noise(p.x * f * 5.1, p.y * f * 5.1 + 3, p.z * f * 5.1) * 0.15;
const smooth = (e0, e1, v) => { const t = Math.min(1, Math.max(0, (v - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => { c[0] += (d[0] - c[0]) * t; c[1] += (d[1] - c[1]) * t; c[2] += (d[2] - c[2]) * t; return c; };

// ---- layout numbers ----
const UX = 0.245, UW = 0.035, UD = 0.045, UT = 0.011;   // upright centre, half width, half depth, wall
const PIN_Y = 0.86, PIN_R = 0.018, TILT = THREE.MathUtils.degToRad(32);
const HOLES = [0.66, 0.76, 0.86, 0.96, 1.06, 1.16, 1.36];
const HOLE_R = 0.020;

export default function make() {
  const patches = [], meshes = new Map();
  const mesh = name => {
    if (!meshes.has(name)) meshes.set(name, { pos: [], nor: [], ref: [] });
    return meshes.get(name);
  };
  const patch = (w, h, at, kind, mul = 1, overlay = null) => {
    const p = { w: Math.max(w, 0.002), h: Math.max(h, 0.002), at, kind, mul, overlay };
    patches.push(p); return p;
  };
  // one triangle; turned so that it faces the way of "hint"
  function tri(m, p, pts, locals, hint, normals) {
    const n = V3().subVectors(pts[1], pts[0]).cross(V3().subVectors(pts[2], pts[0])).normalize();
    let order = [0, 1, 2];
    if (n.dot(hint) < 0) { order = [0, 2, 1]; n.negate(); }
    for (const i of order) {
      m.pos.push(pts[i].x, pts[i].y, pts[i].z);
      const vn = normals ? normals[i] : n;
      m.nor.push(vn.x, vn.y, vn.z);
      m.ref.push([p, locals[i][0], locals[i][1]]);
    }
  }
  // flat polygon (convex, or give the triangles)
  function poly(m, pts, hint, kind, opt = {}) {
    const n = hint.clone().normalize();
    let up = opt.up || (Math.abs(n.y) > 0.9 ? V3(0, 0, -Math.sign(n.y)) : V3(0, 1, 0));
    up = up.clone().addScaledVector(n, -up.dot(n)).normalize();
    const right = V3().crossVectors(up, n);
    const a = pts.map(q => q.dot(right)), b = pts.map(q => q.dot(up));
    const a0 = Math.min(...a), b0 = Math.min(...b), plane = pts[0].dot(n);
    const at = (s, t) => V3().addScaledVector(right, s + a0).addScaledVector(up, t + b0).addScaledVector(n, plane);
    const p = patch(Math.max(...a) - a0, Math.max(...b) - b0, at, kind, opt.mul, opt.overlay);
    const tris = opt.tris || pts.slice(2).map((_, i) => [0, i + 1, i + 2]);
    for (const t of tris) tri(m, p, t.map(i => pts[i]), t.map(i => [a[i] - a0, b[i] - b0]), n);
  }
  // a 2D outline (counter-clockwise) pushed through from w0 to w1
  function prism(m, outline, map, w0, w1, kind, opt = {}) {
    const dir = (x, y, z) => map(x, y, z).sub(map(0, 0, 0));
    const N = outline.length;
    for (let i = 0; i < N; i++) {
      if (opt.skip && opt.skip.includes(i)) continue;
      const [x0, y0] = outline[i], [x1, y1] = outline[(i + 1) % N];
      const pts = [map(x0, y0, w0), map(x1, y1, w0), map(x1, y1, w1), map(x0, y0, w1)];
      const along = V3().subVectors(pts[3], pts[0]).normalize();
      const edge = V3().subVectors(pts[1], pts[0]).normalize();
      // lay long strips along their length
      const up = pts[0].distanceTo(pts[3]) > pts[0].distanceTo(pts[1]) ? along : edge;
      poly(m, pts, dir(y1 - y0, x0 - x1, 0), kind, { up: opt.faceUp ? opt.faceUp(i) || up : up, mul: opt.mul });
    }
    for (const [w, sign, on] of [[w1, 1, opt.cap1 !== false], [w0, -1, opt.cap0 !== false]]) {
      if (!on) continue;
      poly(m, outline.map(([x, y]) => map(x, y, w)), dir(0, 0, sign * Math.sign(w1 - w0)), kind,
        { up: opt.capUp, tris: opt.tris, mul: sign > 0 ? opt.frontMul || opt.mul : opt.mul, overlay: sign > 0 ? opt.overlay : null });
    }
  }
  const clipped = (x0, x1, y0, y1, c) => [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]];
  // turned body: profile of [distance along axis, radius]
  function turned(m, origin, axis, profile, sides, kind, opt = {}) {
    const ax = axis.clone().normalize();
    const u = Math.abs(ax.y) > 0.9 ? V3(1, 0, 0) : V3().crossVectors(V3(0, 1, 0), ax).normalize();
    const v = V3().crossVectors(ax, u);
    const radial = th => V3().addScaledVector(u, Math.cos(th)).addScaledVector(v, Math.sin(th));
    const point = (t, r, th) => origin.clone().addScaledVector(ax, t).addScaledVector(radial(th), r);
    const step = Math.PI * 2 / sides;
    for (let k = 0; k < profile.length - 1; k++) {
      const [t0, r0] = profile[k], [t1, r1] = profile[k + 1];
      const slant = Math.hypot(t1 - t0, r1 - r0), R = Math.max(r0, r1);
      const sign = opt.inward ? -1 : 1;
      const nor = th => radial(th).multiplyScalar(t1 - t0).addScaledVector(ax, r0 - r1).normalize().multiplyScalar(sign * (t1 < t0 ? -1 : 1));
      const p = patch(R * Math.PI * 2, slant, (a, b) => point(t0 + (t1 - t0) * b / slant, r0 + (r1 - r0) * b / slant, a / R), kind, opt.mul);
      for (let i = 0; i < sides; i++) {
        const a0 = i * step, a1 = a0 + step;
        const q = [point(t0, r0, a0), point(t0, r0, a1), point(t1, r1, a1), point(t1, r1, a0)];
        const l = [[a0 * R, 0], [a1 * R, 0], [a1 * R, slant], [a0 * R, slant]];
        const n = [nor(a0), nor(a1), nor(a1), nor(a0)];
        const hint = nor(a0 + step / 2);
        for (const t of [[0, 1, 2], [0, 2, 3]]) {
          if (t.some((j, x) => t.some((jj, y) => x < y && q[j].distanceTo(q[jj]) < 1e-6))) continue;
          tri(m, p, t.map(j => q[j]), t.map(j => l[j]), hint, t.map(j => n[j]));
        }
      }
    }
    const cap = (t, r, sign) => poly(m, Array.from({ length: sides }, (_, i) => point(t, r, i * step)), ax.clone().multiplyScalar(sign), kind, { mul: opt.mul });
    if (opt.cap0) cap(profile[0][0], profile[0][1], -1);
    if (opt.cap1) cap(profile.at(-1)[0], profile.at(-1)[1], 1);
  }
  // round tube through a list of points
  function tube(m, pts, r, sides, kind, opt = {}) {
    let u = null, run = 0;
    const rings = pts.map((p, i) => {
      const d0 = i > 0 ? V3().subVectors(p, pts[i - 1]).normalize() : null;
      const d1 = i < pts.length - 1 ? V3().subVectors(pts[i + 1], p).normalize() : null;
      const d = V3().add(d0 || d1).add(d1 || d0).normalize();
      if (!u) u = V3().crossVectors(d, Math.abs(d.y) > 0.9 ? V3(1, 0, 0) : V3(0, 1, 0)).normalize();
      u = u.clone().addScaledVector(d, -u.dot(d)).normalize();
      const v = V3().crossVectors(d, u);
      if (i) run += p.distanceTo(pts[i - 1]);
      const nor = [], ring = [];
      for (let k = 0; k <= sides; k++) {
        const th = k / sides * Math.PI * 2;
        const n = V3().addScaledVector(u, Math.cos(th)).addScaledVector(v, Math.sin(th));
        nor.push(n); ring.push(p.clone().addScaledVector(n, r));
      }
      return { ring, nor, run, p, d };
    });
    const C = Math.PI * 2 * r;
    const at = (a, b) => {
      let i = 0; while (i < rings.length - 2 && rings[i + 1].run < b) i++;
      const A = rings[i], B = rings[i + 1], t = (b - A.run) / (B.run - A.run || 1);
      const k = Math.min(sides - 1, Math.floor(a / C * sides));
      return A.ring[k].clone().lerp(B.ring[k], t);
    };
    const p = patch(C, run, at, kind, opt.mul);
    for (let i = 0; i < rings.length - 1; i++) {
      const A = rings[i], B = rings[i + 1];
      for (let k = 0; k < sides; k++) {
        const q = [A.ring[k], A.ring[k + 1], B.ring[k + 1], B.ring[k]];
        const l = [[k / sides * C, A.run], [(k + 1) / sides * C, A.run], [(k + 1) / sides * C, B.run], [k / sides * C, B.run]];
        const n = [A.nor[k], A.nor[k + 1], B.nor[k + 1], B.nor[k]];
        const hint = V3().add(A.nor[k]).add(A.nor[k + 1]);
        for (const t of [[0, 1, 2], [0, 2, 3]]) tri(m, p, t.map(j => q[j]), t.map(j => l[j]), hint, t.map(j => n[j]));
      }
    }
    if (opt.end) { const e = rings.at(-1); poly(m, e.ring.slice(0, sides), e.d, kind); }
  }

  // ---------------- frame ----------------
  const frame = mesh("frame");
  const XZY = (x, y, z) => V3(x, y, z);
  for (const s of [-1, 1]) {
    const cx = s * UX;
    // feet: long flat bars, ends clipped (side outline in z,y)
    prism(frame, [[-0.30, 0], [0.30, 0], [0.30, 0.020], [0.280, 0.034], [-0.280, 0.034], [-0.30, 0.020]],
      (z, y, x) => V3(x, y, z), cx - 0.042, cx + 0.042, "foot");
    // channel upright, web to the front
    const U = [[-UW, -UD], [-UW + UT, -UD], [-UW + UT, UD - UT], [UW - UT, UD - UT], [UW - UT, -UD], [UW, -UD], [UW, UD], [-UW, UD]];
    // (outline is drawn in x,z)
    prism(frame, U, (x, z, y) => V3(cx + x, y, z), 0.034, 1.65, "upright",
      { cap0: false, capUp: V3(0, 0, -1), tris: [[0, 1, 2], [0, 2, 7], [2, 3, 7], [3, 6, 7], [3, 4, 6], [4, 5, 6]] });
    // foot braces, front and back
    for (const f of [-1, 1]) {
      const a = V3(0, 0.034, f * UD), b = V3(0, 0.034, f * 0.20), c = V3(0, 0.21, f * UD);
      const at = (p, x) => V3(cx + x, p.y, p.z);
      for (const x of [-0.007, 0.007]) poly(frame, [at(a, x), at(b, x), at(c, x)], V3(x, 0, 0), "foot");
      poly(frame, [at(b, -0.007), at(b, 0.007), at(c, 0.007), at(c, -0.007)], V3(0, 0.6, f), "foot",
        { up: V3().subVectors(c, b) });
    }
  }
  // the two top bars, with the rating plate on the front one
  const plate = (ctx, W, H) => {
    const cx = W * 500, cy = H * 500;
    ctx.fillStyle = "#8b8676"; ctx.fillRect(cx - 82, cy - 37, 164, 74);
    ctx.strokeStyle = "rgba(45,40,34,.55)"; ctx.lineWidth = 2.5; ctx.strokeRect(cx - 77, cy - 32, 154, 64);
    ctx.fillStyle = "#2d2a27"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    ctx.font = "bold 34px Arial, sans-serif"; ctx.fillText("12 TON", cx, cy + 6);
    ctx.font = "bold 17px Arial, sans-serif"; ctx.fillText("MAX LOAD", cx, cy + 26);
    for (const dx of [-70, 70]) { ctx.beginPath(); ctx.arc(cx + dx, cy, 3.5, 0, 7); ctx.fillStyle = "#4c4942"; ctx.fill(); }
  };
  const beam = (m, x0, x1, y0, y1, z0, z1, kind, opt) =>
    prism(m, clipped(x0, x1, y0, y1, 0.012), (x, y, z) => V3(x, y, z), z0, z1, kind, opt);
  beam(frame, -0.305, 0.305, 1.49, 1.61, UD, UD + 0.034, "bar", { frontMul: 1.9, overlay: plate });
  const box = (m, x0, x1, y0, y1, z0, z1, kind) =>
    prism(m, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], (x, y, z) => V3(x, y, z), z0, z1, kind);
  box(frame, -0.305, 0.305, 1.49, 1.61, -UD - 0.034, -UD, "bar");
  // saddle plate that carries the ram
  prism(frame, [[-0.095, -0.078], [0.095, -0.078], [0.095, 0.078], [-0.095, 0.078]], (x, z, y) => V3(x, y, z), 1.466, 1.49, "bar", { cap1: false });

  // ---------------- bed: two bars, hanging from the one pin left ----------------
  const bed = mesh("bed");
  const pivot = V3(UX, PIN_Y + PIN_R, 0);
  const rot = (x, y, z) => V3(pivot.x + x * Math.cos(TILT) - y * Math.sin(TILT), pivot.y + x * Math.sin(TILT) + y * Math.cos(TILT), z);
  const bedUp = V3(-Math.sin(TILT), Math.cos(TILT), 0);
  const bedX0 = -0.33 - UX, bedX1 = 0.33 - UX;
  const outline = clipped(bedX0, bedX1, 0, 0.10, 0.014);
  for (const [z0, z1] of [[UD + 0.002, UD + 0.036], [-UD - 0.036, -UD - 0.002]])
    prism(bed, outline, rot, z0, z1, "bed", { capUp: bedUp });
  for (const x of [-0.44])                           // spacer rod tying the bars together
    turned(bed, rot(x, 0.05, -UD - 0.002), V3(0, 0, 1), [[0, 0.012], [2 * UD + 0.004, 0.012]], 4, "pin");
  const lowest = Math.min(...outline.map(([x, y]) => rot(x, y, 0).y));
  // lower tie bars: the dropped end of the bed has come to rest on them
  box(frame, -0.29, 0.29, lowest - 0.07, lowest, UD, UD + 0.030, "bar");
  box(frame, -0.29, 0.29, lowest - 0.07, lowest, -UD - 0.030, -UD, "bar");

  // ---------------- the remaining bed pin ----------------
  const pin = mesh("bed pin");
  turned(pin, V3(UX, PIN_Y, -0.098), V3(0, 0, 1), [[0, PIN_R], [0.188, PIN_R]], 6, "pin", { cap0: true });
  turned(pin, V3(UX, PIN_Y, 0.090), V3(0, 0, 1), [[0, 0.029], [0.024, 0.029]], 8, "pin", { cap0: true, cap1: true });

  // ---------------- ram ----------------
  const ram = mesh("ram");
  const DOWN = V3(0, -1, 0);
  turned(ram, V3(0, 1.466, 0), DOWN, [[0, 0.080], [0.036, 0.080], [0.041, 0.068], [0.246, 0.068]], 14, "ram", { cap1: true });
  turned(ram, V3(0, 1.220, 0), DOWN, [[0, 0.043], [0.034, 0.043]], 10, "gland", { cap1: true });
  turned(ram, V3(0, 1.186, 0), DOWN, [[0, 0.027], [0.106, 0.027]], 8, "piston");
  turned(ram, V3(0, 1.082, 0), DOWN, [[0, 0.047], [0.036, 0.047]], 10, "gland", { cap0: true, cap1: true });

  // ---------------- pump ----------------
  const pump = mesh("pump");
  const px = 0.326;
  prism(pump, [[0.28, 0.985], [0.372, 0.985], [0.372, 1.055], [0.28, 1.055]], (x, y, z) => V3(x, y, z), -0.046, 0.046, "iron", { skip: [3] });
  turned(pump, V3(px, 1.055, 0), V3(0, 1, 0), [[0, 0.043], [0.140, 0.043], [0.158, 0.028]], 10, "iron", { cap1: true });
  turned(pump, V3(px, 1.213, 0), V3(0, 1, 0), [[0, 0.011], [0.048, 0.011]], 4, "pin");

  // ---------------- gauge, glass broken ----------------
  const gauge = mesh("gauge");
  const GC = V3(px, 1.318, -0.014), GR = 0.064, GI = 0.054, Z = V3(0, 0, 1);
  turned(gauge, GC, Z, [[0, GR], [0.046, GR]], 12, "black", { cap0: true });
  turned(gauge, GC, Z, [[0.046, GR], [0.030, GI]], 12, "rim", { inward: true });
  const dial = (ctx, W, H) => {
    ctx.save(); ctx.translate(W * 500, H * 500); ctx.scale(1.1, 1.1);
    ctx.strokeStyle = ctx.fillStyle = "#2c2925"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const ang = v => Math.PI * (0.75 + 1.5 * v / 20);
    for (let v = 0; v <= 20; v++) {
      const a = ang(v), big = v % 5 === 0;
      ctx.lineWidth = big ? 2.2 : 1;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 43, Math.sin(a) * 43);
      ctx.lineTo(Math.cos(a) * (big ? 35 : 39), Math.sin(a) * (big ? 35 : 39)); ctx.stroke();
      if (big) { ctx.font = "bold 10px Arial, sans-serif"; ctx.fillText(String(v), Math.cos(a) * 26.5, Math.sin(a) * 26.5); }
    }
    ctx.font = "bold 9px Arial, sans-serif"; ctx.fillText("TON", 0, 21);
    ctx.strokeStyle = "#6f3a33"; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-Math.cos(ang(3)) * 8, -Math.sin(ang(3)) * 8);
    ctx.lineTo(Math.cos(ang(3)) * 36, Math.sin(ang(3)) * 36); ctx.stroke();
    ctx.fillStyle = "#3d3c3a"; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill();
    // hairline cracks running in from the rim, thinning to nothing
    ctx.fillStyle = "rgba(60,58,52,.75)";
    for (const [x0, y0, x1, y1, x2, y2] of [[36, -33, 18, -14, 13, 2], [36, -33, 14, -30, -4, -20], [-46, 14, -30, 16, -17, 29]]) {
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 + 0.6, y1 + 0.6); ctx.lineTo(x2, y2); ctx.lineTo(x1 - 0.6, y1 - 0.6); ctx.fill();
    }
    ctx.restore();
  };
  const ring = (r, a, z) => V3(GC.x + r * Math.cos(a), GC.y + r * Math.sin(a), z);
  poly(gauge, Array.from({ length: 12 }, (_, i) => ring(GI, i / 12 * Math.PI * 2, GC.z + 0.030)), Z, "dial", { mul: 2.6, overlay: dial });
  // shards of glass still held by the bezel
  const gz = GC.z + 0.043, deg = THREE.MathUtils.degToRad;
  for (const [a0, a1, am, r] of [[30, 90, 68, 0.033], [178, 238, 196, 0.028], [270, 300, 290, 0.040]])
    poly(gauge, [ring(GI, deg(a0), gz), ring(r, deg(am), gz), ring(GI, deg(a1), gz)].reverse(), Z, "glass", { mul: 1.5 });

  // ---------------- hose from pump to ram ----------------
  const hose = mesh("hose");
  const curve = new THREE.CubicBezierCurve3(V3(0.058, 1.405, 0.034), V3(0.15, 1.40, 0.12), V3(0.14, 1.10, 0.13), V3(0.300, 1.112, 0.036));
  tube(hose, [0, 0.18, 0.37, 0.54, 0.68, 0.79, 0.90, 1].map(t => curve.getPoint(t)), 0.012, 4, "rubber");

  // ---------------- lever handle, bent ----------------
  const lever = mesh("lever handle");
  const p0 = V3(0.345, 1.018, 0.040), p1 = V3(0.362, 1.140, 0.125), p2 = V3(0.372, 1.162, 0.156), p3 = V3(0.404, 1.092, 0.280);
  tube(lever, [p0, p1, p2, p3], 0.012, 4, "handle");
  const gd = V3().subVectors(p3, p2).normalize();
  turned(lever, p3.clone().addScaledVector(gd, -0.072), gd, [[0, 0.019], [0.080, 0.019]], 6, "rubber", { cap0: true, cap1: true });

  // ---------------- texture ----------------
  const fits = s => {
    for (const p of patches) {
      const w = Math.ceil(p.w * s * p.mul), h = Math.ceil(p.h * s * p.mul);
      p.s = s * p.mul; p.rot = h > w;
      p.rw = (p.rot ? h : w) + PAD * 2; p.rh = (p.rot ? w : h) + PAD * 2;
      if (p.rw > SIZE) return false;
    }
    const shelves = []; let top = 0;
    for (const p of [...patches].sort((a, b) => b.rh - a.rh || b.rw - a.rw)) {
      let sh = shelves.find(q => q.h >= p.rh && q.x + p.rw <= SIZE);
      if (!sh) { if (top + p.rh > SIZE) return false; sh = { x: 0, y: top, h: p.rh }; shelves.push(sh); top += p.rh; }
      p.x = sh.x; p.y = sh.y; sh.x += p.rw;
    }
    return true;
  };
  let density = 800;
  while (!fits(density)) density *= 0.98;

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#4b5866"; ctx.fillRect(0, 0, SIZE, SIZE);
  const img = ctx.getImageData(0, 0, SIZE, SIZE), D = img.data;

  const BASE = {
    upright: [76, 89, 103], bar: [76, 89, 103], bed: [74, 87, 101], foot: [74, 86, 99],
    pin: [106, 103, 97], piston: [128, 125, 117], gland: [101, 98, 92], ram: [105, 103, 97],
    iron: [82, 79, 74], black: [61, 60, 58], rim: [86, 83, 78], handle: [103, 100, 94],
    rubber: [55, 54, 52], dial: [146, 138, 120], glass: [112, 116, 108],
  };
  const PAINTED = new Set(["upright", "bar", "bed", "foot"]);
  const RUST = [93, 66, 49], RUST2 = [108, 80, 60], OIL = [42, 38, 33];

  function colour(p, a, b, kind) {
    const c = BASE[kind].slice();
    // soft unevenness, and faded paint
    const slow = fbm(p, 5.5) - 0.5;
    const k = 1 + slow * (kind === "dial" ? 0.08 : 0.17);
    c[0] *= k; c[1] *= k; c[2] *= k;
    if (PAINTED.has(kind)) mix(c, [101, 108, 112], smooth(0.5, 0.8, fbm(V3(p.x + 3, p.y, p.z), 3.2)) * 0.28);

    // rust film rising from the floor
    if (PAINTED.has(kind)) {
      const line = 0.085 + (fbm(p, 13) - 0.5) * 0.19 + (noise(p.x * 45, p.y * 14, p.z * 45) - 0.5) * 0.05;
      let r = smooth(line + 0.085, line - 0.025, p.y);
      if (kind === "foot" && p.y < 0.038) {
        const z = Math.abs(p.z) + (fbm(p, 24) - 0.5) * 0.15;
        r = Math.max(smooth(0.19, 0.27, z), smooth(0.13, 0.05, z), smooth(0.024, 0.006, p.y + (fbm(p, 40) - 0.5) * 0.03)) * 0.95;
        r = Math.max(r, smooth(0.45, 0.75, fbm(p, 17)) * 0.8);
      }
      rust(c, p, r);
    }
    // holes in the uprights, rust round each and running a little way down
    if (kind === "upright" && Math.abs(Math.abs(p.z) - UD) < UT + 0.002 && p.z > 0.02 &&
        (p.z > UD - 0.001 || Math.abs(p.x - Math.sign(p.x) * UX) < UW - UT - 0.001)) {
      const sx = Math.sign(p.x), dx = p.x - sx * UX;
      for (let i = 0; i < HOLES.length; i++) {
        const dy = p.y - HOLES[i], d = Math.hypot(dx, dy);
        if (Math.abs(dx) > 0.036 || dy > 0.06 || dy < -0.13) continue;
        const v = hash(i, sx + 5, 3);
        const ragged = HOLE_R + 0.001 + 0.022 * fbm(V3(p.x + i, p.y, p.z), 75) * (0.6 + v * 0.8);
        let r = smooth(ragged + 0.009, ragged - 0.006, d);
        const len = 0.03 + v * v * 0.11;
        if (dy < 0) r = Math.max(r, smooth(0.019, 0.004, Math.abs(dx + (noise(p.y * 60, i, sx) - 0.5) * 0.008)) *
          smooth(len, len * 0.2, -dy) * (0.55 + 0.45 * fbm(p, 90)));
        rust(c, p, r * [0.95, 0.55, 0.9, 1, 0.45, 0.8, 0.6][(i + (sx > 0 ? 3 : 0)) % 7]);
        if (d < HOLE_R + 0.005) {
          // a soft lit lower lip and shaded upper lip, dim inside
          const lip = smooth(HOLE_R + 0.005, HOLE_R + 0.001, d);
          mix(c, dy < 0 ? [146, 138, 126] : [38, 36, 34], lip * 0.6 * Math.abs(dy / (d || 1)));
          const hole = smooth(HOLE_R + 0.001, HOLE_R - 0.002, d);
          const inside = [34, 31, 29];
          // the far wall of the bore catches a little light low down
          if (dy < 0) mix(inside, [86, 66, 52], smooth(HOLE_R - 0.009, HOLE_R, d));
          mix(c, inside, hole);
        }
      }
    }
    // oil: a dull film round the gland, fading up the ram and down the piston
    const n = fbm(p, 16) - 0.5;
    if (kind === "ram") mix(c, OIL, smooth(1.37, 1.215, p.y + n * 0.07) * 0.72);
    if (kind === "gland") mix(c, OIL, 0.58 + n * 0.2);
    if (kind === "piston") mix(c, OIL, 0.18 + 0.4 * smooth(1.11, 1.19, p.y + n * 0.04));
    if (kind === "bed") {
      const d = Math.hypot(p.x * 0.85, (p.y - (pivot.y - UX * Math.tan(TILT) + 0.11)) * 1.0);
      mix(c, OIL, smooth(0.14, 0.02, d + n * 0.05) * 0.62);
    }
    return c;
  }
  function rust(c, p, r) {
    if (r <= 0.003) return;
    const col = RUST.slice();
    mix(col, RUST2, smooth(0.3, 0.7, fbm(p, 34)));
    mix(col, [64, 47, 38], smooth(0.62, 0.85, noise(p.x * 230, p.y * 230, p.z * 230)) * 0.7);
    mix(c, col, Math.min(1, r * (0.82 + 0.36 * fbm(p, 55))));
  }

  for (const p of patches) {
    const W = p.rot ? p.rh - PAD * 2 : p.rw - PAD * 2, H = p.rot ? p.rw - PAD * 2 : p.rh - PAD * 2;
    p.Hm = H / p.s; p.Wm = W / p.s;
    for (let j = 0; j < p.rh; j++) for (let i = 0; i < p.rw; i++) {
      const gx = i - PAD + 0.5, gy = j - PAD + 0.5;
      let a = p.rot ? gy / p.s : gx / p.s, b = p.rot ? gx / p.s : p.Hm - gy / p.s;
      a = Math.min(p.w, Math.max(0, a)); b = Math.min(p.h, Math.max(0, b));
      const c = colour(p.at(a, b), a, b, p.kind);
      const X = p.x + i, Y = p.y + j;
      if (X >= SIZE || Y >= SIZE) continue;
      const grain = 1 + (noise(X * 0.6, Y * 0.6, 9) - 0.5) * 0.10 + (hash(X, Y, 1) - 0.5) * 0.035;
      const o = (Y * SIZE + X) * 4;
      D[o] = c[0] * grain; D[o + 1] = c[1] * grain; D[o + 2] = c[2] * grain; D[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  // print (drawn in millimetres)
  for (const p of patches) {
    if (!p.overlay) continue;
    const x0 = p.x + PAD, y0 = p.y + PAD, s = p.s / 1000;
    ctx.save(); ctx.beginPath(); ctx.rect(p.x, p.y, p.rw, p.rh); ctx.clip();
    if (p.rot) ctx.setTransform(0, s, -s, 0, x0 + p.Hm * p.s, y0); else ctx.setTransform(s, 0, 0, s, x0, y0);
    p.overlay(ctx, p.w, p.Hm * 2 - p.h);
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const material = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.72, metalness: 0.22 });

  const group = new THREE.Group(), body = new THREE.Group();
  group.name = "hydraulic press";
  for (const [name, m] of meshes) {
    const uv = [];
    for (const [p, a, b] of m.ref) {
      const gx = p.rot ? b * p.s : a * p.s, gy = p.rot ? a * p.s : (p.Hm - b) * p.s;
      uv.push((p.x + PAD + gx) / SIZE, 1 - (p.y + PAD + gy) / SIZE);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(m.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(m.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const o = new THREE.Mesh(g, material);
    o.name = name; o.castShadow = o.receiveShadow = true;
    body.add(o);
  }
  // centre the footprint on the origin, then turn it a little so the pump side shows
  body.position.x = -0.025;
  group.add(body);
  group.rotation.y = -THREE.MathUtils.degToRad(15);
  return group;
}
