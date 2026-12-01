/* Shared parts library: a labeled tray of six parts, and twelve items that use them. */
import * as THREE from "three";
import { countMesh } from "../viewer.js";
import { make, mountCard } from "../lesson.js";
import { makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { compareGeometry } from "./lib/pilota-can.js";
import { ITEMS, PARTS, part, partsOf } from "./lib/b04-parts.js";
import { makeShot } from "./lib/b04-kit.js";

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
const TRAY = "background:linear-gradient(#565c63,#43484e);border-radius:14px;padding:10px;box-shadow:inset 0 2px 0 rgb(255 255 255/.18),inset 0 -3px 0 rgb(0 0 0/.35)";
const WELL = "background:radial-gradient(circle at 50% 40%,#33383d,#22262a);box-shadow:inset 0 4px 9px rgb(0 0 0/.65),0 1px 0 rgb(255 255 255/.14)";

async function body(el) {
  const booth = makeBooth(), tray = make("div"), status = make("p"), shelf = make("div"), turn = { ...VIEW };
  el.append(tray, status, shelf);
  tray.style.cssText = `${TRAY};display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:8px`;
  shelf.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:8px;border-radius:12px;user-select:none";
  status.style.cssText = "margin:0;max-width:none;min-height:2.8em;font-size:15px;color:var(--ink)";
  status.setAttribute("role", "status");
  if (!matchMedia("(max-width:700px)").matches) tray.style.gridTemplateColumns = shelf.style.gridTemplateColumns = "repeat(6,1fr)";

  const items = ITEMS.map(({ name, build }) => {
    const shot = makeShot(booth, VIEW), object = build(), canvas = make("canvas"), used = make("span"), box = make("div", {}, canvas, make("b", { textContent: name }), used);
    shot.show(object);
    box.style.cssText = "background:var(--g1);border-radius:10px;padding:4px 6px 8px;min-width:0;text-align:center;font-size:13px;line-height:1.3;transition:opacity .15s";
    canvas.style.cssText = "display:block;width:100%;height:clamp(96px,20vh,220px)";
    box.querySelector("b").style.cssText = "display:block;font-size:14px";
    used.style.cssText = "display:block;color:var(--mute)";
    shelf.append(box);
    const found = partsOf(object), keys = [...new Set(found.map((o) => o.userData.part))];
    used.textContent = keys.map((k) => PARTS[k].name.toLowerCase()).join(", ");
    return { name, shot, canvas, box, keys, found: found.map((o) => ({ o, key: o.userData.part, material: o.material })) };
  });
  const lit = glow();
  let chosen = "cap", hover = null;
  const users = (key) => items.filter((i) => i.keys.includes(key));
  const wells = KEYS.map((key) => {
    const shot = makeShot(booth, { shadow: 0.7, pitch: 0.5, yaw: PART_TURN[key] }), object = trayPart(key), canvas = make("canvas");
    shot.show(object, { pad: key === "wire" ? 1 : 1.15 });
    const name = make("b", { textContent: PARTS[key].name }), n = users(key).length, count = make("span", { textContent: `on ${n} items` });
    const b = make("button", { type: "button" }, canvas, name, " ", count);
    b.style.cssText = `${WELL};display:block;border-radius:10px;border:2px solid transparent;padding:4px 4px 8px;min-width:0;width:100%;color:#f4f4f0;text-align:center;line-height:1.25`;
    canvas.style.cssText = "display:block;width:100%;height:clamp(84px,16vh,190px);pointer-events:none";
    name.style.cssText = "display:block;font-size:14px";
    count.style.cssText = "display:block;font-size:13px;color:#c4c8cb";
    b.addEventListener("click", () => { chosen = chosen === key ? null : key; hover = null; show(); });
    b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { hover = key; show(); } });
    b.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { hover = null; show(); } });
    tray.append(b);
    const model = object.children[0];
    // Compare every copy on the items with this one, number by number
    const copies = items.flatMap((i) => i.found.filter((f) => f.key === key).map((f) => f.o));
    const scale = new THREE.Vector3(), same = copies.filter((o) => { o.updateWorldMatrix(true, false); o.getWorldScale(scale); return compareGeometry(o.geometry, model.geometry).different === 0 && Math.abs(scale.x - 1) + Math.abs(scale.y - 1) + Math.abs(scale.z - 1) < 1e-6; }).length;
    return { key, b, canvas, shot, copies: copies.length, same, tris: countMesh(model).tris, size: object.userData.size };
  });
  const runTray = makeTiles(tray, wells.map((w) => ({ canvas: w.canvas, draw: (c) => w.shot.draw(c) })));
  const runItems = makeTiles(shelf, items.map((i) => ({ canvas: i.canvas, draw: (c) => i.shot.draw(c, turn) })), {
    label: "Items that use the parts. Drag, or use the arrow keys, to turn them.",
    turn: (dx, dy) => { turn.yaw += dx; turn.pitch = Math.max(-0.2, Math.min(1.2, turn.pitch + dy)); },
  });
  function show() {
    const key = hover ?? chosen;
    for (const w of wells) { w.b.setAttribute("aria-pressed", chosen === w.key); w.b.style.borderColor = key === w.key ? "#ff4d9d" : "transparent"; }
    for (const i of items) {
      const on = !key || i.keys.includes(key);
      i.box.style.opacity = on ? 1 : 0.36;
      for (const f of i.found) f.o.material = key === f.key ? lit : f.material;
    }
    if (key) {
      const w = wells.find((q) => q.key === key), list = users(key).map((i) => i.name.toLowerCase());
      status.textContent = `${PARTS[key].name}, ${w.tris.toLocaleString()} triangles, ${Math.round(Math.max(w.size.x, w.size.y, w.size.z) * 1000)} mm across: on the ${list.join(", ").replace(/, ([^,]*)$/, " and $1")}. ${w.same} of ${w.copies} copies match the tray's shape and size exactly.`;
    } else status.textContent = `${wells.length} parts, placed ${wells.reduce((n, w) => n + w.copies, 0)} times on ${items.length} items.`;
    runItems.schedule();
  }
  show();
  return {
    dispose() {
      runTray.dispose(); runItems.dispose();
      for (const i of items) { for (const f of i.found) f.o.material = f.material; i.shot.free(); }
      for (const w of wells) w.shot.free();
      lit.dispose();
      booth.free();
    },
  };
}

