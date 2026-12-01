/* Weight distribution: one spray can with four places for its weight, pushed over or laid on a slope. */
import * as THREE from "three";
import { loadTestModel } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { ASSUMED, holdSlope, letGo, makeCans, measureCan, rollDown, tippingAngle } from "./lib/b12-balance.js";
import { PALETTE, STYLE, calm, floorOf, makeClock, makeSet, massMark, num, once, release, rod, sample, table, tile, tilesOf, turner } from "./lib/b12-kit.js";

const DEG = Math.PI / 180, RAMP = { long: 0.42, start: -0.16, run: 0.28 };
const deg = (a) => `${num(a / DEG, 1)}°`;
const prepare = once(async () => { const group = await loadTestModel("e-aerosol-can"), m = measureCan(group), cans = makeCans(m); return { group, m, cans: cans.map((c) => ({ ...c, tips: tippingAngle(c, m.base), holds: holdSlope(c.at(0).x, m.wide) })) }; });

// The can's own materials, with a quarter cut away (x and z above zero) and bare metal inside.
function cutMaterial(m, planes) {
  const c = m.clone();
  Object.assign(c, { side: THREE.DoubleSide, clippingPlanes: planes, clipIntersection: true });
  c.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <alphatest_fragment>", "#include <alphatest_fragment>\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(0.42, 0.43, 0.44);"); };
  c.customProgramCacheKey = () => "b12-cut";
  return c;
}
/* What shows of the liquid through the missing quarter: two cut faces and the surface. Its surface stays level while the can leans by t: height = deep + x tan(t). */
function liquidGeometry(r, deep, t, top) {
  const n = 24, pos = [], index = [], k = Math.tan(Math.min(t, 1.2)), at = (x) => Math.min(top, Math.max(0.0002, deep + x * k));
  const put = (x, y, z) => { pos.push(x, y, z); return pos.length / 3 - 1; };
  const q = (a, b, c, d) => index.push(a, b, c, a, c, d);
  for (let i = 0; i < n; i++) {                      // a from 90° to 360°, measured from +z toward +x
    const [a0, a1] = [i, i + 1].map((j) => Math.PI / 2 + (j / n) * Math.PI * 1.5), p = [a0, a1].map((a) => [Math.sin(a) * r, Math.cos(a) * r]);
    index.push(put(0, at(0), 0), put(p[0][0], at(p[0][0]), p[0][1]), put(p[1][0], at(p[1][0]), p[1][1]));
    index.push(put(0, 0, 0), put(p[1][0], 0, p[1][1]), put(p[0][0], 0, p[0][1]));
  }
  q(put(0, 0, 0), put(r, 0, 0), put(r, at(r), 0), put(0, at(0), 0));
  q(put(0, 0, 0), put(0, at(0), 0), put(0, at(0), r), put(0, 0, r));
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
function stripGeometry({ half, chord, length }, r) {
  const s = new THREE.Shape(), n = 10;
  for (let i = 0; i <= n; i++) { const a = -half + (2 * half * i) / n; s.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  s.lineTo(chord, r * Math.sin(half));
  return new THREE.ExtrudeGeometry(s, { depth: length, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, 0.006, 0);
}

function buildTile(booth, data, can, size = 1024) {
  const { m } = data, planes = [new THREE.Plane(), new THREE.Plane()], local = [new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];
  const set = makeSet(booth, { target: [0.03, 0.095, 0], reach: 0.135, rise: 0.125, span: 0.34, floor: null, sky: 0xc9c6bf, power: 2.3, env: 0.75, fog: false, from: [-0.8, 1.7, 1.3] });
  const floor = floorOf("wood", { size, half: 4 });
  set.scene.add(floor);
  const ramp = new THREE.Group(), plank = floorOf("wood", { size, half: 0.5 });
  plank.geometry.dispose(); plank.geometry = new THREE.BoxGeometry(RAMP.long, 0.02, 0.26); plank.geometry.translate(0, -0.01, 0);
  { const p = plank.geometry.attributes; for (let i = 0; i < p.position.count; i++) p.uv.setXY(i, p.position.getX(i) / 1.2 + 0.3, p.position.getZ(i) / 1.2 + 0.43); }
  plank.material.color.set(0xd9c7a6); plank.castShadow = true;
  ramp.add(plank);
  set.table.add(ramp);
  const body = data.group.clone(true), lean = new THREE.Group(), spin = new THREE.Group(), pivot = new THREE.Group();
  body.traverse((o) => { if (o.isMesh) { o.material = cutMaterial(o.material, planes); o.castShadow = o.receiveShadow = true; } });
  // The can is drawn turned, so its name is on the part that is left.
  body.rotation.y = -1.25;
  spin.add(body); lean.add(spin); set.table.add(lean, pivot);
  let wet = null;
  if (can.deep) { wet = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0x2468a8, roughness: 0.25 })); wet.position.y = 0.002; spin.add(wet); }
  if (can.strip) spin.add(new THREE.Mesh(stripGeometry(can.strip, m.inner * 0.92), new THREE.MeshStandardMaterial({ color: 0x2b5f8f, roughness: 0.85 })));
  const mark = massMark(0.0085), line = new THREE.Group(), foot = new THREE.Mesh(new THREE.ConeGeometry(0.007, 0.014, 4).rotateY(Math.PI / 4), new THREE.MeshBasicMaterial({ color: 0x16181c, toneMapped: false, depthTest: false, transparent: true }));
  foot.renderOrder = 25;
  set.table.add(mark, line, foot);
  const bars = {};
  for (const [k, c] of [["good", PALETTE.good], ["bad", PALETTE.bad]]) { bars[k] = rod([[0, 0, 0], [0, 1, 0]], 0.0016, c, { depthTest: false }); line.add(bars[k]); }
  const V = new THREE.Vector3();
  const plumb = (p, ground, ok) => { mark.position.copy(p); line.position.set(p.x, ground, p.z); line.scale.set(1, Math.max(0.001, p.y - ground), 1); bars.good.visible = ok; bars.bad.visible = !ok; };
  return {
    set,
    tip(t, ok) {
      const s = t < 0 ? -1 : 1, a = Math.abs(t);
      const k = Math.min(1, Math.max(0, (a - 0.5) / 0.8));
      set.view.target = [0.04 + 0.055 * k, 0.098 - 0.03 * k, 0]; set.view.reach = 0.085 + 0.055 * k; set.view.rise = 0.118;
      ramp.visible = false; foot.visible = true;
      lean.position.set(s * m.base, 0, 0); lean.rotation.set(0, 0, -s * a);
      spin.position.set(-s * m.base, 0, 0); spin.rotation.set(0, 0, 0);
      // Keep the lowest point of the can on the floor once it lies on its side
      lean.position.y = a > 1 ? (m.wide - m.base) * Math.max(0, Math.sin((a - 1) / 0.5708 * Math.PI / 2)) : 0;
      const c = can.at(a < 1.2 ? a : 0);
      if (wet) { wet.geometry.dispose(); wet.geometry = liquidGeometry(m.inner * 0.92, can.deep, s * Math.min(a, 1.15), m.top * 0.8); }
      foot.position.set(s * m.base, -0.004, 0);
      set.table.updateMatrixWorld(true);
      plumb(V.set(s * c.x, c.y, 0).applyMatrix4(spin.matrixWorld).applyMatrix4(set.table.matrixWorld.clone().invert()), 0, ok);
    },
    roll(psi, start, slope, ok) {
      const c = can.at(0), along = RAMP.start + (psi - start) * m.wide;
      set.view.target = [-0.02, 0.06, -0.03]; set.view.reach = 0.2; set.view.rise = 0.11;
      ramp.visible = true; foot.visible = true;
      const up = Math.sin(slope) * RAMP.long / 2 + 0.02;
      ramp.position.set(0, up, 0); ramp.rotation.z = -slope;
      const x = along * Math.cos(slope) + m.wide * Math.sin(slope), y = up - along * Math.sin(slope) + m.wide * Math.cos(slope);
      lean.position.set(x, y, -m.top / 2); lean.rotation.set(0, 0, Math.PI / 2 - psi - slope);
      spin.position.set(0, 0, 0); spin.rotation.set(Math.PI / 2, 0, 0);
      if (wet) { wet.geometry.dispose(); wet.geometry = new THREE.BufferGeometry(); }
      foot.position.set(along * Math.cos(slope), up - along * Math.sin(slope) - 0.006, 0.0);
      set.table.updateMatrixWorld(true);
      const p = V.set(c.x, c.y, 0).applyMatrix4(spin.matrixWorld).applyMatrix4(set.table.matrixWorld.clone().invert());
      p.z = 0;
      plumb(p, up - along * Math.sin(slope) - (p.x - along * Math.cos(slope)) * Math.tan(slope), ok);
    },
    draw(c, look, w, h, dx, dy) {
      set.table.rotation.y = 0;
      set.table.updateMatrixWorld(true);
      planes.forEach((p, i) => p.copy(local[i]).applyMatrix4(spin.matrixWorld));
      set.draw(c, look, w, h, dx, dy);
    },
    free() { body.traverse((o) => { if (o.isMesh) { o.material.dispose(); } }); for (const o of [...body.children]) body.remove(o); body.removeFromParent(); set.free(); },
  };
}

