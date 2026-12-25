import * as THREE from "three";

// A small London-pattern anvil, 460 x 250 x 180 mm. Horn to +X, heel to -X, front to +Z.
// All geometry is written in millimetres and scaled down at the end.

const V = (x, y, z) => [x, y, z];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const faceN = (t) => norm(cross(sub(t[1], t[0]), sub(t[2], t[0])));

const SQ = { x: -176, z: 0, h: 13, depth: 30 };      // hardie hole
const RD = { x: -207, z: -9, r: 8.5, depth: 24 };    // pritchel hole

function build() {
  const tris = [];
  const add = (a, b, c, g) => tris.push({ p: [a, b, c], g });
  const quad = (a, b, c, d, g) => { add(a, b, c, g); add(a, c, d, g); };

  // a flat polygon (with holes), wound to face n
  function poly(pts, holes, to2d, n, g) {
    const v2 = (p) => new THREE.Vector2(...to2d(p));
    const all = pts.concat(...holes);
    const idx = THREE.ShapeUtils.triangulateShape(pts.map(v2), holes.map((h) => h.map(v2)));
    for (const [i, j, k] of idx) {
      const t = [all[i], all[j], all[k]];
      if (dot(faceN(t), n) < 0) add(t[0], t[2], t[1], g); else add(t[0], t[1], t[2], g);
    }
  }

  // join two loops; both run round the axis by increasing angle
  function loft(A, B, ang, axisAt, g) {
    const order = (L) => {
      // the angle is taken round each loop's own middle
      const ys = L.map((p) => p[1]), mid = (Math.max(...ys) + Math.min(...ys)) / 2;
      const turn = (p) => ang(p, mid);
      const o = L.slice().sort((a, b) => turn(a) - turn(b));
      return { o, a: o.map(turn) };
    };
    const a = order(A), b = order(B), na = A.length, nb = B.length;
    const out = [];
    let i = 0, j = 0;
    while (i < na || j < nb) {
      const nextA = i < na ? (i + 1 < na ? a.a[i + 1] : a.a[0] + Math.PI * 2) : 1e9;
      const nextB = j < nb ? (j + 1 < nb ? b.a[j + 1] : b.a[0] + Math.PI * 2) : 1e9;
      if (nextA < nextB) { out.push([a.o[i % na], a.o[(i + 1) % na], b.o[j % nb]]); i++; }
      else { out.push([a.o[i % na], b.o[(j + 1) % nb], b.o[j % nb]]); j++; }
    }
    let s = 0;
    for (const t of out) {
      const c = [0, 1, 2].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3);
      s += dot(cross(sub(t[1], t[0]), sub(t[2], t[0])), sub(c, axisAt(c)));
    }
    for (const t of out) if (s < 0) add(t[0], t[2], t[1], g); else add(t[0], t[1], t[2], g);
  }

  // ---------- the face block ----------
  const F = (x, y) => V(x, y, 50), Bk = (x, y) => V(x, y, -50);
  const bottom = [[-230, 207], [-168, 199], [-112, 184], [-70, 162]];
  const J2 = [46, 162], HR = [60, 167];

  // chip out of the front edge of the face
  const T = [V(-66, 250, 45), V(-53, 250, 37), V(-35, 250, 31), V(-19, 250, 36), V(-6, 250, 45)];
  const S = [F(-66, 245), F(-52, 234), F(-36, 228), F(-20, 235), F(-6, 245)];
  const M = [V(-52, 239.5, 41), V(-35.5, 235.5, 37.5), V(-19.5, 240, 41)];

  const sideF = [...bottom.map((p) => F(...p)), F(...J2), F(...HR), F(60, 229), F(25, 229), F(25, 245),
    S[4], S[3], S[2], S[1], S[0], F(-230, 245)];
  poly(sideF, [], (p) => [p[0], p[1]], [0, 0, 1], "flat");
  const sideB = [...bottom.map((p) => Bk(...p)), Bk(...J2), Bk(...HR), Bk(60, 229), Bk(25, 229), Bk(25, 245), Bk(-230, 245)];
  poly(sideB, [], (p) => [p[0], p[1]], [0, 0, -1], "flat");

  // face top with its two holes
  const sq = [V(SQ.x - SQ.h, 250, SQ.z - SQ.h), V(SQ.x + SQ.h, 250, SQ.z - SQ.h), V(SQ.x + SQ.h, 250, SQ.z + SQ.h), V(SQ.x - SQ.h, 250, SQ.z + SQ.h)];
  const rd = [];
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * Math.PI / 4;
    rd.push(V(RD.x + Math.cos(a) * RD.r, 250, RD.z + Math.sin(a) * RD.r));
  }
  poly([V(-230, 250, 45), ...T, V(25, 250, 45), V(25, 250, -45), V(-230, 250, -45)], [sq, rd], (p) => [p[0], p[2]], [0, 1, 0], "flat");
  for (let i = 0; i < 4; i++) {
    const a = sq[i], b = sq[(i + 1) % 4];
    const a2 = V(a[0], 250 - SQ.depth, a[2]), b2 = V(b[0], 250 - SQ.depth, b[2]);
    quad(a, a2, b2, b, "hole");
  }
  const low = sq.map((p) => V(p[0], 250 - SQ.depth, p[2]));
  quad(low[0], low[3], low[2], low[1], "hole");
  const deep = V(RD.x, 250 - RD.depth, RD.z);
  for (let i = 0; i < 8; i++) add(rd[(i + 1) % 8], rd[i], deep, "hole");

  // front chamfer, with the chip scooped out of it
  quad(F(-230, 245), S[0], T[0], V(-230, 250, 45), "flat");
  quad(S[4], F(25, 245), V(25, 250, 45), T[4], "flat");
  const mid = [S[0], ...M, S[4]];
  add(S[0], S[1], M[0], "chip");
  quad(S[1], S[2], M[1], M[0], "chip");
  quad(S[2], S[3], M[2], M[1], "chip");
  add(S[3], S[4], M[2], "chip");
  for (let i = 0; i < 4; i++) quad(mid[i], mid[i + 1], T[i + 1], T[i], "chip");
  // back chamfer
  quad(Bk(25, 245), Bk(-230, 245), V(-230, 250, -45), V(25, 250, -45), "flat");

  // heel end, riser, step
  poly([F(-230, 207), F(-230, 245), V(-230, 250, 45), V(-230, 250, -45), Bk(-230, 245), Bk(-230, 207)], [], (p) => [p[2], p[1]], [-1, 0, 0], "flat");
  poly([F(25, 245), V(25, 250, 45), V(25, 250, -45), Bk(25, 245), Bk(25, 229), V(25, 234, -45), V(25, 234, 45), F(25, 229)], [], (p) => [p[2], p[1]], [1, 0, 0], "flat");
  quad(V(25, 234, 45), V(60, 234, 45), V(60, 234, -45), V(25, 234, -45), "flat");
  quad(F(25, 229), F(60, 229), V(60, 234, 45), V(25, 234, 45), "flat");
  quad(Bk(60, 229), Bk(25, 229), V(25, 234, -45), V(60, 234, -45), "flat");

  // underside of the heel and of the horn root
  for (let i = 0; i < 3; i++) quad(F(...bottom[i]), Bk(...bottom[i]), Bk(...bottom[i + 1]), F(...bottom[i + 1]), "under");
  quad(F(...J2), Bk(...J2), Bk(...HR), F(...HR), "flat");

  // ---------- horn ----------
  const ring = (x, hw, top, bot) => {
    const yc = (top + bot) / 2, ry = (top - bot) / 2, L = [];
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, c = Math.cos(a), s = Math.sin(a);
      L.push(V(x, yc + ry * s, hw * c));
    }
    return L;
  };
  const end = [F(60, 167), F(60, 229), V(60, 234, 45), V(60, 234, -45), Bk(60, 229), Bk(60, 167)];
  // x, half width, top, underside
  const rings = [[78, 42.5, 233.6, 169], [108, 37.5, 233.2, 174], [139, 30.5, 232.6, 182.5],
    [170, 22.5, 232, 193], [199, 15, 231.4, 204.5], [224, 7.5, 230.5, 216]].map((r) => ring(...r));
  const hang = (p, mid) => Math.atan2(p[2], p[1] - mid);
  loft(end, rings[0], hang, (c) => V(c[0], 202, 0), "horn");
  for (let k = 0; k + 1 < rings.length; k++) {
    const P = rings[k], Q = rings[k + 1];
    for (let i = 0; i < 12; i++) quad(P[i], Q[i], Q[(i + 1) % 12], P[(i + 1) % 12], "horn");
  }
  const tip = V(230, 223.5, 0);
  const last = rings[rings.length - 1];
  for (let i = 0; i < 12; i++) add(last[i], tip, last[(i + 1) % 12], "horn");

  // ---------- body, waist, feet ----------
  const oct = (y, hx, hz, c) => [V(hx, y, hz - c), V(hx - c, y, hz), V(-hx + c, y, hz), V(-hx, y, hz - c),
    V(-hx, y, -hz + c), V(-hx + c, y, -hz), V(hx - c, y, -hz), V(hx, y, -hz + c)];
  const top = [F(...J2), F(-70, 162), Bk(-70, 162), Bk(...J2)];
  const shift = (L, d) => L.map((p) => V(p[0] + d, p[1], p[2]));
  const A = shift(oct(136, 53, 38, 17), -10), B = shift(oct(96, 50, 35, 16), -9), C = shift(oct(52, 73, 51, 23), -4);
  const vang = (p) => Math.atan2(p[2], p[0]);
  const vaxis = (c) => V(0, c[1], 0);
  loft(top, A, vang, vaxis, "waist");
  loft(A, B, vang, vaxis, "waist");
  loft(B, C, vang, vaxis, "waist");

  // foot outline: ground loop G and the top of the feet's edge U
  const G = [], U = [];
  const put = (g, u) => { G.push(g); U.push(u); };
  const sym = (p, sx, sz) => V(p[0] * sx, p[1], p[2] * sz);
  const corner = [V(117, 0, 90), V(108, 21, 81)];
  const toeL = [V(81, 0, 88), V(80, 21, 79)];
  const archL = [V(45, 23, 68), V(48, 41, 61)];
  const toeE = [V(116, 0, 60), V(108, 21, 55)];
  const archE = [V(101, 17, 0), V(94, 34, 0)];
  const at = (pair, sx, sz) => put(sym(pair[0], sx, sz), sym(pair[1], sx, sz));
  at(archE, 1, 1);
  // the broken tip: front foot under the horn
  put(V(113, 0, 50), V(105, 25, 47));
  put(V(96, 0, 62), V(90, 35, 58));
  put(V(84, 0, 87), V(81, 24, 79));
  const broken = [G.length - 3, G.length - 2];
  at(archL, 1, 1);
  at(archL, -1, 1); at(toeL, -1, 1); at(corner, -1, 1); at(toeE, -1, 1);
  at(archE, -1, 1);
  at(toeE, -1, -1); at(corner, -1, -1); at(toeL, -1, -1); at(archL, -1, -1);
  at(archL, 1, -1); at(toeL, 1, -1); at(corner, 1, -1); at(toeE, 1, -1);

  loft(C, U, vang, vaxis, "foot");
  for (let i = 0; i < G.length; i++) {
    const j = (i + 1) % G.length;
    const g = broken.includes(i) ? "break" : "rim";
    // increasing angle runs from +X towards +Z
    quad(U[i], U[j], G[j], G[i], g);
  }
  poly(G, [], (p) => [p[0], p[2]], [0, -1, 0], "base");
  return tris;
}

