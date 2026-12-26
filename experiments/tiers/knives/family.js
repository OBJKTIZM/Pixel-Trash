import * as THREE from "three";

// The knife family: one short description in, one knife out. family.md says what a description can hold.
// Everything is written in millimetres. x runs from butt (-) to tip (+) with 0 at the joint, z from spine (-) to edge (+).
// Every part is the same shape: a slab, an outline drawn from above between two rails, the spine side and the edge side.
//   A blade is a slab whose edge rail has no thickness. A handle or a block is a slab with its long edges cut off.

// ---------- small maths and noise ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const times = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function hash(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = smooth(0, 1, x - xi), fy = smooth(0, 1, y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.3, y * 2.3, s + 1) * 0.3 + noise(x * 5.1, y * 5.1, s + 2) * 0.15;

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

// ---------- paint: what things are made of ----------
const STUFF = {
  steel:   { metal: 0.6, rough: 0.36, weight: 7.8 },
  cast:    { metal: 0.45, rough: 0.5, weight: 5 },
  wood:    { metal: 0, rough: 0.72, weight: 0.7 },
  plastic: { metal: 0, rough: 0.42, weight: 1.2 },
};
function stuff(what, colour, x, z) {
  if (what === "wood") {
    const gz = z + (noise(x / 30, z / 10, 43) - 0.5) * 5, s = noise(x / 38, gz / 1.2, 44) * 0.65 + noise(x / 14, gz / 0.6, 45) * 0.35;
    const c = times(colour, 1 + (fbm(x / 34, gz / 8, 41) - 0.5) * 0.3 + (s - 0.5) * 0.3);
    return mix(c, times(colour, 0.5), smooth(0.66, 0.86, noise(x / 50, gz / 1.8, 46)) * 0.6);
  }
  if (what === "steel") return times(colour, 1 + (noise(x / 0.7, z / 9, 5) - 0.5) * 0.07 + (fbm(x / 30, z / 12, 6) - 0.5) * 0.07);   // grinding lines run spine to edge
  if (what === "cast") return times(colour, 1 + (noise(x / 0.8, z / 0.8, 7) - 0.5) * 0.09);
  return times(colour, 1 + (fbm(x / 25, z / 8, 8) - 0.5) * 0.03);
}
const STEEL = [190, 195, 200], DARK = [44, 38, 34];

