/* Rest poses: the ways a bottle can lie still, computed from its hull, and checked by dropping it. */
import * as THREE from "three";
import { disposeScene, el, makeBooth } from "../../app/booth.js";
import { random } from "../../examples/lib/pilota-can.js";
import { say } from "../../examples/lib/b06-kit.js";
import { bodyOf, copyOf, loadKinds } from "../../examples/lib/b12-items.js";
import { makeSet, massMark, num, rod, shell, work } from "../../examples/lib/b12-kit.js";
import { poseOfDown, shellCenter, stablePoses } from "../../examples/lib/b12-poses.js";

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

const pct = (v) => (v >= 0.0995 ? `${num(v * 100)}%` : `${num(v * 100, 1)}%`), strong = (t) => el("strong", { textContent: t });

// Every pose's share, computed above and dropped below, on one scale from nothing to all.
const BLUE = "#6f8cf5", AMBER = "#e08a10";      // readable on a light and a dark tile
function drawShares(canvas, s) {
  const c = canvas.getContext("2d"), { width: w, height: h } = canvas, k = Math.min(2, devicePixelRatio || 1), n = s.groups.length, ink = getComputedStyle(canvas).color;
  const narrow = w < 300 * k, pad = Math.max(10 * k, w * 0.04), size = Math.min(14 * k, narrow ? w / 16 : 14 * k, h / (n * (narrow ? 3 : 2.1) + 2.4)), text = { size, color: ink, weight: 400, halo: "transparent", align: "left" };
  c.clearRect(0, 0, w, h);
  // A narrow window has its pose names above the bars, a wide one has them beside.
  const top = size * 2.6, row = (h - top - size * 0.4) / n, left = narrow ? pad : pad + size * Math.max(6, Math.max(...s.groups.map((g) => g.title.length)) * 0.52 + 0.8), full = w - left - pad - size * 5.4;
  let x = pad;
  for (const [color, word] of [[BLUE, narrow ? "Computed" : "Computed from the hull"], [AMBER, narrow ? `${DROPS} drops` : `${DROPS} simulated drops`]]) {
    c.fillStyle = color; c.fillRect(x, size * 0.95, size * 0.8, size * 0.8);
    say(c, word, x + size * 1.2, size * 1.4, text);
    x += size * 1.2 + c.measureText(word).width + size * 1.2;
  }
  s.groups.forEach((g, i) => {
    const y = top + row * (i + 0.5), bar = Math.min(size * 0.9, row * (narrow ? 0.28 : 0.36)), mid = narrow ? y + bar * 0.7 : y, got = s.drops && (s.drops.hits.get(g) ?? 0);
    say(c, g.title, pad, narrow ? mid - bar * 1.9 : y, text);
    [[g.share, pct(g.share), BLUE], [got === null ? 0 : got / DROPS, got === null ? "dropping…" : `${got} of ${DROPS}`, AMBER]].forEach(([v, word, color], j) => {
      const yy = mid + (j ? bar * 0.12 : -bar * 1.12);
      c.fillStyle = "rgba(128,128,128,.2)"; c.fillRect(left, yy, full, bar);
      c.fillStyle = color; c.fillRect(left, yy, v ? Math.max(k, full * v) : 0, bar);
      say(c, word, left + full + size * 0.5, yy + bar / 2, { ...text, size: Math.min(size, bar * 1.25) });
    });
  });
}

