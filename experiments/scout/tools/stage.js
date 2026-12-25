// The scout stage: loads one bare-prompt model, measures it, draws it the same way as spec-weight's stage, and exports it as GLB.
// Copied from experiments/spec-weight/tools/stage.js (2026-12-07), keeping only the bare level, so the two experiments' pictures match.
// Driven by shoot.mjs through window.stage. Open by hand with ?object=couch to look around.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const sources = await (await fetch("sources.json")).json();
const JUDGED_AT = { tiny: 0.6, small: 0.6, medium: 2, large: 3, huge: 8 };   // metres, from the library's size classes; huge is still open there, so 8 is the scout's own guess (2026-12-24)

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.append(renderer.domElement);

// The same room for everything: a soft environment, a sky light and one sun, on a neutral ground.
const scene = new THREE.Scene();
scene.background = new THREE.Color("#8f8b84");
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.6;
scene.add(new THREE.HemisphereLight("#ffffff", "#6b6358", 0.5));
const sun = new THREE.DirectionalLight("#fff4e6", 1.8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0004;
scene.add(sun, sun.target);
const ground = new THREE.Mesh(new THREE.CircleGeometry(50, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#8f8b84", roughness: 0.95 }));
ground.receiveShadow = true;
scene.add(ground);
const camera = new THREE.PerspectiveCamera(30, 1, 0.005, 200);

let current = null, info = null;

// A model's box, measured point by point: a tilted part's own box reaches past its corners, which left models floating
// and their sizes too big (found on the washboard, 2026-12-23), and a mesh's own box reaches out to its second shapes.
const boxOf = (o) => new THREE.Box3().setFromObject(o, true);

async function make(level, name) {
  const src = sources[name];
  if (!src) throw new Error(`no object named "${name}" in sources.json`);
  const mod = await import(`/experiments/scout/${slug(name)}/model.js?${Date.now()}`);
  return { model: mod.default(), from: `${slug(name)}/model.js` };
}

function measure(group) {
  group.updateMatrixWorld(true);
  let triangles = 0, meshes = 0, draws = 0;
  const materials = new Set(), textures = new Map();
  group.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    meshes++;
    const g = o.geometry;
    triangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    draws += Array.isArray(o.material) ? Math.max(g.groups.length, 1) : 1;
    for (const m of mats) {
      materials.add(m);
      for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap", "alphaMap", "bumpMap"]) {
        const t = m[k], img = t?.image;
        if (img && !textures.has(img)) textures.set(img, { slot: k, size: [img.width, img.height] });
      }
    }
  });
  const box = boxOf(group), size = box.getSize(new THREE.Vector3());
  return {
    triangles: Math.round(triangles), meshes, draws, materials: [...materials].map((m) => m.name || m.type),
    textures: [...textures.values()], sizeMm: size.toArray().map((v) => Math.round(v * 1000)),
  };
}

async function load({ level, object }) {
  if (current) scene.remove(current);
  const made = await make(level, object);
  // Every model stands with its lowest point on the ground, centred: only its own pose is kept.
  const holder = new THREE.Group().add(made.model);
  const box = boxOf(holder), c = box.getCenter(new THREE.Vector3());
  made.model.position.sub(new THREE.Vector3(c.x, box.min.y, c.z));
  holder.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add((current = holder));
  info = { level, object, from: made.from, variant: made.variant, state: made.state, damage: made.damage, lie: made.lie, class: sources[object].class, ...measure(holder) };
  return info;
}

// Views: a turn about the model (0 = from the front, +Z) and a height above it, in degrees.
const VIEWS = { hero: [35, 22], back: [215, 22], top: [35, 62] };

