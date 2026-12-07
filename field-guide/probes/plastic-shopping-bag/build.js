// Probe: plastic shopping bag. Builds every variant, state, damage and pick from spec.json, and measures them back.
// Built from the spec, the shared lists, the builder notes, map parts 3 and 6, the soft lump recipe and the template.
// Each "guess N" is explained in the report; step guesses are marked "step guess".
import { THREE, mm, resolve, finish, points, canvasTexture, upright, nameParts, detailAt, marker, optionsFor } from "../tools/probe.js";

export const damages = ["torn", "snapped", "shredded", "melted"];
export const showcase = ["standard bag", "small bag"];

// Triangle steps, in the builder notes' order. Rule 1: nothing to move, the bottom seal and the bag print are printed already.
// Rules 3, 4, 5: no small round parts (the handles are flat loops, not tubes), no insides seen through anything, no rounded
// edges apart from the girth's corners, which are the main round part (recipe step 1), so they go under rule 6.
export const ladder = {
  down: [
    { rule: 2, what: "the lump drops its ring at 0.6 of its height, which only smooths the side (the snagged bag its ring at 0.15); each handle loop goes from 3 pieces a layer to 2", set: { fewerRings: true, loop: 2 } },
    { rule: 6, what: "the body goes from 12 sides round to the class's lowest count, 10", set: { sides: "lowest" } },
  ],
  up: [
    { rule: 6, what: "the body goes to the class's top count, 16 sides", set: { sides: "top" } },
    { rule: 2, what: "a ring each side of the widest ring on the lump's side (the snagged bag: each side of its fullest ring)", set: { moreRings: true } },
    { rule: 2, what: "each handle loop's curve gets a point each side of its top: 4 pieces a layer", set: { loop: 4 } },
  ],
};

// ---------- The shapes, as rings ----------
// Each ring: [height share, width share (of the filled width and depth), superellipse power, id]. A power of 2 is an ellipse;
// 4 is a box with round corners. guess 2: the boxy body is a superellipse of power 4 round its girth.
// guess 3: the first lump's rings. The recipe gives the ground patch (two thirds across), the widest point a quarter of the way up
// and about half as many rings as sides; the spec gives a boxy body, flat-ish sides and rounded corners, filled to just under
// the mouth. The rim is the mouth's cut, at the filled height; the contents' top meets the wall a little below it.
const OPEN = [[0, 0.67, 4, 0], [0.07, 0.94, 4, 1], [0.25, 1, 4, 2], [0.6, 0.98, 4, 3], [0.88, 0.965, 4, 4], [1, 0.95, 4, 5]];
const CONTENTS = 4;   // the ring the contents' top meets
// guess 4: knotted. The recipe: the top gathers in from about a third of its width, where the folds start, to a quarter,
// where the neck starts; the gather is inside the filled sizes. The gathered rings are rounder.
const KNOT = [[0, 0.67, 4, 0], [0.07, 0.94, 4, 1], [0.25, 1, 4, 2], [0.6, 0.93, 3.6, 3], [0.82, 0.68, 3, 4], [0.93, 0.33, 2.4, 5], [1, 0.25, 2.2, 6]];
// step guess: the ring at 0.6 only smooths the side; the ground patch, the curl, the widest ring, the contents' ring and the rim
// (or the gather's rings) stay. Going up, a ring each side of the widest ring.
const SMOOTH = 3, MORE = [[1, 2], [2, 3]];
// guess 5: snagged. [share of the flat body's length up from the seal, width share of the flat width, depth share of the filled
// depth, power, id]. "Half puffed": the fullest ring is half the filled depth. The seal stays the flat width, straight.
const SNAG = [[0, 1, 0, 4, 0], [0.15, 0.97, 0.3, 3, 1], [0.45, 0.92, 0.5, 3, 2], [0.75, 0.9, 0.45, 3, 3], [1, 0.88, 0.35, 3, 4]];
const SNAG_SMOOTH = 1, SNAG_MORE = [[1, 2], [2, 3]];

// The recipe's lump moves (step 2) for the spec's three lumps. w is width and depth, h the height.
const LUMP = {
  "full and boxy": { w: 1, h: 1 },
  "press out": { w: 1, h: 1, bulges: true },
  slump: { w: 1.15, h: 0.6, sag: true },   // the recipe's Defaults
};
// guess 6: press out, within the recipe's three to six: [angle from the front toward +X, height share, push, half-width in
// degrees, half-height share]. A push out is a box face or can, a push in a flat spot. Plus one corner pressing out (below).
const BULGES = [[25, 0.45, 0.12, 40, 0.22], [-60, 0.3, 0.1, 35, 0.2], [150, 0.55, 0.12, 45, 0.25], [-15, 0.72, -0.1, 35, 0.18], [100, 0.22, -0.08, 35, 0.16]];

