/* One renderer that photographs many small scenes onto ordinary 2D canvases, with zoom built in.
   Nothing runs between changes. Drawing happens only when schedule() is called. */
import * as THREE from "three";
import { makeRenderer } from "./engine.js";
import { aimZoom, makeZoom, zoomGestures } from "./zoom.js";

const zooms = new WeakMap();      // window canvas → its zoom

// A studio with hard-edged lights, so reflections show how sharp or blurred a surface is.
function makeStudio(renderer) {
  const room = new THREE.Scene();
  const add = (w, h, d, x, y, z, color, power = 1) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) }));
    m.position.set(x, y, z);
    room.add(m);
    return m;
  };
  add(20, 12, 20, 0, 4, 0, 0x8f949b, 0.55).material.side = THREE.BackSide;
  add(20, 0.2, 20, 0, -2, 0, 0x6d665e, 0.45);
  add(5, 0.1, 3.6, -1, 8.5, 1, 0xffffff, 9);                                                     // ceiling softbox
  for (const y of [-0.6, 1.8, 4.2]) for (const z of [0.4, 3.2]) add(0.1, 2.1, 2.5, -8, y, z, 0xeaf2ff, 11); // window with six panes, left
  add(0.1, 7, 1.1, 8, 2, 2, 0xfff0dc, 8);                                                         // strip light, right
  add(1.6, 4, 0.1, 3.4, 2.4, 8.5, 0xf6f4ef, 4);                                                   // doorway, behind the camera
  for (const x of [-3.4, 0, 3.4]) add(2.6, 2.6, 0.1, x, 5.2, -8.5, 0xf4f7ff, 6);                  // high windows, behind
  add(0.1, 3, 4, 8.5, 0, -4, 0x9b5a33, 0.8);                                                      // warm brick, for a bit of color
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(room, 0, 0.1, 100);
  pmrem.dispose();
  room.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return target;
}

export function makeBooth() {
  const { renderer, env: roomEnv, free } = makeRenderer();
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.autoClear = false;
  const studio = makeStudio(renderer);
  let W = 0, H = 0;
  return {
    renderer, env: studio.texture, roomEnv,
    // Renders at exactly w × h pixels and copies the result onto a 2D canvas.
    shoot(scene, camera, canvas, w = canvas.width, h = canvas.height, dx = 0, dy = 0) {
      if (w > W || h > H) { W = Math.max(W, w); H = Math.max(H, h); renderer.setSize(W, H, false); }
      renderer.setScissorTest(true);
      renderer.setViewport(0, 0, w, h);
      renderer.setScissor(0, 0, w, h);
      renderer.clear();
      const zoom = zooms.get(canvas), zoomed = zoom && zoom.z > 1 && w === canvas.width && h === canvas.height;
      if (camera.aspect !== w / h) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
      if (zoomed) aimZoom(camera, zoom, w, h);
      renderer.render(scene, camera);
      if (zoomed) camera.clearViewOffset();
      const ctx = canvas.getContext("2d");
      ctx.clearRect(dx, dy, w, h);
      ctx.drawImage(renderer.domElement, 0, H - h, w, h, dx, dy, w, h);
    },
    free() { studio.dispose(); free(); },
  };
}

export function disposeScene(scene) {
  scene.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); }
    if (o.isLight) o.dispose?.();
  });
}

export function sun(scene, { intensity = 2, position = [-2.2, 3.4, 2.4], span = 2, mapSize = 1024 } = {}) {
  const light = new THREE.DirectionalLight(0xfff6ea, intensity);
  light.position.set(...position);
  light.castShadow = true;
  light.shadow.mapSize.set(mapSize, mapSize);
  Object.assign(light.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.01, far: 12 * Math.max(1, span / 2) });
  light.shadow.normalBias = span * 0.012;
  light.shadow.radius = 4;
  scene.add(light);
  return light;
}

