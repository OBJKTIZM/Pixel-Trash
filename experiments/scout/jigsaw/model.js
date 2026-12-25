import * as THREE from "three";

// A junk jigsaw, standing tipped back on the rear edge of its shoe and the
// stub of its blade. Built in millimetres (u = forward, v = up from the sole of
// the shoe, w = sideways) with the printed side at -w, then mirrored in w so
// that side faces +Z.

const PI = Math.PI;
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => a.map((x, i) => lerp(x, b[i], t));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mean = (ps) => ps.reduce((s, p) => [s[0] + p[0] / ps.length, s[1] + p[1] / ps.length, s[2] + p[2] / ps.length], [0, 0, 0]);
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- geometry ----------
class Part {
  constructor(crease = 40) { this.t = []; this.crease = crease; }
  // dir: the way the face should look
  tri(p, uv, dir) {
    const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    if (dot(n, dir) < 0) { p = [p[0], p[2], p[1]]; uv = [uv[0], uv[2], uv[1]]; }
    this.t.push({ p, uv });
  }
  quad(p, uv, dir) {
    this.tri([p[0], p[1], p[2]], [uv[0], uv[1], uv[2]], dir);
    this.tri([p[0], p[2], p[3]], [uv[0], uv[2], uv[3]], dir);
  }
  fan(p, uv, dir) {
    for (let k = 1; k < p.length - 1; k++) this.tri([p[0], p[k], p[k + 1]], [uv[0], uv[k], uv[k + 1]], dir);
  }
  geometry() {
    const faces = this.t.map((f) => {
      const n = cross(sub(f.p[1], f.p[0]), sub(f.p[2], f.p[0]));
      const l = Math.hypot(...n) || 1;
      return n.map((x) => x / l);
    });
    const key = (p) => p.map((x) => Math.round(x * 100)).join(",");
    const at = new Map();
    this.t.forEach((f, i) => f.p.forEach((p, j) => {
      const e1 = sub(f.p[(j + 1) % 3], p), e2 = sub(f.p[(j + 2) % 3], p);
      const ang = Math.acos(Math.max(-1, Math.min(1, dot(e1, e2) / (Math.hypot(...e1) * Math.hypot(...e2) || 1))));
      const k = key(p);
      if (!at.has(k)) at.set(k, []);
      at.get(k).push({ i, ang });
    }));
    const limit = Math.cos((this.crease * PI) / 180);
    const pos = [], nor = [], uvs = [];
    this.t.forEach((f, i) => f.p.forEach((p, j) => {
      const s = [0, 0, 0];
      for (const o of at.get(key(p))) {
        if (dot(faces[i], faces[o.i]) >= limit) for (let c = 0; c < 3; c++) s[c] += faces[o.i][c] * o.ang;
      }
      const l = Math.hypot(...s) || 1;
      pos.push(p[0], p[1], -p[2]); nor.push(s[0] / l, s[1] / l, -s[2] / l);
      uvs.push(f.uv[j][0] / 512, 1 - f.uv[j][1] / 512);
    }));
    // mirroring turns the faces round, so swap two corners back
    for (const [arr, n] of [[pos, 3], [nor, 3], [uvs, 2]]) {
      for (let i = 0; i < arr.length; i += 3 * n) {
        for (let c = 0; c < n; c++) [arr[i + n + c], arr[i + 2 * n + c]] = [arr[i + 2 * n + c], arr[i + n + c]];
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    return g;
  }
}

// a prism from a 2D outline; map(a, b, c) gives [u, v, w], c running across the thickness
function prism(part, outline, c0, c1, map, uvCap, uvWall, skip = []) {
  const pts = outline.map(([a, b]) => new THREE.Vector2(a, b));
  const faces = THREE.ShapeUtils.triangulateShape(pts, []);
  const out = sub(map(0, 0, 1), map(0, 0, 0));
  for (const [c, s] of [[c0, -1], [c1, 1]]) {
    for (const f of faces) {
      part.tri(f.map((i) => map(outline[i][0], outline[i][1], c)), f.map((i) => uvCap(outline[i][0], outline[i][1], c)), out.map((x) => x * s));
    }
  }
  const area = THREE.ShapeUtils.area(pts);
  for (let i = 0; i < outline.length; i++) {
    if (skip.includes(i)) continue;
    const [a, b] = outline[i], [d, e] = outline[(i + 1) % outline.length];
    let na = e - b, nb = -(d - a);
    if (area < 0) { na = -na; nb = -nb; }
    const dir = sub(map(na, nb, 0), map(0, 0, 0));
    part.quad(
      [map(a, b, c0), map(d, e, c0), map(d, e, c1), map(a, b, c1)],
      [uvWall(a, b, c0, 0), uvWall(d, e, c0, 1), uvWall(d, e, c1, 1), uvWall(a, b, c1, 0)],
      dir);
  }
}

// ---------- texture layout (canvas pixels) ----------
const A = { w: 320, h: 282, u0: -130, u1: 102 };           // housing, unrolled
const SW = {
  body: [324, 0, 92, 90], rubber: [422, 0, 88, 90], steel: [324, 96, 92, 92],
  inner: [422, 96, 88, 92], alu: [324, 194, 92, 96], edge: [422, 194, 40, 96],
  wire: [468, 194, 42, 44], blade: [468, 244, 42, 46],
};
const B = { y: 301, h: 98, w: 512 };                        // handle, unrolled
const D = { y: 405, sx: 1.45, sy: 1.4, u0: -84 };           // shoe, plan view
const sw = (name, a = 0.5, b = 0.5) => { const [x, y, w, h] = SW[name]; return [x + 4 + clamp01(a) * (w - 8), y + 4 + clamp01(b) * (h - 8)]; };

// ---------- housing: motor barrel and square nose as one loft ----------
const NS = 14;
const ring = (u, v0, v1, hw, n) => {
  const vc = (v0 + v1) / 2, rv = (v1 - v0) / 2;
  return Array.from({ length: NS }, (_, k) => {
    const t = ((k + 0.5) * 2 * PI) / NS;
    const c = Math.cos(t), s = Math.sin(t);
    return [u, vc + rv * Math.sign(s) * Math.abs(s) ** (2 / n), hw * Math.sign(c) * Math.abs(c) ** (2 / n)];
  });
};
const barrel = ring(0, 22, 94, 33, 2.4);
const snout = ring(36, 20, 105, 34, 5);
// distance round a ring from angle 0, so print is not stretched
const unroll = (r, vc) => {
  const all = [[r[0][2], vc], ...r.map((p) => [p[2], p[1]]), [r[0][2], vc]];
  const d = [0];
  for (let i = 1; i < all.length; i++) d.push(d[i - 1] + Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]));
  const total = d[d.length - 1];
  return d.slice(1, -1).map((x) => x / total);
};
const around = unroll(barrel, 58), aroundNose = unroll(snout, 62.5);
const ax = (u) => ((u - A.u0) / (A.u1 - A.u0)) * A.w;
const ay = (frac) => A.h * frac - 4;              // higher on the tool is higher on the canvas
// canvas y on the upper face for a height v
const sideY = (v, r = barrel, fr = around) => {
  const pts = r.map((p, k) => ({ v: p[1], w: p[2], y: ay(fr[k]) })).filter((p) => p.w < 0).sort((a, b) => a.v - b.v);
  if (v <= pts[0].v) return pts[0].y;
  for (let i = 1; i < pts.length; i++) {
    if (v <= pts[i].v) return lerp(pts[i - 1].y, pts[i].y, (v - pts[i - 1].v) / (pts[i].v - pts[i - 1].v));
  }
  return pts[pts.length - 1].y;
};

