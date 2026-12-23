import * as THREE from "three";

// An old stack of papers and folders that has slid: four blocks of sheets as one closed
// shell (the ledges between them are cut exactly, so no face is buried), two folder tabs,
// curled top sheets and one sheet on its way off. All paint is baked into one 1024 canvas.

const TEX = 1024;
const S_WALL = 1300, S_TOP = 1300, S_LEDGE = 640, S_SHEET = 1000; // pixels per metre

/* ---------- noise ---------- */
function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v),
    l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (x, y, z) => vnoise(x, y, z) * 0.6 + vnoise(x * 2.7 + 9, y * 2.7, z * 2.7) * 0.28 + vnoise(x * 7.1, y * 7.1 + 3, z * 7.1) * 0.12;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];

/* ---------- the blocks ----------
   Outlines are in (u, v) = (x, -z), counter-clockwise from above. Corners: FL, FR, BR, BL. */
const BLOCKS = [
  { h: 0.061, w: 0.302, d: 0.236, x: 0.008, z: -0.004, a: 0.020 },
  { h: 0.056, w: 0.286, d: 0.224, x: 0.010, z: -0.004, a: -0.100 },
  { h: 0.047, w: 0.300, d: 0.230, x: -0.010, z: 0.006, a: 0.085 },
  { h: 0.056, w: 0.286, d: 0.214, x: -0.012, z: 0.002, a: -0.085 },
];
const LAST = BLOCKS.length - 1;
let acc = 0;
for (const b of BLOCKS) { b.y0 = acc; acc += b.h; b.y1 = acc; }
const YTOP = acc;

function corners(b) {
  const c = Math.cos(b.a), s = Math.sin(b.a);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
    const u = (i * b.w) / 2, v = (j * b.d) / 2;
    return { u: b.x + u * c - v * s, v: -b.z + u * s + v * c };
  });
}
const lerp2 = (p, q, t) => ({ u: p.u + (q.u - p.u) * t, v: p.v + (q.v - p.v) * t });
const toward = (p, q, dist) => lerp2(p, q, dist / Math.hypot(q.u - p.u, q.v - p.v));
function outward(p, q, dist) { // point moved off the edge p-q
  const l = Math.hypot(q.u - p.u, q.v - p.v);
  return { u: (q.v - p.v) / l * dist, v: -(q.u - p.u) / l * dist };
}
const add = (p, o) => ({ u: p.u + o.u, v: p.v + o.v });

// The mice's scallop along the top block's front edge: distance along it, how far in, how far down.
const GNAW = [[0.022, 0, 0], [0.033, 0.018, 0.019], [0.046, 0.012, 0.012], [0.059, 0.027, 0.024], [0.073, 0.015, 0.014], [0.086, 0.021, 0.019], [0.099, 0, 0]];

// Each block gets a bottom and a top outline with matching vertices; tags name each edge.
for (let i = 0; i < BLOCKS.length; i++) {
  const b = BLOCKS[i], c = corners(b);
  const [FL, FR, BR, BL] = c;
  let bot = [FL], top = [FL], tags = ["front"], ys = null;
  if (i === LAST) { // soaked corner: swollen at the front right, the corner heaved up
    bot.push(toward(FR, FL, 0.078), FR, toward(FR, BR, 0.070));
    top.push(add(toward(FR, FL, 0.078), outward(FL, FR, 0.002)),
      add(FR, add(outward(FL, FR, 0.006), outward(FR, BR, 0.006))),
      add(toward(FR, BR, 0.070), outward(FR, BR, 0.002)));
    tags.push("front", "right", "right");
  } else { bot.push(FR); top.push(FR); tags.push("right"); }
  bot.push(BR, BL); top.push(BR, BL); tags.push("back", "left");
  ys = top.map(() => b.y1);
  if (i === 0) { // the foot has spread where the stack slid: an uneven line on the ground
    bot[0] = add(bot[0], outward(BL, FL, 0.009));
    bot[2] = add(bot[2], outward(FR, BR, 0.004));
    bot[3] = add(bot[3], outward(BL, FL, 0.002));
  }
  if (i === LAST) ys[top.length - 4] = b.y1 + 0.0065;
  // the gnawed points join the top outline only; the walls under them are built apart
  const bites = i === LAST ? GNAW.map(([a, d]) => add(toward(FL, FR, a), outward(FL, FR, -d))) : [];
  top.splice(1, 0, ...bites);
  ys.splice(1, 0, ...bites.map(() => b.y1));
  Object.assign(b, { bot, top, tags, ys, bites });
}

