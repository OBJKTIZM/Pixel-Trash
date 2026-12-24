// Wine glass, found as junk: cloudy clear glass, dried red wine in the bottom,
// dust haze inside the bowl, one smear, a third of the rim broken away.
import * as THREE from "three";

const TAU = Math.PI * 2;
const RAD = Math.PI / 180;
const SIDES = 18;                 // bowl and foot
const STEM_SIDES = 6;
const TEX = 512;

// Break: 120 degrees of rim, centred 68 degrees right of the front.
const BREAK_FROM = 8 * RAD;
const BREAK_SPAN = 120 * RAD;
const BREAK_DEPTH = 0.052;
const SEAM = BREAK_FROM + 9 * (TAU / SIDES);   // texture seam: a column at the back

// [radius, height] in metres
const BOWL = [
  [0.0058, 0.0945], [0.0200, 0.1008], [0.0320, 0.1110], [0.0387, 0.1245],
  [0.0401, 0.1430], [0.0372, 0.1700], [0.0308, 0.2050],
];
const STEM = [[0.0066, 0.0140], [0.0043, 0.0240], [0.0041, 0.0840], [0.0058, 0.0945]];
const FOOT = [[0.0066, 0.0140], [0.0135, 0.0067], [0.0382, 0.0028], [0.0382, 0.0000]];
const LIP = BOWL[BOWL.length - 1][1];

// texture regions, in pixels
const R_BOWL = { x: 0, y: 2, w: 512, h: 298 };
const R_FOOT = { x: 0, y: 312, w: 512, h: 20 };   // rim of the foot
const R_STEM = { x: 2, y: 398, w: 92, h: 110 };
const R_DISC = { x: 108, y: 346, w: 160, h: 160 };  // foot, seen from above
const R_EDGE = { x: 280, y: 406, w: 224, h: 36 };

const uvOf = (px, py) => [px / TEX, 1 - py / TEX];

function arcs(profile) {
  const s = [0];
  for (let i = 1; i < profile.length; i++) {
    s.push(s[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
  }
  return s;
}
const BOWL_S = arcs(BOWL);
const FOOT_S = arcs(FOOT);
const BOWL_LEN = BOWL_S[BOWL_S.length - 1];
const FOOT_LEN = FOOT_S[FOOT_S.length - 1];

// outward (radial, up) normal of profile segment i, profile running bottom to top
function segNormal(p, i) {
  const dr = p[i + 1][0] - p[i][0], dy = p[i + 1][1] - p[i][1];
  const l = Math.hypot(dr, dy);
  return [dy / l, -dr / l];
}
function smoothNormal(p, i) {
  let nr = 0, ny = 0;
  if (i > 0) { const n = segNormal(p, i - 1); nr += n[0]; ny += n[1]; }
  if (i < p.length - 1) { const n = segNormal(p, i); nr += n[0]; ny += n[1]; }
  const l = Math.hypot(nr, ny);
  return [nr / l, ny / l];
}

function vert(r, y, a, n, uv) {
  return {
    p: [r * Math.sin(a), y, r * Math.cos(a)],
    n: [n[0] * Math.sin(a), n[1], n[0] * Math.cos(a)],
    uv,
  };
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// add a triangle wound to face the same way as its normals
function tri(list, a, b, c) {
  const face = cross(sub(b.p, a.p), sub(c.p, a.p));
  if (Math.hypot(...face) < 1e-10) return;
  const n = [0, 1, 2].map((k) => a.n[k] + b.n[k] + c.n[k]);
  if (dot(face, n) < 0) list.push(a, c, b);
  else list.push(a, b, c);
}

// join two runs of vertices, each with a 0..1 position that orders them
function zip(list, A, ta, B, tb) {
  let i = 0, j = 0;
  while (i < A.length - 1 || j < B.length - 1) {
    const goA = j >= B.length - 1 || (i < A.length - 1 && ta[i + 1] <= tb[j + 1] + 1e-9);
    if (goA) { tri(list, A[i], A[i + 1], B[j]); i++; }
    else { tri(list, A[i], B[j + 1], B[j]); j++; }
  }
}

// cut a flat outline (points listed clockwise) into the best shaped triangles
function clipEars(list, poly) {
  const area = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const inside = (q, a, b, c) => area(a, b, q) < 1e-12 && area(b, c, q) < 1e-12 && area(c, a, q) < 1e-12;
  const pts = poly.slice();
  while (pts.length >= 3) {
    let best = -1, score = -1;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[(i + pts.length - 1) % pts.length], b = pts[i], c = pts[(i + 1) % pts.length];
      const s = -area(a, b, c);
      if (s <= 1e-10) continue;
      if (pts.some((q) => q !== a && q !== b && q !== c && inside(q, a, b, c))) continue;
      const sides = [[a, b], [b, c], [c, a]].reduce((t, [p, q]) => t + (p.x - q.x) ** 2 + (p.y - q.y) ** 2, 0);
      if (s / sides > score) { score = s / sides; best = i; }
    }
    if (best < 0) break;
    tri(list, pts[(best + pts.length - 1) % pts.length].v, pts[best].v, pts[(best + 1) % pts.length].v);
    pts.splice(best, 1);
  }
}

// ---------------------------------------------------------------- break shape

function topHeight(a) {
  const t = (((a - BREAK_FROM) % TAU) + TAU) % TAU / BREAK_SPAN;
  if (t <= 0 || t >= 1) return LIP;
  // one long sweep, deeper toward one end, steeper where it leaves the rim
  const f = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.68)), 0.7);
  return LIP - BREAK_DEPTH * f;
}