function housing(part) {
  const R = [
    ring(-130, 35, 81, 22, 2.4), ring(-106, 22, 94, 34, 2.4), ring(36, 25, 91, 30, 2.4),
    snout, ring(90, 33, 103, 32, 5), ring(101, 40, 95, 27, 5),
  ];
  for (let i = 0; i < R.length - 1; i++) {
    for (let k = 0; k < NS; k++) {
      const j = (k + 1) % NS;
      const p = [R[i][k], R[i][j], R[i + 1][j], R[i + 1][k]];
      const fr = i >= 3 ? aroundNose : around;
      const f0 = fr[k], f1 = j === 0 ? fr[0] + 1 : fr[j];
      let uv = [[ax(p[0][0]), ay(f0)], [ax(p[1][0]), ay(f1)], [ax(p[2][0]), ay(f1)], [ax(p[3][0]), ay(f0)]];
      let dir = sub(mean(p), mean([...R[i], ...R[i + 1]]));
      if (R[i][0][0] === R[i + 1][0][0]) {             // the step up to the nose
        dir = [-1, 0, 0];
        uv = p.map((q) => [ax(36) + (q === p[0] || q === p[1] ? -1 : 3), j === 0 && (q === p[1] || q === p[2]) ? ay(f1) : uv[p.indexOf(q)][1]]);
      }
      part.quad(p, uv, dir);
    }
  }
  const cap = (r, x) => part.fan(r, r.map((q) => sw("body", q[2] / 70 + 0.5, 1 - (q[1] - 20) / 90)), [x, 0, 0]);
  cap(R[0], -1);
  cap(R[R.length - 1], 1);
}

