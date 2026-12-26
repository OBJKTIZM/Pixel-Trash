// The cleaver, built low from the start by hand in the tiers experiment's knives pass (experiments/tiers/cleaver/, 2026-12-25).
// Copied here unchanged below this note, so the library browser shows it: make() gives its lowest step.
import * as THREE from "three";

// Cleaver, lying flat. Millimetres here, metres when it is done. The handle runs toward -X, the blade toward +X, the edge faces +Z.
export const steps = ["lowest", "one up"];

// Corners: [x, z, half thickness]
const BLADE = [[-8, -15, 2], [176, -19, 2], [178, 54, 0], [138, 64, 0], [62, 67.5, 0], [3, 64, 0]];   // spine at the handle, far spine corner, front corner, two along the belly, heel
const EDGE = [[178, 54], [138, 64], [62, 67.5], [3, 64]];
const HOLE = { x: 160, z: -3, r: 7.5 };
const RINGS = {                                                                             // [x, spine side, edge side, half thickness]
  lowest: [[0, -15, 14, 9], [-46, -13.5, 13.5, 9.6], [-122, -15.5, 19, 10]],
  "one up": [[0, -15, 14, 9], [-30, -13.5, 12.5, 9.4], [-78, -14.5, 14.5, 10], [-114, -15.5, 19.5, 10], [-123, -10.5, 15, 7]],
};
const T = { w: 512, h: 256, x0: -10, z0: -22, sx: 512 / 191, sz: 178 / 93, hy: 182, hx0: -124.5 };   // the picture: blade above, handle below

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
const STEEL = [160, 165, 170], BRIGHT = [204, 208, 210], WOOD = [120, 62, 37], BRASS = [212, 168, 82], RIVETS = [-22, -61, -99];
function blade(x, z) {
  const [d] = along(x, z, EDGE), wave = (noise(x / 26, 3, 5) - 0.5) * 2;
  let c = shade(STEEL, 1 + (noise(x / 0.9, z / 30, 1) - 0.5) * 0.09 + (fbm(x / 40, z / 40, 2) - 0.5) * 0.1);   // ground from spine to edge
  c = mix(c, shade(BRIGHT, 1 + (noise(x / 0.7, z / 9, 3) - 0.5) * 0.07), 1 - smooth(11, 12, d + wave));
  c = mix(c, [92, 96, 102], band(d + wave, 12.6, 1.3) * 0.6);                                                  // the grind line
  c = mix(c, [232, 235, 236], band(z, -16.5 - x * 0.022, 2) * 0.55);                                              // light on the spine's corner
  const h = Math.hypot(x - HOLE.x, z - HOLE.z);
  c = mix(c, z < HOLE.z ? [96, 98, 102] : [235, 237, 238], band(h, HOLE.r + 0.9, 1.3) * 0.75);
  return [...c, 0.5 + (h - HOLE.r) * 1.9];
}
function handle(x, a, q) {
  const g = a + (noise(x / 30, a / 8, 43) - 0.5) * 5;                                                            // the grain wanders
  let c = shade(WOOD, 1 + (noise(x / 36, g / 1.3, 44) - 0.5) * 0.34 + (noise(x / 14, g / 0.7, 45) - 0.5) * 0.16);
  c = mix(c, [84, 38, 22], smooth(0.64, 0.86, noise(x / 60, g / 2, 46)) * 0.6);
  c = mix(c, [72, 34, 22], band(Math.abs(q), 0.9, 0.05) * 0.8);
  c = mix(c, STEEL, smooth(0.91, 0.94, Math.abs(q)));                                                             // the tang between the two scales
  for (const rx of RIVETS) {
    const r = Math.hypot(x - rx, a);
    c = mix(c, [62, 28, 18], (1 - smooth(4.6, 6, r)) * 0.8);
    c = mix(c, shade(BRASS, 1 - (x - rx + a * 1.6) * 0.035), 1 - smooth(4.1, 4.7, r));
  }
  return c;
}
function marks(g) {                                                                                               // a diamond in a ring, struck near the handle
  g.strokeStyle = "rgba(70,74,80,0.85)"; g.lineWidth = 1.1;
  g.beginPath(); g.ellipse(33, 8, 11, 7.5, 0, 0, 7); g.stroke();
  g.fillStyle = "rgba(70,74,80,0.85)"; g.beginPath(); g.moveTo(26, 8); g.lineTo(33, 3.2); g.lineTo(40, 8); g.lineTo(33, 12.8); g.fill();
}

