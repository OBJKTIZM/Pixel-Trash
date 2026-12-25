import * as THREE from "three";

// A wooden sawhorse, 900 long, 420 deep, 640 tall. Built in its factory pose,
// painted in that pose (colour is a function of 3D position), then damaged
// parts are moved and the whole thing is settled on its feet.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const H = 0.64;           // top of beam
const YB = 0.55;          // underside of beam
const SZ = 0.208;         // leg splay front/back (run per rise)
const SX = 0.09;          // leg splay end to end
const LT = 0.033;         // leg board thickness
const LW = 0.086;         // leg board width
const hw = (y) => 0.045 + (H - y) * SZ;               // beam half depth = leg inner face
const lx = (y) => 0.312 + (H - y) * SX;               // leg centre line |x|
const xOut = (y) => lx(y) + LW / 2;
const xIn = (y) => lx(y) - LW / 2;

/* ---------------- noise ---------------- */
function hash(x, y, z) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  return L(
    L(L(hash(xi, yi, zi), hash(xi + 1, yi, zi), fx), L(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), fx), fy),
    L(L(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), fx), L(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), fx), fy),
    fz);
}
const nz = (p, s, o = 0) => noise(p.x * s + o, p.y * s + o * 1.7, p.z * s + o * 2.3);
const fbm = (p, s, o = 0) => nz(p, s, o) * 0.6 + nz(p, s * 2.3, o + 9) * 0.28 + nz(p, s * 5.1, o + 23) * 0.12;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (c, d, a) => { c[0] += (d[0] - c[0]) * a; c[1] += (d[1] - c[1]) * a; c[2] += (d[2] - c[2]) * a; };

/* ---------------- geometry: prisms of planar faces ---------------- */
const faces = [];   // {pts:[Vector3], tris:[[i,j,k]], part, G, tag, mesh}
function face(mesh, pts, tris, info) { faces.push({ mesh, pts, tris, ...info }); }

// front ring F and back ring B, both counter-clockwise as seen from the front
function prism(mesh, outline, F, B, info, o = {}) {
  const c = outline.map((p) => new THREE.Vector2(p[0], p[1]));
  const tris = THREE.ShapeUtils.triangulateShape(c, []).map(([i, j, k]) => {
    const a = (c[j].x - c[i].x) * (c[k].y - c[i].y) - (c[j].y - c[i].y) * (c[k].x - c[i].x);
    return a > 0 ? [i, j, k] : [i, k, j];
  });
  face(mesh, F.map((p) => p.clone()), tris, { ...info, tag: o.frontTag || "side" });
  if (!o.noBack) face(mesh, B.map((p) => p.clone()), tris.map(([i, j, k]) => [i, k, j]), { ...info, tag: o.backTag || "side" });
  for (let i = 0; i < F.length; i++) {
    const j = (i + 1) % F.length;
    face(mesh, [F[i], B[i], B[j], F[j]].map((p) => p.clone()), [[0, 1, 2], [0, 2, 3]],
      { ...info, tag: (o.edgeTags && o.edgeTags(i)) || "edge" });
  }
}

/* --- top beam, with saw notches in the top and a splintered +X end --- */
// [x front, x back, y, tag of the edge that STARTS here]
const beam = [];
const P = (xf, xb, y, tag) => beam.push({ xf, xb, y, tag });
P(-0.45, -0.45, YB, "edge");
P(0.384, 0.372, YB, "broken");
P(0.368, 0.392, 0.566, "broken");
P(0.408, 0.388, 0.577, "broken");
P(0.394, 0.402, 0.589, "broken");
P(0.450, 0.432, 0.603, "broken");
P(0.386, 0.398, 0.615, "broken");
P(0.420, 0.444, 0.628, "broken");
P(0.398, 0.412, H, "top");
// saw cuts: [x at front, x at back, half width, depth]
const cuts = [[0.186, 0.212, 0.0065, 0.022], [0.070, 0.058, 0.0050, 0.014], [0.028, 0.040, 0.0060, 0.027], [-0.236, -0.222, 0.0055, 0.018]];
for (const [f, b, w, d] of cuts) {
  P(f + w, b + w, H, "notch");
  P(f, b, H - d, "notch");
  P(f - w, b - w, H, "top");
}
P(-0.45, -0.45, H, "endgrain");
prism("body",
  beam.map((p) => [p.xf, p.y]),
  beam.map((p) => V(p.xf, p.y, hw(p.y))),
  beam.map((p) => V(p.xb, p.y, -hw(p.y))),
  { part: "beam", G: V(1, 0, 0) },
  { edgeTags: (i) => beam[i].tag });

