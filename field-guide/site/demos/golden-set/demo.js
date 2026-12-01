/* Golden set: a shelf with one exemplar per construction family, name plates, and two candidates to pick between. */
import * as THREE from "three";
import { countMesh, loadModel } from "../../app/engine.js";
import { contactPatch, disposeScene, makeBooth, rng, sun } from "../../app/booth.js";
import { buildBag } from "../../examples/lib/b04-items.js";
import { Paint, plain } from "../../examples/lib/b04-kit.js";

const asset = (path) => loadModel(new URL(`../../../assets/${path}.glb`, import.meta.url).href);
// How each model is stood on the shelf: turned upright where it was made lying down.
const FAMILIES = [
  { name: "Lathe", picks: [{ name: "Jam jar", load: () => asset("test/f-jam-jar"), yaw: 0.75 }, { name: "Opened tin", load: () => asset("extra/tin-can_01"), yaw: 0.9 }] },
  { name: "Extrude", picks: [{ name: "Cereal box", load: () => asset("extra/cereal-box_01"), stand: [0, 0, Math.PI / 2], yaw: Math.PI / 2 + 0.28 }, { name: "Milk carton", load: () => asset("extra/milk-carton_01"), yaw: 0.45 }] },
  { name: "Sheet", picks: [{ name: "Crisp packet", load: () => asset("test/c-crisp-packet"), stand: [1.2, 0, 0], yaw: 0.22 }, { name: "Carrier bag", load: async () => buildBag(), yaw: -0.25 }] },
  { name: "Assembly", picks: [{ name: "Spray bottle", load: () => asset("extra/spray-bottle_01"), yaw: -0.7 }, { name: "Teddy bear", load: () => asset("test/d-teddy-bear"), stand: [0, 0, -Math.PI / 2], yaw: -Math.PI / 2 + 0.2, lean: -0.16 }] },
];
const GAP = 0.27, DEEP = 0.24, THICK = 0.026, RISE = 0.47, PLATE = [0.2, 0.074];

