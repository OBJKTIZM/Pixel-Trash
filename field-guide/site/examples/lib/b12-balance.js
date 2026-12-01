/* Weight of a spray can, worked out from the model's own shape and a few assumed numbers, and how it tips and rolls.
   Axes of the can: y up its middle, +x the way it is pushed. Lengths in metres, mass in kg. */
import * as THREE from "three";

export const ASSUMED = { wall: 0.0002, steel: 7850, plasticWall: 0.0014, plastic: 1050, liquid: 800, fill: 0.6, dried: 0.08, driedDensity: 1400 };
const G = 9.81;

// Mass, middle and spin inertia about the can's own axis, of the empty shell: each triangle's area times an assumed wall.
export function measureCan(group) {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), out = { mass: 0, y: 0, spin: 0 }, rings = new Map();
  let base = 0, top = 0, wide = 0;
  group.updateMatrixWorld(true);
  group.traverse((o) => {
    if (!o.isMesh) return;
    const p = o.geometry.attributes.position, ix = o.geometry.index, plastic = o.material.name === "plastic", k = plastic ? ASSUMED.plasticWall * ASSUMED.plastic : ASSUMED.wall * ASSUMED.steel;
    for (let i = 0; i < ix.count; i += 3) {
      [a, b, c].forEach((v, j) => v.fromBufferAttribute(p, ix.getX(i + j)).applyMatrix4(o.matrixWorld));
      const area = n.subVectors(b, a).cross(c.clone().sub(a)).length() / 2, m = area * k, y = (a.y + b.y + c.y) / 3, x = (a.x + b.x + c.x) / 3, z = (a.z + b.z + c.z) / 3;
      out.mass += m; out.y += m * y; out.spin += m * (x * x + z * z);
    }
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      const r = Math.hypot(a.x, a.z), key = Math.round(a.y * 500);
      top = Math.max(top, a.y);
      wide = Math.max(wide, r);
      if (a.y < 0.001) base = Math.max(base, a.x);
      if (!plastic) rings.set(key, Math.max(rings.get(key) ?? 0, r));
    }
  });
  out.y /= out.mass;
  // Room inside the steel: slices between the rings of vertices
  const list = [...rings].map(([k, r]) => [k / 500, r - ASSUMED.wall]).sort((p, q) => p[0] - q[0]);
  let room = 0;
  for (let i = 1; i < list.length; i++) { const [y0, r0] = list[i - 1], [y1, r1] = list[i]; room += (Math.PI * (y1 - y0) * (r0 * r0 + r0 * r1 + r1 * r1)) / 3; }
  return { shell: out, base, top, wide, room, inner: wide - ASSUMED.wall };
}

