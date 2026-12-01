/* A littered street corner for the training data card, and the labels worked out from what is drawn.

   recipe(seed)        which items fall where, the ground, the wall and the camera
   settleScene(r)      where they come to rest (simulated in a worker), as a run for b12's pose()
   makeLitter(booth)   { build(r, run, light), draw(canvas), label(w, h), dispose() }
   randomLight(seed)   sun height, direction, color and strength

   label() renders the picture again with one flat color per item and counts pixels. Boxes, masks and how much is hidden
   come from those counts. Each item is also rendered on its own, to know how large it would be with nothing in front of it. */
import * as THREE from "three";
import { random } from "./pilota-can.js";
import { noise, rng, sun } from "./pilotb-booth.js";
import { copyOf, loadKinds, releaseKinds, bodyOf } from "./b12-items.js";
import { endPose } from "./b12-pile.js";
import { pose, work } from "./b12-kit.js";
import { brickMaterial, wallOf } from "./b14-yard.js";
import { KINDS as GROUNDS, groundMaterial, makeGround } from "./b11-grounds.js";

// Class names are one way to sort the items, chosen for this card.
export const CLASSES = ["can", "bottle", "cup", "carton", "packet", "cardboard box", "aerosol", "jar", "paper", "shoe", "mug", "trash bag"];
const CLASS = { can: 0, crushed: 0, tin: 0, plastic: 1, glass: 1, spray: 1, cup: 2, milk: 3, eggs: 3, crisps: 4, crisps2: 4, cigs: 4, parcel: 5, pizza: 5, cereal: 5, aerosol: 6, aerosol2: 6, jar: 7, paper: 8, shoe: 9, mug: 10, bag: 11 };
export const HUES = ["#e8452e", "#1f9d8a", "#f2a313", "#3f7de8", "#b14fd8", "#a8642a", "#e0378f", "#58a618", "#6d7886", "#7a5cff", "#00a6d6", "#d9c400"];
const MIX = [["crushed", 3], ["can", 2], ["tin", 1], ["plastic", 2], ["glass", 1], ["spray", 1], ["cup", 3], ["milk", 2], ["eggs", 1], ["crisps", 2], ["crisps2", 1], ["cigs", 2], ["pizza", 1], ["parcel", 1], ["cereal", 1], ["aerosol", 1], ["aerosol2", 1], ["jar", 1], ["paper", 2], ["shoe", 1], ["mug", 1]];
export const NAMES = [...MIX.map(([n]) => n), "bag"];

export function recipe(seed) {
  const r = random(seed, "litter"), bag = r() < 0.6, pool = MIX.flatMap(([n, k]) => Array(k).fill(n)), count = 14 + Math.floor(r() * 5);
  const spots = [[-0.34, 0.02], [0.3, -0.12], [0.02, 0.26]].map(([x, z]) => [x + (r() - 0.5) * 0.16, z + (r() - 0.5) * 0.14]);
  const items = [];
  if (bag) items.push({ name: "bag", turn: [0, Math.sin(1 + seed), 0, Math.cos(1 + seed)], at: [(r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.25), 0.01, -0.5], v: [0, 0, 0], from: 0 });
  const big = ["parcel", "pizza", "cereal"];
  const list = [];
  for (let i = 0; i < count; i++) list.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  list.sort((a, b) => big.includes(b) - big.includes(a));
  list.forEach((name, i) => {
    const q = [0, 1, 2, 3].map(() => r() + r() + r() - 1.5), l = Math.hypot(...q), [x, z] = spots[i % 3], near = r() < 0.72, a = r() * Math.PI * 2, d = Math.sqrt(r()) * (near ? 0.17 : 0.4);
    items.push({ name, turn: q.map((v) => v / l), at: [x + Math.cos(a) * d, 0.28 + (i % 3) * 0.06, z + Math.sin(a) * d * 0.8], v: [(r() - 0.5) * 0.5, -0.6, (r() - 0.5) * 0.4], from: 0.1 + Math.floor(i / 3) * 0.22 });
  });
  return { seed, items, ground: GROUNDS[Math.floor(r() * GROUNDS.length)], wall: 0.75 + r() * 0.35, warm: r(), yaw: (r() - 0.5) * 0.9, pitch: 0.36 + r() * 0.42, far: 1.5 + r() * 0.45, roll: (r() - 0.5) * 0.06, fov: 34 + r() * 8 };
}
export async function settleScene(r) {
  const kinds = await loadKinds(NAMES);
  return work("settle", { bodies: r.items.map((i) => bodyOf(kinds[i.name], { ...i, mass: 0.2 * Math.sqrt(kinds[i.name].mass) })), seconds: 8 });
}
export const lastPose = (run) => Array.from({ length: run.moving }, (_, i) => [...endPose(run, i)]).flat();

