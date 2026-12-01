/* The 32 model files in assets/test and assets/extra as a small library, for the b18 cards.

   ITEMS                 id, slug, name, room, words, text, alt. Everything written here is sample text
   factsOf(id)           measured from the file itself: { file, bytes, tris, verts, meshes, materials, textures, size, sha }
   allFacts()            the same for every item, as { id: facts }
   loadItem(id)          a fresh copy of the model, stood upright and turned toward the camera
   makeStudio(booth)     photographs items: picture(id, w, h) -> canvas, kept between openings

   Every size is of the model stood upright and unturned, in metres: width, height, depth. */
import * as THREE from "three";
import { MODELS, joined, readGlb } from "./b13-glb.js";
import { sceneOf } from "./b13-view.js";
import { UP } from "./b15-lineup.js";
import { makePhotos, stood } from "./b15-kit.js";

const H = Math.PI / 2;
// The shopping cart lies on its side in the file. Its wheel centers give the floor it once stood on.
const CART = (() => {
  const [a, b, c] = [[-0.428, 0.45, -0.416], [-0.428, -0.029, -0.448], [0.392, 0.043, -0.478]].map((p) => new THREE.Vector3(...p)), up = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  if (up.dot(a) > 0) up.negate();
  const side = a.clone().sub(b).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, up, side.clone().cross(up)).invert()).toArray();
})();
const POSE = {
  cig: { stand: [0, 0, H], yaw: H + 0.35 }, cereal: { stand: [0, 0, H], yaw: H + 0.35 }, bear: { stand: [0, 0, -H], yaw: -H + 0.25 }, packet: { stand: [1.2, 0, 0], yaw: 0.22 }, packet2: { stand: [1.2, 0, 0], yaw: 0.22 },
  tyre: { stand: UP.tire, yaw: -0.8 }, tv: { stand: UP.tv, yaw: 0.35 }, drum: { stand: UP.drum, yaw: 0.9 }, trolley: { stand: CART, yaw: 2.2 }, jar: { yaw: 0.75 }, tin: { yaw: 0.9 }, paint: { yaw: 0.3 }, milk: { yaw: 0.45 }, spray: { yaw: -0.7 }, parcel: { yaw: 0.5 }, pizza: { yaw: 0.5 }, paper: { yaw: 0.5 }, egg: { yaw: 0.5 }, shoe: { yaw: 0.5 }, mug: { yaw: 0.4 }, chair: { yaw: 0.6 },
};
export const poseOf = (id) => POSE[id] ?? {};

