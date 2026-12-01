/* Litter clusters: one scattered patch as one merged mesh, and the same items as separate meshes. */
import * as THREE from "three";
import { make, mountCard } from "../lesson.js";
import { aim, disposeScene, makeBooth, makeTiles, sun } from "./lib/pilotb-booth.js";
import { groundPatch, makeGround } from "./lib/b11-grounds.js";
import { buildMerged, buildSeparate, bytesOf, loadLitter, scatter } from "./lib/b11-litter.js";

const WIDE = 0.72, BACK = -0.36;
const START = { seed: 4, count: 90 };

// Road, gutter line and curb. The same for every view.
function street(size) {
  const g = new THREE.Group(), road = groundPatch(makeGround("asphalt", { size }), { width: 4, depth: 3 });
  road.position.z = 0.9;
  g.add(road);
  const cc = make("canvas", { width: 256, height: 256 }), q = cc.getContext("2d");
  let n = 9; const roll = () => (n = (n * 16807) % 2147483647) / 2147483647;
  q.fillStyle = "#918d85"; q.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) { const t = roll() > 0.5 ? "40,36,30" : "205,200,190"; q.fillStyle = `rgba(${t},${roll() * 0.28})`; const z = 0.5 + roll() * 2; q.fillRect(roll() * 256, roll() * 256, z, z); }
  const concrete = new THREE.CanvasTexture(cc); concrete.colorSpace = THREE.SRGBColorSpace; concrete.wrapS = concrete.wrapT = THREE.RepeatWrapping; concrete.repeat.set(3, 3); concrete.anisotropy = 8;
  // Kerb stones with a worn top edge
  const shape = new THREE.Shape([[0, 0], [0.012, 0.1], [0.02, 0.114], [0.034, 0.12], [1.6, 0.14], [1.6, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
  for (let i = -3; i <= 3; i++) {
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.597, bevelEnabled: false });
    geo.rotateY(Math.PI / 2);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: concrete, color: 0xb4b0a8, roughness: 0.95 }));
    m.position.set(i * 0.6 - 0.298, (i % 2) * 0.003, BACK - 0.012);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }
  // Grit gathers where the road meets the curb
  const c = make("canvas", { width: 512, height: 128 }), x = c.getContext("2d");
  let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5200; i++) { const y = rnd() ** 2.6 * 128, t = 60 + rnd() * 70; x.fillStyle = `rgba(${t + 12},${t},${t - 16},${0.25 + rnd() * 0.6})`; const q = 0.6 + rnd() * 1.6; x.fillRect(rnd() * 512, y, q, q); }
  const shade = x.createLinearGradient(0, 0, 0, 40); shade.addColorStop(0, "rgba(14,11,8,.75)"); shade.addColorStop(1, "rgba(14,11,8,0)"); x.globalCompositeOperation = "source-over"; x.fillStyle = shade; x.fillRect(0, 0, 512, 40);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = 4; t.anisotropy = 8;
  const grit = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.26).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 1 }));
  grit.position.set(0, 0.0012, BACK + 0.13); grit.receiveShadow = true;
  g.add(grit);
  return g;
}
// Soft shade under every item: one sheet on the ground, redrawn with each scatter.
function shadeSheet() {
  const c = make("canvas", { width: 1024, height: 512 }), map = new THREE.CanvasTexture(c), W = 1.8, D = 0.9;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
  mesh.position.set(0, 0.0016, BACK + D / 2);
  mesh.draw = (places, kinds) => {
    const x = c.getContext("2d"), k = 1024 / W;
    x.clearRect(0, 0, 1024, 512);
    const g = x.createRadialGradient(0, 0, 0.25, 0, 0, 1);
    g.addColorStop(0, "rgba(6,5,4,.62)"); g.addColorStop(0.6, "rgba(6,5,4,.32)"); g.addColorStop(1, "rgba(6,5,4,0)");
    x.fillStyle = g;
    for (const p of places) {
      const { max } = kinds[p.kind].g.boundingBox;      // an oval the size of the item, turned with it
      x.save();
      x.translate((p.x + W / 2) * k, (p.z - BACK) * k); x.rotate(-p.yaw); x.scale((max.x * 1.25 + 0.004) * k, (max.z * 1.25 + 0.004) * k);
      x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill();
      x.restore();
    }
    map.needsUpdate = true;
  };
  return mesh;
}

