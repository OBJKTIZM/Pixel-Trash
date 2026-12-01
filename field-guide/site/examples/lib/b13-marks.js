/* Marks drawn on a model to show where a check fails: bars along edges, colored faces, normals, the pivot and a size box. */
import * as THREE from "three";
import { V } from "./b13-view.js";

const RED = 0xff2d1a, GREEN = 0x1fae6b, BLUE = 0x3f6bff;
const flat = (color, opacity = 1, top = false) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthTest: !top, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });

// Thin bars between pairs of points, drawn over the model with a faint copy where it hides them.
export function bars(list, r, color = RED, faint = 0.3) {
  const group = new THREE.Group(), g = new THREE.BoxGeometry(1, 1, 1), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), d = V();
  for (const [material, order] of [[flat(color, faint, true), 5], [flat(color), 6]]) {
    const mesh = new THREE.InstancedMesh(g, material, list.length);
    list.forEach(([a, b], i) => {
      d.subVectors(b, a);
      const l = d.length() || 1e-9;
      m.compose(V().addVectors(a, b).multiplyScalar(0.5), q.setFromUnitVectors(up, d.divideScalar(l)), V(r, l + r, r));
      mesh.setMatrixAt(i, m);
    });
    mesh.renderOrder = order;
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return group;
}
export function faces({ pos, index }, list, color = RED) {
  const p = new Float32Array(list.length * 9);
  list.forEach((t, k) => { for (let i = 0; i < 9; i++) p[k * 9 + i] = pos[index[t * 3 + Math.floor(i / 3)] * 3 + (i % 3)]; });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  const group = new THREE.Group();
  for (const [material, order] of [[flat(color, 0.22, true), 5], [Object.assign(flat(color, 0.95), { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 6]]) { const m = new THREE.Mesh(g, material); m.renderOrder = order; group.add(m); }
  return group;
}
export function pin(radius, color) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 10), flat(color, 1, true));
  m.renderOrder = 9;
  return m;
}
// Grid on the ground at y = 0, with the origin's axes.
export function grid(step, count, color = 0x8a8d90) {
  const p = [], s = (count / 2) * step;
  for (let i = 0; i <= count; i++) p.push(-s, 0, -s + i * step, s, 0, -s + i * step, -s + i * step, 0, -s, -s + i * step, 0, s);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55 }));
}
const boxEdges = ({ lo, hi }) => {
  const c = (n) => V(n & 1 ? hi[0] : lo[0], n & 2 ? hi[1] : lo[1], n & 4 ? hi[2] : lo[2]), out = [];
  for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) if (!(a & bit)) out.push([c(a), c(a | bit)]);
  return out;
};

// What to draw for one check result on one model.
export function marksFor(check, run) {
  const { pos, nrm, index } = run.joined, at = (i) => V(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]), reach = Math.hypot(...run.box.size), r = reach * 0.0035, group = new THREE.Group(), color = check.pass ? GREEN : RED;
  if (check.id === "budget") {
    const seen = new Set(), list = [];
    for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) { const a = index[i + k], b = index[i + (k + 1) % 3], key = a < b ? `${a},${b}` : `${b},${a}`; if (!seen.has(key)) { seen.add(key); list.push([at(a), at(b)]); } }
    const g = new THREE.BufferGeometry().setFromPoints(list.flat()), m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1 }));
    group.add(m);
  }
  if (check.id === "scale") group.add(bars(boxEdges(run.box), r, color));
  if (check.id === "pivot") {
    const { lo, hi } = run.box, mid = V((lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2), o = V();
    group.add(bars([[V(-reach * 0.12), V(reach * 0.12)], [V(0, 0, -reach * 0.12), V(0, 0, reach * 0.12)], [o, V(0, reach * 0.16, 0)]], r * 1.2, BLUE));
    if (mid.length() > 0.0005) group.add(bars([[o, mid]], r * 1.6, color));
    const base = [V(lo[0], lo[1], lo[2]), V(hi[0], lo[1], lo[2]), V(hi[0], lo[1], hi[2]), V(lo[0], lo[1], hi[2])];
    group.add(bars(base.map((p, i) => [p, base[(i + 1) % 4]]), r * 0.8, color));
    const a = pin(reach * 0.022, BLUE), b = pin(reach * 0.018, color);
    b.position.copy(mid);
    group.add(a, b);
  }
  if (check.faces?.length) {
    group.add(faces(run.joined, check.faces));
    // Slivers and empty triangles have no area to see, so their edges are drawn too
    const edges = check.faces.slice(0, 1500).flatMap((t) => [0, 1, 2].map((k) => [at(index[t * 3 + k]), at(index[t * 3 + (k + 1) % 3])]));
    group.add(bars(edges, r * 0.7));
    for (const t of check.faces.length <= 12 ? check.faces : []) {
      const c = at(index[t * 3]).add(at(index[t * 3 + 1])).add(at(index[t * 3 + 2])).divideScalar(3), ring = new THREE.Mesh(new THREE.TorusGeometry(reach * 0.06, r * 1.4, 8, 28), flat(RED, 1, true));
      ring.position.copy(c); ring.renderOrder = 8; ring.userData.faceCamera = true;
      group.add(ring);
    }
  }
  if (check.id === "normals" && check.pass) {
    const step = Math.max(1, Math.floor(nrm.length / 3 / 260)), list = [];
    for (let i = 0; i < nrm.length / 3; i += step) list.push([at(i), at(i).addScaledVector(V(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]), reach * 0.035)]);
    group.add(bars(list, r * 0.4, GREEN, 0.08));
  }
  if (check.edges?.length) group.add(bars(check.edges.map(({ a, b }) => [at(a), at(b)]), r * 1.3));
  return group;
}
export function freeMarks(group) {
  group.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) m?.dispose(); if (o.isInstancedMesh) o.dispose(); });
}