/* ---------- ledges between two blocks ---------- */
const inside = (p, poly) => {
  let r = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.v > p.v) !== (b.v > p.v) && p.u < ((b.u - a.u) * (p.v - a.v)) / (b.v - a.v) + a.u) r = !r;
  }
  return r;
};
const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p.u * q.v - q.u * p.v; }, 0) / 2;

function junction(A, B) {
  const onA = A.map(() => []), onB = B.map(() => []);
  for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) {
    const p = A[i], p2 = A[(i + 1) % A.length], q = B[j], q2 = B[(j + 1) % B.length];
    const rx = p2.u - p.u, ry = p2.v - p.v, sx = q2.u - q.u, sy = q2.v - q.v;
    const den = rx * sy - ry * sx;
    if (Math.abs(den) < 1e-12) continue;
    const t = ((q.u - p.u) * sy - (q.v - p.v) * sx) / den, s = ((q.u - p.u) * ry - (q.v - p.v) * rx) / den;
    if (t <= 0 || t >= 1 || s <= 0 || s >= 1) continue;
    const pt = { u: p.u + rx * t, v: p.v + ry * t };
    onA[i].push({ t, pt }); onB[j].push({ t: s, pt });
  }
  const split = (poly, on) => poly.flatMap((p, i) => [p, ...on[i].sort((a, b) => a.t - b.t).map((o) => o.pt)]);
  const As = split(A, onA), Bs = split(B, onB);
  const region = (P, Q, Ps, Qs) => { // P minus Q
    const next = new Map();
    const push = (a, b) => { if (!next.has(a)) next.set(a, []); next.get(a).push(b); };
    Ps.forEach((a, i) => { const b = Ps[(i + 1) % Ps.length]; if (!inside(lerp2(a, b, 0.5), Q)) push(a, b); });
    Qs.forEach((a, i) => { const b = Qs[(i + 1) % Qs.length]; if (inside(lerp2(a, b, 0.5), P)) push(b, a); });
    const loops = [];
    for (const [start, outs] of next) while (outs.length) {
      const loop = [start]; let cur = outs.pop();
      while (cur && cur !== start && loop.length < 60) { loop.push(cur); cur = next.get(cur)?.pop(); }
      loops.push(loop);
    }
    return loops;
  };
  return { up: region(A, B, As, Bs), down: region(B, A, Bs, As), onA, onB };
}

function triangulate(loop, holes = []) {
  const v2 = (l) => l.map((p) => new THREE.Vector2(p.u, p.v));
  const all = [loop, ...holes].flat();
  return THREE.ShapeUtils.triangulateShape(v2(loop), holes.map(v2)).map((t) => {
    const tri = t.map((k) => all[k]);
    if (area(tri) < 0) tri.reverse();
    return tri;
  });
}

/* ---------- atlas regions ---------- */
let bandY = 2;
for (let i = LAST; i >= 0; i--) {
  const b = BLOCKS[i];
  b.bandTop = bandY; b.bandY = b.y1 + (i === LAST ? 0.007 : 0);
  bandY += Math.ceil((b.bandY - b.y0) * S_WALL) + 7;
}
const HALF_B = bandY + 2; // the back and left walls
const topPx = (x, z) => [2 + (x + 0.195) * S_TOP, 660 + (z + 0.135) * S_TOP];
const ledgePx = (j) => (x, z) => [448 + (j % 2) * 232 + 115 + x * S_LEDGE, 660 + Math.floor(j / 2) * 182 + 90 + z * S_LEDGE];
const bottomPx = (x, z) => [968 + x * 300, 706 + z * 300];

/* ---------- build the faces ---------- */
const faces = []; // { p: [Vector3 x3], t: [[px,py] x3], kind, ... }
const vec = (p, y) => new THREE.Vector3(p.u, y, -p.v);

const joins = [];
for (let j = 0; j < LAST; j++) joins.push(junction(BLOCKS[j].top, BLOCKS[j + 1].bot));

joins.forEach((jn, j) => {
  const y = BLOCKS[j].y1, px = ledgePx(j);
  for (const [loops, up] of [[jn.up, true], [jn.down, false]]) {
    const outer = loops.filter((l) => area(l) > 0), holes = loops.filter((l) => area(l) < 0);
    for (const loop of outer) for (const tri of triangulate(loop, holes.filter((h) => inside(h[0], loop)))) {
      const t = up ? tri : [tri[0], tri[2], tri[1]];
      faces.push({ p: t.map((q) => vec(q, y)), t: t.map((q) => px(q.u, -q.v)), kind: up ? "ledge" : "under", j });
    }
  }
});