const list = (id, slug, name, room, words, text, alt) => ({ id, slug, name, room, words, text, alt, url: MODELS.find((m) => m.id === id).url, file: MODELS.find((m) => m.id === id).file });
export const ITEMS = [
  list("can", "drinks-can", "Drinks can", "Kitchen", "soda can beer can tin recycling", "An unopened blue drinks can with a white lightning stripe, a straight wall and two flat metal ends. It's the plain starting point for crushed, opened and rusted versions.", "Upright blue aluminum drinks can with a white zigzag stripe and silver ends."),
  list("crushed", "crushed-drinks-can", "Crushed drinks can", "Kitchen", "soda can flattened litter recycling", "An orange drinks can stamped down to less than half its height, with sharp folds running around the wall. The white stripes bend with the folds, so it reads as crushed from across a street.", "Orange and white drinks can crushed into a short, folded stump."),
  list("parcel", "parcel", "Parcel", "Post and packing", "cardboard box package delivery carton", "A taped cardboard parcel with this-way-up arrows, a shipping label and softened corners. Flat and wide, about the size of a pair of boots.", "Flat brown cardboard parcel sealed with tape, with two black arrows on the front and a shipping label on top."),
  list("packet", "crisp-packet-salt-vinegar", "Crisp packet, salt and vinegar", "Kitchen", "chip bag snack wrapper foil litter", "A puffed blue crisp packet with crimped ends and a dented foil body. The print is an invented brand, Spudlow.", "Blue foil crisp packet standing upright, with zigzag crimped ends and three crisps printed on the front."),
  list("bear", "lost-teddy-bear", "Lost teddy bear", "Living room", "toy plush doll stuffed animal abandoned", "A brown teddy bear in a green camp shirt. One eye is a button, the other is stitched shut, and the arm has split at the seam and is losing stuffing.", "Brown teddy bear in a green T-shirt with one button eye, one stitched eye and stuffing coming out of its arm."),
  list("aerosol", "spray-can-black", "Spray can, matte black", "Garage", "spray paint aerosol graffiti", "A black and yellow paint aerosol with a bare metal shoulder and a black spray cap. The label belongs to an invented brand, Tintro.", "Black and yellow spray paint can with a metal dome and a black nozzle."),
  list("jar", "jam-jar", "Jam jar", "Kitchen", "glass preserve raspberry lid", "A jar of raspberry jam under a crooked gingham lid, with a cream label and some jam left at the bottom. The glass is drawn as a solid surface.", "Glass jam jar with a tilted blue checked lid and a cream raspberry label."),
  list("tin", "opened-tin-can", "Opened tin can", "Kitchen", "food tin bean can soup can metal sharp lid", "A ribbed steel food tin, opened with the lid bent straight up and most of the paper label gone. A thin sheet of metal seen from both sides.", "Ribbed steel food tin with its lid bent upright and a torn yellow label."),
  list("cig", "cigarette-packet", "Cigarette packet", "Living room", "cigarettes smoking box litter", "A crumpled red flip-top cigarette packet, open, with torn foil showing. The brand, Corbel, is invented.", "Crumpled dark red cigarette packet with its flip top open and silver foil showing."),
  list("cereal", "cereal-box", "Cereal box", "Kitchen", "breakfast carton cardboard", "A torn cereal box with the inner bag sticking out of the top. A cartoon fox sells Cocoa Comets, an invented brand.", "Dark blue cereal box with a cartoon fox, its top torn open and the silver inner bag showing."),
  list("milk", "milk-carton", "Milk carton", "Kitchen", "gable top carton dairy", "A red and white gable-top milk carton with a sealed ridge. Very few triangles, for use in numbers.", "White milk carton with red bands and a folded gable top."),
  list("egg", "egg-carton", "Egg carton", "Kitchen", "egg box tray pulp cardboard", "An open gray pulp egg carton for six eggs, its lid folded back. Speckled recycled paper and soft, rounded cups.", "Open gray paper pulp egg carton with six empty cups."),
  list("pizza", "pizza-box", "Pizza box", "Kitchen", "takeout carton cardboard delivery", "A closed takeout pizza box with a red printed lid. A plain box, meant to be stacked or left on a wall.", "Closed flat pizza box with a red border and the word pizza on the lid."),
  list("cup", "coffee-cup", "Takeout coffee cup", "Kitchen", "paper cup lid hot drink", "A white paper coffee cup with a brown sleeve and a black plastic lid. It has no textures at all: every color is a material.", "White paper coffee cup with a brown cardboard sleeve and a black lid."),
  list("glass", "wine-bottle", "Wine bottle", "Kitchen", "glass bottle alcohol green", "A dark green glass bottle with a long neck and a red label. The glass is drawn as a solid surface.", "Dark green glass bottle with a red label."),
  list("plastic", "plastic-bottle", "Plastic bottle", "Kitchen", "milk juice bottle screw cap recycling", "A white plastic bottle with a red screw cap and a yellow paper band. No textures, so it can be recolored freely.", "White plastic bottle with a red cap and a plain yellow label."),
  list("spray", "trigger-spray-bottle", "Trigger spray bottle", "Cleaning", "cleaner kitchen sprayer", "A green kitchen cleaner bottle with a pinched waist and a red trigger head. The brand, Zindle, is invented.", "Bright green spray bottle with a red trigger and a lime label."),
  list("paint", "paint-tin", "Paint tin", "Garage", "paint can bucket drips decorating", "A one-liter paint tin with blue paint run down the wall over its label and a wire handle pushed to the back.", "Metal paint tin with thick blue drips running over a blue and white label."),
  list("mug", "broken-mug", "Broken mug", "Kitchen", "coffee cup ceramic shard chipped", "A white mug with a big piece missing from the rim and no handle left. It says World's okayest gardener, or most of it.", "White mug with green bands and a jagged piece broken out of the rim."),
  list("shoe", "worn-sneaker", "Worn sneaker", "Clothing", "shoe trainer canvas boot", "A green and yellow canvas sneaker with the sole peeling away at the toe and the laces hanging loose.", "Old green and yellow canvas sneaker with loose laces and a split sole."),
  list("paper", "folded-newspaper", "Folded newspaper", "Living room", "news print paper press", "A folded newspaper made from twelve triangles. The front page is gray blocks rather than readable text.", "Folded newspaper lying flat, with a masthead and gray columns."),
  list("bag", "trash-bag", "Trash bag", "Cleaning", "garbage bag bin liner rubbish black", "A full black trash bag tied at the neck, sagging onto the ground. Stretched plastic shows as shiny, uneven bulges.", "Full black plastic trash bag tied in a knot at the top."),
  list("tyre", "bald-tire", "Bald tire", "Garage", "tyre wheel rubber car", "A worn car tire with no tread left and raised lettering on the wall, modeled as a closed ring.", "Bald black car tire standing upright."),
  list("chair", "broken-garden-chair", "Broken garden chair", "Yard", "patio seat plastic furniture", "A cream plastic garden chair with snapped legs, lying the way it fell. The broken ends are modeled.", "Cream plastic garden chair lying tipped over with two broken legs."),
  list("trolley", "shopping-cart", "Shopping cart", "Street", "trolley supermarket wire basket", "A wire shopping cart with one wheel missing and a bent frame. The wire is real geometry, not a cutout.", "Wire shopping cart with a red handle and one wheel missing."),
  list("tv", "smashed-television", "Smashed television", "Living room", "tv set crt screen antenna retro", "A wooden-cased tube television with a star-shaped crack in the screen and a bent rabbit-ear antenna.", "Old wooden television with a cracked dark screen and a bent wire antenna."),
  list("drum", "oil-drum", "Oil drum", "Garage", "barrel fuel steel rust 200 liter", "A blue steel drum with a cream band, two rolling hoops and rust through the wall near the base.", "Dented blue steel oil drum with a cream band and rust holes near the bottom."),
  list("packet2", "crisp-packet-cheese-onion", "Crisp packet, cheese and onion", "Kitchen", "chip bag snack wrapper foil litter", "The green flavor of the Spudlow crisp packet. Same shape as the blue one, different print.", "Green foil crisp packet with zigzag crimped ends and crisps printed on the front."),
  list("aerosol2", "deodorant-can-blue", "Deodorant can, blue", "Bathroom", "aerosol body spray", "A blue deodorant aerosol with a white cap. Same shape as the paint cans, with a label for an invented brand.", "Blue and white deodorant aerosol with a white cap."),
  list("aerosol3", "spray-can-green", "Spray can, satin green", "Garage", "spray paint aerosol graffiti", "The green version of the Tintro paint aerosol, with a red cap and a pale label.", "Pale green spray paint can with a red nozzle."),
  list("aerosol4", "spray-can-red", "Spray can, gloss red", "Garage", "spray paint aerosol graffiti", "The red version of the Tintro paint aerosol, with a pale label and a red cap.", "Red and white spray paint can with a metal dome and a red nozzle."),
  list("aerosol5", "deodorant-can-teal", "Deodorant can, teal", "Bathroom", "aerosol body spray", "The teal deodorant aerosol from the same invented brand as the blue one.", "Teal and white deodorant aerosol with a red cap."),
];
export const itemOf = (id) => ITEMS.find((i) => i.id === id);
export const ROOMS = [...new Set(ITEMS.map((i) => i.room))].sort();

