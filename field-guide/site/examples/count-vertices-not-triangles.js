/* Count vertices, not triangles: one crate built as polygons, then stored two ways.
   A GPU vertex is one position with one normal and one UV. Corners that agree on all three share a vertex,
   and corners that don't are stored again. Both crates are welded by that one rule, so the counts are real. */
import * as THREE from "three";
import { renderStill } from "../viewer.js";
import { mountCard } from "../lesson.js";
import { nameSliders } from "./lib/pilotc-labels.js";

const H = 0.21, CHAMFER = 0.008, RING = 0.15, DEEP = 0.134, DEPTH = 0.02;    // half sizes, in metres
const toUv = (d) => 0.5 + d / (2 * H);

// Side faces in order around the crate, then top and bottom. right and up are as seen from outside.
const FACES = [
  { out: [0, 0, 1], right: [1, 0, 0], up: [0, 1, 0], side: 0 },
  { out: [1, 0, 0], right: [0, 0, -1], up: [0, 1, 0], side: 1 },
  { out: [0, 0, -1], right: [-1, 0, 0], up: [0, 1, 0], side: 2 },
  { out: [-1, 0, 0], right: [0, 0, 1], up: [0, 1, 0], side: 3 },
  { out: [0, 1, 0], right: [1, 0, 0], up: [0, 0, -1], side: -1 },
  { out: [0, -1, 0], right: [1, 0, 0], up: [0, 0, 1], side: -1 },
].map((f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, Array.isArray(v) ? new THREE.Vector3(...v) : v])));
const SQUARE = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

/* The crate as a list of polygons. Every corner carries a position, a soft normal, and two UVs:
   few    one picture per face, and the four sides wrapped as one strip
   many   every board is its own UV piece */
function polygons() {
  const list = [], h = H - CHAMFER;
  const spot = (f, d, depth, [a, b]) => new THREE.Vector3().addScaledVector(f.out, H - depth).addScaledVector(f.right, a * d).addScaledVector(f.up, b * d);
  const flip = (f) => (f.side % 2 === 1 ? -1 : 1);            // every second side is mirrored, so neighbours meet at the same UV
  const picture = (f, d, [a, b]) => [toUv(a * d * flip(f)), toUv(b * d)];
  // The bottom board of the picture, reused for board k.
  const turned = (d, [a, b], k, mirror = 1) => { for (let i = 0; i < k; i++) [a, b] = [b, -a]; return [toUv(a * d * mirror), toUv(b * d)]; };
  const corner = (p, n, few, many) => ({ p, n, few, many });

  for (const f of FACES) {
    const ring = (d, depth, c, many) => corner(spot(f, d, depth, c), f.out, picture(f, d, c), many);
    SQUARE.forEach((c, k) => {
      const e = SQUARE[(k + 1) % 4];
      list.push([ring(h, 0, c, turned(h, c, k)), ring(h, 0, e, turned(h, e, k)), ring(RING, 0, e, turned(RING, e, k)), ring(RING, 0, c, turned(RING, c, k))]);
      list.push([ring(RING, 0, c, turned(RING, c, k, -1)), ring(RING, 0, e, turned(RING, e, k, -1)), ring(DEEP, DEPTH, e, turned(DEEP, e, k, -1)), ring(DEEP, DEPTH, c, turned(DEEP, c, k, -1))]);
    });
    list.push(SQUARE.map((c) => ring(DEEP, DEPTH, c, [toUv(c[0] * DEEP), toUv(c[1] * DEEP)])));
  }

  // Chamfers between sides, then around the top and bottom, then the eight corners. They continue the sides' picture.
  const strip = [[0.06, 0.03], [0.94, 0.03], [0.94, 0.05], [0.06, 0.05]];
  const side = (f, c) => [spot(f, h, 0, c), f.out, picture(f, h, c)];
  const lid = (f, c, y) => {                                  // the same point on the top or bottom face, with the side's UV
    const p = spot(f, h, 0, c), o = new THREE.Vector3(p.x, 0, p.z).addScaledVector(f.out, -CHAMFER);
    o.y = y * H;
    return [o, new THREE.Vector3(0, y, 0), picture(f, h, c)];
  };
  const add = (...points) => list.push(points.map(([p, n, few], i) => corner(p, n, few, strip[i])));
  FACES.slice(0, 4).forEach((f, i) => {
    const g = FACES[(i + 1) % 4];
    add(side(f, [1, -1]), side(g, [-1, -1]), side(g, [-1, 1]), side(f, [1, 1]));
    for (const y of [1, -1]) {
      const a = lid(f, [-1, y], y), b = lid(f, [1, y], y), c = side(f, [-1, y]), d = side(f, [1, y]);
      if (y > 0) add(c, d, b, a); else add(a, b, d, c);
      const e = side(g, [-1, y]);
      if (y > 0) add(d, e, b); else add(b, e, d);
    }
  });
  return list;
}