// walls
BLOCKS.forEach((b, i) => {
  const n = b.tags.length;
  const halfOf = (tag) => (tag === "back" || tag === "left" ? 1 : 0);
  const arc = [0, 0];
  for (let e = 0; e < n; e++) {
    const skip = b.bites.length, up = (k) => (k ? k + skip : 0); // the top outline has the bite's points too
    const p0 = b.bot[e], p1 = b.bot[(e + 1) % n], q0 = b.top[up(e)], q1 = b.top[up((e + 1) % n)];
    const yq0 = b.ys[up(e)], yq1 = b.ys[up((e + 1) % n)];
    const len = (Math.hypot(p1.u - p0.u, p1.v - p0.v) + Math.hypot(q1.u - q0.u, q1.v - q0.v)) / 2;
    const half = halfOf(b.tags[e]);
    const x0 = 2 + arc[half] * S_WALL;
    arc[half] += len + 0.004;
    const low = [{ t: 0, pt: p0 }, ...(i > 0 ? joins[i - 1].onB[e] : []), { t: 1, pt: p1 }];
    const high = [{ t: 0, pt: q0 }, ...(i < LAST ? joins[i].onA[e] : []), { t: 1, pt: q1 }];
    const L = low.map((o) => ({ t: o.t, p: vec(o.pt, b.y0) }));
    const H = high.map((o) => ({ t: o.t, p: vec(o.pt, yq0 + (yq1 - yq0) * o.t) }));
    const px = (v) => [x0 + v.t * len * S_WALL, (half ? HALF_B : 0) + b.bandTop + (b.bandY - v.p.y) * S_WALL];
    const face = (tri, tag) => faces.push({ p: tri.map((v) => v.p), t: tri.map(px), kind: "wall", block: i, tag });
    if (e === 0 && skip) { // the bitten front: a flat face up to a ragged line, then the chewed slope
      const span = Math.hypot(q1.u - q0.u, q1.v - q0.v);
      const at = (k) => (GNAW[k][0]) / span;
      const rim = b.bites.map((pt, k) => ({ t: at(k), p: vec(pt, b.y1) }));
      const low = b.bites.map((_, k) => ({ t: at(k), p: vec(lerp2(q0, q1, at(k)), b.y1 - GNAW[k][2]) }));
      low[0] = rim[0]; low[skip - 1] = rim[skip - 1];
      const flat = [...L, H[H.length - 1], ...[...low].reverse(), H[0]];
      const loop = flat.map((v) => ({ u: v.t * span, v: v.p.y, at: v }));
      for (const tri of triangulate(loop)) face(tri.map((q) => q.at), "front");
      face([low[0], low[1], rim[1]], "nib");
      for (let k = 1; k < skip - 2; k++) { face([low[k], low[k + 1], rim[k + 1]], "nib"); face([low[k], rim[k + 1], rim[k]], "nib"); }
      face([low[skip - 2], rim[skip - 1], rim[skip - 2]], "nib");
      continue;
    }
    let a = 0, c = 0;
    while (a < L.length - 1 || c < H.length - 1) {
      let tri;
      if (c >= H.length - 1 || (a < L.length - 1 && L[a + 1].t < H[c + 1].t)) { tri = [L[a], L[a + 1], H[c]]; a++; }
      else { tri = [L[a], H[c + 1], H[c]]; c++; }
      face(tri, b.tags[e]);
    }
  }
});

// top and bottom
{
  const b = BLOCKS[LAST], T = b.top, n = T.length; // FL, the scallop, a, corner, d, BR, BL
  for (const loop of [[...T.slice(0, n - 4), ...T.slice(n - 3)], T.slice(n - 5, n - 2)]) for (const tri of triangulate(loop)) {
    faces.push({ p: tri.map((q) => vec(q, b.ys[T.indexOf(q)])), t: tri.map((q) => topPx(q.u, -q.v)), kind: "top" });
  }
}
for (const tri of triangulate(BLOCKS[0].bot)) {
  const t = [tri[0], tri[2], tri[1]];
  faces.push({ p: t.map((q) => vec(q, 0)), t: t.map((q) => bottomPx(q.u, -q.v)), kind: "bottom" });
}

