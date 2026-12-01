/* A street litter bin for the allowed operations card, as a list of flat polygons.
   insetBin()    lathe, inset, extrude, bevel and mirror, each with an amount from 0 to 1
   booleanBin()  the same lathe, with the opening cut out: every wall face minus the cutter
   Both go through build(), which triangulates, smooths and joins vertices by the same rules. Lengths in metres. */
import * as THREE from "three";
import { TAU } from "./b06-kit.js";

export const SIDES = 20;
const STEP = TAU / SIDES, R = 0.24, Y0 = 0.44, Y1 = 0.8, MID = 0.625, DEEP = 0.13;      // the wall with the opening, its middle, and how far back it goes
const OUTLINE = [[0, 0], [0.2, 0], [0.2, 0.05], [R, 0.05], [R, 0.39], [0.254, 0.4], [0.254, 0.43], [R, Y0], [R, Y1], [0.257, 0.81], [0.257, 0.838], [R, 0.848], [0.215, 0.9], [0.15, 0.943], [0.06, 0.96], [0, 0.962]];
const WALL = 7;                                                       // the outline piece that gets the opening
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const on = (col, y, r = R) => V(Math.sin(col * STEP) * r, y, Math.cos(col * STEP) * r);
const poly = (pts, part = "body") => ({ part, pts: pts.filter((p, i) => p.distanceTo(pts[(i + 1) % pts.length]) > 1e-6) });

// The turned body. Column 0 faces +z. skip(col) leaves out a wall face.
function turned(from, to, skip = () => false, pieces = null) {
  const list = [];
  for (let j = 0; j < OUTLINE.length - 1; j++) {
    const [r0, y0] = OUTLINE[j], [r1, y1] = OUTLINE[j + 1];
    for (let c = from; c < to; c++) {
      if (j === WALL && skip(c)) continue;
      const q = r0 === 0 ? [V(0, y0, 0), on(c + 1, y1, r1), on(c, y1, r1)] : r1 === 0 ? [on(c, y0, r0), on(c + 1, y0, r0), V(0, y1, 0)] : [on(c, y0, r0), on(c + 1, y0, r0), on(c + 1, y1, r1), on(c, y1, r1)];
      list.push(poly(q));
    }
  }
  return pieces ? [...list, ...pieces] : list;
}
const mirrored = (list, axis) => list.map(({ pts, part }) => ({ part, pts: pts.map((p) => { const q = p.clone(); q[axis] *= -1; return q; }).reverse() }));

/* ---------- Inset ---------- */
const B = 0.05, H = 0.076;
// Half the opening, columns 0 to 3. Outer ring follows the region, inner ring follows the opening.
function opening({ inset = 1, depth = 1, bevel = 0 }) {
  const outer = [], inner = [], way = [];
  const add = (c, y, ic, iy, dir) => { outer.push(on(c, y)); inner.push(on(ic, MID + iy)); way.push(dir); };
  const side = on(3, 0).sub(on(2, 0)).normalize();
  add(0, Y0, 0, -H, V(0, -1, 0)); add(1, Y0, 1, -H, V(0, -1, 0)); add(2, Y0, 2, -B, V(0, -1, 0)); add(3, Y0, 2, -B, side);
  add(3, Y1, 2, B, side); add(2, Y1, 2, B, V(0, 1, 0)); add(1, Y1, 1, H, V(0, 1, 0)); add(0, Y1, 0, H, V(0, 1, 0));
  const edge = inner.map((p, i) => outer[i].clone().lerp(p, inset)), w = 0.011 * bevel, list = [];
  const lip = edge.map((p, i) => p.clone().addScaledVector(way[i], w)), front = edge.map((p) => p.clone().add(V(0, 0, -w))), back = edge.map((p) => V(p.x, p.y, p.z + (DEEP - p.z) * depth));
  for (let i = 0; i < 7; i++) {
    if (inset > 0) list.push(poly([outer[i], outer[i + 1], lip[i + 1], lip[i]]));
    if (w) list.push(poly([lip[i], lip[i + 1], front[i + 1], front[i]]));
    if (depth > 0) list.push(poly([front[i], front[i + 1], back[i + 1], back[i]], "wall"));
  }
  const part = depth > 0 ? "floor" : "region";
  // The panel keeps the wall's columns
  list.push(poly([back[0], back[1], back[6], back[7]], part), poly([back[1], back[2], back[3], back[4], back[5], back[6]], part));
  return list;
}
export function insetBin({ sweep = 1, inset = 1, depth = 1, bevel = 0, mirror = 1, gap = 0, cut = true } = {}) {
  const half = SIDES / 2, cols = Math.max(1, Math.round(sweep * half));
  if (!cut) return turned(0, cols);
  const front = opening({ inset, depth, bevel }), right = turned(0, half, (c) => c < 3 || c >= half - 3, [...front, ...mirrored(front, "z")]);
  if (!mirror) return right;
  const left = mirrored(right, "x").map((p) => ({ ...p, copy: true }));
  if (gap) for (const p of left) for (const q of p.pts) q.x -= gap;
  return [...right, ...left];
}

