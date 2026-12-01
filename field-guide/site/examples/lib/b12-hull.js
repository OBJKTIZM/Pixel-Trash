/* Convex hulls and mass properties. Plain numbers only, so it also runs in a worker. Points are [x, y, z].

   hullOf(points, { flat })   { verts, faces: [{ loop, n, d }], edges: [{ a, b, f, g }] }
                              faces are whole polygons: triangles within `flat` degrees of each other are joined
   massOf(hull)               { volume, center, inertia } of a solid hull, inertia per unit of mass about its center
   extremes(points, ...)      the points that stick out furthest, for a hull with few corners */
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.sqrt(dot(a, a));
export const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

// Triangles of the hull of a point cloud, one point added at a time.
export function hullTriangles(input) {
  const seen = new Set(), P = [];
  for (const p of input) { const k = p.map((v) => Math.round(v * 1e6)).join(); if (!seen.has(k)) { seen.add(k); P.push([p[0], p[1], p[2]]); } }
  const lo = [0, 1, 2].map((k) => Math.min(...P.map((p) => p[k]))), hi = [0, 1, 2].map((k) => Math.max(...P.map((p) => p[k])));
  const scale = len(sub(hi, lo)), eps = scale * 1e-6;
  const far = (f) => { let at = 0, best = -1; P.forEach((p, i) => { const v = f(p); if (v > best) { best = v; at = i; } }); return at; };
  const a = far((p) => -p[0] - p[1] * 1e-3), b = far((p) => len(sub(p, P[a]))), ab = unit(sub(P[b], P[a]));
  const c = far((p) => len(cross(sub(p, P[a]), ab))), n0 = unit(cross(sub(P[b], P[a]), sub(P[c], P[a])));
  const d = far((p) => Math.abs(dot(sub(p, P[a]), n0)));
  const mid = [0, 1, 2].map((k) => (P[a][k] + P[b][k] + P[c][k] + P[d][k]) / 4);
  let faces = new Set();
  const edges = new Map(), key = (i, j) => i * 100000 + j;
  const put = (i, j, k) => {
    const n = unit(cross(sub(P[j], P[i]), sub(P[k], P[i]))), f = { v: [i, j, k], n, d: dot(n, P[i]) };
    faces.add(f);
    edges.set(key(i, j), f); edges.set(key(j, k), f); edges.set(key(k, i), f);
  };
  for (const [i, j, k] of [[a, b, c], [a, c, d], [a, d, b], [b, d, c]]) {
    const n = cross(sub(P[j], P[i]), sub(P[k], P[i]));
    if (dot(n, sub(P[i], mid)) > 0) put(i, j, k); else put(i, k, j);
  }
  P.forEach((p, i) => {
    if (i === a || i === b || i === c || i === d) return;
    let top = null, best = eps;
    for (const f of faces) { const h = dot(f.n, p) - f.d; if (h > best) { best = h; top = f; } }
    if (!top) return;
    const seenFrom = new Set([top]), stack = [top], rim = [];
    while (stack.length) {
      const f = stack.pop();
      for (let e = 0; e < 3; e++) {
        const u = f.v[e], v = f.v[(e + 1) % 3], g = edges.get(key(v, u));
        if (seenFrom.has(g)) continue;
        if (dot(g.n, p) - g.d > eps * 0.5) { seenFrom.add(g); stack.push(g); }
      }
    }
    for (const f of seenFrom) for (let e = 0; e < 3; e++) { const u = f.v[e], v = f.v[(e + 1) % 3]; if (!seenFrom.has(edges.get(key(v, u)))) rim.push([u, v]); }
    for (const f of seenFrom) faces.delete(f);
    for (const [u, v] of rim) put(u, v, i);
  });
  faces = [...faces];
  return { points: P, tris: faces.map((f) => f.v) };
}

