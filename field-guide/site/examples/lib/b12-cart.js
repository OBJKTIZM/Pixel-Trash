/* The shopping trolley, stood back on its wheels, and three collision shapes for it.

   loadCart()   { group, points, box, proxies: { box, hull, boxes } }
     group      as loaded, turned upright, wheels at y = 0. Shared: take copies, don't dispose
     proxies    each { parts: [points, ...], hulls: [hull, ...] }
   The model has three wheels: one is missing. Their centers give the floor it once stood on. */
import * as THREE from "three";
import { loadModel } from "../../app/viewer.js";
import { hullOf } from "./b12-hull.js";
import { pointsOf } from "./b12-items.js";
import { once } from "./b12-kit.js";

// Wheel centers in the model as it lies: both rear wheels, then the front one that is left.
const WHEELS = [[-0.428, 0.45, -0.416], [-0.428, -0.029, -0.448], [0.392, 0.043, -0.478]];

function upright() {
  const [a, b, c] = WHEELS.map((p) => new THREE.Vector3(...p)), up = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  if (up.dot(a) > 0) up.negate();                  // toward the middle of the model
  const side = a.clone().sub(b).normalize();
  return new THREE.Matrix4().makeBasis(side, up, side.clone().cross(up)).invert();
}
// The smallest box around some points, along three given directions.
function boxAround(points, x, y, pad = 0) {
  const X = new THREE.Vector3(...x).normalize(), Z = X.clone().cross(new THREE.Vector3(...y)).normalize(), Y = Z.clone().cross(X), axes = [X, Y, Z], v = new THREE.Vector3();
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const p of points) axes.forEach((a, k) => { const d = v.set(...p).dot(a); lo[k] = Math.min(lo[k], d); hi[k] = Math.max(hi[k], d); });
  for (let k = 0; k < 3; k++) if (hi[k] - lo[k] < pad) { const m = (hi[k] + lo[k]) / 2; lo[k] = m - pad / 2; hi[k] = m + pad / 2; }
  return [0, 1].flatMap((i) => [0, 1].flatMap((j) => [0, 1].map((k) => new THREE.Vector3().addScaledVector(X, [lo, hi][i][0]).addScaledVector(Y, [lo, hi][j][1]).addScaledVector(Z, [lo, hi][k][2]).toArray())));
}
const dir = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];

function boxes(points) {
  // The basket's eight corners: lowest and highest wires at each end
  const near = (z0, z1, y0, y1) => points.filter((p) => p[2] >= z0 && p[2] <= z1 && p[1] >= y0 && p[1] <= y1);
  const widest = (list) => Math.max(...list.map((p) => Math.abs(p[0])));
  const bf = [widest(near(0.4, 0.47, 0.5, 0.55)), 0.53, 0.44], bb = [widest(near(-0.4, -0.34, 0.49, 0.52)), 0.498, -0.376], tf = [widest(near(0.47, 0.52, 0.86, 0.93)), 0.9, 0.504], tb = [widest(near(-0.45, -0.4, 0.93, 0.99)), 0.965, -0.435];
  const L = (p) => [-p[0], p[1], p[2]];
  const by = (a, b, c, reach) => { const n = new THREE.Vector3(...dir(a, b)).cross(new THREE.Vector3(...dir(a, c))).normalize(), o = n.dot(new THREE.Vector3(...a)); return points.filter((p) => p[1] > 0.485 && p[1] < 0.985 && Math.abs(n.x * p[0] + n.y * p[1] + n.z * p[2] - o) < reach); };
  const parts = [
    boxAround(by(bb, bf, L(bb), 0.016), dir(bb, bf), [1, 0, 0], 0.016),          // floor
    boxAround(by(bb, bf, tb, 0.02).filter((p) => p[0] > 0.1), dir(bb, bf), dir(bb, tb), 0.016),
    boxAround(by(L(bb), L(bf), L(tb), 0.02).filter((p) => p[0] < -0.1), dir(L(bb), L(bf)), dir(L(bb), L(tb)), 0.016),
    boxAround(by(bf, L(bf), tf, 0.016), [1, 0, 0], dir(bf, tf), 0.016),          // front
    boxAround(by(bb, L(bb), tb, 0.02), [1, 0, 0], dir(bb, tb), 0.016),           // back
    boxAround(points.filter((p) => p[1] > 0.99), [1, 0, 0], [0, 1, 0]),          // handle
    boxAround(points.filter((p) => p[1] < 0.15), [1, 0, 0], [0, 1, 0]),          // wheels and lower frame
  ];
  const legs = (z0, z1, sign) => points.filter((p) => p[1] > 0.1 && p[1] < 0.53 && p[2] > z0 && p[2] < z1 && p[0] * sign > 0);
  for (const s of [1, -1]) parts.push(boxAround(legs(0.28, 0.34, s), [1, 0, 0], [0, 1, 0]));
  return parts;
}

