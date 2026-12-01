/* Baking for the b07 cards: meshing a shape given as a distance function, ray casting, and filling texture pixels.
   No three.js here: this also runs in a web worker. */
import { rng } from "./b07-math.js";

/* Turns a distance function into a dense mesh (surface nets), then settles every point onto the surface.
   Space well away from the surface is skipped in blocks. */
export function polygonize(f, lo, hi, step) {
  const dim = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / step) + 1), [nx, ny, nz] = dim;
  const grid = new Float32Array(nx * ny * nz).fill(1), B = 4, reach = B * step * Math.sqrt(3) * 0.5 * 1.6;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const d = f(lo[0] + (i + B / 2) * step, lo[1] + (j + B / 2) * step, lo[2] + (k + B / 2) * step);
    const far = Math.abs(d) > reach;
    for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i, o = (c * ny + b) * nx + i; a < Math.min(nx, i + B); a++, o++)
      grid[o] = far ? d : f(lo[0] + a * step, lo[1] + b * step, lo[2] + c * step);
  }
  const ids = new Int32Array(nx * ny * nz).fill(-1), pos = [], index = [];
  const corner = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = (k * ny + j) * nx + i;
    let mask = 0;
    for (let c = 0; c < 8; c++) if (grid[o + corner[c]] < 0) mask |= 1 << c;
    if (!mask || mask === 255) continue;
    let x = 0, y = 0, z = 0, n = 0;
    for (const [a, b] of edges) {
      const da = grid[o + corner[a]], db = grid[o + corner[b]];
      if ((da < 0) === (db < 0)) continue;
      const t = da / (da - db), m = (p, s) => ((p >> s) & 1) + (((b >> s) & 1) - ((p >> s) & 1)) * t;
      x += m(a, 0); y += m(a, 1); z += m(a, 2); n++;
    }
    ids[o] = pos.length / 3;
    pos.push(lo[0] + (i + x / n) * step, lo[1] + (j + y / n) * step, lo[2] + (k + z / n) * step);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) index.push(a, b, c, a, c, d); else index.push(a, c, b, a, d, c); };
  const sx = 1, sy = nx, sz = nx * ny;
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = (k * ny + j) * nx + i, s = grid[o] < 0;
    if (s !== grid[o + sx] < 0) quad(ids[o], ids[o - sy], ids[o - sy - sz], ids[o - sz], s);
    if (s !== grid[o + sy] < 0) quad(ids[o], ids[o - sz], ids[o - sx - sz], ids[o - sx], s);
    if (s !== grid[o + sz] < 0) quad(ids[o], ids[o - sx], ids[o - sx - sy], ids[o - sy], s);
  }
  const p = Float32Array.from(pos), nrm = new Float32Array(p.length), e = step * 0.35;
  for (let i = 0; i < p.length; i += 3) {
    let gx, gy, gz;
    for (let pass = 0; pass < 2; pass++) {
      const x = p[i], y = p[i + 1], z = p[i + 2];
      const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e);
      gx = a - b - c + d; gy = -a - b + c + d; gz = -a + b - c + d;
      const l = Math.hypot(gx, gy, gz) || 1;
      gx /= l; gy /= l; gz /= l;
      if (pass) break;
      const gap = Math.max(-step, Math.min(step, f(x, y, z))) * 0.9;
      p[i] -= gx * gap; p[i + 1] -= gy * gap; p[i + 2] -= gz * gap;
    }
    nrm[i] = gx; nrm[i + 1] = gy; nrm[i + 2] = gz;
  }
  return { pos: p, nrm, index: Uint32Array.from(index) };
}

/* Signed curvature at every point, from the angles between neighboring normals: 1 / radius, in 1 / metre.
   Positive on edges and corners, negative in grooves. Averaged with neighbors `blur` times. */
