// The scout lineup: several scout models side by side at true scale, so a batch can be judged as a set.
// Added 2026-12-08. The same room as stage.js; a drink can's size (66 by 122 mm) stands first as a known size,
// and the ground has a 10 cm grid. Driven by lineup.mjs through window.lineup.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const CAN = { name: "a drink can's size", size: [0.066, 0.122] };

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
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.bias = -0.0004;
scene.add(sun, sun.target);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(100, 100).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#8f8b84", roughness: 0.95 }));
ground.receiveShadow = true;
scene.add(ground);

const PER_LINE = 7;
let row = null, placed = [], lines = [], span = null;

async function load(objects) {
  if (row) scene.remove(row);
  row = new THREE.Group();
  placed = [];
  const can = new THREE.Mesh(new THREE.CylinderGeometry(CAN.size[0] / 2, CAN.size[0] / 2, CAN.size[1], 24).translate(0, CAN.size[1] / 2, 0),
    new THREE.MeshStandardMaterial({ color: "#b9b4ab", roughness: 0.6, metalness: 0.2 }));
  const items = [{ name: CAN.name, model: can }];
  for (const name of objects) {
    const mod = await import(`/experiments/scout/${slug(name)}/model.js?${Date.now()}`);
    items.push({ name, model: mod.default() });
  }
  // Each stands on the ground, centred on its own spot. The row wraps into lines of at most PER_LINE, each line running
  // along X with a gap of 4 cm or a tenth of the tallest; later lines stand behind the first, for the three-quarter view.
  const boxes = items.map(({ model }) => {
    const holder = new THREE.Group().add(model);
    const box = new THREE.Box3().setFromObject(holder, true), c = box.getCenter(new THREE.Vector3());
    model.position.sub(new THREE.Vector3(c.x, box.min.y, c.z));
    holder.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return { holder, size: box.getSize(new THREE.Vector3()) };
  });
  const gap = Math.max(0.04, Math.max(...boxes.map((b) => b.size.y)) * 0.1);
  const depth = Math.max(...boxes.map((b) => b.size.z)) + gap;
  lines = [];
  items.forEach((item, i) => {
    const k = Math.floor(i / PER_LINE);
    if (!lines[k]) { lines[k] = new THREE.Group(); lines[k].position.z = -k * depth; lines[k].userData = { x: 0, items: [] }; row.add(lines[k]); }
    const line = lines[k], { holder, size } = boxes[i];
    holder.position.x = line.userData.x + size.x / 2;
    line.add(holder);
    const p = { name: item.name, x: holder.position.x, size: size.toArray(), sizeMm: size.toArray().map((v) => Math.round(v * 1000)) };
    line.userData.items.push(p); placed.push(p);
    line.userData.x += size.x + gap;
  });
  // Lines are centred on one another, so the same window frames each.
  const longest = Math.max(...lines.map((l) => l.userData.x - gap));
  for (const l of lines) {
    const shift = (longest - (l.userData.x - gap)) / 2;
    l.position.x = shift;
  }
  span = { x0: 0, x1: longest };
  scene.add(row);
  scene.add(grid(longest, lines.length * depth));
  return placed.map(({ name, sizeMm }) => ({ name, sizeMm }));
}

// A 10 cm grid under the row, with a stronger line every metre.
let gridMesh = null;
function grid(length, depth) {
  if (gridMesh) scene.remove(gridMesh);
  const pts = [], strong = [];
  const x0 = -0.1, x1 = Math.ceil((length + 0.1) * 10) / 10, z0 = -Math.ceil((depth + 0.1) * 10) / 10, z1 = 0.3;
  for (let x = x0; x <= x1 + 1e-6; x += 0.1) (Math.round(x * 10) % 10 === 0 ? strong : pts).push(x, 0.0005, z0, x, 0.0005, z1);
  for (let z = Math.ceil(z0 * 10) / 10; z <= z1 + 1e-6; z += 0.1) pts.push(x0, 0.0005, z, x1, 0.0005, z);
  const lines = (arr, color) => new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(arr, 3)), new THREE.LineBasicMaterial({ color }));
  gridMesh = new THREE.Group().add(lines(pts, "#7d7972"), lines(strong, "#6a665f"));
  return gridMesh;
}