// ---------- normals ----------
const SMOOTH = { flat: 1, under: 30, horn: 62, waist: 50, foot: 42, rim: 40, chip: 55, hole: 1, break: 1, base: 1 };
function normals(tris) {
  const key = (p, g) => g + "|" + p.map((v) => v.toFixed(2)).join(",");
  const map = new Map();
  for (const t of tris) {
    const n = cross(sub(t.p[1], t.p[0]), sub(t.p[2], t.p[0]));
    t.n = norm(n);
    t.p.forEach((p, i) => {
      const k = key(p, t.g);
      if (!map.has(k)) map.set(k, []);
      // weight by the corner angle, so fans do not skew the shading
      const a = norm(sub(t.p[(i + 1) % 3], p)), b = norm(sub(t.p[(i + 2) % 3], p));
      map.get(k).push({ n: t.n, w: Math.acos(Math.max(-1, Math.min(1, dot(a, b)))) });
    });
  }
  for (const t of tris) {
    const lim = Math.cos(SMOOTH[t.g] * Math.PI / 180) - 1e-4;
    t.vn = t.p.map((p) => {
      const s = [0, 0, 0];
      for (const m of map.get(key(p, t.g))) if (dot(m.n, t.n) >= lim) for (let k = 0; k < 3; k++) s[k] += m.n[k] * m.w;
      return norm(s);
    });
  }
}

