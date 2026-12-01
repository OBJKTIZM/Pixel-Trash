/* Easiest families first: a build-order ladder with a live item on each rung, and counts measured from it. */
import * as THREE from "three";
import { countMesh } from "../../app/engine.js";
import { el, makeBooth } from "../../app/booth.js";
import { RECIPES, SPRAYER_HOW, bagRandoms, buildBag, buildBottle, buildBox, buildSprayer, countNumbers } from "../../examples/lib/b04-items.js";
import { makeShot, setWires } from "../../examples/lib/b04-kit.js";

const times = (n) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
const uses = (how) => times(Object.values(SPRAYER_HOW).filter((x) => x === how).length);
const RUNGS = [
  { name: "Lathe", item: "Sauce bottle", key: "bottle", build: buildBottle, frame: { reach: 0.05, rise: 0.086, y: 0.082 }, has: "One half outline, turned around an axis. Nothing else moves.", harder: "Starting point" },
  { name: "Box", item: "Tea box", key: "box", build: buildBox, frame: { reach: 0.06, rise: 0.062, y: 0.057 }, has: "Every face needs its own picture, the right way up, with edges that line up.", harder: "Harder: pictures on faces" },
  { name: "Sheet", item: "Carrier bag", key: "bag", build: buildBag, frame: { reach: 0.165, rise: 0.172, y: 0.165 }, has: "The outline no longer gives the shape. Folds and creases have to be made up, and still look right.", harder: "Harder: shape beyond the outline" },
  { name: "Assembly", item: "Spray bottle", key: "sprayer", build: buildSprayer, frame: { reach: 0.07, rise: 0.106, y: 0.102 }, has: `Parts have to touch and line up. This one uses the lathe ${uses("lathe")} and a pushed outline ${uses("extrude")}.`, harder: "Harder: parts that fit" },
];

// Connected pieces of the texture layout: triangles joined by a corner at the same place on the model and the texture.
function uvPieces(object) {
  let total = 0;
  object.traverse((o) => {
    if (!o.isMesh || !o.geometry.index) return;
    const { index, attributes: { position: p, uv } } = o.geometry, boss = new Map(), name = [];
    for (let i = 0; i < p.count; i++) name.push([p.getX(i), p.getY(i), p.getZ(i), uv.getX(i), uv.getY(i)].map((v) => v.toFixed(5)).join());
    const find = (k) => { while (boss.get(k) !== k) k = boss.get(k); return k; };
    for (let i = 0; i < index.count; i++) { const k = name[index.getX(i)]; if (!boss.has(k)) boss.set(k, k); }
    for (let i = 0; i < index.count; i += 3) for (const j of [1, 2]) boss.set(find(name[index.getX(i + j)]), find(name[index.getX(i)]));
    total += [...boss.keys()].filter((k) => find(k) === k).length;
  });
  return total;
}
const MEASURES = [
  ["numbers", "Recipe numbers", "Numbers typed into the recipe for the shape"],
  ["randoms", "Random numbers", "Random numbers drawn from a seed while building"],
  ["pieces", "UV pieces", "Separate pieces in the texture layout"],
  ["parts", "Parts", "Separate parts"],
  ["tris", "Triangles", "Triangles"],
];
function measure(rung, object) {
  let parts = 0;
  object.traverse((o) => { if (o.isMesh) parts++; });
  return { numbers: countNumbers(RECIPES[rung.key]), randoms: rung.key === "bag" ? bagRandoms : 0, pieces: uvPieces(object), parts, tris: countMesh(object).tris };
}

/* The step an item stands on: a block that is taller on every rung, with a bar along its front.
   Lengths are in shares of the item's own height, so all four steps line up. */