export function hullOf(input, { flat = 1 } = {}) {
  const { points, tris } = hullTriangles(input), limit = Math.cos((flat * Math.PI) / 180);
  const T = tris.map((v) => { const c = cross(sub(points[v[1]], points[v[0]]), sub(points[v[2]], points[v[0]])); return { v, area: len(c) / 2, n: unit(c), group: -1 }; });
  const key = (i, j) => i * 100000 + j, owner = new Map();
  T.forEach((t, i) => { for (let e = 0; e < 3; e++) owner.set(key(t.v[e], t.v[(e + 1) % 3]), i); });
  // Join flat neighbors, largest triangles first so slivers follow them.
  const groups = [];
  for (const i of T.map((_, k) => k).sort((x, y) => T[y].area - T[x].area)) {
    if (T[i].group >= 0) continue;
    const id = groups.length, seed = T[i].n, list = [i], stack = [i];
    T[i].group = id;
    while (stack.length) {
      const t = T[stack.pop()];
      for (let e = 0; e < 3; e++) {
        const k = owner.get(key(t.v[(e + 1) % 3], t.v[e])), o = T[k];
        if (o.group < 0 && (dot(o.n, seed) > limit || o.area < 1e-12)) { o.group = id; list.push(k); stack.push(k); }
      }
    }
    groups.push(list);
  }
  // Outline of each group
  let faces = groups.map((list, id) => {
    const next = new Map();
    for (const i of list) for (let e = 0; e < 3; e++) { const u = T[i].v[e], v = T[i].v[(e + 1) % 3]; if (T[owner.get(key(v, u))].group !== id) next.set(u, v); }
    const loop = [], first = next.keys().next().value;
    let at = first;
    do { loop.push(at); at = next.get(at); } while (at !== undefined && at !== first && loop.length <= next.size);
    return loop;
  });
  // Drop corners that only two faces share: they lie along a straight edge.
  const uses = new Map();
  for (const l of faces) for (const v of l) uses.set(v, (uses.get(v) || 0) + 1);
  faces = faces.map((l) => l.filter((v) => uses.get(v) > 2)).filter((l) => l.length > 2);
  const map = new Map(), verts = [];
  for (const l of faces) l.forEach((v, i) => { if (!map.has(v)) { map.set(v, verts.length); verts.push(points[v]); } l[i] = map.get(v); });
  const out = faces.map((loop) => {
    let n = [0, 0, 0];
    for (let i = 1; i + 1 < loop.length; i++) n = add(n, cross(sub(verts[loop[i]], verts[loop[0]]), sub(verts[loop[i + 1]], verts[loop[0]])));
    n = unit(n);
    return { loop, n, d: Math.max(...loop.map((v) => dot(n, verts[v]))) };
  });
  const half = new Map(), edges = [];
  out.forEach((f, k) => f.loop.forEach((a, i) => {
    const b = f.loop[(i + 1) % f.loop.length], other = half.get(key(b, a));
    if (other !== undefined) edges.push({ a: b, b: a, f: other, g: k }); else half.set(key(a, b), k);
  }));
  return { verts, faces: out, edges };
}

export function massOf({ verts, faces }) {
  let V = 0, C = [0, 0, 0];
  const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const { loop } of faces) for (let i = 1; i + 1 < loop.length; i++) {
    const [a, b, c] = [verts[loop[0]], verts[loop[i]], verts[loop[i + 1]]], v = dot(a, cross(b, c)) / 6, s = add(add(a, b), c);
    V += v; C = add(C, s, v / 4);
    for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) M[p][q] += (v / 20) * (a[p] * a[q] + b[p] * b[q] + c[p] * c[q] + s[p] * s[q]);
  }
  C = C.map((x) => x / V);
  for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) M[p][q] = M[p][q] / V - C[p] * C[q];
  const t = M[0][0] + M[1][1] + M[2][2];
  return { volume: V, center: C, inertia: [0, 1, 2].flatMap((p) => [0, 1, 2].map((q) => (p === q ? t : 0) - M[p][q])) };
}

// Few, well spread points: the furthest one in each of around * up directions, measured on a unit box so flat things keep their corners.
export function extremes(points, around = 12, up = [-1.2, -0.25, 0.25, 1.2]) {
  const lo = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k]))), size = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])) - lo[k] || 1);
  const out = new Set();
  for (const y of up) for (let i = 0; i < around; i++) {
    const t = ((i + 0.5) / around) * Math.PI * 2, n = [Math.cos(t) / size[0], y / size[1], Math.sin(t) / size[2]];
    let best = -Infinity, at = null;
    for (const p of points) { const v = dot(n, p); if (v > best + 1e-9) { best = v; at = p; } }
    out.add(at);
  }
  return [...out];
}