export function curvature({ pos, nrm, index }, blur = 2) {
  const n = pos.length / 3, sum = new Float32Array(n), count = new Uint16Array(n);
  const eachEdge = (visit) => { for (let t = 0; t < index.length; t += 3) for (let k = 0; k < 3; k++) visit(index[t + k], index[t + (k + 1) % 3]); };
  eachEdge((a, b) => {
    const i = a * 3, j = b * 3, x = pos[j] - pos[i], y = pos[j + 1] - pos[i + 1], z = pos[j + 2] - pos[i + 2], l = x * x + y * y + z * z;
    if (l < 1e-12) return;
    const k = ((nrm[j] - nrm[i]) * x + (nrm[j + 1] - nrm[i + 1]) * y + (nrm[j + 2] - nrm[i + 2]) * z) / l;
    sum[a] += k; sum[b] += k; count[a]++; count[b]++;
  });
  let c = sum.map((s, i) => s / Math.max(1, count[i]));
  for (let r = 0; r < blur; r++) {
    const next = Float32Array.from(c), w = new Uint16Array(n).fill(1), from = c;
    eachEdge((a, b) => { next[a] += from[b]; next[b] += from[a]; w[a]++; w[b]++; });
    c = next.map((s, i) => s / w[i]);
  }
  return c;
}

/* A box tree over triangles, for fast ray casting. index may be null when every triangle has its own corners. */
export function makeTree(pos, index) {
  const n = (index ? index.length : pos.length / 3) / 3, order = new Uint32Array(n), boxes = new Float32Array(n * 6), mid = new Float32Array(n * 3);
  for (let t = 0; t < n; t++) {
    order[t] = t;
    for (let k = 0; k < 3; k++) {
      let a = Infinity, b = -Infinity;
      for (let c = 0; c < 3; c++) { const v = pos[(index ? index[t * 3 + c] : t * 3 + c) * 3 + k]; if (v < a) a = v; if (v > b) b = v; }
      boxes[t * 6 + k] = a; boxes[t * 6 + 3 + k] = b; mid[t * 3 + k] = (a + b) / 2;
    }
  }
  const bounds = new Float32Array(Math.max(1, n) * 2 * 6), info = new Int32Array(Math.max(1, n) * 2 * 2);   // info: [left child or first, triangle count]
  let used = 1;
  const todo = [[0, 0, n]];
  while (todo.length) {
    const [node, from, to] = todo.pop(), o = node * 6, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9];
    for (let i = from; i < to; i++) for (let k = 0, t = order[i]; k < 3; k++) {
      lo[k] = Math.min(lo[k], boxes[t * 6 + k]); hi[k] = Math.max(hi[k], boxes[t * 6 + 3 + k]);
      a[k] = Math.min(a[k], mid[t * 3 + k]); b[k] = Math.max(b[k], mid[t * 3 + k]);
    }
    bounds.set(lo, o); bounds.set(hi, o + 3);
    const axis = [0, 1, 2].reduce((p, k) => (b[k] - a[k] > b[p] - a[p] ? k : p), 0);
    if (to - from <= 4 || b[axis] - a[axis] < 1e-9) { info[node * 2] = from; info[node * 2 + 1] = to - from; continue; }
    const cut = (a[axis] + b[axis]) / 2;
    let i = from, j = to - 1;
    while (i <= j) { if (mid[order[i] * 3 + axis] < cut) i++; else { const t = order[i]; order[i] = order[j]; order[j] = t; j--; } }
    if (i === from || i === to) i = (from + to) >> 1;
    info[node * 2] = used; info[node * 2 + 1] = 0;
    todo.push([used, from, i], [used + 1, i, to]);
    used += 2;
  }
  // Triangles in tree order, as corner + two edges.
  const tri = new Float32Array(n * 9);
  for (let i = 0; i < n; i++) {
    const c = [0, 1, 2].map((k) => (index ? index[order[i] * 3 + k] : order[i] * 3 + k) * 3);
    for (let k = 0; k < 3; k++) { tri[i * 9 + k] = pos[c[0] + k]; tri[i * 9 + 3 + k] = pos[c[1] + k] - pos[c[0] + k]; tri[i * 9 + 6 + k] = pos[c[2] + k] - pos[c[0] + k]; }
  }
  return { bounds: bounds.slice(0, used * 6), info: info.slice(0, used * 2), order, tri };
}

