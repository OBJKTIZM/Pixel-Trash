/* Simple shapes rebuilt to the measurements of the test models, so examples can change one thing at a time. */
import * as THREE from "three";
import { loadTestModel } from "./app/viewer.js";

function makeMesh(pos, nrm, uv, index, material) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  if (uv) g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return new THREE.Mesh(g, material);
}

// The real drinks can, with its label and bare metal materials.
export async function loadCan() {
  const real = await loadTestModel("a-drinks-can");
  const meshes = [];
  real.traverse((o) => { if (o.isMesh) meshes.push(o); });
  return { real, wall: meshes.find((m) => m.material.map).material, cap: meshes.find((m) => !m.material.map).material };
}

/* A can with n sides, in the real can's layout: a wall with one seam, and two caps. 4n triangles.
   shading  "split"   round wall, crisp rims. Same as the real can.
            "smooth"  normals averaged across the rims too.
            "flat"    every side has its own normal. */
const RADIUS = 0.033, HEIGHT = 0.118;
export function buildCan(n, wallMaterial, capMaterial, shading = "split") {
  const at = (t) => { const a = (t / n) * Math.PI * 2; return [Math.sin(a), Math.cos(a)]; };
  const soft = shading === "smooth" ? Math.SQRT1_2 : 0;       // how far rim normals lean toward the other surface
  const out = Math.sqrt(1 - soft * soft);
  const wall = { pos: [], nrm: [], uv: [], index: [] };
  const column = (i, normal) => {
    const [x, z] = at(i), [nx, nz] = normal;
    wall.pos.push(x * RADIUS, HEIGHT, z * RADIUS, x * RADIUS, 0, z * RADIUS);
    wall.nrm.push(nx * out, soft, nz * out, nx * out, -soft, nz * out);
    wall.uv.push(i / n, 1, i / n, 0);
    return wall.pos.length / 3 - 2;
  };
  const quad = (a, b) => wall.index.push(a, a + 1, b, a + 1, b + 1, b);
  if (shading === "flat") {
    for (let i = 0; i < n; i++) { const face = at(i + 0.5); quad(column(i, face), column(i + 1, face)); }
  } else {
    let last = column(0, at(0));
    for (let i = 1; i <= n; i++) { const next = column(i, at(i)); quad(last, next); last = next; }
  }
  const caps = { pos: [], nrm: [], index: [] };
  for (const [y, up] of [[HEIGHT, 1], [0, -1]]) {
    const start = caps.pos.length / 3;
    caps.pos.push(0, y, 0);
    caps.nrm.push(0, up, 0);
    for (let i = 0; i < n; i++) {
      const [x, z] = at(i);
      caps.pos.push(x * RADIUS, y, z * RADIUS);
      caps.nrm.push(x * soft, up * out, z * soft);
      const a = start + 1 + i, b = start + 1 + ((i + 1) % n);
      caps.index.push(start, ...(up > 0 ? [a, b] : [b, a]));
    }
  }
  const can = new THREE.Group();
  can.add(makeMesh(wall.pos, wall.nrm, wall.uv, wall.index, wallMaterial), makeMesh(caps.pos, caps.nrm, null, caps.index, capMaterial));
  return can;
}

/* A box the size of the parcel, with no UVs.
   bevel    width cut from each edge, in metres. 0 keeps sharp edges.
   shading  "flat"      every face, chamfer and corner has its own normals
            "weighted"  chamfers borrow the big faces' normals, so nothing is split */
export const PARCEL = [0.36, 0.11, 0.27];
export function buildBox(material, { size = PARCEL, bevel = 0, shading = "flat" } = {}) {
  const half = size.map((s) => s / 2);
  // Every face has four vertices, one per corner of the box: this is where they sit.
  const point = (axis, corner) => corner.map((sign, k) => sign * (half[k] - (k === axis ? 0 : bevel)));
  const signs = [-1, 1];
  const corners = signs.flatMap((x) => signs.flatMap((y) => signs.map((z) => [x, y, z])));
  const polygons = [];
  for (let axis = 0; axis < 3; axis++) {
    const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
    for (const s of signs) {
      polygons.push([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => { const c = []; c[axis] = s; c[u] = p; c[v] = q; return [axis, c]; }));
      if (!bevel) continue;
      // Chamfer between this face and each neighbor on the next axis.
      for (const t of signs) polygons.push([[axis, -1], [axis, 1], [u, 1], [u, -1]].map(([a, w]) => { const c = []; c[axis] = s; c[u] = t; c[v] = w; return [a, c]; }));
    }
  }
  if (bevel) for (const c of corners) polygons.push([[0, c], [1, c], [2, c]]);

  const pos = [], nrm = [], index = [], shared = new Map();
  for (const polygon of polygons) {
    let points = polygon.map(([axis, c]) => ({ axis, c, p: new THREE.Vector3(...point(axis, c)) }));
    const normal = new THREE.Vector3().subVectors(points[1].p, points[0].p).cross(new THREE.Vector3().subVectors(points[2].p, points[0].p)).normalize();
    const middle = points.reduce((m, q) => m.add(q.p), new THREE.Vector3());
    if (normal.dot(middle) < 0) { points = points.reverse(); normal.negate(); }
    const ids = points.map(({ axis, c, p }) => {
      const key = `${axis}${c}`;
      if (shading === "weighted" && shared.has(key)) return shared.get(key);
      const id = pos.length / 3;
      pos.push(p.x, p.y, p.z);
      if (shading === "weighted") { const n = [0, 0, 0]; n[axis] = c[axis]; nrm.push(...n); shared.set(key, id); }
      else nrm.push(normal.x, normal.y, normal.z);
      return id;
    });
    for (let i = 2; i < ids.length; i++) index.push(ids[0], ids[i - 1], ids[i]);
  }
  const box = new THREE.Group();
  box.add(makeMesh(pos, nrm, null, index, material));
  return box;
}