// guess 13: the tint words as colors
const COLOR = { white: "#e4e4dd", tan: "#c4ad84", black: "#222326", blue: "#3b5fa3", yellow: "#dfc136", red: "#b5312a", green: "#2f7a3a" };
// Each zone's color: the `tints` option first, then a pick sent by zone name (unless a pick has that name), then the variant's
// own tints, then the spec's. Each list's first word is its default.
function tintsOf(facts, variant, picks = {}, tints = {}) {
  const own = { ...(facts.tints || {}), ...(facts.variants?.[variant]?.tints || {}) }, out = {};
  for (const [zone, words] of Object.entries(own)) {
    const word = tints[zone] ?? (facts.picks?.[zone] == null ? picks[zone] : undefined) ?? String(words).split(/\s+or\s+|,\s*/)[0].trim();
    out[zone] = COLOR[word] ?? (/^#[0-9a-f]{6}$/i.test(word) ? word : "#888888");
  }
  return out;
}

// ---------- Texture layout ----------
// The recipe (step 5): front and back halves side by side, each the bag as it was made, neck (here handle) end up, taking most
// of the sheet; the rest holds the mouth's dark floor, the knot and the spot for broken edges.
// guess 7: a gusseted bag's half is half its film round: half a gusset, the front (or back) panel, half a gusset, so it is
// (flat width + gusset) wide and the flat length tall, not the flat bag's own proportions. The bottom, folded under from the
// bottom seal, is the foot of each half, as the bag was made, not a spot of its own.
const SPOT = { mouth: [0.14, 0.15, 0.11], knot: [0.3, 0.03, 0.5, 0.27], broken: [0.55, 0.03, 0.75, 0.27] };
export const brokenSpot = SPOT.broken;
function layout(s) {
  const W = s["flat width"], G = s.gusset, L = s["flat length"], aspect = L / (W + G);
  let w = 0.47, h = w * aspect;
  if (h > 0.62) { h = 0.62; w = h / aspect; }
  const top = 0.99, bottom = top - h;
  return {
    halves: [[0.02, bottom, 0.02 + w, top], [0.51, bottom, 0.51 + w, top]],
    g: G / 2 / (W + G),                         // where the panel starts in a half, after half a gusset
    pw: W / (W + G),                            // the panel's share of a half
    hwU: s["handle width"] / (W + G),           // a handle's share
    vm: (L - s["handle length"]) / L,           // the mouth's bottom: the flat body's share of the flat length
  };
}

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const sgnPow = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
const thetaOf = (j, n) => ((-90 + (j * 360) / n) * Math.PI) / 180;   // j = 0 faces -X, n/4 the front (+Z), n/2 faces +X
function ring(y, a, b, p, n) {
  return Array.from({ length: n }, (_, j) => { const t = thetaOf(j, n); return V(a * sgnPow(Math.sin(t), 2 / p), y, b * sgnPow(Math.cos(t), 2 / p)); });
}
const halfIdx = (h, n) => Array.from({ length: n / 2 + 1 }, (_, k) => (h * n) / 2 + k);   // front: -X round the front to +X; back: +X round to -X

function buildModel(spec, { variant, state, damage = null, sizes: given = {}, picks: chosen = {}, switches: flipped = {}, tints = {}, step = 0, skip = [] }) {
  const facts = spec.facts;
  const detail = damage ? {} : detailAt(ladder, step, skip);   // a damaged bag is built as it is
  const r = resolve(facts, variant, given, { picks: chosen, switches: flipped });
  const s = r.sizes, words = r.picks;
  state = state ?? r.states[0];
  const kind = String(state).split(",")[0].trim();   // a state is named by its words before the first comma
  const pickOf = (name) => words[name] ?? optionsFor(facts, variant, name)[0];   // a pick's default is its first option (template)
  const named = [];   // nothing here asks a variant's name: the two differ only by sizes
  const cls = spec.classes[variant]?.class ?? "small";
  const sides = spec.shared.classTable[cls].sides;   // small: [10, 16, built at 12]
  const n0 = sides[2] ?? sides[0], n = detail.sides === "lowest" ? sides[0] : detail.sides === "top" ? sides[1] : n0;
  const pieces = detail.loop ?? 3;   // guess 8: a handle loop is 3 pieces a layer, "a few faces long" (recipe)
  const lay = layout(s), tint = tintsOf(facts, variant, words, tints);
  const ctx = { spec, facts, s, n, n0, pieces, lay, detail, damage, kind };
  let model;
  if (kind === "empty") model = emptyBag(ctx);
  else if (kind === "snagged") model = snaggedBag(ctx);
  else model = lumpBag(ctx, kind === "knotted", LUMP[pickOf("lump")] ?? LUMP["full and boxy"], pickOf("handles"));

  // ---------- Texture and material ----------
  const texSize = spec.shared.classTable[cls].texture;
  const tex = textures(texSize, { film: tint.film, print: tint.print, pale: tint.film === COLOR.white, lay, holes: model.holes ?? null });
  // The builder notes: thin film is one face, drawn from both sides, and stays opaque
  const mat = new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.normal, roughness: 0.5, metalness: 0, side: THREE.DoubleSide, name: r.material });   // guess 14
  const group = new THREE.Group();
  group.name = "plastic shopping bag";
  finish(model.parts.flatMap((p) => p.geos));
  for (const p of model.parts) {
    const m = new THREE.Mesh(merge(p.geos), mat);
    m.name = p.name;
    Object.assign(m.userData, p.data || {});
    group.add(m);
  }
  // The pivot (map part 3): standing, the middle of the ground patch, on the ground; hanging, the point it hangs from (the build
  // already put it at the origin); lying, the middle of the flat bag.
  const off = model.pivot ?? V(0, 0, 0);
  group.children.forEach((m) => m.geometry.translate(-off.x, -off.y, -off.z));
  for (const [name, p, on] of model.marks) group.add(marker(name, [p.x - off.x, p.y - off.y, p.z - off.z], on));
  return { group, canvas: tex.canvas, normalCanvas: tex.normalCanvas, texSize, named, material: r.material, sizes: model.sizes, state: kind, sides: n,
    lump: kind === "filled" || kind === "knotted" ? pickOf("lump") : null, handles: kind === "filled" ? pickOf("handles") : null,
    frontUV: model.frontUV, frontMesh: "lump", notBuilt: model.notBuilt ?? null, tilt: model.tilt ?? 0, lean: model.lean ?? null };
}

