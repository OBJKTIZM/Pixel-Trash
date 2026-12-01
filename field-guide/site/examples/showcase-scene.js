/* Showcase scene: a mock of a page with a small junkyard to explore, built from the library's models. */
import * as THREE from "three";
import { makeRenderer } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { once } from "./lib/b12-kit.js";
import { STYLE, TYPE, calm, canvasOf, el, kb, mark, num, nums, onPhone, sample, sizeText } from "./lib/b18-kit.js";
import { loadYard } from "./lib/b18-yard.js";

const CSS = `.b18-yard{position:relative;background:#b9a98f;outline-offset:-3px}.b18-yard:focus-visible{outline:3px solid var(--blue)}
.b18-view{position:relative}.b18-view>canvas{width:100%;height:clamp(300px,66vh,990px);cursor:grab;touch-action:pan-y}.b18-yard.walk canvas{cursor:crosshair}
.b18-hud{position:absolute;left:12px;top:12px;display:grid;gap:4px;justify-items:start;pointer-events:none}.b18-hud span{background:rgb(12 12 12/.7);color:#fff;font-size:13px;font-weight:400;border-radius:4px;padding:3px 11px;font-variant-numeric:tabular-nums}
.b18-item{position:absolute;right:12px;top:12px;width:min(270px,calc(100% - 24px));background:var(--card);border-radius:12px;padding:12px;box-shadow:0 6px 24px rgb(0 0 0/.3);display:grid;gap:8px}.b18-item[hidden]{display:none}
.b18-item canvas{width:100%;aspect-ratio:16/10;border-radius:8px}.b18-item dl{gap:6px 16px!important}.b18-item .nums dd{font-size:15px!important}
.pt-lesson .b18-item .x{position:absolute;right:8px;top:8px;background:var(--card);min-height:32px;padding:2px 10px}
.b18-pad{position:absolute;left:12px;bottom:12px;display:grid;grid-template-columns:repeat(3,46px);gap:5px}.b18-pad[hidden]{display:none}
.pt-lesson .b18-pad button{padding:0;min-height:44px;background:rgb(12 12 12/.66);color:#fff;border-color:rgb(255 255 255/.35);touch-action:none;user-select:none;-webkit-user-select:none}
.b18-hunt{display:flex;flex-wrap:wrap;gap:6px}.b18-hunt span{font-size:14px;margin-right:10px}.b18-hunt span.got{color:var(--got);text-decoration:line-through}
.b18-foot{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:14px;padding:14px}
@media(max-width:800px){.b18-foot{grid-template-columns:minmax(0,1fr)}.b18-view>canvas{height:340px}.b18-item{position:relative;right:auto;top:auto;width:auto;border-radius:0;box-shadow:none;border-bottom:1px solid var(--line);grid-template-columns:104px 1fr;align-items:start;padding:12px}.b18-item canvas{aspect-ratio:1}.b18-item p{display:none}.b18-item .mark{display:none}}`;
const HUNT = [["bear", "a lost bear"], ["mug", "a broken mug"], ["egg", "an egg carton"], ["jar", "a jam jar"], ["truck", "something to lift with"], ["shoe", "an old sneaker"]];
const START = { yaw: 0.36, pitch: 0.3, dist: 11.2, target: [0, 0.75, -0.2] };
const EYE = 1.6, clamp = THREE.MathUtils.clamp;

