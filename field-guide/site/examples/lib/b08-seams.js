/* A roadside mailbox with two UV layouts, for uv-seams-on-hard-edges. The detailed version is a formula: rounded
   edges, pressed ribs, rivets, a raised number and dents, worked out for every texture pixel. Metres. */
import * as THREE from "three";
import { fbm, noise, rng, smooth } from "./pilotb-booth.js";
import { Mesher, canvas, clamp, imageCanvas, mix, shade } from "./b08-kit.js";

const HALF = 0.085, WALL = 0.13, LEN = 0.46, ARCH = 8, ROWS = 3, ROUND = 0.014;
const SECTION = (() => {
  const p = [[HALF, 0], [HALF, WALL]];
  for (let i = 1; i < ARCH; i++) { const a = i / ARCH * Math.PI; p.push([Math.cos(a) * HALF, WALL + Math.sin(a) * HALF]); }
  p.push([-HALF, WALL], [-HALF, 0]);
  return p;                       // right wall up, over the arch, left wall down
})();
const Z = Array.from({ length: ROWS + 1 }, (_, i) => -LEN / 2 + i / ROWS * LEN);

/* Every face: corners counterclockwise from outside, its smoothing group, and which group's surface it belongs to. */
export const FACES = (() => {
  const f = [], n = SECTION.length;
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < ROWS; j++) {
    const [a, b] = [SECTION[i], SECTION[i + 1]];
    f.push({ group: "shell", p: [[a[0], a[1], Z[j + 1]], [a[0], a[1], Z[j]], [b[0], b[1], Z[j]], [b[0], b[1], Z[j + 1]]], cell: [i, j] });
  }
  for (let j = 0; j < ROWS; j++) f.push({ group: "floor", p: [[HALF, 0, Z[j]], [HALF, 0, Z[j + 1]], [-HALF, 0, Z[j + 1]], [-HALF, 0, Z[j]]], cell: [j] });
  f.push({ group: "front", p: SECTION.map(([x, y]) => [x, y, LEN / 2]) });
  f.push({ group: "back", p: [...SECTION].reverse().map(([x, y]) => [x, y, -LEN / 2]) });
  return f;
})();
const key = (p) => p.map((v) => Math.round(v * 1e5)).join();
// Edges between faces, with where they sit in each face.
export const EDGES = (() => {
  const map = new Map();
  FACES.forEach((f, i) => f.p.forEach((a, k) => {
    const b = f.p[(k + 1) % f.p.length], id = [key(a), key(b)].sort().join("|");
    if (!map.has(id)) map.set(id, { a, b, sides: [] });
    map.get(id).sides.push([i, k]);
  }));
  return [...map.values()].map((e) => ({ ...e, hard: FACES[e.sides[0][0]].group !== FACES[e.sides[1][0]].group }));
})();

/* ---------- Layouts: a list of charts, each { faces: Map(face index -> [[s, t], ...]) } in metres ---------- */
function flatten(f) {
  const v = f.p.map((p) => new THREE.Vector3(...p)), x = v[1].clone().sub(v[0]).normalize(), n = x.clone().cross(v[2].clone().sub(v[0])).normalize(), y = n.clone().cross(x);
  return v.map((p) => { const d = p.clone().sub(v[0]); return [d.dot(x), d.dot(y)]; });
}
const FLAT = FACES.map(flatten);
export function alignedLayout() {
  const run = [0];
  for (let i = 1; i < SECTION.length; i++) run.push(run[i - 1] + Math.hypot(SECTION[i][0] - SECTION[i - 1][0], SECTION[i][1] - SECTION[i - 1][1]));
  const charts = { shell: new Map(), floor: new Map(), front: new Map(), back: new Map() };
  FACES.forEach((f, i) => {
    if (f.group === "shell") { const [c, j] = f.cell; charts.shell.set(i, [[-Z[j + 1], run[c]], [-Z[j], run[c]], [-Z[j], run[c + 1]], [-Z[j + 1], run[c + 1]]]); }
    if (f.group === "floor") charts.floor.set(i, f.p.map(([x, , z]) => [x, z]));
    if (f.group === "front") charts.front.set(i, f.p.map(([x, y]) => [x, y]));
    if (f.group === "back") charts.back.set(i, f.p.map(([x, y]) => [-x, y]));
  });
  return Object.values(charts);
}
// Do two convex polygons overlap by more than a hair?
function overlap(A, B) {
  for (const [P, Q] of [[A, B], [B, A]]) for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny);
    if (Q.every((q) => ((q[0] - a[0]) * nx + (q[1] - a[1]) * ny) / l > -2e-4)) return false;
  }
  return true;
}
/* Cuts edges at random: faces are joined across randomly chosen edges and folded flat, as long as nothing overlaps,
   until `pieces` are left. It never looks at which edges are hard. */