// ---------- Filled and knotted: the lump ----------
function lumpBag({ s, n, n0, pieces, lay, detail, damage, kind }, knotted, L, handlesPick) {
  // guess 1: the filled height runs to the mouth's rim, the bottom of the mouth's cut; the handles rise above it and stay out of it
  const W = mm(s["filled width"] * L.w), D = mm(s["filled depth"] * L.w), H = mm(s["filled height"] * L.h);
  const hl = mm(s["handle length"]), hw = mm(s["handle width"]);
  let prof = (knotted ? KNOT : OPEN).map((x) => [...x]);
  if (detail.fewerRings) prof = prof.filter((x) => x[3] !== SMOOTH);
  if (detail.moreRings) prof = between(prof, MORE);
  const at = prof.map((x) => x[3]);
  let rings = prof.map(([t, f, p]) => ring(t * H, (f * W) / 2, (f * D) / 2, p, n));
  const T = prof.map((x) => x[0]);
  const notBuilt = damage && (damage === "snapped" && knotted) ? "snapped: a knotted bag's handles are its knot" : null;

  if (L.bulges) {
    rings.forEach((rg, i) => rg.forEach((p, j) => {
      const deg = (thetaOf(j, n) * 180) / Math.PI;
      let k = 1;
      for (const [a0, t0, push, ra, rt] of BULGES) {
        const da = Math.abs(((deg - a0 + 540) % 360) - 180), d = Math.max(da / ra, Math.abs(T[i] - t0) / rt);
        if (d < 1) k += push * Math.min(1, (1 - d) * 2.2);   // flat-topped, like a box face
      }
      p.x *= k; p.z *= k;
    }));
    // the recipe: "a corner pressing out is one sharp point stretching the surface". guess 6: a can's or box's corner at the
    // back left, on the widest ring, where the hero angle sees its outline
    const i = at.indexOf(2), j = Math.round((n * 7) / 8) % n;
    if (i >= 0) rings[i][j].multiplyScalar(1).set(rings[i][j].x * 1.13, rings[i][j].y, rings[i][j].z * 1.13);
  }
  fitBox(rings, W, D);   // every side count and lump keeps the filled sizes (a polygon of 10 sides has no point on the front)

  let bend = null, tilt = 0;
  if (L.sag) bend = (p, t) => { const k = Math.max(0, (t - 0.4) / 0.6); p.x += W * 0.22 * k * k; p.y -= H * 0.12 * k * k * (0.5 + p.x / W); };   // guess 9: the top half folds over to +X
  if (L.sag) tilt = 35;
  const melted = damage === "melted";
  if (melted) bend = (p, t) => {   // shared lists: under half the height, the base spreading into an uneven skirt
    const a = Math.atan2(p.x, p.z), wob = Math.sin(3 * a + 1) * 0.6 + Math.sin(5 * a) * 0.4;
    const spread = 1 + (t < 0.2 ? 0.34 : 0.15 * (1 - t)) * (1 + 0.4 * wob);
    p.x *= spread; p.z *= spread;
    p.y *= 0.42 * (1 + 0.25 * wob * Math.sin(Math.PI * t));
  };
  const top0 = rings.at(-1).map((p) => p.clone());   // the top before it is bent: handles find their roots on it by x
  if (bend) rings.forEach((rg, i) => rg.forEach((p) => bend(p, T[i])));
  if (L.sag && !melted) { fitBox(rings, W, D); const top = Math.max(...rings.flat().map((p) => p.y)); rings.flat().forEach((p) => (p.y *= H / top)); }   // slump keeps the recipe's sizes

  // v up each half: the film's length from the bottom seal, under the bottom and up the front's middle, to the rim
  const D2 = (mm(s["filled depth"] * L.w)) / 2;
  const line = [[0, 0], ...prof.map(([t, f]) => [f * D2, t * H])];
  const arc = [0];
  for (let i = 1; i < line.length; i++) arc.push(arc[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const neckLen = knotted ? hl * 0.3 : 0;   // guess 4: the gathered neck under the knot, 0.3 of the handle length to the pinch
  const vTop = lay.vm * (arc.at(-1) / (arc.at(-1) + neckLen));
  const vRow = arc.slice(1).map((a) => (a / arc.at(-1)) * vTop);   // ring i's v; the seal is v = 0
  const halfUV = (h, f, v) => { const q = lay.halves[h]; return [lerp(q[0], q[2], f), lerp(q[1], q[3], v)]; };

  // ---------- Damage on the film ----------
  // guess 20: torn is a split at the front right bottom corner (the spec: a bottom corner, where the load pulls), from the curl
  // up past the widest ring (two bands of faces), across the corner's faces from 30° to 90°.
  const tear = damage === "torn" ? { i: at.indexOf(1), cols: colsBetween(n, 30, 90) } : null;
  // guess 21: shredded on a standing bag. The spec: the handles and the seams hold the last strips. The ground band (the bottom
  // seal's) and the rim's band stay; between them the film goes to vertical strips hanging from the rim, cut loose at the foot.
  const shred = damage === "shredded" ? (h, i, j) => {
    if (i === 0 || i >= rings.length - 2) return false;
    if (T[i] < 0.25) return j % 4 !== 1;   // the strips' feet, torn loose
    return j % 2 === 1;
  } : null;
  const cut = tear ? (h, i, j) => h === 0 && (i === tear.i || i === tear.i + 1) && tear.cols.includes(j) : shred;

  const body = [0, 1].map((h) => halfLoft(rings, h, n, (hh, i, f) => halfUV(hh, f, vRow[i]), cut, "film"));
  const seal = rings[0].map((p) => V(p.x * 0.999, 0, 0));   // the bottom seal runs straight across, along x (a hair inside the ends, so no face folds to nothing)
  body.push(...[0, 1].map((h) => halfLoft([seal, rings[0]], h, n, (hh, i, f) => halfUV(hh, f, i ? vRow[0] : 0), null, "bottom")));
  const parts = [{ name: "lump", geos: body }], marks = [];
  if (tear) {   // the gap's dark inside on the broken-edge spot, and a flap hanging by one end, on its own film
    const { i, cols } = tear, j0 = cols[0], j1 = cols.at(-1) + 1, [u0, v0, u1, v1] = SPOT.broken;
    const inner = [i, i + 1, i + 2].map((ii) => Array.from({ length: j1 - j0 + 1 }, (_, k) => rings[ii][(j0 + k) % n].clone().multiply(V(0.6, 1, 0.6))));
    body.push(loft(inner, (a, k) => [lerp(u0, u1, 0.1 + (0.8 * k) / (j1 - j0)), lerp(v0, v1, 0.1 + 0.4 * a)]));
    // the flap hangs by the split's far edge, peeled out toward +X
    const A = rings[i + 2][j1 % n].clone(), B = rings[i + 1][j1 % n].clone(), tip = rings[i][(j1 - 1) % n].clone().multiply(V(1.3, 1, 1.05)).add(V(0, 0, 0));
    const f = (j) => (j % n) / (n / 2);
    body.push(tri(A, B, tip, [halfUV(0, f(j1), vRow[i + 2]), halfUV(0, f(j1), vRow[i + 1]), halfUV(0, f(j1 - 1), vRow[i])]));
  }

  if (!knotted) {
    // The open mouth (recipe step 3): a shallow, wide dip with a dark inside printed on it. Here the film rises above the
    // contents to the rim, so the dip's floor is the contents' top, a little below the rim. guess 10: it sinks 4% of the height
    // at its middle. Shredded, the contents have gone and there is no floor.
    if (!shred) {
      const rc = rings[at.indexOf(CONTENTS)];
      const mid = rc.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(n);
      mid.y -= H * 0.04;
      const k = n === n0 ? 1 : Math.cos(Math.PI / n0);   // step guess: another side count draws the floor inside the one as built
      const [cu, cv, cr] = SPOT.mouth;
      parts.push({ name: "floor", geos: [loft([rc.map((p) => p.clone()).concat([rc[0].clone()]), Array.from({ length: n + 1 }, () => mid.clone())],
        (a, j) => [cu + Math.sin(thetaOf(j % n, n)) * cr * k * (1 - a), cv + Math.cos(thetaOf(j % n, n)) * cr * k * (1 - a)])] });
    }
    // ---------- The handles ----------
    const rim = rings.at(-1), lean = handlesPick === "standing" ? 0 : null;   // null: leaning in, worked out below
    const leans = {}, middle = (roots(rim, top0, -1, hw).Fc.x + roots(rim, top0, 1, hw).Fc.x) / 2;   // between the two handles' roots
    for (const side of [-1, 1]) {
      const geo = damage === "snapped" && side === 1
        ? snappedStrip({ rings, rim, top0, side, s, hl, hw, lay, n, halfUV, ground: true })
        : handleLoop({ rim, top0, side, hl, hw, lay, n, pieces, halfUV, lean: melted ? (side < 0 ? 0 : -95) : lean, leans, middle });
      parts.push({ name: side < 0 ? "handle L" : "handle R", geos: geo.geos, data: { pieces: geo.pieces ?? pieces, measured: !damage } });
    }
    var leanOut = leans;   // eslint-disable-line no-var
  } else {
    // ---------- Knotted: the gathered neck and the knot ----------
    // The body's top closes in a low cap, and the 6-sided neck (recipe step 3) rises from it to a pinch, about 0.08 of the flat
    // width across (recipe Defaults). The handles' knot sits on the pinch, the handles' ends standing up as its two ears.
    const topRing = rings.at(-1), hub = topRing.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(n);
    body.push(...[0, 1].map((h) => halfLoft([topRing, topRing.map(() => hub.clone())], h, n, (hh, i, f) => halfUV(hh, f, vRow.at(-1)), null, "cap")));
    const rp = mm(s["flat width"]) * 0.04, NS = 6;
    const hex = (y, rx, rz) => ring(y, rx, rz, 2, NS);
    const top = topRing[0].y === undefined ? H : H;
    const rootR = [0.9 * (0.25 * W) / 2, 0.9 * (0.25 * D) / 2];
    const neckRows = [hex(H - H * 0.02, rootR[0], rootR[1]), hex(H + neckLen * 0.5, Math.max(rp * 1.3, rootR[0] * 0.55), Math.max(rp * 1.2, rootR[1] * 0.55)), hex(H + neckLen, rp, rp)];
    const nv = [vTop, lerp(vTop, lay.vm, 0.5), lay.vm];
    const neck = [0, 1].map((h) => halfLoft(neckRows, h, NS, (hh, i, f) => halfUV(hh, f, nv[i]), null, "neck"));
    // guess 11: the knot, 6-sided like the neck, 2.5 pinches tall; the ears are the handles' ends, flat strips 0.35 of the
    // handle length, 0.45 of the handle width at the knot, narrowing to 0.3, leaning out 25° from upright to each side.
    const K = Math.max(mm(22), rp * 2.5), y0 = H + neckLen, [ku0, kv0, ku1, kv1] = SPOT.knot;
    const knotRows = [[0.9, 0], [1.8, 0.35], [1.6, 0.75], [0.35, 1]].map(([k, h]) => hex(y0 + K * h, rp * k, rp * k)).map((rw) => [...rw, rw[0].clone()]);
    const knot = [loft(knotRows, (i, j) => [lerp(ku0, ku1, j / NS), lerp(kv0, kv1, 0.55 * (i / 3))])];
    for (const side of [-1, 1]) {
      const len = hl * 0.35, a = THREE.MathUtils.degToRad(25), rows = [];
      for (let k = 0; k <= 2; k++) {
        const c = V(side * (rp * 0.6 + Math.sin(a) * len * (k / 2)), y0 + K * 0.8 + Math.cos(a) * len * (k / 2), 0), w = hw * lerp(0.45, 0.3, k / 2) / 2;
        rows.push([c.clone().add(V(0, 0, w)), c.clone().add(V(0, 0, -w))]);
      }
      knot.push(loft(rows, (i, j) => [lerp(ku0, ku1, 0.1 + 0.8 * j), lerp(kv0, kv1, 0.62 + 0.36 * (i / 2))]));
    }
    // Slump tips the neck and knot over with the top; melted shrinks them, standing (the spec: the knot stays standing)
    const to = hub.clone(), from = V(0, H, 0), turn = new THREE.Matrix4().makeRotationZ(-THREE.MathUtils.degToRad(tilt)), shrink = melted ? 0.7 : 1;
    if (bend || tilt) for (const g of [...neck, ...knot]) {
      const p = g.attributes.position, v = V(0, 0, 0);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).sub(from).multiplyScalar(shrink).applyMatrix4(turn).add(to); p.setXYZ(i, v.x, v.y, v.z); }
    }
    parts.push({ name: "neck", geos: neck }, { name: "knot", geos: knot, data: { closure: true } });
  }

  // The pivot: the middle of the ground patch, since a slumped bag overhangs its feet (map part 3)
  const pivot = rings[0].reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(n);
  pivot.y = 0;
  marks.push(["bottom seal", V(pivot.x, 0.0005, pivot.z), "body"]);   // printed fixed details leave markers (builder notes)
  const iPrint = at.indexOf(2) >= 0 ? at.indexOf(2) : 1, fr = rings[iPrint][Math.round(n / 4) % n] ?? rings[iPrint][0];
  marks.push(["bag print", V(rings[iPrint].reduce((a, p) => a + p.x, 0) / n, rings[iPrint][0].y, Math.max(...rings[iPrint].map((p) => p.z))), "body"]);
  const sizes = damage ? {} : { "filled height": s["filled height"] * L.h, "filled width": s["filled width"] * L.w, "filled depth": s["filled depth"] * L.w };
  if (!damage && !knotted) Object.assign(sizes, { "handle length": s["handle length"], "handle width": s["handle width"] });
  const holes = damage === "shredded" ? "shred" : melted ? "melt" : null;
  return { parts, marks, pivot, sizes, holes, notBuilt, lean: typeof leanOut === "object" ? leanOut : null,
    frontUV: halfUV(0, 0.5, vRow[1]) };   // the front's middle, low down, where no lump move shifts it sideways
}