// ---------- D handle ----------
const PATH = [
  [66, 96, 12, 15], [54, 130, 12, 14], [44, 144, 12.5, 14.5], [30, 154, 13, 15], [-10, 163, 15, 17], [-52, 161, 14, 16],
  [-87, 150, 13.5, 15.5], [-113, 127, 14, 16], [-118, 98, 15, 17], [-106, 70, 15, 18],
];
const HS = 10;
const S = PATH.reduce((s, p, i) => (i ? [...s, s[i - 1] + Math.hypot(p[0] - PATH[i - 1][0], p[1] - PATH[i - 1][1])] : [0]), []);
const LEN = S[S.length - 1];
const hx = (s) => (s / LEN) * B.w;
const hy = (deg) => B.y + (deg / 360) * B.h;

function hring(i, inset = 0) {
  const a = PATH[Math.max(0, i - 1)], b = PATH[Math.min(PATH.length - 1, i + 1)];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const tx = (b[0] - a[0]) / l, ty = (b[1] - a[1]) / l;
  const [u, v, rn, rw] = PATH[i];
  return Array.from({ length: HS }, (_, k) => {
    const g = (k * 2 * PI) / HS;
    const c = Math.cos(g) * (rn - inset);
    return [u + ty * c, v - tx * c, Math.sin(g) * (rw - inset)];
  });
}

const HOLE_I = 6, HOLE_K = [6, 7, 8];

function handle(part, inside) {
  const O = PATH.map((_, i) => hring(i));
  const I = PATH.map((_, i) => hring(i, 2.8));
  const axis = (i) => [PATH[i][0], PATH[i][1], 0];
  const uvo = (i, k) => [hx(S[i]), hy((k * 360) / HS)];
  for (let i = 0; i < PATH.length - 1; i++) {
    for (let k = 0; k < HS; k++) {
      if (i === HOLE_I && HOLE_K.includes(k)) continue;
      const j = (k + 1) % HS;
      const p = [O[i][k], O[i][j], O[i + 1][j], O[i + 1][k]];
      part.quad(p, [uvo(i, k), uvo(i, k + 1), uvo(i + 1, k + 1), uvo(i + 1, k)], sub(mean(p), mean([axis(i), axis(i + 1)])));
    }
  }
  // the broken-out piece: ragged edge, 3 mm wall, hollow inside
  const i = HOLE_I;
  const at = (R, f, k) => {                       // f along the segment, k around
    const k0 = Math.floor(k), g = k - k0;
    return mix(mix(R[i][k0 % HS], R[i][(k0 + 1) % HS], g), mix(R[i + 1][k0 % HS], R[i + 1][(k0 + 1) % HS], g), f);
  };
  // boundary loop as [f, k], with a ragged point after most of them
  const loop = [
    [[0, 6], [0.30, 6.45]], [[0, 7], null], [[0, 8], [0.22, 8.4]], [[0, 9], [0.52, 8.55]],
    [[1, 9], [0.80, 8.6]], [[1, 8], null], [[1, 7], [0.68, 6.5]], [[1, 6], [0.46, 6.3]],
  ];
  const mid = at(O, 0.5, 7.5);
  const centre = mean([axis(i), axis(i + 1)]);
  const tanv = sub(axis(i + 1), axis(i));
  for (let n = 0; n < loop.length; n++) {
    const [a, tip] = loop[n], b = loop[(n + 1) % loop.length][0];
    const q = tip || mix(a, b, 0.5);
    if (!tip) {
      const p = [at(O, ...a), at(O, ...b), at(I, ...b), at(I, ...a)];
      part.quad(p, [sw("edge", 0, 0), sw("edge", 0, 1), sw("edge", 1, 1), sw("edge", 1, 0)], sub(mid, mean(p)));
      continue;
    }
    const P = [at(O, ...a), at(O, ...q), at(O, ...b)];
    const Q = [at(I, ...a), at(I, ...q), at(I, ...b)];
    const u2 = (c) => [hx(lerp(S[i], S[i + 1], c[0])), hy(c[1] * 36)];
    part.tri([P[0], P[1], P[2]], [u2(a), u2(q), u2(b)], sub(mid, centre));
    for (let m = 0; m < 2; m++) {
      const p = [P[m], P[m + 1], Q[m + 1], Q[m]];
      part.quad(p, [sw("edge", 0, m / 2), sw("edge", 0, (m + 1) / 2), sw("edge", 1, (m + 1) / 2), sw("edge", 1, m / 2)], sub(mid, mean(p)));
    }
    inside.tri(Q, [sw("inner", 0.2, 0.2), sw("inner", 0.5, 0.5), sw("inner", 0.8, 0.2)], sub(centre, mean(Q)));
  }
  for (let k = 0; k < HS; k++) {
    if (HOLE_K.includes(k)) continue;
    const j = (k + 1) % HS;
    const p = [I[i][k], I[i][j], I[i + 1][j], I[i + 1][k]];
    inside.quad(p, [sw("inner", 0, k / HS), sw("inner", 0, (k + 1) / HS), sw("inner", 1, (k + 1) / HS), sw("inner", 1, k / HS)], sub(centre, mean(p)));
  }
  for (const [r, s] of [[i, 1], [i + 1, -1]]) {
    inside.fan(I[r], I[r].map((_, k) => sw("inner", 0.5 + 0.45 * Math.cos(k * 0.628), 0.5 + 0.45 * Math.sin(k * 0.628))), tanv.map((x) => x * s));
  }
  // a wire left in the hollow
  const tube = (pts, r, uvn) => {
    const rings = pts.map((p) => [0, 1, 2].map((k) => {
      const g = (k * 2 * PI) / 3 + 0.4;
      return [p[0] + r * Math.cos(g) * 0.6, p[1] + r * Math.cos(g) * -0.8, p[2] + r * Math.sin(g)];
    }));
    for (let n = 0; n < pts.length - 1; n++) {
      for (let k = 0; k < 3; k++) {
        const p = [rings[n][k], rings[n][(k + 1) % 3], rings[n + 1][(k + 1) % 3], rings[n + 1][k]];
        inside.quad(p, [sw(uvn, 0, 0), sw(uvn, 1, 0), sw(uvn, 1, 1), sw(uvn, 0, 1)], sub(mean(p), mean([pts[n], pts[n + 1]])));
      }
    }
  };
  const c0 = axis(i), c1 = axis(i + 1);
  tube([[c0[0], c0[1] - 3, -3], [...mix(c0, c1, 0.45).slice(0, 2), -8], [c1[0] + 2, c1[1], 2]], 2.4, "wire");
}

