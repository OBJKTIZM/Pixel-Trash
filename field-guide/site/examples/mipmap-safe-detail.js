/* Mipmap-safe detail: a fine-detail label and a mip-safe label, their real mip images, and both on a can at distance.
   The mips are averaged here in linear light, 2 × 2 pixels at a time, and the same images are given to the graphics card. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { buildCan } from "../shapes.js";
import { disposeScene, el, makeBooth, makeTiles, noise, rng, sun } from "./lib/pilotb-booth.js";

const W = 512, H = 256, MIPS = 5;                          // label size, and how many mips are shown
const CROP = { x: 176, y: 32, w: 160, h: 192 };            // front of the label: halves cleanly five times
const SAFE = 'Archivo, "Arial Black", Arial, sans-serif';

const INK = "#1c2a3a", ORANGE = "#e8641b", CREAM = "#f4e8cf", DARK = "#8f2f12";
function base(x) {
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#ef7a24"); g.addColorStop(1, "#d9530f");
  x.fillStyle = g; x.fillRect(0, 0, W, H);
}
function grain(x) {
  const d = x.getImageData(0, 0, W, H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = 0.96 + 0.08 * noise(i * 0.12, j * 0.3, 1), q = (j * W + i) * 4; for (let n = 0; n < 3; n++) d.data[q + n] *= k; }
  x.putImageData(d, 0, 0);
}
function label(fine) {
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d", { willReadFrequently: true });
  base(x);
  x.textAlign = "center";
  const r = rng(9), mid = W / 2;
  if (fine) {
    // Pinstripes, halftone dots, a thin outlined name, small print, nutrition table and a barcode.
    x.fillStyle = "rgba(143,47,18,.75)";
    for (let i = 0; i < W; i += 4) x.fillRect(i, 0, 1, H);
    x.fillStyle = "rgba(255,226,160,.8)";
    for (let j = 0; j < 14; j++) for (let i = 0; i < 128; i++) { const s = 1.5 * (1 - j / 14); x.beginPath(); x.arc(i * 4 + (j % 2) * 2, 196 + j * 4, s, 0, 7); x.fill(); }
    x.fillStyle = CREAM; x.fillRect(182, 40, 148, 176);
    x.strokeStyle = INK; x.lineWidth = 1;
    for (const k of [3, 5.5]) x.strokeRect(182 + k, 40 + k, 148 - k * 2, 176 - k * 2);
    x.fillStyle = INK; x.font = "italic 400 34px Georgia, serif"; x.fillText("Tarno", mid, 84);
    x.font = "400 8px Georgia, serif"; x.fillText("SPARKLING BLOOD ORANGE", mid, 98);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; x.beginPath(); x.moveTo(mid + Math.cos(a) * 7, 122 + Math.sin(a) * 7); x.lineTo(mid + Math.cos(a) * 18, 122 + Math.sin(a) * 18); x.stroke(); }
    x.beginPath(); x.arc(mid, 122, 18.5, 0, 7); x.stroke();
    x.font = "400 6px Arial, sans-serif";
    ["Carbonated water, sugar, orange juice from", "concentrate (4%), citric acid, flavorings,", "acidity regulator, color. Best before: see base."].forEach((t, i) => x.fillText(t, mid, 152 + i * 7));
    x.textAlign = "left";
    for (let i = 0; i < 5; i++) { x.fillText(["Energy", "Fat", "Sugars", "Salt", "Protein"][i], 194, 178 + i * 6.5); x.fillText(["176 kJ", "0 g", "10.2 g", "0.01 g", "0 g"][i], 226, 178 + i * 6.5); x.fillRect(193, 179.5 + i * 6.5, 56, 0.5); }
    let at = 262; while (at < 316) { const w = 1 + Math.floor(r() * 2); x.fillRect(at, 174, w, 24); at += w + 1 + Math.floor(r() * 2); }
    x.textAlign = "center"; x.font = "400 6px Arial, sans-serif"; x.fillText("330 ml e", 289, 207);
  } else {
    // The same parts, drawn as few big shapes with strong light and dark contrast.
    x.fillStyle = DARK; x.fillRect(0, 208, W, 48); x.fillRect(0, 0, W, 24);
    x.fillStyle = CREAM; x.fillRect(182, 40, 148, 176);
    x.fillStyle = INK; x.font = `800 44px ${SAFE}`; x.fillText("TARNO", mid, 89, 138);
    x.fillStyle = ORANGE; x.beginPath(); x.arc(mid, 142, 38, 0, 7); x.fill();
    x.fillStyle = DARK; x.beginPath(); x.arc(mid, 142, 38, 0.3, Math.PI - 0.3); x.fill();
    x.fillStyle = CREAM; x.fillRect(mid - 4, 104, 8, 76); x.fillRect(mid - 38, 138, 76, 8);
    x.fillStyle = INK; x.fillRect(190, 192, 132, 16);
  }
  // Plain back panel, on the seam.
  x.fillStyle = fine ? "rgba(244,232,207,.9)" : CREAM;
  x.fillRect(0, 60, 40, 130); x.fillRect(W - 40, 60, 40, 130);
  grain(x);
  return c;
}

const toLinear = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
const toSrgb = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
function mipChain(canvas) {
  const list = [canvas.getContext("2d").getImageData(0, 0, W, H)];
  let w = W, h = H;
  while (w > 1 || h > 1) {
    const src = list.at(-1), nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), out = new ImageData(nw, nh);
    for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) for (let n = 0; n < 3; n++) {
      let s = 0;
      for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) s += toLinear[src.data[(Math.min(h - 1, j * 2 + b) * w + Math.min(w - 1, i * 2 + a)) * 4 + n]];
      out.data[(j * nw + i) * 4 + n] = toSrgb(s / 4);
      out.data[(j * nw + i) * 4 + 3] = 255;
    }
    list.push(out); w = nw; h = nh;
  }
  return list;
}
// How much light and dark is left in the front panel: standard deviation of luminance, 0 to 1 scale.
function contrast(img, level) {
  const x0 = CROP.x >> level, y0 = CROP.y >> level, w = CROP.w >> level, h = CROP.h >> level;
  let s = 0, q = 0;
  for (let j = y0; j < y0 + h; j++) for (let i = x0; i < x0 + w; i++) { const o = (j * img.width + i) * 4, v = 0.2126 * toLinear[img.data[o]] + 0.7152 * toLinear[img.data[o + 1]] + 0.0722 * toLinear[img.data[o + 2]]; s += v; q += v * v; }
  const n = w * h;
  return Math.sqrt(Math.max(0, q / n - (s / n) ** 2));
}

let chains = null;
const getChains = () => (chains ??= { fine: mipChain(label(true)), safe: mipChain(label(false)) });

// Draws the front of one mip with every texture pixel as a hard square.
function drawMip(canvas, img, level) {
  canvas.width = CROP.w * 2; canvas.height = CROP.h * 2;
  const tmp = el("canvas", { width: img.width, height: img.height });
  tmp.getContext("2d").putImageData(img, 0, 0);
  const x = canvas.getContext("2d");
  x.imageSmoothingEnabled = false;
  x.drawImage(tmp, CROP.x >> level, CROP.y >> level, CROP.w >> level, CROP.h >> level, 0, 0, CROP.w * 2, CROP.h * 2);
}

function makeTexture(chain) {
  // Data textures start at the bottom row, so each mip is flipped.
  const flip = (img) => { const { width: w, height: h } = img, d = new Uint8Array(w * h * 4); for (let j = 0; j < h; j++) d.set(img.data.subarray((h - 1 - j) * w * 4, (h - j) * w * 4), j * w * 4); return { data: d, width: w, height: h }; };
  const mips = chain.map(flip), t = new THREE.DataTexture(mips[0].data, W, H);
  t.mipmaps = mips;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 1;
  t.needsUpdate = true;
  return t;
}

/* Real size on a 1080-pixel-high screen with a 60 degree view. */
const CAN = { height: 0.118, around: Math.PI * 2 * 0.033 }, SCALE = 1080 / 2 / Math.tan(Math.PI / 6);
const METERS = [1, 2, 3, 5, 8];
const canPixels = (m) => (CAN.height * SCALE) / m;
// The mip blend at the front of the can: the larger of the two texture-to-screen ratios, as graphics cards choose it.
const mipAt = (m) => Math.max(0, Math.log2(Math.max((W / CAN.around) / (SCALE / m), (H / CAN.height) / (SCALE / m))));