// The columns of a half (front half: j from 0 at -X), whose faces lie between two angles from the front
function colsBetween(n, a0, a1) {
  const out = [];
  for (let j = 0; j < n / 2; j++) { const t0 = (thetaOf(j, n) * 180) / Math.PI, t1 = (thetaOf(j + 1, n) * 180) / Math.PI; if (t0 >= a0 - 1e-6 && t1 <= a1 + 1e-6) out.push(j); }
  return out.length ? out : [n / 2 - 1];
}

// Where the top ring crosses a given x on its front (z > 0) or back half: the segment and the share along it, found on the
// unbent top, so the same place on the bent top is the same mix of its points.
function crossing(top0, x, front) {
  const n = top0.length, idx = front ? halfIdx(0, n) : halfIdx(1, n);
  for (let k = 0; k < idx.length - 1; k++) {
    const a = top0[idx[k] % n], b = top0[idx[k + 1] % n], lo = Math.min(a.x, b.x), hi = Math.max(a.x, b.x);
    if (x >= lo - 1e-9 && x <= hi + 1e-9) return { j0: idx[k] % n, j1: idx[k + 1] % n, f: Math.abs(b.x - a.x) < 1e-12 ? 0 : (x - a.x) / (b.x - a.x) };
  }
  return { j0: idx[0] % n, j1: idx[0] % n, f: 0 };
}
const at3 = (rg, c) => rg[c.j0].clone().lerp(rg[c.j1], c.f);

// The handle's roots on the rim. The spec: "two loops of film at the top corners, each the folded gusset with the front and back
// layers joined by the top seal". guess 12: the loop's outer edge rises from the side's middle (the gusset's fold, so the front
// and back layers meet there), its inner edge from the front and back at one handle width in from the side.
function roots(rim, top0, side, hw) {
  const n = rim.length, a = Math.max(...top0.map((p) => Math.abs(p.x)));
  const out = side < 0 ? 0 : n / 2, xin = side * (a - hw);
  const inF = at3(rim, crossing(top0, xin, true)), inB = at3(rim, crossing(top0, xin, false)), o = rim[out].clone();
  return { inF, inB, out: o, Fc: inF.clone().add(o).multiplyScalar(0.5), Bc: inB.clone().add(o).multiplyScalar(0.5) };
}

// A handle loop (recipe step 3: "a flat loop of film a few faces long, not a tube"): one face, the front layer rising from the
// front root to the top seal and the back layer down to the back root. Its middle line is an arc in the upright plane through
// the two roots, each layer exactly the handle length long as built (so the size reads back), and it is the handle width wide.
// `lean`: 0 standing; null leaning in until its top's inner edge is 10 mm from the middle (guess 15); a number in degrees,
// toward the middle (negative: outward).
function handleLoop({ rim, top0, side, hl, hw, lay, n, pieces, halfUV, lean, leans, middle = 0 }) {
  const R = roots(rim, top0, side, hw);
  const arch = archPoints(R.Fc, R.Bc, hl, pieces);
  const perp = new THREE.Vector3().subVectors(R.Bc, R.Fc).cross(V(0, 1, 0)).normalize();
  if (perp.x * side < 0) perp.negate();   // points outward, toward the side
  const axis = new THREE.Vector3().subVectors(R.Bc, R.Fc).normalize();
  const rowsAt = (deg) => {
    const q = new THREE.Quaternion().setFromAxisAngle(axis, THREE.MathUtils.degToRad(deg));
    return arch.pts.map((c, k) => {
      if (k === 0) return [R.inF, R.out];
      if (k === arch.pts.length - 1) return [R.inB, R.out];
      const inner = c.clone().addScaledVector(perp, -hw / 2), outer = c.clone().addScaledVector(perp, hw / 2);
      return [inner, outer].map((p) => p.sub(R.Fc).applyQuaternion(q).add(R.Fc));
    });
  };
  // the sign that moves the top toward the middle
  const topX = (deg) => rowsAt(deg)[pieces][0].x;
  const dirIn = Math.abs(topX(10) - middle) < Math.abs(topX(0) - middle) ? 1 : -1;
  let deg = 0;
  if (lean === null) {
    const ok = (d) => side * (topX(d * dirIn) - middle) >= mm(10);
    if (ok(0)) { let lo = 0, hi = 60; if (ok(hi)) lo = hi; else for (let it = 0; it < 30; it++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; } deg = lo; }
    deg *= dirIn;
  } else deg = lean * dirIn;
  if (leans) leans[side < 0 ? "L" : "R"] = +Math.abs(deg).toFixed(1) * Math.sign(deg * dirIn || 1);
  const rows = rowsAt(deg);
  // UVs: the front layer on the front half's handle corner, the back layer on the back half's (the back half runs from +X)
  const uvOf = (h, k, e) => {
    const left = (h === 0) === (side < 0), u0 = left ? lay.g : lay.g + lay.pw, uIn = left ? lay.g + lay.hwU : lay.g + lay.pw - lay.hwU;
    return halfUV(h, e === 0 ? uIn : u0, lerp(lay.vm, 1, k / pieces));
  };
  const frontRows = rows.slice(0, pieces + 1), backRows = rows.slice(pieces).reverse();
  const g1 = loft(frontRows, (k, e) => uvOf(0, k, e)), g2 = loft(backRows, (k, e) => uvOf(1, k, e));
  g1.userData.smooth = g2.userData.smooth = `handle ${side}`;
  return { geos: [g1, g2], pieces };
}