const LOOK = { yaw: 0.32, pitch: 0.16 };
async function body(root, { state }) {
  const data = await prepare(), { m, cans } = data, booth = makeBooth(), look = { ...LOOK };
  booth.renderer.localClippingEnabled = true;
  const built = cans.map((c) => buildTile(booth, data, c)), list = cans.map((c) => tile(c.title)), grid = tilesOf(list, { columns: 4, phone: 2, height: "clamp(230px,49vh,540px)", phoneHeight: "210px" });
  const A = ASSUMED, facts = el("div"), notes = el("div", { className: "pt-card" }, el("h3", {}, "Assumed ", sample()),
    el("p", { textContent: `Steel ${A.wall * 1000} mm thick, plastic ${A.plasticWall * 1000} mm. Full means ${A.fill * 100}% of the room inside, at ${A.liquid / 1000} kg per liter. Dried out means ${A.dried * 1000} g of set paint along one side. Centered mass is the full weight in the middle of the can's bounding box, as a solid cylinder: what you get with no weight data at all.` }),
    el("p", { textContent: "Worked out from those: every weight, every middle and every angle. A can tips when the plumb line from the middle of its weight passes the edge it leans on. Loose paint stays level as it leans. The can doesn't slip, bounce or bend. Pushed slowly: an angle only, no speed. Letting go uses a rod's inertia for the timing, which doesn't change who falls." }));
  root.append(el("style", { textContent: STYLE }), el("div", { className: "b12" }, grid, el("div", { className: "pt-cols" }, facts, notes)));
  let moving = null;
  const held = () => cans.map((c, i) => {
    if (state.test === "tip") { const a = state.tilt * DEG, stays = a < c.tips; built[i].tip(a, stays); return stays; }
    const r = rollDown(c, m.wide, state.slope * DEG, RAMP.run);
    built[i].roll(r.start, r.start, state.slope * DEG, r.held);
    return r.held;
  });
  const say = () => cans.forEach((c, i) => {
    const e = c.at(0);
    if (state.test === "tip") list[i].say(el("span", {}, `Let go at ${state.tilt}°: `, el("strong", { textContent: state.tilt * DEG < c.tips ? "stands back up" : "falls over" })), el("span", {}, "Tips past ", el("strong", { textContent: deg(c.tips) })), `Middle of weight ${num(e.y * 1000)} mm up`);
    else { const r = rollDown(c, m.wide, state.slope * DEG, RAMP.run); list[i].say(el("span", {}, `On ${state.slope}°: `, el("strong", { textContent: r.held ? "stays where it lies" : "rolls away" })), r.held ? `Holds up to ${deg(c.holds)}` : `${num(RAMP.run * 100)} cm in ${num(r.time, 2)} s`, `Middle of weight ${num(e.x * 1000)} mm off the axis`); }
  });
  const rows = () => facts.replaceChildren(table(["Worked out here", ...cans.map((c) => c.title)], [
    ["Weight", ...cans.map((c) => `${num(c.mass * 1000)} g`)], ["Middle, height", ...cans.map((c) => `${num(c.at(0).y * 1000)} mm`)], ["Middle, off the axis", ...cans.map((c) => `${num(c.at(0).x * 1000)} mm`)],
    ["Tips past", ...cans.map((c) => deg(c.tips))], ["Lies still on a slope up to", ...cans.map((c) => (c.holds < 0.002 ? "none" : deg(c.holds)))], ["Base it leans on, radius", ...cans.map(() => `${num(m.base * 1000, 1)} mm`)],
  ]));
  const tiles = makeTiles(grid, list.map((t, i) => ({ canvas: t.canvas, draw: (c) => built[i].draw(c, look) })), { turn: turner(look, 0.02, 1.2) });
  const pose = (t) => {
    let busy = false;
    moving.forEach((p, i) => {
      const n = Math.min(p.length - 1, t * 60), k = Math.floor(n), v = p[k] + ((p[k + 1] ?? p[k]) - p[k]) * (n - k);
      if (n < p.length - 1) busy = true;
      if (state.test === "tip") built[i].tip(v, Math.abs(v) < cans[i].tips); else built[i].roll(v, p[0], state.slope * DEG, p.length < 2);
    });
    return busy;
  };
  const clock = makeClock((t) => { const busy = pose(t); tiles.schedule(); return busy; });
  const reset = () => { clock.stop(); held(); say(); tiles.schedule(); };
  rows(); reset();
  return {
    update(s, key) {
      state = s;
      if (key !== "go") return reset();
      moving = state.test === "tip" ? cans.map((c) => letGo(c, m, state.tilt * DEG)) : cans.map((c) => rollDown(c, m.wide, state.slope * DEG, RAMP.run).path);
      if (calm()) { pose(1e6); tiles.schedule(); } else clock.play();
    },
    dispose() { clock.stop(); tiles.dispose(); for (const b of built) b.free(); release(data.group); booth.free(); },
  };
}

