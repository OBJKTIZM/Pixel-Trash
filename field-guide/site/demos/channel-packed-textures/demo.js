/* Channel-packed textures: ambient occlusion, roughness and metalness as three gray maps and as one RGB map, on a gas bottle.
   Occlusion is ray cast against the bottle and its floor. The other two are painted from noise and position. */
import * as THREE from "three";
import { el, makeBooth } from "../../app/booth.js";
import { raster, spread } from "../../examples/lib/b07-bake.js";
import { canvasOf, inBands, lowGeometry, makeScene, num, once, stitch, texture, work } from "../../examples/lib/b07-view.js";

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
  const frame = {}, orm = texture(src.packed), map = texture(src.color, true), g = lowGeometry(src.low, { tangents: null });
  const material = new THREE.MeshStandardMaterial({ map, aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1 });
  const mesh = new THREE.Mesh(g, material);
  mesh.castShadow = mesh.receiveShadow = true;
  const scene = makeScene(booth, mesh, { span: 0.36, patch: [0.36, 0.36], frame, envPower: 0.85, sunPower: 1.5 });
  // Swaps which channel each input reads. "packed" is the usual order; "wrong" reads roughness and metalness from each other's channel.
  const wrong = { value: 0 };
  material.onBeforeCompile = (s) => {
    s.uniforms.b07Wrong = wrong;
    s.fragmentShader = "uniform float b07Wrong;\n" + s.fragmentShader
      .replace("#include <roughnessmap_fragment>", THREE.ShaderChunk.roughnessmap_fragment.replace("texelRoughness.g", "mix( texelRoughness.g, texelRoughness.b, b07Wrong )"))
      .replace("#include <metalnessmap_fragment>", THREE.ShaderChunk.metalnessmap_fragment.replace("texelMetalness.b", "mix( texelMetalness.b, texelMetalness.g, b07Wrong )"));
  };
  return {
    scene, frame,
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

const NAMES = [["Ambient occlusion", "Goes in red. Dark: little light."], ["Roughness", "Goes in green. Dark is shiny."], ["Metalness", "Goes in blue. White is bare metal."]];
// A square texture, centered, never stretched. Pixels stay sharp when it is drawn larger than it is.
function sheet(x, w, h, canvas) {
  const s = Math.min(w, h), k = x.getTransform().a;
  x.imageSmoothingEnabled = s * k < canvas.width;
  x.imageSmoothingQuality = "high";
  x.drawImage(canvas, (w - s) / 2, (h - s) / 2, s, s);
  return [(w - s) / 2, (h - s) / 2, s];
}

// Three looks at the one bottle: whole, its top, its foot.
const WHOLE = { target: [0, 0.2, 0], reach: 0.15, rise: 0.23 }, TOP = { target: [0, 0.315, 0], reach: 0.11, rise: 0.1 }, FOOT = { target: [0, 0.075, 0], reach: 0.14, rise: 0.09 };
const CHANNEL = [["ao", "#e04b3f"], ["rough", "#3aa655"], ["metal", "#3d74e0"]];
const saved = (x, y) => (x > y ? `${Math.round(100 * (1 - y / x))}% less` : x === y ? "same" : `${Math.round(100 * (y / x - 1))}% more`);
export default {
  title: "Channel-packed textures",
  intro: "Three gray maps for one invented gas bottle, and the single RGB image made by putting one in each color channel. The bottle uses the packed image.",
  about: "Occlusion, roughness and metalness are each a single gray value, so three maps can share the red, green and blue channels of one image. That is one texture to load instead of three. How much memory it saves depends on the format, and reading the channels in the wrong order is an easy mistake.",
  notes: "Memory is worked out from the size and format, with mips. Nothing is compressed here. Occlusion is ray cast at 256 px and enlarged; it darkens only indirect light.",
  tools: [
    { key: "ao", label: "Occlusion", type: "switch", value: true },
    { key: "rough", label: "Roughness", type: "switch", value: true },
    { key: "metal", label: "Metalness", type: "switch", value: true },
    { key: "order", label: "Roughness and metalness read from", type: "choice", value: "right", options: [["right", "Green and blue"], ["wrong", "Blue and green"]] },
    { key: "size", label: "Texture size for the numbers", type: "choice", value: 1024, options: [512, 1024, 2048, 4096] },
  ],
  async start(state) {
    const src = await source(), model = buildScene(makeBooth(), src), apply = () => model.set(state);
    apply();
    const view = (frame) => (c, look) => { Object.assign(model.frame, frame); model.scene.draw(c, look); };
    const cost = () => FORMATS.map(([name, a, b]) => [name, 3 * bytes(state.size, a), bytes(state.size, b)]);
    const gray = (i) => (x, w, h) => {
      const [key, color] = CHANNEL[i];
      x.globalAlpha = state[key] ? 1 : 0.25;
      const [l, t, s] = sheet(x, w, h, src.gray[i]);
      x.fillStyle = color; x.fillRect(l, t + s - 5, s, 5);
      x.globalAlpha = 1;
    };
    return {
      look: { yaw: 0.4, pitch: 0.36 }, lo: -0.1, hi: 1.1,
      windows: [
        { label: "The bottle", lines: `${num(src.low.count)} triangles, color map + packed map`, aspect: 0.9, draw: view(WHOLE) },
        { label: "Closer: the top", aspect: 0.9, draw: view(TOP) },
        { label: "Closer: the foot", aspect: 0.9, draw: view(FOOT) },
      ],
      maps: [
        ...NAMES.map(([label, text], i) => ({ label, lines: () => (state[CHANNEL[i][0]] ? text : "Switched off on the bottle"), draw: gray(i) })),
        { label: "Packed", lines: "All three in one image", draw: (x, w, h) => { sheet(x, w, h, src.packed); } },
      ],
      numbers: () => [["Packing, at", `${state.size} × ${state.size}`], ...cost().map(([, a, b], i) => [["RGBA8", "R8 to RGBA8", "BC1", "BC4 to BC7"][i], saved(a, b)]), ["Texture reads per pixel", "3 to 1"]],
      table: () => ({ head: [`Memory at ${state.size} × ${state.size}, with mips`, "Three maps", "One packed", "Packing"], rows: [...cost().map(([name, a, b]) => [name, kb(a), kb(b), saved(a, b)]), ["Texture reads per pixel", "3", "1", "2 fewer"]] }),
      update: apply,
    };
  },
};
