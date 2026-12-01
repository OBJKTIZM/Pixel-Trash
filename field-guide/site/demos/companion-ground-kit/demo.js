/* Companion ground kit: four tiling ground materials drawn in code, with a trash item on each and a tiling test. */
import * as THREE from "three";
import { loadModel, makeStage } from "../../app/engine.js";
import { contactPatch, makeBooth } from "../../app/booth.js";
import { TILE, freeGround, groundPatch, makeGround } from "../../examples/lib/b11-grounds.js";

const SETS = [
  { kind: "dirt", label: "Dirt", model: "old-shoe_01", turn: [0, 0.5, 0], shade: [0.3, 0.15] },
  { kind: "gravel", label: "Gravel", model: "paint-tin_02", turn: [0, 0.3, -Math.PI / 2], shade: [0.17, 0.13], sink: 0.006, reach: 0.15 },
  { kind: "asphalt", label: "Asphalt", model: "cereal-box_01", turn: [0, 0.35, 0], shade: [0.34, 0.24] },
  { kind: "sand", label: "Sand", model: "glass-bottle_02", turn: [0, 0.25, -Math.PI / 2], shade: [0.28, 0.09], sink: 0.01 },
];
const RADIUS = 0.75;

async function item({ model, turn }) {
  const scene = await loadModel(new URL(`../../../assets/extra/${model}.glb`, import.meta.url).href);
  scene.rotation.set(0, turn[1], turn[2], "YZX");
  scene.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.side = THREE.DoubleSide; } });
  const g = new THREE.Group();
  g.add(scene);
  return g;
}

// Ground, sun and a contact shadow. setGround swaps the material without rebuilding anything else.
function panel(set, object, ground) {
  const p = {
    label: set.label, object, count: false, frame: { reach: set.reach ?? 0.185, rise: 0.09 },
    setup({ scene, table, object, size, light }) {
      scene.environmentIntensity = 0.42;
      const base = -size.y / 2, spot = new THREE.Group();
      object.position.y -= set.sink || 0;
      spot.position.y = base;
      table.add(spot);
      light.position.set(-1.25, 1.5, -0.45);
      light.intensity = 3;
      light.castShadow = true;
      light.shadow.mapSize.set(1024, 1024);
      Object.assign(light.shadow.camera, { left: -0.45, right: 0.45, top: 0.45, bottom: -0.45, near: 0.1, far: 5 });
      light.shadow.normalBias = 0.004;
      light.shadow.radius = 3;
      const shade = contactPatch(set.shade[0] * 1.3, set.shade[1] * 1.6, 0.85);
      shade.rotation.z = set.turn[1];
      shade.position.y = 0.002;
      spot.add(shade);
      let patch = null;
      p.setGround = (g) => {
        if (patch) { spot.remove(patch); freeGround(patch); }
        patch = groundPatch(g, { radius: RADIUS, fade: 0.5 });
        spot.add(patch);
      };
      p.setGround(ground);
      return { dispose() { freeGround(patch); shade.geometry.dispose(); shade.material.map.dispose(); shade.material.dispose(); light.shadow.dispose?.(); } };
    },
  };
  return p;
}

// The finished pictures are kept, so switching back is instant.
const made = new Map();
function ground(kind, how) {
  const key = kind + how;
  if (!made.has(key)) made.set(key, makeGround(kind, { wrap: how !== "cut", odd: how === "odd" }));
  return made.get(key);
}


const FOV = 30, HALF = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
// Every window shows the same number of meters, so the items keep their real sizes beside each other.
function makeView(booth, p, all) {
  const stage = makeStage(p, booth.roomEnv), camera = new THREE.PerspectiveCamera(FOV, 1, 0.01, 10);
  return (canvas, { yaw, pitch }) => {
    const aspect = canvas.width / canvas.height, s = Math.abs(Math.sin(pitch)), c = Math.cos(pitch);
    const d = Math.max(...all.map(({ frame: { reach, rise } }) => reach * c + rise * s + Math.max((rise * c + reach * s) * 1.12, (reach * 1.12) / aspect) / HALF));
    camera.position.set(0, Math.sin(pitch) * d, Math.cos(pitch) * d);
    camera.near = d / 50; camera.far = d * 10;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    stage.table.rotation.y = yaw;
    booth.shoot(stage.scene, camera, canvas);
  };
}