// ---------- unwrap: flat charts, packed in shelves ----------
function unwrap(tris, size) {
  const key = (p) => p.map((v) => v.toFixed(2)).join(",");
  const edges = new Map();
  tris.forEach((t, i) => {
    for (let k = 0; k < 3; k++) {
      const e = [key(t.p[k]), key(t.p[(k + 1) % 3])].sort().join("/");
      if (!edges.has(e)) edges.set(e, []);
      edges.get(e).push(i);
    }
  });
  const near = tris.map(() => []);
  for (const l of edges.values()) for (const a of l) for (const b of l) if (a !== b) near[a].push(b);

  const area = (t) => Math.hypot(...cross(sub(t.p[1], t.p[0]), sub(t.p[2], t.p[0])));
  const seeds = tris.map((_, i) => i).sort((a, b) => area(tris[b]) - area(tris[a]));
  const done = new Array(tris.length).fill(false);
  const charts = [];
  for (const s of seeds) {
    if (done[s]) continue;
    const n = tris[s].n;
    const up = Math.abs(n[1]) > 0.8 ? [0, 0, -1] : [0, 1, 0];
    const U = norm(cross(up, n)), W = cross(n, U);
    const list = [s];
    done[s] = true;
    for (let q = 0; q < list.length; q++)
      for (const j of near[list[q]])
        if (!done[j] && dot(tris[j].n, n) > 0.64) { done[j] = true; list.push(j); }
    let u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9;
    for (const i of list) for (const p of tris[i].p) {
      const u = dot(p, U), v = dot(p, W);
      u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v);
    }
    charts.push({ list, U, W, u0, v0, w: u1 - u0, h: v1 - v0 });
  }
  const pad = 5;
  charts.sort((a, b) => b.h - a.h);
  const fits = (s) => {
    // skyline packing
    const sky = new Int32Array(size);
    for (const c of charts) {
      const w = Math.ceil(c.w * s) + pad * 2, h = Math.ceil(c.h * s) + pad * 2;
      if (w > size) return false;
      let bx = -1, by = 1e9;
      for (let x = 0; x + w <= size; x += 4) {
        let y = 0;
        for (let i = x; i < x + w && y < by; i++) y = Math.max(y, sky[i]);
        if (y < by) { by = y; bx = x; }
      }
      if (by + h > size) return false;
      sky.fill(by + h, bx, bx + w);
      c.x = bx + pad; c.y = by + pad;
    }
    return true;
  };
  let lo = 0.3, hi = 4;
  for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (fits(m)) lo = m; else hi = m; }
  fits(lo);
  for (const c of charts) for (const i of c.list) {
    const t = tris[i];
    t.U = c.U; t.W = c.W;
    // pixel places; canvas y runs down
    t.px = t.p.map((p) => [c.x + (dot(p, c.U) - c.u0) * lo, c.y + (c.h - (dot(p, c.W) - c.v0)) * lo]);
  }
}

