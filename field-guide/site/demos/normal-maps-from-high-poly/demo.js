/* Normal maps from high poly: a dense fuel can, a game-ready one, and the same game-ready one wearing a normal map
   ray cast from the dense one. Meshing and ray casting happen in background workers. */
import * as THREE from "three";
import { makeBooth } from "../../app/booth.js";
import { encode, raster } from "../../examples/lib/b07-bake.js";
import { PAINTS } from "../../examples/lib/b07-paint.js";
import { canvasOf, highGeometry, inBands, lowGeometry, makeScene, mikkShader, num, once, paintMap, stitch, texture, wires, work } from "../../examples/lib/b07-view.js";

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

// A square texture, centered, never stretched. Pixels stay sharp when it is drawn larger than it is.
function sheet(x, w, h, canvas) {
  const s = Math.min(w, h), k = x.getTransform().a;
  x.imageSmoothingEnabled = s * k < canvas.width;
  x.imageSmoothingQuality = "high";
  x.drawImage(canvas, (w - s) / 2, (h - s) / 2, s, s);
  return [(w - s) / 2, (h - s) / 2, s];
}

export default {
  title: "Normal maps from high poly",
  intro: "One invented fuel can, three ways. The normal map was made here: one ray per texture pixel, from just outside the low poly inward, recording which way the high poly's surface faces.",
  about: "A normal map records which way a detailed surface faces, so a simple mesh can be lit as if it had that detail. It changes the shading only: the outline stays low poly, which shows at the dents and the cap. A smaller map loses the finest detail first.",
  notes: "The high poly was built in code from a formula, not sculpted, and all three cans use the same paint. Baking time is measured on this device. Memory is uncompressed, with mip levels.",
  tools: [
    { key: "size", label: "Normal map size", type: "choice", value: 1024, options: SIZES.map((s) => [s, `${s}`]) },
    { key: "view", label: "Surface", type: "choice", value: "paint", options: [["paint", "Paint"], ["clay", "Plain gray"]] },
    { key: "light", label: "Light angle", type: "slider", min: -180, max: 180, step: 5, value: 0, format: (v) => `${v}°` },
    { key: "tris", label: "Show triangles", type: "switch", value: false },
  ],
  async start(state, kit) {
    const src = await source();
    let W = state.size, b = await bake(W), asked = 0;
    const scenes = buildScenes(makeBooth(), src, b), tris = (g) => g.index.count / 3, lowTris = tris(scenes[1].mesh.geometry), highTris = tris(scenes[0].mesh.geometry);
    const clay = scenes.map((s, i) => { const m = new THREE.MeshStandardMaterial({ color: 0xa3a39d, roughness: 0.5, normalMap: i === 2 ? s.colored.normalMap : null }); return i === 2 ? mikkShader(m) : m; });
    const view = (i) => (c, look) => scenes[i].draw(c, { ...look, angle: (state.light * Math.PI) / 180 });
    return {
      look: { yaw: -0.42, pitch: 0.2 }, lo: -0.1, hi: 1.1,
      windows: [
        { label: "High poly", lines: `${num(highTris)} triangles, every groove is geometry`, draw: view(0) },
        { label: "Low poly", lines: `${num(lowTris)} triangles, no normal map`, draw: view(1) },
        { label: "Low poly, baked", lines: () => `${num(lowTris)} triangles, ${W} × ${W} normal map`, draw: view(2) },
      ],
      maps: [
        { label: () => `Normal map, ${W} × ${W}`, lines: "What the rays recorded", draw: (x, w, h) => { sheet(x, w, h, b.map); } },
        { label: "Color map, 512 × 512", lines: () => (state.view === "clay" ? "Not used in plain gray" : "The paint, on both low poly cans"), draw: (x, w, h) => { sheet(x, w, h, src.color); } },
      ],
      numbers: () => [
        ["Triangles, high to low", `${num(highTris)} to ${num(lowTris)}`],
        ["Rays cast", num(b.rays)], ["Rays that hit the high poly", `${((100 * b.hits) / b.rays).toFixed(1)}%`],
        ["Ray start, outside the low poly", `${CAGE * 1000} mm`],
        ["One map pixel covers", `${(1000 / (src.low.density * (W / 1024))).toFixed(1)} mm`],
        ["Baking time on this device", `${(b.ms / 1000).toFixed(2)} s`],
        ["Memory, uncompressed with mips", `${num((W * W * 4 * 4) / 3 / 1024)} KB`],
      ],
      async update(key) {
        scenes.forEach((v, i) => { v.lines.visible = state.tris; v.mesh.material = state.view === "clay" ? clay[i] : v.colored; });
        if (key !== "size") return;
        const turn = ++asked, size = state.size;
        kit.say("Baking");
        const next = await bake(size);
        if (turn !== asked) return;
        kit.say("");
        W = size; b = next;
        const t = texture(b.map), old = scenes[2].colored.normalMap;
        scenes[2].colored.normalMap = clay[2].normalMap = t;
        old.dispose();
        kit.refresh();
      },
    };
  },
};
