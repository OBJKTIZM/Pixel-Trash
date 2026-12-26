// The tiers stage: loads an object's old models and its tier steps (far, lowest, one up, two up), draws them alike, textured,
// as wireframe and as a black shadow, and counts them. It also loads each step without wear and the lowest step with each
// kind of damage the model offers. The room, light and views are scout's and baseline's
// (experiments/baseline/tools/stage.js), so pictures match. Driven by shoot.mjs.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import * as damageSheet from "/experiments/tiers/damage/sheet.js";

// Another experiment can use this stage: stage.html?root=textures reads experiments/textures/sources.json and its folders.
const ROOT = new URLSearchParams(location.search).get("root") || "tiers";
const sources = await (await fetch(`/experiments/${ROOT}/sources.json`)).json();
const JUDGED_AT = { tiny: 0.6, small: 0.6, medium: 2, large: 3 };   // metres, the library's size classes
const STEPS = ["far", "lowest", "one up", "two up"];
const FAR = 10;   // the far step is judged at ten times the judging distance
const V3 = THREE.Vector3, rad = THREE.MathUtils.degToRad;

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.append(renderer.domElement);
// Cut-out edges leave the canvas partly see-through, which shows as specks in the saved pictures. This makes it solid.
function solid() {
  const gl = renderer.getContext();
  gl.colorMask(false, false, false, true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.colorMask(true, true, true, true);
  renderer.resetState();
}
const BG = new THREE.Color("#8f8b84");
const scene = new THREE.Scene();
scene.background = BG;
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.6;
scene.add(new THREE.HemisphereLight("#ffffff", "#6b6358", 0.5));
const sun = new THREE.DirectionalLight("#fff4e6", 1.8);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004;
scene.add(sun, sun.target);
const ground = new THREE.Mesh(new THREE.CircleGeometry(50, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#8f8b84", roughness: 0.95 }));
ground.receiveShadow = true;
scene.add(ground);
const camera = new THREE.PerspectiveCamera(30, 1, 0.005, 200);

const models = {};   // name -> holder group: old models, the steps, then "clean: <step>" and "damage: <kind>"
// The old models and the steps: what the sheet, the shadows and the judging-distance pictures show.
const main = () => Object.keys(models).filter((k) => k.startsWith("old: ") || STEPS.includes(k));
const kinds = () => Object.keys(models).filter((k) => k.startsWith("damage: "));
// The same damage built without a texture of its own, from the shared damage sheet: export const shared = [...].
const shares = () => Object.keys(models).filter((k) => k.startsWith("shared: "));
const ages = () => Object.keys(models).filter((k) => k.startsWith("age: "));
const steps = () => STEPS.filter((k) => models[k]);
let cls = "medium", sphere = null;

// Builders may leave every triangle its own three corners. Corners that are the same in everything are joined here, so
// the counts and the GLB don't carry the waste. The look can't change: only exact doubles go (to a thousandth of a mm).
function join(group) {
  const done = new Map();
  group.traverse((o) => {
    if (!o.isMesh) return;
    if (!done.has(o.geometry)) done.set(o.geometry, mergeVertices(o.geometry, 1e-6));
    o.geometry = done.get(o.geometry);
  });
  return group;
}
async function old(entry) {
  reseed();
  if (entry.probe) {
    const dir = `/field-guide/probes/${entry.probe}`;
    const [spec, kit, P] = [await (await fetch(`${dir}/spec.json`)).json(), await import(`${dir}/build.js`), await import("/field-guide/probes/tools/probe.js")];
    return kit.build(spec, { variant: entry.variant ?? P.variantsOf?.(spec)[0], state: entry.state }).group;
  }
  const mod = await import(entry.module);
  return entry.arg === undefined ? mod.default() : mod.default(entry.arg);
}
// folder: the build in experiments/tiers/<folder>/, or null for the old models alone.
async function open(object, folder) {
  for (const k of Object.keys(models)) { scene.remove(models[k]); delete models[k]; }
  const src = sources[object];
  if (!src) throw new Error(`no object named "${object}" in sources.json`);
  cls = src.class;
  const made = {};
  for (const entry of src.old || []) made[`old: ${entry.name}`] = await old(entry);
  if (folder) {
    const mod = await import(`/experiments/${ROOT}/${folder}/model.js?${Date.now()}`);
    // A model says which steps and which kinds of damage it has: export const steps = [...], export const damages = [...].
    const has = mod.steps || ["lowest", "one up", "two up"];
    for (const step of STEPS) if (has.includes(step)) { reseed(); const g = mod.default(step); if (g) made[step] = join(g); }
    for (const step of STEPS) if (made[step]) { reseed(); const g = mod.default(step, { clean: true }); if (g) made[`clean: ${step}`] = join(g); }
    for (const kind of mod.damages || []) { reseed(); const g = mod.default("lowest", { damage: kind }); if (g) made[`damage: ${kind}`] = join(g); }
    // A model with an age dial says which ages to draw: export const ages = [0, 0.5, 1], built as make("lowest", { age }).
    for (const age of mod.ages || []) { reseed(); const g = mod.default("lowest", { age }); if (g) made[`age: ${age}`] = join(g); }
    for (const kind of mod.shared || []) { reseed(); const g = mod.default("lowest", { damage: kind, shared: true }); if (g) made[`shared: ${kind}`] = join(g); }
  }
  if (!Object.keys(made).length) throw new Error("nothing to draw: no old models and no folder");
  // Each model stands centred on the ground on its own. One sphere, the biggest, frames them all at one scale.
  sphere = new THREE.Sphere(new V3(), 0);
  for (const [k, g] of Object.entries(made)) {
    const holder = new THREE.Group().add(g);
    holder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(holder, true), c = box.getCenter(new V3());
    g.position.add(new V3(-c.x, -box.min.y, -c.z));
    // A see-through mark lying on a surface throws no shadow of its own: it would shade its whole square onto whatever is behind it.
    holder.traverse((o) => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = !matsOf(o).some((m) => m.transparent); } });
    holder.visible = false; holder.updateMatrixWorld(true);
    scene.add((models[k] = holder));
    const s = new THREE.Box3().setFromObject(holder, true).getBoundingSphere(new THREE.Sphere());
    if (s.radius > sphere.radius) sphere = s;
  }
  return main();
}

const meshesOf = (g) => { const out = []; g.traverse((o) => { if (o.isMesh && o.visible) out.push(o); }); return out; };
const matsOf = (o) => (Array.isArray(o.material) ? o.material : [o.material]);

function count(which) {
  const materials = new Set(), textures = new Map(), parts = [];
  let triangles = 0, vertices = 0, draws = 0;
  for (const o of meshesOf(models[which])) {
    const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3;
    triangles += t; vertices += g.attributes.position.count; draws += Array.isArray(o.material) ? Math.max(g.groups.length, 1) : 1;
    parts.push([o.name || "unnamed", t]);
    for (const m of matsOf(o)) { materials.add(m); for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap", "alphaMap", "bumpMap"]) { const i = m[k]?.image; if (i) textures.set(i, `${k} ${i.width}x${i.height}`); } }
  }
  const s = new THREE.Box3().setFromObject(models[which], true).getSize(new V3());
  return { triangles, vertices, meshes: parts.length, draws, materials: materials.size, textures: [...textures.values()], sizeMm: s.toArray().map((v) => Math.round(v * 1000)), parts };
}

// ---------- Drawing ----------

const VIEWS = { hero: [35, 22], back: [215, 22], top: [35, 62], below: [35, -40], front: [0, 5], side: [90, 5] };
function aim(turn, up, dist, fov, w, h) {
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.fov = fov;
  const t = rad(turn), u = rad(up), c = sphere.center;
  camera.position.set(c.x + dist * Math.sin(t) * Math.cos(u), c.y + dist * Math.sin(u), c.z + dist * Math.cos(t) * Math.cos(u));
  camera.near = Math.max(dist / 1000, 0.001); camera.far = dist * 20;
  camera.lookAt(c); camera.updateProjectionMatrix();
  const r = sphere.radius, s = sun.shadow.camera, e = r * 2.5;
  sun.position.copy(c).add(new V3(-1, 1.6, 1.2).normalize().multiplyScalar(r * 6 + 1)); sun.target.position.copy(c);
  Object.assign(s, { left: -e, right: e, top: e, bottom: -e, near: 0.01, far: r * 12 + 4 }); s.updateProjectionMatrix();
}
const fit = (fov) => (sphere.radius / Math.sin(rad(fov) / 2)) * 1.08;
const show = (which) => { for (const k of Object.keys(models)) models[k].visible = k === which; };

const grey = new THREE.MeshStandardMaterial({ color: "#a9a9a9", roughness: 0.9, side: THREE.DoubleSide, flatShading: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
const line = new THREE.LineBasicMaterial({ color: "#111" });
function wire(which, on) {
  for (const o of meshesOf(models[which])) {
    if (on) { o.userData.kept = o.material; o.material = grey; const w = new THREE.LineSegments(new THREE.WireframeGeometry(o.geometry), line); w.name = "wire"; o.add(w); o.userData.wire = w; }
    else { o.material = o.userData.kept; o.remove(o.userData.wire); o.userData.wire.geometry.dispose(); delete o.userData.wire; delete o.userData.kept; }
  }
}
// The black shadow: every material swapped for flat black, cut-outs kept, on white with no ground.
const flat = new Map();
function black(m) {
  if (!flat.has(m)) flat.set(m, new THREE.MeshBasicMaterial({ color: "#000", map: m.alphaTest ? m.map : null, alphaMap: m.alphaMap, alphaTest: m.alphaTest, side: m.side }));
  return flat.get(m);
}
function inBlack(which, render) {
  const kept = meshesOf(models[which]).map((o) => [o, o.material]);
  for (const [o, m] of kept) o.material = Array.isArray(m) ? m.map(black) : black(m);
  ground.visible = false; scene.background = new THREE.Color("#fff");
  render();
  for (const [o, m] of kept) o.material = m;
  ground.visible = true; scene.background = BG;
}
// how: 0 textured, 1 wireframe, 2 black shadow
function draw(which, view, size, how) {
  show(which);
  const [turn, up] = Array.isArray(view) ? view : VIEWS[view];
  aim(turn, up, fit(30), 30, size, size);
  if (how === 2) { inBlack(which, () => renderer.render(scene, camera)); solid(); return; }
  ground.visible = up > 0;
  if (how === 1) wire(which, true);
  renderer.render(scene, camera); solid();
  if (how === 1) wire(which, false);
  ground.visible = true;
}

const cap = (s) => s[0].toUpperCase() + s.slice(1);
const label = (k) => (k.startsWith("old: ") ? k.slice(5) : /^(damage|shared): /.test(k) ? cap(k.slice(8)) : k.startsWith("clean: ") ? `${cap(k.slice(7))}, no wear` : cap(k));
// Every model in a column, every view in a row: textured, as wireframe and as a black shadow.
function sheet(size = 400, which = main(), rows = [["hero", 0], ["hero", 1], ["hero", 2], ["back", 0], ["top", 0], ["top", 1], ["below", 0]], title = (k) => `${label(k)}: ${count(k).triangles}`) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), head = 44;
  c.width = size * which.length; c.height = size * rows.length + head;
  g.fillStyle = "#1b1b1b"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#eee"; g.font = "18px system-ui";
  which.forEach((k, i) => g.fillText(title(k), size * i + 12, 29));
  rows.forEach(([v, w], j) => which.forEach((k, i) => { draw(k, v, size, w); g.drawImage(renderer.domElement, size * i, head + size * j); }));
  return c.toDataURL("image/png");
}
// The lowest step beside itself with each kind of damage: textured, wireframe, two black shadows and the back.
// set: "damage" for damage with a texture of its own, "shared" for damage from the shared sheet.
function damage(size = 360, set = "damage") {
  const which = set === "shared" ? shares() : kinds();
  if (!which.length || !models.lowest) return null;
  const base = count("lowest").triangles, plus = (k) => { const d = count(k).triangles - base; return k === "lowest" ? "" : ` (${d < 0 ? "" : "+"}${d})`; };
  return sheet(size, ["lowest", ...which], [["hero", 0], ["hero", 1], ["hero", 2], [[0, 10], 2], ["back", 0], ["top", 0]], (k) => `${label(k)}: ${count(k).triangles}${plus(k)}`);
}
// One model at each age it offers, clean to oldest: textured, from the front, the back, above and below.
function aged(size = 400) {
  const which = ages();
  return which.length ? sheet(size, which, [["hero", 0], ["back", 0], ["top", 0], ["below", 0]], (k) => label(k)) : null;
}
// Both ways of doing each kind of damage, one above the other: its own texture, then the shared sheet.
function versus(size = 400) {
  const names = [...new Set([...kinds(), ...shares()].map((k) => k.slice(8)))];
  if (!shares().length) return null;
  const base = count("lowest").triangles, plus = (k) => { if (!models[k]) return "none"; const d = count(k).triangles - base; return `${d < 0 ? "" : "+"}${d}`; };
  const rows = [["damage", "hero", 0], ["shared", "hero", 0], ["shared", "hero", 1], ["damage", "back", 0], ["shared", "back", 0]];
  const c = document.createElement("canvas"), g = c.getContext("2d"), head = 44;
  c.width = size * names.length; c.height = size * rows.length + head;
  g.fillStyle = "#1b1b1b"; g.fillRect(0, 0, c.width, c.height); g.font = "18px system-ui";
  names.forEach((n, i) => { g.fillStyle = "#eee"; g.fillText(`${cap(n)}: own texture ${plus(`damage: ${n}`)}, shared sheet ${plus(`shared: ${n}`)}`, size * i + 12, 29);
    rows.forEach(([set, v, w], j) => { const k = `${set}: ${n}`; if (!models[k]) return; draw(k, v, size, w); g.drawImage(renderer.domElement, size * i, head + size * j);
      g.fillStyle = "#111"; g.fillText(set === "damage" ? "own texture" : "shared sheet", size * i + 12, head + size * j + size - 14); }); });
  return c.toDataURL("image/png");
}
// The textures a damaged model carries that the lowest step and the shared sheet don't already hold. Told by what is
// drawn in them, not by which object they are, because every make() draws its textures afresh.
const hashes = new WeakMap(), scratch = document.createElement("canvas");
function hash(img) {
  if (!hashes.has(img)) {
    scratch.width = img.width; scratch.height = img.height;
    const x = scratch.getContext("2d", { willReadFrequently: true }); x.clearRect(0, 0, img.width, img.height); x.drawImage(img, 0, 0);
    const d = new Uint32Array(x.getImageData(0, 0, img.width, img.height).data.buffer); let h = 2166136261;
    for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619);
    hashes.set(img, `${img.width}x${img.height}:${h >>> 0}`);
  }
  return hashes.get(img);
}
function images(which) {
  const out = new Map();
  for (const o of meshesOf(models[which])) for (const m of matsOf(o)) for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap", "alphaMap", "bumpMap"]) { const i = m[k]?.image; if (i) out.set(i, k); }
  return out;
}
function newTextures(which) {
  const known = new Set([hash(damageSheet.canvas()), ...[...images("lowest").keys()].map(hash)]), seen = new Set(), list = [];
  let pixels = 0, usesSheet = false;
  for (const [img, slot] of images(which)) { const h = hash(img); if (h === hash(damageSheet.canvas())) usesSheet = true; if (known.has(h) || seen.has(h)) continue; seen.add(h); list.push(`${slot} ${img.width}x${img.height}`); pixels += img.width * img.height; }
  return { list, pixels, usesSheet, draws: count(which).draws - count("lowest").draws, materials: count(which).materials - count("lowest").materials };
}
// The shared damage sheet itself, on a chequered ground so the see-through parts show.
function sheetPicture() {
  const s = damageSheet.canvas(), c = document.createElement("canvas"), g = c.getContext("2d"); c.width = c.height = s.width;
  for (let y = 0; y < s.height; y += 32) for (let x = 0; x < s.width; x += 32) { g.fillStyle = (x + y) % 64 ? "#6f8f9f" : "#8fb0bf"; g.fillRect(x, y, 32, 32); }
  g.drawImage(s, 0, 0); g.font = "15px system-ui";
  for (const [name, [col, row, kind]] of Object.entries(damageSheet.PATCHES)) { g.fillStyle = "rgba(0,0,0,0.7)"; g.fillRect(col * 256, row * 256, g.measureText(`${name} (${kind})`).width + 12, 22); g.fillStyle = "#fff"; g.fillText(`${name} (${kind})`, col * 256 + 6, row * 256 + 16); }
  return c.toDataURL("image/png");
}
// Each step with its wear above, and without it below.
function clean(size = 400) {
  const which = steps().filter((k) => models[`clean: ${k}`]);
  if (!which.length) return null;
  const c = document.createElement("canvas"), g = c.getContext("2d"), head = 44;
  c.width = size * which.length; c.height = size * 2 + head;
  g.fillStyle = "#1b1b1b"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#eee"; g.font = "18px system-ui";
  which.forEach((k, i) => { g.fillText(`${label(k)}: with wear above, without below`, size * i + 12, 29);
    [k, `clean: ${k}`].forEach((m, j) => { draw(m, "hero", size, 0); g.drawImage(renderer.domElement, size * i, head + size * j); }); });
  return c.toDataURL("image/png");
}
// The black shadow check: each model in a row, old ones first, turned through eight views a little above level.
function shadows(size = 300) {
  const which = main(), turns = [0, 45, 90, 135, 180, 225, 270, 315];
  const c = document.createElement("canvas"), g = c.getContext("2d"), head = 30;
  c.width = size * turns.length; c.height = (size + head) * which.length;
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#000"; g.font = "16px system-ui";
  which.forEach((k, j) => {
    g.fillText(`${label(k)}: ${count(k).triangles}`, 10, (size + head) * j + 20);
    turns.forEach((turn, i) => { draw(k, [turn, 10], size, 2); g.drawImage(renderer.domElement, size * i, (size + head) * j + head); });
  });
  return c.toDataURL("image/png");
}
// The judging distance at full scale: a 1920 by 1080 frame, 40 degrees, cropped. Two angles, every model side by side.
// around() is the same from the front, the side and above. far() is every step at ten times the distance, each pixel
// drawn eight times as big, so what is left of a model out there can be read.
let W = 1920, H = 1080, FOV = 40;
function roomFor(dist) {
  const half = (540 * Math.tan(Math.asin(Math.min(sphere.radius / dist, 0.85)))) / Math.tan(rad(20));
  H = Math.max(1080, 2 * Math.ceil(half * 1.04)); W = Math.max(1920, H);
  FOV = (2 * Math.atan((Math.tan(rad(20)) * H) / 1080) * 180) / Math.PI;
}
const around = (only) => near(only, [[0, 4], [90, 4], [35, 65]]);
const far = (only, angles) => near(only || steps(), angles, { away: FAR, zoom: 8, titles: !only });
function near(only, angles = [[35, 22], [215, 12]], { away = 1, zoom = 1, titles = false } = {}) {
  const dist = JUDGED_AT[cls] * away;
  roomFor(dist);   // same scale, but a big object isn't cut off
  const px = 540 / Math.tan(rad(20)) / dist, w = Math.round(Math.min(H, Math.max(away > 1 ? 12 : 360, sphere.radius * 2 * px * 1.12))), h = w, z = w * zoom;
  const which = only ? [].concat(only) : main(), c = document.createElement("canvas"), g = c.getContext("2d"), head = titles ? 48 : 0;
  c.width = z * which.length; c.height = z * angles.length + head;
  if (titles) { g.fillStyle = "#1b1b1b"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#eee"; g.font = "26px system-ui"; which.forEach((k, i) => g.fillText(`${label(k)}: ${count(k).triangles}`, z * i + 14, 33)); }
  g.imageSmoothingEnabled = false;
  angles.forEach(([turn, up], j) => which.forEach((k, i) => {
    show(k); aim(turn, up, dist, FOV, W, H); renderer.render(scene, camera); solid();
    g.drawImage(renderer.domElement, W / 2 - w / 2, H / 2 - h / 2, w, h, i * z, head + j * z, z, z);
  }));
  return c.toDataURL("image/png");
}

// ---------- Waste: triangles nobody can see, and flat faces cut into more triangles than they need ----------

// A triangle counts as never seen when under a hundredth of it ever shows: hidden faces leak a few pixels along shared edges.
const idTarget = new THREE.WebGLRenderTarget(1400, 1400);   // no smoothing, so every pixel names one triangle
function unseen(which) {
  const holder = new THREE.Group(), names = [], corners = [], list = meshesOf(models[which]);
  let id = 1;
  for (const o of list) {
    const from = id;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 3) { for (let k = 0; k < 3; k++) col.set([(id & 255) / 255, ((id >> 8) & 255) / 255, ((id >> 16) & 255) / 255], (i + k) * 3); corners[id] = { p: [0, 1, 2].map((k) => new V3().fromBufferAttribute(g.attributes.position, i + k).applyMatrix4(o.matrixWorld)), two: matsOf(o)[0].side === THREE.DoubleSide }; names[id++] = o.name || "unnamed"; }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const m = matsOf(o)[0];
    // Raw colour: a shader that writes the id as it is, with the material's own cutouts.
    const mat = new THREE.ShaderMaterial({ side: m.side, uniforms: { map: { value: m.alphaTest ? m.map : null }, cut: { value: m.alphaTest && m.map ? m.alphaTest : 0 } },
      vertexShader: "attribute vec3 color; varying vec3 c; varying vec2 u; void main(){ c = color; u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform sampler2D map; uniform float cut; varying vec3 c; varying vec2 u; void main(){ if (cut > 0.0 && texture2D(map, u).a < cut) discard; gl_FragColor = vec4(c, 1.0); }" });
    const mesh = new THREE.Mesh(g, mat); mesh.matrixAutoUpdate = false; mesh.matrix.copy(o.matrixWorld); mesh.matrixWorldNeedsUpdate = true; mesh.userData = { glass: m.transparent || m.transmission > 0, from, to: id }; holder.add(mesh);
  }
  const S = new THREE.Scene(); S.background = new THREE.Color(0, 0, 0); S.add(holder);
  const hits = new Float64Array(id), could = new Float64Array(id), px = new Uint8Array(1400 * 1400 * 4);
  for (const up of [-70, -40, -12, 12, 40, 70]) for (let turn = 7; turn < 360; turn += 30) {
    aim(turn, up, fit(30), 30, 1400, 1400);
    // Glass hides nothing: the solid parts are drawn without it, then each glass part in front of the solid ones alone.
    for (const glass of [null, ...holder.children.filter((m) => m.userData.glass)]) {
      for (const m of holder.children) m.visible = !m.userData.glass || m === glass;
      renderer.setRenderTarget(idTarget); renderer.clear(); renderer.render(S, camera);
      renderer.readRenderTargetPixels(idTarget, 0, 0, 1400, 1400, px);
      for (let i = 0; i < px.length; i += 4) { const k = px[i] | (px[i + 1] << 8) | (px[i + 2] << 16); if (k && k < id && (!glass || (k >= glass.userData.from && k < glass.userData.to))) hits[k]++; }
    }
    // What each triangle would cover with nothing in front of it
    for (let k = 1; k < id; k++) { const [a, b, c] = corners[k].p.map((p) => p.clone().project(camera)), s = ((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y)) * 0.5 * 700 * 700; could[k] += corners[k].two ? Math.abs(s) : Math.max(0, s); }
  }
  renderer.setRenderTarget(null);
  const by = {};
  let total = 0;
  for (let k = 1; k < id; k++) if (hits[k] < 0.01 * could[k]) { total++; by[names[k]] = (by[names[k]] || 0) + 1; }
  return { total, by };
}

function spareFlat(which) {
  const by = {}; let total = 0;
  for (const o of meshesOf(models[which])) {
    const g = o.geometry, P = g.attributes.position, idx = g.index ? [...g.index.array] : [...Array(P.count).keys()], ids = new Map(), pts = [];
    const weld = (i) => { const p = new V3().fromBufferAttribute(P, i), k = p.toArray().map((v) => Math.round(v * 2e4)).join(); if (!ids.has(k)) { ids.set(k, pts.length); pts.push(p); } return ids.get(k); };
    const tris = [];
    for (let i = 0; i < idx.length; i += 3) {
      const t = [weld(idx[i]), weld(idx[i + 1]), weld(idx[i + 2])], n = new V3().subVectors(pts[t[1]], pts[t[0]]).cross(new V3().subVectors(pts[t[2]], pts[t[0]]));
      if (n.length() > 1e-12) tris.push({ t, n: n.normalize() });
    }
    const edge = new Map();
    tris.forEach((T, i) => T.t.forEach((a, k) => { const b = T.t[(k + 1) % 3], key = a < b ? `${a},${b}` : `${b},${a}`; (edge.get(key) || edge.set(key, []).get(key)).push(i); }));
    const seen = new Set();
    for (let s = 0; s < tris.length; s++) {
      if (seen.has(s)) continue;
      const group = [s]; seen.add(s);
      for (let q = 0; q < group.length; q++) tris[group[q]].t.forEach((a, k) => { const b = tris[group[q]].t[(k + 1) % 3]; for (const j of edge.get(a < b ? `${a},${b}` : `${b},${a}`)) if (!seen.has(j) && tris[j].n.dot(tris[s].n) > 0.99999) { seen.add(j); group.push(j); } });
      if (group.length < 2) continue;
      const inside = new Set(group), next = new Map();
      let odd = false;
      for (const i of group) tris[i].t.forEach((a, k) => { const b = tris[i].t[(k + 1) % 3], n = edge.get(a < b ? `${a},${b}` : `${b},${a}`).filter((j) => inside.has(j)).length; if (n === 1) { if (next.has(a)) odd = true; next.set(a, b); } });
      if (odd) continue;
      let corners = 0, loops = 0; const left = new Set(next.keys());
      while (left.size) { loops++; const first = left.values().next().value; const ring = []; let a = first; do { ring.push(a); left.delete(a); a = next.get(a); } while (a !== first && a !== undefined && left.has(a));
        ring.forEach((p, i) => { const A = pts[ring.at(i - 1)], B = pts[p], C = pts[ring[(i + 1) % ring.length]]; if (new V3().subVectors(B, A).normalize().dot(new V3().subVectors(C, B).normalize()) < 0.99999) corners++; }); }
      const least = corners - 2 + 2 * (loops - 1), spare = group.length - least;
      if (spare > 0) { total += spare; by[o.name || "unnamed"] = (by[o.name || "unnamed"] || 0) + spare; }
    }
  }
  return { total, by };
}

async function glb(which) {
  models[which].visible = true;
  const bytes = new Uint8Array(await new GLTFExporter().parseAsync(models[which].children[0], { binary: true }));
  let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function one(which, view, size = 900, how = 0) { draw(which, view, size, how); return renderer.domElement.toDataURL("image/png"); }

window.stage = { which: main, steps, kinds, shares, ages, aged, open, count, sheet, damage, versus, newTextures, sheetPicture, clean, shadows, near, far, around, unseen, spareFlat, glb, one, ready: true };
