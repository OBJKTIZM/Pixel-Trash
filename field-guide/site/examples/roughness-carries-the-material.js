/* Roughness carries the material: one mug where only roughness changes, the same mug where only color changes,
   and one toolbox in a single flat color with roughness painted on. Nothing here is metallic. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { buildBox } from "../shapes.js";
import { aim, backdrop, contactPatch, disposeScene, el, fbm, makeBooth, makeTiles, noise, rng, smooth, sun } from "./lib/pilotb-booth.js";

const STEPS = [0.95, 0.65, 0.4, 0.2, 0.05];
const COLORS = [["#38383a", "Charcoal"], ["#7d3f2a", "Brick"], ["#cdbfa3", "Cream"], ["#2c5a47", "Green"], ["#22456e", "Blue"]];

/* A mug, 9.5 cm tall. Lathe body with a wall thickness, and a handle. */
const MUG = [[0, 0], [0.026, 0], [0.028, 0.001], [0.0295, 0.0035], [0.0345, 0.0085], [0.0385, 0.0148], [0.0415, 0.0215], [0.0436, 0.029], [0.0446, 0.036], [0.0448, 0.043], [0.0432, 0.058], [0.0405, 0.073], [0.0395, 0.085], [0.0405, 0.0925], [0.0401, 0.0942], [0.0391, 0.095], [0.0379, 0.0942], [0.0372, 0.0925], [0.0362, 0.085], [0.0375, 0.073], [0.041, 0.054], [0.0415, 0.04], [0.036, 0.018], [0.02, 0.0075], [0, 0.007]];
function makeMug(material) {
  const body = new THREE.Mesh(new THREE.LatheGeometry(MUG.map(([x, y]) => new THREE.Vector2(x, y)), 40), material);
  const path = new THREE.CatmullRomCurve3([[0.0385, 0.079], [0.052, 0.083], [0.066, 0.073], [0.069, 0.054], [0.063, 0.036], [0.053, 0.027], [0.041, 0.026]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
  const handle = new THREE.Mesh(new THREE.TubeGeometry(path, 22, 0.0058, 10), material);
  handle.scale.z = 1.45;
  const mug = new THREE.Group();
  mug.add(body, handle);
  mug.traverse((o) => { o.castShadow = o.receiveShadow = o.isMesh; });
  return mug;
}

/* A toolbox, 42 cm long. Every part is the same color. `part` roughness is used by the painted version only. */
const SIDE = 464, SHEET = 1024 + SIDE * 2;
function roughMap() {
  const c = document.createElement("canvas");
  c.width = SHEET; c.height = 384;       // the front is 1024 wide, with a side at each end
  const x = c.getContext("2d"), d = x.createImageData(SHEET, 384), r = rng(3);
  for (let j = 0; j < 384; j++) for (let i = 0; i < SHEET; i++) {
    const g = noise(i * 0.35, j * 0.35, 1), wear = smooth(0.5, 0.7, fbm(i * 0.009, j * 0.013, 2, 4));
    const v = 0.62 + 0.12 * g - 0.2 * wear, q = (j * SHEET + i) * 4;
    d.data[q] = d.data[q + 1] = d.data[q + 2] = v * 255; d.data[q + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  const tone = (v) => { const k = Math.round(v * 255); return `rgb(${k},${k},${k})`; };
  const scratch = () => { x.strokeStyle = tone(0.85); x.lineWidth = 1 + r() * 1.5; x.beginPath(); const a = r() * SHEET, b = r() * 384; x.moveTo(a, b); x.lineTo(a + (r() - 0.5) * 160, b + (r() - 0.5) * 50); x.stroke(); };
  for (let i = 0; i < 44; i++) scratch();
  x.translate(SIDE, 0);
  // Glossy tape, with a few dull wrinkles.
  x.save(); x.translate(806, 192); x.rotate(0.2); x.fillStyle = tone(0.12); x.fillRect(-52, -300, 104, 600);
  x.strokeStyle = tone(0.35); x.lineWidth = 2;
  for (let i = 0; i < 12; i++) { const y = -280 + r() * 560; x.beginPath(); x.moveTo(-52, y); x.lineTo(52, y + (r() - 0.5) * 60); x.stroke(); }
  x.restore();
  // Satin label with matte print.
  x.fillStyle = tone(0.3); x.beginPath(); x.roundRect(300, 170, 330, 150, 14); x.fill();
  x.fillStyle = tone(0.95); x.font = "800 70px Archivo, Arial, sans-serif"; x.textAlign = "center"; x.fillText("DORVEN", 465, 252);
  x.font = "600 30px Arial, sans-serif"; x.fillText("SITE BOX 42", 465, 296);
  // Wet runs from the lid.
  x.fillStyle = tone(0.03);
  for (const [a, w, l] of [[90, 26, 300], [128, 14, 210], [160, 36, 345], [205, 12, 150], [236, 20, 250]]) { x.beginPath(); x.roundRect(a, -30, w, l + 30, w / 2); x.fill(); x.beginPath(); x.arc(a + w / 2, l - w * 0.2, w * 0.68, 0, 7); x.fill(); }
  x.fillRect(80, 0, 190, 40);
  return c;
}
let roughCanvas = null;

function makeToolbox(material) {
  const box = new THREE.Group();
  const part = (size, at, rough, bevel = 0.004) => {
    const g = buildBox(null, { size, bevel, shading: "weighted" });
    const mesh = g.children[0];
    mesh.position.set(...at);
    mesh.material = material(rough);
    mesh.castShadow = mesh.receiveShadow = true;
    box.add(mesh);
    return mesh;
  };
  const front = part([0.42, 0.15, 0.19], [0, 0.083, 0], "map", 0.007);
  const { position: p } = front.geometry.attributes, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const n = front.geometry.attributes.normal.getX(i), across = p.getX(i) + (Math.abs(n) > 0.5 ? Math.sign(n) * (0.095 - p.getZ(i)) : 0); uv[i * 2] = ((across / 0.42 + 0.5) * 1024 + SIDE) / SHEET; uv[i * 2 + 1] = p.getY(i) / 0.15 + 0.5; }
  front.geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  part([0.43, 0.045, 0.2], [0, 0.183, 0], 0.55, 0.008);
  part([0.36, 0.008, 0.13], [0, 0.208, 0], 0.22, 0.003);                                           // smooth tray on the lid
  for (const s of [-1, 1]) {
    part([0.02, 0.055, 0.024], [s * 0.088, 0.235, 0], 0.35, 0.004);
    part([0.045, 0.06, 0.012], [s * 0.135, 0.168, 0.1], 0.06, 0.003);                              // latches
    part([0.033, 0.012, 0.018], [s * 0.135, 0.2, 0.1], 0.06, 0.003);
    for (const z of [-1, 1]) part([0.06, 0.016, 0.05], [s * 0.17, 0.008, z * 0.07], 1, 0.004);      // feet
  }
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0135, 0.2, 20), material(0.98));  // grip
  for (let i = 0; i < 7; i++) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0138, 0.0022, 8, 20), material(0.98)); ring.rotation.x = Math.PI / 2; ring.position.y = -0.054 + i * 0.018; bar.add(ring); }
  bar.rotation.z = Math.PI / 2;
  bar.position.y = 0.265;
  bar.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  box.add(bar);
  return box;
}