// Points on an arc from a to b over the top, in the upright plane through them, `pieces` chords on each side of the top, the
// chords on each side adding up to `len`. Taut (a straight line) when len can't reach (flagged by its length).
function archPoints(a, b, len, pieces) {
  const c = a.distanceTo(b), M = a.clone().add(b).multiplyScalar(0.5), ch = new THREE.Vector3().subVectors(b, a).normalize();
  const up = V(0, 1, 0).addScaledVector(ch, -ch.y).normalize();
  const side = (phi) => pieces * c * Math.sin(phi / (2 * pieces)) / Math.sin(phi);
  let phi = 1e-4;
  if (len > c / 2) { let lo = 1e-4, hi = Math.PI - 1e-4; for (let it = 0; it < 60; it++) { const m = (lo + hi) / 2; if (side(m) < len) lo = m; else hi = m; } phi = (lo + hi) / 2; }
  const Rr = c / (2 * Math.sin(phi));
  const pts = [];
  for (let k = 0; k <= 2 * pieces; k++) {
    const al = -phi + (k * phi) / pieces;
    pts.push(M.clone().addScaledVector(ch, Rr * Math.sin(al)).addScaledVector(up, Rr * Math.cos(al) - Rr * Math.cos(phi)));
  }
  return { pts, phi };
}

// Snapped (the spec: one handle broken at its root, hanging, the commonest way these bags fail). guess 16: the +X handle, the
// hero side, broken at its back root; the loop, now one strip twice the handle length, hangs from its front root down the
// front, 6 mm off the film, and what is left lies on the ground toward the front. It keeps its film's spots on the sheet.
function snappedStrip({ rings, rim, top0, side, hl, hw, lay, halfUV, ground }) {
  const n = rim.length, R = roots(rim, top0, side, hw), a = Math.max(...top0.map((p) => Math.abs(p.x)));
  const xs = [side * (a - hw), side * (a - mm(2))];
  const frontZ = (rg, x) => { const c = crossing(rg, x, true); return at3(rg, c).z; };
  const path = [[R.inF, R.out]];   // row 0, on the rim
  for (let i = rings.length - 1; i >= 0; i--) {
    const y = rings[i][0].y;
    path.push(xs.map((x) => V(x, y, frontZ(rings[i], x) + mm(6))));
  }
  // what is left after the hang lies on the ground toward the front
  const len = (rows) => rows.slice(1).reduce((t, r, k) => t + r[0].clone().add(r[1]).multiplyScalar(0.5).distanceTo(rows[k][0].clone().add(rows[k][1]).multiplyScalar(0.5)), 0);
  const used = len(path), left = 2 * hl - used;
  if (ground && left > 0) { const last = path.at(-1); path.push(last.map((p) => V(p.x, mm(2), p.z + left))); }
  // UVs along the strip: the first handle length on the front layer's spot, the rest on the back layer's
  const cum = [0];
  for (let k = 1; k < path.length; k++) cum.push(cum[k - 1] + path[k][0].clone().add(path[k][1]).multiplyScalar(0.5).distanceTo(path[k - 1][0].clone().add(path[k - 1][1]).multiplyScalar(0.5)));
  const total = cum.at(-1), half = Math.min(hl, total / 2);
  let kSplit = cum.findIndex((c) => c >= half);
  const t = (half - cum[kSplit - 1]) / (cum[kSplit] - cum[kSplit - 1] || 1);
  const mid = path[kSplit - 1].map((p, e) => p.clone().lerp(path[kSplit][e], t));
  const A = [...path.slice(0, kSplit), mid], B = [mid.map((p) => p.clone()), ...path.slice(kSplit)];
  const cumA = [...cum.slice(0, kSplit), half], cumB = [half, ...cum.slice(kSplit)];
  const left0 = side < 0;
  const uv = (h, e) => { const lefty = (h === 0) === left0; return e === 0 ? (lefty ? lay.g + lay.hwU : lay.g + lay.pw - lay.hwU) : (lefty ? lay.g : lay.g + lay.pw); };
  const g1 = loft(A, (k, e) => halfUV(0, uv(0, e), lerp(lay.vm, 1, Math.min(1, cumA[k] / hl))));
  const g2 = loft(B, (k, e) => halfUV(1, uv(1, e), lerp(1, lay.vm, Math.min(1, (cumB[k] - half) / Math.max(hl, total - half)))));
  g1.userData.smooth = g2.userData.smooth = "snapped";
  return { geos: [g1, g2], pieces: null };
}

// ---------- Empty: the crumpled flat bag ----------
// The recipe: built from the flat sizes, not the lump, the flat bag crumpled into a low sheet, folds standing up to about a tenth
// of the flat width in three or four big ridges, the tallest never under about 6 cm. The spec: the handles lying out of it as
// loops. Lying, its long side faces +Z (map part 3), so its length runs along x, the bottom seal at -X and the handles at +X.
// Front layer up. guess 17: a 10 by 6 grid, four ridges, where they run; the footprint stays the flat sizes.
const RIDGES = [[0.08, 0.25, 0.45, 0.8, 1], [0.35, 0.12, 0.7, 0.7, 0.75], [0.55, 0.3, 0.95, 0.85, 0.9], [0.15, 0.75, 0.8, 0.9, 0.55]];
function emptyBag({ s, lay }) {
  const Lf = mm(s["flat length"]), W = mm(s["flat width"]), hl = mm(s["handle length"]), hw = mm(s["handle width"]), Lb = Lf - hl;
  const nx = 10, nz = 6, tallest = Math.max(W * 0.1, mm(60)), x0 = -Lf / 2, xm = x0 + Lb;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const high = (i, k) => {
    const x = i / nx, z = k / nz;
    if (k === 0 || k === nz || i === 0) return mm(2);
    let h = 0;
    for (const [xa, za, xb, zb, amp] of RIDGES) {
      const dx = xb - xa, dz = zb - za, t = THREE.MathUtils.clamp(((x - xa) * dx + (z - za) * dz) / (dx * dx + dz * dz), 0, 1);
      h = Math.max(h, amp * Math.max(0, 1 - Math.hypot(x - (xa + dx * t), z - (za + dz * t)) / 0.16));
    }
    const edge = Math.min(1, 4 * Math.min(z, 1 - z, x, (1 - x) * 1.6));
    return mm(2) + (tallest - mm(2)) * h * edge + mm(5) * rnd();
  };
  const rows = [];
  for (let i = 0; i <= nx; i++) rows.push(Array.from({ length: nz + 1 }, (_, k) => V(x0 + (Lb * i) / nx, i === nx ? mm(3) : high(i, k), -W / 2 + (W * k) / nz)));
  const top = Math.max(...rows.flat().map((p) => p.y));   // the tallest ridge is the recipe's height exactly
  rows.flat().forEach((p) => { if (p.y > mm(2.5)) p.y = mm(2) + ((p.y - mm(2)) * (tallest - mm(2))) / (top - mm(2)); });
  // The front panel's spot: the bag's right (u up) lies toward +Z, its top (v up) toward +X
  const halfUV = (h, f, v) => { const q = lay.halves[h]; return [lerp(q[0], q[2], f), lerp(q[1], q[3], v)]; };
  const sheet = loft(rows, (i, k) => halfUV(0, lay.g + lay.pw * (k / nz), lay.vm * (i / nx)));
  sheet.userData.smooth = "film";
  // The handles lying out at the corners: the back layer flat on the ground, the front layer arched 16 mm over it, so each shows
  // as a loop. guess 18: straight out, 4 pieces each.
  const P = 4, parts = [{ name: "lump", geos: [sheet] }];
  for (const side of [-1, 1]) {
    const zo = (side * W) / 2, zi = side * (W / 2 - hw), lefty = side < 0;
    const layer = (lift) => Array.from({ length: P + 1 }, (_, k) => [zi, zo].map((z) => V(xm + (hl * k) / P, mm(1.5) + (k === 0 ? mm(1.5) : 0) + lift * Math.sin((Math.PI * k) / P), z)));
    const uvF = (k, e) => halfUV(0, e === 0 ? (lefty ? lay.g + lay.hwU : lay.g + lay.pw - lay.hwU) : (lefty ? lay.g : lay.g + lay.pw), lerp(lay.vm, 1, k / P));
    const uvB = (k, e) => halfUV(1, e === 0 ? (lefty ? lay.g + lay.pw - lay.hwU : lay.g + lay.hwU) : (lefty ? lay.g + lay.pw : lay.g), lerp(lay.vm, 1, k / P));
    const top = loft(layer(mm(16)), uvF), under = loft(layer(0).map((r) => r.map((p) => p.setY(0))), uvB);
    parts.push({ name: side < 0 ? "handle L" : "handle R", geos: [top, under], data: { pieces: P, measured: false } });
  }
  const marks = [["bottom seal", V(x0 + mm(4), mm(2), 0), "body"], ["bag print", V(x0 + Lb / 2, tallest / 2, 0), "body"]];
  // The front check needs the front: a lying bag's front is its long side toward +Z (map part 3)
  return { parts, marks, pivot: V(0, 0, 0), sizes: { "flat width": s["flat width"], "flat length": s["flat length"] }, frontUV: halfUV(0, lay.g + lay.pw * 0.92, (lay.vm * (Lf / 2)) / Lb) };
}

