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
// Draft 0.3: the floor sits "about an eighth of the filled height below the rim", so the contents' ring is at 0.875 (was guess 10).
const OPEN = [[0, 0.67, 4, 0], [0.07, 0.94, 4, 1], [0.25, 1, 4, 2], [0.6, 0.98, 4, 3], [0.875, 0.965, 4, 4], [1, 0.95, 4, 5]];
const CONTENTS = 4;   // the ring the contents' top meets
// guess 4: knotted. The recipe: the top gathers in from about a third of its width, where the folds start, to a quarter,
// where the neck starts; the gather is inside the filled sizes. The gathered rings are rounder.
const KNOT = [[0, 0.67, 4, 0], [0.07, 0.94, 4, 1], [0.25, 1, 4, 2], [0.6, 0.93, 3.6, 3], [0.82, 0.68, 3, 4], [0.93, 0.33, 2.4, 5], [1, 0.25, 2.2, 6]];
// step guess: the ring at 0.6 only smooths the side; the ground patch, the curl, the widest ring, the contents' ring and the rim
// (or the gather's rings) stay. Going up, a ring each side of the widest ring.
const SMOOTH = 3, MORE = [[1, 2], [2, 3]];
// Snagged. [share of the flat body's length up from the seal, width share of the flat width, depth share of the filled depth,
// power, id]. Draft 0.3: the upper half, from the mouth down, puffed to about half the filled depth; the lower half hangs flat.
// guess 5 (narrowed): the width eases in from the flat width to 0.9 at the mouth; the change from flat to puffed is at the
// middle ring (0.15 of the filled depth); the seal stays the flat width, straight.
const SNAG = [[0, 1, 0, 4, 0], [0.25, 0.97, 0.04, 3, 1], [0.5, 0.94, 0.15, 3, 2], [0.75, 0.92, 0.5, 3, 3], [1, 0.9, 0.5, 3, 4]];
const SNAG_SMOOTH = 1, SNAG_MORE = [[2, 3], [3, 4]];

// The recipe's lump moves (step 2) for the spec's two lumps (draft 0.3 drops press out). w is width and depth, h the height.
const LUMP = {
  "full and boxy": { w: 1, h: 1 },
  slump: { w: 1.15, h: 0.6, sag: true },   // the recipe's Defaults
};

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
// Settled by the recipe (draft 0.3, was guess 7): a gusseted bag's half is half its film round: half a gusset, the front (or back) panel, half a gusset, so it is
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

