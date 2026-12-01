/* Pile generation: forty items are poured, settle by simulation, and the result is joined into one mesh. */
import * as THREE from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { countMesh } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { disposeScene, el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { copyOf, loadKinds, releaseKinds } from "./lib/b12-items.js";
import { STYLE, calm, makeClock, makeSet, num, once, pose, sample, shell, table, tile, turner } from "./lib/b12-kit.js";
import { COUNT, NAMES, bakeHeap, recipe, settleHeap, shapesOf } from "./lib/b12-pile.js";
import { HEAP, asRun } from "./lib/b12-stored.js";

const LIMIT = 0.005, START = 20, FRAME = { target: [0, 0.14, 0], reach: 0.46, rise: 0.25, span: 0.8, tint: 0xb4b2ae };
// A frame around the settled heap that holds however it is turned.
function frameOf(box, pitch) {
  const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), reach = Math.hypot(s.x, s.z) * 0.45;
  return { target: [c.x, c.y, c.z], reach, rise: (s.y / 2) * Math.cos(pitch) + reach * Math.sin(pitch) * 0.66 };
}
const heaps = new Map(), cached = (seed) => { if (!heaps.has(seed)) heaps.set(seed, settleHeap(seed).catch((e) => { heaps.delete(seed); throw e; })); return heaps.get(seed); };
const hue = (i) => new THREE.Color().setHSL((i * 0.754878 + 0.02) % 1, [0.85, 0.65, 0.9][i % 3], [0.45, 0.32, 0.58][(i >> 1) % 3]);

// The first seed from here on that settles with no overlap deeper than the limit.
async function nextHeap(seed) {
  const skipped = [];
  for (let k = 0; k < 8; k++, seed++) {
    const heap = await cached(seed);
    if ((heap.run.settled && heap.run.worst <= LIMIT) || k === 7) return { ...heap, seed, skipped };
    skipped.push({ seed, worst: heap.run.worst, settled: heap.run.settled });
  }
}
/* What the renderer was asked to draw for one object: the color pass only, and everything counted. */
function measure(booth, set, object) {
  const { renderer } = booth, shadows = renderer.shadowMap.enabled, count = () => { renderer.info.reset(); renderer.render(set.scene, set.camera); return renderer.info.render.calls; };
  renderer.info.autoReset = false;
  renderer.shadowMap.autoUpdate = false;
  set.aim(16, 10, { yaw: 0, pitch: 1 });
  set.camera.position.multiplyScalar(1.6);
  const was = object.visible;
  object.visible = true;  const full = count();
  object.visible = false; const empty = count();
  object.visible = was;
  renderer.shadowMap.autoUpdate = true; renderer.shadowMap.enabled = shadows; renderer.info.autoReset = true;
  const materials = new Set(), textures = new Set();
  let bytes = 0, meshes = 0;
  object.traverse((o) => {
    if (!o.isMesh) return;
    meshes++; materials.add(o.material);
    for (const v of Object.values(o.material)) if (v?.isTexture) textures.add(v);
    bytes += o.geometry.index.array.byteLength + Object.values(o.geometry.attributes).reduce((n, a) => n + a.array.byteLength, 0);
  });
  return { calls: full - empty, meshes, materials: materials.size, textures: textures.size, pixels: [...textures].reduce((n, t) => n + t.image.width * t.image.height, 0), bytes, ...countMesh(object) };
}

