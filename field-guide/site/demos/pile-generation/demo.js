/* Pile generation: forty items are poured, settle by simulation, and the result is joined into one mesh. */
import * as THREE from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { countMesh } from "../../app/engine.js";
import { disposeScene, el, makeBooth, makeTiles } from "../../app/booth.js";
import { copyOf } from "../../examples/lib/b12-items.js";
import { calm, makeClock, makeSet, num, pose, shell, turner } from "../../examples/lib/b12-kit.js";
import { COUNT, bakeHeap, settleHeap, shapesOf } from "../../examples/lib/b12-pile.js";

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
const NAMED = { baked: "one baked mesh", items: "forty separate items", hulls: "what the simulation collides" };
const kb = (v) => `${num(v / 1024)} KB`, mp = (v) => `${num(v / 1e6, 1)} million`, calls = (n) => `${num(n)} draw call${n === 1 ? "" : "s"}`;

export default {
  title: "Pile generation",
  intro: "Forty items are poured into an invisible ring, the ring is taken away, and a rigid body simulation lets them slump until nothing moves. The result is joined into one mesh with one set of textures.",
  sample: "Sample data: item weights",
  about: "Letting a physics simulation drop the items gives a heap that looks dumped instead of arranged. Once it settles, it can be saved as one asset that draws in one call. The single items can then no longer be moved on their own, and Numbers shows what shrinks and what grows.",
  notes: `The simulation is a small one written for this demo. Packets and cartons don't crush under the weight, and the dark gaps are shade stored in the corners of the baked mesh. Item weights are made up, evened out so light items hold up under heavy ones. A seed that leaves an overlap over ${LIMIT * 1000} mm, or is still moving, is skipped.`,
  tools: [
    { key: "reseed", label: "Reseed", type: "action" },
    { key: "pour", label: "Pour again", type: "action" },
    { key: "show", label: "When settled, show", type: "choice", value: "baked", options: [["baked", "Baked asset"], ["items", "Items"], ["hulls", "Collision shapes"]] },
    { key: "tint", label: "Color each draw call", type: "switch", value: false },
    { key: "save", label: "Save the baked GLB", type: "action" },
  ],
  async start(state, kit) {
    const booth = makeBooth(), look = { yaw: 0.5, pitch: 0.42 }, set = makeSet(booth, { ...FRAME, floor: "asphalt" }), box = new THREE.Box3();
    let heap = null, items = [], tinted = [], hulls = null, baked = null, tintBaked = null, frame = 0, busy = false, wait = "", tiles = null, many = null, one = null, last = "";

    const done = () => frame >= heap.run.count - 1, what = () => (done() ? state.show : "items");
    const show = () => {
      const w = what(), tint = state.tint;
      items.forEach((o, i) => { const on = w === "items" && heap.items[i].from <= frame / 30 + 1e-6; o.visible = on && !tint; tinted[i].visible = on && tint; });
      // Wide enough to see them fall, then in toward the heap
      const left = Math.min(1, Math.max(0, (heap.run.count - 1 - frame) / 60)), k = left * left * (3 - 2 * left), f = frameOf(box, look.pitch);
      set.view.target = [f.target[0], f.target[1] + 0.2 * k, f.target[2]]; set.view.reach = f.reach; set.view.rise = f.rise + 0.2 * k;
      hulls.visible = w === "hulls"; baked.mesh.visible = w === "baked" && !tint; tintBaked.visible = w === "baked" && tint;
    };
    const tags = () => {
      const r = heap.run;
      if (!done()) return [`Settling: ${num(Math.min(r.time, frame / 30), 1)} of ${num(r.time, 1)} s`, wait];
      const n = { items: many.calls, baked: one.calls }[state.show];
      return wait ? [wait] : [`Settled: ${NAMED[state.show]}${n ? `, ${calls(n)}${state.tint && n > 1 ? ", one color each" : ""}` : ""}`, `Seed ${heap.seed}. Nothing is being computed any more`];
    };
    const tell = () => { const t = tags().join(); if (t !== last) { last = t; kit.refresh(); } tiles?.schedule(); };
    const at = (f) => { frame = f; pose(items, heap.run, f); pose(tinted, heap.run, f); tell(); };
    const clock = makeClock((t) => { at(Math.min(heap.run.count - 1, t * 30)); return !done(); });

    const clear = () => {
      if (!heap) return;
      for (const o of [...items, ...tinted, hulls, baked.mesh, tintBaked]) o.removeFromParent();
      for (const o of tinted) o.traverse((m) => m.isMesh && m.material.dispose());
      for (const o of [hulls, baked.mesh]) disposeScene(o);
      tintBaked.material.dispose();
    };
    async function use(next, play) {
      const made = await bakeHeap(next);
      clock.stop();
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
      let n = 0;
      pose(items, heap.run, heap.run.count - 1);
      tinted = items.map((o) => { const c = o.clone(true); c.traverse((m) => { if (m.isMesh) m.material = new THREE.MeshStandardMaterial({ color: hue(n++), roughness: 0.85 }); }); set.table.add(c); return c; });
      tintBaked = new THREE.Mesh(baked.mesh.geometry, new THREE.MeshStandardMaterial({ color: 0x2f7de0, roughness: 0.85, vertexColors: true }));
      tintBaked.castShadow = tintBaked.receiveShadow = true;
      set.table.add(tintBaked);
      // Counting
      const whole = new THREE.Group();
      set.table.add(whole);
      for (const o of [hulls, baked.mesh, tintBaked, ...tinted]) o.visible = false;
      for (const o of items) { o.visible = true; whole.add(o); }
      many = measure(booth, set, whole); one = measure(booth, set, baked.mesh);
      for (const o of items) set.table.add(o);
      whole.removeFromParent();
      last = "";
      if (play && !calm()) { at(0); clock.play(); } else at(heap.run.count - 1);
    }
    async function save() {
      kit.say("Writing the file…");
      const bytes = await new GLTFExporter().parseAsync(baked.mesh, { binary: true, onlyVisible: false }), { scene } = await new GLTFLoader().parseAsync(bytes.slice(0), ""), back = countMesh(scene);
      disposeScene(scene);
      const url = URL.createObjectURL(new Blob([bytes], { type: "model/gltf-binary" }));
      el("a", { href: url, download: `heap-seed-${heap.seed}.glb` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      kit.say(`Wrote heap-seed-${heap.seed}.glb: ${num(bytes.byteLength / 1048576, 1)} MB. Read back: ${num(back.tris)} triangles, ${num(back.verts)} vertices.`);
    }
    const settling = (seed, play) => nextHeap(seed).then((h) => use(h, play)).finally(() => { wait = ""; tell(); });
    await settling(START, false);      // about two seconds, so the first picture is the settled heap
    const settle = () => { const r = heap.run; return [
      ["Items", num(COUNT)], ["Simulated time", `${num(r.time, 1)} s`], ["Steps, each in 8 parts", num(r.steps)], ["Computing it took", `${num(r.ms / 1000, 2)} s`],
      ["Deepest overlap left", `${num(r.worst * 1000, 1)} mm`], ["Items touching nothing", num(r.floating)], ["Shading the corners took", `${num(baked.ms / 1000, 2)} s`],
      ...heap.skipped.map((s) => [`Skipped seed ${s.seed}`, s.settled ? `${num(s.worst * 1000, 1)} mm overlap` : "still moving"]),
    ]; };
    const pair = () => [
      ["Draw calls", num(many.calls), num(one.calls)], ["Materials", num(many.materials), num(one.materials)], ["Textures", num(many.textures), num(one.textures)], ["Texture pixels", mp(many.pixels), mp(one.pixels)],
      ["Triangles", num(many.tris), num(one.tris)], ["Vertices", num(many.verts), num(one.verts)], ["Shape data", kb(many.bytes), kb(one.bytes)],
    ];
    return {
      mount(to) {
        const canvas = el("canvas");
        to.append(canvas);
        tiles = makeTiles(to, [{ canvas, draw: (c) => { show(); set.draw(c, look); } }], { turn: turner(look, 0.08, 1.4), label: "A heap of litter. Drag or use the arrow keys to turn it, scroll or pinch to zoom." });
      },
      tags,
      numbers: settle,
      table: () => ({ head: ["Measured here", "Forty items", "One asset"], rows: pair() }),
      async update(key) {
        if (key === "show" || key === "tint") { tell(); return; }
        if (busy) return;
        if (key === "pour") { if (calm()) at(heap.run.count - 1); else { at(0); clock.play(); } return; }
        busy = true;
        try {
          if (key === "save") await save();
          if (key === "reseed") { wait = "Simulating a new heap…"; tell(); await settling(heap.seed + 1, true); }
        } finally { busy = false; }
      },
    };
  },
};