export function randomLight(seed) {
  const r = random(seed, "light"), overcast = r() < 0.22, height = 12 + r() * 52, low = 1 - Math.min(1, (height - 12) / 34);
  return { seed, kind: overcast ? "overcast" : low > 0.6 ? "low sun" : "clear", height: Math.round(height), direction: Math.round(r() * 250 - 125), sun: overcast ? 0.7 : 3.4 + r() * 1.2, sky: overcast ? 0.62 : 0.24 + r() * 0.16, color: new THREE.Color().setHSL(0.085 + (1 - low) * 0.03, overcast ? 0.1 : 0.25 + low * 0.65, overcast ? 0.92 : 0.9 - low * 0.16).getHex(), air: new THREE.Color().setHSL(overcast ? 0.58 : 0.57 - low * 0.47, 0.14 + low * 0.1, 0.66).getHex() };
}

/* ---------- The place ---------- */
const keptGrounds = new Map();
const groundOf = (kind) => { if (!keptGrounds.has(kind)) keptGrounds.set(kind, makeGround(kind, { size: 512 })); return keptGrounds.get(kind); };
const TINT = { dirt: 0xffffff, gravel: 0xffffff, asphalt: 0xe8e6e2, sand: 0xf4ead8 };
function place(r) {
  const g = new THREE.Group(), z = -1.02;
  const plane = new THREE.PlaneGeometry(9, 7).rotateX(-Math.PI / 2), { position: p, uv } = plane.attributes;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.5, -p.getZ(i) / 0.5);
  const mat = groundMaterial(groundOf(r.ground), { color: TINT[r.ground] });
  // Large, soft patches, so the half-metre tile doesn't show
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vAt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = position.xz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vAt;
      float b18h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float b18n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(b18h(i), b18h(i + vec2(1, 0)), f.x), mix(b18h(i + vec2(0, 1)), b18h(i + vec2(1, 1)), f.x), f.y); }`)
      .replace("#include <map_fragment>", "#include <map_fragment>\nfloat soft = b18n(vAt * 1.7) * .55 + b18n(vAt * 4.3) * .3 + b18n(vAt * 11.) * .15;\ndiffuseColor.rgb *= mix(.62, 1.2, soft) * (1. - .35 * smoothstep(-.6, -1.02, vAt.y));");
  };
  mat.customProgramCacheKey = () => "b18-ground";
  const floor = new THREE.Mesh(plane, mat);
  floor.receiveShadow = true;
  const wall = wallOf(brickMaterial(r.warm < 0.5 ? "red" : "white", { color: new THREE.Color().setHSL(0.07, r.warm < 0.5 ? 0.05 : 0.18, 0.62 * r.wall + 0.1) }), 9, 2.7, z);
  // Pebbles and dry leaves: in the picture, but nothing anyone would want labeled
  const rnd = rng(r.seed * 7 + 3), n = 90, stones = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x8d867a, roughness: 0.95, flatShading: true }), n);
  const leaf = new THREE.BufferGeometry(), L = [[0, 0, -1], [0.34, 0.1, -0.35], [0, 0, -0.2], [-0.34, 0.1, -0.35], [0.4, 0.16, 0.3], [0, 0.02, 0.4], [-0.4, 0.16, 0.3], [0, 0.07, 1]];
  leaf.setAttribute("position", new THREE.Float32BufferAttribute(L.flat(), 3));
  leaf.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 5, 4, 3, 6, 2, 2, 6, 5, 4, 5, 7, 6, 7, 5]);
  leaf.computeVertexNormals();
  const leaves = new THREE.InstancedMesh(leaf, new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide }), 46), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const s = 0.003 + rnd() ** 3 * 0.011, x = (rnd() - 0.5) * 3.4, zz = -1 + rnd() * 2.2; m.compose(new THREE.Vector3(x, s * 0.3, zz), q.setFromEuler(e.set(rnd() * 6, rnd() * 6, rnd() * 6)), new THREE.Vector3(s, s * 0.7, s * 1.2)); stones.setMatrixAt(i, m); stones.setColorAt(i, c.setHSL(0.09, 0.08, 0.28 + rnd() * 0.4)); }
  for (let i = 0; i < 46; i++) { const s = 0.016 + rnd() * 0.016, edge = rnd() < 0.55, x = (rnd() - 0.5) * 3, zz = edge ? -0.98 + rnd() * rnd() * 0.3 : -0.8 + rnd() * 1.8; m.compose(new THREE.Vector3(x, 0.002, zz), q.setFromEuler(e.set((rnd() - 0.5) * 0.5, rnd() * 6, (rnd() - 0.5) * 0.5)), new THREE.Vector3(s * 1.1, s, s)); leaves.setMatrixAt(i, m); leaves.setColorAt(i, c.setHSL(0.055 + rnd() * 0.06, 0.45, 0.16 + rnd() * 0.2)); }
  for (const o of [stones, leaves]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; }
  g.add(floor, wall, stones, leaves);
  return g;
}

/* ---------- Drawing and labeling ---------- */
const flat = () => new THREE.ShaderMaterial({ uniforms: { id: { value: 0 } }, vertexShader: "void main(){ vec4 p = vec4(position, 1.);\n#ifdef USE_INSTANCING\np = instanceMatrix * p;\n#endif\ngl_Position = projectionMatrix * modelViewMatrix * p; }", fragmentShader: "uniform float id; void main(){ gl_FragColor = vec4(id / 255., 0., 0., 1.); }", side: THREE.DoubleSide });
export async function makeLitter(booth) {
  const kinds = await loadKinds(NAMES), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1.6, 0.05, 30), black = flat(), ids = new Map();
  scene.environment = booth.roomEnv;
  const light = sun(scene, { span: 1.7, mapSize: 2048 });
  light.shadow.normalBias = 0.006; light.shadow.bias = -0.0005; light.shadow.camera.far = 12;
  scene.add(light.target);
  let set = null, items = [], now = null;
  const clear = () => {
    for (const o of items) scene.remove(o.object);
    if (set) { scene.remove(set); set.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); for (const v of Object.values(o.material)) if (v?.isTexture) v.dispose(); o.material.dispose(); o.dispose?.(); } }); }
    items = []; set = null;
  };
  const aimAt = (w, h) => {
    const t = new THREE.Vector3(0, 0.05, -0.1), r = now.r;
    camera.fov = r.fov; camera.aspect = w / h;
    const far = r.far * Math.max(1, 1.5 / camera.aspect);
    camera.position.set(Math.sin(r.yaw) * Math.cos(r.pitch) * far, Math.sin(r.pitch) * far, Math.cos(r.yaw) * Math.cos(r.pitch) * far).add(t);
    camera.up.set(Math.sin(r.roll), Math.cos(r.roll), 0);
    camera.lookAt(t);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
  // Swaps every material for a flat color, runs fn, and puts them back.
  function flatly(fn) {
    const was = [], bg = scene.background, env = scene.environment, fog = scene.fog;
    scene.traverse((o) => { if (o.isMesh) was.push([o, o.material, o.visible]); });
    items.forEach((it, i) => it.object.traverse((o) => { if (o.isMesh) { if (!ids.has(i)) { const m = flat(); m.uniforms.id.value = i + 1; ids.set(i, m); } o.material = ids.get(i); } }));
    set.traverse((o) => { if (o.isMesh) o.material = black; });
    scene.background = scene.environment = scene.fog = null;
    booth.renderer.shadowMap.autoUpdate = false;
    try { return fn(); } finally { for (const [o, m] of was) o.material = m; scene.background = bg; scene.environment = env; scene.fog = fog; booth.renderer.shadowMap.autoUpdate = true; }
  }
  return {
    get items() { return items; },
    build(r, run, l) {
      clear();
      now = { r, l };
      set = place(r);
      scene.add(set);
      items = r.items.map((i) => { const object = copyOf(kinds[i.name]); scene.add(object); return { name: i.name, title: kinds[i.name].title, cls: CLASS[i.name], object, points: kinds[i.name].points }; });
      pose(items.map((i) => i.object), run, run.count - 1);
      this.light(l);
    },
    light(l) {
      now.l = l;
      const h = (l.height * Math.PI) / 180, a = (l.direction * Math.PI) / 180;
      light.color.setHex(l.color); light.intensity = l.sun; light.castShadow = true;
      light.position.set(Math.sin(a) * Math.cos(h) * 5, Math.sin(h) * 5, Math.cos(a) * Math.cos(h) * 5);
      light.shadow.radius = l.kind === "overcast" ? 9 : 2;
      scene.environmentIntensity = l.sky;
      scene.background = new THREE.Color(l.air); scene.fog = new THREE.Fog(l.air, 2.4, 9);
    },
    draw(canvas, w = canvas.width, h = canvas.height) { aimAt(w, h); booth.shoot(scene, camera, canvas, w, h); },
    label(w, h) {
      const { renderer } = booth, began = performance.now();
      aimAt(w, h);
      const target = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), px = new Uint8Array(w * h * 4);
      const read = () => { renderer.setRenderTarget(target); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, camera); renderer.readRenderTargetPixels(target, 0, 0, w, h, px); };
      const empty = () => items.map(() => ({ n: 0, x0: w, y0: h, x1: -1, y1: -1 }));
      const count = (into, mask) => { for (let y = 0; y < h; y++) for (let x = 0, p = y * w * 4; x < w; x++, p += 4) { const id = px[p]; if (!id) { continue; } const c = into[id - 1], Y = h - 1 - y; if (mask) mask[Y * w + x] = id; c.n++; if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (Y < c.y0) c.y0 = Y; if (Y > c.y1) c.y1 = Y; } };
      const mask = new Uint8Array(w * h), seen = empty(), whole = empty();
      flatly(() => {
        read(); count(seen, mask);
        set.visible = false;
        for (const it of items) it.object.visible = false;
        for (const it of items) { it.object.visible = true; read(); count(whole); it.object.visible = false; }
        for (const it of items) it.object.visible = true;
        set.visible = true;
      });
      renderer.setRenderTarget(null);
      target.dispose();
      const v = new THREE.Vector3(), clamp = (n, hi) => Math.min(hi, Math.max(0, n));
      const list = items.map((it, i) => {
        const s = seen[i], a = whole[i];
        // The box around every vertex of the model, as the camera projects it
        let X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9;
        it.object.updateMatrixWorld(true);
        for (const q of it.points) { v.fromArray(q).applyMatrix4(it.object.matrixWorld).project(camera); const x = ((v.x + 1) / 2) * w, y = ((1 - v.y) / 2) * h; X0 = Math.min(X0, x); X1 = Math.max(X1, x); Y0 = Math.min(Y0, y); Y1 = Math.max(Y1, y); }
        const cut = X0 < 0 || Y0 < 0 || X1 > w || Y1 > h, full = [clamp(X0, w), clamp(Y0, h), clamp(X1, w), clamp(Y1, h)];
        return { id: i + 1, title: it.title, cls: it.cls, box: s.n ? [s.x0, s.y0, s.x1 - s.x0 + 1, s.y1 - s.y0 + 1] : null, full: [full[0], full[1], full[2] - full[0], full[3] - full[1]], alone: a.n ? [a.x0, a.y0, a.x1 - a.x0 + 1, a.y1 - a.y0 + 1] : null, pixels: s.n, all: a.n, hidden: a.n ? 1 - s.n / a.n : 1, cut };
      });
      // How far two independent ways of finding the box differ, where both see the whole item.
      const free = list.filter((o) => o.pixels && o.pixels === o.all && !o.cut), off = free.map((o) => Math.max(Math.abs(o.box[0] - o.full[0]), Math.abs(o.box[1] - o.full[1]), Math.abs(o.box[0] + o.box[2] - o.full[0] - o.full[2]), Math.abs(o.box[1] + o.box[3] - o.full[1] - o.full[3])));
      return { w, h, list, mask, agree: { items: free.length, off: Math.max(0, ...off) }, ms: performance.now() - began };
    },
    dispose() { clear(); scene.remove(light); light.dispose(); black.dispose(); for (const m of ids.values()) m.dispose(); releaseKinds(); },
  };
}
// Run lengths down the columns, starting with the zeros: the uncompressed form used by COCO. And back.
export function runs(mask, w, h, id) {
  const counts = [];
  let on = false, n = 0;
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { const v = mask[y * w + x] === id; if (v === on) n++; else { counts.push(n); n = 1; on = v; } }
  counts.push(n);
  return counts;
}
export function unrun(counts, w, h) {
  const out = new Uint8Array(w * h);
  let p = 0, on = 0;
  for (const c of counts) { if (on) for (let i = p; i < p + c; i++) out[(i % h) * w + Math.floor(i / h)] = 1; p += c; on = 1 - on; }
  return out;
}