export const loadCart = once(async () => {
  const model = await loadModel(new URL("../../../assets/extra/shopping-trolley.glb", import.meta.url).href), group = new THREE.Group();
  model.applyMatrix4(upright());
  group.add(model);
  const box = new THREE.Box3().setFromObject(group, true), c = box.getCenter(new THREE.Vector3());
  model.position.add(new THREE.Vector3(-c.x, -box.min.y, -c.z));
  model.updateMatrixWorld(true);
  group.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
  const raw = pointsOf(group), shift = raw.map((p) => [...p]);
  box.setFromObject(group, true);
  // The box builder was measured with the wheels' middle at z = 0.006 and is symmetric in x.
  const dz = 0.006, local = shift.map((p) => [p[0], p[1], p[2] + dz]);
  const parts = boxes(local).map((l) => l.map((p) => [p[0], p[1], p[2] - dz]));
  const corners = [0, 1].flatMap((i) => [0, 1].flatMap((j) => [0, 1].map((k) => [[box.min, box.max][i].x, [box.min, box.max][j].y, [box.min, box.max][k].z])));
  const make = (list) => ({ parts: list, hulls: list.map((p) => hullOf(p, { flat: 0.5 })) });
  // Triangles of the real mesh, for measuring distances
  const tris = [], v = new THREE.Vector3();
  group.traverse((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position, ix = o.geometry.index; for (let i = 0; i < ix.count; i++) tris.push(...v.fromBufferAttribute(p, ix.getX(i)).applyMatrix4(o.matrixWorld).toArray()); });
  return { group, points: raw, box, tris: Float32Array.from(tris), proxies: { box: make([corners]), hull: make([raw]), boxes: make(parts) } };
});

/* A shape's skin cut into small triangles: { points: 9 numbers each, centers, areas }. */
export function tessellate(hulls, size = 0.045) {
  const out = [], centers = [], areas = [];
  const cut = (a, b, c) => {
    const d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), l = [d(a, b), d(b, c), d(c, a)], m = Math.max(...l);
    if (m > size) {
      const k = l.indexOf(m), [p, q, r] = [[a, b, c], [b, c, a], [c, a, b]][k], h = [0, 1, 2].map((i) => (p[i] + q[i]) / 2);
      cut(p, h, r); cut(h, q, r);
      return;
    }
    const u = [0, 1, 2].map((i) => b[i] - a[i]), w = [0, 1, 2].map((i) => c[i] - a[i]);
    const area = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
    if (area < 1e-10) return;
    out.push(...a, ...b, ...c); centers.push(...[0, 1, 2].map((i) => (a[i] + b[i] + c[i]) / 3)); areas.push(area);
  };
  for (const h of hulls) for (const { loop } of h.faces) for (let i = 2; i < loop.length; i++) cut(h.verts[loop[0]], h.verts[loop[i - 1]], h.verts[loop[i]]);
  return { points: Float32Array.from(out), centers: Float32Array.from(centers), areas: Float32Array.from(areas) };
}