const stack = new Int32Array(128);
export const hit = { t: 0, tri: -1, u: 0, v: 0 };
/* Nearest hit along a ray, written to `hit`. any: stop at the first one. side: 1 ignores the backs of triangles. */
export function cast({ bounds, info, order, tri }, ox, oy, oz, dx, dy, dz, far, any = false, side = 0) {
  const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
  let top = 1, best = far;
  hit.tri = -1;
  stack[0] = 0;
  while (top) {
    const node = stack[--top], o = node * 6;
    const x0 = (bounds[o] - ox) * ix, x1 = (bounds[o + 3] - ox) * ix, y0 = (bounds[o + 1] - oy) * iy, y1 = (bounds[o + 4] - oy) * iy, z0 = (bounds[o + 2] - oz) * iz, z1 = (bounds[o + 5] - oz) * iz;
    const near = Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0), out = Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), best);
    if (!(near <= out)) continue;
    const a = info[node * 2], n = info[node * 2 + 1];
    if (!n) { stack[top++] = a; stack[top++] = a + 1; continue; }
    for (let i = a; i < a + n; i++) {
      const q = i * 9, e1x = tri[q + 3], e1y = tri[q + 4], e1z = tri[q + 5], e2x = tri[q + 6], e2y = tri[q + 7], e2z = tri[q + 8];
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
      if (side ? det < 1e-14 : Math.abs(det) < 1e-14) continue;
      const inv = 1 / det, sx = ox - tri[q], sy = oy - tri[q + 1], sz = oz - tri[q + 2], u = (sx * px + sy * py + sz * pz) * inv;
      if (u < 0 || u > 1) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) * inv;
      if (v < 0 || u + v > 1) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
      if (t <= 0 || t >= best) continue;
      best = t; hit.t = t; hit.tri = order[i]; hit.u = u; hit.v = v;
      if (any) return true;
    }
  }
  return hit.tri >= 0;
}

/* Which triangle owns each texture pixel, and where in it. Row 0 is the top of the image (v = 1). */
export function raster(low, W) {
  const tri = new Int32Array(W * W).fill(-1), b1 = new Float32Array(W * W), b2 = new Float32Array(W * W), best = new Float32Array(W * W).fill(-1e9);
  for (let f = 0; f < low.count; f++) {
    if (low.mirrored[f]) continue;
    const [ax, ay, bx, by, cx, cy] = [0, 1, 2].flatMap((k) => [low.uv[f * 6 + k * 2] * W, (1 - low.uv[f * 6 + k * 2 + 1]) * W]);
    const det = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (Math.abs(det) < 1e-9) continue;
    // Pixels whose center is just outside an edge are kept too, held to the edge.
    const slack = 0.75 * Math.max(Math.hypot(bx - ax, by - ay), Math.hypot(cx - ax, cy - ay), Math.hypot(cx - bx, cy - by)) / Math.abs(det);
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy)) - 1); y <= Math.min(W - 1, Math.ceil(Math.max(ay, by, cy)) + 1); y++)
      for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx)) - 1); x <= Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx)) + 1); x++) {
        const px = x + 0.5 - ax, py = y + 0.5 - ay;
        let u = (px * (cy - ay) - py * (cx - ax)) / det, v = ((bx - ax) * py - (by - ay) * px) / det;
        const in_ = Math.min(u, v, 1 - u - v), o = y * W + x;
        if (in_ < -slack || in_ <= best[o]) continue;
        best[o] = in_;
        u = Math.max(0, u); v = Math.max(0, v);
        const s = u + v; if (s > 1) { u /= s; v /= s; }
        tri[o] = f; b1[o] = u; b2[o] = v;
      }
  }
  return { W, tri, b1, b2 };
}
// A corner value (position, normal, tangent) at a pixel.
export function at(array, size, f, u, v, out) {
  const w = 1 - u - v, a = f * 3 * size;
  for (let k = 0; k < size; k++) out[k] = array[a + k] * w + array[a + size + k] * u + array[a + size * 2 + k] * v;
  return out;
}
// Spreads filled pixels outward into empty ones, so filtering never picks up the gaps.
export function spread(data, channels, filled, W, passes = 4) {
  let on = filled;
  for (let p = 0; p < passes; p++) {
    const next = Uint8Array.from(on);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const o = y * W + x;
      if (on[o]) continue;
      let n = 0; const sum = [0, 0, 0, 0];
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const a = x + i, b = y + j;
        if (a < 0 || b < 0 || a >= W || b >= W || !on[b * W + a]) continue;
        n++; for (let c = 0; c < channels; c++) sum[c] += data[(b * W + a) * channels + c];
      }
      if (!n) continue;
      next[o] = 1;
      for (let c = 0; c < channels; c++) data[o * channels + c] = sum[c] / n;
    }
    on = next;
  }
}

