/* Shared materials: one littered yard, built four ways, with draw calls read from the renderer. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { disposeScene, el, makeBooth, makeTiles, sun } from "./lib/pilotb-booth.js";
import { STYLE, measureFrame, num, say, table, tarmac, tile, tiles, turner } from "./lib/b06-kit.js";
import { SPACING, colorSets, loadKinds, makeVersions } from "./lib/b06-yard.js";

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
    free() {
      for (const s of sets) s.free();
      root.clear();
      const seen = new Set();
      for (const v of versions) for (const o of v.meshes) {
        seen.add(o.material);
        o.geometry.dispose();
        o.dispose?.();
      }
      for (const m of seen) { for (const t of Object.values(m)) if (t?.isTexture) t.dispose(); m.dispose(); }
      disposeScene(scene);
    },
  };
}

const START = { n: 120, by: "call" };
const CSS = `.b6-yard{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1.6fr);gap:8px}
.b6-yard>figure{display:grid;grid-template-rows:1fr auto}
.b6-yard>figure canvas{display:block;width:100%;height:100%;min-height:220px}
.b6-bar{display:grid;grid-template-columns:4.2em minmax(60px,1fr);gap:8px;align-items:center;text-align:left}
.b6-bar b{text-align:right}
.b6-bar i{display:block;height:12px;border-radius:0 4px 4px 0;background:var(--blue);min-width:2px}
.b6-wide th:nth-child(2),.b6-wide td:nth-child(2){width:34%;text-align:left}
@media(max-width:700px){.b6-yard{grid-template-columns:minmax(0,1fr)}.b6-yard>figure canvas{height:220px}}`;
const lesson = {
  id: "shared-materials",
  title: "Shared materials",
  intro: "One yard of litter, built four ways from the same models and textures. The four small views color each draw call, or each material, differently. Drag to turn them.",
  look: "Add items and watch which numbers grow. Does sharing a material change the draw calls by itself, or only once something else is shared too? Where would one more kind of litter cost a draw call, and where wouldn't it? Textures are shared in all four, so only materials and meshes differ. The counts cover the items alone, without the ground, shadows or anything off screen. They don't measure time. GPU time depends on pixels, overdraw, textures and shaders, and isn't measured here. Engines other than three.js may group draws by themselves.",
  controls: [
    { key: "n", label: "Items", type: "range", min: 10, max: MAX, step: 10, value: START.n },
    { key: "by", label: "Small views", type: "choice", value: START.by, options: [["call", "A color per draw call"], ["material", "A color per material"], ["real", "Real textures"]] },
  ],
  async body(root, { state }) {
    const list = await loadKinds(), booth = makeBooth(), yard = makeYard(booth, makeVersions(list, MAX)), look = { yaw: 0.4, pitch: 0.78 };
    const main = tile("The yard"), small = NAMES.map(([name]) => tile(name)), out = el("div", { className: "b6-wide" });
    const grid = tiles(small, { columns: 2, height: "152px", phoneHeight: "130px" });
    const wrap = el("div", { className: "b6" }, el("div", { className: "b6-yard" }, main.fig, grid), out);
    root.append(el("style", { textContent: STYLE + CSS }), wrap);
    const count = () => {
      const got = NAMES.map((_, k) => yard.measure(k, state.n, look)), top = MAX;
      out.replaceChildren(table(["", "Draw calls", "Materials", "Material changes", "Textures", "Triangles"], got.map((g, k) => [
        el("b", { textContent: NAMES[k][0] }),
        el("div", { className: "b6-bar" }, el("b", { textContent: num(g.calls) }), el("i", { style: `width:${(100 * g.calls) / top}%` })),
        num(g.materials), num(g.switches), num(g.textures), num(g.triangles),
      ])), el("p", { textContent: "Read from renderer.info and the renderer's draw list after each change. GPU time is not measured. Bars run to 400 calls." }));
      got.forEach((g, k) => small[k].say(`${num(g.calls)} draw call${g.calls === 1 ? "" : "s"}, ${num(g.materials)} material${g.materials === 1 ? "" : "s"}`));
      main.say(`${num(state.n)} items of ${list.length} kinds, all on screen`);
    };
    count();
    const run = makeTiles(wrap, [
      { canvas: main.canvas, draw: (c) => yard.draw(c, 3, "real", state.n, look) },
      ...small.map((t, k) => ({ canvas: t.canvas, draw: (c) => yard.draw(c, k, state.by, state.n, look) })),
    ], { turn: turner(look, 0.25, 1.3), label: "Five views of the yard. Drag, or use the arrow keys, to turn them." });
    let wait = 0;
    return {
      update(_, key) {
        run.schedule();
        if (key === "n") { cancelAnimationFrame(wait); wait = requestAnimationFrame(count); }
      },
      dispose() { cancelAnimationFrame(wait); run.dispose(); yard.free(); booth.free(); },
    };
  },
};

let still = null;
async function makeStill() {
  const list = await loadKinds(), booth = makeBooth(), n = 90, yard = makeYard(booth, makeVersions(list, n)), look = { yaw: 0.4, pitch: 0.82 };
  const sheet = el("canvas", { width: 640, height: 400 }), c = sheet.getContext("2d"), cell = el("canvas", { width: 320, height: 200 });
  [0, 1, 2, 3].forEach((k) => {
    const got = yard.measure(k, n, look), x = (k % 2) * 320, y = k < 2 ? 0 : 200;
    yard.draw(cell, k, "call", n, look);
    c.drawImage(cell, x, y);
    say(c, `${got.calls} draw call${got.calls === 1 ? "" : "s"}`, x + 130, y + 24, { size: 26 });
  });
  yard.free(); booth.free();
  return sheet.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= await makeStill();
  mountCard(stage, still, lesson);
}
