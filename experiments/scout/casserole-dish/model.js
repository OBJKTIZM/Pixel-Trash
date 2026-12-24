import * as THREE from "three";

// Oval stoneware casserole, lid broken in two. Built in millimetres, scaled to metres at the end.

const N = 20;                 // points round the oval
const POW = 2.3;              // a touch fuller than a true ellipse
const RIM_A = 135, RIM_B = 105, RIM_Y = 90;
const RAW_BREAK = [194, 177, 148];
let SEAM = [];                // the break across the lid, in plan

// ---------- oval ----------
const spow = (c) => Math.sign(c) * Math.pow(Math.abs(c), 2 / POW);
const ang = (i) => (i / N) * Math.PI * 2;
const oval = (t, a, b, y) => [a * spow(Math.cos(t)), y, b * spow(Math.sin(t))];
const ring = (inset, y) => Array.from({ length: N }, (_, i) => oval(ang(i), RIM_A - inset, RIM_B - inset, y));

// ---------- vectors ----------
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => mul(a, 1 / (len(a) || 1));
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (e0, e1, v) => { const t = clamp((v - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

// ---------- triangles ----------
// A triangle: { p: positions, q: where it is painted, uv: canvas px, g: smoothing group, s: surface }
function tri(list, g, s, pts, uvs, out, paint) {
  let p = pts, uv = uvs, q = paint || pts;
  const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
  if (dot(n, out) < 0) { p = [p[0], p[2], p[1]]; uv = [uv[0], uv[2], uv[1]]; q = [q[0], q[2], q[1]]; }
  list.push({ p, q, uv, g, s });
}

// ---------- dish ----------
function arcTable() {
  const M = 720, t = [0];
  let prev = oval(0, RIM_A, RIM_B, 0);
  for (let i = 1; i <= M; i++) {
    const p = oval((i / M) * Math.PI * 2, RIM_A, RIM_B, 0);
    t.push(t[i - 1] + len(sub(p, prev)));
    prev = p;
  }
  return (theta) => t[Math.round((theta / (Math.PI * 2)) * M)];
}

function buildDish() {
  const tris = [];
  const arc = arcTable();
  const half = arc(Math.PI);
  const outer = [ring(34, 0), ring(12, 11), ring(2.5, 40), ring(0, RIM_Y)];
  const rimIn = ring(9, RIM_Y);
  const floor = ring(17, 16);

  const profile = (rows) => {
    const v = [0];
    for (let k = 1; k < rows.length; k++) v.push(v[k - 1] + len(sub(rows[k][0], rows[k - 1][0])));
    return v;
  };
  const vo = profile(outer);
  const inner = [outer[3], rimIn, floor];
  const vi = profile(inner);

  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N;
    const front = i < N / 2;
    const u = (k) => (arc(ang(k)) - (front ? 0 : half)) / half;
    const u0 = u(i), u1 = u(i + 1);
    const radial = norm([Math.cos((ang(i) + ang(i + 1)) / 2), 0, Math.sin((ang(i) + ang(i + 1)) / 2)]);

    // outside wall
    const rect = front ? [0, 0, 512, 128] : [0, 128, 512, 128];
    const oUV = (uu, k) => [rect[0] + 2 + uu * (rect[2] - 4), rect[1] + rect[3] - 2 - (vo[k] / vo[3]) * (rect[3] - 4)];
    for (let k = 0; k < 3; k++) {
      const a = outer[k][i], b = outer[k][j], c = outer[k + 1][j], d = outer[k + 1][i];
      const hint = k === 0 ? [radial[0], -1, radial[2]] : radial;
      tri(tris, "out", "out", [a, b, c], [oUV(u0, k), oUV(u1, k), oUV(u1, k + 1)], hint);
      tri(tris, "out", "out", [a, c, d], [oUV(u0, k), oUV(u1, k + 1), oUV(u0, k + 1)], hint);
    }

    // rim top and inside wall
    const ir = front ? [264, 308, 248, 52] : [0, 256, 512, 52];
    const iUV = (uu, k) => [ir[0] + 2 + uu * (ir[2] - 4), ir[1] + 2 + (vi[k] / vi[2]) * (ir[3] - 4)];
    for (let k = 0; k < 2; k++) {
      const a = inner[k][i], b = inner[k][j], c = inner[k + 1][j], d = inner[k + 1][i];
      const g = k === 0 ? "rim" : "in";
      const hint = k === 0 ? [0, 1, 0] : mul(radial, -1);
      tri(tris, g, g, [a, b, c], [iUV(u0, k), iUV(u1, k), iUV(u1, k + 1)], hint);
      tri(tris, g, g, [a, c, d], [iUV(u0, k), iUV(u1, k + 1), iUV(u0, k + 1)], hint);
    }
  }

  // flat floor and foot
  const planar = (cx, cy, s) => (p) => [cx + p[0] * s, cy + p[2] * s];
  const fUV = planar(363, 488, 0.25), bUV = planar(298, 488, 0.3);
  for (let i = 1; i < N - 1; i++) {
    const f = [floor[0], floor[i], floor[i + 1]];
    tri(tris, "floor", "floor", f, f.map(fUV), [0, 1, 0]);
    const b = [outer[0][0], outer[0][i], outer[0][i + 1]];
    tri(tris, "base", "base", b, b.map(bUV), [0, -1, 0]);
  }

  // two lug handles: rounded tabs that flare into the wall (their wall ends sit inside it)
  const planTop = [[123, -40], [143, -29], [151.5, -13], [151.5, 13], [143, 29], [123, 40]];
  const planMid = [[122, -46], [147, -32], [155, -14], [155, 14], [147, 32], [122, 46]];
  const planLow = [[122, -40], [141, -28], [149, -12], [149, 12], [141, 28], [122, 40]];
  for (const side of [1, -1]) {
    const m = (p) => [p[0] * side, p[1], p[2] * side];
    const top = planTop.map(([x, z]) => [x, 85 - smooth(125, 152, x) * 1, z]);
    const mid = planMid.map(([x, z]) => [x, 77, z]);
    const low = planLow.map(([x, z]) => [x, 64 + smooth(125, 150, x) * 6, z]);
    const g = "lug" + side;
    const topUV = (p) => [396 + ((p[2] + 48) / 96) * 50, 485 + ((p[0] - 122) / 34) * 22];
    const lowUV = (p) => [450 + ((p[2] + 48) / 96) * 50, 485 + ((p[0] - 122) / 34) * 22];
    const put = (pts, uvs, out) => tri(tris, g, "lug", pts.map(m), uvs, m(out), pts);
    for (let k = 1; k < 5; k++) {
      const t = [top[0], top[k], top[k + 1]], l = [low[0], low[k], low[k + 1]];
      put(t, t.map(topUV), [0, 1, 0]);
      put(l, l.map(lowUV), [0, -1, 0]);
    }
    for (let k = 0; k < 5; k++) {
      const out = [(mid[k][0] + mid[k + 1][0]) / 2 - 130, 0, (mid[k][2] + mid[k + 1][2]) / 2];
      const u0 = 392 + (k / 5) * 88, u1 = 392 + ((k + 1) / 5) * 88;
      [[top, mid, 495, 502, 0.7], [mid, low, 502, 509, -0.7]].forEach(([hi, lo, x0, x1, tilt]) => {
        const o = [out[0], tilt * len(out), out[2]];
        put([hi[k], hi[k + 1], lo[k + 1]], [[x0, u0], [x0, u1], [x1, u1]], o);
        put([hi[k], lo[k + 1], lo[k]], [[x0, u0], [x1, u1], [x1, u0]], o);
      });
    }
  }
  return { tris, floor, rimIn };
}

// ---------- lid ----------
const LA = 131, LB = 101, EDGE_Y = RIM_Y + 9;
const radiusOf = (x, z) => Math.pow(Math.pow(Math.abs(x) / LA, POW) + Math.pow(Math.abs(z) / LB, POW), 1 / POW);
const topY = (r) => (r > 0.66 ? lerp(113, EDGE_Y, (r - 0.66) / 0.34) : lerp(120, 113, r / 0.66));
const underY = (x, z) => RIM_Y + 20 * Math.max(0, 1 - radiusOf(x, z) ** 2);

// triangles for an outline in plan view, with some points inside it
function triangulate(outline, inner) {
  const pts = [...outline, ...inner];
  const area = (a, b, c) => (pts[b][0] - pts[a][0]) * (pts[c][2] - pts[a][2]) - (pts[b][2] - pts[a][2]) * (pts[c][0] - pts[a][0]);
  const n = outline.length;
  let turn = 0;
  for (let i = 0; i < n; i++) turn += outline[i][0] * outline[(i + 1) % n][2] - outline[(i + 1) % n][0] * outline[i][2];
  const sgn = Math.sign(turn);
  const within = (p, a, b, c) => [area(a, b, p), area(b, c, p), area(c, a, p)].every((v) => v * sgn > -1e-6);
  const left = outline.map((_, i) => i), out = [];
  while (left.length > 3) {
    let done = false;
    for (let k = 0; k < left.length && !done; k++) {
      const a = left[(k + left.length - 1) % left.length], b = left[k], c = left[(k + 1) % left.length];
      if (area(a, b, c) * sgn <= 1e-6 || left.some((p) => p !== a && p !== b && p !== c && within(p, a, b, c))) continue;
      out.push([a, b, c]); left.splice(k, 1); done = true;
    }
    if (!done) break;
  }
  out.push(left.slice());
  for (let p = n; p < pts.length; p++) {
    const t = out.findIndex(([a, b, c]) => within(p, a, b, c));
    const [a, b, c] = out[t];
    out.splice(t, 1, [a, b, p], [b, c, p], [c, a, p]);
  }
  // flip inner edges until the triangles are as even as they can be
  const fixed = new Set(outline.map((_, i) => [i, (i + 1) % n].sort((x, y) => x - y).join()));
  const angle = (a, p, b) => Math.acos(clamp(dot(norm([pts[a][0] - pts[p][0], 0, pts[a][2] - pts[p][2]]), norm([pts[b][0] - pts[p][0], 0, pts[b][2] - pts[p][2]])), -1, 1));
  for (let pass = 0; pass < 40; pass++) {
    let changed = false;
    search: for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const shared = out[i].filter((v) => out[j].includes(v));
      if (shared.length !== 2 || fixed.has([...shared].sort((x, y) => x - y).join())) continue;
      const [a, b] = shared, c = out[i].find((v) => !shared.includes(v)), d = out[j].find((v) => !shared.includes(v));
      if (angle(a, c, b) + angle(a, d, b) > Math.PI + 1e-6 && area(c, d, a) * area(c, d, b) < 0) {
        out[i] = [c, d, a]; out[j] = [c, d, b]; changed = true;
        break search;
      }
    }
    if (!changed) break;
  }
  return out.map((t) => t.map((i) => pts[i]));
}

function buildLid() {
  const E = Array.from({ length: N }, (_, i) => oval(ang(i), LA, LB, EDGE_Y));
  const S = Array.from({ length: N }, (_, i) => oval(ang(i), LA * 0.66, LB * 0.66, 113));
  const A = [0, 120, 0];
  const onEdge = (i, x) => {
    const a = E[i], b = E[i + 1], t = (x - a[0]) / (b[0] - a[0]);
    return [x, EDGE_Y, lerp(a[2], b[2], t)];
  };
  const F = onEdge(4, 30), B = onEdge(15, 20);
  const at = (x, z) => [x, topY(radiusOf(x, z)), z];
  const M1 = at(-7, 50), M2 = at(-43, 15), M3 = at(-46, -23);
  const seam = [F, M1, M2, M3, B];
  SEAM = seam.map((p) => [-p[0], p[2]]);
  const pick = (list, from, to) => Array.from({ length: ((to - from + N) % N) + 1 }, (_, k) => list[(from + k) % N]);

  const topUV = (p) => [132 + p[0], 410 + p[2]];
  const underUV = (p) => [329 + p[0] * 0.47, 412 + p[2] * 0.47];
  const low = (p) => [p[0], underY(p[0], p[2]), p[2]];

  function piece(tag, topTris, edgeLoop, underTris, breakOut) {
    const tris = [];
    for (const t of topTris) tri(tris, tag + "top", "lidtop", t, t.map(topUV), [0, 1, 0]);
    for (let k = 0; k < edgeLoop.length - 1; k++) {
      const a = edgeLoop[k], b = edgeLoop[k + 1];
      const al = [a[0], RIM_Y, a[2]], bl = [b[0], RIM_Y, b[2]];
      const out = [a[0] + b[0], 0, (a[2] + b[2]) * 1.6];
      // the edge takes its paint from the outer ring of the top map
      const uv = (p) => { const k2 = p[1] < EDGE_Y - 1 ? 1.0 : 0.95; return [132 + p[0] * k2, 410 + p[2] * k2]; };
      for (const t of [[a, b, bl], [a, bl, al]]) tri(tris, tag + "edge", "lidedge", t, t.map(uv), out);
    }
    for (const t of underTris) {
      const l = t.map(low);
      tri(tris, tag + "under", "lidunder", l, l.map(underUV), [0, -1, 0]);
    }
    // broken face: pale raw body, the same on both halves
    let run = 0;
    const total = seam.slice(1).reduce((n, p, k) => n + len(sub(p, seam[k])), 0);
    for (let k = 0; k < seam.length - 1; k++) {
      const a = seam[k], b = seam[k + 1];
      const u0 = 398 + (run / total) * 110; run += len(sub(b, a));
      const u1 = 398 + (run / total) * 110;
      const al = k === 0 ? [a[0], RIM_Y, a[2]] : low(a);
      const bl = k === seam.length - 2 ? [b[0], RIM_Y, b[2]] : low(b);
      // face away from this half: across the seam, towards the other one
      const across = norm([-(b[2] - a[2]), 0, b[0] - a[0]]);
      const out = dot(across, breakOut) < 0 ? mul(across, -1) : across;
      tri(tris, tag + "br" + k, "break", [a, b, bl], [[u0, 364], [u1, 364], [u1, 384]], out);
      tri(tris, tag + "br" + k + "b", "break", [a, bl, al], [[u0, 364], [u1, 384], [u0, 384]], out);
    }
    return tris;
  }

  // the larger half, still on the rim, keeps the grip
  const bigEdge = [B, ...pick(E, 16, 4), F];
  const bigRim = [...bigEdge, M1, M2, M3];
  const bigTop = triangulate(bigRim, [...pick(S, 15, 4), A]);
  const bigUnder = bigRim.map((p, k) => [[0, 0, 0], p, bigRim[(k + 1) % bigRim.length]]);
  const big = piece("big", bigTop, bigEdge, bigUnder, [-1, 0, 0]);

  const smallEdge = [F, ...pick(E, 5, 15), B];
  const smallRim = [...smallEdge, M3, M2, M1];
  const small = piece("small", triangulate(smallRim, pick(S, 5, 14)), smallEdge, triangulate(smallRim, []), [1, 0, 0]);

  // flat loop grip: a strap arching along the long axis
  const path = [[-35, 114.5], [-26, 136.5], [26, 136.5], [35, 114.5]];
  const W = 15, T = 3.5;
  const off = path.map((p, k) => {
    const dirs = [];
    if (k > 0) dirs.push(norm([p[0] - path[k - 1][0], p[1] - path[k - 1][1], 0]));
    if (k < 3) dirs.push(norm([path[k + 1][0] - p[0], path[k + 1][1] - p[1], 0]));
    const ns = dirs.map((d) => [-d[1], d[0], 0]);
    const n = norm(ns.reduce(add, [0, 0, 0]));
    return mul(n, T / dot(n, ns[0]));
  });
  const corner = (k, up, w) => [path[k][0] + off[k][0] * up, path[k][1] + off[k][1] * up, w * W];
  const run = [0];
  for (let k = 1; k < 4; k++) run.push(run[k - 1] + Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]));
  const faces = [
    ["gt", [1, -1], [1, 1], 390, 32], ["gb", [-1, -1], [-1, 1], 424, 32],
    ["gf", [-1, 1], [1, 1], 458, 10], ["gk", [-1, -1], [1, -1], 470, 10],
  ];
  for (const [g, c0, c1, y0, h] of faces) {
    for (let k = 0; k < 3; k++) {
      const a = corner(k, ...c0), b = corner(k + 1, ...c0), c = corner(k + 1, ...c1), d = corner(k, ...c1);
      const u0 = 397 + (run[k] / run[3]) * 92, u1 = 397 + (run[k + 1] / run[3]) * 92;
      const nk = norm([-(path[k + 1][1] - path[k][1]), path[k + 1][0] - path[k][0], 0]);
      const out = g === "gt" ? nk : g === "gb" ? mul(nk, -1) : [0, 0, g === "gf" ? 1 : -1];
      tri(big, g, "grip", [a, b, c], [[u0, y0 + 1], [u1, y0 + 1], [u1, y0 + h - 1]], out);
      tri(big, g, "grip", [a, c, d], [[u0, y0 + 1], [u1, y0 + h - 1], [u0, y0 + h - 1]], out);
    }
  }
  // turned about so the open end faces right
  const flip = (p) => [-p[0], p[1], p[2]];
  const swap = (a) => [a[0], a[2], a[1]];
  const mirror = (list) => list.map((t) => ({ ...t, p: swap(t.p.map(flip)), q: swap(t.q.map(flip)), uv: swap(t.uv) }));
  const catchAt = (p) => [-p[0], RIM_Y, p[2]];
  return { big: mirror(big), small: mirror(small), corners: [catchAt(F), catchAt(B)] };
}

