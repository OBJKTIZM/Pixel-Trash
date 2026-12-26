import * as THREE from "three";
import { clamp, smooth, mix, times, rgb, material } from "./materials.js";
import { weather } from "./wear.js";

// Knives painted by the kit: a test of materials.js and wear.js. The shapes are a copy of experiments/tiers/knives/family.js, unchanged.
// Only the paint differs. Here a knife hands the kit its parts as flat patches with their features, and its story.
// Everything is written in millimetres. x runs from butt (-) to tip (+) with 0 at the joint, z from spine (-) to edge (+).

function lineDist(x, z, line) {                       // distance to an open line of points
  let best = 1e9;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], dx = line[i + 1][0] - ax, dz = line[i + 1][1] - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
function inside(x, z, ring) {
  let on = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[j], [bx, bz] = ring[i];
    if ((az > z) !== (bz > z) && x < ax + ((z - az) / (bz - az)) * (bx - ax)) on = !on;
  }
  return on;
}
const depthIn = (x, z, ring) => lineDist(x, z, [...ring, ring[0]]) * (inside(x, z, ring) ? 1 : -1);   // + inside, - outside

// ---------- the outline ----------
// A corner is [x, z], or [x, z, 1] when it only arrives at one up.
const at = (rail, level) => rail.filter((p) => (p[2] || 0) <= level);
function outline(part, level) {
  const spine = at(part.spine, level), edge = at(part.edge, level), last = edge[edge.length - 1], tip = spine[spine.length - 1];
  const shared = tip[0] === last[0] && tip[1] === last[1];                // a pointed tip is one corner on both rails
  const blunt = spine[0][0] !== edge[0][0] || spine[0][1] !== edge[0][1];   // the same at the other end: a butt or a heel that comes to one corner
  const ring = [...spine.map((p, i) => [p[0], p[1], i || blunt ? "spine" : "tip"]), ...edge.slice(blunt ? 0 : 1, shared ? -1 : undefined).reverse().map((p) => [p[0], p[1], "edge"])];
  if (shared) ring[spine.length - 1][2] = "tip";
  return ring;
}
// Which way is out at each corner, stretched so that moving every corner by k moves every side by k.
function outward(ring) {
  const n = ring.length, side = ring.map((p, i) => { const q = ring[(i + 1) % n], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1; return [dz / l, -dx / l]; });
  return ring.map((_, i) => { const a = side[(i + n - 1) % n], b = side[i], k = 1 / Math.max(0.45, 1 + a[0] * b[0] + a[1] * b[1]); return [(a[0] + b[0]) * k, (a[1] + b[1]) * k]; });
}
const push = (ring, by) => { const o = outward(ring); return ring.map((p, i) => [p[0] + o[i][0] * by, p[1] + o[i][1] * by, p[2]]); };
// The same with one amount for the long sides and another for the ends: a guard's arms taper, its flat faces hardly do.
function pushEach(ring, [long, end]) {
  const out = pushSides(ring, [long, end]), n = ring.length;
  for (let turn = 0; turn < 4; turn++) for (let i = 0; i < n; i++) {   // a side too short for its bevel would turn inside out: cut in less at its two corners
    const j = (i + 1) % n, dx = ring[j][0] - ring[i][0], dz = ring[j][1] - ring[i][1], full = dx * dx + dz * dz, left = (dx * (out[j][0] - out[i][0]) + dz * (out[j][1] - out[i][1])) / full;
    if (left < 0.04) for (const k of [i, j]) for (const a of [0, 1]) out[k][a] = ring[k][a] + (out[k][a] - ring[k][a]) * (0.92 / (1 - left));
  }
  return out;
}
function pushSides(ring, [long, end]) {
  if (long === end) return push(ring, long);
  const n = ring.length, side = ring.map((p, i) => { const q = ring[(i + 1) % n], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, by = Math.abs(dx) >= Math.abs(dz) ? long : end; return [dz / l, -dx / l, by]; });
  return ring.map((p, i) => {
    const a = side[(i + n - 1) % n], b = side[i], c = a[0] * b[0] + a[1] * b[1], w = 1 - c * c;
    const [f, g] = w < 0.05 ? [(a[2] + b[2]) / 2 / (1 + c), (a[2] + b[2]) / 2 / (1 + c)] : [(a[2] - c * b[2]) / w, (b[2] - c * a[2]) / w];
    return [p[0] + a[0] * f + b[0] * g, p[1] + a[1] * f + b[1] * g, p[2]];
  });
}