/* ---------- thin sheets ---------- */
function thin(name) { return { name, pos: [], uv: [], idx: [] }; }
function quadGrid(part, rows, kind, extra = {}) { // rows of { p, t } with equal or fanned lengths
  const base = rows.map((r) => r.map((v) => {
    part.pos.push(v.p.x, v.p.y, v.p.z); part.uv.push(v.t[0] / TEX, 1 - v.t[1] / TEX);
    return part.pos.length / 3 - 1;
  }));
  for (let r = 0; r < rows.length - 1; r++) for (let k = 0; k < rows[r].length - 1; k++) {
    const q = [[r, k], [r, k + 1], [r + 1, k + 1], [r + 1, k]];
    for (const t of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) {
      part.idx.push(...t.map(([a, b]) => base[a][b]));
      faces.push({ p: t.map(([a, b]) => rows[a][b].p), t: t.map(([a, b]) => rows[a][b].t), kind, thin: true, ...extra });
    }
  }
}

// curled top sheets at the back left corner
const curl = thin("curled-sheets");
{
  const [FL, , BR, BL] = corners(BLOCKS[LAST]);
  const sheets = [
    { a: 0.112, b: 0.092, lift: 0.026, y: 0.0005 },
    { a: 0.074, b: 0.064, lift: 0.010, y: 0.0002 },
  ];
  for (const s of sheets) {
    const A = toward(BL, FL, s.a), B = toward(BL, BR, s.b); // fold line
    const n = sheets.indexOf(s);
    const mk = (p, lift) => ({
      p: vec(p, YTOP + s.y + lift),
      t: [830 + (p.u - BL.u) * 1300, 600 + n * 8 + (p.v - BL.v) * 800],
    });
    const rows = [[mk(A, 0), mk(B, 0)]];
    if (n === 0) rows.push([mk(lerp2(A, BL, 0.55), s.lift * 0.30), mk(lerp2(B, BL, 0.55), s.lift * 0.34)]);
    const tip = lerp2(lerp2(A, B, 0.5), BL, 0.84); // pulled back as it rolls up
    rows.push([mk(lerp2(tip, A, 0.07), s.lift * 0.94), mk(lerp2(tip, B, 0.07), s.lift)]);
    quadGrid(curl, rows, "curl", { sheetNo: n, fold: YTOP + s.y, lift: s.lift });
  }
}

// one A5 sheet sliding off the right side, toward the back
const sheet = thin("sheet");
{
  const c = corners(BLOCKS[LAST]);
  const BR = c[2], FR = c[1];
  const o = outward(FR, BR, 1);
  const along = toward(BR, FR, 1); const e = { u: along.u - BR.u, v: along.v - BR.v }; // back -> front
  const ang = 0.20, ca = Math.cos(ang), sa = Math.sin(ang);
  const L = 0.210, W = 0.140;
  // sheet frame: s runs out over the edge, r runs along it (toward the front)
  const corner = (i, k) => ({ s: -0.153 + i * L * ca - k * W * sa, r: -0.030 + i * L * sa + k * W * ca, i, k });
  const q = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)];
  const drop = (s) => { // past the edge: a soft bend, then hanging
    if (s <= 0) return [s, 0];
    const k1 = 0.018;
    if (s <= k1) return [s * 0.84, s * 0.54];
    return [k1 * 0.84 + (s - k1) * 0.48, k1 * 0.54 + (s - k1) * 0.88];
  };
  const place = (g) => {
    const [out, down] = drop(g.s);
    const p = { u: BR.u + e.u * g.r + o.u * out, v: BR.v + e.v * g.r + o.v * out };
    return { p: vec(p, YTOP + 0.0012 - down), t: [810 + g.i * L * S_SHEET, 2 + g.k * W * S_SHEET] };
  };
  const cut = (s) => [[q[0], q[1]], [q[3], q[2]]].map(([a, b]) => { // across the sheet, s from the edge
    const t = (s - a.s) / (b.s - a.s);
    return { s, r: a.r + (b.r - a.r) * t, i: a.i + (b.i - a.i) * t, k: a.k };
  });
  const rows = [[q[0], q[3]], cut(0), cut(0.018), [q[1], q[2]]];
  quadGrid(sheet, rows.map((r) => r.map(place)), "sheet");
}

// two folder tabs
const tabs = thin("folder-tabs");
const TAB_Y = [];
function tab(block, edge0, edge1, at, width, out, yFrac, slot) {
  const b = BLOCKS[block];
  const y = b.y0 + b.h * yFrac;
  const P = lerp2(b.bot[edge0], b.top[edge0], yFrac), Q = lerp2(b.bot[edge1], b.top[edge1], yFrac);
  const o = outward(P, Q, 1);
  const len = Math.hypot(Q.u - P.u, Q.v - P.v);
  const py = 310 + slot * 62;
  const pt = (x, d, sag) => {
    const base = lerp2(P, Q, (at * len + x) / len);
    return { p: vec(add(base, { u: o.u * d, v: o.v * d }), y - sag), t: [818 + (x / width) * 170, py + 2 + (d / out) * 44] };
  };
  quadGrid(tabs, [
    [pt(width, -0.001, 0), pt(0, -0.001, 0)],
    [pt(width - 0.012, out, 0.0040), pt(0.012, out, 0.0040)],
  ], "tab", { slot });
  TAB_Y.push({ block, y });
}
{
  // front of the second block, right side of the third
  tab(1, 0, 1, 0.56, 0.096, 0.028, 0.60, 0);
  tab(2, 1, 2, 0.38, 0.084, 0.029, 0.50, 1);
}

