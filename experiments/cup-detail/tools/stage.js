// The cup-detail stage: draws today's paper cup and the four rungs, alone or in a row, measures them and exports them.
// Copied from experiments/scout/tools/stage.js (2026-12-08) so the room, sun, ground and views match scout's pictures.
// Adds: a row of models side by side, a wireframe over the paint, and the ladder (?ladder): a slider between the rungs.
// Driven by shoot.mjs through window.stage.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { build, RUNGS } from "../model.js";

export const OBJECTS = ["today", "rung 1", "rung 2", "rung 3", "rung 4"];
const TODAY = "/field-guide/assets/extra/coffee-cup_01.glb"; // the library's paper cup as of 2026-12-08, read only
const JUDGED_AT = 0.6; // metres: the small class's judging distance
const GAP = 0.125;     // metres between cups in a row

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.append(renderer.domElement);

// The same room as scout: a soft environment, a sky light and one sun, on a neutral ground.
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

let current = null, info = null, wired = false;
const loader = new GLTFLoader();
let todayScene = null;

async function make(name) {
  if (name === "today") {
    todayScene ??= (await loader.loadAsync(TODAY)).scene;
    return todayScene.clone(true);
  }
  const rung = +name.replace("rung ", "");
  if (!RUNGS[rung]) throw new Error(`no object named "${name}"`);
  return build(rung);
}

function measure(group) {
  group.updateMatrixWorld(true);
  let triangles = 0, meshes = 0, draws = 0;
  const materials = new Set(), textures = new Map(), parts = {};
  group.traverse((o) => {
    if (!o.isMesh || !o.visible || o.userData.wire) return;
    meshes++;
    const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3;
    triangles += t;
    parts[o.name || `mesh ${meshes}`] = t;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    draws += Array.isArray(o.material) ? Math.max(g.groups.length, 1) : 1;
    for (const m of mats) {
      materials.add(m);
      for (const k of ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap", "alphaMap", "bumpMap"]) {
        const tx = m[k], img = tx?.image;
        if (img && !textures.has(img)) textures.set(img, { slot: k, size: [img.width, img.height] });
      }
    }
  });
  const box = new THREE.Box3().setFromObject(group), size = box.getSize(new THREE.Vector3());
  return {
    triangles: Math.round(triangles), parts, meshes, draws, materials: [...materials].map((m) => m.name || m.type),
    textures: [...textures.values()], sizeMm: size.toArray().map((v) => Math.round(v * 1000)),
  };
}

// Stands a model with its lowest point on the ground, centred on x.
function stand(model, x = 0) {
  const holder = new THREE.Group().add(model);
  const box = new THREE.Box3().setFromObject(holder), c = box.getCenter(new THREE.Vector3());
  model.position.sub(new THREE.Vector3(c.x - x, box.min.y, c.z));
  holder.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return holder;
}

function show(group) {
  if (current) scene.remove(current);
  scene.add((current = group));
  if (wired) wire(true);
}

async function load(object) {
  const model = await make(object);
  show(stand(model));
  info = { object, ...model.userData, ...measure(current) };
  return info;
}

// A row of models, left to right, the same distance apart.
async function row(objects = OBJECTS) {
  const group = new THREE.Group(), all = [];
  for (const [i, o] of objects.entries()) {
    const m = await make(o);
    group.add(stand(m, (i - (objects.length - 1) / 2) * GAP));
    all.push({ object: o, ...measure(m) });
  }
  show(group);
  info = { object: "row", row: all };
  return info;
}