export function randomLayout(seed, pieces = 10) {
  const rnd = rng(seed * 7919 + 13), chartOf = FACES.map((_, i) => i), charts = FACES.map((_, i) => new Map([[i, FLAT[i]]]));
  const order = EDGES.map((e) => [rnd(), e]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  let left = FACES.length;
  for (const e of [...order, ...order]) {
    if (left <= pieces) break;
    const [[f, k], [g, m]] = e.sides, A = chartOf[f], B = chartOf[g];
    if (A === B) continue;
    const pa = charts[A].get(f), pb = charts[B].get(g), a0 = pa[k], a1 = pa[(k + 1) % pa.length], b0 = pb[m], b1 = pb[(m + 1) % pb.length];
    // Turn and move B so that its edge lies on A's, the other way round
    const turn = Math.atan2(a0[1] - a1[1], a0[0] - a1[0]) - Math.atan2(b1[1] - b0[1], b1[0] - b0[0]), c = Math.cos(turn), s = Math.sin(turn);
    const move = ([x, y]) => [a1[0] + (x - b0[0]) * c - (y - b0[1]) * s, a1[1] + (x - b0[0]) * s + (y - b0[1]) * c];
    const moved = new Map([...charts[B]].map(([i, p]) => [i, p.map(move)]));
    if ([...moved.values()].some((p) => [...charts[A].values()].some((q) => overlap(p, q)))) continue;
    for (const [i, p] of moved) { charts[A].set(i, p); chartOf[i] = A; }
    charts[B] = null;
    left--;
  }
  return charts.filter(Boolean);
}
// Packs charts into a square. Returns UVs per face and how many metres the square is wide.
export function pack(charts, gap = 0.02) {
  const boxes = charts.map((map) => {
    let best = null;
    for (let d = 0; d < 180; d += 5) {
      const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), pts = new Map([...map].map(([i, p]) => [i, p.map(([x, y]) => [x * c - y * s, x * s + y * c])]));
      const all = [...pts.values()].flat(), x0 = Math.min(...all.map((p) => p[0])), y0 = Math.min(...all.map((p) => p[1])), w = Math.max(...all.map((p) => p[0])) - x0, h = Math.max(...all.map((p) => p[1])) - y0;
      if (!best || w * h < best.w * best.h - 1e-6) best = { pts, x0, y0, w, h };
    }
    return best;
  }).sort((a, b) => b.h - a.h);
  for (let side = 0.5; side < 3; side *= 1.01) {
    // Skyline: put each box where it ends up lowest
    let sky = [{ x: 0, y: 0, w: side }], at = [];
    const ok = boxes.every((b) => {
      const w = b.w + gap, h = b.h + gap;
      let spot = null;
      for (let i = 0; i < sky.length; i++) {
        const x = sky[i].x;
        if (x + w > side + 1e-9) break;
        let y = 0;
        for (let j = i; j < sky.length && sky[j].x < x + w - 1e-9; j++) y = Math.max(y, sky[j].y);
        if (y + h <= side && (!spot || y + h < spot.y + h)) spot = { x, y };
      }
      if (!spot) return false;
      at.push(spot);
      const next = [];
      for (const q of sky) {
        if (q.x + q.w <= spot.x + 1e-9 || q.x >= spot.x + w - 1e-9) { next.push(q); continue; }
        if (q.x < spot.x) next.push({ x: q.x, y: q.y, w: spot.x - q.x });
        if (q.x + q.w > spot.x + w) next.push({ x: spot.x + w, y: q.y, w: q.x + q.w - spot.x - w });
      }
      next.push({ x: spot.x, y: spot.y + h, w });
      sky = next.sort((p, q) => p.x - q.x);
      return true;
    });
    if (!ok) continue;
    const uv = [];
    boxes.forEach((b, i) => { for (const [f, pts] of b.pts) uv[f] = pts.map(([x, y]) => [(x - b.x0 + at[i].x + gap / 2) / side, (y - b.y0 + at[i].y + gap / 2) / side]); });
    return { uv, side, charts: charts.length };
  }
}

