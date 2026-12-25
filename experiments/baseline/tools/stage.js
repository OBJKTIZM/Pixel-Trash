// The baseline stage: loads the detailed model and its low versions, draws them alike, and measures what a cut costs.
// The room, light and views are scout's (experiments/scout/tools/stage.js), so pictures match. Driven by compare.mjs.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

const sources = await (await fetch("../sources.json")).json();
const JUDGED_AT = { tiny: 0.6, small: 0.6, medium: 2, large: 3 };   // metres, the library's size classes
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

const models = {};   // which -> group
let cls = "medium", sphere = null, shift = null;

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
async function open(object, folder) {
  for (const k of Object.keys(models)) { scene.remove(models[k]); delete models[k]; }
  const src = sources[object];
  if (!src) throw new Error(`no object named "${object}" in sources.json`);
  cls = src.class;
  reseed();
  if (src.probe) {
    const dir = `/field-guide/probes/${src.probe}`;
    const [spec, kit, P] = [await (await fetch(`${dir}/spec.json`)).json(), await import(`${dir}/build.js`), await import("/field-guide/probes/tools/probe.js")];
    models.source = kit.build(spec, { variant: src.variant ?? P.variantsOf?.(spec)[0], state: src.state }).group;
  } else models.source = (await import(src.module)).default();
  if (folder) {
    const mod = await import(`/experiments/baseline/${folder}/model.js?${Date.now()}`);
    reseed(); models.baseline = join(mod.default());
    reseed(); const under = mod.default("under");
    if (under) models.under = join(under);
  }
  // The source stands centred on the ground; the others get the same shift, so all share one origin and line up.
  const box = new THREE.Box3().setFromObject(models.source, true), c = box.getCenter(new V3());
  shift = new V3(-c.x, -box.min.y, -c.z);
  for (const k of Object.keys(models)) {
    const g = models[k], holder = new THREE.Group().add(g);
    g.position.add(shift);
    holder.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
    holder.visible = false; holder.updateMatrixWorld(true);
    scene.add((models[k] = holder));
  }
  sphere = new THREE.Box3().setFromObject(models.source, true).getBoundingSphere(new THREE.Sphere());
  return Object.keys(models);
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
function draw(which, view, size, wired) {
  show(which);
  const [turn, up] = VIEWS[view];
  aim(turn, up, fit(30), 30, size, size);
  ground.visible = up > 0;
  if (wired) wire(which, true);
  renderer.render(scene, camera); solid();
  if (wired) wire(which, false);
  ground.visible = true;
}

const NAMES = { source: "Detailed", baseline: "Baseline", under: "One step too far" };
// Every model in a column, every view in a row, textured and as wireframe.
function sheet(size = 440) {
  const which = Object.keys(models), rows = [["hero", 0], ["hero", 1], ["back", 0], ["top", 0], ["top", 1], ["below", 1]];
  const c = document.createElement("canvas"), g = c.getContext("2d"), head = 44;
  c.width = size * which.length; c.height = size * rows.length + head;
  g.fillStyle = "#1b1b1b"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#eee"; g.font = "20px system-ui";
  which.forEach((k, i) => g.fillText(`${NAMES[k]}: ${count(k).triangles}`, size * i + 12, 29));
  rows.forEach(([v, w], j) => which.forEach((k, i) => { draw(k, v, size, w); g.drawImage(renderer.domElement, size * i, head + size * j); }));
  return c.toDataURL("image/png");
}
// The judging distance at full scale: a 1920 by 1080 frame, 40 degrees, cropped. Two angles, every model side by side, not named in order.
// around() is the same from the front, the side and above.
const around = () => near(null, [[0, 4], [90, 4], [35, 65]]);
function near(only, angles = [[35, 22], [215, 12]]) {
  roomFor(JUDGED_AT[cls]);   // same scale, but a big object isn't cut off
  const px = 540 / Math.tan(rad(20)) / JUDGED_AT[cls], w = Math.round(Math.min(H, Math.max(560, sphere.radius * 2 * px * 1.12))), h = w;
  const which = only ? [only] : Object.keys(models), c = document.createElement("canvas"), g = c.getContext("2d");
  c.width = w * which.length; c.height = h * angles.length;
  angles.forEach(([turn, up], j) => which.forEach((k, i) => {
    show(k); aim(turn, up, JUDGED_AT[cls], FOV, W, H); renderer.render(scene, camera); solid();
    g.drawImage(renderer.domElement, W / 2 - w / 2, H / 2 - h / 2, w, h, i * w, j * h, w, h);
  }));
  return c.toDataURL("image/png");
}

// ---------- The outline ----------

const flat = new Map();
function black(m) {
  if (!flat.has(m)) flat.set(m, new THREE.MeshBasicMaterial({ color: "#000", map: m.alphaTest ? m.map : null, alphaMap: m.alphaMap, alphaTest: m.alphaTest, side: m.side }));
  return flat.get(m);
}
// A 1080p screen, made larger at the same scale when the object is too big to fit on it.
let W = 1920, H = 1080, FOV = 40;
function roomFor(dist) {
  const half = (540 * Math.tan(Math.asin(Math.min(sphere.radius / dist, 0.85)))) / Math.tan(rad(20));
  H = Math.max(1080, 2 * Math.ceil(half * 1.04)); W = Math.max(1920, H);
  FOV = (2 * Math.atan((Math.tan(rad(20)) * H) / 1080) * 180) / Math.PI;
}
function maskOf(which, turn, up) {
  roomFor(JUDGED_AT[cls]);
  show(which); ground.visible = false; scene.background = new THREE.Color("#fff");
  const kept = meshesOf(models[which]).map((o) => [o, o.material]);
  for (const [o, m] of kept) o.material = Array.isArray(m) ? m.map(black) : black(m);
  aim(turn, up, JUDGED_AT[cls], FOV, W, H);
  renderer.render(scene, camera);
  const gl = renderer.getContext(), px = new Uint8Array(W * H * 4), out = new Uint8Array(W * H);
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
  for (let i = 0; i < out.length; i++) out[i] = px[i * 4] < 128 ? 1 : 0;
  for (const [o, m] of kept) o.material = m;
  ground.visible = true; scene.background = BG;
  return out;
}
// How far each pixel is from the shape, in pixels (two passes, near enough to a true distance).
function away(mask) {
  const d = new Float32Array(W * H), D = Math.SQRT2;
  for (let i = 0; i < d.length; i++) d[i] = mask[i] ? 0 : 1e6;
  for (let y = 1; y < H; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; d[i] = Math.min(d[i], d[i - 1] + 1, d[i - W] + 1, d[i - W - 1] + D, d[i - W + 1] + D); }
  for (let y = H - 2; y >= 0; y--) for (let x = W - 2; x > 0; x--) { const i = y * W + x; d[i] = Math.min(d[i], d[i + 1] + 1, d[i + W] + 1, d[i + W + 1] + D, d[i + W - 1] + D); }
  return d;
}
const kept = {};
function outline(which) {
  const views = [];
  for (const up of [8, 30, 60]) for (let turn = 5; turn < 360; turn += 45) {
    const key = `${turn},${up}`, a = (kept[key] ||= maskOf("source", turn, up)), b = maskOf(which, turn, up), da = away(a), db = away(b);
    let area = 0, differ = 0, far = 0, over2 = 0;
    for (let i = 0; i < a.length; i++) { area += a[i]; if (a[i] !== b[i]) { differ++; const d = a[i] ? db[i] : da[i]; if (d > far) far = d; if (d > 2) over2++; } }
    views.push({ turn, up, differ: +((100 * differ) / area).toFixed(2), over2: +((100 * over2) / area).toFixed(2), farthest: +far.toFixed(1) });
  }
  const avg = (k) => +(views.reduce((s, v) => s + v[k], 0) / views.length).toFixed(2);
  return { averageDiffer: avg("differ"), averageOver2: avg("over2"), averageFarthest: avg("farthest"), worst: [...views].sort((x, y) => y.farthest - x.farthest).slice(0, 3) };
}
// The worst views drawn: grey in both, red only in the detailed one, blue only in the low one.
function overlay(which, views, w = 640, h = 640) {
  const c = document.createElement("canvas"), g = c.getContext("2d");
  c.width = w * views.length; c.height = h;
  views.forEach((v, n) => {
    const a = maskOf("source", v.turn, v.up), b = maskOf(which, v.turn, v.up), im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (H / 2 + h / 2 - 1 - y) * W + W / 2 - w / 2 + x, k = (y * w + x) * 4;
      const col = a[i] && b[i] ? [170, 170, 170] : a[i] ? [220, 30, 30] : b[i] ? [30, 80, 230] : [255, 255, 255];
      im.data.set([...col, 255], k);
    }
    g.putImageData(im, n * w, 0);
    g.fillStyle = "#000"; g.font = "18px system-ui"; g.fillText(`turn ${v.turn}, up ${v.up}: off by ${v.farthest} px`, n * w + 10, 24);
  });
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
function one(which, view, size = 900, wired = false) { draw(which, view, size, wired); return renderer.domElement.toDataURL("image/png"); }

window.stage = { which: () => Object.keys(models), open, count, sheet, near, around, outline, overlay, unseen, spareFlat, glb, one, ready: true };
