/* Litter clusters: one scattered patch as one merged mesh, and the same items as separate meshes. */
import * as THREE from "three";
import { aim, el, makeBooth, sun } from "../../app/booth.js";
import { groundPatch, makeGround } from "../../examples/lib/b11-grounds.js";
import { buildMerged, buildSeparate, bytesOf, loadLitter, scatter } from "../../examples/lib/b11-litter.js";

const WIDE = 0.72, BACK = -0.36;
const START = { seed: 4, count: 90 };

// Road, gutter line and curb. The same for every view.
function street(size) {
  const g = new THREE.Group(), road = groundPatch(makeGround("asphalt", { size }), { width: 4, depth: 3 });
  road.position.z = 0.9;
  g.add(road);
  const cc = el("canvas", { width: 256, height: 256 }), q = cc.getContext("2d");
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
  const c = el("canvas", { width: 512, height: 128 }), x = c.getContext("2d");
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
  const c = el("canvas", { width: 1024, height: 512 }), map = new THREE.CanvasTexture(c), W = 1.8, D = 0.9;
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

async function studio() {
  const litter = await loadLitter(), booth = makeBooth(), scene = new THREE.Scene(), holder = new THREE.Group();
  scene.environment = booth.roomEnv;
  scene.environmentIntensity = 0.5;
  scene.background = new THREE.Color(0x8d9299);
  const light = sun(scene, { intensity: 3, position: [-1.3, 2.1, 1.5], span: 1, mapSize: 2048 });
  light.shadow.normalBias = 0.003; light.shadow.bias = -0.0004;
  const shade = shadeSheet();
  scene.add(street(512), shade, holder);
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
  };
  return api;
}
const frame = (camera, w, h, view) => aim(camera, { target: [0, 0.02, -0.1], reach: view.reach, rise: view.rise, pitch: view.pitch, yaw: view.yaw }, w / h);

const num = (v) => Math.round(v).toLocaleString("en-US"), clamp = THREE.MathUtils.clamp, calls = (n) => `${num(n)} draw call${n === 1 ? "" : "s"}`;

export default {
  title: "Litter clusters",
  intro: "Litter blown against a curb, as one merged mesh and as separate meshes. The lower row shows the same two again, with a new color for every draw call.",
  about: "Every separate object usually costs a draw call, so a hundred scraps can cost a hundred. Merging them into one patch brings that down to one. In exchange, a single scrap can't be picked up, hidden, or skipped when it is off screen, and every copy is stored again.",
  notes: "The separate meshes already share their shapes and one material here. Instancing would be a third way and isn't shown. Draw calls and triangles are the renderer's own counts with all of the litter in view, less the same scene without it.",
  tools: [
    { key: "reseed", label: "Reseed", type: "action" },
    { key: "count", label: "Items to place", type: "slider", min: 20, max: 160, step: 10, value: START.count },
  ],
  async start(state) {
    const s = await studio(), look = { yaw: -0.22, pitch: 0.62 };
    let seed = START.seed, merged, separate;
    const build = () => {
      s.set({ seed, count: state.count });
      frame(s.camera, 16, 10, { reach: 0.95, rise: 0.6, yaw: 0, pitch: 0.7 });      // everything in view, so nothing is skipped while counting
      merged = s.measure("merged"); separate = s.measure("separate");
    };
    build();
    const view = (label, which, of, more) => ({ label, lines: () => [more ? `${num(of().triangles)} triangles, ${num(of().bytes / 1024)} KB of shape data` : calls(of().calls)], draw(c) { s.show(which); frame(s.camera, c.width, c.height, { yaw: -look.yaw, pitch: look.pitch, reach: c.width / c.height < 1.2 ? 0.42 : 0.56, rise: 0.235 }); s.booth.shoot(s.scene, s.camera, c); } });
    const rows = () => [["Draw calls", num(merged.calls), num(separate.calls)], ["More draw calls for shadows", num(merged.shadow), num(separate.shadow)], ["Triangles", num(merged.triangles), num(separate.triangles)], ["Shape data stored", `${num(merged.bytes / 1024)} KB`, `${num(separate.bytes / 1024)} KB`]];
    return {
      look,
      // The curb has no back, so it stays behind the litter
      turn(dx, dy) { look.yaw = clamp(look.yaw + dx, -0.9, 0.9); look.pitch = clamp(look.pitch + dy, 0.15, 1.45); },
      groups: [
        { title: "As it looks", windows: [view("One merged mesh", "merged", () => merged, true), view("Separate meshes", "separate", () => separate, true)] },
        { title: "A new color for every draw call", windows: [view("One merged mesh", "mergedTint", () => merged), view("Separate meshes", "separateTint", () => separate)] },
      ],
      numbers: () => [["Items placed", num(s.places.length)], ["Kinds of item", num(new Set(s.places.map((q) => s.litter.kinds[q.kind].name)).size)], ["Textures", "one atlas"], ["Materials", "one"], ["Seed", num(seed)]],
      table: () => ({ head: ["Measured for the litter only, all of it in view", "One merged mesh", "Separate meshes"], rows: rows() }),
      update(key) { if (key === "reseed") seed = (seed % 999) + 1; build(); },
    };
  },
};