const lesson = {
  id: "shared-parts-library",
  title: "Shared parts library",
  intro: "A tray of six parts, and twelve items that use them. Point at a part, or select it, to light it up on the items. Select it again to clear. Every part and item fills its own space, so sizes aren't comparable. Brands are invented.",
  look: "Which part would you build first? Parts can change color between items but not shape or size: where does that make an item less believable? Think of three more items that could use a part from this tray, and one that needs a part it lacks.",
  body,
};

let still = null;
export async function mount(stage) {
  if (!still) {
    // Top half: the tray. Below: four items, the last two with no part in common with each other.
    const booth = makeBooth(), out = Object.assign(document.createElement("canvas"), { width: 640, height: 400 }), c = out.getContext("2d"), lit = glow();
    c.fillStyle = "#4a5056"; c.fillRect(0, 0, 640, 176);
    const draw = (object, x, y, w, h, turn, frame) => {
      const cell = Object.assign(document.createElement("canvas"), { width: w, height: h }), shot = makeShot(booth, { pitch: 0.42 });
      shot.show(object, frame); shot.draw(cell, turn); c.drawImage(cell, x, y); shot.free();
    };
    KEYS.forEach((key, i) => {
      const x = 8 + i * 89;
      c.fillStyle = "#272b2f"; c.beginPath(); c.roundRect(x, 12, 83, 152, 12); c.fill();
      draw(trayPart(key), x, 14, 83, 116, { yaw: PART_TURN[key], pitch: 0.5 });
      c.fillStyle = "#ffffff"; c.font = "700 20px Arial, sans-serif"; c.textAlign = "center"; c.fillText(PARTS[key].name.split(" ").at(-1), x + 41.5, 152);
    });
    ["Laundry liquid", "Milk bottle", "Water bottle", "Juice carton"].forEach((name, i) => {
      const object = ITEMS.find((q) => q.name === name).build();
      for (const o of partsOf(object)) if (o.userData.part === "cap") { for (const t of ["map", "roughnessMap"]) o.material[t].dispose(); o.material.dispose(); o.material = lit; }
      draw(object, 60 + i * 135, 180, 135, 216, { yaw: 0.5, pitch: 0.3 });
    });
    still = out.toDataURL("image/png");
    booth.free();
  }
  mountCard(stage, still, lesson);
}
