/* Generators as the product: a call that really runs, and the size of the code behind it beside the files it replaces. */
import { createViewer, renderStill } from "../viewer.js";
import { make, mountCard } from "../lesson.js";
import { ground } from "./lib/pilota-can.js";
import { exportGlb, gzipSize, kb, onPhone, oncePerFrame, pictureBytes, shapeViewer, styled } from "./lib/b05-kit.js";
import * as pixeltrash from "./lib/b05-pixeltrash.js";

const START = { seed: 7, era: 1995, count: 3, zip: "gzip" };
const frame = { reach: 0.04, rise: 0.074 };
const callText = ({ seed, era, count }) => (count === 1
  ? `pixeltrash.can({ seed: ${seed}, era: ${era} })`
  : `[${Array.from({ length: count }, (_, i) => seed + i).join(", ")}].map((seed) =>\n  pixeltrash.can({ seed, era: ${era} }))`);
// Runs the text on screen, with nothing in reach but pixeltrash.
const run = (text) => [new Function("pixeltrash", `"use strict"; return (${text});`)(pixeltrash)].flat();
const about = (seed, era) => {
  const s = pixeltrash.spec({ seed, era });
  return `${s.name} ${s.drink.toLowerCase()}, hue ${s.hue}, ${s.dents} ${s.dents === 1 ? "dent" : "dents"}, crush ${s.crush}`;
};
function panelsOf(s) {
  const text = callText(s), from = performance.now(), cans = run(text);
  // Browsers put off painting. Reading one pixel makes them finish, so the time is the whole job.
  for (const can of cans) { const { map, roughnessMap } = can.children[0].material; for (const t of [map, roughnessMap]) t.image.getContext("2d").getImageData(0, 0, 1, 1); }
  const ms = performance.now() - from;
  return { text, ms, list: cans.map((object, i) => ({ label: `Seed ${s.seed + i}`, object, setup: ground, frame, note: about(s.seed + i, s.era) })) };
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
  await read(new URL("./lib/b05-pixeltrash.js", import.meta.url).href);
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

async function body(el, { state }) {
  const top = make("div", { className: "pt-cols" }), view = styled("div", "min-width:0");
  const code = styled("pre", "font-size:clamp(13px,1.4vw,17px)", { className: "pt-code" });
  const ran = styled("p", "margin:0", { className: "pt-status" });
  const left = styled("div", onPhone() ? "display:contents" : "display:grid;gap:10px;min-width:0");
  const sizes = make("div", { className: "pt-card" }), head = make("h3"), bars = styled("div", "display:grid;gap:8px"), fine = styled("p", "margin:8px 0 0;font-size:13px;max-width:none");
  sizes.append(head, bars, fine);
  left.append(code, ran, sizes);
  top.append(left, view);
  el.append(top);
  if (onPhone()) sizes.style.order = 1;      // code, models, then sizes

  let viewer = null, shown = 0, open = true, turn = 0, timer = 0;
  function draw(s) {
    const { text, ms, list } = panelsOf(s);
    code.replaceChildren(...text.split(/(\b\d+\b)/).map((t) => (/^\d+$/.test(t) ? make("mark", { textContent: t }) : t)));
    ran.textContent = `Ran in ${Math.round(ms)} ms in this browser and made ${list.length} ${list.length === 1 ? "model" : "models"}.`;
    if (shown === list.length) list.forEach((p, i) => viewer.replace(i, p));
    else {
      viewer?.dispose();
      viewer = createViewer(view, list, { pitch: 0.36 });
      shown = list.length;
      shapeViewer(view, Math.min(shown, onPhone() ? 2 : 3), onPhone() ? (shown === 1 ? "240px" : "180px") : shown > 3 ? "clamp(170px,34vh,370px)" : "clamp(230px,52vh,610px)");
    }
  }
  const row = (name, bytes, most, parts) => {
    const bar = styled("div", `display:flex;gap:2px;height:14px;width:${Math.max(0.6, (bytes / most) * 100)}%`);
    for (const [share, color] of parts) bar.append(styled("div", `flex:${share} 1 0;background:${color};border-radius:3px`));
    return make("div", {}, styled("div", "display:flex;justify-content:space-between;gap:8px;font-size:14px", {}, make("span", { textContent: name }), make("b", { textContent: kb(bytes) })), bar);
  };
  const INK = "var(--blue)", PICTURE = "color-mix(in srgb,var(--mute) 45%,transparent)", MESH = "var(--ink)";
  async function measure(s) {
    const mine = ++turn;
    const title = `Size, ${s.zip === "gzip" ? "gzip on both sides" : "gzip on neither side"}`;
    sizes.style.opacity = 0.55;
    try {
      source ??= readSource().catch((err) => { source = null; throw err; });
      const files = await source, glbs = [];
      for (let i = 0; i < s.count; i++) {
        if (!measured.has(`${s.seed + i},${s.era}`)) head.textContent = `Measuring file ${i + 1} of ${s.count}`;
        glbs.push(await measureGlb(s.seed + i, s.era));
        if (!open || mine !== turn) return;
      }
      head.textContent = title;
      const sum = (list, k) => list.reduce((n, x) => n + x[k], 0), code = sum(files, s.zip), all = sum(glbs, s.zip), most = Math.max(code, all);
      const pics = sum(glbs, "pictures"), meshes = sum(glbs, "plain") - pics;
      bars.replaceChildren(
        row(`Generator source, ${files.length} files`, code, most, [[1, INK]]),
        row(s.count === 1 ? "1 exported GLB" : `${s.count} exported GLBs`, all, most, [[pics, PICTURE], [meshes, MESH]]));
      if (s.count > 1) bars.append(row("The first of those GLBs", glbs[0][s.zip], most, [[glbs[0].pictures, PICTURE], [glbs[0].plain - glbs[0].pictures, MESH]]));
      const key = (color, t) => [styled("span", `display:inline-block;width:10px;height:10px;border-radius:2px;background:${color};margin-right:5px`), make("span", { textContent: t, style: "margin-right:12px" })];
      fine.replaceChildren(...key(PICTURE, "pictures"), ...key(MESH, "shape and the rest"), make("br"),
        `Files read: ${files.map((f) => `${f.name} ${kb(f[s.zip])}`).join(", ")}. three.js isn't counted on either side, and the source isn't minified. Each GLB holds two PNG pictures, 1024 and 512 pixels. Smaller or better packed pictures would shrink the GLBs. The shares of a GLB are from before compression.`);
    } catch (err) {
      console.error(err);
      fine.textContent = "Couldn't measure the files.";
    } finally { if (open && mine === turn) sizes.style.opacity = 1; }
  }
  const later = (s) => { clearTimeout(timer); timer = setTimeout(() => measure({ ...s }), 350); };
  const redraw = oncePerFrame(() => draw(state));
  draw(state);
  head.textContent = "Measuring";
  later(state);
  return {
    update(s, key) {
      if (key === "wire") return viewer.setWireframe(s.wire);
      if (key !== "zip") redraw.go();
      turn++;
      later(s);
    },
    dispose() { open = false; clearTimeout(timer); redraw.stop(); viewer.dispose(); },
  };
}

const lesson = {
  id: "generators-as-the-product",
  title: "Generators as the product",
  intro: "The call on screen is run as written, and the models are what it returned. Beside it: the size of the code that made them, and of the same models exported as files.",
  look: "Change the seed, then the era. What does each argument control, and which would you want next? Compare 1 model with 6: which size changes and which doesn't? Running the code takes time instead: when would that matter, and what else isn't in this comparison? Eras are approximate, and this library is a mock: it isn't published anywhere.",
  controls: [
    { key: "seed", label: "Seed", type: "range", min: 1, max: 60, value: START.seed },
    { key: "era", label: "Era", type: "choice", value: START.era, options: pixeltrash.eras },
    { key: "count", label: "Models", type: "choice", value: START.count, options: [1, 3, 6] },
    { key: "zip", label: "Measure sizes", type: "choice", value: START.zip, options: [["gzip", "Gzip both"], ["plain", "Gzip neither"]] },
    { key: "wire", label: "Wireframe", type: "toggle", value: false },
  ],
  body,
};

let still = null;
export async function mount(stage) {
  still ??= renderStill(pixeltrash.eras.map((era, i) => ({ object: pixeltrash.can({ seed: 7 + i, era }), setup: ground, frame: { reach: 0.036, rise: 0.074 } })), { pitch: 0.4, height: 330 });
  const box = styled("div", "display:grid;grid-template-rows:auto minmax(0,1fr);width:100%;height:100%;padding-top:12px;box-sizing:border-box");
  box.append(styled("code", "font:400 13px/1.4 ui-monospace,Menlo,monospace;padding:0 14px;white-space:pre", { textContent: "pixeltrash.can(\n  {seed, era})" }),
    styled("img", "width:100%;height:100%;object-fit:contain;min-height:0", { src: still, alt: "" }));
  mountCard(stage, box, lesson);
}