function makeCans(booth) {
  return ["fine", "safe"].map((key) => {
    const scene = new THREE.Scene();
    scene.environment = booth.env;
    scene.environmentIntensity = 0.75;
    sun(scene, { span: 0.2, position: [-0.5, 0.7, 0.9], intensity: 1.5, mapSize: 256 });
    const wall = new THREE.MeshStandardMaterial({ map: makeTexture(getChains()[key]), roughness: 0.42, metalness: 0.25 });
    const can = buildCan(20, wall, new THREE.MeshStandardMaterial({ color: 0xb9bdc2, roughness: 0.35, metalness: 1 }));
    can.position.y = -CAN.height / 2;
    const table = new THREE.Group();
    table.add(can);
    scene.add(table);
    const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 40), small = el("canvas");
    return { key, wall, small,
      // Renders the can at its true pixel size, then enlarges those pixels.
      draw(canvas, meters, yaw, size) {
        const tall = canPixels(meters), h = Math.max(4, Math.ceil(tall * 1.12)), w = Math.max(3, Math.ceil(tall * 0.72));
        small.width = w; small.height = h;
        camera.fov = 2 * Math.atan((h / 1080) * Math.tan(Math.PI / 6)) * 180 / Math.PI;
        camera.position.set(0, meters * 0.1, meters * 0.995);
        camera.lookAt(0, 0, 0);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        table.rotation.y = yaw + Math.PI;                      // the label's middle faces away from +Z on this can
        booth.shoot(scene, camera, small);
        const x = canvas.getContext("2d"), dpr = canvas.width / (canvas.clientWidth || canvas.width);
        const k = Math.min(canvas.width / w, canvas.height / h, size === "true" ? dpr : Infinity);
        x.clearRect(0, 0, canvas.width, canvas.height);
        x.imageSmoothingEnabled = false;
        x.drawImage(small, (canvas.width - w * k) / 2, (canvas.height - h * k) / 2, w * k, h * k);
      },
      free() { wall.map.dispose(); disposeScene(scene); },
    };
  });
}

