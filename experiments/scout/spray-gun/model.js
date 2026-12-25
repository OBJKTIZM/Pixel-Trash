import * as THREE from "three";
import { toCreasedNormals, mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Gravity-feed paint spray gun, lying on its side.
// Built upright in millimetres (nozzle +X, cup +Y, thickness Z), then laid down and settled.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const DEG = Math.PI / 180;

// ---------- charts: triangles with a flat 2D unwrap, packed into one atlas ----------
const charts = [];
function chart(mesh, tag, density = 1) {
  const c = { mesh, tag, density, tris: [] };
  charts.push(c);
  return c;
}
// add a triangle; `out` is any direction the front face should agree with
function tri(c, p, uv, out) {
  const n = V().subVectors(p[1], p[0]).cross(V().subVectors(p[2], p[0]));
  if (n.dot(out) < 0) { p = [p[0], p[2], p[1]]; uv = [uv[0], uv[2], uv[1]]; n.negate(); }
  c.tris.push({ p, uv, n: n.normalize() });
}
const mean = (pts) => pts.reduce((a, p) => a.add(p), V()).divideScalar(pts.length);

// unwrap coordinates for a stack of rings: u = distance round, v = distance along
function unwrap(rings) {
  let v = 0;
  return rings.map((r, i) => {
    if (i) v += mean(r.map((p) => p.clone())).distanceTo(mean(rings[i - 1].map((p) => p.clone()))) * 0.4
      + r.reduce((s, p, j) => s + p.distanceTo(rings[i - 1][j]), 0) / r.length * 0.6;
    const acc = [0];
    for (let j = 0; j < r.length; j++) acc.push(acc[j] + r[j].distanceTo(r[(j + 1) % r.length]));
    const half = acc[r.length] / 2;
    return acc.map((a) => [a - half, v]);
  });
}
function tube(c, rings, { inward = false, cols = null, skip = null } = {}) {
  const uv = unwrap(rings);
  const N = rings[0].length;
  for (let i = 0; i + 1 < rings.length; i++) {
    const centre = mean([...rings[i], ...rings[i + 1]].map((p) => p.clone()));
    for (let j = 0; j < N; j++) {
      if (cols && !cols.includes(j)) continue;
      if (skip && skip(i, j)) continue;
      const k = (j + 1) % N;
      const q = [rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j]];
      const t = [uv[i][j], uv[i][j + 1], uv[i + 1][j + 1], uv[i + 1][j]];
      const out = mean(q.map((p) => p.clone())).sub(centre);
      if (inward) out.negate();
      tri(c, [q[0], q[1], q[2]], [t[0], t[1], t[2]], out);
      tri(c, [q[0], q[2], q[3]], [t[0], t[2], t[3]], out);
    }
  }
}
// flat end, no centre point
function cap(c, ring, out) {
  const n = out.clone().normalize();
  const a = Math.abs(n.y) < 0.9 ? V(0, 1, 0).cross(n).normalize() : V(1, 0, 0).cross(n).normalize();
  const b = n.clone().cross(a);
  const flat = ring.map((p) => [p.dot(a), p.dot(b)]);
  // zig-zag triangulation, so no long slivers
  let lo = 0, hi = ring.length - 1, turn = 0;
  const idx = [];
  while (hi - lo >= 2) {
    if (turn++ % 2 === 0) { idx.push([lo, lo + 1, hi]); lo++; } else { idx.push([lo, hi - 1, hi]); hi--; }
  }
  for (const t of idx) tri(c, t.map((i) => ring[i]), t.map((i) => flat[i]), out);
}

// ring builders
const circle = (centre, axis, r, n, phase = 0) => {
  const d = axis.clone().normalize();
  const a = Math.abs(d.z) < 0.9 ? V(0, 0, 1).cross(d).normalize() : V(1, 0, 0);
  const b = d.clone().cross(a);
  return Array.from({ length: n }, (_, i) => {
    const t = phase + (i / n) * TAU;
    return centre.clone().addScaledVector(a, Math.cos(t) * r).addScaledVector(b, Math.sin(t) * r);
  });
};
// 8-point rounded section spanned by axes a and b
const oval = (centre, a, b, ha, hb, round = 0.55) => {
  const ca = ha * round, cb = hb * round;
  return [[ha, -hb + cb], [ha, hb - cb], [ha - ca, hb], [-ha + ca, hb], [-ha, hb - cb], [-ha, -hb + cb], [-ha + ca, -hb], [ha - ca, -hb]]
    .map(([s, t]) => centre.clone().addScaledVector(a, s).addScaledVector(b, t));
};
// flat bar with real thickness following a path
function bar(c, path, thick, wide, { capA = true, capB = true } = {}) {
  const rings = path.map((p, i) => {
    const t = path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize();
    const n = V(0, 0, 1).cross(t).normalize();
    const w = t.clone().cross(n).normalize();
    const h = (Array.isArray(thick) ? thick[i] : thick) / 2;
    const d = (Array.isArray(wide) ? wide[i] : wide) / 2;
    return [[h, -d], [h, d], [-h, d], [-h, -d]].map(([s, u]) => p.clone().addScaledVector(n, s).addScaledVector(w, u));
  });
  tube(c, rings);
  if (capA) cap(c, rings[0], path[0].clone().sub(path[1]));
  if (capB) cap(c, rings.at(-1), path.at(-1).clone().sub(path.at(-2)));
}

