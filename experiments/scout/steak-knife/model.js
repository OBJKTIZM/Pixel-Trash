// The steak knife, built low from the start by hand in the tiers experiment's knives pass (experiments/tiers/steak-knife/, 2026-12-25).
// Copied here unchanged below this note, so the library browser shows it: make() gives its lowest step.
import * as THREE from "three";

// Steak knife, lying flat. Millimetres here, metres when it is done. The handle runs toward -X, the blade toward +X, the edge faces +Z.
export const steps = ["lowest", "one up"];

// Corners: [x, z, half thickness]
const BLADE = {
  lowest: [[-8, -8.5, 0.9], [70, -8, 0.8], [118, -13, 0], [103, 2.5, 0], [80, 10.5, 0], [2, 11, 0]],                     // spine, where it starts to rise, tip, two where the edge sweeps up, heel
  "one up": [[-8, -8.5, 0.9], [62, -7.8, 0.8], [94, -8.6, 0.6], [118, -13, 0], [103, 2.5, 0], [80, 10.5, 0], [2, 11, 0]],
};
const EDGE = [[118, -13], [103, 2.5], [80, 10.5], [2, 11]];
const TEETH = { wide: 3.4, deep: 1.5, first: 14 };                              // `first`: how far from the tip they start
const RINGS = {                                                                 // [x, spine side, edge side, half thickness]
  lowest: [[0, -10, 11, 7], [-62, -10.5, 10, 8.4], [-112, -8, 17, 8]],
  "one up": [[0, -10, 11, 7], [-24, -9.5, 8.5, 7.8], [-66, -10.8, 11, 8.6], [-103, -8.5, 17.5, 8], [-113, -1, 16.5, 5.5]],
};
const T = { w: 512, h: 128, x0: -9, z0: -15, sx: 512 / 129, sz: 58 / 28, hy: 60, hx0: -114.5 };   // the picture: blade above, handle below

// ---------- toolbox: the same small helpers in all four kitchen knives ----------
function hash(x, y, s) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.3, y * 2.3, s + 1) * 0.3 + noise(x * 5.1, y * 5.1, s + 2) * 0.15;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (c, d, t) => [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t];
const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const band = (v, at, half) => clamp(1 - Math.abs(v - at) / half);   // 1 on a line, 0 at `half` away from it
// How far a point lies from a line of corners, and how far along that line.
function along(px, pz, line) {
  let best = 1e9, s = 0, run = 0;
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i], dx = line[i + 1][0] - ax, dz = line[i + 1][1] - az, len = Math.hypot(dx, dz);
    const t = clamp(((px - ax) * dx + (pz - az) * dz) / (len * len)), d = Math.hypot(px - ax - dx * t, pz - az - dz * t);
    if (d < best) { best = d; s = run + len * t; }
    run += len;
  }
  return [best, s];
}

// Where things lie in the picture. The blade is seen from above. The handle is unrolled from its spine side (q = -1)
// over the top to its edge side (q = 1), and its underside uses the same strip.
const bladeUV = (x, z) => [(x - T.x0) * T.sx / T.w, (z - T.z0) * T.sz / T.h];
const handleUV = (x, q) => [(x - T.hx0) / (1.5 - T.hx0), (T.hy + (q + 1) / 2 * (T.h - 2 - T.hy)) / T.h];
const FLAT = 0.58;                                    // how much of the handle's width is its flat top
const unrolled = (w, t) => FLAT * w + Math.hypot((1 - FLAT) * w, t);
function halfAt(x) {                                  // half the unrolled width, in mm, so painted things keep their size
  const R = RINGS["one up"], w = (r) => unrolled((r[2] - r[1]) / 2, r[3]);
  if (x >= R[0][0]) return w(R[0]);
  for (let i = 0; i < R.length - 1; i++) if (x >= R[i + 1][0]) return w(R[i]) + (w(R[i + 1]) - w(R[i])) * (R[i][0] - x) / (R[i][0] - R[i + 1][0]);
  return w(R[R.length - 1]);
}
// Paints the picture in two passes: the clean colours with their marks, then the wear. A pixel's fourth number is how
// solid it is. A cut-out pixel keeps its colour and a little solidity, or the canvas would forget the colour.
const LEAST = 40, CUT = (LEAST + 215 / 2) / 255;
function picture({ blade, handle, marks, bladeWear, handleWear }, clean) {
  const canvas = document.createElement("canvas"); canvas.width = T.w; canvas.height = T.h;
  const g = canvas.getContext("2d", { willReadFrequently: true }), img = g.createImageData(T.w, T.h), D = img.data;
  const pass = (onBlade, onHandle) => {
    for (let py = 0; py < T.h; py++) for (let px = 0; px < T.w; px++) {
      const o = (py * T.w + px) * 4, was = [D[o], D[o + 1], D[o + 2], (D[o + 3] - LEAST) / 215];
      let c;
      if (py < T.hy - 2) c = onBlade((px + 0.5) / T.sx + T.x0, (py + 0.5) / T.sz + T.z0, was);
      else { const x = T.hx0 + (px + 0.5) / T.w * (1.5 - T.hx0), q = clamp((py + 0.5 - T.hy) / (T.h - 2 - T.hy) * 2 - 1, -1, 1); c = onHandle(x, q * halfAt(x), q, was); }
      D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = LEAST + 215 * clamp(c[3] ?? 1);
    }
    g.putImageData(img, 0, 0);
  };
  pass(blade, handle);
  if (marks) { g.save(); g.setTransform(T.sx, 0, 0, T.sz, -T.x0 * T.sx, -T.z0 * T.sz); marks(g); g.restore(); D.set(g.getImageData(0, 0, T.w, T.h).data); }
  if (!clean) pass((x, z, c) => bladeWear(c, x, z), (x, a, q, c) => handleWear(c, x, a, q));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 8;
  return map;
}