/* --- legs --- */
const LEGTOP = 0.636;
const SHORT = { sx: 1, sz: 1 };   // the split foot
for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
  // outline in (u across the board, y); u runs towards +X
  let o = [[-LW / 2, 0], [LW / 2, 0], [LW / 2, LEGTOP], [-LW / 2, LEGTOP]];
  const short = sx === SHORT.sx && sz === SHORT.sz;
  if (short) {
    o = [[-LW / 2, 0.030], [-0.010, 0.028], [0.000, 0.168], [0.030, 0.070], [LW / 2 + 0.017, 0.092],
      [LW / 2, LEGTOP], [-LW / 2, LEGTOP]];
  }
  const zHi = (y) => (sz > 0 ? hw(y) + LT : -hw(y));
  const zLo = (y) => (sz > 0 ? hw(y) : -hw(y) - LT);
  const G = V(-sx * SX, 1, -sz * SZ).normalize();
  prism("body", o,
    o.map(([u, y]) => V(sx * lx(y) + u, y, zHi(y))),
    o.map(([u, y]) => V(sx * lx(y) + u, y, zLo(y))),
    { part: "leg", G, sx, sz, short },
    { edgeTags: (i) => (short && i >= 1 && i <= 3 ? "broken" : null) });
}

/* --- cleats and shelf rail --- */
for (const sx of [-1, 1]) {
  const y0 = 0.172, y1 = 0.217, t = 0.024;
  const xa = (y) => sx * xIn(y), xb = (y) => sx * (xIn(y) - t);
  const lo = sx > 0 ? xb : xa, hi = sx > 0 ? xa : xb;
  const o = [[lo(y0), y0], [hi(y0), y0], [hi(y1), y1], [lo(y1), y1]];
  prism("body", o,
    o.map(([x, y]) => V(x, y, hw(y) + LT)),
    o.map(([x, y]) => V(x, y, -hw(y) - LT)),
    { part: "cleat", G: V(0, 0, 1) });
}
{
  const y0 = 0.217, y1 = 0.240, d = 0.080;
  const o = [[-xIn(y0), y0], [xIn(y0), y0], [xIn(y1), y1], [-xIn(y1), y1]];
  prism("body", o,
    o.map(([x, y]) => V(x, y, d)),
    o.map(([x, y]) => V(x, y, -d)),
    { part: "shelf", G: V(1, 0, 0) });
}

/* --- gussets, one at each end, on the outer faces of the leg pairs --- */
const GT = 0.015, G0 = 0.392, G1 = YB;
const gx = (y, sx, out) => sx * (xOut(y) + (out ? GT : 0));
for (const sx of [-1, 1]) {
  const w0 = hw(G0) + LT, w1 = hw(G1) + LT;
  // u = -sx * z so the outline is counter-clockwise from outside
  const o = [[-w0, G0], [w0, G0], [w1, G1], [-w1, G1]];
  prism(sx > 0 ? "gusset_loose" : "gusset", o,
    o.map(([u, y]) => V(gx(y, sx, true), y, -sx * u)),
    o.map(([u, y]) => V(gx(y, sx, false), y, -sx * u)),
    { part: "gusset", G: V(0, 0, 1), sx });
}