// Fills an outline with the shortest cuts there are, and never joins three corners of the edge, where the blade has no thickness.
function fill(ring, sharp) {
  const n = ring.length, cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const open = (i, j) => {
    if (j - i === 1 || (i === 0 && j === n - 1)) return true;
    const a = ring[i], b = ring[j];
    if (!inside((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ring)) return false;
    for (let k = 0; k < n; k++) {
      const l = (k + 1) % n; if ([k, l].some((q) => q === i || q === j)) continue;
      if (cross(a, b, ring[k]) * cross(a, b, ring[l]) < 0 && cross(ring[k], ring[l], a) * cross(ring[k], ring[l], b) < 0) return false;
    }
    return true;
  };
  const best = {}, solve = (i, j) => {
    if (j - i < 2) return { cost: 0, tris: [] };
    const key = i * 100 + j; if (best[key]) return best[key];
    let out = { cost: 1e12, tris: [] };
    if (open(i, j)) for (let k = i + 1; k < j; k++) {
      if (!open(i, k) || !open(k, j)) continue;
      const a = solve(i, k), b = solve(k, j), flat = sharp(ring[i]) && sharp(ring[j]) && sharp(ring[k]);
      const cost = a.cost + b.cost + Math.hypot(ring[i][0] - ring[k][0], ring[i][1] - ring[k][1]) + Math.hypot(ring[j][0] - ring[k][0], ring[j][1] - ring[k][1]) + (flat ? 1e5 : 0) + (cross(ring[i], ring[k], ring[j]) > 1e-6 ? 0 : 1e6);
      if (cost < out.cost) out = { cost, tris: [...a.tris, ...b.tris, [i, k, j]] };
    }
    return (best[key] = out);
  };
  const done = solve(0, n - 1); if (done.cost > 1e11) console.error(`an outline crosses itself and can't be filled: ${ring.map((p) => p.slice(0, 2).map(Math.round)).join(" / ")}`);
  return done.tris;
}

// ---------- building ----------
// Gathers triangles, then shades corners that meet at less than `crease` degrees as one round surface.
function mesher(crease) {
  const tris = [], V = (p) => new THREE.Vector3(...p);
  return {
    tris,
    tri(p, uv, out) {
      const n = V(p[1]).sub(V(p[0])).cross(V(p[2]).sub(V(p[0])));
      if (n.length() < 1e-6) return;
      if (n.dot(V(out)) < 0) { p = [p[0], p[2], p[1]]; uv = [uv[0], uv[2], uv[1]]; n.negate(); }
      tris.push({ p, uv, n });
    },
    quad(a, b, c, d, uv, out) { this.tri([a, b, c], [uv[0], uv[1], uv[2]], out); this.tri([a, c, d], [uv[0], uv[2], uv[3]], out); },
    volume() { let v = 0, x = 0; for (const { p } of tris) { const k = V(p[0]).dot(V(p[1]).cross(V(p[2]))) / 6; v += k; x += (k * (p[0][0] + p[1][0] + p[2][0])) / 4; } return [Math.abs(v), v ? x / v : 0]; },
    geometry() {
      const pos = [], nor = [], uvs = [], meet = new Map(), limit = Math.cos(THREE.MathUtils.degToRad(crease)), key = (p) => p.map((v) => Math.round(v * 100)).join();
      for (const t of tris) for (const p of t.p) (meet.get(key(p)) || meet.set(key(p), []).get(key(p))).push(t.n);
      for (const t of tris) t.p.forEach((p, i) => {
        const u = t.n.clone().normalize(), sum = new THREE.Vector3();
        for (const n of meet.get(key(p))) if (n.clone().normalize().dot(u) >= limit) sum.add(n);
        sum.normalize(); pos.push(...p); nor.push(sum.x, sum.y, sum.z); uvs.push(...t.uv[i]);
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      return g;
    },
  };
}

// Blade: some thickness along the spine, none along the edge. grind "front" turns the wedge round: thick at the joint, thin at the far end.
function bladeSlab(part, level, uv) {
  const ring = outline(part, level), out = outward(ring), m = mesher(40), n = ring.length;
  const from = Math.min(...ring.map((p) => p[0])), to = Math.max(...ring.map((p) => p[0])), [t0, t1] = part.thick;
  const half = ring.map(([x, , rail]) => { const k = (x - from) / (to - from); if (part.grind === "front") return x > to - 0.5 ? 0 : (t0 + (t1 - t0) * k) / 2; return rail === "edge" || rail === "tip" ? 0 : (t0 + (t1 - t0) * k) / 2; });
  ring.forEach((p, i) => (p.half = half[i]));
  for (const [a, b, c] of fill(ring, (p) => p.half === 0)) for (const s of [1, -1])
    m.tri([a, b, c].map((i) => [ring[i][0], s * half[i], ring[i][1]]), [a, b, c].map((i) => uv(ring[i][0], ring[i][1])), [0, s, 0]);
  for (let i = 0; i < n - 1; i++) {                    // the wall along the spine; the side inside the handle is left open
    const j = i + 1, a = ring[i], b = ring[j], up = uv(a[0], a[1]), vp = uv(b[0], b[1]), side = [out[i][0] + out[j][0], 0, out[i][1] + out[j][1]];
    const down = (i) => uv(ring[i][0] + out[i][0] * half[i] * 2, ring[i][1] + out[i][1] * half[i] * 2);
    m.quad([a[0], half[i], a[1]], [b[0], half[j], b[1]], [b[0], -half[j], b[1]], [a[0], -half[i], a[1]], [up, vp, down(j), down(i)], side);
  }
  return m;
}
// A block with `lift` sits on the top face, so its lower half, buried in the body, is left out.
// Handle and blocks: a flat top and a flat bottom, and sides that slope out to a ridge halfway down. The texture is unfolded, so
// a side has room for its own marks: `reach` is how far the ridge lies outside the flat top once it is laid flat.
const bevels = (part) => (Array.isArray(part.bevel) ? part.bevel : [part.bevel, part.bevel]);
const flatOf = (part, level) => pushEach(outline(part, level), bevels(part).map((b) => -b));
const unfolded = (part, level) => pushEach(flatOf(part, level), bevels(part).map((b) => Math.hypot(b, part.thick / 2)));
function thickSlab(part, level, uv, crisp) {
  const ring = outline(part, level), top = flatOf(part, level), rim = unfolded(part, level), m = mesher(crisp ? 35 : 66), n = ring.length, h = part.thick / 2, both = part.lift ? [1] : [1, -1];
  for (const t of fill(top, () => false)) for (const s of both) m.tri(t.map((i) => [top[i][0], s * h, top[i][1]]), t.map((i) => uv(top[i][0], top[i][1])), [0, s, 0]);
  for (let i = 0; i < n; i++) for (const s of both) {
    const j = (i + 1) % n, side = [ring[j][1] - ring[i][1], 0, ring[i][0] - ring[j][0]], q = (p) => uv(p[0], p[1]);
    m.quad([top[i][0], s * h, top[i][1]], [top[j][0], s * h, top[j][1]], [ring[j][0], 0, ring[j][1]], [ring[i][0], 0, ring[i][1]], [q(top[i]), q(top[j]), q(rim[j]), q(rim[i])], side);
  }
  return m;
}

// ---------- the clean knife's own marks, drawn on the plain surface before any wear ----------
const STEEL = material("bare steel").clean, DARK = [44, 38, 34];
function hash(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const MARKS = {
  tang(c, m, q) {                                      // { wide }, the steel seen between the two halves of the handle, along the ridge
    c = mix(c, DARK, (1 - smooth(m.wide / 2, m.wide / 2 + 1.1, q.rim)) * 0.7);
    return mix(c, times(STEEL, 0.86), 1 - smooth(m.wide / 2 - 0.3, m.wide / 2 + 0.2, q.rim));
  },
  seam(c, m, q) {                                      // { }, where two halves meet along the ridge; or { side, from, to, wide, colour }, a slot or a liner in one side only
    if (m.side && ((m.side === "edge") !== q.z > 0 || q.x < m.from || q.x > m.to)) return c;
    const w = (m.wide || 0) / 2; return mix(c, m.colour ? rgb(m.colour) : times(c, w ? 0.18 : 0.4), 1 - smooth(w + 0.35, w + 1, q.rim));
  },
  grind(c, m, q) {                                     // { wide }, the sharpened strip along the edge
    const d = m.side === "spine" ? q.spine : q.edge; if (q.x < (m.from ?? -1e9)) return c;   // side "spine" from x on: a false edge
    c = mix(c, times(c, 0.62), (1 - smooth(0.3, 1.3, Math.abs(d - m.wide - 0.6))) * 0.55);
    return mix(c, [240, 243, 246], (1 - smooth(m.wide - 0.6, m.wide, d)) * 0.85);
  },
  label(c, m, q) {                                     // { from, to, inset, colour }, a panel that follows the handle's own outline
    const d = Math.min(q.flat - m.inset, q.x - m.from, m.to - q.x);
    c = mix(c, times(c, 0.5), (1 - smooth(0.4, 1.2, Math.abs(d))) * 0.7);
    return mix(c, rgb(m.colour), smooth(-0.2, 0.3, d));
  },
  stamp(c, m, q) {                                     // { at, size, rows, colour }, a maker's mark: strokes too small to read, so they can lie on both faces
    const u = q.x - m.at[0], v = q.z - m.at[1], [w, h] = m.size, rows = m.rows || 1, row = Math.floor((v / h) * rows);
    if (u < 0 || v < 0 || u > w || v > h) return c;
    const cell = 0.62 * (h / rows), in1 = (v / h) * rows - row, on = in1 < 0.68 && hash(Math.floor(u / cell), Math.floor((in1 / 0.68) * 3), 71 + row) > 0.3 && (u / cell) % 1 < 0.7;
    return on ? mix(c, m.colour ? rgb(m.colour) : times(c, 0.35), 0.85) : c;
  },
  ribs(c, m, q) {                                      // { from, to, z: [z0, z1], pitch }, grip ridges across a block
    if (q.x < m.from || q.x > m.to || q.z < m.z[0] || q.z > m.z[1]) return c;
    const k = (((q.x + q.z * (m.lean || 0) - m.from) / m.pitch) % 1 + 1) % 1; if (m.line) return k < m.line / m.pitch ? times(c, 0.4) : c;   // `line`: thin scored lines, `lean` slants them
    return times(c, k < 0.3 ? 1.22 : k < 0.62 ? 1 : 0.55);
  },
};

// How far a tooth is cut into the edge at x. teeth: { from, to, pitch, deep, shape }, part of the clean knife.
function toothed(t, x) {
  if (!t || x <= t.from || x >= t.to) return 0; const k = ((x - t.from) / t.pitch) % 1;
  return t.deep * (t.shape === "scallop" ? 1 - (2 * k - 1) ** 2 : k < 0.25 ? k * 4 : (1 - k) / 0.75);
}
// A block that only arrives at one up is painted on the handle, in its own place. Where it sticks out there, or ends there, the paint runs on.
function painted(b, handle) {
  const ring = outline(handle, 1), xs = b.spine.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...b.spine.map((p) => p[1])), z1 = Math.max(...b.edge.map((p) => p[1])), xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
  const ends = (x, s) => inside(x - s * 0.5, zm, ring) && !inside(x + s * 0.5, zm, ring), l = ends(x0, -1) ? x0 - 40 : x0, r = ends(x1, 1) ? x1 + 40 : x1, u = inside(xm, z0 + 0.5, ring) ? z0 : z0 - 40, d = inside(xm, z1 - 0.5, ring) ? z1 : z1 + 40;
  return { area: [[l, u], [r, u], [r, d], [l, d]], material: b.material, colour: b.colour };
}
const oval = ([x, z], r, long) => ({ area: Array.from({ length: 14 }, (_, i) => [x + Math.cos((i / 7) * Math.PI) * r * long, z + Math.sin((i / 7) * Math.PI) * r]) });

// ---------- what a knife hands the kit ----------
// Each part is one patch. Its features come from its shape: outline, spine, edge, butt or tip, joint, the ridge where its flat top turns over,
// its teeth, its holes and rivets (hole1, rivet1, ...). The description can add its own.
// rivets: one group or a list of them, { at, r, material, colour, long, slot, gone }. A label with a `material` is a band of that material round the part.
function patchOf(knife, p) {
  const isBlade = p.name === "blade", outer = isBlade ? outline(p, 1) : unfolded(p, 1), ring = outer.map((v) => v.slice(0, 2)), flat = isBlade ? null : flatOf(p, 1).map((v) => v.slice(0, 2));
  const long = (rail) => ring.filter((_, i) => outer[i][2] === rail || (rail !== "tip" && outer[i][2] === "tip")), features = { ...p.features }, areas = [...(p.areas || [])];
  const xs = ring.map((v) => v[0]), low = Math.min(...xs), high = Math.max(...xs), end = (x, k) => { const at = ring.filter((v) => Math.abs(v[0] - x) < (high - low) * k).sort((a, b) => a[1] - b[1]); return { line: at.length > 1 ? at : [at[0], at[0]] }; };
  features.spine = { line: isBlade ? at(p.spine, 1).map((v) => v.slice(0, 2)) : long("spine") }; features.edge = { line: isBlade ? at(p.edge, 1).map((v) => v.slice(0, 2)) : long("edge") };
  if (isBlade) { features.tip = end(high, 0.02); if (p.grind === "front") features.edge = features.tip;
    if (p.teeth) features.teeth = { line: Array.from({ length: 121 }, (_, i) => { const x = p.teeth.from + (i / 120) * (p.teeth.to - p.teeth.from), a = at(p.edge, 1), k = Math.max(1, a.findIndex((v) => v[0] >= x)), [b, c] = [a[k - 1], a[k]]; return [x, b[1] + ((c[1] - b[1]) * (x - b[0])) / (c[0] - b[0]) - toothed(p.teeth, x)]; }) };
    features.joint = { line: [[0, -40], [0, 40]] }; (p.holes || []).forEach(([x, z, r], i) => (features[`hole${i + 1}`] = { at: [x, z], r })); }
  else { features.butt = end(low, 0.04); features.joint = end(high, 0.02); features.ridge = { line: [...flat, flat[0]] }; features.top = { area: flat }; }
  for (const m of p.marks || []) if (m.kind === "hole") { features.hang = { at: m.at, r: m.r }; }
  const blocks = p.name === "handle" ? (knife.blocks || []).filter((b) => b.step) : [], slots = [];
  for (const m of p.marks || []) if (m.kind === "label" && m.material) areas.push({ area: [[m.from, -60], [m.to, -60], [m.to, 60], [m.from, 60]], material: m.material, colour: m.colour });
  for (const b of blocks) areas.unshift(painted(b, p));
  let n = 0; for (const g of [p.rivets || []].flat()) g.at.forEach((v, i) => {
    const f = g.long ? oval(v, g.r, g.long) : { at: v, r: g.r }; features[`rivet${++n}`] = f;
    if (!(g.gone || []).includes(i + 1)) areas.push({ ...f, material: g.material, colour: g.colour }); if (g.slot) slots.push([v, g.r]); });
  const own = (p.marks || []).filter((m) => m.kind !== "hole" && !m.material), hole = (p.marks || []).find((m) => m.kind === "hole");
  return {
    outline: ring, material: p.material, colour: p.colour, grain: isBlade ? [0, 1] : [1, 0], features, areas,
    paint(c, x, z) {
      const q = { x, z, rim: depthIn(x, z, ring) };
      if (isBlade) { q.edge = lineDist(x, z, features.edge.line) - toothed(p.teeth, x); q.spine = lineDist(x, z, features.spine.line); if (q.rim < 0.4) c = times(c, 1.06); }
      else { q.flat = depthIn(x, z, flat); c = times(c, 1 + 0.1 * (1 - smooth(0, 1.2, Math.abs(q.flat)))); }
      const bolt = slots.some(([v, r]) => Math.hypot(x - v[0], z - v[1]) < r + 0.3);   // a screw goes through the label
      for (const m of own) if (!bolt || m.kind !== "label") c = MARKS[m.kind](c, m, q);
      for (const b of blocks) { const d = depthIn(x, z, painted(b, p).area); if (d > 0) for (const m of b.marks || []) c = MARKS[m.kind](c, m, { ...q, flat: d, rim: d }); }
      for (const [v, r] of slots) if (Math.hypot(x - v[0], z - v[1]) < r) c = mix(c, DARK, 1 - smooth(0.6, 1.1, Math.abs((x - v[0]) * 0.5 + (z - v[1]) * 0.87)));   // a screw is a rivet with a slot
      if (hole) c = mix(c, [26, 21, 18], 1 - smooth(hole.r - 0.4, hole.r + 0.4, Math.hypot((x - hole.at[0]) / (hole.long || 1), z - hole.at[1])));
      return c;
    },
  };
}
function paint(k, age) {
  const [W, H] = k.knife.texture, canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
  const g = canvas.getContext("2d"), img = g.createImageData(W, H);
  const kit = weather(Object.fromEntries(k.parts.map((p) => [p.name, patchOf(k.knife, p)])), { age, seed: k.knife.seed, marks: k.knife.story, budget: k.knife.budget ?? 0.4, lived: k.knife.lived, aged: k.knife.aged }, 1 / k.scale);
  k.parts.forEach((part, i) => {
    const [px, py, w, h] = k.spots[i], b = k.boxes[i], cut = part.cut, edge = part.teeth && at(part.edge, 1), full = part.teeth && outline(part, 1);
    for (let y = py - 2; y < py - 2 + h; y++) for (let x = px - 2; x < px - 2 + w; x++) {
      const u = b.x + (x + 0.5 - px) / k.scale, v = b.z + (y + 0.5 - py) / k.scale, c = kit.at(part.name, u, v), o = (y * W + x) * 4;
      let left = c[3] ?? 9; for (const [hx, hz, r] of part.holes || []) left = Math.min(left, Math.hypot(u - hx, v - hz) - r);
      if (part.teeth && v > 0) { const deep = toothed(part.teeth, u); if (deep > 0.05) left = Math.min(left, lineDist(u, v, edge) * (inside(u, v, full) ? 1 : -1) - deep); }
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = cut ? 60 + 195 * clamp(0.5 + left * k.scale) : 255;   // never fully clear, so the colour is kept at the cut
    }
  });
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; t.userData = { asked: kit.asked, shrink: kit.shrink };
  return t;
}

// ---------- the texture ----------
// One texture for the knife. Each part gets a patch, drawn once and used on its top and its underside. All patches share one scale, as large as fits.
function lay(boxes, [W, H]) {
  const order = boxes.map((b, i) => i).sort((a, b) => boxes[b].h - boxes[a].h);
  const fits = (s) => {
    let x = 0, y = 0, row = 0; const spots = [];
    for (const i of order) { const w = Math.ceil(boxes[i].w * s) + 4, h = Math.ceil(boxes[i].h * s) + 4; if (w > W) return null; if (x + w > W) { x = 0; y += row; row = 0; } spots[i] = [x + 2, y + 2, w, h]; x += w; row = Math.max(row, h); if (y + row > H) return null; }
    return spots;
  };
  let lo = 0.1, hi = 20; for (let i = 0; i < 30; i++) { const s = (lo + hi) / 2; if (fits(s)) lo = s; else hi = s; }
  return { scale: lo, spots: fits(lo) };
}

// ---------- the knife ----------
const WEIGHS = { "bare steel": 7.8, brass: 5, aluminium: 5, wood: 0.7 };
export function build(knife, step = "lowest", opts = {}) {
  const age = opts.clean ? 0 : opts.age ?? 1, bitten = (knife.story || []).some((w) => w.cut);
  const level = step === "one up" ? 1 : 0;
  const parts = [{ name: "blade", material: "bare steel", ...knife.blade, cut: bitten || !!knife.blade.holes || !!knife.blade.teeth }, { name: "handle", ...knife.handle }, ...(knife.blocks || [])].filter((p) => !opts.only || opts.only.includes(p.name));   // only: a knife standing in something, seen in part
  const boxes = parts.map((p) => { const r = p.name === "blade" ? push(outline(p, 1), Math.max(...p.thick)) : unfolded(p, 1), xs = r.map((v) => v[0]), zs = r.map((v) => v[1]); const x = Math.min(...xs) - 0.5, z = Math.min(...zs) - 0.5; return { x, z, w: Math.max(...xs) + 0.5 - x, h: Math.max(...zs) + 0.5 - z }; });
  const k = { knife, parts, boxes, ...lay(boxes, knife.texture) }, [W, H] = knife.texture;
  const map = paint(k, age), group = new THREE.Group(), looks = {}, made = [];
  group.name = knife.name;
  parts.forEach((part, i) => {
    if ((part.step || 0) > level) return;
    const uv = (x, z) => [(k.spots[i][0] + (x - boxes[i].x) * k.scale) / W, (k.spots[i][1] + (z - boxes[i].z) * k.scale) / H];
    const m = part.name === "blade" ? bladeSlab(part, level, uv) : thickSlab(part, level, uv, part.crisp);
    const cut = part.cut, s = material(part.material, part.colour), key = part.material + (cut ? " cut" : "");
    looks[key] = looks[key] || new THREE.MeshStandardMaterial({ map, metalness: s.metal, roughness: s.rough, ...(cut ? { alphaTest: 0.62, side: THREE.DoubleSide } : {}) });
    const fold = part.fold && THREE.MathUtils.degToRad(part.fold), move = (v) => [fold ? v[0] * Math.cos(fold) - v[2] * Math.sin(fold) : v[0], v[1] + (part.lift || 0), fold ? v[0] * Math.sin(fold) + v[2] * Math.cos(fold) : v[2]];
    if (fold || part.lift) for (const t of m.tris) { t.p = t.p.map(move); if (fold) t.n.set(...move(t.n.toArray())); }   // fold: turned round the pivot at 0, 0 toward its own edge
    made.push({ part, m, weight: m.volume(), look: looks[key], dense: WEIGHS[part.material] || 1.2 });
  });
  if (opts.only) { for (const { part, m, look } of made) { const mesh = new THREE.Mesh(m.geometry().scale(0.001, 0.001, 0.001), look); mesh.name = part.name; group.add(mesh); } return group; }   // left where it was drawn
  // It lies the way its weight makes it: on the two low points either side of where it balances.
  let mass = 0, balance = 0; for (const { weight: [v, x], dense } of made) { mass += v * dense; balance += v * dense * x; } balance /= mass;
  const low = made.flatMap(({ m }) => m.tris.flatMap((t) => t.p)), left = low.filter((p) => p[0] <= balance), right = low.filter((p) => p[0] > balance);
  let rest = null;
  for (const a of left) for (const b of right) { const s = (b[1] - a[1]) / (b[0] - a[0]), y = a[1] + s * (balance - a[0]); if (!rest || y < rest.y) rest = { y, s, a }; }
  const lie = new THREE.Matrix4().makeScale(0.001, 0.001, 0.001).multiply(new THREE.Matrix4().makeRotationZ(-Math.atan(rest.s))).premultiply(new THREE.Matrix4().makeRotationY(THREE.MathUtils.degToRad(knife.facing || 0)));
  for (const { part, m, look } of made) { const mesh = new THREE.Mesh(m.geometry().applyMatrix4(lie), look); mesh.name = part.name; group.add(mesh); }
  const box = new THREE.Box3().setFromObject(group, true), c = box.getCenter(new THREE.Vector3());
  for (const o of group.children) o.geometry.translate(-c.x, -box.min.y, -c.z);
  return group;
}
