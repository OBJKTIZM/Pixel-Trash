/* Containers: an inside volume and an opening, worked out from the container's own polygons and put to use. */
import * as THREE from "three";
import { disposeScene, el, makeBooth } from "../../app/booth.js";
import { random } from "../../examples/lib/pilota-can.js";
import { buildContainer, tryOpening } from "../../examples/lib/b12-bin.js";
import { massOf, hullOf } from "../../examples/lib/b12-hull.js";
import { bodyOf, copyOf, loadKinds } from "../../examples/lib/b12-items.js";
import { PALETTE, makeSet, num, pose, rod, shell, work } from "../../examples/lib/b12-kit.js";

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

// Each window's own starting angle. Dragging turns all three by the same amount.
const LOOKS = [{ yaw: 0.5, pitch: 0.5 }, { yaw: 0.25, pitch: 0.3 }, { yaw: 0.5, pitch: 0.36 }];
const cm = (v) => num(v * 100), strong = (t) => el("strong", { textContent: t });

export default {
  title: "Containers",
  intro: "A container with its inside volume in blue and its opening in yellow, then with its front cut away to show what is in it. In the third view, one item is held over the opening in the position that fits best.",
  about: "A bin or box needs two facts besides its shape: how much fits inside, and what fits through the opening. They are separate limits, since something with little volume can still be too wide to get in. Loose items leave gaps, so a container looks full before its volume is used up.",
  notes: "The volume is added up from the polygons of the inside, closed off flat at the opening. The space the items take is the volume of their simple collision shapes, so an open tin counts as full. An item is inside if its middle is below the rim. To go in, an item must have some way to be turned so that its shadow, straight down, fits the opening. Thousands of turns are tried, in steps, so a very tight fit could be missed. Items are stiff here: a real bag would squash. The items inside were dropped in by simulation and left to settle.",
  tools: [
    { key: "container", label: "Container", type: "choice", value: "bin", options: [["bin", "Wheeled bin"], ["carton", "Carton"]] },
    { key: "count", label: "Items dropped in", type: "slider", min: 5, max: 60, step: 5, value: 40 },
    { key: "item", label: "Try to put in", type: "choice", value: "tyre", options: TRY },
  ],
  async start(state, kit) {
    const booth = makeBooth();
    booth.renderer.localClippingEnabled = true;
    let scenes = null, held = null, tried = null, heap = null, t = null, busy = false;
    const clearItems = () => { for (const o of held?.objects ?? []) o.removeFromParent(); };
    // The container and the item to try change at once. The items inside have to settle first.
    function build() {
      if (scenes?.c.name === state.container) return;
      const next = buildScenes(booth, state.container, 1024);
      clearItems(); tried?.free(); scenes?.free();
      held = tried = null; scenes = next;
    }
    async function tryIt() {
      const { container, item } = state, a = await attempt(scenes.c, item);
      if (state.container !== container || state.item !== item) return;
      tried?.free();
      t = a; tried = placeTry(scenes, a);
      kit.refresh();
    }
    // One simulation at a time: the latest choice is picked up when the last one is done.
    async function settle() {
      if (busy) return;
      busy = true;
      try {
        for (;;) {
          const { container, count } = state, h = await fill(container, count, scenes.c.walls);
          if (state.container !== container || state.count !== count) continue;
          clearItems();
          heap = h; held = placeItems(scenes, h);
          break;
        }
      } finally { busy = false; kit.refresh(); }
    }
    const update = (key) => { build(); return Promise.all([key === "count" ? null : tryIt(), key === "item" ? null : settle()]); };
    await update();
    const name = () => TRY.find(([k]) => k === t.kind.name)[1], liters = (v) => num(v * 1000, 1);
    const draw = (i) => (c, look) => scenes.draw[i](c, { yaw: LOOKS[i].yaw + look.yaw, pitch: Math.min(1.4, Math.max(0.05, LOOKS[i].pitch + look.pitch)) });
    const rows = () => {
      const { c } = scenes, [w, d] = c.mouth;
      return [
        ["Inside volume", `${liters(c.volume)} liters`], ["Opening, width × depth", `${cm(w)} × ${cm(d)} cm`], ["Opening, area", `${num(c.area * 1e4)} cm²`],
        ["Items inside: middle below the rim", held ? `${held.inside} of ${heap.items.length}` : "…"], ["Heaped above, fell out", held ? `${held.heaped}, ${held.out}` : "…"],
        ["Space the items inside take", held ? `${num(held.liters, 1)} liters` : "…"], ["Rest of the inside", held ? `${num(c.volume * 1000 - held.liters, 1)} liters` : "…"],
        ["Highest item", held ? (held.top > c.rim ? `${cm(held.top - c.rim)} cm above the rim` : `${cm(c.rim - held.top)} cm below the rim`) : "…"], [`${name()}, simple shape`, `${num(volumeOf(t.kind))} liters`],
      ];
    };
    const pick = (list, ...at) => at.map((i) => list[i]);
    return {
      look: { yaw: 0, pitch: 0 }, lo: -0.4, hi: 1,
      windows: [
        { label: "Inside and opening", aspect: 0.65, draw: draw(0), lines: () => [el("span", {}, "Inside: ", strong(`${num(scenes.c.volume * 1000)} liters`)), el("span", {}, "Opening: ", strong(`${cm(scenes.c.mouth[0])} × ${cm(scenes.c.mouth[1])} cm`))] },
        { label: () => (busy ? "Cut open: settling…" : "Cut open"), aspect: 0.65, draw: draw(1), lines: () => (held ? [
          el("span", {}, strong(`${held.inside} of ${heap.items.length}`), ` items are inside${held.heaped || held.out ? `, ${held.heaped} heaped, ${held.out} out` : ""}`),
          el("span", {}, "They take ", strong(`${num(held.liters)} liters`), `, ${num((held.liters / (scenes.c.volume * 1000)) * 100)}% of the inside`)] : ["…", "…"]) },
        { label: () => `${name()}: ${t.size <= 1 ? "goes in" : "too big"}`, aspect: 0.65, draw: draw(2), lines: () => [
          el("span", {}, "Best-fitting shadow spans ", strong(`${cm(t.need[0])} × ${cm(t.need[1])} cm`)), `${num(t.size * 100)}% of the opening's size, best of ${num(t.tested)} turns`] },
      ],
      numbers: () => pick(rows(), 2, 4, 6, 7, 8),
      table: () => ({ head: ["Worked out here", scenes.c.title], rows: rows() }),
      update,
    };
  },
};