// Triangles, each turned so that its face looks along `out`. n: one normal, or one for each corner.
function solid() {
  const pos = [], uv = [], nor = [], v = (p) => new THREE.Vector3(...p);
  return {
    tri(p, t, out, n) {
      const a = v(p[0]), face = v(p[1]).sub(a).cross(v(p[2]).sub(a)), order = face.dot(v(out)) >= 0 ? [0, 1, 2] : [0, 2, 1];
      if (order[1] === 2) face.negate();
      face.normalize();
      for (const i of order) { const m = Array.isArray(n) ? n[i] : n || face; pos.push(...p[i]); uv.push(...t[i]); nor.push(m.x, m.y, m.z); }
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      for (const [k, a, s] of [["position", pos, 3], ["normal", nor, 3], ["uv", uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
      return g;
    },
  };
}
// Both skins of a blade. P: corners as [x, z, half thickness]. faces: three corners each. lean: how far the skin tips toward the edge.
function skins(b, P, faces, lean = 0.04) {
  for (const side of [1, -1]) for (const f of faces) b.tri(f.map((i) => [P[i][0], side * P[i][2], P[i][1]]), f.map((i) => bladeUV(P[i][0], P[i][1])), [0, side, 0], new THREE.Vector3(0, side, lean).normalize());
}
// The blade's narrow sides between two corners: a quad, or a triangle where one end has no thickness.
function sides(b, P, pairs) {
  const mx = P.reduce((s, p) => s + p[0], 0) / P.length, mz = P.reduce((s, p) => s + p[1], 0) / P.length;
  const at = ([x, z]) => { const l = Math.hypot(mx - x, mz - z); return bladeUV(x + (mx - x) / l, z + (mz - z) / l); };   // 1 mm in from the outline
  for (const [i, j] of pairs) {
    const A = P[i], B = P[j], out = [B[1] - A[1], 0, A[0] - B[0]];
    if (out[0] * ((A[0] + B[0]) / 2 - mx) + out[2] * ((A[1] + B[1]) / 2 - mz) < 0) { out[0] *= -1; out[2] *= -1; }
    const a1 = [A[0], A[2], A[1]], a2 = [A[0], -A[2], A[1]], b1 = [B[0], B[2], B[1]], b2 = [B[0], -B[2], B[1]];
    if (A[2] > 0) b.tri([a1, a2, b1], [at(A), at(A), at(B)], out);
    if (B[2] > 0) b.tri([a2, b2, b1], [at(A), at(B), at(B)], out);
  }
}
// The handle: six-sided rings [x, spine side, edge side, half thickness], flat on top and below, with a cap at each end.
function handleOf(rings) {
  const b = solid(), v = (p) => new THREE.Vector3(...p), F = rings.map(([, z0, z1, t]) => FLAT * (z1 - z0) / 2 / unrolled((z1 - z0) / 2, t));
  const pts = rings.map(([x, z0, z1, t]) => { const c = (z0 + z1) / 2, w = (z1 - z0) / 2, k = FLAT * w; return [[x, 0, c - w], [x, t, c - k], [x, t, c + k], [x, 0, c + w], [x, -t, c + k], [x, -t, c - k]]; });
  const q = (r, k) => [-1, -F[r], F[r], 1, F[r], -F[r]][k], N = pts.map((r) => r.map(() => new THREE.Vector3())), list = [];
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < 6; k++) {
    const m = (k + 1) % 6, mid = v(pts[i][k]).add(v(pts[i][m])).add(v(pts[i + 1][k])).add(v(pts[i + 1][m])).divideScalar(4);
    const out = [0, mid.y, mid.z - (rings[i][1] + rings[i][2] + rings[i + 1][1] + rings[i + 1][2]) / 4];
    for (const t of [[[i, k], [i + 1, k], [i + 1, m]], [[i, k], [i + 1, m], [i, m]]]) {
      const [p0, p1, p2] = t.map(([r, s]) => v(pts[r][s])), n = p1.sub(p0).cross(p2.sub(p0)); if (n.dot(v(out)) < 0) n.negate();
      for (const [r, s] of t) N[r][s].add(n);
      list.push([t, out, n.clone().normalize()]);
    }
  }
  N.forEach((r) => r.forEach((n) => n.normalize()));
  for (const [t, out, face] of list) b.tri(t.map(([r, s]) => pts[r][s]), t.map(([r, s]) => handleUV(rings[r][0], q(r, s))), out, t.map(([r, s]) => N[r][s].clone().lerp(face, 0.5).normalize()));   // half round, half flat
  for (const [r, dir] of [[0, 1], [rings.length - 1, -1]]) for (let k = 1; k < 5; k++) b.tri([0, k, k + 1].map((s) => pts[r][s]), [0, k, k + 1].map((s) => handleUV(rings[r][0] - dir * 0.8, q(r, s))), [dir, 0, 0]);
  return b.geometry();
}
// Lays it on the ground. With `tips`, the blade is the heavy end: the knife tips forward until the blade touches too.
function lay(parts, tips) {
  const low = (g, a) => { const p = g.attributes.position; let m = 1e9; for (let i = 0; i < p.count; i++) m = Math.min(m, p.getX(i) * Math.sin(a) + p.getY(i) * Math.cos(a)); return m; };
  let lo = -0.15, hi = 0;
  if (tips) for (let i = 0; i < 40; i++) { const a = (lo + hi) / 2; if (low(parts.blade[0], a) < low(parts.handle[0], a)) lo = a; else hi = a; } else lo = 0;
  const box = new THREE.Box3(), group = new THREE.Group();
  for (const [g] of Object.values(parts)) { g.rotateZ(lo); g.computeBoundingBox(); box.union(g.boundingBox); }
  const c = box.getCenter(new THREE.Vector3());
  for (const [name, [g, m]] of Object.entries(parts)) { g.translate(-c.x, -box.min.y, -c.z); g.scale(0.001, 0.001, 0.001); const o = new THREE.Mesh(g, m); o.name = name; group.add(o); }
  return group;
}

// ---------- first pass: the clean colours ----------
const STEEL = [166, 171, 176], BRIGHT = [216, 220, 221], WOOD = [60, 42, 35], RIVET = [198, 199, 195], RIVETS = [-17, -52, -87];
const tooth = (s) => (s < TEETH.first ? 0 : Math.abs((((s / TEETH.wide) % 1) + 1) % 1 - 0.5) * 2 * TEETH.deep);
function blade(x, z) {
  const [d, s] = along(x, z, EDGE), t = tooth(s);
  let c = shade(STEEL, 1 + (noise(x / 40, z / 0.6, 1) - 0.5) * 0.08 + (fbm(x / 30, z / 14, 2) - 0.5) * 0.08);
  c = mix(c, mix(BRIGHT, [120, 126, 133], t / TEETH.deep * 0.85), 1 - smooth(4.6, 5.2, d));                         // each tooth has its own small groove
  c = mix(c, [90, 95, 102], band(d, 5.4, 0.8) * 0.7);
  c = mix(c, [208, 212, 214], band(z, -6.9, 1.2) * (1 - smooth(60, 84, x)) * 0.5);
  return [...c, 0.5 + (d - t) * 2.8];
}
function handle(x, a, q) {
  const g = a + (noise(x / 30, a / 7, 43) - 0.5) * 4;
  let c = shade(WOOD, 1 + (noise(x / 32, g / 1.2, 44) - 0.5) * 0.45 + (noise(x / 12, g / 0.6, 45) - 0.5) * 0.2);
  c = mix(c, [104, 66, 46], smooth(0.62, 0.85, noise(x / 50, g / 1.8, 46)) * 0.5);
  c = mix(c, [28, 20, 18], band(Math.abs(q), 0.88, 0.05) * 0.8);
  c = mix(c, STEEL, smooth(0.89, 0.92, Math.abs(q)));
  for (const rx of RIVETS) {
    const r = Math.hypot(x - rx, a);
    c = mix(c, [24, 17, 15], (1 - smooth(3.6, 5, r)) * 0.8);
    c = mix(c, shade(RIVET, 1 - (x - rx + a * 1.6) * 0.04), 1 - smooth(3.2, 3.7, r));
  }
  return c;
}

// ---------- second pass: the wear ----------
// The colours steel takes in a fire, from the handle toward the tip: [x where each one is full, colour]
const HEAT = [[58, null], [68, [184, 160, 104]], [77, [158, 108, 58]], [85, [112, 68, 88]], [93, [62, 76, 124]], [102, [84, 104, 120]], [110, [70, 72, 75]]];
function bladeWear(c, x, z) {
  const solidity = c[3], [d, s] = along(x, z, EDGE);
  // The tip was held in a fire
  const at = x + (fbm(x / 26, z / 9, 20) - 0.5) * 16 - (z + 4) * 0.35;
  for (let i = 1; i < HEAT.length; i++) if (at > HEAT[i - 1][0]) {
    const t = smooth(HEAT[i - 1][0], HEAT[i][0], at), from = HEAT[i - 1][1];
    if (at < HEAT[i][0] || i === HEAT.length - 1) c = mix(c, from ? mix(from, HEAT[i][1], t) : HEAT[i][1], from ? 0.86 : t * 0.86);
  }
  const soot = smooth(0.45, 0.8, (at - 98) / 18 + (fbm(x / 4, z / 4, 21) - 0.5) * 0.8);
  c = mix(c, [34, 31, 30], soot * 0.92);
  // Fat baked into the teeth
  const fat = 1.15 - d / (3.4 + noise(s / 7, 1, 22) * 6) + (fbm(x / 3, z / 3, 23) - 0.5) * 0.9 - smooth(72, 88, at) - (1 - smooth(6, 22, x)) * 0.8;
  c = mix(c, mix([124, 72, 30], [60, 32, 17], smooth(0.5, 0.95, fat)), smooth(0.34, 0.56, fat) * 0.92);
  return [...c, solidity];
}
function handleWear(c, x, a, q) {
  const wood = Math.abs(q) < 0.9;
  // Dried pale by dishwashers, from the hook forward, with cracks along the grain
  const dry = 1.25 - (x + 113) / 42 + (noise(x / 16, a / 1.6, 50) - 0.5) * 0.9, g = a + (noise(x / 30, a / 7, 43) - 0.5) * 4, onRivet = RIVETS.some((r) => Math.hypot(x - r, a) < 3.8);
  if (wood && !onRivet) {
    c = mix(c, shade([158, 134, 107], 0.8 + noise(x / 18, g / 0.8, 51) * 0.36), smooth(0.36, 0.72, dry) * 0.92);
    for (const [line, end] of [[-5.5, -74], [3.2, -62], [9.5, -84]]) c = mix(c, [30, 21, 17], band(a, line + (noise(x / 9, line, 52) - 0.5) * 2.6, 0.95) * (1 - smooth(end - 12, end, x)));
  }
  // Charred where the fire reached it: black, with grey ash at the very front
  const char = 1.15 - -x / 22 + (noise(x / 15, a / 2.2, 53) - 0.5) * 0.7;
  c = mix(c, [17, 14, 13], smooth(0.2, 0.6, char) * (onRivet ? 0.55 : 0.95));
  if (!onRivet) c = mix(c, [146, 141, 134], smooth(0.92, 1.12, char + (noise(x / 3, a / 3, 54) - 0.5) * 0.16) * 0.8);
  return c;
}

// ---------- the build ----------
// The blade's back end is left out: the handle covers it.
export default function make(step = "lowest", opts = {}) {
  const up = step === "one up", map = picture({ blade, handle, bladeWear, handleWear }, opts.clean), b = solid(), P = BLADE[step];
  if (!up) { skins(b, P, [[0, 1, 5], [1, 4, 5], [1, 3, 4], [1, 2, 3]]); sides(b, P, [[0, 1], [1, 2]]); }
  else { skins(b, P, [[0, 1, 6], [1, 5, 6], [1, 2, 5], [2, 4, 5], [2, 3, 4]]); sides(b, P, [[0, 1], [1, 2], [2, 3]]); }
  return lay({
    blade: [b.geometry(), new THREE.MeshStandardMaterial({ map, alphaTest: CUT, metalness: 0.35, roughness: 0.36 })],
    handle: [handleOf(RINGS[step]), new THREE.MeshStandardMaterial({ map, metalness: 0, roughness: 0.7 })],
  }, false);
}
