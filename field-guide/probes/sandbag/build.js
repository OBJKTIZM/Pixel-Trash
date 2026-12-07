// Probe: sandbag. Builds every variant, state and damage from spec.json, and measures them back.
// Built from the spec, the shared lists, map parts 3 and 6, the soft lump recipe and the template. Each "guess N" is explained
// in report.md; step guesses are marked "step guess".
import { THREE, mm, resolve, finish, points, canvasTexture, nameParts, detailAt, marker, optionsOf } from "../tools/probe.js";

export const damages = ["torn", "shot", "melted"];

// Triangle steps, in the shared lists' order. Rule 1 has nothing to take: the tie cord and the seam are printed already, and the
// neck is a must-have. Rule 3: the neck is a thin tube at 6 sides already. Rule 4: no insides. Rule 5: the pillow's rounded
// edges are its girth, which the recipe gives the class's sides, so rule 6 takes them; a hard edge would lose the pillow (step
// guess). Going up, rule 6 has nothing to give: the bag is built at the class's top count, 16. The empty sack is a crumpled sheet
// with no rings, so no step changes it.
export const ladder = {
  down: [
    { rule: 2, what: "the body drops the ring in the middle of its straight long side, and the neck the rings between its root, pinch and hem", set: { fewerRings: true } },
    { rule: 6, what: "the body goes from 16 sides round to the class's lowest count, 12; the neck keeps its 6", set: { sides: 12 } },
  ],
  up: [
    { rule: 2, what: "the gather from the body to the neck gets a ring each side of its middle", set: { gather: true } },
    { rule: 2, what: "the closed end's round gets a ring each side of its middle", set: { end: true } },
  ],
};

const FULL = 16;   // guess 1: round the girth, the top of medium's "12 to 16"; the neck takes 6 (recipe)
const NS = 6;

// guess 3: the pillow, as stations along its length: [place, 0 at the closed end to 1 where the neck starts; width share;
// bottom and top as shares of the height]. The recipe gives about half as many rings as sides (8), the neck starting at about a
// quarter of the width, and the folds at about a third. The closed end is square: a low, nearly full-width edge.
const BODY = [[0, 0.9, 0.04, 0.55], [0.05, 0.98, 0.01, 0.88], [0.2, 1, 0, 1], [0.5, 1, 0, 1], [0.78, 0.97, 0, 0.93], [0.9, 0.7, 0.01, 0.7], [0.96, 0.33, 0.02, 0.42], [1, 0.25, 0.02, 0.3]];
// guess 5: folded under, the end flattens into a low edge instead of gathering, and the flap runs back under the bag
const FOLDED_END = [[0.88, 0.96, 0, 0.8], [0.95, 0.93, 0, 0.5], [1, 0.9, 0, 0.14]];
// step guess: the ring in the middle of the straight long side only smooths it
const SMOOTHING = 0.5;

// The recipe's lump moves (step 3), lying. h(t) is the height along the length, w the width, l the length.
const LUMPS = {
  "laid and tamped": { h: () => 1, w: 1, l: 1 },
  loosen: { h: (t) => 1.25 * (t < 0.4 ? 1 : 1 - 0.15 * (t - 0.4) / 0.6), w: 0.9, l: 0.85 },                 // recipe: the longer 0.85, the shorter 0.9. guess 2: how it settles
  slump: { h: (t) => 0.6 * (t < 0.45 ? 1 : 1 - 0.55 * Math.min(1, (t - 0.45) / 0.4)), w: 1.15, l: 1.15 },     // guess 2: how the sand pools
  "set hard with cement": { h: () => 1, w: 1, l: 1 },
};

// guess 16: the tint words as colors
const BAG = { white: "#d2cfc3", green: "#55704a", tan: "#b59a6a", black: "#2b2b2a", orange: "#c8662a", brown: "#7b5a3a" };
const CORD = { green: "#2f5d4a", white: "#e8e6df", black: "#1e1e1e", "pale tan": "#d1bd8c" };
const SAND = { tan: "#b99a68", "gray-brown": "#857a69" };
// Each zone's color word: a color the browser sends in the picks by zone name, else the variant's own tints (template, agreed
// 2026-12-06), else the object's; each list's first word is its default.
function tintsOf(facts, variant, picks) {
  const own = facts.variants?.[variant]?.tints || {}, out = {};
  for (const zone of new Set([...Object.keys(facts.tints || {}), ...Object.keys(own)])) out[zone] = picks[zone] ?? String(own[zone] ?? facts.tints[zone]).split(/\s+or\s+|,\s*/)[0].trim();
  return out;
}

// guess 18: the texture. The recipe: front and back halves side by side, each with the flat bag's proportions, neck end up.
// Lying, the halves are the bag's top and bottom faces. A strip along the bottom holds the end caps, broken edges and sand.
export const SPOTS = {
  ends: [0.02, 0.01, 0.3, 0.17],     // the closed end's cap (upper part) and the mouth's dark inside (lower part)
  broken: [0.33, 0.01, 0.62, 0.17],  // the map's kept spot for broken edges
  sand: [0.65, 0.01, 0.98, 0.17],    // the sand spill
};
export const brokenSpot = SPOTS.broken;
function layout(s) {
  const aspect = s["flat length"] / s["flat width"];
  let w = 0.47, h = w * aspect;
  if (h > 0.78) { h = 0.78; w = h / aspect; }
  const v0 = 0.2, v1 = v0 + h;
  return [[0.02, v0, 0.02 + w, v1], [0.05 + w, v0, 0.05 + 2 * w, v1]];
}

const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const lerp = (a, b, t) => a + (b - a) * t;