const MAPS = [["color", "Color"], ["normal", "Normal"], ["rough", "Roughness"]];
// The tile from straight above, repeated or rolled by half. Tiles meet on whole pixels, so no line shows that isn't in the tile.
const sheets = new Map();
function sheetOf(g, test) {
  const kept = sheets.get(g.kind);
  if (kept?.g === g && kept.test === test) return kept.canvas;
  const T = g.size, n = test === "edges" ? 1.5 : 3, c = Object.assign(document.createElement("canvas"), { width: T * n, height: T * n }), x = c.getContext("2d"), off = test === "edges" ? -T / 4 : 0;
  for (let j = off; j < c.height; j += T) for (let i = off; i < c.width; i += T) x.drawImage(g.canvases.lit, i, j);
  sheets.set(g.kind, { g, test, canvas: c });
  return c;
}
// That, with a cut of each map under it.
function drawFlat(x, w, h, g, { test, lines }, ink) {
  const gap = 8, small = (w - gap * 4) / 3, strip = Math.min(h * 0.24, small * 0.75), H = h - strip - gap * 2 - 18, edges = test === "edges", c = sheetOf(g, test);
  const S = Math.max(w, H) / (edges ? 1.5 : 3), ox = edges ? w / 2 : 0, oy = edges ? H / 2 : 0, full = Math.max(w, H);
  x.save();
  x.beginPath(); x.rect(0, 0, w, H); x.clip();
  x.imageSmoothingQuality = "high";
  x.drawImage(c, edges ? ox - full / 2 : 0, edges ? oy - full / 2 : 0, full, full);
  if (lines) {
    x.strokeStyle = "rgba(255,255,255,.9)"; x.lineWidth = 1.5; x.setLineDash([6, 4]); x.beginPath();
    for (let v = edges ? ox : S; v < w - 1; v += S) { x.moveTo(v, 0); x.lineTo(v, H); }
    for (let v = edges ? oy : S; v < H; v += S) { x.moveTo(0, v); x.lineTo(w, v); }
    x.stroke();
  }
  x.restore();
  x.font = '400 12px "IBM Plex Sans", sans-serif'; x.textAlign = "left"; x.textBaseline = "alphabetic"; x.fillStyle = ink;
  MAPS.forEach(([key, text], i) => {
    const left = gap + i * (small + gap), wide = g.size * 0.55;
    x.drawImage(g.canvases[key], 0, 0, wide, wide * strip / small, left, H + gap, small, strip);
    x.fillText(text, left, h - 7);
  });
}

export default {
  title: "Companion ground kit",
  intro: `Four ground materials, each one tile ${TILE * 100} cm wide, repeated. Above, they lie under a trash item at real scale. Below, the same tiles from straight above, with the maps that make them.`,
  about: "Trash needs ground that matches its scale and look. A ground tile repeats without a visible seam only if it wraps at its edges, and without a visible pattern only if no single mark stands out. Both faults can be switched on here.",
  notes: "Everything is drawn in code from noise and scattered stones: nothing is photographed or sculpted. The views from above have the light painted in.",
  tools: [
    { key: "tile", label: "Tile", type: "choice", value: "made", options: [["made", "As made"], ["cut", "Not wrapped"], ["odd", "One odd mark"]] },
    { key: "test", label: "From above", type: "choice", value: "repeat", options: [["repeat", "3 tiles across"], ["edges", "Edges in the middle"]] },
    { key: "lines", label: "Show tile edges", type: "switch", value: false },
  ],
  async start(state) {
    const booth = makeBooth(), items = await Promise.all(SETS.map(item));
    const panels = SETS.map((s, i) => panel(s, items[i], ground(s.kind, "made"))), views = panels.map((p) => makeView(booth, p, panels));
    const now = (s) => ground(s.kind, state.tile);
    return {
      look: { yaw: 0.35, pitch: 0.52 }, lo: 0.12, hi: 1.3,
      windows: SETS.map((s, i) => ({ label: s.label, aspect: 0.9, draw: views[i] })),
      split: 0.72,
      maps: SETS.map((s) => ({ label: `${s.label}, from above`, lines: () => [`Step across the edge: ${now(s).seam.toFixed(2)} × the inside average`, `Uneven brightness: ${(now(s).uneven * 100).toFixed(1)}%`],
        draw: (x, w, h) => drawFlat(x, w, h, now(s), state, getComputedStyle(x.canvas).color) })),
      update(key) { if (key === "tile") SETS.forEach((s, i) => panels[i].setGround(now(s))); },
    };
  },
};
