/* Small litter for the litter patch: about a dozen kinds of item that share one texture atlas.

   loadLitter()                         -> { kinds, material }, built once
   scatter({ seed, count, ... })        -> where each item lies
   buildSeparate(...) / buildMerged(...) -> the same items as one mesh each, or joined into one mesh

   Crisp packets, cigarette packet and paper cup come from assets/extra and assets/test, copied into the atlas.
   The can comes from pilota-can.js. Everything else is built here. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { loadModel, loadTestModel } from "../../app/viewer.js";
import { PRESETS, buildCan } from "./pilota-can.js";
import { rng } from "./pilotb-booth.js";

const SIZE = 1024, TAU = Math.PI * 2;
// Atlas cells in pixels: x, y, width, height.
const CELLS = {
  crispA: [0, 0, 320, 320], crispB: [320, 0, 320, 320], can: [640, 0, 384, 384], packet: [0, 320, 300, 300], foil: [300, 320, 80, 80],
  receipt: [384, 320, 96, 256], napkin: [480, 384, 160, 160], wrapper: [640, 384, 160, 110], cap: [800, 384, 112, 112], lid: [912, 384, 112, 112],
  butt: [640, 496, 160, 64], match: [800, 496, 112, 40], straw: [912, 496, 112, 64], leaf: [640, 560, 128, 128], scrap: [768, 560, 180, 128], ticket: [480, 544, 160, 90], canB: [300, 740, 280, 280],
};
let plainCount = 0;
const plainCell = () => { const i = plainCount++; return [8 + (i % 10) * 24, 740 + Math.floor(i / 10) * 24, 16, 16]; };

function atlas() {
  const color = Object.assign(document.createElement("canvas"), { width: SIZE, height: SIZE }), surface = Object.assign(document.createElement("canvas"), { width: SIZE / 2, height: SIZE / 2 });
  const c = color.getContext("2d"), o = surface.getContext("2d");
  o.scale(0.5, 0.5);
  const rough = ([x, y, w, h], r, m) => { o.fillStyle = `rgb(255,${Math.round(r * 255)},${Math.round(m * 255)})`; o.fillRect(x, y, w, h); };
  return { color, surface, c, o, rough };
}

/* ---------- Shapes, in metres, base at y = 0. UVs run 0 to 1 over the item's own cell, from its top left. ---------- */
function shape(pos, uv, index) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
// Turned around x: lying cylinders. rings: [[x, radius], ...]
function rod(rings, sides, bend = 0) {
  const pos = [], uv = [], index = [], x0 = rings[0][0], x1 = rings.at(-1)[0];
  rings.forEach(([x, r], j) => { for (let i = 0; i <= sides; i++) { const a = (i / sides) * TAU, t = (x - x0) / (x1 - x0); pos.push(x, Math.cos(a) * r + bend * (t - 0.5) ** 2, Math.sin(a) * r); uv.push(t, i / sides); if (j && i < sides) { const k = (j - 1) * (sides + 1) + i; index.push(k, k + 1, k + sides + 2, k, k + sides + 2, k + sides + 1); } } });
  for (const [j, flip] of [[0, true], [rings.length - 1, false]]) { const at = j * (sides + 1); for (let i = 1; i < sides - 1; i++) index.push(...(flip ? [at, at + i + 1, at + i] : [at, at + i, at + i + 1])); }
  return rest(shape(pos, uv, index));
}
// Turned around y. rings: [[radius, y, v], ...]; wave makes the rim of a bottle cap crinkle.
function disc(rings, sides, wave = 0) {
  const pos = [], uv = [], index = [];
  rings.forEach(([r, y, rv], j) => { for (let i = 0; i <= sides; i++) { const a = (i / sides) * TAU, k = r * (1 + (j === rings.length - 1 && wave ? wave * (i % 2 ? 1 : -1) : 0)); pos.push(Math.sin(a) * k, y, Math.cos(a) * k); uv.push(0.5 + Math.sin(a) * rv * 0.5, 0.5 + Math.cos(a) * rv * 0.5); if (j && i < sides) { const q = (j - 1) * (sides + 1) + i; if (rings[j - 1][0]) index.push(q, q + sides + 1, q + 1); index.push(q + 1, q + sides + 1, q + sides + 2); } } });
  return rest(shape(pos, uv, index));
}
// A sheet of paper, bent and crumpled.
function paper(w, d, nx, nz, lift, rnd, { curl = 0, ragged = 0, jag = 0 } = {}) {
  const pos = [], uv = [], index = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx, v = j / nz, edge = i === 0 || j === 0 || i === nx || j === nz;
    const x = (u - 0.5) * w + (edge ? (rnd() - 0.5) * ragged : (rnd() - 0.5) * jag), z = (v - 0.5) * d + (edge ? (rnd() - 0.5) * ragged : (rnd() - 0.5) * jag);
    pos.push(x, rnd() * lift + curl * (Math.abs(v - 0.5) * 2) ** 2.2 + lift * 0.4 * Math.sin(u * 5 + v * 3), z);
    uv.push(u, v);
    if (i && j) { const k = j * (nx + 1) + i; (i + j) % 2 ? index.push(k - nx - 2, k - 1, k, k - nx - 2, k, k - nx - 1) : index.push(k - nx - 2, k - 1, k - nx - 1, k - nx - 1, k - 1, k); }
  }
  return rest(shape(pos, uv, index));
}
function ball(r, rnd, flat) {
  const src = new THREE.IcosahedronGeometry(r, 1), p = src.attributes.position, push = new Map();
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e4)).join(); if (!push.has(k)) push.set(k, 0.62 + rnd() * 0.6); const s = push.get(k); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * flat, p.getZ(i) * s); }
  const uv = src.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, Math.abs(uv.getX(i) % 1), Math.abs(uv.getY(i) % 1));
  src.computeVertexNormals();
  src.setIndex([...Array(p.count).keys()]);
  return rest(src);
}
function leaf(rnd) {
  const side = [[0, 0], [0.16, 0.2], [0.3, 0.42], [0.22, 0.68], [0.1, 0.86], [0, 1]], L = 0.06, pos = [], uv = [], index = [], bend = 0.008 + rnd() * 0.01;
  side.forEach(([w, t]) => { for (const s of [-1, 0, 1]) { pos.push(s * w * L * 1.2, Math.abs(s) * w * 0.02 + bend * (t - 0.4) ** 2 * 4 + rnd() * 0.002, (t - 0.5) * L); uv.push(0.5 + s * w * 1.4, t); } });
  for (let j = 1; j < side.length; j++) for (let i = 0; i < 2; i++) { const a = (j - 1) * 3 + i; index.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
  return rest(shape(pos, uv, index));
}
function rest(g) { g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); return g; }

