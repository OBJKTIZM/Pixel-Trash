import * as THREE from "three";

// Scissor jack, half raised. Units in the code are millimetres; output is metres.
const CX = -13;                       // middle of the diamond, so the whole box is centred
const YB = 40, YT = 190, YS = 115;     // base pivots, top pivots, screw
const PX = 28, SX = 165;               // pivot offsets from CX
const H = 16;                          // half depth of an arm channel
const WL = 36, WU = 31;                // half width: upper arms nest inside lower
const LIP = 3.5;                       // folded edge thickness

// ---------------------------------------------------------------- texture atlas
const TEX = 1024;
const R = {
  face: (i, back) => ({ x: back ? 512 : 0, y: i * 124, w: 512, h: 124 }),
  web: (i) => ({ x: (i % 2) * 384, y: 496 + Math.floor(i / 2) * 144, w: 384, h: 144 }),
  base: { x: 0, y: 786, w: 384, h: 238 },
  saddle: { x: 768, y: 496, w: 256, h: 288 },
  edge: { x: 384, y: 790, w: 640, h: 48 },
  screw: { x: 384, y: 842, w: 640, h: 72 },
  iron: { x: 384, y: 920, w: 320, h: 100 },   // nut, collar, eye
  pin: { x: 712, y: 920, w: 100, h: 100 },
};

// ---------------------------------------------------------------- noise
const hash = (x, y) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.3 + 17, y * 2.3 + 5) * 0.3 + noise(x * 5.7 + 3, y * 5.7 + 41) * 0.15;
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const mix = (c, d, a) => { for (let i = 0; i < 3; i++) c[i] += (d[i] - c[i]) * a; return c; };

const PAINT = hex("#31302f"), STEEL = hex("#6d6b67"), SCREW = hex("#66645f");
const RUST = hex("#5c4438"), RUST2 = hex("#6f5240"), MUD = hex("#7a6c58"), MUD2 = hex("#655a4b");
const DUST = hex("#8c877d");

// ---------------------------------------------------------------- mesh builder
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function part(name) { return { name, p: [], n: [], uv: [] }; }
function tri(m, pts, uvs, nrm) {
  let n = nrm;
  if (!n) {
    const f = pts[1].clone().sub(pts[0]).cross(pts[2].clone().sub(pts[0])).normalize();
    n = [f, f, f];
  }
  for (let i = 0; i < 3; i++) {
    m.p.push(pts[i].x / 1000, pts[i].y / 1000, pts[i].z / 1000);
    m.n.push(n[i].x, n[i].y, n[i].z);
    m.uv.push(uvs[i][0] / TEX, 1 - uvs[i][1] / TEX);
  }
}
// flat face; `out` says which way it should look
function flat(m, a, b, c, ua, ub, uc, out) {
  const f = b.clone().sub(a).cross(c.clone().sub(a));
  if (f.dot(out) < 0) tri(m, [a, c, b], [ua, uc, ub]);
  else tri(m, [a, b, c], [ua, ub, uc]);
}
function quad(m, pts, uvs, out) {
  flat(m, pts[0], pts[1], pts[2], uvs[0], uvs[1], uvs[2], out);
  flat(m, pts[0], pts[2], pts[3], uvs[0], uvs[2], uvs[3], out);
}
// a region box in uv: s 0..1 along, t 0..1 across
const at = (r, s, t) => [r.x + 2 + s * (r.w - 4), r.y + 2 + t * (r.h - 4)];
const boxUV = (r, s0 = 0, s1 = 1, t0 = 0, t1 = 1) => [at(r, s0, t0), at(r, s1, t0), at(r, s1, t1), at(r, s0, t1)];

