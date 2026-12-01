/* Shared materials: one littered yard, built four ways, with draw calls read from the renderer. */
import * as THREE from "three";
import { makeBooth, sun } from "../../app/booth.js";
import { measureFrame, num, say, tarmac } from "../../examples/lib/b06-kit.js";
import { SPACING, colorSets, loadKinds, makeVersions } from "../../examples/lib/b06-yard.js";

const MAX = 400;
const NAMES = [
  ["Unique materials", "Every item has a material of its own"],
  ["Shared, separate items", "One material per kind of item"],
  ["Shared, instanced", "One material per kind, drawn together"],
  ["One sheet, merged", "One material for everything, one mesh"],
];

function makeYard(booth, versions) {
  const ground = tarmac(16), root = new THREE.Group(), table3 = new THREE.Group(), scene = new THREE.Scene(), bare = new THREE.Scene();
  scene.environment = bare.environment = booth.env;
  scene.environmentIntensity = bare.environmentIntensity = 0.8;
  const span = 2.4, light = sun(scene, { span, position: [-3.2, 6, 3.4], intensity: 2.1, mapSize: 2048 });
  light.shadow.normalBias = 0.004;
  ground.position.y = -0.001;
  table3.add(ground, root);
  scene.add(table3);
  const turn = new THREE.Group();
  bare.add(turn);
  const camera = new THREE.PerspectiveCamera(26, 1.5, 0.1, 60), sets = versions.map(colorSets);
  const aim = (n, { yaw, pitch }, aspect) => {
    const reach = SPACING * Math.sqrt(n) + 0.12, half = Math.tan(THREE.MathUtils.degToRad(13)), d = Math.max((reach * Math.sin(pitch) * 1.02 + 0.06) / half, (reach * 0.94) / (half * aspect)) + reach * 0.45;
    table3.rotation.y = turn.rotation.y = yaw;
    camera.position.set(0, Math.sin(pitch) * d, Math.cos(pitch) * d);
    camera.near = d / 30; camera.far = d * 6; camera.aspect = aspect;
    camera.lookAt(0, 0.02, 0);
    camera.updateProjectionMatrix();
  };
  let last = "";
  return {
    draw(canvas, k, by, n, look) {
      const v = versions[k], key = `${k}`;
      if (last !== key) { root.clear(); root.add(...v.meshes); last = key; }
      for (const o of v.meshes) o.castShadow = o.receiveShadow = true;
      v.show(n);
      sets[k].apply(by);
      aim(n, look, canvas.width / canvas.height);
      booth.shoot(scene, camera, canvas);
      sets[k].apply("real");
    },
    // The items alone: no ground, no shadows.
    measure(k, n, look) {
      const v = versions[k];
      turn.clear(); turn.add(...v.meshes); last = "";
      v.show(n);
      aim(n, look, 1.4);
      const got = measureFrame(booth.renderer, bare, camera);
      turn.clear();
      return got;
    },
  };
}

// Draw calls as bars, for the four ways in order.
function drawBars(canvas, got) {
  const c = canvas.getContext("2d"), { width: w, height: h } = canvas, row = h / NAMES.length, pad = w * 0.06, size = Math.min(w * 0.05, row * 0.22), full = w - pad * 2;
  c.clearRect(0, 0, w, h);
  const ink = getComputedStyle(canvas).color;
  got.forEach((g, k) => {
    const y = row * (k + 0.5) - row * 0.02;
    c.font = `400 ${size}px "IBM Plex Sans", sans-serif`; c.textBaseline = "alphabetic"; c.fillStyle = ink;
    c.textAlign = "left"; c.fillText(NAMES[k][0], pad, y - size * 0.2);
    c.textAlign = "right"; c.fillText(num(g.calls), w - pad, y - size * 0.2);
    c.fillStyle = "rgba(128,128,128,.2)"; c.fillRect(pad, y + size * 0.35, full, size * 0.8);
    c.fillStyle = "#6f8cf5"; c.fillRect(pad, y + size * 0.35, Math.max(2, (full * g.calls) / MAX), size * 0.8);
  });
}

export default {
  title: "Shared materials",
  intro: "One yard of litter, built four ways from the same models and textures. The first view shows the yard, and the next four color each draw call, or each material, differently.",
  about: "Sharing materials is a step toward fewer draw calls. In three.js it isn't enough by itself: each separate mesh is still its own call, until the meshes are merged or instanced as well. The counts show what each of the four ways costs as items are added.",
  notes: "Textures are shared in all four, so only materials and meshes differ. Counts are read from renderer.info and the renderer's draw list after each change, for the items alone, without the ground, shadows or anything off screen. GPU time depends on pixels, overdraw, textures and shaders, and isn't measured here. Engines other than three.js may group draws by themselves.",
  tools: [
    { key: "n", label: "Items", type: "slider", min: 10, max: MAX, step: 10, value: 120 },
    { key: "by", label: "The four ways", type: "choice", value: "call", options: [["call", "A color per draw call"], ["material", "A color per material"], ["real", "Real textures"]] },
  ],
  async start(state) {
    const list = await loadKinds(), booth = makeBooth(), yard = makeYard(booth, makeVersions(list, MAX)), look = { yaw: 0.4, pitch: 0.78 };
    let counted = 0, got = null;
    const count = () => { if (counted !== state.n) { counted = state.n; got = NAMES.map((_, k) => yard.measure(k, state.n, look)); } return got; };
    const s = (n, word) => `${num(n)} ${word}${n === 1 ? "" : "s"}`;
    return {
      look, lo: 0.25, hi: 1.3,
      windows: [
        { label: "The yard", lines: () => `${num(state.n)} items of ${list.length} kinds, all on screen`, aspect: 1.3, draw: (c, v) => yard.draw(c, 3, "real", state.n, v) },
        ...NAMES.map(([label, what], k) => ({ label, lines: () => [what, `${s(count()[k].calls, "draw call")}, ${s(count()[k].materials, "material")}`], aspect: 1.3, draw: (c, v) => yard.draw(c, k, state.by, state.n, v) })),
        { label: "Draw calls", lines: `The four ways, on a scale of ${MAX}`, aspect: 1.3, draw: (c) => drawBars(c, count()) },
      ],
      table: () => ({ head: ["", "Draw calls", "Materials", "Material changes", "Textures", "Triangles"], rows: count().map((g, k) => [NAMES[k][0], num(g.calls), num(g.materials), num(g.switches), num(g.textures), num(g.triangles)]) }),
    };
  },
};
