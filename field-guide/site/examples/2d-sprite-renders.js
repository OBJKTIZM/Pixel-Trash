/* 2D sprite renders: a sheet of views really drawn from a model, played back beside the model itself. */
import * as THREE from "three";
import { countMesh } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { textureBytes } from "./lib/b08-kit.js";
import { RAD, STYLE, TAU, calmQuery, canvasOf, copyOf, el, loadProp, makeLoop, makeSet, nameOf, num, nums, patchFor, pngOf, pointsOf, save, shadowed, size, turnOf } from "./lib/b16-kit.js";

const IDS = ["bear", "shoe", "trolley", "sprayer", "paint"], SHARP = 3, columnsFor = (angles) => (angles > 8 ? 8 : 4);

// A flat camera that fits the model at every turn, so all frames share one scale and one pivot.
async function makeShooter(booth) {
  const set = makeSet(booth, { span: 0.3, floor: null }), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
  let at = null;
  return {
    get fit() { return at; },
    show(object) {
      if (at) { set.table.remove(at.copy, at.patch); at.patch.geometry.dispose(); at.patch.material.map.dispose(); at.patch.material.dispose(); }
      const copy = shadowed(copyOf(object)), points = pointsOf(copy);
      let reach = 0, high = 0;
      for (let i = 0; i < points.length; i += 3) { reach = Math.max(reach, Math.hypot(points[i], points[i + 2])); high = Math.max(high, points[i + 1]); }
      const span = Math.max(reach, high) * 1.4, patch = patchFor(copy, 0.55), c = set.light.shadow.camera;
      set.light.position.set(-0.75, 1.2, 0.95).multiplyScalar(span * 2);
      Object.assign(c, { left: -span, right: span, top: span, bottom: -span, far: span * 12 }); c.updateProjectionMatrix();
      set.light.shadow.normalBias = span * 0.012;
      set.table.add(copy, patch);
      at = { copy, patch, reach, high };
    },
    aim(tilt) {
      const p = tilt * RAD, half = Math.max(at.reach, (at.high * Math.cos(p)) / 2 + at.reach * Math.sin(p)) * 1.08, d = (at.reach + at.high) * 3;
      Object.assign(camera, { left: -half, right: half, top: half, bottom: -half, far: d * 3 });
      camera.position.set(0, at.high / 2 + Math.sin(p) * d, Math.cos(p) * d);
      camera.lookAt(0, at.high / 2, 0);
      camera.updateProjectionMatrix();
      // Where the model's pivot lands, as a share of the cell from its top
      return 0.5 + ((at.high / 2) * Math.cos(p)) / (2 * half);
    },
    draw(canvas, turn, shadow, w = canvas.width, h = canvas.height) {
      set.table.rotation.y = -turn;
      at.patch.visible = shadow;
      camera.aspect = w / h;
      booth.shoot(set.scene, camera, canvas, w, h);
    },
    free() { if (at) set.table.remove(at.copy); set.free(); },
  };
}
function drawSheet(shooter, { angles, cell, tilt, shadow }) {
  const columns = columnsFor(angles), rows = Math.ceil(angles / columns), sheet = canvasOf(columns * cell, rows * cell), x = sheet.getContext("2d"), big = canvasOf(cell * SHARP), pivot = shooter.aim(tilt);
  x.imageSmoothingQuality = "high";
  for (let i = 0; i < angles; i++) {
    shooter.draw(big, (i / angles) * TAU, shadow);
    x.drawImage(big, (i % columns) * cell, Math.floor(i / columns) * cell, cell, cell);
  }
  return { sheet, columns, rows, pivot: Math.round(pivot * cell) };
}
function modelBytes(object) {
  let shape = 0, maps = 0;
  const seen = new Set();
  object.traverse((o) => {
    if (!o.isMesh) return;
    for (const a of [...Object.values(o.geometry.attributes), o.geometry.index]) if (a) shape += a.array.byteLength;
    for (const m of [o.material].flat()) for (const v of Object.values(m)) if (v?.isTexture && v.image && !seen.has(v.source.uuid)) { seen.add(v.source.uuid); maps += textureBytes(v.image.width, v.image.height); }
  });
  return { shape, maps };
}

