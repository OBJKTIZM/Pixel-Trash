/* A bank of ordinary items for the b14 cards: pack models from assets/, and items built by b04-parts and b04-items.

   ITEMS          [{ id, name, load, stand, accept, near }, ...]
     stand        turns a model that was made lying down upright
     accept       other names that mean the same thing
     near         looser names: the right family, not the item itself
   loadItem(id)   a THREE.Group with its base at y = 0, centered. Loaded once and kept. Wrap it, don't change it. */
import * as THREE from "three";
import { loadModel } from "../../app/viewer.js";
import { buildSprayer } from "./b04-items.js";
import { ITEMS as MADE } from "./b04-parts.js";

const asset = (path) => () => loadModel(new URL(`../../../assets/${path}.glb`, import.meta.url).href);
const made = (name) => async () => MADE.find((m) => m.name === name).build();

export const ITEMS = [
  { id: "can", name: "Drinks can", load: asset("test/a-drinks-can"), accept: ["can", "soda can", "soft drink can", "beer can", "pop can", "drink can", "soda"], near: ["tin", "food can", "cylinder", "container"] },
  { id: "beans", name: "Food tin", load: made("Bean tin"), accept: ["tin", "tin can", "food can", "bean tin", "bean can", "beans", "can of beans", "soup can", "canned food", "tin of beans"], near: ["can", "drinks can", "cylinder", "container"] },
  { id: "jar", name: "Jam jar", load: asset("test/f-jam-jar"), accept: ["jar", "jelly jar", "jam", "glass jar", "preserves jar"], near: ["bottle", "container", "glass", "tin", "can"] },
  { id: "spray", name: "Spray can", load: asset("extra/aerosol-can_02"), accept: ["aerosol", "aerosol can", "spray paint", "spray paint can", "deodorant", "hairspray", "air freshener"], near: ["can", "bottle", "spray bottle", "spray"] },
  { id: "wine", name: "Wine bottle", load: asset("extra/glass-bottle_02"), accept: ["bottle of wine", "glass bottle", "wine"], near: ["bottle", "beer bottle", "water bottle"] },
  { id: "water", name: "Water bottle", load: made("Water bottle"), accept: ["plastic bottle", "drinks bottle", "drink bottle", "soda bottle", "plastic water bottle"], near: ["bottle", "container"] },
  { id: "milk", name: "Milk jug", load: made("Milk bottle"), accept: ["milk bottle", "jug", "jug of milk", "gallon jug", "milk"], near: ["bottle", "container", "detergent bottle", "carton"] },
  { id: "sprayer", name: "Spray bottle", load: async () => buildSprayer(), accept: ["trigger sprayer", "cleaner", "cleaner bottle", "trigger spray", "cleaning spray", "sprayer"], near: ["bottle", "spray", "spray can"] },
  { id: "coffee", name: "Coffee cup", load: made("Coffee cup"), accept: ["paper cup", "takeaway cup", "takeaway coffee cup", "to go cup", "disposable cup", "coffee", "takeout cup"], near: ["cup", "mug", "tub", "soup cup"] },
  { id: "paint", name: "Paint tin", load: asset("extra/paint-tin_02"), accept: ["paint can", "tin of paint", "can of paint", "open paint tin", "paint pot"], near: ["tin", "can", "bucket", "paint", "pot"] },
  { id: "carton", name: "Milk carton", load: asset("extra/milk-carton_01"), accept: ["carton", "carton of milk", "juice carton", "drinks carton", "milk"], near: ["box", "container"] },
  { id: "parcel", name: "Parcel", load: asset("test/b-parcel"), accept: ["box", "cardboard box", "package", "shipping box", "delivery box", "carton box"], near: ["crate", "carton", "pizza box"] },
  { id: "pizza", name: "Pizza box", load: asset("extra/pizza-box"), accept: ["pizza", "takeaway box", "takeout box"], near: ["box", "parcel", "newspaper", "book", "cardboard box"] },
  { id: "crisps", name: "Crisp packet", load: asset("test/c-crisp-packet"), accept: ["chip bag", "chips bag", "bag of chips", "packet of crisps", "crisps", "chips", "bag of crisps", "snack bag", "chip packet", "crisp bag"], near: ["bag", "packet", "wrapper", "pillow"] },
  { id: "shoe", name: "Old shoe", load: asset("extra/old-shoe_01"), accept: ["shoe", "sneaker", "trainer", "old trainer", "old sneaker"], near: ["boot", "slipper", "footwear"] },
  { id: "bag", name: "Trash bag", load: asset("extra/rubbish-bag_01"), accept: ["rubbish bag", "bin bag", "garbage bag", "bin liner", "refuse sack", "bag of trash", "sack"], near: ["bag", "trash", "rubbish"] },
  { id: "tire", name: "Tire", load: asset("extra/tyre"), accept: ["tyre", "car tire", "car tyre", "rubber tire"], near: ["wheel", "ring", "rubber ring"] },
  { id: "bear", name: "Teddy bear", load: asset("test/d-teddy-bear"), stand: [0, 0, -Math.PI / 2], accept: ["teddy", "bear", "stuffed bear", "stuffed animal", "plush", "soft toy", "stuffed toy"], near: ["toy", "doll", "animal"] },
  { id: "chair", name: "Garden chair", load: asset("extra/garden-chair"), accept: ["chair", "plastic chair", "lawn chair", "patio chair", "broken chair"], near: ["seat", "furniture", "stool"] },
  { id: "tv", name: "Television", load: asset("extra/television"), accept: ["tv", "old tv", "tv set", "broken tv", "old television", "crt"], near: ["monitor", "screen", "radio", "microwave"] },
];
export const itemOf = (id) => ITEMS.find((i) => i.id === id);

const kept = new Map();
export function loadItem(id) {
  if (!kept.has(id)) kept.set(id, (async () => {
    const it = itemOf(id), inner = await it.load(), out = new THREE.Group();
    if (it.stand) inner.rotation.set(...it.stand);
    out.add(inner);
    out.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(out, true), mid = box.getCenter(new THREE.Vector3());
    inner.position.add(new THREE.Vector3(-mid.x, -box.min.y, -mid.z));
    out.updateMatrixWorld(true);
    return out;
  })().catch((err) => { kept.delete(id); throw err; }));
  return kept.get(id);
}
// A copy that shares geometry. Materials are shared too, unless recolor makes a new one per mesh.
export function copyOf(object, recolor) {
  const out = object.clone(true);
  if (recolor) out.traverse((o) => { if (o.isMesh) o.material = recolor(o.material); });
  return out;
}
