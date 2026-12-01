/* Twenty items and where they stand, for the lineup card. Pack models are turned upright; four items are built by other cards' generators.
   Every size is the file's own. Nothing is scaled here. */
import * as THREE from "three";
import { ITEMS as PARTS } from "./b04-parts.js";
import { texture } from "./b08-kit.js";
import { ITEMS as TRIM, trimSheet } from "./b08-trim.js";
import { buildContainer } from "./b12-bin.js";
import { loadCart } from "./b12-cart.js";
import { bucket } from "./b13-sockets.js";
import { asset, stood } from "./b15-kit.js";

const Q = (list, before) => { const q = new THREE.Quaternion(...list); return (before ? new THREE.Quaternion(...before).multiply(q) : q).normalize().toArray(); };
const H = Math.PI / 2;
// Turns found by fitting the smallest box around each model as it lies.
export const UP = { tire: Q([-0.0528, -0.017, 0.7069, 0.7051]), tv: Q([-0.4493, -0.5506, -0.4914, 0.5035], [0.5, 0.5, 0.5, 0.5]), drum: Q([-0.6079, 0.3027, -0.3818, 0.6269], [0, 0, 1, 0]) };

async function sackTruck() {
  const s = trimSheet(), it = TRIM.find(([id]) => id === "truck")[2](), g = it.geometry ?? it.g;
  const orm = texture(s.orm, { repeat: true });
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: texture(s.color, { srgb: true, repeat: true }), roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, normalMap: texture(s.normal, { repeat: true }), side: THREE.DoubleSide }));
}
const made = (name) => async () => PARTS.find((p) => p.name === name).build();
export const ITEMS = [
  { id: "cig", name: "Cigarette packet", load: () => asset("extra/cigarette-packet_01"), stand: [0, 0, H], yaw: H + 0.3 },
  { id: "can", name: "Drinks can", load: () => asset("test/a-drinks-can"), yaw: 0.4 },
  { id: "cup", name: "Coffee cup", load: () => asset("extra/coffee-cup_01"), yaw: 0.4 },
  { id: "jar", name: "Jam jar", load: () => asset("test/f-jam-jar"), yaw: 0.75 },
  { id: "paint", name: "Paint tin", load: () => asset("extra/paint-tin_02"), yaw: 0.2 },
  { id: "tin", name: "Opened tin", load: () => asset("extra/tin-can_01"), yaw: 0.9 },
  { id: "milk", name: "Milk carton", load: () => asset("extra/milk-carton_01"), yaw: 0.4 },
  { id: "spray", name: "Aerosol can", load: () => asset("test/e-aerosol-can"), yaw: 0.3 },
  { id: "water", name: "Water bottle", load: made("Water bottle"), made: true },
  { id: "bear", name: "Teddy bear", load: () => asset("test/d-teddy-bear"), stand: [0, 0, -H], yaw: -H + 0.2 },
  { id: "glass", name: "Glass bottle", load: () => asset("extra/glass-bottle_02"), yaw: 0.3 },
  { id: "bucket", name: "Bucket", load: async () => bucket("#2f6fb0").object, made: true, yaw: 0.3 },
  { id: "cereal", name: "Cereal box", load: () => asset("extra/cereal-box_01"), stand: [0, 0, H], yaw: H + 0.3 },
  { id: "bag", name: "Trash bag", load: () => asset("extra/rubbish-bag_01") },
  { id: "tire", name: "Tire", load: () => asset("extra/tyre"), stand: UP.tire, yaw: -1.05 },
  { id: "tv", name: "Television", load: () => asset("extra/television"), stand: UP.tv, yaw: 0.25 },
  { id: "drum", name: "Oil drum", load: () => asset("extra/oil-drum"), stand: UP.drum, yaw: 0.9 },
  { id: "bin", name: "Wheeled bin", load: async () => buildContainer("bin").group, made: true, yaw: 0.4 },
  { id: "cart", name: "Shopping cart", load: async () => { const g = new THREE.Group(); g.add((await loadCart()).group.clone(true)); return g; }, shared: true, yaw: 0.9 },
  { id: "truck", name: "Sack truck", load: sackTruck, made: true, yaw: 0.45 },
];
// light: leaves out the two items whose textures take a moment to bake
export async function loadRow({ light = false } = {}) {
  const list = await Promise.all(ITEMS.filter((it) => !light || !["bucket", "truck"].includes(it.id)).map(async (it) => {
    const object = stood(await it.load(), it), box = new THREE.Box3().setFromObject(object, true);
    return { ...it, object, size: box.getSize(new THREE.Vector3()), box };
  }));
  return list.sort((a, b) => a.size.y - b.size.y);
}
