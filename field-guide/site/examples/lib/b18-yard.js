/* A small junkyard built from the library, for the showcase card. Metres, gate toward +z.

   loadYard(renderer) -> {
     scene, kinds, items, pickables   kinds: { id: kind }, items: [{ kind, matrix, at }]
     heightAt(x, z)                   top of whatever stands there, from a render straight down
     setMode("instanced" | "separate")
     pick(raycaster)                  the item under a ray
     outline(item | null)
     plain                            the same textures without the yard's shading, for pictures of single items
     dispose() }

   Items: the 32 models in assets/test and assets/extra, and props that other cards' generators make. One atlas, one mesh per kind,
   drawn with instancing. The fence, container, pole, weeds and sky are scenery drawn for this card. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { fbm, noise, rng } from "./pilotb-booth.js";
import { HEAP } from "./b12-stored.js";
import { recipe as heapRecipe } from "./b12-pile.js";
import { buildContainer } from "./b12-bin.js";
import { ITEMS as TRIM, trimSheet } from "./b08-trim.js";
import { texture } from "./b08-kit.js";
import { groundMaterial, makeGround } from "./b11-grounds.js";
import { sceneOf } from "./b13-view.js";
import { makeAtlas } from "./b18-atlas.js";
import { TYPE, canvasOf } from "./b18-kit.js";
import { ITEMS, factsOf, poseOf } from "./b18-library.js";
import { MOUND_A, MOUND_B, SCATTER } from "./b18-stored.js";

const V = (...a) => new THREE.Vector3(...a), UP = V(0, 1, 0), ONE = V(1, 1, 1);
const SUN = V(-0.62, 0.62, 0.72).normalize(), HAZE = 0xdcc3a2, BOX = 16, GRID = 512, TALL = 3.2;
const LARGE = { tv: 512, drum: 512, bag: 256, chair: 256, tyre: 512, parcel: 320, bear: 320, trolley: 128 };

/* ---------- Kinds ---------- */
const MADE = [["pallet", "Pallet", "trim-sheets-and-atlases"], ["crate", "Fruit crate", "trim-sheets-and-atlases"], ["bench", "Park bench", "trim-sheets-and-atlases"], ["barrier", "Road barrier", "trim-sheets-and-atlases"], ["truck", "Sack truck", "trim-sheets-and-atlases"], ["bin", "Wheeled bin", "containers"], ["carton", "Open carton", "containers"]];
async function makeKinds() {
  const list = await Promise.all(ITEMS.map(async (i) => ({ id: i.id, object: await sceneOf(i.url), cell: LARGE[i.id] })));
  for (const id of ["bin", "carton"]) list.push({ id, object: buildContainer(id).group, cell: id === "bin" ? 320 : 256 });
  const atlas = makeAtlas(list), sheet = trimSheet(), orm = texture(sheet.orm, { repeat: true });
  const trim = new THREE.MeshStandardMaterial({ map: texture(sheet.color, { srgb: true, repeat: true }), roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, normalMap: texture(sheet.normal, { repeat: true }), side: THREE.DoubleSide });
  const kinds = {};
  const add = (id, name, geometry, material, more) => {
    const stand = poseOf(id).stand, q = new THREE.Quaternion();
    if (stand?.length === 4) q.set(...stand).normalize(); else if (stand) q.setFromEuler(new THREE.Euler(...stand));
    const m = new THREE.Matrix4().makeRotationFromQuaternion(q), b = new THREE.Box3(), v = V(), p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) b.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(m));
    const c = b.getCenter(V()), size = b.getSize(V());
    m.premultiply(new THREE.Matrix4().makeTranslation(-c.x, -b.min.y, -c.z));
    geometry.computeBoundingSphere();
    kinds[id] = { id, name, geometry, material, stand: m, size, tris: geometry.index.count / 3, verts: p.count, ...more };
  };
  const facts = await Promise.all(ITEMS.map((i) => factsOf(i.id)));
  ITEMS.forEach((i, k) => add(i.id, i.name, atlas.geometries[i.id], atlas.material, { item: i, facts: facts[k], source: `Model file ${facts[k].path}` }));
  for (const [id, name, card] of MADE) add(id, name, atlas.geometries[id] ?? (() => { const it = TRIM.find((t) => t[0] === id)[2](); return it.geometry ?? it.g; })(), atlas.geometries[id] ? atlas.material : trim, { source: `Built in code, for the card ${card}` });
  // Everything is in the atlas now.
  for (const { object } of list) object.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); } });
  return { kinds, atlas, trim };
}