// ---------------------------------------------------------------- arms
const arms = [];
const TEETH = { "1": [19, -12], "-1": [3, -28] };   // degrees; the two sides interleave
[[1, 0], [-1, 0], [1, 1], [-1, 1]].forEach(([sx, up], i) => {
  const C = new THREE.Vector2(CX + sx * PX, up ? YT : YB);
  const S = new THREE.Vector2(CX + sx * SX, YS);
  const u = S.clone().sub(C); const L = u.length(); u.normalize();
  const v = new THREE.Vector2(-u.y, u.x);
  const o = v.clone(); if ((o.y > 0) !== !!up) o.negate();          // outward, the web side
  const P = (s, off) => C.clone().addScaledVector(u, s).addScaledVector(o, off);
  const vert = up ? 1 : -1;
  const G = (deg, r) => {
    const a = deg * Math.PI / 180;
    return new THREE.Vector2(C.x - sx * Math.cos(a) * r, C.y + vert * Math.sin(a) * r);
  };
  const bent = up && sx < 0;
  const pts = [], kind = [];
  const add = (p, k) => { pts.push(p); kind.push(k); };   // kind = the edge that starts here
  add(P(L, H), "end");
  add(P(L + 11, H * 0.55), "end");
  add(P(L + 11, -H * 0.55), "end");
  add(P(L, -H), "inner");
  if (bent) add(P(L * 0.52, -H - 9), "inner");
  add(P(0, -H), "tooth");
  const [a, b] = TEETH[sx];
  add(G(b - 5, 31.5), "tooth"); add(G(b + 5, 31.5), "tooth");
  add(G((a + b) / 2, 20), "tooth");
  add(G(a - 5, 31.5), "tooth"); add(G(a + 5, 31.5), "tooth");
  add(P(0, H), "web");
  if (bent) add(P(L * 0.52, H - 9), "web");

  const W = up ? WU : WL;
  const name = `arm ${up ? "upper" : "lower"} ${sx > 0 ? "right" : "left"}`;
  const m = part(name);
  const K = 2.3, S0 = -38, N1 = 28;
  const local = (p) => { const d = p.clone().sub(C); return [d.dot(u), d.dot(v)]; };
  const faceUV = (p, back) => { const r = R.face(i, back); const [s, n] = local(p); return [r.x + (s - S0) * K, r.y + (N1 - n) * K]; };
  const faces = THREE.ShapeUtils.triangulateShape(pts, []);
  for (const z of [W, -W]) {
    for (const f of faces) {
      const q = f.map((k) => V(pts[k].x, pts[k].y, z));
      const t = f.map((k) => faceUV(pts[k], z < 0));
      flat(m, q[0], q[1], q[2], t[0], t[1], t[2], V(0, 0, Math.sign(z)));
    }
  }
  if (i === 0) for (const f of faces) {
    const q = f.map((k) => V(pts[k].x, pts[k].y, W - LIP));
    const t = f.map((k) => faceUV(pts[k], true));
    flat(m, q[0], q[1], q[2], t[0], t[1], t[2], V(0, 0, -1));
  }
  // winding of the outline, to find which way each edge looks
  const ccw = THREE.ShapeUtils.area(pts) > 0 ? 1 : -1;
  const wr = R.web(i), KW = 1.9;
  const webUV = (p, z) => { const s = local(p)[0]; return [wr.x + (s + 24) * KW, wr.y + (37 - z) * KW]; };
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k], q = pts[(k + 1) % pts.length];
    const e = q.clone().sub(p);
    const out = V(e.y * ccw, -e.x * ccw, 0).normalize();
    if (kind[k] === "web") {
      quad(m, [V(p.x, p.y, -W), V(q.x, q.y, -W), V(q.x, q.y, W), V(p.x, p.y, W)],
        [webUV(p, -W), webUV(q, -W), webUV(q, W), webUV(p, W)], out);
    } else {
      // edge strip region: left half worn paint, right half rubbed steel
      const base = kind[k] === "end" ? 0.55 : 0.02;
      const s0 = base + ((k * 0.137 + i * 0.21) % 0.2);
      const s1 = s0 + Math.min(0.24, e.length() / 640);
      for (const z of [W, -W]) {
        const zi = z - Math.sign(z) * LIP;
        quad(m, [V(p.x, p.y, z), V(q.x, q.y, z), V(q.x, q.y, zi), V(p.x, p.y, zi)], boxUV(R.edge, s0, s1), out);
      }
    }
  }
  arms.push({ m, pts, kind, C, S, u, v, o, L, W, i, K, S0, N1, KW, bent });
});