const STYLE = `.pb-mips{display:grid;gap:10px;border-radius:12px}
.pb-mips:focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.pb-mips .pb-two{display:grid;grid-template-columns:1fr 1fr;gap:24px 40px}
.pb-mips .pb-box{min-width:0}
.pb-mips h3{font:400 14px/1.3 "IBM Plex Sans",sans-serif;margin:0 0 6px}
.pb-mips .pb-strip{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
.pb-mips figure{margin:0}
.pb-mips canvas{display:block;width:100%;border-radius:4px}
.pb-mips .pb-can{aspect-ratio:160/250}
.pb-mips figcaption{font-size:13px;line-height:1.35;color:var(--mute);padding-top:4px}
.pb-mips figcaption b{display:block;color:var(--ink)}
@media(max-width:820px){.pb-mips .pb-two{grid-template-columns:1fr}}
@media(max-width:480px){.pb-mips .pb-strip{grid-template-columns:repeat(3,1fr)}}`;

const lesson = {
  id: "mipmap-safe-detail",
  title: "Mipmap-safe detail",
  intro: "Two labels for an invented drink, and the smaller copies a game switches to as the can gets further away. Below, both cans at five distances, with their pixels enlarged.",
  look: "At which mip does each label lose its name? What survives in the small ones, and what turns to flat color? Turn mipmaps off and drag the cans to turn them: watch the fine lines. Contrast is the spread of light and dark left in the front panel, so it says nothing about whether you can read it. Mip sizes count the whole 512 × 256 label, of which only the front is shown.",
  controls: [
    { key: "mips", label: "Mipmaps on the cans", type: "toggle", value: true },
    { key: "size", label: "Cans drawn", type: "choice", value: "big", options: [["big", "Enlarged"], ["true", "True size on a 1080p screen"]] },
  ],
  async body(root, { state }) {
    await new Promise((r) => setTimeout(r));
    const all = getChains(), booth = makeBooth(), cans = makeCans(booth), look = { yaw: 0 }, tiles = [];
    const wrap = el("div", { className: "pb-mips" });
    const keys = [["fine", "Fine detail"], ["safe", "Mip-safe"]];
    const mips = el("div", { className: "pb-two" }), far = el("div", { className: "pb-two" });
    for (const [key, name] of keys) {
      const strip = el("div", { className: "pb-strip" }), first = contrast(all[key][0], 0);
      for (let i = 0; i < MIPS; i++) {
        const c = el("canvas"), img = all[key][i];
        drawMip(c, img, i);
        strip.append(el("figure", {}, c, el("figcaption", {}, el("b", { textContent: `Mip ${i}` }), `${img.width} × ${img.height}`, el("br"), `Contrast ${Math.round(100 * contrast(img, i) / first)}%`)));
      }
      mips.append(el("div", { className: "pb-box" }, el("h3", { textContent: `${name}: the mip images` }), strip));
    }
    const captions = [];
    cans.forEach((can, j) => {
      const strip = el("div", { className: "pb-strip" });
      METERS.forEach((m, i) => {
        const canvas = el("canvas", { className: "pb-can" }), cap = el("figcaption");
        strip.append(el("figure", {}, canvas, cap));
        captions.push({ cap, i });
        tiles.push({ canvas, draw: (c) => can.draw(c, METERS[i], look.yaw, state.size) });
      });
      far.append(el("div", { className: "pb-box" }, el("h3", { textContent: `${keys[j][1]}: on the can` }), strip));
    });
    root.append(el("style", { textContent: STYLE }), wrap);
    wrap.append(mips, far);
    const apply = () => {
      for (const c of cans) { c.wall.map.minFilter = state.mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; c.wall.map.needsUpdate = true; }
      for (const { cap, i } of captions) cap.replaceChildren(el("b", { textContent: `${METERS[i]} m` }), `${Math.round(canPixels(METERS[i]))} px tall`, el("br"), state.mips ? `Mip ${mipAt(METERS[i]).toFixed(1)}` : "Mip 0 only");
    };
    apply();
    const run = makeTiles(far, tiles, { turn(dx) { look.yaw += dx; }, label: "Cans. Drag, or use the arrow keys, to turn them." });
    return { update() { apply(); run.schedule(); }, dispose() { run.dispose(); for (const c of cans) c.free(); booth.free(); } };
  },
};

let still = null;
function makeStill() {
  const all = getChains(), sheet = el("canvas", { width: 640, height: 400 }), x = sheet.getContext("2d"), c = el("canvas");
  ["fine", "safe"].forEach((key, j) => [0, 2, 3, 4].forEach((level, i) => { drawMip(c, all[key][level], level); x.drawImage(c, 6 + i * 159, 6 + j * 198, 151, 190); }));
  return sheet.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, still, lesson);
}
