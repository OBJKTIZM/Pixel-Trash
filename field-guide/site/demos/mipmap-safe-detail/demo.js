/* Mipmap-safe detail: a fine-detail label and a mip-safe label, their real mip images, and both on a can at distance.
   The mips are averaged here in linear light, 2 × 2 pixels at a time, and the same images are given to the graphics card. */
import * as THREE from "three";
import { buildCan } from "../../shapes.js";
import { el, makeBooth, noise, rng, sun } from "../../app/booth.js";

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

/* Shows a picture with every pixel as a hard square, through the booth, so it can be zoomed like the other windows.
   k is how many window pixels one picture pixel takes. */
function makeSharp(booth, picture) {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2), map = new THREE.CanvasTexture(picture);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.NearestFilter;
  map.minFilter = THREE.LinearFilter;
  map.generateMipmaps = false;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map, toneMapped: false, transparent: true }));
  sheet.position.z = -1;
  scene.add(sheet);
  return {
    changed() { map.dispose(); map.needsUpdate = true; },
    draw(canvas, k) {
      const { width: W, height: H } = canvas, w = picture.width * k, h = picture.height * k;
      sheet.scale.set(w / W, h / H, 1);
      // Starts on a whole pixel, so true size stays true.
      sheet.position.x = (Math.round((W - w) / 2) * 2 + w) / W - 1;
      sheet.position.y = 1 - (Math.round((H - h) / 2) * 2 + h) / H;
      booth.shoot(scene, camera, canvas);
    },
  };
}
// The front of one mip, as large as fits, and as much of the label beside it as the window has room for.
function makeMip(booth, img, level) {
  const c = el("canvas", { width: img.width, height: img.height });
  c.getContext("2d").putImageData(img, 0, 0);
  const sharp = makeSharp(booth, c);
  return (canvas) => sharp.draw(canvas, Math.min(canvas.width / CROP.w, canvas.height / CROP.h) * 2 ** level);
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
    const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 40), small = el("canvas", { width: 1, height: 1 }), sharp = makeSharp(booth, small);
    return { key, wall,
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
        const dpr = canvas.width / (canvas.clientWidth || canvas.width);
        sharp.changed();
        sharp.draw(canvas, size === "true" ? dpr : Math.min(canvas.width / w, canvas.height / h));
      },
    };
  });
}

export default {
  title: "Mipmap-safe detail",
  intro: "Two labels for an invented drink, and the smaller copies a game switches to as the can gets further away. Below, both cans at five distances, with their pixels enlarged.",
  about: "Games switch to smaller copies of a texture, called mips, as an object gets farther away. Thin lines and small print average into flat color, while large shapes with strong contrast survive, so a label designed for this keeps its name longer. With mipmaps off, fine lines shimmer as the cans turn.",
  notes: "Contrast is the spread of light and dark left in the front panel, against mip 0, so it says nothing about whether you can read it. Mip sizes count the whole 512 × 256 label, of which only the front is shown. Distances are for a 1080-pixel-high screen with a 60 degree view.",
  tools: [
    { key: "mips", label: "Mipmaps on the cans", type: "switch", value: true },
    { key: "size", label: "Cans drawn", type: "choice", value: "big", options: [["big", "Enlarged"], ["true", "True size on a 1080p screen"]] },
  ],
  start(state) {
    const all = getChains(), booth = makeBooth(), cans = makeCans(booth), keys = [["fine", "Fine detail"], ["safe", "Mip-safe"]];
    const apply = () => { for (const c of cans) { c.wall.map.minFilter = state.mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; c.wall.map.needsUpdate = true; } };
    apply();
    return {
      look: { yaw: 0, pitch: 0 }, lo: 0, hi: 0,
      groups: [
        ...keys.map(([key, name]) => { const first = contrast(all[key][0], 0); return { title: `${name}: the mip images, with their size and contrast`, windows: all[key].slice(0, MIPS).map((img, i) => ({ label: `Mip ${i} · ${img.width} × ${img.height} · ${Math.round(100 * contrast(img, i) / first)}%`, aspect: 0.83, draw: makeMip(booth, img, i) })) }; }),
        ...keys.map(([, name], j) => ({ title: `${name}: on the can`, windows: METERS.map((m) => ({ label: () => `${m} m · ${Math.round(canPixels(m))} px tall · ${state.mips ? `mip ${mipAt(m).toFixed(1)}` : "mip 0"}`, aspect: 0.83, draw: (c, look) => cans[j].draw(c, m, look.yaw, state.size) })) })),
      ],
      update: apply,
    };
  },
};
