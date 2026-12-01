/* UV seams on hard edges: one mailbox unwrapped twice, with seams on its hard edges and with seams cut at random. */
import * as THREE from "three";
import { mountCard } from "../lesson.js";
import { el, makeBooth, makeTiles } from "./lib/pilotb-booth.js";
import { STYLE, canvas, makeView, num, texture, tile, turner } from "./lib/b08-kit.js";
import { alignedLayout, bake, buildMesh, classify, extras, pack, randomLayout, splits } from "./lib/b08-seams.js";

const COLOR = { good: "#2ec27e", missing: "#ff9f1c", extra: "#ff3b5c" };
const FIRST = 41;
const START = { yaw: -0.62, pitch: 0.36 };

function makeLayout(charts) {
  const layout = pack(charts), g = buildMesh(layout.uv);
  return { ...layout, g, edges: classify(layout.uv), counts: splits(g) };
}
function seamLines(edges) {
  const group = new THREE.Group();
  for (const kind of Object.keys(COLOR)) for (const e of edges.filter((x) => x.kind === kind)) {
    const a = new THREE.Vector3(...e.a), b = new THREE.Vector3(...e.b), d = b.clone().sub(a);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.0026, 0.0026, d.length() + 0.003, 6), new THREE.MeshBasicMaterial({ color: COLOR[kind], toneMapped: false }));
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    m.position.copy(a).add(b).multiplyScalar(0.5);
    group.add(m);
  }
  return group;
}
function drawUv(c, layout, maps, lines) {
  const S = c.width, x = c.getContext("2d");
  x.drawImage(maps, 0, 0, S, S);
  if (!lines) return;
  for (const kind of Object.keys(COLOR)) for (const e of layout.edges.filter((q) => q.kind === kind)) for (const [a, b] of e.uvs) {
    x.strokeStyle = COLOR[kind]; x.lineWidth = S / 130; x.lineCap = "round";
    x.beginPath(); x.moveTo(a[0] * S, (1 - a[1]) * S); x.lineTo(b[0] * S, (1 - b[1]) * S); x.stroke();
  }
}
function dress(material, maps, show) {
  const flat = show !== "paint";
  for (const k of ["map", "normalMap", "roughnessMap"]) material[k]?.dispose();
  const orm = flat ? null : texture(maps.orm);
  Object.assign(material, { map: show === "normal" ? texture(maps.normal, { srgb: true }) : flat ? null : texture(maps.color, { srgb: true }), normalMap: texture(maps.normal), roughnessMap: orm, metalnessMap: orm, roughness: flat ? 0.42 : 1, metalness: flat ? 0 : 1, needsUpdate: true });
  material.color.set(show === "gray" ? 0x9a9da0 : 0xffffff);
}
// One scene for the whole model with its seams, one for a close look at the result.
function makePair(booth, layout) {
  const mesh = (g) => new THREE.Mesh(g, new THREE.MeshStandardMaterial());
  const whole = new THREE.Group(), near = new THREE.Group(), a = mesh(layout.g), b = mesh(layout.g), lines = seamLines(layout.edges);
  whole.add(a, extras(), lines); near.add(b, extras());
  return { layout, materials: [a.material, b.material], lines, views: [makeView(booth, whole, { pad: 1.04, sunPower: 2.4, env: 0.7 }), makeView(booth, near, { pad: 1, sunPower: 2.4, env: 0.7, frame: { focus: [0.072, 0.115, 0.23], reach: 0.042, rise: 0.028 } })] };
}

const CSS = `${STYLE}.b8-seam .line{display:grid;grid-template-columns:1.25fr minmax(0,.82fr) 1.25fr;gap:8px}
.b8-seam .line canvas{display:block;width:100%;height:clamp(180px,23vh,300px)}
.b8-seam .line canvas.uv{height:auto;aspect-ratio:1;max-height:clamp(180px,23vh,300px);object-fit:contain;background:#8080ff}
.b8-seam .head{display:flex;flex-wrap:wrap;gap:4px 18px;align-items:baseline;margin-bottom:6px;font-size:14px;color:var(--mute)}
.b8-seam .head h3{margin:0;font-size:16px}
@media(max-width:700px){.b8-seam .line{grid-template-columns:1fr 1fr}.b8-seam .line canvas{height:170px}.b8-seam .line figure:last-child{grid-column:1/-1}.b8-seam .line figure:last-child canvas{height:210px}}`;

