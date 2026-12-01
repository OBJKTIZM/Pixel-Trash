/* Two containers with a known inside: a wheeled bin and an open carton. Metres, base at y = 0, front toward +z.

   buildContainer("bin" | "carton")  { group, inner, rim, opening, walls, volume, area, mouth }
     inner    the inside as rings of points, lowest first. The last ring is the opening
     walls    convex slabs for the simulation
     volume   of the inside up to the opening, from its own polygons, in cubic metres
     area     of the opening, in square metres. mouth: its width and depth */
import * as THREE from "three";
import { Paint, finish, plain, tube } from "./b04-kit.js";
import { rng } from "./pilotb-booth.js";
import { once } from "./b12-kit.js";

// A rounded rectangle as a ring of points at height y, counterclockwise seen from above, starting in the middle of the back.
function ring(y, hw, back, front, r, n = 3) {
  const out = [], corners = [[hw - r, back + r, -90], [hw - r, front - r, 0], [-hw + r, front - r, 90], [-hw + r, back + r, 180]];
  out.push([0, y, back]);
  corners.forEach(([x, z, a0], k) => {
    for (let i = 0; i <= n; i++) { const a = ((a0 + (90 * i) / n) * Math.PI) / 180; out.push([x + Math.cos(a) * r, y, z + Math.sin(a) * r]); }
    if (k === 0) out.push([hw, y, (back + front) / 2]);
    if (k === 1) out.push([0, y, front]);
    if (k === 2) out.push([-hw, y, (back + front) / 2]);
  });
  return out;
}
/* Skins rings together. crisp: ring numbers where the surface breaks. cap: "bottom" closes the first ring, "top" the last.
   u goes once around from the middle of the back, v by height along the skin. */
