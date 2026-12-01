/* Channel-packed textures: ambient occlusion, roughness and metalness as three gray maps and as one RGB map, on a gas bottle.
   Occlusion is ray cast against the bottle and its floor. The other two are painted from noise and position. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { raster, spread } from "./lib/b07-bake.js";
import { STYLE, canvasOf, inBands, lowGeometry, makeScene, num, once, stitch, texture, tile, turner, work } from "./lib/b07-view.js";

const W = 1024, SMALL = 256, RAYS = 100;

function drawLabel() {
  const c = el("canvas", { width: 512, height: 272 }), x = c.getContext("2d", { willReadFrequently: true });
  x.fillStyle = "#efe9da"; x.fillRect(0, 0, 512, 272);
  x.fillStyle = "#c8441f"; x.fillRect(0, 0, 512, 74); x.fillRect(0, 258, 512, 14);
  x.fillStyle = "#fff6e6"; x.textAlign = "center"; x.font = '800 58px Archivo, "Arial Black", Arial, sans-serif'; x.fillText("HALVEK", 256, 58);
  x.fillStyle = "#23262b"; x.font = "700 40px Arial, sans-serif"; x.fillText("CAMPING GAS 3 kg", 256, 124);
  x.font = "400 20px Arial, sans-serif"; x.fillText("Keep upright. Close valve after use.", 256, 226);
  for (const [i, s] of ["!", "▲"].entries()) { x.save(); x.translate(i ? 350 : 162, 172); x.rotate(Math.PI / 4); x.fillStyle = "#e2a21a"; x.fillRect(-24, -24, 48, 48); x.lineWidth = 4; x.strokeStyle = "#23262b"; x.strokeRect(-21, -21, 42, 42); x.rotate(-Math.PI / 4); x.fillStyle = "#23262b"; x.font = "700 30px Arial, sans-serif"; x.fillText(s, 0, 11); x.restore(); }
  return { w: 512, h: 272, data: x.getImageData(0, 0, 512, 272).data };
}

const source = once(async () => {
  await document.fonts?.ready;
  const low = await work("low", { shape: "gasBottle", size: W });
  const ground = new Float32Array([-2, 0, -2, -2, 0, 2, 2, 0, 2, -2, 0, -2, 2, 0, 2, 2, 0, -2]), solid = new Float32Array(low.pos.length + ground.length);
  solid.set(low.pos); solid.set(ground, low.pos.length);
  const [tree, painted] = await Promise.all([work("tree", { pos: solid }), inBands("paint", W, { name: "bottle", low, label: drawLabel() })]);
  const parts = await inBands("ao", SMALL, { low, tree, rays: RAYS, far: 0.3 });
  const ao = stitch(parts.map((p) => p.ao), Float32Array);
  const filled = stitch(parts.map((p) => p.filled), Uint8Array);
  for (let o = 0; o < ao.length; o++) if (filled[o]) ao[o] = Math.max(0.004, ao[o]);
  spread(ao, 1, filled, SMALL, 6);
  const small = new ImageData(SMALL, SMALL);
  for (let o = 0; o < SMALL * SMALL; o++) if (!ao[o]) ao[o] = 1;                    // unused parts of the sheet
  for (let o = 0; o < SMALL * SMALL; o++) { small.data[o * 4] = small.data[o * 4 + 1] = small.data[o * 4 + 2] = ao[o] * 255; small.data[o * 4 + 3] = 255; }
  const big = el("canvas", { width: W, height: W }), x = big.getContext("2d", { willReadFrequently: true });
  x.imageSmoothingQuality = "high";
  x.drawImage(canvasOf(small, SMALL), 0, 0, W, W);
  const a = x.getImageData(0, 0, W, W).data, rm = stitch(painted.map((p) => p.rm), Uint8ClampedArray), color = stitch(painted.map((p) => p.color), Uint8ClampedArray), r = raster(low, W);
  const on = new Uint8Array(W * W); for (let o = 0; o < W * W; o++) on[o] = r.tri[o] >= 0 ? 1 : 0;
  spread(color, 4, on, W, 3); spread(rm, 4, on, W, 3);
  const gray = [0, 1, 2].map(() => new ImageData(W, W)), packed = new ImageData(W, W);
  for (let o = 0; o < W * W; o++) {
    const q = o * 4, v = [a[q], rm[q], rm[q + 1]];
    for (let k = 0; k < 3; k++) { for (let c = 0; c < 3; c++) gray[k].data[q + c] = v[k]; gray[k].data[q + 3] = 255; packed.data[q + k] = v[k]; }
    packed.data[q + 3] = 255;
  }
  return { low, color: canvasOf(color, W), gray: gray.map((g) => canvasOf(g, W)), packed: canvasOf(packed, W) };
});

function buildScene(booth, src) {
  const orm = texture(src.packed), map = texture(src.color, true), g = lowGeometry(src.low, { tangents: null });
  const material = new THREE.MeshStandardMaterial({ map, aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1 });
  const mesh = new THREE.Mesh(g, material);
  mesh.castShadow = mesh.receiveShadow = true;
  const scene = makeScene(booth, mesh, { span: 0.36, patch: [0.36, 0.36], frame: { target: [0, 0.2, 0], reach: 0.15, rise: 0.23 }, envPower: 0.85, sunPower: 1.5 });
  // Swaps which channel each input reads. "packed" is the usual order; "wrong" reads roughness and metalness from each other's channel.
  const wrong = { value: 0 };
  material.onBeforeCompile = (s) => {
    s.uniforms.b07Wrong = wrong;
    s.fragmentShader = "uniform float b07Wrong;\n" + s.fragmentShader
      .replace("#include <roughnessmap_fragment>", THREE.ShaderChunk.roughnessmap_fragment.replace("texelRoughness.g", "mix( texelRoughness.g, texelRoughness.b, b07Wrong )"))
      .replace("#include <metalnessmap_fragment>", THREE.ShaderChunk.metalnessmap_fragment.replace("texelMetalness.b", "mix( texelMetalness.b, texelMetalness.g, b07Wrong )"));
  };
  return {
    scene,
    set({ ao, rough, metal, order }) {
      material.aoMapIntensity = ao ? 1 : 0;
      material.roughnessMap = rough ? orm : null; material.roughness = rough ? 1 : 0.5;
      material.metalnessMap = metal ? orm : null; material.metalness = metal ? 1 : 0;
      wrong.value = order === "wrong" ? 1 : 0;
      material.needsUpdate = true;
    },
    free() { orm.dispose(); scene.free(); },
  };
}

const FORMATS = [
  ["Uncompressed, 4 channels (RGBA8)", 4, 4], ["Uncompressed, one channel each (R8), packed as RGBA8", 1, 4],
  ["Block compressed, BC1", 0.5, 0.5], ["Block compressed, BC4 each, packed as BC7", 0.5, 1],
];
const bytes = (size, perPixel) => { let s = 0; for (let w = size; w >= 1; w >>= 1) s += perPixel >= 1 ? w * w * perPixel : Math.max(1, w >> 2) ** 2 * 16 * perPixel; return s; };
const kb = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(2)} MB` : `${num(b / 1024)} KB`);

const NAMES = [["Ambient occlusion", "Goes in red. Dark where little light reaches."], ["Roughness", "Goes in green. Dark is shiny."], ["Metalness", "Goes in blue. White is bare metal."]];
const lesson = {
  id: "channel-packed-textures",
  title: "Channel-packed textures",
  intro: "Three gray maps for one invented gas bottle, and the single RGB image made by putting one in each color channel. The bottle uses the packed image.",
  look: "Find one place on the bottle where each map matters. Switch them off one at a time: which would you miss most? Read the channels in the wrong order: what breaks first? Then compare memory by format: when does packing save a lot, and when does it save nothing? Memory is worked out from the size and format, with mips. Nothing is compressed here. Occlusion is ray cast at 256 px and enlarged; it darkens only indirect light.",
  controls: [
    { key: "ao", label: "Occlusion", type: "toggle", value: true },
    { key: "rough", label: "Roughness", type: "toggle", value: true },
    { key: "metal", label: "Metalness", type: "toggle", value: true },
    { key: "order", label: "Roughness and metalness read from", type: "choice", value: "right", options: [["right", "Green and blue"], ["wrong", "Blue and green"]] },
    { key: "size", label: "Texture size for the table", type: "choice", value: 1024, options: [512, 1024, 2048, 4096] },
  ],
  async body(root, { state }) {
    const src = await source(), booth = makeBooth(), model = buildScene(booth, src), look = { yaw: 0.4, pitch: 0.36, angle: 0 };
    const t = tile("The bottle", `${num(src.low.count)} triangles`, "Color map + packed map");
    const pic = (canvas, name, text, rim) => { const c = el("canvas", { width: 512, height: 512 }); c.getContext("2d").drawImage(canvas, 0, 0, 512, 512); if (rim) c.style.borderBottom = `5px solid ${rim}`; return el("figure", {}, c, el("figcaption", {}, el("b", { textContent: name }), text)); };
    const maps = el("div", { className: "b7p-maps" }, ...NAMES.map(([n, d], i) => pic(src.gray[i], n, d, ["#e04b3f", "#3aa655", "#3d74e0"][i])), pic(src.packed, "Packed", "All three in one image.", null));
    const grid = el("div", { className: "b7-tiles" }, t.fig);
    grid.style.cssText = "--n:1;--m:1;--h:clamp(300px,66vh,780px);--hm:320px";
    const table = el("div", { className: "pt-card" });
    root.append(el("style", { textContent: STYLE + `.b7p{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,430px);gap:10px;align-items:start}
.b7p-maps{display:grid;grid-template-columns:1fr 1fr;gap:8px}.b7p-maps canvas{display:block;width:100%;aspect-ratio:1;height:auto}
@media(max-width:800px){.b7p{grid-template-columns:minmax(0,1fr)}}` }), el("div", { className: "b7" }, el("div", { className: "b7p" }, grid, maps), table));
    const apply = () => {
      model.set(state);
      const rows = FORMATS.map(([n, a, b]) => { const x = 3 * bytes(state.size, a), y = bytes(state.size, b); return el("tr", {}, el("td", { textContent: n }), el("td", { className: "num", textContent: kb(x) }), el("td", { className: "num", textContent: kb(y) }), el("td", { className: "num", textContent: x > y ? `${Math.round(100 * (1 - y / x))}% less` : x === y ? "same" : `${Math.round(100 * (y / x - 1))}% more` })); });
      table.replaceChildren(el("h3", { textContent: `Memory at ${state.size} × ${state.size}, with mips` }), el("div", { className: "pt-scroll" }, el("table", { className: "pt-table" }, el("thead", {}, el("tr", {}, ...["Format", "Three maps", "One packed", "Packing"].map((h, i) => el("th", { textContent: h, className: i ? "num" : "" })))), el("tbody", {}, ...rows, el("tr", {}, el("td", { textContent: "Texture reads per pixel" }), el("td", { className: "num", textContent: "3" }), el("td", { className: "num", textContent: "1" }), el("td", { className: "num", textContent: "2 fewer" }))))));
    };
    apply();
    const run = makeTiles(grid, [{ canvas: t.canvas, draw: (c) => model.scene.draw(c, look) }], { turn: turner(look) });
    return { update() { apply(); run.schedule(); }, dispose() { run.dispose(); model.free(); booth.free(); } };
  },
};

let still = null;
async function makeStill() {
  const src = await source(), booth = makeBooth(), model = buildScene(booth, src), sheet = el("canvas", { width: 640, height: 400 }), x = sheet.getContext("2d");
  model.set({ ao: true, rough: true, metal: true });
  model.scene.draw(sheet, { yaw: 0.4, pitch: 0.36 }, 240, 400, 400, 0);
  src.gray.forEach((c, i) => x.drawImage(c, 0, 512, 1024, 512, 0, i * 100, 196, 98));
  x.drawImage(src.packed, 0, 0, 1024, 1024, 200, 0, 196, 400);
  x.drawImage(src.color, 0, 512, 1024, 512, 0, 300, 196, 100);
  model.free(); booth.free();
  return sheet.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, await still, lesson);
}