const UP = [0.2, 0.35, 0.5, 0.65], HIGHEST = UP.at(-1);
function makeStep(shot, i, { reach, rise }) {
  const tall = rise * 2, high = UP[i] * tall, front = reach * 1.15, deep = reach * 2.3;
  const flat = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const block = new THREE.Mesh(new THREE.BoxGeometry(tall * 8, tall * 3, deep), new THREE.MeshStandardMaterial({ color: 0x6b6d6f, roughness: 0.95 }));
  block.position.set(0, -tall * 1.5 - 0.0006, front - deep / 2);
  block.receiveShadow = true;
  const edge = new THREE.Mesh(new THREE.PlaneGeometry(tall * 8, tall * 0.012), flat(0xffd400));
  edge.position.set(0, -tall * 0.006, front + tall * 0.002);
  const track = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flat(0x4a4c4e)), bar = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flat(0x8aa6ff));
  shot.scene.add(block, edge, track, bar);
  return {
    frame: { reach, rise: rise * (1 + HIGHEST), y: tall * (1 + HIGHEST) / 2 - high, pad: 1.06 },
    // The bar's whole length is most of what the window shows of the step's front.
    place(canvas, pitch, share) {
      const f = this.frame, aspect = canvas.width / canvas.height, half = Math.tan((shot.camera.fov * Math.PI) / 360);
      const d = Math.max(((f.rise * Math.cos(pitch) + f.reach * Math.abs(Math.sin(pitch))) * f.pad) / half, (f.reach * f.pad) / (half * aspect)) + f.reach * 0.35 - front;
      const full = 2 * d * half * aspect * 0.86, y = -tall * 0.115, thick = tall * 0.05;
      track.position.set(0, y, front + tall * 0.002); track.scale.set(full, thick, 1);
      bar.visible = share > 0;
      bar.position.set(-full * (1 - share) / 2, y, front + tall * 0.004); bar.scale.set(full * Math.max(share, 0.001), thick, 1);
    },
  };
}

export default {
  title: "Easiest families first",
  intro: "The build order as a ladder: start at 1 and climb. Each rung has a small item made in code and says what it adds to the rung below. The bars are counted from these four items, which fill their own spaces and aren't at one scale.",
  about: "Building the simplest family first means each later one adds a new problem or two instead of many at once. A turned shape comes first, then a box, a sheet, and an assembly of parts. The order comes from what each rung adds to the one below, not from any single count.",
  notes: "These counts cover the shape of one item per family, not the artwork or the time it took. The height of a step is only its place in the order. A bar's length is its share of the largest of the four.",
  tools: [
    { key: "measure", label: "Bars show", type: "choice", value: "numbers", options: MEASURES.map(([k, short]) => [k, short]) },
    { key: "wire", label: "Wireframe", type: "switch", value: false },
  ],
  start(state) {
    const booth = makeBooth();
    const items = RUNGS.map((rung, i) => {
      const shot = makeShot(booth), step = makeStep(shot, i, rung.frame), object = rung.build(), counts = measure(rung, object);
      shot.show(object, step.frame);
      return { rung, shot, step, counts };
    });
    const most = () => Math.max(...items.map((r) => r.counts[state.measure])), called = () => MEASURES.find((m) => m[0] === state.measure)[1];
    return {
      look: { yaw: 0.5, pitch: 0.22 }, lo: -0.1, hi: 0.9,
      windows: items.map(({ rung, shot, step, counts }, i) => ({
        label: `${i + 1}. ${rung.name}: ${rung.item.toLowerCase()}`, aspect: 0.6,
        lines: () => [el("strong", {}, `${called()}: ${counts[state.measure].toLocaleString()}`), `${rung.harder}.`, rung.has],
        draw(c, v) { step.place(c, v.pitch, counts[state.measure] / most()); shot.draw(c, v); },
      })),
      table: () => ({ head: ["Measured from the items above", ...RUNGS.map((r) => r.name)], rows: MEASURES.map(([k, , long]) => [long, ...items.map((r) => { const v = r.counts[k].toLocaleString(); return k === state.measure ? { mark: v } : v; })]) }),
      update(key) { if (key === "wire") for (const r of items) setWires(r.shot.object, state.wire); },
    };
  },
};