// A small scene that photographs one kind, with the same geometry and textures.
function makePortrait(renderer, yard) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1.6, 0.01, 20), light = new THREE.DirectionalLight(0xfff0dc, 2.6), mesh = new THREE.Mesh();
  scene.environment = yard.env; scene.background = new THREE.Color(0xcfc9bd); scene.environmentIntensity = 1.2;
  light.position.set(-1, 1.6, 1.4);
  mesh.matrixAutoUpdate = false;
  scene.add(light, mesh);
  return (kind, canvas) => {
    const s = kind.size, d = Math.hypot(s.x, s.y, s.z), w = canvas.width, h = canvas.height;
    mesh.geometry = kind.geometry; mesh.material = yard.plain(kind); mesh.matrix.copy(kind.stand); mesh.updateMatrixWorld(true);
    camera.aspect = w / h;
    camera.position.set(Math.sin(0.6) * 2, 0.75, Math.cos(0.6) * 2).normalize().multiplyScalar(d * 2.25 * Math.max(1, 1.25 / camera.aspect)).add(new THREE.Vector3(0, s.y / 2, 0));
    camera.near = d / 20; camera.far = d * 10;
    camera.lookAt(0, s.y / 2, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const ratio = renderer.getPixelRatio();
    renderer.setViewport(0, 0, w / ratio, h / ratio); renderer.setScissor(0, 0, w / ratio, h / ratio); renderer.setScissorTest(true);
    renderer.render(scene, camera);
    renderer.setScissorTest(false);
    const full = renderer.domElement;
    canvas.getContext("2d").drawImage(full, 0, full.height - h, w, h, 0, 0, w, h);
  };
}
function aimOrbit(camera, v, aspect) {
  camera.fov = aspect < 1.2 ? 52 : 42;
  const d = v.dist * (aspect < 1.2 ? 1.15 : 1), t = v.target;
  camera.position.set(t[0] + Math.sin(v.yaw) * Math.cos(v.pitch) * d, t[1] + Math.sin(v.pitch) * d, t[2] + Math.cos(v.yaw) * Math.cos(v.pitch) * d);
  camera.lookAt(...t);
}

