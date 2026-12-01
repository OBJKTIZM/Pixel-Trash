/* Deformable variant: one can stored with two topologies, crushed by the same function.
   crush() moves any point of the can. It is applied to whatever vertices a mesh has, and the triangles follow. */
import * as THREE from "three";
import { renderStill } from "../viewer.js";
import { loadCan } from "../shapes.js";
import { mountCard } from "../lesson.js";
import { canvas, free, groundDisc, texture } from "./lib/b09-kit.js";

const SIDES = 24, R = 0.033, H = 0.12, LOW = 0.01, HIGH = 0.104, RINGS = 14;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* The crush, for a point of the uncrushed can and an amount from 0 to 1. Made up for this card, not a physics simulation.
   Height is lost, and the wall folds by the amount that keeps its length. A grip pinches the waist. The top leans over. */
function crush(p, c) {
  const a = Math.atan2(p.x, p.z), r = Math.hypot(p.x, p.z), t = p.y / H;
  const squash = 0.48 * c, k = (2 * Math.PI * 2.3) / H;
  const fold = (Math.SQRT2 * Math.sqrt(1 - (1 - squash) ** 2)) / k;                   // wave height that uses up the lost length
  const soft = smooth(0.07, 0.24, t) * (1 - smooth(0.6, 0.88, t)) * Math.min(1, r / (R * 0.8));
  const wave = Math.sin(k * p.y + 0.9 * Math.sin(2 * a + 0.6) + 0.55 * Math.sin(3 * a + 2)) - 0.3;
  const out = r + fold * soft * wave * (0.85 + 0.15 * Math.sin(5 * a));
  const grip = c * Math.exp(-(((t - 0.52) / 0.2) ** 2));
  const x = Math.sin(a) * out * (1 - 0.34 * grip), z = Math.cos(a) * out * (1 + 0.16 * grip);
  // Lean: the can's middle line becomes an arc, and each slice turns with it.
  const y = p.y * (1 - squash), full = 0.46 * c, bend = full * t;
  const arc = full > 1e-4 ? (H * (1 - squash)) / full : 0;
  const sx = arc ? arc * (1 - Math.cos(bend)) : 0, sy = arc ? arc * Math.sin(bend) : y;
  const turn = full * smooth(0, 1, t);
  return new THREE.Vector3(sx + x * Math.cos(turn), sy - x * Math.sin(turn), z);
}

// One band of the can: a list of [radius, height, v] rings joined up, with a seam.
function band(profile, material) {
  const pos = [], uv = [], index = [], n = SIDES + 1;
  for (const [r, y, v] of profile) for (let i = 0; i <= SIDES; i++) {
    const a = (i / SIDES) * Math.PI * 2;
    pos.push(Math.sin(a) * r, y, Math.cos(a) * r);
    uv.push(i / SIDES, v ?? 0);
  }
  for (let j = 0; j + 1 < profile.length; j++) for (let i = 0; i < SIDES; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    index.push(a, b, d, a, d, c);
  }
  return mesh(pos, uv, index, material, profile.length);
}
function disc(r, y, up, material) {
  const pos = [0, y, 0], uv = [0.5, 0.5], index = [];
  for (let i = 0; i < SIDES; i++) {
    const a = (i / SIDES) * Math.PI * 2;
    pos.push(Math.sin(a) * r, y, Math.cos(a) * r);
    uv.push(0.5 + Math.sin(a) / 2, 0.5 - Math.cos(a) / 2);
    const b = 1 + i, c = 1 + ((i + 1) % SIDES);
    index.push(0, ...(up ? [b, c] : [c, b]));
  }
  return mesh(pos, uv, index, material, 0);
}
function mesh(pos, uv, index, material, rings) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, material);
  m.castShadow = m.receiveShadow = true;
  m.userData = { rest: Float32Array.from(pos), rings };
  return m;
}