/* ---------- Measuring ---------- */
// What each material name in the files is called on a page.
const MATERIALS = { paintedSteel: "Painted steel", tinplate: "Tinplate", aluminium: "Aluminum", card: "Cardboard", paper: "Paper", foil: "Foil", glass: "Glass", plastic: "Plastic", steel: "Steel", rubber: "Rubber", fabric: "Fabric", ceramic: "Ceramic", pulp: "Paper pulp", wood: "Wood", bag: "Plastic film" };
const named = (m) => MATERIALS[(m.name ?? "").replace(/_\d+$/, "")] ?? m.name;
const known = new Map();
async function measure(item) {
  const glb = await readGlb(item.url), { pos } = joined(glb), stand = poseOf(item.id).stand;
  const q = new THREE.Quaternion(), v = new THREE.Vector3(), box = new THREE.Box3();
  if (stand?.length === 4) q.set(...stand).normalize(); else if (stand) q.setFromEuler(new THREE.Euler(...stand));
  for (let i = 0; i < pos.length; i += 3) box.expandByPoint(v.set(pos[i], pos[i + 1], pos[i + 2]).applyQuaternion(q));
  const s = box.getSize(v);
  const sha = [...new Uint8Array(await crypto.subtle.digest("SHA-256", glb.bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
  return {
    file: item.file.split("/")[1], path: `assets/${item.file}`, bytes: glb.bytes.length, sha, meshes: glb.prims.length,
    tris: glb.prims.reduce((n, p) => n + p.index.length / 3, 0), verts: glb.prims.reduce((n, p) => n + p.pos.length / 3, 0),
    materials: [...new Set(glb.prims.map((p) => named(p.material)))], slots: glb.json.materials.length,
    textures: glb.images.map((i) => [i.w, i.h]), size: [s.x, s.y, s.z],
  };
}
export function factsOf(id) {
  if (!known.has(id)) known.set(id, measure(itemOf(id)).catch((e) => { known.delete(id); throw e; }));
  return known.get(id);
}
export const allFacts = async () => Object.fromEntries(await Promise.all(ITEMS.map(async (i) => [i.id, await factsOf(i.id)])));
export const loadItem = async (id, { yaw } = {}) => stood(await sceneOf(itemOf(id).url), { ...poseOf(id), ...(yaw === undefined ? {} : { yaw }) });

/* ---------- Photographs ---------- */
const kept = new Map();
export function makeStudio(booth, look = {}) {
  const photos = makePhotos(booth, look);
  let queue = Promise.resolve(), dead = false;
  return {
    // A canvas of one item. Asking twice for the same size gives the same canvas.
    picture(id, w = 240, h = 240, shot = {}) {
      const key = JSON.stringify([id, w, h, shot, look]);
      if (kept.has(key)) return Promise.resolve(kept.get(key));
      return (queue = queue.catch(() => {}).then(async () => {
        if (dead) return null;
        const object = await loadItem(id);
        if (dead) return null;
        const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
        photos.put(object);
        photos.shoot(c, shot);
        photos.free();
        kept.set(key, c);
        return c;
      }));
    },
    free() { dead = true; photos.free(); },
  };
}
