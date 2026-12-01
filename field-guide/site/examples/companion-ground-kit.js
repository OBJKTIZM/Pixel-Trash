/* Companion ground kit: four tiling ground materials drawn in code, with a trash item on each and a tiling test. */
import * as THREE from "three";
import { createViewer, loadModel, renderStill } from "../viewer.js";
import { make, mountCard } from "../lesson.js";
import { contactPatch } from "./lib/pilotb-booth.js";
import { TILE, freeGround, groundPatch, makeGround } from "./lib/b11-grounds.js";

const SETS = [
  { kind: "dirt", label: "Dirt", model: "old-shoe_01", turn: [0, 0.5, 0], shade: [0.3, 0.15] },
  { kind: "gravel", label: "Gravel", model: "paint-tin_02", turn: [0, 0.3, -Math.PI / 2], shade: [0.17, 0.13], sink: 0.006, reach: 0.15 },
  { kind: "asphalt", label: "Asphalt", model: "cereal-box_01", turn: [0, 0.35, 0], shade: [0.34, 0.24] },
  { kind: "sand", label: "Sand", model: "glass-bottle_02", turn: [0, 0.25, -Math.PI / 2], shade: [0.28, 0.09], sink: 0.01 },
];
const VIEW = { yaw: 0.35, pitch: 0.52, shadows: true };
const RADIUS = 0.75;

async function item({ model, turn }) {
  const scene = await loadModel(new URL(`../../assets/extra/${model}.glb`, import.meta.url).href);
  scene.rotation.set(0, turn[1], turn[2], "YZX");
  scene.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.side = THREE.DoubleSide; } });
  const g = new THREE.Group();
  g.add(scene);
  return g;
}

// Ground, sun and a contact shadow. setGround swaps the material without rebuilding anything else.
function panel(set, object, ground) {
  const p = {
    label: set.label, object, count: false, frame: { reach: set.reach ?? 0.185, rise: 0.09 },
    setup({ scene, table, object, size, light }) {
      scene.environmentIntensity = 0.42;
      const base = -size.y / 2, spot = new THREE.Group();
      object.position.y -= set.sink || 0;
      spot.position.y = base;
      table.add(spot);
      light.position.set(-1.25, 1.5, -0.45);
      light.intensity = 3;
      light.castShadow = true;
      light.shadow.mapSize.set(1024, 1024);
      Object.assign(light.shadow.camera, { left: -0.45, right: 0.45, top: 0.45, bottom: -0.45, near: 0.1, far: 5 });
      light.shadow.normalBias = 0.004;
      light.shadow.radius = 3;
      const shade = contactPatch(set.shade[0] * 1.3, set.shade[1] * 1.6, 0.85);
      shade.rotation.z = set.turn[1];
      shade.position.y = 0.002;
      spot.add(shade);
      let patch = null;
      p.setGround = (g) => {
        if (patch) { spot.remove(patch); freeGround(patch); }
        patch = groundPatch(g, { radius: RADIUS, fade: 0.5 });
        spot.add(patch);
      };
      p.setGround(ground);
      return { dispose() { freeGround(patch); shade.geometry.dispose(); shade.material.map.dispose(); shade.material.dispose(); light.shadow.dispose?.(); } };
    },
  };
  return p;
}

// The finished pictures are kept, so switching back is instant.
const made = new Map();
function ground(kind, how) {
  const key = kind + how;
  if (!made.has(key)) made.set(key, makeGround(kind, { wrap: how !== "cut", odd: how === "odd" }));
  return made.get(key);
}