let lid = null;
function lidTexture() {
  if (lid) return lid;
  const S = 256, [el, c] = canvas(S), m = S / 2;
  c.fillStyle = "#b9bcbf"; c.fillRect(0, 0, S, S);
  for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(${i % 2 ? "255,255,255" : "40,44,50"},.06)`; c.beginPath(); c.arc(m, m, i * 2.2, 0, 7); c.stroke(); }
  c.strokeStyle = "rgba(50,54,60,.55)"; c.lineWidth = 4; c.beginPath(); c.arc(m, m, 104, 0, 7); c.stroke();
  c.fillStyle = "#17181a"; c.beginPath(); c.ellipse(m, m + 52, 34, 40, 0, 0, 7); c.fill();          // the opening
  c.strokeStyle = "rgba(240,244,248,.8)"; c.lineWidth = 3; c.stroke();
  c.fillStyle = "#dadde0"; c.strokeStyle = "rgba(50,54,60,.7)"; c.beginPath(); c.roundRect(m - 25, m - 62, 50, 84, 24); c.fill(); c.stroke();
  c.fillStyle = "#8c9094"; c.beginPath(); c.ellipse(m, m - 38, 14, 13, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = "#9da1a5"; c.beginPath(); c.arc(m, m + 2, 8, 0, 7); c.fill(); c.stroke();
  lid = texture(el);
  return lid;
}

function buildCan(rings, wall, metal) {
  const top = metal.clone(), side = Array.from({ length: rings + 1 }, (_, j) => [R, LOW + ((HIGH - LOW) * j) / rings, j / rings]);
  top.color.set(0xffffff); top.map = lidTexture();
  const can = new THREE.Group();
  can.add(band(side, wall),
    band([[0.0255, 0], [0.028, 0.0015], [R, LOW]], metal),
    band([[R, HIGH], [0.0268, 0.1165], [0.0275, H], [0.025, H], [0.0245, 0.117]], metal),
    disc(0.0245, 0.117, true, top), disc(0.0255, 0, false, metal));
  return can;
}

// Moves every vertex with crush(), then refreshes normals and the wireframe. Returns the farthest the triangles end up from it.
function apply(can, c) {
  let worst = 0;
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  for (const m of can.children) {
    const { rest, rings } = m.userData, { position, normal } = m.geometry.attributes, index = m.geometry.index;
    for (let i = 0; i < position.count; i++) position.setXYZ(i, ...crush(p.fromArray(rest, i * 3), c).toArray());
    position.needsUpdate = true;
    m.geometry.computeVertexNormals();
    for (let j = 0; j < rings; j++) {                         // the two sides of the seam share one normal
      const a = j * (SIDES + 1), b = a + SIDES;
      p.fromBufferAttribute(normal, a).add(q.fromBufferAttribute(normal, b)).normalize();
      normal.setXYZ(a, p.x, p.y, p.z); normal.setXYZ(b, p.x, p.y, p.z);
    }
    for (const lines of m.children) { lines.geometry.dispose(); lines.geometry = new THREE.WireframeGeometry(m.geometry); }
    // Along every triangle edge: where the mesh is, against where crush() puts the same point.
    const ends = [new THREE.Vector3(), new THREE.Vector3()], at = [new THREE.Vector3(), new THREE.Vector3()];
    if (rings > 1 && c) for (let i = 0; i < index.count; i++) {
      const pair = [index.getX(i), index.getX(i % 3 === 2 ? i - 2 : i + 1)];
      pair.forEach((k, e) => { ends[e].fromArray(rest, k * 3); at[e].fromBufferAttribute(position, k); });
      if (Math.abs(ends[0].x - ends[1].x) + Math.abs(ends[0].z - ends[1].z) > 1e-6) continue;     // only edges that run straight up the wall
      for (let s = 1; s < 16; s++) worst = Math.max(worst, p.lerpVectors(at[0], at[1], s / 16).distanceTo(crush(q.lerpVectors(ends[0], ends[1], s / 16), c)));
    }
  }
  return worst;
}

function scene(model) {
  return ({ table, size, light }) => {
    const ground = groundDisc("concrete", 0.085, 5);
    ground.position.y = -size.y / 2;
    table.add(ground);
    light.position.set(0.16, 0.26, 0.18);
    light.intensity = 2;
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.bias = -0.0006;
    light.shadow.normalBias = 0.0012;
    light.shadow.radius = 3;
    Object.assign(light.shadow.camera, { left: -0.11, right: 0.11, top: 0.11, bottom: -0.11, near: 0.1, far: 0.7 });
    model.off = apply(model.can, model.amount);
    return { dispose() { free(ground); light.shadow.dispose?.(); } };
  };
}

const note = (m) => (m.amount ? `Wall is up to ${(m.off * 1000).toFixed(1)} mm from where the crush puts it` : "Not crushed yet");
async function panels(amount) {
  const { real, wall, cap } = await loadCan();
  real.traverse((o) => o.geometry?.dispose());
  const list = [["Sparse: one tall row", 1], [`Even: ${RINGS} short rows`, RINGS]].map(([label, rings]) => {
    const model = { can: buildCan(rings, wall, cap), amount };
    model.off = apply(model.can, amount);
    const text = note(model);
    apply(model.can, 0);                                      // the viewer measures the whole can, and setup() crushes it again
    return { label, object: model.can, model, note: text, setup: scene(model), frame: { reach: 0.047, rise: 0.058 } };
  });
  return list;
}

const START = 0.7, VIEW = { wide: true, shadows: true, yaw: 2.6, pitch: 0.4 };
const lesson = {
  id: "deformable-variant",
  title: "Deformable variant",
  intro: "The same can with two topologies. One slider crushes both with the same function, which only moves vertices.",
  look: "Drag the crush from nothing to full. At which point do the two cans part ways, and what does the sparse one do with its label? Turn on the wireframe: where are there vertices to move? Check both at 5 m, then weigh the triangle counts. The crush is made-up math for this card, not physics, and the distance in the captions is measured along the wall's upright edges.",
  viewer: VIEW,
  spin: false,
  distances: [2, 5],
  controls: [{ key: "crush", label: "Crush", type: "range", min: 0, max: 1, step: 0.02, value: START, format: (v) => `${Math.round(v * 100)}%` }],
  update(state, { panels: list, viewer }) {
    list.forEach(({ model }, i) => {
      model.amount = state.crush;
      model.off = apply(model.can, state.crush);
      viewer.replace(i, { note: note(model) });
    });
  },
  panels: () => panels(START),
};

let still = null;
export async function mount(stage) {
  still ??= panels(START).then((list) => renderStill(list, VIEW));
  mountCard(stage, await still, lesson);
}
