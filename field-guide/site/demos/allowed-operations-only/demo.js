/* Allowed operations only: one litter bin, with its opening cut by a boolean and made by inset and extrude. */
import * as THREE from "three";
import { aim, backdrop, contactPatch, disposeScene, el, makeBooth, rng, sun } from "../../app/booth.js";
import { canvasTexture, num } from "../../examples/lib/b06-kit.js";
import { THIN, booleanBin, build, insetBin } from "../../examples/lib/b06-bin.js";

// Enamel paint with a stencil. The texture wraps once around the bin.
let paint = null;
function enamel() {
  if (paint) return paint;
  const W = 2048, H = 1024, c = el("canvas", { width: W, height: H }), o = el("canvas", { width: W / 2, height: H / 2 }), x = c.getContext("2d"), y = o.getContext("2d"), r = rng(8);
  const at = (m) => H * (1 - m / 0.962);
  x.fillStyle = "#1d4a3a"; x.fillRect(0, 0, W, H);
  y.fillStyle = "rgb(255,66,0)"; y.fillRect(0, 0, W / 2, H / 2);
  for (const [a, b] of [[0.388, 0.442], [0.799, 0.85]]) { x.fillStyle = "#c79a3d"; x.fillRect(0, at(b), W, at(a) - at(b)); y.fillStyle = "rgb(255,80,90)"; y.fillRect(0, at(b) / 2, W, (at(a) - at(b)) / 2); }
  x.fillStyle = "#12251f"; x.fillRect(0, at(0.052), W, H);
  // Front is at u where the seam is 7 columns round: 13 of 20 columns on.
  for (const u of [13 / 20, 13 / 20 - 0.5]) {
    const X = u * W;
    x.fillStyle = "#e6c46a"; x.textAlign = "center"; x.textBaseline = "middle";
    x.font = "800 84px Arial, sans-serif"; x.fillText("LITTER", X, at(0.2));
    x.font = "700 34px Arial, sans-serif"; x.fillText("WENBRIDGE TOWN COUNCIL", X, at(0.12), 420);
    x.beginPath(); x.arc(X, at(0.315), 34, 0, 7); x.fill();
    x.fillStyle = "#1d4a3a"; x.beginPath(); x.moveTo(X - 18, at(0.315) - 14); x.lineTo(X + 18, at(0.315) - 14); x.lineTo(X + 12, at(0.315) + 22); x.lineTo(X - 12, at(0.315) + 22); x.fill();
  }
  const g = x.createLinearGradient(0, at(0.14), 0, H);
  g.addColorStop(0, "rgba(40,30,18,0)"); g.addColorStop(1, "rgba(40,30,18,.75)");
  x.fillStyle = g; x.fillRect(0, at(0.14), W, H);
  for (let i = 0; i < 260; i++) { const px = r() * W, py = at(0.02 + r() * r() * 0.5), s = 1 + r() * 4; x.fillStyle = i % 2 ? "rgba(96,52,26,.8)" : "rgba(190,186,170,.5)"; x.beginPath(); x.ellipse(px, py, s * 1.4, s, r() * 3, 0, 7); x.fill(); }
  for (let i = 0; i < 60; i++) { const px = r() * W, py = r() * H; x.strokeStyle = `rgba(170,200,180,${0.1 + r() * 0.2})`; x.lineWidth = 1 + r(); x.beginPath(); x.moveTo(px, py); x.lineTo(px + 10 + r() * 50, py + r() * 20 - 10); x.stroke(); }
  return (paint = { color: c, surface: o });
}
// `close` looks at the opening only. `half` shows both sides of the sheet, for models that aren't closed yet.
function makeBin(booth, { close = false, half = false, clay = false } = {}) {
  const scene = new THREE.Scene(), table3 = new THREE.Group(), p = enamel(), map = canvasTexture(p.color, { repeat: true }), orm = canvasTexture(p.surface, { srgb: false, repeat: true });
  const side = half ? THREE.DoubleSide : THREE.FrontSide;
  const painted = new THREE.MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, vertexColors: true, side });
  const gloss = new THREE.MeshStandardMaterial({ color: 0xa8acb0, roughness: 0.24, metalness: 0.25, vertexColors: true, side });
  const dull = new THREE.MeshStandardMaterial({ color: 0xd6d5d0, roughness: 0.9, vertexColors: true, side, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  // Stripes that follow the direction a surface faces, as used to check car bodies.
  const zebra = el("canvas", { width: 512, height: 512 }), zx = zebra.getContext("2d");
  for (let i = 0; i < 512; i++) { const k = Math.asin((i - 255.5) / 256) / (Math.PI / 2); zx.fillStyle = Math.sin(k * 52) > 0 ? "#f4f4f2" : "#23262b"; zx.fillRect(i, 0, 1, 512); }
  const stripes = new THREE.MeshMatcapMaterial({ matcap: canvasTexture(zebra), vertexColors: true, side });
  const red = new THREE.MeshBasicMaterial({ color: 0xe8352b, toneMapped: false, side: THREE.DoubleSide });
  const ink = new THREE.LineBasicMaterial({ color: 0x1a3fd0, toneMapped: false, transparent: half, opacity: half ? 0.45 : 1 });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), painted), thin = new THREE.Mesh(new THREE.BufferGeometry(), red), lines = new THREE.LineSegments(new THREE.BufferGeometry(), ink);
  mesh.castShadow = mesh.receiveShadow = true;
  scene.environment = booth.env;
  scene.environmentIntensity = 0.8;
  sun(scene, { span: 0.8, position: [-1.6, 2.6, 2.4], intensity: 1.5 });
  table3.add(mesh, thin, lines);
  if (!half) table3.add(contactPatch(0.62, 0.62, 0.55));
  scene.add(table3, backdrop({ size: 1.1, color: 0xb9b5ad, back: -2.2 }));
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 30);
  return {
    set(polygons, options) {
      for (const o of [mesh, thin, lines]) o.geometry.dispose();
      const b = build(polygons, options);
      mesh.geometry = b.geometry; thin.geometry = b.thin; lines.geometry = new THREE.WireframeGeometry(b.geometry);
      return b;
    },
    draw(canvas, look, { wire = false, finish = "paint", marks = true, reach = 0.27 } = {}) {
      table3.rotation.y = look.yaw;
      mesh.material = wire ? dull : finish === "paint" ? painted : finish === "gloss" ? gloss : stripes;
      lines.visible = wire;
      thin.visible = wire && marks;
      aim(camera, close ? { target: [0, 0.655, 0], reach: 0.275, rise: 0.35, pitch: look.pitch } : { target: [0, 0.64, 0], reach, rise: 0.36, pitch: look.pitch }, canvas.width / canvas.height);
      booth.shoot(scene, camera, canvas);
    },
    free() { for (const m of [stripes.matcap, stripes, painted, gloss, dull, red, ink]) m.dispose(); disposeScene(scene); map.dispose(); orm.dispose(); },
  };
}