/* ---------- Boolean ---------- */
const cross2 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
const inside = (p, shape) => shape.every((a, i) => cross2(a, shape[(i + 1) % shape.length], p) > 0);
/* Face minus cutter, both convex and counterclockwise, seen from the front. Returns polygons of [x, y]
   and the points where the outlines cross. */
function subtract(face, cutter) {
  const hits = [];
  face.forEach((a, i) => {
    const b = face[(i + 1) % face.length];
    cutter.forEach((c, j) => {
      const d = cutter[(j + 1) % cutter.length], s0 = cross2(c, d, a), s1 = cross2(c, d, b), t0 = cross2(a, b, c), t1 = cross2(a, b, d);
      if (s0 > 0 === s1 > 0 || t0 > 0 === t1 > 0) return;
      const t = s0 / (s0 - s1), u = t0 / (t0 - t1);
      hits.push({ p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], i, t, j, u });
    });
  });
  if (!hits.length) return inside(cutter[0], face) ? { hole: true, polygons: [face], hits } : { polygons: [face], hits };
  const ring = (shape, edge, at) => shape.flatMap((p, k) => [{ p }, ...hits.filter((h) => h[edge] === k).sort((x, y) => x[at] - y[at])]);
  const F = ring(face, "i", "t"), C = ring(cutter, "j", "u");
  const leaves = (h) => { const n = F[(F.indexOf(h) + 1) % F.length].p; return !inside([(h.p[0] + n[0]) / 2, (h.p[1] + n[1]) / 2], cutter); };
  const open = new Set(hits.filter(leaves)), polygons = [];
  while (open.size) {
    const first = [...open][0], out = [];
    let at = first;
    do {
      open.delete(at);
      let k = F.indexOf(at);
      do { out.push(F[k].p); k = (k + 1) % F.length; } while (F[k].i === undefined);      // along the face, outside the cutter
      k = C.indexOf(F[k]);
      do { out.push(C[k].p); k = (k - 1 + C.length) % C.length; } while (C[k].i === undefined);   // back along the cutter, inside the face
      at = C[k];
    } while (at !== first);
    polygons.push(out);
  }
  return { polygons, hits };
}
// The cutter's outline: a rectangle with rounded corners.
function cutterOutline({ shift, round }) {
  const w = 0.1365, h = H, r = 0.034, pts = [];
  for (const [k, [sx, sy]] of [[1, -1], [1, 1], [-1, 1], [-1, -1]].entries()) for (let i = 0; i <= round; i++) {
    const a = -Math.PI / 2 + (k + i / round) * (Math.PI / 2);
    pts.push([shift + sx * (w - r) + Math.cos(a) * r, MID + sy * (h - r) + Math.sin(a) * r]);
  }
  return pts;
}
export function booleanBin({ shift = 0.009, round = 4 } = {}) {
  const cutter = cutterOutline({ shift: shift + 1e-5, round }), reach = SIDES / 4, list = [], crossings = new Map();
  const surface = ([x, y]) => {                                        // the wall's own flat faces, seen from the front
    const c = Math.floor(Math.asin(THREE.MathUtils.clamp(x / R, -1, 1)) / STEP), a = on(c, 0), b = on(c + 1, 0);
    let t = (x - a.x) / (b.x - a.x);
    return V(x, y, a.z + (b.z - a.z) * t);
  };
  const cut = [];
  for (let c = -reach; c < reach; c++) {
    const a = on(c, Y0), b = on(c + 1, Y0), lift = ([x, y]) => V(x, y, a.z + (b.z - a.z) * ((x - a.x) / (b.x - a.x)));
    const { polygons, hits, hole } = subtract([[a.x, Y0], [b.x, Y0], [b.x, Y1], [a.x, Y1]], cutter);
    if (hole) throw new Error("The cutter is narrower than one face");
    for (const p of polygons) cut.push(poly(p.map(lift)));
    for (const h of hits) crossings.set(`${h.j}:${Math.round(h.u * 1e6)}`, h);
  }
  cutter.forEach((p, j) => {
    const q = cutter[(j + 1) % cutter.length], between = [...crossings.values()].filter((h) => h.j === j).sort((x, y) => x.u - y.u).map((h) => h.p);
    cut.push(poly([p, ...between, q].map(surface).concat([V(q[0], q[1], DEEP), V(p[0], p[1], DEEP)]), "wall"));
  });
  cut.push(poly(cutter.map(([x, y]) => V(x, y, DEEP)), "floor"));
  list.push(...turned(0, SIDES, () => true), ...cut, ...mirrored(cut, "z"));
  return list;
}