// ---------- paint ----------
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi;
  fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy); fz *= fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), fx), L(c(0, 1, 0), c(1, 1, 0), fx), fy),
    L(L(c(0, 0, 1), c(1, 0, 1), fx), L(c(0, 1, 1), c(1, 1, 1), fx), fy), fz);
}
const nz = (p, s, o = 0) => noise(p[0] / s + o, p[1] / s + o * 1.7, p[2] / s + o * 2.3) - 0.5;
const clamp = (v) => Math.max(0, Math.min(1, v));
const sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

const IRON = hex(0x4a4741), STEEL = hex(0x85827b), RUST = hex(0x604838), RUST2 = hex(0x564237),
  RUSTL = hex(0x685040), DIM = hex(0x262320), BREAK = hex(0x6e6860);

// hammer dents round the root of the horn: x, z, length, width, turn, depth
const DENTS = [
  [72, 14, 12, 7, 0.5, 1], [83, -5, 13, 9, -0.3, 0.9], [90, 4, 9, 6, 0.9, 0.7], [99, 15, 10, 6, -0.7, 0.8],
  [70, -23, 10, 6, 1.2, 0.7], [106, -12, 9, 5, 0.3, 0.7], [87, 27, 8, 5, -0.2, 0.6], [118, 3, 8, 5, 1.0, 0.5],
  [46, 9, 10, 6, -0.9, 0.55],
];
function dentAt(p) {
  // measured in plan, on the upper side only
  if (p[1] < 205 || p[0] < 28 || p[0] > 130) return 0;
  let h = 0;
  for (const [x, z, a, b, r, d] of DENTS) {
    const dx = p[0] - x, dz = p[2] - z, c = Math.cos(r), s = Math.sin(r);
    const q = Math.hypot((dx * c + dz * s) / a, (dz * c - dx * s) / b);
    if (q < 1) h = Math.min(h, -d * (1 - q * q));
  }
  return h;
}