// The pillow's section: flat top and bottom, top edges rounded by about half the height (recipe), bottom edges rounded so the
// bottom lies flat over about two thirds of the width (guess 24), a short straight side between. Point j of n, j = 0 at the
// front side's top, n / 4 the top's middle, n / 2 the back side's top, 3n / 4 the bottom's middle. Gives [y, z].
function stadium(Ws, Hs, y0, j, n) {
  const q = n / 4, at = q - 1, ab = q - 2, zw = Ws / 2;
  const rt = Math.min(Hs / 2, zw), rb = Math.max(0, Math.min(Ws / 6, Hs - rt));
  const top = (k) => {
    if (k >= q) return [y0 + Hs, 0];
    const f = (k / at) * Math.PI / 2;
    return [y0 + Hs - rt + rt * Math.sin(f), zw - rt + rt * Math.cos(f)];
  };
  const bottom = (m) => {
    if (m === 0) return top(0);
    if (m >= q) return [y0, 0];
    const f = (-(m - 1) / Math.max(1, ab)) * Math.PI / 2;
    return [y0 + rb + rb * Math.sin(f), zw - rb + rb * Math.cos(f)];
  };
  const jj = ((j % n) + n) % n;
  if (jj <= q) return top(jj);
  if (jj <= 2 * q) { const [y, z] = top(2 * q - jj); return [y, -z]; }
  if (jj <= 3 * q) { const [y, z] = bottom(jj - 2 * q); return [y, -z]; }
  return bottom(4 * q - jj);
}