async function studio(size = 512) {
  const litter = await loadLitter(), booth = makeBooth(), scene = new THREE.Scene(), holder = new THREE.Group();
  scene.environment = booth.roomEnv;
  scene.environmentIntensity = 0.5;
  scene.background = new THREE.Color(0x8d9299);
  const light = sun(scene, { intensity: 3, position: [-1.3, 2.1, 1.5], span: 1, mapSize: 2048 });
  light.shadow.normalBias = 0.003; light.shadow.bias = -0.0004;
  const shade = shadeSheet();
  scene.add(street(size), shade, holder);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 20);
  let groups = {}, tints = [];
  const tint = (i) => { const m = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL((i * 0.618) % 1, 0.75, 0.5), roughness: 0.8, side: THREE.DoubleSide }); tints.push(m); return m; };
  const api = {
    booth, scene, camera, holder, litter,
    set({ seed, count }) {
      for (const g of [groups.merged, groups.mergedTint]) g?.traverse((o) => o.isMesh && o.geometry.dispose());
      for (const m of tints) m.dispose();
      tints = [];
      const places = scatter(litter.kinds, { seed, count, wide: WIDE, back: BACK });
      shade.draw(places, litter.kinds);
      groups = { merged: buildMerged(litter, places), separate: buildSeparate(litter, places), mergedTint: buildMerged(litter, places, tint), separateTint: buildSeparate(litter, places, tint) };
      for (const [k, g] of Object.entries(groups)) { g.visible = false; holder.add(g); }
      holder.children.filter((g) => !Object.values(groups).includes(g)).forEach((g) => holder.remove(g));
      api.places = places;
    },
    show(which) { for (const [k, g] of Object.entries(groups)) g.visible = k === which; },
    // Counts what the renderer was asked to draw, less the same scene with no litter.
    measure(which) {
      const { renderer } = booth, count = () => { renderer.info.reset(); renderer.render(scene, camera); return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }; };
      renderer.info.autoReset = false;
      const both = (w) => { api.show(w); renderer.shadowMap.autoUpdate = true; const all = count(); renderer.shadowMap.autoUpdate = false; const color = count(); renderer.shadowMap.autoUpdate = true; return { all, color }; };
      const empty = both(null), full = both(which);
      renderer.info.autoReset = true;
      const less = (k, part) => full[part][k] - empty[part][k];
      return { calls: less("calls", "color"), shadow: less("calls", "all") - less("calls", "color"), triangles: less("triangles", "color"), bytes: bytesOf(groups[which]) };
    },
    free() {
      for (const g of Object.values(groups)) g.traverse((o) => o.isMesh && o.geometry.dispose());      // shapes are kept and sent again next time
      for (const m of tints) m.dispose();
      const { map, roughnessMap } = litter.material;
      map.dispose(); roughnessMap.dispose(); litter.material.dispose();
      holder.clear(); disposeScene(scene); booth.free();
    },
  };
  return api;
}
const look = (camera, w, h, view) => aim(camera, { target: [view.x ?? 0, 0.02, -0.16], reach: view.reach, rise: view.rise, pitch: view.pitch, yaw: view.yaw }, w / h);