// Black triangle edges over the paint, like a modeling program's wireframe.
const WIRE = new THREE.LineBasicMaterial({ color: "#111", transparent: true, opacity: 0.55 });
function wire(on) {
  wired = on;
  if (!current) return;
  const meshes = [];
  current.traverse((o) => o.isMesh && meshes.push(o));
  for (const m of meshes) {
    const old = m.children.find((c) => c.userData.wire);
    if (old) m.remove(old);
    for (const mat of [m.material].flat()) Object.assign(mat, { polygonOffset: on, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    if (on) {
      const w = new THREE.LineSegments(new THREE.WireframeGeometry(m.geometry), WIRE);
      w.userData.wire = true;
      m.add(w);
    }
  }
}

// Views: a turn about the model (0 = from the front, +Z) and a height above it, in degrees.
const VIEWS = { hero: [35, 22], back: [215, 22], top: [35, 62], low: [35, 4], lid: [0, 89] };

function aim(turn, up, dist, center, fov) {
  camera.fov = fov;
  const t = THREE.MathUtils.degToRad(turn), u = THREE.MathUtils.degToRad(up);
  camera.position.set(center.x + dist * Math.sin(t) * Math.cos(u), center.y + dist * Math.sin(u), center.z + dist * Math.cos(t) * Math.cos(u));
  camera.near = Math.max(dist / 1000, 0.001); camera.far = dist * 20;
  camera.lookAt(center);
  camera.updateProjectionMatrix();
}

function light(center, r) {
  // The sun comes from the front left and above, sized to the model, so every shadow falls the same way.
  sun.position.copy(center).add(new THREE.Vector3(-1, 1.6, 1.2).normalize().multiplyScalar(r * 6 + 1));
  sun.target.position.copy(center);
  const s = sun.shadow.camera, e = r * 2.5;
  Object.assign(s, { left: -e, right: e, top: e, bottom: -e, near: 0.01, far: r * 12 + 4 });
  s.updateProjectionMatrix();
}

function frame(width, height) {
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  const box = new THREE.Box3().setFromObject(current), sphere = box.getBoundingSphere(new THREE.Sphere());
  return { box, sphere, r: Math.max(sphere.radius, 0.02) };
}

function draw(view, width = 900, height = 900, near = false) {
  const { box, sphere, r } = frame(width, height);
  let [turn, up] = VIEWS[view];
  if (info?.object === "row") turn = turn - 23; // a row is seen nearly square on, so every cup shows
  // A row takes a long lens from far off, so the cups at its ends aren't made bigger by being nearer.
  const fov = near ? 40 : info?.object === "row" ? 12 : 30, half = THREE.MathUtils.degToRad(fov / 2);
  let dist;
  if (near) dist = JUDGED_AT;
  else if (info?.object === "row") {
    // Fit the row's width, not its bounding sphere, so a wide row isn't tiny.
    const size = box.getSize(new THREE.Vector3()), w = Math.max(size.x, size.z) / 2 + 0.02;
    const hfov = 2 * Math.atan(Math.tan(half) * camera.aspect);
    dist = Math.max(w / Math.tan(hfov / 2), (size.y * 0.75) / Math.tan(half));
  } else dist = (r / Math.sin(half)) * 1.08;
  if (view === "lid") {
    // Straight down onto the lid, close, front at the bottom: to read its lettering and marks.
    const top = new THREE.Vector3(sphere.center.x, box.max.y, sphere.center.z);
    aim(turn, up, 0.055 / Math.tan(half), top, fov);
    light(sphere.center, r);
    renderer.render(scene, camera);
    return renderer.domElement.toDataURL("image/png");
  }
  aim(turn, up, dist, sphere.center, fov);
  light(sphere.center, r);
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL("image/png");
}

// "near" is the judging distance, 0.6 m, at the probes' 40 degree view, cropped from a 1920 by 1080 frame:
// 480 by 360 for one model, the middle 1600 by 420 for a row. So a picture shows the model's real size on screen.
function shoot(view) {
  if (view === "hero-wire" || view === "top-wire") {
    wire(true);
    const url = draw(view.replace("-wire", ""), ...(info.object === "row" ? [1800, 560] : [900, 900]));
    wire(false);
    return url;
  }
  if (view !== "near") return draw(view, ...(info.object === "row" ? [1800, 560] : [900, 900]));
  draw("hero", 1920, 1080, true);
  const [w, h] = info.object === "row" ? [1600, 420] : [480, 360];
  const crop = document.createElement("canvas");
  crop.width = w; crop.height = h;
  crop.getContext("2d").drawImage(renderer.domElement, (1920 - w) / 2, (1080 - h) / 2, w, h, 0, 0, w, h);
  return crop.toDataURL("image/png");
}

// Every model alone at arm's length, cut to the same size and set side by side, each with its count under it:
// their real size on a 1080p screen, with no one nearer the camera than another.
async function lineup(objects = OBJECTS) {
  const W = 300, H = 400, out = document.createElement("canvas");
  out.width = W * objects.length; out.height = H;
  const g = out.getContext("2d");
  for (const [i, o] of objects.entries()) {
    const got = await load(o);
    draw("hero", 1920, 1080, true);
    g.drawImage(renderer.domElement, (1920 - W) / 2, (1080 - 360) / 2, W, 360, i * W, 0, W, 360);
    g.fillStyle = "#8f8b84"; g.fillRect(i * W, 360, W, 40);
    g.fillStyle = "#222"; g.font = "15px system-ui"; g.textAlign = "center";
    g.fillText(`${o === "today" ? "Today" : o.replace("rung", "Rung")} · ${got.triangles} triangles`, i * W + W / 2, 386);
  }
  return out.toDataURL("image/png");
}

async function glb() {
  const buf = await new GLTFExporter().parseAsync(current, { binary: true });
  let s = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

window.stage = { load, row, lineup, shoot, glb, wire, views: ["hero", "hero-wire", "back", "top", "top-wire", "low", "lid", "near"], ready: true };

// ---- The ladder, by hand: ?ladder. A slider from today's cup through the four rungs; drag to turn, wheel to come closer. ----
const q = new URLSearchParams(location.search);
if (q.has("ladder")) ladder();

async function ladder() {
  document.body.insertAdjacentHTML("beforeend", `
    <div id="ui">
      <input id="step" type="range" min="0" max="4" step="1" value="3" aria-label="Rung">
      <div id="ticks">${OBJECTS.map((o) => `<span>${o === "today" ? "Today" : o.replace("rung ", "")}</span>`).join("")}</div>
      <p id="what"></p>
      <label><input id="wire" type="checkbox"> Triangles</label>
      <label><input id="all" type="checkbox"> All side by side</label>
      <label><input id="near" type="checkbox"> At arm's length</label>
    </div>`);
  const $ = (id) => document.getElementById(id);
  let turn = 35, up = 22, zoom = 1;
  const render = () => {
    const { box, sphere, r } = frame(innerWidth, innerHeight);
    const all = $("all").checked, near = $("near").checked;
    // Side by side: square on and through a long lens, as in the row pictures, fitted to the window's width.
    const fov = near ? 40 : all ? 14 : 30, half = THREE.MathUtils.degToRad(fov / 2);
    let dist = near ? JUDGED_AT : (r / Math.sin(half)) * 1.15 * zoom;
    if (all && !near) {
      const w = box.getSize(new THREE.Vector3()).x / 2 + 0.03, hfov = 2 * Math.atan(Math.tan(half) * camera.aspect);
      dist = Math.max(w / Math.tan(hfov / 2), 0.09 / Math.tan(half)) * zoom;
    }
    aim(all ? turn - 23 : turn, up, dist, sphere.center, fov);
    light(sphere.center, r);
    renderer.render(scene, camera);
  };
  const pick = async () => {
    const all = $("all").checked, o = OBJECTS[+$("step").value];
    const got = all ? await row() : await load(o);
    wire($("wire").checked);
    const one = (x) => {
      if (all) return `${x.object === "today" ? "Today" : x.object.replace("rung", "Rung")}: ${x.triangles} triangles`;
      const r = x.object === "today" ? null : RUNGS[+x.object.replace("rung ", "")];
      const parts = Object.entries(x.parts).map(([k, v]) => `${k} ${v}`).join(", ");
      return `<b>${x.object === "today" ? "Today's cup" : `Rung ${x.object.replace("rung ", "")}: ${r.name}`}</b> · ${x.triangles} triangles` +
        (r ? ` · ${r.sides} sides` : "") + ` · ${x.textures.length ? "512 texture" : "no texture"}<br><small>${parts}</small>`;
    };
    $("what").innerHTML = all ? got.row.map(one).join(" · ") : one(got);
    $("step").disabled = all;
    render();
  };
  for (const id of ["step", "all"]) $(id).addEventListener("input", pick);
  $("wire").addEventListener("input", () => { wire($("wire").checked); render(); });
  $("near").addEventListener("input", render);
  renderer.domElement.addEventListener("pointermove", (e) => {
    if (!e.buttons) return;
    turn -= e.movementX * 0.4; up = Math.min(85, Math.max(-10, up + e.movementY * 0.3));
    render();
  });
  renderer.domElement.addEventListener("wheel", (e) => { e.preventDefault(); zoom = Math.min(3, Math.max(0.3, zoom * (1 + e.deltaY * 0.001))); render(); }, { passive: false });
  addEventListener("resize", render);
  await pick();
}
