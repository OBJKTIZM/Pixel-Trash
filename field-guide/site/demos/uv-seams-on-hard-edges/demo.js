/* UV seams on hard edges: one mailbox unwrapped twice, with seams on its hard edges and with seams cut at random. */
import * as THREE from "three";
import { el, makeBooth } from "../../app/booth.js";
import { canvas, makeView, num, texture } from "../../examples/lib/b08-kit.js";
import { alignedLayout, bake, buildMesh, classify, extras, pack, randomLayout, splits } from "../../examples/lib/b08-seams.js";

const COLOR = { good: "#2ec27e", missing: "#ff9f1c", extra: "#ff3b5c" };
const FIRST = 41;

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

// Draws a flat picture with the booth, so it can be zoomed like the other windows. It keeps its shape and fills what it can.
function makeFlat(booth, { sharp = false } = {}) {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2), map = new THREE.CanvasTexture(document.createElement("canvas"));
  map.colorSpace = THREE.SRGBColorSpace;
  if (sharp) { map.minFilter = map.magFilter = THREE.NearestFilter; map.generateMipmaps = false; }
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  sheet.position.z = -1;
  scene.add(sheet);
  return {
    set(picture) { map.dispose(); map.image = picture; map.needsUpdate = true; },
    draw(c) {
      const k = (map.image.width / map.image.height) * (c.height / c.width);
      sheet.scale.set(Math.min(1, k), Math.min(1, 1 / k), 1);
      booth.shoot(scene, camera, c);
    },
  };
}

export default {
  title: "UV seams on hard edges",
  intro: "One mailbox unwrapped twice: same triangles, same hard edges. Left to right: seams on the mesh, the baked normal map, and the result up close.",
  about: "A hard edge already stores its vertices once for each side, so a UV seam placed there adds none. The seam also keeps the two sides apart in the baked map: where they stay joined, they blend across a pixel and the edge shows a line. Seams cut elsewhere add vertices.",
  notes: "The random layout's grooves also look stepped because its pieces lie at an angle in the map: that part isn't the seams. Same sharpness gives the random layout a larger map, so only the seams differ: same map size shows what its poor packing costs too. The detailed version is a formula (rounded edges, ribs, rivets, a number, dents), baked into each layout with the mesh's own tangents. The flag and door pull are plain and not counted.",
  tools: [
    { key: "show", label: "Surface", type: "choice", value: "gray", options: [["paint", "Painted"], ["gray", "Plain gray"], ["normal", "Normal map"]] },
    { key: "size", label: "Map size", type: "choice", value: 256, options: [128, 256, 512] },
    { key: "match", label: "Compare at", type: "choice", value: "density", options: [["density", "Same sharpness"], ["size", "Same map size"]] },
    { key: "lines", label: "Show seams", type: "switch", value: true },
    { key: "cut", label: "New random seams", type: "action" },
  ],
  start(state) {
    const booth = makeBooth(), rows = ["Seams on the hard edges", "Seams cut at random"].map((name) => ({ name, flat: makeFlat(booth), pair: null, maps: null, S: 0 }));
    let seed = FIRST;
    const setLayout = (row, charts) => { if (row.pair) for (const v of row.pair.views) v.free(); row.pair = makePair(booth, makeLayout(charts)); row.maps = null; };
    const fill = (row) => {
      const { layout, materials, lines } = row.pair, sheet = canvas(1024, 1024);
      row.S = state.match === "size" ? state.size : Math.round(state.size * layout.side / rows[0].pair.layout.side);
      row.maps ??= bake(layout.g, row.S);
      for (const m of materials) dress(m, row.maps, state.show);
      lines.visible = state.lines;
      drawUv(sheet, layout, row.maps.normal, state.lines);
      row.flat.set(sheet);
    };
    setLayout(rows[0], alignedLayout());
    setLayout(rows[1], randomLayout(seed));
    rows.forEach(fill);
    const total = (row, k) => row.pair.layout.edges.filter((e) => e.kind === k).reduce((s, e) => s + e.length, 0);
    const key = () => el("span", { className: "legend" }, ...[["good", "Seam on a hard edge"], ["extra", "Seam on a smooth surface"], ["missing", "Hard edge with no seam"]].map(([k, t]) => el("span", {}, el("i", { style: `background:${COLOR[k]}` }), t)));
    return {
      groups: rows.map((row, j) => ({
        title() {
          const c = row.pair.layout.counts;
          return [...(j ? [] : [key()]), `${row.name}: ${num(c.total)} vertices. ${c.corners} corners, ${c.shading - c.corners} more for hard shading, ${c.total - c.shading} more for seams`];
        },
        windows: [
          { label: "Seams on the mesh", grow: 1.15, aspect: 1.2, lines: () => [`${num(row.pair.layout.g.index.count / 3)} triangles · ${row.pair.layout.charts} pieces`, `Seams: ${Math.round(total(row, "good") * 100)} cm hard edge, ${Math.round(total(row, "extra") * 100)} cm smooth surface`], draw: (c, look) => row.pair.views[0].draw(c, look) },
          { label: "In the map", grow: 0.95, lines: () => [`${row.S} × ${row.S}, ${Math.round(row.maps.covered * 100)}% used`, `${num(row.S / row.pair.layout.side)} px per meter`], draw: (c) => row.flat.draw(c) },
          { label: "Result", grow: 1.15, aspect: 1.2, lines: () => [total(row, "missing") > 0.005 ? `${Math.round(total(row, "missing") * 100)} cm of hard edge has no seam` : "Every hard edge has a seam", state.show === "paint" ? "Normal, color and surface maps" : state.show === "gray" ? "Normal map on plain gray" : "The normal map's own colors"], draw: (c, look) => row.pair.views[1].draw(c, look) },
        ],
      })),
      look: { yaw: -0.62, pitch: 0.36 }, lo: -0.05, hi: 1.2,
      update(k) {
        if (k === "cut") { seed++; setLayout(rows[1], randomLayout(seed)); fill(rows[1]); return; }
        if (k === "size" || k === "match") for (const r of rows) r.maps = null;
        rows.forEach(fill);
      },
    };
  },
};