/* --- the one nail that still holds the +X gusset --- */
const nailY = 0.523, nailU = -0.066;       // u = -z
const nailPos = V(gx(nailY, 1, true), nailY, -nailU);
const endUp = V(-SX, 1, 0).normalize();                  // up, in the end plane
const endN = V(1, SX, 0).normalize();                    // out of the end plane
{
  const r = 0.0085, o = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; o.push([Math.cos(a) * r, Math.sin(a) * r]); }
  const at = (u, v, h) => nailPos.clone().add(V(0, 0, -u)).addScaledVector(endUp, v).addScaledVector(endN, h);
  prism("body", o, o.map(([u, v]) => at(u * 0.85, v * 0.85, 0.0065)), o.map(([u, v]) => at(u, v, 0)),
    { part: "nail", G: V(0, 1, 0) }, { noBack: true });
}

/* ---------------- painting ---------------- */
const WOOD = [109, 98, 80], SILVER = [106, 100, 87], DARK = [45, 40, 32], CREAM = [168, 163, 148],
  DAMP = [56, 53, 48], FIBRE = [134, 117, 93], RUST = [99, 72, 54], NAIL = [70, 64, 57];

// old white paint, laid out round the beam's front top edge: s runs from the
// front face (below the edge, negative) over onto the top (positive)
const strokes = [ // [x0, s0, x1, s1, half width]: a brush wiped on the edge
  [-0.174, -0.032, -0.138, 0.052, 0.022],
  [-0.128, -0.020, -0.096, 0.072, 0.016],
  [-0.156, 0.002, -0.048, 0.028, 0.013],
  [0.258, -0.018, 0.288, 0.040, 0.012],
];
const dribbles = [ // [x, length down from the edge, half width]
  [-0.163, 0.052, 0.0058], [-0.139, 0.024, 0.0044], [-0.112, 0.068, 0.0050], [-0.079, 0.017, 0.0032], [0.268, 0.031, 0.0038],
];
const drops = [ // fallen on the shelf: [x, z, radius]
  [-0.118, 0.052, 0.0105], [-0.094, 0.034, 0.0055], [-0.140, 0.066, 0.0045],
];
function paintAmount(p, f, n) {
  let a = 0;
  const rag = (nz(p, 120, 4) - 0.5) * 0.007 + (nz(p, 380, 8) - 0.5) * 0.003;
  if (f.part === "shelf" && n.y > 0.5) {
    for (const [x, z, r] of drops) a = Math.max(a, smooth(r + 0.002, r - 0.002, Math.hypot(p.x - x, p.z - z) + rag));
  }
  if (f.part !== "beam" || (p.z < 0 && n.y < 0.5) || Math.abs(n.x) > 0.7) return a * 0.85;
  const s = n.y > 0.5 ? hw(H) - p.z : p.y - H;
  for (const [x0, s0, x1, s1, w] of strokes) {
    const dx = x1 - x0, ds = s1 - s0, len = Math.hypot(dx, ds);
    const t = ((p.x - x0) * dx + (s - s0) * ds) / (len * len);
    if (t < -0.2 || t > 1.2) continue;
    const q = ((p.x - x0) * ds - (s - s0) * dx) / len;             // across the brush
    const bristle = noise(q * 520 + x0 * 90, t * 3, 7);             // streaks along it
    const side = smooth(w + 0.003, w - 0.004, Math.abs(q) + rag);
    // loaded at the start, dragging dry towards the end
    const dry = smooth(0.25, 1.0, t);
    const ends = smooth(-0.08, 0.1, t + rag * 6) * smooth(1.08, 0.75, t - (bristle - 0.5) * 0.7);
    a = Math.max(a, side * ends * (1 - dry * smooth(0.62, 0.34, bristle)) * (0.92 - 0.2 * dry));
  }
  if (n.y <= 0.5) for (const [x, len, w] of dribbles) {
    const t = -s / len;
    if (t > 1.3) continue;
    const d = Math.abs(p.x - x - (nz(p, 34, 2) - 0.5) * 0.008);
    const r = w * (1 - 0.45 * smooth(0, 0.65, t) + 0.4 * smooth(0.7, 0.9, t)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, t - 0.86) / 0.2, 2)));
    a = Math.max(a, smooth(r + 0.0016, r - 0.0016, d) * (r > 0.0006 ? 0.95 : 0));
  }
  // worn thin in patches, and rubbed almost off the edge itself
  a = Math.min(1, a * 1.08) * (0.62 + 0.38 * smooth(0.34, 0.58, fbm(p, 48, 15)));
  a *= 1 - 0.45 * smooth(0.0065, 0.001, Math.abs(s) + rag * 0.5);
  return a;
}

