/* Low poly meshes for the b07 cards: flat pieces ("charts") with their own flat layout in metres, packed into one UV sheet.
   No three.js here: this also runs in a web worker.
   chart = { p: [[x,y,z]...], st: [[s,t]...] in metres, tris: [[a,b,c]...], part, smooth, mirror, extra }
     smooth  charts with the same name share normals where their points meet. null keeps every face flat.
     mirror  also builds a copy at -z that reuses the same UVs */
import { add, cross, dot, norm, sub } from "./b07-math.js";
import { generateTangents } from "../../vendor/three-0.187.0/addons/libs/mikktspace.module.js";

const faceNormal = (c, [a, b, d]) => cross(sub(c.p[b], c.p[a]), sub(c.p[d], c.p[a]));
// Turns every triangle to face away from `ref`, and keeps the flat layout the same way round.
function orient(c, ref) {
  let s = 0;
  for (const t of c.tris) {
    const n = faceNormal(c, t), mid = add(add(c.p[t[0]], c.p[t[1]]), c.p[t[2]]).map((v) => v / 3);
    s += dot(n, sub(mid, typeof ref === "function" ? ref(mid) : ref));
  }
  if (s < 0) for (const t of c.tris) t.reverse();
  let area = 0;
  for (const [a, b, d] of c.tris) area += (c.st[b][0] - c.st[a][0]) * (c.st[d][1] - c.st[a][1]) - (c.st[b][1] - c.st[a][1]) * (c.st[d][0] - c.st[a][0]);
  if (area < 0) for (const q of c.st) q[0] = -q[0];
  return c;
}
// A flat polygon. `up` sets which way is up in its flat layout.
export function face(list, ref, opts = {}) {
  const points = list.filter((p, i) => Math.hypot(...sub(p, list[(i + 1) % list.length])) > 1e-6);
  const n = norm(cross(sub(points[1], points[0]), sub(points.at(-1), points[0])));
  const u = opts.up ? norm(cross(opts.up, n)) : norm(sub(points[1], points[0])), v = cross(n, u);
  const tris = [];
  let a = 0, b = points.length - 1, left = true;                      // zigzag: fewer slivers than a fan
  while (b - a > 1) { if (left) { tris.push([a, a + 1, b]); a++; } else { tris.push([a, b - 1, b]); b--; } left = !left; }
  return orient({ part: 0, smooth: null, ...opts, p: points, st: points.map((p) => [dot(p, u), dot(p, v)]), tris }, ref);
}
// Rows of points joined into a band.
export function band(rows, ref, opts = {}) {
  const w = rows[0].length, p = rows.flat(), st = [], tris = [];
  const len = (f, n) => { const l = [0]; for (let i = 1; i < n; i++) l.push(l[i - 1] + f(i)); return l; };
  const dist = (a, b) => Math.hypot(...sub(a, b));
  const s = len((i) => Math.max(...rows.map((r) => dist(r[i], r[i - 1]))), w);
  const t = len((j) => Math.max(...rows[j].map((q, i) => dist(q, rows[j - 1][i]))), rows.length);
  rows.forEach((r, j) => r.forEach((_, i) => st.push([s[i], t[j]])));
  for (let j = 1; j < rows.length; j++) for (let i = 1; i < w; i++) {
    const a = (j - 1) * w + i - 1, b = a + 1, c = j * w + i - 1, d = c + 1;
    if (dist(p[a], p[b]) > 1e-7) tris.push([a, b, d]);
    if (dist(p[c], p[d]) > 1e-7) tris.push([a, d, c]);
  }
  return orient({ part: 0, smooth: null, ...opts, p, st, tris }, ref);
}
// A bar along a path of points.
export function bar(path, r, sides, opts = {}) {
  const ring = path.map((q, i) => {
    const d = norm(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)]));
    const u = norm(cross(opts.side || [0, 0, 1], d)), v = cross(d, u);
    return [...Array(sides + 1)].map((_, k) => { const a = ((k % sides) / sides) * Math.PI * 2 + Math.PI / sides; return add(add(q, u, Math.cos(a) * r), v, Math.sin(a) * r); });
  });
  return band(ring, (m) => { let best = path[0], bd = 1e9; for (let i = 1; i < path.length; i++) { const ab = sub(path[i], path[i - 1]), t = Math.min(1, Math.max(0, dot(sub(m, path[i - 1]), ab) / dot(ab, ab))), c = add(path[i - 1], ab, t), d = Math.hypot(...sub(m, c)); if (d < bd) { bd = d; best = c; } } return best; }, opts);
}
// A turned shape: profile points [radius, distance along the axis]. from/to are angles.
export function turned(base, axis, profile, sides, opts = {}) {
  const u = norm(cross(opts.side || [0, 0, 1], axis)), v = cross(axis, u), from = opts.from || 0, to = opts.to ?? Math.PI * 2, full = to - from > 6.28;
  const rows = profile.map(([r, h]) => [...Array(sides + 1)].map((_, k) => { const a = from + ((full ? k % sides : k) / sides) * (to - from); return add(add(add(base, axis, h), u, Math.cos(a) * r), v, Math.sin(a) * r); }));
  const mid = add(base, axis, (profile[0][1] + profile.at(-1)[1]) / 2);
  return band(rows, opts.inside ? (m) => add(m, sub(m, add(base, axis, dot(sub(m, base), axis)))) : opts.ref || ((m) => (Math.hypot(...sub(m, mid)) ? add(base, axis, dot(sub(m, base), axis)) : mid)), opts);
}
export function disc(base, axis, r, h, sides, opts = {}) {
  const u = norm(cross(opts.side || [0, 0, 1], axis)), v = cross(axis, u);
  return face([...Array(sides)].map((_, k) => { const a = (k / sides) * Math.PI * 2; return add(add(add(base, axis, h), u, Math.cos(a) * r), v, Math.sin(a) * r); }), opts.ref || add(base, axis, h - 1), opts);
}
// A box from its center, half size and three axes. `skip` leaves out faces: "x+", "y-" and so on.
export function box(center, half, opts = {}) {
  const ax = opts.axes || [[1, 0, 0], [0, 1, 0], [0, 0, 1]], list = [], skip = opts.skip || "";
  for (let k = 0; k < 3; k++) for (const s of [1, -1]) {
    if (skip.includes("xyz"[k] + (s > 0 ? "+" : "-"))) continue;
    // Long side first, so boards lie flat in the sheet.
    const [i, j] = half[(k + 1) % 3] >= half[(k + 2) % 3] ? [(k + 1) % 3, (k + 2) % 3] : [(k + 2) % 3, (k + 1) % 3];
    const c = add(center, ax[k], s * half[k]);
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => add(add(c, ax[i], a * half[i]), ax[j], b * half[j]));
    list.push(face(pts, center, { ...opts, axes: undefined, axis: k * 2 + (s > 0 ? 0 : 1) }));
  }
  return list;
}

