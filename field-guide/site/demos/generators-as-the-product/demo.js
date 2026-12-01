/* Generators as the product: a call that really runs, and the size of the code behind it beside the files it replaces. */
import * as THREE from "three";
import { contactPatch } from "../../app/booth.js";
import { exportGlb, gzipSize, kb, pictureBytes } from "../../examples/lib/b05-kit.js";
import * as pixeltrash from "../../examples/lib/b05-pixeltrash.js";

const callText = ({ seed, era, count }) => (count === 1
  ? `pixeltrash.can({\n  seed: ${seed},\n  era: ${era}\n})`
  : `[${Array.from({ length: count }, (_, i) => seed + i).join(", ")}]\n  .map((seed) =>\n    pixeltrash.can({\n      seed,\n      era: ${era}\n    }))`);
// Runs the text on screen, with nothing in reach but pixeltrash.
const run = (text) => [new Function("pixeltrash", `"use strict"; return (${text});`)(pixeltrash)].flat();
const about = (seed, era) => {
  const s = pixeltrash.spec({ seed, era });
  return [`${seed}: ${s.name} ${s.drink.toLowerCase()}`, `hue ${s.hue} dents ${s.dents} crush ${s.crush}`];
};

// The cans a call returned, on one shelf or two. Dragging turns each can, and the shelves stay put.
const STEP = 0.095, TALL = 0.195;
function shelves(cans) {
  const group = new THREE.Group(), cols = Math.min(3, cans.length), rows = Math.ceil(cans.length / cols);
  const spots = cans.map((can, i) => { const spot = new THREE.Group(); spot.position.set((i % cols - (cols - 1) / 2) * STEP, (rows - 1 - Math.floor(i / cols)) * TALL, 0); spot.add(can); group.add(spot); return spot; });
  return {
    object: group, frame: { reach: cols === 1 ? 0.04 : 0.112, rise: (rows - 1) * TALL / 2 + 0.076 },
    setup({ scene, table, object }) {
      object.position.x = object.position.z = 0;
      object.updateMatrixWorld = function (force) { this.rotation.y = -table.rotation.y; for (const s of spots) s.rotation.y = table.rotation.y; THREE.Object3D.prototype.updateMatrixWorld.call(this, force); };
      const made = [];
      for (const s of spots) { const patch = contactPatch(0.092, 0.092, 0.5); patch.position.set(s.position.x, object.position.y + s.position.y - 0.0004, 0); made.push(patch); }
      for (let r = 0; r < rows && rows > 1; r++) { const board = new THREE.Mesh(new THREE.BoxGeometry(cols * STEP, 0.004, 0.085), new THREE.MeshStandardMaterial({ color: 0x8f8b84, roughness: 0.9 })); board.position.set(0, object.position.y + r * TALL - 0.003, 0); made.push(board); }
      scene.add(...made);
      return { dispose() { for (const m of made) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } } };
    },
  };
}

// Reads the generator's own files, starting at pixeltrash and following every import except three.js.
async function readSource() {
  const seen = new Map(), read = async (url) => {
    if (seen.has(url)) return;
    seen.set(url, null);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Couldn't read ${url}`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    seen.set(url, bytes);
    for (const [, path] of new TextDecoder().decode(bytes).matchAll(/from "(\.[^"]+)"/g)) await read(new URL(path, url).href);
  };
  await read(new URL("../../examples/lib/b05-pixeltrash.js", import.meta.url).href);
  const files = [];
  for (const [url, bytes] of seen) files.push({ name: url.split("/").pop(), plain: bytes.length, gzip: await gzipSize(bytes) });
  return files;
}
let source = null;
const measured = new Map();      // one entry per seed and era
async function measureGlb(seed, era) {
  const key = `${seed},${era}`;
  if (!measured.has(key)) {
    const glb = await exportGlb(() => pixeltrash.can({ seed, era }));
    measured.set(key, { plain: glb.length, gzip: await gzipSize(glb), pictures: pictureBytes(glb) });
  }
  return measured.get(key);
}