function buildModel(spec, { variant, state = "filled", damage = null, sizes: given = {}, picks: chosen = {}, switches: flipped = {}, lump: ownLump, closure: ownClosure, spill: ownSpill, step = 0, skip = [] }) {
  const facts = spec.facts, own = facts.variants?.[variant] || {};
  const detail = damage ? {} : detailAt(ladder, step, skip);   // a damaged bag is built as it is
  const SIDES = detail.sides ?? FULL;
  const { sizes: s, material, switches, picks: chosenWords } = resolve(facts, variant, given, { picks: chosen, switches: flipped });
  // A pick's default is its first option (template), and a switch starts off
  const pick = (name, probeOwn) => [chosenWords[name], probeOwn].find((o) => o && optionsOf(facts, name).includes(o)) ?? optionsOf(facts, name)[0];
  const lump = pick("lump", ownLump), closure = pick("closure", ownClosure);
  const named = [];   // nothing here needs a variant's name: the two differ by flat length, material and a damage
  const cls = spec.classes[variant]?.class ?? "medium";
  const cloth = [].concat(material)[0];
  const empty = String(state).split(",")[0].trim() === "empty";   // the state is named by its words before the first comma
  const cannot = new Set((own.without || []).map(String));
  const hurt = damage && !cannot.has(damage) ? damage : null;   // the hessian bag is `without` melted: left whole
  const folded = !empty && closure === "folded under the bag";
  const tied = !empty && !folded;
  const spillOn = switches.includes("sand spill") && (flipped["sand spill"] ?? ownSpill) === true;
  const LU = LUMPS[lump];
  const halves = layout(s);

  const L = mm(s["filled length"] * LU.l), W = mm(s["filled width"] * LU.w), H = mm(s["filled height"]), N = mm(s.neck);
  const FL = mm(s["flat length"]), FW = mm(s["flat width"]);
  const rp = FW * 0.04;   // the pinch, about 0.08 of the flat width across (recipe)
  // The neck comes out of the right-hand end (+X), so the hero angle shows it (recipe), and a long side faces +Z
  const vX = (x) => THREE.MathUtils.clamp((x + L / 2) / (L + N), 0, 1);   // along the length, closed end to the neck's end
  const halfUV = (h, f, v) => [halves[h][0] + (halves[h][2] - halves[h][0]) * f, halves[h][1] + (halves[h][3] - halves[h][1]) * v];

  // One body ring's point at angle step j
  const section = (st, j) => {
    const [t, ws, y0s, y1s] = st, hs = LU.h(t);
    const [y, z] = stadium(ws * W, (y1s - y0s) * H * hs, y0s * H * hs, j, SIDES);
    return [-L / 2 + t * L, Math.abs(y) < 1e-9 ? 0 : y, z];
  };
  // A loft through stations as two halves (top face, bottom face). `cut` leaves faces out for a split.
  const halvesLoft = (rows, n, uvAt, cut = () => false, smooth = "cloth") => [0, 1].map((half) => {
    const m = mesh();
    for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < n / 2; k++) {
      const j = k + (half * n) / 2;
      if (cut(i, j)) continue;
      const q = [[i, j], [i, j + 1], [i + 1, j], [i + 1, j + 1]].map(([a, b]) => m.v(rows[a][b % n], uvAt(half, a, (b - (half * n) / 2) / (n / 2))));
      m.tri(q[0], q[2], q[1]); m.tri(q[1], q[2], q[3]);
    }
    const g = m.geo(); g.userData.smooth = smooth; return g;
  });
  // Closes a ring with a fan, on the ends spot: its dark lower part for a mouth, its bag-colored upper part for cloth.
  // step guess: with fewer sides, the print is drawn a little smaller round its middle, so the fewer corners use no texel it didn't
  const cap = (ring, facing, mouth = false) => {
    const m = mesh(), n = ring.length, zs = ring.map((p) => p[2]), ys = ring.map((p) => p[1]), [u0, v0, u1, v1] = SPOTS.ends;
    const sub = mouth ? [v0, lerp(v0, v1, 0.45)] : [lerp(v0, v1, 0.55), v1];
    const k = SIDES < FULL ? 0.95 : 1, inward = (a) => 0.5 + (a - 0.5) * k;
    const nz = (z) => (z - Math.min(...zs)) / (Math.max(...zs) - Math.min(...zs) || 1), ny = (y) => (y - Math.min(...ys)) / (Math.max(...ys) - Math.min(...ys) || 1);
    const id = ring.map((p) => m.v(p, [lerp(u0, u1, inward(nz(p[2]))), lerp(sub[0], sub[1], inward(ny(p[1])))]));
    for (let i = 1; i < n - 1; i++) facing < 0 ? m.tri(id[0], id[i], id[i + 1]) : m.tri(id[0], id[i + 1], id[i]);
    return m.geo();
  };

  const parts = {}, marks = [];
  let split = null;
  if (empty) {
    parts.body = emptySack(FL, FW, halves);
    marks.push(["tie cord", [FL * 0.38, mm(6), FW * 0.1], "body"], ["seam", [-FL / 2 + mm(8), mm(4), 0], "body"]);   // printed fixed details leave markers
  } else {
    let stations = folded ? [...BODY.slice(0, 5), ...FOLDED_END] : BODY;
    if (detail.fewerRings) stations = stations.filter((st) => st[0] !== SMOOTHING);
    if (detail.gather) stations = between(stations, (a, b) => a[0] >= 0.78 && b[0] <= 0.96 && !folded);
    if (detail.end) stations = between(stations, (a, b) => b[0] <= 0.2);
    const rows = stations.map((st) => Array.from({ length: SIDES }, (_, j) => section(st, j)));
    // The spec: torn splits lengthwise along the top near the front edge, over about half the body. guess 12: from the ring at a
    // fifth of the length to the one at 0.78, over the top's front round
    if (hurt === "torn") { const i0 = stations.findIndex((st) => st[0] === 0.2), i1 = stations.findIndex((st) => st[0] === 0.78); split = { i0, i1, j0: 1, j1: 3 }; }
    const cut = split ? (i, j) => i >= split.i0 && i < split.i1 && j >= split.j0 && j < split.j1 : undefined;
    // guess 25: the body's neck end is closed by a cap, and the 6-sided neck stands on it
    parts.body = [...halvesLoft(rows, SIDES, (h, i, f) => halfUV(h, f, vX(rows[i][0][0])), cut), cap(rows[0], -1), cap(rows.at(-1), 1, false)];
    if (split) { const t = tear(rows, split, (h, i, f) => halfUV(h, f, vX(rows[i][0][0])), SIDES); parts.body.push(t.teeth, t.gap); }
    marks.push(["seam", [-L / 2, H * 0.3, 0], "body"]);
    if (tied) {
      // The neck (recipe step 4): from the body's end it bends down to the ground, pinched at 0.08 of the flat width two thirds
      // along, the pinch resting on the ground; then a frill of loose ends a third of the neck long, lying flat beyond it. Nothing
      // stands out level in the air. 6 sides; its length is measured along the ground.
      const end = stations.at(-1), eW = end[1] * W, eH = (end[3] - end[2]) * H * LU.h(1), eY = end[2] * H * LU.h(1);
      const hex = (x, rz, ry, c, flare = 0) => Array.from({ length: NS }, (_, j) => { const a = (j / NS) * Math.PI * 2, k = 1 + flare * (j % 2 ? 1 : -1); return [x, c + ry * k * Math.sin(a), rz * k * Math.cos(a)]; });
      const pinchX = L / 2 + N * (2 / 3);
      // guess 4: the cone's middle ring, and the frill's waist and hem
      let neckRings = [
        hex(L / 2 - mm(4), eW * 0.55, eH * 0.55, eY + eH / 2),
        hex(L / 2 + N * 0.3, Math.max(rp * 1.4, eW * 0.35), Math.max(rp * 1.3, eH * 0.38), Math.max(rp * 1.3, eH * 0.38) * 0.87),
        hex(pinchX, rp, rp, rp * 0.87),
        hex(pinchX + N * 0.12, rp * 1.8, rp * 0.55, rp * 0.55 * 1.1 * 0.87, 0.1),
        hex(L / 2 + N, rp * 2.8, rp * 0.3, rp * 0.3 * 1.18 * 0.87, 0.18),   // guess 4: the frill lies flat, its lowest corners on the ground
      ];
      if (detail.fewerRings) neckRings = neckRings.filter((_, i) => i !== 1 && i !== 3);   // step guess: the root, pinch (it holds the cord) and hem stay
      const nuv = (h, i, f) => halfUV(h, f, vX(neckRings[i][0][0]));
      parts.neck = [...halvesLoft(neckRings, NS, nuv, undefined, "neck")];
      const mid = (r) => r.reduce((a, p) => a + p[1], 0) / r.length;   // each ring's inside shrinks round its own middle
      const pi = neckRings.findIndex((r) => Math.abs(r[0][0] - pinchX) < 1e-9), inside = neckRings.slice(pi).reverse().map((r) => r.map(([x, y, z]) => [x, mid(r) + (y - mid(r)) * 0.92, z * 0.92]));
      const [u0, v0, u1, v1] = SPOTS.ends;   // the frill's inside: the bag's dark inside, on the mouth's part of the ends spot
      parts.neck.push(...halvesLoft(inside, NS, (h, i, f) => [lerp(u0, u1, 0.05 + 0.9 * (h ? 0.5 + f / 2 : f / 2)), lerp(v0, lerp(v0, v1, 0.45), i / (inside.length - 1))], undefined, "inside"));
      marks.push(["tie cord", [pinchX, rp * 1.74, 0], "neck"]);
    } else {   // guess 5: folded under, the flap lies flat under the bag, facing down, and keeps the neck's place on the sheet
      parts.neck = [0, 1].map((half) => {
        const m = mesh(), z0 = W * 0.2, z1 = -W * 0.2, y = mm(1);
        const q = [[L / 2, z0, 1], [L / 2, z1, 0], [L / 2 - N, z0, 1], [L / 2 - N, z1, 0]].map(([x, z, f]) => m.v([x, half ? y : y + mm(1), z], halfUV(half, f, vX(L / 2 + N * (x === L / 2 ? 0 : 1)))));
        half ? (m.tri(q[0], q[1], q[2]), m.tri(q[1], q[3], q[2])) : (m.tri(q[0], q[2], q[1]), m.tri(q[1], q[2], q[3]));
        return m.geo();
      });
      // The spec: folded under, the cord is untied and tucked under the bag with the neck, so neither printed nor marked
    }
    if (hurt === "melted") melt(parts, H);
    // The switch: a low oval heap in front of a torn or shot bag, under the opening, its length along the bag and its width out from it
    if (spillOn && (hurt === "torn" || hurt === "shot") && lump !== "set hard with cement")
      parts["sand spill"] = [heap([hurt === "torn" ? -L * 0.01 : -L * 0.06, W * 0.5 + mm(s["sand spill width"]) * 0.3], mm(s["sand spill length"]) / 2, mm(s["sand spill width"]) / 2, mm(s["sand spill height"]))];
  }

  const texSize = spec.shared.classTable[cls].texture;
  const zones = tintsOf(facts, variant, chosenWords);
  const tint = { bag: BAG[zones.bag] ?? BAG.white, cord: CORD[zones["tie cord"]] ?? CORD.green, sand: SAND[zones.sand] ?? SAND.tan };
  const cordAt = [vX(L / 2 + N * (2 / 3)), mm(s["tie cord thickness"]) / (L + N)];
  const opts = { cloth, tint, lump, empty, hurt, tied, halves, cordAt, seamAt: mm(14) / (L + N) };
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, opts));
  const normal = normalMap(texSize, opts);
  // guess 17: one material, with a color map and a normal map as the one texture set
  const mat = new THREE.MeshStandardMaterial({ map: texture, normalMap: normal, normalScale: new THREE.Vector2(0.8, 0.8), roughness: hurt === "melted" ? 0.6 : 0.92, metalness: 0, name: cloth });

  const group = new THREE.Group();
  group.name = "sandbag";
  for (const [name, geos] of Object.entries(parts)) {
    finish(geos);
    const m = new THREE.Mesh(merge(geos), mat); m.name = name; group.add(m);
  }
  // guess 6: the pivot centers the bag, neck included; the spill is like a loose part, so it doesn't move it (map part 3)
  const b = new THREE.Box3();
  group.children.filter((m) => m.name !== "sand spill").forEach((m) => b.expandByObject(m));
  const c = b.getCenter(new THREE.Vector3());
  group.children.forEach((m) => m.geometry.translate(-c.x, -b.min.y, -c.z));
  for (const [name, [x, y, z], on] of marks) group.add(marker(name, [x - c.x, y - b.min.y, z - c.z], on));

  // The sizes this model should have: other lumps take the recipe's moves; folded under has no neck standing out
  const sizes = { ...s, "filled length": s["filled length"] * LU.l, "filled width": s["filled width"] * LU.w, "filled height": s["filled height"] * Math.max(...[0, 0.2, 0.4, 0.6, 0.8, 1].map(LU.h)) };
  if (!tied) delete sizes.neck;
  return { group, canvas, texSize, named, sides: SIDES, material: cloth, sizes, frontUV: halfUV(0, 1 / 8, empty ? 0.5 : vX(c.x)), frontMesh: "body", state, empty, lump, closure, hurt };
}