/* ---------- Polygons to mesh ---------- */
const SMOOTH = Math.cos(THREE.MathUtils.degToRad(35));                 // faces meeting at less than this blend
const SHADE = { body: 1, region: 1, wall: 0.3, floor: 0.03 };
export const THIN = 10;                                                // degrees
export function build(polygons, { region = false, tint = false } = {}) {
  const tris = [], a = V(), b = V();
  let ngons = 0;
  for (const { pts, part, copy } of polygons) {
    if (pts.length > 4) ngons++;
    const n = V(), mid = V();
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; n.x += (p.y - q.y) * (p.z + q.z); n.y += (p.z - q.z) * (p.x + q.x); n.z += (p.x - q.x) * (p.y + q.y); mid.add(p); });
    if (n.length() < 1e-9) continue;
    n.normalize();
    mid.divideScalar(pts.length);
    const right = V().crossVectors(Math.abs(n.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), n).normalize(), up = V().crossVectors(n, right);
    const flat = pts.map((p) => new THREE.Vector2(p.dot(right), p.dot(up)));
    // Angle around the bin for the texture. The seam is at the back right, between two columns.
    const turn = (p) => { const d = Math.atan2(p.x, p.z) - 7 * STEP; return ((d % TAU) + TAU) % TAU; }, home = turn(mid);
    const uv = (p) => { let u = Math.hypot(p.x, p.z) < 1e-6 ? home : turn(p); if (u - home > Math.PI) u -= TAU; if (home - u > Math.PI) u += TAU; return [u / TAU, p.y / 0.962]; };
    for (const t of THREE.ShapeUtils.triangulateShape(flat, [])) {
      const p = t.map((i) => pts[i]);
      if (a.subVectors(p[1], p[0]).cross(b.subVectors(p[2], p[0])).length() < 1e-10) continue;
      tris.push({ p, n, uv: p.map(uv), part, copy });
    }
  }
  // Normals: angle-weighted over the faces at a point that meet at less than 35 degrees.
  const key = (p) => `${Math.round(p.x * 1e5)},${Math.round(p.y * 1e5)},${Math.round(p.z * 1e5)}`, near = new Map();
  const corners = (p) => [0, 1, 2].map((k) => a.subVectors(p[(k + 1) % 3], p[k]).angleTo(b.subVectors(p[(k + 2) % 3], p[k])));
  const ids = new Map(), pos = [], nrm = [], uvs = [], col = [], index = [], thin = [];
  let slivers = 0, least = 180, area = 0, thinArea = 0;
  for (const t of tris) {
    t.angles = corners(t.p);
    t.p.forEach((p, k) => { const id = key(p); if (!near.has(id)) near.set(id, []); near.get(id).push([t.n, t.angles[k]]); });
  }
  for (const t of tris) {
    const small = THREE.MathUtils.radToDeg(Math.min(...t.angles)), face = [];
    const size = a.subVectors(t.p[1], t.p[0]).cross(b.subVectors(t.p[2], t.p[0])).length() / 2;
    area += size;
    least = Math.min(least, small);
    if (small < THIN) { slivers++; thinArea += size; thin.push(...t.p.flatMap((p) => [p.x + t.n.x * 0.0004, p.y + t.n.y * 0.0004, p.z + t.n.z * 0.0004])); }
    t.p.forEach((p, k) => {
      const n = V();
      for (const [m, w] of near.get(key(p))) if (m.dot(t.n) > SMOOTH) n.addScaledVector(m, w);
      n.normalize();
      const s = SHADE[t.part], c = t.copy && tint ? [s * 0.55, s * 0.75, s] : region && t.part === "region" ? [1, 0.62, 0.1] : [s, s, s];
      const id = [key(p), ...[n.x, n.y, n.z, ...t.uv[k], ...c].map((v) => Math.round(v * 1e4))].join();
      if (!ids.has(id)) { ids.set(id, pos.length / 3); pos.push(p.x, p.y, p.z); nrm.push(n.x, n.y, n.z); uvs.push(...t.uv[k]); col.push(...c); }
      face.push(ids.get(id));
    });
    index.push(...face);
  }
  const g = new THREE.BufferGeometry();
  for (const [k, list, n] of [["position", pos, 3], ["normal", nrm, 3], ["uv", uvs, 2], ["color", col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(list, n));
  g.setIndex(index);
  const bad = new THREE.BufferGeometry();
  bad.setAttribute("position", new THREE.Float32BufferAttribute(thin, 3));
  return { geometry: g, thin: bad, tris: tris.length, verts: pos.length / 3, ngons, slivers, least };
}
