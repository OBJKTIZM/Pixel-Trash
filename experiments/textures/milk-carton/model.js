import * as THREE from "three";
import { weather } from "/experiments/textures/kit/wear.js";

// The half gallon milk carton (experiments/tiers/milk-carton, its lowest step) with its shape, texture layout and folds untouched, painted by the kit.
export const steps = ["lowest"], ages = [0, 0.5, 1];

// Sizes in mm, built in metres. Y up, front faces +Z, standing at y = 0.

const MM = 0.001;
const W = 95, H = 241, ROOF = 47.5, FIN = 12.5, h = W / 2, EAVE = H - ROOF - FIN;
const TUCK = 24;     // how far in from the wall each gable end's tip sits, up under the ridge
const SLOPE = Math.hypot(h, ROOF), LEAN = Math.hypot(TUCK, ROOF);   // up a roof panel, and up a gable end

// ---- Texture layout (512 x 512, canvas pixels) ----
// Each chart is a flat piece of board: [left, top, pixels per mm, mm wide, mm tall], drawn as seen from outside, upright.
const T = 512, S = 1.95;
const CHART = {
  front: [4, 4, S, W, EAVE],          // the front wall, and the back
  side:  [198, 4, S, W, EAVE],        // the right wall, and the left
  roof:  [4, 366, S, W, SLOPE],       // both roof panels, ridge at the top
  gable: [198, 366, S, W, LEAN],      // both gable ends
  bottom: [392, 366, 1.22, W, W],
  fin:   [392, 4, S, FIN, W],         // the fin's face, turned on its side: its top edge is at the left
};
const uv = (name, x, y) => { const [l, t, s, , tall] = CHART[name]; return [(l + x * s) / T, 1 - (t + (tall - y) * s) / T]; };

class Part {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.idx = []; }
  // A face from its corners, counterclockwise from outside: a fan, or the triangles given. Each corner: [x, y, z], [u, v].
  face(corners, tris) {
    tris ??= corners.slice(2).map((_, k) => [0, k + 1, k + 2]);
    const V = corners.map(([p]) => new THREE.Vector3(...p));
    const flat = tris.map(([a, b, c]) => V[b].clone().sub(V[a]).cross(V[c].clone().sub(V[a])).normalize());
    const put = (list, n) => { const first = this.pos.length / 3; for (const [p, t] of list) { this.pos.push(...p.map((v) => v * MM)); this.uv.push(...t); this.nor.push(...n.toArray()); } return first; };
    if (flat.every((n) => n.dot(flat[0]) > 0.9999)) { const first = put(corners, flat[0]); for (const t of tris) this.idx.push(...t.map((i) => first + i)); }
    else tris.forEach((t, k) => { const first = put(t.map((i) => corners[i]), flat[k]); this.idx.push(first, first + 1, first + 2); });
  }
  // A flat outline of any shape, [x, y] in mm on its picture, counterclockwise.
  outline(points, corner) {
    this.face(points.map(([x, y]) => corner(x, y)), THREE.ShapeUtils.triangulateShape(points.map(([x, y]) => new THREE.Vector2(x, y)), []));
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    return g;
  }
}

function shape(mats) {
  const parts = new Map(), part = (name) => parts.get(name) ?? parts.set(name, new Part()).get(name), ridge = EAVE + ROOF;
  for (const near of [true, false]) {   // turned half way round, a piece makes its opposite
    const at = near ? (p) => p : ([x, y, z]) => [-x, y, -z];
    const wall = (name, put) => { const c = (x, y) => [at(put(x, y)), uv(name, x, y)]; part("walls").face([c(0, 0), c(W, 0), c(W, EAVE), c(0, EAVE)]); };
    wall("front", (x, y) => [x - h, y, h]); wall("side", (x, y) => [h, y, h - x]);
    const R = (x, s) => [at([x - h, EAVE + (s / SLOPE) * ROOF, h - (s / SLOPE) * h]), uv("roof", x, s)]; part("roof").face([R(0, 0), R(W, 0), R(W, SLOPE), R(0, SLOPE)]);
    const G = (x, z, y, u, v) => [at([x, y, z]), uv("gable", u, v)]; part("gable ends").face([G(h, h, EAVE, 0, 0), G(h, -h, EAVE, W, 0), G(h - TUCK, 0, ridge, h, LEAN)]);
  }
  part("fin").outline([[0, 0], [W, 0], [W, FIN], [0, FIN]], (x, y) => [[x - h, ridge + y, 0], uv("fin", H - ridge - y, x)]);
  part("bottom").face([[[-h, 0, -h], uv("bottom", 0, 0)], [[h, 0, -h], uv("bottom", W, 0)], [[h, 0, h], uv("bottom", W, W)], [[-h, 0, h], uv("bottom", 0, W)]]);
  const group = new THREE.Group(); group.name = "milk carton, lowest";
  for (const [name, b] of parts) { const m = new THREE.Mesh(b.geometry(), /^(roof|fin)/.test(name) ? mats.both : mats.one); m.name = name; group.add(m); }
  return group;
}