// ================= geometry =================
// gun body: cast, swelling at the back, slim in the middle
{
  const c = chart("body", "body");
  const rings = [[-70, 152, 17, 12.5], [-58, 153, 24, 17], [-14, 154, 20, 15.5], [57, 152, 19, 16.5]]
    .map(([x, y, hy, hz]) => oval(V(x, y, 0), V(0, 1, 0), V(0, 0, 1), hy, hz, 0.5));
  tube(c, rings);
  cap(chart("body", "body"), rings[0], V(-1, 0, 0));
}
// curved grip with a flared foot
const gripStations = [[-60, 21, 19, 14.5], [-55, 38, 14.5, 12], [-43, 78, 14.5, 13], [-33, 140, 20, 13.5]];
{
  const c = chart("body", "grip");
  const rings = gripStations.map(([x, y, hx, hz]) => oval(V(x, y, 0), V(1, 0, 0), V(0, 0, 1), hx, hz, 0.55));
  tube(c, rings);
  cap(chart("body", "grip"), rings[0], V(-0.25, -1, 0));
}
// hanging hook on top
bar(chart("body", "hook"), [V(-32, 170, 0), V(-41, 193, 0), V(-57, 200, 0), V(-70, 186, 0)], [13, 10, 8.5, 6], 11, { capA: false });
// neck nut carrying the cup
tube(chart("body", "neck"), [circle(V(14, 168, 0), V(0, 1, 0), 14.5, 6), circle(V(14, 188, 0), V(0, 1, 0), 14.5, 6)]);

// air fitting at the grip's foot
{
  const d = V(-0.25, -1, 0).normalize();
  const at = (s) => V(-60, 22, 0).addScaledVector(d, s);
  const c = chart("air fitting", "fitting");
  const nut = [circle(at(-1), d, 10.5, 6), circle(at(10), d, 10.5, 6)];
  tube(c, nut);
  cap(chart("air fitting", "fitting"), nut[1], d);
  const nip = [circle(at(10), d, 6.5, 6), circle(at(22), d, 6.5, 6)];
  tube(c, nip);
  cap(chart("air fitting", "fitting"), nip[1], d);
}

// two knobs at the back
function knob(name, x0, x1, y, r) {
  const rings = [circle(V(x0, y, 0), V(-1, 0, 0), r, 10), circle(V(x1, y, 0), V(-1, 0, 0), r, 10)];
  tube(chart(name, name), rings);
  cap(chart(name, name), rings[1], V(-1, 0, 0));
}
knob("fluid knob", -67, -90, 145, 11);
knob("fan knob", -62, -79, 167, 8.5);

// air cap with two horns
{
  const ax = V(1, 0, 0);
  const rings = [circle(V(55, 152, 0), ax, 22.5, 10), circle(V(73, 152, 0), ax, 24, 10), circle(V(79, 152, 0), ax, 19.5, 10)];
  tube(chart("air cap", "aircap"), rings);
  cap(chart("air cap", "aircap"), rings[2], ax);
  cap(chart("air cap", "aircap", 0.5), rings[0], V(-1, 0, 0)); // its back, round the body
  for (const s of [1, -1]) {
    const quad = (x, ri, ro, hz) => [V(x, 152 + s * ri, -hz), V(x, 152 + s * ro, -hz), V(x, 152 + s * ro, hz), V(x, 152 + s * ri, hz)];
    const horn = [quad(78.5, 10, 19, 7), quad(90, 12, 16.5, 4)];
    const c = chart("air cap", "horn");
    tube(c, horn);
    cap(c, horn[1], ax);
  }
}

// trigger: yoke either side of the body, then a long blade, bent out of line
for (const s of [1, -1]) {
  bar(chart("trigger", "trigger"), [V(12, 165, s * 18.6), V(9, 136, s * 18.6), V(4, 120, s * 4)], [11, 10, 9], 3.6, { capB: false });
}
bar(chart("trigger", "trigger"), [V(5, 125, 0), V(-4, 101, 0), V(-6, 82, 1), V(11, 66, 7), V(23, 48, 11)], [9, 7, 7.5, 6.5, 5], [12, 12, 12, 11, 9]);