// ---------- shoe, plunger, blade, trigger ----------
const SHOE = [
  [-84, -28], [-74, -37.5], [50, -37.5], [108, -14], [108, -9], [72, -9],
  [72, 9], [108, 9], [108, 14], [50, 37.5], [-74, 37.5], [-84, 28],
];
const shoeUV = (u, w) => [(u - D.u0) * D.sx + 2, D.y + (w + 37.5) * D.sy];

function shoe(part) {
  prism(part, SHOE, 0, 4.5, (u, w, v) => [u, v, w], (u, w) => shoeUV(u, w), (u, w, v) => shoeUV(u, w));
  // the two folded-up sides
  const side = [[-62, 4.5], [46, 4.5], [34, 15], [-52, 15]];
  for (const [w0, w1] of [[-37.5, -34], [34, 37.5]]) {
    prism(part, side, w0, w1, (u, v, w) => [u, v, w],
      (u, v) => sw("steel", (u + 62) / 108, (v - 4) / 12), (u, v, w) => sw("steel", (u + 62) / 108, (w - w0) / 10), [0]);
  }
  // cast foot between shoe and housing
  prism(part, [[-48, 4.5], [62, 4.5], [55, 31], [-38, 31]], -23, 23, (u, v, w) => [u, v, w],
    (u, v) => sw("alu", (u + 48) / 110, (v - 4) / 24), (u, v, w) => sw("alu", (w + 23) / 46, (v - 4) / 24), [0, 2]);
}

function plunger(part) {
  const c = (v, k) => [92 + 5.5 * Math.cos((k * PI) / 4), v, 5.5 * Math.sin((k * PI) / 4)];
  for (let k = 0; k < 8; k++) {
    const p = [c(39, k), c(39, k + 1), c(23, k + 1), c(23, k)];
    part.quad(p, [sw("steel", k / 8, 0.5), sw("steel", (k + 1) / 8, 0.5), sw("steel", (k + 1) / 8, 0.9), sw("steel", k / 8, 0.9)], sub(mean(p), [92, mean(p)[1], 0]));
  }
  prism(part, [[84.5, 17], [100, 17], [100, 26], [84.5, 26]], -6.5, 6.5, (u, v, w) => [u, v, w],
    (u, v) => sw("alu", (u - 84) / 17, (v - 17) / 9), (u, v, w) => sw("alu", (w + 7) / 14, (v - 17) / 9));
}

