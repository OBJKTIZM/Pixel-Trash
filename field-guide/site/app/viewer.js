/* The one viewer for 3D windows.

   const viewer = createViewer(element, [{ label, object, note, setup, frame, count }, ...], options)
     fill      true: the windows share the element's space, as few or as many rows as makes the models biggest
     fit       "each" lets every model fill its own window instead of sharing one scale
     yaw, pitch, shadows, wide

   Per entry:
     setup     ({ scene, table, object, size, light, env }) => ({ animate(dt, t), resting(), dispose() })   all optional
               resting() → true when animate has nothing left to do: such movement only follows a tool, so it has no Motion switch
               The model is centered, so its base is at y = -size.y / 2. Things added to `table` turn with it.
     frame     { reach, rise } overrides the space reserved for the model
     note      extra caption line. count: false hides the triangle count

   Every window shares one turntable and one zoom: drag to turn, scroll or pinch to zoom, click one to enlarge it.
   Nothing is drawn unless something changes. Motion stops while the page is hidden. */
import * as THREE from "three";
import { countMesh, makeRenderer, makeStage } from "./engine.js";
import { aimZoom, makeZoom, zoomGestures } from "./zoom.js";
export { loadModel, loadTestModel, countMesh, makeRenderer, makeStage } from "./engine.js";

// Card pictures are files, made by tools/make-pictures.mjs. Only that tool asks for a real one.
const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
export const renderStill = (objects, options) => (globalThis.PT_PICTURES ? drawStill(objects, options) : BLANK);

const FOV = 30, HALF = Math.tan(THREE.MathUtils.degToRad(FOV / 2)), SCREEN = 1080, SCREEN_HALF = Math.tan(THREE.MathUtils.degToRad(30));
const fitter = (stages) => (aspect, pitch) => {
  const s = Math.abs(Math.sin(pitch)), c = Math.cos(pitch);
  return Math.max(...stages.map(({ reach, rise }) => reach * c + rise * s + Math.max((rise * c + reach * s) * 1.12, (reach * 1.12) / aspect) / HALF));
};
function place(camera, d, pitch) {
  camera.position.set(0, Math.sin(pitch) * d, Math.cos(pitch) * d);
  camera.near = d / 50; camera.far = d * 10;
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
}
const make = (tag, className = "") => Object.assign(document.createElement(tag), { className });

