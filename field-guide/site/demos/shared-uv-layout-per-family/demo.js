/* Shared UV layout per family: one can mesh, five label textures, and a check that the UVs really are the same. */
import * as THREE from "three";
import { el, makeBooth, rng } from "../../app/booth.js";
import { buildGeometry, canParams, compareGeometry, fingerprint, paintLabel } from "../../examples/lib/pilota-can.js";
import { canvas, counts, geometryBytes, makeView, num, size, textureBytes, texture } from "../../examples/lib/b08-kit.js";
import { CANS, Ink, scuff } from "../../examples/lib/b08-labels.js";

const SPEC = canParams({ sides: 24, rings: 3, tab: "stay", hole: true, label: "plain" });
const SIZE = 1024, WALL = [0, 0, 1024, 512];        // where pilota-can puts the wall on its sheet

/* One texture: the can's own metal, lid and tab, with a new label on the wall. */
let base = null;
const textures = new Map();
function labelTexture(label) {
  if (textures.has(label.id)) return textures.get(label.id);
  base ??= paintLabel(SPEC);
  const color = canvas(SIZE), orm = canvas(SIZE / 2), c = color.getContext("2d"), o = orm.getContext("2d");
  c.drawImage(base.color, 0, 0); o.drawImage(base.surface, 0, 0, SIZE / 2, SIZE / 2);
  const tall = 0.1118, h = (1000 * tall) / (Math.PI * 0.066);       // the wall's height in the label's own units
  for (const [x, k] of [[c, 1], [o, 0.5]]) { x.save(); x.scale(k, k); x.beginPath(); x.rect(...WALL); x.clip(); x.scale(WALL[2] / 1000, WALL[3] / h); }
  const I = new Ink(c, o);
  label.draw(I, h, rng(31));
  scuff(I, 1000, h, rng(77));
  I.rect(0, 0, 1000, h * 0.014, "#c9ccce", 0.34, 1);
  c.restore(); o.restore();
  const t = { color, orm };
  textures.set(label.id, t);
  return t;
}
/* The same can, with UVs of its own: the wall turned a quarter and moved, the way an unplanned unwrap might come out. */
function ownLayout(g) {
  const out = g.clone(), uv = out.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    if (v < 0.5 - 1e-6) uv.setXY(i, u * 0.5 + 0.5, v + 0.5);
    else uv.setXY(i, v - 0.5, 1 - u);
  }
  return out;
}
function compareUv(a, b) {
  const A = a.attributes.uv.array, B = b.attributes.uv.array;
  let different = A.length === B.length ? 0 : Math.abs(A.length - B.length);
  for (let i = 0; i < Math.min(A.length, B.length); i++) if (!Object.is(A[i], B[i])) different++;
  return { checked: Math.max(A.length, B.length), different };
}
// Edges where the shape is cut in UV space: used by one triangle only.
function uvEdges(g) {
  const index = g.index.array, seen = new Map();
  for (let t = 0; t < index.length; t += 3) for (let k = 0; k < 3; k++) { const a = index[t + k], b = index[t + (k + 1) % 3], key = a < b ? `${a},${b}` : `${b},${a}`; seen.set(key, (seen.get(key) || 0) + 1); }
  return [...seen].map(([k, n]) => [...k.split(",").map(Number), n]);
}
function makeCan(booth, g, label, opts) {
  const t = labelTexture(label), map = texture(t.color, { srgb: true, repeat: true }), orm = texture(t.orm, { repeat: true });
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1 }));
  return { mesh, view: makeView(booth, mesh, { pad: 1.04, frame: { y: 0.0575, reach: 0.036, rise: 0.0585 }, env: 0.95, sunPower: 1.6, ...opts }) };
}
// A square, centered. Lines keep their thickness when zoomed.
function square(x, w, h) { const S = Math.min(w, h), k = x.getTransform().a / Math.min(2, devicePixelRatio || 1); x.translate((w - S) / 2, (h - S) / 2); return [S, 1 / k]; }
function drawLayout(x, g, edges, S, color, thick) {
  const uv = g.attributes.uv;
  for (const [a, b, n] of edges) {
    x.strokeStyle = n === 1 ? "#ffd400" : color; x.lineWidth = n === 1 ? thick * 2.4 : thick;
    x.beginPath(); x.moveTo(uv.getX(a) * S, (1 - uv.getY(a)) * S); x.lineTo(uv.getX(b) * S, (1 - uv.getY(b)) * S); x.stroke();
  }
}

