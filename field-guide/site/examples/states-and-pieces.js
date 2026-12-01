/* States and pieces: one bottle stored as whole, opened, and cut into shards that fit back together. */
import * as THREE from "three";
import { renderStill } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { TAU, canvas, geometry, glassMaterial, once, outdoors, random, smooth, texture, twoFaced } from "./lib/b10-kit.js";
import { layFlat, scatter, shatter, sitesFor, turnedShell, wholeOf } from "./lib/b10-shards.js";

const SIDES = 20, MM = 0.001, TALL = 0.22, SEED = 11, DENSITY = 2.5;      // DENSITY of glass, g / cm3
// Outer radius and height, inner radius and height, in mm. The bottle has a real wall.
const ROWS = [
  [0, 4, 0, 9], [15, 3, 13, 8], [24, 0.5, 21, 7], [28.5, 1.2, 25.6, 8], [30.5, 5.5, 27.8, 11], [30.5, 22, 28, 22], [30.5, 38, 28, 38], [30.5, 60, 28, 60], [30.5, 82, 28, 82], [30.5, 104, 28, 104],
  [30.5, 118, 28, 118], [29, 131, 26.4, 130], [25, 145, 22.3, 144], [19.2, 160, 16.4, 159], [15.4, 174, 12.3, 173], [13.7, 190, 10.4, 190], [13.4, 206, 9.8, 206], [13.5, 208, 9.6, 208], [15.4, 209.5, 9.5, 209.5], [15.4, 212, 9.4, 212], [13.4, 213.5, 9.4, 213.5], [13.6, 218, 9.4, 218], [12.4, TALL / MM, 10, TALL / MM],
].map((r) => r.map((v) => v * MM));
const LABEL = { from: 4, to: 17, low: 6, high: 9 };                          // sides and rows the paper label covers
const inLabel = (i, j) => (i >= LABEL.from && i < LABEL.to && j >= LABEL.low && j < LABEL.high ? 1 : 0);
const shell = once(() => turnedShell(ROWS, SIDES, inLabel));
const whole = once(() => wholeOf(shell()));

/* ---------- The shards ---------- */
const IMPACT = [0.0305 * Math.sin(0.35), 0.072, 0.0305 * Math.cos(0.35)];
function onShell(rnd) {
  const { outer, index } = shell(), y = rnd() * TALL;                                // any height, so the neck gets some too
  for (let k = 0; k < 400; k++) {
    const t = Math.floor(rnd() * (index.length / 3)) * 3, a = [0, 1, 2].map((q) => index[t + q]), w = [rnd(), rnd()];
    if (w[0] + w[1] > 1) { w[0] = 1 - w[0]; w[1] = 1 - w[1]; }
    const p = [0, 1, 2].map((q) => outer[a[0] * 3 + q] * (1 - w[0] - w[1]) + outer[a[1] * 3 + q] * w[0] + outer[a[2] * 3 + q] * w[1]);
    if (Math.abs(p[1] - y) < 0.02) return p;
  }
  return [0, y, 0.03];
}
const kept = new Map();
function shards(count) {
  if (!kept.has(count)) kept.set(count, shatter(shell(), sitesFor(count, SEED, onShell, IMPACT, [[0, 0.024, 0], [0, 0.188, 0]]), { seed: SEED }));
  return kept.get(count);
}
// Where each shard ends up on the ground. The base stays standing, and the neck lies on its side.
function fallen(list) {
  const base = list.reduce((a, p) => (Math.hypot(p.center[0], p.center[2]) < 0.02 && p.center[1] < a.center[1] ? p : a), { center: [0, 0.06, 0] });
  const rnd = random(SEED, "fall"), placed = [[0, 0, 0.034]], out = new Map();
  for (const p of [...list].sort((a, b) => b.outside - a.outside)) {
    if (p === base) { out.set(p, new THREE.Matrix4()); continue; }
    const neck = p.center[1] > 0.165 && Math.hypot(p.center[0], p.center[2]) < 0.008;
    const { matrix, reach } = layFlat(p, rnd, neck ? { axis: [1, 0, 0.1], tilt: 0.1 } : {}), [x, z] = scatter(placed, reach, rnd, 0.05, 0.098);
    out.set(p, new THREE.Matrix4().makeTranslation(x, 0, z).multiply(matrix));
  }
  return out;
}