/* The four cans. Each has mass, spin (inertia about the axis) and at(tilt): where the middle of its weight is, in the can's own axes. */
export function makeCans(m) {
  const { shell, inner } = m, liquid = m.room * ASSUMED.fill * ASSUMED.liquid, deep = (m.room * ASSUMED.fill) / (Math.PI * inner * inner), full = shell.mass + liquid;
  // Dried paint: a strip that set along one side while the can lay there. Its cross section is a circle segment.
  const length = m.top * 0.72, area = ASSUMED.dried / ASSUMED.driedDensity / length;
  let lo = 0, hi = Math.PI;
  const seg = (h) => (inner * inner * (h - Math.sin(h))) / 2;
  for (let i = 0; i < 50; i++) { const h = (lo + hi) / 2; if (seg(h) < area) lo = h; else hi = h; }
  const half = lo / 2, cx = (4 * inner * Math.sin(half) ** 3) / (3 * (lo - Math.sin(lo))), chord = inner * Math.cos(half), yMid = 0.006 + length / 2;
  const driedMass = shell.mass + ASSUMED.dried;
  return [
    { key: "full", title: "Full", mass: full, spin: shell.spin, deep, at: (t) => { const k = Math.tan(Math.min(t, 1.2)); return { x: (liquid * ((inner * inner * k) / (4 * deep))) / full, y: (shell.mass * shell.y + liquid * (deep / 2 + (inner * inner * k * k) / (8 * deep))) / full }; } },
    { key: "empty", title: "Empty", mass: shell.mass, spin: shell.spin, at: () => ({ x: 0, y: shell.y }) },
    { key: "dried", title: "Dried out on one side", mass: driedMass, spin: shell.spin + ASSUMED.dried * (cx * cx + 0.00004), strip: { half, chord, length }, at: () => ({ x: (ASSUMED.dried * cx) / driedMass, y: (shell.mass * shell.y + ASSUMED.dried * yMid) / driedMass }) },
    { key: "middle", title: "Centered mass", mass: full, spin: (full * m.wide * m.wide) / 2, at: () => ({ x: 0, y: m.top / 2 }) },
  ];
}
// Turning effect of weight about the edge it leans on, per unit of weight: positive rights the can.
const righting = (can, base, t) => { const { x, y } = can.at(t); return (base - x) * Math.cos(t) - y * Math.sin(t); };
export function tippingAngle(can, base) {
  let lo = 0, hi = 1.4;
  for (let i = 0; i < 50; i++) { const t = (lo + hi) / 2; if (righting(can, base, t) > 0) lo = t; else hi = t; }
  return lo;
}
export const COARSE = 1 / 240;
/* Let go at an angle: tilt over time, 60 values a second. Rocks back with part of its speed lost at each landing, or falls flat.
   Inertia about the edge is taken as a rod's: mass times (height squared / 3 + base squared). */
export function letGo(can, m, from) {
  let t = from, w = 0, side = 1, time = 0;
  const out = [from], lie = Math.PI / 2, k = (m.top * m.top) / 3 + m.base * m.base;
  for (let n = 1; n < 1600; n++) {
    const a = (-G * righting(can, m.base, Math.abs(t))) / k;         // same on both edges, as a simplification for the rocking only
    w += a * COARSE; t += w * COARSE; time += COARSE;
    if (t < 0) { t = -t * 0.4; w = -w * 0.4; side = -side; }
    if (t >= lie) { t = lie; if (n % 4) out.push(lie); out.push(lie); break; }
    if (n % 4 === 0) out.push(t * side);
    if (t < 0.004 && Math.abs(w) < 0.06 && n > 30) { out.push(0); break; }
  }
  return out;
}

/* Rolling down a slope without slipping. offset: how far the weight is from the axis.
   psi: the weight's direction, measured from straight out of the slope, turning downhill. Lying still needs R sin(slope) + offset sin(psi + slope) = 0. */
export function holdAngle(offset, R, slope) {
  const s = (R * Math.sin(slope)) / offset;
  return offset > 1e-9 && s <= 1 ? Math.PI + Math.asin(s) - slope : null;
}
export const holdSlope = (offset, R) => Math.asin(Math.min(1, offset / R));
export function rollDown(can, R, slope, length, seconds = 5) {
  const e = can.at(0).x, m = can.mass, still = holdAngle(e, R, slope), start = still ?? Math.PI - slope;
  if (still !== null) return { held: true, start, path: [start], time: null };
  let p = start, w = 0, t = 0;
  const path = [p];
  for (let n = 1; t < seconds; n++) {
    const M = can.spin + m * (R * R + e * e + 2 * R * e * Math.cos(p)), d = -2 * m * R * e * Math.sin(p);
    const a = (m * G * (R * Math.sin(slope) + e * Math.sin(p + slope)) - 0.5 * d * w * w) / M;
    w += a * COARSE; p += w * COARSE; t += COARSE;
    if (n % 4 === 0) path.push(p);
    if ((p - start) * R >= length) { path.push(p); return { held: false, start, path, time: t }; }
    if (Math.abs(w) < 1e-9 && n > 10) break;
  }
  return { held: false, start, path, time: null };
}
