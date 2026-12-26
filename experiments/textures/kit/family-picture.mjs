// Draws the thirteen knives together from straight above, all at one scale.
//   node experiments/textures/kit/family-picture.mjs              models/knife-family.png (age 1) and models/knife-family-ages.png (three ages)
//   node experiments/textures/kit/family-picture.mjs --beside     models/knife-family-beside.png: each beside the version made by hand or by the scout
import { open } from "../tools/headless.mjs";
import { readFileSync, writeFileSync } from "node:fs";
const KNIVES = ["machete", "cleaver", "kitchen knife", "bread knife", "hunting knife", "table knife", "steak knife", "putty knife", "paring knife", "plastic knife", "utility knife", "snap-off cutter", "pocket knife"];
const here = (p) => new URL(`../${p}`, import.meta.url), sources = JSON.parse(readFileSync(here("sources.json"))), mine = (n) => `/experiments/textures/${n.replaceAll(" ", "-")}/model.js`;
const s = await open("/experiments/tiers/tools/stage.html?root=textures", "window.stage?.ready");
// cells: [{ path, opts, name, span }], an empty one for a gap, drawn in columns, each cell w x h mm, at so many dots to a millimetre.
const draw = async (cells, columns, [w, h], dots, heads = []) => (await s.evaluate(`(async (cells, columns, w, h, dots, heads) => {
  const THREE = await import("three"), { RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js"), top = heads.length ? 46 : 0;
  const W = columns * w * dots, H = Math.ceil(cells.length / columns) * h * dots, R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene();
  R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; scene.background = new THREE.Color("#8f8b84");
  scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.6; scene.add(new THREE.HemisphereLight("#ffffff", "#6b6358", 0.5));
  const X = W / dots / 1000, Z = H / dots / 1000, sun = new THREE.DirectionalLight("#fff4e6", 1.8); sun.position.set(-1, 1.6, 1.2).multiplyScalar(3); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004;
  const e = Math.max(X, Z); Object.assign(sun.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: 0.1, far: 12 }); scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#8f8b84", roughness: 0.95 })); ground.receiveShadow = true; scene.add(ground);
  for (const [i, c] of cells.entries()) { if (!c.path) continue; if (window.reseed) reseed(); const m = await import(c.path), g = (m.default || m.make)("lowest", c.opts || {}), hold = new THREE.Group(); hold.add(g);
    hold.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(hold, true), k = b.getCenter(new THREE.Vector3()); hold.position.set((i % columns + (c.span || 1) / 2) * w / 1000 - X / 2 - k.x, -b.min.y, (Math.floor(i / columns) + 0.55) * h / 1000 - Z / 2 - k.z);
    hold.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); scene.add(hold); }
  const cam = new THREE.OrthographicCamera(-X / 2, X / 2, Z / 2, -Z / 2, 0.01, 10); cam.position.set(0, 4, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); R.render(scene, cam);
  const out = document.createElement("canvas"); out.width = W; out.height = H + top; const g = out.getContext("2d"); g.fillStyle = "#1b1b1b"; g.fillRect(0, 0, W, H + top); g.drawImage(R.domElement, 0, top);
  g.font = "24px system-ui"; g.fillStyle = "#eee"; heads.forEach((t, i) => g.fillText(t, i * w * dots + 16, 31)); g.fillStyle = "#1b1b1b"; cells.forEach((c, i) => c.name && g.fillText(c.name, (i % columns) * w * dots + 16, top + Math.floor(i / columns) * h * dots + 30));
  R.dispose(); return out.toDataURL("image/png");
})(${[cells, columns, w, h, dots, heads].map((v) => JSON.stringify(v)).join(", ")})`)).split(",")[1];
const save = (name, png) => { writeFileSync(here(`models/${name}.png`), Buffer.from(png, "base64")); console.log(`models/${name}.png`); }, title = (n) => n[0].toUpperCase() + n.slice(1);
try {
  if (process.argv.includes("--beside")) save("knife-family-beside", await draw(KNIVES.flatMap((n) => [{ path: sources[n].old[0].module, name: `${title(n)}: ${sources[n].old[0].name.toLowerCase()}` }, { path: mine(n), name: "Kit" }]), 2, [620, 150], 2));
  else {
    save("knife-family", await draw(KNIVES.flatMap((n, i) => (i ? [{ path: mine(n), name: title(n) }] : [{ path: mine(n), name: title(n), span: 2 }, {}])), 5, [350, 170], 1.7));
    save("knife-family-ages", await draw(KNIVES.flatMap((n) => [0, 0.5, 1].map((age) => ({ path: mine(n), opts: { age }, name: age ? "" : title(n) }))), 3, [620, 150], 1.6, ["New", "Half its age", "Full age"]));
  }
} finally { s.stop(); }
process.exit(0);
