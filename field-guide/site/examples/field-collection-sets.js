/* Field collection sets: nine things from a beach, lined up or as found, each with a data sheet and an empty photo slot. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { disposeScene, makeBooth } from "./lib/pilotb-booth.js";
import { loadFinds, makeBeach } from "./lib/b17-beach.js";
import { STYLE, V, canvasOf, el, num, oncePerFrame, sample, sizeText, toPixel } from "./lib/b17-kit.js";

const GROUPS = ["Plastic", "Metal", "Glass", "Rubber", "Fabric"];
const ORDERS = {
  found: (a, b) => a.n - b.n,
  size: (a, b) => Math.max(b.facts.x, b.facts.y, b.facts.z) - Math.max(a.facts.x, a.facts.y, a.facts.z),
  material: (a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || a.n - b.n,
};
const JITTER = [[0.02, 0.05, 0.7], [-0.04, -0.06, 1.9], [0.03, 0.04, -0.5], [-0.02, -0.07, 0.8], [0.05, 0.03, 2.4], [-0.03, 0.06, 1.1], [0.02, -0.05, -0.9], [-0.05, 0.05, 1.3], [0.03, -0.04, 0.4]];

/* Puts the finds in rows on the sand. Returns how much room they take. */
function arrange(beach, finds, { order, how, rows }) {
  const list = [...finds].sort(ORDERS[order]), gap = 0.07, total = list.reduce((s, f) => s + f.size.x + gap, 0);
  // Fill each row to about the same width
  const lines = [[]];
  let w = 0;
  for (const f of list) { if (w + f.size.x / 2 > (total / rows) * lines.length && lines.length < rows) lines.push([]); lines.at(-1).push(f); w += f.size.x + gap; }
  const spots = [], step = 0.34, z0 = -((lines.length - 1) * step) / 2;
  let reach = 0;
  lines.forEach((line, r) => {
    const wide = line.reduce((s, f) => s + f.size.x + gap, -gap);
    let x = -wide / 2;
    reach = Math.max(reach, wide / 2);
    for (const f of line) {
      f.x = x + f.size.x / 2; f.z = z0 + r * step; x += f.size.x + gap;
      f.turn = 0; f.deep = 0.004;
      if (how === "found") { const [dx, dz, t] = JITTER[f.n]; f.x += dx; f.z += dz; f.turn = t; f.deep = f.size.y * f.sink; }
    }
  });
  for (const f of finds) {
    spots.push({ x: f.x, z: f.z, yaw: -f.turn, rx: f.size.x * 0.5 * (how === "found" ? 0.95 : 1.15) + 0.012, rz: f.size.z * 0.5 * (how === "found" ? 0.95 : 1.15) + 0.012, up: how === "found" ? 0.01 + f.deep * 0.35 : 0.0035, level: 0 });
    f.object.position.set(f.x, -f.deep, f.z);
    f.object.rotation.set(how === "found" ? 0.06 * Math.sin(f.n * 3.1) : 0, f.turn, how === "found" ? 0.06 * Math.cos(f.n * 2.3) : 0);
  }
  beach.shape(spots);
  return { list, reach, deep: ((lines.length - 1) * step) / 2 + 0.16, rows: lines.length };
}
function aimAt(camera, room, aspect, { pitch = 0.4, pad = 1.05, lift = 0.1 } = {}) {
  camera.fov = 26; camera.aspect = aspect;
  const t = Math.tan((camera.fov / 2) * Math.PI / 180), d = Math.max((room.reach * pad) / (t * aspect) + room.deep * Math.cos(pitch) * 0.8, (room.deep * Math.sin(pitch) + 0.06) * pad / t + room.deep * 0.6);
  camera.near = 0.05; camera.far = 90;
  const rise = t * d * lift;
  camera.position.set(0, Math.sin(pitch) * d + rise, Math.cos(pitch) * d);
  camera.lookAt(0, 0.02 + rise, 0);
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
}
async function makeSet(booth) {
  const beach = makeBeach({ wide: 5.4, back: -2.1, front: 2.2 }), finds = (await loadFinds()).map((f, n) => ({ ...f, n }));
  beach.scene.environment = booth.env; beach.scene.environmentIntensity = 0.55;
  for (const f of finds) beach.scene.add(f.object);
  return { beach, finds, free() { beach.free(); disposeScene(beach.scene); } };
}