// ---------------------------------------------------------------- pins
const pins = part("pivot pins");
function ring(cx, cy, z, r, n, rot) {
  return Array.from({ length: n }, (_, k) => {
    const a = rot + (k / n) * Math.PI * 2;
    return V(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z);
  });
}
const pinUV = (p, cx, cy) => [R.pin.x + 50 + (p.x - cx) * 4.4, R.pin.y + 50 - (p.y - cy) * 4.4];
function head(cx, cy, z, dir, r, h, n, top) {
  const a = ring(cx, cy, z, r, n, 0.3);
  const U = (p) => pinUV(p, cx, cy);
  if (!top) {
    const tip = V(cx, cy, z + dir * h);
    for (let k = 0; k < n; k++) {
      const p = a[k], q = a[(k + 1) % n];
      const nOf = (w) => V((w.x - cx) / r * 0.6, (w.y - cy) / r * 0.6, dir).normalize();
      const mid = V((p.x + q.x) / 2, (p.y + q.y) / 2, 0);
      const t = dir > 0 ? [p, q, tip] : [q, p, tip];
      tri(pins, t, t.map(U), t.map((w) => w === tip ? V(0, 0, dir).lerp(nOf(mid), 0.2).normalize() : nOf(w)));
    }
  } else {
    const b = ring(cx, cy, z + dir * h, top, n, 0.3);
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n;
      const out = V((a[k].x + a[j].x) / 2 - cx, (a[k].y + a[j].y) / 2 - cy, dir * r * 0.4);
      quad(pins, [a[k], a[j], b[j], b[k]], [a[k], a[j], b[j], b[k]].map(U), out);
    }
    for (let k = 1; k < n - 1; k++) flat(pins, b[0], b[k], b[k + 1], U(b[0]), U(b[k]), U(b[k + 1]), V(0, 0, dir));
  }
}
for (const d of [1, -1]) {
  for (const sx of [1, -1]) {
    head(CX + sx * SX, YS, d * WL, d, 10.5, 5, 6, 7.5);
    head(CX + sx * PX, YB, d * WL, d, 7, 4, 5);
    head(CX + sx * PX, YT, d * WU, d, 7, 4, 5);
  }
}

// ---------------------------------------------------------------- base plate and its lugs
const base = part("base plate");
const baseUV = (x, z) => [R.base.x + 192 + (x - CX) * 1.85, R.base.y + 118 + z * 1.85];
{
  const o = [[-100, 43], [-88, 55], [88, 55], [100, 43], [100, -43], [88, -55], [-88, -55], [-100, -43]].map(([x, z]) => [x + CX, z]);
  const top = 7;
  const c = o.map(([x, z]) => new THREE.Vector2(x, z));
  for (const f of THREE.ShapeUtils.triangulateShape(c, [])) {
    for (const [y, d] of [[top, 1], [0, -1]]) {
      const q = f.map((k) => V(o[k][0], y, o[k][1]));
      const t = f.map((k) => baseUV(o[k][0], o[k][1]));
      flat(base, q[0], q[1], q[2], t[0], t[1], t[2], V(0, d, 0));
    }
  }
  for (let k = 0; k < 8; k++) {
    const [ax, az] = o[k], [bx, bz] = o[(k + 1) % 8];
    const out = V((ax + bx) / 2 - CX, 0, (az + bz) / 2);
    const s = k / 8;
    quad(base, [V(ax, 0, az), V(bx, 0, bz), V(bx, top, bz), V(ax, top, az)], boxUV(R.base, s * 0.9, s * 0.9 + 0.1, 0.9, 0.99), out);
  }
  for (const z of [29, -29]) {
    const q = [V(CX - 62, top, z), V(CX + 62, top, z), V(CX + 42, 47, z), V(CX - 42, 47, z)];
    quad(base, q, q.map((p) => [R.base.x + 192 + (p.x - CX) * 1.85, R.base.y + 236 - p.y * 0.9]), V(0, 0, Math.sign(z)));
  }
}