// ---------- Shapes ----------

// Going up: a station between each pair that `where` picks, on the curve through their neighbours (Catmull-Rom)
function between(list, where) {
  const out = [];
  list.forEach((st, i) => {
    out.push(st);
    if (i === list.length - 1 || !where(st, list[i + 1])) return;
    const p0 = list[i - 1] ?? st, p2 = list[i + 1], p3 = list[i + 2] ?? p2;
    out.push(st.map((v, k) => (k === 0 ? (v + p2[0]) / 2 : (-p0[k] + 9 * v + 9 * p2[k] - p3[k]) / 16)));
  });
  return out;
}

function mesh() {
  const pos = [], uv = [], idx = [];
  return {
    v(p, t) { pos.push(...p); uv.push(...t); return pos.length / 3 - 1; },
    tri(a, b, c) { idx.push(a, b, c); },
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      return g;
    },
  };
}

function merge(geos) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const g of geos) {
    const base = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    idx.push(...g.index.array.map((i) => i + base));
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  m.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  m.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  m.setIndex(idx);
  return m;
}

// The empty sack: the recipe builds it from the flat sizes, clearly crumpled, folds standing up to about a tenth of the flat width
// in three or four big ridges. guess 10: four ridges, where they run. guess 11: its mouth end gapes 14 mm over a dark strip.
function emptySack(FL, FW, halves) {
  const nx = 16, nz = 8, out = [], top = Math.max(FW * 0.1, mm(60));   // the recipe: about a tenth of the flat width, the tallest never under about 6 cm
  const RIDGES = [[0.08, 0.25, 0.42, 0.85, 1], [0.3, 0.1, 0.62, 0.72, 0.8], [0.55, 0.3, 0.92, 0.8, 0.95], [0.12, 0.7, 0.75, 0.92, 0.6]];
  const high = (i, k) => {
    if (i === 0 || k === 0 || k === nz) return 0;
    if (i === nx) return mm(14) * Math.sin((Math.PI * k) / nz);
    const x = i / nx, z = k / nz;
    let h = 0;
    for (const [x0, z0, x1, z1, a] of RIDGES) {
      const dx = x1 - x0, dz = z1 - z0, t = THREE.MathUtils.clamp(((x - x0) * dx + (z - z0) * dz) / (dx * dx + dz * dz), 0, 1);
      const d = Math.hypot(x - (x0 + dx * t), z - (z0 + dz * t));
      h = Math.max(h, a * Math.max(0, 1 - d / 0.14));
    }
    return mm(3) + (top - mm(3)) * h * Math.min(1, 4 * Math.min(z, 1 - z, x, 1 - x)) + mm(4) * rnd(i * 31 + k);
  };
  const at = (i, k) => [(i / nx - 0.5) * FL, 0, (0.5 - k / nz) * FW];
  for (const half of [0, 1]) {
    const m = mesh(), id = [], r = halves[half];
    for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) {
      const p = at(i, k); if (half === 0) p[1] = high(i, k);
      id.push(m.v(p, [lerp(r[0], r[2], half === 0 ? k / nz : 1 - k / nz), lerp(r[1], r[3], i / nx)]));
    }
    const q = (i, k) => id[i * (nz + 1) + k];
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      if (half === 0) { m.tri(q(i, k), q(i + 1, k), q(i, k + 1)); m.tri(q(i, k + 1), q(i + 1, k), q(i + 1, k + 1)); }
      else { m.tri(q(i, k), q(i, k + 1), q(i + 1, k)); m.tri(q(i, k + 1), q(i + 1, k + 1), q(i + 1, k)); }
    }
    const g = m.geo(); g.userData.smooth = half === 0 ? "top" : "under"; out.push(g);
  }
  const m = mesh(), [u0, v0, u1] = SPOTS.ends, v1 = lerp(SPOTS.ends[1], SPOTS.ends[3], 0.45);   // the dark inside, seen at the mouth
  for (let k = 0; k <= nz; k++) { const p = at(nx, k); m.v([p[0] - mm(1), 0, p[2]], [lerp(u0, u1, k / nz), v0]); m.v([p[0] - mm(1), high(nx, k), p[2]], [lerp(u0, u1, k / nz), v1]); }
  for (let k = 0; k < nz; k++) { const a = 2 * k; m.tri(a, a + 2, a + 1); m.tri(a + 1, a + 2, a + 3); }
  out.push(m.geo());
  return out;
}

