/* Descriptors for near-duplicate-detection. Everything is computed from the mesh and its pictures:
   shape  distances between random pairs of surface points, divided by their mean, as a histogram (the D2 shape distribution)
   size   the three sides of the bounding box, sorted
   color  base color at the same surface points, in OKLab, as a histogram
   Each turns into a likeness from 0 to 1. */
import { bounds, pixelsOf } from "./b13-glb.js";
import { rng } from "./pilotb-booth.js";

export const POINTS = 1500, PAIRS = 24000, BINS = 48, REACH = 3;
const GRID = [6, 7, 7];                       // color bins: lightness, green to red, blue to yellow
const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
function oklab(r, g, b) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459945 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.4072456426 * m - 0.4328060186 * s];
}

// Points spread evenly over the surface by area, each with its color.
async function sample(glb, seed) {
  const r = rng(seed), tris = [], pics = new Map();
  let total = 0;
  for (const p of glb.prims) for (let t = 0; t < p.index.length; t += 3) {
    const at = [0, 1, 2].map((k) => p.index[t + k]), [a, b, c] = at.map((i) => [p.pos[i * 3], p.pos[i * 3 + 1], p.pos[i * 3 + 2]]);
    const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
    total += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]);
    tris.push({ p, at, a, b, c, upTo: total });
  }
  for (const p of glb.prims) {
    const tex = p.material.pbrMetallicRoughness?.baseColorTexture;
    if (tex && !pics.has(tex.index)) pics.set(tex.index, await pixelsOf(glb.images[glb.json.textures[tex.index].source]));
  }
  const points = [], colors = [];
  for (let n = 0; n < POINTS; n++) {
    // One point per equal slice of area, so the sample is even
    const want = ((n + r()) / POINTS) * total;
    let lo = 0, hi = tris.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (tris[mid].upTo < want) lo = mid + 1; else hi = mid; }
    const { p, at, a, b, c } = tris[lo], q = Math.sqrt(r()), s = r(), k = [1 - q, q * (1 - s), q * s];
    points.push(a.map((_, i) => a[i] * k[0] + b[i] * k[1] + c[i] * k[2]));
    const pbr = p.material.pbrMetallicRoughness ?? {}, f = pbr.baseColorFactor ?? [1, 1, 1, 1];
    let rgb = [f[0], f[1], f[2]];
    if (pbr.baseColorTexture && p.uv) {
      const img = pics.get(pbr.baseColorTexture.index), u = at.reduce((v, i, j) => v + p.uv[i * 2] * k[j], 0), v = at.reduce((z, i, j) => z + p.uv[i * 2 + 1] * k[j], 0);
      const x = Math.min(img.width - 1, Math.floor((u - Math.floor(u)) * img.width)), y = Math.min(img.height - 1, Math.floor((v - Math.floor(v)) * img.height)), o = (y * img.width + x) * 4;
      rgb = rgb.map((v, i) => v * linear(img.data[o + i] / 255));
    }
    colors.push(oklab(...rgb));
  }
  return { points, colors };
}
// Adds one value to a grid of bins, shared between its nearest bins so small shifts don't jump.
function soft(hist, at) {
  const lo = at.map((v, i) => Math.min(GRID[i] - 2, Math.max(0, Math.floor(v)))), f = at.map((v, i) => Math.min(1, Math.max(0, v - lo[i])));
  for (let n = 0; n < 8; n++) {
    let w = 1, id = 0;
    for (let i = 0; i < 3; i++) { const on = (n >> i) & 1; w *= on ? f[i] : 1 - f[i]; id = id * GRID[i] + lo[i] + on; }
    hist[id] += w;
  }
}
export async function describe(glb, seed = 1) {
  const { points, colors } = await sample(glb, seed), r = rng(seed + 100), d = new Float32Array(PAIRS), shape = new Float32Array(BINS), color = new Float32Array(GRID[0] * GRID[1] * GRID[2]);
  let mean = 0;
  for (let i = 0; i < PAIRS; i++) { const a = points[Math.floor(r() * POINTS)], b = points[Math.floor(r() * POINTS)]; mean += d[i] = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  mean /= PAIRS;
  for (const v of d) shape[Math.min(BINS - 1, Math.floor((v / mean / REACH) * BINS))] += 1 / PAIRS;
  for (const [l, a, b] of colors) soft(color, [l * (GRID[0] - 1), (a / 0.5 + 0.5) * (GRID[1] - 1), (b / 0.5 + 0.5) * (GRID[2] - 1)]);
  for (let i = 0; i < color.length; i++) color[i] /= POINTS;
  return { shape, color, size: bounds(glb.prims.flatMap((p) => [...p.pos])).size.sort((a, b) => b - a) };
}
const overlap = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.min(a[i], b[i]); return Math.min(1, s); };
export function compare(a, b) {
  return { shape: overlap(a.shape, b.shape), size: Math.min(...a.size.map((v, i) => Math.min(v, b.size[i]) / Math.max(v, b.size[i]))), color: overlap(a.color, b.color) };
}
// One number: shape and size multiplied, then mixed with color.
export const total = (c, colorShare) => c.shape * c.size * (1 - colorShare) + c.color * colorShare;