// ---------- paint cup ----------
const CX = 14, N = 18;
const cupProfile = [[186, 12], [196, 35], [210, 43.5], [266, 51.5]];
const cupR = (y) => {
  for (let i = 1; i < cupProfile.length; i++) {
    const [y0, r0] = cupProfile[i - 1], [y1, r1] = cupProfile[i];
    if (y <= y1) return r0 + ((y - y0) / (y1 - y0)) * (r1 - r0);
  }
  return cupProfile.at(-1)[1];
};
const ang = (j) => (j / N) * TAU;
const onCup = (j, y, inset = 0) => V(CX + Math.cos(ang(j)) * (cupR(y) - inset), y, Math.sin(ang(j)) * (cupR(y) - inset));
const HOLE = 3; // columns 3 and 4: the upper side, under the lid
const cupRings = (inset = 0, profile = cupProfile) => profile.map(([y]) => Array.from({ length: N }, (_, j) => onCup(j, y, inset)));
const outer = chart("cup", "cup");
const chord = (y) => 2 * cupR(y) * Math.sin(Math.PI / N);
const CELL = chord(266) + 3;
const along = (y) => cupProfile.slice(1).reduce((v, [y1, r1], i) => {
  const [y0, r0] = cupProfile[i];
  return v + clamp((y - y0) / (y1 - y0)) * Math.hypot(y1 - y0, r1 - r0);
}, 0);
function clamp(x) { return Math.min(1, Math.max(0, x)); }
const cupUV = (j, s, y) => [j * CELL + (s - 0.5) * chord(y), along(y)];
for (let i = 0; i < 3; i++) {
  for (let j = 0; j < N; j++) {
    if (i === 2 && (j === HOLE || j === HOLE + 1)) continue;
    const y0 = cupProfile[i][0], y1 = cupProfile[i + 1][0];
    const q = [onCup(j, y0), onCup(j + 1, y0), onCup(j + 1, y1), onCup(j, y1)];
    const t = [cupUV(j, 0, y0), cupUV(j, 1, y0), cupUV(j, 1, y1), cupUV(j, 0, y1)];
    const out = V(Math.cos(ang(j + 0.5)), -0.3, Math.sin(ang(j + 0.5)));
    tri(outer, [q[0], q[1], q[2]], [t[0], t[1], t[2]], out);
    tri(outer, [q[0], q[2], q[3]], [t[0], t[2], t[3]], out);
  }
}

// broken top of the wall: two panels with a jagged bite out of them
const holeEdge = []; // { p, in } from one side of the bite to the other
{
  const y0 = 210, y1 = 266;
  const panel = (j, s, t) => { // s across, t up, on the flat panel
    const b = onCup(j, y0).lerp(onCup(j + 1, y0), s), a = onCup(j, y1).lerp(onCup(j + 1, y1), s);
    return { p: b.lerp(a, t), uv: cupUV(j, s, y0 + (y1 - y0) * t), s, t };
  };
  const T = (y) => (y - y0) / (y1 - y0);
  const left = [[0.12, 266], [0.42, 244], [0.82, 233], [1, 238]].map(([s, y]) => panel(HOLE, s, T(y)));
  const right = [[0, 238], [0.36, 220], [0.6, 242], [0.82, 266]].map(([s, y]) => panel(HOLE + 1, s, T(y)));
  const fill = (j, poly) => {
    const faces = THREE.ShapeUtils.triangulateShape(poly.map((q) => new THREE.Vector2(q.s, q.t)), []);
    const out = V(Math.cos(ang(j + 0.5)), 0, Math.sin(ang(j + 0.5)));
    for (const f of faces) tri(outer, f.map((i) => poly[i].p), f.map((i) => poly[i].uv), out);
  };
  fill(HOLE, [panel(HOLE, 0, 0), panel(HOLE, 1, 0), ...left.slice().reverse(), panel(HOLE, 0, 1)]);
  fill(HOLE + 1, [panel(HOLE + 1, 0, 0), panel(HOLE + 1, 1, 0), panel(HOLE + 1, 1, 1), ...right.slice().reverse()]);
  for (const q of [...left, ...right.slice(1)]) holeEdge.push(q.p);
}
// the 3 mm wall showing round the break
{
  const c = chart("cup", "break", 1);
  const inner = (p) => {
    const d = V(p.x - CX, 0, p.z);
    return p.clone().addScaledVector(d.normalize(), -2);
  };
  const mid = mean(holeEdge.map((p) => p.clone()));
  let u = 0;
  for (let i = 0; i + 1 < holeEdge.length; i++) {
    const a = holeEdge[i], b = holeEdge[i + 1], L = a.distanceTo(b);
    const q = [a, b, inner(b), inner(a)], t = [[u, 0], [u + L, 0], [u + L, 2], [u, 2]];
    const out = mid.clone().sub(mean([a.clone(), b.clone()]));
    tri(c, [q[0], q[1], q[2]], [t[0], t[1], t[2]], out);
    tri(c, [q[0], q[2], q[3]], [t[0], t[2], t[3]], out);
    u += L;
  }
}
// what shows through the hole: the far inside wall, its floor and the underside of the lid
{
  const cols = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 0, 1];
  const c = chart("cup", "inside", 0.55);
  const rings = cupRings(2, [[212], [264]]);
  tube(c, rings, { inward: true, cols });
  cap(chart("cup", "inside", 0.45), rings[0], V(0, 1, 0));
}