// guess 12: the split's edges are ragged teeth of cloth; between them a hollow with sand behind (the spec), on the broken-edge spot
function tear(rows, { i0, i1, j0, j1 }, uvAt, n) {
  const teeth = mesh(), gap = mesh(), mid = (j0 + j1) / 2, steps = 3, out = [];
  const [u0, v0, u1, v1] = SPOTS.broken;
  const total = (i1 - i0) * steps;
  const at = (i, j) => (Number.isInteger(j) ? rows[i][j % n] : rows[i][Math.floor(j)].map((v, k) => lerp(v, rows[i][Math.ceil(j) % n][k], j % 1)));
  for (let s = 0; s <= total; s++) {
    const i = Math.min(i1 - 1, i0 + Math.floor(s / steps)), f = (s - (i - i0) * steps) / steps;
    const point = (j) => { const a = at(i, j), b = at(i + 1, j); return a.map((v, k) => lerp(v, b[k], f)); };
    const open = Math.sin((Math.PI * s) / total);   // 0 at both ends of the split
    const A = point(j0), M = point(mid), B = point(j1);
    const rag = (seed) => 1 - open * (s % 2 ? 0.75 : 0.3) - open * 0.2 * rnd(s * 7 + seed);
    const ta = rag(1), tb = rag(2);
    const QA = A.map((v, k) => lerp(v, M[k], ta)), QB = B.map((v, k) => lerp(v, M[k], tb));
    const deep = M.slice(); deep[1] -= mm(40) * open * 0.7; deep[2] -= mm(40) * open * 0.5;
    const uvA = uvAt(0, i, j0 / (n / 2)), uvB = uvAt(0, i, j1 / (n / 2)), uvA2 = uvAt(0, i + 1, j0 / (n / 2)), uvB2 = uvAt(0, i + 1, j1 / (n / 2));
    const ua = [lerp(uvA[0], uvA2[0], f), lerp(uvA[1], uvA2[1], f)], ub = [lerp(uvB[0], uvB2[0], f), lerp(uvB[1], uvB2[1], f)], um = ua.map((v, k) => (v + ub[k]) / 2);
    out.push({
      t: [teeth.v(A, ua), teeth.v(QA, ua.map((v, k) => lerp(v, um[k], ta))), teeth.v(QB, ub.map((v, k) => lerp(v, um[k], tb))), teeth.v(B, ub)],
      g: [gap.v(QA, [lerp(u0, u1, s / total), v0]), gap.v(deep, [lerp(u0, u1, s / total), (v0 + v1) / 2]), gap.v(QB, [lerp(u0, u1, s / total), v1])],
    });
  }
  for (let s = 0; s < total; s++) {
    const p = out[s], q = out[s + 1];
    const quad = (m, a, b, c, d) => { m.tri(a, c, b); m.tri(b, c, d); };
    quad(teeth, p.t[0], p.t[1], q.t[0], q.t[1]); quad(teeth, p.t[2], p.t[3], q.t[2], q.t[3]);
    quad(gap, p.g[0], p.g[1], q.g[0], q.g[1]); quad(gap, p.g[1], p.g[2], q.g[1], q.g[2]);
  }
  const t = teeth.geo(); t.userData.smooth = "cloth";
  return { teeth: t, gap: gap.geo() };
}