// ---------- paint: marks ----------
const MARKS = {
  rivets(c, m, q) {                                    // { at: [[x, z], ...], r, colour }
    for (const [x, z] of m.at) {
      const dx = (q.x - x) / (m.long || 1), dz = q.z - z, d = Math.hypot(dx, dz), r = m.r; if (d > r * 1.7) continue;
      c = mix(c, times(c, 0.45), 1 - smooth(r * 0.95, r * 1.6, d));
      c = mix(c, times(rgb(m.colour), 1 - ((dx * 0.3 + dz * 0.8) / r) * 0.22), 1 - smooth(r - 0.35, r + 0.35, d));
      if (m.slot && d < r) c = mix(c, DARK, 1 - smooth(0.6, 1.1, Math.abs(dx * 0.5 + dz * 0.87)));   // a screw is a rivet with a slot
    }
    return c;
  },
  hole(c, m, q) {                                      // { at: [x, z], r }, a hang hole, painted
    const dz = q.z - m.at[1], d = Math.hypot((q.x - m.at[0]) / (m.long || 1), dz);
    c = mix(c, times(c, dz > 0 ? 1.25 : 0.6), (1 - smooth(m.r, m.r + 1.3, d)) * 0.8);
    return mix(c, [26, 21, 18], 1 - smooth(m.r - 0.4, m.r + 0.4, d));
  },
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

// ---------- paint: wear ----------
// Each kind: its thin first film, its body, its thickest part, and how it lies.
const KINDS = {
  rust:   { film: [176, 116, 70], body: [168, 84, 36], core: [96, 48, 28], rough: 1.1, fine: 0.35, pits: 0.8 },
  food:   { film: [206, 130, 92], body: [170, 52, 26], core: [112, 30, 18], rough: 0.8, fine: 0.12 },
  grime:  { film: [120, 104, 84], body: [74, 60, 46], core: [44, 36, 28], rough: 1.1, fine: 0.4 },
  scorch: { film: [150, 98, 50], body: [70, 42, 26], core: [26, 21, 19], rough: 0.7, fine: 0.2 },
  filler: { film: [222, 218, 206], body: [222, 216, 200], core: [240, 235, 222], rough: 1, fine: 0.1, raised: true },
  chipped: { film: null, body: null, rough: 1, fine: 0.3 },
};
// { kind, on, at: [x, z], reach: [along, across], hug }. hug is how much it clings to the rim: water sits there, hands rub there.
function field(w, k, q, seed, ox = 0, oz = 0) {
  const x = q.x + ox, z = q.z + oz, d = Math.hypot((x - w.at[0]) / w.reach[0], (z - w.at[1]) / w.reach[1]);
  const [lx, lz] = w.lie || [9, 6];                    // the size of its tongues, along and across
  return 1 - d + (w.hug || 0) * (1 - smooth(0, 6, Math.abs(q.rim))) * smooth(1.7, 0.8, d) + (fbm(x / lx, z / lz, seed) - 0.5) * k.rough + (noise(x / 1.3, z / 1.3, seed + 5) - 0.5) * k.fine;
}
function spread(c, w, q, seed, under) {
  let k = KINDS[w.kind]; const f = field(w, k, q, seed);
  if (f < -0.5) return c;
  if (w.kind === "chipped") return mix(mix(c, times(under, 0.5), smooth(0.0, 0.08, f)), w.colour ? rgb(w.colour) : under, smooth(0.1, 0.17, f));   // paint or label gone, a hard edge, what is under it showing
  if (w.colour) { const [a, z] = [w.colour].flat().map(rgb); k = { ...k, film: z ? a : mix(a, [225, 210, 185], 0.4), body: a, core: z || times(a, 0.6) }; }   // one colour, or [thin, thick]
  if (k.film) c = mix(c, k.film, smooth(-0.45, 0.25, f) * 0.5);
  if (k.raised) {                                      // a dried lump: a shadow at its foot, a lit side and a shaded side
    c = mix(c, times(c, 0.45), smooth(-0.03, 0.03, f) * 0.35);
    const lean = field(w, k, q, seed, 0, -1.2) - field(w, k, q, seed, 0, 1.2);
    return mix(c, times(mix(k.body, k.core, smooth(0.1, 0.6, f)), 1 - clamp(lean * 0.55, -0.06, 0.25)), smooth(0.02, 0.1, f));
  }
  let col = mix(k.body, k.core, smooth(0.45, 1.05, f + (fbm(q.x / 5, q.z / 4, seed + 9) - 0.5) * 0.9));
  if (k.pits && noise(q.x / 0.9, q.z / 0.9, seed + 11) > k.pits) col = times(col, 0.72);
  return mix(c, col, smooth(0.08, 0.42, f) * (w.strength || 0.95));
}
function crack(c, w, q, seed) {                        // { kind: "crack", from, to, wide }, a split along the grain, widest where it starts
  const [ax, az] = w.from, [bx, bz] = w.to, t = (q.x - ax) / (bx - ax);
  if (t < -0.1 || t > 1) return c;
  const off = q.z - (az + (bz - az) * t) - (noise(q.x / 5, 1, seed) - 0.5) * 2.4, wide = (w.wide / 2) * (1 - clamp(t)) + 0.15;
  c = mix(c, times(c, 1.2), (1 - smooth(wide, wide + 0.9, off)) * (off > 0 ? 0.6 : 0));
  return mix(c, [40, 26, 18], 1 - smooth(wide - 0.15, wide + 0.3, Math.abs(off)));
}
function scratches(c, w, q, seed) {                    // { kind: "scratches", at, reach, lean }, strokes from use, slanting one way
  const d = Math.hypot((q.x - w.at[0]) / w.reach[0], (q.z - w.at[1]) / w.reach[1]); if (d > 1) return c;
  const u = q.x + q.z * (w.lean || 0), s = noise(u / 0.55, (q.z - u * 0.05) / 16, seed);
  return mix(c, times(c, s > 0.5 ? 1.25 : 0.6), smooth(0.72, 0.82, Math.abs(s - 0.5) * 2) * (1 - d));
}

// { kind: "heat", from, to, lean }: steel that got too hot shows its colours in order, from straw to burnt grey.
const HEAT = [[214, 178, 96], [176, 108, 52], [128, 62, 110], [58, 72, 150], [96, 124, 150], [104, 106, 108]];
function heat(c, w, q, seed) {
  const k = ((q.x + q.z * (w.lean || 0) - w.from) / (w.to - w.from)) * 6 + (fbm(q.x / 14, q.z / 7, seed) - 0.5) * 1.6; if (k <= 0) return c;
  const i = Math.min(5, Math.floor(k)), hue = mix(HEAT[i], HEAT[Math.min(5, i + 1)], smooth(0.55, 1, k - i));
  return mix(c, hue, smooth(0, 0.7, k) * 0.85);
}

// How far the edge is eaten away at x: teeth are part of the clean knife, nicks are wear.
function bitten(blade, wear, x) {
  let deep = 0; const t = blade.teeth;
  if (t && x > t.from && x < t.to) { const k = ((x - t.from) / t.pitch) % 1; deep = t.deep * (t.shape === "scallop" ? 1 - (2 * k - 1) ** 2 : k < 0.25 ? k * 4 : (1 - k) / 0.75); }
  for (const [nx, wide, d] of wear.flatMap((w) => (w.kind === "nicks" ? w.at : []))) deep = Math.max(deep, d * (1 - Math.abs(x - nx) / (wide / 2)));
  return deep;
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
function colourOf(k, part, clean) {
  const { knife } = k, blade = part.name === "blade", full = blade ? outline(part, 1) : unfolded(part, 1), edgeLine = blade && part.grind !== "front" ? at(part.edge, 1) : null, spineLine = blade ? at(part.spine, 1) : null;
  const flat = blade ? null : flatOf(part, 1), base = rgb(part.colour), wear = clean ? [] : knife.wear || [], on = (w, name) => [w.on].flat().includes(name);
  const far = blade && part.grind === "front" ? Math.max(...full.map((p) => p[0])) : 0, cut = blade && (part.teeth || part.holes || wear.some((w) => w.kind === "nicks"));
  // A block that is only paint at the lowest step is painted on the handle, in its own place.
  const painted = part.name === "handle" ? (knife.blocks || []).filter((b) => b.step) : [];
  return (x, z) => {
    const q = { x, z, rim: depthIn(x, z, full) };
    if (edgeLine) q.edge = lineDist(x, z, edgeLine) - bitten(part, [], x); else if (far) q.edge = far - x; if (spineLine) q.spine = lineDist(x, z, spineLine);
    if (flat) q.flat = depthIn(x, z, flat);
    let c = stuff(part.made, base, x, z), alpha = 1, block = null;
    if (blade && q.rim < 0.4) c = times(c, 1.06);                                       // the spine's own wall
    if (flat) c = times(c, 1 + 0.1 * (1 - smooth(0, 1.2, Math.abs(q.flat))));            // a soft light line where the flat turns over
    for (const mk of part.marks || []) c = MARKS[mk.kind](c, mk, q);
    for (const b of painted) {
      const zs = [b.spine, b.edge].map((r) => r.map((p) => p[1])), z0 = Math.min(...zs[0]), z1 = Math.max(...zs[1]), x0 = Math.min(...b.spine.map((p) => p[0])), x1 = Math.max(...b.spine.map((p) => p[0]));
      const past = (v, s) => !inside((x0 + x1) / 2, v - s * 0.5, outline(part, 1));                            // sticks out here, so paint to the ridge
      const ends = (v, s) => inside(v - s * 0.5, (z0 + z1) / 2, outline(part, 1)) && !inside(v + s * 0.5, (z0 + z1) / 2, outline(part, 1));   // stops where the handle stops, so paint down its end too
      const d = Math.min(ends(x0, -1) ? 1e3 : x - x0, ends(x1, 1) ? 1e3 : x1 - x, past(z0, -1) ? 1e3 : z - z0, past(z1, 1) ? 1e3 : z1 - z);
      c = mix(c, times(c, 0.45), smooth(-1.6, -0.2, d) * 0.7);
      if (d > 0) { block = b.name; c = stuff(b.made, rgb(b.colour), x, z); for (const mk of b.marks || []) c = MARKS[mk.kind](c, mk, { ...q, flat: d, rim: d }); }
    }
    wear.forEach((w, i) => { if (!on(w, part.name) && !on(w, block)) return; const seed = 200 + (knife.seed || 0) * 97 + i * 31; if (w.kind === "crack") c = crack(c, w, q, seed); else if (w.kind === "heat") c = heat(c, w, q, seed); else if (w.kind === "lost") c = MARKS.hole(c, w, q); else if (w.kind === "scratches") c = scratches(c, w, q, seed); else if (w.kind !== "nicks") c = spread(c, w, q, seed, stuff(part.made, base, x, z)); });
    if (cut) { const deep = bitten(part, wear, x); if (deep > 0.05 && z > 0) { const e = lineDist(x, z, edgeLine); alpha = (inside(x, z, full) ? e : -e) - deep; } else alpha = 9; for (const [hx, hz, r] of part.holes || []) alpha = Math.min(alpha, Math.hypot(x - hx, z - hz) - r); }
    return [c, cut ? alpha : null];
  };
}
function paint(k, clean) {
  const [W, H] = k.knife.texture, canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
  const g = canvas.getContext("2d"), img = g.createImageData(W, H);
  k.parts.forEach((part, i) => {
    const [px, py, w, h] = k.spots[i], colour = colourOf(k, part, clean), b = k.boxes[i];
    for (let y = py - 2; y < py - 2 + h; y++) for (let x = px - 2; x < px - 2 + w; x++) {
      const [c, a] = colour(b.x + (x + 0.5 - px) / k.scale, b.z + (y + 0.5 - py) / k.scale), o = (y * W + x) * 4;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2];
      img.data[o + 3] = a === null ? 255 : 60 + 195 * clamp(0.5 + a * k.scale);       // never fully clear, so the colour is kept at the cut
    }
  });
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8;
  return t;
}

// ---------- the knife ----------
export const steps = ["lowest", "one up"];
export function build(knife, step = "lowest", opts = {}) {
  const level = step === "one up" ? 1 : 0;
  const parts = [{ name: "blade", made: "steel", ...knife.blade }, { name: "handle", ...knife.handle }, ...(knife.blocks || [])].filter((p) => !opts.only || opts.only.includes(p.name));   // only: a knife standing in something, seen in part
  const boxes = parts.map((p) => { const r = p.name === "blade" ? push(outline(p, 1), Math.max(...p.thick)) : unfolded(p, 1), xs = r.map((v) => v[0]), zs = r.map((v) => v[1]); const x = Math.min(...xs) - 0.5, z = Math.min(...zs) - 0.5; return { x, z, w: Math.max(...xs) + 0.5 - x, h: Math.max(...zs) + 0.5 - z }; });
  const k = { knife, parts, boxes, ...lay(boxes, knife.texture) }, [W, H] = knife.texture;
  const map = paint(k, !!opts.clean), group = new THREE.Group(), looks = {}, made = [];
  group.name = knife.name;
  parts.forEach((part, i) => {
    if ((part.step || 0) > level) return;
    const uv = (x, z) => [(k.spots[i][0] + (x - boxes[i].x) * k.scale) / W, (k.spots[i][1] + (z - boxes[i].z) * k.scale) / H];
    const m = part.name === "blade" ? bladeSlab(part, level, uv) : thickSlab(part, level, uv, part.crisp);
    const cut = part.name === "blade" && (part.teeth || part.holes || (!opts.clean && (knife.wear || []).some((w) => w.kind === "nicks"))), s = STUFF[part.made], key = part.made + (cut ? " cut" : "");
    looks[key] = looks[key] || new THREE.MeshStandardMaterial({ map, metalness: s.metal, roughness: s.rough, ...(cut ? { alphaTest: 0.62, side: THREE.DoubleSide } : {}) });
    const fold = part.fold && THREE.MathUtils.degToRad(part.fold), move = (v) => [fold ? v[0] * Math.cos(fold) - v[2] * Math.sin(fold) : v[0], v[1] + (part.lift || 0), fold ? v[0] * Math.sin(fold) + v[2] * Math.cos(fold) : v[2]];
    if (fold || part.lift) for (const t of m.tris) { t.p = t.p.map(move); if (fold) t.n.set(...move(t.n.toArray())); }   // fold: turned round the pivot at 0, 0 toward its own edge
    made.push({ part, m, weight: m.volume(), look: looks[key], dense: s.weight });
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
