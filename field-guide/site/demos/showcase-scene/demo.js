/* Showcase scene: a small junkyard to explore, built from the library's models. */
import * as THREE from "three";
import { makeRenderer } from "../../app/engine.js";
import { canvasOf, el, kb, num, sizeText } from "../../examples/lib/b18-kit.js";
import { loadYard } from "../../examples/lib/b18-yard.js";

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

export default {
  title: "Showcase scene",
  intro: "A small junkyard built from the library. Drag to look, scroll to come closer, and click anything to see what it is.",
  sample: "Mock: the yard's name and layout are made up",
  about: "A scene you can walk through shows what a library is for, and tests it: how items hold up together, at arm's length and in piles, and what they cost to draw. Switching how it is drawn shows which of the counts that changes. The panel lists six things to spot in the yard.",
  notes: "On foot, use the arrow keys or W A S D, and drag to look. Pallets, crates, the bench, barriers, the sack truck, bins and cartons are built by other demos' generators; everything else you can click is a model file. The ground, fence, container, pole, weeds and sky were made for this scene. The piles were settled once by a simulation. The counts are the renderer's own for the last frame, and shadows are drawn once and kept.",
  tools: [
    { key: "mode", label: "Move by", type: "choice", value: "orbit", options: [["orbit", "Looking around"], ["walk", "Walking"]] },
    { key: "draws", label: "Draw each kind as", type: "choice", value: "instanced", options: [["instanced", "One instanced mesh"], ["separate", "One mesh per item"]] },
    { key: "near", label: "Closer", type: "action" },
    { key: "away", label: "Farther", type: "action" },
    { key: "reset", label: "Start again", type: "action" },
  ],
  async start(state, kit) {
  const { renderer, free } = makeRenderer(), canvas = renderer.domElement, onPhone = () => innerWidth <= 760;
  let box = el("div");
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  let ratio = Math.min(2, devicePixelRatio || 1), chosen = null, raf = 0, dirty = false, last = 0, frames = [], stats = null, fps = "", card = null;
  const view = { ...START, target: [...START.target] }, walker = { x: 0.3, z: 5.9, yaw: 0, look: -0.06 }, keys = new Set(), camera = new THREE.PerspectiveCamera(42, 2, 0.06, 120), got = new Set();
  canvas.style.cssText = "cursor:grab;touch-action:none";
  canvas.dataset.zoom = "";
  const yard = await loadYard(renderer, () => false);
  const portrait = makePortrait(renderer, yard), made = yard.used.filter((k) => !k.item).length;
  // As the model files come: one draw call per part, with their own materials.
  const asFiles = yard.items.reduce((n, it) => n + (it.kind.facts?.meshes ?? 1), 0);

  const wire = () => {
  const ray = new THREE.Raycaster();
  function aim() {
    const w = box.clientWidth || 800, h = canvas.clientHeight || 400;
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
    if (!stats || stats.calls !== calls || stats.triangles !== triangles) { stats = { calls, triangles }; kit.refresh(); }
  }
  // The sun doesn't move, so shadows are drawn once and kept.
  function shadowsOnce() { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; renderer.render(yard.scene, camera); }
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
      if (frames.length > 8) { const ms = (frames.at(-1) - frames[0]) / (frames.length - 1); fps = num(1000 / ms); kit.refresh(); if (ms > 34 && ratio > 1) { ratio = Math.max(1, ratio - 0.5); dirty = true; } }
    }
    if (moving || dirty) ask();
  }
  const ask = () => { raf ||= requestAnimationFrame(tick); };
  const change = () => { dirty = true; ask(); };

  function show(it) {
    chosen = it;
    yard.outline(it);
    card = null;
    if (it) {
      const k = it.kind, c = canvasOf(492, 308), row = (t, v) => [el("dt", {}, t), el("dd", {}, v)];
      draw();
      portrait(k, c);
      card = el("div", {}, c, el("b", {}, k.name), k.item?.text || "", el("dl", {}, ...row("Triangles", num(k.tris)), ...row("Vertices", num(k.verts)), ...row("Size", sizeText([k.size.x, k.size.y, k.size.z])), ...row("In this yard", num(k.items.length)), ...row("From", k.facts ? `${k.facts.file}, ${kb(k.facts.bytes)}` : k.source)));
      if (HUNT.some(([id]) => id === k.id)) got.add(k.id);
    }
    kit.refresh();
    change();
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
  box.addEventListener("wheel", (e) => { e.preventDefault(); if (state.mode === "orbit") zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? 0.012 : 0.003))); }, { passive: false });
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
  new ResizeObserver(change).observe(box);
  aim(); shadowsOnce(); draw();
  return { show, change, zoom, step, shadowsOnce };
  };
  let run = null;
  return {
    mount(to) {
      box = to;
      box.tabIndex = 0;
      box.setAttribute("role", "application");
      box.ariaLabel = "Junkyard. Drag to look around. When walking use the arrow keys or W A S D. Click an item to see what it is.";
      box.append(canvas);
      run = wire();
    },
    tags: () => [stats ? `${num(stats.calls)} draw calls, ${num(stats.triangles)} triangles` : "", fps ? `${fps} frames a second while moving` : ""],
    card: () => card,
    numbers: () => [["Found", `${got.size} of ${HUNT.length}`], ...HUNT.map(([id, text]) => (got.has(id) ? [yard.kinds[id].name, "found"] : [text, "–"])), ["Items", num(yard.items.length)], ["Kinds", `${yard.used.length}, ${made} in code`], ["As separate files", `${num(asFiles)} meshes`]],
    update(key) {
      const pace = (k) => { for (let i = 0; i < 12; i++) { keys.clear(); keys.add(k); run.step(0.04); } keys.clear(); };
      if (key === "mode") keys.clear();
      if (key === "draws") { yard.setMode(state.draws); run.shadowsOnce(); }
      if (key === "near" || key === "away") { if (state.mode === "walk") pace(key === "near" ? "f" : "b"); else run.zoom(key === "near" ? 0.75 : 1 / 0.75); }
      if (key === "reset") { Object.assign(view, START, { target: [...START.target] }); Object.assign(walker, { x: 0.3, z: 5.9, yaw: 0, look: -0.06 }); run.show(null); }
      if (key === "reset" || key === "mode") { frames = []; fps = ""; }
      run.change();
    },
  };
  },
};
