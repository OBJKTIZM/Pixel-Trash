/* All 32 model files in assets/test and assets/extra, with a room for each (a stated guess) and the turn that stands it upright.
   Rooms are one person's sorting, not a catalog rule. */
import { MODELS } from "./b13-glb.js";
import { sceneOf } from "./b13-view.js";
import { UP } from "./b15-lineup.js";
import { stood } from "./b15-kit.js";

const H = Math.PI / 2;
export const ROOMS = {
  Kitchen: ["can", "crushed", "packet", "packet2", "jar", "tin", "cereal", "milk", "egg", "pizza", "cup", "glass", "plastic", "mug"],
  Garage: ["aerosol", "aerosol2", "aerosol3", "aerosol4", "aerosol5", "paint", "tyre", "drum"],
  "Living room": ["tv", "bear", "paper", "cig"],
  Cleaning: ["spray", "bag"],
  Yard: ["chair"],
  Clothing: ["shoe"],
  Street: ["trolley"],
  "Post and packing": ["parcel"],
  Bathroom: [],
  Office: [],
};
const POSE = {
  cig: { stand: [0, 0, H], yaw: H + 0.35 }, cereal: { stand: [0, 0, H], yaw: H + 0.35 }, bear: { stand: [0, 0, -H], yaw: -H + 0.25 }, packet: { stand: [1.2, 0, 0], yaw: 0.22 }, packet2: { stand: [1.2, 0, 0], yaw: 0.22 },
  tyre: { stand: UP.tire, yaw: -0.8 }, tv: { stand: UP.tv, yaw: 0.35 }, drum: { stand: UP.drum, yaw: 0.9 }, jar: { yaw: 0.75 }, tin: { yaw: 0.9 }, paint: { yaw: 0.3 }, milk: { yaw: 0.45 }, spray: { yaw: -0.7 }, parcel: { yaw: 0.5 }, pizza: { yaw: 0.5 }, paper: { yaw: 0.5 }, egg: { yaw: 0.5 }, shoe: { yaw: 0.5 }, mug: { yaw: 0.4 }, chair: { yaw: 0.6 }, trolley: { yaw: 0.6 },
};
export { MODELS };
export const modelOf = (id) => MODELS.find((m) => m.id === id);
export const roomOf = (id) => Object.keys(ROOMS).find((r) => ROOMS[r].includes(id));
export const loadUpright = async (id) => stood(await sceneOf(modelOf(id).url), POSE[id]);
