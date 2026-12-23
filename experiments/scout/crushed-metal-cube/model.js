import * as THREE from "three";

// A bale from a scrapyard press: a chamfered, buckled block whose faces are folded sheet.
// Every face is triangulated from its creases; a "gap" crease splits into a lip and a tucked-in
// lower edge, joined by a dark wall, so the sheets read as layers.

const H = { x: 0.212, y: 0.187, z: 0.190 };
const S = 800;                      // texture px per metre
const CH = 0.72;                    // width of the rolled-over edges
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- seeded noise ----------
const hash = (x, y, s = 0) => {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const vnoise = (x, y, s) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x, y, s) => vnoise(x, y, s) * 0.55 + vnoise(x * 2.1, y * 2.1, s + 1) * 0.29 + vnoise(x * 4.3, y * 4.3, s + 2) * 0.16;
const sm = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// ---------- cube frame ----------
const FACES = {
  F: { n: V(0, 0, 1), u: V(1, 0, 0), v: V(0, 1, 0), cell: [0, 0, 400, 336] },
  B: { n: V(0, 0, -1), u: V(-1, 0, 0), v: V(0, 1, 0), cell: [400, 0, 400, 336] },
  R: { n: V(1, 0, 0), u: V(0, 0, -1), v: V(0, 1, 0), cell: [0, 336, 352, 336] },
  L: { n: V(-1, 0, 0), u: V(0, 0, 1), v: V(0, 1, 0), cell: [352, 336, 352, 336] },
  T: { n: V(0, 1, 0), u: V(1, 0, 0), v: V(0, 0, -1), cell: [0, 672, 400, 352] },
  D: { n: V(0, -1, 0), u: V(1, 0, 0), v: V(0, 0, 1), cell: [400, 672, 400, 352] },
};
const half = (dir) => Math.abs(dir.x) * H.x + Math.abs(dir.y) * H.y + Math.abs(dir.z) * H.z;
const faceOf = (dir) => Object.keys(FACES).find((k) => FACES[k].n.dot(dir) > 0.9);

// corners (torn and rounded ones pulled further in): [dx, dy, dz, chamfer]
const CORNERS = {
  "+++": [-0.022, -0.026, -0.016, 0.022], "-++": [-0.004, -0.008, -0.006, 0.026],
  "++-": [-0.008, -0.004, -0.004, 0.022], "-+-": [0.030, -0.030, 0.022, 0.024],
  "+-+": [-0.006, 0, -0.010, 0.022], "--+": [0.020, 0, -0.016, 0.030],
  "+--": [-0.014, 0, 0.014, 0.028], "---": [0.006, 0, 0.004, 0.022],
};
// mid points on the twelve edges: [t along the axis, push in from face 1, push in from face 2, chamfer]
// (a negative push bulges out)
const EDGES = {
  FL: [[-0.072, 0.004, 0.012, 0.020], [0.046, -0.004, -0.006, 0.017]],
  FR: [[-0.046, -0.002, -0.004, 0.018], [0.072, 0.020, 0.012, 0.022]],
  BR: [[-0.055, 0.010, 0.004, 0.022], [0.040, -0.006, -0.004, 0.018]],
  BL: [[-0.030, -0.004, -0.006, 0.020], [0.085, 0.012, 0.014, 0.024]],
  FT: [[-0.056, 0.012, 0.020, 0.018], [0.104, -0.004, -0.004, 0.016]],
  BT: [[-0.090, -0.004, -0.006, 0.020], [0.060, 0.014, 0.022, 0.022]],
  LT: [[-0.050, 0.002, -0.006, 0.018], [0.072, 0.016, 0.014, 0.022]],
  RT: [[-0.066, 0.014, 0.020, 0.020], [0.058, -0.002, -0.008, 0.017]],
  FD: [[-0.078, -0.003, 0, 0.018], [0.090, 0.016, 0.006, 0.022]],
  BD: [[-0.064, 0.012, 0.004, 0.022], [0.076, -0.002, 0, 0.018]],
  LD: [[-0.060, -0.004, 0, 0.018], [0.064, 0.012, 0.006, 0.022]],
  RD: [[-0.052, 0.014, 0.008, 0.022], [0.074, -0.003, 0, 0.018]],
};
const edgeKey = (a, b) => (EDGES[a + b] ? a + b : b + a);
const cornerKey = (p) => (p.x > 0 ? "+" : "-") + (p.y > 0 ? "+" : "-") + (p.z > 0 ? "+" : "-");

function cornerPoint(f, sa, sb) {
  const F = FACES[f];
  const nu = F.u.clone().multiplyScalar(sa), nv = F.v.clone().multiplyScalar(sb);
  const C = F.n.clone().multiplyScalar(half(F.n)).addScaledVector(nu, half(nu)).addScaledVector(nv, half(nv));
  const [dx, dy, dz, c0] = CORNERS[cornerKey(C)];
  const c = c0 * CH;
  return C.add(V(dx, dy, dz)).addScaledVector(nu, -c).addScaledVector(nv, -c);
}
// points of one side of face f (dir = outward in-face direction), for this face
function edgePoints(f, dir) {
  const F = FACES[f], g = faceOf(dir), key = edgeKey(f, g), first = key[0] === f;
  const axis = F.n.clone().cross(dir);
  const ax = Math.abs(axis.x) > 0.5 ? "x" : Math.abs(axis.y) > 0.5 ? "y" : "z";
  return EDGES[key].map(([t, p1, p2, c0]) => {
    const c = c0 * CH;
    const E = F.n.clone().multiplyScalar(half(F.n)).addScaledVector(dir, half(dir));
    E[ax] = t;
    const G = FACES[g];
    E.addScaledVector(FACES[key[0]].n, -p1).addScaledVector(FACES[key.slice(1)].n, -p2);
    return { p: E.addScaledVector(G.n, -c), ax, t };
  });
}