async function body(root, { state }) {
  const booth = makeBooth(), shooter = await makeShooter(booth);
  let turn = 0, sheet = null, png = null, shown = "", dead = false, asked = 0, stale = true, model = null;
  root.append(el("style", { textContent: STYLE + `
.sp{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.35fr);gap:10px;align-items:start}
.sp .fig canvas{width:100%;aspect-ratio:1}
.sp .true{width:auto!important;aspect-ratio:auto!important;margin:auto}
.sp .sheetbox{display:grid;place-items:center;min-width:0}
.sp .frames{position:relative;width:100%}
.sp .frames canvas{width:100%;height:auto;aspect-ratio:auto}
.sp .here{position:absolute;outline:3px solid var(--blue);outline-offset:-3px;pointer-events:none}
.sp .frames i{position:absolute;font:400 12px "IBM Plex Sans",sans-serif;font-style:normal;color:#3a3a38;padding:3px 6px;pointer-events:none}
.checks{background:repeating-conic-gradient(#e4e4df 0 25%,#f6f6f3 0 50%) 0 0/20px 20px}
.sp-bar input{width:min(240px,46vw);accent-color:var(--blue);min-height:32px}
.sp-bar button{min-width:88px}
.sp-bar label{flex-wrap:nowrap;min-width:0}
.sp-bar output{font-variant-numeric:tabular-nums;font-weight:400;min-width:4ch}
.sp-nums{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:10px}
@media(max-width:800px){.sp{grid-template-columns:1fr 1fr}.sp>:last-child{grid-column:1/-1}}` }));
  const live = canvasOf(8), flat = canvasOf(8), sheetC = canvasOf(8), liveInfo = el("span"), flatInfo = el("span"), sheetInfo = el("span"), here = el("div", { className: "here" }), frames = el("div", { className: "frames checks" }, sheetC, here);
  const play = el("button", { type: "button" }), at = el("input", { type: "range", min: 0, max: 359, step: 1, value: 0, ariaLabel: "Turn" }), out = el("output"), get = el("button", { type: "button", className: "solid", textContent: "Download the sheet" }), facts = el("div", { className: "sp-nums" });
  flat.className = live.className = "checks";
  get.addEventListener("click", () => { if (png) save(`${state.item}-${state.angles}x${state.cell}.png`, png); });
  const fig = (view, name, info) => el("figure", { className: "fig" }, view, el("figcaption", { className: "cap" }, el("b", { textContent: name }), info));
  const row = el("div", { className: "sp" }, fig(live, "The 3D model", liveInfo), fig(flat, "The sprite", flatInfo), fig(frames, "The sheet", sheetInfo));
  root.append(el("div", { className: "b16" }, el("div", { className: "bar sp-bar" }, play, el("label", { className: "bar" }, "Turn", at), out, get), row, facts,
    el("p", { className: "note", textContent: `Every frame is drawn here from the model with one flat (orthographic) camera and one light, at ${SHARP} times the cell size, then made smaller. All frames share one scale and one pivot. The sprite is the sheet's nearest frame, enlarged to match the 3D view. Memory is four bytes a pixel without smaller copies for the sheet, and with them for the model's textures. Transparent space around the sprite is counted.` })));

  const frame = () => Math.round(turn * state.angles) % state.angles;
  const tiles = makeTiles(row, [
    { canvas: live, draw: (c) => { if (!shooter.fit) return; shooter.aim(state.tilt); shooter.draw(c, turn * TAU, state.shadow); } },
    { canvas: flat, draw: (c) => {
      if (!sheet) return;
      const f = frame(), n = sheet.columns, x = c.getContext("2d"), s = state.made, off = ((turn * 360 - (f / s.angles) * 360 + 540) % 360) - 180;
      x.clearRect(0, 0, c.width, c.height);
      x.imageSmoothingQuality = "high";
      x.drawImage(sheet.sheet, (f % n) * s.cell, Math.floor(f / n) * s.cell, s.cell, s.cell, 0, 0, c.width, c.height);
      Object.assign(here.style, { left: `${((f % n) / n) * 100}%`, width: `${100 / n}%`, top: `${(Math.floor(f / n) / sheet.rows) * 100}%`, height: `${100 / sheet.rows}%` });
      const text = `Frame ${f + 1} of ${s.angles}, drawn at ${turnOf((f / s.angles) * 360)}°. Off by ${num(Math.abs(off))}°.`;
      if (text !== shown) { shown = text; flatInfo.textContent = text; liveInfo.textContent = `Drawn again for every picture. Turned ${turnOf(turn * 360)}°.`; }
    } },
  ]);
  const place = () => { const d = turnOf(turn * 360); at.value = d; out.textContent = `${d}°`; };
  const loop = makeLoop((dt) => { turn = (turn + dt / 9) % 1; place(); tiles.schedule(); });
  const set = (on) => { if (on) loop.play(); else loop.pause(); play.textContent = on ? "Pause" : "Play"; tiles.schedule(); };
  const calmer = () => { if (calmQuery.matches) set(false); };
  play.addEventListener("click", () => set(!loop.on));
  at.addEventListener("input", () => { set(false); turn = Number(at.value) / 360; place(); tiles.schedule(); });
  calmQuery.addEventListener("change", calmer);

  async function remake() {
    const mine = ++asked, s = { angles: state.angles, cell: state.cell, tilt: state.tilt, shadow: state.shadow };
    if (stale) { const id = state.item, o = await loadProp(id); if (dead || mine !== asked) return; model = o; shooter.show(o); stale = false; }
    sheet = drawSheet(shooter, s);
    state.made = s;
    if (frame() >= s.angles) turn = 0;
    const { sheet: c, columns, rows, pivot } = sheet;
    sheetC.width = c.width; sheetC.height = c.height;
    sheetC.getContext("2d").drawImage(c, 0, 0);
    for (const i of frames.querySelectorAll("i")) i.remove();
    for (let i = 0; i < s.angles && s.angles <= 8; i++) frames.append(el("i", { textContent: `${turnOf((i / s.angles) * 360)}°`, style: `left:${((i % columns) / columns) * 100}%;top:${(Math.floor(i / columns) / rows) * 100}%` }));
    sheetInfo.textContent = `${columns} × ${rows} cells of ${s.cell} pixels, pivot at ${s.cell / 2}, ${pivot} in each cell`;
    const d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
    let used = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i]) used++;
    const m = modelBytes(model), n = countMesh(model), raw = c.width * c.height * 4, blob = await pngOf(c);
    if (dead || mine !== asked) return;
    png = blob;
    const card = (name, list) => el("div", { className: "pt-card" }, el("h3", { textContent: name }), nums(list));
    facts.replaceChildren(
      card("Sprite sheet", [["Size", `${c.width} × ${c.height} pixels`], ["Views", `${s.angles}, one every ${num(360 / s.angles, 360 % s.angles ? 1 : 0)}°`], ["PNG file", size(blob.size)], ["Memory", size(raw)], ["Pixels that show something", `${num((used / (c.width * c.height)) * 100)}%`]]),
      card("The 3D model", [["Triangles", num(n.tris)], ["Vertices", num(n.verts)], ["Shape in memory", size(m.shape)], ["Textures in memory", size(m.maps)], ["Views", "Any"]]),
      card("Sheet memory if you add", [["Nothing", size(raw)], ["Twice the cell size", size(raw * 4)], ["Twice the views", size(raw * 2)], ["A second tilt", size(raw * 2)], ["A second tilt and a second state", size(raw * 4)]]));
    tiles.schedule();
  }
  place();
  await remake();
  set(!calmQuery.matches);
  return {
    async update(s, k) { if (k === "item") stale = true; await remake(); },
    dispose() { dead = true; loop.pause(); calmQuery.removeEventListener("change", calmer); tiles.dispose(); shooter.free(); booth.free(); },
  };
}