// ---- The maker's marks and the folds, as the original draws them ----
function canvas() { const c = document.createElement("canvas"); c.width = c.height = T; return c; }
const hash = (x, y, s = 0) => { let v = (x * 374761393 + y * 668265263 + s * 1274126177) | 0; v = Math.imul(v ^ (v >>> 13), 1274126177); return ((v ^ (v >>> 16)) >>> 0) / 4294967296; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
function noise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), f = (t) => t * t * (3 - 2 * t), fx = f(x - xi), fy = f(y - yi), l = (a, b, t) => a + (b - a) * t;
  return l(l(hash(xi, yi, s), hash(xi + 1, yi, s), fx), l(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), fx), fy);
}

const BOARD = "#e4dfd3", RED = "#b3161c", MILK = "#f4f1e8", LINE = "#a9a294";

// The clean pass: the print only, on nothing: the board under it is the kit's.
function print(g) {
  const on = (name, draw) => { const [l, t, s, w, tall] = CHART[name]; g.save(); g.beginPath(); g.rect(l - 3, t - 3, w * s + 6, tall * s + 6); g.clip(); g.translate(l, t); g.scale(s, s); draw(w, tall); g.restore(); };   // mm, y down from the top
  const text = (words, x, y, px, wide, fill, font = "800", face = "Helvetica, Arial, sans-serif") => { g.font = `${font} ${px}px ${face}`; g.fillStyle = fill; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(words, x, y, wide); };
  // The red top runs down over the eaves and ends in a wave, like poured milk. Both ends meet at the corners.
  const top = (w) => { g.fillStyle = RED; g.beginPath(); g.moveTo(-3, -3); g.lineTo(w + 3, -3); g.lineTo(w + 3, 24); g.lineTo(w, 24); g.bezierCurveTo(w * 0.72, 40, w * 0.62, 12, w * 0.42, 20); g.bezierCurveTo(w * 0.25, 27, w * 0.15, 14, 0, 24); g.lineTo(-3, 24); g.fill(); };
  on("front", (w) => {
    top(w);
    text("MEADOW", h, 57, 21, 82, RED, "900"); text("DAIRY", h, 73, 15, 60, RED, "700");
    // A glass of milk
    g.fillStyle = RED; g.beginPath(); g.moveTo(29, 84); g.lineTo(66, 84); g.lineTo(61, 134); g.lineTo(34, 134); g.fill();
    g.fillStyle = MILK; g.beginPath(); g.moveTo(32.2, 94); g.bezierCurveTo(42, 89, 52, 99, 62.8, 93); g.lineTo(58.8, 131.5); g.lineTo(36.2, 131.5); g.fill();
    text("WHOLE MILK", h, 153, 13.5, 82, RED, "900"); text("HALF GALLON  1.89 L", h, 166, 6.6, 70, RED, "700");
  });
  on("side", (w) => {
    top(w);
    text("KEEP COLD", h, 50, 11, 70, RED, "900");
    g.strokeStyle = g.fillStyle = "#2a2522"; g.lineWidth = 0.8; g.strokeRect(18, 62, 59, 66);
    text("Nutrition Facts", h, 70, 7, 54, "#2a2522", "900"); g.fillRect(20, 73, 55, 1.6);
    for (let i = 0; i < 9; i++) { const y = 78.5 + i * 5.2, long = 16 + 18 * hash(i, 1, 5); g.fillRect(21, y, long, 1.5); g.fillRect(66, y, 7, 1.5); g.globalAlpha = 0.45; g.fillRect(20, y + 3, 55, 0.35); g.globalAlpha = 1; }
    let x = 30; for (let i = 0; i < 24; i++) { const a = 0.5 + 1.1 * hash(i, 2, 6); g.fillRect(x, 140, a, 17); x += a + 0.4 + 0.7 * hash(i, 3, 7); }
  });
  on("roof", (w, tall) => { g.fillStyle = RED; g.fillRect(-3, -3, w + 6, tall + 6); text("MILK", h, 49, 22, 46, MILK, "900"); });
  on("gable", (w, tall) => { g.fillStyle = RED; g.fillRect(-3, -3, w + 6, tall + 6); });
  on("fin", (w, tall) => { g.fillStyle = "rgba(120,110,92,0.55)"; for (let y = 1.5; y < tall; y += 3) g.fillRect(2.2, y, 7.6, 0.9); });
  on("bottom", (w) => { g.strokeStyle = LINE; g.lineWidth = 1; g.beginPath(); g.moveTo(0, h); g.lineTo(w, h); g.moveTo(0, 0); g.lineTo(18, h); g.lineTo(0, w); g.moveTo(w, 0); g.lineTo(w - 18, h); g.lineTo(w, w); g.stroke(); });
}