// Packs charts on shelves in a square sheet, as large as they will go. pad is in pixels of `size`.
function pack(charts, size, pad) {
  for (const c of charts) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [s, t] of c.st) { x0 = Math.min(x0, s); x1 = Math.max(x1, s); y0 = Math.min(y0, t); y1 = Math.max(y1, t); }
    let w = x1 - x0, h = y1 - y0;
    c.flat = c.st.map(([s, t]) => [s - x0, t - y0]);
    if (h > w && !c.upright) { c.flat = c.flat.map(([s, t]) => [t, w - s]); [w, h] = [h, w]; }
    c.w = w; c.h = h;
  }
  const order = [...charts].sort((a, b) => b.h - a.h || b.w - a.w);
  const place = (k) => {
    let x = pad, y = pad, shelf = 0;
    for (const c of order) {
      const w = c.w * k + pad * 2, h = c.h * k + pad * 2;
      if (x + w > size) { x = pad; y += shelf; shelf = 0; }
      if (x + w > size || y + h > size) return false;
      c.x = x; c.y = y; x += w; shelf = Math.max(shelf, h);
    }
    return true;
  };
  let lo = 0, hi = 20000;
  for (let i = 0; i < 26; i++) { const k = (lo + hi) / 2; if (place(k)) lo = k; else hi = k; }
  place(lo);
  for (const c of charts) c.uv = c.flat.map(([s, t]) => [(c.x + s * lo) / size, (c.y + t * lo) / size]);
  return lo;
}

/* Every triangle gets its own three corners, ready for baking: { count, pos, nrm, uv, uv2, part, chart, mirrored, density } */
export function build(charts, { size = 1024, pad = 4, density = 0 } = {}) {
  density ||= pack(charts, size, pad);                  // pass a density to keep UVs the charts already have
  const list = [];
  for (const [id, c] of charts.entries()) for (const copy of c.mirror ? [0, 1] : [0]) for (const t of c.tris) {
    const tri = t.map((i) => ({ p: copy ? [c.p[i][0], c.p[i][1], -c.p[i][2]] : c.p[i], uv: c.uv[i], uv2: c.uv2?.[i] || [0, 0] }));
    if (copy) tri.reverse();
    list.push({ tri, c, id, copy });
  }
  const n = list.length, out = { count: n, density, size, pos: new Float32Array(n * 9), nrm: new Float32Array(n * 9), uv: new Float32Array(n * 6), uv2: new Float32Array(n * 6), part: new Uint8Array(n), chart: new Uint16Array(n), mirrored: new Uint8Array(n) };
  const shared = new Map(), keys = [];
  list.forEach(({ tri, c, id, copy }, f) => {
    const fn = norm(cross(sub(tri[1].p, tri[0].p), sub(tri[2].p, tri[0].p)));
    out.part[f] = c.part; out.chart[f] = id; out.mirrored[f] = copy;
    tri.forEach((v, k) => {
      out.pos.set(v.p, (f * 3 + k) * 3); out.uv.set(v.uv, (f * 3 + k) * 2); out.uv2.set(v.uv2, (f * 3 + k) * 2);
      const a = norm(sub(tri[(k + 1) % 3].p, v.p)), b = norm(sub(tri[(k + 2) % 3].p, v.p)), w = Math.acos(Math.min(1, Math.max(-1, dot(a, b))));
      const key = c.smooth == null ? `f${fn.map((x) => Math.round(x * 500))}|${id}|${copy}` : `${c.smooth}|${v.p.map((x) => Math.round(x * 1e5)).join()}`;
      const sum = shared.get(key) || [0, 0, 0];
      for (let i = 0; i < 3; i++) sum[i] += fn[i] * w;
      shared.set(key, sum); keys.push(key);
    });
  });
  keys.forEach((key, i) => out.nrm.set(norm(shared.get(key)), i * 3));
  out.tan = generateTangents(out.pos, out.nrm, out.uv);
  return out;
}