/* ---------- Where everything is ---------- */
const FROM_B12 = { crisps: "packet", crisps2: "packet2", cigs: "cig", eggs: "egg", teddy: "bear" };
function layout(kinds) {
  const out = [], r = rng(41);
  const push = (kind, matrix) => out.push({ kind, matrix, at: V().setFromMatrixPosition(matrix) });
  const group = (x, z, yaw) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
  const stored = (rows, at) => { for (const [id, px, py, pz, ...q] of rows) push(kinds[id], new THREE.Matrix4().compose(V(px, py, pz), new THREE.Quaternion(...q).normalize(), ONE).premultiply(at)); };
  // Upright, its base at (x, y, z). lay: "flat" tips it onto its side around z.
  const up = (id, x, y, z, yaw = 0, { lay, lean = 0 } = {}) => {
    const k = kinds[id], m = k.stand.clone();
    if (lay) m.premultiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)).premultiply(new THREE.Matrix4().makeTranslation(k.size.y / 2, k.size.x / 2, 0));
    if (lean) m.premultiply(new THREE.Matrix4().makeRotationX(lean));
    push(k, m.premultiply(new THREE.Matrix4().makeRotationY(yaw)).premultiply(new THREE.Matrix4().makeTranslation(x, y, z)));
  };
  const height = (id) => kinds[id].size.y, jig = (n = 0.03) => (r() - 0.5) * 2 * n;

  // Pallet stacks: a table for a television, and a shelf of paint and spray cans
  for (let i = 0; i < 4; i++) up("pallet", -1.75 + jig(), i * height("pallet"), -1.2 + jig(), 0.1 + jig(0.06));
  const t = 4 * height("pallet");
  up("tv", -1.95, t, -1.15, 0.22); up("jar", -1.4, t, -0.86, 0.6); up("mug", -1.32, t, -1.1, 2.4); up("glass", -1.46, t, -1.35, 0);
  for (let i = 0; i < 3; i++) up("pallet", -5.05 + jig(), i * height("pallet"), -1.35 + jig(), Math.PI / 2 + jig(0.05));
  const s = 3 * height("pallet");
  ["paint", "aerosol", "aerosol4", "paint", "aerosol3", "aerosol2", "aerosol5", "paint"].forEach((id, i) => up(id, -5.35 + (i % 4) * 0.19 + jig(0.02), s, -1.5 + Math.floor(i / 4) * 0.24 + jig(0.02), r() * 6));
  up("bear", -5.0, s, -0.86, 0.5);
  // Bench along the left fence
  up("bench", -5.45, 0, 2.5, Math.PI / 2);
  up("bear", -5.46, 0.452, 2.12, Math.PI / 2 + 0.2); up("paper", -5.4, 0.452, 2.75, 1.2); up("cup", -5.5, 0.452, 2.98, 0); up("pizza", -5.4, 0, 3.6, 0.3);
  // Drums by the container's doors
  for (const [x, z, a] of [[0.35, -4.0, 0.4], [1.02, -4.12, 2.1], [0.3, -3.3, 4.2]]) up("drum", x, 0, z, a);
  up("drum", 0.98, 0, -3.05, 0.7, { lay: "flat" });
  up("parcel", 0.36, height("drum"), -4.0, 0.4); up("spray", 1.0, height("drum"), -4.1, 1); up("tin", 0.28, height("drum"), -3.28, 1.2);
  // Tire stacks along the right fence
  for (const [x, z, n] of [[5.45, 0.5, 5], [5.5, 1.22, 4], [5.42, 1.95, 6], [4.75, 0.85, 3]]) for (let i = 0; i < n; i++) up("tyre", x + jig(0.025), i * kinds.tyre.size.x, z + jig(0.025), r() * 6, { lay: "flat" });
  up("tyre", 4.98, 0.02, 1.75, 0.15, { lean: -0.12 });
  // Bins
  for (const [z, a] of [[3.15, 0.05], [3.86, -0.1], [4.55, 0.12]]) up("bin", 5.45, 0, z, -Math.PI / 2 + a);
  up("bag", 4.65, 0, 3.4, 0.6); up("bag", 4.5, 0, 4.25, 2.6); up("bag", -2.35, 0, 3.75, 4); up("bag", 1.35, 0, -0.35, 1.2); up("bag", 1.95, 0, -0.05, 3.3);
  // Carts with a load
  for (const [x, z, a, load] of [[1.75, 1.55, 0.5, ["milk", "cereal", "plastic", "egg"]], [2.5, 1.95, 0.8, ["shoe", "spray", "tin", "parcel"]]]) {
    up("trolley", x, 0, z, a);
    load.forEach((id, i) => { const u = (i % 2 - 0.5) * 0.2, v = (i >> 1) * 0.26 - 0.14, c = Math.cos(a), n = Math.sin(a); up(id, x + u * c + v * n, 0.53, z - u * n + v * c, r() * 6); });
  }
  // Crates, one full of bottles
  up("crate", -0.3, 0, 1.0, 0.25); up("crate", -0.28, height("crate"), 1.01, 0.4); up("crate", -0.95, 0, 1.2, -0.2);
  for (let i = 0; i < 8; i++) { const u = (i % 4 - 1.5) * 0.105, v = ((i >> 2) - 0.5) * 0.15, a = -0.2; up(i % 3 ? "glass" : "plastic", -0.95 + u * Math.cos(a) + v * Math.sin(a), 0.05, 1.2 - u * Math.sin(a) + v * Math.cos(a), r() * 6); }
  up("carton", -2.75, 0, -1.35, 0.3); up("carton", -3.0, 0, -0.55, 1.1);
  up("truck", -3.6, 0, -1.75, 0.1, { lean: -0.02 }); up("parcel", -3.6, 0.03, -1.62, 0.12); up("parcel", -3.58, 0.14, -1.63, 0.02);
  up("barrier", -2.35, 0, 4.7, 0.25); up("barrier", 2.5, 0, 4.85, -0.2);
  up("chair", 0.95, 0, 3.1, 0.6); up("tv", 4.6, 0, -0.35, -0.9); up("drum", -5.5, 0, 0.2, 1.4); up("drum", -5.45, 0, 0.9, 3.3);
  up("trolley", -5.2, 0, 4.6, 2.2);
  const hand = out.map((o) => ({ x: o.at.x, z: o.at.z, r: Math.max(o.kind.size.x, o.kind.size.z) * 0.42 }));

  // Heaps
  stored(MOUND_A, group(3.15, -2.3, 0.4)); stored(MOUND_B, group(-3.75, 1.05, 1.9));
  const names = heapRecipe(20).map((i) => FROM_B12[i.name] ?? i.name), heap = names.map((id, i) => [id, ...HEAP.slice(i * 7, i * 7 + 7)]);
  const heaps = [[0.75, -0.85, 0.6], [-1.6, 2.75, 2.6], [3.55, 3.2, 4.4], [5.3, -4.0, 1.2], [-4.2, 3.9, 5.3]];
  for (const [x, z, a] of heaps) stored(heap, group(x, z, a));
  // Single pieces, left out where something already stands
  const busy = [...hand, ...heaps.map(([x, z]) => ({ x, z, r: 0.55 })), { x: 3.15, z: -2.3, r: 1.75 }, { x: -3.75, z: 1.05, r: 1.4 }];
  for (const row of SCATTER) if (row[0] !== "bag" && !busy.some((b) => Math.hypot(b.x - row[1], b.z - row[3]) < b.r + (row[0] === "tyre" ? 0.5 : 0.16))) stored([row], new THREE.Matrix4());
  return out;
}