function makeSet(booth, object, size, span) {
  const scene = new THREE.Scene();
  scene.environment = booth.env;
  scene.environmentIntensity = 0.95;
  const light = sun(scene, { span, position: [-span * 1.6, span * 2.8, span * 2], intensity: 1.5, mapSize: 512 });
  scene.add(object, backdrop({ size: span * 0.7, color: 0x9a978f, back: -1.7 }), contactPatch(...size, 0.65));
  const home = light.position.clone();
  return { scene, object, light(angle) { scene.environmentRotation.y = angle; light.position.copy(home).applyAxisAngle(new THREE.Vector3(0, 1, 0), angle); } };
}

function makeMugTile(booth) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.5 });
  const set = makeSet(booth, makeMug(material), [0.125, 0.125], 0.12), camera = new THREE.PerspectiveCamera(22, 1, 0.01, 10);
  return { ...set, material, draw(canvas, look) {
    set.object.rotation.y = look.yaw - 0.35;
    set.light(look.angle);
    aim(camera, { target: [0, 0.046, 0], reach: 0.072, rise: 0.055, pitch: look.pitch }, canvas.width / canvas.height);
    booth.shoot(set.scene, camera, canvas);
  }, free() { disposeScene(set.scene); } };
}
// kind: "even", "painted" or "view" (roughness drawn as gray)
function makeBoxTile(booth, kind) {
  roughCanvas ??= roughMap();
  const tex = kind === "even" ? null : new THREE.CanvasTexture(roughCanvas);
  if (tex) tex.anisotropy = 8;
  const materials = [];
  const object = makeToolbox((rough) => {
    const isMap = rough === "map";
    const m = kind === "view"
      ? new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(...(isMap ? [1, 1, 1] : [rough, rough, rough]), THREE.SRGBColorSpace), map: null, toneMapped: false })
      : new THREE.MeshStandardMaterial({ roughness: kind === "even" ? 0.5 : isMap ? 1 : rough });
    if (kind === "painted" && isMap) m.roughnessMap = tex;
    if (kind === "view" && isMap) { tex.colorSpace = THREE.SRGBColorSpace; m.map = tex; }
    materials.push(m);
    return m;
  });
  const set = makeSet(booth, object, [0.52, 0.32], 0.36), camera = new THREE.PerspectiveCamera(22, 1, 0.01, 10);
  return { ...set, materials, kind, draw(canvas, look) {
    object.rotation.y = look.yaw - 0.62;
    set.light(look.angle);
    aim(camera, { target: [0, 0.125, 0], reach: 0.235, rise: 0.182, pitch: look.pitch }, canvas.width / canvas.height);
    booth.shoot(set.scene, camera, canvas);
  }, free() { tex?.dispose(); disposeScene(set.scene); } };
}