function toCell(g, [x, y, w, h]) {
  const uv = g.attributes.uv, pad = 2, out = new Float32Array(g.attributes.position.count * 2);
  for (let i = 0; i < out.length / 2; i++) {
    const u = uv ? Math.min(1, Math.max(0, uv.getX(i))) : 0.5, v = uv ? Math.min(1, Math.max(0, uv.getY(i))) : 0.5;
    out[i * 2] = (x + pad + u * (w - 2 * pad)) / SIZE; out[i * 2 + 1] = (y + pad + v * (h - 2 * pad)) / SIZE;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(out, 2));
  return g;
}
function only(g) {
  const out = new THREE.BufferGeometry();
  for (const k of ["position", "normal", "uv"]) out.setAttribute(k, g.attributes[k].isInterleavedBufferAttribute ? g.attributes[k].clone() : new THREE.BufferAttribute(new Float32Array(g.attributes[k].array), g.attributes[k].itemSize));
  out.setIndex([...g.index.array]);
  return out;
}

/* ---------- Painting ---------- */
function paintCells({ c, rough }) {
  const rnd = rng(12), fill = (cell, color) => { c.fillStyle = color; c.fillRect(...cell); };
  const word = (s, x, y, size, color, font = "Arial, Helvetica, sans-serif", turn = 0) => { c.save(); c.translate(x, y); c.rotate(turn); c.font = `800 ${size}px ${font}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = color; c.fillText(s, 0, 0); c.restore(); };
  const dirty = ([x, y, w, h], n, a) => { for (let i = 0; i < n; i++) { c.fillStyle = `rgba(58,46,32,${a * rnd()})`; c.beginPath(); c.ellipse(x + rnd() * w, y + rnd() * h, 2 + rnd() * w * 0.12, 2 + rnd() * h * 0.08, rnd() * 3, 0, TAU); c.fill(); } };
  c.save(); c.beginPath(); for (const k of Object.keys(CELLS)) c.rect(...CELLS[k]); c.clip();

  let [x, y, w, h] = CELLS.receipt;
  fill(CELLS.receipt, "#e9e6dd"); rough(CELLS.receipt, 0.8, 0);
  word("TILLBROOK", x + w / 2, y + 22, 13, "#3a3a3c"); word("STORES", x + w / 2, y + 36, 9, "#3a3a3c");
  c.fillStyle = "#5a5a5e"; for (let i = 0; i < 18; i++) { c.fillRect(x + 12, y + 54 + i * 9, 18 + rnd() * 30, 3); c.fillRect(x + w - 28, y + 54 + i * 9, 16, 3); }
  word("12.40", x + w / 2, y + 230, 16, "#3a3a3c"); dirty(CELLS.receipt, 6, 0.2);
  fill(CELLS.napkin, "#ddd8cc"); rough(CELLS.napkin, 0.95, 0); dirty(CELLS.napkin, 26, 0.2);
  [x, y, w, h] = CELLS.napkin; c.strokeStyle = "rgba(120,110,95,.35)"; for (let i = 0; i < 24; i++) { c.lineWidth = 1 + rnd() * 2; c.beginPath(); c.moveTo(x + rnd() * w, y + rnd() * h); c.lineTo(x + rnd() * w, y + rnd() * h); c.stroke(); }
  [x, y, w, h] = CELLS.wrapper; fill(CELLS.wrapper, "#2f6f4e"); rough(CELLS.wrapper, 0.38, 0.35); c.fillStyle = "#e9c34a"; c.fillRect(x, y + 30, w, 50); word("MINTOP", x + w / 2, y + 56, 32, "#1d4a33"); c.fillStyle = "#b9bdbf"; c.fillRect(x, y, 14, h); c.fillRect(x + w - 14, y, 14, h); dirty(CELLS.wrapper, 8, 0.25);
  [x, y, w, h] = CELLS.cap; fill(CELLS.cap, "#b02d22"); rough(CELLS.cap, 0.35, 0.6); c.fillStyle = "#efe6cf"; c.beginPath(); c.arc(x + w / 2, y + h / 2, w * 0.3, 0, TAU); c.fill(); word("HOP & ANVIL", x + w / 2, y + h / 2, 10, "#8c1f17"); dirty(CELLS.cap, 14, 0.4);
  for (let i = 0; i < 12; i++) { c.fillStyle = "rgba(120,62,24,.5)"; const a = rnd() * TAU; c.beginPath(); c.arc(x + w / 2 + Math.cos(a) * w * 0.44, y + h / 2 + Math.sin(a) * w * 0.44, 3 + rnd() * 6, 0, TAU); c.fill(); }
  [x, y, w, h] = CELLS.lid; fill(CELLS.lid, "#2c62a8"); rough(CELLS.lid, 0.5, 0); c.strokeStyle = "rgba(255,255,255,.25)"; c.lineWidth = 3; c.beginPath(); c.arc(x + w / 2, y + h / 2, w * 0.26, 0, TAU); c.stroke(); dirty(CELLS.lid, 8, 0.3);
  [x, y, w, h] = CELLS.butt; fill(CELLS.butt, "#e4ddcc"); rough(CELLS.butt, 0.9, 0); c.fillStyle = "#c98a45"; c.fillRect(x, y, w * 0.6, h); c.fillStyle = "#a9682c"; for (let i = 0; i < 60; i++) c.fillRect(x + rnd() * w * 0.58, y + rnd() * h, 2, 2); c.fillStyle = "#d6b98c"; c.fillRect(x, y, 5, h); c.fillStyle = "#1c1a18"; c.fillRect(x + w * 0.88, y, w * 0.12, h); c.fillStyle = "rgba(40,30,22,.5)"; c.fillRect(x + w * 0.8, y, w * 0.1, h);
  [x, y, w, h] = CELLS.match; fill(CELLS.match, "#c9a36a"); rough(CELLS.match, 0.9, 0); c.fillStyle = "#231d19"; c.fillRect(x + w * 0.7, y, w * 0.3, h); c.fillStyle = "#5a4227"; c.fillRect(x + w * 0.62, y, w * 0.1, h);
  [x, y, w, h] = CELLS.straw; fill(CELLS.straw, "#ece8e0"); rough(CELLS.straw, 0.5, 0); c.fillStyle = "#c4372f"; c.fillRect(x, y, w, h * 0.22); c.fillRect(x, y + h * 0.5, w, h * 0.22);
  [x, y, w, h] = CELLS.leaf; fill(CELLS.leaf, "#8a5a2a"); rough(CELLS.leaf, 0.85, 0); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(${rnd() > 0.5 ? "62,38,18" : "168,116,52"},${rnd() * 0.4})`; c.beginPath(); c.arc(x + rnd() * w, y + rnd() * h, 3 + rnd() * 10, 0, TAU); c.fill(); } c.strokeStyle = "#5b3a1a"; c.lineWidth = 3; c.beginPath(); c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); c.stroke();
  [x, y, w, h] = CELLS.scrap; fill(CELLS.scrap, "#cfc9ba"); rough(CELLS.scrap, 0.92, 0); c.fillStyle = "#35353a"; c.fillRect(x + 8, y + 10, 110, 14); for (let k = 0; k < 2; k++) for (let i = 0; i < 12; i++) { c.fillStyle = "#6d6b66"; c.fillRect(x + 8 + k * 60, y + 34 + i * 7, 36 + rnd() * 16, 2.5); } c.fillStyle = "#8a8880"; c.fillRect(x + 128, y + 34, 46, 60); dirty(CELLS.scrap, 8, 0.2);
  [x, y, w, h] = CELLS.ticket; fill(CELLS.ticket, "#d9b84f"); rough(CELLS.ticket, 0.8, 0); c.fillStyle = "#3f3623"; c.fillRect(x + 10, y + 10, w - 20, 12); for (let i = 0; i < 4; i++) c.fillRect(x + 10, y + 32 + i * 10, 50 + rnd() * 60, 4); dirty(CELLS.ticket, 6, 0.3);
  [x, y, w, h] = CELLS.foil; fill(CELLS.foil, "#b7babd"); rough(CELLS.foil, 0.32, 0.9); for (let i = 0; i < 20; i++) { c.strokeStyle = `rgba(${rnd() > 0.5 ? "255,255,255" : "70,74,78"},.4)`; c.beginPath(); c.moveTo(x + rnd() * w, y + rnd() * h); c.lineTo(x + rnd() * w, y + rnd() * h); c.stroke(); }
  c.restore();
}