// Sizes arrive after the models, so they are written into text that is already on screen.
const live = () => Object.assign(document.createElement("span"), { textContent: "measuring" });
const OUT = { code: live(), all: live(), first: live(), files: live(), times: live(), pictures: live(), codeBar: live(), allBar: live(), codeSize: live(), allSize: live() };
const beside = (text, node) => { const line = document.createElement("span"); line.append(text, node); return line; };
const BAR = 26, blocks = (n, c) => c.repeat(Math.max(0, Math.round(n)));
let turn = 0, timer = 0, took = 0;
async function measure(s) {
  const mine = ++turn;
  try {
    source ??= readSource().catch((err) => { source = null; throw err; });
    const files = await source, glbs = [];
    for (let i = 0; i < s.count; i++) {
      if (!measured.has(`${s.seed + i},${s.era}`)) OUT.all.textContent = `measuring ${i + 1} of ${s.count}`;
      glbs.push(await measureGlb(s.seed + i, s.era));
      if (mine !== turn) return;
    }
    const sum = (list, k) => list.reduce((n, x) => n + x[k], 0), code = sum(files, s.zip), all = sum(glbs, s.zip), most = Math.max(code, all);
    const share = sum(glbs, "pictures") / sum(glbs, "plain"), wide = Math.max(1, Math.round((all / most) * BAR)), pics = Math.round(wide * share);
    OUT.code.textContent = kb(code); OUT.all.textContent = kb(all); OUT.first.textContent = kb(glbs[0][s.zip]);
    OUT.files.textContent = files.length; OUT.times.textContent = `${(all / code).toFixed(all / code < 10 ? 1 : 0)}×`; OUT.pictures.textContent = `${Math.round(share * 100)}%`;
    OUT.codeBar.textContent = blocks(Math.max(1, (code / most) * BAR), "█"); OUT.codeSize.textContent = kb(code);
    OUT.allBar.textContent = `${blocks(pics, "░")}${blocks(wide - pics, "█")}`; OUT.allSize.textContent = kb(all);
  } catch (err) {
    console.error(err);
    OUT.all.textContent = "couldn't measure";
  }
}
const later = (s) => { clearTimeout(timer); turn++; timer = setTimeout(() => measure({ ...s }), 350); };

export default {
  title: "Generators as the product",
  intro: "The call on screen is run as written, and the models are what it returned. Beside it: the size of the code that made them, and of the same models exported as files.",
  about: "A game can ship the generator instead of the models and build its trash while loading, from seeds. The code stays about the same size however many models it makes, while files grow with each one. The price is time, since the models are built on every load.",
  sample: "Eras are approximate, and this library is a mock: it isn't published anywhere",
  notes: "Seeds go left to right, top row first. The code is what the call needs, every import followed except three.js, which isn't counted on either side. The source isn't minified. Each GLB holds two PNG pictures, 1024 and 512 pixels. Smaller or better packed pictures would shrink the GLBs. The share of pictures in a GLB is from before compression.",
  viewer: { pitch: 0.36 },
  tools: [
    { key: "seed", label: "Seed", type: "slider", min: 1, max: 60, value: 7 },
    { key: "era", label: "Era", type: "choice", value: 1995, options: pixeltrash.eras },
    { key: "count", label: "Models", type: "choice", value: 3, options: [1, 3, 6] },
    { key: "zip", label: "Measure sizes", type: "choice", value: "gzip", options: [["gzip", "Gzip both"], ["plain", "Gzip neither"]] },
  ],
  spec(s) {
    const hit = { seed: (t, i) => i === (s.count === 1 ? 1 : 0), era: (t) => /era:/.test(t), count: (t, i) => i === 0 }[s.last] || (() => false);
    return [
      ...callText(s).split("\n").map((t, i) => [t, hit(t, i)]),
      [""], ["Returned"], ...Array.from({ length: s.count }, (_, i) => about(s.seed + i, s.era)).flat().map((t) => [t]),
      [""], [`Size, gzip on ${s.zip === "gzip" ? "both" : "neither"}`], [beside("Source ", OUT.codeSize)], [OUT.codeBar], [beside(`${s.count} GLB${s.count === 1 ? "" : "s"} `, OUT.allSize)], [OUT.allBar], ["░ pictures  █ the rest"],
    ];
  },
  views(s) {
    const from = performance.now(), cans = run(callText(s));
    // Browsers put off painting. Reading one pixel makes them finish, so the time is the whole job.
    for (const can of cans) { const { map, roughnessMap } = can.children[0].material; for (const t of [map, roughnessMap]) t.image.getContext("2d").getImageData(0, 0, 1, 1); }
    took = performance.now() - from;
    return [{ label: cans.length === 1 ? "What the call returned" : `What the call returned: ${cans.length} models`, ...shelves(cans) }];
  },
  numbers(s) {
    later(s);
    return [["Ran in", `${Math.round(took)} ms`], ["Source files", OUT.files], ["Generator source", OUT.code], [s.count === 1 ? "1 exported GLB" : `${s.count} exported GLBs`, OUT.all], ["The first GLB", OUT.first], ["GLBs against code", OUT.times], ["Pictures in the GLBs", OUT.pictures]];
  },
};