// ---------- Snagged: hanging by one handle ----------
// The recipe: built from the flat sizes, caught by one point, a handle's top, hanging about its flat length below it, half
// puffed with air. The spec: the front faces +Z; the bottom corners and the other handle trail toward +X; the snag isn't modeled.
// Map part 3: it pivots at the point it hangs from. Built upright from the seal (y = 0) up, then hung.
// guess 19: it hangs by the -X handle; the whole bag turns 10° about the hold so its bottom trails toward +X; the free handle
// leans out 45° toward +X. The held handle's two layers run straight up to the hold, pinched there to a quarter of its width.
function snaggedBag({ s, n, n0, pieces, lay, detail, damage }) {
  const Lb = mm(s["flat length"] - s["handle length"]), W = mm(s["flat width"]), Df = mm(s["filled depth"]), hl = mm(s["handle length"]), hw = mm(s["handle width"]);
  let prof = SNAG.map((x) => [...x]);
  if (detail.fewerRings) prof = prof.filter((x) => x[4] !== SNAG_SMOOTH);
  if (detail.moreRings) prof = between(prof.map(([t, w, d, p, id]) => [t, w, d, p, id]), SNAG_MORE, 4);
  const rings = prof.map(([t, ws, ds, p]) => ring(t * Lb, (ws * W) / 2, Math.max((ds * Df) / 2, 0), p, n));
  rings[0].forEach((p) => (p.z = 0));   // the seal: flat, front and back layers together
  const T = prof.map((x) => x[0]);
  const halfUV = (h, f, v) => { const q = lay.halves[h]; return [lerp(q[0], q[2], f), lerp(q[1], q[3], v)]; };
  const vRow = T.map((t) => t * lay.vm);   // guess 19: the film runs straight up from the seal; the puff takes no length
  const shred = damage === "shredded" ? (h, i, j) => { if (i === 0 || i >= rings.length - 2) return false; if (T[i] < 0.3) return j % 4 !== 1; return j % 2 === 1; } : null;
  const body = [0, 1].map((h) => halfLoft(rings, h, n, (hh, i, f) => halfUV(hh, f, vRow[i]), shred, "film"));
  const parts = [{ name: "lump", geos: body }];
  const rim = rings.at(-1), top0 = rim.map((p) => p.clone());
  // The held handle
  const R = roots(rim, top0, -1, hw), zc = (R.Fc.z - R.Bc.z) / 2, rise = Math.sqrt(Math.max(hl * hl - zc * zc, 0));
  const hold = V(R.Fc.x, Lb + rise, (R.Fc.z + R.Bc.z) / 2);
  const held = (from, inner) => {
    const rows = [[inner, R.out]];
    for (let k = 1; k <= pieces; k++) { const c = from.clone().lerp(hold, k / pieces), w = (hw * lerp(1, 0.25, k / pieces)) / 2; rows.push([c.clone().add(V(w, 0, 0)), c.clone().add(V(-w, 0, 0))]); }
    return rows;
  };
  const uvH = (h, e, k) => halfUV(h, e === 0 ? (h === 0 ? lay.g + lay.hwU : lay.g + lay.pw - lay.hwU) : (h === 0 ? lay.g : lay.g + lay.pw), lerp(lay.vm, 1, k / pieces));
  const h1 = loft(held(R.Fc, R.inF), (k, e) => uvH(0, e, k)), h2 = loft(held(R.Bc, R.inB), (k, e) => uvH(1, e, k));
  h1.userData.smooth = h2.userData.smooth = "held";
  parts.push({ name: "handle L", geos: [h1, h2], data: { pieces, measured: false } });
  // The free handle, or snapped: the spec's "a snagged bag with a snapped handle hangs by the other"
  const free = damage === "snapped"
    ? snappedStrip({ rings, rim, top0, side: 1, hl, hw, lay, halfUV, ground: false })
    : handleLoop({ rim, top0, side: 1, hl, hw, lay, n, pieces, halfUV, lean: -45 });
  parts.push({ name: "handle R", geos: free.geos, data: { pieces, measured: false } });

  // Hang it: the hold to the origin, then turn about z so the bottom trails toward +X
  const tilt = 10, turn = new THREE.Matrix4().makeRotationZ(THREE.MathUtils.degToRad(tilt));
  for (const g of parts.flatMap((p) => p.geos)) { g.translate(-hold.x, -hold.y, -hold.z); g.applyMatrix4(turn); }
  const place = (p) => p.clone().sub(hold).applyMatrix4(turn);
  const marks = [["bottom seal", place(V(0, 0, 0)), "body"], ["bag print", place(V(0, Lb * 0.5, Math.max(...rings[Math.min(2, rings.length - 1)].map((p) => p.z)))), "body"]];
  const notBuilt = damage && !["snapped", "shredded"].includes(damage) ? `${damage}: not built on a hanging bag` : null;
  return { parts, marks, pivot: V(0, 0, 0), sizes: damage ? {} : { "flat width": s["flat width"] }, tilt, holes: damage === "shredded" ? "shred" : null, notBuilt,
    frontUV: halfUV(0, 0.5, lay.vm * 0.5) };
}

// ---------- Mesh helpers ----------

// A loft through a closed ring's half, front or back: rows are rings (or any rows of n points). u runs along each row by its
// own length, so every side count fills the same spot of the sheet. `skip(h, row, j)` leaves faces out by their ring index.
function halfLoft(rings, h, n, uv, skip, smooth) {
  const idx = halfIdx(h, n), rows = rings.map((rg) => idx.map((j) => rg[j % n]));
  const fr = rows.map((row) => { const len = [0]; for (let k = 1; k < row.length; k++) len.push(len[k - 1] + row[k].distanceTo(row[k - 1])); return len.map((l) => (len.at(-1) > 1e-12 ? l / len.at(-1) : idx.indexOf(idx[0] + 0) + 0 || 0)); });
  // a row of one point repeated (a hub) takes the fractions of the row before it
  fr.forEach((f, i) => { if (f.every((x) => x === 0) && i > 0) fr[i] = fr[i - 1]; });
  const g = loft(rows, (i, k) => uv(h, i, fr[i][k]), skip ? (i, k) => skip(h, i, idx[k] % n) : null);
  g.userData.smooth = smooth;
  return g;
}

