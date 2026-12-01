/* Background work for the b12 cards. One message in, one answer out. */
import { makeWorld, settle } from "./b12-physics.js";
import { dot } from "./b12-hull.js";

/* How much of the sky each point can see, 0 to 1: rays against the settled hulls and the floor.
   shapes: [[{ n, d }, ...] planes in world space, with a bounding ball], owner: which shape a point belongs to. */
function skylight({ points, normals, owner, shapes, rays = 24, far = 0.35 }) {
  const dirs = [];
  for (let i = 0; i < rays; i++) { const z = 1 - (i + 0.5) / rays, r = Math.sqrt(z), t = i * 2.399963; dirs.push([Math.cos(t) * r, Math.sin(t) * r, Math.sqrt(1 - r * r)]); }     // cosine weighted
  const n = points.length / 3, out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const N = [normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]], a = Math.abs(N[1]) < 0.9 ? [N[2], 0, -N[0]] : [0, -N[2], N[1]], l = Math.hypot(...a), T = a.map((v) => v / l);
    const B = [N[1] * T[2] - N[2] * T[1], N[2] * T[0] - N[0] * T[2], N[0] * T[1] - N[1] * T[0]], P = [0, 1, 2].map((k) => points[i * 3 + k] + N[k] * 0.002);
    const near = shapes.filter((s) => s.owner !== owner[i] && Math.hypot(s.c[0] - P[0], s.c[1] - P[1], s.c[2] - P[2]) < s.r + far);
    let open = 0;
    for (const d of dirs) {
      const D = [0, 1, 2].map((k) => T[k] * d[0] + B[k] * d[1] + N[k] * d[2]);
      let light = D[1] < 0 && P[1] < -D[1] * far ? 0.35 : 1;       // the ground gives a little light back
      for (const s of near) {
        let lo = 0, hi = far;
        for (const p of s.planes) {
          const v = dot(p.n, D), g = p.d - dot(p.n, P);
          if (Math.abs(v) < 1e-9) { if (g < 0) { hi = -1; break; } } else { const t = g / v; if (v < 0) lo = Math.max(lo, t); else hi = Math.min(hi, t); }
          if (lo > hi) break;
        }
        if (lo <= hi) { light = Math.min(light, 0.12 + 0.5 * (lo / far)); if (lo < 0.01) break; }
      }
      open += light;
    }
    out[i] = open / rays;
  }
  return out;
}

/* Drops one body many times, turned a different way each time, and reports which way up it ended: its own up direction. */
function drops({ body, turns, height, seconds = 8 }) {
  return turns.map((turn) => {
    const low = Math.min(...body.parts.flat().map((p) => { const [x, y, z, w] = turn, tx = 2 * (y * p[2] - z * p[1]), ty = 2 * (z * p[0] - x * p[2]), tz = 2 * (x * p[1] - y * p[0]); return p[1] + w * ty + z * tx - x * tz; }));
    const w = makeWorld([{ ...body, turn, at: [0, height - low, 0] }]), b = w.bodies[0];
    let calm = 0, n = 0;
    while (n < seconds * 60 && calm < 24) { const v = w.step(); n++; calm = n > 20 && v < 0.02 ? calm + 1 : 0; }
    return { q: [...b.q], settled: calm >= 24 };
  });
}

/* Distance from each point to the nearest triangle. Triangles are looked up in a grid, searched outward. */
function distances({ points, tris }) {
  const n = tris.length / 9, cell = 0.06, grid = new Map(), key = (i, j, k) => (i + 64) * 65536 + (j + 64) * 256 + (k + 64);
  for (let t = 0; t < n; t++) {
    const lo = [0, 1, 2].map((k) => Math.floor(Math.min(tris[t * 9 + k], tris[t * 9 + 3 + k], tris[t * 9 + 6 + k]) / cell)), hi = [0, 1, 2].map((k) => Math.floor(Math.max(tris[t * 9 + k], tris[t * 9 + 3 + k], tris[t * 9 + 6 + k]) / cell));
    for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const q = key(i, j, k); if (!grid.has(q)) grid.set(q, []); grid.get(q).push(t); }
  }
  const out = new Float32Array(points.length / 3), seen = new Int32Array(n).fill(-1);
  for (let p = 0; p < out.length; p++) {
    const x = points[p * 3], y = points[p * 3 + 1], z = points[p * 3 + 2], a = Math.floor(x / cell), b = Math.floor(y / cell), c = Math.floor(z / cell);
    let best = Infinity;
    for (let r = 0; r < 24 && best > Math.max(0, r - 1) * cell; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) {
      if (Math.max(Math.abs(i), Math.abs(j), Math.abs(k)) !== r) continue;
      for (const t of grid.get(key(a + i, b + j, c + k)) ?? []) if (seen[t] !== p) { seen[t] = p; best = Math.min(best, triangleDistance(x, y, z, tris, t * 9)); }
    }
    out[p] = best;
  }
  return out;
}
function triangleDistance(x, y, z, T, o) {
  const ax = T[o], ay = T[o + 1], az = T[o + 2], ux = T[o + 3] - ax, uy = T[o + 4] - ay, uz = T[o + 5] - az, vx = T[o + 6] - ax, vy = T[o + 7] - ay, vz = T[o + 8] - az, px = x - ax, py = y - ay, pz = z - az;
  const d00 = ux * ux + uy * uy + uz * uz, d01 = ux * vx + uy * vy + uz * vz, d11 = vx * vx + vy * vy + vz * vz, d20 = px * ux + py * uy + pz * uz, d21 = px * vx + py * vy + pz * vz, den = d00 * d11 - d01 * d01;
  const s = (d11 * d20 - d01 * d21) / den, t = (d00 * d21 - d01 * d20) / den;
  if (den > 1e-18 && s >= 0 && t >= 0 && s + t <= 1) return Math.hypot(px - ux * s - vx * t, py - uy * s - vy * t, pz - uz * s - vz * t);
  const edge = (bx, by, bz, ex, ey, ez) => { const qx = px - bx, qy = py - by, qz = pz - bz, k = Math.min(1, Math.max(0, (qx * ex + qy * ey + qz * ez) / (ex * ex + ey * ey + ez * ez || 1))); return Math.hypot(qx - ex * k, qy - ey * k, qz - ez * k); };
  return Math.min(edge(0, 0, 0, ux, uy, uz), edge(0, 0, 0, vx, vy, vz), edge(ux, uy, uz, vx - ux, vy - uy, vz - uz));
}

const tasks = { settle, distances, skylight, drops, settleMany: ({ list }) => list.map(settle) };
onmessage = ({ data: { id, name, args } }) => {
  try { const t = performance.now(), result = tasks[name](args); postMessage({ id, result, ms: performance.now() - t }); } catch (err) { postMessage({ id, error: String(err?.stack || err) }); }
};