// ---------- the loose half: turned as it fell, its end on the floor, its broken edge leaning up on the wall ----------
function drop(tris, [f, b]) {
  const mid = mul(add(f, b), 0.5), d = norm(sub(b, f));
  const yaw = -Math.atan2(-d[2], d[0]);                   // its rounded end now points to the front
  const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(1, 0, 0), v = new THREE.Vector3();
  const turn = (tilt) => (p) => {
    v.set(...sub(p, mid)).applyAxisAngle(up, yaw);
    v.x *= 0.95;                                          // a hair narrower, so it clears the wall
    v.applyAxisAngle(side, tilt);
    return [v.x, v.y + 80, v.z - 68];
  };
  const lowest = (tilt) => Math.min(...tris.flatMap((t) => t.p.map(turn(tilt)).map((p) => p[1])));
  let lo = 0, hi = 1.2;
  for (let i = 0; i < 30; i++) {
    const half = (lo + hi) / 2;
    if (lowest(half) > 16.3) lo = half; else hi = half;
  }
  return tris.map((t) => ({ ...t, p: t.p.map(turn(lo)), q: t.p }));
}

// ---------- paint ----------
const hash = (x, y, z, k = 0) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041) ^ Math.imul(k | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
function noise(x, y, z, k = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const h = (a, b, c) => hash(xi + a, yi + b, zi + c, k);
  return lerp(
    lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v),
    lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
const fbm = (p, s, k) => noise(p[0] / s, p[1] / s, p[2] / s, k) * 0.65 + noise(p[0] / s * 2.7, p[1] / s * 2.7, p[2] / s * 2.7, k + 1) * 0.35;

// distance to the nearest cell wall: the crazing net
function crackEdge(p, size) {
  const x = p[0] / size, y = p[1] / size, z = p[2] / size;
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let f1 = 9, f2 = 9;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
    const i = xi + a, j = yi + b, k = zi + c;
    const d = Math.hypot(i + hash(i, j, k, 31) - x, j + hash(i, j, k, 32) - y, k + hash(i, j, k, 33) - z);
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
  }
  return (f2 - f1) * size * 0.5;
}

// burnt-on film: one continuous skin from the rim down, with a few soft runs on one side
function splash(p) {
  const r = radiusOf(p[0], p[2]);
  const onTop = p[1] >= RIM_Y - 0.5;
  const t = Math.atan2(Math.sign(p[2]) * Math.pow(Math.abs(p[2]) / RIM_B, POW / 2), Math.sign(p[0]) * Math.pow(Math.abs(p[0]) / RIM_A, POW / 2));
  const around = (s, k) => noise(Math.cos(t) * s + 7, Math.sin(t) * s + 7, 0.5, k);
  const side = Math.exp(-(((t - 1.0) / 0.75) ** 2));          // the side it boiled over
  const depth = 4 + 11 * smooth(0.25, 0.8, around(2.6, 71)) + 9 * side;
  const strength = clamp(0.32 + 0.75 * smooth(0.2, 0.75, around(1.9, 73)) + 0.35 * side, 0, 0.95);
  const wob = (fbm(p, 9, 75) - 0.5) * 7 + (fbm(p, 3.5, 77) - 0.5) * 2.5;
  const down = (onTop ? Math.max(0, 1 - r) * 120 : RIM_Y - p[1]) + wob;
  let a = strength * smooth(depth * 1.25, -1, down);
  if (!onTop && p[1] > 0) {
    // [angle, half width, lowest point, strength]
    for (const [at, w, end, k] of [[0.86, 10, 26, 0.95], [1.17, 6.5, 47, 0.85], [0.56, 5, 58, 0.75]]) {
      const across = (t - at) * 112 + (noise(p[1] / 17, at * 9, 0, 79) - 0.5) * 5;
      const f = clamp((p[1] - end) / (RIM_Y - end), 0, 1);
      const bead = Math.exp(-(((p[1] - end - 6) / 6) ** 2));
      const wide = w * (0.55 + 0.45 * f * f + 0.25 * bead);
      const run = k * smooth(wide * 1.35, wide * 0.25, Math.abs(across + wob * 0.25)) * smooth(end - 4, end + 7, p[1]) * (0.62 + 0.38 * Math.max(f, bead));
      a = 1 - (1 - a) * (1 - run);
    }
  }
  return a * (0.84 + 0.32 * fbm(p, 7, 81));
}

const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const GLAZE = [214, 207, 188], YELLOWED = [198, 183, 150], BAND = [172, 134, 104], RAW = [168, 148, 120];

function paint(p, surf, v, px, py) {
  let c = GLAZE;
  c = mix(c, YELLOWED, smooth(0.45, 0.75, fbm(p, 48, 3)) * 0.55);
  let shade = 1 + (fbm(p, 34, 7) - 0.5) * 0.1;
  const grain = (hash(px, py, 0, 9) - 0.5) * 0.045 + (noise(px / 2.2, py / 2.2, 0, 13) - 0.5) * 0.05;

  if (surf === "break") {
    c = mix(RAW_BREAK, [152, 130, 101], fbm(p, 9, 17));
    const edge = Math.min(v - 364, 384 - v);
    c = mix(c, [222, 216, 198], smooth(3, 1, edge));
    shade = 1 + (hash(px, py, 1, 19) - 0.5) * 0.14 + (fbm(p, 4, 21) - 0.5) * 0.18;
    return mul(c, shade);
  }
  if (surf === "base") {
    return mul(mix(RAW, [133, 113, 89], fbm(p, 30, 23)), 1 + grain * 1.6);
  }

  if (surf === "out") {
    const b = smooth(47.2, 49, p[1]) * smooth(67.8, 66, p[1]);
    if (b > 0) c = mix(c, mix(BAND, [188, 160, 132], smooth(0.4, 0.8, fbm(p, 26, 27))), b * 0.92);
    // rolled lip painted in
    shade *= 1 - 0.11 * Math.exp(-(((p[1] - 80.5) / 1.6) ** 2)) + 0.07 * Math.exp(-(((p[1] - 85.5) / 2.2) ** 2));
  }
  if (surf === "rim") shade *= 1.035;
  if (surf === "in") shade *= 0.89 - 0.21 * smooth(85, 25, p[1]);
  if (surf === "floor") shade *= 0.66;
  if (surf === "lidunder") shade *= 0.84;
  if (surf === "lidtop") {
    // shallow step where the dome leaves the flange
    const r = radiusOf(p[0], p[2]);
    shade *= 1 - 0.11 * Math.exp(-(((r - 0.855) / 0.016) ** 2)) + 0.065 * Math.exp(-(((r - 0.82) / 0.02) ** 2));
  }

  // glaze knocked off along the break
  if (surf === "lidtop" || surf === "lidedge") {
    let near = 99;
    for (let k = 0; k < SEAM.length - 1; k++) {
      const [ax, az] = SEAM[k], dx = SEAM[k + 1][0] - ax, dz = SEAM[k + 1][1] - az;
      const h = clamp(((p[0] - ax) * dx + (p[2] - az) * dz) / (dx * dx + dz * dz), 0, 1);
      near = Math.min(near, Math.hypot(p[0] - ax - dx * h, p[2] - az - dz * h));
    }
    c = mix(c, RAW_BREAK, smooth(4.6, 2.6, near + (fbm(p, 5, 91) - 0.5) * 3.5));
  }

  // crazing: hairlines barely darker than the glaze, in two patches only
  let patch = 0;
  if (surf === "out") patch = smooth(62, 26, len(sub(p, [-50, 36, 96])) + (fbm(p, 16, 41) - 0.5) * 34);
  if (surf === "lidtop") patch = smooth(48, 18, len(sub(p, [-72, 108, 26])) + (fbm(p, 16, 42) - 0.5) * 30);
  if (patch > 0) {
    const j = (k) => (noise(p[0] / 6, p[1] / 6, p[2] / 6, k) - 0.5) * 5;
    const d = crackEdge([p[0] + j(43), p[1] + j(44), p[2] + j(45)], 8.5);
    const broken = smooth(0.2, 0.55, noise(p[0] / 9, p[1] / 9, p[2] / 9, 46)); // lines thin out and stop
    c = mix(c, [134, 118, 94], smooth(0.56, 0.18, d) * patch * broken * 0.32);
  }

  // foot left unglazed
  if (surf === "out") {
    const f = smooth(6.8, 5.2, p[1] + (fbm(p, 7, 29) - 0.5) * 3);
    c = mix(c, mix(RAW, [140, 119, 94], fbm(p, 20, 30)), f);
  }

  const a = splash(p) * (surf === "in" ? 0.8 : 1);
  if (a > 0.005) {
    let brown = mix([170, 128, 78], [118, 78, 42], smooth(0.2, 0.65, a));
    brown = mix(brown, [78, 49, 28], smooth(0.6, 1.0, a));
    c = mix(c, brown, smooth(0.0, 0.8, a) * 0.9);
  }
  return mul(c, shade + grain);
}

function makeTexture(tris) {
  const S = 512, canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(S, S), done = new Uint8Array(S * S);
  for (let i = 0; i < S * S; i++) img.data.set([206, 198, 178, 255], i * 4);
  for (const t of tris) {
    const [a, b, c] = t.uv;
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 1e-6) continue;
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - 2)), x1 = Math.min(S - 1, Math.ceil(Math.max(a[0], b[0], c[0]) + 2));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - 2)), y1 = Math.min(S - 1, Math.ceil(Math.max(a[1], b[1], c[1]) + 2));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const X = x + 0.5, Y = y + 0.5;
      let w0 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / den;
      let w1 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / den;
      let w2 = 1 - w0 - w1;
      let rank = 2;
      if (w0 < -1e-4 || w1 < -1e-4 || w2 < -1e-4) {
        rank = 1;
        w0 = Math.max(0, w0); w1 = Math.max(0, w1); w2 = Math.max(0, w2);
        const s = w0 + w1 + w2; w0 /= s; w1 /= s; w2 /= s;
        const qx = w0 * a[0] + w1 * b[0] + w2 * c[0], qy = w0 * a[1] + w1 * b[1] + w2 * c[1];
        if (Math.hypot(qx - X, qy - Y) > 2.2) continue;
      }
      const i = y * S + x;
      if (done[i] >= rank) continue;
      done[i] = rank;
      const p = [0, 1, 2].map((k) => w0 * t.q[0][k] + w1 * t.q[1][k] + w2 * t.q[2][k]);
      const col = paint(p, t.s, Y, x, y);
      img.data[i * 4] = col[0]; img.data[i * 4 + 1] = col[1]; img.data[i * 4 + 2] = col[2];
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// ---------- mesh ----------
function toMesh(tris, material, name) {
  const key = (t, p) => t.g + "|" + p.map((v) => v.toFixed(2)).join();
  const sum = new Map();
  for (const t of tris) {
    const n = norm(cross(sub(t.p[1], t.p[0]), sub(t.p[2], t.p[0])));
    for (let k = 0; k < 3; k++) {
      const u = norm(sub(t.p[(k + 1) % 3], t.p[k])), w = norm(sub(t.p[(k + 2) % 3], t.p[k]));
      const angle = Math.acos(clamp(dot(u, w), -1, 1));
      const id = key(t, t.p[k]);
      sum.set(id, add(sum.get(id) || [0, 0, 0], mul(n, angle)));
    }
  }
  const pos = [], nor = [], uv = [];
  for (const t of tris) for (let k = 0; k < 3; k++) {
    pos.push(...mul(t.p[k], 0.001));
    nor.push(...norm(sum.get(key(t, t.p[k]))));
    uv.push(t.uv[k][0] / 512, 1 - t.uv[k][1] / 512);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const mesh = new THREE.Mesh(g, material);
  mesh.name = name;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export default function make() {
  const dish = buildDish();
  const lid = buildLid();
  const fallen = drop(lid.small, lid.corners);
  const map = makeTexture([...dish.tris, ...lid.big, ...fallen]);
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.36, metalness: 0 });
  const group = new THREE.Group();
  group.name = "casserole dish";
  group.add(toMesh(dish.tris, material, "dish"), toMesh(lid.big, material, "lid"), toMesh(fallen, material, "lid_half"));
  return group;
}
