// The stage: loads one model from any level, measures it, draws it the same way for every level, and exports it as GLB.
// Driven by shoot.mjs through window.stage. Open by hand with ?level=bare&object=traffic-cone to look around.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const sources = await (await fetch("sources.json")).json();
const JUDGED_AT = { tiny: 0.6, small: 0.6, medium: 2, large: 3 };   // metres, from the library's size classes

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

async function make(level, name) {
  const src = sources[name];
  if (!src) throw new Error(`no object named "${name}" in sources.json`);
  if (level === "bare") {
    const mod = await import(`/experiments/spec-weight/bare/${slug(name)}/model.js?${Date.now()}`);
    return { model: mod.default(), from: `bare/${slug(name)}/model.js` };
  }
  if (level === "card") {
    const c = src.card, mod = await import(`/pack/${c.path}`);
    const fn = c.key ? mod[c.export][c.key] : c.export ? mod[c.export] : mod.default;
    const made = fn();
    made.obj.position.y = made.groundY ?? 0;   // as the pack's library shows it: built pose, origin lifted by groundY
    return { model: new THREE.Group().add(made.obj), from: `${c.path}${c.export ? ` ${c.export}${c.key ? `["${c.key}"]` : ""}` : ""}`, lie: made.lie };
  }
  if (level === "full" || level === "full-damaged") {
    if (!src.full) throw new Error(`"${name}" has no library spec`);
    const dir = `/field-guide/probes/${src.full}`;
    const [spec, kit, P] = [await (await fetch(`${dir}/spec.json`)).json(), await import(`${dir}/build.js`), await import("/field-guide/probes/tools/probe.js")];
    const facts = spec.facts, variant = Object.keys(facts.variants || { only: {} })[0], state = P.resolve(facts, variant).states[0];
    const damage = level === "full-damaged" ? kit.damages?.[0] : undefined;   // the first damage the probe builds
    if (level === "full-damaged" && !damage) throw new Error(`the ${src.full} probe builds no damage`);
    return { model: kit.build(spec, { variant, state, damage }).group, from: `probes/${src.full}`, variant, state, damage };
  }
  throw new Error(`no level named "${level}"`);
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
  const box = new THREE.Box3().setFromObject(group), size = box.getSize(new THREE.Vector3());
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
  const box = new THREE.Box3().setFromObject(holder), c = box.getCenter(new THREE.Vector3());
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
  const box = new THREE.Box3().setFromObject(current), sphere = box.getBoundingSphere(new THREE.Sphere());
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

async function glb() {
  const buf = await new GLTFExporter().parseAsync(current, { binary: true });
  let s = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

window.stage = { load, shoot, glb, views: [...Object.keys(VIEWS), "near"], ready: true };

// By hand: ?level=card&object=traffic cone opens one model. Drag across the page to turn round it.
const q = new URLSearchParams(location.search);
if (q.get("object")) {
  await load({ level: q.get("level") || "bare", object: q.get("object") });
  const look = (x) => { VIEWS.hand = [35 + (x / innerWidth) * 360, 22]; draw("hand", innerWidth, innerHeight); };
  look(0);
  addEventListener("pointermove", (e) => e.buttons && look(e.clientX));
}