// The sand spill: a low, uneven oval heap of 12 sides, one ring half way. `rx` and `rz` are its half length and half width.
function heap([cx, cz], rx, rz, h) {
  const m = mesh(), n = 12, [u0, v0, u1, v1] = SPOTS.sand, cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
  const ring = (rs, hs, jit) => Array.from({ length: n }, (_, k) => {
    const a = (k / n) * Math.PI * 2, rr = rs * (1 + (rnd(k + jit) - 0.5) * 0.25);
    return m.v([cx + Math.cos(a) * rx * rr, hs * h * (1 + (rnd(k + jit + 40) - 0.5) * 0.2), cz + Math.sin(a) * rz * rr],
      [cu + Math.cos(a) * rr * 0.4 * (u1 - u0), cv + Math.sin(a) * rr * 0.4 * (v1 - v0)]);
  });
  const outer = ring(1, 0, 3), inner = ring(0.5, 0.68, 11), top = m.v([cx, h, cz], [cu, cv]);
  for (let k = 0; k < n; k++) {
    const l = (k + 1) % n;
    m.tri(outer[k], inner[k], outer[l]); m.tri(outer[l], inner[k], inner[l]); m.tri(inner[k], top, inner[l]);
  }
  // The jitter widens the oval a little: scale it back so it is exactly its length and width
  const g = m.geo(), p = g.attributes.position, xs = [], zs = [];
  for (let i = 0; i < p.count; i++) { xs.push(p.getX(i)); zs.push(p.getZ(i)); }
  const kx = (2 * rx) / (Math.max(...xs) - Math.min(...xs)), kz = (2 * rz) / (Math.max(...zs) - Math.min(...zs));
  for (let i = 0; i < p.count; i++) p.setXYZ(i, cx + (p.getX(i) - cx) * kx, p.getY(i), cz + (p.getZ(i) - cz) * kz);
  return g;
}

// The spec: melted sinks only a little, since the sand keeps its shape. guess 15: the top sags unevenly to between about 0.75
// and 0.9 of its height, and the base spreads a little
function melt(parts, H) {
  for (const geos of Object.values(parts)) for (const g of geos) {
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const wave = 0.82 + 0.08 * Math.sin(x * 38 + z * 21) * Math.sin(x * 17 - z * 45 + 2);
      p.setY(i, y * lerp(0.95, wave, Math.min(1, y / (H * 0.7))));
      p.setZ(i, z * (1 + 0.06 * (1 - Math.min(1, y / H))));
    }
  }
}

// ---------- Texture ----------

const PITCH = 9;     // guess 8: "coarse woven" drawn as threads 9 mm apart, so it shows at all
const THREAD = { "woven plastic": "rgba(80,76,60,0.16)", fabric: "rgba(45,28,10,0.22)" };