function blade(part) {
  const t = 1, bk = 86.5, uc = 92, kv = 4;
  const back = (35 * PI) / 180, lean = (15 * PI) / 180;
  const d = [-Math.sin(back) * Math.cos(lean), -Math.cos(back) * Math.cos(lean), -Math.sin(lean)];
  const across = [Math.cos(back), -Math.sin(back), 0];
  const bend = (u, v, w) => {
    if (v > kv) return [u, v, w];
    if (v === kv) return [u, kv - (u - uc) * Math.tan(back / 2), w];    // mitred at the kink
    const s = kv - v;
    return [uc + d[0] * s + across[0] * (u - uc), kv + d[1] * s + across[1] * (u - uc), w + d[2] * s];
  };
  const teeth = [[20, 96.5], [kv, 96.5]];
  for (const [v0, v1] of [[kv, -2.4], [-2.4, -8.8], [-8.8, -15.2], [-15.2, -21.6], [-21.6, -28]]) teeth.push([v0, 98.5], [v1, 94.5]);
  const uv = (u, v) => sw("blade", (u - 85) / 16, (20 - v) / 55);
  const faceDir = (v0, v1, s) => sub(bend(uc, (v0 + v1) / 2, s), bend(uc, (v0 + v1) / 2, 0));
  for (let n = 0; n < teeth.length - 1; n++) {
    const [v0, u0] = teeth[n], [v1, u1] = teeth[n + 1];
    // front edge
    const along = sub(bend(u1, v1, 0), bend(u0, v0, 0));
    const fwd = v0 === v1 ? [-d[0], -d[1], -d[2]] : [1, 0, 0];
    let dir = cross(along, faceDir(v0 - 0.5, v1 - 0.5, 1));
    if (dot(dir, fwd) < 0) dir = dir.map((x) => -x);
    part.quad([bend(u0, v0, -t), bend(u1, v1, -t), bend(u1, v1, t), bend(u0, v0, t)],
      [uv(u0 - 2, v0), uv(u1 - 2, v1), uv(u1, v1), uv(u0, v0)], dir);
    if (v0 === v1) continue;
    const low = v1 === -28 ? -32 : v1;                                // snapped on a slant
    for (const s of [-1, 1]) {
      part.quad([bend(bk, v0, s * t), bend(u0, v0, s * t), bend(u1, v1, s * t), bend(bk, low, s * t)],
        [uv(bk, v0), uv(u0, v0), uv(u1, v1), uv(bk, low)], faceDir(v0 - 0.5, v1 - 0.5, s));
    }
    part.quad([bend(bk, v0, -t), bend(bk, low, -t), bend(bk, low, t), bend(bk, v0, t)],
      [uv(bk, v0), uv(bk, low), uv(bk + 2, low), uv(bk + 2, v0)], across.map((x) => -x));
  }
  part.quad([bend(bk, -32, -t), bend(93.5, -28, -t), bend(93.5, -28, t), bend(bk, -32, t)],
    [uv(bk, -32), uv(93.5, -28), uv(93.5, -26), uv(bk, -30)], d);
}

function trigger(part) {
  const o = [[40, 139], [0, 155], [7, 140], [18, 131], [21, 117], [30, 116], [35, 129]];
  prism(part, o, -6.5, 6.5, (u, v, w) => [u, v, w],
    (u, v) => sw("rubber", (u + 2) / 44, (v - 106) / 50), (u, v, w) => sw("rubber", (w + 7) / 14, (v - 106) / 50), [0]);
}

// ---------- texture ----------
function hash(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
  const sx = f * f * (3 - 2 * f), sy = g * g * (3 - 2 * g);
  return lerp(lerp(hash(i, j), hash(i + 1, j), sx), lerp(hash(i, j + 1), hash(i + 1, j + 1), sx), sy);
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 17, y * 2.3 + 5) * 0.3 + noise(x * 5.1, y * 5.1 + 31) * 0.15;

