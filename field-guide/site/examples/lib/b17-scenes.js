/* Three sets posed as scenes for the themed sets card: a gas station at night, a motel room and a beach at the end of the day.
   Each builder returns { scene, look(camera, aspect), items: [{ id, name, object, facts, count, at }], scenery, free() }.
   Items are the set. Scenery (walls, pump, bed) is built here only to stage them. Sizes are real sizes in metres. */
import * as THREE from "three";
import { Paint, lathe, plain, tube } from "./b04-kit.js";
import { ITEMS as PARTS, part } from "./b04-parts.js";
import { TILE, groundMaterial, makeGround } from "./b11-grounds.js";
import { bucket } from "./b13-sockets.js";
import { PRESETS, buildCan } from "./pilota-can.js";
import { contactPatch, disposeScene, fbm, rng } from "./pilotb-booth.js";
import { UP } from "./b15-lineup.js";
import { loadFinds, makeBeach } from "./b17-beach.js";
import { buildOil } from "./b17-oil.js";
import { TAU, V, asset, block, canvasOf, cylinder, matte, measure, shadows, textureOf, upright } from "./b17-kit.js";

const H = Math.PI / 2;
const can = (brand, hue, extra = {}) => () => buildCan({ ...PRESETS.drink, sides: 14, rings: 3, brand, hue, ...extra });
const CRUSH = { crush: 0.3, dents: 3, seed: 5 };
// How each thing is loaded, and how it lies if it lies down
const KIND = {
  can: { name: "Drinks can", load: can("ZINDARO", 16), lie: [H, 0.4, 0.06] },
  crushed: { name: "Crushed can", load: can("MELLQUAY", 205, CRUSH), lie: [H, 0.2, 0.25] },
  cup: { name: "Coffee cup", load: () => asset("extra/coffee-cup_01"), lie: [H, 0, 0.05] },
  packet: { name: "Crisp packet", load: () => asset("test/c-crisp-packet") },
  packet2: { name: "Crisp packet, green", load: () => asset("extra/crisp-packet_02") },
  paper: { name: "Newspaper", load: () => asset("extra/newspaper") },
  cig: { name: "Cigarette packet", load: () => asset("extra/cigarette-packet_01") },
  oil: { name: "Motor oil bottle", load: () => buildOil(), lie: [H, 0, 0] },
  drum: { name: "Oil drum", load: () => asset("extra/oil-drum"), stand: UP.drum },
  tire: { name: "Tire", load: () => asset("extra/tyre") },
  tireUp: { name: "Tire", load: () => asset("extra/tyre"), stand: UP.tire },
  bag: { name: "Trash bag", load: () => asset("extra/rubbish-bag_01") },
  bucket: { name: "Bucket", load: async () => bucket("#b8352a").object },
  bottle: { name: "Water bottle", load: () => PARTS.find((p) => p.name === "Water bottle").build(), lie: [H, 0, 0.0] },
  pizza: { name: "Pizza box", load: () => asset("extra/pizza-box") },
  glass: { name: "Glass bottle", load: () => asset("extra/glass-bottle_02"), lie: [H, 0, 0] },
  bear: { name: "Teddy bear", load: () => asset("test/d-teddy-bear"), stand: [0, 0, -H], lie: [0, 0, 0] },
  shoe: { name: "Canvas shoe", load: () => asset("extra/old-shoe_01") },
  tv: { name: "Television", load: () => asset("extra/television"), stand: UP.tv },
  mug: { name: "Broken mug", load: () => asset("extra/broken-mug_02") },
  cap: { name: "Bottle cap", load: () => part("cap", "#d43a2c") },
};
/* A set being posed. put(kind, x, z, { y, yaw, down, roll, tilt, scale }) */
function stageOf(scene) {
  const kinds = new Map(), jobs = [];
  return {
    kinds,
    put(id, x, z, o = {}) { jobs.push([id, x, z, o]); },
    async done() {
      const ids = [...new Set(jobs.map((j) => j[0]))];
      await Promise.all(ids.map(async (id) => { const raw = await KIND[id].load(); kinds.set(id, { id, name: KIND[id].name, raw, facts: measure(KIND[id].stand ? upright(raw, KIND[id].stand) : raw), count: 0, at: [] }); }));
      for (const [id, x, z, { y = 0, yaw = 0, down = false, roll = 0, tilt, shade = 0.55, raw = false }] of jobs) {
        const k = kinds.get(id), def = KIND[id], copy = k.raw.clone(true), inner = new THREE.Group();
        inner.add(copy); if (roll) inner.rotation.y = roll;
        const o = upright(inner, raw ? null : down ? def.lie : def.stand, yaw), b = new THREE.Box3().setFromObject(o, true), s = b.getSize(V());
        const holder = new THREE.Group();
        holder.add(o);
        if (shade) { const p = contactPatch(s.x * 1.25 + 0.02, s.z * 1.25 + 0.02, shade); p.position.y = 0.003; holder.add(p); }
        holder.position.set(x, y, z); if (tilt) o.rotation.set(...tilt);
        scene.add(holder);
        k.count++; k.at.push(V(x, y + s.y * 0.5, z));
      }
      const groups = new Map();
      for (const k of kinds.values()) { const g = groups.get(k.name); if (g) { g.count += k.count; g.at.push(...k.at); } else groups.set(k.name, k); }
      return [...groups.values()];
    },
  };
}
const flat = (mesh) => { mesh.receiveShadow = true; return mesh; };
function plane(w, d, material, tile) {
  const g = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), { position: p, uv } = g.attributes;
  if (tile) for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, -p.getZ(i) / tile);
  return flat(new THREE.Mesh(g, material));
}
const art = (w, h, fn) => { const c = canvasOf(w, h), x = c.getContext("2d"); fn(x, w, h); return c; };
const spot = (scene, color, power, from, to, angle = 0.6, size = 2048) => { const l = new THREE.SpotLight(color, power, 0, angle, 0.7, 1.6); l.position.set(...from); l.target.position.set(...to); l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.camera.near = 0.2; l.shadow.camera.far = 14; l.shadow.bias = -0.0004; l.shadow.normalBias = 0.01; l.shadow.radius = 4; scene.add(l, l.target); return l; };
const lamp = (scene, color, power, at, reach = 0, shadow = false) => { const l = new THREE.PointLight(color, power, reach, 1.7); l.position.set(...at); if (shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.002; l.shadow.normalBias = 0.02; l.shadow.radius = 5; l.shadow.camera.near = 0.05; } scene.add(l); return l; };
const glow = (color, power = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) });