/* ---------- Room ---------- */
function woodMaterial(w, h, seed) {
  const P = new Paint(1024, 256), rnd = rng(seed);
  P.rect(0, 0, 1024, 256, "#8a5a33", 0.56);
  for (let i = 0; i < 260; i++) {
    const y = rnd() * 256, bend = (rnd() - 0.5) * 18, tone = rnd() > 0.5 ? "58,32,14" : "190,138,88";
    P.c.strokeStyle = `rgba(${tone},${0.05 + rnd() * 0.2})`; P.c.lineWidth = 0.5 + rnd() * 2.4;
    P.c.beginPath(); P.c.moveTo(-5, y); P.c.bezierCurveTo(340, y + bend, 680, y - bend, 1030, y + bend * 0.4); P.c.stroke();
  }
  for (let i = 0; i < 4; i++) { const x = rnd() * 1024, y = rnd() * 256; for (let r = 20; r > 2; r -= 2.4) { P.c.strokeStyle = "rgba(52,28,12,.28)"; P.c.lineWidth = 1.4; P.c.beginPath(); P.c.ellipse(x, y, r * 2.2, r * 0.7, 0, 0, 7); P.c.stroke(); } }
  P.wear(rnd, 0.8);
  const m = P.material();
  for (const t of [m.map, m.roughnessMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(w, h); }
  return m;
}
function wall() {
  const P = new Paint(1024), rnd = rng(3), c = P.c;
  P.rect(0, 0, 1024, 1024, "#8c9a94", 0.9);
  for (let i = 0; i < 260; i++) { const x = rnd() * 1024, y = rnd() * 1024, r = 30 + rnd() * 130, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${rnd() > 0.5 ? "255,255,250" : "40,54,50"},${0.03 + rnd() * 0.045})`); g.addColorStop(1, "rgba(128,128,128,0)"); c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r); }
  for (let i = 0; i < 5000; i++) P.path((k) => k.arc(rnd() * 1024, rnd() * 1024, 0.6 + rnd() * 1.8, 0, 7), `rgba(${rnd() > 0.5 ? "230,236,232" : "60,72,68"},${0.05 + rnd() * 0.14})`);
  P.wear(rnd, 0.5);
  const m = P.material();
  for (const t of [m.map, m.roughnessMap]) { t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(5, 4); }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.8), m);
  o.receiveShadow = true;
  return o;
}
const box = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
function plate(family, pick) {
  const P = new Paint(512, 190), rnd = rng(family.length * 7);
  P.rect(0, 0, 512, 190, "#d9c58d", 0.34, 0.85);
  for (let i = 0; i < 90; i++) P.rect(0, rnd() * 190, 512, 0.8, `rgba(${rnd() > 0.5 ? "255,250,230" : "90,70,30"},.12)`);
  P.c.strokeStyle = "#5d4c22"; P.c.lineWidth = 5; P.c.strokeRect(11, 11, 490, 168);
  P.text(family.toUpperCase(), 256, 70, 80, 400, "#2a200c");
  P.text(pick, 256, 140, 50, 450, "#2a200c", { weight: 700 });
  for (const x of [26, 486]) P.path((c) => c.arc(x, 95, 7, 0, 7), "#6f5d30", 0.4, 0.9);
  const m = P.material(), g = new THREE.Group();
  const edge = plain("#8d7a45", 0.4, 0.85, rnd);
  g.add(box(PLATE[0], PLATE[1], 0.003, edge, 0, 0, 0));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(...PLATE), m);
  face.position.z = 0.0018;
  g.add(face);
  return g;
}

// A shelf scene. columns: how many items sit on each board.
function makeShelf(booth, columns) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 0.02, 20), boards = Math.ceil(4 / columns);
  scene.environment = booth.env;
  scene.environmentIntensity = 0.55;
  const back = wall();
  back.position.z = -DEEP / 2;
  scene.add(back);
  sun(scene, { intensity: 2.4, span: 1.5, position: [-1.1, 2.2, 2.1], mapSize: 2048 });
  const steel = plain("#2c2f31", 0.5, 0.7, rng(9)), long = columns * GAP + 0.1;
  const slots = FAMILIES.map((f, i) => {
    const row = Math.floor(i / columns), y = (boards - 1 - row) * RISE, x = ((i % columns) - (columns - 1) / 2) * GAP;
    const spot = new THREE.Group(), sign = new THREE.Group();
    spot.position.set(x, y, 0);
    sign.position.set(x, y - THICK / 2 - 0.012, DEEP / 2 + 0.006);
    sign.rotation.x = -0.12;
    scene.add(spot, sign);
    return { x, y, spot, sign, tall: 0.2 };
  });
  for (let b = 0; b < boards; b++) {
    const y = b * RISE;
    scene.add(box(long, THICK, DEEP, woodMaterial(1.2, 0.9, 20 + b), 0, y - THICK / 2, 0));
    for (const s of [-1, 1]) {
      const x = s * (long / 2 - 0.05);
      scene.add(box(0.026, 0.005, DEEP * 0.86, steel, x, y - THICK - 0.0025, -0.012), box(0.026, 0.17, 0.006, steel, x, y - THICK - 0.085, -DEEP / 2 + 0.004));
      const brace = box(0.014, 0.006, 0.22, steel, x, y - THICK - 0.078, -0.048);
      brace.rotation.x = -0.78;
      scene.add(brace);
    }
  }
  return {
    slots,
    put(i, { object, pick }) {
      const s = slots[i];
      for (const g of [s.spot, s.sign]) { for (const o of [...g.children]) { g.remove(o); disposeScene(o); } }
      const stood = new THREE.Group(), turn = new THREE.Group(), lean = new THREE.Group();
      stood.add(object);
      if (pick.stand) stood.rotation.set(...pick.stand);
      turn.add(stood); turn.rotation.y = pick.yaw || 0;
      lean.add(turn); lean.rotation.x = pick.lean || 0;
      lean.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
      const holder = new THREE.Group();
      holder.add(lean);
      holder.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(holder, true), c = b.getCenter(new THREE.Vector3()), size = b.getSize(new THREE.Vector3());
      // Leaning things rest near the wall, standing things in the middle
      const z = pick.stand ? Math.min(0.02, -DEEP / 2 + size.z / 2 + 0.03) : 0.005;
      holder.position.set(-c.x, -b.min.y, z - c.z);
      const patch = contactPatch(size.x * 1.3, Math.min(DEEP, size.z * 1.4), 0.55);
      patch.position.set(0, 0.0015, z);
      s.spot.add(holder, patch);
      s.sign.add(plate(FAMILIES[i].name, pick.name));
      s.tall = size.y; s.wide = size.x;
    },
    // Whole shelf, or one item when `focus` is its number.
    draw(canvas, { yaw, pitch, focus }) {
      const aspect = canvas.width / canvas.height, t = Math.tan((camera.fov * Math.PI) / 360);
      let target, reach, rise;
      if (focus >= 0) {
        const s = slots[focus];
        target = [s.x, s.y + s.tall / 2 - 0.04, 0.02]; reach = Math.max(0.14, s.wide / 2 + 0.03); rise = s.tall / 2 + 0.085;
      } else {
        const top = Math.max(...slots.map((s) => s.y + s.tall)), low = -0.13;
        target = [0, (top + low) / 2, 0]; reach = long / 2 + 0.01; rise = (top - low) / 2 + (columns === 2 ? 0.075 : 0.03);
      }
      const d = Math.max(rise / t, reach / (t * aspect)) + DEEP / 2;
      camera.position.set(target[0] + Math.sin(yaw) * Math.cos(pitch) * d, target[1] + Math.sin(pitch) * d, target[2] + Math.cos(yaw) * Math.cos(pitch) * d);
      camera.near = d / 40; camera.far = d * 6 + 4; camera.aspect = aspect;
      camera.lookAt(...target);
      camera.updateProjectionMatrix();
      booth.shoot(scene, camera, canvas);
    },
    free() { disposeScene(scene); },
  };
}
const measure = (object) => {
  const b = new THREE.Box3().setFromObject(object, true).getSize(new THREE.Vector3()), mats = new Set();
  object.traverse((o) => { if (o.isMesh) mats.add(o.material); });
  return { ...countMesh(object), mats: mats.size, size: [b.x, b.y, b.z].map((v) => Math.round(v * 1000)).sort((p, q) => q - p) };
};

const at = (name) => FAMILIES.findIndex((f) => f.name === name);

export default {
  title: "Golden set",
  intro: "A shelf with one exemplar per construction family, all at one scale. Nothing has been approved yet: these items are stand-ins so you can judge the idea.",
  sample: "Sample data: no exemplar has been approved",
  about: "A golden set is one approved model per construction family that every new model is held up against. It turns a vague idea of quality into something to compare with: scale, detail, sharpness and finish. One shelf at one scale makes differences between families easy to see.",
  notes: "Most are models from the pack, stood upright for the shelf. The carrier bag is made in code.",
  tools: [
    { key: "look", label: "Look at", type: "choice", value: "Shelf", options: ["Shelf", ...FAMILIES.map((f) => f.name)] },
    ...FAMILIES.map((f) => ({ key: f.name, label: f.name, type: "choice", value: f.picks[0].name, options: f.picks.map((p) => p.name) })),
  ],
  async start(state, kit) {
    const booth = makeBooth(), view = { yaw: 0.06, pitch: 0.1, focus: -1 };
    const shown = await Promise.all(FAMILIES.map(async (f) => { const object = await f.picks[0].load(); return { pick: f.picks[0], object, facts: measure(object) }; }));
    let shelf = null, columns = 0;
    // Four to a board when there is room, two to a board in a narrow window.
    const arrange = (aspect) => {
      const next = aspect < 1.15 ? 2 : 4;
      if (next === columns) return;
      columns = next;
      shelf?.free();
      shelf = makeShelf(booth, columns);
      shown.forEach((s, i) => shelf.put(i, s));
    };
    const asked = FAMILIES.map(() => 0);
    async function change(i) {
      const pick = FAMILIES[i].picks.find((p) => p.name === state[FAMILIES[i].name]), mine = ++asked[i], object = await pick.load();
      if (mine !== asked[i]) return disposeScene(object);
      shown[i] = { pick, object, facts: measure(object) };
      shelf?.put(i, shown[i]);
      kit.refresh();
    }
    const parts = (m) => `${m.mats} ${m.mats === 1 ? "material" : "materials"}`, size = (m) => `${m.size.join(" × ")} mm`;
    return {
      turn(dx, dy) { view.yaw = Math.max(-0.7, Math.min(0.7, view.yaw - dx)); view.pitch = Math.max(-0.08, Math.min(0.7, view.pitch + dy)); },
      windows: [{
        aspect: innerWidth <= 760 ? 0.85 : 1.4,
        label: () => (view.focus < 0 ? "One exemplar per family, at one scale" : `${state.look}: ${shown[view.focus].pick.name.toLowerCase()}`),
        lines: () => { const m = shown[view.focus]?.facts; return m ? `${m.tris.toLocaleString()} triangles, ${m.verts.toLocaleString()} vertices, ${parts(m)}, ${size(m)}. Approved: not yet` : "Approved: none yet"; },
        draw(c) { arrange(c.width / c.height); shelf.draw(c, view); },
      }],
      numbers: () => shown.map((s) => [s.pick.name, `${s.facts.tris.toLocaleString()} triangles`]),
      table: () => ({ head: ["Family", "Item", "Triangles", "Vertices", "Materials", "Size", "Approved"], rows: shown.map((s, i) => [FAMILIES[i].name, s.pick.name, s.facts.tris.toLocaleString(), s.facts.verts.toLocaleString(), s.facts.mats, size(s.facts), "not yet"]) }),
      update(key) { if (key === "look") view.focus = at(state.look); else if (at(key) >= 0) change(at(key)); },
    };
  },
};