/* ---------- The set ---------- */
let set = null;
export const loadLitter = () => (set ??= make());
async function make() {
  const A = atlas(), { c, o, rough } = A;
  A.c.fillStyle = "#777"; c.fillRect(0, 0, SIZE, SIZE);
  o.fillStyle = "rgb(255,200,0)"; o.fillRect(0, 0, SIZE, SIZE);
  paintCells(A);
  const extra = (n) => loadModel(new URL(`../../../assets/extra/${n}.glb`, import.meta.url).href);
  const [crispA, crispB, packet, cup] = await Promise.all([loadTestModel("c-crisp-packet"), extra("crisp-packet_02"), extra("cigarette-packet_01"), extra("coffee-cup_01")]);

  // Copies a loaded model's textures and plain colors into the atlas, and joins its parts.
  const bring = (scene, cells, turn) => {
    const parts = [];
    let used = 0;
    scene.updateMatrixWorld(true);
    scene.traverse((m) => {
      if (!m.isMesh) return;
      const { map, color, roughness, metalness } = m.material, cell = map ? CELLS[cells[used++]] : plainCell();
      if (map) c.drawImage(map.image, ...cell); else { c.fillStyle = `#${color.getHexString()}`; c.fillRect(cell[0] - 4, cell[1] - 4, cell[2] + 8, cell[3] + 8); }
      rough(cell, roughness, Math.min(0.8, metalness));
      parts.push(toCell(only({ attributes: { ...m.geometry.attributes, uv: m.geometry.attributes.uv ?? new THREE.BufferAttribute(new Float32Array(m.geometry.attributes.position.count * 2), 2) }, index: m.geometry.index }).applyMatrix4(m.matrixWorld), cell));
      m.material.map?.dispose(); m.material.dispose(); m.geometry.dispose();
    });
    const g = mergeGeometries(parts);
    if (turn) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)));
    return rest(g);
  };
  const crushed = (seed, crush, turn, cellName, hue) => {
    const can = buildCan({ ...PRESETS.drink, sides: 10, rings: 4, crush, dents: 2, seed, brand: hue === 205 ? "FIZZARO" : "POMBASKA", hue }), mesh = can.children[0], m = mesh.material;
    const uv = mesh.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));       // its texture is upside down compared with the atlas
    const cell = CELLS[cellName];
    c.drawImage(m.map.image, ...cell); o.drawImage(m.roughnessMap.image, ...cell);
    const g = toCell(only(mesh.geometry), cell).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)));
    m.map.dispose(); m.roughnessMap.dispose(); m.dispose(); mesh.geometry.dispose();
    return rest(g);
  };
  const r = rng(77), cell = (g, k) => toCell(g, CELLS[k]);
  const kinds = [
    { name: "Crisp packet", r: 0.09, weight: 0.8, g: bring(crispA, ["crispA"]) },
    { name: "Crisp packet", r: 0.09, weight: 1, g: bring(crispB, ["crispB"]) },
    { name: "Drinks can", r: 0.062, weight: 0.8, g: crushed(3, 0.3, [0, 0, Math.PI / 2 - 0.1], "can", 205) },
    { name: "Drinks can", r: 0.062, weight: 0.8, g: crushed(8, 0.2, [0.4, 0, Math.PI / 2 - 0.06], "canB", 350) },
    { name: "Drinks can, flat", r: 0.045, weight: 0.8, g: crushed(5, 0.55, [0, 0, 0.06], "canB", 350) },
    { name: "Paper cup", r: 0.065, weight: 1.4, g: bring(cup, [], [0, 0, Math.PI / 2 - 0.05]) },
    { name: "Cigarette packet", r: 0.048, weight: 1.4, g: bring(packet, ["packet", "foil"]) },
    { name: "Receipt", r: 0.05, weight: 2, g: cell(paper(0.052, 0.13, 2, 8, 0.003, r, { curl: 0.02 }), "receipt") },
    { name: "Paper scrap", r: 0.05, weight: 2.4, g: cell(paper(0.11, 0.08, 4, 3, 0.009, r, { ragged: 0.016, jag: 0.012 }), "scrap") },
    { name: "Napkin", r: 0.036, weight: 2, g: cell(ball(0.034, r, 0.6), "napkin") },
    { name: "Straw", r: 0.07, weight: 1.4, g: cell(rod([[-0.09, 0.003], [-0.03, 0.003], [0.02, 0.003], [0.032, 0.003], [0.075, 0.003]], 5, 0.008), "straw") },
    { name: "Sweet wrapper", r: 0.03, weight: 3, g: cell(paper(0.062, 0.04, 4, 2, 0.008, r, { ragged: 0.006, jag: 0.008 }), "wrapper") },
    { name: "Ticket", r: 0.028, weight: 2, g: cell(paper(0.06, 0.032, 3, 1, 0.003, r, { curl: 0.004 }), "ticket") },
    { name: "Foil ball", r: 0.014, weight: 2, g: cell(ball(0.013, r, 0.8), "foil") },
    { name: "Bottle cap", r: 0.016, weight: 4, g: cell(disc([[0, 0.006, 0], [0.011, 0.006, 0.8], [0.0132, 0.0045, 0.92], [0.0148, 0, 1]], 16, 0.05), "cap") },
    { name: "Bottle cap, inside up", r: 0.016, weight: 2, g: cell(disc([[0.0148, 0.006, 1], [0.0125, 0.001, 0.9], [0.011, 0, 0.85], [0, 0, 0]].reverse(), 16, 0.05), "cap") },
    { name: "Plastic cap", r: 0.018, weight: 2, g: cell(disc([[0, 0.0135, 0], [0.013, 0.0135, 0.75], [0.0146, 0.012, 0.88], [0.0148, 0, 1]], 14), "lid") },
    { name: "Cigarette end", r: 0.017, weight: 15, g: cell(rod([[-0.015, 0.0038], [0.004, 0.0037], [0.011, 0.0034], [0.0145, 0.0026]], 6, 0.004), "butt") },
    { name: "Cigarette end, bent", r: 0.016, weight: 9, g: cell(rod([[-0.013, 0.0039], [0.003, 0.0034], [0.008, 0.003], [0.012, 0.002]], 6, 0.016), "butt") },
    { name: "Match", r: 0.02, weight: 5, g: cell(rod([[-0.02, 0.0011], [0.014, 0.0011], [0.0205, 0.0013]], 4, 0.003), "match") },
    { name: "Leaf", r: 0.03, weight: 4, g: cell(leaf(r), "leaf") },
    { name: "Leaf", r: 0.03, weight: 4, g: cell(leaf(r), "leaf") },
  ];
  const map = new THREE.CanvasTexture(A.color), orm = new THREE.CanvasTexture(A.surface);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, orm]) { t.flipY = false; t.anisotropy = 8; }
  const material = new THREE.MeshStandardMaterial({ map, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, side: THREE.DoubleSide });
  return { kinds, material, atlas: A.color };
}

