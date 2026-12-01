/* Containers: an inside volume and an opening, worked out from the container's own polygons and put to use. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { random } from "./lib/pilota-can.js";
import { disposeScene, el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { buildContainer, tryOpening } from "./lib/b12-bin.js";
import { massOf, hullOf } from "./lib/b12-hull.js";
import { bodyOf, copyOf, loadKinds, releaseKinds } from "./lib/b12-items.js";
import { BIN, asRun } from "./lib/b12-stored.js";
import { PALETTE, STYLE, makeSet, num, once, pose, rod, shell, table, tile, tilesOf, turner, work } from "./lib/b12-kit.js";

const FILL = ["crushed", "can", "plastic", "milk", "cup", "crisps", "cereal", "eggs", "glass", "tin", "crisps2", "parcel", "aerosol", "jar", "shoe", "spray", "cigs", "mug", "aerosol2", "paint"];
const TRY = [["aerosol", "Aerosol can"], ["parcel", "Parcel"], ["tyre", "Tire"], ["bag", "Rubbish bag"], ["tv", "Television"], ["pizza", "Pizza box"]];
const DEPTH = { bin: 0.88, carton: 0.4 };
const fills = new Map(), tries = new Map();
const volumeOf = (kind) => (kind.liters ??= kind.parts.reduce((n, p) => n + massOf(hullOf(p)).volume, 0) * 1000);

function contents(name, count) {
  const r = random(4, "fill"), bag = [...FILL, ...FILL, ...FILL];
  return Array.from({ length: count }, (_, i) => {
    const q = [0, 1, 2, 3].map(() => r() - 0.5), l = Math.hypot(...q), kind = bag[(i * 7 + 3) % FILL.length];
    return { name: kind, turn: q.map((v) => v / l), at: [(r() - 0.5) * (name === "bin" ? 0.1 : 0.22), DEPTH[name] + 0.28, (name === "bin" ? 0.02 : 0) + (r() - 0.5) * 0.08], v: [0, -0.8, 0], from: i * 0.15 };
  });
}
function fill(name, count, walls) {
  const key = `${name}${count}`;
  if (!fills.has(key)) fills.set(key, (async () => {
    const kinds = await loadKinds(FILL), items = contents(name, count);
    const run = await work("settle", { bodies: [...items.map((i) => bodyOf(kinds[i.name], { ...i, mass: 0.2 * Math.sqrt(kinds[i.name].mass) })), ...walls.map((w) => ({ still: true, friction: 0.35, parts: [w] }))], seconds: count * 0.15 + 5 });
    return { kinds, items, run };
  })().catch((e) => { fills.delete(key); throw e; }));
  return fills.get(key);
}
async function attempt(c, what) {
  const key = c.name + what;
  if (!tries.has(key)) { const kind = (await loadKinds([what]))[what]; tries.set(key, { kind, ...tryOpening(kind.points, c) }); }
  return tries.get(key);
}
// Where a settled item's middle is: "in" under the rim, "heaped" above the opening, or "out".
function whereIs(c, p, q, kind) {
  const m = kind.middle ??= new THREE.Box3().setFromPoints(kind.points.map((x) => new THREE.Vector3(...x))).getCenter(new THREE.Vector3());
  const v = m.clone().applyQuaternion(q).add(p), top = c.opening, n = top.length;
  for (let i = 0; i < n; i++) { const a = top[i], b = top[(i + 1) % n]; if ((b[0] - a[0]) * (v.z - a[2]) - (b[2] - a[2]) * (v.x - a[0]) < 0) return "out"; }
  return v.y > c.rim ? "heaped" : "in";
}
const outline = (c, color, r = 0.006) => rod([...c.opening, c.opening[0]].map((p) => [p[0], p[1] + 0.004, p[2]]), r, color, { depthTest: false });
const insideShell = (c, color, opacity) => { const n = c.opening.length, polys = [[...c.inner[0]]]; for (let j = 1; j < c.inner.length; j++) for (let i = 0; i < n; i++) polys.push([c.inner[j - 1][i], c.inner[j - 1][(i + 1) % n], c.inner[j][(i + 1) % n], c.inner[j][i]]); return shell(polys, color, { opacity, edges: false }); };

function buildScenes(booth, name, size) {
  const c = buildContainer(name), w = name === "bin" ? { reach: 0.42, rise: 0.56, y: 0.45 } : { reach: 0.5, rise: 0.34, y: 0.26 };
  const make = () => makeSet(booth, { target: [0, w.y, 0], reach: w.reach, rise: w.rise, span: 1.1, floor: "concrete", size, sky: 0xc1c4c6, power: 2.2, env: 0.62, from: [-0.9, 2.2, 1.4] });
  const empty = make(), cut = make(), tryIt = make(), plane = new THREE.Plane(), local = new THREE.Plane(new THREE.Vector3(0, 0, -1), name === "bin" ? 0.04 : 0.03);
  // Outside: the container as it is, its inside as a solid and its opening
  empty.table.add(c.group, outline(c, 0xffc21a));
  const solid = insideShell(c, 0x3aa0ff, 0.5);
  { const cap = shell([c.opening.map((p) => [p[0], p[1] - 0.004, p[2]])], 0x3aa0ff, { opacity: 0.35, edges: false }); solid.add(cap); }
  const n = c.opening.length;
  // The far edges of the inside, drawn through the walls
  empty.table.add(solid, rod([...c.inner[0], c.inner[0][0]], 0.0028, 0x2f8fe8, { depthTest: false }));
  for (const i of c.name === "bin" ? [2, 7, 12, 17] : [1, 4, 7, 10]) empty.table.add(rod(c.inner.map((r) => r[i % n]), 0.0028, 0x2f8fe8, { depthTest: false }));
  // Cut open: the front is clipped away. Copies of the materials carry the clipping plane.
  const half = c.group.clone(true);
  half.traverse((o) => { if (o.isMesh) { o.material = Object.assign(o.material.clone(), { clippingPlanes: [plane], side: THREE.DoubleSide }); } });
  const blue = insideShell(c, 0x3aa0ff, 0.12);
  cut.table.add(half, blue, outline(c, 0xffc21a, 0.0045));
  const third = c.group.clone(true);
  tryIt.table.add(third, outline(c, 0xffc21a));
  return {
    c, w, empty, cut, tryIt,
    draw: [(cv, look, ...r) => empty.draw(cv, look, ...r), (cv, look, ...r) => { cut.table.updateMatrixWorld(true); plane.copy(local).applyMatrix4(cut.table.matrixWorld); cut.draw(cv, look, ...r); }, (cv, look, ...r) => tryIt.draw(cv, look, ...r)],
    free(...keep) { for (const o of keep) o.removeFromParent(); third.removeFromParent(); half.traverse((o) => { if (o.isMesh) o.material.dispose(); }); half.removeFromParent(); empty.free(); cut.free(); tryIt.free(); },
  };
}
function placeItems(s, heap) {
  const objects = heap.items.map((i) => { const o = copyOf(heap.kinds[i.name]); s.cut.table.add(o); return o; });
  pose(objects, heap.run, heap.run.count - 1);
  let inside = 0, heaped = 0, liters = 0, top = 0;
  objects.forEach((o, i) => { const k = heap.kinds[heap.items[i].name]; const at = whereIs(s.c, o.position, o.quaternion, k); if (at === "in") { inside++; liters += volumeOf(k); } if (at === "heaped") heaped++; if (at !== "out") { top = Math.max(top, new THREE.Box3().setFromObject(o, true).max.y); } });
  return { objects, inside, heaped, out: objects.length - inside - heaped, liters, top };
}
function placeTry(s, t) {
  const g = new THREE.Group(), o = copyOf(t.kind), q = new THREE.Quaternion().fromArray(t.turn), fits = t.size <= 1, color = fits ? PALETTE.good : PALETTE.bad, v = new THREE.Vector3();
  let low = 9, high = -9;
  for (const p of t.kind.points) { const y = v.fromArray(p).applyQuaternion(q).y; low = Math.min(low, y); high = Math.max(high, y); }
  const up = s.c.rim + 0.16;
  o.quaternion.copy(q);
  o.position.set(s.c.middle[0] - t.mid[0], up - low, s.c.middle[1] - t.mid[1]);
  const ring = t.shadow.map(([x, z]) => [x + s.c.middle[0], s.c.rim + 0.008, z + s.c.middle[1]]), flat = shell([ring], color, { opacity: 0.45, edges: false });
  flat.children[0].material.depthTest = false; flat.renderOrder = 18; flat.children[0].renderOrder = 18;
  const line = rod([...ring, ring[0]], 0.005, color, { depthTest: false });
  g.add(o, flat, line);
  s.tryIt.table.add(g);
  const total = up + (high - low);
  s.tryIt.view.target = [0, total / 2 - 0.02, 0]; s.tryIt.view.rise = total / 2 + 0.06; s.tryIt.view.reach = Math.max(s.w.reach, Math.max(...t.need) / 2 + 0.1);
  return { fits, free() { o.removeFromParent(); g.removeFromParent(); disposeScene(g); } };
}

const LOOKS = [{ yaw: 0.5, pitch: 0.5 }, { yaw: 0.25, pitch: 0.3 }, { yaw: 0.5, pitch: 0.36 }];
async function body(root, { state }) {
  const booth = makeBooth(), list = [tile("Inside and opening"), tile("Cut open"), tile("Try to put it in")], grid = tilesOf(list, { columns: 3, height: "clamp(270px,61vh,690px)", phoneHeight: "290px" }), turn = { yaw: 0, pitch: 0 };
  booth.renderer.localClippingEnabled = true;
  const facts = el("div"), notes = el("div", { className: "pt-card" }, el("h3", { textContent: "How it is worked out" }),
    el("p", { textContent: "The volume is added up from the polygons of the inside, closed off flat at the opening. The space the items take is the volume of their simple collision shapes, so an open tin counts as full." }),
    el("p", { textContent: "To go in, an item must have some way to be turned so that its shadow, straight down, fits the opening. Thousands of turns are tried, in steps, so a very tight fit could be missed. Items are stiff here: a real bag would squash." }),
    el("p", { textContent: "The items inside were dropped in by simulation and left to settle." }));
  root.append(el("style", { textContent: STYLE }), el("div", { className: "b12" }, grid, el("div", { className: "pt-cols" }, facts, notes)));
  let scenes = null, held = null, tried = null, heap = null, t = null, dead = false, busy = false;
  const looks = () => LOOKS.map((l) => ({ yaw: l.yaw + turn.yaw, pitch: Math.min(1.4, Math.max(0.05, l.pitch + turn.pitch)) }));
  const tiles = makeTiles(grid, list.map((x, i) => ({ canvas: x.canvas, draw: (cv) => { if (scenes) scenes.draw[i](cv, looks()[i]); } })), { turn(dx, dy) { turn.yaw += dx; turn.pitch = THREE.MathUtils.clamp(turn.pitch + dy, -0.4, 1); } });
  const cm = (v) => num(v * 100);
  const mouthLines = () => { const { c } = scenes, [w, d] = c.mouth; return [el("span", {}, "Inside: ", el("strong", { textContent: `${num(c.volume * 1000)} liters` })), el("span", {}, "Opening: ", el("strong", { textContent: `${cm(w)} × ${cm(d)} cm` }))]; };
  function say() {
    const { c } = scenes, [w, d] = c.mouth, title = TRY.find(([k]) => k === t.kind.name)[1];
    list[1].say(el("span", {}, el("strong", { textContent: `${held.inside} of ${heap.items.length}` }), ` items are inside${held.heaped || held.out ? `, ${held.heaped} heaped above the rim, ${held.out} fell out` : ""}`), el("span", {}, "They take ", el("strong", { textContent: `${num(held.liters)} liters` }), `, ${num((held.liters / (c.volume * 1000)) * 100)}% of the inside`));
    list[2].title.textContent = `${title}: ${t.size <= 1 ? "goes in" : "too big"}`;
    list[2].say(el("span", {}, "Best-fitting shadow spans ", el("strong", { textContent: `${cm(t.need[0])} × ${cm(t.need[1])} cm` })), `${num(t.size * 100)}% of the opening's size, best of ${num(t.tested)} turns`);
    facts.replaceChildren(table(["Worked out here", c.title], [
      ["Inside volume", `${num(c.volume * 1000, 1)} liters`], ["Opening, width × depth", `${cm(w)} × ${cm(d)} cm`], ["Opening, area", `${num(c.area * 1e4)} cm²`], ["Items inside: middle below the rim", `${held.inside} of ${heap.items.length}`], ["Heaped above it, fell out", `${held.heaped}, ${held.out}`],
      ["Space the items inside take", `${num(held.liters, 1)} liters`], ["The rest of the inside", `${num(c.volume * 1000 - held.liters, 1)} liters`], ["Highest item", held.top > c.rim ? `${cm(held.top - c.rim)} cm above the rim` : `${cm(c.rim - held.top)} cm below the rim`], [`${title}, simple shape`, `${num(volumeOf(t.kind))} liters`],
    ]));
  }
  const clearItems = () => { for (const o of held?.objects ?? []) o.removeFromParent(); };
  async function refresh() {
    const want = { ...state };
    if (!scenes || scenes.c.name !== want.container) {
      const next = buildScenes(booth, want.container, 1024);
      clearItems(); tried?.free(); scenes?.free();
      held = tried = null; scenes = next;
    }
    list[0].say(...mouthLines());
    list[1].title.textContent = "Cut open: settling…";
    tiles.schedule();
    const [h, a] = await Promise.all([fill(want.container, want.count, scenes.c.walls), attempt(scenes.c, want.item)]);
    if (dead) return;
    clearItems(); tried?.free();
    heap = h; t = a;
    held = placeItems(scenes, h); tried = placeTry(scenes, a);
    list[1].title.textContent = "Cut open";
    say(); tiles.schedule();
  }
  await refresh();
  return {
    async update(s) {
      state = s;
      if (busy) return;
      busy = true;
      try { for (let seen = ""; seen !== JSON.stringify(state) && !dead;) { seen = JSON.stringify(state); await refresh(); } } finally { busy = false; }
    },
    dispose() { dead = true; tiles.dispose(); clearItems(); tried?.free(); scenes?.free(); releaseKinds(); booth.free(); },
  };
}

const lesson = {
  id: "containers",
  title: "Containers",
  intro: "A container with its inside volume in blue and its opening in yellow. In the middle its front is cut away to show what is in it. On the right, one item is held over the opening in the position that fits best.",
  look: "Put in more items. How full does it look when the numbers say a third, and what is the rest? Try each item over the opening: which ones have less volume than the bin but still can't get in? Switch to the carton, which is smaller: is there anything that only goes into one of the two? Which of these numbers would a game need, and which could it work out for itself?",
  controls: [
    { key: "container", label: "Container", type: "choice", value: "bin", options: [["bin", "Wheeled bin"], ["carton", "Carton"]] },
    { key: "count", label: "Items dropped in", type: "range", min: 5, max: 60, step: 5, value: 40 },
    { key: "item", label: "Try to put in", type: "choice", value: "tyre", options: TRY },
  ],
  body,
};

const picture = once(async () => {
  const booth = makeBooth(), cv = el("canvas", { width: 640, height: 400 });
  booth.renderer.localClippingEnabled = true;
  const s = buildScenes(booth, "bin", 512), h = { kinds: await loadKinds(FILL), items: contents("bin", 40), run: asRun(BIN) }, held = placeItems(s, h), t = placeTry(s, await attempt(s.c, "tyre"));
  [1, 2].forEach((k, i) => s.draw[k](cv, LOOKS[k], 320, 400, i * 320, 0));
  t.free();
  s.free(...held.objects); releaseKinds(); booth.free();
  return cv.toDataURL("image/png");
});
export async function mount(stage) { mountCard(stage, await picture(), lesson); }

// What the thumbnail's stored poses come from.
export async function stored() { return fill("bin", 40, buildContainer("bin").walls); }
