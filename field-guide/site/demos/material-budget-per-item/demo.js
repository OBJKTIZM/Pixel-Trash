/* Material budget per item: one lantern stored with two materials and with many. Same shape, same pictures. */
import * as THREE from "three";
import { aim, backdrop, contactPatch, disposeScene, el, makeBooth, sun } from "../../app/booth.js";
import { measureFrame, num, turner } from "../../examples/lib/b06-kit.js";
import { ZONES, buildLantern } from "../../examples/lib/b06-lantern.js";

const COLORS = ["#d9453a", "#2f9e57", "#f0b429", "#8b5cf6", "#ec4899", "#14b8c4", "#f97316", "#7c8a1e", "#3b82f6"];
const GLASS = "#3b82f6", name = Object.fromEntries(ZONES);
const zoneColors = (groups) => groups.map((g, i) => (g[0] === "glass" ? GLASS : COLORS[i]));

function makeLantern(booth, split) {
  const lantern = buildLantern(split), { mesh, groups } = lantern, real = mesh.material;
  const flat = zoneColors(groups).map((color, i) => new THREE.MeshLambertMaterial({ color, toneMapped: false, transparent: groups[i][0] === "glass", opacity: groups[i][0] === "glass" ? 0.5 : 1, depthWrite: groups[i][0] !== "glass" }));
  const scene = new THREE.Scene(), table3 = new THREE.Group(), bare = new THREE.Scene(), shaded = new THREE.Scene();
  for (const s of [scene, bare, shaded]) { s.environment = booth.env; s.environmentIntensity = 0.85; }
  sun(scene, { span: 0.24, position: [-0.5, 0.9, 0.7], intensity: 1.8 });
  sun(shaded, { span: 0.24, position: [-0.5, 0.9, 0.7], intensity: 1.8 });
  table3.add(mesh, contactPatch(0.19, 0.19, 0.5));
  scene.add(table3, backdrop({ size: 0.35, color: 0xb9b5ad, back: -2.2 }));
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 10), place = (look, aspect) => { table3.rotation.y = look.yaw; aim(camera, { target: [0, 0.138, 0], reach: 0.1, rise: 0.158, pitch: look.pitch }, aspect); };
  return {
    groups, lantern,
    draw(canvas, look, zones) {
      place(look, canvas.width / canvas.height);
      mesh.material = zones ? flat : real;
      booth.shoot(scene, camera, canvas);
      mesh.material = real;
    },
    measure(look) {
      place(look, 0.8);
      const into = (s) => { const back = mesh.parent; mesh.rotation.y = look.yaw; s.add(mesh); const got = measureFrame(booth.renderer, s, camera); mesh.rotation.y = 0; back.add(mesh); return got; };
      const g = mesh.geometry;
      return { ...into(bare), shadow: into(shaded).calls, sets: lantern.sheetCount, verts: g.attributes.position.count };
    },
    free() { lantern.free(); for (const m of flat) m.dispose(); table3.remove(mesh); disposeScene(scene); disposeScene(shaded); },
  };
}
// Compares two renders of the same view, pixel by pixel.
function difference(a, b) {
  const A = a.getContext("2d").getImageData(0, 0, a.width, a.height).data, B = b.getContext("2d").getImageData(0, 0, b.width, b.height).data;
  let most = 0, over = 0, sum = 0;
  for (let i = 0; i < A.length; i += 4) { const d = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); sum += d; if (d > most) most = d; if (d > 8) over++; }
  return { most, share: over / (A.length / 4), mean: sum / (A.length / 4) };
}
const percent = (v) => (v === 0 ? "None" : v < 0.001 ? "Under 0.1%" : `${(v * 100).toFixed(1)}%`);

// The color key of a zone view
const key = (groups, short) => el("div", { className: "legend" }, ...zoneColors(groups).map((c, i) => el("span", {}, el("i", { style: `background:${c};display:inline-block;margin-right:6px;vertical-align:-1px` }), short && groups[i].length > 3 ? "Everything but glass" : groups[i].map((k) => name[k]).join(", "))));

const ROWS = [
  ["Materials drawn", "materials"], ["Draw calls", "calls"], ["Draw calls with one shadow-casting light", "shadow"], ["Texture sets (color plus surface)", "sets"],
  ["Texture pixels in those sets", "pixels"], ["Triangles", "triangles"], ["Vertices", "verts"],
];

export default {
  title: "Material budget per item",
  intro: "One paraffin lantern, stored twice. The shape and the painted pictures are the same: only the materials and texture sets change, and in the zone views each color is one material.",
  about: "Each material on an item is usually drawn separately, so splitting a model into many costs more even when it looks the same. One texture set with two or three material zones covers most items. Glass stays separate because it is see-through and drawn differently from the rest.",
  notes: "Counts are read from renderer.info and the renderer's draw list, for the lantern alone. The two finished pictures are compared pixel by pixel from this angle, and a pixel differs if it is more than 8 steps out of 255 off. The glass casts a shadow like the metal does, to keep the count simple. Sheets are cut to fit, not rounded to powers of two.",
  tools: [{ key: "split", label: "Materials on the second lantern", type: "choice", value: 9, options: [[2, "2"], [4, "4"], [6, "6"], [9, "9"]] }],
  async start(state, kit) {
    const booth = makeBooth(), look = { yaw: 0.22, pitch: 0.2 }, lean = makeLantern(booth, 2);
    let other = makeLantern(booth, state.split), m = null, d = null, wait = 0;
    const A = el("canvas", { width: 480, height: 600 }), B = el("canvas", { width: 480, height: 600 });
    const compare = () => { lean.draw(A, look); other.draw(B, look); d = difference(A, B); };
    const apply = () => { m = [lean, other].map((l) => l.measure(look)); compare(); };
    apply();
    const words = (i) => `${m[i].materials} materials, ${m[i].calls} draw calls`, both = (k) => `${num(m[0][k])} lean, ${num(m[1][k])} split`, turn = turner(look, 0, 1.1);
    const at = (label, i, zones, lines) => ({ label, lines, aspect: 0.65, draw: (c, v) => (i ? other : lean).draw(c, v, zones) });
    return {
      look,
      turn(dx, dy) { turn(dx, dy); clearTimeout(wait); wait = setTimeout(() => { compare(); kit.refresh(); }, 250); },
      windows: [
        at("Lean", 0, false, () => words(0)), at("Lean, zones", 0, true, () => [key(lean.groups, true)]),
        at("Split", 1, false, () => words(1)), at("Split, zones", 1, true, () => [key(other.groups)]),
      ],
      numbers: () => [["Draw calls", both("calls")], ["With one shadow light", both("shadow")], ["Texture sets", both("sets")], ["Pixels that differ", percent(d.share)], ["Largest difference", `${d.most} of 255`]],
      table: () => ({ head: ["Drawing one lantern", "Lean", "Split"], rows: ROWS.map(([label, k]) => [label, num(m[0][k]), num(m[1][k])]) }),
      update() { other.free(); other = makeLantern(booth, state.split); apply(); },
    };
  },
};