/* ---------- The mesh ---------- */
export function buildMesh(uv) {
  const m = new Mesher();
  FACES.forEach((f, i) => {
    const ids = f.p.map((p, k) => m.v(p, uv[i][k], `${f.group}:${key(p)}`));
    if (f.group === "shell" || f.group === "floor") { m.tri(ids[0], ids[1], ids[2]); m.tri(ids[0], ids[2], ids[3]); return; }
    let a = 0, b = ids.length - 1, left = true;                      // zigzag: fewer slivers than a fan
    while (b - a > 1) { if (left) { m.tri(ids[a], ids[a + 1], ids[b]); a++; } else { m.tri(ids[a], ids[b - 1], ids[b]); b--; } left = !left; }
  });
  const g = m.build();
  g.computeTangents();
  // Each triangle's group, for the bake
  const groups = [];
  FACES.forEach((f) => { for (let k = 0; k < f.p.length - 2; k++) groups.push(f.group); });
  g.userData.groups = groups;
  return g;
}
// How many vertices each reason to split costs.
export function splits(g) {
  const { position: P, normal: N } = g.attributes, at = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)].map((v) => Math.round(v * 1e4)).join(), corner = new Set(), lit = new Set();
  for (let i = 0; i < P.count; i++) { corner.add(at(P, i)); lit.add(`${at(P, i)}|${at(N, i)}`); }
  return { corners: corner.size, shading: lit.size, total: P.count };
}
// What each edge is in this layout.
export function classify(uv) {
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-5;
  return EDGES.map((e) => {
    const [[f, k], [g, m]] = e.sides, A = [uv[f][k], uv[f][(k + 1) % uv[f].length]], B = [uv[g][m], uv[g][(m + 1) % uv[g].length]];
    const seam = !(near(A[0], B[1]) && near(A[1], B[0]));
    return { ...e, seam, uvs: seam ? [A, B] : [A], kind: e.hard ? (seam ? "good" : "missing") : seam ? "extra" : "none", length: Math.hypot(e.a[0] - e.b[0], e.a[1] - e.b[1], e.a[2] - e.b[2]) };
  });
}