// Joins rows of points. Faces out when rows go up and points run with the angle.
function loft(rows, uv, skip = null) {
  const n = rows[0].length, pos = [], uvs = [], idx = [];
  rows.forEach((r, i) => r.forEach((p, j) => { pos.push(p.x, p.y, p.z); uvs.push(...uv(i, j)); }));
  const P = (a) => rows[(a / n) | 0][a % n];
  const add = (a, b, c) => { if (P(a).distanceTo(P(b)) > 1e-9 && P(b).distanceTo(P(c)) > 1e-9 && P(a).distanceTo(P(c)) > 1e-9) idx.push(a, b, c); };
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - 1; j++) {
    if (skip?.(i, j)) continue;
    const a = i * n + j, b = a + 1, c = a + n, d = c + 1;
    add(a, b, c); add(b, d, c);
  }
  return geometry(pos, uvs, idx);
}

function geometry(pos, uvs, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}
const tri = (a, b, c, uv) => geometry([a, b, c].flatMap((p) => p.toArray()), uv.flat(), [0, 1, 2]);

function merge(geos) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const g of geos) {
    const base = pos.length / 3;
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array);
    idx.push(...g.index.array.map((i) => i + base));
  }
  const m = geometry(pos, uv, idx);
  m.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return m;
}

// Going up: a ring between each named pair, on the curve through their neighbours (Catmull-Rom), at the place halfway between.
// `idAt` is where a ring keeps its id.
function between(list, pairs, idAt = 3) {
  const out = [];
  list.forEach((r, i) => {
    out.push(r);
    const nx = list[i + 1];
    if (!nx || !pairs.some(([a, b]) => r[idAt] === a && nx[idAt] === b)) return;
    const p0 = list[i - 1] ?? r, p3 = list[i + 2] ?? nx, mid = [];
    for (let k = 0; k < idAt; k++) mid.push((-p0[k] + 9 * r[k] + 9 * nx[k] - p3[k]) / 16);
    mid[idAt] = (r[idAt] + nx[idAt]) / 2;
    out.push(mid);
  });
  return out;
}

// Scales rings so the whole lump is exactly W wide and D deep, about its middle.
function fitBox(rings, W, D) {
  const all = rings.flat();
  const ex = (k) => Math.max(...all.map((p) => p[k])) - Math.min(...all.map((p) => p[k]));
  const mid = (k) => (Math.max(...all.map((p) => p[k])) + Math.min(...all.map((p) => p[k]))) / 2;
  const kx = W / ex("x"), kz = D / ex("z"), cx = mid("x"), cz = mid("z");
  all.forEach((p) => { p.x = cx + (p.x - cx) * kx; p.z = cz + (p.z - cz) * kz; });
}

// ---------- Texture ----------

const cache = new Map();
function textures(size, opts) {
  const key = JSON.stringify([size, opts]);
  if (!cache.has(key)) {
    const color = canvasTexture(size, (ctx, n) => paint(ctx, n, opts));
    const height = canvasTexture(size, (ctx, n) => crinkles(ctx, n, opts));
    const normalCanvas = normals(soften(height.canvas, 0.6), 5);
    const normal = new THREE.CanvasTexture(normalCanvas);
    normal.anisotropy = 4;
    cache.set(key, { map: color.texture, canvas: color.canvas, normal, normalCanvas });
  }
  return cache.get(key);
}
const shade = (hex, f) => "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f)))).map((v) => v.toString(16).padStart(2, "0")).join("");
const mix = (hex, to, t) => "#" + [1, 3, 5].map((i) => Math.round(lerp(parseInt(hex.slice(i, i + 2), 16), parseInt(to.slice(i, i + 2), 16), t)).toString(16).padStart(2, "0")).join("");

function paint(ctx, n, { film, print, pale, lay, holes }) {
  const rect = ([u0, v0, u1, v1], c) => { ctx.fillStyle = c; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  rect([0, 0, 1, 1], film);
  const [cu, cv, cr] = SPOT.mouth, gr = ctx.createRadialGradient(cu * n, cv * n, 0, cu * n, cv * n, (cr + 0.004) * n);
  gr.addColorStop(0, "#0b0b0c"); gr.addColorStop(0.75, "#141416"); gr.addColorStop(1, "#2a2a2c");   // the contents, dark
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cu * n, cv * n, (cr + 0.004) * n, 0, 7); ctx.fill();
  rect(SPOT.knot, shade(film, 0.9));
  rect(SPOT.broken, "#0c0c0d");
  ctx.fillStyle = mix(film, "#ffffff", 0.3); ctx.fillRect(SPOT.broken[0] * n, SPOT.broken[1] * n, 0.02 * n, (SPOT.broken[3] - SPOT.broken[1]) * n);   // the torn edge's pale film
  for (const [u0, v0, u1, v1] of lay.halves) {
    const U = (f) => lerp(u0, u1, f), Vv = (f) => lerp(v0, v1, f);
    // guess 14: white film is single on the body and shows paler there; the handles hold the folded gusset and look solid
    if (pale) rect([U(0), Vv(0), U(1), Vv(lay.vm)], mix(film, "#ffffff", 0.35));
    // the bottom seal, straight across at the seal (v = 0): a thin line
    rect([U(0), Vv(0.004), U(1), Vv(0.014)], shade(film, 0.8));
    // the bag print (spec): on the panel, from 0.15 to 0.85 of its width and 0.25 to 0.75 of the body's height (the flat bag's
    // face, shared lists, Labels). guess 22: a made-up "THANK YOU" in three lines, one ink.
    const px0 = U(lay.g + lay.pw * 0.15), px1 = U(lay.g + lay.pw * 0.85), py0 = Vv(lay.vm * 0.25), py1 = Vv(lay.vm * 0.75);
    ctx.fillStyle = print;
    const hgt = (py1 - py0) * n, wid = (px1 - px0) * n, fs = Math.min(hgt / 4.2, wid / 5.4);
    ctx.font = `bold ${fs.toFixed(1)}px sans-serif`;
    for (let k = 0; k < 3; k++) upright(ctx, "THANK YOU", ((px0 + px1) / 2) * n, (py1 * n) - hgt * (0.2 + 0.3 * k));
    ctx.fillRect(px0 * n, py0 * n, wid, Math.max(1, hgt * 0.04)); ctx.fillRect(px0 * n, py1 * n - Math.max(1, hgt * 0.04), wid, Math.max(1, hgt * 0.04));
    if (holes) {   // guess 23: printed holes: shredded, ragged slits and holes; melted, a few holes with beaded edges (shared lists)
      let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const count = holes === "shred" ? 9 : 5;
      for (let i = 0; i < count; i++) {
        const x = U(lay.g * 0.3 + rnd() * (1 - lay.g * 0.6)) * n, y = Vv(0.08 + rnd() * (lay.vm - 0.12)) * n;
        const rx = n * (holes === "shred" ? 0.003 + rnd() * 0.004 : 0.012 + rnd() * 0.008), ry = holes === "shred" ? rx * (3 + rnd() * 4) : rx * 0.8;
        if (holes === "melt") { ctx.fillStyle = shade(film, 0.62); ctx.beginPath(); ctx.ellipse(x, y, rx * 1.45, ry * 1.45, i, 0, 7); ctx.fill(); }
        ctx.fillStyle = holes === "shred" ? "#3a3a3c" : "#0a0a0a"; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, holes === "shred" ? (rnd() - 0.5) * 0.6 : i, 0, 7); ctx.fill();
      }
    }
  }
}