// loose sheets and thin sheaves that have crept out of the sides, drooping a little
const loose = thin("loose-sheets");
function poke(block, edge0, edge1, at, width, out, yFrac, droop, thick, skew, slot) {
  const b = BLOCKS[block];
  const y = b.y0 + b.h * yFrac;
  const P = lerp2(b.bot[edge0], b.top[edge0], yFrac), Q = lerp2(b.bot[edge1], b.top[edge1], yFrac);
  const o = outward(P, Q, 1);
  const len = Math.hypot(Q.u - P.u, Q.v - P.v);
  // across: 0..1 over the width; step: 0 root, 1 middle, 2 lip; level: +1 upper face, -1 lower
  const pt = (across, step, level, side = false) => {
    const inset = [0, 0.004, 0.009][step] * (across ? -1 : 1);
    const d = step === 0 ? -0.001 : out * [0, 0.55, 1][step] * (across ? skew : 1);
    const x = across * width + inset;
    const base = lerp2(P, Q, (at * len + x) / len);
    const p = vec(add(base, { u: o.u * d, v: o.v * d }), y - droop * [0, 0.3, 1][step] + (level * thick) / 2);
    const along = side ? d : x;
    return { p, t: side || thick && level === 0 ? [812 + along * 1000, 434 + slot * 16 + (level < 0 ? 7 : 0)] : [812 + x * 1000, 152 + slot * 34 + d * 1000] };
  };
  const face = (level) => [0, 1, 2].map((s) => [pt(1, s, level), pt(0, s, level)]);
  if (!thick) return quadGrid(loose, face(0), "loose");
  const solid = thin(""), flag = { thin: false };
  quadGrid(solid, face(1), "loose", flag);
  quadGrid(solid, face(-1).map(([a, c]) => [c, a]), "loose", flag);
  const edgePt = (across, step, level) => ({ p: pt(across, step, level).p, t: pt(across, step, level, true).t });
  const lip = (level) => [1, 0].map((across) => ({ p: pt(across, 2, level).p, t: [812 + across * width * 1000, 434 + slot * 16 + (level < 0 ? 7 : 0)] }));
  quadGrid(solid, [lip(1), lip(-1)], "sheaf", flag);
  quadGrid(solid, [[0, 1, 2].map((s) => edgePt(1, s, 1)), [0, 1, 2].map((s) => edgePt(1, s, -1))], "sheaf", flag);
  quadGrid(solid, [[2, 1, 0].map((s) => edgePt(0, s, 1)), [2, 1, 0].map((s) => edgePt(0, s, -1))], "sheaf", flag);
}
poke(0, 0, 1, 0.07, 0.118, 0.023, 0.74, 0.010, 0, 0.30, 0);        // low on the front
poke(1, 1, 2, 0.46, 0.098, 0.019, 0.34, 0.006, 0.0075, 0.55, 1);   // right side
poke(2, 3, 0, 0.20, 0.122, 0.025, 0.46, 0.009, 0.008, 0.45, 2);   // left side, on the outline
poke(2, 0, 1, 0.06, 0.092, 0.017, 0.50, 0.010, 0, 0.35, 3);         // front, higher up

const PAPER = [207, 198, 176], BUFF = [176, 153, 110], DUST = [166, 160, 146]; // office paper gone old
const STAIN = [146, 112, 70], DIRT = [118, 106, 86];
const stainC = (() => { const c = corners(BLOCKS[LAST])[1]; return { x: c.u - 0.004, z: -c.v - 0.004 }; })();

const curlC = (() => { const c = corners(BLOCKS[LAST])[3]; return { x: c.u, z: -c.v }; })();