function segDist(p, a, b) {
  const ab = b.clone().sub(a);
  const t = Math.min(1, Math.max(0, p.clone().sub(a).dot(ab) / ab.lengthSq()));
  return [p.distanceTo(a.clone().addScaledVector(ab, t)), t];
}
// hairlines: [start, end, width at start]
const sl = (u, y) => V(lx(y) + u, y, hw(y) + LT);
const cracks = [
  [sl(0.000, 0.164), sl(-0.011, 0.245), 0.0032], [sl(-0.011, 0.245), sl(-0.008, 0.305), 0.0015],
  [V(0.386, 0.615, hw(0.615)), V(0.300, 0.610, hw(0.610)), 0.0028], [V(0.300, 0.610, hw(0.610)), V(0.235, 0.614, hw(0.614)), 0.0013],
  [V(-0.45, 0.603, hw(0.603)), V(-0.368, 0.597, hw(0.597)), 0.0022],
  // shallow saw scores that never became cuts
  [V(0.138, H, 0.047), V(0.150, H, -0.022), 0.0022], [V(-0.004, H, 0.020), V(-0.016, H, -0.047), 0.0018],
  [V(-0.275, H, 0.046), V(-0.262, H, -0.006), 0.0018], [V(0.110, H, 0.047), V(0.116, H, 0.004), 0.0015],
];

const nailsAt = [];   // [point, rust size, hole only]
for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
  for (const [du, y] of [[-0.018, 0.606], [0.016, 0.578]]) nailsAt.push([V(sx * lx(y) + du, y, sz * (hw(y) + LT)), 0.016, false]);
}
for (const u of [-0.072, 0.068]) for (const y of [0.522, 0.424]) nailsAt.push([V(gx(y, -1, true), y, u), 0.017, false]);
for (const sx of [-1, 1]) for (const z of [-0.14, 0.138]) nailsAt.push([V(sx * (xIn(0.195) - 0.024), 0.195, z), 0.012, false]);
// holes the loose gusset left in the legs, and in the gusset itself
for (const [z, y] of [[0.099, 0.424], [-0.103, 0.427], [-0.076, 0.497], [0.082, 0.520]]) nailsAt.push([V(gx(y, 1, false), y, z), 0.011, true]);
for (const [z, y] of [[-0.072, 0.522], [-0.098, 0.424], [0.095, 0.425]]) nailsAt.push([V(gx(y, 1, true), y, z), 0.011, true]);