// Height in mm over the board, for the normal map: folded edges rounded off, crimps on the fin, the bottom's folds.
function relief(name, x, y, w, tall) {
  let e = Math.min(x, w - x, y, tall - y), k = 0;
  if (name === "gable") e = Math.min(tall - y, (x - (y / tall) * 0) - h * (1 - y / tall), w - x - h * (1 - y / tall)) * 0.9;
  if (name === "fin") k = x > 2 && x < 10 ? 0.25 * Math.sin((y / 3) * 2 * Math.PI) : 0;
  else if (name === "bottom") k = -0.4 * smooth(1.2, 0, Math.abs(y - h));
  else k = -0.9 * smooth(1.8, 0, e) ** 2;
  return k + 0.05 * noise(x * 0.35, y * 0.05, 3);
}

// ---- The kit's patches and the carton's story, in mm from each piece's top left ----
const box = (w, tall) => [[0, 0], [w, 0], [w, tall], [0, tall]];
const printed = (D, name) => {   // the print, as the paint a patch asks for
  const [l, t, s] = CHART[name];
  return (c, x, y) => { const i = 4 * (Math.floor(t + y * s) * T + Math.floor(l + x * s)), a = D[i + 3] / 255; return a ? c.map((v, k) => v + (D[i + k] - v) * a) : c; };
};
const patches = (D) => {
  const board = (name, outline, features = {}) => ({ outline, material: "paper", colour: BOARD, coarse: 1.2, paint: printed(D, name), features });
  const eave = { eave: { line: [[0, 0], [W, 0]] } };
  return {
    front: board("front", box(W, EAVE), { ...eave, foot: { line: [[W, EAVE], [0, EAVE]] }, squeeze: { line: [[0, 112], [21, 127.75], [50, 133.5]] } }),
    side: board("side", box(W, EAVE), { ...eave, foot: { line: [[0, EAVE], [W, EAVE]] }, leak: { line: [[5, 0], [17, 0]] }, mould: { at: [9, 88] } }),
    roof: board("roof", box(W, SLOPE), { eave: { line: [[0, SLOPE], [W, SLOPE]] }, ends: { line: [[0, SLOPE], [0, 0], [W, 0], [W, SLOPE]] } }),
    gable: board("gable", [[0, LEAN], [h, 0], [W, LEAN]], { eave: { line: [[0, LEAN], [W, LEAN]] } }),
    bottom: board("bottom", box(W, W)),
    fin: { ...board("fin", box(FIN, W)), down: [1, 0] },
  };
};
// It was left leaning in mud on its front right corner. Sour milk leaked from the eave down the side, somebody squeezed the
// front, and the red wore off along the folds.
const SOUR = ["#d9c27e", "#c4a454", "#b08f45", "#4a523a", "#8a6f34"];
const WORN = "#cbbea4";
// The mark of my own: a crease is a pale broken line with a soft shadow, and the kit's split is a dark crack.
function crease(c, q, t) {
  const d = t.far("squeeze")[0]; if (d > 4 || q.x > 50 * t.g) return c;
  const shade = t.mix(c, t.times(c, 0.8), 0.7 * (1 - Math.max(0, d) / 4));
  return d < 0.8 && t.noise(q.x, q.y, 2) > 0.3 ? t.rgb("#eee9de") : shade;
}
const story = [
  { cause: "stood", patch: "front", deep: 46, down: [0.45, 1], spots: 0 },
  { cause: "stood", patch: "side", deep: 46, down: [-0.45, 1], spots: 0 },
  { cause: "dried", patch: ["front", "side"], from: "foot", stretch: [0, 0.8], reach: 13, stuff: "mud" },
  { cause: "ran", patch: "side", from: "leak", length: 120, wide: 5, runs: 2, colour: SOUR },
  { cause: "dried", patch: "side", at: "mould", begins: 0.7, size: 5, stuff: "food", drips: 14, specks: 0, colour: ["#7d8058", "#565f3f", "#4a523a", "#3c4430", "#3a4130"] },
  { cause: "own", patch: "front", begins: 0.35, paint: crease },
  { cause: "knocked", patch: ["front", "side", "roof", "gable"], on: "eave", count: 4, size: 7, wide: 0, colour: [WORN, "#b8956e"] },
  { cause: "knocked", patch: "roof", on: "ends", count: 5, size: 6, wide: 0, colour: [WORN, "#b8956e"] },
  { cause: "rubbed", patch: ["front", "side", "roof", "gable"], on: "eave", wide: 0.9, colour: WORN },
  { cause: "stood", patch: "bottom", deep: W },
  { cause: "outdoors", patch: "fin", reach: 8 },
];