const STYLE = `.pb-rough{display:grid;gap:10px;border-radius:12px}
.pb-rough:focus-visible{outline:3px solid var(--blue);outline-offset:2px}
.pb-rough h3{font:400 14px/1.3 "IBM Plex Sans",sans-serif;margin:0}
.pb-rough .pb-row{display:grid;grid-template-columns:repeat(5,1fr);gap:8px;margin-top:5px}
.pb-rough .pb-row3{grid-template-columns:repeat(3,1fr)}
.pb-rough figure{margin:0;min-width:0}
:where(.pb-rough figure)>:where(:first-child:not(figcaption)){background:var(--g1);border-radius:10px;overflow:hidden}
.pb-rough canvas{display:block;width:100%;height:clamp(120px,16vh,200px)}
.pb-rough .pb-row3 canvas{height:clamp(180px,24vh,300px)}
.pb-rough figcaption{padding:8px 2px 0;font-size:13px;color:var(--faint)}
@media(max-width:700px){.pb-rough .pb-row{grid-template-columns:repeat(2,1fr)}.pb-rough .pb-row3{grid-template-columns:1fr}}`;

const lesson = {
  id: "roughness-carries-the-material",
  title: "Roughness carries the material",
  intro: "One mug with only its roughness changed, then only its color. Below, a toolbox in one flat color, with even and with painted roughness. Drag to turn.",
  look: "Say what each mug is made of, out loud, in both rows. Which row gave you more different answers? Then find the rubber, the tape, the label and the wet patch on the toolbox. Try a dark and a light color, and swing the light round. Nothing here is metallic and there are no normal maps, so real materials would differ more.",
  controls: [
    { key: "color", label: "Color of the top row and toolbox", type: "choice", value: COLORS[0][0], options: COLORS.slice(0, 4) },
    { key: "rough", label: "Roughness of the second row", type: "range", min: 0.05, max: 1, step: 0.05, value: 0.5, format: (v) => v.toFixed(2) },
    { key: "light", label: "Light angle", type: "range", min: -180, max: 180, step: 5, value: 0, format: (v) => `${v}°` },
  ],
  async body(root, { state }) {
    const booth = makeBooth(), look = { yaw: 0, pitch: 0.2, angle: 0 }, tiles = [];
    const wrap = el("div", { className: "pb-rough" });
    const row = (title, items, cls = "") => {
      const grid = el("div", { className: `pb-row ${cls}` });
      for (const it of items) { it.canvas = el("canvas"); it.cap = el("figcaption"); grid.append(el("figure", {}, it.canvas, it.cap)); tiles.push(it); }
      wrap.append(el("div", {}, el("h3", { textContent: title }), grid));
      return items;
    };
    const mugs = row("Only roughness changes", STEPS.map(() => makeMugTile(booth)));
    const tints = row("Only color changes", COLORS.map(() => makeMugTile(booth)));
    const boxes = row("One color, on one object", ["even", "painted", "view"].map((k) => makeBoxTile(booth, k)), "pb-row3");
    root.append(el("style", { textContent: STYLE }), wrap);
    const apply = () => {
      const name = COLORS.find(([c]) => c === state.color)[1];
      look.angle = state.light * Math.PI / 180;
      mugs.forEach((t, i) => { t.material.color.set(state.color); t.material.roughness = STEPS[i]; t.cap.textContent = `${name}, roughness ${STEPS[i].toFixed(2)}`; });
      tints.forEach((t, i) => { t.material.color.set(COLORS[i][0]); t.material.roughness = state.rough; t.cap.textContent = `${COLORS[i][1]}, roughness ${state.rough.toFixed(2)}`; });
      for (const t of boxes) if (t.kind !== "view") for (const m of t.materials) m.color.set(state.color);
      ["Roughness 0.50 everywhere", "Roughness painted on, 0.03 to 1.00", "The painted roughness: black is glossy, white is dull"].forEach((s, i) => { boxes[i].cap.textContent = s; });
    };
    apply();
    const run = makeTiles(wrap, tiles.map((t) => ({ canvas: t.canvas, draw: (c) => t.draw(c, look) })), {
      turn(dx, dy) { look.yaw += dx; look.pitch = THREE.MathUtils.clamp(look.pitch + dy, 0.02, 1); },
    });
    return { update() { apply(); run.schedule(); }, dispose() { run.dispose(); for (const t of tiles) t.free(); booth.free(); } };
  },
};

let still = null;
function makeStill() {
  const booth = makeBooth(), sheet = el("canvas", { width: 639, height: 400 }), x = sheet.getContext("2d"), look = { yaw: 0, pitch: 0.2, angle: 0 };
  const cell = el("canvas", { width: 213, height: 190 });
  [0.95, 0.4, 0.05].forEach((v, i) => { const t = makeMugTile(booth); t.material.color.set(COLORS[0][0]); t.material.roughness = v; t.draw(cell, look); x.drawImage(cell, i * 213, 0); t.free(); });
  const wide = el("canvas", { width: 639, height: 210 }), t = makeBoxTile(booth, "painted");
  for (const m of t.materials) m.color.set(COLORS[0][0]);
  t.draw(wide, look);
  x.drawImage(wide, 0, 190);
  t.free();
  booth.free();
  return sheet.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, still, lesson);
}
