// The paring knife, built low from the start by hand in the tiers experiment's knives pass (experiments/tiers/paring-knife/, 2026-12-25).
// Copied here unchanged below this note, so the library browser shows it: make() gives its lowest step.
import * as THREE from "three";

// Paring knife, lying flat. Millimetres here, metres when it is done. The handle runs toward -X, the blade toward +X, the edge faces +Z.
export const steps = ["lowest", "one up"];

// Corners: [x, z, half thickness]
const BLADE = {
  // spine, the two places where it bends down, tip, end of the straight edge, heel
  lowest: [[-16, -8.5, 0.8], [44, -8.8, 0.7], [67, -3, 0.5], [84, 7, 0], [71, 12, 0], [4, 12.5, 0]],
  "one up": [[-16, -8.5, 0.8], [40, -9, 0.7], [58, -6, 0.6], [73, -0.2, 0.4], [84, 7, 0], [71, 12, 0], [4, 12.5, 0]],
};
const EDGE = [[84, 7], [71, 12], [4, 12.5]];
const RINGS = {                                                                 // [x, spine side, edge side, half thickness]
  lowest: [[0, -9, 8.5, 5.8], [-50, -10.5, 11, 6.8], [-100, -8.5, 9.5, 5.8]],
  "one up": [[0, -9, 8.5, 5.8], [-16, -9, 7.8, 6.2], [-56, -10.7, 11.5, 7], [-92, -9.5, 10.5, 6.2], [-100, -5.5, 6.5, 4.2]],
};
const T = { w: 256, h: 128, x0: -9, z0: -11, sx: 256 / 94, sz: 60 / 25, hy: 62, hx0: -101.5 };   // the picture: blade above, handle below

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
const STEEL = [168, 173, 178], BRIGHT = [222, 225, 226], RED = [178, 20, 18];
function blade(x, z) {
  const [d] = along(x, z, EDGE);
  let c = shade(STEEL, 1 + (noise(x / 40, z / 0.6, 1) - 0.5) * 0.08 + (fbm(x / 24, z / 12, 2) - 0.5) * 0.08);
  c = mix(c, BRIGHT, 1 - smooth(1.6, 2.2, d));
  c = mix(c, [210, 214, 216], band(z, -7.3, 1.2) * (1 - smooth(34, 46, x)) * 0.5);
  return c;
}
function handle(x, a, q) {
  let c = shade(RED, 1 + (fbm(x / 20, a / 12, 41) - 0.5) * 0.1);
  c = mix(c, [122, 12, 12], band(Math.abs(q), 0.95, 0.05) * 0.8);                // the seam where the mould's halves met
  c = mix(c, [250, 92, 78], band(a, -8.5, 3.2) * 0.35);                          // light along the upper shoulder
  return c;
}

// ---------- second pass: the wear ----------
function bladeWear(c, x, z) {
  const [d] = along(x, z, EDGE);
  // Fruit acid: blue-black up from the edge to a wavy tide line, brown at the line itself
  const tide = 10 + (noise(x / 24, 1, 20) - 0.5) * 6 + (noise(x / 6, 2, 21) - 0.5) * 1.4 - smooth(58, 82, x) * 4.5, in1 = (1 - smooth(tide - 1.6, tide, d)) * (1 - 0.45 * d / tide);
  let stain = mix([62, 72, 92], [92, 84, 90], smooth(0.35, 0.7, fbm(x / 9, z / 6, 22)));
  stain = mix(stain, [40, 44, 56], smooth(0.5, 0.75, fbm(x / 6, z / 4, 23)) * 0.8);
  c = mix(c, stain, in1);
  c = mix(c, [128, 98, 66], band(d, tide - 0.5, 1.3) * 0.5);
  c = mix(c, [246, 247, 247], (1 - smooth(1.8, 2.3, d + (noise(x / 5, 3, 24) - 0.5) * 0.7)) * 0.95);   // sharpened again since
  // Dirt packed where the blade enters the plastic
  c = mix(c, [46, 34, 24], smooth(0.3, 0.6, 0.9 - x / 3 + (noise(x / 2, z / 2.4, 25) - 0.5) * 0.9) * 0.92);
  return c;
}
function handleWear(c, x, a, q) {
  // Sun on the window sill: the butt half has gone chalky pink
  const sun = 1.1 - (x + 100) / 62 + (fbm(x / 16, a / 9, 50) - 0.5) * 0.7;
  c = mix(c, shade([204, 116, 102], 0.94 + noise(x / 2, a / 2, 51) * 0.12), smooth(0.25, 0.65, sun) * 0.88);
  // The butt lay against a stove ring: melted, blistered and browned, on its edge side
  const burn = Math.hypot((x + 91) / 14, (a - 9) / 10) + (fbm(x / 5, a / 5, 52) - 0.5) * 0.7, blister = noise(x / 2.6, a / 2.6, 53);
  c = mix(c, [130, 50, 30], 1 - smooth(0.95, 1.25, burn));
  c = mix(c, mix([46, 23, 18], [104, 58, 40], smooth(0.5, 0.85, blister)), (1 - smooth(0.62, 0.95, burn)) * 0.9);
  // Dirt at the joint
  c = mix(c, [58, 20, 16], smooth(0.35, 0.8, 0.75 - -x / 3 + (noise(x / 2, a / 3, 54) - 0.5) * 0.9) * 0.8);
  return c;
}

// ---------- the build ----------
export default function make(step = "lowest", opts = {}) {
  const up = step === "one up", map = picture({ blade, handle, bladeWear, handleWear }, opts.clean), b = solid(), P = BLADE[step];
  if (!up) { skins(b, P, [[0, 1, 5], [1, 4, 5], [1, 2, 4], [2, 3, 4]]); sides(b, P, [[0, 1], [1, 2], [2, 3], [5, 0]]); }
  else { skins(b, P, [[0, 1, 6], [1, 5, 6], [1, 2, 5], [2, 3, 5], [3, 4, 5]]); sides(b, P, [[0, 1], [1, 2], [2, 3], [3, 4], [6, 0]]); }
  return lay({
    blade: [b.geometry(), new THREE.MeshStandardMaterial({ map, metalness: 0.35, roughness: 0.36 })],
    handle: [handleOf(RINGS[step]), new THREE.MeshStandardMaterial({ map, metalness: 0, roughness: 0.48 })],
  }, false);
}
