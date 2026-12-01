/* Shared 3D viewer for Field Guide examples.

   const viewer = createViewer(element, [{ label, object, note }, ...], { fit, wide });
     note  optional extra caption line
     fit   "each" lets every model fill its own panel close up, instead of sharing one scale
     wide  larger panels, two to a row

   Optional, per entry:
     setup    ({ scene, table, object, size, light, env }) => ({ animate(dt, t), dispose() })
              adds ground, lights or motion. Things added to `table` turn with the model. The model is
              centered, so its base is at y = -size.y / 2. Both returned functions are optional.
     frame    { reach, rise } overrides the space reserved for the model (half width, half height)
   Optional, for the viewer: yaw, pitch (starting angles), shadows (turns shadow maps on).

   Each entry gets its own panel, and all panels share one turntable, so every model is seen
   from the same angle. One panel works too. Call dispose() when done. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const FOV = 30;
const HALF = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
// "At 5 m" means the size it would have on a 1080-pixel-high screen with a 60 degree view.
const SCREEN = 1080, SCREEN_HALF = Math.tan(THREE.MathUtils.degToRad(30));

const loader = new GLTFLoader();
export async function loadModel(url) {
  const { scene } = await loader.loadAsync(url);
  scene.traverse((o) => { if (o.material?.map) o.material.map.anisotropy = 8; });
  return scene;
}
export const loadTestModel = (name) => loadModel(new URL(`../assets/test/${name}.glb`, import.meta.url).href);

export function countMesh(object) {
  let tris = 0, verts = 0;
  object.traverse((o) => {
    if (!o.isMesh) return;
    const { index, attributes } = o.geometry;
    verts += attributes.position.count;
    tris += (index ? index.count : attributes.position.count) / 3;
  });
  return { tris, verts };
}

export function makeRenderer() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const target = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();
  return { renderer, env: target.texture, free() { target.dispose(); renderer.dispose(); renderer.forceContextLoss(); } };
}

// Puts an object on a turntable: centered, with a hidden wireframe copy ready to switch on.
export function makeStage(entry, env) {
  const { object, setup, frame } = entry.isObject3D ? { object: entry } : entry;
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.7;
  const light = new THREE.DirectionalLight(0xffffff, 1.6);
  light.position.set(2, 3, 2);
  const table = new THREE.Group();
  table.add(object);
  scene.add(light, table);

  const box = new THREE.Box3().setFromObject(object, true);
  const size = box.getSize(new THREE.Vector3());
  object.position.sub(box.getCenter(new THREE.Vector3()));
  table.updateMatrixWorld(true);

  const clay = new THREE.MeshStandardMaterial({ color: 0xb9b9b4, roughness: 0.85, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const ink = new THREE.LineBasicMaterial({ color: 0x1a3fd0 });
  const meshes = [];
  object.traverse((o) => { if (o.isMesh) meshes.push(o); });
  // How far it reaches sideways as it turns, so it can fill its panel without clipping.
  let reach = 0;
  const v = new THREE.Vector3();
  for (const { geometry: { attributes: { position } }, matrixWorld } of meshes) {
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(matrixWorld);
      reach = Math.max(reach, Math.hypot(v.x, v.z));
    }
  }
  const parts = meshes.map((mesh) => {
    const lines = new THREE.LineSegments(new THREE.WireframeGeometry(mesh.geometry), ink);
    lines.visible = false;
    mesh.add(lines);
    return { mesh, lines, material: mesh.material };
  });

  const extra = setup?.({ scene, table, object, size, light, env }) || {};

  return {
    scene, table, animate: extra.animate,
    reach: frame?.reach ?? reach, rise: frame?.rise ?? size.y / 2,
    wireframe(on) { for (const p of parts) { p.lines.visible = on; p.mesh.material = on ? clay : p.material; } },
    free() {
      extra.dispose?.();
      clay.dispose(); ink.dispose();
      for (const p of parts) {
        p.lines.geometry.dispose();
        p.mesh.geometry.dispose();
        for (const m of [p.material].flat()) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); }
      }
    },
  };
}

function placeCamera(camera, distance, pitch) {
  camera.position.set(0, Math.sin(pitch) * distance, Math.cos(pitch) * distance);
  camera.near = distance / 50;
  camera.far = distance * 10;
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
}
// Closest distance at which every stage fits its panel at this tilt, however it is turned.
function fitter(stages) {
  return (aspect, pitch) => {
    const s = Math.abs(Math.sin(pitch)), c = Math.cos(pitch);
    return Math.max(...stages.map(({ reach, rise }) => {
      const front = reach * c + rise * s, tall = rise * c + reach * s;
      return front + Math.max(tall * 1.12, (reach * 1.12) / aspect) / HALF;
    }));
  };
}

export function createViewer(el, panels, { fit: fitMode, wide, yaw = 0.5, pitch = 0.32, shadows } = {}) {
  const { renderer, env, free } = makeRenderer();
  if (shadows) renderer.shadowMap.enabled = true;
  const grid = document.createElement("div");
  grid.className = wide ? "pt-viewer pt-wide" : "pt-viewer";
  grid.tabIndex = 0;
  grid.setAttribute("role", "group");
  grid.setAttribute("aria-label", "3D models. Drag, or use the arrow keys, to turn them.");
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  grid.append(canvas);

  let wired = false;
  const items = panels.map((panel) => {
    const fig = document.createElement("figure"), cell = document.createElement("div"), cap = document.createElement("figcaption");
    const name = document.createElement("b"), info = document.createElement("span");
    cell.className = "pt-cell";
    const extra = document.createElement("span");
    extra.className = "pt-extra";
    cap.append(name, info, extra);
    const caption = ({ label, object, note, count = true }) => {
      const n = countMesh(object);
      name.textContent = label;
      info.textContent = count ? `${n.tris.toLocaleString()} triangles · ${n.verts.toLocaleString()} vertices` : "";
      extra.textContent = note || "";
    };
    caption(panel);
    fig.append(cell, cap);
    grid.append(fig);
    return { cell, caption, panel, stage: makeStage(panel, env) };
  });
  el.append(grid);

  const makeFits = () => items.map((it) => fitter(fitMode === "each" ? [it.stage] : items.map((x) => x.stage)));
  let fits = makeFits();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.01, 10);
  let metres = null, spinning = false, dirty = true, last = 0, frame = 0;

  function draw() {
    const g = grid.getBoundingClientRect();
    renderer.setScissorTest(false);
    renderer.setClearColor(0x000000, 0);      // a scene with a background would leave its color behind
    renderer.clear();
    renderer.setScissorTest(true);
    for (const [i, it] of items.entries()) {
      const r = it.cell.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const x = r.left - g.left - grid.clientLeft, y = g.bottom - r.bottom - grid.clientTop;
      renderer.setViewport(x, y, r.width, r.height);
      renderer.setScissor(x, y, r.width, r.height);
      camera.aspect = r.width / r.height;
      const d = metres ? (r.height * metres * SCREEN_HALF) / (SCREEN * HALF) : fits[i](camera.aspect, pitch);
      placeCamera(camera, d, pitch);
      it.stage.table.rotation.y = yaw;
      renderer.render(it.stage.scene, camera);
    }
  }
  function tick(t) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    if (spinning && !drag) { yaw += dt * 0.5; dirty = true; }
    for (const it of items) if (it.stage.animate) { it.stage.animate(dt, t / 1000); dirty = true; }
    if (dirty) { dirty = false; draw(); }
  }
  function resize() {
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(grid.clientWidth, grid.clientHeight);
    dirty = true;
  }
  renderer.autoClear = false;
  const watch = new ResizeObserver(resize);
  watch.observe(grid);

  let drag = null;
  const turn = (dx, dy) => { yaw += dx; pitch = THREE.MathUtils.clamp(pitch + dy, -1.3, 1.3); dirty = true; };
  grid.addEventListener("pointerdown", (e) => { if (e.button) return; drag = { x: e.clientX, y: e.clientY }; grid.setPointerCapture(e.pointerId); });
  grid.addEventListener("pointermove", (e) => { if (!drag) return; turn((e.clientX - drag.x) * 0.01, (e.clientY - drag.y) * 0.01); drag = { x: e.clientX, y: e.clientY }; });
  for (const type of ["pointerup", "pointercancel"]) grid.addEventListener(type, () => { drag = null; });
  const KEYS = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] };
  grid.addEventListener("keydown", (e) => { const k = KEYS[e.key]; if (k) { e.preventDefault(); turn(...k); } });

  resize();
  frame = requestAnimationFrame(tick);

  return {
    setDistance(m) { metres = m; dirty = true; },
    setWireframe(on) { wired = on; for (const it of items) it.stage.wireframe(on); dirty = true; },
    // Swaps what a panel shows. Pass any of { label, object, note, setup, frame }.
    replace(i, change) {
      const it = items[i];
      it.panel = { ...it.panel, ...change };
      if (change.object) {
        it.stage.free();
        it.stage = makeStage(it.panel, env);
        if (wired) it.stage.wireframe(true);
        fits = makeFits();
      }
      it.caption(it.panel);
      dirty = true;
    },
    setSpin(on) { spinning = on; },
    refresh() { dirty = true; },
    setView(y, p = pitch) { yaw = y; pitch = p; dirty = true; },      // radians
    dispose() {
      cancelAnimationFrame(frame);
      watch.disconnect();
      for (const it of items) it.stage.free();
      free();
      grid.remove();
    },
  };
}

// One still image of several objects (or panel entries) in a row, for card thumbnails.
export function renderStill(objects, { fit: fitMode, yaw = 0.5, pitch = 0.5, shadows, width = 640, height = 400 } = {}) {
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
    placeCamera(camera, fits[i](camera.aspect, pitch), pitch);
    s.table.rotation.y = yaw;
    s.animate?.(0, 0);
    renderer.render(s.scene, camera);
  });
  const url = renderer.domElement.toDataURL("image/png");
  for (const s of stages) s.free();
  free();
  return url;
}