/* For rows y0 to y1: casts one ray per pixel from just outside the low poly, inward along its smooth normal,
   and records the high poly's normal (object space) and, if given, a value stored at its points. */
export function bakeNormals({ low, high, tree, value, W, cage, y0, y1 }) {
  const r = raster(low, W), n = (y1 - y0) * W, normal = new Float32Array(n * 3), val = value && new Float32Array(n), state = new Uint8Array(n);
  const p = [0, 0, 0], d = [0, 0, 0];
  let rays = 0, hits = 0;
  for (let i = 0; i < n; i++) {
    const o = y0 * W + i, f = r.tri[o];
    if (f < 0) continue;
    at(low.pos, 3, f, r.b1[o], r.b2[o], p); at(low.nrm, 3, f, r.b1[o], r.b2[o], d);
    const l = Math.hypot(...d); d[0] /= l; d[1] /= l; d[2] /= l;
    rays++;
    let [x, y, z] = d;
    if (cast(tree, p[0] + d[0] * cage, p[1] + d[1] * cage, p[2] + d[2] * cage, -d[0], -d[1], -d[2], cage * 2.6, false, 1)) {
      hits++;
      const { tri: t, u, v } = hit, w = 1 - u - v, a = high.index[t * 3], b = high.index[t * 3 + 1], c = high.index[t * 3 + 2], N = high.nrm;
      x = N[a * 3] * w + N[b * 3] * u + N[c * 3] * v; y = N[a * 3 + 1] * w + N[b * 3 + 1] * u + N[c * 3 + 1] * v; z = N[a * 3 + 2] * w + N[b * 3 + 2] * u + N[c * 3 + 2] * v;
      const m = Math.hypot(x, y, z) || 1; x /= m; y /= m; z /= m;
      if (val) val[i] = value[a] * w + value[b] * u + value[c] * v;
      state[i] = 2;
    } else state[i] = 1;
    normal[i * 3] = x; normal[i * 3 + 1] = y; normal[i * 3 + 2] = z;
  }
  return { normal, value: val, state, rays, hits };
}

/* For rows y0 to y1: the share of sky each pixel can see, from `rays` random cosine-weighted rays up to `far` metres.
   Rays start just off the surface. blockers is the tree to test against. */