// ---------------------------------------------------------------- saddle
const saddle = part("saddle");
const sadUV = (x, t) => [R.saddle.x + 128 + (x - CX) * 2.4, R.saddle.y + t];
function prismXY(m, o, z0, z1, uvF, uvEdge) {
  const c = o.map(([x, y]) => new THREE.Vector2(x + CX, y));
  for (const f of THREE.ShapeUtils.triangulateShape(c, [])) {
    for (const [z, d] of [[z1, 1], [z0, -1]]) {
      const q = f.map((k) => V(c[k].x, c[k].y, z));
      const t = f.map((k) => uvF(c[k].x, c[k].y));
      flat(m, q[0], q[1], q[2], t[0], t[1], t[2], V(0, 0, d));
    }
  }
  const ccw = THREE.ShapeUtils.area(c) > 0 ? 1 : -1;
  for (let k = 0; k < c.length; k++) {
    const p = c[k], q = c[(k + 1) % c.length];
    const out = V((q.y - p.y) * ccw, -(q.x - p.x) * ccw, 0);
    quad(m, [V(p.x, p.y, z0), V(q.x, q.y, z0), V(q.x, q.y, z1), V(p.x, p.y, z1)], uvEdge(p, q, z0, z1), out);
  }
}
{
  // cradle plate: rows 0..150 of the saddle region are its top, seen from above
  const x0 = CX - 48, x1 = CX + 48, y0 = 207, y1 = 216, z = 28;
  const top = (x, zz) => sadUV(x, 72 + zz * 2.4);
  const side = (x, y) => sadUV(x, 180 + (230 - y) * 2.4);
  quad(saddle, [V(x0, y1, -z), V(x1, y1, -z), V(x1, y1, z), V(x0, y1, z)], [top(x0, -z), top(x1, -z), top(x1, z), top(x0, z)], V(0, 1, 0));
  quad(saddle, [V(x0, y0, -z), V(x1, y0, -z), V(x1, y0, z), V(x0, y0, z)], boxUV(R.edge, 0.05, 0.25), V(0, -1, 0));
  for (const d of [1, -1]) quad(saddle, [V(x0, y0, d * z), V(x1, y0, d * z), V(x1, y1, d * z), V(x0, y1, d * z)], [side(x0, y0), side(x1, y0), side(x1, y1), side(x0, y1)], V(0, 0, d));
  for (const [x, d] of [[x0, -1], [x1, 1]]) quad(saddle, [V(x, y0, -z), V(x, y0, z), V(x, y1, z), V(x, y1, -z)], boxUV(R.edge, 0.3, 0.45), V(d, 0, 0));
  const edgeUV = (p, q) => boxUV(R.edge, 0.6, 0.6 + Math.min(0.3, p.distanceTo(q) / 300));
  // front lip, split: the right piece has sagged a little
  prismXY(saddle, [[-42, 216], [42, 216], [43, 225.5], [18, 229], [11, 217.5], [5, 230], [-40, 230]], 11, 22, side, edgeUV);
  prismXY(saddle, [[-42, 216], [42, 216], [40, 230], [-40, 230]], -22, -11, side, edgeUV);
  for (const d of [1, -1]) {
    const q = [V(CX - 36, 182, d * 25), V(CX + 36, 182, d * 25), V(CX + 46, 207, d * 25), V(CX - 46, 207, d * 25)];
    quad(saddle, q, q.map((p) => side(p.x, p.y)), V(0, 0, d));
  }
}