/* Blown against a curb that runs along z = back: dense beside it, thinning out onto the road, in a few drifts.
   Big items first. Small ones may touch a big one's edge, never pass through its middle. */
export function scatter(kinds, { seed, count, wide = 0.72, back = -0.36, deep = 0.72 }) {
  const rnd = rng(seed * 2654435 + 17), gauss = () => { let s = 0; for (let i = 0; i < 4; i++) s += rnd(); return (s - 2) / 1; };
  const total = kinds.reduce((t, k) => t + k.weight, 0), picks = [];
  for (let i = 0; i < count; i++) { let w = rnd() * total, k = 0; while ((w -= kinds[k].weight) > 0 && k < kinds.length - 1) k++; picks.push(k); }
  picks.sort((a, b) => kinds[b].r - kinds[a].r);
  const drifts = Array.from({ length: 3 }, (_, i) => ({ x: ((i + 0.25 + rnd() * 0.5) / 3 - 0.5) * 1.7 * wide, s: 0.1 + rnd() * 0.16 }));
  const list = [];
  for (const kind of picks) {
    const R = kinds[kind].r;
    for (let tries = 0; tries < 60; tries++) {
      const d = drifts[Math.floor(rnd() * 3)], loose = rnd() < 0.3;
      const x = loose ? (rnd() - 0.5) * 2 * wide : d.x + gauss() * d.s * 1.5, z = back + R * 0.85 + (loose ? rnd() : Math.abs(gauss()) * 0.5 * (0.6 + d.s)) * (deep - R);
      if (Math.abs(x) > wide || z > back + deep) continue;
      if (list.some((q) => Math.hypot(q.x - x, q.z - z) < (q.r + R) * (R < 0.025 && q.r > 0.04 ? 0.82 : 0.78))) continue;
      list.push({ kind, x, z, r: R, yaw: rnd() * TAU, tiltX: (rnd() - 0.5) * (R > 0.04 ? 0.02 : 0.16), tiltZ: (rnd() - 0.5) * (R > 0.04 ? 0.02 : 0.16), grow: 0.94 + rnd() * 0.12 });
      break;
    }
  }
  return list;
}
const matrix = (p) => new THREE.Matrix4().compose(new THREE.Vector3(p.x, -0.0006, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(p.tiltX, p.yaw, p.tiltZ, "YXZ")), new THREE.Vector3(p.grow, p.grow, p.grow));

// One mesh per item. Items of a kind share their shape, and all share the material.
export function buildSeparate({ kinds, material }, places, tint) {
  const g = new THREE.Group();
  places.forEach((p, i) => {
    const m = new THREE.Mesh(kinds[p.kind].g, tint ? tint(i) : material);
    m.applyMatrix4(matrix(p));
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  });
  return g;
}
// All items in one mesh. Every copy of a shape is stored again.
export function buildMerged({ kinds, material }, places, tint) {
  const g = new THREE.Group();
  if (!places.length) return g;
  const m = new THREE.Mesh(mergeGeometries(places.map((p) => kinds[p.kind].g.clone().applyMatrix4(matrix(p)))), tint ? tint(0) : material);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return g;
}
// Bytes of vertex and index data, counting each stored shape once.
export function bytesOf(group) {
  const seen = new Set();
  group.traverse((o) => o.isMesh && seen.add(o.geometry));
  let b = 0;
  for (const g of seen) b += Object.values(g.attributes).reduce((t, a) => t + a.array.byteLength, 0) + g.index.array.byteLength;
  return b;
}