/* ---------- The detailed surface ---------- */
const NUMBER = (() => {
  let data = null;
  const W = 256, H = 96;
  return (s, t) => {                                   // s, t in metres from the middle of the number, height 0 to 1
    data ??= (() => { const c = canvas(W, H), x = c.getContext("2d"); x.filter = "blur(1.6px)"; x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "700 92px Georgia, serif"; x.fillText("417", W / 2, H / 2 + 4); return x.getImageData(0, 0, W, H).data; })();
    const x = s * 1300 + W / 2, y = H / 2 - t * 1300, i = Math.floor(x), j = Math.floor(y);
    if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return 0;
    const u = x - i, v = y - j, d = (a, b) => data[((j + b) * W + i + a) * 4 + 3] / 255;
    return (d(0, 0) * (1 - u) + d(1, 0) * u) * (1 - v) + (d(0, 1) * (1 - u) + d(1, 1) * u) * v;
  };
})();
const ARC = Math.PI * HALF, AROUND = WALL * 2 + ARC;
const DENTS = [[0.31, 0.08, 0.05, 0.006], [0.24, -0.12, 0.04, 0.0045], [0.45, 0.16, 0.035, 0.004], [0.1, -0.03, 0.045, 0.004], [0.36, -0.05, 0.03, 0.0028]];
const bump = (d, r, h) => h * smooth(r, r * 0.45, d);
// Distance inside the arch-shaped end, from its outline.
const inside = (x, y) => Math.min(y, y > WALL ? HALF - Math.hypot(x, y - WALL) : HALF - Math.abs(x));
// Height above the plain surface. shell: a = around from the right floor edge, b = z. Ends: a = x, b = y.
function height(group, a, b) {
  if (group === "shell") {
    let h = 0;
    for (const z of [-0.165, 0.165]) h += 0.0034 * smooth(0.014, 0.004, Math.abs(b - z));
    for (const e of [LEN / 2 - 0.02, -LEN / 2 + 0.02]) { const k = Math.round(a / 0.04) * 0.04; if (k > 0.01 && k < AROUND - 0.01) h += bump(Math.hypot(a - k, b - e), 0.0065, 0.0026); }
    h += 0.0026 * NUMBER(-b, a - 0.068) + 0.0026 * NUMBER(b, AROUND - a - 0.068);
    for (const [u, v, r, d] of DENTS) h -= d * Math.exp(-((a - u) ** 2 + (b - v) ** 2) / (r * r * 0.5));
    return h;
  }
  if (group === "floor") return 0.0025 * smooth(0.012, 0.004, Math.abs(Math.abs(a) - 0.045));
  const d = inside(a, b);
  let h = -0.0032 * smooth(0.0055, 0.0015, Math.abs(d - 0.02)) + 0.003 * smooth(0.034, 0.042, d);
  if (group === "front") for (const s of [1, -1]) h += bump(Math.hypot(a - s * 0.06, b - 0.016), 0.007, 0.003);
  if (group === "back") for (const [x, y] of [[0, 0.195], [0.06, 0.14], [-0.06, 0.14], [0.06, 0.03], [-0.06, 0.03]]) h += bump(Math.hypot(a - x, b - y), 0.0065, 0.0026);
  return h;
}
const V = () => new THREE.Vector3();
// Everything about one point: the detailed normal, and what the paint needs.
function surface(p, group, out) {
  const n = out.n, A = out.A, B = out.B;
  let a, b, d, o = out.o;                                  // d: distance to the nearest hard edge, o: the normal across it
  if (group === "shell") {
    b = p.z;
    if (p.y <= WALL) { n.set(Math.sign(p.x), 0, 0); a = p.x > 0 ? p.y : AROUND - p.y; A.set(0, Math.sign(p.x), 0); }
    else { n.set(p.x, p.y - WALL, 0).normalize(); a = WALL + Math.atan2(p.y - WALL, p.x) * HALF; A.set(-n.y, n.x, 0); }
    B.set(0, 0, 1);
    const ends = LEN / 2 - Math.abs(p.z), low = Math.min(a, AROUND - a);
    if (ends < low) { d = ends; o.set(0, 0, Math.sign(p.z)); } else { d = low; o.set(0, -1, 0); }
  } else if (group === "floor") {
    n.set(0, -1, 0); a = p.x; b = p.z; A.set(1, 0, 0); B.set(0, 0, 1);
    const ends = LEN / 2 - Math.abs(p.z), side = HALF - Math.abs(p.x);
    if (ends < side) { d = ends; o.set(0, 0, Math.sign(p.z)); } else { d = side; o.set(Math.sign(p.x), 0, 0); }
  } else {
    n.set(0, 0, group === "front" ? 1 : -1); a = p.x; b = p.y; A.set(1, 0, 0); B.set(0, 1, 0);
    d = inside(p.x, p.y);
    if (d === p.y) o.set(0, -1, 0); else if (p.y > WALL) o.set(p.x, p.y - WALL, 0).normalize(); else o.set(Math.sign(p.x), 0, 0);
  }
  d = Math.max(0, d);
  const e = 0.0006, h = height(group, a, b), ga = (height(group, a + e, b) - height(group, a - e, b)) / (2 * e), gb = (height(group, a, b + e) - height(group, a, b - e)) / (2 * e);
  const t = clamp(1 - d / ROUND) * Math.PI / 4;
  n.multiplyScalar(Math.cos(t)).addScaledVector(o, Math.sin(t)).addScaledVector(A, -ga).addScaledVector(B, -gb).normalize();
  out.d = d; out.h = h; out.slope = Math.hypot(ga, gb);
}
function paint(p, s, out) {
  const n = fbm(p.x * 26 + 4, p.y * 26, p.z * 26, 5), low = fbm(p.x * 8, p.y * 8 + 3, p.z * 8, 3), g = noise(p.x * 420, p.y * 420, p.z * 420);
  const wear = n + 0.12 * Math.exp(-((s.d / 0.006) ** 2)) + (s.h > 0.0016 ? 0.06 : 0) + 0.1 * smooth(0.03, 0, p.y) * 0.8;
  const chip = smooth(0.665, 0.675, wear), core = smooth(0.72, 0.74, wear), stain = smooth(0.58, 0.665, wear), dark = smooth(0.25, 0.9, s.slope) * (s.h < 0.001 ? 0.35 : 0.12);
  let c = mix(shade([0.165, 0.295, 0.365], 0.86 + 0.28 * low), [0.22, 0.2, 0.17], stain * 0.55 + dark);
  c = mix(c, [0.5, 0.47, 0.41], clamp(low * 1.4 - 0.62) * 0.4);
  c = mix(c, mix(mix([0.23, 0.12, 0.07], [0.46, 0.24, 0.11], g), [0.56, 0.55, 0.53], core), chip);
  out.c = c; out.rough = 0.36 + 0.14 * low + 0.2 * stain + chip * 0.2 - core * 0.15; out.metal = chip * core;
}

