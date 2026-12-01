/* Breaks a shell with real thickness into closed pieces, for the b10 glass cards.

   A shell is { outer, inner, nOut, nIn, uv, index, edge, tag }: matching lists of points (x, y, z) on both sides of the wall,
   triangles in index, edge[t * 3 + k] = 1 where side k of triangle t is the open rim, and a tag per triangle.
   Pieces are the points nearest to each site. Every triangle is clipped exactly, so neighboring pieces share their cut
   faces point for point and nothing is lost between them. */
import * as THREE from "three";
import { clamp, fbm, random, TAU } from "./b10-kit.js";

const V = (a, i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const keyOf = (p) => `${Math.round(p[0] * 2e6)},${Math.round(p[1] * 2e6)},${Math.round(p[2] * 2e6)}`;

// A shell from rows of [outer radius, outer height, inner radius, inner height] in metres, turned around the axis.
export function turnedShell(rows, sides, tagOf = () => 0) {
  const outer = [], inner = [], nOut = [], nIn = [], uv = [], index = [], edge = [], tag = [];
  const slope = (j, r, y, flip) => {
    const a = rows[Math.max(0, j - 1)], b = rows[Math.min(rows.length - 1, j + 1)], d = [b[r] - a[r], b[y] - a[y]], l = Math.hypot(...d) || 1;
    return [(d[1] / l) * flip, (-d[0] / l) * flip];
  };
  rows.forEach((row, j) => {
    const [oR, oY] = slope(j, 0, 1, 1), [iR, iY] = slope(j, 2, 3, -1);
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * TAU - Math.PI, s = Math.sin(a), c = Math.cos(a);
      outer.push(s * row[0], row[1], c * row[0]); inner.push(s * row[2], row[3], c * row[2]);
      nOut.push(s * oR, oY, c * oR); nIn.push(s * iR, iY, c * iR); uv.push(i / sides, row[1]);
    }
  });
  const n = sides + 1, add = (a, b, c, e, t) => { index.push(a, b, c); edge.push(...e); tag.push(t); };
  for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < sides; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1, t = tagOf(i, j), top = j + 2 === rows.length ? 1 : 0;
    if (rows[j][0] > 0) add(a, b, d, [0, 0, 0], t);
    add(a, d, c, [0, top, 0], t);
  }
  return { outer, inner, nOut, nIn, uv, index, edge, tag };
}

// Sites, close together near a point of impact and farther apart away from it. at(rnd) gives a random point on the shell.
export function sitesFor(count, seed, at, impact, fixed = []) {
  const rnd = random(seed, "sites"), list = [...fixed];
  const size = (p) => 0.008 + 0.55 * Math.hypot(...sub(p, impact));
  while (list.length < count) {
    let best = null, far = -1;
    for (let k = 0; k < 40; k++) {
      const p = at(rnd), d = Math.min(...list.map((q) => Math.hypot(...sub(p, q))), 9) / size(p);
      if (d > far) { far = d; best = p; }
    }
    list.push(best);
  }
  return list;
}

export function shatter(shell, sites, { wobble = 0.0045, scale = 46, seed = 1 } = {}) {
  const { outer, inner, nOut, nIn, uv, index, edge, tag } = shell, count = outer.length / 3, warped = [];
  for (let i = 0; i < count; i++) {
    const [x, y, z] = V(outer, i);
    warped.push([0, 1, 2].map((k) => [x, y, z][k] + (fbm(x * scale + k * 31 + seed * 7, y * scale, z * scale - k * 17, 3) - 0.5) * 2 * wobble));
  }
  const size = sites.map((s) => dot(s, s)), pieces = [];
  const point = (b, ids) => {
    const l = (arr) => [0, 1, 2].map((k) => b[0] * arr[ids[0] * 3 + k] + b[1] * arr[ids[1] * 3 + k] + b[2] * arr[ids[2] * 3 + k]);
    const O = l(outer);
    return { O, I: l(inner), NO: unit(l(nOut)), NI: unit(l(nIn)), T: [0, 1].map((k) => b[0] * uv[ids[0] * 2 + k] + b[1] * uv[ids[1] * 2 + k] + b[2] * uv[ids[2] * 2 + k]), key: keyOf(O) };
  };
  sites.forEach((s, si) => {
    const polys = [];
    for (let t = 0; t < index.length; t += 3) {
      const ids = [index[t], index[t + 1], index[t + 2]];
      let poly = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], sides = [edge[t] ? "rim" : "", edge[t + 1] ? "rim" : "", edge[t + 2] ? "rim" : ""];
      for (let sj = 0; sj < sites.length && poly.length; sj++) {
        if (sj === si) continue;
        const d = sub(s, sites[sj]), k = size[sj] - size[si], f = ids.map((i) => 2 * dot(warped[i], d) + k);
        if (f[0] >= 0 && f[1] >= 0 && f[2] >= 0) continue;
        if (f[0] < 0 && f[1] < 0 && f[2] < 0) { poly = []; break; }
        const next = [], tags = [], val = poly.map((b) => dot(b, f));
        poly.forEach((b, i) => {
          const j = (i + 1) % poly.length, inA = val[i] >= 0, inB = val[j] >= 0;
          const meet = () => { const u = val[i] / (val[i] - val[j]), q = poly[j]; return [0, 1, 2].map((n) => b[n] + (q[n] - b[n]) * u); };
          if (inA) { next.push(b); tags.push(sides[i]); }
          if (inA && !inB) { next.push(meet()); tags.push("cut"); }
          if (!inA && inB) { next.push(meet()); tags.push(sides[i]); }
        });
        poly = next; sides = tags;
      }
      if (poly.length > 2) polys.push({ pts: poly.map((b) => point(b, ids)), sides, tag: tag[t / 3] });
    }
    // One site can own more than one loose part: each becomes a piece of its own.
    const parent = polys.map((_, i) => i), find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i]))), seen = new Map();
    polys.forEach((p, i) => p.pts.forEach(({ key }) => { if (seen.has(key)) parent[find(i)] = find(seen.get(key)); else seen.set(key, i); }));
    const sets = new Map();
    polys.forEach((p, i) => { const r = find(i); if (!sets.has(r)) sets.set(r, []); sets.get(r).push(p); });
    pieces.push(...sets.values());
  });
  return pieces.map(build).filter((p) => p.outside > 1e-9);
}