const lesson = {
  id: "weight-distribution",
  title: "Weight distribution",
  intro: "Four copies of one spray can, with a quarter cut away. Only where the weight sits differs: the checkered ball is its middle, and the line drops straight down from it. The paint inside is drawn blue.",
  look: "Set an angle, look at the plumb lines, and say out loud which cans will fall before you let go. Where does the line have to land? Which can matches the one with no weight data, and which one behaves least like it? Then switch to the slope. What would a player learn about a can by kicking it?",
  controls: [
    { key: "test", label: "Test", type: "choice", value: "tip", options: [["tip", "Push it over"], ["roll", "Lay it on a slope"]] },
    { key: "tilt", label: "Pushed to", type: "range", min: 0, max: 40, step: 1, value: 22, format: (v) => `${v}°` },
    { key: "slope", label: "Slope", type: "range", min: 1, max: 30, step: 1, value: 12, format: (v) => `${v}°` },
    { key: "go", label: "Let go", type: "action" },
  ],
  body,
};

const picture = once(async () => {
  const data = await prepare(), booth = makeBooth(), c = el("canvas", { width: 640, height: 400 });
  booth.renderer.localClippingEnabled = true;
  [0, 1].forEach((k, i) => { const b = buildTile(booth, data, data.cans[k], 512); b.tip(22 * DEG, 22 * DEG < data.cans[k].tips); b.draw(c, LOOK, 320, 400, i * 320, 0); b.free(); });
  release(data.group); booth.free();
  return c.toDataURL("image/png");
});
export async function mount(stage) { mountCard(stage, await picture(), lesson); }
