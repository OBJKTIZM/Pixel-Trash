/* Automated gates: nine checks run in the browser on real model files, with the failing places marked on the model. */
import * as THREE from "three";
import { aim, makeBooth, sun } from "../../app/booth.js";
import { CHECKS, LIMITS, runChecks } from "../../examples/lib/b13-checks.js";
import { MODELS, kb, num, readGlb } from "../../examples/lib/b13-glb.js";
import { freeScene, sceneOf } from "../../examples/lib/b13-view.js";
import { freeMarks, grid, marksFor } from "../../examples/lib/b13-marks.js";

const SKIP = ["packet2", "aerosol2", "aerosol3", "aerosol4", "aerosol5"], LIST = MODELS.filter((m) => !SKIP.includes(m.id));
const FIRST = { id: "tv", check: "pivot" };
const PART_COLORS = [0x3f6bff, 0xe8a317, 0x1fae6b, 0xd6457a, 0x8d5bd6, 0x16a3b8];

const WHY = {
  budget: "Wireframe of every triangle.",
  scale: "The box is the bounding box. The longest side is compared with a range for this item.",
  pivot: "Blue: the origin, on the grid at y = 0. The other dot is the middle of the model's base.",
  normals: "Every vertex normal is tested against the direction its triangle faces. Passing models show some of their normals.",
  degenerate: "Triangles with no area. They can't be seen, so they are ringed.",
  slivers: `Triangles with an angle under ${LIMITS.sliver}°.`,
  open: "Edges with a triangle on one side only. Vertices in the same place are joined first, so seams don't count.",
  materials: "Each material in its own color.",
  textures: "Each embedded picture, read from its own header.",
};

// One model on a grid, with marks for one check.
function makeStageFor(booth) {
  const scene = new THREE.Scene(), table = new THREE.Group(), camera = new THREE.PerspectiveCamera(24, 1, 0.01, 50);
  scene.environment = booth.env; scene.environmentIntensity = 0.8;
  const light = sun(scene, { span: 1, intensity: 1.5 });
  light.castShadow = false;
  scene.add(table);
  let object = null, marks = null, floor = null, box = null, own = [];
  const dropMarks = () => { if (marks) { table.remove(marks); freeMarks(marks); marks = null; } };
  return {
    show(next, b) {
      dropMarks();
      if (object) { table.remove(object); for (const p of own) p.mesh.material = p.material; freeScene(object); }
      if (floor) { table.remove(floor); floor.geometry.dispose(); floor.material.dispose(); }
      object = next; box = b; own = [];
      object.traverse((o) => { if (o.isMesh) own.push({ mesh: o, material: o.material }); });
      const wide = Math.max(b.size[0], b.size[2]), step = wide > 0.5 ? 0.1 : wide > 0.15 ? 0.05 : 0.01;
      floor = grid(step, Math.ceil((wide * 1.6) / step / 2) * 2);
      table.add(object, floor);
    },
    mark(check, run) {
      dropMarks();
      const made = new Map();
      for (const p of own) {
        if (p.paint) { p.paint.dispose(); p.paint = null; }
        if (check.id === "materials") {
          if (!made.has(p.material)) made.set(p.material, PART_COLORS[made.size % PART_COLORS.length]);
          p.paint = new THREE.MeshStandardMaterial({ color: made.get(p.material), roughness: 0.6, side: p.material.side });
        } else if (check.id !== "textures") {
          // Paler, so the marks stand out
          p.paint = new THREE.MeshStandardMaterial({ color: 0xc9c7c2, map: p.material.map, roughness: 0.75, metalness: 0, side: p.material.side });
          if (check.id === "budget") p.paint.map = null;
          p.paint.polygonOffset = true; p.paint.polygonOffsetFactor = 1; p.paint.polygonOffsetUnits = 1;
        }
        p.mesh.material = p.paint ?? p.material;
      }
      marks = marksFor(check, run);
      table.add(marks);
    },
    draw(c, look) {
      if (!object) return;
      table.rotation.y = look.yaw;
      const y = (Math.min(0, box.lo[1]) + box.hi[1]) / 2, reach = Math.max(Math.hypot(Math.max(-box.lo[0], box.hi[0]), Math.max(-box.lo[2], box.hi[2]))), rise = (box.hi[1] - Math.min(0, box.lo[1])) / 2;
      const p = Math.abs(look.pitch);
      aim(camera, { target: [0, y, 0], reach: reach * 1.12, rise: (rise * Math.cos(p) + reach * Math.sin(p)) * 1.14, pitch: look.pitch }, c.width / c.height);
      camera.updateMatrixWorld();
      marks?.traverse((o) => { if (o.userData.faceCamera) o.quaternion.copy(table.quaternion).invert().multiply(camera.quaternion); });
      booth.shoot(scene, camera, c);
    },
    free() { dropMarks(); for (const p of own) { p.mesh.material = p.material; p.paint?.dispose(); } if (object) freeScene(object); floor?.geometry.dispose(); floor?.material.dispose(); light.dispose(); },
  };
}


