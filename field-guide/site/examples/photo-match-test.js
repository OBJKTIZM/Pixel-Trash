/* Photo match test: a spray can beside a stand-in for its photo, or a photo picked from this computer. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { backdrop, contactPatch, disposeScene, el, fbm, makeBooth, rng, sun } from "./lib/pilotb-booth.js";
import { countMesh } from "../viewer.js";
import { H, W, boxOf, cutOut, fitTo, makeCamera, maskOf, oklab, overlap, pointCamera } from "./lib/b14-match.js";
import { STYLE, canvasOf, chip, key, num, oncePerFrame, readable, setSliders } from "./lib/b14-kit.js";
import { buildDetailed, loadLow } from "./lib/b14-spraycan.js";

const TRUTH = { yaw: 8, pitch: 21, roll: 0, lens: 32 }, BLUE = [46, 92, 235], ORANGE = [240, 120, 20];
const SIZE = { mid: 0.1, tall: 0.2 };
const BASE = 96;            // degrees the can is turned so that its label faces the camera at 0

const turned = (o) => { const g = new THREE.Group(); g.add(o); g.rotation.y = THREE.MathUtils.degToRad(BASE); return g; };
const shadows = (o) => { o.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };
function planks() {
  const c = canvasOf(1024), x = c.getContext("2d"), img = x.createImageData(1024, 1024);
  for (let j = 0; j < 1024; j++) for (let i = 0; i < 1024; i++) {
    const board = Math.floor(i / 256), g = fbm(i * 0.05 + board * 40, j * 0.004 + board * 9, 2, 4), f = fbm(i * 0.3, j * 0.012, board * 5, 2), gap = i % 256 < 3 ? 0.35 : 1, k = (0.72 + g * 0.5 + (f - 0.5) * 0.22) * gap * (0.92 + board * 0.04);
    img.data.set([150 * k, 112 * k, 76 * k, 255], (j * 1024 + i) * 4);
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
/* The stand-in: the detailed can on a table, with a camera's grain, vignette and white balance.
   Its outline is exact, because it is drawn a second time without the scene. */
function shootStandIn(booth, low, w = W, h = H) {
  const scene = new THREE.Scene(), can = shadows(turned(buildDetailed(low))), camera = makeCamera(), out = canvasOf(w, h), big = canvasOf(w * 2, h * 2);
  const table = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.03, 0.9), new THREE.MeshStandardMaterial({ map: planks(), roughness: 0.6 }));
  table.position.set(0, -0.015, -0.05); table.rotation.y = 0.35; table.receiveShadow = true;
  const wall = backdrop({ size: 1.2, color: 0x7f8a86, back: -0.9 });
  wall.position.y = -0.35;
  const patch = contactPatch(0.105, 0.105, 0.75);
  scene.environment = booth.env; scene.environmentIntensity = 0.75;
  const key2 = sun(scene, { intensity: 1.9, span: 0.4, position: [-0.8, 1.1, 1.3], mapSize: 2048 });
  key2.shadow.normalBias = 0.0015; key2.shadow.radius = 6;
  scene.add(can, table, wall, patch);
  pointCamera(camera, TRUTH, SIZE);
  booth.shoot(scene, camera, big);
  const x = readable(out);
  x.imageSmoothingQuality = "high";
  x.drawImage(big, 0, 0, w, h);
  const img = x.getImageData(0, 0, w, h), r = rng(5);
  for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) {
    const v = 1 - 0.34 * (((k - w / 2) / w) ** 2 + ((j - h / 2) / h) ** 2) * 2, n = (r() + r() - 1) * 9;
    img.data[i] = img.data[i] * v * 1.04 + n; img.data[i + 1] = img.data[i + 1] * v + n; img.data[i + 2] = img.data[i + 2] * v * 0.93 + n;
  }
  x.putImageData(img, 0, 0);
  // Its outline
  table.visible = wall.visible = patch.visible = false;
  const alone = canvasOf(W, H);
  booth.shoot(scene, camera, alone);
  const mask = maskOf(readable(alone).getImageData(0, 0, W, H).data), tris = countMesh(can).tris;
  scene.remove(wall);
  disposeScene(scene); wall.geometry.dispose(); wall.material.dispose();
  return { canvas: out, mask, tris };
}