// screw lid
{
  const ring = (y, r) => circle(V(CX, y, 0), V(0, 1, 0), r, N);
  const rings = [ring(263, 55), ring(289, 55)];
  tube(chart("lid", "lid"), rings);
  cap(chart("lid", "lidtop"), rings[1], V(0, 1, 0));
  cap(chart("lid", "lid", 0.4), rings[0], V(0, -1, 0));
}

// ================= paint =================
const SIZE = 512, PAD = 3;
function pack(scale) {
  const boxes = charts.map((c) => {
    const pts = c.tris.flatMap((t) => t.uv);
    const x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0]));
    const y0 = Math.min(...pts.map((p) => p[1])), y1 = Math.max(...pts.map((p) => p[1]));
    const s = scale * c.density;
    let w = (x1 - x0) * s, h = (y1 - y0) * s, turned = false;
    if (h > w) { [w, h] = [h, w]; turned = true; }
    return { c, x0, y0, s, turned, w: Math.ceil(w) + PAD * 2, h: Math.ceil(h) + PAD * 2 };
  }).sort((a, b) => b.h - a.h);
  const shelves = [];
  let bottom = 0;
  for (const b of boxes) {
    if (b.w > SIZE) return null;
    let sh = shelves.find((s) => s.x + b.w <= SIZE && b.h <= s.h);
    if (!sh) { sh = { x: 0, y: bottom, h: b.h }; bottom += b.h; shelves.push(sh); }
    b.x = sh.x; b.y = sh.y; sh.x += b.w;
  }
  return bottom <= SIZE ? boxes : null;
}
let lo = 0.3, hi = 6, boxes = pack(lo);
for (let i = 0; i < 24; i++) {
  const m = (lo + hi) / 2, r = pack(m);
  if (r) { lo = m; boxes = r; } else hi = m;
}
for (const b of boxes) {
  for (const t of b.c.tris) {
    t.px = t.uv.map(([u, v]) => {
      let a = (u - b.x0) * b.s, d = (v - b.y0) * b.s;
      if (b.turned) [a, d] = [d, a];
      return [b.x + PAD + a, b.y + PAD + d];
    });
  }
}

// noise
const hash = (x, y, z) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 1440662683);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (p, size, seed = 0) => {
  const x = p.x / size + seed * 17.3, y = p.y / size + seed * 5.1, z = p.z / size + seed * 9.7;
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - i), v = f(y - j), w = f(z - k);
  const L = THREE.MathUtils.lerp;
  return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v),
    L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w) * 2 - 1;
};
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rgb = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const shade = (a, k) => a.map((v) => v * k);

// nearest point along a polyline: distance and position 0..1 along it
function near(p, line) {
  let best = 1e9, at = 0, total = 0;
  const lens = line.slice(1).map((q, i) => q.distanceTo(line[i]));
  const all = lens.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lens.length; i++) {
    const a = line[i], d = V().subVectors(line[i + 1], a);
    const t = clamp01(V().subVectors(p, a).dot(d) / d.lengthSq());
    const dist = V().copy(a).addScaledVector(d, t).distanceTo(p);
    if (dist < best) { best = dist; at = (total + t * lens[i]) / all; }
    total += lens[i];
  }
  return { d: best, t: at, len: all };
}
const cupPoint = (deg, y) => V(CX + Math.cos(deg * DEG) * cupR(y), y, Math.sin(deg * DEG) * cupR(y));
// the one paint run: from under the lid, down the cup, along the gun, over the nozzle
const onSurface = (path, step = 3) => {
  const tris = charts.filter((c) => ["cup", "neck", "body", "aircap"].includes(c.tag))
    .flatMap((c) => c.tris.map((t) => new THREE.Triangle(...t.p)));
  const out = [];
  for (let i = 0; i + 1 < path.length; i++) {
    const n = Math.ceil(path[i].distanceTo(path[i + 1]) / step);
    for (let k = 0; k <= n; k++) {
      if (i && !k) continue;
      const p = path[i].clone().lerp(path[i + 1], k / n);
      let best = 1e9, hit = p;
      for (const t of tris) {
        const q = t.closestPointToPoint(p, V()), d = q.distanceTo(p);
        if (d < best) { best = d; hit = q; }
      }
      out.push(hit);
    }
  }
  return out;
};
const run = onSurface([cupPoint(40, 263), cupPoint(37, 240), cupPoint(37, 218), cupPoint(43, 204), cupPoint(56, 192),
  V(24, 182, 13), V(29, 172, 16), V(38, 164, 18), V(52, 160, 19), V(61, 156, 24), V(71, 153, 24.5), V(75, 148, 23)]);