function draw(view, width = 900, height = 900) {
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  const box = boxOf(current), sphere = box.getBoundingSphere(new THREE.Sphere());
  const r = Math.max(sphere.radius, 0.02);
  let turn, up, dist;
  if (view === "near") {
    // The judging distance from the library's size classes, at the probes' 40 degree view, cropped to 480 by 360 of a 1920 by 1080 frame.
    [turn, up] = VIEWS.hero; dist = JUDGED_AT[info.class] ?? 2; camera.fov = 40;
  } else {
    [turn, up] = VIEWS[view]; camera.fov = 30;
    dist = (r / Math.sin(THREE.MathUtils.degToRad(camera.fov) / 2)) * 1.08;
  }
  const t = THREE.MathUtils.degToRad(turn), u = THREE.MathUtils.degToRad(up);
  camera.position.set(sphere.center.x + dist * Math.sin(t) * Math.cos(u), sphere.center.y + dist * Math.sin(u), sphere.center.z + dist * Math.cos(t) * Math.cos(u));
  camera.near = Math.max(dist / 1000, 0.001); camera.far = dist * 20;
  camera.lookAt(sphere.center);
  camera.updateProjectionMatrix();
  // The sun comes from the front left and above, sized to the model, so every shadow falls the same way.
  sun.position.copy(sphere.center).add(new THREE.Vector3(-1, 1.6, 1.2).normalize().multiplyScalar(r * 6 + 1));
  sun.target.position.copy(sphere.center);
  const s = sun.shadow.camera, e = r * 2.5;
  Object.assign(s, { left: -e, right: e, top: e, bottom: -e, near: 0.01, far: r * 12 + 4 });
  s.updateProjectionMatrix();
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL("image/png");
}

function shoot(view) {
  if (view !== "near") return draw(view);
  draw("near", 1920, 1080);
  const crop = document.createElement("canvas");
  crop.width = 480; crop.height = 360;
  crop.getContext("2d").drawImage(renderer.domElement, 720, 360, 480, 360, 0, 0, 480, 360);
  return crop.toDataURL("image/png");
}

// Motion, for bags and wraps (2026-12-10): a model may carry a wind mask, the red channel of a `color` attribute its
// material doesn't show (0 pinned, 1 flaps most), and second shapes, as morph targets. The model only carries the data;
// the wind here is a preview, worked out on the CPU so shadows follow it, after the field guide's wind-mask demo.
function moving() {
  const meshes = [];
  current.traverse((o) => { if (o.isMesh && o.visible && (o.geometry.attributes.color || o.geometry.morphAttributes.position?.length)) meshes.push(o); });
  return meshes;
}

function motion() {
  const meshes = moving();
  return { masked: meshes.filter((o) => o.geometry.attributes.color).length, shapes: Math.max(0, ...meshes.map((o) => o.geometry.morphAttributes.position?.length || 0)) };
}

// Puts every moving mesh at time t (seconds) and second-shape blend k (0 to 1), from its rest positions.
function pose(meshes, r, t, k) {
  const W = 0.5 * r, lean = 0.3 + 0.1 * Math.sin(t * 0.9) + 0.05 * Math.sin(t * 1.7 + 1);
  const v = new THREE.Vector3(), d = new THREE.Vector3(), inv = new THREE.Matrix4();
  for (const o of meshes) {
    const g = o.geometry, rest = (g.userData.rest ||= g.attributes.position.array.slice()), pos = g.attributes.position;
    const target = g.morphAttributes.position?.[0], rel = g.morphTargetsRelative, mask = g.attributes.color;
    if (o.morphTargetInfluences) o.morphTargetInfluences.fill(0);
    inv.copy(o.matrixWorld).invert();
    for (let i = 0; i < pos.count; i++) {
      v.fromArray(rest, i * 3);
      if (target && k) { d.fromBufferAttribute(target, i); v.addScaledVector(rel ? d : d.sub(v), k); }
      const m = mask ? mask.getX(i) : 0;
      if (m > 0) {
        const p = v.clone().applyMatrix4(o.matrixWorld), q = p.clone().divideScalar(r);
        const a = Math.sin(q.x * 3.1 - t * 4.2 + q.y * 1.3), b = Math.sin(q.x * 6.3 + q.z * 4.4 - t * 7.1), c = Math.sin(q.y * 7.5 + q.z * 2 + t * 5.6);
        const z = W * m * (lean * 1.8 + 0.35 * a + 0.15 * b + 0.07 * c), side = 0.25 * W * m * b;
        // Downwind is across the hero view, to its right; it lifts as it leans and flutters sideways.
        p.add(d.set(z * 0.82 + side * 0.57, (0.42 * z * z) / W, -z * 0.57 + side * 0.82));
        v.copy(p.applyMatrix4(inv));
      }
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    pos.needsUpdate = true;
    g.computeBoundingSphere();
  }
}

// Back to the first shape, still.
function rest(meshes) {
  for (const o of meshes) { const g = o.geometry; if (g.userData.rest) { g.attributes.position.array.set(g.userData.rest); g.attributes.position.needsUpdate = true; g.computeBoundingSphere(); } }
}

// Six frames over two seconds of wind, side by side; with a second shape, the frames also blend from the first to it.
function wind(frames = 6, size = 420) {
  const meshes = moving(), still = { ...VIEWS };
  const sphere = boxOf(current).getBoundingSphere(new THREE.Sphere()), r = Math.max(sphere.radius, 0.02);
  const strip = document.createElement("canvas"), ctx = strip.getContext("2d");
  strip.width = size * frames; strip.height = size;
  const shapes = motion().shapes;
  for (let f = 0; f < frames; f++) {
    pose(meshes, r, f * 0.4, shapes ? f / (frames - 1) : 0);
    frame(sphere, r * 1.45, size);
    ctx.drawImage(renderer.domElement, f * size, 0);
  }
  rest(meshes);
  Object.assign(VIEWS, still);
  return strip.toDataURL("image/png");
}

// The mask itself: red flaps, black stays put; meshes with no mask are dark grey.
function mask(size = 700) {
  const sphere = boxOf(current).getBoundingSphere(new THREE.Sphere()), kept = new Map();
  const shown = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), none = new THREE.MeshBasicMaterial({ color: "#333", side: THREE.DoubleSide });
  current.traverse((o) => { if (o.isMesh) { kept.set(o, o.material); o.material = o.geometry.attributes.color ? shown : none; } });
  frame(sphere, sphere.radius, size);
  const url = renderer.domElement.toDataURL("image/png");
  for (const [o, m] of kept) o.material = m;
  return url;
}

