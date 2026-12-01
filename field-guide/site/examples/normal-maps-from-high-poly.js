/* Normal maps from high poly: a dense fuel can, a game-ready one, and the same game-ready one wearing a normal map
   ray cast from the dense one. Meshing and ray casting happen in background workers. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { encode, raster } from "./lib/b07-bake.js";
import { PAINTS } from "./lib/b07-paint.js";
import { STYLE, canvasOf, highGeometry, inBands, lowGeometry, makeScene, mikkShader, num, once, paintMap, stitch, texture, tile, turner, wires, work } from "./lib/b07-view.js";

const CAGE = 0.012, SIZES = [128, 256, 512, 1024];
const source = once(async () => {
  const [a, low] = await Promise.all([work("high", { shape: "fuel", marks: true, step: 0.0028 }), work("low", { shape: "fuelCanLow" })]);
  const [colors, map] = await Promise.all([work("paint", { name: "points", pos: a.high.pos, base: PAINTS.red }), paintMap(low, 512, { base: PAINTS.red })]);
  return { ...a, low, colors, color: canvasOf(map, 512) };
});
const bake = once(async (W) => {
  const { high, tree, low } = await source(), t = performance.now();
  const parts = await inBands("normals", W, { low, high, tree, cage: CAGE }, W < 512 ? 1 : W < 1024 ? 3 : 6);
  const r = raster(low, W), state = stitch(parts.map((p) => p.state), Uint8Array);
  const map = canvasOf(encode(low, r, stitch(parts.map((p) => p.normal), Float32Array), state, low.tan), W);
  return { map, rays: parts.reduce((s, p) => s + p.rays, 0), hits: parts.reduce((s, p) => s + p.hits, 0), ms: performance.now() - t };
});

function buildScenes(booth, src, baked) {
  const shared = { roughness: 0.42, metalness: 0 };
  const lowGeo = lowGeometry(src.low), color = texture(src.color, true), normal = texture(baked.map);
  const list = [
    new THREE.Mesh(highGeometry(src.high, src.colors), new THREE.MeshStandardMaterial({ ...shared, vertexColors: true })),
    new THREE.Mesh(lowGeo, new THREE.MeshStandardMaterial({ ...shared, map: color })),
    new THREE.Mesh(lowGeo, mikkShader(new THREE.MeshStandardMaterial({ ...shared, map: color, normalMap: normal }))),
  ];
  return list.map((mesh) => {
    mesh.castShadow = mesh.receiveShadow = true;
    const lines = wires(mesh.geometry, 0x0d1830, mesh === list[0] ? 0.25 : 0.7);
    mesh.add(lines);
    const s = makeScene(booth, mesh, { span: 0.4, patch: [0.52, 0.34], frame: { target: [0.012, 0.216, 0], reach: 0.22, rise: 0.245 } });
    return { ...s, mesh, lines, colored: mesh.material };
  });
}

const lesson = {
  id: "normal-maps-from-high-poly",
  title: "Normal maps from high poly",
  intro: "One invented fuel can, three ways. The normal map was made here: one ray per texture pixel, from just outside the low poly inward, recording which way the high poly's surface faces.",
  look: "Compare the low poly with and without its map: what came back, and what didn't? Check the outline of the dents and the cap. Move the light across the stamped cross. Then make the map smaller: which detail goes first? The high poly was built in code from a formula, not sculpted, and all three cans use the same paint.",
  controls: [
    { key: "size", label: "Normal map size", type: "choice", value: 1024, options: SIZES.map((s) => [s, `${s}`]) },
    { key: "view", label: "Surface", type: "choice", value: "paint", options: [["paint", "Paint"], ["clay", "Plain gray"]] },
    { key: "tris", label: "Show triangles", type: "toggle", value: false },
    { key: "light", label: "Light angle", type: "range", min: -180, max: 180, step: 5, value: 0, format: (v) => `${v}°` },
  ],
  async body(root, { state }) {
    const src = await source(), first = await bake(state.size);
    const booth = makeBooth(), scenes = buildScenes(booth, src, first), look = { yaw: -0.42, pitch: 0.2, angle: 0 };
    const tris = (g) => g.index.count / 3, lowTris = tris(scenes[1].mesh.geometry), highTris = tris(scenes[0].mesh.geometry);
    const tiles = [
      tile("High poly", `${num(highTris)} triangles`, "Every groove is geometry"),
      tile("Low poly", `${num(lowTris)} triangles`, "No normal map"),
      tile("Low poly, baked", `${num(lowTris)} triangles`),
    ];
    const mapCanvas = el("canvas"), mapCap = el("figcaption"), table = el("div");
    mapCanvas.style.objectFit = "contain";
    const grid = el("div", { className: "b7-tiles" }, ...tiles.map((t) => t.fig), el("figure", {}, mapCanvas, mapCap));
    grid.style.cssText = "--n:4;--m:2;--hm:190px;--h:clamp(240px,52vh,580px)";
    root.append(el("style", { textContent: STYLE }), el("div", { className: "b7" }, grid, el("div", { className: "pt-card" }, el("h3", { textContent: "The bake" }), table)));
    let dead = false, asked = 0;
    const show = (b, W) => {
      mapCanvas.width = mapCanvas.height = 1024;
      const x = mapCanvas.getContext("2d");
      x.imageSmoothingEnabled = false;
      x.drawImage(b.map, 0, 0, 1024, 1024);
      mapCap.replaceChildren(el("b", { textContent: `Normal map, ${W} × ${W}` }), el("span", { textContent: "What the rays recorded" }));
      const perMeter = src.low.density * (W / 1024);
      tiles[2].say(`${num(lowTris)} triangles`, `${W} × ${W} normal map`);
      const rows = [
        ["Triangles, high to low", `${num(highTris)} to ${num(lowTris)}`],
        ["Rays cast", num(b.rays)], ["Rays that hit the high poly", `${((100 * b.hits) / b.rays).toFixed(1)}%`],
        ["Ray start, outside the low poly", `${CAGE * 1000} mm`],
        ["One map pixel covers", `${(1000 / perMeter).toFixed(1)} mm`],
        ["Baking time on this device", `${(b.ms / 1000).toFixed(2)} s`],
        ["Memory, uncompressed with mips", `${num((W * W * 4 * 4) / 3 / 1024)} KB`],
      ];
      table.replaceChildren(el("div", { className: "pt-scroll" }, el("table", { className: "pt-table" }, el("tbody", {}, ...rows.map(([a, c]) => el("tr", {}, el("td", { textContent: a }), el("td", { className: "num", textContent: c })))))));
    };
    show(first, state.size);
    const run = makeTiles(grid, tiles.map((t, i) => ({ canvas: t.canvas, draw: (c) => scenes[i].draw(c, look) })), { turn: turner(look) });
    const clay = scenes.map((s, i) => { const m = new THREE.MeshStandardMaterial({ color: 0xa3a39d, roughness: 0.5, normalMap: i === 2 ? s.colored.normalMap : null }); return i === 2 ? mikkShader(m) : m; });
    return {
      async update(s, key) {
        look.angle = (s.light * Math.PI) / 180;
        scenes.forEach((v, i) => { v.lines.visible = s.tris; v.mesh.material = s.view === "clay" ? clay[i] : v.colored; });
        run.schedule();
        if (key !== "size") return;
        const turn = ++asked, W = s.size, b = await bake(W);
        if (dead || turn !== asked) return;
        show(b, W);
        const t = texture(b.map), old = scenes[2].colored.normalMap;
        scenes[2].colored.normalMap = clay[2].normalMap = t;
        old.dispose();
        run.schedule();
      },
      dispose() { dead = true; run.dispose(); for (const m of clay) m.dispose(); for (const s of scenes) { s.mesh.material = s.colored; s.free(); } booth.free(); },
    };
  },
};

let still = null;
async function makeStill() {
  const src = await source(), booth = makeBooth(), scenes = buildScenes(booth, src, await bake(1024)), sheet = el("canvas", { width: 642, height: 400 });
  scenes.forEach((s, i) => { s.draw(sheet, { yaw: -0.42, pitch: 0.2 }, 214, 400, i * 214, 0); });
  scenes.forEach((s) => s.free());
  booth.free();
  return sheet.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, await still, lesson);
}