export function bakeAO({ low, tree, W, rays, far, y0, y1, seed = 1 }) {
  const r = raster(low, W), n = (y1 - y0) * W, ao = new Float32Array(n), filled = new Uint8Array(n), p = [0, 0, 0], d = [0, 0, 0], rand = rng(seed * 7919 + y0);
  const side = Math.round(Math.sqrt(rays)), total = side * side;
  let cast_ = 0;
  for (let i = 0; i < n; i++) {
    const o = y0 * W + i, f = r.tri[o];
    if (f < 0) continue;
    at(low.pos, 3, f, r.b1[o], r.b2[o], p); at(low.nrm, 3, f, r.b1[o], r.b2[o], d);
    // The flat face normal keeps rays from starting inside the surface.
    const q = f * 9, P = low.pos, e1x = P[q + 3] - P[q], e1y = P[q + 4] - P[q + 1], e1z = P[q + 5] - P[q + 2], e2x = P[q + 6] - P[q], e2y = P[q + 7] - P[q + 1], e2z = P[q + 8] - P[q + 2];
    let fx = e1y * e2z - e1z * e2y, fy = e1z * e2x - e1x * e2z, fz = e1x * e2y - e1y * e2x;
    const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
    const l = Math.hypot(...d), nx = d[0] / l, ny = d[1] / l, nz = d[2] / l;
    const s = nz < 0 ? -1 : 1, ka = -1 / (s + nz), kb = nx * ny * ka;
    const tx = 1 + s * nx * nx * ka, ty = s * kb, tz = -s * nx, bx = kb, by = s + ny * ny * ka, bz = -ny;
    let open = 0;
    for (let a = 0; a < side; a++) for (let b = 0; b < side; b++) {
      const u = (a + rand()) / side, phi = ((b + rand()) / side) * 6.283185307, rad = Math.sqrt(u), h = Math.sqrt(1 - u), x = Math.cos(phi) * rad, y = Math.sin(phi) * rad;
      const dx = tx * x + bx * y + nx * h, dy = ty * x + by * y + ny * h, dz = tz * x + bz * y + nz * h;
      if (dx * fx + dy * fy + dz * fz <= 0) { open++; continue; }
      if (!cast(tree, p[0] + fx * 4e-4, p[1] + fy * 4e-4, p[2] + fz * 4e-4, dx, dy, dz, far, true)) open++;
      else if (hit.t > far * 0.6) open += (hit.t / far - 0.6) / 0.4;         // fades out toward the far end
    }
    cast_ += total;
    ao[i] = open / total; filled[i] = 1;
  }
  return { ao, filled, rays: cast_ };
}

/* Tangent, bitangent and normal at a pixel, as each kind of renderer would build them.
   "mikk": per-vertex tangents, interpolated, bitangent made in the pixel. Nothing is renormalized, as MikkTSpace asks.
   "three": per-vertex bitangents, interpolated, then all three renormalized, as three.js does with stored tangents.
   "pixel": built from how position and UV change across the triangle, as three.js does when a mesh has no tangents. */
