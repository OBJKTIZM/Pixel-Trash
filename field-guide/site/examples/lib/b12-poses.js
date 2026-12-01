/* Which ways an object can lie still on flat ground, worked out from its convex hull and the middle of its weight.

   shellCenter(object)     the middle of the weight of an empty shell: every bit of surface weighs the same
   stablePoses(points, c)  groups of equal resting faces, the likeliest first */
import * as THREE from "three";
import { cross, dot, hullOf, len, sub, unit } from "./b12-hull.js";

export function shellCenter(object) {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), sum = new THREE.Vector3();
  let area = 0;
  object.updateMatrixWorld(true);
  object.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position, ix = o.geometry.index;
    for (let i = 0; i < ix.count; i += 3) {
      [a, b, c].forEach((v, j) => v.fromBufferAttribute(p, ix.getX(i + j)).applyMatrix4(o.matrixWorld));
      const s = n.subVectors(b, a).cross(c.clone().sub(a)).length() / 2;
      area += s;
      sum.addScaledVector(a.add(b).add(c), s / 3);
    }
  });
  return sum.divideScalar(area).toArray();
}
// Share of all directions that a triangle covers, seen from c (Van Oosterom and Strackee).
function solidAngle(c, p, q, r) {
  const a = sub(p, c), b = sub(q, c), d = sub(r, c), A = len(a), B = len(b), D = len(d);
  return 2 * Math.atan2(Math.abs(dot(a, cross(b, d))), A * B * D + dot(a, b) * D + dot(a, d) * B + dot(b, d) * A);
}
export function stablePoses(points, c, { same = 0.0035, turn = 5 } = {}) {
  const hull = hullOf(points, { flat: 1 }), { verts, faces, edges } = hull, beside = new Map();
  edges.forEach((e) => { beside.set(`${e.f}|${e.a}|${e.b}`, e.g); beside.set(`${e.g}|${e.b}|${e.a}`, e.f); });
  const list = faces.map((f, id) => {
    const h = f.d - dot(f.n, c), foot = [0, 1, 2].map((k) => c[k] + f.n[k] * h);
    const sides = f.loop.map((v, i) => { const w = f.loop[(i + 1) % f.loop.length], e = unit(sub(verts[w], verts[v])), out = cross(e, f.n); return { to: beside.get(`${id}|${v}|${w}`), gap: dot(sub(verts[v], foot), out) }; });
    let angle = 0;
    for (let i = 1; i + 1 < f.loop.length; i++) angle += solidAngle(c, verts[f.loop[0]], verts[f.loop[i]], verts[f.loop[i + 1]]);
    return { id, n: f.n, h, foot, loop: f.loop.map((v) => verts[v]), sides, stable: sides.every((s) => s.gap > 1e-5), share: angle / (4 * Math.PI) };
  });
  // A face that can't hold tips over the edge the weight is furthest past, again and again, until one holds.
  const lands = (f) => { for (let n = 0; n < 200 && !f.stable; n++) { const w = f.sides.reduce((m, s) => (s.gap < m.gap ? s : m)); if (w.to === undefined) return null; f = list[w.to]; } return f.stable ? f : null; };
  let lost = 0;
  for (const f of list) f.total = 0;
  for (const f of list) { const t = lands(f); if (t) t.total += f.share; else lost += f.share; }
  const groups = [];
  for (const f of list.filter((x) => x.stable).sort((a, b) => b.total - a.total)) {
    const g = groups.find((x) => Math.abs(x.faces[0].h - f.h) < same && Math.abs(Math.asin(x.faces[0].n[1]) - Math.asin(f.n[1])) < (turn * Math.PI) / 180);
    if (g) { g.faces.push(f); g.share += f.total; } else groups.push({ faces: [f], share: f.total });
  }
  const groupOf = new Map();
  groups.forEach((g) => g.faces.forEach((f) => groupOf.set(f.id, g)));
  /* The least its weight must rise to reach any other pose, over any number of edges: the lowest pass between them.
     Crossing an edge lifts the weight to its distance from that edge. */
  const pass = new Map();
  for (const f of list) f.sides.forEach((s, i) => {
    const a = f.loop[i], b = f.loop[(i + 1) % f.loop.length], d = sub(b, a), t = Math.min(1, Math.max(0, dot(sub(c, a), d) / dot(d, d)));
    pass.set(`${f.id}|${s.to}`, Math.min(pass.get(`${f.id}|${s.to}`) ?? Infinity, len([0, 1, 2].map((k) => a[k] + d[k] * t - c[k]))));
  });
  const escape = (g) => {
    const best = new Map(g.faces.map((f) => [f.id, f.h])), open = g.faces.map((f) => f.id);
    while (open.length) {
      open.sort((x, y) => best.get(y) - best.get(x));
      const id = open.pop(), f = list[id];
      if (f.stable && groupOf.get(id) !== g) return best.get(id) - g.faces[0].h;
      for (const s of f.sides) { const v = Math.max(best.get(id), pass.get(`${id}|${s.to}`), list[s.to].h); if (v < (best.get(s.to) ?? Infinity) - 1e-12) { best.set(s.to, v); if (!open.includes(s.to)) open.push(s.to); } }
    }
    return null;
  };
  for (const g of groups) {
    // Tipping over one edge: how far it must lean, and how far its weight must rise.
    const leave = (test) => { let best = null; for (const f of g.faces) for (const s of f.sides) { const to = lands(list[s.to]); if (!test(to ? groupOf.get(to.id) : null)) continue; const lean = Math.atan2(s.gap, f.h); if (!best || lean < best.lean) best = { lean, rise: Math.hypot(s.gap, f.h) - f.h, to: to ? groupOf.get(to.id) : null }; } return best; };
    g.out = leave((x) => x !== g); g.roll = leave((x) => x === g);
    const y = g.faces[0].n[1];
    g.kind = y < -0.9 ? "up" : y > 0.9 ? "down" : "side";
    g.lift = escape(g);
    // Shown by the face with the widest footing
    g.face = g.faces.reduce((m, f) => (Math.min(...f.sides.map((s) => s.gap)) > Math.min(...m.sides.map((s) => s.gap)) ? f : m));
  }
  return { hull, list, lost, groups: groups.sort((a, b) => b.share - a.share), groupOf, center: c };
}
// Which group a body's own "down" direction belongs to, or null.
export function poseOfDown(poses, down, within = 4) {
  let best = Math.cos((within * Math.PI) / 180), at = null;
  for (const f of poses.list) if (f.stable) { const d = dot(f.n, down); if (d > best) { best = d; at = poses.groupOf.get(f.id); } }
  return at;
}