async function body(root, { state }) {
  const kinds = await loadKinds(NAMES), booth = makeBooth(), look = { yaw: 0.5, pitch: 0.42 };
  const set = makeSet(booth, { ...FRAME, floor: "asphalt" }), small = makeSet(booth, { ...FRAME, floor: null, studio: false, sky: 0xdfe1e2, fog: false });
  const main = tile("", ""), a = tile("As items"), b = tile("As one asset"), info = el("div", { className: "pt-card" }), counts = el("div");
  const box = new THREE.Box3();
  let heap = null, items = [], hulls = null, baked = null, tintItems = null, tintBaked = null, frame = 0, dead = false, busy = false, label = "";
  const top = el("div", { className: "b12-pile" }, main.fig, el("div", { className: "b12-pile-side" }, a.fig, b.fig));
  root.append(el("style", { textContent: STYLE + `.b12-pile{display:grid;grid-template-columns:minmax(0,2.3fr) minmax(0,1fr);gap:8px;border-radius:12px}.b12-pile:focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.b12-pile canvas{display:block;width:100%;height:clamp(300px,66vh,770px)}.b12-pile-side{display:grid;gap:8px}.b12-pile-side canvas{height:clamp(120px,calc(26vh - 34px),215px)}
@media(max-width:700px){.b12-pile{grid-template-columns:minmax(0,1fr)}.b12-pile canvas{height:250px}.b12-pile-side{grid-template-columns:1fr 1fr}.b12-pile-side canvas{height:140px}}` }), el("div", { className: "b12" }, top, el("div", { className: "pt-cols" }, counts, info)));

  const show = () => {
    const done = frame >= heap.run.count - 1, what = done && baked ? state.show : "items";
    items.forEach((o, i) => { o.visible = what === "items" && heap.items[i].from <= frame / 30 + 1e-6; });
    // Wide enough to see them fall, then in toward the heap
    const left = Math.min(1, Math.max(0, (heap.run.count - 1 - frame) / 60)), k = left * left * (3 - 2 * left), f = frameOf(box, look.pitch);
    set.view.target = [f.target[0], f.target[1] + 0.2 * k, f.target[2]]; set.view.reach = f.reach; set.view.rise = f.rise + 0.2 * k;
    small.view.target = f.target; small.view.reach = f.reach; small.view.rise = f.rise;
    if (baked) { hulls.visible = what === "hulls"; baked.mesh.visible = what === "baked"; tintItems.visible = tintBaked.visible = false; }
  };
  const tell = () => {
    const r = heap.run, done = frame >= r.count - 1;
    main.title.textContent = done ? { items: "Settled: forty separate items", baked: "Settled: one baked mesh", hulls: "What the simulation collides" }[state.show] : "Settling";
    main.say(done ? `Seed ${heap.seed}. Nothing is being computed any more.` : `${num(Math.min(r.time, frame / 30), 1)} of ${num(r.time, 1)} s, played back from the simulation`);
  };
  const tiles = makeTiles(top, [
    { canvas: main.canvas, draw: (c) => { if (heap) { show(); set.draw(c, look); } } },
    { canvas: a.canvas, draw: (c) => { if (baked) { show(); tintItems.visible = true; tintBaked.visible = false; small.draw(c, look); } } },
    { canvas: b.canvas, draw: (c) => { if (baked) { show(); tintItems.visible = false; tintBaked.visible = true; small.draw(c, look); } } },
  ], { turn: turner(look, 0.08, 1.4) });
  const clock = makeClock((t) => {
    frame = Math.min(heap.run.count - 1, t * 30);
    pose(items, heap.run, frame); tell(); tiles.schedule();
    return frame < heap.run.count - 1;
  });

  const clear = () => {
    for (const o of items) o.removeFromParent();
    if (hulls) { hulls.removeFromParent(); disposeScene(hulls); }
    if (baked) { baked.mesh.removeFromParent(); disposeScene(baked.mesh); tintBaked.removeFromParent(); tintBaked.material.dispose(); }
    if (tintItems) { tintItems.removeFromParent(); tintItems.traverse((o) => o.isMesh && o.material.dispose()); }
  };
  async function use(next, play) {
    const made = await bakeHeap(next);
    if (dead) { disposeScene(made.mesh); return; }
    clear();
    heap = next; baked = made;
    items = heap.items.map((i) => { const c = copyOf(heap.kinds[i.name]); set.table.add(c); return c; });
    hulls = new THREE.Group();
    shapesOf(heap.kinds, heap.items, heap.run).forEach((s) => {
      const m = shell(s.faces, hue(s.owner), { opacity: 1, edges: true });
      m.children[0].material = (m.children[0].material.dispose(), m.children[0].geometry.computeVertexNormals(), new THREE.MeshStandardMaterial({ color: hue(s.owner), roughness: 0.8, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
      m.children[1].material.color.set(0x111111);
      m.children[0].castShadow = m.children[0].receiveShadow = true;
      hulls.add(m);
    });
    set.table.add(hulls, baked.mesh);
    box.setFromObject(baked.mesh, true);
    tintItems = new THREE.Group();
    let n = 0;
    pose(items, heap.run, heap.run.count - 1);
    for (const o of items) { const c = o.clone(true); c.traverse((m) => { if (m.isMesh) m.material = new THREE.MeshStandardMaterial({ color: hue(n++), roughness: 0.85 }); }); tintItems.add(c); }
    tintBaked = new THREE.Mesh(baked.mesh.geometry, new THREE.MeshStandardMaterial({ color: 0x2f7de0, roughness: 0.85, vertexColors: true }));
    tintBaked.castShadow = tintBaked.receiveShadow = true;
    small.table.add(tintItems, tintBaked);
    // Counting
    const whole = new THREE.Group();
    set.table.add(whole);
    hulls.visible = baked.mesh.visible = false;
    for (const o of items) { o.visible = true; whole.add(o); }
    const p = measure(booth, set, whole), q = measure(booth, set, baked.mesh);
    for (const o of items) set.table.add(o);
    whole.removeFromParent();
    const kb = (v) => `${num(v / 1024)} KB`, mp = (v) => `${num(v / 1e6, 1)} million`;
    a.say(`${num(p.calls)} draw calls, one color each`); b.say(`${num(q.calls)} draw call`);
    counts.replaceChildren(table(["Measured here", "Forty items", "One asset"], [
      ["Draw calls", num(p.calls), num(q.calls)], ["Materials", num(p.materials), num(q.materials)], ["Textures", num(p.textures), num(q.textures)], ["Texture pixels", mp(p.pixels), mp(q.pixels)],
      ["Triangles", num(p.tris), num(q.tris)], ["Vertices", num(p.verts), num(q.verts)], ["Shape data", kb(p.bytes), kb(q.bytes)],
    ]));
    const r = heap.run;
    info.replaceChildren(el("h3", { textContent: "The settle" }), table(["Seed " + heap.seed, ""], [
      ["Items", num(COUNT)], ["Simulated time", `${num(r.time, 1)} s`], ["Steps, each in 8 parts", num(r.steps)], ["Computing it took", `${num(r.ms / 1000, 2)} s`],
      ["Deepest overlap left", `${num(r.worst * 1000, 1)} mm`], ["Items touching nothing", num(r.floating)], ["Shading the corners took", `${num(baked.ms / 1000, 2)} s`],
    ]), el("p", {}, "Item weights: ", sample(), ` evened out, so light items hold up under heavy ones. ${heap.skipped.length ? `Skipped seed ${heap.skipped.map((s) => `${s.seed} (${s.settled ? `${num(s.worst * 1000, 1)} mm overlap` : "still moving"})`).join(", ")}: the limit is ${LIMIT * 1000} mm.` : `A seed that leaves an overlap over ${LIMIT * 1000} mm is skipped.`}`), el("p", { className: "b12-saved", textContent: label }));
    if (play && !calm()) { frame = 0; clock.play(); } else { clock.stop(); frame = r.count - 1; }
    pose(items, r, frame); tell(); tiles.schedule();
  }
  async function save() {
    const out = info.querySelector(".b12-saved");
    out.textContent = "Writing the file…";
    const bytes = await new GLTFExporter().parseAsync(baked.mesh, { binary: true, onlyVisible: false }), { scene } = await new GLTFLoader().parseAsync(bytes.slice(0), ""), back = countMesh(scene);
    disposeScene(scene);
    if (dead) return;
    const url = URL.createObjectURL(new Blob([bytes], { type: "model/gltf-binary" }));
    el("a", { href: url, download: `heap-seed-${heap.seed}.glb` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    out.textContent = `Wrote heap-seed-${heap.seed}.glb: ${num(bytes.byteLength / 1048576, 1)} MB. Read back: ${num(back.tris)} triangles, ${num(back.verts)} vertices.`;
  }
  // The stored heap is shown at once. The real simulation and bake replace it, and come to the same place.
  heap = { kinds, items: recipe(START), run: { ...asRun(HEAP), time: 0 }, seed: START };
  items = heap.items.map((i) => { const c = copyOf(kinds[i.name]); set.table.add(c); return c; });
  pose(items, heap.run, 0);
  box.setFromObject(set.table, true);
  heap.items = heap.items.map((i) => ({ ...i, from: 0 }));
  main.title.textContent = "Simulating and baking…";
  main.say("Shown as stored until then");
  tiles.schedule();
  let ready = false;
  nextHeap(START).then((h) => (dead ? null : use(h, false))).then(() => { ready = true; }, (err) => { if (!dead) console.error(err); });
  return {
    async update(s, key) {
      state = s;
      if (!ready) return;
      if (key === "show") { tell(); tiles.schedule(); return; }
      if (key === "pour" && heap && !calm()) { frame = 0; clock.play(); return; }
      if (key === "pour") { frame = heap.run.count - 1; tiles.schedule(); return; }
      if (busy) return;
      busy = true;
      try {
        if (key === "save") await save();
        if (key === "reseed") { main.title.textContent = "Simulating a new heap…"; const n = await nextHeap(heap.seed + 1); if (!dead) await use(n, true); }
      } catch (err) { if (!dead) throw err; } finally { busy = false; }
    },
    dispose() { dead = true; clock.stop(); tiles.dispose(); clear(); set.free(); small.free(); releaseKinds(); booth.free(); },
  };
}

const lesson = {
  id: "pile-generation",
  title: "Pile generation",
  intro: "Forty items are poured into an invisible ring, the ring is taken away, and a rigid body simulation lets them slump until nothing moves. The result is joined into one mesh with one set of textures.",
  look: "Pour it again and watch when it stops. Reseed it a few times: do the heaps look dumped, or arranged? Switch to the collision shapes: what did the simulation know about a bottle or a shoe, and where does that show in the heap? Then read the table: what got smaller when it was baked, and what did you lose? The simulation is a small one written for this card. Packets and cartons don't crush under the weight, and the dark gaps are shade stored in the corners of the baked mesh.",
  controls: [
    { key: "reseed", label: "Reseed", type: "action" },
    { key: "pour", label: "Pour again", type: "action" },
    { key: "show", label: "When settled, show", type: "choice", value: "baked", options: [["baked", "Baked asset"], ["items", "Items"], ["hulls", "Collision shapes"]] },
    { key: "save", label: "Save the baked GLB", type: "action" },
  ],
  body,
};

const picture = once(async () => {
  const kinds = await loadKinds(NAMES), booth = makeBooth(), set = makeSet(booth, { ...FRAME, floor: "asphalt", size: 512 }), c = el("canvas", { width: 640, height: 400 });
  const items = recipe(START).map((i) => { const o = copyOf(kinds[i.name]); set.table.add(o); return o; });
  pose(items, asRun(HEAP), 0);
  Object.assign(set.view, frameOf(new THREE.Box3().setFromObject(set.table, true), 0.42));
  set.draw(c, { yaw: 0.5, pitch: 0.42 });
  set.free(...items); releaseKinds(); booth.free();
  return c.toDataURL("image/png");
});
export async function mount(stage) { mountCard(stage, await picture(), lesson); }