function shade(p, f, n) {
  const G = f.G;
  const A = Math.abs(G.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0);
  A.addScaledVector(G, -A.dot(G)).normalize();
  const B = G.clone().cross(A);
  const al = p.dot(G), a = p.dot(A), b = p.dot(B);
  const seed = f.part === "leg" ? (f.sx + 2) * 7 + f.sz * 3 : f.part === "gusset" ? 31 + f.sx : f.part.length * 5;
  const c = WOOD.slice();
  const end = Math.abs(n.dot(G)) > 0.8 && f.tag !== "notch" && f.tag !== "broken";

  // slow unevenness, a little silvering, fine grain along the board
  mix(c, SILVER, smooth(0.45, 0.75, fbm(p, 7, seed)) * 0.75);
  let k = 1 + (fbm(p, 14, seed + 3) - 0.5) * 0.17;
  if (end) {
    const r = Math.hypot(a - p.dot(A) * 0 - (f.part === "beam" ? 0.54 : 0), b - 0.03) + (nz(p, 45, seed) - 0.5) * 0.006;
    k *= 0.86 + Math.sin(r * 780) * 0.055 + (nz(p, 420, 5) - 0.5) * 0.09;
  } else {
    k += (noise(al * 11 + seed, a * 390, b * 390) - 0.5) * 0.17;
    k += (noise(al * 3.5 + seed, a * 105 + (nz(p, 9, seed) - 0.5) * 1.6, b * 105) - 0.5) * 0.13;
  }
  c[0] *= k; c[1] *= k; c[2] *= k;

  // boards read apart: the gussets and shelf a touch different
  if (f.part === "gusset") { c[0] *= 0.95; c[1] *= 0.945; c[2] *= 0.94; }
  if (f.part === "shelf") { c[0] *= 1.03; c[1] *= 1.03; c[2] *= 1.02; }
  if (f.part === "cleat") { c[0] *= 0.88; c[1] *= 0.88; c[2] *= 0.88; }

  // soft grime where boards meet
  if (f.part === "leg") {
    mix(c, DARK, smooth(0.10, 0.0, Math.abs(p.y - 0.53)) * 0.20 * fbm(p, 30, 2) * 1.6);
    mix(c, DARK, smooth(0.06, 0.0, Math.abs(p.y - 0.195)) * 0.22);
  }
  if (f.part === "beam" && n.y < -0.7) mix(c, DARK, 0.18);

  // where the loose gusset used to cover the legs: cleaner, browner, paler
  if (f.part === "leg" && f.sx > 0 && n.x > 0.7) {
    const e = (fbm(p, 90, 6) - 0.5) * 0.008;
    const inside = smooth(G0 - 0.004, G0 + 0.004, p.y + e) * smooth(G1 + 0.006, G1 - 0.002, p.y + e);
    mix(c, [126, 110, 87], inside * 0.62);
  }

  // shallow scores and hairline cracks
  for (const [s, e, w] of cracks) {
    if (Math.abs(p.x - (s.x + e.x) / 2) > 0.09) continue;
    const [d0, t] = segDist(p, s, e);
    const d = d0 + (nz(p, 130, 12) - 0.5) * 0.0022;
    const wid = w * (1 - 0.75 * t);
    mix(c, DARK, smooth(wid, wid * 0.25, d) * (0.92 - 0.4 * t));
  }

  // broken wood: thin fibres, barely paler, darker deep in
  if (f.tag === "broken") {
    mix(c, FIBRE, 0.62);
    const s = noise(al * 16, a * 520, b * 520);
    const m = 1 + (s - 0.5) * 0.45;
    c[0] *= m; c[1] *= m; c[2] *= m;
    mix(c, DARK, smooth(0.55, 0.85, fbm(p, 55, 19)) * 0.45);
  }

  // saw cuts: dark inside, a soft stain round the mouth
  if (f.tag === "notch") { mix(c, DARK, 0.86); }
  if (f.part === "beam" && f.tag !== "notch") {
    for (const [xf, xb, w, d] of cuts) {
      const t = (p.z + hw(p.y)) / (2 * hw(p.y));
      const x = xb + (xf - xb) * t;
      const depth = H - p.y;
      if (depth > d + 0.014) continue;
      const half = w * Math.max(0, 1 - depth / d);
      const dist = Math.abs(p.x - x) - half + (nz(p, 150, 3) - 0.5) * 0.003;
      mix(c, DARK, smooth(0.0065, 0.0, dist) * 0.7 * smooth(d + 0.014, d, depth));
    }
  }

  // nails: dull heads in a soft brown film that bleeds down a little
  for (const [q, r, hole] of nailsAt) {
    const dx = p.x - q.x, dy = p.y - q.y, dz = p.z - q.z;
    if (dx * dx + dy * dy + dz * dz > 0.0025) continue;
    const drop = dy < 0 ? dy * 0.45 : dy;
    const d = Math.sqrt(dx * dx + drop * drop + dz * dz);
    mix(c, RUST, smooth(r * (0.6 + fbm(p, 160, 7)), r * 0.15, d) * (hole ? 0.35 : 0.8));
    const dr = Math.sqrt(dx * dx + dy * dy + dz * dz);
    mix(c, hole ? [34, 28, 23] : NAIL, smooth(hole ? 0.0052 : 0.0068, hole ? 0.003 : 0.0048, dr));
  }
  if (f.part === "nail") {
    c.splice(0, 3, ...[106, 101, 92]);
    mix(c, RUST, smooth(0.4, 0.7, fbm(p, 240, 2)) * 0.8);
    if (f.tag === "edge") mix(c, DARK, 0.4);
  }

  // the top edges are rubbed dry and paler
  if ((f.part === "beam" || f.part === "shelf") && f.tag !== "notch" && f.tag !== "broken" && Math.abs(n.x) < 0.7) {
    const top = f.part === "beam" ? H : 0.240, half = f.part === "beam" ? hw(H) : 0.080;
    const d = Math.hypot(top - p.y, half - Math.abs(p.z));
    const e = smooth(0.016, 0.002, d + (fbm(p, 75, 41) - 0.5) * 0.012);
    mix(c, [150, 137, 115], e * (0.25 + 0.4 * fbm(p, 16, 43)));
  }

  // old white paint, dull and a bit dirty
  const pa = f.tag === "broken" || f.part === "nail" ? 0 : paintAmount(p, f, n);
  if (pa > 0) {
    const m = 0.94 + (fbm(p, 40, 15) - 0.5) * 0.14 + (k - 1) * 0.3;
    mix(c, [CREAM[0] * m, CREAM[1] * m, CREAM[2] * m], pa * (f.tag === "notch" ? 0.1 : 0.93));
  }

  // damp grey-black feet, wicking up the grain
  if (p.y < 0.2) {
    const wick = noise(a * 120, b * 120, seed) - 0.5;
    const h = 0.092 + (fbm(p, 28, seed + 8) - 0.5) * 0.075 + wick * 0.06;
    mix(c, [83, 75, 64], smooth(h + 0.050, h + 0.006, p.y) * 0.55);
    const wet = smooth(h + 0.016, h - 0.022, p.y);
    const m = 1 + (fbm(p, 55, 31) - 0.5) * 0.3 + (k - 1) * 0.7;
    mix(c, [DAMP[0] * m, DAMP[1] * m, DAMP[2] * m], wet * (f.tag === "broken" ? 0.7 : 0.9));
  }
  return c;
}