const T = [0, 0, 0, 0], N = [0, 0, 0];
export function basis(kind, low, tan, f, u, v, out, flipMirror = false) {
  at(low.nrm, 3, f, u, v, N);
  if (kind === "pixel") {
    const l = Math.hypot(N[0], N[1], N[2]), n = [N[0] / l, N[1] / l, N[2] / l], q = f * 9, p = low.pos, w = f * 6, c = low.uv;
    const e1 = [p[q + 3] - p[q], p[q + 4] - p[q + 1], p[q + 5] - p[q + 2]], e2 = [p[q + 6] - p[q], p[q + 7] - p[q + 1], p[q + 8] - p[q + 2]];
    const du1 = c[w + 2] - c[w], dv1 = c[w + 3] - c[w + 1], du2 = c[w + 4] - c[w], dv2 = c[w + 5] - c[w + 1];
    const a = [e2[1] * n[2] - e2[2] * n[1], e2[2] * n[0] - e2[0] * n[2], e2[0] * n[1] - e2[1] * n[0]], b = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]];
    const t = [0, 1, 2].map((k) => a[k] * du1 + b[k] * du2), s = [0, 1, 2].map((k) => a[k] * dv1 + b[k] * dv2);
    const k = 1 / Math.sqrt(Math.max(t[0] ** 2 + t[1] ** 2 + t[2] ** 2, s[0] ** 2 + s[1] ** 2 + s[2] ** 2) || 1);
    for (let i = 0; i < 3; i++) { out[i] = t[i] * k; out[3 + i] = s[i] * k; out[6 + i] = n[i]; }
    return out;
  }
  at(tan, 4, f, u, v, T);
  if (kind === "three") {
    out.fill(0);
    const w = [1 - u - v, u, v];
    for (let c = 0; c < 3; c++) {
      const a = (f * 3 + c) * 3, t = (f * 3 + c) * 4, n = low.nrm, s = tan[t + 3];
      const b = [(n[a + 1] * tan[t + 2] - n[a + 2] * tan[t + 1]) * s, (n[a + 2] * tan[t] - n[a] * tan[t + 2]) * s, (n[a] * tan[t + 1] - n[a + 1] * tan[t]) * s], l = Math.hypot(...b) || 1;
      for (let k = 0; k < 3; k++) out[3 + k] += (b[k] / l) * w[c];
    }
    const lt = Math.hypot(T[0], T[1], T[2]) || 1, lb = Math.hypot(out[3], out[4], out[5]) || 1, ln = Math.hypot(...N);
    for (let k = 0; k < 3; k++) { out[k] = T[k] / lt; out[3 + k] /= lb; out[6 + k] = N[k] / ln; }
    return out;
  }
  const s = flipMirror ? 1 : tan[f * 12 + 3] < 0 ? -1 : 1;
  out[0] = T[0]; out[1] = T[1]; out[2] = T[2];
  out[3] = (N[1] * T[2] - N[2] * T[1]) * s; out[4] = (N[2] * T[0] - N[0] * T[2]) * s; out[5] = (N[0] * T[1] - N[1] * T[0]) * s;
  out[6] = N[0]; out[7] = N[1]; out[8] = N[2];
  return out;
}
// Object-space normals to an RGB tangent-space map (green up), for tangents `tan`.
export function encode(low, r, normal, state, tan) {
  const { W } = r, rgb = new Uint8ClampedArray(W * W * 4), m = new Array(9), full = new Float32Array(W * W * 3), on = new Uint8Array(W * W);
  for (let o = 0; o < W * W; o++) {
    const f = r.tri[o];
    if (f < 0 || !state[o]) continue;
    basis("mikk", low, tan, f, r.b1[o], r.b2[o], m);
    const x = normal[o * 3], y = normal[o * 3 + 1], z = normal[o * 3 + 2];
    // Solves T a + B b + N c = normal.
    const cx = m[4] * m[8] - m[5] * m[7], cy = m[5] * m[6] - m[3] * m[8], cz = m[3] * m[7] - m[4] * m[6], det = m[0] * cx + m[1] * cy + m[2] * cz;
    const a = x * cx + y * cy + z * cz;
    const b = x * (m[7] * m[2] - m[8] * m[1]) + y * (m[8] * m[0] - m[6] * m[2]) + z * (m[6] * m[1] - m[7] * m[0]);
    const c = x * (m[1] * m[5] - m[2] * m[4]) + y * (m[2] * m[3] - m[0] * m[5]) + z * (m[0] * m[4] - m[1] * m[3]);
    const l = Math.hypot(a, b, c) * Math.sign(det) || 1;
    full[o * 3] = a / l; full[o * 3 + 1] = b / l; full[o * 3 + 2] = c / l; on[o] = 1;
  }
  spread(full, 3, on, W, 4);
  for (let o = 0; o < W * W; o++) {
    const l = Math.hypot(full[o * 3], full[o * 3 + 1], full[o * 3 + 2]);
    for (let k = 0; k < 3; k++) rgb[o * 4 + k] = l ? (full[o * 3 + k] / l * 0.5 + 0.5) * 255 : k === 2 ? 255 : 128;
    rgb[o * 4 + 3] = 255;
  }
  return rgb;
}