export default {
  title: "Rest poses",
  intro: "The three likeliest ways a bottle can lie still, found from its convex hull. Yellow is the face it stands on, the checkered ball is the middle of its weight, and the bars show how often it ends up each way.",
  about: "Most items can lie still in only a few ways, and these can be worked out from the shape and the middle of its weight. Storing them lets a game scatter items that look as if they fell there. A pose holds when the weight lands inside its footing, and a wide footing with low weight is hardest to knock over.",
  notes: `A face is a pose if the weight, dropped straight onto it, lands inside its outline: the yellow footing. Faces that are alike make one pose. The share starts with how much of all directions each face covers, seen from the middle of the weight. Where a face can't hold, it tips onward over the edge the weight is furthest past until one does. That assumes it is set down gently, with no speed and no bounce. Assumed: the bottle is empty, every bit of its surface weighs the same, and the ground is flat and hard. The dropped bottle collides as the same hull, slides and rolls with friction, and spins as if it were solid. It falls from ${HEIGHT * 100} cm, turned a different way each time.`,
  tools: [{ key: "bottle", label: "Bottle", type: "choice", value: "plastic", options: BOTTLES }],
  async start(state, kit) {
    const booth = makeBooth(), sets = [0, 1, 2].map(() => makeSet(booth, SET));
    let shown = [], now = null, busy = false;
    async function choose(name) {
      const s = await study(name);
      for (const x of shown) x.free();
      now = s;
      shown = s.groups.slice(0, 3).map((g, i) => showPose(sets[i], s, g));
      // One frame for all three, so they keep one scale
      const top = Math.max(...shown.map((x) => new THREE.Box3().setFromObject(x.body, true).max.y));
      for (const set of sets) Object.assign(set.view, { target: [0, top / 2 - 0.005, 0], reach: 0.135, rise: Math.max(0.09, top * 0.56) });
      kit.refresh();
      if (!s.drops && !s.going) { s.going = true; drop(s).then((d) => { s.drops = d; if (now === s) kit.refresh(); }, (err) => console.error(err)).finally(() => { s.going = false; }); }
    }
    await choose(state.bottle);
    // The bars are drawn in the page's colors, so a change of theme redraws them.
    new MutationObserver(kit.draw).observe(document.documentElement, { attributeFilter: ["data-theme"] });
    matchMedia("(prefers-color-scheme: light)").addEventListener("change", kit.draw);
    const faces = (g) => (g.faces.length > 1 ? `${g.faces.length}, counted as one` : "1"), lean = (g) => (g.faces.length > 1 ? (g.roll ? `${num(g.roll.lean * DEG, 1)}°` : "") : g.out ? `${num(g.out.lean * DEG, 1)}°` : "");
    return {
      look: { yaw: 0.35, pitch: 0.3 }, lo: 0.03, hi: 1.4,
      windows: [
        ...[0, 1, 2].map((i) => ({ label: () => now.groups[i]?.title ?? "", aspect: 1.5, draw: (c, look) => sets[i].draw(c, look), lines: () => { const g = now.groups[i]; return g ? [
          el("span", {}, "Reached from ", strong(pct(g.share)), " of all directions"),
          el("span", {}, "Its weight must rise ", strong(`${num(g.lift * 1000, 1)} mm`), " to leave this pose")] : []; } })),
        { label: "Where it ends up", get aspect() { return innerWidth <= 760 ? 0.75 : 1.5; }, draw: (c) => drawShares(c, now), lines: () => { const d = now.drops; return d ? [d.other ? `${d.other} matched no pose, or were still moving after 8 s` : "All of the drops matched a pose", `Took ${num(d.seconds, 1)} s`] : ["Dropping…"]; } },
      ],
      numbers: () => [["The hull", `${num(now.poses.hull.verts.length)} corners, ${num(now.poses.hull.faces.length)} faces`], ["Rests on", `${num(now.poses.list.filter((f) => f.stable).length)} of those faces`], ...now.groups.slice(0, 3).map((g) => [g.title, `weight ${num(g.face.h * 1000)} mm up`])],
      table: () => ({ head: ["Pose", "Computed share", "Dropped", "Weight height", "Must rise to leave", "Faces of the hull", "Topples, or rolls to the next, past"], rows: now.groups.map((g) => [g.title, pct(g.share), now.drops ? `${now.drops.hits.get(g) ?? 0} of ${DROPS}` : "…", `${num(g.face.h * 1000)} mm`, `${num(g.lift * 1000, 1)} mm`, faces(g), lean(g)]) }),
      async update() { if (busy) return; busy = true; try { for (let want = null; want !== state.bottle;) { want = state.bottle; await choose(want); } } finally { busy = false; } },
    };
  },
};