// radius, normal and arc length of the bowl profile at a height
function bowlAt(y) {
  let i = 0;
  while (i < BOWL.length - 2 && y > BOWL[i + 1][1]) i++;
  const k = (y - BOWL[i][1]) / (BOWL[i + 1][1] - BOWL[i][1]);
  const r = BOWL[i][0] + (BOWL[i + 1][0] - BOWL[i][0]) * k;
  const s = BOWL_S[i] + (BOWL_S[i + 1] - BOWL_S[i]) * k;
  const n0 = smoothNormal(BOWL, i), n1 = smoothNormal(BOWL, i + 1);
  return { r, s, n: [n0[0] + (n1[0] - n0[0]) * k, n0[1] + (n1[1] - n0[1]) * k] };
}

const bowlUV = (u, s) => uvOf(R_BOWL.x + u * R_BOWL.w, R_BOWL.y + (1 - s / BOWL_LEN) * R_BOWL.h);

// ---------------------------------------------------------------- geometry

function buildBowl(list) {
  const step = TAU / SIDES;
  const first = SEAM;
  const uOf = (a) => (a - SEAM) / TAU;

  const column = (i) => {
    const a = first + i * step;
    const top = topHeight(a);
    const out = [], t = [];
    for (let k = 1; k < BOWL.length; k++) {
      if (BOWL[k][1] >= top - 0.004) break;
      out.push(vert(BOWL[k][0], BOWL[k][1], a, smoothNormal(BOWL, k), bowlUV(uOf(a), BOWL_S[k])));
      t.push((BOWL[k][1] - BOWL[1][1]) / (LIP - BOWL[1][1]));
    }
    const at = bowlAt(top);
    out.push(vert(at.r, top, a, at.n, bowlUV(uOf(a), at.s)));
    t.push((top - BOWL[1][1]) / (LIP - BOWL[1][1]));
    return { a, out, t, top };
  };

  // point part way between two columns, lying on the flat facet between them
  const between = (i, f, y) => {
    const a0 = first + i * step, a1 = a0 + step;
    const at = bowlAt(y);
    const A = vert(at.r, y, a0, at.n, null), B = vert(at.r, y, a1, at.n, null);
    const mix = (x, z) => x.map((q, k) => q + (z[k] - q) * f);
    return { p: mix(A.p, B.p), n: mix(A.n, B.n), uv: bowlUV(uOf(a0 + step * f), at.s) };
  };

  const edge = [];                // the broken edge, in order round the rim
  const cols = [];
  for (let i = 0; i <= SIDES; i++) cols.push(column(i));

  for (let i = 0; i < SIDES; i++) {
    const c0 = cols[i], c1 = cols[i + 1];
    const mid = c0.a + step / 2;
    const broken = topHeight(mid) < LIP - 1e-6;
    if (!broken) { zip(list, c0.out, c0.t, c1.out, c1.t); continue; }

    // extra points along the cut give a smoother curve for one triangle each
    const t0 = (((c0.a - BREAK_FROM) % TAU) + TAU) % TAU;
    const atStart = t0 < 1e-5 || t0 > TAU - 1e-5;
    const atEnd = Math.abs(t0 + step - BREAK_SPAN) < 1e-5;
    const fs = atStart || atEnd ? [atStart ? 0.3 : 0.4, atStart ? 0.65 : 0.72] : [0.5];
    const ys = fs.map((f) => {
      const jag = Math.abs(c0.a + step * f - (BREAK_FROM + 90 * RAD)) < 6 * RAD ? 0.004 : 0;
      return topHeight(c0.a + step * f) + jag;
    });
    const inner = fs.map((f, k) => between(i, f, ys[k]));
    const top0 = c0.out[c0.out.length - 1], top1 = c1.out[c1.out.length - 1];

    // whole bands below the lowest point of the cut, then the piece under it
    const low = Math.min(c0.top, c1.top, ...ys);
    let n = 1;
    while (n < c0.out.length - 1 && n < c1.out.length - 1 && c0.out[n].p[1] < low - 0.001 && c1.out[n].p[1] < low - 0.001) n++;
    zip(list, c0.out.slice(0, n), c0.t.slice(0, n), c1.out.slice(0, n), c1.t.slice(0, n));
    const poly = [
      ...c0.out.slice(n - 1).map((v) => ({ v, x: 0, y: v.p[1] })),
      ...inner.map((v, k) => ({ v, x: fs[k] * 0.012, y: ys[k] })),
      ...c1.out.slice(n - 1).reverse().map((v) => ({ v, x: 0.012, y: v.p[1] })),
    ];
    clipEars(list, poly);

    if (!edge.length) edge.push(top0);
    edge.push(...inner, top1);
  }
  return { edge, firstRing: cols.map((c) => c.out[0]), cols, first };
}