/* ---------- Materials ---------- */
const AMBER = 0x331a02, CUT = 0x9a5f22, TINTS = [0x2f6fd0, 0xd0632f, 0x2f9c63, 0xc9a227, 0x8a4fc0, 0xc93f6a, 0x2fa3b5, 0x7c8a2a];
const labelArt = once(() => {
  const [el, c] = canvas(1024, 544), text = (t, y, size, max, color, font = "Georgia, serif", weight = 700) => {
    c.font = `${weight} ${size}px ${font}`; const w = c.measureText(t).width; if (w > max) c.font = `${weight} ${(size * max) / w}px ${font}`;
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = color; c.fillText(t, 512, y);
  };
  c.fillStyle = "#efe6cd"; c.fillRect(0, 0, 1024, 544);
  c.fillStyle = "#17473f"; c.fillRect(0, 0, 1024, 62); c.fillRect(0, 470, 1024, 74);
  c.fillStyle = "#c08a2c"; c.fillRect(0, 70, 1024, 7); c.fillRect(0, 456, 1024, 7);
  c.save(); c.translate(512, 150);                           // a sheaf
  for (let i = -4; i <= 4; i++) { c.save(); c.rotate(i * 0.2); c.strokeStyle = "#c08a2c"; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 46); c.lineTo(0, -10); c.stroke(); c.fillStyle = "#c08a2c"; for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 5, -14 - k * 9, 4, 8, s * 0.5, 0, 7); c.fill(); } c.restore(); }
  c.restore();
  text("TARROWBY", 262, 128, 560, "#17473f");
  text("AMBER ALE", 352, 50, 400, "#9c3b1c");
  text("brewed on the quay", 408, 30, 340, "#5a4a2c", "Georgia, serif", 400);
  text("330 ml    4.6% vol", 508, 32, 420, "#efe6cd", "Arial, sans-serif");
  const rnd = random(5, "label");
  for (let i = 0; i < 11; i++) { c.fillStyle = "#7d7054"; c.fillRect(36, 110 + i * 29, 130 * (0.6 + rnd() * 0.4), 8); }
  c.fillStyle = "#fff"; c.fillRect(852, 120, 140, 210); c.fillStyle = "#111"; for (let y = 130; y < 318;) { const h = 2 + rnd() * 6; c.fillRect(862, y, 118, h); y += h + 2 + rnd() * 5; }
  for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(92,62,24,${rnd() * 0.07})`; c.beginPath(); c.ellipse(rnd() * 1024, rnd() * 544, 20 + rnd() * 90, 10 + rnd() * 40, rnd() * 3, 0, 7); c.fill(); }
  return el;
});
function paper() {
  const map = texture(labelArt()), y0 = ROWS[LABEL.low][1], y1 = ROWS[LABEL.high][1], u0 = LABEL.from / SIDES, u1 = LABEL.to / SIDES;
  map.repeat.set(1 / (u1 - u0), 1 / (y1 - y0)); map.offset.set(-u0 / (u1 - u0), -y0 / (y1 - y0));
  return twoFaced(new THREE.MeshStandardMaterial({ map, roughness: 0.75 }), 0xb9ab8c, { rough: 0.9 });
}
const glass = () => [glassMaterial({ color: AMBER, opacity: 0.42, edge: 0.75 }), glassMaterial({ color: CUT, opacity: 0.72, roughness: 0.12, edge: 0.5 })];
// Glass last, so what is inside and behind it is already drawn.
function bottlePart(piece, look = {}) {
  const g = new THREE.Group(), body = new THREE.Mesh(piece.geometry.clone(), look.glass || glass());
  body.castShadow = true; body.renderOrder = 3;
  g.add(body);
  if (piece.label) { const l = new THREE.Mesh(piece.label.clone(), look.paper || paper()); l.castShadow = l.receiveShadow = true; l.renderOrder = 1; g.add(l); }
  g.userData.glass = body.material;                          // kept: the wireframe view swaps the mesh's own material
  return g;
}
function turned(profile, sides, material, wave = 0) {
  const pos = [], uv = [], index = [], n = sides + 1;
  profile.forEach(([r, y, w = 0]) => { for (let i = 0; i <= sides; i++) { const a = (i / sides) * TAU, k = (r + (i % 2 ? w : 0) * wave) * MM; pos.push(Math.sin(a) * k, y * MM, Math.cos(a) * k); uv.push(0.5 + Math.sin(a) * r / 36, 0.5 + Math.cos(a) * r / 36); } });
  for (let j = 0; j + 1 < profile.length; j++) for (let i = 0; i < sides; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; if (profile[j][0] > 0) index.push(a, b, d); if (profile[j + 1][0] > 0) index.push(a, d, c); }
  const g = geometry(pos, uv, index);
  g.computeVertexNormals();
  return new THREE.Mesh(g, material);
}
const capArt = once(() => {
  const [el, c] = canvas(256);
  c.fillStyle = "#17473f"; c.fillRect(0, 0, 256, 256);
  c.strokeStyle = "#c08a2c"; c.lineWidth = 8; c.beginPath(); c.arc(128, 128, 74, 0, 7); c.stroke();
  c.fillStyle = "#efe6cd"; c.font = "700 96px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("T", 128, 134);
  return el;
});
// A crown cap: 21 flutes, bent when it has been levered off.
function cap(bent) {
  const m = turned([[16.6, 0, 1], [15.4, 2.4, 0.5], [14.4, 5, 0], [12.4, 6.4], [0, 6.6]], 42, twoFaced(new THREE.MeshStandardMaterial({ map: texture(capArt()), roughness: 0.38, metalness: 0.55 }), 0x9b9a94, { rough: 0.4, metal: 0.9 }), -1.5);
  if (bent) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.max(0, p.getX(i)) ** 2 * 14 - p.getX(i) * 0.1); m.geometry.computeVertexNormals(); }
  m.castShadow = m.receiveShadow = true;
  return m;
}
function drink(level) {
  const inside = ROWS.map(([, , r, y]) => [r / MM - 0.35, y / MM + 0.2]).filter(([, y], i) => i && y < level);
  const m = turned([[0, 9.2], ...inside, [inside.at(-1)[0], level], [0, level]], 20, new THREE.MeshStandardMaterial({ color: 0x080200, roughness: 0.3, envMapIntensity: 0.4, transparent: true, opacity: 0.9, depthWrite: false }));
  m.renderOrder = 2;
  return m;
}

/* ---------- Panels ---------- */
const cm2 = (v) => `${(v * 1e4).toFixed(1)} cm²`, cm3 = (v) => `${(v * 1e6).toFixed(1)} cm³`;
const facts = (a, v) => `Outside ${cm2(a)} · glass ${cm3(v)}`;
const off = (g) => (g * 100 < 0.0001 ? "less than 0.0001%" : `${(g * 100).toFixed(4)}%`);
const total = (list) => [list.reduce((s, p) => s + p.outside, 0), list.reduce((s, p) => s + p.volume, 0)];
const trianglesOf = (o) => { let t = 0; o.traverse((m) => { if (m.isMesh) t += m.geometry.index.count / 3; }); return Math.round(t).toLocaleString("en-US"); };
const group = (...list) => { const g = new THREE.Group(); for (const o of list) g.add(o); return g; };

const closed = () => { const c = cap(false); c.position.y = TALL - 0.0063; return group(bottlePart(whole()), drink(168), c); };
const opened = () => { const c = cap(true); c.position.set(0.052, 0.0004, 0.05); c.rotation.set(0.06, 0.5, 0.05); return group(bottlePart(whole()), drink(92), c); };
function broken(count) {
  const list = shards(count), at = fallen(list), g = group(), look = { glass: glass(), paper: paper() };
  for (const p of list) { const m = bottlePart(p, look); m.applyMatrix4(at.get(p)); g.add(m); }
  const c = cap(true); c.position.set(0.085, 0.0004, 0.06); c.rotation.set(0.05, 2, 0.05);
  const spill = new THREE.Mesh(new THREE.CircleGeometry(0.085, 40), new THREE.MeshStandardMaterial({ color: 0x2c1606, roughness: 0.12, transparent: true, opacity: 0.5, depthWrite: false }));
  const p = spill.geometry.attributes.position;
  for (let i = 1; i < p.count; i++) { const a = ((i - 1) / 40) * TAU, k = 0.78 + 0.16 * Math.sin(3 * a + 1) + 0.1 * Math.sin(5 * a); p.setXY(i, p.getX(i) * k, p.getY(i) * k); }
  spill.rotation.x = -Math.PI / 2; spill.position.y = 0.0004; spill.receiveShadow = true;
  g.add(c, spill);
  return g;
}
function apart(count, state) {
  const list = shards(count), g = group(), paperLook = paper();
  const parts = list.map((p, i) => { const m = bottlePart(p, { glass: glass(), paper: paperLook }); g.add(m); return { piece: p, m, tint: TINTS[i % TINTS.length] }; });
  const c = cap(false); g.add(c);
  g.userData.pose = ({ explode, colors }) => {
    for (const { piece, m, tint } of parts) {
      const [x, y, z] = piece.center, r = Math.hypot(x, z), lift = y * 0.15 * explode;
      const out = r > 0.004 ? 0.062 * explode * smooth(0, 0.02, r) : 0;
      m.position.set(r ? (x / r) * out : 0, lift, r ? (z / r) * out : 0);
      for (const [k, mat] of m.userData.glass.entries()) { mat.color.set(colors ? tint : k ? CUT : AMBER); mat.opacity = colors ? 0.85 : k ? 0.72 : 0.42; }
    }
    c.position.y = TALL - 0.0063 + explode * 0.048;
  };
  g.userData.pose(state);
  return g;
}

const FRAME = { reach: 0.06, rise: 0.117 }, START = { explode: 0.6, count: 24, colors: false };
const scene = (extra = {}) => outdoors({ half: 0.17, disc: 0.13, power: 2.1, ground: -0.112, ...extra, add: (table, y, s) => { const o = table.children.find((x) => x.userData.item); o.position.set(0, y + (extra.raise || 0), 0); } });
function entries(state) {
  const list = shards(state.count), [a, v] = total(list), w = whole(), gap = Math.abs(a / w.outside - 1), gapV = Math.abs(v / w.volume - 1);
  const items = [
    ["Whole", closed(), `2 pieces: bottle and cap. ${facts(w.outside, w.volume)}, ${Math.round(w.volume * 1e6 * DENSITY)} g`],
    ["Opened", opened(), "The same 2 pieces. Only the cap and the drink changed"],
    ["Broken", broken(state.count), `${list.length} shards and the cap`],
    ["Pieces", apart(state.count, state), `${list.length} shards. Added up: ${facts(a, v)}. Off by ${off(Math.max(gap, gapV))}`],
  ];
  return items.map(([label, object, note]) => { object.userData.item = true; return { label, object, note: `${trianglesOf(object)} triangles. ${note}`, count: false, frame: FRAME, setup: scene() }; });
}

const VIEW = { shadows: true, yaw: -0.1, pitch: 0.28 };
let queued = 0;
const lesson = {
  id: "states-and-pieces",
  title: "States and pieces",
  intro: "One bottle, stored as whole, opened, and cut into shards in advance. The broken bottle on the ground and the pulled-apart one use the same shards.",
  look: "Pull the shards apart and push them back. At zero, can you find the cuts? Change how many shards there are, then read the totals: what stays the same? Which shard would a player recognize as a bottle, and which could be any broken glass? The shards are cut once by math, not by a simulation, and the resting places are chosen by seed. The paper label is cut with the glass.",
  viewer: VIEW,
  spin: false,
  distances: [2, 5],
  controls: [
    { key: "explode", label: "Pull apart", type: "range", min: 0, max: 1, step: 0.02, value: START.explode, format: (v) => `${Math.round(v * 100)}%` },
    { key: "count", label: "Cut points", type: "range", min: 6, max: 44, step: 2, value: START.count },
    { key: "colors", label: "Color each shard", type: "toggle", value: false },
  ],
  update(state, { key, panels: list, viewer }) {
    if (key !== "count") { list[3].object.userData.pose(state); return; }
    cancelAnimationFrame(queued);
    queued = requestAnimationFrame(() => {
      if (!list[3].object.parent) return;
      entries(state).forEach((e, i) => { if (i > 1) { list[i] = Object.assign(list[i], e); viewer.replace(i, e); } });
      viewer.refresh();
    });
  },
  panels: async () => entries(START),
};

let still = null;
export async function mount(stage) {
  still ??= renderStill(entries(START).filter((_, i) => i !== 1).map((e) => ({ ...e, frame: { reach: 0.103, rise: 0.11 } })), { ...VIEW, pitch: 0.3 });
  mountCard(stage, still, lesson);
}
