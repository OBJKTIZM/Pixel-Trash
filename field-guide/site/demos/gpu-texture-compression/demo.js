/* GPU texture compression: real file sizes, memory worked out from bits per pixel, and a real block encoder on real labels. */
import * as THREE from "three";
import { makeBooth } from "../../app/booth.js";
import { canvas, makeView, size } from "../../examples/lib/b08-kit.js";
import { model, packed, pixelsOf, readGlb } from "../../examples/lib/b13-glb.js";
import { blockAt, decode, difference, encode, memory, mips } from "../../examples/lib/b13-bc1.js";
import { sceneOf } from "../../examples/lib/b13-view.js";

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
const NEAR = 16, FAR = 160;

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
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ms = (v) => (v == null ? "not available" : `${v < 10 ? v.toFixed(1) : Math.round(v)} ms`);

export default {
  title: "GPU texture compression",
  intro: "One label as a PNG, and as BC1 blocks made by a real encoder in this page. Graphics cards read BC1 directly, without unpacking it. Drag a picture to move all three, scroll to zoom them, and click to pick a block.",
  about: "A PNG is small on disk, but the graphics card has to hold it unpacked. Block formats such as BC1 stay packed in memory, which takes far less room at some cost in quality. Each 4 by 4 block keeps two colors and two mixed from them, so smooth gradients suffer most.",
  notes: "KTX2 is a file that can hold blocks like these. No KTX2 file was made, and the encoders usually used for it (Basis Universal, KTX tools) were not run, so there are no numbers for them. Real KTX2 sizes will differ. Every file size here is measured. Memory is worked out from each format's fixed bits per pixel. Times are the middle of five tries on this device, and vary. Copying to the graphics card isn't timed, and PNG and WebP still need their mips made.",
  tools: [
    { key: "src", label: "Texture", type: "choice", value: "cereal", options: Object.entries(SOURCES).map(([k, [n]]) => [k, n]) },
    { key: "method", label: "Encoder", type: "choice", value: "fit", options: [["fit", "Fitted line"], ["box", "Color box (fast)"]] },
    { key: "zoom", label: "Window", type: "slider", min: NEAR, max: FAR, step: 4, value: 48, format: (v) => `${Math.round(v)} pixels wide` },
  ],
  async start(state, kit) {
    const booth = makeBooth(), look = { yaw: 0.4, pitch: 0.3 }, views = [null, null], gl = booth.renderer;
    const native = gl.extensions.has("WEBGL_compressed_texture_s3tc") && gl.extensions.has("WEBGL_compressed_texture_s3tc_srgb");
    let now = null, at = [0, 0], src = null, pics = null, spot = null, turnNo = 0;

    /* The three pictures show one part of the texture, at one zoom. `at` is its top left corner, in pixels of the texture. */
    const clampAt = (tall) => { const { width: w, height: h } = now.image; at = [clamp(at[0], 0, Math.max(0, w - state.zoom)), clamp(at[1], 0, Math.max(0, h - tall))]; };
    function crop(k, x, w, h) {
      if (!now) return;
      control(x.canvas);
      const s = w / state.zoom;
      clampAt(h / s);
      x.save();
      x.scale(s, s); x.translate(-at[0], -at[1]);
      x.imageSmoothingEnabled = false;
      x.drawImage(pics[k], 0, 0);
      x.restore();
      const bx = (Math.floor(spot[0] / 4) * 4 - at[0]) * s, by = (Math.floor(spot[1] / 4) * 4 - at[1]) * s;
      x.strokeStyle = "#fff"; x.lineWidth = 4; x.strokeRect(bx, by, 4 * s, 4 * s);
      x.strokeStyle = "#111"; x.lineWidth = 1.6; x.strokeRect(bx, by, 4 * s, 4 * s);
    }
    function zoomTo(z, u, v) {      // keeps the point under the pointer where it is. u, v: across the picture's width
      const was = state.zoom;
      z = clamp(z, NEAR, FAR);
      at = [at[0] + (was - z) * u, at[1] + (was - z) * v];
      kit.set({ zoom: z });
      kit.refresh();
    }
    // Each picture's own gestures come first, so the three move together and a click picks a block instead of enlarging.
    const ready = new WeakSet();
    function control(c) {
      if (ready.has(c)) return;
      ready.add(c);
      c.style.cursor = "crosshair"; c.style.touchAction = "none";
      const points = new Map();
      let moved = 0;
      const place = (p) => { const r = c.getBoundingClientRect(); return [(p.x - r.left) / r.width, (p.y - r.top) / r.width]; };
      c.addEventListener("pointerdown", (e) => { if (e.button === 1) return; e.stopImmediatePropagation(); if (!points.size) moved = 0; points.set(e.pointerId, { x: e.clientX, y: e.clientY }); c.setPointerCapture?.(e.pointerId); }, true);
      c.addEventListener("pointermove", (e) => {
        const p = points.get(e.pointerId);
        if (!p) return;
        const next = { x: e.clientX, y: e.clientY }, k = state.zoom / c.clientWidth;
        moved += Math.abs(next.x - p.x) + Math.abs(next.y - p.y);
        if (points.size === 2) { const o = [...points.values()].find((q) => q !== p), far = (q) => Math.max(1, Math.hypot(q.x - o.x, q.y - o.y)); zoomTo(state.zoom * far(p) / far(next), ...place({ x: (next.x + o.x) / 2, y: (next.y + o.y) / 2 })); }
        else { at = [at[0] - (next.x - p.x) * k, at[1] - (next.y - p.y) * k]; if (moved >= 5) kit.refresh(); }
        Object.assign(p, next);
      }, true);
      c.addEventListener("pointerup", (e) => {
        const p = points.get(e.pointerId);
        points.delete(e.pointerId);
        if (!p || moved >= 5 || e.button !== 0 || points.size) return;
        const [u, v] = place({ x: e.clientX, y: e.clientY });
        spot = [clamp(at[0] + u * state.zoom, 0, now.image.width - 1), clamp(at[1] + v * state.zoom, 0, now.image.height - 1)];
        kit.refresh();
      }, true);
      c.addEventListener("pointercancel", (e) => points.delete(e.pointerId), true);
      c.addEventListener("wheel", (e) => { if (!e.ctrlKey && innerWidth <= 760) return; e.preventDefault(); e.stopImmediatePropagation(); zoomTo(state.zoom * Math.exp(clamp(e.deltaY, -60, 60) * (e.ctrlKey ? 0.012 : 0.004)), ...place({ x: e.clientX, y: e.clientY })); }, { passive: false, capture: true });
    }
    // One block: the pixels, the two stored colors, the four they give, and the choices
    function oneBlock(x, w, h) {
      if (!now) return;
      const k = Math.min(w / 340, h / 300), ink = getComputedStyle(x.canvas).color, bx = Math.floor(spot[0] / 4), by = Math.floor(spot[1] / 4), b = blockAt(now.blocks[0], now.image.width, bx, by), { data, width, height } = now.image;
      x.translate((w - 340 * k) / 2 + 10 * k, (h - 300 * k) / 2); x.scale(k, k);
      const text = (t, px, py, a = "left") => { x.fillStyle = ink; x.font = "15px 'IBM Plex Sans', sans-serif"; x.textAlign = a; x.fillText(t, px, py); };
      for (let i = 0; i < 16; i++) {
        const o = (Math.min(height - 1, by * 4 + (i >> 2)) * width + Math.min(width - 1, bx * 4 + (i & 3))) * 4, cx = (i & 3) * 34, cy = (i >> 2) * 34, c = b.colors[b.pick[i]];
        x.fillStyle = `rgb(${data[o]},${data[o + 1]},${data[o + 2]})`; x.fillRect(12 + cx, 30 + cy, 34, 34);
        x.fillStyle = `rgb(${c})`; x.fillRect(172 + cx, 30 + cy, 34, 34);
        x.fillStyle = c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1 > 130 ? "#000" : "#fff"; x.font = "15px sans-serif"; x.textAlign = "center"; x.fillText(b.pick[i], 189 + cx, 52 + cy);
      }
      text("16 pixels", 12, 20); text("16 choices of 4", 172, 20);
      text("2 colors stored", 12, 200); text("2 in between", 172, 200);
      [0, 1, 2, 3].forEach((i) => { x.fillStyle = `rgb(${b.colors[i]})`; x.fillRect(12 + i * 76 + (i > 1 ? 8 : 0), 210, 68, 48); text(String(i), 46 + i * 76 + (i > 1 ? 8 : 0), 280, "center"); });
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
        if (mine !== turnNo) { tex.dispose(); return; }
        views[k]?.free();
        views[k] = makeView(booth, scene, { pad: 1.02 });
      }
    }
    async function apply(key) {
      if (key === "zoom") return;
      const wanted = { ...state };
      if (!cache.has(`${state.src},${state.method}`)) kit.say("Encoding");
      const m = await measure(state.src, state.method);
      if (wanted.src !== state.src || wanted.method !== state.method) return;
      now = m;
      if (src !== state.src) { src = state.src; [look.yaw, look.pitch] = SOURCES[src].slice(3); at = [m.d.at[0] + 24 - state.zoom / 2, m.d.at[1] + 24 - state.zoom / 2]; const bw = Math.ceil(m.image.width / 4); let worst = -1; spot = [0, 0]; for (let y = 0; y < 12; y++) for (let x = 0; x < 12; x++) { const i = (m.d.at[1] / 4 + y) * bw + m.d.at[0] / 4 + x; if (m.d.each[i] > worst) { worst = m.d.each[i]; spot = [m.d.at[0] + x * 4, m.d.at[1] + y * 4]; } } }
      pics = [asCanvas(m.image), asCanvas(m.back), asCanvas(diffImage(m.image, m.back, 8))];
      kit.say("");
      await models();
      kit.refresh();
    }
    await apply();
    const inMemory = (i) => size(memory(now.image.width, now.image.height, FORMATS[i][1]));
    return {
      split: 1, look, lo: -0.3, hi: 1.2,
      windows: [
        { label: "Uncompressed", lines: () => `${inMemory(0)} in memory`, draw: (c, l) => views[0]?.draw(c, l) },
        { label: "BC1", lines: () => [`${inMemory(1)} in memory`, native ? "This graphics card reads the blocks directly" : "No BC1 on this graphics card, so these are the decoded pixels"], draw: (c, l) => views[1]?.draw(c, l) },
      ],
      maps: [
        { label: "Original", lines: () => `${now.image.width} × ${now.image.height}, drag to move`, draw: (x, w, h) => crop(0, x, w, h) },
        { label: "BC1 blocks", lines: () => `Off by ${now.d.rms.toFixed(1)} of 255 on average`, draw: (x, w, h) => crop(1, x, w, h) },
        { label: "Difference × 8", lines: () => `Largest: ${now.d.peak} of 255`, draw: (x, w, h) => crop(2, x, w, h) },
        { label: "One block: 8 bytes instead of 64", lines: "Click a picture to pick another", aspect: 1.1, draw: oneBlock },
      ],
      numbers: () => [...(now.stored ? [["PNG in the model file", size(now.stored)]] : [["PNG", size(now.png)]]), ["WebP at quality 0.8", now.webp ? size(now.webp) : "can't save it"], ["BC1 blocks, deflated", size(now.deflated)], ["KTX2 file", "not run"], ["Memory, uncompressed", inMemory(0)], ["Memory, BC1", inMemory(1)], ["Memory, BC7", inMemory(2)]],
      table: () => ({ head: ["", "Result", ""], rows: [
        ...(now.stored ? [["File: PNG in the model file", size(now.stored), "As it is now"]] : []),
        ["File: PNG saved by this browser", size(now.png), "Same pixels"],
        ["File: WebP at quality 0.8", now.webp ? size(now.webp) : "none", now.webp ? "Loses a little too" : "This browser can't save WebP"],
        ["File: BC1 blocks, with mips", size(now.bc1), "As the card reads them"],
        ["File: BC1 blocks, deflated", size(now.deflated), "The same, packed for download"],
        ["File: KTX2", "not run", "No KTX2 encoder here. No size is shown"],
        ...FORMATS.map(([n, f, note], i) => [`Memory: ${n}`, inMemory(i), `Worked out, with mips: ${f.bits} bits a pixel. ${note}`]),
        ["Time: decode the PNG", ms(now.times.png), "On this device"], ["Time: decode the WebP", ms(now.times.webp), ""], ["Time: inflate the BC1 blocks", ms(now.times.bc1), ""], ["Time: encode BC1 and mips", ms(now.took), "In JavaScript"],
      ] }),
      update: apply,
    };
  },
};