/* ---------- Gas station ---------- */
const FONT = '"Arial Black", "Helvetica Neue", Arial, sans-serif';
function pump() {
  const g = new THREE.Group(), r = rng(4);
  const red = plain("#a82a20", 0.42, 0.1, r), cream = plain("#e6dfcd", 0.45, 0.05, r), steel = plain("#a9abaa", 0.36, 0.8, r), black = plain("#1d1e20", 0.6, 0, r);
  const add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
  add(block(0.74, 0.06, 0.46, 0.008, black), 0, 0, 0);
  add(block(0.7, 0.74, 0.42, 0.018, red), 0, 0.06, 0);
  add(block(0.72, 0.05, 0.44, 0.006, steel), 0, 0.8, 0);
  add(block(0.7, 0.62, 0.4, 0.018, cream), 0, 0.85, 0);
  add(block(0.74, 0.18, 0.44, 0.03, red), 0, 1.47, 0);
  // Lower panel: brand
  const brand = art(512, 512, (x) => { x.fillStyle = "#e6dfcd"; x.fillRect(0, 0, 512, 512); x.fillStyle = "#23504a"; x.beginPath(); x.roundRect(96, 78, 320, 280, 46); x.fill(); x.fillStyle = "#e9b23a"; x.beginPath(); x.moveTo(138, 232); x.lineTo(252, 196); x.quadraticCurveTo(320, 176, 366, 122); x.lineTo(366, 330); x.quadraticCurveTo(320, 280, 252, 268); x.lineTo(138, 248); x.closePath(); x.fill(); x.strokeStyle = "#23504a"; x.lineWidth = 10; for (const bx of [206, 262]) { x.beginPath(); x.moveTo(bx, 170); x.lineTo(bx, 300); x.stroke(); } x.fillStyle = "#1d1e20"; x.textAlign = "center"; x.font = `900 74px ${FONT}`; x.fillText("HALVORN", 256, 440, 440); const q = rng(3); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(60,40,20,${q() * 0.12})`; x.fillRect(q() * 512, 512 - q() ** 2 * 512, 2 + q() * 5, 1 + q() * 9); } });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.58), new THREE.MeshStandardMaterial({ map: textureOf(brand), roughness: 0.45 }));
  add(front, 0, 0.42, 0.2115);
  // Upper panel: the readout, lit from inside
  const read = art(700, 560, (x) => {
    x.fillStyle = "#17181a"; x.fillRect(0, 0, 700, 560);
    const box = (y, label, value) => { x.fillStyle = "#f4e6b8"; x.fillRect(50, y, 600, 124); x.fillStyle = "#1a1a1a"; x.font = `700 92px "Courier New", monospace`; x.textAlign = "right"; x.fillText(value, 628, y + 94); x.font = "700 26px Arial"; x.textAlign = "left"; x.fillText(label, 66, y + 40); };
    box(36, "TOTAL", "07.42"); box(184, "GALLONS", "05.804"); box(332, "PRICE", "1.279");
    x.fillStyle = "#f2c230"; x.textAlign = "center"; x.font = "700 34px Arial"; x.fillText("UNLEADED", 350, 520);
  });
  const t = textureOf(read);
  add(new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.46), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.85, roughness: 0.2 })), 0, 1.16, 0.2015);
  const head = art(700, 170, (x) => { x.fillStyle = "#f4efe2"; x.fillRect(0, 0, 700, 170); x.fillStyle = "#a82a20"; x.font = `900 104px ${FONT}`; x.textAlign = "center"; x.fillText("SELF SERVE", 350, 122, 640); });
  const ht = textureOf(head);
  add(new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.14), new THREE.MeshStandardMaterial({ map: ht, emissiveMap: ht, emissive: 0xffffff, emissiveIntensity: 1.1 })), 0, 1.56, 0.2215);
  // Nozzle in its holder, and the hose
  add(block(0.09, 0.2, 0.16, 0.008, black), 0.39, 0.98, 0.06);
  add(shadows(new THREE.Mesh(tube([[0, 120, 60], [0, 96, 92], [0, 40, 100], [0, -20, 76], [0, -70, 70]], 15, { segments: 14, sides: 8 }), steel)), 0.42, 1.02, 0.06);
  add(shadows(new THREE.Mesh(tube([[0, 70, 90], [0, 50, 130], [0, -10, 128], [0, -30, 96]], 7, { segments: 12, sides: 6 }), black)), 0.42, 1.02, 0.06);
  add(shadows(new THREE.Mesh(tube([[0, 0, 0], [90, -260, 40], [150, -640, 90], [110, -880, 60], [40, -800, -10], [10, -500, -60], [-30, 120, -90], [-70, 420, -100]], 17, { segments: 60, sides: 8 }), black)), 0.43, 0.98, 0.12);
  return shadows(g);
}
function storeFront() {
  const W = 2048, HH = 900;
  return art(W, HH, (x) => {
    const r = rng(6);
    x.fillStyle = "#1e2226"; x.fillRect(0, 0, W, HH);
    x.fillStyle = "#26303a"; x.fillRect(0, 0, W, 250);
    x.fillStyle = "#a82a20"; x.fillRect(0, 130, W, 96); x.fillStyle = "#f2c230"; x.fillRect(0, 222, W, 14);
    x.textAlign = "center";
    for (const [a, w] of [[90, 480], [600, 480], [1330, 620]]) {
      const g = x.createLinearGradient(0, 270, 0, 780); g.addColorStop(0, "#f7edc9"); g.addColorStop(1, "#c9ae74"); x.fillStyle = g; x.fillRect(a, 270, w, 510);
      for (let s = 0; s < 4; s++) { const y = 420 + s * 100; x.fillStyle = "rgba(70,48,26,.75)"; x.fillRect(a + 20, y, w - 40, 9); for (let p = a + 26; p < a + w - 50;) { const pw = 12 + r() * 24, ph = 34 + r() * 44; x.fillStyle = `hsl(${[8, 24, 42, 50, 120, 205, 215][Math.floor(r() * 7)]},${24 + r() * 34}%,${28 + r() * 30}%)`; x.fillRect(p, y - ph, pw, ph); p += pw + 3; } }
      x.strokeStyle = "#101214"; x.lineWidth = 16; x.strokeRect(a, 270, w, 510); x.beginPath(); x.moveTo(a + w / 2, 270); x.lineTo(a + w / 2, 780); x.stroke();
    }
    x.fillStyle = "#e9d9a8"; x.fillRect(1120, 270, 170, 590); x.strokeStyle = "#101214"; x.lineWidth = 14; x.strokeRect(1120, 270, 170, 590); x.fillStyle = "#101214"; x.fillRect(1130, 560, 150, 12);
    x.fillStyle = "#33363a"; x.fillRect(0, 800, W, 100);
  });
}
export async function gasStation(booth) {
  const scene = new THREE.Scene(), stage = stageOf(scene), sky = new THREE.Color(0x0b1020);
  scene.background = sky; scene.environment = booth.roomEnv; scene.environmentIntensity = 0.1; scene.fog = new THREE.Fog(0x10141f, 8, 26);
  const floor = plane(40, 40, groundMaterial(makeGround("asphalt", { size: 512 }), { color: 0xb9b6ae }), TILE);
  floor.material.roughness = 0.8; scene.add(floor);
  // Oil stains and a painted line
  const stain = art(512, 512, (x) => { const r = rng(9); for (let i = 0; i < 30; i++) { const a = r() * TAU, q = r() * 120, s = 30 + r() * 90, g = x.createRadialGradient(256 + Math.cos(a) * q, 256 + Math.sin(a) * q, 0, 256 + Math.cos(a) * q, 256 + Math.sin(a) * q, s); g.addColorStop(0, `rgba(6,6,8,${0.07 + r() * 0.08})`); g.addColorStop(1, "rgba(6,6,8,0)"); x.fillStyle = g; x.fillRect(0, 0, 512, 512); } });
  for (const [x, z, s] of [[-0.5, 1.35, 1.5], [0.9, 1.7, 1.1], [-1.5, 0.7, 1.2]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-H), new THREE.MeshStandardMaterial({ map: textureOf(stain), transparent: true, depthWrite: false, roughness: 0.18 })); m.position.set(x, 0.002, z); m.receiveShadow = true; scene.add(m); }
  // Island
  const concrete = plain("#9b968b", 0.9, 0, rng(2)), yellow = plain("#c79a1c", 0.75, 0, rng(8)), s = new THREE.Shape(); s.moveTo(-1.5, -0.42); s.lineTo(1.5, -0.42); s.absarc(1.5, 0, 0.42, -H, H); s.lineTo(-1.5, 0.42); s.absarc(-1.5, 0, 0.42, H, H * 3);
  const island = flat(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.13, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 14 }).rotateX(-H), [concrete, yellow]));
  island.position.set(0.1, 0, 0); island.castShadow = true; scene.add(island);
  const p = pump(); p.position.set(0.02, 0.145, 0); p.rotation.y = -0.12; scene.add(p);
  // A canopy post and a bollard. The canopy itself is out of the picture
  const post = cylinder(0.11, 0.11, 3.6, plain("#8f897c", 0.6, 0.1, rng(5)), 20); post.position.set(1.42, 0.14, -0.12); scene.add(post);
  const bollard = cylinder(0.07, 0.07, 0.85, yellow, 18); bollard.position.set(-1.42, 0.14, 0.1); scene.add(bollard);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 8, 0, TAU, 0, H), yellow); dome.position.set(-1.42, 0.99, 0.1); scene.add(dome);
  // Store, far behind
  const st = textureOf(storeFront()), store = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 4.57), new THREE.MeshBasicMaterial({ map: st, color: 0xc2b9a8, fog: true })); store.position.set(-0.2, 2.05, -10.5); scene.add(store);
  for (const [x, w] of [[-4, 2.6], [-1.2, 2.6], [3.1, 3.2]]) { const g = new THREE.Mesh(new THREE.PlaneGeometry(w, 5).rotateX(-H), new THREE.MeshBasicMaterial({ map: textureOf(art(64, 128, (q) => { const a = q.createLinearGradient(0, 0, 0, 128); a.addColorStop(0, "rgba(255,214,140,.5)"); a.addColorStop(1, "rgba(255,214,140,0)"); q.fillStyle = a; q.fillRect(0, 0, 64, 128); })), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); g.position.set(x + 0.2, 0.006, -8); scene.add(g); }
  spot(scene, 0xeffbe6, 58, [0.1, 3.6, 1.7], [0, 0, 0.35], 0.95);
  lamp(scene, 0xeffbe6, 9, [-1.6, 3.3, 1.6], 9); lamp(scene, 0xffe9c8, 5, [1.8, 2.4, 3.2], 6);
  lamp(scene, 0xffc77a, 9, [-1.5, 1.6, -5], 9);
  lamp(scene, 0xff4a38, 1.6, [2.6, 1.2, 1.2], 4);

  stage.put("drum", -0.98, 0.16, { y: 0.145, yaw: 0.7 });
  stage.put("bag", 0.86, 0.42, { y: 0.0, yaw: 0.4 });
  stage.put("tire", 0.92, 1.4, { yaw: 0.3 }); stage.put("tire", 0.88, 1.37, { y: 0.17, yaw: 1.2, shade: 0 });
  stage.put("bucket", 0.53, 0.18, { y: 0.145, yaw: 0.5 });
  stage.put("oil", -0.5, 0.26, { y: 0.145, yaw: 0.35 }); stage.put("oil", -0.36, 0.86, { down: true, yaw: 0.8, roll: 0 }); stage.put("oil", 0.36, 0.78, { yaw: -0.2 });
  stage.put("can", -0.1, 1.3, { yaw: 0.7, down: true }); stage.put("can", 0.5, 1.02, { yaw: 0.3 }); stage.put("can", -1.15, 1.0, { down: true, yaw: 2.1 });
  stage.put("crushed", 0.28, 1.12, { down: true, yaw: 0.4 }); stage.put("crushed", -0.75, 1.42, { down: true, yaw: 1.7 });
  stage.put("cup", -0.28, 0.24, { y: 0.145, yaw: 0.2 }); stage.put("cup", 0.42, 1.68, { down: true, yaw: 1.2 });
  stage.put("packet", 0.18, 1.42, { yaw: 0.8 }); stage.put("packet2", -1.0, 1.75, { yaw: 2.2 }); stage.put("packet", -0.55, 0.62, { yaw: -0.8 });
  stage.put("paper", -0.42, 1.78, { yaw: 0.5 }); stage.put("cig", 0.1, 0.72, { yaw: 1.1 }); stage.put("cig", 0.02, 1.86, { yaw: 0.2 });
  const items = await stage.done();
  return { scene, items, scenery: "pump, island, post, bollard and store",
    look(c, a) { c.fov = 30; c.position.set(-0.5, 1.8, 7.5); c.lookAt(0.06, 1.42, 0); c.aspect = a; c.near = 0.1; c.far = 80; c.updateProjectionMatrix(); c.updateMatrixWorld(true); },
    free() { disposeScene(scene); } };
}

/* ---------- Motel room ---------- */
const noiseOver = (x, w, h, n, dark, light, seed) => { const r = rng(seed); for (let i = 0; i < n; i++) { x.fillStyle = r() > 0.5 ? dark : light; x.globalAlpha = r() * 0.16; x.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 4); } x.globalAlpha = 1; };
function wallpaper() {
  return art(512, 512, (x) => {
    x.fillStyle = "#c9a86e"; x.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const cx = i * 128 + 64, cy = j * 128 + 64;
      x.fillStyle = "#b28a4e"; x.beginPath(); x.moveTo(cx, cy - 58); x.quadraticCurveTo(cx + 12, cy - 12, cx + 52, cy); x.quadraticCurveTo(cx + 12, cy + 12, cx, cy + 58); x.quadraticCurveTo(cx - 12, cy + 12, cx - 52, cy); x.quadraticCurveTo(cx - 12, cy - 12, cx, cy - 58); x.fill();
      x.fillStyle = "#8d5a2c"; x.beginPath(); x.arc(cx, cy, 13, 0, TAU); x.fill(); x.fillStyle = "#e3cf9c"; x.beginPath(); x.arc(cx, cy, 6, 0, TAU); x.fill();
      x.fillStyle = "#6f7a45"; x.beginPath(); x.arc(i * 128, j * 128, 9, 0, TAU); x.fill();
    }
    noiseOver(x, 512, 512, 9000, "#3a2410", "#fff2d0", 3);
  });
}
function quilt() {
  return art(1024, 1024, (x) => {
    const cols = ["#7d2f2a", "#c2702f", "#33524d", "#d9b36a", "#5a2440"];
    x.fillStyle = "#5c2620"; x.fillRect(0, 0, 1024, 1024);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const a = i * 128, b = j * 128, c = cols[(i * 2 + j * 3) % 5], d = cols[(i * 2 + j * 3 + 2) % 5]; x.fillStyle = c; x.fillRect(a, b, 128, 128); x.fillStyle = d; x.beginPath(); x.moveTo(a + 64, b + 10); x.lineTo(a + 118, b + 64); x.lineTo(a + 64, b + 118); x.lineTo(a + 10, b + 64); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(a + 64, b + 64, 22, 0, TAU); x.fill(); x.strokeStyle = "rgba(20,8,4,.5)"; x.lineWidth = 5; x.strokeRect(a, b, 128, 128); }
    noiseOver(x, 1024, 1024, 26000, "#1a0a06", "#ffe9c8", 8);
  });
}
function carpet() {
  return art(512, 512, (x) => {
    const img = x.createImageData(512, 512), r = rng(5);
    for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) { const a = fbm(i * 0.024, j * 0.024, 2, 2), n = r(), k = 0.62 + n * 0.5 + (a - 0.5) * 0.5, s = Math.max(0, fbm(i * 0.012 + 40, j * 0.012 + 9, 5, 3) - 0.6) * 2.2; img.data.set([118 * k * (1 - s), 92 * k * (1 - s), 62 * k * (1 - s), 255], (j * 512 + i) * 4); }
    x.putImageData(img, 0, 0);
  });
}
function woodArt(base, seed) {
  return art(256, 256, (x) => {
    const img = x.createImageData(256, 256), [R, G, B] = base;
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const g = fbm(i * 0.1 + seed, j * 0.01, seed, 3), f = fbm(i * 0.6, j * 0.04, seed + 3, 2), k = 0.66 + g * 0.6 + (f - 0.5) * 0.3; img.data.set([R * k, G * k, B * k, 255], (j * 256 + i) * 4); }
    x.putImageData(img, 0, 0);
  });
}
// A cushion: a rounded box, plump in the middle
function cushion(w, h, d, material, puff = 0.35) {
  const g = new THREE.BoxGeometry(w, h, d, 18, 8, 14), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / (w / 2), v = p.getZ(i) / (d / 2), e = Math.max(0, 1 - u ** 4) * Math.max(0, 1 - v ** 4), k = 1 - puff + puff * Math.sqrt(e);
    p.setY(i, p.getY(i) * k + (fbm(p.getX(i) * 6, p.getZ(i) * 6, 3, 2) - 0.5) * 0.03 * Math.sign(p.getY(i)));
    p.setX(i, p.getX(i) * (1 - 0.05 * v * v)); p.setZ(i, p.getZ(i) * (1 - 0.07 * u * u));
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; return m;
}
export async function motelRoom(booth) {
  const scene = new THREE.Scene(), stage = stageOf(scene);
  scene.background = new THREE.Color(0x120c0a); scene.environment = booth.roomEnv; scene.environmentIntensity = 0.07;
  const wt = textureOf(wallpaper(), { repeat: true }); wt.repeat.set(8, 4.8);
  const back = flat(new THREE.Mesh(new THREE.PlaneGeometry(5, 3), new THREE.MeshStandardMaterial({ map: wt, roughness: 0.9 }))); back.position.set(0, 1.5, -1.6); scene.add(back);
  const wood = textureOf(woodArt([112, 66, 36], 4), { repeat: true }), dark = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.45 }), ct = textureOf(carpet(), { repeat: true });
  const floor = plane(6, 6, new THREE.MeshStandardMaterial({ map: ct, roughness: 1 }), 1.6); scene.add(floor);
  const rail = block(5, 0.1, 0.03, 0.006, dark); rail.position.set(0, 0, -1.58); scene.add(rail);
  // Bed along the right
  const qt = textureOf(quilt(), { repeat: true }), bedMat = new THREE.MeshStandardMaterial({ map: qt, roughness: 0.95 }), sheet = matte(0xd9cfbb, 0.95);
  const base = block(1.36, 0.24, 1.9, 0.01, dark); base.position.set(0.86, 0, -0.55); scene.add(base);
  const mattress = block(1.4, 0.26, 1.94, 0.05, bedMat); mattress.position.set(0.86, 0.24, -0.55); scene.add(mattress);
  const spread = cushion(1.46, 0.12, 1.5, bedMat, 0.16); { const uv = spread.geometry.attributes.uv, p = spread.geometry.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), -p.getZ(i) + p.getY(i) * 0.4); } spread.position.set(0.86, 0.5, -0.3); scene.add(spread);
  for (const [x, t] of [[0.54, 0.1], [1.2, -0.12]]) { const q = cushion(0.6, 0.2, 0.4, sheet, 0.6); q.position.set(x, 0.6, -1.3); q.rotation.set(0.35, t, 0); scene.add(q); }
  const head = block(1.5, 0.62, 0.06, 0.02, dark); head.position.set(0.86, 0.42, -1.56); scene.add(head);
  // Nightstand, lamp, clock
  const stand = block(0.46, 0.5, 0.4, 0.008, dark); stand.position.set(-0.08, 0, -1.34); scene.add(stand);
  for (const y of [0.1, 0.29]) { const f = block(0.4, 0.16, 0.016, 0.004, new THREE.MeshStandardMaterial({ map: wood, color: 0xd8c0a8, roughness: 0.4 })); f.position.set(-0.08, y, -1.135); scene.add(f); const k = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 8), matte(0xc9a24e, 0.3, 0.9)); k.position.set(-0.08, y + 0.08, -1.12); scene.add(k); }
  const lampBase = shadows(new THREE.Mesh(lathe([[0, 0], [70, 0, true], [72, 10], [30, 22], [26, 40], [58, 100], [64, 140], [48, 190], [16, 220], [10, 226], [10, 290]], { sides: 28 }), plain("#2f6f6a", 0.2, 0, rng(3)))); lampBase.position.set(-0.12, 0.5, -1.38); scene.add(lampBase);
  const shadeM = new THREE.MeshStandardMaterial({ color: 0xe8c488, emissive: 0xffb050, emissiveIntensity: 0.95, roughness: 0.9, side: THREE.DoubleSide }), shade = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.17, 0.22, 32, 1, true), shadeM); shade.position.set(-0.12, 0.86, -1.38); scene.add(shade);
  const clockT = textureOf(art(256, 96, (x) => { x.fillStyle = "#120808"; x.fillRect(0, 0, 256, 96); x.fillStyle = "#ff3b26"; x.font = '700 76px "Courier New", monospace'; x.textAlign = "center"; x.fillText("3:07", 128, 74); }));
  const clock = block(0.18, 0.07, 0.1, 0.008, dark), face = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.05), new THREE.MeshBasicMaterial({ map: clockT })); clock.position.set(0.05, 0.5, -1.24); clock.rotation.y = -0.2; face.position.set(0, 0.036, 0.051); clock.add(face); scene.add(clock);
  // A picture over the bed
  const land = art(512, 360, (x) => { const g = x.createLinearGradient(0, 0, 0, 360); g.addColorStop(0, "#e9a15a"); g.addColorStop(0.5, "#f2cf8f"); g.addColorStop(1, "#4d5a38"); x.fillStyle = g; x.fillRect(0, 0, 512, 360); x.fillStyle = "#b5563a"; x.beginPath(); x.arc(340, 170, 44, 0, TAU); x.fill(); for (const [c, y, a] of [["#6b5a66", 190, 40], ["#4a4a4c", 225, 30], ["#33402c", 265, 22]]) { x.fillStyle = c; x.beginPath(); x.moveTo(0, 360); for (let i = 0; i <= 512; i += 8) x.lineTo(i, y - a * fbm(i * 0.012 + y, 2, 3, 3)); x.lineTo(512, 360); x.fill(); } });
  const frame = block(0.86, 0.62, 0.035, 0.008, dark), pic = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.52), new THREE.MeshStandardMaterial({ map: textureOf(land), roughness: 0.5 })); frame.position.set(0.84, 1.3, -1.57); frame.rotation.z = 0.025; pic.position.set(0, 0.31, 0.019); frame.add(pic); scene.add(frame);
  // A low dresser with the television, and the window with the sign outside
  const dresser = block(1.06, 0.6, 0.5, 0.01, dark); dresser.position.set(-1.02, 0, -1.32); scene.add(dresser);
  for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) { const f = block(0.48, 0.24, 0.016, 0.004, new THREE.MeshStandardMaterial({ map: wood, color: 0xd8c0a8, roughness: 0.4 })); f.position.set(-1.275 + k * 0.51, 0.06 + j * 0.265, -1.065); scene.add(f); const h = block(0.12, 0.014, 0.018, 0.003, matte(0xb9924a, 0.35, 0.9)); h.position.set(-1.275 + k * 0.51, 0.17 + j * 0.265, -1.05); scene.add(h); }
  const winArt = art(256, 256, (x) => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, "#141a3a"); g.addColorStop(1, "#5a1c38"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.shadowColor = "#ff5a78"; x.shadowBlur = 18; x.fillStyle = "#ffc4d0"; x.font = "900 34px Arial"; x.textAlign = "center"; x.fillText("VACANCY", 128, 226, 150); });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ map: textureOf(winArt) })); win.position.set(-1.0, 1.58, -1.592); scene.add(win);
  for (const [w2, h2, x, y] of [[0.9, 0.06, -1, 1.98], [0.9, 0.06, -1, 1.12], [0.05, 0.86, -1.42, 1.15], [0.05, 0.86, -0.58, 1.15], [0.03, 0.8, -1, 1.18]]) { const b = block(w2, h2, 0.04, 0.005, dark); b.position.set(x, y, -1.59); scene.add(b); }
  const curtain = (x, w) => { const g = new THREE.PlaneGeometry(w, 1.12, 40, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, 0.018 * Math.sin(q.getX(i) * 110) + 0.01 * Math.sin(q.getX(i) * 43)); g.computeVertexNormals(); const m = new THREE.Mesh(g, matte(0x8a5a3c, 0.95, 0, { side: THREE.DoubleSide })); m.position.set(x, 1.53, -1.54); m.castShadow = m.receiveShadow = true; scene.add(m); };
  curtain(-1.4, 0.26); curtain(-0.6, 0.26);
  const pole = cylinder(0.012, 0.012, 1.24, matte(0x9a7a3c, 0.35, 0.9), 10); pole.rotation.z = H; pole.position.set(-0.38, 2.1, -1.54); scene.add(pole);
  lamp(scene, 0xffa858, 3.6, [-0.12, 0.92, -1.36], 0, true);
  lamp(scene, 0xffc890, 8, [0.6, 2.5, 2.1], 0);
  lamp(scene, 0xff4f78, 1.6, [-1.0, 1.55, -1.1], 3.2);
  lamp(scene, 0x7f9cff, 0.5, [2, 1.6, 1.8], 6);

  stage.put("tv", -1.02, -1.36, { y: 0.565, yaw: 0.2, shade: 0.4 });
  stage.put("bear", 0.62, 0.12, { y: 0.56, yaw: -H - 0.25, shade: 0.5 });
  stage.put("pizza", -0.12, 0.2, { yaw: 0.5 }); stage.put("pizza", -0.1, 0.22, { y: 0.041, yaw: 0.25, shade: 0 });
  stage.put("can", 0.02, 0.18, { y: 0.083, yaw: 0.5, shade: 0.5 }); stage.put("can", -0.5, 0.36, { yaw: 0.8 }); stage.put("can", -0.34, 0.7, { down: true, yaw: 0.6 }); stage.put("can", -0.62, -1.18, { y: 0.6, yaw: 0.4 });
  stage.put("crushed", 0.4, 0.66, { down: true, yaw: 1.2 }); stage.put("crushed", -0.66, 0.66, { down: true, yaw: 0.2 });
  stage.put("glass", -0.78, -0.2, { yaw: 0.2 }); stage.put("glass", 0.02, 0.72, { down: true, yaw: 1.05 });
  stage.put("cup", -0.22, -1.2, { y: 0.5, yaw: 0.3 }); stage.put("cup", -0.42, -0.4, { down: true, yaw: 2.2 });
  stage.put("packet", -0.16, 0.5, { yaw: 0.9 }); stage.put("packet2", 0.38, 0.46, { yaw: 2 });
  stage.put("paper", 0.5, -0.42, { y: 0.565, yaw: 0.7, shade: 0.3 }); stage.put("cig", 0.02, -1.16, { y: 0.5, yaw: 0.6 }); stage.put("shoe", -0.62, 0.14, { yaw: 0.7 }); stage.put("shoe", 0.16, 0.52, { yaw: -0.6 }); stage.put("mug", -0.82, -1.14, { y: 0.6, yaw: 1 });
  const items = await stage.done();
  return { scene, items, scenery: "wall, bed, nightstand, lamp, clock, picture, dresser and window",
    look(c, a) { c.fov = 38; c.position.set(0.1, 1.62, 4.3); c.lookAt(-0.03, 0.98, -1.2); c.aspect = a; c.near = 0.05; c.far = 30; c.updateProjectionMatrix(); c.updateMatrixWorld(true); },
    free() { disposeScene(scene); } };
}

/* ---------- Beach cleanup ---------- */
export async function beachCleanup(booth) {
  const beach = makeBeach({ wide: 7, back: -3.2, front: 2.6, seed: 11, evening: true, power: 2.7, weed: 34, shells: 90 }), { scene } = beach, stage = stageOf(scene);
  scene.environment = booth.roomEnv; scene.environmentIntensity = 0.5;
  stage.put("bag", 0.62, -0.1, { yaw: 0.5, shade: 0.3 }); stage.put("bag", 0.98, -0.62, { yaw: 2.2, shade: 0.3 });
  stage.put("bucket", -0.2, 0.12, { y: -0.005, yaw: 0.4, shade: 0.3 });
  stage.put("tireUp", -0.95, -0.42, { y: -0.15, yaw: 0.55, shade: 0.3, tilt: [-0.12, 0, 0.05] });
  stage.put("bottle", 0.3, 0.5, { down: true, yaw: 1.1, shade: 0.3 }); stage.put("bottle", -0.2, 0.1, { y: 0.14, yaw: 0.4, tilt: [0.3, 0, 0.35], shade: 0 }); stage.put("bottle", -0.72, 0.95, { down: true, yaw: 2.3, shade: 0.3 });
  stage.put("crushed", 0.4, 0.84, { down: true, yaw: 0.5, shade: 0.3 }); stage.put("crushed", -0.55, 0.42, { down: true, yaw: 1.8, shade: 0.3 });
  stage.put("packet", 0.74, 0.55, { yaw: 0.5, shade: 0.25 }); stage.put("glass", -0.82, 0.5, { down: true, yaw: 0.7, y: -0.015, shade: 0.3 }); stage.put("shoe", 0.02, 0.95, { yaw: 0.5, y: -0.01, shade: 0.3 }); stage.put("cup", 0.4, 1.2, { down: true, yaw: 1.4, shade: 0.3 }); stage.put("can", -0.36, 0.78, { down: true, yaw: 0.2, shade: 0.3 });
  const items = await stage.done(), finds = await loadFinds();
  for (const [id, x, z, yaw] of [["rope", -0.3, 1.25, 0.4], ["float", 0.16, 0.22, 0.5], ["flop", 0.58, 0.95, 0.3]]) {
    const f = finds.find((q) => q.id === id), h = new THREE.Group(), p = contactPatch(f.size.x * 1.3, f.size.z * 1.3, 0.3);
    p.position.y = 0.003; h.add(f.object, p); h.position.set(x, 0, z); h.rotation.y = yaw; scene.add(h);
    items.push({ id, name: f.name, facts: f.facts, count: 1, at: [V(x, f.size.y / 2, z)] });
  }
  for (const f of finds) if (!["rope", "float", "flop"].includes(f.id)) disposeScene(f.object);
  // Level sand under everything
  beach.shape(items.flatMap((k) => k.at.map((p) => ({ x: p.x, z: p.z, rx: Math.max(0.08, Math.hypot(k.facts.x, k.facts.z) * 0.36), rz: Math.max(0.08, Math.hypot(k.facts.x, k.facts.z) * 0.36), up: 0.006 + Math.min(0.02, k.facts.y * 0.04) }))));
  beach.light.position.set(-3.2, 1.5, 1.6); beach.light.target.position.set(0, 0, 0.2);
  return { scene, items, scenery: "sand, shells, weed, sea and sky",
    look(c, a) { c.fov = 34; c.position.set(-0.02, 1.3, 4.55); c.lookAt(-0.02, 0.66, 0); c.aspect = a; c.near = 0.05; c.far = 90; c.updateProjectionMatrix(); c.updateMatrixWorld(true); },
    free() { beach.free(); disposeScene(scene); } };
}