const STEPS = [
  ["Lathe", "Turn an outline into half the body", (t) => ({ sweep: Math.max(0.1, t), cut: false })],
  ["Inset", "Pull a smaller outline in from the wall", (t) => ({ inset: t, depth: 0, mirror: 0 })],
  ["Extrude", "Push it into the body", (t) => ({ depth: t, mirror: 0 })],
  ["Bevel", "Cut the sharp edge of the opening", (t) => ({ bevel: t, mirror: 0 })],
  ["Mirror", "Copy the other half, shown in blue", (t) => ({ bevel: 1, mirror: 1, gap: (1 - t) * 0.3 })],
];

export default {
  title: "Allowed operations only",
  intro: "One litter bin with the same turned body: its openings are either cut out by a boolean, live on this page, or pulled and pushed from faces that were already there. Stripes follow the shading, and red marks thin triangles.",
  about: "Keeping to a few operations (extrude, inset, bevel, lathe, mirror) leaves every edge where it was put, so the mesh stays clean and steps can be changed later. A boolean can cut any shape anywhere, but often leaves thin triangles and broken shading around the cut. The stripes bend where the shading breaks.",
  notes: `Thin means an angle under ${THIN}°. One step per corner matches the inset bin's corners. Both bins use the same smoothing rule, and the cut faces are triangulated by three.js. Another tool's boolean would lay out its triangles differently. The bins are compared before the bevel.`,
  tools: [
    { key: "shift", label: "Boolean: move the cutter", type: "slider", min: -40, max: 40, step: 1, value: 9, unit: "mm" },
    { key: "round", label: "Boolean: steps per corner", type: "slider", min: 1, max: 8, value: 4 },
    { key: "finish", label: "Shading check", type: "choice", value: "stripes", options: [["stripes", "Stripes"], ["gloss", "Gloss gray"]] },
    { key: "step", label: "How far each step has gone", type: "slider", min: 0, max: 100, step: 5, value: 100, format: (v) => `${v}%` },
  ],
  start(state) {
    const booth = makeBooth(), cut = makeBin(booth, { close: true }), clean = makeBin(booth, { close: true }), steps = STEPS.map(() => makeBin(booth, { half: true }));
    const made = { steps: [] };
    const apply = (key) => {
      if (key !== "step" && key !== "finish") made.cut = cut.set(booleanBin({ shift: state.shift / 1000, round: state.round }));
      if (key === undefined) made.clean = clean.set(insetBin());
      if (key === undefined || key === "step") STEPS.forEach(([, , f], i) => { made.steps[i] = steps[i].set(insetBin(f(state.step / 100)), { region: i === 1, tint: true }); });
    };
    apply();
    const three = (name, bin, get) => [
      { label: name, lines: () => [`${num(get().tris)} triangles`, `${num(get().verts)} vertices`], draw: (c, look) => bin.draw(c, look) },
      { label: `${name}, shading`, lines: () => `${num(get().ngons)} faces have over 4 corners`, draw: (c, look) => bin.draw(c, look, { finish: state.finish }) },
      { label: `${name}, wires`, lines: () => { const g = get(); return [`${num(g.slivers)} thin triangles`, `Smallest angle ${g.least < 1 ? g.least.toFixed(1) : Math.round(g.least)}°`]; }, draw: (c, look) => bin.draw(c, look, { wire: true }) },
    ].map((w) => ({ ...w, aspect: 0.6 }));
    return {
      look: { yaw: 0.3, pitch: 0.16 }, lo: -0.02, hi: 0.9,
      groups: [
        { title: "The same opening, cut by a boolean and made by inset and extrude", windows: [...three("Boolean", cut, () => made.cut), ...three("Inset", clean, () => made.clean)] },
        { title: "The inset bin, one operation at a time", windows: STEPS.map(([name, text], i) => ({ label: `${i + 1}. ${name}`, ...(i === 4 ? { grow: 1.7, aspect: 1.2 } : { aspect: 0.7 }), lines: () => [text, `${num(made.steps[i].tris)} triangles`],
          draw: (c, look) => steps[i].draw(c, { yaw: look.yaw - 0.7, pitch: look.pitch + 0.04 }, { wire: true, marks: false, reach: i === 4 ? 0.46 : 0.27 }) })) },      // the mirrored half starts off to the side
      ],
      update: apply,
    };
  },
};