const GREEN = "#4f5749", STEEL = "#605e5a";

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 512;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  rect(GREEN, 0, 0, 512, 404);
  rect(STEEL, 0, 402, 512, 110);
  const fill = (name, c) => { const [x, y, w, h] = SW[name]; rect(c, x - 2, y - 2, w + 4, h + 4); };
  fill("body", GREEN);
  fill("rubber", "#343433");
  fill("steel", "#585650");
  fill("inner", "#2f302b");
  fill("alu", "#605f59");
  fill("edge", "#636a5c");
  fill("wire", "#69372f");
  fill("blade", "#726f68");

  // fine grain and slow unevenness everywhere
  const img = g.getImageData(0, 0, 512, 512), d = img.data;
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const k = (y * 512 + x) * 4;
      const slow = (fbm(x / 46, y / 46) - 0.5) * 0.17;
      const fine = (noise(x / 1.6, y / 1.6) - 0.5) * 0.085;
      const fade = (fbm(x / 75 + 9, y / 60 + 3) - 0.45) * 14;   // sun-faded patches
      for (let c = 0; c < 3; c++) d[k + c] = d[k + c] * (1 + slow + fine) + Math.max(0, fade) * 0.7;
    }
  }
  g.putImageData(img, 0, 0);

  // a soft film, blended pixel by pixel: alpha(x, y) returns 0..1
  const film = (x0, y0, w, h, col, alpha) => {
    const im = g.getImageData(x0, y0, w, h), p = im.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const a = clamp01(alpha(x0 + x, y0 + y));
        if (a <= 0) continue;
        const k = (y * w + x) * 4;
        const c = typeof col === "function" ? col(x0 + x, y0 + y) : col;
        for (let n = 0; n < 3; n++) p[k + n] = lerp(p[k + n], c[n], a);
      }
    }
    g.putImageData(im, x0, y0);
  };

  // ---- housing print and pressed details ----
  const line = (pts, c, w) => {
    g.strokeStyle = c; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round";
    g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  };
  const DARK = "rgba(20,23,18,0.75)", LIGHT = "rgba(178,184,160,0.34)";
  const groove = (pts, w = 1.8) => {
    line(pts.map(([x, y]) => [x + 1.1, y + 1.1]), LIGHT, w);
    line(pts, DARK, w);
  };
  const P = (u, v) => (u > 36 ? [ax(u), sideY(v, snout, aroundNose)] : [ax(u), sideY(v)]);
  // seams
  groove([[ax(-117), 0], [ax(-117), A.h]], 1.4);
  groove([[ax(33), 0], [ax(33), A.h]], 1.6);
  groove([[ax(87), 0], [ax(87), A.h]], 1.4);
  // cooling slots, both faces
  for (const flip of [0, 1]) {
    for (let n = 0; n < 4; n++) {
      const u = -108 + n * 8.5;
      let a = P(u, 42), b = P(u + 3, 73);
      if (flip) { a = [a[0], (a[1] + 4 + A.h / 2) % A.h - 4]; b = [b[0], (b[1] + 4 + A.h / 2) % A.h - 4]; }
      line([[a[0] + 1.3, a[1] + 1.3], [b[0] + 1.3, b[1] + 1.3]], LIGHT, 4.6);
      line([a, b], "#1d201b", 4.4);
    }
  }
  // rating label, faded paper
  const [lx, ly] = P(-66, 73);
  const lw = 98, lh = 41;
  g.save();
  g.translate(lx, ly);
  g.fillStyle = "#8a846f";
  g.beginPath(); g.roundRect(0, 0, lw, lh, 3); g.fill();
  g.strokeStyle = "rgba(25,26,20,0.45)"; g.lineWidth = 1; g.stroke();
  g.fillStyle = "#2b2a25";
  g.textBaseline = "alphabetic";
  g.font = "bold 16px Arial, sans-serif";
  g.fillText("450 W", 6, 16);
  g.font = "bold 8px Arial, sans-serif";
  g.fillText("No. 5517", 59, 11);
  g.fillText("230 V~ 50 Hz", 6, 26);
  g.fillText("0\u20133000 /min", 6, 36);
  g.beginPath(); g.moveTo(80, 18); g.lineTo(91, 36); g.lineTo(69, 36); g.closePath();
  g.fillStyle = "#7d6b48"; g.fill(); g.strokeStyle = "#2b2a25"; g.lineWidth = 1.4; g.stroke();
  rect("#2b2a25", 79, 24, 2, 6); rect("#2b2a25", 79, 32, 2, 2);
  g.restore();
  film(Math.floor(lx), Math.floor(ly), lw, lh, [128, 122, 104], (x, y) => smooth(0.42, 0.8, fbm(x / 17, y / 13)) * 0.45);

  // orbit lever on the nose
  g.save();
  g.translate(...P(63, 48));
  g.scale(1, 0.76);
  g.fillStyle = LIGHT; g.beginPath(); g.arc(1.2, 1.4, 10.5, 0, 2 * PI); g.fill();
  g.fillStyle = "#2b2e29"; g.beginPath(); g.arc(0, 0, 10, 0, 2 * PI); g.fill();
  line([[0, 0], [15, -7]], "rgba(10,10,8,0.7)", 8);
  line([[0, -1.5], [15, -8.5]], "#5d5f59", 5.5);
  g.fillStyle = "#6a6b63"; g.beginPath(); g.arc(0, -1, 4, 0, 2 * PI); g.fill();
  g.fillStyle = "#bab6a0"; g.font = "bold 11px Arial, sans-serif"; g.textAlign = "center";
  ["0", "1", "2", "3"].forEach((t, i) => g.fillText(t, -16 + i * 11, -16));
  g.restore();
  // gear cover outline and screws
  groove([P(44, 66), P(46, 82), P(80, 82), P(81, 66), P(44, 66)], 1.6);
  const screw = (u, v, turn) => {
    const [x, y] = P(u, v);
    g.fillStyle = LIGHT; g.beginPath(); g.arc(x + 1.2, y + 1.2, 5.6, 0, 2 * PI); g.fill();
    g.fillStyle = "#22251f"; g.beginPath(); g.arc(x, y, 5.4, 0, 2 * PI); g.fill();
    g.fillStyle = "#6a6963"; g.beginPath(); g.arc(x, y, 3.5, 0, 2 * PI); g.fill();
    const c = Math.cos(turn) * 3, s = Math.sin(turn) * 3;
    line([[x - c, y - s], [x + c, y + s]], "#252520", 1.3);
    line([[x + s, y - c], [x - s, y + c]], "#252520", 1.3);
  };
  screw(-82, 37, 0.3); screw(17, 75, 1.1); screw(52, 74, 0.7); screw(82, 47, 0.2);
  // long pressed line along the barrel
  groove([P(-64, 80), P(26, 80)], 2);
  // front face of the nose: two screws and a cover line
  {
    const [x, y] = sw("body", 0.5, 0.5);
    groove([[x - 22, y - 26], [x + 22, y - 26], [x + 22, y + 24], [x - 22, y + 24], [x - 22, y - 26]], 1.5);
  }

  // ---- handle: dark grip insert ----
  const s0 = S[3] - 8, s1 = S[6] - 2;
  for (const [a0, a1] of [[-4, 112], [248, 364]]) {
    rect("#3a3b39", hx(s0), hy(a0), hx(s1) - hx(s0), hy(a1) - hy(a0));
  }
  for (const [a, dirn] of [[112, 1], [248, -1]]) {
    line([[hx(s0), hy(a)], [hx(s1), hy(a)]], "rgba(12,13,10,0.7)", 1.6);
    line([[hx(s0), hy(a) + dirn * 1.6], [hx(s1), hy(a) + dirn * 1.6]], LIGHT, 1.2);
  }
  for (const s of [s0, s1]) groove([[hx(s), hy(0)], [hx(s), hy(112)]]), groove([[hx(s), hy(248)], [hx(s), hy(360)]]);
  for (let n = 0; n < 6; n++) {
    const x = hx(lerp(S[3] + 10, S[5] + 2, n / 5));
    for (const [a0, a1] of [[256, 318], [2, 40], [322, 356]]) {
      line([[x, hy(a0)], [x, hy(a1)]], "rgba(14,14,12,0.65)", 2.6);
      line([[x + 2.2, hy(a0)], [x + 2.2, hy(a1)]], "rgba(160,162,150,0.26)", 1.4);
    }
  }
  film(0, B.y - 1, 512, B.h + 2, [112, 114, 104], (x, y) => (x > hx(s0) && x < hx(s1) ? (fbm(x / 20, y / 16) - 0.45) * 0.4 : 0));
  // shell seam down the middle of the handle
  groove([[0, hy(180)], [512, hy(180)]], 1.2);

  // ---- grime round the trigger ----
  const sT = S[3] - 10;
  const pxmm = B.w / LEN;
  film(0, B.y - 1, 260, B.h + 2, [38, 33, 24], (x, y) => {
    const deg = ((y - B.y) / B.h) * 360;
    const ds = x / pxmm - sT, da = (deg - 222) * 0.24;
    const r = Math.hypot(ds / 1.35, da) + (fbm(x / 14, y / 12) - 0.5) * 10;
    return smooth(42, 8, r) * 0.82;
  });
  film(SW.rubber[0] - 2, 0, 90, 92, [78, 68, 50], (x, y) => smooth(0.3, 0.8, fbm(x / 30, y / 30)) * 0.45);

  // ---- rust on the shoe, spreading from its slot ----
  const rustCol = (x, y) => mix([80, 64, 52], [101, 84, 68], clamp01((fbm(x / 13 + 4, y / 13) - 0.3) * 2.2));
  film(0, D.y - 3, 280, 512 - D.y + 3, rustCol, (x, y) => {
    const u = (x - 2) / D.sx + D.u0, w = (y - D.y) / D.sy - 37.5;
    const du = Math.max(72 - u, 0), dw = Math.max(Math.abs(w) - 9, 0);
    const r = Math.hypot(du * 0.62, dw) + (fbm(x / 15, y / 15) - 0.5) * 30 + (noise(x / 4, y / 4) - 0.5) * 6;
    const thin = (fbm(x / 34 + 2, y / 30) - 0.5) * 0.25;
    return smooth(44, 10, r) * (0.93 + thin) * (0.9 + 0.2 * noise(x / 2.2, y / 2.2));
  });
  film(0, D.y - 3, 280, 512 - D.y + 3, [64, 51, 42], (x, y) => {
    const u = (x - 2) / D.sx + D.u0, w = (y - D.y) / D.sy - 37.5;
    const near = smooth(42, 8, Math.hypot(Math.max(72 - u, 0) * 0.62, Math.max(Math.abs(w) - 9, 0)));
    return near * smooth(0.68, 0.85, noise(x / 2.4, y / 2.4)) * 0.45;
  });
  // the slot and front lip are the thick of it; a pale worn edge round the plate
  line([shoeUV(-82, -28), shoeUV(-74, -36.6), shoeUV(40, -36.6)], "rgba(160,157,148,0.35)", 1.6);
  // folded sides catch a little of the same rust at their front ends
  film(SW.steel[0] - 2, SW.steel[1] - 2, SW.steel[2] + 4, 36, rustCol,
    (x, y) => smooth(0.45, 1.0, (x - SW.steel[0]) / SW.steel[2] + (fbm(x / 9, y / 9) - 0.5) * 0.8) * 0.8);

  // thin pale dust, thicker low on the sides
  film(0, 0, A.w, A.h, [138, 136, 124], (x, y) => smooth(0.45, 0.85, fbm(x / 52 + 3, y / 34 + 8)) * 0.14);
  film(0, D.y, 130, 512 - D.y, [132, 130, 120], (x, y) => smooth(0.4, 0.85, fbm(x / 40, y / 28)) * 0.2);

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- assembly ----------
export default function make() {
  const map = paint();
  const plastic = new THREE.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0 });
  const steel = new THREE.MeshStandardMaterial({ map, roughness: 0.64, metalness: 0.3 });

  const body = new Part(40), grip = new Part(50), hollow = new Part(40);
  housing(body);
  handle(grip, hollow);
  const sh = new Part(32), pl = new Part(50), bl = new Part(30), tr = new Part(42);
  shoe(sh); plunger(pl); blade(bl); trigger(tr);

  const group = new THREE.Group();
  group.name = "jigsaw";
  const add = (name, parts, mat) => {
    const geos = parts.map((p) => p.geometry());
    const g = new THREE.BufferGeometry();
    for (const [key, size] of [["position", 3], ["normal", 3], ["uv", 2]]) {
      const arr = geos.flatMap((x) => Array.from(x.attributes[key].array));
      g.setAttribute(key, new THREE.Float32BufferAttribute(arr, size));
    }
    const m = new THREE.Mesh(g, mat);
    m.name = name;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  };
  add("body", [body, grip, hollow], plastic);
  add("trigger", [tr], plastic);
  add("shoe", [sh], steel);
  add("plunger", [pl], steel);
  add("blade", [bl], steel);

  // tip it back until the rear edge of the shoe and the blade stub both touch
  for (const m of group.children) m.geometry.scale(0.001, 0.001, 0.001);
  const bladeMesh = group.getObjectByName("blade"), shoeMesh = group.getObjectByName("shoe");
  const lowest = (mesh, a) => {
    const p = mesh.geometry.attributes.position;
    let low = Infinity;
    for (let i = 0; i < p.count; i++) low = Math.min(low, p.getX(i) * Math.sin(a) + p.getY(i) * Math.cos(a));
    return low;
  };
  let lo = 0, hi = 0.3;
  for (let n = 0; n < 30; n++) {
    const a = (lo + hi) / 2;
    if (lowest(bladeMesh, a) < lowest(shoeMesh, a)) lo = a; else hi = a;
  }
  for (const m of group.children) {
    m.geometry.rotateZ(lo);
    m.geometry.rotateY((-15 * PI) / 180);
  }
  const box = new THREE.Box3();
  for (const m of group.children) { m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); }
  const c = box.getCenter(new THREE.Vector3());
  for (const m of group.children) {
    m.geometry.translate(-c.x, -box.min.y, -c.z);
    m.geometry.computeBoundingBox();
    m.geometry.computeBoundingSphere();
  }
  return group;
}