function paint(ctx, n, { cloth, tint, lump, empty, hurt, tied, halves, cordAt, seamAt }) {
  const rect = ([u0, v0, u1, v1], color) => { ctx.fillStyle = color; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  ctx.fillStyle = tint.bag; ctx.fillRect(0, 0, n, n);
  for (const [h, [u0, v0, u1, v1]] of halves.entries()) {
    const x = u0 * n, y = v0 * n, w = (u1 - u0) * n, ht = (v1 - v0) * n;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, ht); ctx.clip();
    ctx.fillStyle = THREAD[cloth] ?? THREAD.fabric;
    const p = PITCH * n / 760;
    for (let a = x; a < x + w; a += p) ctx.fillRect(a, y, p * 0.22, ht);
    for (let b = y; b < y + ht; b += p) ctx.fillRect(x, b, w, p * 0.22);
    for (let i = 0; i < 70; i++) {   // soft dirt, so the faces aren't flat color
      const cx = x + rnd(i + h * 100) * w, cy = y + rnd(i + 500 + h * 100) * ht, rad = (15 + rnd(i + 900) * 55) * n / 1024;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, "rgba(90,70,45,0.10)"); g.addColorStop(1, "rgba(90,70,45,0)");
      ctx.fillStyle = g; ctx.fillRect(cx - rad, cy - rad, 2 * rad, 2 * rad);
    }
    // guess 7: the printed seam: a darker fold 14 mm wide across the closed end, with stitches
    ctx.fillStyle = "rgba(40,28,15,0.35)"; ctx.fillRect(x, y, w, seamAt * ht);
    ctx.fillStyle = tint.cord;
    for (let a = x + 3; a < x + w; a += 19 * n / 1024) ctx.fillRect(a, y + seamAt * ht * 0.35, 12 * n / 1024, Math.max(2, seamAt * ht * 0.3));
    // guess 9: the printed cord: two turns round the pinch, each as wide as the cord's thickness, and two loose ends
    if (tied) {
      const cy = y + cordAt[0] * ht, t = Math.max(2, cordAt[1] * ht);
      ctx.fillStyle = tint.cord; ctx.fillRect(x, cy - t * 1.6, w, t); ctx.fillRect(x, cy + t * 0.6, w, t);
      if (h === 0) {
        ctx.strokeStyle = tint.cord; ctx.lineWidth = t; ctx.lineCap = "round";
        for (const [dx, dy] of [[0.25, -0.05], [0.35, -0.09]]) { ctx.beginPath(); ctx.moveTo(x + w * 0.5, cy); ctx.quadraticCurveTo(x + w * (0.5 + dx * 0.5), cy + dy * ht * 0.3, x + w * (0.5 + dx), cy + dy * ht); ctx.stroke(); }
      }
    }
    if (empty && h === 0) {   // the spec: the tie cord hanging loose
      ctx.strokeStyle = tint.cord; ctx.lineWidth = Math.max(2, cordAt[1] * ht); ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(x + w * 0.4, y + ht * 0.92); ctx.quadraticCurveTo(x + w * 0.7, y + ht * 0.85, x + w * 0.55, y + ht * 0.7); ctx.stroke();
    }
    if (lump === "set hard with cement") for (let i = 0; i < 7; i++) {   // guess 19: stone patches where the bag has rotted away, the weave pressed into them
      const cx = x + w * (0.1 + rnd(i * 3 + 7 + h) * 0.8), cy = y + ht * (0.08 + rnd(i * 5 + 2 + h) * 0.62), rad = (30 + rnd(i + 21) * 60) * n / 1024;
      ctx.save(); ctx.beginPath();
      for (let j = 0; j < 14; j++) { const a = (j / 14) * Math.PI * 2, q = rad * (0.6 + rnd(i * 20 + j) * 0.7); j ? ctx.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q * 1.4) : ctx.moveTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q * 1.4); }
      ctx.closePath(); ctx.fillStyle = "#8d8b84"; ctx.fill(); ctx.clip();
      ctx.fillStyle = "rgba(50,48,42,0.22)";
      for (let a = x; a < x + w; a += p) ctx.fillRect(a, y, p * 0.2, ht);
      for (let b = y; b < y + ht; b += p) ctx.fillRect(x, b, w, p * 0.2);
      ctx.restore();
    }
    // The spec: shot puts three to five small holes in the front face, each with a streak of sand printed below it.
    // guess 14: four holes 14 mm across on the front's top round, with the streak running down toward the ground
    if (hurt === "shot" && h === 0) for (const [f, t] of [[0.12, 0.15], [0.09, 0.28], [0.14, 0.42], [0.1, 0.55]]) {
      const hx = x + w * f, hy = y + ht * t, k = n / 1024;
      ctx.fillStyle = tint.sand; ctx.beginPath(); ctx.ellipse(hx - 16 * k, hy, 18 * k, 7 * k, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(60,40,20,0.7)"; ctx.beginPath(); ctx.arc(hx, hy, 11 * k, 0, 7); ctx.fill();
      ctx.fillStyle = "#120e0a"; ctx.beginPath(); ctx.arc(hx, hy, 7 * k, 0, 7); ctx.fill();
    }
    if (hurt === "melted") for (let i = 0; i < 14; i++) {   // the spec: fused, beaded holes with sand showing through
      const hx = x + w * rnd(i * 9 + 1 + h), hy = y + ht * (0.05 + rnd(i * 11 + 4 + h) * 0.6), rad = (7 + rnd(i + 70) * 18) * n / 1024;
      ctx.fillStyle = "rgba(85,55,25,0.45)"; ctx.beginPath(); ctx.ellipse(hx, hy, rad * 2.1, rad * 1.5, rnd(i) * 3, 0, 7); ctx.fill();
      ctx.fillStyle = "#e3dccb"; ctx.beginPath(); ctx.ellipse(hx, hy, rad * 1.15, rad * 0.88, rnd(i) * 3, 0, 7); ctx.fill();
      ctx.fillStyle = tint.sand; ctx.beginPath(); ctx.ellipse(hx, hy, rad * 0.9, rad * 0.65, rnd(i) * 3, 0, 7); ctx.fill();
    }
    ctx.restore();
  }
  const [eu0, ev0, eu1, ev1] = SPOTS.ends;
  rect([eu0, ev0, eu1, lerp(ev0, ev1, 0.45)], "#3b2f20");   // the mouth's dark inside; the cap's part above keeps the bag's color
  const [bu0, bv0, bu1, bv1] = SPOTS.broken;
  rect(SPOTS.broken, "#221a12");
  rect([bu0, lerp(bv0, bv1, 0.3), bu1, lerp(bv0, bv1, 0.7)], tint.sand);   // the spec: sand behind the split
  ctx.fillStyle = tint.bag;
  for (let u = bu0; u < bu1; u += 0.008) { const h = (0.012 + rnd(u * 1000) * 0.03) * n; ctx.fillRect(u * n, bv0 * n, 3 * n / 1024, h); ctx.fillRect(u * n, bv1 * n - h * 0.8, 3 * n / 1024, h * 0.8); }   // loose threads
  rect(SPOTS.sand, tint.sand);
  for (let i = 0; i < 1400; i++) { ctx.fillStyle = rnd(i + 3) > 0.5 ? "#c4a874" : "#7d6540"; ctx.fillRect((SPOTS.sand[0] + rnd(i) * 0.33) * n, (SPOTS.sand[1] + rnd(i + 2000) * 0.16) * n, 3 * n / 1024, 3 * n / 1024); }
}