/* ---------- Scenery ---------- */
// Weathered paint over steel. Color is tinted by the vertex color where paint is left (alpha 1), and stays rust elsewhere.
function paintedSteel() {
  const S = 512, data = new Uint8Array(S * S * 4), rough = new Uint8Array(S * S * 4), r = rng(5), streaks = Array.from({ length: 64 }, () => [r() ** 2, r(), r() < 0.5]);
  const wrapped = (f, x) => { const k = Math.max(0, (x - (S - 96)) / 96); return k ? f(x) * (1 - k) + f(x - S) * k : f(x); };
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i += 4) {
    const v = y / S, n = wrapped((q) => fbm(q * 0.02 + 40, y * 0.02, 3, 4), x), f = noise(x * 0.45, y * 0.45, 8), [len, w, top] = streaks[Math.floor((x / S) * 64)], edge = Math.abs(((x / S) * 64) % 1 - 0.5) * 2;
    const run = Math.max(0, 1 - (top ? 1 - v : v) / (0.08 + len * 0.75)) * (1 - edge ** 3) * (0.35 + w * 0.5), low = Math.max(0, 1 - v / 0.16) * 0.75, high = Math.max(0, 1 - (1 - v) / 0.07) * 0.5;
    const rust = Math.max(0, Math.min(1, (n * 1.15 + run * 0.62 + low + high - 0.86) * 6 + (f - 0.5) * 1.2)), g = (0.74 + n * 0.32 + (f - 0.5) * 0.07) * (1 - run * 0.22), k = 0.7 + f * 0.5;
    const c = [(0.36 * k) * 255, 0.185 * k * 255, 0.1 * k * 255];
    for (let j = 0; j < 3; j++) data[i + j] = Math.min(255, g * 255 * (1 - rust) + c[j] * rust);
    data[i + 3] = 255 * (1 - rust);
    rough[i] = 255; rough[i + 1] = 255 * (0.5 + rust * 0.42 + f * 0.06); rough[i + 2] = 255 * 0.25 * (1 - rust); rough[i + 3] = 255;
  }
  const tex = (d, srgb) => { const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const R = tex(rough);
  return new THREE.MeshStandardMaterial({ map: tex(data, true), roughnessMap: R, metalnessMap: R, roughness: 1, metalness: 1, vertexColors: true });
}
// Pieces of scenery gathered into one geometry: positions, flat normals, uv in metres (v over the piece's height), one color each.
function pieces() {
  const pos = [], nrm = [], uv = [], col = [], c = new THREE.Color(), v = V(), n = V(), N = new THREE.Matrix3();
  const quad = (a, b, d, e, m, color, box) => {       // a b along the bottom, d e along the top
    n.crossVectors(V().subVectors(b, a), V().subVectors(d, a)).normalize().applyMatrix3(N.getNormalMatrix(m)).normalize();
    c.set(color);
    for (const p of [a, b, e, a, e, d]) { v.copy(p); uv.push((box?.u?.(p) ?? (p.x + p.z)) / 2, box ? (p.y - box.y0) / box.h : p.y / 2); v.applyMatrix4(m); pos.push(v.x, v.y, v.z); nrm.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b); }
  };
  const box = (w, h, d, x, y, z, color, turn) => {
    const m = new THREE.Matrix4().makeTranslation(x, y, z), X = w / 2, Z = d / 2, B = { y0: 0, h: Math.max(h, 1) };
    if (turn) m.multiply(new THREE.Matrix4().makeRotationFromEuler(turn));
    for (const [p, q] of [[[-X, Z], [X, Z]], [[X, Z], [X, -Z]], [[X, -Z], [-X, -Z]], [[-X, -Z], [-X, Z]]]) quad(V(p[0], 0, p[1]), V(q[0], 0, q[1]), V(p[0], h, p[1]), V(q[0], h, q[1]), m, color, B);
    quad(V(-X, h, Z), V(X, h, Z), V(-X, h, -Z), V(X, h, -Z), m, color, { y0: 0, h: 2, u: (p) => p.x + p.z });
  };
  // A corrugated sheet facing +z, from x = 0 to w
  const sheet = (w, h, m, color, { pitch = 0.16, deep = 0.028, u0 = 0 } = {}) => {
    const line = [[0, 0]];
    for (let x = 0; x < w - 1e-6; x += pitch) for (const [t, z] of [[0.34, 0], [0.5, -deep], [0.84, -deep], [1, 0]]) line.push([Math.min(w, x + t * pitch), z]);
    for (let i = 1; i < line.length; i++) quad(V(line[i - 1][0], 0, line[i - 1][1]), V(line[i][0], 0, line[i][1]), V(line[i - 1][0], h, line[i - 1][1]), V(line[i][0], h, line[i][1]), m, color, { y0: 0, h, u: (p) => p.x + u0 });
  };
  const tube = (points, radius, color, sides = 6) => {
    const I = new THREE.Matrix4();
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i], d = V().subVectors(b, a).normalize(), s = V().crossVectors(d, Math.abs(d.y) > 0.9 ? V(1, 0, 0) : UP).normalize(), t = V().crossVectors(s, d), at = (p, k) => p.clone().addScaledVector(s, Math.cos(k) * radius).addScaledVector(t, Math.sin(k) * radius);
      for (let k = 0; k < sides; k++) { const A = (k / sides) * Math.PI * 2, B = ((k + 1) / sides) * Math.PI * 2; quad(at(a, A), at(a, B), at(b, A), at(b, B), I, color, { y0: 0, h: 2, u: (p) => p.x }); }
    }
  };
  return {
    box, sheet, tube, quad,
    build() {
      const g = new THREE.BufferGeometry();
      for (const [k, a, n] of [["position", pos, 3], ["normal", nrm, 3], ["uv", uv, 2], ["color", col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
      return g;
    },
  };
}
const at = (x, y, z, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, ry, rz)).setPosition(x, y, z);
function buildScenery(scene, dead) {
  const r = rng(12), P = pieces(), COLORS = [0x9aa1a0, 0x8f9794, 0x6f8577, 0x5f7f94, 0xa8a49a, 0x8a5a44, 0xb0a27c];
  const run = (x, z, ry, length) => {
    for (let s = 0; s < length; s += 0.96) { const w = Math.min(1.0, length - s), h = 1.95 + r() * 0.14, m = at(0, -0.02, (r() - 0.5) * 0.012, 0, (r() - 0.5) * 0.012); m.premultiply(new THREE.Matrix4().makeTranslation(s, 0, 0)).premultiply(at(x, 0, z, ry)); P.sheet(w, h, m, COLORS[Math.floor(r() ** 1.5 * COLORS.length)], { u0: r() * 9 }); }
    // Rails and posts, standing just in front at the top
    const a = V(0, 1.72, 0.03).applyMatrix4(at(x, 0, z, ry)), b = V(length, 1.72, 0.03).applyMatrix4(at(x, 0, z, ry));
    P.tube([a, b], 0.022, 0x6d6f6e, 5);
    for (let s = 0.1; s < length; s += 2.4) P.tube([V(s, 0, 0.035).applyMatrix4(at(x, 0, z, ry)), V(s, 2.2, 0.035).applyMatrix4(at(x, 0, z, ry))], 0.035, 0x5f6260, 6);
  };
  run(-6.1, -4.9, 0, 12.2); run(-6.1, 5.2, Math.PI / 2, 10.1); run(6.1, -4.9, -Math.PI / 2, 10.1);
  // Container: long sides, ends, roof, corner posts and door bars
  const C = { x0: -5.95, x1: -0.35, z0: -4.72, z1: -2.3, y0: 0.12, h: 2.42 }, teal = 0x3f7f86, L = C.x1 - C.x0, D = C.z1 - C.z0, TOP = C.y0 + C.h;
  P.sheet(L - 0.2, C.h - 0.2, at(C.x0 + 0.1, C.y0 + 0.1, C.z1 - 0.01), teal, { pitch: 0.28, deep: 0.04 });
  P.sheet(D - 0.2, C.h - 0.2, at(C.x1 - 0.02, C.y0 + 0.1, C.z1 - 0.1, Math.PI / 2), teal, { pitch: 0.55, deep: 0.02, u0: 3 });
  P.box(L, 0.01, D, (C.x0 + C.x1) / 2, TOP - 0.03, (C.z0 + C.z1) / 2, teal);
  for (const x of [C.x0 + 0.06, C.x1 - 0.06]) for (const z of [C.z0 + 0.06, C.z1 - 0.06]) P.box(0.13, C.h + 0.04, 0.13, x, C.y0 - 0.02, z, 0x37727a);
  for (const y of [C.y0, TOP - 0.1]) { P.box(L, 0.11, 0.1, (C.x0 + C.x1) / 2, y, C.z1 - 0.05, 0x37727a); P.box(0.1, 0.11, D, C.x1 - 0.05, y, (C.z0 + C.z1) / 2, 0x37727a); }
  for (const k of [0.16, 0.4, 0.6, 0.84]) { P.tube([V(C.x1 + 0.035, C.y0 + 0.06, C.z0 + D * k), V(C.x1 + 0.035, TOP - 0.06, C.z0 + D * k)], 0.018, 0x8d9294); P.box(0.03, 0.03, 0.24, C.x1 + 0.06, 1.18, C.z0 + D * k + 0.07, 0x8d9294); }
  P.box(0.02, C.h - 0.2, 0.012, C.x1 + 0.005, C.y0 + 0.1, (C.z0 + C.z1) / 2, 0x1c2a2c);
  for (const x of [C.x0 + 0.5, C.x1 - 0.5]) P.box(0.5, 0.14, D - 0.2, x, -0.01, (C.z0 + C.z1) / 2, 0x6a5a46);
  // Gate posts, and a pole with a lamp
  for (const x of [-5.95, 5.95]) { P.box(0.3, 1.15, 0.3, x, 0, 5.3, 0xb9b3a6); P.box(0.36, 0.07, 0.36, x, 1.15, 5.3, 0xa39c8e); }
  const pole = V(6.35, 0, -5.2);
  P.tube([pole, V(6.35, 5.2, -5.2)], 0.075, 0x6b5c49, 8); P.tube([V(6.35, 4.9, -5.2), V(5.5, 5.15, -4.6)], 0.028, 0x555a5c);
  P.box(0.16, 0.1, 0.34, 5.42, 5.08, -4.55, 0x4c5153);
  const spans = [[V(6.3, 4.5, -5.1), V(C.x1 - 0.1, TOP + 0.55, C.z1 - 0.1)], [V(C.x1 - 0.1, TOP + 0.55, C.z1 - 0.1), V(-5.95, 2.9, 5.3)]], bulbs = [];
  P.tube([V(C.x1 - 0.1, TOP - 0.05, C.z1 - 0.1), V(C.x1 - 0.1, TOP + 0.6, C.z1 - 0.1)], 0.022, 0x5f6260);
  P.tube([V(-5.95, 1.1, 5.3), V(-5.95, 2.95, 5.3)], 0.022, 0x5f6260);
  for (const [a, b] of spans) {
    const pts = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return a.clone().lerp(b, t).add(V(0, -0.55 * 4 * t * (1 - t), 0)); });
    P.tube(pts, 0.008, 0x1d1d1e, 4);
    pts.slice(1, -1).forEach((p) => bulbs.push(p.clone().add(V(0, -0.07, 0))));
  }
  const steel = new THREE.Mesh(P.build(), paintedSteel());
  steel.material.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", "vec4 coat = texture2D(map, vMapUv);\ndiffuseColor.rgb *= mix(coat.rgb, coat.rgb * vColor.rgb, coat.a);").replace("#include <color_fragment>", ""); };
  // Bulbs: unlit glass, off in daylight
  const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.038, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffc873, emissiveIntensity: 1.4, roughness: 0.2 }), bulbs.length);
  bulbs.forEach((p, i) => bulb.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)));
  // Sign painted on the container
  const c = canvasOf(1024, 256), x = c.getContext("2d");
  x.fillStyle = "#efe9da"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = `800 118px ${TYPE}`; x.fillText("KETTLE LANE", 512, 84, 980); x.font = `700 70px ${TYPE}`; x.fillText("SALVAGE YARD", 512, 190, 980);
  x.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(0,0,0,${r() * 0.6})`; x.beginPath(); x.ellipse(r() * 1024, r() * 256, 1 + r() * 7, 1 + r() * 3, r() * 3, 0, 7); x.fill(); }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), new THREE.MeshStandardMaterial({ map: Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 }), transparent: true, roughness: 0.8, depthWrite: false }));
  sign.position.set(-3.1, 1.62, C.z1 + 0.004);
  // Weeds along the edges
  const blades = [], w = rng(8);
  for (let b = 0; b < 9; b++) { const a = w() * 6.28, h = 0.5 + w() * 0.5, o = 0.35 + w() * 0.5, d = V(Math.cos(a), 0, Math.sin(a)), s = V(-d.z, 0, d.x).multiplyScalar(0.05), base = d.clone().multiplyScalar(0.06), mid = base.clone().addScaledVector(d, o * 0.35).setY(h * 0.62), tip = base.clone().addScaledVector(d, o).setY(h); for (const p of [base.clone().sub(s), base.clone().add(s), mid.clone().addScaledVector(s, 0.7), base.clone().sub(s), mid.clone().addScaledVector(s, 0.7), mid.clone().addScaledVector(s, -0.7), mid.clone().addScaledVector(s, -0.7), mid.clone().addScaledVector(s, 0.7), tip]) blades.push(p.x, p.y, p.z); }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute("position", new THREE.Float32BufferAttribute(blades, 3));
  wg.setAttribute("normal", new THREE.Float32BufferAttribute(blades.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const tufts = 230, weeds = new THREE.InstancedMesh(wg, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.85 }), tufts), m = new THREE.Matrix4(), q = new THREE.Quaternion(), color = new THREE.Color();
  for (let i = 0; i < tufts; i++) {
    const k = w(), t = w(), [px, pz] = k < 0.3 ? [-5.95 + w() * w() * 0.5, -2 + t * 7] : k < 0.6 ? [5.95 - w() * w() * 0.5, -4.6 + t * 9.6] : k < 0.78 ? [-0.2 + t * 6, -4.75 + w() * w() * 0.4] : k < 0.9 ? [-5.8 + t * 5.3, C.z1 + 0.05 + w() * 0.12] : [(t - 0.5) * 22, 5.4 + w() * 4], s = 0.14 + w() * 0.26;
    weeds.setMatrixAt(i, m.compose(V(px, 0, pz), q.setFromAxisAngle(UP, w() * 6), V(s, s * (0.7 + w() * 0.7), s)));
    weeds.setColorAt(i, color.setHSL(0.15 + w() * 0.1, 0.3 + w() * 0.2, 0.17 + w() * 0.16));
  }
  // Rooftops and trees far off, as one ring
  const far = canvasOf(2048, 256), f = far.getContext("2d"), tree = rng(77);
  const blob = (bx, by, br) => { for (let i = 0; i < 70; i++) { const a = tree() * 6.28, d = Math.sqrt(tree()) * br * 0.9; f.beginPath(); f.arc(bx + Math.cos(a) * d * 0.8, by + Math.sin(a) * d, br * (0.05 + tree() * 0.16), 0, 7); f.fill(); } };
  for (const [tone, low, n] of [["#c3ae92", 140, 80], ["#a0977c", 160, 80], ["#7d7a5c", 182, 70]]) {
    f.fillStyle = tone;
    for (let i = 0; i < n; i++) { const bx = tree() * 2048, house = tree() < 0.28, h = 18 + tree() * 34; for (const o of [0, -2048, 2048]) { if (house) { const hw = 34 + (i % 5) * 9; f.fillRect(bx + o, low - h * 0.45 + 30, hw, 200); f.beginPath(); f.moveTo(bx + o - 5, low - h * 0.45 + 31); f.lineTo(bx + o + hw / 2, low - h * 0.45 + 8); f.lineTo(bx + o + hw + 5, low - h * 0.45 + 31); f.fill(); } } if (!house) blob(bx, low - h * 0.2 + 18, h * 0.62); }
    f.fillRect(0, low + 22, 2048, 256);
  }
  const ringTex = Object.assign(new THREE.CanvasTexture(far), { colorSpace: THREE.SRGBColorSpace, wrapS: THREE.RepeatWrapping });
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(40, 40, 10, 48, 1, true), new THREE.MeshBasicMaterial({ map: ringTex, alphaTest: 0.4, side: THREE.BackSide, fog: false }));
  ring.position.y = 2; ringTex.repeat.x = 2;
  // Sky
  const sky = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { sun: { value: SUN } },
    vertexShader: "varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 vDir; uniform vec3 sun;
      float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float f2(vec2 p){ return n2(p) * .5 + n2(p * 2.1 + 3.) * .27 + n2(p * 4.3 + 7.) * .14 + n2(p * 8.7) * .09; }
      void main(){
        vec3 d = normalize(vDir); float h = max(d.y, 0.), s = max(dot(d, sun), 0.);
        vec3 col = mix(vec3(.8, .55, .32), vec3(.06, .17, .38), pow(h, .5));
        col += vec3(1., .72, .42) * (pow(s, 5.) * .22 + pow(s, 60.) * .5);
        vec2 p = d.xz / (d.y + .16) * 1.1; float c = smoothstep(.48, .74, f2(p)) * smoothstep(.01, .22, d.y);
        col = mix(col, mix(vec3(.4, .36, .37), vec3(.95, .74, .52), .45 + .55 * f2(p * 1.7 + sun.xz * .4)), c * .72);
        col = mix(col, vec3(.2, .165, .13), smoothstep(0., -.06, d.y));
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -10;
  steel.castShadow = steel.receiveShadow = weeds.receiveShadow = weeds.castShadow = true;
  for (const o of [bulb, weeds, sky, ring]) o.frustumCulled = false;
  return { steel, bulb, sign, weeds, ring, sky };
}

/* ---------- Shading shared by everything in the yard ---------- */
// How high things stand around a point darkens what lies below: one small map, read by every material.
function shadeWith(material, uniforms, { ground = false, plain = false } = {}) {
  const before = material.onBeforeCompile;
  material.onBeforeCompile = (s, r) => {
    before?.call(material, s, r);
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vYard;").replace("#include <project_vertex>", "#include <project_vertex>\nvec4 yardP = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nyardP = instanceMatrix * yardP;\n#endif\nvYard = (modelMatrix * yardP).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vYard; uniform sampler2D yardMap;\nvec4 yardAt(vec2 p){ return texture2D(yardMap, vec2((p.x + ${(BOX / 2).toFixed(1)}) / ${BOX.toFixed(1)}, (${(BOX / 2).toFixed(1)} - p.y) / ${BOX.toFixed(1)})); }`)
      .replace("#include <aomap_fragment>", `#include <aomap_fragment>
        vec3 yardN = inverseTransformDirection(normal, viewMatrix);
        vec4 yardH = yardAt(vYard.xz + yardN.xz * .13) * ${TALL.toFixed(1)};
        float yardO = (1. - .62 * clamp((yardH.r - vYard.y) / .16, 0., 1.)) * (1. - .6 * clamp((yardH.g - vYard.y) / .7, 0., 1.));
        yardO *= mix(.72, 1., clamp(yardN.y * .5 + .5 + vYard.y * .5, 0., 1.));
        reflectedLight.indirectDiffuse *= yardO; reflectedLight.indirectSpecular *= yardO * yardO; reflectedLight.directDiffuse *= mix(1., yardO, .3);`);
    if (ground) s.fragmentShader = s.fragmentShader
      .replace("#include <map_fragment>", "vec4 yardM = yardAt(vYard.xz);\nfloat yardWet = smoothstep(.45, .6, yardM.a) * step(abs(vYard.x), 7.9) * step(abs(vYard.z), 7.9);\nvec4 sampledDiffuseColor = mix(texture2D(map, vMapUv), texture2D(map, mat2(.8, .6, -.6, .8) * vMapUv * .29), .45);\ndiffuseColor *= sampledDiffuseColor;\ndiffuseColor.rgb *= mix(.55, 1.35, yardM.b) * mix(1., .42, yardWet);\nfloat yardOut = smoothstep(.3, 1.6, max(max(abs(vYard.x) - 6.2, -4.9 - vYard.z), vYard.z - 8.5) + (yardM.b - .5) * 1.5);\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(.125, .135, .055) * (.45 + 2.6 * dot(sampledDiffuseColor.rgb, vec3(.6))), yardOut * .85);")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .04, yardWet);")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, yardWet * .96));");
    else if (!plain) s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\nfloat yardD = yardAt(vYard.xz * .7 + vYard.y * .3).b;\ndiffuseColor.rgb = mix(diffuseColor.rgb * mix(.8, 1.04, yardD), vec3(.2, .155, .11), .42 * smoothstep(.3, 0., vYard.y) * yardD);");
  };
  material.customProgramCacheKey = () => `b18-yard-${ground}-${plain}-${material.type}-${!!before}`;
  return material;
}
function blur(src, r) {
  const n = GRID, tmp = new Float32Array(n * n);
  let a = src;
  for (let pass = 0; pass < 2; pass++) {
    for (const [from, to, sx, sy] of [[a, tmp, 1, n], [tmp, (a = new Float32Array(n * n)), n, 1]]) for (let l = 0; l < n; l++) {
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += from[l * sy + Math.min(n - 1, Math.max(0, k)) * sx];
      for (let k = 0; k < n; k++) { to[l * sy + k * sx] = sum / (2 * r + 1); sum += from[l * sy + Math.min(n - 1, k + r + 1) * sx] - from[l * sy + Math.max(0, k - r) * sx]; }
    }
  }
  return a;
}
function macro() {
  const n = GRID, tone = new Float32Array(n * n), wet = new Float32Array(n * n), puddles = [[0.3, 2.55, 0.8, 0.46], [-2.9, 2.35, 0.34, 0.26], [2.95, 0.55, 0.5, 0.36], [-0.3, 5.0, 0.9, 0.34]];
  for (let j = 0, i = 0; j < n; j++) for (let k = 0; k < n; k++, i++) {
    const x = -BOX / 2 + ((k + 0.5) / n) * BOX, z = BOX / 2 - ((j + 0.5) / n) * BOX, a = fbm(x * 0.55 + 20, z * 0.55 + 20, 2, 4), b = noise(x * 5 + 60, z * 5 + 60, 4);
    let t = 0.28 + a * 0.62 + (b - 0.5) * 0.12;
    // Two wheel tracks from the gate to the mound
    const cx = 0.2 + Math.max(0, 1.5 - z) * 0.35, off = Math.min(Math.abs(x - cx - 0.72), Math.abs(x - cx + 0.72)), track = Math.max(0, 1 - off / 0.17) * (z > -1.2 ? 1 : 0);
    t -= track * 0.16 * (0.5 + 0.5 * Math.sin(z * 46 + x * 9)) + track * 0.06;
    tone[i] = Math.min(1, Math.max(0, t));
    for (const [px, pz, rx, rz] of puddles) { const d = Math.hypot((x - px) / rx, (z - pz) / rz) + (noise(x * 3.2, z * 3.2, 9) - 0.5) * 0.7; wet[i] = Math.max(wet[i], Math.min(1, Math.max(0, (1 - d) * 2.4 + 0.5))); }
  }
  return { tone, wet };
}