// pale thickness along the broken edge
function buildEdge(list, edge) {
  const len = [0];
  for (let i = 1; i < edge.length; i++) len.push(len[i - 1] + Math.hypot(...sub(edge[i].p, edge[i - 1].p)));
  const total = len[len.length - 1];
  const rows = edge.map((v, i) => {
    const u = len[i] / total;
    const thick = i === 0 || i === edge.length - 1 ? 0 : 0.0024 * (0.8 + 0.3 * Math.sin(u * 9 + 1));
    const rr = Math.hypot(v.p[0], v.p[2]);
    const inside = [v.p[0] * (1 - thick / rr), v.p[1] - thick * 0.45, v.p[2] * (1 - thick / rr)];
    // normal leans up and out of the break
    const n = [v.p[0] / rr * 0.35, 0.94, v.p[2] / rr * 0.35];
    return {
      o: { p: v.p, n, uv: uvOf(R_EDGE.x + u * R_EDGE.w, R_EDGE.y + 4) },
      i: { p: inside, n, uv: uvOf(R_EDGE.x + u * R_EDGE.w, R_EDGE.y + R_EDGE.h - 4) },
    };
  });
  for (let k = 0; k < rows.length - 1; k++) {
    tri(list, rows[k].o, rows[k + 1].o, rows[k + 1].i);
    tri(list, rows[k].o, rows[k + 1].i, rows[k].i);
  }
}