// Welds the polygons into a mesh and records which points were stored more than once.
function buildCrate({ hard, seams, apart }, material) {
  const pos = [], nrm = [], uv = [], index = [], seen = new Map(), points = new Map(), root = [];
  const find = (i) => (root[i] === i ? i : (root[i] = find(root[i])));
  const near = (v) => v.map((x) => Math.round(x * 1e4)).join();
  for (const poly of polygons()) {
    const face = new THREE.Vector3().subVectors(poly[1].p, poly[0].p).cross(new THREE.Vector3().subVectors(poly[2].p, poly[0].p)).normalize();
    const ids = poly.map(({ p, n, few, many }) => {
      const normal = hard ? face : n, t = seams ? many : few, place = near(p.toArray());
      const key = [place, near(normal.toArray()), near(t)].join("|");
      if (!seen.has(key)) {
        const id = pos.length / 3;
        seen.set(key, id);
        root.push(id);
        points.set(place, [...(points.get(place) || []), id]);
        pos.push(...p.toArray()); nrm.push(...normal.toArray()); uv.push(...t);
      }
      return seen.get(key);
    });
    for (let i = 2; i < ids.length; i++) index.push(ids[0], ids[i - 1], ids[i]);
    for (const id of ids) root[find(id)] = find(ids[0]);
  }
  // Pieces that share no vertices drift away from the middle.
  const pieces = new Map();
  for (let i = 0; i < root.length; i++) pieces.set(find(i), [...(pieces.get(find(i)) || []), i]);
  for (const ids of apart ? pieces.values() : []) {
    const mid = [0, 1, 2].map((k) => ids.reduce((s, i) => s + pos[i * 3 + k], 0) / ids.length);
    for (const i of ids) for (let k = 0; k < 3; k++) pos[i * 3 + k] += mid[k] * apart * 0.5;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  const mesh = new THREE.Mesh(g, material);
  const copies = [];
  for (const ids of points.values()) for (const i of ids) copies[i] = ids.length;
  const bytes = Object.values(g.attributes).reduce((s, a) => s + a.array.byteLength, 0);
  const split = [...points.values()].filter((ids) => ids.length > 1).length;
  const note = `${split} of ${points.size} points are stored more than once. ${pieces.size} separate pieces. ${(bytes / 1024).toFixed(1)} KB of vertex data`;
  return { mesh, copies, note };
}

// A wooden crate side. It mirrors cleanly, because the sides of the soft crate are mirrored.
let wood = null;
function crateTexture() {
  if (wood) return wood;
  const S = 1024, el = Object.assign(document.createElement("canvas"), { width: S, height: S }), c = el.getContext("2d");
  let seed = 23;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const board = (x, y, w, h, tall, tone) => {
    c.save();
    c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.fillStyle = `hsl(${31 + rnd() * 5} ${32 + rnd() * 8}% ${tone + rnd() * 6}%)`;
    c.fillRect(x, y, w, h);
    const long = tall ? h : w, wide = tall ? w : h;
    for (let i = 0; i < wide * 0.9; i++) {                    // grain along the board
      const at = rnd() * wide, from = rnd() * long, len = long * (0.2 + rnd() * 0.8), sway = (rnd() - 0.5) * 5;
      c.strokeStyle = `rgba(${rnd() > 0.35 ? "58,34,14" : "236,202,150"},${0.05 + rnd() * 0.16})`;
      c.lineWidth = 0.6 + rnd() * 1.8;
      c.beginPath();
      const pt = (a, b) => (tall ? [x + b, y + a] : [x + a, y + b]);
      c.moveTo(...pt(from, at)); c.quadraticCurveTo(...pt(from + len / 2, at + sway), ...pt(from + len, at));
      c.stroke();
    }
    for (let i = 0; i < 2; i++) {                             // knots
      const kx = x + w * rnd(), ky = y + h * rnd(), r = 4 + rnd() * 7;
      const k = c.createRadialGradient(kx, ky, 0, kx, ky, r);
      k.addColorStop(0, "rgba(44,24,8,.75)"); k.addColorStop(1, "rgba(60,36,14,0)");
      c.fillStyle = k; c.fillRect(kx - r, ky - r, r * 2, r * 2);
    }
    c.strokeStyle = "rgba(28,16,6,.65)"; c.lineWidth = 5; c.strokeRect(x, y, w, h);
    c.restore();
  };
  const px = (d) => toUv(d) * S, a = px(-RING), b = px(RING), lo = px(-DEEP), hi = px(DEEP);
  for (let i = 0; i < 4; i++) board(lo - 14 + (i * (hi - lo + 28)) / 4, lo - 14, (hi - lo + 28) / 4, hi - lo + 28, true, 40);
  const shade = (x0, y0, x1, y1, alpha) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(20,10,2,${alpha})`); g.addColorStop(1, "rgba(20,10,2,0)"); c.fillStyle = g; c.fillRect(a, a, b - a, b - a); };
  shade(0, lo, 0, lo + 70, 0.75); shade(0, hi, 0, hi - 34, 0.4); shade(lo, 0, lo + 44, 0, 0.5); shade(hi, 0, hi - 44, 0, 0.5);
  board(0, 0, a, S, true, 52); board(b, 0, S - b, S, true, 52);
  board(0, 0, S, a, false, 55); board(0, b, S, S - b, false, 55);
  // Slopes into the recess
  c.fillStyle = "#3b2613";
  c.fillRect(a, a, b - a, lo - a); c.fillRect(a, a, lo - a, b - a);
  c.fillStyle = "#70502d";
  c.fillRect(a, hi, b - a, b - hi); c.fillRect(hi, a, b - hi, b - a);
  for (const x of [a * 0.32, a * 0.68, S - a * 0.68, S - a * 0.32]) for (const y of [a * 0.32, a * 0.68, S - a * 0.68, S - a * 0.32]) {
    c.fillStyle = "rgba(96,56,28,.5)"; c.beginPath(); c.arc(x, y + 3, 11, 0, 7); c.fill();
    c.fillStyle = "#4a4a4c"; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill();
    c.fillStyle = "#8d8d8f"; c.beginPath(); c.arc(x - 2, y - 2, 2.5, 0, 7); c.fill();
  }
  c.fillStyle = "rgba(30,24,18,.72)";                         // stencilled arrows
  for (const x of [S / 2 - 105, S / 2 + 105]) {
    c.beginPath(); c.moveTo(x, 360); c.lineTo(x + 70, 460); c.lineTo(x + 26, 460); c.lineTo(x + 26, 610); c.lineTo(x - 26, 610); c.lineTo(x - 26, 460); c.lineTo(x - 70, 460); c.fill();
  }
  c.fillRect(S / 2 - 180, 634, 360, 20);
  wood = new THREE.CanvasTexture(el);
  wood.colorSpace = THREE.SRGBColorSpace;
  wood.anisotropy = 8;
  return wood;
}

// One round dot, tinted per vertex by how many times that point is stored.
const TINT = [0xffffff, 0xffffff, 0xffd400, 0xff7a00, 0xe0105a].map((h) => new THREE.Color(h));
function dots({ mesh, copies }, size) {
  const el = Object.assign(document.createElement("canvas"), { width: 64, height: 64 }), c = el.getContext("2d");
  c.fillStyle = "#111"; c.beginPath(); c.arc(32, 32, 31, 0, 7); c.fill();
  c.fillStyle = "#fff"; c.beginPath(); c.arc(32, 32, 22, 0, 7); c.fill();
  const p = mesh.geometry.attributes.position, pos = [], col = [], v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.addScaledVector(v.clone().normalize(), 0.006);          // lifted slightly, so the surface doesn't cut the dot
    pos.push(...v.toArray());
    col.push(...TINT[Math.min(4, copies[i])].toArray());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.PointsMaterial({ map: new THREE.CanvasTexture(el), size, sizeAttenuation: false, vertexColors: true, alphaTest: 0.5, toneMapped: false });
  return new THREE.Points(g, m);
}

const material = () => new THREE.MeshStandardMaterial({ map: crateTexture(), roughness: 0.82 });
function panel(label, build, marks, size = 10) {
  const crate = buildCrate(build, material());
  let points = null;
  return {
    label, object: crate.mesh, note: crate.note, frame: { reach: 0.3 + 0.15 * (build.apart || 0), rise: 0.215 + 0.105 * (build.apart || 0) },
    mark(on) { if (points) points.visible = on; },
    setup({ object }) {
      points = dots(crate, size);
      points.visible = marks;
      object.add(points);
      return { dispose() { points.geometry.dispose(); points.material.map.dispose(); points.material.dispose(); points = null; } };
    },
  };
}
const kind = (s) => (s.hard && s.seams ? "Hard edges and more seams" : s.hard ? "Hard edges" : s.seams ? "More seams" : "Same as the first crate");
const both = (s) => [
  panel("Soft edges, few seams", { apart: s.apart }, s.marks),
  panel(kind(s), { hard: s.hard, seams: s.seams, apart: s.apart }, s.marks),
];
const START = { hard: true, seams: true, marks: true, apart: 0 };

let shown = [];
const lesson = {
  id: "count-vertices-not-triangles",
  title: "Count vertices, not triangles",
  intro: "The same crate with the same triangles, stored two ways. A dot's color is how many vertices sit at that point: white one, yellow two, orange three, pink four or more.",
  look: "Turn hard edges and seams off and on for the second crate. Which adds more, and what do they cost together, compared with each alone? Pull the crates apart to see which pieces share no vertices. With dots off, can you see a difference worth paying for? More seams means every board gets its own piece of the texture.",
  viewer: { wide: true },
  distances: [2, 5],
  controls: [
    { key: "hard", label: "Second crate: hard edges", type: "toggle", value: START.hard },
    { key: "seams", label: "Second crate: more seams", type: "toggle", value: START.seams },
    { key: "marks", label: "Mark vertices", type: "toggle", value: START.marks },
    { key: "apart", label: "Pull apart", type: "range", min: 0, max: 1, step: 0.05, value: START.apart, format: (v) => `${Math.round(v * 100)}%` },
  ],
  update(state, { key, viewer }) {
    if (key === "marks") { for (const p of shown) p.mark(state.marks); return; }
    const list = both(state);
    const changed = key === "apart" ? [0, 1] : [1];
    for (const i of changed) { viewer.replace(i, list[i]); shown[i] = list[i]; }
    for (const i of [0, 1]) if (!changed.includes(i)) list[i].object.geometry.dispose();
  },
  panels: async () => { nameSliders(); shown = both(START); return shown; },
};

let still = null;
export async function mount(stage) {
  still ??= renderStill([panel("", {}, true, 13), panel("", { hard: true, seams: true }, true, 13)]);
  mountCard(stage, still, lesson);
}
