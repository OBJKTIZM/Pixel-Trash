/* Shared parts library: a labeled tray of six parts, and twelve items that use them. */
import * as THREE from "three";
import { countMesh } from "../../app/engine.js";
import { makeBooth } from "../../app/booth.js";
import { compareGeometry } from "../../examples/lib/pilota-can.js";
import { ITEMS, PARTS, part, partsOf } from "../../examples/lib/b04-parts.js";
import { makeShot } from "../../examples/lib/b04-kit.js";

const KEYS = Object.keys(PARTS), VIEW = { yaw: 0.5, pitch: 0.42 };
const PART_TURN = { cap: 0.5, nozzle: 0.5, wire: 0.75, grip: 0.1, ring: -0.9, lid: 0.5 };
// A part standing on the floor of its compartment, in the middle.
function trayPart(key) {
  const holder = new THREE.Group(), o = part(key, key === "grip" ? "#dfe3e6" : key === "nozzle" ? "#c8402f" : key === "lid" ? "#e4e1d8" : undefined);
  const b = new THREE.Box3().setFromObject(o, true), c = b.getCenter(new THREE.Vector3());
  o.position.set(-c.x, -b.min.y, -c.z);
  holder.add(o);
  holder.userData.size = b.getSize(new THREE.Vector3());
  return holder;
}
const glow = () => new THREE.MeshStandardMaterial({ color: 0xff1f80, emissive: 0xff1470, emissiveIntensity: 0.35, roughness: 0.5 });
// A dark compartment behind a part, so pale parts show.
function drawWell(canvas) {
  const x = canvas.getContext("2d"), { width: w, height: h } = canvas, g = x.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h * 0.4, Math.max(w, h) * 0.7);
  g.addColorStop(0, "#3b4147"); g.addColorStop(1, "#22262a");
  x.globalCompositeOperation = "destination-over"; x.fillStyle = g; x.fillRect(0, 0, w, h); x.globalCompositeOperation = "source-over";
}
function fade(canvas) {
  const x = canvas.getContext("2d");
  x.globalCompositeOperation = "destination-in"; x.fillStyle = "rgba(0,0,0,.36)"; x.fillRect(0, 0, canvas.width, canvas.height); x.globalCompositeOperation = "source-over";
}

export default {
  title: "Shared parts library",
  intro: "A tray of six parts, and twelve items that use them. Click a part to light it up on the items, and again to clear. Drag to turn the items.",
  about: "Many items share the same caps, nozzles, handles and tabs. Modeling each part once saves work, keeps quality even, and lets one fix reach every item that uses it. Copies here can change color but not shape or size, so a part that must fit differently needs a version of its own.",
  notes: "Every part and item fills its own space, so sizes aren't comparable. Every copy on an item is compared with the tray's part, number by number. Brands are invented.",
  tools: [{ key: "part", label: "Part", type: "choice", value: "cap", options: [["", "None"], ...KEYS.map((k) => [k, PARTS[k].name])] }],
  async start(state, kit) {
    const booth = makeBooth(), look = { ...VIEW }, lit = glow();
    const items = ITEMS.map(({ name, build }) => {
      const shot = makeShot(booth, VIEW), object = build();
      shot.show(object);
      const found = partsOf(object);
      return { name, shot, keys: [...new Set(found.map((o) => o.userData.part))], found: found.map((o) => ({ o, key: o.userData.part, material: o.material })) };
    });
    const users = (key) => items.filter((i) => i.keys.includes(key));
    const wells = KEYS.map((key) => {
      const shot = makeShot(booth, { shadow: 0.7, pitch: 0.5, yaw: PART_TURN[key] }), object = trayPart(key);
      shot.show(object, { pad: key === "wire" ? 1 : 1.15 });
      const model = object.children[0];
      // Compare every copy on the items with this one, number by number
      const copies = items.flatMap((i) => i.found.filter((f) => f.key === key).map((f) => f.o));
      const scale = new THREE.Vector3(), same = copies.filter((o) => { o.updateWorldMatrix(true, false); o.getWorldScale(scale); return compareGeometry(o.geometry, model.geometry).different === 0 && Math.abs(scale.x - 1) + Math.abs(scale.y - 1) + Math.abs(scale.z - 1) < 1e-6; }).length;
      return { key, shot, copies: copies.length, same, tris: countMesh(model).tris, size: object.userData.size };
    });
    const well = () => wells.find((w) => w.key === state.part), across = (w) => `${Math.round(Math.max(w.size.x, w.size.y, w.size.z) * 1000)} mm`, uses = (i) => !state.part || i.keys.includes(state.part);
    function light() { for (const i of items) for (const f of i.found) f.o.material = state.part === f.key ? lit : f.material; }
    light();
    const windows = items.map((i) => ({
      label: i.name, lines: i.keys.map((k) => PARTS[k].name.toLowerCase()).join(", "), on: () => state.part && i.keys.includes(state.part),
      draw(c, v) { i.shot.draw(c, v); if (!uses(i)) fade(c); },
    }));
    function title() {
      const w = well();
      if (!w) return `${wells.length} parts, placed ${wells.reduce((n, q) => n + q.copies, 0)} times on ${items.length} items.`;
      const list = users(w.key).map((i) => i.name.toLowerCase());
      return `${PARTS[w.key].name}: on the ${list.join(", ").replace(/, ([^,]*)$/, " and $1")}. ${w.same} of ${w.copies} copies match the tray's shape and size exactly.`;
    }
    return {
      look, lo: -0.2, hi: 1.2,
      pick(i) { if (i >= wells.length) return; const key = wells[i].key; kit.set({ part: state.part === key ? "" : key }); light(); kit.refresh(); },
      groups: [
        { title: "The tray", windows: wells.map((w) => ({ label: PARTS[w.key].name, lines: `on ${users(w.key).length} items`, on: () => state.part === w.key, draw(c) { w.shot.draw(c); drawWell(c); } })) },
        { title, windows: windows.slice(0, 6) },
        { windows: windows.slice(6) },
      ],
      numbers() { const w = well(); return w ? [["Triangles", w.tris.toLocaleString()], ["Across", across(w)], ["Items", users(w.key).length], ["Copies", w.copies], ["Exact copies", w.same]] : [["Parts", wells.length], ["Items", items.length], ["Copies", wells.reduce((n, q) => n + q.copies, 0)]]; },
      table: () => ({ head: ["Part", "Triangles", "Across", "Items", "Copies", "Exact"], rows: wells.map((w) => [PARTS[w.key].name, w.tris.toLocaleString(), across(w), users(w.key).length, w.copies, w.same]) }),
      update: light,
    };
  },
};