function buildStemAndFoot(list, bowlRing, first) {
  const stemRing = (k) => {
    const out = [];
    for (let i = 0; i <= STEM_SIDES; i++) {
      const a = first + (i / STEM_SIDES) * TAU;
      out.push(vert(STEM[k][0], STEM[k][1], a, smoothNormal(STEM, k),
        uvOf(R_STEM.x + (i / STEM_SIDES) * R_STEM.w,
          R_STEM.y + (1 - (STEM[k][1] - STEM[0][1]) / (STEM[STEM.length - 1][1] - STEM[0][1])) * R_STEM.h)));
    }
    return out;
  };
  const frac = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);

  const sixAt = (r, y, n, uv) => Array.from({ length: STEM_SIDES + 1 }, (_, i) => {
    const a = first + (i / STEM_SIDES) * TAU;
    return vert(r, y, a, n, uv(a, i));
  });
  const floor = sixAt(BOWL[0][0], BOWL[0][1], [0, 1], (a, i) => bowlUV(i / STEM_SIDES, 0.001)).slice(0, -1);
  floor.forEach((v) => { v.n = [0, 1, 0]; });
  for (let i = 1; i < STEM_SIDES - 1; i++) tri(list, floor[0], floor[i], floor[i + 1]);

  for (let k = 0; k < STEM.length - 1; k++) {
    zip(list, stemRing(k), frac(STEM_SIDES), stemRing(k + 1), frac(STEM_SIDES));
  }
  zip(list, sixAt(BOWL[0][0], BOWL[0][1], smoothNormal(BOWL, 0),
    (a, i) => bowlUV(i / STEM_SIDES, 0)), frac(STEM_SIDES), bowlRing, frac(SIDES));

  const discUV = (r, a) => uvOf(
    R_DISC.x + R_DISC.w * (0.5 + 0.48 * (r / FOOT[3][0]) * Math.sin(a)),
    R_DISC.y + R_DISC.h * (0.5 + 0.48 * (r / FOOT[3][0]) * Math.cos(a)));
  const ring = (r, y, n, uv) => Array.from({ length: SIDES + 1 }, (_, i) => {
    const a = first + (i / SIDES) * TAU;
    return vert(r, y, a, n, uv(a, i));
  });
  const top = (k, n) => ring(FOOT[k][0], FOOT[k][1], n, (a) => discUV(FOOT[k][0], a));

  // top of the foot: soft cone running into the stem
  const base = sixAt(FOOT[0][0], FOOT[0][1], smoothNormalDown(FOOT, 0), (a) => discUV(FOOT[0][0], a));
  const inner = top(1, smoothNormalDown(FOOT, 1));
  zip(list, base, frac(STEM_SIDES), inner, frac(SIDES));
  zip(list, inner, frac(SIDES), top(2, segNormalDown(FOOT, 1)), frac(SIDES));
  // rim of the foot, a hard edge above and below
  const rim = (k, ny, row) => ring(FOOT[k][0], FOOT[k][1], [1, ny],
    (a, i) => uvOf(R_FOOT.x + (i / SIDES) * R_FOOT.w, row));
  zip(list, rim(2, 0.2, R_FOOT.y + 3), frac(SIDES), rim(3, -0.2, R_FOOT.y + R_FOOT.h - 3), frac(SIDES));

  // underside, a little hollow so the glass stands on its rim; no centre point
  const under = (r, y, n) => Array.from({ length: n + 1 }, (_, i) => {
    const a = first + (i / n) * TAU;
    return vert(r, y, a, [0, -1], discUV(r, a));
  });
  const hollow = under(0.030, 0.001, STEM_SIDES);
  zip(list, under(FOOT[3][0], 0, SIDES), frac(SIDES), hollow, frac(STEM_SIDES));
  for (let i = 1; i < STEM_SIDES - 1; i++) tri(list, hollow[0], hollow[i], hollow[i + 1]);
}

// the foot profile runs top to bottom, so its outward normal is the other way
function segNormalDown(p, i) { const n = segNormal(p, i); return [-n[0], -n[1]]; }
function smoothNormalDown(p, i) { const n = smoothNormal(p, i); return [-n[0], -n[1]]; }

// ---------------------------------------------------------------- texture

function hash(x, y, z) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const fx = f(x - ix), fy = f(y - iy), fz = f(z - iz);
  const l = (a, b, t) => a + (b - a) * t;
  return l(
    l(l(hash(ix, iy, iz), hash(ix + 1, iy, iz), fx), l(hash(ix, iy + 1, iz), hash(ix + 1, iy + 1, iz), fx), fy),
    l(l(hash(ix, iy, iz + 1), hash(ix + 1, iy, iz + 1), fx), l(hash(ix, iy + 1, iz + 1), hash(ix + 1, iy + 1, iz + 1), fx), fy),
    fz);
}
// noise over the surface, cell size in millimetres
const nz = (p, mm, o = 0) => noise(p[0] * 1000 / mm + o, p[1] * 1000 / mm + o * 1.7, p[2] * 1000 / mm + o * 2.3);
const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

function over(c, rgb, a) {
  if (a <= 0) return;
  const out = a + c[3] * (1 - a);
  for (let k = 0; k < 3; k++) c[k] = (rgb[k] * a + c[k] * c[3] * (1 - a)) / out;
  c[3] = out;
}