function stain(col, x, y, z, flat) {
  const depth = YTOP - y;
  const R = 0.118 - depth * 0.46 + (fbm(x * 38, y * 30, z * 38) - 0.5) * 0.062 + (fbm(x * 140, y * 120, z * 140) - 0.5) * 0.016;
  const d = Math.hypot((x - stainC.x) * 0.92, z - stainC.z);
  if (d > R + 0.004) return col;
  const body = smooth(R + 0.002, R - 0.004, d);
  const tide = smooth(R - 0.017, R - 0.003, d) * smooth(R + 0.004, R - 0.001, d);
  let c = mix(col, STAIN, body * (0.30 + 0.20 * fbm(x * 60, y * 60, z * 60)));
  c = mix(c, [112, 82, 50], tide * (0.30 + 0.45 * fbm(x * 45 + 5, y * 45, z * 45)));
  const inner = smooth(0.006, 0, Math.abs(d - R * 0.55 - (fbm(x * 55, y * 55, z * 55 + 7) - 0.5) * 0.03));
  return mix(c, STAIN, inner * body * (flat ? 0.28 : 0));
}

// sheet edges: one entry per texture row (0.77 mm). Lines are one or two rows, in close greys and creams.
const LINES = [];
for (let k = 0, n = 0, sign = 1; k < 520; n++, sign = -sign) {
  const rows = hash(n, 1, 1) < 0.62 ? 1 : 2;
  const v = sign * (8 + hash(n, 2, 2) * 12), cream = hash(n, 3, 3) - 0.5;
  const odd = hash(n, 4, 4);
  for (let r = 0; r < rows; r++) LINES[k++] = { rgb: [v + cream * 7, v + cream * 2, v - cream * 9] };
  if (odd > 0.93) LINES[k++] = { rgb: [-42, -42, -40] }; // a darker single sheet
  else if (odd > 0.85) { LINES[k++] = { rgb: [24, 23, 20], proud: n }; LINES[k++] = { rgb: [-36, -36, -34], proud: n }; } // one standing proud
}
const FOLDERS = [ // buff covers seen edge on, as single thin lines: centre height
  ...TAB_Y.map((t) => t.y - 0.0012), BLOCKS[0].y0 + 0.022,
];