export function createViewer(el, panels, { fit: fitMode, wide, yaw = 0.5, pitch = 0.32, shadows, fill = false } = {}) {
  const { renderer, env, free } = makeRenderer();
  if (shadows) renderer.shadowMap.enabled = true;
  renderer.autoClear = false;
  const grid = make("div", `pt-viewer${wide ? " pt-wide" : ""}${fill ? " fill" : ""}`), canvas = renderer.domElement;
  grid.tabIndex = 0;
  grid.setAttribute("role", "group");
  grid.setAttribute("aria-label", "3D models. Drag or use the arrow keys to turn, scroll or use plus and minus to zoom.");
  canvas.setAttribute("aria-hidden", "true");
  grid.append(canvas);
  let wired = false, alive = true;
  const items = panels.map((panel) => {
    const fig = make("figure"), cell = make("div", "pt-cell"), cap = make("figcaption"), name = make("b"), info = make("span"), extra = make("span", "pt-extra");
    cap.append(name, info, extra);
    const caption = ({ label, object, note, count = true }) => {
      const n = countMesh(object);
      name.textContent = label;
      info.textContent = count ? `${n.tris.toLocaleString()} triangles · ${n.verts.toLocaleString()} vertices` : "";
      extra.textContent = note || "";
    };
    caption(panel);
    cell.dataset.zoom = "";
    fig.append(cell, cap);
    grid.append(fig);
    return { fig, cell, cap, caption, panel, stage: makeStage(panel, env) };
  });
  el.append(grid);

  const makeFits = () => items.map((it) => fitter(fitMode === "each" ? [it.stage] : items.map((x) => x.stage)));
  let fits = makeFits(), metres = null, spinning = false, motion = !matchMedia("(prefers-reduced-motion: reduce)").matches, last = 0, frame = 0, big = -1, seen = true;
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.01, 10), zoom = makeZoom();
  const lively = () => items.some((it) => it.stage.animate && !it.stage.resting), moves = (it) => it.stage.animate && (it.stage.resting ? !it.stage.resting() : motion);
  const moving = () => seen && !document.hidden && (spinning || items.some(moves));

  // Asks for one drawing. Keeps going only while something moves and the page is showing.
  let asked = false, clock = 0;
  const ask = (now = true) => { if (now) asked = true; if (alive && !frame) frame = requestAnimationFrame(tick); };
  function tick(t) {
    frame = 0;
    if (!spinning && !asked && t - last < 30) return void ask(false);      // steady motion needs 30 frames a second, not 120
    asked = false;
    const dt = Math.min(0.05, (t - last) / 1000 || 0);
    last = t;
    if (spinning) yaw += dt * 0.5;
    for (const it of items) if (motion || it.stage.resting) it.stage.animate?.(dt, (clock += dt));
    draw();
    if (moving()) ask(false);
  }
  const wake = () => { if (!document.hidden) ask(); };
  document.addEventListener("visibilitychange", wake);
  const sight = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) ask(); });
  sight.observe(grid);

  function draw() {
    const g = grid.getBoundingClientRect();
    renderer.setScissorTest(false);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.setScissorTest(true);
    for (const [i, it] of items.entries()) {
      const r = it.cell.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const x = r.left - g.left, y = g.bottom - r.bottom;
      renderer.setViewport(x, y, r.width, r.height);
      renderer.setScissor(x, y, r.width, r.height);
      camera.aspect = r.width / r.height;
      if (camera.view?.enabled) camera.clearViewOffset();
      const d = metres ? (r.height * metres * SCREEN_HALF) / (SCREEN * HALF) : fits[i](camera.aspect, pitch);
      place(camera, d, pitch);
      if (big < 0 || i === big) aimZoom(camera, zoom, r.width, r.height);
      it.stage.table.rotation.y = yaw;
      renderer.render(it.stage.scene, camera);
    }
  }

  // Windows fill the space: as many columns as give the biggest windows. One can be enlarged, with the others in a strip.
  function arrange() {
    if (!fill) return;
    const n = items.length, W = grid.clientWidth, H = el.clientHeight, phone = innerWidth <= 760, gap = 16;
    const capH = Math.max(...items.map((it) => it.cap.offsetHeight));
    grid.classList.toggle("focus", big >= 0);
    items.forEach((it, i) => { it.fig.classList.toggle("main", i === big); it.fig.classList.toggle("pick", n > 1); });
    if (phone) { grid.style.setProperty("--cols", n > 2 ? 2 : 1); grid.style.setProperty("--cell", "min(46dvh, 100cqw)"); return; }
    if (big >= 0) {
      grid.style.setProperty("--cols", n - 1);
      grid.style.setProperty("--thumb", `${Math.min(130, H * 0.18)}px`);
      grid.style.setProperty("--cell", `${Math.max(160, H - capH - Math.min(130, H * 0.18) - 22 - gap * 2)}px`);
      return;
    }
    const each = items.map(({ stage: st }) => [st.reach, st.rise * Math.cos(pitch) + st.reach * Math.abs(Math.sin(pitch))]);
    const R = Math.max(...each.map((e) => e[0])), T = Math.max(...each.map((e) => e[1]));
    const shown = (w, h) => (fitMode === "each" ? each.reduce((sum, [r, t]) => sum + Math.min(w / r, h / t) * Math.sqrt(r * t), 0) / n : Math.min(w / R, h / T));
    let cols = n, best = 0;
    for (let c = 1; c <= n; c++) {
      const rows = Math.ceil(n / c), w = (W - gap * (c - 1)) / c, h = (H - 20 * (rows - 1)) / rows - capH;
      const size = h < 90 ? 0 : shown(w, h) * (n <= 4 && rows > 1 ? 0.85 : 1) * (n / (rows * c)) ** 0.35;      // up to four lean to one row, and empty spots cost a little
      if (size > best) { best = size; cols = c; }
    }
    const rows = Math.ceil(n / cols);
    grid.style.setProperty("--cols", cols);
    grid.style.setProperty("--cell", `${Math.max(120, Math.floor((H - 20 * (rows - 1)) / rows - capH))}px`);
  }
  function resize() {
    arrange();
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(grid.clientWidth, grid.clientHeight);
    draw();      // in the same frame, so nothing flashes
  }
  const watch = new ResizeObserver(resize);
  watch.observe(grid);
  if (fill) watch.observe(el);
  const enlarge = (i) => { big = i; Object.assign(zoom, makeZoom()); resize(); };

  const boxAt = (e) => { for (const it of items) { const r = it.cell.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return Object.assign(r, { item: it }); } return null; };
  const turn = (dx, dy) => { yaw += dx; pitch = THREE.MathUtils.clamp(pitch + dy, -1.3, 1.3); ask(); };
  zoomGestures(grid, zoom, { cellAt: boxAt, changed: () => ask(), turn, tap: (e) => {
    if (!fill || items.length < 2 || zoom.z > 1) return;
    const i = items.indexOf(boxAt(e)?.item);
    if (i >= 0) enlarge(i === big ? -1 : i);
  } });
  const KEYS = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] };
  grid.addEventListener("keydown", (e) => {
    const k = KEYS[e.key];
    if (k) { e.preventDefault(); turn(...k); }
    else if (e.key === "+" || e.key === "=") { zoom.z = Math.min(14, zoom.z * 1.25); ask(); }
    else if (e.key === "-" || e.key === "0") { zoom.z = e.key === "0" ? 1 : Math.max(1, zoom.z / 1.25); if (zoom.z === 1) Object.assign(zoom, makeZoom()); ask(); }
    else if (e.key === "Escape" && big >= 0) { e.preventDefault(); enlarge(-1); }
  });
  resize();
  ask();
  return {
    setDistance(m) { metres = m; ask(); },
    setWireframe(on) { wired = on; for (const it of items) it.stage.wireframe(on); ask(); },
    replace(i, change) {
      const it = items[i];
      it.panel = { ...it.panel, ...change };
      if (change.object) { it.stage.free(); it.stage = makeStage(it.panel, env); if (wired) it.stage.wireframe(true); fits = makeFits(); }
      it.caption(it.panel);
      ask();
    },
    setSpin(on) { spinning = on; ask(); },
    refresh: () => ask(),
    get moves() { return lively(); },
    setMotion(on) { motion = on; ask(); },
    get motion() { return motion; },
    resetView() { Object.assign(zoom, makeZoom()); if (big >= 0) enlarge(-1); ask(); },
    setView(y, p = pitch) { yaw = y; pitch = p; ask(); },
    dispose() {
      alive = false;
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", wake);
      watch.disconnect();
      sight.disconnect();
      for (const it of items) it.stage.free();
      free();
      grid.remove();
    },
  };
}

// One still image of several objects (or panel entries) in a row, for card thumbnails.
function drawStill(objects, { fit: fitMode, yaw = 0.5, pitch = 0.5, shadows, width = 640, height = 400 } = {}) {
  const { renderer, env, free } = makeRenderer();
  if (shadows) renderer.shadowMap.enabled = true;
  renderer.setSize(width, height, false);
  renderer.autoClear = false;
  renderer.clear();
  renderer.setScissorTest(true);
  const stages = objects.map((o) => makeStage(o, env));
  const fits = stages.map((s) => fitter(fitMode === "each" ? [s] : stages));
  const w = width / stages.length;
  const camera = new THREE.PerspectiveCamera(FOV, w / height, 0.01, 10);
  stages.forEach((s, i) => {
    renderer.setViewport(i * w, 0, w, height);
    renderer.setScissor(i * w, 0, w, height);
    place(camera, fits[i](camera.aspect, pitch), pitch);
    s.table.rotation.y = yaw;
    s.animate?.(0, 0);
    renderer.render(s.scene, camera);
  });
  const url = renderer.domElement.toDataURL("image/png");
  for (const s of stages) s.free();
  free();
  return url;
}