const lesson = {
  id: "uv-seams-on-hard-edges",
  title: "UV seams on hard edges",
  intro: "One mailbox unwrapped twice: same triangles, same hard edges. Left to right: seams on the mesh, the baked normal map, and the result up close. Drag to turn them.",
  look: "Follow one color from the mesh to the map. Which edges cost vertices, and why? In the close-ups, look along the hard edges, then try a smaller map. Where an edge stays joined in the map, its two sides blend across one pixel: what does that do to the highlight? Cut new random seams a few times. Are some harmless? The random layout's grooves also look stepped because its pieces lie at an angle in the map: that part isn't the seams. Same sharpness gives the random layout a larger map, so only the seams differ: same map size shows what its poor packing costs too. The detailed version is a formula (rounded edges, ribs, rivets, a number, dents), baked into each layout with the mesh's own tangents. The flag and door pull are plain and not counted.",
  controls: [
    { key: "show", label: "Surface", type: "choice", value: "gray", options: [["paint", "Painted"], ["gray", "Plain gray"], ["normal", "Normal map"]] },
    { key: "size", label: "Map size", type: "choice", value: 256, options: [128, 256, 512] },
    { key: "match", label: "Compare at", type: "choice", value: "density", options: [["density", "Same sharpness"], ["size", "Same map size"]] },
    { key: "lines", label: "Show seams", type: "toggle", value: true },
    { key: "cut", label: "New random seams", type: "action" },
  ],
  async body(root, { state }) {
    const wrap = el("div", { className: "b8 b8-seam" });
    root.append(el("style", { textContent: CSS }), wrap);
    await new Promise((r) => setTimeout(r));
    const booth = makeBooth(), look = { ...START }, tiles = [];
    let seed = FIRST;
    const key = el("div", { className: "b8-legend", style: "margin:0" }, ...[["good", "Seam on a hard edge"], ["extra", "Seam on a smooth surface"], ["missing", "Hard edge with no seam"]].map(([k, t]) => el("span", {}, el("i", { className: "b8-key", style: `background:${COLOR[k]}` }), t)));
    const rows = ["Seams on the hard edges", "Seams cut at random"].map((name) => {
      const a = tile("Seams on the mesh"), m = tile("In the map"), b = tile("Result");
      m.canvas.className = "uv"; m.canvas.width = m.canvas.height = 640;
      const head = el("div", { className: "head" });
      wrap.append(el("div", {}, head, el("div", { className: "line" }, a.fig, m.fig, b.fig)));
      const row = { name, head, a, m, b, pair: null, maps: null };
      tiles.push({ canvas: a.canvas, draw: (c) => row.pair?.views[0].draw(c, look) }, { canvas: b.canvas, draw: (c) => row.pair?.views[1].draw(c, look) });
      return row;
    });
    wrap.prepend(key);
    const setLayout = (row, charts) => { if (row.pair) for (const v of row.pair.views) v.free(); row.pair = makePair(booth, makeLayout(charts)); row.maps = null; };
    const fill = (row) => {
      const { layout, materials, lines } = row.pair, c = layout.counts, total = (k) => layout.edges.filter((e) => e.kind === k).reduce((s, e) => s + e.length, 0);
      const S = state.match === "size" ? state.size : Math.round(state.size * layout.side / rows[0].pair.layout.side);
      row.maps ??= bake(layout.g, S);
      for (const m of materials) dress(m, row.maps, state.show);
      lines.visible = state.lines;
      drawUv(row.m.canvas, layout, row.maps.normal, state.lines);
      row.m.canvas.ariaLabel = `${row.name}: normal map`;
      row.head.replaceChildren(el("h3", { textContent: row.name }), el("span", {}, el("strong", { textContent: `${num(c.total)} vertices` }), `: ${c.corners} corners, ${c.shading - c.corners} more for hard shading, `, el("strong", { textContent: `${c.total - c.shading} more for seams` })));
      row.a.say(`${num(layout.g.index.count / 3)} triangles · ${layout.charts} pieces`, `Seams: ${Math.round(total("good") * 100)} cm on hard edges, ${Math.round(total("extra") * 100)} cm on smooth surface`);
      row.m.say(`${S} × ${S}, ${Math.round(row.maps.covered * 100)}% used`, `${num(S / layout.side)} px per meter`);
      row.b.say(total("missing") > 0.005 ? `${Math.round(total("missing") * 100)} cm of hard edge has no seam` : "Every hard edge has a seam", state.show === "paint" ? "Normal, color and surface maps" : state.show === "gray" ? "Normal map on plain gray" : "The normal map's own colors");
    };
    setLayout(rows[0], alignedLayout());
    setLayout(rows[1], randomLayout(seed));
    rows.forEach(fill);
    const run = makeTiles(wrap, tiles, { turn: turner(look, -0.05, 1.2) });
    return {
      update(_, k) {
        if (k === "cut") { seed++; setLayout(rows[1], randomLayout(seed)); fill(rows[1]); run.schedule(); return; }
        if (k === "size" || k === "match") for (const r of rows) r.maps = null;
        rows.forEach(fill);
        run.schedule();
      },
      dispose() { run.dispose(); for (const r of rows) for (const v of r.pair.views) v.free(); booth.free(); },
    };
  },
};

let still = null;
function makeStill() {
  const booth = makeBooth(), out = canvas(640, 400), x = out.getContext("2d");
  [alignedLayout(), randomLayout(FIRST)].forEach((charts, j) => {
    const pair = makePair(booth, makeLayout(charts)), maps = bake(pair.layout.g, 256), c = canvas(440, 200), u = canvas(200, 200);
    for (const m of pair.materials) dress(m, maps, "paint");
    pair.views[0].draw(c, START);
    drawUv(u, pair.layout, maps.normal, true);
    x.drawImage(c, 0, j * 200); x.drawImage(u, 440, j * 200);
    for (const v of pair.views) v.free();
  });
  booth.free();
  return out.toDataURL("image/png");
}
export async function mount(stage) {
  still ??= makeStill();
  mountCard(stage, still, lesson);
}