async function body(el) {
  const top = make("div"), tests = make("div");
  tests.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px";
  el.append(top, tests);
  const items = await Promise.all(SETS.map(item));
  const panels = SETS.map((s, i) => panel(s, items[i], ground(s.kind, "made")));
  const viewer = createViewer(top, panels, VIEW);
  for (const c of top.querySelectorAll(".pt-cell")) c.style.height = "clamp(150px,29vh,320px)";
  const rows = SETS.map((set) => {
    const canvas = make("canvas", { width: 576, height: 432 }), title = make("b", { textContent: `${set.label}, from above` }), info = make("div"), maps = make("div");
    canvas.style.cssText = "display:block;width:100%;border-radius:8px";
    title.style.cssText = "display:block;font-size:13px;color:var(--ink);margin:6px 0 2px";
    info.style.cssText = "font-size:13px;line-height:1.35;color:var(--mute);font-variant-numeric:tabular-nums";
    maps.style.cssText = "display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:8px;font-size:12px;color:var(--mute)";
    const thumbs = [["color", "Color"], ["normal", "Normal"], ["rough", "Roughness"]].map(([key, text]) => {
      const c = make("canvas", { width: 160, height: 100 });
      c.style.cssText = "display:block;width:100%;border-radius:4px";
      maps.append(make("div", {}, c, make("span", { textContent: text })));
      return [key, c];
    });
    const cell = make("div", { className: "pt-card" }, canvas, title, info, maps);
    cell.style.padding = "8px";
    tests.append(cell);
    return { set, canvas, info, thumbs };
  });

  let shown = "made";
  const draw = ({ tile, test, lines }) => {
    for (const { set, canvas, info, thumbs } of rows) {
      const g = ground(set.kind, tile), x = canvas.getContext("2d"), W = canvas.width, H = canvas.height, S = 192, off = test === "edges" ? S / 2 : 0;
      x.imageSmoothingQuality = "high";
      if (test === "edges") {                                  // one tile, rolled by half, so its edges cross in the middle
        const s = W / 1.5, ox = W / 2, oy = H / 2;
        for (const [a, b] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) x.drawImage(g.canvases.lit, ox + a * s, oy + b * s, s, s);
      } else for (let j = 0; j * S < H; j++) for (let i = 0; i * S < W; i++) x.drawImage(g.canvases.lit, i * S, j * S, S, S);
      if (lines) {
        x.strokeStyle = "rgba(255,255,255,.9)"; x.lineWidth = 3; x.setLineDash([10, 8]); x.beginPath();
        for (const v of test === "edges" ? [W / 2] : [S, 2 * S]) { x.moveTo(v, 0); x.lineTo(v, H); }
        for (const v of test === "edges" ? [H / 2] : [S, 2 * S]) { x.moveTo(0, v); x.lineTo(W, v); }
        x.stroke(); x.setLineDash([]);
      }
      info.replaceChildren(make("div", { textContent: `Step across the edge: ${g.seam.toFixed(2)} × the inside average` }), make("div", { textContent: `Uneven brightness: ${(g.uneven * 100).toFixed(1)}%` }));
      for (const [key, c] of thumbs) c.getContext("2d").drawImage(g.canvases[key], 0, 0, g.size * 0.55, g.size * 0.344, 0, 0, c.width, c.height);
    }
    if (tile !== shown) { shown = tile; SETS.forEach((s, i) => panels[i].setGround(ground(s.kind, tile))); }
    viewer.refresh();
  };
  draw({ tile: "made", test: "repeat", lines: false });
  return { update: draw, dispose: () => viewer.dispose() };
}

const lesson = {
  id: "companion-ground-kit",
  title: "Companion ground kit",
  intro: `Four ground materials, each one tile ${TILE * 100} cm wide, repeated. Above, they lie under a trash item at real scale. Below, the same tiles from straight above, with the maps that make them.`,
  look: "Put the edges in the middle: can you find them? Then try tiles drawn without wrapping, and tiles with one odd mark. Which fault still shows from a distance, and which ground hides it best? Do the items look as if they belong on these grounds? Everything is drawn in code from noise and scattered stones: nothing is photographed or sculpted. The views from above have the light painted in.",
  controls: [
    { key: "tile", label: "Tile", type: "choice", value: "made", options: [["made", "As made"], ["cut", "Not wrapped"], ["odd", "One odd mark"]] },
    { key: "test", label: "From above", type: "choice", value: "repeat", options: [["repeat", "3 tiles across"], ["edges", "Edges in the middle"]] },
    { key: "lines", label: "Show tile edges", type: "toggle", value: false },
  ],
  body,
};

// The thumbnail uses smaller textures, so the card stays quick to show.
async function picture() {
  const some = SETS.slice(0, 4), items = await Promise.all(some.map(item));
  return renderStill(some.map((s, i) => panel(s, items[i], makeGround(s.kind, { size: 192 }))), { ...VIEW, pitch: 0.6 });
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  mountCard(stage, await still, lesson);
}