const drop = run.at(-1);
const crack = [holeEdge[4].clone(), cupPoint(85, 212), cupPoint(88, 205), cupPoint(85, 198), cupPoint(87, 192)];

// side-view drawing for stamped marks and screws (gun x, y; 4 px per mm)
function sheet(w, h, draw) {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const g = cv.getContext("2d", { willReadFrequently: true });
  draw(g);
  return { w, h, d: g.getImageData(0, 0, w, h).data };
}
const sample = (s, x, y) => {
  const i = Math.round(x), j = Math.round(y);
  if (i < 0 || j < 0 || i >= s.w || j >= s.h) return null;
  const k = (j * s.w + i) * 4;
  return { dark: (s.d[k] / 255) * (s.d[k + 3] / 255), light: (s.d[k + 1] / 255) * (s.d[k + 3] / 255) };
};
const X = (x) => (x + 90) * 4, Y = (y) => (210 - y) * 4;
// red channel darkens, green lightens
const side = sheet(720, 840, (g) => {
  const DARK = "rgb(255,0,0)", LIGHT = "rgb(0,255,0)";
  g.lineCap = g.lineJoin = "round";
  const screw = (x, y, r) => {
    g.lineWidth = 6;
    g.strokeStyle = LIGHT; g.beginPath(); g.arc(X(x), Y(y), r * 4, Math.PI * 0.8, Math.PI * 1.8); g.stroke();
    g.strokeStyle = DARK; g.beginPath(); g.arc(X(x), Y(y), r * 4, -Math.PI * 0.2, Math.PI * 0.8); g.stroke();
    g.beginPath(); g.moveTo(X(x - r * 0.55), Y(y - r * 0.3)); g.lineTo(X(x + r * 0.55), Y(y + r * 0.3)); g.stroke();
  };
  screw(-52, 152, 7.5);
  screw(12, 161, 3.8);
  screw(-27, 141, 4.5);
  // recessed panel along the grip
  const panel = (dx, dy, col) => {
    g.strokeStyle = col; g.lineWidth = 5; g.beginPath();
    g.moveTo(X(-59 + dx), Y(42 + dy));
    g.quadraticCurveTo(X(-46 + dx), Y(80 + dy), X(-41 + dx), Y(116 + dy));
    g.quadraticCurveTo(X(-31 + dx), Y(122 + dy), X(-31 + dx), Y(112 + dy));
    g.quadraticCurveTo(X(-37 + dx), Y(72 + dy), X(-49 + dx), Y(42 + dy));
    g.closePath(); g.stroke();
  };
  panel(0.8, -0.8, LIGHT);
  panel(0, 0, DARK);
  g.font = "bold 30px Arial, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillStyle = LIGHT; g.fillText("MAX 4 BAR", X(-19) + 2, Y(156) + 2);
  g.fillStyle = DARK; g.fillText("MAX 4 BAR", X(-19), Y(156));
  g.fillStyle = LIGHT; g.fillText("1.4", X(29) + 2, Y(146) + 2);
  g.fillStyle = DARK; g.fillText("1.4", X(29), Y(146));
  // joint between body and front head
  g.lineWidth = 6;
  g.strokeStyle = DARK; g.beginPath(); g.moveTo(X(42), Y(178)); g.lineTo(X(42), Y(128)); g.stroke();
  g.strokeStyle = LIGHT; g.beginPath(); g.moveTo(X(43.6), Y(178)); g.lineTo(X(43.6), Y(128)); g.stroke();
});
// measuring marks moulded and printed on the cup (u = mm round, seen from outside)
const scaleMarks = sheet(160, 240, (g) => {
  g.fillStyle = "rgb(255,0,0)";
  g.font = "bold 24px Arial, sans-serif";
  g.textBaseline = "middle"; g.textAlign = "right";
  [[222, "200"], [234, "300"], [246, "400"], [257, "500"]].forEach(([y, label]) => {
    const py = (268 - y) * 4;
    g.fillRect(100, py - 2, 40, 4);
    g.fillText(label, 92, py);
    g.fillRect(118, py + 22, 22, 3);
  });
  g.fillRect(137, 36, 3, 160);
  g.fillText("ml", 92, 214);
});