// A floor that curves up into a back wall. `size` scales it; texture is optional.
export function backdrop({ size = 1, color = 0xb9b5ad, map = null, back = -1.5 } = {}) {
  const profile = [];
  for (let i = 0; i <= 4; i++) profile.push([0, 4 - i * (4 - back - 0.8) / 4]);
  for (let i = 1; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; profile.push([0.8 - 0.8 * Math.cos(a), back + 0.8 - 0.8 * Math.sin(a)]); }
  profile.push([2.5, back], [5, back]);
  const pos = [], uv = [], index = [];
  let s = 0;
  profile.forEach(([y, z], i) => {
    if (i) s += Math.hypot(y - profile[i - 1][0], z - profile[i - 1][1]);
    for (const x of [-6, 6]) { pos.push(x * size, y * size, z * size); uv.push(x, s); }
    if (i) { const a = i * 2 - 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, map, roughness: 0.95, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  return m;
}

// Soft dark patch under an object, standing in for ambient occlusion.
export function contactPatch(w, d, strength = 0.55) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 8, 64, 64, 64);
  g.addColorStop(0, `rgba(0,0,0,${strength})`); g.addColorStop(0.55, `rgba(0,0,0,${strength * 0.6})`); g.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = Math.min(w, d) * 0.004;
  m.renderOrder = -1;
  return m;
}

export function aim(camera, { target = [0, 0, 0], reach, rise, pitch = 0.25, yaw = 0 }, aspect) {
  const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const d = Math.max(rise / half, reach / (half * aspect)) + reach * 0.5;
  camera.position.set(target[0] + Math.sin(yaw) * Math.cos(pitch) * d, target[1] + Math.sin(pitch) * d, target[2] + Math.cos(yaw) * Math.cos(pitch) * d);
  camera.near = d / 40; camera.far = d * 20;
  camera.lookAt(...target);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
}

export const el = (tag, props = {}, ...children) => {
  const { style, ...rest } = props;
  const e = Object.assign(document.createElement(tag), rest);
  if (style) e.style.cssText = style;
  e.append(...children);
  return e;
};

/* Keeps a list of { canvas, draw(canvas) } sharp at any size, and draws them together on demand.
   turn(dx, dy) makes `root` draggable and gives it arrow keys. */
export function makeTiles(root, tiles, { turn, tap, zoom: ready, label = "3D models. Drag or use the arrow keys to turn them, scroll or pinch to zoom." } = {}) {
  let queued = 0, dead = false, drawn = false;
  const paint = () => { queued = 0; drawn = true; for (const t of tiles) if (t.canvas.width && t.canvas.isConnected) t.draw(t.canvas); };
  const schedule = () => { if (!dead && !queued) queued = requestAnimationFrame(paint); };
  const fit = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    let changed = false;
    for (const { canvas } of tiles) {
      const w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; changed = true; }
    }
    if (changed && drawn && !dead) { cancelAnimationFrame(queued); paint(); } else schedule();      // in the same frame, so a resize never shows blank
  };
  const zoom = ready || makeZoom();
  for (const t of tiles) { zooms.set(t.canvas, zoom); t.canvas.dataset.zoom = ""; }
  const watch = new ResizeObserver(fit);
  watch.observe(root);
  for (const t of tiles) watch.observe(t.canvas);      // a window can change size while the whole stays put
  const over = (e) => { for (const t of tiles) { const r = t.canvas.getBoundingClientRect(); if (r.width && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return r; } return null; };
  zoomGestures(root, zoom, { cellAt: over, changed: schedule, turn: turn && ((dx, dy) => { turn(dx, dy); schedule(); }), tap: tap && ((e) => { if (zoom.z === 1) tap(e); }) });
  if (turn) {
    root.tabIndex = 0;
    root.setAttribute("role", "group");
    root.setAttribute("aria-label", label);
    root.style.cursor = "grab";
    root.style.touchAction = "pan-y";
    const KEYS = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] };
    root.addEventListener("keydown", (e) => { const k = KEYS[e.key]; if (k) { e.preventDefault(); turn(...k); schedule(); } });
  }
  fit();
  return { schedule, zoom, dispose() { dead = true; cancelAnimationFrame(queued); watch.disconnect(); } };
}

// Deterministic random numbers and 3D value noise.
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const P = new Uint8Array(512), V = new Float32Array(256);
{ const r = rng(7), p = [...Array(256).keys()]; for (let i = 255; i; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; for (let i = 0; i < 256; i++) V[i] = r(); }
export function noise(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let a = x - xi, b = y - yi, c = z - zi;
  a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); c = c * c * (3 - 2 * c);
  const X = xi & 255, Y = yi & 255, Z = zi & 255;
  const A = P[X] + Y, B = P[X + 1] + Y, AA = P[A & 255] + Z, AB = P[(A + 1) & 255] + Z, BA = P[B & 255] + Z, BB = P[(B + 1) & 255] + Z;
  const l = (p, q, t) => p + (q - p) * t;
  return l(l(l(V[P[AA]], V[P[BA]], a), l(V[P[AB]], V[P[BB]], a), b), l(l(V[P[AA + 1]], V[P[BA + 1]], a), l(V[P[AB + 1]], V[P[BB + 1]], a), b), c);
}
export function fbm(x, y, z, octaves = 4) {
  let s = 0, a = 0.5, n = 0;
  for (let i = 0; i < octaves; i++) { s += a * noise(x, y, z); n += a; a *= 0.5; x = x * 2.03 + 11.3; y = y * 2.03 + 5.7; z = z * 2.03 + 3.1; }
  return s / n;
}
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