/* ---------------- atlas ---------------- */
function build() {
  const SIZE = 1024, PAD = 3;
  for (const f of faces) {
    const [i, j, k] = f.tris.reduce((best, t) => {
      const ar = (q) => f.pts[q[1]].clone().sub(f.pts[q[0]]).cross(f.pts[q[2]].clone().sub(f.pts[q[0]])).length();
      return ar(t) > ar(best) ? t : best;
    });
    const n = f.pts[j].clone().sub(f.pts[i]).cross(f.pts[k].clone().sub(f.pts[i])).normalize();
    let U = f.G.clone().addScaledVector(n, -f.G.dot(n));
    if (U.length() < 0.5) U = (Math.abs(n.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0)).cross(n);
    U.normalize();
    const W = n.clone().cross(U);
    f.n = n; f.U = U; f.W = W; f.O = f.pts[i].clone();
    f.uv = f.pts.map((p) => { const d = p.clone().sub(f.O); return [d.dot(U), d.dot(W)]; });
    f.u0 = Math.min(...f.uv.map((q) => q[0])); f.v0 = Math.min(...f.uv.map((q) => q[1]));
    f.du = Math.max(...f.uv.map((q) => q[0])) - f.u0; f.dv = Math.max(...f.uv.map((q) => q[1])) - f.v0;
  }
  // shelf packing, at the finest texel density that fits
  let D = 1000;
  for (; D > 200; D -= 5) {
    const list = faces.slice().sort((a, b) => b.dv - a.dv);
    const rows = []; let y = 0, ok = true;
    for (const f of list) {
      const w = Math.ceil(f.du * D) + PAD * 2 + 1, h = Math.ceil(f.dv * D) + PAD * 2 + 1;
      let row = rows.find((r) => r.h >= h && r.x + w <= SIZE);
      if (!row) {
        if (y + h > SIZE || w > SIZE) { ok = false; break; }
        row = { y, h, x: 0 }; rows.push(row); y += h;
      }
      f.rx = row.x; f.ry = row.y; f.rw = w; f.rh = h; row.x += w;
    }
    if (ok) break;
  }
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "rgb(110,97,82)"; ctx.fillRect(0, 0, SIZE, SIZE);
  for (const f of faces) {
    const img = ctx.createImageData(f.rw, f.rh);
    const p = V(0, 0, 0);
    for (let y = 0; y < f.rh; y++) for (let x = 0; x < f.rw; x++) {
      const u = f.u0 + (x + 0.5 - PAD) / D, v = f.v0 + (y + 0.5 - PAD) / D;
      p.copy(f.O).addScaledVector(f.U, u).addScaledVector(f.W, v);
      const c = shade(p, f, f.n);
      const o = (y * f.rw + x) * 4;
      img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
    }
    ctx.putImageData(img, f.rx, f.ry);
    f.tex = f.uv.map(([u, v]) => [(f.rx + PAD + (u - f.u0) * D) / SIZE, 1 - (f.ry + PAD + (v - f.v0) * D) / SIZE]);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

/* ---------------- settle on three feet ---------------- */
function restPose(points) {
  // the lower-hull facet of the foot points that lies under the weight
  const low = points.filter((p) => p.y < 0.11);
  const com = V(0.045, 0.42, 0.030);       // a little towards the short leg
  let best = null, bestD = -1;
  const up = V(0, 1, 0);
  for (let i = 0; i < low.length; i++) for (let j = i + 1; j < low.length; j++) for (let k = j + 1; k < low.length; k++) {
    const a = low[i], b = low[j], c = low[k];
    const n = b.clone().sub(a).cross(c.clone().sub(a));
    if (n.lengthSq() < 1e-6) continue;
    n.normalize(); if (n.y < 0) n.negate();
    if (n.y < 0.95) continue;
    if (points.some((p) => p.clone().sub(a).dot(n) < -1e-5)) continue;
    const q = com.clone().addScaledVector(n, -com.clone().sub(a).dot(n));
    const side = (s, e) => e.clone().sub(s).cross(q.clone().sub(s)).dot(n);
    const s = [side(a, b), side(b, c), side(c, a)];
    if (!(s.every((v) => v >= -1e-9) || s.every((v) => v <= 1e-9))) continue;
    const area = b.clone().sub(a).cross(c.clone().sub(a)).length();
    if (area > bestD) { bestD = area; best = { n, a }; }
  }
  const q = new THREE.Quaternion().setFromUnitVectors(best.n, up);
  return { q, y: -best.a.clone().applyQuaternion(q).y };
}

export default function make() {
  const map = build();
  const material = new THREE.MeshStandardMaterial({ map, roughness: 0.88, metalness: 0 });

  // the +X gusset swings down on its one nail
  const swing = new THREE.Quaternion().setFromAxisAngle(endN, -0.74);
  const moved = (f, p) => (f.mesh === "gusset_loose"
    ? p.clone().sub(nailPos).applyQuaternion(swing).add(nailPos)
    : p.clone());
  for (const f of faces) f.out = f.pts.map((p) => moved(f, p));

  const rest = restPose(faces.flatMap((f) => f.out));
  const group = new THREE.Group();
  group.name = "sawhorse";
  for (const name of ["body", "gusset", "gusset_loose"]) {
    const pos = [], uv = [];
    for (const f of faces.filter((f) => f.mesh === name)) {
      for (const t of f.tris) for (const i of t) {
        const p = f.out[i].clone().applyQuaternion(rest.q);
        pos.push(p.x, p.y + rest.y, p.z);
        uv.push(...f.tex[i]);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, material);
    mesh.name = name;
    group.add(mesh);
  }
  return group;
}