const KIND = `
.fc-scene{position:relative;border-radius:12px;overflow:hidden}
.fc-scene canvas{width:100%;height:auto;aspect-ratio:2.35}
.pt-lesson .fc-dot{position:absolute;transform:translate(-50%,-50%);width:28px;height:28px;min-height:0;padding:0;border-radius:50%;background:rgba(255,255,255,.94);color:#141414;border:1.5px solid #141414;font:400 14px/1 "IBM Plex Sans",sans-serif;font-variant-numeric:tabular-nums}
.pt-lesson .fc-dot[aria-pressed=true]{background:#ffd400;color:#141414}
.fc-head{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline}
.fc-head b{font:400 17px/1.25 "IBM Plex Sans",sans-serif}
.fc-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.fc-sheet{display:grid;gap:8px;scroll-margin:8px;align-content:start}
.fc-sheet.on h4{text-decoration:underline;text-underline-offset:5px;text-decoration-thickness:1px}
.fc-sheet h4{margin:0;font:400 16px/1.25 "IBM Plex Sans",sans-serif;display:flex;gap:8px;align-items:center}
.fc-sheet h4 i{font-style:normal;flex:none;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:13px;font-weight:400;background:var(--ink);color:var(--bg)}
.fc-pics{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.fc-pics>*{aspect-ratio:1.15;border-radius:8px;overflow:hidden;min-width:0}
.fc-pics canvas{width:100%;height:100%;object-fit:cover}
.fc-slot{position:relative;border:2px dashed var(--mute);display:grid;place-content:center;justify-items:center;gap:2px;text-align:center;font-size:13px;line-height:1.25;color:var(--mute);cursor:pointer;background-size:cover;background-position:center}
.fc-slot svg{width:26px;height:26px}
.fc-slot b{color:var(--ink);font-weight:400}
.fc-slot input{position:absolute;inset:0;opacity:0;cursor:pointer;min-height:0}
.fc-slot:focus-within{outline:3px solid var(--blue);outline-offset:2px}
.fc-slot.full{border-style:solid;border-color:var(--ink)}
.fc-slot.full>:not(input):not(span){display:none}
.fc-slot span{display:none;position:absolute;left:4px;bottom:4px;background:var(--bg);color:var(--ink);border-radius:4px;padding:1px 7px;font-size:12px}
.fc-slot.full span{display:block}
.fc-sheet dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:3px 12px;margin:0;font-size:14px;line-height:1.35}
.fc-sheet dt{color:var(--mute)}
.fc-sheet dd{margin:0;font-variant-numeric:tabular-nums}
@media(max-width:900px){.fc-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:600px){.fc-grid{grid-template-columns:minmax(0,1fr)}.fc-scene canvas{aspect-ratio:.92}.pt-lesson .fc-dot{width:26px;height:26px}}`;
const CAMERA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 7.5h3.2L8.6 5h6.8l1.4 2.5H20a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8.500a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.600"/><path d="M3 3l18 18"/></svg>';