// The normal map: the weave, creases running out from the neck, and wrinkles low on the sides.
function normalMap(n, { empty, lump, halves }) {
  const h = document.createElement("canvas"); h.width = h.height = n;
  const ctx = h.getContext("2d"); ctx.translate(0, n); ctx.scale(1, -1);
  const k = n / 1024;
  ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, n, n);
  for (const [u0, v0, u1, v1] of halves) {
    const x = u0 * n, y = v0 * n, w = (u1 - u0) * n, ht = (v1 - v0) * n;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, ht); ctx.clip();
    const p = PITCH * n / 760;
    for (let i = 0, a = x; a < x + w; a += p / 2, i++) for (let j = 0, b = y; b < y + ht; b += p / 2, j++) { ctx.fillStyle = (i + j) % 2 ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.3)"; ctx.fillRect(a, b, p / 2, p / 2); }
    ctx.filter = "blur(5px)"; ctx.lineCap = "round";
    const line = (a, b, c, d, wd, light) => { ctx.lineWidth = wd * k; ctx.strokeStyle = light ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.65)"; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); };
    if (!empty && lump !== "set hard with cement") {
      const nx = x + w / 2, ny = y + ht * 0.8;   // creases running back from the neck's end
      for (let i = 0; i < 9; i++) { const t = i / 8 - 0.5, len = (110 + rnd(i) * 140) * k; line(nx + t * w * 0.35, ny, nx + t * w * 0.95, ny - len, 12, i % 2); }
      for (let i = 0; i < 18; i++) { const side = i % 2, a = side ? x + w * (0.86 + rnd(i) * 0.1) : x + w * (0.04 + rnd(i) * 0.1), b = y + rnd(i + 30) * ht * 0.7; line(a, b, a + (rnd(i + 90) - 0.5) * 30 * k, b + (30 + rnd(i + 60) * 60) * k, 9, i % 3 === 0); }
    }
    if (empty) for (let i = 0; i < 24; i++) { const a = x + rnd(i + 5) * w, b = y + rnd(i + 55) * ht, t = rnd(i + 105) * 6.3, len = (50 + rnd(i) * 130) * k; line(a, b, a + Math.cos(t) * len, b + Math.sin(t) * len, 11, i % 2); }
    ctx.restore();
  }
  const src = ctx.getImageData(0, 0, n, n).data;
  const c = document.createElement("canvas"); c.width = c.height = n;
  const out = c.getContext("2d"), img = out.createImageData(n, n);
  const at = (x, y) => src[(Math.min(n - 1, Math.max(0, y)) * n + Math.min(n - 1, Math.max(0, x))) * 4] / 255;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const nx = -(at(x + 1, y) - at(x - 1, y)) * 2.2, ny = (at(x, y + 1) - at(x, y - 1)) * 2.2, l = Math.hypot(nx, ny, 1), i = (y * n + x) * 4;
    img.data[i] = (nx / l) * 127.5 + 127.5; img.data[i + 1] = (ny / l) * 127.5 + 127.5; img.data[i + 2] = (1 / l) * 127.5 + 127.5; img.data[i + 3] = 255;
  }
  out.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4;
  return t;
}

// ---------- Checking ----------

// Measures the sizes the spec names, from the mesh alone. Other lumps against the recipe's moves.
export function measure(model) {
  const { group } = model, out = {};
  const span = (P, a) => (Math.max(...P.map((p) => p[a])) - Math.min(...P.map((p) => p[a]))) * 1000;
  const body = points(group, (o) => o.name === "body"), neck = points(group, (o) => o.name === "neck"), spill = points(group, (o) => o.name === "sand spill");
  if (model.empty) {
    out["flat length"] = { value: span(body, "x"), part: "body" };
    out["flat width"] = { value: span(body, "z"), part: "body" };
    out["empty height (not in the spec)"] = { value: +span(body, "y").toFixed(1) };
    return out;
  }
  out["filled length"] = { value: span(body, "x"), part: "body" };
  out["filled width"] = { value: span(body, "z"), part: "body" };
  out["filled height"] = { value: span(body, "y"), part: "body" };
  if (model.closure === "tied with its cord" && neck.length) out.neck = { value: (Math.max(...neck.map((p) => p.x)) - Math.max(...body.map((p) => p.x))) * 1000, part: "neck" };
  if (spill.length) { out["sand spill length"] = { value: span(spill, "x"), part: "sand spill" }; out["sand spill height"] = { value: Math.max(...spill.map((p) => p.y)) * 1000, part: "sand spill" }; out["sand spill width"] = { value: span(spill, "z"), part: "sand spill" }; }
  out["girth at the fullest ring"] = { value: +girth(group).toFixed(1) };
  return out;
}

// The distance round the body at its tallest ring.
export function girth(group) {
  const body = points(group, (o) => o.name === "body");
  const top = body.reduce((a, b) => (b.y > a.y ? b : a));
  const ring = new Map();
  for (const p of body) if (Math.abs(p.x - top.x) < 1e-6) ring.set(`${p.y.toFixed(6)} ${p.z.toFixed(6)}`, p);
  const cy = [...ring.values()].reduce((a, p) => a + p.y, 0) / ring.size;
  const list = [...ring.values()].sort((a, b) => Math.atan2(a.y - cy, a.z) - Math.atan2(b.y - cy, b.z));
  return list.reduce((sum, p, i) => { const q = list[(i + 1) % list.length]; return sum + Math.hypot(p.y - q.y, p.z - q.z); }, 0) * 1000;
}

// Checks sizes that can't fit together. Used by the range test. guess 20: what counts as not fitting is the probe's own reading
export function fits(spec, given) {
  const { sizes: s } = resolve(spec.facts, null, given);
  const problems = [];
  const L = s["filled length"], W = s["filled width"], H = s["filled height"], N = s.neck;
  if (L < 1.2 * W) problems.push(`hardly a long side: the filled bag is ${L.toFixed(0)} long and ${W.toFixed(0)} wide`);
  const need = L + N + H;
  if (need > s["flat length"] + 0.5) problems.push(`the cloth runs short: body, neck and both ends need about ${need.toFixed(0)} mm of a ${s["flat length"].toFixed(0)} mm bag`);
  if (s["tie cord thickness"] > s["flat width"] * 0.08) problems.push(`the cord (${s["tie cord thickness"]} mm) is thicker than the pinch is wide`);
  return problems;
}

// Named parts (map part 3): the body; the neck, a must-have piece of the main shape that a size names; the sand spill, a switch's
// piece. The tie cord and the seam are printed fixed details, so each leaves a marker.
const PART_OF = (n) => n;

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