// ---------------------------------------------------------------- screw, trunnions, nut, collar, eye
const screw = part("screw");
const screwUV = (x, k, n) => [R.screw.x + 2 + (x + 200) * 1.58, R.screw.y + 4 + (k / n) * (R.screw.h - 8)];
function rodX(m, x0, x1, r, n, uvF) {
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
    const nA = V(0, Math.cos(a0), Math.sin(a0)), nB = V(0, Math.cos(a1), Math.sin(a1));
    const p = (x, nn) => V(x, YS + nn.y * r, nn.z * r);
    const a = p(x0, nA), b = p(x0, nB), c = p(x1, nB), d = p(x1, nA);
    tri(m, [a, b, c], [uvF(x0, k), uvF(x0, k + 1), uvF(x1, k + 1)], [nA, nB, nB]);
    tri(m, [a, c, d], [uvF(x0, k), uvF(x1, k + 1), uvF(x1, k)], [nA, nB, nA]);
  }
}
rodX(screw, CX - SX, CX + SX, 9, 6, (x, k) => screwUV(x, k, 6));
function hexBoss(m, x0, x1, r, end) {
  const rg = (x) => Array.from({ length: 6 }, (_, k) => {
    const a = (k / 6) * Math.PI * 2 + 0.25;
    return V(x, YS + Math.cos(a) * r, Math.sin(a) * r);
  });
  const a = rg(x0), b = rg(x1);
  const U = (p) => [R.iron.x + 60 + p.z * 3.2 + (p.x % 30) * 0.8, R.iron.y + 50 - (p.y - YS) * 2.8];
  for (let k = 0; k < 6; k++) {
    const j = (k + 1) % 6;
    const out = V(0, (a[k].y + a[j].y) / 2 - YS, (a[k].z + a[j].z) / 2);
    quad(m, [a[k], a[j], b[j], b[k]], boxUV(R.iron, 0.4 + k * 0.07, 0.47 + k * 0.07, 0.05, 0.95), out);
  }
  for (const [c, d] of [end < 0 ? [a, -1] : [b, 1]]) for (let k = 1; k < 5; k++) flat(m, c[0], c[k], c[k + 1], U(c[0]), U(c[k]), U(c[k + 1]), V(d, 0, 0));
}
hexBoss(screw, CX - 187, CX - SX - 9, 13.5, -1);
hexBoss(screw, CX + SX + 9, CX + SX + 19, 14, 1);
{
  // eye, a ring facing the front
  const ex = CX + SX + 30.5, Rr = 13, rr = 4.8, N = 8, M = 3;
  const pt = (i, j) => {
    const a = (i / N) * Math.PI * 2, b = (j / M) * Math.PI * 2;
    const c = V(ex + Math.cos(a) * Rr, YS + Math.sin(a) * Rr, 0);
    const n = V(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b));
    return { p: c.addScaledVector(n, rr), n, uv: at(R.iron, (i / N), (j / M)) };
  };
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
    for (const t of [[a, b, c], [a, c, d]]) tri(screw, t.map((q) => q.p), t.map((q) => q.uv), t.map((q) => q.n));
  }
}
const trunnions = part("trunnions");
for (const sx of [1, -1]) {
  const x = CX + sx * SX, x0 = x - 10, x1 = x + 10, y0 = YS - 12, y1 = YS + 12, z = WU;
  const uv = boxUV(R.iron, 0.05, 0.35);
  quad(trunnions, [V(x0, y1, -z), V(x1, y1, -z), V(x1, y1, z), V(x0, y1, z)], uv, V(0, 1, 0));
  quad(trunnions, [V(x0, y0, -z), V(x1, y0, -z), V(x1, y0, z), V(x0, y0, z)], uv, V(0, -1, 0));
  quad(trunnions, [V(x0, y0, -z), V(x0, y0, z), V(x0, y1, z), V(x0, y1, -z)], uv, V(-1, 0, 0));
  quad(trunnions, [V(x1, y0, -z), V(x1, y0, z), V(x1, y1, z), V(x1, y1, -z)], uv, V(1, 0, 0));
}