function shade(f, x, y, z, px, py) {
  const big = fbm(x * 17 + 3, y * 17, z * 17) - 0.5;
  let grain = (hash(px >> 1, py >> 1, 21) - 0.5) * 7 + (hash(px, py, 4) - 0.5) * 4;
  let c, uneven = 0.11;
  if (f.kind === "wall") {
    const b = BLOCKS[f.block];
    const wet = smooth(0.13, 0.05, Math.hypot(x - stainC.x, z - stainC.z)) * smooth(0.15, 0.03, YTOP - y);
    const ripple = wet * Math.sin(((x - z) * Math.PI * 2) / 0.009) * 0.85; // tiny even waves where it got wet
    const row = Math.max(0, Math.floor((b.bandY - y) * S_WALL + ripple)) + f.block * 131;
    let line = LINES[row % LINES.length];
    if (line.proud !== undefined && vnoise((x - z) * 14, line.proud, f.block) < 0.42) line = LINES[(row + 9) % LINES.length];
    const run = (vnoise((x - z) * 26, row * 1.7, f.block) - 0.5) * 7;
    c = [PAPER[0] - 11 + line.rgb[0] + run, PAPER[1] - 11 + line.rgb[1] + run, PAPER[2] - 12 + line.rgb[2] + run];
    for (const fy of FOLDERS) {
      const d = y - fy;
      if (Math.abs(d) < 0.0013) c = mix(c, BUFF, 0.9);
      else if (d < 0 && d > -0.0022) c = mix(c, DIRT, 0.45); // its shadow
    }
    c = mix(c, DIRT, smooth(0.004, 0.0005, y - b.y0) * 0.45); // blocks close down on each other
    c = mix(c, [224, 217, 200], smooth(0.0022, 0.0005, b.y1 - y) * 0.5);
    c = mix(c, [130, 114, 86], smooth(0.028, 0.002, y + (fbm(x * 45, 0, z * 45) - 0.5) * 0.028) * 0.45); // the foot
    if (f.tag === "nib") { // freshly gnawed: pale torn fibre with tooth flecks
      c = mix([228, 221, 202], [172, 156, 122], smooth(0.005, 0.023, b.y1 - y)); // shaded into the scoops
      c = mix(c, [134, 116, 86], smooth(0.56, 0.76, fbm(x * 260, y * 300, z * 260)) * 0.85);
    }
    uneven = 0.06;
    grain *= 0.7;
  } else if (f.kind === "tab") {
    c = [...BUFF];
    c = mix(c, DIRT, smooth(0.45, 0.8, fbm(x * 40, y * 40, z * 40)) * 0.35);
  } else if (f.kind === "sheaf") {
    const t = [10, 2, -34, 6, -8, -30, 0][(((py - 434) % 16) + 16) % 16 % 7] - 8;
    c = [PAPER[0] + t, PAPER[1] + t, PAPER[2] + t];
    uneven = 0.04;
  } else {
    c = [...PAPER];
    if (f.kind === "curl") { // greyed at the fold, pale at the rolled lip
      const up = clamp((y - f.fold) / f.lift);
      c = mix([176, 168, 148], [228, 222, 205], smooth(0.05, 0.7, up));
      c = mix(c, DIRT, smooth(0.82, 1.0, up) * 0.25 + f.sheetNo * 0.12);
    } else if (f.kind === "top") {
      c = [203, 195, 175];
      const dust = smooth(0.28, 0.72, fbm(x * 13 + 8, 0, z * 13)) * 0.72;
      c = mix(c, DUST, dust);
      c = mix(c, DIRT, smooth(0.085, 0.030, Math.hypot(x - curlC.x, z - curlC.z)) * 0.3);
    } else if (f.kind === "ledge") c = mix(c, DUST, smooth(0.3, 0.75, fbm(x * 20, y * 20, z * 20)) * 0.6);
    else if (f.kind === "sheet") c = mix([214, 208, 192], DUST, smooth(0.5, 0.8, fbm(x * 18, 0, z * 18)) * 0.35);
    else if (f.kind === "loose") {
      const out = (((py - 152) % 34) + 34) % 34; // millimetres out from the side of the stack
      c = mix([190, 181, 159], DUST, smooth(0.45, 0.8, fbm(x * 30, y * 30, z * 30)) * 0.5);
      c = mix(c, DIRT, smooth(8, 0, out) * 0.4);
    }
    else c = mix(c, DIRT, 0.25);
  }
  if (f.kind !== "sheet" && f.kind !== "curl") c = stain(c, x, y, z, f.kind !== "wall");
  if (f.kind === "top") { // pale fresh paper showing along the gnawed edge
    const edge = BLOCKS[LAST].top;
    let d = 1;
    for (let i = 1; i < GNAW.length; i++) {
      const p = edge[i], q = edge[i + 1], du = q.u - p.u, dv = q.v - p.v;
      const t = clamp(((x - p.u) * du + (-z - p.v) * dv) / (du * du + dv * dv));
      d = Math.min(d, Math.hypot(x - p.u - du * t, -z - p.v - dv * t));
    }
    d += (fbm(x * 190, 0, z * 190) - 0.5) * 0.008;
    c = mix(c, [232, 226, 210], smooth(0.008, 0.004, d));
    c = mix(c, [150, 136, 108], smooth(0.62, 0.82, fbm(x * 260, 0, z * 260)) * smooth(0.010, 0.002, d) * 0.6);
  }
  const s = 1 + big * uneven;
  return [c[0] * s + grain, c[1] * s + grain, c[2] * s + grain * 0.9];
}

