/* Shared by the b07 cards. No three.js here: these files also run in a web worker, which has no import map.
   Repeatable noise, small vector helpers, and distance functions (metres, negative inside). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const P = new Uint8Array(512), V = new Float32Array(256);
{ const r = rng(11), p = [...Array(256).keys()]; for (let i = 255; i; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; for (let i = 0; i < 256; i++) V[i] = r(); }
export function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let a = x - xi, b = y - yi, c = z - zi;
  a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
  const X = xi & 255, Y = yi & 255, Z = zi & 255;
  const A = P[X] + Y, B = P[X + 1] + Y, AA = P[A & 255] + Z, AB = P[(A + 1) & 255] + Z, BA = P[B & 255] + Z, BB = P[(B + 1) & 255] + Z;
  const l = (p, q, t) => p + (q - p) * t;
  return l(l(l(V[P[AA]], V[P[BA]], a), l(V[P[AB]], V[P[BB]], a), b), l(l(V[P[AA + 1]], V[P[BA + 1]], a), l(V[P[AB + 1]], V[P[BB + 1]], a), b), c);
}
export function fbm(x, y, z, octaves = 4) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < octaves; i++) { s += a * noise(x, y, z); n += a; a *= 0.5; x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; z = z * 2.03 + 3.1; }
  return s / n;
}
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// Smooth union, and distances to a line, a box and a convex outline.
export const join = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * 0.25; };
export function line2(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
}
export function line3(x, y, z, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t);
}
export function box3(x, y, z, hx, hy, hz, r) {
  const a = Math.abs(x) - hx + r, b = Math.abs(y) - hy + r, c = Math.abs(z) - hz + r;
  return Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(0, Math.max(a, b, c)) - r;
}
export function polygon2(x, y, pts) {
  let d = Infinity, inside = true;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[j], [bx, by] = pts[i];
    d = Math.min(d, line2(x, y, ax, ay, bx, by));
    if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) < 0) inside = false;        // counterclockwise outline
  }
  return inside ? -d : d;
}
// Moves every side of a convex counterclockwise outline inward by d.
export function inset(pts, d) {
  const n = pts.length, lines = pts.map((p, i) => { const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l; return [nx, ny, nx * p[0] + ny * p[1] + d]; });
  return lines.map((b, i) => { const a = lines[(i + n - 1) % n], det = a[0] * b[1] - a[1] * b[0]; return [(a[2] * b[1] - a[1] * b[2]) / det, (a[0] * b[2] - a[2] * b[0]) / det]; });
}
// The outline with rounded corners, as points. `core` is the outline inset by r.
export function rounded(core, r, segs) {
  const n = core.length, out = [];
  for (let i = 0; i < n; i++) {
    const p = core[i], a = core[(i + n - 1) % n], b = core[(i + 1) % n];
    const t0 = Math.atan2(-(p[0] - a[0]), p[1] - a[1]), t1 = Math.atan2(-(b[0] - p[0]), b[1] - p[1]);      // outward normals
    let turn = t1 - t0; while (turn < 0) turn += Math.PI * 2;
    const k = Math.max(1, Math.round(segs * turn / (Math.PI / 2)));
    for (let s = 0; s <= k; s++) { const t = t0 + (turn * s) / k; out.push([p[0] + Math.cos(t) * r, p[1] + Math.sin(t) * r]); }
  }
  return out;
}
/* Blocky single-stroke letters: distance to the strokes. Letters are 1.6 times as tall as wide. */
const STROKES = {                                          // x y x y per stroke, on a grid 0 to 2 wide and 0 to 4 tall
  O: "0004 0424 2420 2000", R: "0004 0424 2422 2202 0220", V: "0410 1024", E: "2000 0004 0424 0222", L: "0004 0020",
  2: "0424 2422 2202 0200 0020", 0: "0004 0424 2420 2000",
};
export function lettering(text, x0, y0, width, gap) {
  const segs = [];
  [...text].forEach((ch, i) => {
    const ox = x0 + i * (width + gap);
    for (const s of (STROKES[ch] || "").split(" ").filter(Boolean)) {
      const [ax, ay, bx, by] = [...s].map((c, k) => (k % 2 ? Number(c) * 0.4 : Number(c) / 2) * width);
      segs.push([ox + ax, y0 + ay, ox + bx, y0 + by]);
    }
  });
  return (x, y) => { let d = 1; for (const [a, b, c, e] of segs) d = Math.min(d, line2(x, y, a, b, c, e)); return d; };
}