const ALU = rgb(0x7b7973), PLASTIC = rgb(0x9d9685), BLACK = rgb(0x2d2c2b), BLUE = rgb(0x4b5866);

function colour(tag, p, n) {
  let c, k = 1;
  const plastic = tag === "cup" || tag === "break" || tag === "inside";
  const black = tag === "lid" || tag === "lidtop";
  if (plastic) c = PLASTIC;
  else if (black) c = BLACK;
  else c = ALU;
  if (tag === "trigger") c = shade(ALU, 1.04);
  // slow soft unevenness of old material
  k *= 1 + noise(p, 26, 1) * (black ? 0.09 : 0.065) + noise(p, 9, 2) * 0.03;

  if (tag === "body" || tag === "grip" || tag === "trigger") {
    if (Math.abs(n.z) > 0.6) {
      const s = sample(side, X(p.x), Y(p.y));
      // the print is stamped on the side that lies uppermost; screws show both sides
      const printArea = p.y > 140 && p.y < 164 && p.x > -36 && p.x < 34;
      if (s && !(n.z < 0 && printArea) && !(tag === "trigger" && Math.hypot(p.x - 12, p.y - 161) > 6)
        && !(tag === "body" && Math.hypot(p.x - 12, p.y - 161) < 7)) k *= 1 - s.dark * 0.42 + s.light * 0.2;
    }
    // casting seam round the back of the grip
    if (tag === "grip" && p.x < -40) k *= 1 + 0.13 * Math.exp(-((p.z - 0.9) ** 2) / 0.8) - 0.16 * Math.exp(-((p.z + 0.6) ** 2) / 0.8);
  }
  if (tag === "neck") {
    for (const y of [177, 182]) k *= 1 - 0.3 * Math.exp(-((p.y - y) ** 2) / 1.2) + 0.15 * Math.exp(-((p.y - y - 1.8) ** 2) / 1.2);
  }
  if (tag === "fitting") {
    const s = (p.x + 60) * -0.243 + (p.y - 22) * -0.970;
    if (s > 11 && s < 20) k *= 1 + 0.16 * Math.sin((s / 2.6) * TAU);
    k *= 1 - 0.28 * Math.exp(-((s - 10.5) ** 2) / 1.5);
    if (s > 21.5 && Math.hypot(p.x - (-60 - 0.243 * 22), p.z) < 3.2) k *= 0.55;
  }
  if (tag === "fluid knob" || tag === "fan knob") {
    const y0 = tag === "fluid knob" ? 145 : 167, x0 = tag === "fluid knob" ? -75 : -68;
    const r = Math.hypot(p.y - y0, p.z), a = Math.atan2(p.z, p.y - y0);
    if (Math.abs(n.x) < 0.5) {
      if (p.x < x0) k *= 1 + 0.17 * Math.sin(a * 20);
      else k *= 0.82;
      k *= 1 - 0.3 * Math.exp(-((p.x - x0) ** 2) / 1.5);
    } else {
      k *= 1 - 0.28 * Math.exp(-((r - (tag === "fluid knob" ? 7 : 5)) ** 2) / 1) + (r < 2.5 ? -0.25 : 0);
    }
  }
  if (tag === "aircap") {
    const r = Math.hypot(p.y - 152, p.z), a = Math.atan2(p.z, p.y - 152);
    if (p.x > 58 && p.x < 69) k *= 1 + 0.15 * Math.sin(a * 30);
    k *= 1 - 0.32 * Math.exp(-((p.x - 57) ** 2) / 1.5) - 0.3 * Math.exp(-((p.x - 70.5) ** 2) / 1.5);
    if (n.x > 0.9) {
      k *= 1 - 0.3 * Math.exp(-((r - 10) ** 2) / 1.6) + 0.14 * Math.exp(-((r - 12) ** 2) / 1.6);
      if (r < 5) k *= r < 2.2 ? 0.45 : 1.12;
    }
  }
  if (tag === "horn" && n.x > 0.9) k *= 1.06;
  if (tag === "horn" && Math.hypot(p.x - 85, p.z) < 2) k *= 0.6;

  if (tag === "lid") {
    const a = Math.atan2(p.z, p.x - CX);
    if (p.y > 268 && p.y < 285 && Math.abs(n.y) < 0.5) k *= 1 + 0.26 * Math.sin(a * 42);
    k *= 1 + 0.3 * Math.exp(-((p.y - 287.5) ** 2) / 1.5);
  }
  if (tag === "lidtop") {
    const r = Math.hypot(p.x - CX, p.z);
    k *= 1 + 0.3 * Math.exp(-((r - 42) ** 2) / 2) - 0.25 * Math.exp(-((r - 39) ** 2) / 2);
    const v = Math.hypot(p.x - CX - 24, p.z - 8);
    if (v < 7) k *= v < 2.5 ? 0.5 : 1.3;
  }

  c = shade(c, k);

  // inside of the lid, seen through the break: dim, with a skin of dried paint
  if (tag === "lid" && n.y < -0.9) {
    const r = Math.hypot(p.x - CX, p.z);
    if (r < 50) {
      c = shade(PLASTIC, 0.5 + noise(p, 9, 21) * 0.05);
      c = mix(c, BLUE, 0.6 * smooth(-4, 14, r - 28 + noise(p, 13, 22) * 12));
    }
  }

  if (tag === "cup") {
    // thin walls: a faint shadow of what has dried inside shows low down
    c = mix(c, rgb(0x6f6c65), 0.22 * smooth(228, 204, p.y + noise(p, 16, 4) * 7));
    c = shade(c, 1 - 0.1 * Math.exp(-((p.y - 261) ** 2) / 5)); // shade under the lid
    const a = Math.atan2(p.z, p.x - CX) / DEG;
    const s = sample(scaleMarks, 80 + (122 - a) * DEG * cupR(p.y) * 4, (268 - p.y) * 4);
    if (s) c = mix(c, rgb(0x4e4a40), s.dark * 0.8);
    const q = near(p, crack);
    const w = 1.25 * (1 - q.t * 0.85);
    c = mix(c, rgb(0x4b463b), smooth(w, w * 0.2, q.d + noise(p, 2.5, 6) * 0.5) * (1 - smooth(0.75, 1, q.t)) * 0.85);
  }
  if (tag === "break") c = shade(PLASTIC, 1.07 + noise(p, 3, 3) * 0.05);
  if (tag === "inside") {
    c = shade(PLASTIC, 0.78 + noise(p, 14, 5) * 0.04);
    // dried paint left in the bottom and along the side it has lain on
    const wet = Math.max(smooth(230, 208, p.y + noise(p, 13, 7) * 9), smooth(-16, -36, p.z + noise(p, 12, 8) * 9) * smooth(256, 232, p.y));
    c = mix(c, shade(BLUE, 0.88 + noise(p, 6, 9) * 0.1), wet * 0.9);
  }

  // a thin dried film all round the air cap
  if (tag === "aircap" || tag === "horn") {
    const r = Math.hypot(p.y - 152, p.z);
    const film = n.x > 0.9 && tag === "aircap" ? smooth(7, 15, r + noise(p, 7, 17) * 3) : smooth(60, 74, p.x + noise(p, 9, 18) * 4);
    c = mix(c, BLUE, film * (tag === "horn" ? 0.18 : 0.24));
  }
  if (["cup", "neck", "body", "aircap", "horn"].includes(tag)) {
    const q = near(p, run);
    const mm = q.t * q.len;
    // one smooth run: full under the lid, narrowing on the way down, a round drop where it stopped
    const w = (6.6 - 3.8 * smooth(0.05, 0.88, q.t) + noise(p, 16, 11) * 0.45) * (0.35 + 0.65 * smooth(0, 11, mm));
    const d = q.d + noise(p, 6, 12) * 0.35;
    const bead = smooth(7.2, 5.2, p.distanceTo(drop) + noise(p, 6, 13) * 0.3);
    const a = Math.max(smooth(w + 1, w - 1, d) * smooth(0, 8, mm), bead);
    const paint = shade(BLUE, 1 + noise(p, 11, 16) * 0.05 + 0.07 * smooth(5, 1, p.distanceTo(drop)));
    c = mix(c, paint, a * 0.95);
  }
  return c;
}