export default {
  title: "Shared UV layout per family",
  intro: "Five drinks cans. They share one mesh and one UV layout, so only the label texture differs. The layout is drawn over the picked can's texture: click a can to pick it.",
  about: "When a family shares one mesh and one UV layout, a new brand needs only a new label texture. The label's area has to stay in the same place on all of them. Giving one can a layout of its own means a second mesh in memory, and a texture that fits no other can.",
  sample: "All five brands are invented",
  notes: "The layout has the wall on top, then lid, bare metal and tab. Every number is compared, for the UVs of each can and for a second, separate build of the same can. Texture size counts a 1024 color map and a 512 roughness and metalness map, uncompressed, with mip levels.",
  tools: [
    { key: "pick", label: "Show the texture of", type: "choice", value: CANS[1].id, options: CANS.map((c) => [c.id, c.name]) },
    { key: "lines", label: "UV layout on the texture", type: "switch", value: true },
    { key: "own", label: "Layout of the last can", type: "choice", value: "shared", options: [["shared", "Shared"], ["own", "Its own"]] },
  ],
  async start(state, kit) {
    const booth = makeBooth(), shared = buildGeometry(SPEC), odd = ownLayout(shared), edges = new Map([[shared, uvEdges(shared)], [odd, uvEdges(odd)]]);
    const cans = CANS.map((label) => ({ label, ...makeCan(booth, shared, label) })), last = cans.at(-1), n = counts(shared);
    // A second, separate build of the same can, compared number by number
    const again = buildGeometry(SPEC), full = compareGeometry(shared, again);
    again.dispose();
    const tex = textureBytes(SIZE, SIZE) + textureBytes(SIZE / 2, SIZE / 2), mesh = geometryBytes(shared), per = compareUv(shared, shared).checked;
    const picked = () => cans.find((c) => c.label.id === state.pick), against = (c) => compareUv(cans[0].mesh.geometry, c.mesh.geometry).different, unique = () => new Set(cans.map((c) => c.mesh.geometry)).size;
    const apply = () => { last.mesh.geometry = state.own === "own" ? odd : shared; };
    const wrong = (text) => el("span", { className: "state no", textContent: text });
    apply();
    return {
      split: 1, look: { yaw: 0.5, pitch: 0.16 }, lo: -0.05, hi: 1.15,
      pick(i) { kit.set({ pick: cans[i].label.id }); kit.refresh(); },
      windows: cans.map((c) => ({ label: c.label.name, on: () => c === picked(), draw: (cv, look) => c.view.draw(cv, look), lines: () => [c.label.what, c === cans[0] ? `${num(n.tris)} triangles · ${num(n.verts)} vertices` : against(c) ? wrong(`${num(against(c))} UV numbers differ`) : "UVs match the first can"] })),
      maps: [
        { label: () => `${picked().label.name}: its ${SIZE} × ${SIZE} color texture`, draw(x, w, h) { const [S, px] = square(x, w, h), g = picked().mesh.geometry; x.drawImage(labelTexture(picked().label).color, 0, 0, S, S); if (state.lines) drawLayout(x, g, edges.get(g), S, "rgba(20,24,30,.55)", 0.7 * px); } },
        { label: () => `The layout alone${picked().mesh.geometry === odd ? ", its own" : ""}`, draw(x, w, h) { const [S, px] = square(x, w, h), g = picked().mesh.geometry; x.fillStyle = "#1d2430"; x.fillRect(0, 0, S, S); drawLayout(x, g, edges.get(g), S, "rgba(255,255,255,.55)", 0.7 * px); } },
      ],
      legend: () => [{ color: "#ffd400", text: "Where the layout is cut" }, { color: "#8d93a0", text: "Other triangle edges" }],
      numbers: () => [["Checked", unique() === 1 ? "All five use the same UVs" : wrong("The UVs are not all the same")], ["Meshes in memory", unique()], ["UV numbers per can", num(per)], ["One mesh", size(mesh)], ["Each extra brand: textures", size(tex)]],
      table: () => ({ head: ["Check", "Result"], rows: [
        ...cans.slice(1).map((c) => [`${c.label.name} against ${cans[0].label.name}`, against(c) ? { mark: `${num(against(c))} differ` } : "0 differ"]),
        ["Shape fingerprint", [...new Set(cans.map((c) => fingerprint(c.mesh.geometry)))].join(", ")],
        ["Built twice: numbers that differ", `${num(full.different)} of ${num(full.checked)}`],
      ] }),
      update: apply,
    };
  },
};