/* Bakes color, surface and normal maps for a mesh. Padding repeats each island's edge pixels outward. */
export function bake(g, S, { pad = Math.max(2, S >> 6) } = {}) {
  const { position: P, normal: N, uv: U, tangent: T } = g.attributes, index = g.index.array;
  const color = new ImageData(S, S), orm = new ImageData(S, S), normal = new ImageData(S, S), filled = new Uint8Array(S * S);
  const p = V(), q = [V(), V(), V()], nn = [V(), V(), V()], tt = [V(), V(), V()], bb = [V(), V(), V()], n = V(), t = V(), b = V(), m = new THREE.Matrix3(), out = { n: V(), A: V(), B: V(), o: V() }, ink = {}, sum = { n: V() };
  for (let k = 0; k < index.length; k += 3) {
    const group = g.userData.groups[k / 3], ids = [index[k], index[k + 1], index[k + 2]];
    const uv = ids.map((i, j) => { q[j].fromBufferAttribute(P, i); nn[j].fromBufferAttribute(N, i); tt[j].set(T.getX(i), T.getY(i), T.getZ(i)); bb[j].crossVectors(nn[j], tt[j]).multiplyScalar(T.getW(i)); return [U.getX(i) * S, (1 - U.getY(i)) * S]; });
    const [A, B, C] = uv, det = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    if (Math.abs(det) < 1e-9) continue;
    const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), x1 = Math.min(S - 1, Math.ceil(Math.max(A[0], B[0], C[0]))), y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), y1 = Math.min(S - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const i = y * S + x;
      if (filled[i]) continue;
      const X = x + 0.5 - A[0], Y = y + 0.5 - A[1];
      const bary = (px, py) => { const v = (px * (C[1] - A[1]) - py * (C[0] - A[0])) / det, w = (py * (B[0] - A[0]) - px * (B[1] - A[1])) / det; return [1 - v - w, v, w]; };
      if (bary(X, Y).some((v) => v < -1e-6)) continue;
      filled[i] = 1;
      sum.n.set(0, 0, 0); sum.c = [0, 0, 0]; sum.rough = sum.metal = 0;
      // Four samples a pixel, kept on this triangle's group
      for (const [ox, oy] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]]) {
        let [u, v, w] = bary(X + ox, Y + oy);
        u = Math.max(0, u); v = Math.max(0, v); w = Math.max(0, w);
        const k1 = 1 / (u + v + w);
        u *= k1; v *= k1; w *= k1;
        p.set(0, 0, 0).addScaledVector(q[0], u).addScaledVector(q[1], v).addScaledVector(q[2], w);
        surface(p, group, out);
        paint(p, out, ink);
        sum.n.add(out.n); sum.rough += ink.rough / 4; sum.metal += ink.metal / 4;
        for (let c = 0; c < 3; c++) sum.c[c] += ink.c[c] / 4;
      }
      const [u, v, w] = bary(X, Y);
      n.set(0, 0, 0).addScaledVector(nn[0], u).addScaledVector(nn[1], v).addScaledVector(nn[2], w).normalize();
      t.set(0, 0, 0).addScaledVector(tt[0], u).addScaledVector(tt[1], v).addScaledVector(tt[2], w).normalize();
      b.set(0, 0, 0).addScaledVector(bb[0], u).addScaledVector(bb[1], v).addScaledVector(bb[2], w).normalize();
      m.set(t.x, b.x, n.x, t.y, b.y, n.y, t.z, b.z, n.z).invert();
      sum.n.normalize().applyMatrix3(m).normalize();
      const o = i * 4;
      for (let c = 0; c < 3; c++) color.data[o + c] = clamp(sum.c[c]) * 255;
      orm.data[o] = 255; orm.data[o + 1] = clamp(sum.rough) * 255; orm.data[o + 2] = clamp(sum.metal) * 255;
      normal.data[o] = (sum.n.x * 0.5 + 0.5) * 255; normal.data[o + 1] = (sum.n.y * 0.5 + 0.5) * 255; normal.data[o + 2] = (sum.n.z * 0.5 + 0.5) * 255;
    }
  }
  const covered = filled.reduce((s, v) => s + v, 0) / (S * S);
  for (let pass = 0; pass < pad; pass++) {
    const was = filled.slice();
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x;
      if (was[i]) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const X = x + dx, Y = y + dy, j = Y * S + X;
        if (X < 0 || Y < 0 || X >= S || Y >= S || !was[j]) continue;
        for (const img of [color, orm, normal]) for (let c = 0; c < 3; c++) img.data[i * 4 + c] = img.data[j * 4 + c];
        filled[i] = 1;
        break;
      }
    }
  }
  for (let i = 0; i < S * S; i++) { color.data[i * 4 + 3] = orm.data[i * 4 + 3] = normal.data[i * 4 + 3] = 255; if (!filled[i]) { normal.data[i * 4] = normal.data[i * 4 + 1] = 128; normal.data[i * 4 + 2] = 255; orm.data[i * 4 + 1] = 128; } }
  return { color: imageCanvas(color), orm: imageCanvas(orm), normal: imageCanvas(normal), covered };
}

// The flag and the door pull: plain pieces, the same in both versions and left out of the counts.
export function extras() {
  const group = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: 0xa8201a, roughness: 0.5 }), steel = new THREE.MeshStandardMaterial({ color: 0x8d9093, roughness: 0.4, metalness: 0.9 });
  const box = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); group.add(o); return o; };
  box(0.005, 0.12, 0.014, HALF + 0.004, 0.135, -0.1, red); box(0.004, 0.04, 0.06, HALF + 0.004, 0.185, -0.072, red);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.012, 10).rotateZ(Math.PI / 2), steel); pin.position.set(HALF + 0.005, 0.085, -0.1); group.add(pin);
  const pull = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.0035, 6, 12, Math.PI), steel); pull.position.set(0, 0.19, LEN / 2 + 0.001); pull.rotation.x = Math.PI / 2; group.add(pull);
  return group;
}