const canvas = document.createElement("canvas");
canvas.width = canvas.height = SIZE;
const g2 = canvas.getContext("2d");
const img = g2.createImageData(SIZE, SIZE);
for (let i = 0; i < img.data.length; i += 4) img.data.set([123, 121, 115, 255], i);
const done = new Uint8Array(SIZE * SIZE);
for (const pass of [0, 1]) {
  for (const c of charts) {
    for (const t of c.tris) {
      const [a, b, d] = t.px;
      const area = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-6) continue;
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], d[0]) - 2)), x1 = Math.min(SIZE - 1, Math.ceil(Math.max(a[0], b[0], d[0]) + 2));
      const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], d[1]) - 2)), y1 = Math.min(SIZE - 1, Math.ceil(Math.max(a[1], b[1], d[1]) + 2));
      const len = [Math.hypot(d[0] - b[0], d[1] - b[1]), Math.hypot(a[0] - d[0], a[1] - d[1]), Math.hypot(b[0] - a[0], b[1] - a[1])];
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const px = x + 0.5, py = y + 0.5;
          const l0 = ((b[0] - px) * (d[1] - py) - (d[0] - px) * (b[1] - py)) / area;
          const l1 = ((d[0] - px) * (a[1] - py) - (a[0] - px) * (d[1] - py)) / area;
          const l2 = 1 - l0 - l1;
          const edge = Math.min(l0 * Math.abs(area) / (len[0] || 1), l1 * Math.abs(area) / (len[1] || 1), l2 * Math.abs(area) / (len[2] || 1));
          const k = y * SIZE + x;
          if (pass === 0 ? edge < -0.3 : (edge < -2.5 || done[k])) continue;
          const p = V(
            t.p[0].x * l0 + t.p[1].x * l1 + t.p[2].x * l2,
            t.p[0].y * l0 + t.p[1].y * l1 + t.p[2].y * l2,
            t.p[0].z * l0 + t.p[1].z * l1 + t.p[2].z * l2);
          const col = colour(c.tag, p, t.n);
          const grain = 1 + (hash(x, y, 3) - 0.5) * 0.05 + (hash(x >> 1, y >> 1, 4) - 0.5) * 0.045;
          img.data.set([col[0] * grain, col[1] * grain, col[2] * grain, 255], k * 4);
          done[k] = 1;
        }
      }
    }
  }
}
g2.putImageData(img, 0, 0);
const map = new THREE.CanvasTexture(canvas);
map.colorSpace = THREE.SRGBColorSpace;
map.anisotropy = 8;