function loft(rings, { crisp = [], bottom = false, top = false, inside = false } = {}) {
  const pos = [], uv = [], keys = [], index = [], n = rings[0].length;
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const around = [0];
  for (let i = 1; i <= n; i++) around.push(around[i - 1] + dist(rings.at(-1)[i - 1], rings.at(-1)[i % n]));
  let run = 0, s = 0;
  const total = rings.reduce((t, r, i) => t + (i ? dist(r[0], rings[i - 1][0]) : 0), 0);
  const row = (r) => { const first = pos.length / 3; for (let i = 0; i <= n; i++) { pos.push(...r[i % n]); uv.push(1 - around[i] / around[n], s / total); keys.push(`${run}:${rings.indexOf(r)}:${i % n}`); } return first; };
  let last = null;
  rings.forEach((r, j) => {
    if (j) s += dist(r[0], rings[j - 1][0]);
    const id = row(r);
    if (last !== null) for (let i = 0; i < n; i++) { const [a, b, c, d] = [last + i, last + i + 1, id + i + 1, id + i]; index.push(...(inside ? [a, b, c, a, c, d] : [a, c, b, a, d, c])); }
    last = id;
    if (crisp.includes(j) && j < rings.length - 1) { run++; last = row(r); }
  });
  for (const [on, r, up] of [[bottom, rings[0], inside], [top, rings.at(-1), !inside]]) {
    if (!on) continue;
    const first = pos.length / 3;
    r.forEach((p) => { pos.push(...p); uv.push(0.5 + p[0], 0.02); keys.push(`cap${up}`); });
    for (let i = 1; i + 1 < n; i++) index.push(...(up ? [first, first + i + 1, first + i] : [first, first + i, first + i + 1]));
  }
  return finish(pos, uv, keys, index);
}
// Signed volume and the area of the top ring, from the same polygons that are drawn.
function measure(rings) {
  const tri = (a, b, c) => (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6, n = rings[0].length;
  let v = 0, area = 0;
  for (let j = 1; j < rings.length; j++) for (let i = 0; i < n; i++) { const [a, b, c, d] = [rings[j - 1][i], rings[j - 1][(i + 1) % n], rings[j][(i + 1) % n], rings[j][i]]; v += tri(a, c, b) + tri(a, d, c); }
  const lo = rings[0], hi = rings.at(-1);
  for (let i = 1; i + 1 < n; i++) { v += tri(lo[0], lo[i], lo[i + 1]); v += tri(hi[0], hi[i + 1], hi[i]); area += ((hi[i][0] - hi[0][0]) * (hi[i + 1][2] - hi[0][2]) - (hi[i + 1][0] - hi[0][0]) * (hi[i][2] - hi[0][2])) / 2; }
  return { volume: Math.abs(v), area: Math.abs(area) };
}
function wallsOf(rings, floorY, thick) {
  const lo = rings[0], hi = rings.at(-1), n = lo.length, out = [];
  const push = (p, k, y) => [p[0] * k, y ?? p[1], p[2] * k];
  for (let i = 0; i < n; i++) {
    const a = i, b = (i + 1) % n, q = [lo[a], lo[b], hi[b], hi[a]];
    if (Math.hypot(hi[a][0] - hi[b][0], hi[a][2] - hi[b][2]) < 0.004) continue;
    out.push([...q, ...q.map((p) => push(p, thick))]);
  }
  const hw = Math.max(...lo.map((p) => Math.abs(p[0]))) + 0.1, hz = Math.max(...lo.map((p) => Math.abs(p[2]))) + 0.1;
  out.push([[-hw, floorY, -hz], [hw, floorY, -hz], [hw, floorY, hz], [-hw, floorY, hz], [-hw, floorY - 0.3, -hz], [hw, floorY - 0.3, -hz], [hw, floorY - 0.3, hz], [-hw, floorY - 0.3, hz]]);
  return out;
}

/* ---------- Wheeled bin ---------- */
const binPaint = once(() => {
  const P = new Paint(1024, 1024), r = rng(5), c = P.c;
  P.rect(0, 0, 1024, 1024, "#35503f", 0.62);
  for (let i = 0; i < 9000; i++) P.path((k) => k.rect(r() * 1024, r() * 1024, 1 + r() * 2, 1 + r() * 2), `rgba(${r() > 0.5 ? "14,24,18" : "130,158,138"},${r() * 0.12})`);
  // The front is in the middle: stenciled number, sticker, scuffs
  c.save();
  P.text("47", 512, 560, 150, 220, "rgba(236,232,216,.9)", { weight: 900 });
  P.rect(440, 660, 144, 74, "#d9cf9a", 0.7); P.text("HOUSEHOLD", 512, 684, 22, 130, "#2a2a22"); P.text("NO HOT ASHES", 512, 712, 18, 130, "#8a2418");
  P.text("ASHBY FOLD WASTE", 512, 420, 30, 250, "rgba(200,214,204,.35)", { weight: 800 });
  c.restore();
  for (let i = 0; i < 26; i++) { const x = r() * 1024, y = 300 + r() * 700, g = c.createLinearGradient(x, y, x, y + 90 + r() * 220); g.addColorStop(0, "rgba(22,18,12,.22)"); g.addColorStop(1, "rgba(22,18,12,0)"); c.fillStyle = g; c.fillRect(x, y, 3 + r() * 16, 320); }
  P.shade(0, 1024, 1024, 760, 0.55);
  P.wear(r, 2.2);
  return P;
});
function bin() {
  const g = new THREE.Group(), add = (geo, mat, name) => { const m = Object.assign(new THREE.Mesh(geo, mat), { name }); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const R = (y, t, inset = 0) => ring(y, 0.168 + 0.067 * t - inset, -0.165 - 0.09 * t + inset, 0.19 + 0.062 * t - inset, 0.05 - inset * 0.6);
  const at = (y) => y / 0.86, body = binPaint().material();
  add(loft([ring(0.0, 0.15, -0.145, 0.172, 0.045), R(0.025, at(0.025)), R(0.3, at(0.3)), R(0.6, at(0.6)), R(0.825, at(0.825)), R(0.83, at(0.83), -0.024), R(0.872, at(0.872), -0.028), R(0.88, at(0.88), -0.024), R(0.88, at(0.86), 0.005)], { crisp: [1, 4, 5, 6, 7], bottom: true }), body, "shell");
  const inner = [R(0.04, at(0.04), 0.006), R(0.3, at(0.3), 0.006), R(0.6, at(0.6), 0.006), R(0.88, at(0.86), 0.005)];
  const inMat = plain("#2c4234", 0.75, 0, rng(8));
  add(loft(inner, { inside: true, bottom: true }), inMat, "inside");
  // Raised panels and ribs on the outside
  const dark = plain("#2d4537", 0.62, 0, rng(3));
  for (const s of [-1, 1]) for (const z of [-0.1, 0.02, 0.14]) {
    const b = new THREE.BoxGeometry(0.012, 0.6, 0.02); b.rotateZ(-s * 0.078); b.translate(s * 0.206, 0.46, z);
    add(b, dark, "rib");
  }
  const lip = new THREE.BoxGeometry(0.3, 0.03, 0.03); lip.translate(0, 0.838, 0.285); add(lip, dark, "grip");
  // Wheels, axle, handle
  const black = plain("#1d1e20", 0.85, 0, rng(4)), hub = plain("#3c3f42", 0.6, 0, rng(6)), steel = plain("#8c9094", 0.4, 0.8, rng(7));
  const wheelProfile = [[0.035, -0.024], [0.084, -0.024], [0.096, -0.017], [0.1, -0.008], [0.1, 0.008], [0.096, 0.017], [0.084, 0.024], [0.035, 0.024]].map(([r, y]) => new THREE.Vector2(r, y));
  for (const s of [-1, 1]) {
    const w = new THREE.LatheGeometry(wheelProfile, 24).rotateZ(Math.PI / 2).translate(s * 0.232, 0.1, -0.222); add(w, black, "tire");
    const h = new THREE.CylinderGeometry(0.062, 0.062, 0.034, 16).rotateZ(Math.PI / 2).translate(s * 0.232, 0.1, -0.222); add(h, hub, "hub");
    const bracket = new THREE.BoxGeometry(0.05, 0.12, 0.09).translate(s * 0.13, 0.11, -0.195); add(bracket, dark, "bracket");
    const arm = new THREE.BoxGeometry(0.03, 0.05, 0.08).translate(s * 0.17, 0.875, -0.31); add(arm, dark, "arm");
  }
  add(new THREE.CylinderGeometry(0.011, 0.011, 0.45, 10).rotateZ(Math.PI / 2).translate(0, 0.1, -0.222), steel, "axle");
  add(new THREE.CylinderGeometry(0.014, 0.014, 0.37, 12).rotateZ(Math.PI / 2).translate(0, 0.885, -0.345), black, "handle");
  // Lid, hanging open behind
  const lid = new THREE.Group(), lidMat = plain("#2a2d2c", 0.6, 0, rng(9)), L = (y, k) => ring(y, 0.262 - k, 0.0 + k, 0.56 - k, 0.06);
  const top = new THREE.Mesh(loft([L(0, 0), L(0.028, 0.004), L(0.05, 0.05), L(0.058, 0.14)], { top: true, crisp: [1] }), lidMat), under = new THREE.Mesh(loft([L(0, 0.006), L(0.022, 0.01), L(0.044, 0.054), L(0.052, 0.142)], { top: true, inside: true }), lidMat);
  for (const m of [top, under]) { m.castShadow = m.receiveShadow = true; lid.add(m); }
  lid.position.set(0, 0.885, -0.362); lid.rotation.x = 1.76;
  g.add(lid);
  return { group: g, inner, walls: wallsOf(inner, 0.04, 1.13), title: "Wheeled bin" };
}

/* ---------- Carton ---------- */
const cardPaint = once(() => {
  const P = new Paint(1024, 512), r = rng(12), c = P.c;
  P.rect(0, 0, 1024, 512, "#b48a58", 0.92);
  for (let i = 0; i < 1024; i += 5) P.rect(i, 0, 2, 512, `rgba(96,62,28,${0.05 + r() * 0.06})`);
  for (let i = 0; i < 2600; i++) P.rect(r() * 1024, r() * 512, 1 + r() * 6, 1, `rgba(${r() > 0.5 ? "84,52,22" : "222,188,140"},${r() * 0.25})`);
  P.text("HOBBENFELD", 512, 400, 60, 280, "rgba(52,34,16,.82)", { weight: 900 }); P.text("24 x 400 g", 512, 456, 30, 160, "rgba(52,34,16,.75)");
  P.path((k) => { k.moveTo(700, 350); k.lineTo(700, 270); k.lineTo(684, 270); k.lineTo(712, 226); k.lineTo(740, 270); k.lineTo(724, 270); k.lineTo(724, 350); }, "rgba(52,34,16,.75)");
  P.shade(0, 512, 1024, 420, 0.4); P.wear(r, 1.5);
  return P;
});
function carton() {
  const g = new THREE.Group(), mat = cardPaint().material(), inMat = plain("#a27b4e", 0.95, 0, rng(14)), W = 0.29, D = 0.19, H = 0.38, T = 0.005;
  const add = (geo, m, name) => { const o = Object.assign(new THREE.Mesh(geo, m), { name }); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const R = (y, k) => ring(y, W - k, -D + k, D - k, 0.004, 1);
  add(loft([R(0, 0), R(H, 0), R(H, T)], { crisp: [1], bottom: true }), mat, "shell");
  const inner = [R(T, T), R(H / 2, T), R(H, T)];
  add(loft(inner, { inside: true, bottom: true }), inMat, "inside");
  const flaps = [];
  const flap = (w, d, x, z, ry, tilt) => { const o = add(new THREE.BoxGeometry(w, T, d).translate(0, 0, d / 2), inMat, "flap"); o.position.set(x, H, z); o.rotation.set(0, ry, 0); o.rotateX(tilt); o.updateMatrix(); flaps.push([-1, 1].flatMap((i) => [-1, 1].flatMap((j) => [0, 1].map((k) => new THREE.Vector3((i * w) / 2, (j * T) / 2, k * d).applyMatrix4(o.matrix).toArray())))); };
  flap(2 * W - 0.01, 0.185, 0, D, 0, 0.75); flap(2 * W - 0.01, 0.185, 0, -D, Math.PI, 0.55); flap(2 * D - 0.01, 0.185, W, 0, Math.PI / 2, 0.95); flap(2 * D - 0.01, 0.185, -W, 0, -Math.PI / 2, 0.62);
  return { group: g, inner, walls: [...wallsOf(inner, T, 1.05), ...flaps], title: "Carton" };
}
export function buildContainer(name) {
  const c = name === "bin" ? bin() : carton(), m = measure(c.inner), top = c.inner.at(-1), xs = top.map((p) => p[0]), zs = top.map((p) => p[2]);
  c.group.updateMatrixWorld(true);
  return { ...c, ...m, name, opening: top, rim: top[0][1], mouth: [Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)], middle: [(Math.max(...xs) + Math.min(...xs)) / 2, (Math.max(...zs) + Math.min(...zs)) / 2] };
}

/* ---------- Does it go in? ---------- */
function flatHull(points) {
  const p = points.map((q) => [q[0], q[1]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => { const h = []; for (const q of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 1e-12) h.pop(); h.push(q); } h.pop(); return h; };
  return [...half(p), ...half(p.reverse())];
}
/* Turns an object many ways and drops its shadow straight down onto the opening. Answers the turn whose shadow fits best:
   size is how large the shadow is compared with the opening (over 1: it doesn't fit), need the shadow's width and depth. */
export function tryOpening(points, c, { ways = 260, turns = 18 } = {}) {
  const poly = c.opening.map((p) => [p[0] - c.middle[0], p[2] - c.middle[1]]), [W, D] = c.mouth, edges = [];
  for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue; const n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], s = n[0] * a[0] + n[1] * a[1] > 0 ? 1 : -1; edges.push([n[0] * s, n[1] * s, Math.abs(n[0] * a[0] + n[1] * a[1])]); }
  let best = null, tested = 0;
  const z = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), spin = new THREE.Quaternion(), v = new THREE.Vector3();
  for (let i = 0; i < ways; i++) {
    const y = 1 - i / ways, r = Math.sqrt(1 - y * y), t = i * 2.399963;      // half of all directions
    q.setFromUnitVectors(v.set(Math.cos(t) * r, y, Math.sin(t) * r).clone(), z);
    const shadow = flatHull(points.map((p) => { v.fromArray(p).applyQuaternion(q); return [v.x, v.z]; }));
    for (let k = 0; k < turns; k++) {
      const a = (k / turns) * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
      let x0 = 9, x1 = -9, z0 = 9, z1 = -9;
      const s = shadow.map(([x, w]) => { const X = x * ca + w * sa, Z = -x * sa + w * ca; x0 = Math.min(x0, X); x1 = Math.max(x1, X); z0 = Math.min(z0, Z); z1 = Math.max(z1, Z); return [X, Z]; });
      tested++;
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, size = Math.max(...edges.map(([nx, nz, d]) => Math.max(...s.map((p) => nx * (p[0] - mx) + nz * (p[1] - mz))) / d));
      if (!best || size < best.size) best = { size, need: [x1 - x0, z1 - z0], shadow: s.map((p) => [p[0] - mx, p[1] - mz]), mid: [mx, mz], turn: spin.setFromAxisAngle(z, a).clone().multiply(q).toArray() };
    }
  }
  return { ...best, tested, mouth: [W, D] };
}