// The views. Front and top are orthographic, so every object is drawn at the same scale and can be measured
// against the grid and the scale bar; hero is a three-quarter view of the row, as it might lie in a game.
const WIDTH = 2000, LABEL = 120, MARGIN = 0.06;
function draw(view, k) {
  for (const [i, l] of lines.entries()) l.visible = view === "hero" || i === k;
  const box = new THREE.Box3().setFromObject(view === "hero" ? row : lines[k]), size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const w = span.x1 - span.x0 + MARGIN * 2, cx = (span.x0 + span.x1) / 2, ppm = WIDTH / w;
  let camera, height;
  if (view === "front") {
    // Every line gets the height of the tallest object anywhere, so the lines stack at one scale.
    const tallest = Math.max(...placed.map((p) => p.size[1])), h = tallest + MARGIN * 2;
    height = Math.max(240, Math.round(h * ppm));
    const hh = height / ppm / 2;
    camera = new THREE.OrthographicCamera(-w / 2, w / 2, hh, -hh, 0.01, 50);
    camera.position.set(cx, hh - MARGIN, c.z + 10);
    camera.lookAt(cx, hh - MARGIN, c.z);
  } else if (view === "top") {
    const deepest = Math.max(...placed.map((p) => p.size[2])), d = deepest + MARGIN * 2;
    height = Math.max(240, Math.round(d * ppm));
    const hh = height / ppm / 2;
    camera = new THREE.OrthographicCamera(-w / 2, w / 2, hh, -hh, 0.01, 50);
    camera.up.set(0, 0, -1);
    camera.position.set(cx, 10, c.z);
    camera.lookAt(cx, 0, c.z);
  } else {
    height = 1200;
    camera = new THREE.PerspectiveCamera(30, WIDTH / height, 0.01, 100);
    const r = box.getBoundingSphere(new THREE.Sphere()).radius, dist = (r / Math.sin(THREE.MathUtils.degToRad(15))) * 0.62;
    const t = THREE.MathUtils.degToRad(20), u = THREE.MathUtils.degToRad(32);
    camera.position.set(c.x + dist * Math.sin(t) * Math.cos(u), c.y + dist * Math.sin(u), c.z + dist * Math.cos(t) * Math.cos(u));
    camera.lookAt(c);
  }
  camera.updateProjectionMatrix();
  const r = Math.max(size.x, size.z) / 2 + 0.2;
  sun.position.copy(c).add(new THREE.Vector3(-1, 1.6, 1.2).normalize().multiplyScalar(r * 3 + 1));
  sun.target.position.copy(c);
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.01, far: r * 8 + 4 });
  sun.shadow.camera.updateProjectionMatrix();
  renderer.setSize(WIDTH, height, false);
  renderer.render(scene, camera);
  return { height, ppm, x0: cx - w / 2, items: view === "hero" ? [] : lines[k].userData.items, offset: view === "hero" ? 0 : lines[k].position.x };
}

// Names and measured sizes under each line of the front and top views, and a 10 cm scale bar.
function shoot(view) {
  const shots = view === "hero" ? [draw("hero")] : lines.map((_, k) => draw(view, k));
  const strip = view === "hero" ? 0 : LABEL;
  const out = document.createElement("canvas");
  out.width = WIDTH; out.height = shots.reduce((a, s) => a + s.height + strip, 0);
  const g = out.getContext("2d");
  let y = 0;
  shots.forEach((shot, k) => {
    // draw() leaves the last line in the canvas, so draw each again before copying it.
    if (view !== "hero") draw(view, k);
    g.drawImage(renderer.domElement, 0, y);
    y += shot.height;
    if (!strip) return;
    g.fillStyle = "#2b2925"; g.fillRect(0, y, WIDTH, strip);
    // A label that would run into the one before it drops to a second row, with a tick up to its object.
    g.textAlign = "center";
    let right = [-Infinity, -Infinity];
    for (const p of shot.items) {
      const px = (p.x + shot.offset - shot.x0) * shot.ppm, size = p.sizeMm.join(" × ") + " mm";
      g.font = "600 21px system-ui"; let w = g.measureText(p.name).width;
      g.font = "18px system-ui"; w = Math.max(w, g.measureText(size).width);
      const sub = px - w / 2 < right[0] + 12 && px - w / 2 >= right[1] + 12 ? 1 : 0, ty = y + 27 + sub * 56;
      right[sub] = px + w / 2;
      if (sub) { g.fillStyle = "#8a857c"; g.fillRect(px - 0.5, y, 1, 30); }
      g.fillStyle = "#e8e4dc"; g.font = "600 21px system-ui"; g.fillText(p.name, px, ty);
      g.fillStyle = "#b8b3a9"; g.font = "18px system-ui"; g.fillText(size, px, ty + 24);
    }
    y += strip;
  });
  if (strip) {
    const bar = 0.1 * shots[0].ppm;
    g.fillStyle = "#2b2925"; g.fillRect(WIDTH - bar - 40, 16, bar, 8);
    g.font = "600 18px system-ui"; g.textAlign = "right"; g.fillText("10 cm", WIDTH - 40, 48);
  }
  return out.toDataURL("image/png");
}

window.lineup = { load, shoot, views: ["front", "top", "hero"], ready: true };

// By hand: lineup.html?objects=food can,jam jar opens a row and shows its front view.
const q = new URLSearchParams(location.search);
if (q.get("objects")) {
  await load(q.get("objects").split(",").map((s) => s.trim()));
  const img = new Image(); img.src = shoot(q.get("view") || "front"); img.style.maxWidth = "100%";
  renderer.domElement.replaceWith(img);
}