const lesson = {
  id: "2d-sprite-renders",
  title: "2D sprite renders",
  intro: "A sprite sheet drawn from a 3D model, then played back beside the model as it turns. Change the views, the cell size and the camera.",
  look: "Pause and drag the turn slider: when does the sprite jump, and how far off can it be before you mind? Which items need fewer than eight views, and which need more? Change the tilt. What else would you have to draw again if the game's camera moved?",
  controls: [
    { key: "item", label: "Model", type: "choice", value: "bear", options: IDS.map((id) => [id, nameOf(id)]) },
    { key: "angles", label: "Views", type: "choice", value: 8, options: [4, 8, 16, 32] },
    { key: "cell", label: "Cell in pixels", type: "choice", value: 128, options: [64, 128, 256] },
    { key: "tilt", label: "Camera tilt", type: "choice", value: 30, options: [[0, "Side, 0°"], [30, "2:1 iso, 30°"], [60, "High, 60°"]] },
    { key: "shadow", label: "Ground shadow", type: "toggle", value: true },
  ],
  body,
};

async function picture() {
  const booth = makeBooth(), shooter = await makeShooter(booth), out = canvasOf(640, 400);
  shooter.show(await loadProp("bear"));
  const { sheet } = drawSheet(shooter, { angles: 8, cell: 160, tilt: 30, shadow: true }), x = out.getContext("2d");
  x.strokeStyle = "rgba(128,128,128,.45)";
  x.drawImage(sheet, 0, 40);
  for (let i = 0; i < 8; i++) x.strokeRect((i % 4) * 160 + 0.5, 40 + Math.floor(i / 4) * 160 + 0.5, 159, 159);
  shooter.free(); booth.free();
  return out.toDataURL("image/png");
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  mountCard(stage, await still, lesson);
}