async function body(root, { state }) {
  const low = await loadLow(), booth = makeBooth(), standIn = shootStandIn(booth, low), camera = makeCamera(), scene = new THREE.Scene();
  const model = shadows(turned(await loadLow()));
  scene.add(model);
  scene.environment = booth.env; scene.environmentIntensity = 0.8;
  sun(scene, { intensity: 1.7, span: 0.3, position: [-0.8, 1.1, 1.3] }).shadow.normalBias = 0.0015;
  let nozzle = null, tris = countMesh(model).tris, dead = false, photo = null, message = "";
  model.traverse((o) => { if (o.isMesh && o.material.name === "plastic") nozzle = o; });

  root.append(el("style", { textContent: STYLE + `
.pm{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.pm canvas{width:100%;height:auto;aspect-ratio:${W}/${H}}
.pm .tile .pt-sample{position:absolute;left:8px;top:8px;background:var(--bg)}
.pm-row{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:8px 28px}
.pm-row .big{font:400 22px/1.25 "IBM Plex Sans",sans-serif;color:var(--ink);margin-right:8px}
.pm-file{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.pm-file input[type=file]{font:14px "IBM Plex Sans",sans-serif;color:var(--ink);max-width:100%}
@media(max-width:760px){.pm{grid-template-columns:repeat(2,minmax(0,1fr))}.pm-row{grid-template-columns:minmax(0,1fr)}}` }));
  const A = canvasOf(W, H), B = canvasOf(W, H), C = canvasOf(W, H), E = canvasOf(W, H);
  const tag = el("span", { className: "pt-sample", textContent: "Stand-in, not a photo" }), capA = el("div", { className: "cap" }), capB = el("div", { className: "cap" }), capC = el("div", { className: "cap" }), capE = el("div", { className: "cap" });
  const scoreBox = el("div", { className: "pt-card note" }), file = el("input", { type: "file", accept: "image/*", ariaLabel: "Load a photo from this computer" }), back = el("button", { type: "button", textContent: "Use the stand-in" });
  const tol = el("input", { type: "range", min: 8, max: 90, value: 16, ariaLabel: "How much background to remove", style: "width:180px;accent-color:var(--blue)" }), tolBox = el("label", { className: "note" }, "Background removed ", tol), trace2 = el("button", { type: "button", textContent: "Trace it by hand" }), fileNote = el("p", { className: "note", role: "status" });
  root.append(el("div", { className: "b14" },
    el("div", { className: "pm" }, el("div", { className: "tile" }, A, tag, capA), el("div", { className: "tile" }, B, capB), el("div", { className: "tile" }, C, capC), el("div", { className: "tile" }, E, capE)),
    el("div", { className: "pm-row" }, scoreBox, el("div", { className: "pt-card" }, el("h3", { textContent: "Your own photo" }), el("div", { className: "pm-file" }, file, back), el("div", { className: "pm-file" }, tolBox, trace2), fileNote))));

  const raw = canvasOf(W, H), aligned = canvasOf(W, H), scratch = canvasOf(W, H);
  const reference = () => photo ?? standIn;
  // Renders the model and gives it the reference outline's height and base, so only shape and perspective are compared.
  function render(look) {
    const wide = state.fault === "wide" ? 1.12 : 1;
    model.scale.set(wide, 1, wide);
    nozzle.visible = state.fault !== "nozzle";
    pointCamera(camera, look, SIZE, 0.72);
    booth.shoot(scene, camera, raw);
    const have = boxOf(maskOf(readable(raw).getImageData(0, 0, W, H).data)), want = boxOf(reference().mask), x = readable(aligned);
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H);
    if (have && want) { const { k, dx, dy } = fitTo(want, have); x.imageSmoothingQuality = "high"; x.setTransform(k, 0, 0, k, dx, dy); x.drawImage(raw, 0, 0); x.setTransform(1, 0, 0, 1, 0, 0); }
    const data = x.getImageData(0, 0, W, H).data;
    return { data, mask: maskOf(data) };
  }
  const lookOf = () => ({ yaw: state.yaw, pitch: state.pitch, roll: 0, lens: state.lens });

  // The outline of a mask, drawn 2 px wide
  function trace(x, mask, [r, g, b]) {
    const s = scratch.getContext("2d"), img = s.createImageData(W, H);
    for (let y = 1; y < H - 1; y++) for (let c = 1; c < W - 1; c++) { const i = y * W + c; if (mask[i] && !(mask[i - 1] && mask[i + 1] && mask[i - W] && mask[i + W])) for (const j of [i, i + 1, i + W]) img.data.set([r, g, b, 255], j * 4); }
    s.putImageData(img, 0, 0);
    x.drawImage(scratch, 0, 0);
  }
  function refresh() {
    if (dead) return;
    const ref = reference(), { data, mask } = render(lookOf()), want = ref.mask, match = overlap(want, mask);
    const a = A.getContext("2d"), b = B.getContext("2d"), c = C.getContext("2d"), e = E.getContext("2d");
    a.drawImage(ref.canvas, 0, 0);
    if (photo) trace(a, want, BLUE);
    if (photo?.points) { a.fillStyle = `rgb(${BLUE})`; a.strokeStyle = "#fff"; a.lineWidth = 1.5; for (const [px, py] of photo.points) { a.beginPath(); a.arc(px, py, 5, 0, 7); a.fill(); a.stroke(); } }
    b.fillStyle = "#8d918f"; b.fillRect(0, 0, W, H); b.drawImage(aligned, 0, 0);
    c.globalAlpha = 1; c.drawImage(ref.canvas, 0, 0);
    if (state.how === "fade") { c.globalAlpha = state.mix / 100; c.drawImage(aligned, 0, 0); c.globalAlpha = 1; }
    else { const cut = Math.round((W * state.mix) / 100); c.save(); c.beginPath(); c.rect(0, 0, cut, H); c.clip(); c.fillStyle = "#8d918f"; c.fillRect(0, 0, W, H); c.drawImage(aligned, 0, 0); c.restore(); c.fillStyle = "#fff"; c.fillRect(cut - 1, 0, 3, H); }
    trace(c, want, BLUE); trace(c, mask, ORANGE);
    // Difference
    const p = readable(A).getImageData(0, 0, W, H).data, img = e.createImageData(W, H), q = photo ? readable(photo.canvas).getImageData(0, 0, W, H).data : p;
    let sum = 0, n = 0, onlyA = 0, onlyB = 0;
    for (let i = 0; i < W * H; i++) {
      const k = i * 4;
      if (want[i] && mask[i]) {
        const [l, u, v] = oklab(q[k], q[k + 1], q[k + 2]), [l2, u2, v2] = oklab(data[k], data[k + 1], data[k + 2]), d = Math.hypot(l - l2, u - u2, v - v2), t = Math.min(1, d / 0.35);
        sum += d; n++;
        img.data.set([28 + 227 * t, 28 + 190 * t * t, 34 - 10 * t, 255], k);
      } else if (want[i]) { onlyA++; img.data.set([...BLUE, 255], k); } else if (mask[i]) { onlyB++; img.data.set([...ORANGE, 255], k); } else img.data.set([232, 232, 228, 255], k);
    }
    e.putImageData(img, 0, 0);
    tag.style.display = photo ? "none" : "";
    capA.replaceChildren(el("b", { textContent: photo ? "Your photo" : "Reference" }), photo ? "The blue line is the outline found in it" : `${num(standIn.tris)} triangles`);
    capB.replaceChildren(el("b", { textContent: "Render" }), `The model, ${num(tris - (nozzle.visible ? 0 : countMesh(nozzle).tris))} triangles`);
    capC.replaceChildren(el("b", { textContent: "Overlay" }), key(`rgb(${BLUE})`, "reference"), key(`rgb(${ORANGE})`, "render"));
    capE.replaceChildren(el("b", { textContent: "Difference" }), key("#ffd018", "color differs"), key(`rgb(${BLUE})`, "only reference"), key(`rgb(${ORANGE})`, "only render"));
    const shown = Math.floor(match * 1000) / 10, color = n ? sum / n : 0;
    scoreBox.replaceChildren(el("div", {}, el("span", { className: "big", textContent: `${shown.toFixed(1)}% outline match` }), chip(shown >= state.need)),
      el("div", { textContent: `Of ${num(n + onlyA + onlyB)} pixels in either outline, ${num(n)} are in both. ${num(onlyA)} are only in the reference, ${num(onlyB)} only in the render.` }),
      el("div", { textContent: `Color difference inside both: ${color.toFixed(3)} on average (OKLab distance, 0 is identical). It includes the difference in lighting.` }), message ? el("div", {}, el("strong", { textContent: message })) : "");
    back.style.display = trace2.style.display = tolBox.style.display = photo ? "" : "none";
    trace2.setAttribute("aria-pressed", !!photo?.points); trace2.textContent = photo?.points ? "Back to the slider" : "Trace it by hand"; tol.disabled = !!photo?.points;
    A.style.cursor = photo?.points ? "crosshair" : "";
    fileNote.textContent = fileNote.dataset.error || (photo ? photo.points ? `Click around the edge of the can, in order. ${photo.points.length} points so far.` : "Move the slider until the blue line follows the can. If it can't, trace it by hand. The photo is only read in this page." : "No photo is loaded. One you choose stays in this browser and is never uploaded.");
  }
  const queue = oncePerFrame(refresh);

  // Looks for a better outline match from where the sliders are, in smaller and smaller steps.
  function search() {
    const look = lookOf(), lens = (v) => Math.max(24, Math.min(200, v)), score = (q) => overlap(reference().mask, render(q).mask);
    let best = score(look), tries = 1;
    for (const step of [12, 6, 3, 1]) for (let pass = 0; pass < 2; pass++) for (const [k, s] of [["pitch", step], ["lens", step * 1.5], ["yaw", step * 1.5]]) for (const way of [1, -1]) {
      const q = { ...look, [k]: look[k] + s * way };
      q.lens = lens(q.lens); q.pitch = Math.max(-5, Math.min(60, q.pitch)); q.yaw = ((q.yaw + 540) % 360) - 180;
      const v = score(q); tries++;
      if (v > best + 1e-5) { best = v; Object.assign(look, q); }
    }
    setSliders(root, lesson.controls, state, { pitch: Math.round(look.pitch), lens: Math.round(look.lens), yaw: Math.round(look.yaw) });
    message = `Tried ${tries} views. The closest outline found: turn ${Math.round(look.yaw)}°, height ${Math.round(look.pitch)}°, lens ${Math.round(look.lens)} mm.`;
  }
  const cut = () => { photo.mask = cutOut(readable(photo.canvas).getImageData(0, 0, W, H).data, Number(tol.value)); };
  file.addEventListener("change", async () => {
    const f = file.files[0];
    if (!f) return;
    delete fileNote.dataset.error;
    try {
      const bitmap = await createImageBitmap(f), c = canvasOf(W, H), x = readable(c), k = Math.max(W / bitmap.width, H / bitmap.height);
      x.imageSmoothingQuality = "high";
      x.drawImage(bitmap, (W - bitmap.width * k) / 2, (H - bitmap.height * k) / 2, bitmap.width * k, bitmap.height * k);
      bitmap.close();
      photo = { canvas: c, mask: null, points: null };
      cut();
      if (!boxOf(photo.mask)) throw new Error("no outline");
    } catch { photo = null; fileNote.dataset.error = "That file couldn't be used. Try a JPEG or PNG with a plain background."; }
    message = "";
    queue();
  });
  trace2.addEventListener("click", () => { if (!photo) return; photo.points = photo.points ? null : []; if (!photo.points) cut(); queue(); });
  A.addEventListener("click", (e) => {
    if (!photo?.points) return;
    const r = A.getBoundingClientRect();
    photo.points.push([((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]);
    if (photo.points.length > 2) {
      const x = readable(scratch);
      x.clearRect(0, 0, W, H); x.fillStyle = "#000"; x.beginPath(); for (const q of photo.points) x.lineTo(...q); x.fill();
      const m = maskOf(x.getImageData(0, 0, W, H).data);
      if (boxOf(m)) photo.mask = m;
    }
    queue();
  });
  tol.addEventListener("input", () => { if (photo && !photo.points) { cut(); if (!boxOf(photo.mask)) { tol.value = 20; cut(); } queue(); } });
  back.addEventListener("click", () => { photo = null; file.value = ""; message = ""; delete fileNote.dataset.error; queue(); });
  refresh();
  return {
    update(_, k) { if (k === "fit") search(); else if (["yaw", "pitch", "lens", "fault"].includes(k)) message = ""; queue(); },
    dispose() { dead = true; queue.stop(); scene.remove(model); disposeScene(scene); disposeScene(model); disposeScene(low); booth.free(); },
  };
}

const lesson = {
  id: "photo-match-test",
  title: "Photo match test",
  intro: "A spray can model beside a reference picture, then over it, then as a difference. The reference is a stand-in: there is no photo of this can, so it is rendered from a more detailed version. You can load a real photo.",
  look: "Turn the model until it matches the label and the outline. Which slider does the outline react to, and which does it ignore? Use the wrong lens on purpose: could a good model fail? Then try each fault. Would this score catch it, and what else would you want the test to measure? The render is always scaled to the reference's height, so wrong overall size can't be caught here.",
  controls: [
    { key: "yaw", label: "Turn", type: "range", min: -180, max: 180, step: 1, value: -22, format: (v) => `${v}°` },
    { key: "pitch", label: "Camera height", type: "range", min: -5, max: 60, step: 1, value: 6, format: (v) => `${v}°` },
    { key: "lens", label: "Lens", type: "range", min: 24, max: 200, step: 1, value: 85, format: (v) => `${v} mm` },
    { key: "fit", label: "Fit to the outline", type: "action" },
    { key: "mix", label: "Overlay", type: "range", min: 0, max: 100, step: 1, value: 50, format: (v) => `${v}% render` },
    { key: "how", label: "Overlay as", type: "choice", value: "fade", options: [["fade", "Fade"], ["wipe", "Wipe"]] },
    { key: "need", label: "Match needed", type: "range", min: 85, max: 99.5, step: 0.5, value: 97, format: (v) => `${v}%` },
    { key: "fault", label: "Model", type: "choice", value: "none", options: [["none", "As made"], ["wide", "12% too wide"], ["nozzle", "Nozzle missing"]] },
  ],
  body,
};

async function picture() {
  const low = await loadLow(), booth = makeBooth(), ref = shootStandIn(booth, low), out = canvasOf(640, 400), x = out.getContext("2d");
  const scene = new THREE.Scene(), model = turned(low), camera = makeCamera(), c = canvasOf(W, H);
  scene.add(model); scene.environment = booth.env; scene.environmentIntensity = 0.8;
  sun(scene, { intensity: 1.7, span: 0.3, position: [-0.8, 1.1, 1.3] });
  pointCamera(camera, TRUTH, SIZE);
  booth.shoot(scene, camera, c);
  x.fillStyle = "#8d918f"; x.fillRect(0, 0, 640, 400);
  x.drawImage(ref.canvas, 0, 40, W, 520, 0, 0, 318, 400 * (318 / 318)); x.drawImage(c, 0, 40, W, 520, 322, 0, 318, 400);
  x.fillStyle = "rgba(20,20,20,.82)"; x.beginPath(); x.roundRect(10, 10, 116, 40, 20); x.fill();
  x.fillStyle = "#fff"; x.font = "600 24px Arial"; x.textAlign = "center"; x.fillText("Stand-in", 68, 38);
  const url = out.toDataURL("image/jpeg", 0.9);
  disposeScene(scene); booth.free();
  return url;
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  mountCard(stage, await still, lesson);
}
