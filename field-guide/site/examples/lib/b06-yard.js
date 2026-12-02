/* A littered yard made four ways from the same items, for the shared materials card.
   Every item is one mesh with one 512 px texture set. The four versions differ only in how materials and meshes are shared. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { loadModel, loadTestModel } from "../../app/viewer.js";
import { PRESETS, buildGeometry, paintLabel } from "./pilota-can.js";
import { el, rng } from "./pilotb-booth.js";
import { TAU, canvasTexture, hue } from "./b06-kit.js";

const CELL = 512, COLUMNS = 4;
const extra = (name) => loadModel(new URL(`../../../assets/extra/${name}.glb`, import.meta.url).href);
const cell = () => el("canvas", { width: CELL, height: CELL });

function fromCan(params) {
  const { color, surface } = paintLabel(params), c = cell(), o = cell();
  c.getContext("2d").drawImage(color, 0, 0, CELL, CELL);
  o.getContext("2d").drawImage(surface, 0, 0, CELL, CELL);
  return { geometry: buildGeometry(params), color: c, surface: o };
}
// A model with one material. Its file stores pictures top row first, so v is turned over to match the canvases.
async function fromModel(load) {
  const model = await load;
  let mesh = null;
  model.updateMatrixWorld(true);
  model.traverse((o) => { if (o.isMesh) mesh = o; });
  const m = mesh.material, c = cell(), o = cell(), x = c.getContext("2d"), y = o.getContext("2d"), src = mesh.geometry.applyMatrix4(mesh.matrixWorld);
  x.drawImage(m.map.image, 0, 0, CELL, CELL);
  x.globalCompositeOperation = "multiply"; x.fillStyle = `#${m.color.getHexString()}`; x.fillRect(0, 0, CELL, CELL);
  y.fillStyle = `rgb(255,${Math.round(m.roughness * 255)},${Math.round(m.metalness * 255)})`; y.fillRect(0, 0, CELL, CELL);
  const geometry = new THREE.BufferGeometry();
  for (const k of ["position", "normal", "uv"]) geometry.setAttribute(k, new THREE.Float32BufferAttribute(Array.from(src.attributes[k].array), src.attributes[k].itemSize));
  geometry.setIndex([...src.index.array]);
  const { uv } = geometry.attributes;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  m.map.dispose(); m.dispose(); src.dispose();
  return { geometry, color: c, surface: o };
}
const drink = (brand, at, extraParams = {}) => fromCan({ ...PRESETS.drink, sides: 12, rings: 3, brand, hue: at, ...extraParams });

let kinds = null;
// lie: the height of its middle when it lies on its side, for things that roll.
export const loadKinds = () => (kinds ??= Promise.all([
  drink("ZINDARO", 16), drink("MELLQUAY", 205), drink("BRISKO", 120, { crush: 0.34, dents: 2, seed: 5 }),
  fromCan({ ...PRESETS.fish, sides: 12 }), fromCan({ ...PRESETS.food, sides: 10, ribs: 2 }),
  fromModel(loadTestModel("c-crisp-packet")), fromModel(extra("crisp-packet_02")), fromModel(extra("egg-carton_01")),
]).then((list) => list.map((k, i) => ({ ...k, lie: [0.0335, 0.0335, 0.034, 0, 0.038, 0, 0, 0][i], name: ["Orange soda", "Blue soda", "Crushed soda", "Fish tin", "Bean tin", "Crisps", "Crisps, other flavor", "Egg carton"][i] }))));
const ODDS = [0, 1, 2, 4, 5, 3, 0, 6, 2, 1, 7, 4, 0, 5, 1, 6, 2, 3];

// Where each item lies. The first n items always fill a round patch.
export const SPACING = 0.108;
export function places(total, list) {
  const rnd = rng(31), out = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), turn = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < total; i++) {
    const r = SPACING * Math.sqrt(i + 0.3), a = i * 2.39996 + (rnd() - 0.5) * 0.1, kind = ODDS[Math.floor(rnd() * ODDS.length)], { lie } = list[kind];
    const down = lie && rnd() < 0.72, y = down ? lie : 0;
    q.setFromAxisAngle(UP, rnd() * TAU);
    if (down) q.multiply(turn.setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))).multiply(turn.setFromAxisAngle(UP, rnd() * TAU));
    const spot = new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
    if (down) spot.add(new THREE.Vector3(0, -0.055, 0).applyQuaternion(q));      // the pivot is at the base, so lay it about its middle
    out.push({ kind, matrix: m.compose(spot, q, new THREE.Vector3(1, 1, 1)).clone() });
  }
  return out;
}

/* Each version: { meshes, show(n) }. Textures are shared by all four, so only materials and meshes differ. */
export function makeVersions(list, total) {
  const spots = places(total, list);
  const own = list.map((k) => ({ map: canvasTexture(k.color), orm: canvasTexture(k.surface, { srgb: false }) }));
  const sheet = el("canvas", { width: CELL * COLUMNS, height: CELL * Math.ceil(list.length / COLUMNS) }), sheetO = el("canvas", { width: sheet.width, height: sheet.height });
  list.forEach((k, i) => { const at = [(i % COLUMNS) * CELL, Math.floor(i / COLUMNS) * CELL]; sheet.getContext("2d").drawImage(k.color, ...at); sheetO.getContext("2d").drawImage(k.surface, ...at); });
  const atlas = { map: canvasTexture(sheet), orm: canvasTexture(sheetO, { srgb: false }) };
  const material = (t) => new THREE.MeshStandardMaterial({ map: t.map, roughnessMap: t.orm, metalnessMap: t.orm, roughness: 1, metalness: 1 });
  const separate = (materialFor) => {
    const meshes = spots.map(({ kind, matrix }, i) => {
      const o = new THREE.Mesh(list[kind].geometry, materialFor(kind, i));
      o.matrixAutoUpdate = false;
      o.matrix.copy(matrix);
      return o;
    });
    return { meshes, show(n) { meshes.forEach((o, i) => { o.visible = i < n; }); } };
  };
  const byKind = own.map(material);

  const unique = separate((kind) => material(own[kind]));
  const shared = separate((kind) => byKind[kind]);

  const order = list.map((_, k) => spots.flatMap((s, i) => (s.kind === k ? [i] : [])));
  const instances = order.map((ids, k) => {
    const o = new THREE.InstancedMesh(list[k].geometry, byKind[k], Math.max(1, ids.length));
    ids.forEach((id, j) => o.setMatrixAt(j, spots[id].matrix));
    o.frustumCulled = false;
    return o;
  });
  const instanced = { meshes: instances, show(n) { instances.forEach((o, k) => { o.count = order[k].filter((id) => id < n).length; o.visible = o.count > 0; }); } };

  // One mesh: every item baked into place, with its UVs moved to its part of the sheet.
  const rows = sheet.height / CELL, ends = [];
  let end = 0;
  const baked = mergeGeometries(spots.map(({ kind, matrix }) => {
    const g = list[kind].geometry.clone().applyMatrix4(matrix), { uv } = g.attributes, cx = kind % COLUMNS, cy = Math.floor(kind / COLUMNS), inset = 1 / CELL;
    for (let i = 0; i < uv.count; i++) {
      const u = THREE.MathUtils.clamp(uv.getX(i), inset, 1 - inset), v = THREE.MathUtils.clamp(uv.getY(i), inset, 1 - inset);
      uv.setXY(i, (cx + u) / COLUMNS, 1 - (cy + 1 - v) / rows);
    }
    end += g.index.count;
    ends.push(end);
    return g;
  }));
  const one = new THREE.Mesh(baked, material(atlas));
  one.frustumCulled = false;
  const merged = { meshes: [one], show(n) { baked.setDrawRange(0, ends[n - 1] ?? 0); } };

  return [unique, shared, instanced, merged];
}

// Flat colors, one per mesh or one per material, so draw calls can be seen.
export function colorSets(version) {
  const made = new Map(), paint = (i) => { if (!made.has(i)) made.set(i, new THREE.MeshLambertMaterial({ color: hue(i), toneMapped: false })); return made.get(i); };
  const real = version.meshes.map((o) => o.material), ids = [...new Set(real)], index = real.map((m) => ids.indexOf(m));
  return {
    apply(by) { version.meshes.forEach((o, i) => { o.material = by === "real" ? real[i] : paint(by === "call" ? i : index[i]); }); },
    free() { this.apply("real"); for (const m of made.values()) m.dispose(); },
  };
}