// The hero view on a fixed sphere, so the frames line up.
function frame(sphere, radius, size) {
  renderer.setSize(size, size, false);
  camera.aspect = 1; camera.fov = 30;
  const [turn, up] = VIEWS.hero, t = THREE.MathUtils.degToRad(turn), u = THREE.MathUtils.degToRad(up);
  const dist = (Math.max(radius, 0.02) / Math.sin(THREE.MathUtils.degToRad(15))) * 1.08, c = sphere.center;
  camera.position.set(c.x + dist * Math.sin(t) * Math.cos(u), c.y + dist * Math.sin(u), c.z + dist * Math.cos(t) * Math.cos(u));
  camera.near = Math.max(dist / 1000, 0.001); camera.far = dist * 20;
  camera.lookAt(c); camera.updateProjectionMatrix();
  sun.position.copy(c).add(new THREE.Vector3(-1, 1.6, 1.2).normalize().multiplyScalar(radius * 6 + 1));
  sun.target.position.copy(c);
  const s = sun.shadow.camera, e = radius * 2.5;
  Object.assign(s, { left: -e, right: e, top: e, bottom: -e, near: 0.01, far: radius * 12 + 4 });
  s.updateProjectionMatrix();
  renderer.render(scene, camera);
}

// Whether the exported GLB still holds the mask and the second shapes.
let lastGlb = null;
async function keeps() {
  const gltf = await new GLTFLoader().parseAsync(lastGlb, "");
  let masked = 0, shapes = 0;
  gltf.scene.traverse((o) => { if (o.isMesh) { if (o.geometry.attributes.color) masked++; shapes = Math.max(shapes, o.geometry.morphAttributes.position?.length || 0); } });
  return { masked, shapes };
}

async function glb() {
  const buf = await new GLTFExporter().parseAsync(current, { binary: true });
  lastGlb = buf;
  let s = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

window.stage = { load, shoot, glb, motion, wind, mask, keeps, views: [...Object.keys(VIEWS), "near"], ready: true };

// By hand: ?level=card&object=traffic cone opens one model. Drag across the page to turn round it.
const q = new URLSearchParams(location.search);
if (q.get("object")) {
  await load({ level: q.get("level") || "bare", object: q.get("object") });
  const look = (x) => { VIEWS.hand = [35 + (x / innerWidth) * 360, 22]; draw("hand", innerWidth, innerHeight); };
  look(0);
  addEventListener("pointermove", (e) => e.buttons && look(e.clientX));
}