function paint() {
  const cv = document.createElement("canvas");
  cv.width = cv.height = TEX;
  const g = cv.getContext("2d");
  g.fillStyle = "rgb(204,195,173)"; g.fillRect(0, 0, TEX, TEX);
  const img = g.getImageData(0, 0, TEX, TEX), d = img.data;
  for (const margin of [2.5, 0.01]) for (const f of faces) { // bleed first, then the true faces
    const [a, b, c] = f.t;
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 1e-6) continue;
    const dist = [Math.hypot(b[0] - c[0], b[1] - c[1]), Math.hypot(c[0] - a[0], c[1] - a[1]), Math.hypot(a[0] - b[0], a[1] - b[1])].map((l) => (margin * l) / Math.abs(den));
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - margin)), x1 = Math.min(TEX - 1, Math.ceil(Math.max(a[0], b[0], c[0]) + margin));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - margin)), y1 = Math.min(TEX - 1, Math.ceil(Math.max(a[1], b[1], c[1]) + margin));
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const X = px + 0.5, Y = py + 0.5;
      let w0 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / den;
      let w1 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / den;
      let w2 = 1 - w0 - w1;
      if (w0 < -dist[0] || w1 < -dist[1] || w2 < -dist[2]) continue;
      const P = f.p;
      const col = shade(f, w0 * P[0].x + w1 * P[1].x + w2 * P[2].x, w0 * P[0].y + w1 * P[1].y + w2 * P[2].y, w0 * P[0].z + w1 * P[1].z + w2 * P[2].z, px, py);
      const o = (py * TEX + px) * 4;
      d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2];
    }
  }
  g.putImageData(img, 0, 0);

  // print, all invented
  g.globalCompositeOperation = "multiply";
  const ink = (a) => `rgba(52,48,46,${a})`;
  const words = (x, y, width, h, seed, a) => { // a typed line: letter-sized marks in word-sized runs
    let cx = x, n = seed * 97;
    while (cx < x + width) {
      const len = 2 + Math.floor(hash(n, seed, 1) * 7);
      for (let k = 0; k < len && cx < x + width; k++, cx += h * 0.72, n++) {
        const t = hash(n, seed, 2);
        g.fillStyle = ink(a * (0.65 + 0.35 * t));
        g.fillRect(cx, y + (t > 0.7 ? -h * 0.3 : 0), h * 0.55, t > 0.7 ? h * 1.05 : h * 0.75);
      }
      cx += h * 0.8; n++;
    }
  };
  const page = (ox, oy, s, title, seed, width, lines) => { // origin top left, s = px per mm
    g.textBaseline = "alphabetic";
    g.fillStyle = ink(0.9); g.font = `bold ${11 * s}px Georgia, serif`;
    g.fillText(title, ox + 18 * s, oy + 25 * s, (width - 36) * s);
    g.fillRect(ox + 18 * s, oy + 30 * s, (width - 36) * s, 0.9 * s);
    words(ox + 18 * s, oy + 39 * s, 55 * s, 3.6 * s, seed, 0.62);
    words(ox + (width - 64) * s, oy + 39 * s, 46 * s, 3.6 * s, seed + 1, 0.62);
    let y = 54;
    for (let i = 0; i < lines; i++, y += 8.4) {
      if (i % 7 === 6) continue;
      words(ox + 18 * s, oy + y * s, (i % 7 === 5 ? 0.45 : 0.9 + hash(i, seed, 5) * 0.1) * (width - 36) * s, 3.4 * s, seed + 3 + i, 0.55);
    }
  };
  // top sheet of the stack, lying square to the top block
  {
    const b = BLOCKS[LAST];
    const [cx, cy] = topPx(b.x, b.z);
    g.save();
    g.beginPath();
    b.top.forEach((p, i) => { const [x, y] = topPx(p.u, -p.v); i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.closePath(); g.clip();
    g.translate(cx, cy); g.rotate(-b.a);
    const s = S_TOP / 1000;
    page(-128 * s, -103 * s, s, "STOCK LEDGER  No. 4", 7, 210, 10);
    g.restore();
  }
  page(810, 2, S_SHEET / 1000, "NOTICE TO TENANTS", 31, 210, 9);
  // tab labels
  ["ACCOUNTS 19", "PERMITS  C-F"].forEach((t, i) => {
    const y = 310 + i * 62;
    g.globalCompositeOperation = "source-over";
    g.fillStyle = "rgb(214,208,190)"; g.fillRect(832, y + 11, 142, 29);
    g.fillStyle = "rgba(128,108,80,0.18)"; g.fillRect(832, y + 11, 46, 29);
    g.globalCompositeOperation = "multiply";
    g.fillStyle = ink(0.92); g.font = "bold 19px 'Courier New', monospace";
    g.textAlign = "center"; g.fillText(t, 903, y + 32, 136); g.textAlign = "left";
  });
  g.globalCompositeOperation = "source-over";

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export default function make() {
  const map = paint();
  const solid = new THREE.MeshStandardMaterial({ map, roughness: 0.93, metalness: 0 });
  const leaf = new THREE.MeshStandardMaterial({ map, roughness: 0.93, metalness: 0, side: THREE.DoubleSide });
  const group = new THREE.Group();
  group.name = "paper-stack";

  const pos = [], uv = [];
  for (const f of faces) if (!f.thin) f.p.forEach((p, i) => { pos.push(p.x, p.y, p.z); uv.push(f.t[i][0] / TEX, 1 - f.t[i][1] / TEX); });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const body = new THREE.Mesh(geo, solid);
  body.name = "stack";
  group.add(body);

  for (const part of [curl, sheet, loose, tabs]) {
    const t = new THREE.BufferGeometry();
    t.setAttribute("position", new THREE.Float32BufferAttribute(part.pos, 3));
    t.setAttribute("uv", new THREE.Float32BufferAttribute(part.uv, 2));
    t.setIndex(part.idx);
    t.computeVertexNormals();
    const m = new THREE.Mesh(t, leaf);
    m.name = part.name;
    group.add(m);
  }
  group.traverse((o) => { o.castShadow = true; o.receiveShadow = o.name !== "sheet"; });
  return group;
}
