/* The catalog's small items, with simple collision shapes worked out from their real vertices.

   loadKinds(names)   { name: kind }, loaded once: { name, title, group, parts, mass, tris, verts }
     group  the model as loaded. Draw it with copies that share its geometry and materials: copyOf(kind)
     parts  lists of points, one list per convex part, for b12-physics
   Masses are sample values for empty packaging, in kg. */
import * as THREE from "three";
import { countMesh, loadModel } from "../../app/viewer.js";
import { extremes } from "./b12-hull.js";
import { release } from "./b12-kit.js";

const at = (path) => new URL(`../../../assets/${path}.glb`, import.meta.url).href;
// split: heights (m) where a shape that isn't convex is cut into parts. around / up: how many directions are kept.
const KINDS = {
  can: { path: "test/a-drinks-can", title: "Drinks can", mass: 0.016 },
  crushed: { path: "test/a-drinks-can-crushed", title: "Crushed can", mass: 0.016 },
  tin: { path: "extra/tin-can_01", title: "Food tin", mass: 0.055, split: [[-1, 0.112], [0.09, 1]] },
  aerosol: { path: "test/e-aerosol-can", title: "Aerosol can", mass: 0.105, split: [[-1, 0.165], [0.155, 1]] },
  aerosol2: { path: "extra/aerosol-can_02", title: "Aerosol can, blue", mass: 0.105, split: [[-1, 0.165], [0.155, 1]] },
  plastic: { path: "extra/plastic-bottle_01", title: "Plastic bottle", mass: 0.03, split: [[-1, 0.165], [0.15, 1]] },
  glass: { path: "extra/glass-bottle_02", title: "Glass bottle", mass: 0.32, split: [[-1, 0.15], [0.13, 1]] },
  spray: { path: "extra/spray-bottle_01", title: "Spray bottle", mass: 0.085, split: [[-1, 0.15], [0.12, 1]] },
  jar: { path: "test/f-jam-jar", title: "Jam jar", mass: 0.24 },
  milk: { path: "extra/milk-carton_01", title: "Milk carton", mass: 0.028 },
  cereal: { path: "extra/cereal-box_01", title: "Cereal box", mass: 0.07 },
  eggs: { path: "extra/egg-carton_01", title: "Egg carton", mass: 0.04 },
  cup: { path: "extra/coffee-cup_01", title: "Coffee cup", mass: 0.018 },
  crisps: { path: "test/c-crisp-packet", title: "Crisp packet", mass: 0.006 },
  crisps2: { path: "extra/crisp-packet_02", title: "Crisp packet, green", mass: 0.006 },
  cigs: { path: "extra/cigarette-packet_01", title: "Cigarette packet", mass: 0.007 },
  shoe: { path: "extra/old-shoe_01", title: "Old shoe", mass: 0.33, split: [[-1, 1]] },
  mug: { path: "extra/broken-mug_02", title: "Broken mug", mass: 0.28 },
  paint: { path: "extra/paint-tin_02", title: "Paint tin", mass: 0.21 },
  paper: { path: "extra/newspaper", title: "Newspaper", mass: 0.16 },
  pizza: { path: "extra/pizza-box", title: "Pizza box", mass: 0.11 },
  parcel: { path: "test/b-parcel", title: "Parcel", mass: 0.6 },
  teddy: { path: "test/d-teddy-bear", title: "Teddy bear", mass: 0.16 },
  bag: { path: "extra/rubbish-bag_01", title: "Rubbish bag", mass: 4 },
  tyre: { path: "extra/tyre", title: "Tyre", mass: 8 },
  tv: { path: "extra/television", title: "Television", mass: 14 },
  chair: { path: "extra/garden-chair", title: "Garden chair", mass: 3 },
};
export const KIND_NAMES = Object.keys(KINDS);

// Every vertex of an object, in the object's own space.
export function pointsOf(object) {
  const out = [], v = new THREE.Vector3();
  object.updateMatrixWorld(true);
  object.traverse((o) => {
    if (!o.isMesh || o.isLine) return;
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) out.push(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).toArray());
  });
  return out;
}
const kept = new Map();
async function load(name) {
  const k = KINDS[name], group = await loadModel(at(k.path)), points = pointsOf(group);
  const parts = (k.split ?? [[-1, 9]]).map(([lo, hi]) => extremes(points.filter((p) => p[1] >= lo && p[1] <= hi), k.around ?? 12, k.up));
  group.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return { name, title: k.title, mass: k.mass, friction: k.friction ?? 0.6, group, points, parts, ...countMesh(group) };
}
export async function loadKinds(names) {
  const list = await Promise.all(names.map((n) => { if (!kept.has(n)) kept.set(n, load(n).catch((e) => { kept.delete(n); throw e; })); return kept.get(n); }));
  return Object.fromEntries(names.map((n, i) => [n, list[i]]));
}
// A copy that shares geometry and materials with the kept one: take it out of a scene before that scene is disposed.
export const copyOf = (kind) => kind.group.clone(true);
export const bodyOf = (kind, more) => ({ parts: kind.parts, mass: kind.mass, friction: kind.friction, ...more });
// Call when a card closes: frees the graphics memory of every kept kind.
export async function releaseKinds() { for (const p of kept.values()) release((await p).group); }