async function body(root, { state }) {
  const { renderer, free } = makeRenderer(), canvas = renderer.domElement, box = el("div", { className: "b18-yard", tabIndex: 0, role: "application", ariaLabel: "Junkyard. Drag to look around. In walk mode use the arrow keys or W A S D. Click an item to see its card." });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  let dead = false, yard = null, ratio = Math.min(2, devicePixelRatio || 1), chosen = null, raf = 0, dirty = false, last = 0, frames = [], stats = null;
  const view = { ...START, target: [...START.target] }, walker = { x: 0.3, z: 5.9, yaw: 0, look: -0.06 }, keys = new Set(), camera = new THREE.PerspectiveCamera(42, 2, 0.06, 120);
  const wait = el("span", { textContent: "Building the yard…" }), count = el("span", { hidden: true }), speed = el("span", { hidden: true }), hud = el("div", { className: "b18-hud" }, wait, count, speed), card = el("div", { className: "b18-item", hidden: true, role: "status" }), pad = el("div", { className: "b18-pad", hidden: true });
  const hunt = el("div", { className: "b18-hunt" }), huntSay = el("p", { className: "fine", role: "status" }), facts = el("div"), got = new Set();
  box.append(el("div", { className: "b18-view" }, canvas, hud, pad), card);
  root.append(el("style", { textContent: STYLE + CSS }), el("div", { className: "b18" },
    el("div", { className: "b18-site" }, el("div", { className: "b18-bar" }, el("b", { textContent: "Pixel Trash showcase" }), mark("", "Mock of a showcase page"), sample("Yard name and layout are made up")), box,
      el("div", { className: "b18-foot" }, el("div", {}, el("h3", { textContent: "Find these in the yard" }), hunt, huntSay), el("div", {}, el("h3", { textContent: "What is being drawn" }), facts))),
    el("p", { className: "fine", textContent: "The piles were settled once with the rigid body simulation from the pile cards and stored. Pallets, crates, the bench, barriers, the sack truck, bins and cartons are built by other cards' generators; everything else you can click is a model file. The ground, fence, container, pole, weeds and sky were made for this scene and are not library items. There is no game here beyond looking and finding." })));

  try { yard = await loadYard(renderer, () => dead); } catch (err) { free(); throw err; }
  if (dead || !yard) { yard?.dispose(); free(); return {}; }
  const portrait = makePortrait(renderer, yard), made = yard.used.filter((k) => !k.item).length;
  // As the model files come: one draw call per part, with their own materials.
  const asFiles = yard.items.reduce((n, it) => n + (it.kind.facts?.meshes ?? 1), 0);
  wait.hidden = true; count.hidden = false;

  const ray = new THREE.Raycaster();
  function aim() {
    const w = box.clientWidth, h = canvas.clientHeight || 400;
    camera.aspect = w / h;
    if (state.mode === "walk") { camera.fov = 62; camera.position.set(walker.x, EYE, walker.z); camera.rotation.set(walker.look, walker.yaw, 0, "YXZ"); } else aimOrbit(camera, view, camera.aspect);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  function draw() {
    const w = box.clientWidth, h = Math.round(canvas.clientHeight);
    if (!w || !h) return;
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio)) { renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); }
    renderer.setViewport(0, 0, w, h);
    aim();
    renderer.render(yard.scene, camera);
    const { calls, triangles } = renderer.info.render;
    count.textContent = `${num(calls)} draw calls, ${num(triangles)} triangles`;
    if (!stats || stats.calls !== calls || stats.triangles !== triangles) { stats = { calls, triangles }; tell(); }
  }
  // The sun doesn't move, so shadows are drawn once and kept.
  function shadowsOnce() { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; renderer.render(yard.scene, camera); }
  function tell() {
    facts.replaceChildren(nums([["Draw calls", num(stats.calls)], ["Triangles", num(stats.triangles)], ["Items", num(yard.items.length)], ["Kinds", `${yard.used.length}, ${made} of them made in code`]]), el("p", { className: "fine", style: "margin-top:8px!important", textContent: `The numbers are the renderer's own count for the last frame: a mesh that is entirely outside the view isn't drawn, and the shadows were drawn once and kept. With every item drawn as its file comes, part by part, the ${num(yard.items.length)} items would be ${num(asFiles)} meshes. Here the model files share one ${yard.atlas.W} × ${yard.atlas.H} atlas.` }));
  }
  const free2 = (x, z) => { for (const [dx, dz] of [[0, 0], [0.22, 0], [-0.22, 0], [0, 0.22], [0, -0.22]]) if (yard.heightAt(x + dx, z + dz) > 0.42) return false; return Math.abs(x) < 5.75 && z > -4.6 && z < 7.2; };
  function step(dt) {
    const f = (keys.has("f") ? 1 : 0) - (keys.has("b") ? 1 : 0), s = (keys.has("r") ? 1 : 0) - (keys.has("l") ? 1 : 0), t = (keys.has("tl") ? 1 : 0) - (keys.has("tr") ? 1 : 0);
    walker.yaw += t * dt * 1.5;
    const go = 1.9 * dt, dx = (-Math.sin(walker.yaw) * f + Math.cos(walker.yaw) * s) * go, dz = (-Math.cos(walker.yaw) * f - Math.sin(walker.yaw) * s) * go;
    if (free2(walker.x + dx, walker.z)) walker.x += dx;
    if (free2(walker.x, walker.z + dz)) walker.z += dz;
  }
  function tick(t) {
    raf = 0;
    const dt = Math.min(0.1, (t - last) / 1000 || 0.016), moving = keys.size > 0 && state.mode === "walk";
    last = t;
    if (moving) { step(dt); dirty = true; }
    if (dirty) {
      dirty = false;
      draw();
      frames.push(t);
      frames = frames.filter((v) => t - v < 1000);
      // Frames drawn in a row while moving: how long each one took to arrive
      if (frames.length > 8) { const ms = (frames.at(-1) - frames[0]) / (frames.length - 1); speed.hidden = false; speed.textContent = `${num(1000 / ms)} frames a second while moving`; if (ms > 34 && ratio > 1) { ratio = Math.max(1, ratio - 0.5); dirty = true; } }
    }
    if (moving || dirty) ask();
  }
  const ask = () => { raf ||= requestAnimationFrame(tick); };
  const change = () => { dirty = true; ask(); };

  function show(it) {
    chosen = it;
    yard.outline(it);
    card.hidden = !it;
    if (it) {
      const k = it.kind, c = canvasOf(onPhone() ? 208 : 492, onPhone() ? 208 : 308), x = el("button", { type: "button", className: "x", textContent: "Close", ariaLabel: "Close this item's card" });
      draw();
      portrait(k, c);
      x.addEventListener("click", () => show(null));
      card.replaceChildren(c, el("div", { style: "display:grid;gap:6px" }, el("b", { textContent: k.name, style: `font:400 15px/1.25 "IBM Plex Sans",sans-serif;padding-right:${onPhone() ? 64 : 0}px` }), k.item ? el("p", { className: "fine", textContent: k.item.text }) : "", nums([["Triangles", num(k.tris)], ["Vertices", num(k.verts)], ["Width × height × depth", sizeText([k.size.x, k.size.y, k.size.z])], ["In this yard", num(k.items.length)]]), el("div", { className: "line" }, mark("", k.facts ? `${k.facts.file}, ${kb(k.facts.bytes)}` : k.source))), x);
      if (HUNT.some(([id]) => id === k.id) && !got.has(k.id)) { got.add(k.id); huntTell(); }
    }
    change();
  }
  function huntTell() {
    hunt.replaceChildren(...HUNT.map(([id, text]) => el("span", { className: got.has(id) ? "got" : "", textContent: got.has(id) ? yard.kinds[id].name : text })));
    huntSay.textContent = got.size === HUNT.length ? "All found." : `${got.size} of ${HUNT.length} found. Click one when you see it.`;
  }

  // Looking around: one pointer turns, two pinch. A press that doesn't move picks.
  const touches = new Map();
  let moved = 0, gap = 0;
  canvas.addEventListener("pointerdown", (e) => { if (e.button) return; touches.set(e.pointerId, [e.clientX, e.clientY]); moved = touches.size > 1 ? 99 : 0; gap = 0; canvas.setPointerCapture(e.pointerId); box.focus({ preventScroll: true }); });
  canvas.addEventListener("pointermove", (e) => {
    const p = touches.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1];
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (touches.size > 1) { const [a, b] = [...touches.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap && state.mode === "orbit") zoom(gap / g); gap = g; return; }
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved < 5) return;
    if (state.mode === "walk") { walker.yaw += dx * 0.005; walker.look = clamp(walker.look + dy * 0.004, -1.1, 0.7); } else { view.yaw -= dx * 0.006; view.pitch = clamp(view.pitch + dy * 0.005, 0.1, 1.25); }
    change();
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!touches.delete(e.pointerId) || moved >= 5) return;
    const r = canvas.getBoundingClientRect();
    aim();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    const it = yard.pick(ray);
    show(it === chosen ? null : it);
  });
  canvas.addEventListener("pointercancel", (e) => touches.delete(e.pointerId));
  const zoom = (k) => { view.dist = clamp(view.dist * k, 2.2, 15); change(); };
  box.addEventListener("wheel", (e) => { if (!e.ctrlKey && document.activeElement !== box) return; e.preventDefault(); if (state.mode === "orbit") zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
  const KEY = { ArrowUp: "f", w: "f", W: "f", ArrowDown: "b", s: "b", S: "b", a: "l", A: "l", d: "r", D: "r", ArrowLeft: "tl", ArrowRight: "tr" };
  box.addEventListener("keydown", (e) => {
    if (e.target !== box || !KEY[e.key]) return;
    e.preventDefault();
    if (state.mode === "walk") { keys.add(KEY[e.key]); ask(); return; }
    const [a, b] = { f: [0, 0.07], b: [0, -0.07], l: [-0.1, 0], r: [0.1, 0], tl: [-0.1, 0], tr: [0.1, 0] }[KEY[e.key]];
    view.yaw += a; view.pitch = clamp(view.pitch + b, 0.1, 1.25); change();
  });
  box.addEventListener("keyup", (e) => keys.delete(KEY[e.key]));
  box.addEventListener("focusout", () => keys.clear());
  for (const [k, text, label, area] of [["f", "↑", "Walk forward", "1/2"], ["tl", "←", "Turn left", "2/1"], ["b", "↓", "Walk back", "2/2"], ["tr", "→", "Turn right", "2/3"]]) {
    const b = el("button", { type: "button", textContent: text, ariaLabel: label, style: `grid-area:${area}` });
    const off = () => keys.delete(k);
    b.addEventListener("pointerdown", (e) => { b.setPointerCapture(e.pointerId); keys.add(k); ask(); });
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(t, off);
    // From the keyboard, one short step
    b.addEventListener("click", (e) => { if (e.detail) return; keys.add(k); ask(); setTimeout(off, 220); });
    pad.append(b);
  }
  const watch = new ResizeObserver(change);
  watch.observe(canvas.parentNode);
  huntTell();
  aim(); shadowsOnce(); draw();

  return {
    update(s, key) {
      state = s;
      if (key === "mode") { keys.clear(); pad.hidden = s.mode !== "walk"; box.classList.toggle("walk", s.mode === "walk"); }
      if (key === "draws") { yard.setMode(s.draws); shadowsOnce(); }
      if (key === "near" && s.mode === "orbit") view.dist = clamp(view.dist * 0.75, 2.2, 15);
      if (key === "away" && s.mode === "orbit") view.dist = clamp(view.dist / 0.75, 2.2, 15);
      if (key === "near" && s.mode === "walk") { for (let i = 0; i < 12; i++) { keys.clear(); keys.add("f"); step(0.04); } keys.clear(); }
      if (key === "away" && s.mode === "walk") { for (let i = 0; i < 12; i++) { keys.clear(); keys.add("b"); step(0.04); } keys.clear(); }
      if (key === "reset") { Object.assign(view, START, { target: [...START.target] }); Object.assign(walker, { x: 0.3, z: 5.9, yaw: 0, look: -0.06 }); show(null); }
      if (key === "reset" || key === "mode") frames = [];
      change();
    },
    dispose() { dead = true; cancelAnimationFrame(raf); watch.disconnect(); yard.dispose(); free(); },
  };
}

const lesson = {
  id: "showcase-scene",
  title: "Showcase scene",
  intro: "A mock of a showcase page: a small junkyard built from the library that you can look around, walk through and click. Click anything to see its card.",
  look: "Find the six things below the scene, first from above and then on foot. Which models hold up at arm's length, and which only work in a pile? Switch how it is drawn and watch the two counts: which one changes? What is missing before this would make you want to use the library?",
  controls: [
    { key: "mode", label: "Move by", type: "choice", value: "orbit", options: [["orbit", "Looking around"], ["walk", "Walking"]] },
    { key: "draws", label: "Draw each kind as", type: "choice", value: "instanced", options: [["instanced", "One instanced mesh"], ["separate", "One mesh per item"]] },
    { key: "near", label: "Closer", type: "action" },
    { key: "away", label: "Farther", type: "action" },
    { key: "reset", label: "Start again", type: "action" },
  ],
  body,
};

const picture = once(async () => {
  const { renderer, free } = makeRenderer();
  renderer.shadowMap.enabled = true;
  const yard = await loadYard(renderer), camera = new THREE.PerspectiveCamera(42, 1.6, 0.06, 120);
  renderer.setSize(640, 400, false);
  aimOrbit(camera, { yaw: 0.42, pitch: 0.2, dist: 8.2, target: [-0.1, 0.95, -0.9] }, 1.6);
  camera.updateProjectionMatrix();
  renderer.render(yard.scene, camera);
  const url = renderer.domElement.toDataURL("image/png");
  yard.dispose(); free();
  return url;
});
export async function mount(stage) { mountCard(stage, await picture(), lesson); }
