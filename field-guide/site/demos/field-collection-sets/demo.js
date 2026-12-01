/* Field collection sets: nine things from a beach, lined up or as found, each with a data sheet and an empty photo slot. */
import * as THREE from "three";
import { disposeScene, el, makeBooth, makeTiles } from "../../app/booth.js";
import { loadFinds, makeBeach } from "../../examples/lib/b17-beach.js";
import { V, canvasOf, num, sizeText, toPixel } from "../../examples/lib/b17-kit.js";

const GROUPS = ["Plastic", "Metal", "Glass", "Rubber", "Fabric"];
const ORDERS = {
  found: (a, b) => a.n - b.n,
  size: (a, b) => Math.max(b.facts.x, b.facts.y, b.facts.z) - Math.max(a.facts.x, a.facts.y, a.facts.z),
  material: (a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || a.n - b.n,
};
const JITTER = [[0.02, 0.05, 0.7], [-0.04, -0.06, 1.9], [0.03, 0.04, -0.5], [-0.02, -0.07, 0.8], [0.05, 0.03, 2.4], [-0.03, 0.06, 1.1], [0.02, -0.05, -0.9], [-0.05, 0.05, 1.3], [0.03, -0.04, 0.4]];

/* Puts the finds in rows on the sand. Returns how much room they take. */
function arrange(beach, finds, { order, how, rows }) {
  const list = [...finds].sort(ORDERS[order]), gap = 0.07, total = list.reduce((s, f) => s + f.size.x + gap, 0);
  // Fill each row to about the same width
  const lines = [[]];
  let w = 0;
  for (const f of list) { if (w + f.size.x / 2 > (total / rows) * lines.length && lines.length < rows) lines.push([]); lines.at(-1).push(f); w += f.size.x + gap; }
  const spots = [], step = 0.34, z0 = -((lines.length - 1) * step) / 2;
  let reach = 0;
  lines.forEach((line, r) => {
    const wide = line.reduce((s, f) => s + f.size.x + gap, -gap);
    let x = -wide / 2;
    reach = Math.max(reach, wide / 2);
    for (const f of line) {
      f.x = x + f.size.x / 2; f.z = z0 + r * step; x += f.size.x + gap;
      f.turn = 0; f.deep = 0.004;
      if (how === "found") { const [dx, dz, t] = JITTER[f.n]; f.x += dx; f.z += dz; f.turn = t; f.deep = f.size.y * f.sink; }
    }
  });
  for (const f of finds) {
    spots.push({ x: f.x, z: f.z, yaw: -f.turn, rx: f.size.x * 0.5 * (how === "found" ? 0.95 : 1.15) + 0.012, rz: f.size.z * 0.5 * (how === "found" ? 0.95 : 1.15) + 0.012, up: how === "found" ? 0.01 + f.deep * 0.35 : 0.0035, level: 0 });
    f.object.position.set(f.x, -f.deep, f.z);
    f.object.rotation.set(how === "found" ? 0.06 * Math.sin(f.n * 3.1) : 0, f.turn, how === "found" ? 0.06 * Math.cos(f.n * 2.3) : 0);
  }
  beach.shape(spots);
  return { list, reach, deep: ((lines.length - 1) * step) / 2 + 0.16, rows: lines.length };
}
function aimAt(camera, room, aspect, { pitch = 0.4, yaw = 0, pad = 1.05, lift = 0.1 } = {}) {
  camera.fov = 26; camera.aspect = aspect;
  const t = Math.tan((camera.fov / 2) * Math.PI / 180), d = Math.max((room.reach * pad) / (t * aspect) + room.deep * Math.cos(pitch) * 0.8, (room.deep * Math.sin(pitch) + 0.06) * pad / t + room.deep * 0.6);
  camera.near = 0.05; camera.far = 90;
  const rise = t * d * lift;
  camera.position.set(Math.sin(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d + rise, Math.cos(yaw) * Math.cos(pitch) * d);
  camera.lookAt(0, 0.02 + rise, 0);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
}
async function makeSet(booth) {
  const beach = makeBeach({ wide: 5.4, back: -2.1, front: 2.2 }), finds = (await loadFinds()).map((f, n) => ({ ...f, n }));
  beach.scene.environment = booth.env; beach.scene.environmentIntensity = 0.55;
  for (const f of finds) beach.scene.add(f.object);
  return { beach, finds, free() { beach.free(); disposeScene(beach.scene); } };
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), FONT = '"IBM Plex Sans", sans-serif';
// The photo beside the model: the reader's own, or an empty slot.
function drawPhoto(c, photo) {
  const x = c.getContext("2d"), { width: w, height: h } = c;
  if (photo) { const k = Math.max(w / photo.width, (h - 16) / photo.height); x.beginPath(); x.roundRect(0, 16, w, h - 16, 14); x.clip(); x.drawImage(photo, (w - photo.width * k) / 2, 16 + (h - 16 - photo.height * k) / 2, photo.width * k, photo.height * k); return; }
  x.strokeStyle = x.fillStyle = "#85888c"; x.lineWidth = 3; x.setLineDash([12, 9]);
  x.beginPath(); x.roundRect(3, 19, w - 6, h - 22, 14); x.stroke();      // a little below the text above it
  x.font = `400 26px ${FONT}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("No photo yet", w / 2, h / 2 + 8);
}
// The lines of a card: two columns, or one where the card is narrow.
const facts = (rows) => (innerWidth > 760 ? el("dl", {}, ...rows.flatMap(([a, b]) => [el("dt", {}, a), el("dd", {}, b)])) : el("div", {}, ...rows.map(([a, b]) => el("div", {}, a ? `${a}: ${b}` : b))));

export default {
  title: "Field collection sets",
  intro: "Nine things that could turn up on one beach, as a set, with a data sheet each. Nobody collected these: the places and times are made up, and every photo slot is empty until you put your own photo in it.",
  sample: "Places, dates and times are sample data",
  about: "Items collected in one place make a set that belongs together, with the wear that place gives them. A sheet for each records where it was found, its size and its material, with a photo to model from. Lined up shows each item clearly, and as found shows how they lie.",
  notes: "Drag to look around, scroll to come closer. Click an item or its number, or press 1 to 9, to open its sheet. All nine are behind Numbers. Sizes and triangles are measured from each model, lying untouched. Materials are what each model stands for, typed by hand. The flip-flop, rope and float are made in code for this demo. A photo you add stays in this page only.",
  tools: [
    { key: "how", label: "Show them", type: "choice", value: "line", options: [["line", "Lined up"], ["found", "As found"]] },
    { key: "order", label: "In order of", type: "choice", value: "found", options: [["found", "Finding"], ["size", "Size"], ["material", "Material"]] },
    { key: "next", label: "Next sheet", type: "action" },
    { key: "photo", label: "Add a photo", type: "action" },
  ],
  async start(state, kit) {
    const booth = makeBooth(), { beach, finds } = await makeSet(booth), camera = new THREE.PerspectiveCamera(26, 2, 0.05, 90), close = new THREE.PerspectiveCamera(20, 1.43, 0.02, 90), ray = new THREE.Raycaster();
    const big = canvasOf(10), look = { yaw: 0, pitch: null }, file = el("input", { type: "file", accept: "image/*" });
    let chosen = null, card = null, room = null, laid = "", tiles = null, spots = [];

    // Steps back a little on tall windows, where the nine stand in four rows
    const rowsFor = (a) => (a < 1.1 ? 4 : a < 1.9 ? 3 : 2);
    const VIEW = { 2: {}, 3: { pitch: 0.5, pad: 0.95, lift: -0.05 }, 4: { pitch: 0.66, pad: 1.1, lift: 0.04 } };
    function draw(canvas) {
      const { width: w, height: h } = canvas, rows = rowsFor(w / h), key = [state.order, state.how, rows].join();
      if (key !== laid) { laid = key; room = arrange(beach, finds, { order: state.order, how: state.how, rows }); if (chosen) closeUp(chosen); }
      const view = VIEW[rows];
      aimAt(camera, room, w / h, { ...view, yaw: look.yaw, pitch: clamp((view.pitch ?? 0.4) + (look.pitch ?? 0), 0.2, 1.2) });
      beach.light.target.position.set(0, 0, 0);
      booth.shoot(beach.scene, camera, canvas);
      const x = canvas.getContext("2d"), u = w / (canvas.clientWidth || w), zoom = tiles.zoom;
      spots = finds.map((f) => {
        const [a, b] = toPixel(camera, V(f.x, 0, f.z + f.size.z * 0.5 + 0.02), 1, 1);
        return { f, x: clamp(((a - zoom.x) * zoom.z + 0.5) * w, 16 * u, w - 16 * u), y: Math.min(((b - zoom.y) * zoom.z + 0.5) * h, h - 16 * u), out: zoom.z > 1 && (Math.abs(a - zoom.x) * zoom.z > 0.5 || Math.abs(b - zoom.y) * zoom.z > 0.5) };
      }).filter((s) => !s.out);
      x.font = `400 ${14 * u}px ${FONT}`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = 1.5 * u; x.strokeStyle = "#141414";
      for (const s of spots) {
        x.beginPath(); x.arc(s.x, s.y, 13 * u, 0, 7); x.fillStyle = s.f === chosen ? "#ffd400" : "rgba(255,255,255,.94)"; x.fill(); x.stroke();
        x.fillStyle = "#141414"; x.fillText(s.f.n + 1, s.x, s.y + u);
      }
    }
    function closeUp(f) {
      const w = f.pic.width, h = f.pic.height, r = Math.hypot(f.size.x, f.size.y, f.size.z) * 0.5 + 0.006, d = (r * 0.78) / Math.tan(10 * Math.PI / 180), p = 0.66;
      close.aspect = w / h;
      close.position.set(f.x + d * 0.14, f.size.y * 0.35 + Math.sin(p) * d, f.z + Math.cos(p) * d); close.lookAt(f.x, f.size.y * 0.35 - f.deep * 0.6, f.z); close.near = d / 30; close.far = 90; close.updateProjectionMatrix();
      for (const q of finds) q.object.visible = q === f;
      booth.shoot(beach.scene, close, f.pic);
      for (const q of finds) q.object.visible = true;
    }
    function show(f) {
      chosen = f;
      card = null;
      if (f) {
        const s = f.facts, slot = canvasOf(472, f.photo ? 280 : 120);
        f.pic ??= canvasOf(472, 264);
        closeUp(f);
        drawPhoto(slot, f.photo);
        card = el("div", {}, f.pic, el("b", {}, `${f.n + 1}. ${f.name}`),
          facts([["Where", f.where], ["When", f.when], ["", "sample place and time"], ["Size", sizeText(s)], ...f.material.split(", ").map((m, i) => [i ? "" : "Material", m]), ["Model", `${num(s.tris)} triangles`]]), slot);
      }
      kit.refresh();
      tiles?.schedule();
    }
    // Which item is under the pointer: its number first, then the model itself
    function under(e) {
      const b = big.getBoundingClientRect(), u = (e.clientX - b.left) / b.width, v = (e.clientY - b.top) / b.height, k = big.width / b.width, zoom = tiles.zoom;
      const dot = spots.find((s) => Math.hypot(s.x - u * big.width, s.y - v * big.height) < 16 * k);
      if (dot) return dot.f;
      ray.setFromCamera(new THREE.Vector2((zoom.x + (u - 0.5) / zoom.z) * 2 - 1, 1 - (zoom.y + (v - 0.5) / zoom.z) * 2), camera);
      const hit = ray.intersectObjects(finds.map((f) => f.object), true)[0];
      return hit ? finds.find((f) => { for (let o = hit.object; o; o = o.parent) if (o === f.object) return true; return false; }) : null;
    }
    file.addEventListener("change", async () => {
      const f = chosen, got = file.files[0];
      file.value = "";
      if (!f || !got) return;
      try { f.photo = await createImageBitmap(got); kit.say(`Photo added to ${f.name.toLowerCase()}. It stays in this page only.`); show(f); } catch { kit.say("That file couldn't be read as a picture."); }
    });
    return {
      mount(box) {
        box.append(big);
        tiles = makeTiles(box, [{ canvas: big, draw }], {
          label: "Nine things on a beach. Drag or use the arrow keys to look around, scroll or pinch to zoom. Press 1 to 9 to open a sheet.",
          turn(dx, dy) { look.yaw = clamp(look.yaw - dx * 0.5, -0.6, 0.6); look.pitch = clamp((look.pitch ?? 0) + dy * 0.5, -0.3, 0.6); },
        });
        let from = null;
        big.addEventListener("pointerdown", (e) => { from = e.button ? null : [e.clientX, e.clientY]; });
        box.addEventListener("pointerup", (e) => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 5) { const f = under(e); show(f === chosen ? null : f); } from = null; });
        box.addEventListener("keydown", (e) => { const f = finds[Number(e.key) - 1]; if (f) show(f === chosen ? null : f); else if (e.key === "Escape" && chosen) { e.preventDefault(); show(null); } });
      },
      card: () => card,
      numbers: () => [["Set", "Beach junk"], ["Items", num(finds.length)], ["Kinds of material", new Set(finds.map((f) => f.group)).size], ["Triangles", num(finds.reduce((a, f) => a + f.facts.tris, 0))], ["Reference photos", `${finds.filter((f) => f.photo).length} of ${finds.length}`]],
      table: () => ({ head: ["Item", "Where (sample)", "When (sample)", "Size", "Material", "Triangles", "Photo"], rows: (room?.list ?? finds).map((f) => [`${f.n + 1}. ${f.name}`, f.where, f.when, sizeText(f.facts), f.material, num(f.facts.tris), f.photo ? "yours" : "none"]) }),
      update(key) {
        if (key === "next") { const l = room?.list ?? finds; show(l[(l.indexOf(chosen) + 1) % l.length]); }
        if (key === "photo") { if (chosen) file.click(); else kit.say("Pick an item first, then add a photo to its sheet."); }
        tiles.schedule();
      },
    };
  },
};