/* ---------- The yard ---------- */
export async function loadYard(renderer, isDead = () => false) {
  const { kinds, atlas, trim } = await makeKinds();
  if (isDead()) { atlas.dispose(); return null; }
  const items = layout(kinds), scene = new THREE.Scene(), things = new THREE.Group(), uniforms = { yardMap: { value: null } };
  const place = buildScenery(scene);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(110, 110, 1, 1).rotateX(-Math.PI / 2), groundMaterial(makeGround("dirt", { size: 512 }), { color: 0xd2d2cc }));
  for (let i = 0, { position: p, uv } = ground.geometry.attributes; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.62, -p.getZ(i) / 0.62);
  ground.receiveShadow = true;
  shadeWith(ground.material, uniforms, { ground: true });
  for (const m of [place.steel.material, place.weeds.material, place.sign.material]) shadeWith(m, uniforms, { plain: true });
  const plain = atlas.material.clone(), plainTrim = trim.clone();
  for (const m of [atlas.material, trim]) shadeWith(m, uniforms);

  for (const k of Object.values(kinds)) k.items = items.filter((i) => i.kind === k);
  const used = Object.values(kinds).filter((k) => k.items.length);
  const instanced = new THREE.Group(), separate = new THREE.Group();
  for (const k of used) {
    const mesh = new THREE.InstancedMesh(k.geometry, k.material, k.items.length);
    k.items.forEach((it, i) => mesh.setMatrixAt(i, it.matrix));
    mesh.computeBoundingSphere();
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.kind = k;
    instanced.add(mesh);
  }
  things.add(instanced);
  scene.add(things, ground, ...Object.values(place));

  // Light: a late afternoon sun, and the sky itself for everything else
  const sun = new THREE.DirectionalLight(0xffd6a0, 4.3);
  sun.position.copy(SUN).multiplyScalar(18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 8, bottom: -8, near: 4, far: 34 });
  sun.shadow.normalBias = 0.02; sun.shadow.bias = -0.0004; sun.shadow.radius = 2.5;
  scene.add(sun);
  scene.fog = new THREE.Fog(HAZE, 14, 58);
  const pmrem = new THREE.PMREMGenerator(renderer), skyScene = new THREE.Scene();
  skyScene.add(place.sky);
  const env = pmrem.fromScene(skyScene, 0.02, 0.1, 100);
  pmrem.dispose();
  scene.add(place.sky);
  scene.environment = env.texture; scene.environmentIntensity = 1.15;

  // Heights, from a render straight down
  const cam = new THREE.OrthographicCamera(-BOX / 2, BOX / 2, BOX / 2, -BOX / 2, 1, 20), target = new THREE.WebGLRenderTarget(GRID, GRID), px = new Uint8Array(GRID * GRID * 4);
  cam.up.set(0, 0, -1); cam.position.set(0, 12, 0); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const depth = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: "varying float vY; void main(){ vec4 p = vec4(position, 1.);\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\nvec4 w = modelMatrix * p; vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: `varying float vY; void main(){ gl_FragColor = vec4(clamp(vY / ${TALL.toFixed(1)}, 0., 1.), 0., 0., 1.); }` });
  const was = [scene.overrideMaterial, scene.environment, scene.fog, renderer.shadowMap.autoUpdate], hidden = [ground, ...Object.values(place)];
  scene.overrideMaterial = depth; scene.environment = scene.fog = null; renderer.shadowMap.autoUpdate = false;
  for (const o of hidden) o.visible = false;
  renderer.setRenderTarget(target); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.render(scene, cam);
  renderer.readRenderTargetPixels(target, 0, 0, GRID, GRID, px);
  renderer.setRenderTarget(null);
  for (const o of hidden) o.visible = true;
  [scene.overrideMaterial, scene.environment, scene.fog, renderer.shadowMap.autoUpdate] = was;
  target.dispose(); depth.dispose();
  const heights = new Float32Array(GRID * GRID);
  for (let i = 0; i < heights.length; i++) heights[i] = (px[i * 4] / 255) * TALL;
  const near = blur(heights, 3), wide = blur(heights, 11), { tone, wet } = macro(), data = new Uint8Array(GRID * GRID * 4);
  for (let i = 0; i < heights.length; i++) data.set([(near[i] / TALL) * 255, (wide[i] / TALL) * 255, tone[i] * 255, wet[i] * 255], i * 4);
  const map = new THREE.DataTexture(data, GRID, GRID);
  map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  uniforms.yardMap.value = map;

  const outline = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: "void main(){ vec4 w = modelMatrix * vec4(position, 1.); vec3 n = normalize(mat3(modelMatrix) * normal); float d = distance(w.xyz, cameraPosition); gl_Position = projectionMatrix * viewMatrix * vec4(w.xyz + n * (.0035 * d + .002), 1.); }", fragmentShader: "void main(){ gl_FragColor = vec4(1., .83, 0., 1.); }" }));
  outline.visible = false; outline.matrixAutoUpdate = false; outline.frustumCulled = false;
  scene.add(outline);
  const solid = [C0()];
  function C0() { return { x0: -6.1, x1: -0.2, z0: -4.9, z1: -2.15, h: 2.5 }; }

  return {
    scene, kinds, used, items, atlas, plain: (k) => (k.material === trim ? plainTrim : plain), env: env.texture,
    heightAt(x, z) {
      for (const b of solid) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return b.h;
      const i = Math.floor(((x + BOX / 2) / BOX) * GRID), j = Math.floor(((BOX / 2 - z) / BOX) * GRID);
      return i < 0 || j < 0 || i >= GRID || j >= GRID ? 0 : heights[j * GRID + i];
    },
    setMode(mode) {
      if (mode === "separate" && !separate.children.length) for (const it of items) { const m = new THREE.Mesh(it.kind.geometry, it.kind.material); m.matrixAutoUpdate = false; m.matrix.copy(it.matrix); m.castShadow = m.receiveShadow = true; separate.add(m); }
      things.remove(instanced, separate);
      things.add(mode === "separate" ? separate : instanced);
    },
    pick(ray) {
      instanced.updateMatrixWorld();
      const hits = ray.intersectObjects(instanced.children, false), wall = ray.intersectObject(place.steel, false)[0];
      if (!hits.length || (wall && wall.distance < hits[0].distance)) return null;
      return hits[0].object.userData.kind.items[hits[0].instanceId];
    },
    outline(it) { outline.visible = !!it; if (it) { outline.geometry = it.kind.geometry; outline.matrix.copy(it.matrix); outline.updateMatrixWorld(true); } },
    dispose() {
      map.dispose(); env.dispose(); sun.dispose(); atlas.dispose(); plain.dispose(); plainTrim.dispose(); outline.material.dispose();
      for (const o of [ground, ...Object.values(place)]) { o.geometry.dispose(); for (const t of Object.values(o.material)) if (t?.isTexture) t.dispose(); o.material.dispose(); o.dispose?.(); }
      for (const t of Object.values(trim)) if (t?.isTexture) t.dispose();
      trim.dispose();
      for (const k of used) k.geometry.dispose();
      for (const m of instanced.children) m.dispose();
    },
  };
}