// ---------- second pass: the wear ----------
// [how far along the edge from the front corner, how wide, how deep]
const NICKS = [[52, 3.4, 3.2], [84, 7, 7.5], [95, 3.2, 3], [128, 4.2, 4.6]];
function bladeWear(c, x, z) {
  const solidity = c[3];
  // The spine, hammered on to split kindling: bright flats with dark rims
  const s = z + 15 + x * 0.022, struck = smooth(48, 66, x) * (1 - smooth(116, 138, x)) * (1 - smooth(2, 8, s + (noise(x / 3, 1, 20) - 0.5) * 9));
  const n = noise(x / 3.4, s / 2.8, 21);
  c = mix(c, n > 0.5 ? [226, 229, 230] : [104, 107, 112], struck * smooth(0.1, 0.4, Math.abs(n - 0.5)) * 0.8);
  // It hung by its hole, handle down: rust rings the hole and has run toward the handle
  const h = Math.hypot(x - HOLE.x, z - HOLE.z), t = HOLE.x - x, mid = HOLE.z + 3 + t * 0.07 + (noise(x / 24, 2, 22) - 0.5) * 9;
  const ring = 1 - smooth(HOLE.r + 1, HOLE.r + 11, h + (fbm(x / 7, z / 7, 23) - 0.5) * 9);
  const wide = 10 + noise(x / 14, 5, 24) * 6 - t * 0.045, run = t > 0 ? (1 - smooth(0.45, 1.05, Math.abs(z - mid) / wide)) * (1 - smooth(50, 124, t + (noise(4, z / 2.2, 25) - 0.5) * 70)) : 0;
  const streak = noise(x / 40, z / 1.7, 26);
  let r = Math.max(ring, run * (0.45 + streak * 0.85)) + (fbm(x / 5, z / 5, 27) - 0.5) * 0.5;
  // and a little where the blade meets the handle
  r = Math.max(r, 1.05 - (x + (z > 14 ? (z - 14) * 0.6 : 0)) / 9 + (fbm(x / 4, z / 5, 28) - 0.5) * 0.9);
  let rust = mix([134, 72, 36], [170, 100, 50], smooth(0.4, 0.7, fbm(x / 9, z / 5, 29)));
  rust = mix(rust, [86, 42, 24], smooth(0.62, 1, r + (noise(x / 2, z / 2, 30) - 0.5) * 0.3) * 0.85);
  c = mix(c, [150, 128, 104], smooth(-0.05, 0.4, r) * 0.6);
  c = mix(c, shade(rust, 0.88 + noise(x / 1.2, z / 1.2, 31) * 0.24), smooth(0.22, 0.78, r) * 0.95);
  // Nicks from bone and nails: cut out, with torn bright steel behind each and a bruise behind that
  const [d, along1] = along(x, z, EDGE);
  let left = 9;
  for (const [at, w, deep] of NICKS) left = Math.min(left, (Math.abs(along1 - at - d * 0.35) / w + d / deep - 1 + (noise(along1 / 1.7, d / 1.7, 32 + at) - 0.5) * 0.5) * Math.min(w, deep) * 0.75);   // leaning, ragged V shapes
  c = mix(c, [120, 124, 129], (1 - smooth(1, 3.4, left)) * 0.6);
  c = mix(c, [240, 242, 242], (1 - smooth(0.4, 1.1, left)) * 0.9);
  return [...c, Math.min(solidity, 0.5 + left * 1.9)];
}
function handleWear(c, x, a, q) {
  // Grease from the hand, darkest where the fingers close
  const grip = smooth(-98, -78, x) * (1 - smooth(-30, -12, x + (noise(a / 5, 1, 50) - 0.5) * 12));
  if (Math.abs(q) < 0.91) c = mix(c, [44, 22, 16], grip * (0.5 + (fbm(x / 13, a / 9, 51) - 0.5) * 0.7));
  // The butt, used as a hammer: bruised down to raw fibres
  const raw = smooth(0.3, 0.6, 1 - (x + 124) / 13 + (noise(x / 9, a / 0.9, 52) - 0.5) * 0.9);
  c = mix(c, shade([214, 164, 112], 0.78 + noise(x / 7, a / 0.6, 53) * 0.4), raw * 0.92);
  // A split from the joint through the front rivet
  const line = -1.5 + (noise(x / 7, 2, 54) - 0.5) * 4 + (x + 22) * 0.12, open = smooth(-46, -30, x);
  if (Math.hypot(x + 22, a) > 4.7) { c = mix(c, [206, 152, 100], band(a, line + 1.5, 1.1) * open * 0.8); c = mix(c, [22, 11, 8], band(a, line, 0.6 + open) * open); }
  return c;
}

// ---------- the build ----------
export default function make(step = "lowest", opts = {}) {
  const up = step === "one up", map = picture({ blade, handle, marks, bladeWear, handleWear }, opts.clean), b = solid();
  skins(b, BLADE, [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]]); sides(b, BLADE, [[0, 1], [1, 2], [5, 0]]);
  if (up) {                                                                     // the hole gets its walls
    const r = HOLE.r / Math.cos(Math.PI / 8), t = 1.6, uv = bladeUV(HOLE.x, HOLE.z - HOLE.r - 1.2), at = (i, y) => { const w = (i * Math.PI) / 4; return [HOLE.x + r * Math.cos(w), y, HOLE.z + r * Math.sin(w)]; };
    for (let i = 0; i < 8; i++) { const w = ((i + 0.5) * Math.PI) / 4, out = [-Math.cos(w), 0, -Math.sin(w)]; b.tri([at(i, t), at(i, -t), at(i + 1, t)], [uv, uv, uv], out); b.tri([at(i, -t), at(i + 1, -t), at(i + 1, t)], [uv, uv, uv], out); }
  }
  return lay({
    blade: [b.geometry(), new THREE.MeshStandardMaterial({ map, alphaTest: CUT, metalness: 0.35, roughness: 0.42 })],
    handle: [handleOf(RINGS[step]), new THREE.MeshStandardMaterial({ map, metalness: 0, roughness: 0.65 })],
  }, true);
}