export default {
  title: "Automated gates",
  intro: "Nine checks, run here on real model files. Pick a check to see the place on the model, or another model below.",
  sample: "Limits are a guess",
  about: "Automated gates check every model on the same points before it is accepted, such as triangles, size, pivot, normals and open edges. They catch mistakes people miss or tire of looking for. Some failures are on purpose, such as a model posed as it was dumped, so a failed check is first a reason to look.",
  notes: "The triangle limits per size class come from the style contract, but the sizes that divide the classes, the real-size ranges and everything else are not a spec. Nothing here is hooked to a build: it runs when you open this page.",
  tools: [
    { key: "strict", label: "Triangle limit", type: "slider", min: 0.5, max: 2.5, step: 0.25, value: 1, format: (v) => `× ${v}` },
    { key: "allowOpen", label: "Allow open edges on two-sided parts", type: "switch", value: false },
    { key: "bad", label: "Only models that fail", type: "switch", value: false },
  ],
  async start(state, kit) {
    const glbs = new Map(await Promise.all(LIST.map(async (m) => [m.id, await readGlb(m.url)]))), booth = makeBooth(), stage = makeStageFor(booth);
    let picked = FIRST.id, chosen = FIRST.check, runs, shown = null, ms = 0;
    const model = () => LIST.find((m) => m.id === picked), run = () => runs.get(picked), check = () => run().checks.find((k) => k.id === chosen);
    const runAll = () => { const t = performance.now(); runs = new Map(LIST.map((m) => [m.id, runChecks(glbs.get(m.id), { cm: m.cm, strict: state.strict, allowOpen: state.allowOpen })])); ms = performance.now() - t; };
    async function show() {
      const id = picked;
      if (shown !== id) {
        const object = await sceneOf(model().url);
        if (picked !== id) return freeScene(object);
        stage.show(object, run().box);
        shown = id;
      }
      stage.mark(check(), run());
      kit.draw();
    }
    const items = LIST.map((m) => ({ id: m.id, label: m.name, marks: () => runs.get(m.id).checks.map((k) => k.pass) }));
    runAll();
    await show();
    return {
      look: { yaw: 0.65, pitch: 0.3 }, lo: -0.4, hi: 1.3,
      windows: [{ label: () => `${model().name}, ${check().label.toLowerCase()}`, lines: () => [`${num(run().tris)} triangles · ${num(run().joined.pos.length / 3)} vertices · ${kb(glbs.get(picked).bytes.length)} file`, WHY[chosen], chosen === "textures" ? glbs.get(picked).images.map((im) => `${im.w} × ${im.h}`).join(", ") : ""], draw: (c, look) => stage.draw(c, look) }],
      heading: () => { const bad = run().checks.filter((k) => !k.pass).length; return `${model().name}: ${bad ? `${bad} of 9 fail` : "all 9 pass"}`; },
      details: () => run().checks.map((k) => ({ id: k.id, label: k.label, value: k.value, limit: k.limit, ok: k.pass })),
      chosen: () => chosen, choose(id) { chosen = id; show(); },
      itemsTitle: () => `${[...runs.values()].filter((r) => r.checks.every((k) => k.pass)).length} of ${LIST.length} models pass all nine`,
      get items() { return state.bad ? items.filter((i) => i.id === picked || i.marks().some((ok) => !ok)) : items; },
      picked: () => picked,
      pick(id) {
        picked = id;
        // Open on the check that failed first, so there is something to see
        const bad = run().checks.filter((k) => !k.pass);
        if (!bad.some((k) => k.id === chosen)) chosen = bad[0]?.id ?? "budget";
        show();
      },
      numbers: () => [["Checks", num(LIST.length * 9)], ["Time, in this browser", `${Math.round(ms)} ms`]],
      table: () => ({ head: ["Model", ...CHECKS.map(([, label]) => label)], rows: LIST.map((m) => [m.name, ...runs.get(m.id).checks.map((k) => (k.pass ? "pass" : { mark: "fail" }))]) }),
      update() { runAll(); show(); },
    };
  },
};
