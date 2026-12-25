// The pile: every object of the experiment, hundreds of times over, dropped into one heap, to see what a step costs and
// how it looks where trash is mostly seen. The same heap is built from each step asked for. Driven by pile.mjs.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

// folder, how many in every hundred, and whether it always lies on its side
const OBJECTS = [["paper-cup", 20], ["milk-carton", 18], ["remote-control", 14], ["stovetop-kettle", 12], ["toaster", 12], ["teddy-bear", 12], ["boombox", 11], ["bicycle", 1, true]];
const V3 = THREE.Vector3, rad = THREE.MathUtils.degToRad;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color("#8f8b84");
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.6;
scene.add(new THREE.HemisphereLight("#ffffff", "#6b6358", 0.5));
const sun = new THREE.DirectionalLight("#fff4e6", 1.8);
sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);
const ground = new THREE.Mesh(new THREE.CircleGeometry(80, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#8f8b84", roughness: 0.95 }));
ground.receiveShadow = true;
scene.add(ground);
const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 400);

const mods = {};   // folder -> module
const kit = {};    // step -> folder -> { group, triangles, meshes, step }
let heap = null, layout = null, radius = 1;

function join(group) {
  const done = new Map();
  group.traverse((o) => { if (o.isMesh) { if (!done.has(o.geometry)) done.set(o.geometry, mergeVertices(o.geometry, 1e-6)); o.geometry = done.get(o.geometry); o.receiveShadow = true; o.castShadow = !(Array.isArray(o.material) ? o.material : [o.material]).some((m) => m.transparent); } });
  return group;
}
// One model of each object at this step, centred on its own box. An object without the step uses its lowest.
async function load(step) {
  const out = (kit[step] = {}), missing = [];
  for (const [folder] of OBJECTS) {
    mods[folder] ||= await import(`/experiments/tiers/${folder}/model.js?${Date.now()}`);
    const has = mods[folder].steps || ["lowest", "one up", "two up"], used = has.includes(step) ? step : "lowest";
    if (used !== step) missing.push(folder);
    reseed();
    const g = join(mods[folder].default(used)), holder = new THREE.Group().add(g);
    holder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(holder, true), c = box.getCenter(new V3());
    g.position.sub(c);
    let triangles = 0, meshes = 0;
    g.traverse((o) => { if (o.isMesh) { meshes++; triangles += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } });
    out[folder] = { group: holder, triangles, meshes, size: box.getSize(new V3()) };
  }
  return missing;
}
// Where everything lands. Worked out once, from the lowest step's sizes, so every step makes the same heap.
// Each thing falls at a random spot with a random turn and comes to rest at the middle height of whatever is under it.
// So things push into each other a little and nothing floats: from where a heap is seen, a gap shows and an overlap doesn't.
// Where the heap is too steep to hold it, it slides down first, so the heap keeps the slope of a real one.
function plan(count) {
  reseed();
  const R = Math.random, sizes = kit.lowest, sigma = 0.034 * Math.sqrt(count), cell = 0.05, half = Math.ceil((sigma * 4 + 2) / cell), n = half * 2, grid = new Float32Array(n * n);
  const bag = OBJECTS.flatMap(([f, share, flatOnly]) => Array(Math.max(1, Math.round((count * share) / 100))).fill([f, flatOnly]));
  for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  const gauss = () => Math.sqrt(-2 * Math.log(1 - R() * 0.999)) * Math.cos(2 * Math.PI * R());
  layout = bag.map(([folder, flatOnly]) => {
    const e = new THREE.Euler(0, R() * Math.PI * 2, 0, "YXZ"), side = flatOnly || R() < 0.6;
    if (side) { if (flatOnly || R() < 0.5) e.z = Math.PI / 2 * (R() < 0.5 ? 1 : -1); else e.x = Math.PI / 2 * (R() < 0.5 ? 1 : -1); }
    e.x += rad((R() - 0.5) * 30); e.z += rad((R() - 0.5) * 30);
    const q = new THREE.Quaternion().setFromEuler(e), s = sizes[folder].size, b = new THREE.Box3();
    for (let k = 0; k < 8; k++) b.expandByPoint(new V3((k & 1 ? 0.5 : -0.5) * s.x, (k & 2 ? 0.5 : -0.5) * s.y, (k & 4 ? 0.5 : -0.5) * s.z).applyQuaternion(q));
    const at = (v) => Math.min(n - 1, Math.max(0, Math.round(v / cell) + half)), high = (x, z) => { let s = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) s += grid[at(x + i * cell) * n + at(z + j * cell)]; return s / 25; };
    let x = gauss() * sigma, z = gauss() * sigma;
    for (let k = 0, d = 0.3; k < 40; k++) {
      let best = high(x, z) - d * 0.6, to = null;
      for (let a = 0; a < 8; a++) { const X = x + d * Math.cos(a * Math.PI / 4), Z = z + d * Math.sin(a * Math.PI / 4), hh = high(X, Z); if (hh < best) { best = hh; to = [X, Z]; } }
      if (!to) break;
      [x, z] = to;
    }
    const [x0, x1, z0, z1] = [at(x + b.min.x * 0.7), at(x + b.max.x * 0.7), at(z + b.min.z * 0.7), at(z + b.max.z * 0.7)];
    let sum = 0, cells = 0;
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { sum += grid[i * n + j]; cells++; }
    const h = b.max.y - b.min.y, y = sum / cells - b.min.y;
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) grid[i * n + j] = Math.max(grid[i * n + j], y + b.max.y - h * 0.3);
    return { folder, q, p: new V3(x, y, z) };
  });
  radius = Math.max(sigma * 2.6, ...layout.map((l) => Math.hypot(l.p.x, l.p.z))) * 0.9;
  return layout.length;
}
function build(step) {
  if (heap) scene.remove(heap);
  heap = new THREE.Group();
  let triangles = 0, meshes = 0;
  for (const { folder, q, p } of layout) {
    const k = kit[step][folder], g = k.group.clone();   // a clone shares the first one's corners and paint
    g.quaternion.copy(q); g.position.copy(p);
    heap.add(g); triangles += k.triangles; meshes += k.meshes;
  }
  scene.add(heap);
  return { things: layout.length, triangles, meshes, each: Object.fromEntries(Object.entries(kit[step]).map(([f, k]) => [f, k.triangles])) };
}
function shot(dist, turn = 30, up = 18, w = 1920, h = 1080) {
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  const c = new V3(0, radius * 0.22, 0), t = rad(turn), u = rad(up), d = radius * dist;
  camera.position.set(c.x + d * Math.sin(t) * Math.cos(u), c.y + d * Math.sin(u), c.z + d * Math.cos(t) * Math.cos(u));
  camera.lookAt(c); camera.updateProjectionMatrix();
  const s = sun.shadow.camera, e = radius * 1.6;
  sun.position.copy(c).add(new V3(-1, 1.6, 1.2).normalize().multiplyScalar(radius * 6 + 2)); sun.target.position.copy(c);
  Object.assign(s, { left: -e, right: e, top: e, bottom: -e, near: 0.05, far: radius * 14 + 6 }); s.updateProjectionMatrix();
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL("image/png");
}
// How long a frame takes with this heap, as a rough guide only: it depends on the machine, and the first frames are slower.
function frame(runs = 40) {
  const gl = renderer.getContext();
  for (let i = 0; i < 5; i++) renderer.render(scene, camera);
  gl.finish(); const t = performance.now();
  for (let i = 0; i < runs; i++) renderer.render(scene, camera);
  gl.finish();
  return { ms: (performance.now() - t) / runs, calls: renderer.info.render.calls };
}
window.pile = { load, plan, build, shot, frame, ready: true };