async function body(root, { state }) {
  const booth = makeBooth(), set = await makeSet(booth), { beach, finds } = set, camera = new THREE.PerspectiveCamera(26, 2, 0.05, 90), close = new THREE.PerspectiveCamera(20, 1.15, 0.02, 90);
  let dead = false, on = null, room = null, wide = 0, laid = "", photos = 0;
  root.append(el("style", { textContent: STYLE + KIND }));
  const big = canvasOf(10), scene = el("div", { className: "fc-scene" }, big), left = el("span", { className: "fine", style: "font-size:14px;color:var(--mute)" }), grid = el("div", { className: "fc-grid" }), urls = [];
  const count = () => { left.textContent = photos ? `${photos} of ${finds.length} have a photo, kept in this page only` : `0 of ${finds.length} have a reference photo`; };
  const pick = (f, scroll) => { on = on === f && !scroll ? null : f; for (const q of finds) { q.sheet.classList.toggle("on", q === on); q.dot.setAttribute("aria-pressed", q === on); } if (on && scroll) f.sheet.scrollIntoView({ block: "nearest", behavior: "auto" }); };
  for (const f of finds) {
    const s = f.facts, slot = el("label", { className: "fc-slot" }), input = el("input", { type: "file", accept: "image/*", ariaLabel: `Add a photo of the ${f.name.toLowerCase()}` });
    slot.innerHTML = `${CAMERA}<b>No photo yet</b><div>Add one</div><span>Your photo</span>`;
    slot.append(input);
    input.addEventListener("change", () => { const file = input.files[0]; if (!file || !file.type.startsWith("image/")) return; const u = URL.createObjectURL(file); urls.push(u); if (!slot.classList.contains("full")) photos++; slot.classList.add("full"); slot.style.backgroundImage = `url(${u})`; count(); });
    f.pic = canvasOf(10);
    const row = (a, b) => [el("dt", { textContent: a }), el("dd", {}, b)];
    f.sheet = el("div", { className: "fc-sheet" }, el("h4", {}, el("i", { textContent: f.n + 1 }), f.name), el("div", { className: "fc-pics" }, el("div", {}, f.pic), slot),
      el("dl", {}, ...row("Where", f.where), ...row("When", f.when), ...row("", sample("Sample place and time")), ...row("Size", sizeText(s)), ...row("Material", f.material), ...row("Model", `${num(s.tris)} triangles`)));
    f.dot = el("button", { type: "button", className: "fc-dot", textContent: f.n + 1, ariaLabel: `${f.n + 1}, ${f.name}` });
    f.dot.setAttribute("aria-pressed", "false");
    f.dot.addEventListener("click", () => pick(f, true));
    scene.append(f.dot);
  }
  count();
  root.append(el("div", { className: "b17" }, el("div", { className: "fc-head" }, el("b", { textContent: "Beach junk, set of nine" }), left, sample("Places, dates and times are sample data")), scene,
    el("p", { className: "fine", textContent: "Sizes and triangles are measured from each model, lying untouched. Materials are what each model stands for, typed by hand. The flip-flop, rope and float are made in code for this card." }), grid));

  function draw() {
    if (dead) return;
    const dpr = Math.min(2, devicePixelRatio || 1), cw = big.clientWidth, ch = big.clientHeight;
    if (!cw) return;
    wide = cw;
    big.width = Math.round(cw * dpr); big.height = Math.round(ch * dpr);
    const rows = cw / ch < 1.4 ? 4 : 2, key = [state.order, state.how, rows].join();
    const again = key !== laid;
    if (again) { laid = key; room = arrange(beach, finds, { order: state.order, how: state.how, rows }); grid.replaceChildren(...room.list.map((f) => f.sheet)); }
    aimAt(camera, room, cw / ch, rows > 2 ? { pitch: 0.66, pad: 1.1, lift: 0.04 } : {});
    beach.light.target.position.set(0, 0, 0);
    booth.shoot(beach.scene, camera, big);
    for (const f of finds) {
      const [x, y] = toPixel(camera, V(f.x, 0, f.z + f.size.z * 0.5 + 0.02), cw, ch);
      f.dot.style.left = `${Math.max(16, Math.min(cw - 16, x))}px`; f.dot.style.top = `${Math.min(ch - 16, y)}px`;
    }
    if (again || finds[0].pic.width !== picWidth()) for (const f of finds) closeUp(f);
  }
  const picWidth = () => Math.round((finds[0].pic.parentElement.clientWidth || 150) * Math.min(2, devicePixelRatio || 1));
  function closeUp(f) {
    const w = picWidth(), h = Math.round(w / 1.15), r = Math.hypot(f.size.x, f.size.y, f.size.z) * 0.5 + 0.006, d = (r * 0.98) / Math.tan(10 * Math.PI / 180), p = 0.66;
    if (!f.pic.isConnected) return;
    f.pic.width = w; f.pic.height = h;
    close.position.set(f.x + d * 0.14, f.size.y * 0.35 + Math.sin(p) * d, f.z + Math.cos(p) * d); close.lookAt(f.x, f.size.y * 0.35 - f.deep * 0.6, f.z); close.near = d / 30; close.far = 90; close.updateProjectionMatrix();
    for (const q of finds) q.object.visible = q === f;
    booth.shoot(beach.scene, close, f.pic);
    for (const q of finds) q.object.visible = true;
  }
  const queue = oncePerFrame(draw), watch = new ResizeObserver(() => { if (big.clientWidth !== wide) queue(); });
  watch.observe(scene);
  queue();
  return { update() { queue(); }, dispose() { dead = true; queue.stop(); watch.disconnect(); urls.forEach((u) => URL.revokeObjectURL(u)); set.free(); booth.free(); } };
}

const lesson = {
  id: "field-collection-sets",
  title: "Field collection sets",
  intro: "Nine things that could turn up on one beach, as a set, with a data sheet each. Nobody collected these: the places and times are made up, and every photo slot is empty until you put your own photo in it.",
  look: "Switch between lined up and as found. Which view tells you more about what to model, and which about how it should look in a game? If you had one walk along a real beach, what would you write down for each item, and is it on these sheets?",
  controls: [
    { key: "how", label: "Show them", type: "choice", value: "line", options: [["line", "Lined up"], ["found", "As found"]] },
    { key: "order", label: "In order of", type: "choice", value: "found", options: [["found", "Finding"], ["size", "Size"], ["material", "Material"]] },
  ],
  body,
};

async function picture() {
  const booth = makeBooth(), set = await makeSet(booth), c = canvasOf(640, 400), camera = new THREE.PerspectiveCamera(26, 1.6, 0.05, 90);
  const room = arrange(set.beach, set.finds, { order: "found", how: "line", rows: 3 });
  aimAt(camera, room, 1.6, { pitch: 0.5, pad: 1.02, lift: 0.02 });
  booth.shoot(set.beach.scene, camera, c);
  set.free(); booth.free();
  return c.toDataURL("image/jpeg", 0.9);
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  mountCard(stage, await still, lesson);
}