// ---------- face designs ----------
// pts: [a, b, depth]  or  [a, b, depth, gapDepth, gapHeight] (a sheet edge with a dark gap below)
const DESIGN = {
  F: {
    pts: { p1: [-0.090, 0.064, 0.010, 0.036, 0.028], p2: [0.035, 0.028, 0.014, 0.044, 0.036], p3: [0.132, 0.056, 0.004, 0.020, 0.014],
      q1: [-0.010, -0.040, -0.022], q2: [0.110, -0.072, 0.012], m: [-0.105, 0.128, 0.012], n: [0.062, 0.112, -0.016],
      o: [-0.158, -0.130, 0.010], s: [0.020, -0.118, 0.008], w: [-0.122, -0.004, -0.010] },
    lines: [["l2", "p1", "p2", "p3", "r2"], ["l1", "q1", "q2", "r1"], ["t1", "n", "p3"], ["q1", "s", "b2"], ["o", "q1"], ["m", "p1"]],
    paint: [[-0.02, -0.02, "blue"], [0.12, 0.13, "cream"]],
  },
  R: {
    pts: { h1: [-0.096, 0.056, 0.004], h2: [0.078, 0.066, 0.004], w1: [-0.052, -0.020, -0.042], w2: [0.040, -0.012, -0.036],
      o1: [-0.090, -0.092, 0.010], o2: [0.058, -0.096, 0.006], m: [0.000, 0.124, -0.014], n: [0.126, -0.006, 0.010] },
    lines: [["h1", "h2"], ["l2", "h1"], ["h2", "r2"], ["h1", "w1", "o1", "l1"], ["h2", "w2", "o2", "r1"], ["w1", "w2"], ["o1", "o2"], ["h1", "m", "t2"]],
    paint: [[0.02, 0.10, "red"], [-0.01, -0.13, "cream"]],
  },
  L: {
    pts: { p1: [-0.078, -0.010, 0.010, 0.028, 0.022], p2: [0.034, 0.018, 0.012, 0.034, 0.028], p3: [0.112, 0.000, 0.000, 0.018, 0.012],
      q1: [-0.040, 0.092, -0.018], q2: [0.075, 0.100, 0.008], s1: [-0.055, -0.098, -0.016], s2: [0.060, -0.086, 0.006] },
    lines: [["l1", "p1", "p2", "p3", "r2"], ["l2", "q1", "q2", "t2"], ["r1", "s2", "s1", "b1"], ["q1", "p2"], ["s1", "p1"]],
    paint: [[0.02, 0.06, "blue"], [-0.11, -0.10, "red"]],
  },
  B: {
    pts: { p1: [-0.088, 0.030, 0.008, 0.026, 0.018], p2: [0.020, 0.062, 0.010, 0.032, 0.026], p3: [0.118, 0.030, 0.006, 0.020, 0.016],
      q1: [-0.050, -0.070, 0.010], q2: [0.072, -0.052, -0.022], m: [-0.070, 0.120, -0.014], n: [0.100, 0.122, 0.010] },
    lines: [["l1", "p1", "p2", "p3", "r2"], ["l2", "m", "p2"], ["b1", "q1", "q2", "r1"], ["q2", "p3"], ["n", "t2"]],
    paint: [[0.04, 0.0, "cream"], [-0.12, 0.11, "red"]],
  },
  T: {
    pts: { p1: [-0.072, -0.030, 0.008, 0.024, 0.020], p2: [0.030, 0.004, 0.012, 0.030, 0.024], p3: [0.128, -0.040, 0.000],
      q1: [-0.045, 0.085, -0.022], q2: [0.080, 0.090, 0.008], s1: [-0.100, -0.110, 0.010], s2: [0.045, -0.095, -0.020], w: [-0.135, 0.040, -0.008] },
    lines: [["l1", "p1", "p2", "p3", "r2"], ["t1", "q1", "p2", "s2", "b2"], ["q1", "w", "l2"], ["q2", "r2"], ["s1", "s2"]],
    paint: [[0.09, 0.02, "red"]],
  },
  D: {
    pts: { p: [-0.040, 0.030, -0.016], q: [0.070, -0.040, -0.008] },
    lines: [["l2", "p", "q", "r1"]],
    paint: [],
  },
};
// two squashed cans standing proud of the sheets: [a, b, angle, length, width, surface depth, height, colour]
const BOSSES = {
  F: [-0.092, -0.092, 0.14, 0.104, 0.064, 0.006, 0.028, "red", [810, 134, 208, 150], [810, 290, 90, 42]],
  T: [0.112, -0.098, 0.45, 0.092, 0.058, 0.000, 0.025, "tin", [810, 680, 208, 150], [910, 290, 90, 42]],
};
// more cans, pressed flat into the sheet: [face, a, b, angle, length, width, colour]
const CANS = [
  ["L", -0.010, -0.050, -0.2, 0.084, 0.046, "tin"],
  ["B", -0.120, -0.040, 1.3, 0.080, 0.046, "tin"],
];
// pinched outline of a can lying on its side, in face coordinates
const canShape = ([a, b, ang, L, W], grow = 0, narrow = 1) => [[-0.5, -0.5], [-0.02, -0.34], [0.5, -0.46], [0.47, 0.5], [0.04, 0.30], [-0.48, 0.47]]
  .map(([x, y]) => {
    const px = x * L + Math.sign(x) * grow, py = y * W * narrow + Math.sign(y) * grow;
    return [a + px * Math.cos(ang) - py * Math.sin(ang), b + px * Math.sin(ang) + py * Math.cos(ang)];
  });

// ---------- triangulation ----------
const cross = (a, b, c) => (b.a - a.a) * (c.b - a.b) - (b.b - a.b) * (c.a - a.a);
function crosses(p, q, r, s) {
  if (p === r || p === s || q === r || q === s) return false;
  return cross(p, q, r) * cross(p, q, s) < 0 && cross(r, s, p) * cross(r, s, q) < 0;
}
function inPoly(a, b, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const p = ring[i], q = ring[j];
    if (p.b > b !== q.b > b && a < ((q.a - p.a) * (b - p.b)) / (q.b - p.b) + p.a) inside = !inside;
  }
  return inside;
}
function triangulate(pts, ring, fixed) {
  const edges = [], has = new Set();
  const key = (i, j) => (i < j ? i + "_" + j : j + "_" + i);
  const add = (i, j) => { if (!has.has(key(i, j))) { has.add(key(i, j)); edges.push([i, j]); } };
  ring.forEach((i, k) => add(i, ring[(k + 1) % ring.length]));
  fixed.forEach(([i, j]) => add(i, j));
  const poly = ring.map((i) => pts[i]);
  const cand = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++)
    cand.push([Math.hypot(pts[i].a - pts[j].a, pts[i].b - pts[j].b), i, j]);
  cand.sort((x, y) => x[0] - y[0]);
  for (const [, i, j] of cand) {
    if (has.has(key(i, j))) continue;
    const p = pts[i], q = pts[j];
    if (!inPoly((p.a + q.a) / 2, (p.b + q.b) / 2, poly)) continue;
    if (!edges.some(([k, l]) => crosses(p, q, pts[k], pts[l]))) add(i, j);
  }
  const tris = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) for (let k = j + 1; k < pts.length; k++) {
    if (!has.has(key(i, j)) || !has.has(key(j, k)) || !has.has(key(i, k))) continue;
    let t = [i, j, k];
    const c = cross(pts[i], pts[j], pts[k]);
    if (Math.abs(c) < 1e-7) continue;
    if (c < 0) t = [i, k, j];
    const [A, B, C] = t.map((n) => pts[n]);
    if (pts.some((p, n) => !t.includes(n) && cross(A, B, p) > 0 && cross(B, C, p) > 0 && cross(C, A, p) > 0)) continue;
    if (!inPoly((A.a + B.a + C.a) / 3, (A.b + B.b + C.b) / 3, poly)) continue;
    tris.push(t);
  }
  return tris;
}