// guess 24: the crinkles (the spec's third must-have, "fine, sharp, smaller and busier than a trash bag's long folds"), as heights
// for the normal map: many short sharp creases at every angle over the halves, longer ones along the handles, and the bottom seal.
function crinkles(ctx, n, { lay }) {
  ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, n, n);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const line = (x0, y0, x1, y1, w, up) => { ctx.strokeStyle = up ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.55)"; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
  for (const [u0, v0, u1, v1] of [...lay.halves, SPOT.knot]) {
    const x = u0 * n, y = v0 * n, w = (u1 - u0) * n, h = (v1 - v0) * n, count = Math.round((w * h) / 55);
    for (let i = 0; i < count; i++) {
      const a = x + rnd() * w, b = y + rnd() * h, t = rnd() * Math.PI, len = n * (0.012 + rnd() * 0.03);
      line(a, b, a + Math.cos(t) * len, b + Math.sin(t) * len, 0.8 + rnd() * 0.8, rnd() > 0.5);
    }
  }
  for (const [u0, v0, u1] of lay.halves) { ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.fillRect(u0 * n, (v0 + 0.004) * n, (u1 - u0) * n, 0.006 * n); }   // the seal's ridge
}

function soften(source, px) {
  const c = document.createElement("canvas");
  c.width = c.height = source.width;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.filter = `blur(${px}px)`;
  ctx.drawImage(source, 0, 0);
  return c;
}

function normals(source, strength) {
  const n = source.width, src = source.getContext("2d").getImageData(0, 0, n, n).data;
  const out = document.createElement("canvas");
  out.width = out.height = n;
  const ctx = out.getContext("2d"), img = ctx.createImageData(n, n);
  const at = (x, y) => src[(Math.min(n - 1, Math.max(0, y)) * n + Math.min(n - 1, Math.max(0, x))) * 4] / 255;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y - 1) - at(x, y + 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

// ---------- Measuring ----------

// Filled and knotted: the filled sizes are the lump mesh's box (the body only: the spec). Each handle's length is its front
// layer's middle line from the rim to the top seal, and its width is measured across its first row off the rim. Empty: the
// flat bag's footprint. Snagged: the bottom seal's length, straight across, is the flat width.
export function measure(model) {
  const { group } = model, out = {};
  const span = (P, k) => (Math.max(...P.map((p) => p[k])) - Math.min(...P.map((p) => p[k]))) * 1000;
  const lump = points(group, (o) => o.name === "lump");
  if (model.state === "empty") {
    const all = points(group);
    out["flat length"] = { value: span(all, "x"), part: "body and handles" };
    out["flat width"] = { value: span(all, "z"), part: "body" };
    out["tallest fold (not in the spec)"] = { value: +(Math.max(...lump.map((p) => p.y)) * 1000).toFixed(1) };
    return out;
  }
  if (model.state === "snagged") {
    const a = -THREE.MathUtils.degToRad(model.tilt), back = lump.map((p) => ({ x: p.x * Math.cos(a) - p.y * Math.sin(a), y: p.x * Math.sin(a) + p.y * Math.cos(a) }));
    const low = Math.min(...back.map((p) => p.y)), seal = back.filter((p) => p.y < low + 1e-6);
    out["flat width"] = { value: span(seal, "x"), part: "bottom seal" };
    const all = points(group);
    out["hangs below the hold (not in the spec)"] = { value: +(-Math.min(...all.map((p) => p.y)) * 1000).toFixed(1) };
    out["reaches toward +X (not in the spec)"] = { value: +(Math.max(...all.map((p) => p.x)) * 1000).toFixed(1) };
    return out;
  }
  out["filled height"] = { value: Math.max(...lump.map((p) => p.y)) * 1000, part: "body" };
  out["filled width"] = { value: span(lump, "x"), part: "body" };
  out["filled depth"] = { value: span(lump, "z"), part: "body" };
  const h = group.getObjectByName("handle L");
  if (h?.userData.measured) {
    const p = h.geometry.attributes.position, N = h.userData.pieces, v = (i) => new THREE.Vector3().fromBufferAttribute(p, i);
    const mid = (k) => v(2 * k).add(v(2 * k + 1)).multiplyScalar(0.5);
    let len = 0;
    for (let k = 0; k < N; k++) len += mid(k).distanceTo(mid(k + 1));
    out["handle length"] = { value: len * 1000, part: "handle 1" };
    out["handle width"] = { value: v(2).distanceTo(v(3)) * 1000, part: "handle 1" };
  }
  // the widest ring's girth against the film's: 2 × (flat width + gusset), with the gussets opened out
  const widest = lump.filter((p) => Math.abs(p.y - lump.reduce((a, q) => (Math.abs(q.x) > Math.abs(a.x) ? q : a)).y) < 1e-6);
  if (widest.length > 4) {
    const c = widest.reduce((a, p) => ({ x: a.x + p.x / widest.length, z: a.z + p.z / widest.length }), { x: 0, z: 0 });
    const ring = [...new Map(widest.map((p) => [`${p.x.toFixed(6)} ${p.z.toFixed(6)}`, p])).values()].sort((a, b) => Math.atan2(a.x - c.x, a.z - c.z) - Math.atan2(b.x - c.x, b.z - c.z));
    const g = ring.reduce((t, p, i) => t + Math.hypot(p.x - ring[(i + 1) % ring.length].x, p.z - ring[(i + 1) % ring.length].z), 0) * 1000;
    out["girth at the widest ring (not in the spec)"] = { value: +g.toFixed(1) };
  }
  return out;
}

// Sizes that can't fit together, for the range tests.
export function fits(spec, given) {
  const { sizes: s } = resolve(spec.facts, null, given);
  const problems = [];
  const body = s["flat length"] - s["handle length"], need = s["filled height"] + s["filled depth"] / 2;
  // the recipe (proposed): for a bag with handles, the filled height plus half the filled depth fits inside the flat length less the handles
  if (need > body + 0.5) problems.push(`the recipe's fit rule: the filled height and half the filled depth need ${need.toFixed(0)} mm of a ${body.toFixed(0)} mm flat body`);
  // guess 25: the film round the full bag's widest ring (a power-4 superellipse, as built) against the film's 2 × (flat width + gusset)
  const a = s["filled width"] / 2, b = s["filled depth"] / 2;
  let girth = 0, prev = null;
  for (let k = 0; k <= 720; k++) { const t = (k / 720) * Math.PI * 2, p = [a * sgnPow(Math.sin(t), 0.5), b * sgnPow(Math.cos(t), 0.5)]; if (prev) girth += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p; }
  const film = 2 * (s["flat width"] + s.gusset);
  if (girth > film * 1.05) problems.push(`the full bag's girth (${girth.toFixed(0)} mm) passes the film's (${film.toFixed(0)} mm) by more than 5%`);
  // a handle's two layers must reach from the front to the back over the side (guess 12: their roots are about half the depth apart)
  if (2 * s["handle length"] < s["filled depth"] / 2) problems.push("a handle can't reach over the side");
  return problems;
}

// Named parts (builder notes): the body, whatever film the lump, floor and neck are; the handles, numbered from the front left;
// knotted, the handles are their knot and ears, one piece, a closure. The bottom seal and the bag print are printed and leave markers.
const PART_OF = (name, o) => (o.userData.marker ? name : ({ lump: "body", floor: "body", neck: "body", knot: "handles", "handle L": ["handle", "L"], "handle R": ["handle", "R"] })[name] ?? name);

export function build(spec, options = {}) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