function buildModel(spec, { variant, state, damage = null, sizes: given = {}, picks: chosen = {}, switches: flipped = {}, tints = {}, step = 0, skip = [], splay = 45 }) {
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
  const ctx = { spec, facts, s, n, n0, pieces, lay, detail, damage, kind, splay };   // splay: a probe-only option for comparison shots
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
function lumpBag({ s, n, n0, pieces, lay, detail, damage, kind, splay }, knotted, L, handlesPick) {
  // The spec's sizes note (draft 0.3, was guess 1): the filled height runs to the mouth's rim, the bottom of the mouth's cut; the handles rise above it and stay out of it
  const W = mm(s["filled width"] * L.w), D = mm(s["filled depth"] * L.w), H = mm(s["filled height"] * L.h);
  const hl = mm(s["handle length"]), hw = mm(s["handle width"]);
  let prof = (knotted ? KNOT : OPEN).map((x) => [...x]);
  if (detail.fewerRings) prof = prof.filter((x) => x[3] !== SMOOTH);
  if (detail.moreRings) prof = between(prof, MORE);
  const at = prof.map((x) => x[3]);
  let rings = prof.map(([t, f, p]) => ring(t * H, (f * W) / 2, (f * D) / 2, p, n));
  const T = prof.map((x) => x[0]);
  const notBuilt = damage && (damage === "snapped" && knotted) ? "snapped: a knotted bag's handles are its knot" : null;

  fitBox(rings, W, D);   // every side count and lump keeps the filled sizes (a polygon of 10 sides has no point on the front)

  let bend = null, tilt = 0;
  if (L.sag) bend = (p, t) => { const k = Math.max(0, (t - 0.4) / 0.6); p.x += W * 0.22 * k * k; p.y -= H * 0.12 * k * k * (0.5 + p.x / W); };   // the spec (draft 0.3, was guess 9): the top half folds over to +X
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
  // Draft 0.3: the `neck` size runs from the gather's quarter-width ring (the filled height) to the ears' tips; the pinch sits about
  // a third of the way up it. neckLen is the film up to the pinch.
  const N = knotted ? mm(s.neck) : 0, neckLen = N / 3;
  const vTop = lay.vm * (arc.at(-1) / (arc.at(-1) + neckLen));
  const vRow = arc.slice(1).map((a) => (a / arc.at(-1)) * vTop);   // ring i's v; the seal is v = 0
  const halfUV = (h, f, v) => { const q = lay.halves[h]; return [lerp(q[0], q[2], f), lerp(q[1], q[3], v)]; };

  // ---------- Damage on the film ----------
  // guess 20: torn is a split at the front right bottom corner (the spec: a bottom corner, where the load pulls), from the curl
  // up past the widest ring (two bands of faces), across the corner's faces from 30° to 90°.
  const tear = damage === "torn" ? { i: at.indexOf(1), cols: colsBetween(n, 30, 90) } : null;
  // Draft 0.3: shredded on the filled and knotted bags keeps the lump: the film splits into strips and holes over it, the holes
  // dark, as if the contents are still inside. guess 30 (replaces 21): the ground band, the rim's band (or the knotted gather) stay; between
  // them every third column of faces splits open into a slit, and two more faces open as holes; behind each opening the contents
  // show as a dark face a little inside the film, on the broken-edge spot.
  const shred = damage === "shredded" ? (h, i, j) => {
    if (i === 0 || i >= rings.length - 2 || T[i] >= 0.8) return false;
    return j % 3 === 1 || (h === 0 && i === 2 && j === 4) || (h === 1 && i === 1 && j === Math.round(n * 0.75));
  } : null;
  const cut = tear ? (h, i, j) => h === 0 && (i === tear.i || i === tear.i + 1) && tear.cols.includes(j) : shred;

  const body = [0, 1].map((h) => halfLoft(rings, h, n, (hh, i, f) => halfUV(hh, f, vRow[i]), cut, "film"));
  const seal = rings[0].map((p) => V(p.x * 0.999, 0, 0));   // the bottom seal runs straight across, along x (a hair inside the ends, so no face folds to nothing)
  body.push(...[0, 1].map((h) => halfLoft([seal, rings[0]], h, n, (hh, i, f) => halfUV(hh, f, i ? vRow[0] : 0), null, "bottom")));
  const parts = [{ name: "lump", geos: body }], marks = [];
  if (shred) {   // the contents behind the openings, dark, 0.94 of the way out
    const [u0, v0, u1, v1] = SPOT.broken, inside = rings.map((rg) => rg.map((p) => p.clone().multiply(V(0.94, 1, 0.94))));
    for (const h of [0, 1]) body.push(halfLoft(inside, h, n, (hh, i, f) => [lerp(u0 + 0.03, u1 - 0.01, f), lerp(v0 + 0.01, v1 - 0.01, i / (rings.length - 1))], (hh, i, j) => !shred(hh, i, j), "inside"));
  }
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
    // contents to the rim, so the dip's floor is the contents' top, an eighth of the height below the rim (draft 0.3). guess 10
    // (narrowed): "a little more at the middle" is 4% of the height. Draft 0.3: shredded keeps the contents, so the floor stays.
    {
      const rc = rings[at.indexOf(CONTENTS)];
      const mid = rc.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(n);
      mid.y -= H * 0.04;
      const k = n === n0 ? 1 : Math.cos(Math.PI / n0);   // step guess: another side count draws the floor inside the one as built
      const [cu, cv, cr] = SPOT.mouth;
      parts.push({ name: "floor", geos: [loft([rc.map((p) => p.clone()).concat([rc[0].clone()]), Array.from({ length: n + 1 }, () => mid.clone())],
        (a, j) => [cu + Math.sin(thetaOf(j % n, n)) * cr * k * (1 - a), cv + Math.cos(thetaOf(j % n, n)) * cr * k * (1 - a)])] });
    }
    // ---------- The handles ----------
    const rim = rings.at(-1), lean = handlesPick === "standing" ? 0 : -splay;   // splayed: tipped out about 45 degrees (draft 0.3)
    const panel = mm(s["flat width"]) / 2;
    const leans = {}, middle = (roots(rim, top0, -1, hw, panel).Fc.x + roots(rim, top0, 1, hw, panel).Fc.x) / 2;   // between the two handles' roots
    for (const side of [-1, 1]) {
      const geo = damage === "snapped" && side === 1
        ? snappedStrip({ rings, rim, top0, side, s, hl, hw, panel, lay, n, halfUV, ground: true })
        : handleLoop({ rim, top0, side, hl, hw, panel, lay, n, pieces, halfUV, lean: melted ? (side < 0 ? 0 : -95) : lean, leans, middle });
      parts.push({ name: side < 0 ? "handle L" : "handle R", geos: geo.geos, data: { pieces: geo.pieces ?? pieces, measured: !damage, rise: geo.rise ?? null } });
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
    // Draft 0.3: the ears reach the neck's top, so their length is what is left above the knot (guess 11 keeps the 25° lean)
    const earLen = Math.max(mm(5), (H + N - (y0 + K * 0.8)) / Math.cos(THREE.MathUtils.degToRad(25)));
    const knotRows = [[0.9, 0], [1.8, 0.35], [1.6, 0.75], [0.35, 1]].map(([k, h]) => hex(y0 + K * h, rp * k, rp * k)).map((rw) => [...rw, rw[0].clone()]);
    const knot = [loft(knotRows, (i, j) => [lerp(ku0, ku1, j / NS), lerp(kv0, kv1, 0.55 * (i / 3))])];
    for (const side of [-1, 1]) {
      const len = earLen, a = THREE.MathUtils.degToRad(25), rows = [];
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
  if (!damage && knotted && !L.sag) sizes.neck = s.neck;   // slump tips the neck over, so it is measured upright only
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

// The handle's roots on the rim. Draft 0.3: "each root runs a handle width in from the side's corner, and the gusset between them
// rises into the loop". guess 26: the side's corner is the front (or back) panel's edge, found by walking half the flat width
// along the rim from the middle of the front (the panel is the flat width of film); the root's inner edge is one handle width
// (straight across) in from it. The gusset between the front and back roots is the side's rim, under the loop's hole.
function along(rim, top0, front, side, dist) {
  const n = top0.length, idx = (front ? halfIdx(0, n) : halfIdx(1, n)).map((j) => j % n);
  const cum = [0];
  for (let k = 1; k < idx.length; k++) cum.push(cum[k - 1] + top0[idx[k]].distanceTo(top0[idx[k - 1]]));
  const c0 = crossing(top0, 0, front), k0 = idx.indexOf(c0.j0), s0 = cum[k0] + c0.f * (cum[k0 + 1] - cum[k0]);
  const dir = (top0[idx.at(-1)].x - top0[idx[0]].x) * side > 0 ? 1 : -1;   // which way along the half moves toward the side
  const t = Math.min(Math.max(s0 + dir * dist, 0), cum.at(-1));
  let k = 0;
  while (k < idx.length - 2 && cum[k + 1] < t) k++;
  const f = (t - cum[k]) / (cum[k + 1] - cum[k] || 1);
  return { c: { j0: idx[k], j1: idx[k + 1], f }, s: t, s0, dir };
}
function roots(rim, top0, side, hw, panel) {
  const one = (front) => {
    const o = along(rim, top0, front, side, panel), out0 = at3(rim, o.c);
    let lo = 0, hi = panel;   // how far in along the rim the inner edge sits, so it is one handle width straight across (on the rim as bent)
    for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (at3(rim, along(rim, top0, front, side, panel - m).c).distanceTo(out0) < hw) lo = m; else hi = m; }
    return { inner: at3(rim, along(rim, top0, front, side, panel - lo).c), outer: at3(rim, o.c) };
  };
  const F = one(true), B = one(false);
  return { inF: F.inner, outF: F.outer, inB: B.inner, outB: B.outer, Fc: F.inner.clone().add(F.outer).multiplyScalar(0.5), Bc: B.inner.clone().add(B.outer).multiplyScalar(0.5) };
}

// A handle loop (recipe step 3: "a flat loop of film a few faces long, not a tube"): one face, the front layer rising from the
// front root to the top seal and the back layer down to the back root. Draft 0.3: an arch in the upright plane across its side,
// round over the top, narrowing from the handle width at its roots to about a third of it at the top, so the hole between its
// legs shows. Each layer is exactly the handle length long as built (so the size reads back). guess 27: the width narrows evenly
// along each leg. `lean` in degrees about the line between the roots: 0 standing; negative tips it out over its side (splayed
// is -45, the spec's "about 45 degrees").
function handleLoop({ rim, top0, side, hl, hw, panel, lay, n, pieces, halfUV, lean, leans, middle = 0 }) {
  const R = roots(rim, top0, side, hw, panel);
  const arch = archPoints(R.Fc, R.Bc, hl, pieces);
  const perp = new THREE.Vector3().subVectors(R.Bc, R.Fc).cross(V(0, 1, 0)).normalize();
  if (perp.x * side < 0) perp.negate();   // points outward, toward the side
  const axis = new THREE.Vector3().subVectors(R.Bc, R.Fc).normalize();
  const rowsAt = (deg) => {
    const q = new THREE.Quaternion().setFromAxisAngle(axis, THREE.MathUtils.degToRad(deg));
    return arch.pts.map((c, k) => {
      if (k === 0) return [R.inF, R.outF];
      if (k === arch.pts.length - 1) return [R.inB, R.outB];
      const w = hw * lerp(1, 1 / 3, Math.min(k, 2 * pieces - k) / pieces);
      const inner = c.clone().addScaledVector(perp, -w / 2), outer = c.clone().addScaledVector(perp, w / 2);
      return [inner, outer].map((p) => p.sub(R.Fc).applyQuaternion(q).add(R.Fc));
    });
  };
  // the sign that moves the top toward the middle
  const topX = (deg) => rowsAt(deg)[pieces][0].x;
  const dirIn = Math.abs(topX(10) - middle) < Math.abs(topX(0) - middle) ? 1 : -1;
  const deg = lean * dirIn;
  if (leans) leans[side < 0 ? "L" : "R"] = lean;
  const rows = rowsAt(deg);
  // UVs: the front layer on the front half's handle corner, the back layer on the back half's (the back half runs from +X)
  const uvOf = (h, k, e) => {
    const left = (h === 0) === (side < 0), u0 = left ? lay.g : lay.g + lay.pw, uIn = left ? lay.g + lay.hwU : lay.g + lay.pw - lay.hwU;
    return halfUV(h, e === 0 ? uIn : u0, lerp(lay.vm, 1, k / pieces));
  };
  const frontRows = rows.slice(0, pieces + 1), backRows = rows.slice(pieces).reverse();
  const g1 = loft(frontRows, (k, e) => uvOf(0, k, e)), g2 = loft(backRows, (k, e) => uvOf(1, k, e));
  g1.userData.smooth = g2.userData.smooth = `handle ${side}`;
  return { geos: [g1, g2], pieces, rise: Math.max(...arch.pts.map((p) => p.y)) - Math.max(R.Fc.y, R.Bc.y) };   // the arch's own rise, before any splay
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
function snappedStrip({ rings, rim, top0, side, hl, hw, panel, lay, halfUV, ground }) {
  const R = roots(rim, top0, side, hw, panel);
  const xs = [R.inF.x, R.outF.x];
  const frontZ = (rg, x) => { const c = crossing(rg, x, true); return at3(rg, c).z; };
  const path = [[R.inF, R.outF]];   // row 0, on the rim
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

// ---------- Empty: the crumpled wad ----------
// Draft 0.3 and the recipe: thin film crumples into a wad on a smaller footprint. The spec: about two thirds of the flat width and
// two fifths of the flat length, folded over itself in a few layers, its highest ridge about a third of the flat width up; one
// handle loop pokes out at one end. Lying, its long side faces +Z (map part 3), so the wad's length runs along x.
// guess 28 (replaces 17): the wad is a low heap of rings round its girth, each point pushed in or out in turn so the creases are sharp,
// the peak a little toward -X; one flap of film lies folded down over the front left, standing out from the heap, for the
// layers. guess 29 (replaces 18): the loop pokes out at the +X end, toward the front, its root tucked into the wad's side; its front
// layer arches 28 mm over its back layer, and it narrows to a third at its top, as on the filled bag; the other handle is inside.
const WAD = [[0, 0.9], [0.12, 1], [0.4, 0.86], [0.68, 0.58], [0.9, 0.24]];
function emptyBag({ s, n, pieces, lay, damage }) {
  const Lf = mm(s["flat length"]), W = mm(s["flat width"]), hl = mm(s["handle length"]), hw = mm(s["handle width"]);
  const Lw = Lf * 0.4, Ww = (W * 2) / 3, Hw = W / 3;
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const rings = WAD.map(([t, r], i) => ring(t * Hw, (r * Lw) / 2, (r * Ww) / 2, 2.4, n).map((p, j) => {
    if (i === 0) return p;
    const k = 1 + (((i + j) % 2 ? 1 : -1) * (0.1 + 0.08 * rnd()));
    return V(p.x * k - (t * Lw * 0.12), p.y + Hw * 0.08 * (rnd() - 0.5) * 2 * (i < WAD.length - 1 ? 1 : 0.3), p.z * k);
  }));
  const peak = rings.at(-1).reduce((q, p) => q.add(p), V(0, 0, 0)).divideScalar(n);
  peak.y = Hw; peak.x -= Lw * 0.04;
  rings.push(Array.from({ length: n }, () => peak.clone()));
  // the folded flap: over the front left quarter, between the 0.4 and 0.68 rings, standing out from the heap
  const cols = colsBetween(n, -80, -10), j0 = cols[0], j1 = cols.at(-1) + 1;
  const flap = [2, 3].map((ii, r) => Array.from({ length: j1 - j0 + 1 }, (_, k) => {
    const p = rings[ii][(j0 + k) % n].clone(), out = r === 0 ? 1.16 : 1.05;
    return V(p.x * out, p.y + (r === 0 ? -Hw * 0.06 : Hw * 0.04), p.z * out);
  }));
  // Fit: the heap (flap included) exactly the wad's length and width, its peak the highest ridge
  const all = [...rings.flat(), ...flap.flat()];
  const ext = (k) => [Math.min(...all.map((p) => p[k])), Math.max(...all.map((p) => p[k]))];
  const [x0, x1] = ext("x"), [z0, z1] = ext("z"), [, y1] = ext("y");
  all.forEach((p) => { p.x = ((p.x - x0) / (x1 - x0) - 0.5) * Lw; p.z = ((p.z - z0) / (z1 - z0) - 0.5) * Ww; p.y = Math.max(0, p.y) * (Hw / y1); });
  rings[0].forEach((p) => (p.y = 0));
  const T = rings.map((rg) => Math.max(...rg.map((p) => p.y)) / Hw);
  const vRow = rings.map((_, i) => (i / (rings.length - 1)) * lay.vm);
  const halfUV = (h, f, v) => { const q = lay.halves[h]; return [lerp(q[0], q[2], f), lerp(q[1], q[3], v)]; };
  const melted = damage === "melted";
  if (melted) all.forEach((p) => {   // shared lists: under half the height, the base spreading into an uneven skirt
    const a = Math.atan2(p.x, p.z), wob = Math.sin(3 * a + 1) * 0.6 + Math.sin(5 * a) * 0.4, t = p.y / Hw;
    const spread = 1 + (t < 0.2 ? 0.25 : 0.12 * (1 - t)) * (1 + 0.4 * wob);
    p.x *= spread; p.z *= spread; p.y *= 0.42;
  });
  // Damage cuts (the spec: torn below a handle's root; shredded into strips and holes), with the dark gap behind. guess 31: torn
  // splits the front's +X end over its two lowest bands, under the loop's root; shredded opens every third column of the two middle
  // bands and one more face; the dark gap is the heap at 0.85; melted squashes the heap to 0.42 with a skirt and leaves the loop
  // lying out; snapped takes the loop, leaving a stub at each root.
  const tearCols = colsBetween(n, 30, 90);
  const cut = damage === "torn" ? (h, i, j) => h === 0 && i <= 1 && tearCols.includes(j)
    : damage === "shredded" ? (h, i, j) => i >= 1 && i <= 2 && (j % 3 === 1 || (h === 0 && i === 1 && j === 2)) : null;
  const hub = rings.length - 1;   // the peak's fan takes one texture point, so every side count covers the same spot
  const body = [0, 1].map((h) => halfLoft(rings, h, n, (hh, i, f) => halfUV(hh, i === hub ? 0.5 : f, vRow[i]), cut, "film"));
  body.push(loft(flap, (r, k) => halfUV(0, 0.15 + (0.5 * k) / (j1 - j0), lay.vm * (0.55 + 0.15 * r))));
  if (cut) {
    const [u0, v0, u1, v1] = SPOT.broken, inside = rings.map((rg) => rg.map((p) => V(p.x * 0.85, p.y * 0.85, p.z * 0.85)));
    for (const h of [0, 1]) body.push(halfLoft(inside, h, n, (hh, i, f) => [lerp(u0 + 0.03, u1 - 0.01, f), lerp(v0 + 0.01, v1 - 0.01, i / (rings.length - 1))], (hh, i, j) => !cut(hh, i, j), "inside"));
  }
  const parts = [{ name: "lump", geos: body }];
  // The handle poking out at the +X end, lying open on the ground: the filled bag's arch laid flat, so its hole faces up. Its roots
  // are tucked into the wad's side, a third of the handle length apart; it narrows to a third at its top. Snapped: the loop is
  // gone, leaving a short stub at each root (a fifth of the handle length). Thin film's torn end is an edge, with no face to print.
  const xr = Lw / 2 - Lw * 0.1, zc = Ww * 0.12, yr = Hw * 0.2, d = hl / 3, snapped = damage === "snapped";
  const arch = archPoints(V(0, 0, d / 2), V(0, 0, -d / 2), hl, pieces).pts.map((p) => V(xr + p.y, 0, zc + p.z));
  const cum = [0];
  for (let k = 1; k < arch.length; k++) cum.push(cum[k - 1] + arch[k].distanceTo(arch[k - 1]));
  const leg = (from) => {   // rows along one leg, root first, each [inner, outer] across the strip, lying flat
    const idx = from === 0 ? [...Array(pieces + 1).keys()] : [...Array(pieces + 1).keys()].map((k) => 2 * pieces - k);
    let pts = idx.map((i) => arch[i]), t = idx.map((i) => (from === 0 ? cum[i] : cum.at(-1) - cum[i]) / hl);
    if (snapped) { const p1 = pts[0].clone().lerp(pts[1], 0.2 * hl / pts[0].distanceTo(pts[1])); pts = [pts[0], p1]; t = [0, 0.2]; }
    return pts.map((c, k) => {
      const tan = (pts[k + 1] ?? c).clone().sub(pts[k - 1] ?? c).normalize(), perp = V(-tan.z, 0, tan.x), w = hw * lerp(1, 1 / 3, t[k]);
      const y = lerp(yr, mm(2), Math.min(1, t[k] * 2.5)) * (melted ? 0.42 : 1);
      return [c.clone().addScaledVector(perp, -w / 2).setY(y), c.clone().addScaledVector(perp, w / 2).setY(y)];
    });
  };
  const legs = [leg(0), leg(1)];
  const uvL = (h, rows) => (k, e) => halfUV(h, h === 0 ? (e === 0 ? lay.g + lay.pw - lay.hwU : lay.g + lay.pw) : (e === 0 ? lay.g + lay.hwU : lay.g), lerp(lay.vm, 1, (snapped ? 0.2 * k : k) / pieces));
  parts.push({ name: "handle R", geos: legs.map((rows, h) => loft(rows, uvL(h, rows))), data: { pieces, measured: false } });
  const marks = [["bottom seal", V(-Lw / 2 + mm(4), mm(10), 0), "body"], ["bag print", V(0, Hw * 0.6, Ww * 0.3), "body"]];
  // The front point: where the 0.12 ring's front half crosses x = 0, so the front check finds it on the lump
  const r1 = rings[1], idx = halfIdx(0, n), len = [0];
  for (let k = 1; k < idx.length; k++) len.push(len[k - 1] + r1[idx[k] % n].distanceTo(r1[idx[k - 1] % n]));
  let k = 0;
  while (k < idx.length - 2 && !(r1[idx[k] % n].x <= 0 && r1[idx[k + 1] % n].x >= 0)) k++;
  const a0 = r1[idx[k] % n], a1 = r1[idx[k + 1] % n], f = (0 - a0.x) / (a1.x - a0.x || 1);
  const frontUV = halfUV(0, lerp(len[k], len[k + 1], f) / len.at(-1), vRow[1]);
  const sizes = damage ? {} : { "wad length (2/5 of the flat length)": s["flat length"] * 0.4, "wad width (2/3 of the flat width)": (s["flat width"] * 2) / 3, "highest ridge (1/3 of the flat width)": s["flat width"] / 3 };
  return { parts, marks, pivot: V(0, 0, 0), sizes, holes: damage === "shredded" ? "shred" : melted ? "melt" : null, T, frontUV };
}

// ---------- Snagged: hanging by one handle ----------
// The recipe: built from the flat sizes, caught by one point, a handle's top, hanging about its flat length below it, half
// puffed with air; it reads as caught only with a sign of the catch. Draft 0.3: it hangs by the -X handle, pinched at the hold
// to a narrow cord, twisted a half turn, its top bent over the hold point; the body hangs about 20 degrees from upright, its
// bottom out toward +X; the free handle trails toward +X; the upper half puffed to about half the filled depth, the mouth open
// toward the front, the lower half flat. Map part 3: it pivots at the point it hangs from. Built upright from the seal, then hung.
// guess 19 (narrowed): the hold is a wire 10 mm across, along x; the cord goes up the front of it and down the back, 0.12 of the
// handle width, the half turn spread up the front leg; the front of the mouth drops a tenth of the body's length at its middle
// and bows out; the free handle is splayed, 45 degrees out; the film runs straight up from the seal (the puff takes no length).
function snaggedBag({ s, n, n0, pieces, lay, detail, damage }) {
  const Lb = mm(s["flat length"] - s["handle length"]), W = mm(s["flat width"]), Df = mm(s["filled depth"]), hl = mm(s["handle length"]), hw = mm(s["handle width"]);
  let prof = SNAG.map((x) => [...x]);
  if (detail.fewerRings) prof = prof.filter((x) => x[4] !== SNAG_SMOOTH);
  if (detail.moreRings) prof = between(prof.map(([t, w, d, p, id]) => [t, w, d, p, id]), SNAG_MORE, 4);
  const rings = prof.map(([t, ws, ds, p]) => ring(t * Lb, (ws * W) / 2, Math.max((ds * Df) / 2, 0), p, n));
  rings[0].forEach((p) => (p.z = 0));   // the seal: flat, front and back layers together
  const top0 = rings.at(-1).map((p) => p.clone());
  { const a = Math.max(...top0.map((p) => Math.abs(p.x))), zm = Math.max(...top0.map((p) => p.z));
    rings.at(-1).forEach((p) => { if (p.z <= 0) return; const k = (p.z / zm) * Math.max(0, 1 - (p.x / a) ** 2); p.y -= Lb * 0.1 * k; p.z *= 1 + 0.25 * k; }); }
  const T = prof.map((x) => x[0]);
  const halfUV = (h, f, v) => { const q = lay.halves[h]; return [lerp(q[0], q[2], f), lerp(q[1], q[3], v)]; };
  const vRow = T.map((t) => t * lay.vm);
  const tearCols = colsBetween(n, 30, 90);
  const cut = damage === "shredded" ? (h, i, j) => { if (i === 0 || i >= rings.length - 2) return false; if (T[i] < 0.3) return j % 4 !== 1; return j % 2 === 1; }
    : damage === "torn" ? (h, i, j) => h === 0 && i === 0 && tearCols.includes(j) : null;
  const body = [0, 1].map((h) => halfLoft(rings, h, n, (hh, i, f) => halfUV(hh, f, vRow[i]), cut, "film"));
  if (damage === "torn") {   // guess 32: a flap of the front layer at the +X bottom corner, peeled out and down, hanging by its upper edge
    const j = tearCols.at(-1), A = rings[1][j].clone(), B = rings[1][j + 1].clone(), tip = rings[0][j + 1].clone().add(V(mm(25), -mm(30), mm(40)));
    body.push(tri(A, B, tip, [halfUV(0, j / (n / 2), vRow[1]), halfUV(0, (j + 1) / (n / 2), vRow[1]), halfUV(0, (j + 1) / (n / 2), 0)]));
  }
  const parts = [{ name: "lump", geos: body }];
  const rim = rings.at(-1), panel = W / 2;
  // The held handle: a cord over the wire
  const R = roots(rim, top0, -1, hw, panel), rw = mm(5);
  const hz = (R.Fc.z + R.Bc.z) / 2, dz = (R.Fc.z - R.Bc.z) / 2 - rw, legLen = hl - rw * 1.5;
  const hold = V((R.Fc.x + R.Bc.x) / 2, Math.min(R.Fc.y, R.Bc.y) + Math.sqrt(Math.max(legLen * legLen - dz * dz, 0)), hz);
  const held = (from, inner, outer, zs, twist) => {
    const d0 = outer.clone().sub(inner).normalize(), end = hold.clone().add(V(0, 0, zs * rw)), apex = hold.clone().add(V(0, rw, 0));
    const axis = end.clone().sub(from).normalize(), rows = [[inner, outer]];
    for (let k = 1; k <= pieces; k++) {
      const c = k < pieces ? from.clone().lerp(end, k / (pieces - 1)) : apex, w = hw * lerp(1, 0.12, Math.min(1, k / (pieces - 1)));
      const d = d0.clone().applyAxisAngle(axis, twist * Math.min(1, k / (pieces - 1)));
      rows.push([c.clone().addScaledVector(d, -w / 2), c.clone().addScaledVector(d, w / 2)]);
    }
    return rows;
  };
  const uvH = (h, e, k) => halfUV(h, e === 0 ? (h === 0 ? lay.g + lay.hwU : lay.g + lay.pw - lay.hwU) : (h === 0 ? lay.g : lay.g + lay.pw), lerp(lay.vm, 1, k / pieces));
  const h1 = loft(held(R.Fc, R.inF, R.outF, 1, Math.PI), (k, e) => uvH(0, e, k)), h2 = loft(held(R.Bc, R.inB, R.outB, -1, 0), (k, e) => uvH(1, e, k));
  h1.userData.smooth = h2.userData.smooth = "held";
  parts.push({ name: "handle L", geos: [h1, h2], data: { pieces, measured: false } });
  // The free handle, or snapped: the spec's snapped takes the free +X handle; the held one can't snap
  const free = damage === "snapped"
    ? snappedStrip({ rings, rim, top0, side: 1, hl, hw, panel, lay, halfUV, ground: false })
    : handleLoop({ rim, top0, side: 1, hl, hw, panel, lay, n, pieces, halfUV, lean: -45 });
  parts.push({ name: "handle R", geos: free.geos, data: { pieces, measured: false } });

  // Hang it: the hold to the origin, then turn about z so the bottom trails toward +X
  const tilt = 20, turn = new THREE.Matrix4().makeRotationZ(THREE.MathUtils.degToRad(tilt));
  for (const g of parts.flatMap((p) => p.geos)) { g.translate(-hold.x, -hold.y, -hold.z); g.applyMatrix4(turn); }
  const place = (p) => p.clone().sub(hold).applyMatrix4(turn);
  const marks = [["bottom seal", place(V(0, 0, 0)), "body"], ["bag print", place(V(0, Lb * 0.5, Math.max(...rings[Math.min(2, rings.length - 1)].map((p) => p.z)))), "body"]];
  const notBuilt = damage === "melted" ? "melted: not on a snagged bag (the spec)" : null;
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
    // Draft 0.3: thin white film shows paler over the body's upper half, single and stretched; the handles and the bottom fold
    // are double and stay full white. guess 14 (narrowed): the upper half starts at 0.62 of the way from the seal to the rim
    // (the filled bag's half height, measured up the front's middle), with a soft edge.
    if (pale) {
      const g = ctx.createLinearGradient(0, Vv(lay.vm * 0.56) * n, 0, Vv(lay.vm * 0.66) * n), c = mix(film, "#ffffff", 0.35);
      g.addColorStop(0, film); g.addColorStop(1, c);
      ctx.fillStyle = g; ctx.fillRect(U(0) * n, Vv(lay.vm * 0.56) * n, (U(1) - U(0)) * n, (Vv(lay.vm) - Vv(lay.vm * 0.56)) * n);
    }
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
  if (model.state === "empty") {   // the wad's shares are in the spec's prose, not its sizes
    out["wad length (2/5 of the flat length)"] = { value: span(lump, "x"), part: "body" };
    out["wad width (2/3 of the flat width)"] = { value: span(lump, "z"), part: "body" };
    out["highest ridge (1/3 of the flat width)"] = { value: Math.max(...lump.map((p) => p.y)) * 1000, part: "body" };
    const all = points(group);
    out["whole length, handle out (not in the spec)"] = { value: +span(all, "x").toFixed(1) };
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
    out["handle width"] = { value: v(0).distanceTo(v(1)) * 1000, part: "handle 1" };   // at its roots, on the rim
    out["handle width at its top (a third: not in the sizes)"] = { value: +(v(2 * N).distanceTo(v(2 * N + 1)) * 1000).toFixed(1) };
    if (h.userData.rise != null) out["loop's rise above its roots (about 3/4 of the handle length: not in the sizes)"] = { value: +(h.userData.rise * 1000).toFixed(1) };
  }
  const knot = group.getObjectByName("knot");
  if (knot && model.lump !== "slump") out.neck = { value: (Math.max(...points(group, (o) => o.name === "knot").map((p) => p.y)) - Math.max(...lump.map((p) => p.y))) * 1000, part: "neck and knot" };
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
  // a handle's two layers must reach from the front to the back over the side (the roots sit near the front and back, about the depth apart, draft 0.3)
  if (2 * s["handle length"] < s["filled depth"] / 2) problems.push("a handle can't reach over the side");
  // the knot's ears reach the neck's top (draft 0.3): the pinch at a third of the neck, then the knot, then the ears
  const K = Math.max(22, s["flat width"] * 0.1);
  if (s.neck && s.neck * (2 / 3) - K * 0.8 < 5) problems.push("no room for the knot's ears in the neck");
  return problems;
}

// Named parts (builder notes): the body, whatever film the lump, floor and neck are; the handles, numbered from the front left;
// knotted, the handles are their knot and ears, one piece, a closure. The bottom seal and the bag print are printed and leave markers.
// Draft 0.3 and the builder notes: the neck, a size, keeps its own name; the knot, a piece a state makes, is named for what it is.
const PART_OF = (name, o) => (o.userData.marker ? name : ({ lump: "body", floor: "body", neck: "neck", knot: "knot", "handle L": ["handle", "L"], "handle R": ["handle", "R"] })[name] ?? name);

export function build(spec, options = {}) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
