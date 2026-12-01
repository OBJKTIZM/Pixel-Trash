/* Hero angle: models at the default angle and at an angle stored in their spec, which you can turn and replace. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { RAD, STYLE, canvasOf, copyOf, el, frameAngle, loadProp, loadProps, makeSet, nameOf, patchFor, pointsOf, shadowed, turnOf } from "./lib/b16-kit.js";

const DEFAULT = { yaw: 0, pitch: 12 }, LENS = 24, THUMB = 64;
// Degrees. yaw: the camera's place around the model. pitch: how far it looks down.
const STORED = {
  bear: { yaw: 68, pitch: 8 },
  crisps: { yaw: 18, pitch: 62 },
  sprayBottle: { yaw: 64, pitch: 14 },
  trolley: { yaw: 38, pitch: 24 },
  mug: { yaw: 34, pitch: 34 },
  cereal: { yaw: 20, pitch: 48 },
};
const IDS = Object.keys(STORED);
const saved = new Map();                                   // kept until the page is closed
const angleOf = (id) => saved.get(id) ?? STORED[id];
const say = ({ yaw, pitch }) => `turn ${turnOf(yaw)}°, tilt ${Math.round(pitch)}°`;

async function makeModels(booth) {
  const list = new Map(), camera = new THREE.PerspectiveCamera(LENS, 1);
  const objects = await loadProps(IDS);
  IDS.forEach((id, i) => {
    const copy = shadowed(copyOf(objects[i])), box = new THREE.Box3().setFromObject(copy, true).getSize(new THREE.Vector3()), span = Math.max(box.x, box.y, box.z) * 1.1;
    const set = makeSet(booth, { span, floor: null, mapSize: 512 });
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(span * 8, span * 8).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.3 }));
    shade.receiveShadow = true;
    set.scene.background = new THREE.Color(0xc9c6bf);
    set.table.add(copy, patchFor(copy, 0.45), shade);
    list.set(id, { set, copy, points: pointsOf(copy) });
  });
  return {
    // The light turns with the camera, so every angle is lit from the upper left.
    draw(id, { yaw, pitch }, canvas, w = canvas.width, h = canvas.height, dx = 0, dy = 0) {
      const m = list.get(id), y = yaw * RAD, l = m.set.light.position.length(), [a, b, c] = [-0.5, 0.75, 0.6];
      frameAngle(camera, m.points, y, pitch * RAD, w / h, 0.84);
      m.set.light.position.set(a * Math.cos(y) + c * Math.sin(y), b, -a * Math.sin(y) + c * Math.cos(y)).setLength(l);
      m.set.scene.environmentRotation.y = y;
      booth.shoot(m.set.scene, camera, canvas, w, h, dx, dy);
    },
    free() { for (const m of list.values()) { m.set.table.remove(m.copy); m.set.free(); } },
  };
}

async function body(root, { state }) {
  const booth = makeBooth(), models = await makeModels(booth);
  let mine = { ...angleOf(state.item) };
  root.append(el("style", { textContent: STYLE + `
.ha{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.ha canvas{width:100%;height:clamp(210px,41vh,400px)}
.ha .turn{outline:2px dashed var(--mute);outline-offset:-2px;cursor:grab;touch-action:pan-y}
.ha-low{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.9fr);gap:12px;align-items:start}
.ha-shelf{display:grid;grid-template-columns:repeat(${IDS.length},minmax(0,1fr));gap:6px;margin-top:6px}
.ha-shelf canvas{width:100%;aspect-ratio:1;border-radius:8px}
.b16 .ha-shelf button{padding:0;border-radius:8px;border:2px solid transparent;overflow:hidden;min-height:0}
.b16 .ha-shelf button[aria-pressed=true]{border-color:var(--blue);background:none}
.ha-small{display:flex;gap:10px;flex-wrap:wrap;align-items:end;margin-top:6px}
.ha-small canvas{border-radius:6px}
@media(max-width:700px){.ha{grid-template-columns:1fr 1fr}.ha .fig:last-child{grid-column:1/-1}.ha-low{grid-template-columns:minmax(0,1fr)}.ha canvas{height:200px}.ha .turn{height:260px}.ha-shelf{grid-template-columns:repeat(3,minmax(0,1fr))}}` }));
  const tile = (name, cls = "") => { const canvas = canvasOf(8), info = el("span"); canvas.className = cls; return { canvas, info, name, fig: el("figure", { className: "fig" }, canvas, el("figcaption", { className: "cap" }, el("b", { textContent: name }), info)) }; };
  const plain = tile("Default angle"), hero = tile("Angle in the spec"), own = tile("Yours: drag to turn", "turn");
  own.canvas.tabIndex = 0; own.canvas.setAttribute("role", "application"); own.canvas.setAttribute("aria-label", "Your angle. Drag, or use the arrow keys, to turn the model.");
  const keep = el("button", { type: "button", className: "solid", textContent: "Save this angle" }), undo = el("button", { type: "button", textContent: "Back to the stored angle" }), status = el("span", { className: "pt-status", role: "status" });
  const code = el("pre", { className: "pt-code" });
  const shelf = (label, angle) => {
    const cells = IDS.map((id) => {
      const canvas = canvasOf(8), b = el("button", { type: "button", ariaLabel: `${nameOf(id)}, ${label.toLowerCase()}`, title: nameOf(id) }, canvas);
      b.addEventListener("click", () => pick(id));
      return { id, canvas, b, draw: (c) => models.draw(id, angle(id), c) };
    });
    return { cells, box: el("div", {}, el("h3", { textContent: label }), el("div", { className: "ha-shelf" }, ...cells.map((c) => c.b))) };
  };
  const top = shelf("Thumbnails at the default angle", () => DEFAULT), low = shelf("Thumbnails at each model's own angle", angleOf);
  const small = [DEFAULT, null].map((a) => ({ canvas: canvasOf(IDS.length * THUMB, THUMB), a }));
  for (const s of small) s.canvas.style.width = `${IDS.length * THUMB}px`;
  const grid = el("div", { className: "ha" }, plain.fig, hero.fig, own.fig);
  root.append(el("div", { className: "b16" }, grid, el("div", { className: "bar" }, keep, undo, status),
    el("div", { className: "ha-low" }, el("div", {}, el("h3", { textContent: "What the specs hold", style: "margin-bottom:6px" }), code),
      el("div", { style: "display:grid;gap:12px" }, top.box, low.box, el("div", {}, el("h3", { textContent: `The same two rows at ${THUMB} pixels` }), el("div", { className: "ha-small" }, ...small.map((s) => s.canvas))))),
    el("p", { className: "note", textContent: "Both numbers are in degrees, measured from the side of the model that faces +Z in its file: turn is the camera's place around it, tilt is how far it looks down. Every picture uses the same lens, the same share of the frame and a light that stays at the camera's upper left. The stored angles were picked by eye for this example. Angles you save last until this page is closed." })));

  const pressed = () => { for (const c of [...top.cells, ...low.cells]) c.b.setAttribute("aria-pressed", c.id === state.item); };
  function pick(id) {
    state.item = id;
    mine = { ...angleOf(id) };
    status.textContent = "";
    const dialog = root.closest("dialog,.app");
    for (const b of dialog?.querySelectorAll(".pt-knobs button") ?? []) b.setAttribute("aria-pressed", b.textContent === nameOf(id));
    tiles.schedule();
  }
  const write = () => {
    plain.info.textContent = say(DEFAULT); hero.info.textContent = `${say(angleOf(state.item))}${saved.has(state.item) ? ", saved by you" : ""}`; own.info.textContent = say(mine);
    code.replaceChildren("{\n", ...IDS.flatMap((id, i) => {
      const a = angleOf(id), text = `  "${nameOf(id).toLowerCase().replaceAll(" ", "-")}": { "heroAngle":\n      { "turn": ${turnOf(a.yaw)}, "tilt": ${Math.round(a.pitch)} } }${i < IDS.length - 1 ? "," : ""}\n`;
      return [id === state.item ? el("mark", { textContent: text }) : text];
    }), "}");
    pressed();
  };
  const drawSmall = () => { const t = canvasOf(THUMB * 4); for (const s of small) IDS.forEach((id, i) => { models.draw(id, s.a ?? angleOf(id), t); const x = s.canvas.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(t, i * THUMB, 0, THUMB, THUMB); }); };
  let dirty = true;
  const big = [
    { canvas: plain.canvas, draw: (c) => { write(); models.draw(state.item, DEFAULT, c); } },
    { canvas: hero.canvas, draw: (c) => models.draw(state.item, angleOf(state.item), c) },
    { canvas: own.canvas, draw: (c) => { models.draw(state.item, mine, c); if (dirty) { dirty = false; shelfTiles.schedule(); drawSmall(); } } },
  ];
  const tiles = makeTiles(grid, big), shelfTiles = makeTiles(root.querySelector(".ha-low"), [...top.cells, ...low.cells]);
  const turn = (dx, dy) => { mine = { yaw: turnOf(mine.yaw - dx), pitch: Math.max(-10, Math.min(89, mine.pitch + dy)) }; status.textContent = ""; tiles.schedule(); };
  let drag = null;
  own.canvas.addEventListener("pointerdown", (e) => { if (e.button) return; drag = [e.clientX, e.clientY]; own.canvas.setPointerCapture(e.pointerId); });
  own.canvas.addEventListener("pointermove", (e) => { if (!drag) return; const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; if (Math.abs(dx) + Math.abs(dy) < 2) return; drag = [e.clientX, e.clientY]; turn(dx * 0.6, dy * 0.5); });
  for (const t of ["pointerup", "pointercancel"]) own.canvas.addEventListener(t, () => { drag = null; });
  const KEYS = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] };
  own.canvas.addEventListener("keydown", (e) => { const k = KEYS[e.key]; if (k) { e.preventDefault(); turn(...k); } });
  keep.addEventListener("click", () => { saved.set(state.item, { yaw: turnOf(mine.yaw), pitch: Math.round(mine.pitch) }); status.textContent = `Saved for the ${nameOf(state.item).toLowerCase()}`; dirty = true; tiles.schedule(); });
  undo.addEventListener("click", () => { saved.delete(state.item); mine = { ...STORED[state.item] }; status.textContent = ""; dirty = true; tiles.schedule(); });
  return {
    update(s) { pick(s.item); },
    dispose() { tiles.dispose(); shelfTiles.dispose(); models.free(); booth.free(); },
  };
}

const lesson = {
  id: "hero-angle",
  title: "Hero angle",
  intro: "Six models at the same default angle, and at an angle stored in each one's spec as two numbers. Turn the third picture, and save your own.",
  look: "Look only at the two rows at 64 pixels: which models can you name from the first row, and from the second? Find your own angle for each and compare your numbers with the stored ones. Which models have more than one good angle, and is there one angle that would do for all six?",
  controls: [{ key: "item", label: "Model", type: "choice", value: "bear", options: IDS.map((id) => [id, nameOf(id)]) }],
  body,
};

async function picture() {
  await loadProp("bear");
  const booth = makeBooth(), models = await makeModels(booth), out = canvasOf(640, 400);
  ["bear", "crisps", "mug"].forEach((id, i) => { models.draw(id, DEFAULT, out, 212, 198, i * 214, 0); models.draw(id, STORED[id], out, 212, 198, i * 214, 202); });
  models.free(); booth.free();
  return out.toDataURL("image/jpeg", 0.9);
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  mountCard(stage, await still, lesson);
}