const made = new Map();
function materials(age) {
  if (made.has(age)) return made.get(age);
  const color = canvas(), normal = canvas(), ink = canvas().getContext("2d", { willReadFrequently: true }), g = color.getContext("2d"); print(ink);
  const kit = weather(patches(ink.getImageData(0, 0, T, T).data), { age, seed: 11, marks: story, lived: "outdoors" }, 1 / S);
  g.fillStyle = BOARD; g.fillRect(0, 0, T, T);
  const image = g.getImageData(0, 0, T, T), C = image.data, N = new Uint8ClampedArray(T * T * 4);
  for (let i = 0; i < N.length; i += 4) { N[i] = N[i + 1] = 128; N[i + 2] = N[i + 3] = 255; }
  for (const [name, [l, t, s, w, tall]] of Object.entries(CHART)) for (let py = t - 3; py < t + tall * s + 3; py++) for (let px = l - 3; px < l + w * s + 3; px++) {
    const x = clamp((px + 0.5 - l) / s, 0, w - 0.01), y = clamp((py + 0.5 - t) / s, 0, tall - 0.01), i = (py * T + px) * 4, d = 0.5 / s;
    const at = (a, b) => relief(name, clamp(a, 0, w), clamp(b, 0, tall), w, tall), sx = (at(x + d, y) - at(x - d, y)) / (2 * d), sy = (at(x, y + d) - at(x, y - d)) / (2 * d), L = Math.hypot(sx, sy, 1);
    N[i] = 127.5 * (1 - sx / L) + 0.5; N[i + 1] = 127.5 * (1 + sy / L) + 0.5; N[i + 2] = 127.5 * (1 + 1 / L);
    [C[i], C[i + 1], C[i + 2]] = kit.at(name, x, y);
  }
  g.putImageData(image, 0, 0); normal.getContext("2d").putImageData(new ImageData(N, T, T), 0, 0);
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return t; };
  const one = new THREE.MeshStandardMaterial({ name: "coated board", map: tex(color, true), normalMap: tex(normal, false), roughness: 0.53, metalness: 0 });
  one.userData = { asked: kit.asked, shrink: kit.shrink };
  const both = one.clone(); both.name = "coated board, both faces"; both.side = THREE.DoubleSide;
  made.set(age, { one, both }); return made.get(age);
}

export default function make(step = "lowest", { age = 1, clean = false } = {}) { return shape(materials(clean ? 0 : age)); }