export default function make() {
  seed = 7;
  const tris = [];                 // { p:[3 Vector3], uv:[3 [px,py]], group, sheet }
  const tri = (p, uv, group, sheet = false) => tris.push({ p, uv, group, sheet });
  const info = {};                 // per face: what the texture needs
  const GAP = [806, 6, 212, 116];  // texture strip for the dark walls

  const toPx = (f, a, b) => {
    const [x, y, w, h] = FACES[f].cell;
    return [x + w / 2 + a * S, y + h / 2 - b * S];
  };
  const ab = (f, p) => ({ a: p.dot(FACES[f].u), b: p.dot(FACES[f].v) });

  for (const f of Object.keys(FACES)) {
    const F = FACES[f], D = DESIGN[f];
    const sides = {
      b: edgePoints(f, F.v.clone().negate()), r: edgePoints(f, F.u.clone()),
      t: edgePoints(f, F.v.clone()), l: edgePoints(f, F.u.clone().negate()),
    };
    sides.b.sort((x, y) => x.p.dot(F.u) - y.p.dot(F.u));
    sides.t.sort((x, y) => x.p.dot(F.u) - y.p.dot(F.u));
    sides.r.sort((x, y) => x.p.dot(F.v) - y.p.dot(F.v));
    sides.l.sort((x, y) => x.p.dot(F.v) - y.p.dot(F.v));

    const pts = [], id = {};
    const push = (name, p, extra = {}) => { id[name] = pts.length; pts.push({ name, ...ab(f, p), p, ...extra }); return pts.length - 1; };
    const ring = [];
    ring.push(push("bl", cornerPoint(f, -1, -1)));
    sides.b.forEach((s, i) => ring.push(push("b" + (i + 1), s.p)));
    ring.push(push("br", cornerPoint(f, 1, -1)));
    sides.r.forEach((s, i) => ring.push(push("r" + (i + 1), s.p)));
    ring.push(push("tr", cornerPoint(f, 1, 1)));
    for (let i = sides.t.length - 1; i >= 0; i--) ring.push(push("t" + (i + 1), sides.t[i].p));
    ring.push(push("tl", cornerPoint(f, -1, 1)));
    for (let i = sides.l.length - 1; i >= 0; i--) ring.push(push("l" + (i + 1), sides.l[i].p));

    const world = (a, b, d) => F.n.clone().multiplyScalar(half(F.n) + d).addScaledVector(F.u, a).addScaledVector(F.v, b);
    for (const [name, [a, b, d, gd, gh]] of Object.entries(D.pts)) {
      const i = push(name, world(a, b, d));
      if (gd) {
        Object.assign(pts[i], { b: b - gh / 2, gap: true, lip: world(a, b, d), low: world(a, b - gh, d - gd), depth: d - gd });
      } else pts[i].depth = d;
    }
    const fixed = [], gaps = [];
    const boss = BOSSES[f];
    let base = [];
    if (boss) {
      base = canShape(boss).map(([a, b], i) => push("k" + i, world(a, b, boss[5]), { depth: boss[5] }));
      base.forEach((i, k) => fixed.push([i, base[(k + 1) % 6]]));
    }
    for (const line of D.lines) {
      for (let i = 1; i < line.length; i++) fixed.push([id[line[i - 1]], id[line[i]]]);
      // a split point belongs to the first crease that runs through it; others just cross there
      const through = line.slice(1, -1).map((n) => pts[id[n]]).filter((p) => p.gap && !p.claimed);
      through.forEach((p) => { p.claimed = true; });
      if (through.length) gaps.push(line.map((n) => pts[id[n]]));
    }
    let T = triangulate(pts, ring, fixed);
    if (boss) {
      const poly = base.map((i) => pts[i]);
      T = T.filter((t) => !inPoly(t.reduce((n, i) => n + pts[i].a, 0) / 3, t.reduce((n, i) => n + pts[i].b, 0) / 3, poly));
      // the can: walls and a pinched top
      const lowP = base.map((i) => pts[i].p);
      const topAB = canShape(boss, -0.004, 0.62);
      const topP = topAB.map(([a, b], i) => world(a, b, boss[5] + boss[6] * (i === 1 || i === 4 ? 0.6 : 1)));
      // unrolled: along the can is u; lower side, back, far side is v
      const [rx, ry, rw, rh] = boss[8], [ex, ey, ew, eh] = boss[9];
      const along = [0, 0.5, 1, 1, 0.5, 0];
      const V_AT = { low0: 1, top0: 0.68, top1: 0.32, low1: 0 };
      const uvAt = (i, level) => [rx + 3 + along[i] * (rw - 6), ry + 3 + V_AT[level + (i < 3 ? 0 : 1)] * (rh - 6)];
      for (let i = 0; i < 6; i++) {
        const j = (i + 1) % 6, end = i === 2 || i === 5;
        const uv = end
          ? [[ex + 4, ey + eh - 3], [ex + ew - 4, ey + eh - 3], [ex + ew - 18, ey + 3], [ex + 18, ey + 3]]
          : [uvAt(i, "low"), uvAt(j, "low"), uvAt(j, "top"), uvAt(i, "top")];
        const part = "can" + f + (end ? "end" + i : "");
        tri([lowP[i], lowP[j], topP[j]], [uv[0], uv[1], uv[2]], part);
        tri([lowP[i], topP[j], topP[i]], [uv[0], uv[2], uv[3]], part);
      }
      for (const t of [[0, 1, 4], [0, 4, 5], [1, 2, 3], [1, 3, 4]])
        tri(t.map((i) => topP[i]), t.map((i) => uvAt(i, "top")), "can" + f);
    }
    // the sheets themselves: a triangle beside a gap takes the lip or the tucked-in edge
    const sideOf = (p, a, b) => {
      for (const line of gaps) {
        const k = line.indexOf(p);
        if (k < 0) continue;
        // upper side = the sector turning anticlockwise from the next segment round to the last one
        const turn = (q) => (Math.atan2(q.b - p.b, q.a - p.a) - Math.atan2(line[k + 1].b - p.b, line[k + 1].a - p.a) + 4 * Math.PI) % (2 * Math.PI);
        return turn({ a, b }) < turn(line[k - 1]) ? p.lip : p.low;
      }
      return p.p;
    };
    for (const t of T) {
      const P = t.map((i) => pts[i]);
      const ca = (P[0].a + P[1].a + P[2].a) / 3, cb = (P[0].b + P[1].b + P[2].b) / 3;
      const w = P.map((p) => (p.gap ? sideOf(p, ca, cb) : p.p));
      tri(w, w.map((p) => { const q = ab(f, p); return toPx(f, q.a, q.b); }), f);
    }
    // walls under the sheet edges
    for (const line of gaps) {
      let len = 0;
      for (let i = 1; i < line.length; i++) {
        const p = line[i - 1], q = line[i];
        const pl = p.gap ? p.lip : p.p, pr = p.gap ? p.low : p.p, ql = q.gap ? q.lip : q.p, qr = q.gap ? q.low : q.p;
        const u0 = GAP[0] + (len % 0.25) * S, L = Math.min(Math.hypot(q.a - p.a, q.b - p.b) * S, GAP[0] + GAP[2] - u0);
        const top = GAP[1], bot = GAP[1] + GAP[3];
        len += L / S;
        if (!p.gap && !q.gap) continue;
        if (!p.gap) tri([pl, qr, ql], [[u0, top], [u0 + L, bot], [u0 + L, top]], "gap" + f);
        else if (!q.gap) tri([pl, pr, ql], [[u0, top], [u0, bot], [u0 + L, top]], "gap" + f);
        else {
          tri([pl, pr, qr], [[u0, top], [u0, bot], [u0 + L, bot]], "gap" + f);
          tri([pl, qr, ql], [[u0, top], [u0 + L, bot], [u0 + L, top]], "gap" + f);
        }
      }
    }
    info[f] = { pts, id, T, gaps, lines: D.lines, sides, ring };
  }

  // chamfer strips and corner facets, textured as a continuation of the first face
  const chamferUV = (f, pa, pb) => {
    const q = ab(f, pa), away = pb.distanceTo(pa);
    const F = FACES[f];
    const dirs = [F.u, F.u.clone().negate(), F.v, F.v.clone().negate()];
    const out = dirs.reduce((best, d) => (pb.clone().sub(pa).dot(d) > pb.clone().sub(pa).dot(best) ? d : best), dirs[0]);
    return toPx(f, q.a + out.dot(F.u) * away, q.b + out.dot(F.v) * away);
  };
  const outward = (a, b, c) => {
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    const m = a.clone().add(b).add(c);
    return n.dot(m) > 0;
  };
  for (const key of Object.keys(EDGES)) {
    const f = key[0], g = key.slice(1);
    const F = FACES[f], G = FACES[g];
    const along = F.n.clone().cross(G.n);
    const chain = (h, other) => {
      const Hh = FACES[h], isU = Math.abs(FACES[other].n.dot(Hh.u)) > 0.5;
      const s = FACES[other].n.dot(isU ? Hh.u : Hh.v);
      const list = [cornerPoint(h, isU ? s : -1, isU ? -1 : s), ...edgePoints(h, FACES[other].n).map((e) => e.p),
        cornerPoint(h, isU ? s : 1, isU ? 1 : s)];
      return list.sort((x, y) => x.dot(along) - y.dot(along));
    };
    const A = chain(f, g), B = chain(g, f);
    for (let i = 0; i < A.length - 1; i++) {
      let q = [A[i], A[i + 1], B[i + 1], B[i]];
      let uv = [toPx(f, ...Object.values(ab(f, A[i]))), toPx(f, ...Object.values(ab(f, A[i + 1]))), chamferUV(f, A[i + 1], B[i + 1]), chamferUV(f, A[i], B[i])];
      if (!outward(q[0], q[1], q[2])) { q = [q[1], q[0], q[3], q[2]]; uv = [uv[1], uv[0], uv[3], uv[2]]; }
      tri([q[0], q[1], q[2]], [uv[0], uv[1], uv[2]], "ch" + key);
      tri([q[0], q[2], q[3]], [uv[0], uv[2], uv[3]], "ch" + key);
    }
  }
  for (const k of Object.keys(CORNERS)) {
    const s = [...k].map((c) => (c === "+" ? 1 : -1));
    const fx = s[0] > 0 ? "R" : "L", fy = s[1] > 0 ? "T" : "D", fz = s[2] > 0 ? "F" : "B";
    const pick = (h) => cornerPoint(h, FACES[h].u.dot(V(...s)) > 0 ? 1 : -1, FACES[h].v.dot(V(...s)) > 0 ? 1 : -1);
    let p = [pick(fz), pick(fx), pick(fy)];
    let uv = [toPx(fz, ...Object.values(ab(fz, p[0]))), chamferUV(fz, p[0], p[1]), chamferUV(fz, p[0], p[2])];
    if (!outward(...p)) { p = [p[0], p[2], p[1]]; uv = [uv[0], uv[2], uv[1]]; }
    tri(p, uv, "co" + k);
  }

  // ---------- the sprung flap and the torn tabs (single sheets, seen from both sides) ----------
  const sheets = [];   // texture rects to paint
  const rectUV = (r, s, t) => [r[0] + 4 + s * (r[2] - 8), r[1] + 4 + (1 - t) * (r[3] - 8)];
  function ribbon(rows, rect, colour, group) {
    sheets.push({ rect, colour });
    for (let i = 0; i < rows.length - 1; i++) {
      const A = rows[i], B = rows[i + 1], t0 = i / (rows.length - 1), t1 = (i + 1) / (rows.length - 1);
      const ua = A.map((_, k) => rectUV(rect, A.length > 1 ? k / (A.length - 1) : 0.5, t0));
      const ub = B.map((_, k) => rectUV(rect, B.length > 1 ? k / (B.length - 1) : 0.5, t1));
      if (B.length === 1) tri([A[0], A[1], B[0]], [ua[0], ua[1], ub[0]], group, true);
      else {
        tri([A[0], A[1], B[1]], [ua[0], ua[1], ub[1]], group, true);
        tri([A[0], B[1], B[0]], [ua[0], ub[1], ub[0]], group, true);
      }
    }
  }
  {
    const R = info.R, h1 = R.pts[R.id.h1].p, h2 = R.pts[R.id.h2].p;
    // local: out from the side (+x) and toward the front (+z)
    const go = (p, x, y, z) => p.clone().add(V(x, y, z));
    ribbon([
      [h1, h2],
      [go(h1, 0.030, -0.040, 0.008), go(h2, 0.018, -0.046, -0.002)],
      [go(h1, 0.048, -0.084, 0.020), go(h2, 0.028, -0.104, -0.006)],
      [go(h1, 0.056, -0.096, 0.010), go(h2, 0.030, -0.138, 0.002)],
    ], [712, 344, 140, 180], "cream", "flap");
  }
  const rim = (f, side, i) => info[f].sides[side][i].p;
  {
    // torn tab standing off the top, front edge
    const a = rim("T", "b", 0), b = rim("T", "b", 1);
    const m = a.clone().lerp(b, 0.34), n = a.clone().lerp(b, 0.80);
    ribbon([[a, b], [m.add(V(-0.004, 0.024, 0.010)), n.add(V(0.006, 0.018, 0.014))], [a.clone().lerp(b, 0.36).add(V(0.000, 0.030, 0.028)), a.clone().lerp(b, 0.56).add(V(0.008, 0.024, 0.032))]],
      [860, 344, 150, 100], "cream", "tab1");
    // a crumpled tab off the left side
    const c = rim("L", "t", 0), d = rim("L", "t", 1);
    ribbon([[c, d], [c.clone().lerp(d, 0.16).add(V(-0.014, 0.018, 0.004)), c.clone().lerp(d, 0.82).add(V(-0.010, 0.022, -0.006))],
      [c.clone().lerp(d, 0.30).add(V(-0.022, 0.012, 0.006)), c.clone().lerp(d, 0.64).add(V(-0.020, 0.022, 0))]],
      [860, 452, 150, 100], "blue", "tab2");
    // a ragged point low on the back corner
    const e = rim("B", "l", 0), g = rim("B", "l", 1);
    ribbon([[e, g], [e.clone().lerp(g, 0.30).add(V(0.020, 0.000, -0.024)), e.clone().lerp(g, 0.80).add(V(0.026, 0.010, -0.018))]], [712, 532, 140, 130], "steel", "tab3");
  }

  // ---------- texture ----------
  const W = 1024;
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = W;
  const g = canvas.getContext("2d");
  const height = new Float32Array(W * W);
  const PAINT = { steel: null, blue: [88, 112, 130], cream: [168, 158, 130], red: [118, 62, 52], tin: [146, 146, 138] };

  // region mask: which paint each pixel of each face carries
  const mask = document.createElement("canvas"); mask.width = mask.height = W;
  const mg = mask.getContext("2d", { willReadFrequently: true });
  const names = ["steel", "blue", "cream", "red"];
  for (const f of Object.keys(FACES)) {
    const { pts, T, lines, id } = info[f];
    const creases = new Set();
    for (const l of lines) for (let i = 1; i < l.length; i++) creases.add([id[l[i - 1]], id[l[i]]].sort((a, b) => a - b).join("_"));
    for (const [a, b, col] of DESIGN[f].paint) {
      const start = T.findIndex((t) => inPoly(a, b, t.map((i) => pts[i])));
      if (start < 0) continue;
      const seen = new Set([start]), stack = [start];
      while (stack.length) {
        const t = T[stack.pop()];
        for (let k = 0; k < 3; k++) {
          const i = t[k], j = t[(k + 1) % 3], e = [i, j].sort((x, y) => x - y).join("_");
          if (creases.has(e)) continue;
          T.forEach((o, n) => { if (!seen.has(n) && o.includes(i) && o.includes(j)) { seen.add(n); stack.push(n); } });
        }
      }
      mg.fillStyle = mg.strokeStyle = `rgb(${names.indexOf(col) * 60},0,0)`;
      for (const n of seen) {
        mg.beginPath();
        T[n].forEach((i, k) => { const [x, y] = toPx(f, pts[i].a, pts[i].b); k ? mg.lineTo(x, y) : mg.moveTo(x, y); });
        mg.closePath(); mg.fill(); mg.lineWidth = 1.5; mg.stroke();
      }
    }
  }
  const md = mg.getImageData(0, 0, W, W).data;

  // fold segments for rust and shading, in pixels
  const folds = {};
  for (const f of Object.keys(FACES)) {
    const { pts, id, lines } = info[f];
    folds[f] = [];
    for (const l of lines) for (let i = 1; i < l.length; i++) {
      const p = pts[id[l[i - 1]]], q = pts[id[l[i]]];
      const dp = Math.min(p.depth ?? 0, q.depth ?? 0);
      const [x0, y0] = toPx(f, p.a, p.b), [x1, y1] = toPx(f, q.a, q.b);
      const gap = p.gap || q.gap;
      folds[f].push({ x0, y0, x1, y1, deep: gap ? 0.9 : sm(0.002, -0.022, dp), gap, w0: p.gap ? 1 : 0, w1: q.gap ? 1 : 0 });
    }
  }

  const img = g.createImageData(W, W);
  const d = img.data;
  const mix = (c, t, k) => { c[0] += (t[0] - c[0]) * k; c[1] += (t[1] - c[1]) * k; c[2] += (t[2] - c[2]) * k; };
  const steelAt = (x, y) => {
    const slow = fbm(x / 90, y / 90, 3) - 0.5, mid = fbm(x / 26, y / 26, 9) - 0.5;
    const c = [121, 122, 119];
    const k = 1 + slow * 0.26 + mid * 0.07;
    c[0] *= k; c[1] *= k; c[2] *= k * (1 - slow * 0.04);
    return c;
  };
  const rustColour = (x, y) => {
    const c = [70, 53, 42];
    mix(c, [99, 84, 71], sm(0.40, 0.68, fbm(x / 34, y / 34, 21)));
    mix(c, [130, 85, 52], sm(0.50, 0.76, fbm(x / 19, y / 26, 31)) * 0.85);
    mix(c, [52, 40, 33], sm(0.55, 0.80, fbm(x / 26, y / 20, 41)) * 0.7);
    mix(c, [112, 108, 100], sm(0.66, 0.82, fbm(x / 22, y / 15, 43)) * 0.55);   // worn through to grey
    return c;
  };
  const put = (x, y, c) => {
    const i = (y * W + x) * 4, gr = 1 + (vnoise(x / 1.7, y / 1.7, 55) - 0.5) * 0.11;
    d[i] = c[0] * gr; d[i + 1] = c[1] * gr; d[i + 2] = c[2] * gr; d[i + 3] = 255;
  };
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) put(x, y, steelAt(x, y));

  for (const f of Object.keys(FACES)) {
    const [cx, cy, cw, ch] = FACES[f].cell;
    const side = f !== "T" && f !== "D";
    for (let y = cy; y < cy + ch; y++) for (let x = cx; x < cx + cw; x++) {
      const c = steelAt(x, y);
      // paint, its edge ragged
      const jx = Math.round((fbm(x / 18, y / 18, 61) - 0.5) * 14), jy = Math.round((fbm(x / 18, y / 18, 71) - 0.5) * 14);
      const mi = (Math.min(cy + ch - 1, Math.max(cy, y + jy)) * W + Math.min(cx + cw - 1, Math.max(cx, x + jx))) * 4;
      const reg = md[mi + 3] > 128 ? Math.round(md[mi] / 60) : 0;
      if (reg) {
        const p = PAINT[names[reg]].slice();
        const fade = fbm(x / 60, y / 45, 81);
        mix(p, [150, 147, 136], sm(0.45, 0.8, fade) * 0.34);
        const k = 1 + (fbm(x / 30, y / 30, 83) - 0.5) * 0.18;
        p[0] *= k; p[1] *= k; p[2] *= k;
        const worn = sm(0.66, 0.74, fbm(x / 14, y / 22, 85)) * sm(0.45, 0.6, fbm(x / 70, y / 70, 87));
        mix(c, p, 0.94 - worn * 0.8);
      }
      // rust: the bottom third, and the deep folds
      let low = 0;
      if (side) {
        const wy = (cy + ch / 2 - y) / S + H.y;
        const edge = 0.118 + (fbm(x / 55, y / 80, 91) - 0.5) * 0.10 + (fbm(x / 7, y / 30, 93) - 0.5) * 0.035;
        low = sm(edge + 0.038, edge - 0.030, wy);
      } else if (f === "D") low = 0.9;
      let fold = 0;
      for (const s of folds[f]) {
        if (s.deep <= 0) continue;
        const dx = s.x1 - s.x0, dy = s.y1 - s.y0;
        const t = Math.min(1, Math.max(0, ((x - s.x0) * dx + (y - s.y0) * dy) / (dx * dx + dy * dy)));
        const ex = x - s.x0 - dx * t, ey = y - s.y0 - dy * t;
        const reach = (s.gap ? 17 : 13) * (0.35 + 1.3 * fbm(x / 34, y / 34, 95)) * (ey > 0 ? 1.7 : 1);
        const dist = Math.hypot(ex, ey) - (s.gap ? 8 * (s.w0 + (s.w1 - s.w0) * t) : 0);
        fold = Math.max(fold, sm(reach, 0, dist) * s.deep * sm(0.30, 0.58, fbm(x / 48, y / 48, 97)));
      }
      const speck = fbm(x / 6, y / 6, 99);
      const runs = side ? sm(0.62, 0.80, fbm(x / 8, y / 75, 121)) * sm(0.19, 0.13, (cy + ch / 2 - y) / S + H.y) * 0.5 : 0;
      const amount = Math.max(low * (0.72 + 0.55 * sm(0.3, 0.65, fbm(x / 40, y / 40, 101))), fold, runs);
      if (amount > 0.01) mix(c, rustColour(x, y), Math.min(0.94, amount * (0.9 + speck * 0.2)));
      put(x, y, c);
    }
  }
  // sheets: flap and tabs
  for (const { rect: [rx, ry, rw, rh], colour } of sheets) {
    for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) {
      const c = steelAt(x, y);
      const u = (x - rx) / rw, t = 1 - (y - ry) / rh;       // t: 0 root, 1 tip
      if (PAINT[colour]) {
        const p = PAINT[colour].slice();
        mix(p, [150, 147, 136], sm(0.45, 0.8, fbm(x / 40, y / 40, 81)) * 0.32);
        const bare = sm(0.78, 0.96, t + (fbm(x / 11, y / 11, 103) - 0.5) * 0.5);
        mix(c, p, 0.94 * (1 - bare));
      }
      const root = sm(0.30, 0.0, t + (fbm(x / 14, y / 14, 105) - 0.5) * 0.45);
      const tip = sm(0.82, 1.02, t + (fbm(x / 8, y / 8, 107) - 0.5) * 0.4);
      const sideEdge = sm(0.09, 0, Math.min(u, 1 - u) + (fbm(x / 9, y / 9, 109) - 0.5) * 0.13);
      const amount = Math.max(root, tip * 0.85, sideEdge * 0.8);
      if (amount > 0.01) mix(c, rustColour(x, y), amount * 0.92);
      put(x, y, c);
    }
  }
  // the dark under each sheet edge, with two thinner sheets showing inside it
  for (let y = 0; y < 128; y++) for (let x = 800; x < W; x++) {
    const t = Math.min(1, Math.max(0, (y - GAP[1]) / GAP[3]));
    const c = [40, 33, 29];
    mix(c, [20, 17, 16], sm(0.1, 0.45, t));
    mix(c, rustColour(x, y), sm(0.5, 0.9, fbm(x / 16, y / 16, 111)) * 0.45);
    const l1 = 0.46 + (fbm(x / 40, 0, 113) - 0.5) * 0.3, l2 = 0.76 + (fbm(x / 55, 3, 115) - 0.5) * 0.26;
    mix(c, [112, 100, 88], sm(0.075, 0.02, Math.abs(t - l1)) * sm(0.35, 0.55, fbm(x / 30, 1, 117)));
    mix(c, [128, 88, 60], sm(0.065, 0.02, Math.abs(t - l2)) * sm(0.4, 0.6, fbm(x / 24, 5, 119)) * 0.85);
    mix(c, [158, 154, 144], sm(0.09, 0.02, t) * 0.8);      // the lip's cut edge
    put(x, y, c);
  }
  g.putImageData(img, 0, 0);

  // ---------- marks drawn over: creases, sheet edges, squashed cans, a scrap of print ----------
  const hc = document.createElement("canvas"); hc.width = hc.height = W;
  const hg = hc.getContext("2d", { willReadFrequently: true });
  hg.fillStyle = "rgb(128,128,128)"; hg.fillRect(0, 0, W, W);
  const clip = (f, fn) => {
    const [x, y, w, h] = FACES[f].cell;
    for (const c of [g, hg]) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); }
    fn();
    g.restore(); hg.restore();
  };
  // a tapered sliver along a line: thick in the middle, nothing at the ends
  const sliver = (c, x0, y0, x1, y1, off, w, style, kink = 0) => {
    const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const at = (t, o) => [x0 + dx * t + nx * (off + o), y0 + dy * t + ny * (off + o)];
    c.fillStyle = style; c.beginPath();
    c.moveTo(...at(0, 0));
    c.lineTo(...at(0.38, w / 2 + kink)); c.lineTo(...at(0.7, w * 0.3 - kink * 0.5));
    c.lineTo(...at(1, 0));
    c.lineTo(...at(0.7, -w * 0.3 - kink * 0.5)); c.lineTo(...at(0.38, -w / 2 + kink));
    c.closePath(); c.fill();
  };
  const crease = (x0, y0, x1, y1, w, str, kink) => {
    if (x0 > x1) { [x0, y0, x1, y1] = [x1, y1, x0, y0]; }
    g.filter = "blur(1.2px)";
    sliver(g, x0, y0, x1, y1, -w * 0.45, w, `rgba(214,208,192,${0.50 * str})`, kink);
    sliver(g, x0, y0, x1, y1, w * 0.45, w * 1.15, `rgba(24,19,16,${0.58 * str})`, kink);
    g.filter = "none";
    hg.filter = "blur(2px)";
    sliver(hg, x0, y0, x1, y1, -w * 0.4, w * 1.5, `rgba(255,255,255,${0.55 * str})`, kink);
    sliver(hg, x0, y0, x1, y1, w * 0.55, w * 1.3, `rgba(0,0,0,${0.55 * str})`, kink);
    hg.filter = "none";
  };

  for (const f of Object.keys(FACES)) clip(f, () => {
    const { pts, id, lines } = info[f];
    for (const l of lines) for (let i = 1; i < l.length; i++) {
      const p = pts[id[l[i - 1]]], q = pts[id[l[i]]];
      const [x0, y0] = toPx(f, p.a, p.b), [x1, y1] = toPx(f, q.a, q.b);
      if (p.gap || q.gap) {
        // bright cut edge on the lip, and a second sheet lying on it
        const P = p.lip ? toPx(f, ...Object.values(ab(f, p.lip))) : [x0, y0];
        const Q = q.lip ? toPx(f, ...Object.values(ab(f, q.lip))) : [x1, y1];
        const [a, b] = P[0] < Q[0] ? [P, Q] : [Q, P];
        g.filter = "blur(0.7px)";
        sliver(g, a[0], a[1], b[0], b[1], -1.5, 5, "rgba(196,190,176,0.75)", 1);
        const s = 0.08 + rnd() * 0.2, e = 0.7 + rnd() * 0.25, lift = -9 - rnd() * 6;
        const lp = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        sliver(g, ...lp(s), ...lp(e), lift, 4.5, "rgba(30,23,18,0.62)", 1.5);
        sliver(g, ...lp(s), ...lp(e), lift - 3.5, 3.5, "rgba(200,193,176,0.55)", 1.5);
        g.filter = "none";
        sliver(hg, ...lp(s), ...lp(e), lift, 6, "rgba(0,0,0,0.6)", 1.5);
        sliver(hg, ...lp(s), ...lp(e), lift - 6, 7, "rgba(255,255,255,0.5)", 1.5);
      } else {
        const ex = (x1 - x0) * 0.06, ey = (y1 - y0) * 0.06;
        crease(x0 - ex, y0 - ey, x1 + ex, y1 + ey, 6 + rnd() * 4, 0.55 + rnd() * 0.35, (rnd() - 0.5) * 4);
      }
    }
    // shorter pressed creases between the folds, bunched and at uneven slants
    const [cx, cy, cw, ch] = FACES[f].cell;
    for (let k = 0; k < 4; k++) {
      const x = cx + cw * (0.14 + rnd() * 0.72), y = cy + ch * (0.12 + rnd() * 0.76);
      const a = (rnd() - 0.5) * 1.5 + (k === 3 ? 1.4 : 0), L = 34 + rnd() * 90;
      const dx = Math.cos(a) * L / 2, dy = Math.sin(a) * L / 2;
      crease(x - dx, y - dy, x + dx, y + dy, 4 + rnd() * 4, 0.35 + rnd() * 0.45, (rnd() - 0.5) * 6);
      if (k % 2 === 0) crease(x - dx * 0.4 + 7, y - dy * 0.4 + 11, x + dx * 0.8 + 4, y + dy * 0.8 + 14, 3.5, 0.4, 2);
    }
  });

  // squashed cans: an oval end with its rim, a pinched body with ribs
  for (const [f, a, b, ang, len, wid, col] of CANS) clip(f, () => {
    const [x, y] = toPx(f, a, b), L = len * S, H2 = wid * S;
    for (const c of [g, hg]) { c.save(); c.translate(x, y); c.rotate(ang); }
    const body = (c) => {
      c.beginPath();
      c.moveTo(-L / 2, -H2 / 2); c.lineTo(-L * 0.12, -H2 * 0.42); c.lineTo(L * 0.04, -H2 * 0.28); c.lineTo(L / 2, -H2 * 0.46);
      c.lineTo(L * 0.46, H2 * 0.44); c.lineTo(L * 0.10, H2 * 0.30); c.lineTo(-L * 0.10, H2 * 0.50); c.lineTo(-L * 0.48, H2 * 0.46);
      c.closePath();
    };
    g.save(); g.globalAlpha = 0.88; g.shadowColor = "rgba(14,10,8,0.95)"; g.shadowBlur = 11; g.shadowOffsetY = 3;
    const base = PAINT[col], grad = g.createLinearGradient(0, -H2 / 2, 0, H2 / 2);
    const tone = (k) => `rgb(${base.map((v) => Math.round(v * k)).join(",")})`;
    grad.addColorStop(0, tone(1.0)); grad.addColorStop(0.35, tone(0.82)); grad.addColorStop(1, tone(0.48));
    g.fillStyle = grad; body(g); g.fill(); g.restore();
    hg.filter = "blur(2px)"; hg.fillStyle = "rgb(190,190,190)"; body(hg); hg.fill(); hg.filter = "none";
    g.save(); body(g); g.clip();
    for (let k = 0; k < 140; k++) {       // grime and rust on the can, mostly at its ends
      const end = rnd() < 0.5 ? -1 : 1;
      g.fillStyle = `rgba(${70 + rnd() * 40},${44 + rnd() * 20},${28},${0.14 + rnd() * 0.2})`;
      g.beginPath(); g.arc(end * L * (0.5 - rnd() * rnd() * 0.55), (rnd() - 0.5) * H2, 1.5 + rnd() * 5, 0, 7); g.fill();
    }
    g.restore();
    for (const [at, w, s] of [[-0.29, 3, 1], [-0.20, 2.5, 0.8], [0.19, 3, 0.9]]) {   // ribs
      sliver(g, L * at, -H2 * 0.46, L * at + 3, H2 * 0.46, -2, w, `rgba(205,198,180,${0.45 * s})`, 2);
      sliver(g, L * at, -H2 * 0.46, L * at + 3, H2 * 0.46, 1.5, w, `rgba(30,22,18,${0.7 * s})`, 2);
    }
    sliver(g, -L * 0.14, -H2 * 0.4, L * 0.16, H2 * 0.38, 0, 7, "rgba(28,21,17,0.65)", 3);   // the pinch
    sliver(hg, -L * 0.14, -H2 * 0.4, L * 0.16, H2 * 0.38, 0, 9, "rgba(0,0,0,0.8)", 3);
    // the end, pressed oval, with its rolled rim
    for (const c of [g, hg]) { c.beginPath(); c.ellipse(-L / 2, 0, H2 * 0.20, H2 * 0.50, 0.08, 0, 7); }
    g.fillStyle = "rgb(82,72,62)"; g.fill();
    hg.fillStyle = "rgb(150,150,150)"; hg.fill();
    g.lineWidth = 2.5; g.strokeStyle = "rgba(168,160,144,0.7)"; g.stroke();
    hg.lineWidth = 4; hg.strokeStyle = "rgb(245,245,245)"; hg.stroke();
    g.beginPath(); g.ellipse(-L / 2 + 1, 2, H2 * 0.10, H2 * 0.30, 0.08, 0, 7);
    g.lineWidth = 2.5; g.strokeStyle = "rgba(45,32,24,0.75)"; g.stroke();
    g.restore(); hg.restore();
  });

  // the raised cans: a shadow round their feet, then the unrolled skin and the two ends
  for (const [f, B] of Object.entries(BOSSES)) {
    clip(f, () => {
      g.filter = "blur(5px)"; g.strokeStyle = "rgba(18,13,10,0.8)"; g.lineWidth = 11; g.beginPath();
      canShape(B, 0.004).forEach(([u, v], i) => g[i ? "lineTo" : "moveTo"](...toPx(f, u, v)));
      g.closePath(); g.stroke(); g.filter = "none";
    });
    const col = B[7], [x, y, w, h] = B[8], [ex, ey, ew, eh] = B[9];
    const base = PAINT[col], tone = (k) => `rgb(${base.map((v) => Math.round(v * k)).join(",")})`;
    const blot = (bx, by, bw, bh, n) => {
      for (let k = 0; k < n; k++) {
        g.fillStyle = `rgba(${68 + rnd() * 48},${46 + rnd() * 24},${30},${0.12 + rnd() * 0.2})`;
        g.beginPath(); g.arc(bx + rnd() * bw, by + rnd() * bh, 1.5 + rnd() * 6, 0, 7); g.fill();
      }
    };
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    const grad = g.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, tone(0.55)); grad.addColorStop(0.32, tone(0.9)); grad.addColorStop(0.5, tone(1.1)); grad.addColorStop(0.68, tone(0.9)); grad.addColorStop(1, tone(0.55));
    g.fillStyle = grad; g.fillRect(x, y, w, h);
    for (const [at, wide] of [[0, 1], [1, -1]]) {
      // bare steel shoulder, rolled rim and the dark groove inside it
      const x0 = x + at * w;
      g.fillStyle = "rgb(128,124,114)"; g.fillRect(x0 - (wide < 0 ? 26 : 0), y, 26, h);
      g.fillStyle = "rgb(178,172,158)"; g.fillRect(x0 - (wide < 0 ? 9 : 0), y, 9, h);
      g.fillStyle = "rgba(40,28,20,0.8)"; g.fillRect(x0 + wide * 11 - 2, y, 4, h);
      blot(x0 - 22, y, 44, h, 45);
    }
    blot(x, y + h * 0.72, w, h * 0.28, 40); blot(x, y, w, h * 0.25, 30);
    for (const [at, k] of [[0.24, 1], [0.33, 0.6], [0.76, 0.85]]) {
      sliver(g, x + w * at, y, x + w * at + 4, y + h, -2, 4, `rgba(214,206,188,${0.55 * k})`);
      sliver(g, x + w * at, y, x + w * at + 4, y + h, 3, 5, `rgba(30,22,18,${0.6 * k})`);
    }
    sliver(g, x + w * 0.47, y + h * 0.06, x + w * 0.55, y + h * 0.94, 0, 17, "rgba(28,20,16,0.8)", 2);
    sliver(g, x + w * 0.47, y + h * 0.06, x + w * 0.55, y + h * 0.94, -12, 8, "rgba(220,212,194,0.6)", 2);
    g.restore();
    g.save(); g.beginPath(); g.rect(ex, ey, ew, eh); g.clip();
    g.fillStyle = "rgb(96,88,76)"; g.fillRect(ex, ey, ew, eh);
    blot(ex, ey, ew, eh, 24);
    g.lineWidth = 6; g.strokeStyle = "rgb(172,166,152)"; g.beginPath(); g.ellipse(ex + ew / 2, ey + eh, ew * 0.40, eh * 0.84, 0, Math.PI, 2 * Math.PI); g.stroke();
    g.lineWidth = 3; g.strokeStyle = "rgba(42,30,22,0.85)"; g.beginPath(); g.ellipse(ex + ew / 2, ey + eh, ew * 0.22, eh * 0.48, 0, Math.PI, 2 * Math.PI); g.stroke();
    g.restore();
  }

  // the flap is pressed sheet too: a long fold, two shorter ones and a rubbed cut edge
  {
    const [x, y, w, h] = sheets[0].rect;
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    crease(x + 2, y + h * 0.36, x + w - 2, y + h * 0.60, 9, 0.95, 4);
    crease(x + w * 0.20, y + h * 0.12, x + w * 0.74, y + h * 0.40, 6, 0.6, -3);
    crease(x + w * 0.34, y + h * 0.90, x + w * 0.90, y + h * 0.66, 6, 0.7, 3);
    g.filter = "blur(0.8px)";
    for (const [x0, y0, x1, y1] of [[x + 6, y + 6, x + w * 0.8, y + 7], [x + w - 7, y + h * 0.08, x + w - 6, y + h * 0.9], [x + 7, y + h * 0.25, x + 6, y + h - 6]])
      sliver(g, x0, y0, x1, y1, 0, 7, "rgba(196,190,174,0.8)", 2);
    g.filter = "none";
    g.restore();
  }

  // the high edges where the sheet rolls over are rubbed back to grey metal
  for (const f of Object.keys(FACES)) clip(f, () => {
    const { pts, ring } = info[f];
    ring.forEach((i, k) => {
      const p = pts[i], q = pts[ring[(k + 1) % ring.length]];
      const [x0, y0] = toPx(f, p.a, p.b), [x1, y1] = toPx(f, q.a, q.b);
      if (rnd() < 0.25) return;
      const s = rnd() * 0.3, e = 0.65 + rnd() * 0.35, at = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
      g.filter = "blur(1.5px)";
      sliver(g, ...at(s), ...at(e), 0, 5 + rnd() * 4, `rgba(188,183,170,${0.3 + rnd() * 0.35})`, (rnd() - 0.5) * 3);
      sliver(g, ...at(s), ...at(e), 7, 4, "rgba(34,26,20,0.3)", 1);
      g.filter = "none";
    });
  });

  clip("R", () => {
    g.filter = "blur(9px)"; g.fillStyle = "rgba(30,22,17,0.72)"; g.beginPath();
    const hollow = [[-0.090, 0.046], [0.072, 0.056], [0.062, -0.076], [-0.074, -0.080]];
    hollow.forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](...toPx("R", a, b)));
    g.fill(); g.filter = "none";
  });

  // a scrap of invented print on the front's cream sheet and on the back's
  const print = (f, a, b, ang, text, size, colour) => clip(f, () => {
    const [x, y] = toPx(f, a, b);
    g.save(); g.translate(x, y); g.rotate(ang);
    g.font = `bold ${size}px Arial Narrow, Arial, sans-serif`; g.textAlign = "center"; g.fillStyle = colour;
    g.fillText(text, 0, 0);
    g.fillRect(-size * 2.2, size * 0.28, size * 3.4, 4);
    for (let k = 0; k < 130; k++) {
      g.fillStyle = `rgba(150,142,120,${rnd() * 0.5})`;
      g.fillRect((rnd() - 0.5) * size * 4.6, -size * rnd(), 1 + rnd() * 4, 1 + rnd() * 3);
    }
    g.restore();
  });
  print("F", 0.094, 0.114, -0.14, "ORCHAR", 30, "rgba(108,56,46,0.85)");
  print("B", 0.020, -0.004, 0.11, "ILSEN No.4", 28, "rgba(58,78,92,0.8)");

  // normal map from the height drawing
  const hd = hg.getImageData(0, 0, W, W).data;
  for (let i = 0; i < W * W; i++) height[i] = hd[i * 4] / 255;
  const nc = document.createElement("canvas"); nc.width = nc.height = W;
  const ng = nc.getContext("2d");
  const nimg = ng.createImageData(W, W), nd = nimg.data;
  const K = 3.2;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const gx = (height[y * W + Math.min(W - 1, x + 1)] - height[y * W + Math.max(0, x - 1)]) * K;
    const gy = (height[Math.min(W - 1, y + 1) * W + x] - height[Math.max(0, y - 1) * W + x]) * K;
    const l = Math.hypot(gx, gy, 1);
    nd[i * 4] = (-gx / l * 0.5 + 0.5) * 255; nd[i * 4 + 1] = (gy / l * 0.5 + 0.5) * 255; nd[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; nd[i * 4 + 3] = 255;
  }
  ng.putImageData(nimg, 0, 0);

  const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const normalMap = new THREE.CanvasTexture(nc); normalMap.anisotropy = 8;
  const props = { map, normalMap, roughness: 0.58, metalness: 0.32 };
  const body = new THREE.MeshStandardMaterial(props);
  const sheet = new THREE.MeshStandardMaterial({ ...props, side: THREE.DoubleSide });

  // ---------- geometry: smooth where a sheet only bends, hard at real folds ----------
  const normals = tris.map((t) => t.p[1].clone().sub(t.p[0]).cross(t.p[2].clone().sub(t.p[0])));
  const units = normals.map((n) => n.clone().normalize());
  const at = new Map();
  const k3 = (p) => `${p.x.toFixed(5)},${p.y.toFixed(5)},${p.z.toFixed(5)}`;
  tris.forEach((t, i) => t.p.forEach((p) => { const k = k3(p); if (!at.has(k)) at.set(k, []); at.get(k).push(i); }));
  const group = new THREE.Group();
  group.name = "crushed metal cube";
  const lift = H.y;
  for (const [isSheet, mat, name] of [[false, body, "bale"], [true, sheet, "torn sheets"]]) {
    const pos = [], nor = [], uv = [];
    tris.forEach((t, i) => {
      if (t.sheet !== isSheet) return;
      t.p.forEach((p, k) => {
        const n = V(0, 0, 0);
        for (const j of at.get(k3(p))) if (tris[j].group === t.group && units[j].dot(units[i]) > (t.group.startsWith("can") ? 0.35 : 0.9)) n.add(normals[j]);
        n.normalize();
        pos.push(p.x, p.y + lift, p.z); nor.push(n.x, n.y, n.z);
        uv.push(t.uv[k][0] / W, 1 - t.uv[k][1] / W);
      });
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