// ---------------------------------------------------------------- painting
function segDist(px, py, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = Math.min(1, Math.max(0, ((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - a.x - dx * t, py - a.y - dy * t);
}
const PIVOTS = [];
for (const sx of [1, -1]) PIVOTS.push([CX + sx * SX, YS, 23], [CX + sx * PX, YB, 19], [CX + sx * PX, YT, 19]);
// brown film round the pins, ragged, running a little downward
function rustAt(c, x, y, seed, k = 1) {
  let a = 0;
  for (const [px, py, r] of PIVOTS) {
    const dy = y - py;
    const d = Math.hypot((x - px) * (dy < -6 ? 1.35 : 1), dy < 0 ? dy * 0.62 : dy);
    const wob = (fbm(x * 0.11 + seed, y * 0.11) - 0.5) * 24 + (noise(x * 0.5, y * 0.5 + seed) - 0.5) * 5;
    a = Math.max(a, 1 - ss(r * 0.3, r * 1.3, d + wob));
  }
  if (a > 0) {
    const col = mix(RUST.slice(), RUST2, ss(0.35, 0.7, fbm(x * 0.19, y * 0.19 + seed)));
    const pit = ss(0.68, 0.85, noise(x * 0.9 + 9, y * 0.9));
    mix(col, [58, 40, 31], pit * 0.5);
    mix(c, col, Math.min(1, a) * 0.92 * k);
  }
}
function surface(col, x, y, seed) {
  const c = col.slice();
  const soft = 1 + (fbm(x * 0.028 + seed * 3.1, y * 0.028 + seed) - 0.5) * 0.24;
  for (let i = 0; i < 3; i++) c[i] *= soft;
  return c;
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  g.fillStyle = "#31302f"; g.fillRect(0, 0, TEX, TEX);
  const img = g.getImageData(0, 0, TEX, TEX), D = img.data;
  const region = (r, fn) => {
    for (let py = r.y; py < r.y + r.h; py++) for (let px = r.x; px < r.x + r.w; px++) {
      const c = fn(px - r.x + 0.5, py - r.y + 0.5);
      const gr = 1 + (noise(px * 0.55, py * 0.55) - 0.5) * 0.11 + (hash(px, py) - 0.5) * 0.04;
      const k = (py * TEX + px) * 4;
      D[k] = c[0] * gr; D[k + 1] = c[1] * gr; D[k + 2] = c[2] * gr; D[k + 3] = 255;
    }
  };

  for (const A of arms) {
    for (const back of [false, true]) {
      const seed = A.i * 7 + (back ? 3 : 0);
      region(R.face(A.i, back), (px, py) => {
        const s = px / A.K + A.S0, n = A.N1 - py / A.K;
        const x = A.C.x + A.u.x * s + A.v.x * n, y = A.C.y + A.u.y * s + A.v.y * n;
        const c = surface(PAINT, x, y, seed);
        let d = 99, dk = "";
        for (let k = 0; k < A.pts.length; k++) {
          const dd = segDist(x, y, A.pts[k], A.pts[(k + 1) % A.pts.length]);
          if (dd < d) { d = dd; dk = A.kind[k]; }
        }
        // fold and cut edges rubbed through to steel, in stretches
        const stretch = dk === "tooth" ? 0 : ss(0.42, 0.66, fbm(s * 0.035 + seed, dk.length * 3.7));
        const broken = ss(0.3, 0.6, fbm(x * 0.09 + seed, y * 0.09));
        const w = (fbm(x * 0.25, y * 0.25 + seed) - 0.5) * 3.6;
        mix(c, STEEL, (1 - ss(0.5, 2.6, d + w * 0.6)) * stretch * broken * 0.82);
        // a soft light line where the edge turns
        if (dk !== "tooth") mix(c, STEEL, (1 - ss(0.3, 1.4, d)) * 0.16 * broken);
        // pressed stiffening rib along the middle
        const along = ss(34, 40, s) * (1 - ss(A.L - 40, A.L - 34, s));
        const bend = A.bent ? -9 * (1 - Math.min(1, Math.abs(s - A.L * 0.52) / (A.L * (s < A.L * 0.52 ? 0.52 : 0.48)))) : 0;
        const oSign = A.o.dot(A.v);
        const nn = n - oSign * bend;
        mix(c, [12, 12, 12], (1 - ss(0.4, 2.2, Math.abs(nn - 6))) * along * 0.45);
        mix(c, [112, 108, 100], (1 - ss(0.4, 2.0, Math.abs(nn + 6))) * along * 0.3);
        if (A.bent) {   // paint crazed off at the kink, an edge-started patch
          const kd = Math.hypot((s - A.L * 0.52) * 1.7, (nn * oSign + 16) * 0.8);
          const a = 1 - ss(5, 17, kd + (fbm(x * 0.2, y * 0.2) - 0.5) * 14);
          mix(c, STEEL, a * 0.75); mix(c, RUST, a * ss(0.45, 0.7, fbm(x * 0.13 + 4, y * 0.13)) * 0.8);
        }
        rustAt(c, x, y, seed);
        const gx = x - A.C.x, gy = y - A.C.y, gr = Math.hypot(gx, gy);
        if (gx * (A.C.x - CX) < 0 && gr < 34) {
          const face = ss(0.5, 0.8, Math.abs(gx) / (gr + 0.01));
          mix(c, STEEL, ss(20, 25, gr + w * 0.5) * face * (A.C.x > CX ? 0.85 : 0.55));
          mix(c, [24, 22, 20], (1 - ss(0.8, 2.4, Math.abs(gr - 19))) * face * 0.45);
        }
        return c;
      });
    }
    region(R.web(A.i), (px, py) => {
      const s = px / A.KW - 24, z = 37 - py / A.KW;
      const x = A.C.x + A.u.x * s + A.o.x * H, y = A.C.y + A.u.y * s + A.o.y * H;
      const seed = 41 + A.i * 5;
      const c = surface(PAINT, s * 1.3, z * 1.3 + A.i * 90, seed);
      const d = A.W - Math.abs(z);
      const w = (fbm(s * 0.22, z * 0.22 + seed) - 0.5) * 5;
      const stretch = ss(0.4, 0.62, fbm(s * 0.03 + seed, Math.sign(z) * 4.2));
      mix(c, STEEL, (1 - ss(0.4, 3, d + w * 0.6)) * stretch * ss(0.3, 0.6, fbm(s * 0.09 + seed, z * 0.03)) * 0.65);
      mix(c, STEEL, (1 - ss(0.3, 1.4, d)) * 0.14 * ss(0.3, 0.6, noise(s * 0.08, seed)));
      // dust settled along the middle of the fold
      mix(c, DUST, (1 - ss(6, 26, Math.abs(z) + (fbm(s * 0.09, z * 0.09) - 0.5) * 20)) * ss(0.3, 0.75, fbm(s * 0.02 + seed, 2)) * 0.16);
      const endD = Math.min(s + (z * 0.12), A.L - s);
      const a = 1 - ss(8, 30, endD + (fbm(s * 0.13 + seed, z * 0.13) - 0.5) * 26);
      mix(c, mix(RUST.slice(), RUST2, fbm(s * 0.2, z * 0.2)), a * 0.8);
      return c;
    });
  }

  region(R.base, (px, py) => {
    const x = (px - 192) / 1.85, z = (py - 118) / 1.85;
    const c = surface(PAINT, x, z, 77);
    const edge = Math.min(100 - Math.abs(x), 55 - Math.abs(z), (155 - Math.abs(x) - Math.abs(z)) / 1.4);
    const w = (fbm(x * 0.035, z * 0.035 + 8) - 0.5) * 28 + (noise(x * 0.3, z * 0.3) - 0.5) * 6;
    // dried mud: thick at the rim, thinner inward; the lower rows also dress the lugs
    let a = py > 190 ? 0 : 1 - ss(5, 32, edge + w);
    if (py > 190) a = Math.max(a, 1 - ss(8, 24, (236 - py) / 0.9 + (fbm(px * 0.04, py * 0.08) - 0.5) * 16));
    const mud = mix(MUD2.slice(), MUD, ss(0.3, 0.7, fbm(x * 0.09 + 3, z * 0.09)));
    mix(mud, [80, 72, 61], ss(0.68, 0.88, noise(x * 0.6, z * 0.6)) * 0.35);
    mix(c, mud, a);
    mix(c, STEEL, (1 - ss(0.4, 2.4, edge)) * 0.35 * (1 - a));
    return c;
  });

  region(R.saddle, (px, py) => {
    const x = (px - 128) / 2.4;
    const top = py < 150;
    const z = (py - 72) / 2.4, y = 230 - (py - 180) / 2.4;
    const c = surface(PAINT, x, top ? z : y, 91);
    const w = (fbm(px * 0.07, py * 0.07) - 0.5) * 7;
    if (top) {
      // the channel where the car sat: rubbed to steel
      const a = (1 - ss(4, 11, Math.abs(z) + w)) * (1 - ss(30, 48, Math.abs(x) + w * 2));
      mix(c, STEEL, a * 0.75);
      mix(c, STEEL, (1 - ss(0.5, 3.5, 48 - Math.abs(x) + w)) * 0.7);
    } else {
      mix(c, STEEL, (1 - ss(0.5, 3.2, 230 - y + w * 0.6)) * ss(0.3, 0.6, fbm(px * 0.035, 3)) * 0.7);
      mix(c, STEEL, (1 - ss(0.3, 1.6, Math.abs(y - 216))) * 0.35);
      mix(c, [10, 10, 10], (1 - ss(0.3, 1.8, Math.abs(y - 214.3))) * 0.5);
      // hairline running on down from the split
      const t = (217.5 - y) / 9;
      if (t > -0.1 && t < 1) {
        const cx = 11 + t * 4.5 + (noise(y * 0.7, 3) - 0.5) * 2.2;
        const wd = 1.1 * (1 - t);
        mix(c, [8, 7, 6], (1 - ss(wd * 0.4, wd + 0.5, Math.abs(x - cx))) * 0.95);
        mix(c, STEEL, (1 - ss(0.3, 1.2, Math.abs(x - cx - wd - 0.9))) * 0.5 * (1 - t));
      }
      rustAt(c, x + CX, y, 13);
    }
    return c;
  });

  region(R.edge, (px, py) => {
    const c = surface(PAINT, px * 0.6, py, 55);
    if (px < 320) {
      mix(c, STEEL, ss(0.46, 0.7, fbm(px * 0.045, py * 0.05)) * 0.5);
    } else {
      mix(c, STEEL, 0.25 + 0.45 * fbm(px * 0.05, py * 0.08));
      mix(c, RUST, ss(0.52, 0.72, fbm(px * 0.035 + 9, py * 0.07)) * 0.7);
    }
    return c;
  });

  const PITCH = 5;
  region(R.screw, (px, py) => {
    const x = (px - 2) / 1.58 - 200, k = (py - 4) / (R.screw.h - 8);
    const c = surface(SCREW, x, k * 56, 23);
    const ph = (((x / PITCH + k) % 1) + 1) % 1;
    mix(c, [36, 33, 30], (1 - ss(0.12, 0.3, Math.abs(ph - 0.3))) * 0.34);
    mix(c, [138, 133, 124], (1 - ss(0.08, 0.22, Math.abs(ph - 0.66))) * 0.14);
    // rust film all along, heaviest by the joints
    const near = Math.max(0, 1 - Math.min(Math.abs(x - CX - SX), Math.abs(x - CX + SX)) / 70);
    const a = ss(0.4, 0.72, fbm(x * 0.035, k * 2.6 + 4) + near * 0.28);
    mix(c, mix(RUST.slice(), RUST2, fbm(x * 0.12, k * 7)), a * 0.82);
    return c;
  });

  region(R.iron, (px, py) => {
    const c = surface(SCREW, px * 0.4, py * 0.4, 31);
    const a = ss(0.34, 0.66, fbm(px * 0.028 + 2, py * 0.04) + (py / 100 - 0.5) * 0.25);
    mix(c, mix(RUST.slice(), RUST2, fbm(px * 0.1, py * 0.1)), a * 0.85);
    return c;
  });

  region(R.pin, (px, py) => {
    const d = Math.hypot(px - 50, py - 50) / 4.4;
    const c = surface(hex("#55524d"), px * 0.3, py * 0.3, 61);
    const a = ss(2.5, 7.5, d + (fbm(px * 0.07, py * 0.07) - 0.5) * 6 + (py - 50) * 0.04);
    mix(c, mix(RUST.slice(), RUST2, fbm(px * 0.12, py * 0.12)), a * 0.92);
    mix(c, [40, 30, 24], (1 - ss(0.4, 1.6, Math.abs(d - 7))) * 0.3);
    return c;
  });

  g.putImageData(img, 0, 0);

  // stamped rating on the front of the lower right arm
  const A = arms[0];
  const r = R.face(0, false);
  g.save();
  g.translate(r.x + (A.L * 0.52 - A.S0) * A.K, r.y + A.N1 * A.K);
  g.font = "bold 29px Arial, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.letterSpacing = "3px";
  g.fillStyle = "rgba(0,0,0,0.75)"; g.fillText("MAX 1 T", -1.5, -0.5);
  g.fillStyle = "rgba(160,154,140,0.62)"; g.fillText("MAX 1 T", 0.5, 1.5);
  g.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.66, metalness: 0.35, side: THREE.DoubleSide });
  const group = new THREE.Group();
  group.name = "car jack";
  for (const m of [...arms.map((a) => a.m), pins, base, saddle, screw, trunnions]) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(m.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(m.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(m.uv, 2));
    const mesh = new THREE.Mesh(g, mat);
    mesh.name = m.name;
    group.add(mesh);
  }
  return group;
}
