/* Rest poses: the ways a bottle can lie still, computed from its hull, and checked by dropping it. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { random } from "./lib/pilota-can.js";
import { disposeScene, el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { bodyOf, copyOf, loadKinds, releaseKinds } from "./lib/b12-items.js";
import { STYLE, makeSet, massMark, num, once, rod, shell, table, tile, tilesOf, turner, work } from "./lib/b12-kit.js";
import { poseOfDown, shellCenter, stablePoses } from "./lib/b12-poses.js";

const BOTTLES = [["plastic", "Plastic"], ["glass", "Glass"], ["spray", "Spray bottle"]], DROPS = 200, HEIGHT = 0.3, DEG = 180 / Math.PI;
const cache = new Map();
async function study(name) {
  if (!cache.has(name)) {
    const kind = (await loadKinds([name]))[name], center = shellCenter(kind.group), poses = stablePoses(kind.points, center);
    cache.set(name, { name, kind, center, poses, groups: titles(poses.groups), drops: null });
  }
  return cache.get(name);
}
function titles(groups) {
  const sides = groups.filter((g) => g.kind === "side"), count = { up: 0, down: 0 };
  return groups.map((g) => {
    let title = { up: "Upright", down: "Upside down", side: "On its side" }[g.kind];
    if (g.kind === "side" && sides.length > 1) { const n = g.face.n; title = Math.abs(n[0]) > Math.abs(n[2]) ? "Flat on its side" : n[2] > 0 ? "On its front" : "On its back"; }
    if (g.kind !== "side" && count[g.kind]++) title += `, leaning`;
    return Object.assign(g, { title });
  });
}
// Drops it from a spread of directions in a worker, and counts which pose each one ends in.
async function drop(s) {
  const r = random(7, s.name), turns = Array.from({ length: DROPS }, () => { const a = r(), b = r() * Math.PI * 2, c = r() * Math.PI * 2; return [Math.sqrt(1 - a) * Math.sin(b), Math.sqrt(1 - a) * Math.cos(b), Math.sqrt(a) * Math.sin(c), Math.sqrt(a) * Math.cos(c)]; });
  const { result: out, ms } = await work("drops", { body: bodyOf(s.kind, { center: s.center, parts: [s.poses.hull.verts] }), turns, height: HEIGHT }, true), q = new THREE.Quaternion(), hits = new Map();
  let other = 0;
  for (const o of out) { const g = o.settled ? poseOfDown(s.poses, new THREE.Vector3(0, -1, 0).applyQuaternion(q.fromArray(o.q).invert()).toArray()) : null; if (g) hits.set(g, (hits.get(g) ?? 0) + 1); else other++; }
  return { hits, other, seconds: ms / 1000 };
}

// One pose: the bottle resting on a face, its footing, and its weight.
function showPose(set, s, g) {
  const o = new THREE.Group(), body = copyOf(s.kind), f = g.face, turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...f.n), new THREE.Vector3(0, -1, 0)), axis = new THREE.Vector3(0, 1, 0).applyQuaternion(turn);
  const yaw = Math.hypot(axis.x, axis.z) > 0.3 ? new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(axis.z, axis.x)) : new THREE.Quaternion();
  const q = yaw.multiply(turn), at = (p) => new THREE.Vector3(p[0] - s.center[0], p[1] - s.center[1], p[2] - s.center[2]).applyQuaternion(q).add(new THREE.Vector3(0, f.h, 0)).toArray();
  body.quaternion.copy(q);
  body.position.fromArray(at([0, 0, 0]));
  const loop = f.loop.map(at).map((p) => [p[0], 0.0012, p[2]]), foot = shell([loop], 0xffc21a, { opacity: 0.85, edges: false, width: 0.0014 });
  foot.children.forEach((m) => { m.material.depthTest = false; m.material.transparent = true; m.renderOrder = 22; });
  foot.children.at(-1).material.color.set(0xb35c00);
  const c = at(s.center), mark = massMark(0.0075), line = rod([[c[0], 0, c[2]], c], 0.0013, 0x16181c, { depthTest: false, dash: 0.009 });
  mark.position.fromArray(c);
  o.add(body, foot, mark, line);
  set.table.add(o);
  return { body, free() { body.removeFromParent(); o.removeFromParent(); disposeScene(o); } };
}
const SET = { target: [0, 0.105, 0], reach: 0.14, rise: 0.135, span: 0.36, floor: "asphalt", sky: 0xc3c6c9, power: 2.3, env: 0.7, fog: false };

async function body(root, { state }) {
  const booth = makeBooth(), look = { yaw: 0.35, pitch: 0.3 }, sets = [0, 1, 2].map(() => makeSet(booth, SET)), list = [tile(""), tile(""), tile("")], grid = tilesOf(list, { columns: 3, height: "clamp(240px,52vh,590px)", phoneHeight: "230px" });
  const facts = el("div"), notes = el("div", { className: "pt-card" });
  root.append(el("style", { textContent: STYLE + `.b12-bars{display:grid;gap:3px}.b12-bar{display:grid;grid-template-columns:150px minmax(0,1fr);gap:8px;align-items:center;font-size:13px;color:var(--mute)}.b12-bar i{display:block;height:12px;border-radius:0 4px 4px 0}.b12-bar div{display:flex;align-items:center;gap:6px}.b12-bar div b{color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}` }), el("div", { className: "b12" }, grid, el("div", { className: "pt-cols" }, facts, notes)));
  let shown = [], now = null, dead = false, busy = false;
  const pct = (v) => (v >= 0.0995 ? `${num(v * 100)}%` : `${num(v * 100, 1)}%`);
  const say = () => {
    const s = now, d = s.drops;
    s.groups.slice(0, 3).forEach((g, i) => {
      list[i].title.textContent = g.title;
      list[i].say(
        el("span", {}, "Reached from ", el("strong", { textContent: pct(g.share) }), " of all directions"),
        g.faces.length > 1 ? `${g.faces.length} faces of the hull, counted as one${g.roll ? `. Rolls to the next past ${num(g.roll.lean * DEG, 1)}°` : ""}` : `1 face of the hull${g.out ? `. Topples past ${num(g.out.lean * DEG, 1)}°` : ""}`,
        el("span", {}, "Its weight must rise ", el("strong", { textContent: `${num(g.lift * 1000, 1)} mm` }), " to leave this pose"));
    });
    const bars = (g) => el("div", { className: "b12-bars" }, ...[[g.share, "#2f7de0", "computed"], [d ? (d.hits.get(g) ?? 0) / DROPS : null, "#e08a10", "dropped"]].map(([v, color, word]) => el("div", { className: "b12-bar", style: "grid-template-columns:minmax(0,1fr)" }, el("div", {}, el("i", { style: `width:${v === null ? 0 : v * 62}%;background:${color}` }), el("b", { textContent: v === null ? "…" : word === "computed" ? pct(v) : `${d.hits.get(g) ?? 0} of ${DROPS}` })))));
    facts.replaceChildren(el("h3", { textContent: "Where it ends up" }), el("div", { className: "b12-legend" }, el("span", {}, el("i", { className: "b12-key", style: "background:#2f7de0" }), "Computed from the hull"), el("span", {}, el("i", { className: "b12-key", style: "background:#e08a10" }), `Counted from ${DROPS} simulated drops`)),
      table(["Pose", "Share", "Weight height"], s.groups.map((g) => [g.title, bars(g), `${num(g.face.h * 1000)} mm`])), d ? el("p", { className: "b12-note", textContent: `Dropped from ${HEIGHT * 100} cm, each turned a different way. ${d.other ? `${d.other} matched no pose, or were still moving after 8 s. ` : "All of them matched a pose. "}Took ${num(d.seconds, 1)} s.` }) : el("p", { className: "b12-note", textContent: "Dropping…" }));
    facts.querySelector("th:nth-child(2)").classList.remove("num");
    for (const t of facts.querySelectorAll("td:nth-child(2)")) { t.style.width = "56%"; t.classList.remove("num"); }
    notes.replaceChildren(el("h3", { textContent: "How it is worked out" }),
      el("p", { textContent: `The hull has ${num(s.poses.hull.verts.length)} corners and ${num(s.poses.hull.faces.length)} flat faces. A face is a pose if the weight, dropped straight onto it, lands inside its outline: the yellow footing. ${num(s.poses.list.filter((f) => f.stable).length)} of them are, and faces that are alike make one pose.` }),
      el("p", { textContent: "The share starts with how much of all directions each face covers, seen from the middle of the weight. Where a face can't hold, it tips onward over the edge the weight is furthest past until one does. That assumes it is set down gently, with no speed and no bounce." }),
      el("p", { textContent: "Assumed: the bottle is empty, every bit of its surface weighs the same, and the ground is flat and hard. The dropped bottle collides as the same hull, slides and rolls with friction, and spins as if it were solid." }));
  };
  async function choose(name) {
    const s = await study(name);
    if (dead) return;
    for (const x of shown) x.free();
    now = s;
    shown = s.groups.slice(0, 3).map((g, i) => showPose(sets[i], s, g));
    // One frame for all three, so they keep one scale
    const top = Math.max(...shown.map((x) => new THREE.Box3().setFromObject(x.body, true).max.y));
    for (const set of sets) Object.assign(set.view, { target: [0, top / 2 - 0.005, 0], reach: 0.135, rise: Math.max(0.09, top * 0.56) });
    say(); tiles.schedule();
    if (!s.drops) drop(s).then((d) => { s.drops = d; if (!dead && now === s) say(); }, (err) => { if (!dead) console.error(err); });
  }
  const tiles = makeTiles(grid, list.map((t, i) => ({ canvas: t.canvas, draw: (c) => { if (now) sets[i].draw(c, look); } })), { turn: turner(look) });
  await choose(state.bottle);
  return {
    async update(s, key) { if (key === "bottle") { state = s; if (busy) return; busy = true; try { for (let want = null; want !== state.bottle;) { want = state.bottle; await choose(want); } } finally { busy = false; } } },
    dispose() { dead = true; tiles.dispose(); for (const x of shown) x.free(); for (const s of sets) s.free(); releaseKinds(); booth.free(); },
  };
}

const lesson = {
  id: "rest-poses",
  title: "Rest poses",
  intro: "The three likeliest ways a bottle can lie still, found from its convex hull. Yellow is the face it stands on, and the checkered ball is the middle of its weight.",
  look: "Before reading the numbers, guess: which pose is hardest to knock out of, and which would you never find on a street? Compare the footing with how high the weight sits above it. Change the bottle. What does the computed share get right about the drops, and where do they part ways? Which poses would you store with an item, and which would you leave out?",
  controls: [{ key: "bottle", label: "Bottle", type: "choice", value: "plastic", options: BOTTLES }],
  body,
};

const picture = once(async () => {
  const s = await study("plastic"), booth = makeBooth(), c = el("canvas", { width: 640, height: 400 });
  s.groups.slice(0, 3).forEach((g, i) => { const set = makeSet(booth, { ...SET, size: 512 }), p = showPose(set, s, g); set.view.reach = 0.135; set.draw(c, { yaw: 0.35, pitch: 0.3 }, 213, 400, i * 213 + (i ? 1 : 0), 0); p.free(); set.free(); });
  releaseKinds(); booth.free();
  return c.toDataURL("image/png");
});
export async function mount(stage) { mountCard(stage, await picture(), lesson); }