function stampMask() {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const g = c.getContext("2d");
  g.filter = "blur(1.6px)";
  g.fillStyle = "#fff";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.font = "bold 62px Georgia, serif";
  g.fillText("0 · 2 · 6", 128, 66);
  const d = g.getImageData(0, 0, 256, 128).data;
  // front side of the body: 80 x 40 mm, under the step
  const at = (x, y) => {
    const u = (x + 54) / 80 * 256, v = (222 - y) / 40 * 128;
    if (u < 0 || v < 0 || u >= 255 || v >= 127) return 0;
    const i = u | 0, j = v | 0, fu = u - i, fv = v - j;
    const s = (a, b) => d[(b * 256 + a) * 4 + 3] / 255;
    return (s(i, j) * (1 - fu) + s(i + 1, j) * fu) * (1 - fv) + (s(i, j + 1) * (1 - fu) + s(i + 1, j + 1) * fu) * fv;
  };
  return at;
}

function paint(tris, size) {
  const stamp = stampMask();
  const col = document.createElement("canvas"), nrm = document.createElement("canvas");
  col.width = col.height = nrm.width = nrm.height = size;
  const cg = col.getContext("2d"), ng = nrm.getContext("2d");
  const ci = cg.createImageData(size, size), ni = ng.createImageData(size, size);
  const set = new Uint8Array(size * size);

  // height for the normal map, in mm
  const height = (p, t) => {
    let h = 0;
    if (t.g !== "hole") h += dentAt(p) * 1.4;
    if (t.n[2] > 0.99 && p[2] > 49) h -= stamp(p[0], p[1]) * 0.9;
    h += nz(p, 7, 3) * 0.18 + nz(p, 2.6, 9) * 0.07;
    if (t.g === "break") h += nz(p, 9, 21) * 1.2 + nz(p, 3.5, 4) * 0.25;
    return h;
  };

  function colour(p, t) {
    const x = p[0], y = p[1], z = p[2], n = t.n;
    const grain = nz(p, 1.9, 1) * 0.11 + nz(p, 3.6, 5) * 0.05;
    const slow = nz(p, 75, 2) * 0.13 + nz(p, 28, 7) * 0.07;
    let c = IRON.slice();

    // rust: one soft film over the feet and up into the waist, ragged at the top
    const ragged = nz(p, 34, 11) * 46 + nz(p, 13, 13) * 22 + nz(p, 5, 15) * 9;
    let rust = sm(162, 58, y + ragged * 0.8);
    rust *= 0.74 + 0.26 * clamp(0.5 + nz(p, 22, 17) * 2.2);
    rust = Math.max(rust, sm(42, 8, y + ragged * 0.4) * 0.96);
    if (t.g === "base") rust = 0.6 + nz(p, 40, 4) * 0.4;
    if (rust > 0.001) {
      let r = mix(RUST, RUST2, sm(-0.18, 0.22, nz(p, 19, 19)));
      r = mix(r, RUSTL, sm(0.02, 0.3, nz(p, 9, 23)) * 0.75);
      const pit = sm(0.2, 0.34, nz(p, 3.2, 29));
      r = mix(r, [58, 44, 35], pit * 0.4);
      c = mix(c, r, rust * 0.95);
    }

    // shade gathered under the overhang and in the arches
    if (y < 164 && y > 118 && t.g === "waist") c = mix(c, [45, 42, 39], sm(132, 163, y) * 0.3);

    // the working face, rubbed to worn steel
    const wob = nz(p, 17, 31) * 7 + nz(p, 5, 33) * 3;
    let steel = 0;
    const onFace = n[1] > 0.93 && y > 232 && t.g === "flat";
    if (onFace) {
      const xEnd = x > 25.5 ? 60 : 25;
      const edge = Math.min(45 - Math.abs(z), x + 230, xEnd - x);
      steel = 0.5 + 0.5 * sm(-1, 13, edge + wob);
      if (x > 24.5) steel *= 0.86 + 0.14 * sm(0, 10, x - 25 + wob);
    } else if (n[1] > 0.4 && y > 240 && t.g === "flat") {
      steel = 0.42 + nz(p, 9, 35) * 0.3;
    } else if (t.g === "flat" && n[1] > 0.4 && y > 228) {
      steel = 0.3 + nz(p, 9, 35) * 0.3;
    }
    if (t.g === "horn") {
      // along the top of the horn, fading down its flanks
      const depth = 231.5 - y + Math.abs(z) * 0.4;
      steel = sm(19, 1, depth + wob * 1.2) * 0.9;
    }
    if (steel > 0) {
      // long faint rubbing along the face
      const run = noise(x / 46, z / 2.4, 4.5) - 0.5;
      const cloud = nz(p, 36, 37) * 0.09 + nz(p, 13, 38) * 0.05;
      const s = STEEL.map((v) => v * (0.985 + run * 0.09 + cloud));
      c = mix(c, s, clamp(steel));
    }

    if (t.g === "chip") c = mix(c, [112, 108, 101], 0.5 + nz(p, 8, 41) * 0.3);

    // shallow dents: darker on one wall, lighter on the other
    const d = dentAt(p);
    if (d < 0 && t.g !== "hole") {
      const dx = dentAt([x + 1.6, y, z + 1.6]) - dentAt([x - 1.6, y, z - 1.6]);
      const s = 1 + d * 0.08 + dx * 0.18;
      c = c.map((v) => v * s);
    }

    // stamped weight on the front
    if (n[2] > 0.99 && z > 49) {
      const m = stamp(x, y);
      const lip = stamp(x, y + 1.3) - stamp(x, y - 1.3);
      const worn = 0.75 + nz(p, 14, 43) * 0.8;
      c = mix(c, [44, 41, 37], clamp(m * 0.6 * worn));
      c = c.map((v) => v * (1 - clamp(Math.abs(lip)) * 0.0 + Math.max(-0.3, Math.min(0.3, lip * 0.34))));
    }

    // soft worn light along the long edges of the block
    if (t.g === "flat" && Math.abs(n[2]) > 0.7 && y > 236 && n[1] < 0.4) c = mix(c, STEEL, sm(241, 245, y + wob * 0.4) * 0.45);

    // rims of the holes, then their dim insides
    if (onFace) {
      const q = Math.max(Math.abs(x - SQ.x), Math.abs(z - SQ.z)) - SQ.h;
      const r = Math.hypot(x - RD.x, z - RD.z) - RD.r;
      const e = Math.min(q, r);
      c = mix(c, [58, 54, 49], sm(2.6, 0.2, e + nz(p, 3, 45) * 1.2) * 0.6);
      c = mix(c, [146, 142, 133], sm(1.2, 2.6, e) * sm(5.5, 3, e) * 0.3);
    }
    if (t.g === "hole") c = mix([62, 56, 49], DIM, sm(249, 238, y));

    if (t.g === "break") {
      c = mix(c, BREAK, 0.82);
      c = c.map((v) => v * (1 + nz(p, 6, 47) * 0.2 + nz(p, 2.4, 49) * 0.1));
    }

    const g = 1 + grain + slow;
    return c.map((v) => v * g);
  }

  const e = 0.7;
  for (const t of tris) {
    const [a, b, c] = t.px;
    const det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(det) < 1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), x1 = Math.min(size - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), y1 = Math.min(size - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
    // directions of the map's axes on this triangle
    const onPlane = (v) => norm(sub(v, t.n.map((k) => k * dot(v, t.n))));
    const du = onPlane(t.U), dv = onPlane(t.W);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const qx = x + 0.5 - a[0], qy = y + 0.5 - a[1];
      const l1 = (qx * (c[1] - a[1]) - (c[0] - a[0]) * qy) / det;
      const l2 = ((b[0] - a[0]) * qy - qx * (b[1] - a[1])) / det;
      const l0 = 1 - l1 - l2;
      if (l0 < -0.002 || l1 < -0.002 || l2 < -0.002) continue;
      const p = [0, 1, 2].map((k) => t.p[0][k] * l0 + t.p[1][k] * l1 + t.p[2][k] * l2);
      const i = y * size + x;
      const rgb = colour(p, t);
      ci.data.set([rgb[0], rgb[1], rgb[2], 255], i * 4);
      const step = (d, s) => [p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s];
      const hu = (height(step(du, e), t) - height(step(du, -e), t)) / (2 * e);
      const hv = (height(step(dv, e), t) - height(step(dv, -e), t)) / (2 * e);
      const n = norm([-hu, -hv, 1]);
      ni.data.set([n[0] * 127.5 + 127.5, n[1] * 127.5 + 127.5, n[2] * 127.5 + 127.5, 255], i * 4);
      set[i] = 1;
    }
  }

  // bleed the edges outwards so no seam shows in the mip maps
  let todo = [];
  for (let i = 0; i < size * size; i++) if (set[i]) todo.push(i);
  for (let pass = 0; pass < 7; pass++) {
    const next = [];
    for (const i of todo) {
      const x = i % size;
      for (const j of [x > 0 ? i - 1 : -1, x < size - 1 ? i + 1 : -1, i - size, i + size]) {
        if (j < 0 || j >= size * size || set[j]) continue;
        set[j] = 1;
        ci.data.copyWithin(j * 4, i * 4, i * 4 + 4);
        ni.data.copyWithin(j * 4, i * 4, i * 4 + 4);
        next.push(j);
      }
    }
    todo = next;
  }
  for (let i = 0; i < size * size; i++) if (!set[i]) {
    ci.data.set([...IRON, 255], i * 4);
    ni.data.set([128, 128, 255, 255], i * 4);
  }
  cg.putImageData(ci, 0, 0);
  ng.putImageData(ni, 0, 0);
  return [col, nrm];
}

export default function make() {
  const size = 1024;
  const tris = build();
  normals(tris);
  unwrap(tris, size);
  const [col, nrm] = paint(tris, size);

  const pos = [], nor = [], uv = [];
  for (const t of tris) for (let i = 0; i < 3; i++) {
    pos.push(t.p[i][0] / 1000, t.p[i][1] / 1000, t.p[i][2] / 1000);
    nor.push(...t.vn[i]);
    uv.push(t.px[i][0] / size, 1 - t.px[i][1] / size);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));

  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nrm);
  normalMap.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({ map, normalMap, roughness: 0.66, metalness: 0.32 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "anvil";
  const group = new THREE.Group();
  group.name = "anvil";
  group.add(mesh);
  return group;
}