// The whole shell as one closed piece, measured the same way as the pieces.
export const wholeOf = (shell) => shatter(shell, [[0, 0, 0]])[0];

function build(polys) {
  const groups = [[], [], []], labels = [];                // surfaces, cut faces, rim
  let outside = 0, volume = 0, sum = [0, 0, 0], normal = [0, 0, 0];
  const face = (list, a, b, c, na, nb, nc) => {
    const n = cross(sub(b, a), sub(c, a)), l = Math.hypot(...n);
    volume += dot(a, cross(b, c)) / 6;
    if (l < 1e-14) return 0;
    const flat = [n[0] / l, n[1] / l, n[2] / l];
    list.push([a, na || flat], [b, nb || flat], [c, nc || flat]);
    return l / 2;
  };
  for (const { pts, sides, tag } of polys) {
    for (let k = 2; k < pts.length; k++) {
      const [a, b, c] = [pts[0], pts[k - 1], pts[k]], area = face(groups[0], a.O, b.O, c.O, a.NO, b.NO, c.NO);
      outside += area;
      for (let q = 0; q < 3; q++) { sum[q] += ((a.O[q] + b.O[q] + c.O[q]) / 3) * area; normal[q] += a.NO[q] * area; }
      face(groups[0], a.I, c.I, b.I, a.NI, c.NI, b.NI);
      if (tag) labels.push(a, b, c);
    }
    pts.forEach((p, i) => {
      if (!sides[i]) return;
      const q = pts[(i + 1) % pts.length], list = groups[sides[i] === "cut" ? 1 : 2];
      // Both pieces that share this cut split it along the same diagonal.
      if (p.key < q.key) { face(list, p.O, p.I, q.I); face(list, p.O, q.I, q.O); } else { face(list, p.O, p.I, q.O); face(list, p.I, q.I, q.O); }
    });
  }
  const pos = [], nrm = [], index = [], seen = new Map(), g = new THREE.BufferGeometry();
  [groups[0], [...groups[1], ...groups[2]]].forEach((list, m) => {
    const start = index.length;
    for (const [p, n] of list) {
      const key = `${keyOf(p)}|${n.map((v) => Math.round(v * 50))}`;
      if (!seen.has(key)) { seen.set(key, pos.length / 3); pos.push(...p); nrm.push(...n); }
      index.push(seen.get(key));
    }
    g.addGroup(start, index.length - start, m);
  });
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  g.setIndex(index);
  let label = null;
  if (labels.length) {
    const lp = [], ln = [], lt = [], li = [], had = new Map();
    for (const p of labels) {
      if (!had.has(p.key)) { had.set(p.key, lp.length / 3); lp.push(...p.O.map((v, k) => v + p.NO[k] * 0.00025)); ln.push(...p.NO); lt.push(...p.T); }
      li.push(had.get(p.key));
    }
    label = new THREE.BufferGeometry();
    label.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
    label.setAttribute("normal", new THREE.Float32BufferAttribute(ln, 3));
    label.setAttribute("uv", new THREE.Float32BufferAttribute(lt, 2));
    label.setIndex(li);
  }
  return { geometry: g, label, outside, volume, center: sum.map((v) => v / (outside || 1)), normal: unit(normal), triangles: index.length / 3 };
}

/* Lays a piece on the ground: its outer face up or down, turned and tilted a little, standing on its lowest point.
   Returns the matrix and how far it reaches from its middle. */
export function layFlat(piece, rnd, { up = rnd() < 0.6, tilt = 0.12, axis } = {}) {
  const n = new THREE.Vector3(...(axis || piece.normal)), to = new THREE.Vector3((rnd() - 0.5) * 2 * tilt, up ? 1 : -1, (rnd() - 0.5) * 2 * tilt).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(n, to).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * TAU));
  const m = new THREE.Matrix4().makeRotationFromQuaternion(q).multiply(new THREE.Matrix4().makeTranslation(-piece.center[0], -piece.center[1], -piece.center[2]));
  const v = new THREE.Vector3(), p = piece.geometry.attributes.position;
  let low = Infinity, reach = 0;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); low = Math.min(low, v.y); reach = Math.max(reach, Math.hypot(v.x, v.z)); }
  return { matrix: new THREE.Matrix4().makeTranslation(0, -low, 0).multiply(m), reach };
}
// Finds a free place on the ground for something that reaches this far, between two distances from the middle.
export function scatter(placed, reach, rnd, near, far) {
  let best = [0, 0], room = -Infinity;
  for (let k = 0; k < 60; k++) {
    const a = rnd() * TAU, d = Math.sqrt(near * near + rnd() * (far * far - near * near)), x = Math.sin(a) * d, z = Math.cos(a) * d;
    const free = Math.min(...placed.map(([px, pz, pr]) => Math.hypot(px - x, pz - z) - pr - reach), 0.5) - d * 0.12;
    if (free > room) { room = free; best = [x, z]; }
    if (room > 0) break;
  }
  placed.push([...best, reach * 0.75]);
  return best;
}
export { clamp };