const materials = {
  alu: new THREE.MeshStandardMaterial({ name: "dull aluminium", map, roughness: 0.62, metalness: 0.35 }),
  plastic: new THREE.MeshStandardMaterial({ name: "old-paper plastic", map, roughness: 0.6, metalness: 0 }),
  black: new THREE.MeshStandardMaterial({ name: "black lid", map, roughness: 0.66, metalness: 0 }),
};

// ================= settle it on the ground =================
function geometryOf(list) {
  const parts = list.map((c) => {
    const pos = [], uv = [];
    for (const t of c.tris) {
      t.p.forEach((p, i) => {
        pos.push(p.x, p.y, p.z);
        uv.push(t.px[i][0] / SIZE, 1 - t.px[i][1] / SIZE);
      });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    return g;
  });
  const merged = mergeGeometries(parts);
  merged.computeVertexNormals();
  return merged;
}

export default function make() {
  const names = [...new Set(charts.map((c) => c.mesh))];
  const all = charts.flatMap((c) => c.tris.flatMap((t) => t.p));
  const lay = new THREE.Matrix4().makeRotationX(-Math.PI / 2); // cup to the back, painted side up
  const flat = all.map((p) => p.clone().applyMatrix4(lay));
  const com = V(-6, 146, 0).applyMatrix4(lay);
  // roll and pitch until the centre of weight is as low as it can get
  const height = (rx, rz) => {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz));
    const e = m.elements;
    let min = 1e9;
    for (const p of flat) min = Math.min(min, e[1] * p.x + e[5] * p.y + e[9] * p.z);
    return e[1] * com.x + e[5] * com.y + e[9] * com.z - min;
  };
  let rx = 0, rz = 0, best = height(0, 0);
  for (let step = 4 * DEG; step > 0.002 * DEG; step *= 0.6) {
    for (let moved = true, n = 0; moved && n < 60; n++) {
      moved = false;
      for (let a = 0; a < 16; a++) {
        const x = rx + Math.cos((a / 16) * TAU) * step, z = rz + Math.sin((a / 16) * TAU) * step;
        const h = height(x, z);
        if (h < best - 1e-7) { best = h; rx = x; rz = z; moved = true; }
      }
    }
  }
  const pose = new THREE.Matrix4().makeRotationY(-15 * DEG)
    .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz)))
    .multiply(lay);
  const box = new THREE.Box3().setFromPoints(all.map((p) => p.clone().applyMatrix4(pose)));
  const mid = box.getCenter(V());
  const place = new THREE.Matrix4().makeScale(0.001, 0.001, 0.001)
    .multiply(new THREE.Matrix4().makeTranslation(-mid.x, -box.min.y, -mid.z))
    .multiply(pose);

  const group = new THREE.Group();
  group.name = "spray gun";
  for (const name of names) {
    let geo = geometryOf(charts.filter((c) => c.mesh === name));
    geo.applyMatrix4(place);
    const crease = name === "body" || name === "cup" ? 50 : name === "air fitting" ? 40 : name === "trigger" ? 42 : 40;
    geo = toCreasedNormals(geo, crease * DEG);
    const material = name === "cup" ? materials.plastic : name === "lid" ? materials.black : materials.alu;
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = name;
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}