// cloudy glass with a fine grain
function glass(p, alpha, px, py) {
  const cloud = nz(p, 24, 3) - 0.5, soft = nz(p, 9, 11) - 0.5;
  const grain = noise(px / 1.7, py / 1.7, 5) - 0.5;
  const tone = 1 + grain * 0.09 + cloud * 0.08;
  return [176 * tone, 193 * tone, 183 * tone, clamp(alpha + cloud * 0.11 + soft * 0.05 + grain * 0.035)];
}

function paintBowl(p, a, y, px, py) {
  const c = glass(p, 0.17, px, py);
  over(c, [172, 190, 180], 0.35 * (1 - smooth(0.098, 0.112, y)));          // thick base of the bowl
  over(c, [206, 220, 212], 0.42 * smooth(LIP - 0.0032, LIP - 0.0008, y));  // lip

  // dust haze, settled low and heavier toward the back and one side
  const lean = 0.65 + 0.35 * Math.cos(a - 210 * RAD);
  const height = smooth(0.112, 0.128, y) * (1 - smooth(0.140, 0.188, y + (nz(p, 16, 21) - 0.5) * 0.03));
  const dust = height * lean * (0.45 + 0.85 * nz(p, 13, 31)) * (0.8 + 0.4 * nz(p, 3, 41));
  over(c, [164, 146, 112], clamp(dust * 0.6));

  // the wine that dried: dark crust in the bottom, one ragged tide line above it
  // with only a faint, patchy wash between
  const line = 0.1215 + 0.0024 * Math.sin(a + 2.2) + (nz(p, 11, 51) - 0.5) * 0.0046 + (nz(p, 3.2, 52) - 0.5) * 0.0022;
  const d = y - line;
  const below = 1 - smooth(-0.0005, 0.0006, d);
  over(c, [132, 66, 46], below * clamp(0.04 + 0.42 * nz(p, 7, 61) * nz(p, 15, 62) + 0.2 * smooth(-0.006, -0.0005, d)));
  const width = 0.0005 + 0.0022 * nz(p, 8, 71) * nz(p, 8, 71);
  const tide = d < 0 ? 1 - smooth(0, width * 1.7, -d) : 1 - smooth(0, 0.0007, d);
  over(c, [88, 36, 24], tide * clamp(0.25 + 0.85 * nz(p, 6, 81)));
  const lees = 0.1085 + 0.0016 * Math.sin(a - 0.7) + (nz(p, 10, 91) - 0.5) * 0.008 + (nz(p, 2.5, 92) - 0.5) * 0.003;
  const thick = 1 - smooth(lees - 0.0014, lees + 0.0012, y);
  const crust = nz(p, 4, 95), flake = nz(p, 1.6, 97);
  over(c, [96, 44, 28], 0.5 * (1 - smooth(lees, lees + 0.007, y)) * nz(p, 4.5, 93));
  over(c, [56 + 38 * crust + 12 * flake, 18 + 13 * crust + 5 * flake, 9 + 6 * crust], thick * (0.91 + 0.08 * nz(p, 3, 96)));

  // a greasy smear wiped up and across one side
  let du = Math.atan2(Math.sin(a + 22 * RAD), Math.cos(a + 22 * RAD)) * 0.038;
  let dv = y - 0.156;
  const tilt = 48 * RAD;
  const along = du * Math.cos(tilt) + dv * Math.sin(tilt);
  const across = -du * Math.sin(tilt) + dv * Math.cos(tilt) - along * along * 4;
  const body = (1 - smooth(0.008, 0.031, Math.abs(along + (nz(p, 6, 101) - 0.5) * 0.012)))
    * (1 - smooth(0.002, 0.014, Math.abs(across + (nz(p, 5, 102) - 0.5) * 0.008)));
  const drag = noise(across * 1000 / 3.4 + nz(p, 9, 104) * 2, along * 1000 / 17, 7);     // finger drags
  const sm = body * (0.72 + 0.42 * smooth(0.25, 0.85, drag)) * (0.55 + 0.85 * nz(p, 4, 103)) * (1.1 - smooth(-0.02, 0.03, along) * 0.55);
  over(c, [198, 190, 170], clamp(sm * 0.82));
  return c;
}

function makeTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = TEX;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(TEX, TEX);
  const inR = (R, x, y, m = 3) => x >= R.x - m && x < R.x + R.w + m && y >= R.y - m && y < R.y + R.h + m;

  for (let py = 0; py < TEX; py++) {
    for (let px = 0; px < TEX; px++) {
      const x = px + 0.5, y = py + 0.5;
      let c;
      if (inR(R_BOWL, x, y)) {
        const a = SEAM + ((x - R_BOWL.x) / R_BOWL.w) * TAU;
        const s = clamp(1 - (y - R_BOWL.y) / R_BOWL.h) * BOWL_LEN;
        let i = 0;
        while (i < BOWL.length - 2 && s > BOWL_S[i + 1]) i++;
        const k = (s - BOWL_S[i]) / (BOWL_S[i + 1] - BOWL_S[i]);
        const r = BOWL[i][0] + (BOWL[i + 1][0] - BOWL[i][0]) * k;
        const h = BOWL[i][1] + (BOWL[i + 1][1] - BOWL[i][1]) * k;
        c = paintBowl([r * Math.sin(a), h, r * Math.cos(a)], a, h, x, y);
      } else if (inR(R_FOOT, x, y)) {
        const a = ((x - R_FOOT.x) / R_FOOT.w) * TAU;
        c = glass([0.038 * Math.sin(a), 0.002, 0.038 * Math.cos(a)], 0.42, x, y);
        over(c, [200, 216, 206], 0.3);
      } else if (inR(R_STEM, x, y)) {
        const a = ((x - R_STEM.x) / R_STEM.w) * TAU;
        const h = STEM[0][1] + (1 - (y - R_STEM.y) / R_STEM.h) * (STEM[3][1] - STEM[0][1]);
        c = glass([0.02 * Math.sin(a), h, 0.02 * Math.cos(a)], 0.44, x, y);
        // the light and shade a solid rod of glass gathers
        over(c, [112, 134, 124], 0.3 * smooth(0.45, 1, Math.cos(a * 2 + 0.6)));
        over(c, [220, 230, 222], 0.38 * smooth(0.55, 1, Math.cos(a * 2 + 3.7)));
      } else if (inR(R_DISC, x, y)) {
        const u = (x - R_DISC.x) / R_DISC.w - 0.5, v = (y - R_DISC.y) / R_DISC.h - 0.5;
        const q = Math.hypot(u, v) / 0.48;                      // 0 at the stem, 1 at the rim
        c = glass([(u / 0.48) * 0.038, 0.004, (v / 0.48) * 0.038], 0.17, x, y);
        over(c, [150, 174, 162], 0.3 * (1 - smooth(0.12, 0.45, q)));   // thick where it meets the stem
        over(c, [196, 212, 202], 0.34 * smooth(0.86, 0.97, q));
      } else if (inR(R_EDGE, x, y)) {
        const t = clamp((y - R_EDGE.y) / R_EDGE.h);
        const n = noise(x / 9, y / 9, 3), fine = noise(x / 2, y / 2, 9) - 0.5;
        const k = 1 + fine * 0.08 + (n - 0.5) * 0.14;
        c = [182 * k, 200 * k, 189 * k, clamp(0.7 + (n - 0.5) * 0.4 + 0.12 * (1 - t))];
      } else {
        c = [176, 193, 183, 0.2];
      }
      const o = (py * TEX + px) * 4;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = c[3] * 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

// ---------------------------------------------------------------- assembly

export default function make() {
  const list = [];
  const bowl = [];
  const { edge, firstRing, first } = buildBowl(bowl);
  buildStemAndFoot(list, firstRing, first);    // also the bowl's floor, drawn before its walls
  for (const v of bowl) list.push(v);
  buildEdge(list, edge);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(list.flatMap((v) => v.p), 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(list.flatMap((v) => {
    const l = Math.hypot(...v.n);
    return [v.n[0] / l, v.n[1] / l, v.n[2] / l];
  }), 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(list.flatMap((v) => v.uv), 2));

  const mat = new THREE.MeshStandardMaterial({
    map: makeTexture(),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    roughness: 0.32,
    metalness: 0.0,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = "glass";
  const group = new THREE.Group();
  group.name = "wine glass";
  group.add(mesh);
  return group;
}