async function body(el) {
  const s = await studio(), view = { yaw: 0.22, pitch: 0.62, reach: 0.5, rise: 0.2 };
  let state = { ...START };
  const main = make("canvas"), a = make("canvas"), b = make("canvas");
  main.style.cssText = "display:block;width:100%;height:clamp(200px,min(66vh,64vw),830px);border-radius:10px";
  for (const c of [a, b]) c.style.cssText = "display:block;width:100%;height:clamp(110px,calc(27vh - 32px),230px);border-radius:8px";
  const capA = make("div"), capB = make("div");
  for (const c of [capA, capB]) c.style.cssText = "font-size:14px;color:var(--ink);font-weight:400;margin:4px 0 8px";
  const side = make("div", {}, a, capA, b, capB), row = make("div");
  row.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:10px";
  const left = make("div", {}, main);
  row.append(left, side);
  const wide = () => { const w = el.clientWidth > 700; row.style.gridTemplateColumns = w ? "2.35fr 1fr" : "1fr"; };
  const watch = new ResizeObserver(wide);
  watch.observe(el);
  wide();
  const scroll = make("div", { className: "pt-scroll" });
  el.append(row, scroll);

  const shoot = (which, c) => { s.show(which); look(s.camera, c.width, c.height, c === main ? view : { ...view, reach: 0.56, rise: 0.26 }); s.booth.shoot(s.scene, s.camera, c); };
  const tiles = makeTiles(row, [
    { canvas: main, draw: (c) => shoot("merged", c) },
    { canvas: a, draw: (c) => shoot("mergedTint", c) },
    { canvas: b, draw: (c) => shoot("separateTint", c) },
  ], { turn(dx, dy) { view.yaw = Math.max(-0.9, Math.min(0.9, view.yaw - dx)); view.pitch = Math.max(0.15, Math.min(1.45, view.pitch + dy)); }, label: "Litter patch. Drag, or use the arrow keys, to look from another side." });
  const num = (v) => Math.round(v).toLocaleString("en-US");
  const refresh = () => {
    s.set(state);
    look(s.camera, 16, 10, { ...view, reach: 0.95, rise: 0.6, yaw: 0, pitch: 0.7 });      // everything in view, so nothing is skipped while counting
    const m = s.measure("merged"), p = s.measure("separate");
    capA.textContent = `One mesh: ${m.calls} draw call`;
    capB.textContent = `Separate: ${p.calls} draw calls`;
    const table = make("table", { className: "pt-table" });
    table.createTHead().append(make("tr", {}, ...["Measured for the litter only, all of it in view", "One merged mesh", "Separate meshes"].map((t, i) => make("th", { textContent: t, scope: "col", className: i ? "num" : "" }))));
    const rows = table.createTBody();
    for (const [name, x, y] of [["Draw calls", m.calls, p.calls], ["More draw calls for shadows", m.shadow, p.shadow], ["Triangles", m.triangles, p.triangles], ["Shape data stored", `${num(m.bytes / 1024)} KB`, `${num(p.bytes / 1024)} KB`]])
      rows.append(make("tr", {}, make("th", { textContent: name, scope: "row" }), ...[x, y].map((v) => make("td", { className: "num", textContent: typeof v === "number" ? num(v) : v }))));
    for (const c of table.querySelectorAll("th,td")) c.style.padding = "4px 10px";
    scroll.replaceChildren(table);
    const kinds = new Set(s.places.map((q) => s.litter.kinds[q.kind].name));
    scroll.append(make("p", { textContent: `${s.places.length} items placed, seed ${state.seed}. ${kinds.size} kinds of item, one texture atlas, one material.` }));
    tiles.schedule();
  };
  refresh();
  return {
    update(st, key) { if (key === "reseed") state = { ...state, seed: (state.seed % 999) + 1 }; state.count = st.count; refresh(); },
    dispose() { watch.disconnect(); tiles.dispose(); s.free(); },
  };
}

const lesson = {
  id: "litter-clusters",
  title: "Litter clusters",
  intro: "Litter blown against a curb. The large view is one merged mesh. The small views show the same patch twice, with a new color for every draw call: merged, then as separate meshes.",
  look: "Reseed it a few times and add items. Which numbers stay the same between the two, and which grow? Then think about what the merged patch gives up: one item can't be picked up, hidden or skipped when it is off screen, and every copy is stored again. Where in a scene would that matter? The separate meshes already share their shapes and one material here. Instancing would be a third way and isn't shown.",
  controls: [
    { key: "reseed", label: "Reseed", type: "action" },
    { key: "count", label: "Items to place", type: "range", min: 20, max: 160, step: 10, value: START.count },
  ],
  body,
};

async function picture() {
  const s = await studio(192), c = make("canvas", { width: 640, height: 400 });
  s.set({ seed: START.seed, count: START.count });
  s.show("merged");
  look(s.camera, 640, 400, { yaw: 0.22, pitch: 0.62, reach: 0.42, rise: 0.2 });
  s.booth.shoot(s.scene, s.camera, c);
  const url = c.toDataURL("image/png");
  s.free();
  return url;
}
let still = null;
export async function mount(stage) {
  still ??= picture();
  mountCard(stage, await still, lesson);
}
