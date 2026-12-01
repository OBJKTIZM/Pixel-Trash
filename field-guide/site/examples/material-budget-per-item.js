/* Material budget per item: one lantern stored with two materials and with many. Same shape, same pictures. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { backdrop, contactPatch, disposeScene, el, makeBooth, makeTiles, sun, aim } from "./lib/pilotb-booth.js";
import { STYLE, legend, measureFrame, num, say, table, tile, tiles, turner } from "./lib/b06-kit.js";
import { SPLITS, ZONES, buildLantern } from "./lib/b06-lantern.js";

const COLORS = ["#d9453a", "#2f9e57", "#f0b429", "#8b5cf6", "#ec4899", "#14b8c4", "#f97316", "#7c8a1e", "#3b82f6"];
const GLASS = "#3b82f6", name = Object.fromEntries(ZONES);
const zoneColors = (groups) => groups.map((g, i) => (g[0] === "glass" ? GLASS : COLORS[i]));

function makeLantern(booth, split) {
  const lantern = buildLantern(split), { mesh, groups } = lantern, real = mesh.material;
  const flat = zoneColors(groups).map((color, i) => new THREE.MeshLambertMaterial({ color, toneMapped: false, transparent: groups[i][0] === "glass", opacity: groups[i][0] === "glass" ? 0.5 : 1, depthWrite: groups[i][0] !== "glass" }));
  const scene = new THREE.Scene(), table3 = new THREE.Group(), bare = new THREE.Scene(), shaded = new THREE.Scene();
  for (const s of [scene, bare, shaded]) { s.environment = booth.env; s.environmentIntensity = 0.85; }
  sun(scene, { span: 0.24, position: [-0.5, 0.9, 0.7], intensity: 1.8 });
  sun(shaded, { span: 0.24, position: [-0.5, 0.9, 0.7], intensity: 1.8 });
  table3.add(mesh, contactPatch(0.19, 0.19, 0.5));
  scene.add(table3, backdrop({ size: 0.35, color: 0xb9b5ad, back: -2.2 }));
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 10), place = (look, aspect) => { table3.rotation.y = look.yaw; aim(camera, { target: [0, 0.138, 0], reach: 0.1, rise: 0.158, pitch: look.pitch }, aspect); };
  return {
    groups, lantern,
    draw(canvas, look, zones) {
      place(look, canvas.width / canvas.height);
      mesh.material = zones ? flat : real;
      booth.shoot(scene, camera, canvas);
      mesh.material = real;
    },
    measure(look) {
      place(look, 0.8);
      const into = (s) => { const back = mesh.parent; mesh.rotation.y = look.yaw; s.add(mesh); const got = measureFrame(booth.renderer, s, camera); mesh.rotation.y = 0; back.add(mesh); return got; };
      const g = mesh.geometry;
      return { ...into(bare), shadow: into(shaded).calls, sets: lantern.sheetCount, verts: g.attributes.position.count };
    },
    free() { lantern.free(); for (const m of flat) m.dispose(); table3.remove(mesh); disposeScene(scene); disposeScene(shaded); },
  };
}
// Compares two renders of the same view, pixel by pixel.
function difference(a, b) {
  const A = a.getContext("2d").getImageData(0, 0, a.width, a.height).data, B = b.getContext("2d").getImageData(0, 0, b.width, b.height).data;
  let most = 0, over = 0, sum = 0;
  for (let i = 0; i < A.length; i += 4) { const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); sum += d; if (d > most) most = d; if (d > 8) over++; }
  return { most, share: over / (A.length / 4), mean: sum / (A.length / 4) };
}
const percent = (v) => (v === 0 ? "none" : v < 0.001 ? "under 0.1%" : `${(v * 100).toFixed(1)}%`);

const START = { split: 9 };
const lesson = {
  id: "material-budget-per-item",
  title: "Material budget per item",
  intro: "One paraffin lantern, stored twice. The shape and the painted pictures are the same: only the materials and texture sets change. In the zone views, each color is one material.",
  look: "Can you tell the two finished lanterns apart? Compare what each costs to draw, and what the shadow adds. Which of the split materials describe a surface the others can't? Try fewer splits. Which step down would you stop at, and why does the glass stay separate? The glass casts a shadow like the metal does, to keep the count simple. Sheets are cut to fit, not rounded to powers of two.",
  controls: [{ key: "split", label: "Materials on the second lantern", type: "choice", value: START.split, options: [[2, "2"], [4, "4"], [6, "6"], [9, "9"]] }],
  async body(root, { state }) {
    const booth = makeBooth(), look = { yaw: 0.22, pitch: 0.2 }, lean = makeLantern(booth, 2);
    let other = makeLantern(booth, state.split);
    const t = ["Lean", "Lean, zones", "Split", "Split, zones"].map((n) => tile(n)), out = el("div"), same = el("p");
    const grid = tiles(t, { height: "clamp(250px,45vh,480px)", phoneHeight: "230px" });
    root.append(el("style", { textContent: STYLE }), el("div", { className: "b6" }, grid, out, same));
    const marks = (l) => legend(zoneColors(l.groups).map((c, i) => [c, l.groups[i].length > 3 ? "Everything but glass" : l.groups[i].map((k) => name[k]).join(", ")]));
    const A = el("canvas", { width: 480, height: 600 }), B = el("canvas", { width: 480, height: 600 });
    const apply = () => {
      const m = [lean, other].map((l) => l.measure(look)), words = (g) => `${g.materials} materials, ${g.calls} draw calls`;
      t[0].say(words(m[0])); t[2].say(words(m[1]));
      t[1].say(marks(lean));
      t[3].say(el("div", { className: "b6-legend" }, ...zoneColors(other.groups).map((c, i) => el("span", {}, el("i", { className: "b6-key", style: `background:${c}` }), other.groups[i].map((k) => name[k]).join(", ")))));
      const row = (label, f) => [label, f(m[0]), f(m[1])];
      out.replaceChildren(table(["Drawing one lantern", "Lean", "Split"], [
        row("Materials drawn", (g) => num(g.materials)),
        row("Draw calls", (g) => num(g.calls)),
        row("Draw calls with one shadow-casting light", (g) => num(g.shadow)),
        row("Texture sets (color plus surface)", (g) => num(g.sets)),
        row("Texture pixels in those sets", (g) => num(g.pixels)),
        row("Triangles", (g) => num(g.triangles)),
        row("Vertices", (g) => num(g.verts)),
      ]));
      compare();
    };
    let wait = 0;
    const compare = () => {
      lean.draw(A, look); other.draw(B, look);
      const d = difference(A, B);
      same.textContent = `Counts are read from renderer.info and the renderer's draw list, for the lantern alone. Comparing the two finished pictures from this angle, pixel by pixel: ${percent(d.share)} of pixels differ by more than 8 steps out of 255. The largest difference is ${d.most}.`;
    };
    apply();
    const run = makeTiles(grid, t.map((x, i) => ({ canvas: x.canvas, draw: (c) => (i < 2 ? lean : other).draw(c, look, i % 2 === 1) })), {
      turn(dx, dy) { turner(look, 0, 1.1)(dx, dy); clearTimeout(wait); wait = setTimeout(compare, 250); },
    });
    return {
      update() { other.free(); other = makeLantern(booth, state.split); apply(); run.schedule(); },
      dispose() { clearTimeout(wait); run.dispose(); lean.free(); other.free(); booth.free(); },
    };
  },
};

let still = null;
async function makeStill() {
  const booth = makeBooth(), list = [makeLantern(booth, 2), makeLantern(booth, 9)], look = { yaw: 0.22, pitch: 0.2 };
  const sheet = el("canvas", { width: 640, height: 400 }), c = sheet.getContext("2d"), cell = el("canvas", { width: 160, height: 400 });
  [[0, false], [0, true], [1, false], [1, true]].forEach(([k, zones], i) => { list[k].draw(cell, look, zones); c.drawImage(cell, i * 160, 0); });
  say(c, "2 materials", 160, 40, { size: 28 });
  say(c, "9 materials", 450, 40, { size: 28 });
  for (const l of list) l.free();
  booth.free();
  return sheet.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= await makeStill();
  mountCard(stage, still, lesson);
}
