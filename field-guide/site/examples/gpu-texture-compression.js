/* GPU texture compression: real file sizes, memory worked out from bits per pixel, and a real block encoder on real labels. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { canvas, makeView, size, tile, turner } from "./lib/b08-kit.js";
import { model, num, packed, pixelsOf, readGlb } from "./lib/b13-glb.js";
import { blockAt, decode, difference, encode, memory, mips } from "./lib/b13-bc1.js";
import { STYLE, sceneOf } from "./lib/b13-view.js";

// A soft printed gradient, made here: the hardest case for two colors a block.
function gradient() {
  const c = new OffscreenCanvas(512, 256), x = c.getContext("2d", { willReadFrequently: true }), g = x.createLinearGradient(0, 0, 512, 256);
  for (const [t, v] of [[0, "#14304d"], [0.3, "#2c7f8f"], [0.55, "#e8c46a"], [0.8, "#c2503a"], [1, "#3b1c33"]]) g.addColorStop(t, v);
  x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 3; i++) { const r = x.createRadialGradient(90 + i * 170, 120, 4, 90 + i * 170, 120, 110); r.addColorStop(0, "rgba(255,240,205,.55)"); r.addColorStop(1, "rgba(255,240,205,0)"); x.fillStyle = r; x.fillRect(0, 0, 512, 256); }
  x.fillStyle = "#fff7e6"; x.font = "800 74px Arial, sans-serif"; x.textAlign = "center"; x.fillText("DUSKO", 256, 138);
  x.font = "600 24px Arial, sans-serif"; x.fillText("evening tonic", 256, 176);
  return x.getImageData(0, 0, 512, 256);
}
const SOURCES = {
  cereal: ["Cereal box", "cereal", 0, 0.5, 0.75], packet: ["Crisp packet", "packet", 0, 0.5, 0.8], aerosol: ["Aerosol can", "aerosol3", 0, 0.4, 0.25], bear: ["Teddy bear", "bear", 0, 0.5, 0.4], gradient: ["Gradient (made here)", "can", -1, 1.9, 0.25],
};
const FORMATS = [["Uncompressed RGBA8", { bits: 32 }, "What a PNG or WebP becomes"], ["BC1, ETC1, ETC2 RGB", { bits: 4, block: 4 }, "4 × 4 blocks of 8 bytes"], ["BC7, ASTC 4 × 4, BC3", { bits: 8, block: 4 }, "4 × 4 blocks of 16 bytes"]];
const START = { src: "cereal", method: "fit", zoom: 48 };

const median = async (fn, n = 5) => { const t = []; for (let i = 0; i < n; i++) { const s = performance.now(); await fn(); t.push(performance.now() - s); } return t.sort((a, b) => a - b)[n >> 1]; };
async function fileOf(image, type, quality) {
  const c = new OffscreenCanvas(image.width, image.height);
  c.getContext("2d").putImageData(image, 0, 0);
  const b = await c.convertToBlob({ type, quality });
  return b.type === type ? b : null;
}
const cache = new Map();
async function measure(src, method) {
  const key = `${src},${method}`;
  if (cache.has(key)) return cache.get(key);
  const [, id, pic] = SOURCES[src];
  let image, stored = null;
  if (pic < 0) image = gradient();
  else { const im = (await readGlb(model(id).url)).images[pic]; image = await pixelsOf(im); stored = im.bytes.length; }
  const from = performance.now(), chain = mips(image), blocks = chain.map((m) => encode(m, method)), took = performance.now() - from;
  const all = new Uint8Array(blocks.reduce((n, b) => n + b.length, 0));
  blocks.reduce((o, b) => (all.set(b, o), o + b.length), 0);
  const back = decode(blocks[0], image.width, image.height), d = difference(image, back);
  const [png, webp, deflated] = await Promise.all([fileOf(image, "image/png"), fileOf(image, "image/webp", 0.8), packed(all, "deflate")]);
  const inflate = async () => new Response(new Blob([deflated]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer();
  const open = (b) => async () => { const m = await createImageBitmap(b); const c = new OffscreenCanvas(4, 4).getContext("2d", { willReadFrequently: true }); c.drawImage(m, 0, 0, 4, 4); c.getImageData(0, 0, 1, 1); m.close(); };
  const times = { png: await median(open(png)), webp: webp ? await median(open(webp)) : null, bc1: await median(inflate) };
  const out = { image, stored, blocks, chain, back, d, png: png.size, webp: webp?.size ?? null, bc1: all.length, deflated: deflated.length, took, times };
  cache.set(key, out);
  return out;
}
const asCanvas = (image) => { const c = canvas(image.width, image.height); c.getContext("2d").putImageData(image, 0, 0); return c; };
function diffImage(a, b, gain) {
  const out = new ImageData(a.width, a.height);
  for (let i = 0; i < out.data.length; i += 4) { for (let k = 0; k < 3; k++) out.data[i + k] = Math.abs(a.data[i + k] - b.data[i + k]) * gain; out.data[i + 3] = 255; }
  return out;
}

const CSS = `${STYLE}
.b13-tex .crops{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.b13-tex .crops canvas{display:block;width:100%;aspect-ratio:1;height:auto;touch-action:none}
.b13-tex .crops figure.drag canvas{cursor:grab}
.b13-tex .b8-tiles{--n:2;--m:2;--h:clamp(200px,42vh,450px);--hm:180px}
.b13-tex .row{display:grid;grid-template-columns:minmax(0,185px) minmax(0,1fr) 68px;gap:3px 10px;align-items:center;padding:5px 0;border-bottom:1px solid var(--line);font-size:13.5px;color:var(--ink)}
.b13-tex .row small{display:block;font-size:12px;color:var(--mute);line-height:1.3}
.b13-tex .row i{display:block;height:15px;border-radius:4px;background:var(--mute)}.b13-tex .row i.z{background:var(--blue)}
.b13-tex .row b{text-align:right;font-variant-numeric:tabular-nums}
.b13-tex .none{font-size:13px;color:var(--mute);border:1px dashed var(--mute);border-radius:4px;padding:2px 8px;line-height:1.35}
.b13-tex .stack{display:grid;gap:12px;min-width:0}
@media(max-width:700px){.b13-tex .crops{grid-template-columns:repeat(2,minmax(0,1fr))}.b13-tex .row{grid-template-columns:minmax(0,1fr) auto}.b13-tex .row>div{grid-column:1/-1;grid-row:2}}`;

const lesson = {
  id: "gpu-texture-compression",
  title: "GPU texture compression",
  intro: "One label as a PNG, and as BC1 blocks made by a real encoder in this page. Graphics cards read BC1 directly, without unpacking it. Every file size here is measured. Memory is worked out from each format's fixed bits per pixel.",
  look: "Compare file size and memory: which format wins each, and why are they different lists? Find the first place where you can see the blocks, then look at it on the model. Try the gradient: what breaks, and would you notice on a can at 5 meters? Switch the encoder: how much of the damage is the format, and how much is the encoder? KTX2 is a file that can hold blocks like these. No KTX2 file was made, and the encoders usually used for it (Basis Universal, KTX tools) were not run, so there are no numbers for them. Real KTX2 sizes will differ.",
  controls: [
    { key: "src", label: "Texture", type: "choice", value: START.src, options: Object.entries(SOURCES).map(([k, [n]]) => [k, n]) },
    { key: "method", label: "Encoder", type: "choice", value: START.method, options: [["fit", "Fitted line"], ["box", "Color box (fast)"]] },
    { key: "zoom", label: "Window", type: "range", min: 16, max: 160, step: 4, value: START.zoom, format: (v) => `${v} pixels wide` },
  ],
  async body(root, { state }) {
    const wrap = el("div", { className: "b8 b13 b13-tex" });
    root.append(el("style", { textContent: CSS }), wrap);
    const shots = ["Original", "BC1 blocks", "Difference × 8", "One block"].map((n) => tile(n)), crops = el("div", { className: "crops" }, ...shots.map((t) => t.fig));
    const tiles = [tile("Uncompressed"), tile("BC1")], row = el("div", { className: "b8-tiles" }, ...tiles.map((t) => t.fig));
    const files = el("div", { className: "pt-card" }), mem = el("div", { className: "pt-card" }), fine = el("div", { className: "pt-card" });
    wrap.append(crops, el("div", { className: "b8-side", style: "--cols:minmax(0,1fr) minmax(0,1.1fr)" }, el("div", { className: "stack" }, row, fine), el("div", { className: "stack" }, files, mem)));
    for (const t of shots) { t.canvas.width = t.canvas.height = 320; }
    for (const t of shots.slice(0, 3)) t.fig.classList.add("drag");
    const booth = makeBooth(), look = { yaw: 0.4, pitch: 0.3 }, views = [null, null], gl = booth.renderer;
    const native = gl.extensions.has("WEBGL_compressed_texture_s3tc") && gl.extensions.has("WEBGL_compressed_texture_s3tc_srgb");
    const run = makeTiles(row, tiles.map((t, k) => ({ canvas: t.canvas, draw: (c) => views[k]?.draw(c, look) })), { turn: turner(look, -0.3, 1.2) });
    let dead = false, now = null, at = [0, 0], src = null, pics = null, spot = null, turnNo = 0;

    const clampAt = () => { const { width: w, height: h } = now.image, z = state.zoom; at = [Math.min(Math.max(0, w - z), Math.max(0, at[0])), Math.min(Math.max(0, h - z), Math.max(0, at[1]))]; };
    function drawCrops() {
      if (!now) return;
      clampAt();
      const z = state.zoom, o = at.map(Math.round);
      pics.forEach((p, k) => {
        const x = shots[k].canvas.getContext("2d"), s = 320 / z;
        x.imageSmoothingEnabled = false;
        x.fillStyle = "#777"; x.fillRect(0, 0, 320, 320);
        x.drawImage(p, o[0], o[1], z, z, 0, 0, 320, 320);
        const bx = Math.floor(spot[0] / 4) * 4, by = Math.floor(spot[1] / 4) * 4;
        x.strokeStyle = "#fff"; x.lineWidth = 4; x.strokeRect((bx - o[0]) * s, (by - o[1]) * s, 4 * s, 4 * s);
        x.strokeStyle = "#111"; x.lineWidth = 1.6; x.strokeRect((bx - o[0]) * s, (by - o[1]) * s, 4 * s, 4 * s);
      });
      // One block: the pixels, the two stored colors, the four they give, and the choices
      const bx = Math.floor(spot[0] / 4), by = Math.floor(spot[1] / 4), b = blockAt(now.blocks[0], now.image.width, bx, by), x = shots[3].canvas.getContext("2d"), { data, width } = now.image;
      const css = getComputedStyle(wrap), ink = css.getPropertyValue("color"), text = (t, px, py, a = "left") => { x.fillStyle = ink; x.font = "600 17px 'IBM Plex Sans', sans-serif"; x.textAlign = a; x.fillText(t, px, py); };
      x.clearRect(0, 0, 320, 320);
      for (let i = 0; i < 16; i++) {
        const o = ((by * 4 + (i >> 2)) * width + bx * 4 + (i & 3)) * 4, cx = (i & 3) * 34, cy = (i >> 2) * 34, c = b.colors[b.pick[i]];
        x.fillStyle = `rgb(${data[o]},${data[o + 1]},${data[o + 2]})`; x.fillRect(12 + cx, 36 + cy, 34, 34);
        x.fillStyle = `rgb(${c})`; x.fillRect(172 + cx, 36 + cy, 34, 34);
        x.fillStyle = c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1 > 130 ? "#000" : "#fff"; x.font = "600 15px sans-serif"; x.textAlign = "center"; x.fillText(b.pick[i], 189 + cx, 58 + cy);
      }
      text("16 pixels", 12, 25); text("16 choices of 4", 172, 25);
      text("2 colors stored", 12, 208); text("2 in between", 172, 208);
      [0, 1, 2, 3].forEach((k) => { x.fillStyle = `rgb(${b.colors[k]})`; x.fillRect(12 + k * 76 + (k > 1 ? 8 : 0), 218, 68, 48); text(String(k), 46 + k * 76 + (k > 1 ? 8 : 0), 288, "center"); });
      text("8 bytes instead of 64", 12, 314);
      shots[0].say(`${now.image.width} × ${now.image.height}, drag to move`); shots[1].say(`Off by ${now.d.rms.toFixed(1)} of 255 on average`); shots[2].say(`Largest: ${now.d.peak} of 255`); shots[3].say("Tap a picture to pick another");
    }
    for (const t of shots.slice(0, 3)) {
      let from = null, moved = 0;
      t.canvas.addEventListener("pointerdown", (e) => { from = [e.clientX, e.clientY]; moved = 0; t.canvas.setPointerCapture(e.pointerId); });
      t.canvas.addEventListener("pointermove", (e) => { if (!from) return; const k = state.zoom / t.canvas.clientWidth; moved += Math.abs(e.clientX - from[0]) + Math.abs(e.clientY - from[1]); at = [at[0] - (e.clientX - from[0]) * k, at[1] - (e.clientY - from[1]) * k]; from = [e.clientX, e.clientY]; drawCrops(); });
      t.canvas.addEventListener("pointerup", (e) => { if (from && moved < 5) { const r = t.canvas.getBoundingClientRect(), k = state.zoom / r.width; spot = [Math.min(now.image.width - 1, at[0] + (e.clientX - r.left) * k), Math.min(now.image.height - 1, at[1] + (e.clientY - r.top) * k)]; drawCrops(); } from = null; });
      t.canvas.addEventListener("pointercancel", () => { from = null; });
    }
    const line = (name, note, v, most, blue) => el("div", { className: "row" }, el("span", {}, name, el("small", { textContent: note })), el("div", {}, el("i", { className: blue ? "z" : "", style: `width:${Math.max(0.8, (100 * v) / most)}%` })), el("b", { textContent: size(v) }));
    function drawData() {
      const { width: w, height: h } = now.image, most = Math.max(now.png, now.stored ?? 0, now.bc1, now.webp ?? 0), ms = (v) => (v == null ? "" : `${v < 10 ? v.toFixed(1) : Math.round(v)} ms`);
      files.replaceChildren(el("h3", { textContent: "File to download, measured" }),
        ...(now.stored ? [line("PNG in the model file", "As it is now", now.stored, most)] : []),
        line("PNG saved by this browser", "Same pixels", now.png, most),
        ...(now.webp ? [line("WebP at quality 0.8", "Loses a little too", now.webp, most)] : [el("p", { className: "fine", textContent: "This browser can't save WebP." })]),
        line("BC1 blocks, with mips", "As the card reads them", now.bc1, most, true),
        line("BC1 blocks, deflated", "The same, packed for download", now.deflated, most, true),
        el("div", { className: "row" }, el("span", {}, "KTX2 file"), el("div", { className: "none", textContent: "No KTX2 encoder here. No size is shown." }), el("b", { textContent: "not run" })));
      const big = memory(w, h, FORMATS[0][1]);
      mem.replaceChildren(el("h3", { textContent: "Memory on the graphics card, with mips" }), ...FORMATS.map(([n, f, note], i) => line(n, `${f.bits} bits a pixel. ${note}`, memory(w, h, f), big, i > 0)));
      fine.replaceChildren(el("h3", { textContent: "Getting it ready, on this device" }), el("table", { className: "pt-table" }, el("tbody", {}, ...[["Decode the PNG", ms(now.times.png)], ["Decode the WebP", ms(now.times.webp) || "not available"], ["Inflate the BC1 blocks", ms(now.times.bc1)], ["Encode BC1 and mips, in JavaScript", ms(now.took)]].map(([a, b]) => el("tr", {}, el("td", { textContent: a }), el("td", { className: "num", textContent: b }))))),
        el("p", { className: "fine", textContent: `Middle of five tries, and it varies. Copying to the graphics card isn't timed, and PNG and WebP still need their mips made. ${native ? "The right model uses the compressed blocks directly: this graphics card reads them." : "This graphics card doesn't offer BC1 here, so the right model shows the decoded pixels."}` }));
      tiles[0].say(`${size(big)} in memory`); tiles[1].say(`${size(memory(w, h, FORMATS[1][1]))} in memory`);
    }
    async function models() {
      const mine = ++turnNo, m = now, [, id, pic] = SOURCES[state.src], glb = await readGlb(model(id).url);
      for (const k of [0, 1]) {
        const scene = await sceneOf(model(id).url);
        let tex;
        if (k && native) { tex = new THREE.CompressedTexture(m.blocks.map((data, i) => ({ data, width: m.chain[i].width, height: m.chain[i].height })), m.image.width, m.image.height, THREE.RGB_S3TC_DXT1_Format); tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter; }
        else { const c = k ? asCanvas(m.back) : asCanvas(m.image); tex = new THREE.CanvasTexture(c); }
        Object.assign(tex, { colorSpace: THREE.SRGBColorSpace, flipY: false, anisotropy: 8, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, needsUpdate: true });
        if (pic < 0) tex.repeat.y = -1;      // these models store their pictures upside down
        const wanted = pic < 0 ? null : glb.json.materials.findIndex((x) => { const t = x.pbrMetallicRoughness?.baseColorTexture; return t && glb.json.textures[t.index].source === pic; });
        scene.traverse((o) => { if (o.isMesh && o.material.map && (wanted === null || o.material.name === (glb.json.materials[wanted].name ?? ""))) { o.material.map.dispose(); o.material.map = tex; o.material.needsUpdate = true; } });
        if (dead || mine !== turnNo) { tex.dispose(); return; }
        views[k]?.free();
        views[k] = makeView(booth, scene, { pad: 1.02 });
      }
      run.schedule();
    }
    async function apply(_, key) {
      if (key === "zoom") return drawCrops();
      const wanted = { ...state }, m = await measure(state.src, state.method);
      if (dead || wanted.src !== state.src || wanted.method !== state.method) return;
      now = m;
      if (src !== state.src) { src = state.src; [look.yaw, look.pitch] = SOURCES[src].slice(3); at = [m.d.at[0] + 24 - state.zoom / 2, m.d.at[1] + 24 - state.zoom / 2]; const bw = Math.ceil(m.image.width / 4); let worst = -1; spot = [0, 0]; for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { const i = (m.d.at[1] / 4 + y) * bw + m.d.at[0] / 4 + x; if (m.d.each[i] > worst) { worst = m.d.each[i]; spot = [m.d.at[0] + x * 4, m.d.at[1] + y * 4]; } } }
      pics = [asCanvas(m.image), asCanvas(m.back), asCanvas(diffImage(m.image, m.back, 8))];
      drawCrops(); drawData();
      await models();
    }
    await apply();
    return { update: apply, dispose() { dead = true; run.dispose(); for (const v of views) v?.free(); booth.free(); } };
  },
};

let still = null;
async function makeStill() {
  const m = await measure("cereal", "fit"), out = canvas(640, 400), x = out.getContext("2d"), [ax, ay] = m.d.at;
  x.imageSmoothingEnabled = false;
  [m.image, m.back].forEach((im, i) => { x.drawImage(asCanvas(im), ax, ay, 44, 44, 6 + i * 318, 66, 310, 310); });
  x.fillStyle = "#17191b"; x.fillRect(0, 0, 640, 64);
  x.fillStyle = "#fff"; x.font = "600 28px 'IBM Plex Sans', sans-serif"; x.textAlign = "center";
  x.fillText(`${size(memory(m.image.width, m.image.height, { bits: 32 }))}`, 160, 42); x.fillText(`BC1 ${size(memory(m.image.width, m.image.height, { bits: 4, block: 4 }))}`, 450, 42);
  return out.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, await still, lesson);
}
