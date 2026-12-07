// Probe: chip bag. Builds every variant, state, damage and pick from spec.json, and measures them back.
// Built from the spec, the shared lists, the builder notes, map parts 3, 5 and 6, the soft lump recipe and the template.
// Each "guess N" is explained in the report; step guesses are marked "step guess".
import { THREE, mm, resolve, finish, points, canvasTexture, upright, nameParts, detailAt, marker, optionsFor } from "../tools/probe.js";

export const damages = ["torn", "flattened", "shredded", "melted"];
export const showcase = ["snack bag", "large bag"];

// Triangle steps, in the builder notes' order. Rule 1: nothing to move, the brand mark, food picture and back seal are printed
// already (markers). Rule 3: no small round parts. Rule 5: no rounded edges; the side folds stay sharp (the spec). Rule 4: the
// opened bag's mouth is an inside seen through an opening.
export const ladder = {
  down: [
    { rule: 2, what: "the sealed body drops its ring 0.66 of the way from the middle to each seal, which only smooths the pinch; the opened body its ring halfway along; the wad its ring at 0.68 of its height", set: { fewerRings: true } },
    { rule: 4, what: "the opened bag's mouth loses its inner wall ring: the dip runs straight from the lips' base to its dark floor", set: { flatDip: true } },
    { rule: 6, what: "the body goes from 12 sides round to the class's lowest count, 10, the two side folds still among them", set: { sides: "lowest" } },
  ],
  up: [
    { rule: 6, what: "the body goes to the class's top count, 16 sides", set: { sides: "top" } },
    { rule: 2, what: "a ring each side of the sealed body's middle ring (the opened body: each side of its halfway ring; the wad: one between its two lowest)", set: { moreRings: true } },
  ],
};

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const FACE = mm(0.4);   // guess 9: two faces back to back sit 0.4 mm apart, so the right one wins the depth test

// guess 12: the tint words as colors
const COLOR = { blue: "#2c55b0", red: "#c0271f", yellow: "#e9c21f", green: "#2c8a3c", orange: "#e46d1c", black: "#1d1d21", silver: "#b8bcc3", white: "#f1f1ec" };
const INSIDE = { silver: "#c9cdd3", white: "#ecebe5" };
// Each zone's color: the `tints` option first, then a pick sent by zone name (unless a pick has that name), then the variant's
// own tints, then the spec's. Each list's first word is its default.
function tintsOf(facts, variant, picks = {}, tints = {}) {
  const own = { ...(facts.tints || {}), ...(facts.variants?.[variant]?.tints || {}) }, out = {}, words = {};
  for (const [zone, list] of Object.entries(own)) {
    const word = tints[zone] ?? (facts.picks?.[zone] == null ? picks[zone] : undefined) ?? String(list).split(/\s+or\s+|,\s*/)[0].trim();
    words[zone] = word;
    out[zone] = (zone === "inside" ? INSIDE[word] : null) ?? COLOR[word] ?? (/^#[0-9a-f]{6}$/i.test(word) ? word : "#888888");
  }
  return { colors: out, words };
}

// ---------- Texture layout ----------
// The recipe (step 5): front and back halves side by side, each the flat bag as made, seals included, its top seal up (v = 1).
// Lying, the front half is the bag's top face (print up) and the back half its bottom face. The front half's u runs from the -Z
// fold to the +Z fold (seen from above with the top seal away, left to right); the back half's from +Z to -Z.
// guess 10: the strip below holds the film's inside (the builder notes: two faces, each with its own place), the mouth's dark
// floor and the spot for broken edges. The inside is one silver (or white) color, so its pieces share small spots, not a second
// copy of the halves.
const SPOT = {
  lipsUp: [0.02, 0.01, 0.2, 0.13], lipsLow: [0.22, 0.01, 0.4, 0.13], wall: [0.02, 0.15, 0.2, 0.27], folds: [0.22, 0.15, 0.4, 0.27],
  inside: [0.02, 0.01, 0.4, 0.27],
  floor: [0.515, 0.14, 0.075],                // the mouth's dark floor, a disc: centre and radius
  broken: [0.63, 0.01, 0.98, 0.27], brokenSilver: [0.64, 0.02, 0.79, 0.26], brokenDark: [0.82, 0.02, 0.97, 0.26],
};
export const brokenSpot = SPOT.broken;
function layout(s) {
  const aspect = s["flat length"] / s["flat width"];
  let w = 0.47, h = w * aspect;
  if (h > 0.69) { h = 0.69; w = h / aspect; }
  const top = 0.99, bottom = top - h;
  return { halves: [[0.02, bottom, 0.02 + w, top], [0.51, bottom, 0.51 + w, top]], sigma: s["seal height"] / s["flat length"] };
}
const inRect = ([u0, v0, u1, v1], u, v, t = 1e-4) => u >= u0 - t && u <= u1 + t && v >= v0 - t && v <= v1 + t;
const rectUV = ([u0, v0, u1, v1], a, b) => [lerp(u0, u1, a), lerp(v0, v1, b)];

// ---------- The lens ----------
// The spec: across, the puffed body is a lens, two shallow curves meeting at the side folds. guess 1: each curve is a circle's
// arc through the folds and the top (or bottom) middle. lens(u) is its height share at u across (-1 to 1), 1 at the middle.
function lensOf(Wf, Hf) {
  const a = Wf / 2, s = Hf / 2, R = (a * a + s * s) / (2 * s), rho = R / a, q = Math.sqrt(rho * rho - 1);
  return { f: (u) => (Math.sqrt(Math.max(0, rho * rho - u * u)) - q) / (rho - q), R };
}
// guess 2: along its length the top rises from the seal (half the filled height) to the middle as (1 - |t|^2.4)^0.6, so the
// rings crowd toward the seals, where it pinches (the spec). The bottom is the same, 5% fuller, so it lies flat over the middle
// third of its length (the recipe's puffed ground patch, "about a third").
const pTop = (t) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.4)), 0.6);
const pBot = (t) => Math.min(1, 1.05 * pTop(t));
// The sealed body's rings, as shares of half its length from the middle. guess 3: 9 rings, the seal lines included. The spec:
// the side folds and the seal lines hold a fold or a seam, so they never go. step guess: the 0.66 rings only smooth the pinch.
const SEALED_T = [-1, -0.9, -0.66, -0.33, 0, 0.33, 0.66, 0.9, 1];
const SEALED_SMOOTH = [-0.66, 0.66], SEALED_MORE = [-0.165, 0.165];

// The opened bag (the spec: the recipe's slump, lying; the air gone, the chips pooled at the bottom seal's end, the body there
// about half the filled height and flatter toward the mouth). t runs from the bottom seal's line (0) to the mouth (1).
// guess 4: the top's height share of the opened height along it, peaking a quarter of the way along; the pinch at the bottom seal
// sits at half the opened height and the body reaches the ground a tenth of the way along.
const OPEN_T = [0, 0.1, 0.25, 0.5, 0.75, 1];
const OPEN_SMOOTH = [0.5], OPEN_MORE = [0.375, 0.625];
const topShare = (t) => 0.6 + 0.4 * Math.exp(-(((t - 0.25) / 0.35) ** 2));
const lensO = (u) => Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 3));   // guess 4: the slack top is flatter than the puffed lens

// The wad (empty): [height share, size share], like the shopping bag's heap. guess 6.
const WAD = [[0, 0.9, 0], [0.12, 1, 1], [0.4, 0.86, 2], [0.68, 0.58, 3], [0.9, 0.24, 4]];
const WAD_SMOOTH = 3;

function buildModel(spec, { variant, state, damage = null, sizes: given = {}, picks: chosen = {}, switches: flipped = {}, tints = {}, step = 0, skip = [] }) {
  const facts = spec.facts;
  const detail = damage ? {} : detailAt(ladder, step, skip);   // a damaged bag is built as it is
  const r = resolve(facts, variant, given, { picks: chosen, switches: flipped });
  const s = r.sizes, words = r.picks;
  state = state ?? r.states[0];
  let kind = String(state).split(",")[0].trim();   // a state is named by its words before the first comma
  const pickOf = (name) => words[name] ?? optionsFor(facts, variant, name)[0];   // a pick's default is its first option (template)
  const named = [];   // nothing here asks a variant's name: the two differ only by sizes
  const cls = spec.classes[variant]?.class ?? "small";
  const sides = spec.shared.classTable[cls].sides;   // small: [10, 16, built at 12]
  const n0 = sides[2] ?? sides[0], n = detail.sides === "lowest" ? sides[0] : detail.sides === "top" ? sides[1] : n0;
  // The spec's Goes together: torn, flattened and shredded go on the opened and empty bags only; a tear lets the air out of a
  // sealed bag, which makes it an opened bag. The runner damages only the first state, so a sealed bag takes them as opened.
  let notBuilt = null;
  if (kind === "sealed" && ["torn", "flattened", "shredded"].includes(damage)) { notBuilt = `${damage}: not on a sealed bag (the spec); built on the opened bag`; kind = "opened"; }
  const lay = layout(s), tint = tintsOf(facts, variant, words, tints);
  const ctx = { s, n, n0, lay, detail, damage };
  let model;
  if (damage === "flattened") model = flatBag(ctx, kind);
  else if (kind === "empty") model = wadBag(ctx);
  else if (kind === "opened") model = openedBag(ctx);
  else model = sealedBag(ctx);
  if (damage === "melted") melt(model, s);   // the spec: melted goes on every state

  // ---------- Pivot: the base's middle (map part 3), the outline's box centred on x and z ----------
  const all = model.parts.flatMap((p) => p.geos);
  const bb = new THREE.Box3();
  for (const g of all) { g.computeBoundingBox(); bb.union(g.boundingBox); }
  const off = V((bb.min.x + bb.max.x) / 2, bb.min.y, (bb.min.z + bb.max.z) / 2);
  for (const g of all) g.translate(-off.x, -off.y, -off.z);
  for (const m of model.marks) m[1].sub(off);

  // ---------- Texture and material ----------
  const finishWord = pickOf("finish");
  const texSize = spec.shared.classTable[cls].texture;
  const tex = textures(texSize, { ...tint.colors, bagWord: tint.words.bag, insideWord: tint.words.inside, finish: finishWord, lay,
    fade: damage === "shredded", creases: damage === "flattened" ? (kind === "empty" ? "net" : "few") : null });
  // One material. The builder notes: thin film is drawn from both sides; where its two faces differ they are two faces back to back.
  // guess 11: the finish and the silver inside live in one map of how rough and how metal each spot is (map part 6, texture fields).
  const mat = new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.normal, roughnessMap: tex.orm, metalnessMap: tex.orm, roughness: 1, metalness: 1, side: THREE.DoubleSide, name: r.material });
  const group = new THREE.Group();
  group.name = "chip bag";
  finish(all);
  for (const p of model.parts) {
    if (!p.geos.length) continue;
    const m = new THREE.Mesh(merge(p.geos), mat);
    m.name = p.name;
    Object.assign(m.userData, p.data || {});
    group.add(m);
  }
  for (const [name, p, on] of model.marks) group.add(marker(name, [p.x, p.y, p.z], on));
  // The front (map part 3): a lying bag with its print up turns its long side to the front, so the front point is where the
  // body's front half crosses x = 0 nearest +Z, the middle of the +Z side.
  const body = model.parts.find((p) => p.name === "body").geos;
  const frontUV = frontPoint(body, (u, v) => inRect(lay.halves[0], u, v) && v > lerp(lay.halves[0][1], lay.halves[0][3], lay.sigma) && v < lerp(lay.halves[0][1], lay.halves[0][3], 1 - lay.sigma));
  return { group, canvas: tex.canvas, normalCanvas: tex.normalCanvas, ormCanvas: tex.ormCanvas, texSize, named, material: r.material, sizes: damage ? {} : model.sizes, state: kind,
    sides: n, finish: finishWord, frontUV, frontMesh: "body", notBuilt, info: model.info ?? null };
}

// ---------- Sealed: the puffed pouch ----------
// The spec: lying on its back, print up, top seal at +X. The recipe's puffed pouch: taut, nearly the same top and bottom, pressed
// flat over about a third of its footprint; the seals keep the flat width while the middle draws in to the filled width. Each
// seal is a flat fin one strip of faces deep (the recipe, Crimped), its ridges in the normal map.
function sealedBag({ s, n, n0, lay, detail, damage }) {
  const Lf = mm(s["filled length"]), Wf = mm(s["filled width"]), Hf = mm(s["filled height"]), W = mm(s["flat width"]), sh = mm(s["seal height"]);
  const Lb = Lf - 2 * sh, yf = Hf / 2;   // guess 5: the side folds and the seals sit at half the filled height
  const lens = lensOf(Wf, Hf).f;
  const lensB = (u) => (Math.abs(u) <= 1 / 3 + 1e-9 ? 1 : lens((Math.abs(u) - 1 / 3) / (2 / 3)));
  let T = SEALED_T.slice();
  if (detail.fewerRings) T = T.filter((t) => !SEALED_SMOOTH.includes(t));
  if (detail.moreRings) T = [...T, ...SEALED_MORE].sort((a, b) => a - b);
  // guess 1: the bottom points nearest the middle move to a third of the half width out, so the bottom lies flat over a third
  // across (the recipe's ground patch) at any side count
  const bottomJ = [...Array(n).keys()].filter((j) => Math.sin((2 * Math.PI * j) / n) < -1e-9);
  const minU = Math.min(...bottomJ.map((j) => Math.abs(Math.cos((2 * Math.PI * j) / n))).filter((u) => u > 1e-6));
  const snap = new Set(bottomJ.filter((j) => Math.abs(Math.abs(Math.cos((2 * Math.PI * j) / n)) - minU) < 1e-6));
  const ringAt = (t) => {
    const at = Math.abs(t), a = Wf / 2 + (W / 2 - Wf / 2) * at * at, pt = pTop(at), pb = pBot(at), x = (t * Lb) / 2;
    return Array.from({ length: n }, (_, j) => {
      const th = (2 * Math.PI * j) / n, sn = Math.sin(th);
      let u = Math.cos(th);
      if (Math.abs(sn) < 1e-9) return V(x, yf, a * u);
      if (sn > 0) return V(x, yf + yf * pt * lens(u), a * u);
      if (snap.has(j)) u = Math.sign(u) / 3;
      return V(x, Math.max(0, yf - yf * pb * lensB(u)), a * u);
    });
  };
  const rings = T.map(ringAt);
  // Every side count keeps the filled height: at 10 sides no point sits on the top's middle, so the top is raised to reach it
  const top = Math.max(...rings.flat().map((p) => p.y));
  if (top < Hf - 1e-9) rings.flat().forEach((p) => { if (p.y > yf) p.y = yf + ((p.y - yf) * (Hf - yf)) / (top - yf); });

  // v along each half: the film's length from the bottom seal's tip, the seal bands at each end, the body between them by its
  // arc over the top's middle (slack spread evenly, the recipe)
  const vOf = filmV((t) => [(t * Lb) / 2, yf * (1 + pTop(t))], -1, 1, lay.sigma);
  const halfUV = (h, u, v) => rectUV(lay.halves[h], u, v);
  const geosBody = [0, 1].map((h) => halfLoft(rings, h, n, (hh, i, f) => halfUV(hh, 1 - f, vOf(T[i])), null, h ? "back" : "front"));
  // The seals: each a flat fin, its two faces the front and back halves' seal bands
  const fin = (end) => {
    const root = rings[end > 0 ? rings.length - 1 : 0], x = (end * Lf) / 2, geos = [];
    for (const h of [0, 1]) {
      const idx = halfIdx(h, n), dy = h ? -FACE / 2 : FACE / 2;
      const rows = [idx.map((j) => root[j % n].clone().add(V(0, dy, 0))), idx.map((j) => V(x, yf + dy, root[j % n].z))];
      const fr = fractions(rows[0]);
      const v0 = end > 0 ? 1 - lay.sigma : lay.sigma, v1 = end > 0 ? 1 : 0;
      const g = loft(rows, (i, k) => halfUV(h, 1 - fr[k], i ? v1 : v0));
      g.userData.smooth = `seal ${end} ${h}`;
      geos.push(g);
    }
    return geos;
  };
  const parts = [{ name: "body", geos: geosBody }, { name: "top seal", geos: fin(1) }, { name: "bottom seal", geos: fin(-1) }];
  // Printed fixed details leave markers (builder notes): the back seal down the middle of the back, the brand mark and the
  // food picture on the top, each at the middle of its band
  const xAtV = (v) => xOfV(vOf, (t) => (t * Lb) / 2, -1, 1, v);
  const marks = [["back seal", V(0, 0.0003, 0), "body"],
    ["brand mark", V(xAtV(0.675), yf * (1 + pTop(xAtV(0.675) / (Lb / 2))), 0), "body"],
    ["food picture", V(xAtV(0.3), yf * (1 + pTop(xAtV(0.3) / (Lb / 2))), 0), "body"]];
  const sizes = { "filled length": s["filled length"], "filled width": s["filled width"], "filled height": s["filled height"], "flat width": s["flat width"], "seal height": s["seal height"], "seal height (bottom seal)": s["seal height"] };
  const info = { "film over the top's middle, seal to seal (not in the spec)": +(arcLen((t) => [(t * Lb) / 2, yf * (1 + pTop(t))], -1, 1) * 1000).toFixed(1),
    "film between the seals: flat length less both seals (not in the spec)": +(s["flat length"] - 2 * s["seal height"]).toFixed(1) };
  return { parts, marks, sizes, info };
}

// ---------- Opened: the slump, with a mouth ----------
// The spec: the air gone, the chips pooled at the bottom seal's end, the body there about half the filled height and flatter
// toward the mouth. The mouth opens between the top seal's two lips, about half the filled height apart at the middle: the
// recipe's open mouth without the folded-down rim, a shallow dip printed with the silver inside and a darker floor.
// guess 7: the recipe's slump says the two other sizes are about 1.15 of the first lump's, never past the flat sizes. Lying, those
// are the length and width, so the opened bag is min(1.15 x filled, flat) long and wide: here both reach the flat sizes.
function openedBag({ s, n, n0, lay, detail, damage }) {
  const W = mm(s["flat width"]), FL = mm(s["flat length"]), sh = mm(s["seal height"]);
  const Lo = Math.min(1.15 * mm(s["filled length"]), FL), Wo = Math.min(1.15 * mm(s["filled width"]), W), Ho = 0.5 * mm(s["filled height"]);
  const Lb = Lo - 2 * sh, xj = -Lo / 2 + sh, xm = Lo / 2 - sh, yp = Ho / 2;
  let T = OPEN_T.slice();
  if (detail.fewerRings) T = T.filter((t) => !OPEN_SMOOTH.includes(t));
  if (detail.moreRings) T = [...T, ...OPEN_MORE].sort((a, b) => a - b);
  const topMid = (t) => (t < 0.1 ? lerp(yp, topShare(0.1) * Ho, t / 0.1) : topShare(t) * Ho);
  const botMid = (t) => (t < 0.1 ? lerp(yp, 0, t / 0.1) : 0);
  const foldY = (t) => botMid(t) + 0.15 * (topMid(t) - botMid(t));   // guess 4: the side folds sit low on a slack bag
  const ringAt = (t) => {
    const x = xj + t * Lb, top = topMid(t), bot = botMid(t), yf = foldY(t);
    return Array.from({ length: n }, (_, j) => {
      const th = (2 * Math.PI * j) / n, sn = Math.sin(th), u = Math.cos(th);
      if (Math.abs(sn) < 1e-9) return V(x, yf, (Wo / 2) * u);
      if (sn > 0) return V(x, yf + (top - yf) * lensO(u), (Wo / 2) * u);
      return V(x, bot + (yf - bot) * clamp((Math.abs(u) - 0.7) / 0.3, 0, 1), (Wo / 2) * u);
    });
  };
  const rings = T.map(ringAt), R = rings.length;
  const vOf = filmV((t) => [xj + t * Lb, topMid(t)], 0, 1, lay.sigma);
  const halfUV = (h, u, v) => rectUV(lay.halves[h], u, v);

  // ---------- Damage cuts on the body ----------
  // guess 15: torn splits the top film down from the top seal's +Z corner, along the +Z fold, over the last two bands, two columns
  // of faces wide; its flaps curl out to show the silver inside. guess 16: shredded cracks out a third of the top faces and a
  // quarter of the bottom ones between the seals, in a diagonal pattern along the creases; the seals stay.
  const torn = damage === "torn", shred = damage === "shredded";
  const tornCols = [0, 1];
  const cut = torn ? (h, i, j) => h === 0 && i >= R - 3 && tornCols.includes(j)
    : shred ? (h, i, j) => i >= 1 && i <= R - 3 && (h === 0 ? (i + j) % 3 === 1 : (i + j) % 4 === 2) : null;
  const body = [0, 1].map((h) => halfLoft(rings, h, n, (hh, i, f) => halfUV(hh, 1 - f, vOf(T[i])), cut, h ? "back" : "front"));
  const parts = [{ name: "body", geos: body }];

  // The bottom seal: a flat fin from the pinch, level (guess 5)
  {
    const root = rings[0], geos = [];
    for (const h of [0, 1]) {
      const idx = halfIdx(h, n), dy = h ? -FACE / 2 : FACE / 2;
      const rows = [idx.map((j) => root[j % n].clone().add(V(0, dy, 0))), idx.map((j) => V(-Lo / 2, yp + dy, root[j % n].z))];
      const fr = fractions(rows[0]);
      const g = loft(rows, (i, k) => halfUV(h, 1 - fr[k], i ? 0 : lay.sigma));
      g.userData.smooth = `bottom seal ${h}`;
      geos.push(g);
    }
    parts.push({ name: "bottom seal", geos });
  }
  // The top seal pulled apart into two stiff lips (the recipe, Crimped). guess 8: each lip is the seal height long; the lower lip
  // lies on the ground; the upper lip rises from the mouth's top to half the filled height at its middle; they meet at the side
  // folds. Each lip is two faces: outside, its half's seal band; inside, silver.
  const mouth = rings[R - 1], top1 = topMid(1), yf1 = foldY(1);
  const lipGeos = [], lipInside = [];
  for (const h of [0, 1]) {
    const idx = halfIdx(h, n);
    const base = idx.map((j) => mouth[j % n]);
    const tip = base.map((p) => {
      const u = p.z / (Wo / 2), ty = h === 0 ? yf1 + (Ho - yf1) * lensO(u) : yf1 * (1 - lensO(u)), dy = ty - p.y;
      return V(xm + Math.sqrt(Math.max(0, sh * sh - dy * dy)), ty, p.z);
    });
    const fr = fractions(base);
    const out = loft([base, tip], (i, k) => halfUV(h, 1 - fr[k], i ? 1 : 1 - lay.sigma));
    const dIn = V(0, h ? FACE : -FACE, 0);
    const inn = loft([base.map((p) => p.clone().add(dIn)), tip.map((p) => p.clone().add(dIn))], (i, k) => rectUV(h ? SPOT.lipsLow : SPOT.lipsUp, fr[k], i));
    out.userData.smooth = `lip ${h}`; inn.userData.smooth = `lip in ${h}`;
    lipGeos.push(out); lipInside.push(inn);
  }
  parts.push({ name: "top seal", geos: lipGeos }, { name: "lips inside", geos: lipInside, data: { inside: true } });
  // The mouth: a shallow dip closing the opening, its wall the silver inside and its floor dark (the spec). guess 8: the dip goes
  // in 0.3 of the opened height to an inner ring at 0.7 of the opening, then 0.15 more to the floor's middle.
  {
    const c = mouth.reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(n);
    const dd = 0.3 * Ho, ringC = [...mouth, mouth[0]].map((p) => p.clone());
    const inner = ringC.map((p) => c.clone().add(p.clone().sub(c).multiplyScalar(0.7)).add(V(-dd, 0, 0)));
    const mid = Array.from({ length: n + 1 }, () => c.clone().add(V(-dd * 1.5, 0, 0)));
    const [cu, cv, cr] = SPOT.floor, k = n === n0 ? 1 : Math.cos(Math.PI / n0);   // step guess: another side count draws the floor inside the one as built
    const polar = (j, r) => { const th = (2 * Math.PI * (j % n)) / n; return [cu + Math.cos(th) * r, cv + Math.sin(th) * r]; };
    const geos = [];
    if (!detail.flatDip) {
      const wall = loft([ringC, inner], (i, j) => rectUV(SPOT.wall, j / n, i));
      wall.userData.smooth = "wall";
      geos.push(wall, loft([inner, mid], (i, j) => polar(j, i ? 0 : cr * k)));
    } else geos.push(loft([ringC, mid], (i, j) => polar(j, i ? 0 : cr * k)));
    parts.push({ name: "mouth", geos, data: { inside: true } });
  }

  // ---------- Damage pieces ----------
  if (torn) {
    // the gap shows the bottom film's silver inside; two flaps curl out, their silver face showing
    const a = R - 3, b = R - 1, j2 = tornCols.at(-1) + 1;
    const floorQ = [[rings[a][0], rings[a][j2]], [rings[b][0], rings[b][j2]]].map((row) => row.map((p) => V(p.x, botMid(1) + mm(0.6), p.z)));
    parts[0].geos.push(loft(floorQ, (i, k) => rectUV(SPOT.brokenSilver, k, i)));
    const A = rings[a][j2], B = rings[b][j2], up = V(0, mm(4), mm(-14));
    parts[0].geos.push(...twoFaced([[A, B], [A.clone().add(up), B.clone().add(up).add(V(mm(-3), mm(2), 0))]], (i, k) => halfUV(0, 1 - 0.1, vOf(T[k ? b : a])), (i, k) => rectUV(SPOT.brokenSilver, k, 0.5 + 0.5 * i), V(0, FACE, 0)));
    const C = rings[a][0], D = rings[b][0], out = V(0, -mm(6), mm(9));
    parts[0].geos.push(...twoFaced([[C, D], [C.clone().add(out), D.clone().add(out).add(V(mm(4), mm(-2), mm(3)))]], (i, k) => halfUV(0, 1, vOf(T[k ? b : a])), (i, k) => rectUV(SPOT.brokenSilver, k, 0.5 * i), V(0, 0, FACE)));
  }
  if (shred) parts[0].geos.push(...insideBehind(rings, n, cut, 0.8), ...flakes(Lo, Wo, lay, 5));

  const xAtV = (v) => xOfV(vOf, (t) => xj + t * Lb, 0, 1, v);
  const marks = [["back seal", V(xAtV(0.5), 0.0003, 0), "body"], ["brand mark", V(xAtV(0.675), Ho, 0), "body"], ["food picture", V(xAtV(0.3), Ho * 0.7, 0), "body"]];
  const sizes = {
    "opened length (1.15 of the filled length, at most the flat length)": Lo * 1000, "opened width (1.15 of the filled width, at most the flat width)": Wo * 1000,
    "opened height (half the filled height)": Ho * 1000, "lips apart at the middle (half the filled height)": Ho * 1000, "seal height (bottom seal)": s["seal height"],
  };
  const info = { "film over the top's middle, seal to seal (not in the spec)": +(arcLen((t) => [xj + t * Lb, topMid(t)], 0, 1) * 1000).toFixed(1),
    "film between the seals: flat length less both seals (not in the spec)": +(s["flat length"] - 2 * s["seal height"]).toFixed(1) };
  return { parts, marks, sizes, info };
}

// ---------- Empty: the wad ----------
// The spec: a loose wad, about 0.55 of the flat width across, 0.45 of the flat length long and 0.4 of the flat width high; stiff
// film, so its creases are sharp and few, silver showing where they open; one seal pokes out as a flat fin. Lying, its long side
// faces +Z (map part 3), so the wad's length runs along x. guess 6: the shopping bag's heap of rings, each point pushed in or out
// in turn for sharp creases; two flaps folded open show the silver inside; guess 21: the top seal pokes out at +X, tilted up 20 degrees,
// half the flat width of it showing (the rest crumpled into the wad).
function wadBag({ s, n, lay, detail, damage }) {
  const FL = mm(s["flat length"]), W = mm(s["flat width"]), sh = mm(s["seal height"]);
  const Lw = 0.45 * FL, Ww = 0.55 * W, Hw = 0.4 * W;
  let prof = WAD.map((x) => [...x]);
  if (detail.fewerRings) prof = prof.filter((x) => x[2] !== WAD_SMOOTH);
  if (detail.moreRings) prof.splice(1, 0, [0.26, 0.95, 1.5]);
  // jitter from each ring's id and point, so an added or dropped ring leaves the others where they were
  const jit = (id, j, k) => { const x = Math.sin(id * 91.7 + j * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const th = (j) => ((-90 + (j * 360) / n) * Math.PI) / 180;   // j = 0 faces -X, n/4 the front (+Z), n/2 faces +X
  const last = prof.at(-1)[2];
  const rings = prof.map(([t, r, id]) => Array.from({ length: n }, (_, j) => {
    const p = V(((r * Lw) / 2) * Math.sign(Math.sin(th(j))) * Math.abs(Math.sin(th(j))) ** (2 / 2.4), t * Hw, ((r * Ww) / 2) * Math.sign(Math.cos(th(j))) * Math.abs(Math.cos(th(j))) ** (2 / 2.4));
    if (id === 0) return p;
    const k = 1 + (j % 2 ? 1 : -1) * (Math.floor(id) % 2 ? 1 : -1) * (0.1 + 0.08 * jit(id, j, 1));
    return V(p.x * k - t * Lw * 0.1, p.y + Hw * 0.08 * (jit(id, j, 2) - 0.5) * 2 * (id !== last ? 1 : 0.3), p.z * k);
  }));
  const peak = rings.at(-1).reduce((q, p) => q.add(p), V(0, 0, 0)).divideScalar(n);
  peak.y = Hw; peak.x -= Lw * 0.04;
  rings.push(Array.from({ length: n }, () => peak.clone()));
  // fit the heap to the wad's sizes exactly
  const pts = rings.flat(), ext = (k) => [Math.min(...pts.map((p) => p[k])), Math.max(...pts.map((p) => p[k]))];
  const [x0, x1] = ext("x"), [z0, z1] = ext("z"), [, y1] = ext("y");
  pts.forEach((p) => { p.x = ((p.x - x0) / (x1 - x0) - 0.5) * Lw; p.z = ((p.z - z0) / (z1 - z0) - 0.5) * Ww; p.y = Math.max(0, p.y) * (Hw / y1); });
  rings[0].forEach((p) => (p.y = 0));
  const R = rings.length, hub = R - 1;
  const tOf = [...prof.map((x) => x[0]), 1], idOf = prof.map((x) => x[2]);   // each ring's height share, the peak 1
  const vRow = tOf.map((t) => lay.sigma + t * (1 - 2 * lay.sigma));
  const halfUV = (h, u, v) => rectUV(lay.halves[h], u, v);
  // Damage cuts. guess 17: torn splits the front over the +X end's lowest band, by the fin's root; shredded cracks every third
  // face of the two middle bands.
  const colsIn = (a0, a1) => [...Array(n / 2).keys()].filter((j) => { const t0 = (th(j) * 180) / Math.PI, t1 = (th(j + 1) * 180) / Math.PI; return t0 >= a0 - 1e-6 && t1 <= a1 + 1e-6; });
  const tornCols = colsIn(30, 90);
  const cut = damage === "torn" ? (h, i, j) => h === 0 && i === 1 && tornCols.includes(j)
    : damage === "shredded" ? (h, i, j) => i >= 1 && i <= 2 && (i + j) % 3 === 1 : null;   // damage builds at step 0, so ring indices are fixed
  const body = [0, 1].map((h) => halfLoft(rings, h, n, (hh, i, f) => halfUV(hh, i === hub ? 0.5 : f, vRow[i]), cut, "film"));
  const parts = [{ name: "body", geos: body }];
  // Two flaps folded open, their silver inside up: one over the front left, one over the front right, higher up
  const center = V(0, 0, 0), flapGeos = [];
  for (const [id, j0, len, uSpot] of [[2, Math.max(1, Math.round(n / 6)), 0.3, 0], [idOf.includes(3) ? 3 : 4, Math.round(n / 3), 0.25, 0.5]]) {
    const ri = idOf.indexOf(id);
    const A = rings[ri][j0], B = rings[ri][(j0 + 1) % n], mid = A.clone().add(B).multiplyScalar(0.5);
    const outv = V(mid.x - center.x, 0, mid.z - center.z).normalize().multiplyScalar(len * Hw).add(V(0, -0.15 * Hw, 0));
    const rows = [[A.clone().add(V(0, mm(0.5), 0)), B.clone().add(V(0, mm(0.5), 0))], [A.clone().add(outv), B.clone().add(outv)]];
    flapGeos.push(...twoFaced(rows, (i, k) => halfUV(0, clamp((j0 + k) / (n / 2), 0, 1), vRow[ri]), (i, k) => rectUV(SPOT.folds, uSpot + 0.5 * k, i), V(0, FACE, 0)));   // the silver face on top, folded open
  }
  parts.push({ name: "flap", geos: flapGeos, data: { inside: true } });
  // The top seal poking out at +X
  const xr = Math.max(...rings[idOf.indexOf(1)].map((p) => p.x)) - mm(3), yr = 0.45 * Hw, k = 4, a = (20 * Math.PI) / 180;
  const root = Array.from({ length: k + 1 }, (_, i) => V(xr, yr, lerp(W / 4, -W / 4, i / k)));
  const tip = root.map((p) => p.clone().add(V(sh * Math.cos(a), sh * Math.sin(a), 0)));
  const finGeos = [];
  for (const h of [0, 1]) {
    const d = V(0, h ? -FACE / 2 : FACE / 2, 0);
    const g = loft([root.map((p) => p.clone().add(d)), tip.map((p) => p.clone().add(d))], (i, kk) => halfUV(h, h ? 0.75 - 0.5 * (kk / k) : 0.75 - 0.5 * (kk / k), i ? 1 : 1 - lay.sigma));
    g.userData.smooth = `fin ${h}`;
    finGeos.push(g);
  }
  parts.push({ name: "top seal", geos: finGeos });
  if (damage === "torn") {
    const i0 = 1, i1 = 2, j0 = tornCols[0], j1 = tornCols.at(-1) + 1;
    const floorQ = [rings[i0], rings[i1]].map((rg) => [rg[j0], rg[j1]].map((p) => p.clone().multiply(V(0.8, 0.8, 0.8))));
    parts[0].geos.push(loft(floorQ, (i, kk) => rectUV(SPOT.brokenSilver, kk, i)));
    const A = rings[i1][j0], B = rings[i1][j1], out = V(mm(6), -0.25 * Hw, mm(10));
    parts[0].geos.push(...twoFaced([[A, B], [A.clone().add(out), B.clone().add(out)]], (i, kk) => halfUV(0, (j0 + kk * (j1 - j0)) / (n / 2), vRow[i0]), (i, kk) => rectUV(SPOT.brokenSilver, kk, i), V(0, 0, FACE)));
  }
  if (damage === "shredded") parts[0].geos.push(...insideBehind(rings.slice(0, -1), n, cut, 0.85, "wad"), ...flakes(Lw, Ww, lay, 4));
  const marks = [["back seal", V(0, Hw * 0.5, -Ww / 2), "body"], ["brand mark", V(0, Hw * 0.8, Ww * 0.2), "body"], ["food picture", V(0, Hw * 0.35, Ww * 0.45), "body"]];
  const sizes = { "wad length (0.45 of the flat length)": s["flat length"] * 0.45, "wad width (0.55 of the flat width)": s["flat width"] * 0.55, "wad height (0.4 of the flat width)": s["flat width"] * 0.4 };
  return { parts, marks, sizes };
}

// ---------- Flattened ----------
// The spec: on the opened and empty bags, the bag lies at its flat sizes, a few millimeters high, creased in a few straight
// folds, with the crease lines from Wear. guess 18: 4 mm high at its folds, 1 mm at its edges; three straight folds (two across,
// one along); the opened bag's upper lip lifted 3 mm off the lower one, its silver inside showing.
function flatBag({ s, lay }, kind) {
  const FL = mm(s["flat length"]), W = mm(s["flat width"]), sh = mm(s["seal height"]);
  const xs = [-FL / 2, -FL / 2 + sh, -0.12 * FL, 0.2 * FL, FL / 2 - sh, FL / 2], zs = [-W / 2, -0.15 * W, 0.2 * W, W / 2];
  const ridge = { x: { 2: mm(4), 3: mm(2) }, z: { 1: mm(3.5), 2: mm(1.5) } };
  const yTop = (i, k) => {
    if (i === 0 || k === 0 || k === zs.length - 1) return mm(1);
    if (i === xs.length - 1) return kind === "opened" ? mm(3) : mm(1);
    return Math.max(ridge.x[i] ?? mm(2.5), ridge.z[k] ?? mm(2.5));
  };
  const halfUV = (h, u, v) => rectUV(lay.halves[h], u, v);
  const top = xs.map((x, i) => zs.map((z, k) => V(x, yTop(i, k), z)));
  const bottom = xs.map((x, i) => zs.map((z, k) => V(x, i === 0 || i === xs.length - 1 || k === 0 || k === zs.length - 1 ? mm(1) : 0, z)));
  const vX = (x) => (x + FL / 2) / FL;
  const parts = [{ name: "body", geos: [loft(top, (i, k) => halfUV(0, (zs[k] + W / 2) / W, vX(xs[i]))), loft(bottom, (i, k) => halfUV(1, (W / 2 - zs[k]) / W, vX(xs[i])))] }];
  if (kind === "opened") {   // the lips' silver insides, between the lifted top lip and the lower one
    const n = xs.length;
    const up = [top[n - 2], top[n - 1]].map((row) => row.map((p) => p.clone().add(V(0, -FACE, 0))));
    const low = [bottom[n - 2], bottom[n - 1]].map((row) => row.map((p) => p.clone().add(V(0, FACE, 0))));
    parts.push({ name: "lips inside", geos: [loft(up, (i, k) => rectUV(SPOT.lipsUp, k / (zs.length - 1), i)), loft(low, (i, k) => rectUV(SPOT.lipsLow, k / (zs.length - 1), i))], data: { inside: true } });
  }
  const marks = [["back seal", V(0, 0, 0), "body"], ["brand mark", V(0.175 * FL, mm(3), 0), "body"], ["food picture", V(-0.2 * FL, mm(3), 0), "body"]];
  return { parts, marks, sizes: {} };
}

// ---------- Melted ----------
// The spec: this film shrinks in heat rather than slumping. The bag draws up to about a third of its flat size, thick, stiff and
// curled at the edges, its print still showing, shrunk. guess 19: a third of the flat length and width; the height half the
// state's own; the edges curled up by a quarter of the shrunk width toward the rim; a sealed bag's burst back seal isn't shown.
function melt(model, s) {
  const geos = model.parts.flatMap((p) => p.geos), b = new THREE.Box3();
  for (const g of geos) { g.computeBoundingBox(); b.union(g.boundingBox); }
  const c = b.getCenter(V(0, 0, 0)), L = mm(s["flat length"]) / 3, W = mm(s["flat width"]) / 3;
  const sx = L / (b.max.x - b.min.x), sz = W / (b.max.z - b.min.z);
  const f = (p) => {
    const nx = (p.x - c.x) / ((b.max.x - b.min.x) / 2), nz = (p.z - c.z) / ((b.max.z - b.min.z) / 2), r = Math.min(1, Math.max(Math.abs(nx), Math.abs(nz)));
    const wob = Math.sin(3 * Math.atan2(nx, nz) + 1) * 0.5 + 0.5;
    return V(c.x + (p.x - c.x) * sx, (p.y - b.min.y) * 0.5 + W * 0.25 * r ** 3 * (0.6 + 0.4 * wob), c.z + (p.z - c.z) * sz);
  };
  for (const g of geos) {
    const p = g.attributes.position, v = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const w = f(v); p.setXYZ(i, w.x, w.y, w.z); }
    p.needsUpdate = true;
  }
  for (const m of model.marks) m[1].copy(f(m[1]));
}

// ---------- Shared damage pieces ----------
// What shows through a hole: the far wall's silver inside, a face a little inside the film behind each cut face, on the broken spot
function insideBehind(rings, n, cut, k, kind = "lying") {
  const c = rings.flat().reduce((a, p) => a.add(p), V(0, 0, 0)).divideScalar(rings.flat().length);
  const inner = rings.map((rg) => rg.map((p) => (kind === "wad" ? V(p.x * k, p.y * k, p.z * k) : V(p.x, c.y + (p.y - c.y) * k, p.z * k))));
  return [0, 1].map((h) => halfLoft(inner, h, n, (hh, i, f) => rectUV(SPOT.brokenSilver, f, i / (rings.length - 1)), (hh, i, j) => !cut(hh, i, j), "inside"));
}
// guess 16: a few stiff flakes cracked off, lying on the ground in front, printed side up
function flakes(L, W, lay, count) {
  let seed = 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), out = [];
  for (let i = 0; i < count; i++) {
    const x = (rnd() - 0.5) * L, z = W / 2 + mm(6) + rnd() * mm(22), a = rnd() * Math.PI, w = mm(6 + rnd() * 6), d = mm(4 + rnd() * 4);
    const ca = Math.cos(a), sa = Math.sin(a), P = (px, pz) => V(x + px * ca - pz * sa, mm(0.4), z + px * sa + pz * ca);
    const u0 = 0.25 + 0.5 * rnd(), v0 = 0.25 + 0.4 * rnd();
    out.push(loft([[P(-w / 2, -d / 2), P(w / 2, -d / 2)], [P(-w / 2 * 0.7, d / 2), P(w / 2, d / 2 * 0.6)]], (r, k) => rectUV(lay.halves[0], u0 + 0.04 * k, v0 + 0.03 * r)));
  }
  return out;
}

// ---------- Film along the length ----------
// The arc length of a profile (x, y) = prof(t), t from a to b, densely sampled
function arcLen(prof, a, b, N = 400) {
  let len = 0, prev = prof(a);
  for (let k = 1; k <= N; k++) { const p = prof(a + ((b - a) * k) / N); len += Math.hypot(p[0] - prev[0], p[1] - prev[1]); prev = p; }
  return len;
}
// v at each t: the seal band, then the body by its film, then the other seal band. Densely sampled so a dropped or added ring
// doesn't move the others' v.
function filmV(prof, a, b, sigma, N = 400) {
  const ts = [], cum = [0];
  let prev = prof(a);
  for (let k = 0; k <= N; k++) { const t = a + ((b - a) * k) / N, p = prof(t); ts.push(t); if (k) cum.push(cum[k - 1] + Math.hypot(p[0] - prev[0], p[1] - prev[1])); prev = p; }
  const total = cum.at(-1);
  return (t) => { const f = clamp(((t - a) / (b - a)) * N, 0, N), k = Math.min(N - 1, Math.floor(f)), c = lerp(cum[k], cum[k + 1], f - k); return sigma + (1 - 2 * sigma) * (c / total); };
}
function xOfV(vOf, xOf, a, b, v) {
  let lo = a, hi = b;
  for (let it = 0; it < 50; it++) { const m = (lo + hi) / 2; if (vOf(m) < v) lo = m; else hi = m; }
  return xOf((lo + hi) / 2);
}

// ---------- Mesh helpers ----------
const halfIdx = (h, n) => Array.from({ length: n / 2 + 1 }, (_, k) => (h * n) / 2 + k);   // h = 0: j from 0 to n/2; h = 1: n/2 to n
function fractions(row) {
  const len = [0];
  for (let k = 1; k < row.length; k++) len.push(len[k - 1] + row[k].distanceTo(row[k - 1]));
  return len.map((l) => (len.at(-1) > 1e-12 ? l / len.at(-1) : 0));
}
// A loft through a closed ring's half. u runs along each row by its own length, so every side count fills the same spot of the
// sheet; a row of one point repeated (a hub) takes the fractions of the row before it. `skip(h, row, j)` leaves faces out.
function halfLoft(rings, h, n, uv, skip, smooth) {
  const idx = halfIdx(h, n), rows = rings.map((rg) => idx.map((j) => rg[j % n]));
  const fr = rows.map(fractions);
  fr.forEach((f, i) => { if (f.every((x) => x === 0) && i > 0) fr[i] = fr[i - 1]; });
  const g = loft(rows, (i, k) => uv(h, i, fr[i][k]), skip ? (i, k) => skip(h, i, idx[k] % n) : null);
  g.userData.smooth = smooth;
  return g;
}
// Two faces back to back: the outside on its half, the inside (silver) `off` away
function twoFaced(rows, uvOut, uvIn, off) {
  const a = loft(rows, uvOut), b = loft(rows.map((r) => r.map((p) => p.clone().add(off))), uvIn);
  return [a, b];
}
// Joins rows of points into faces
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
// The texture point on the body's front half where it crosses x = 0 nearest +Z (after the pivot is set)
function frontPoint(geos, ok) {
  let best = null;
  const take = (z, u, v) => { if (ok(u, v) && (!best || z > best.z + 1e-9)) best = { z, uv: [u, v] }; };
  for (const g of geos) {
    const p = g.attributes.position, t = g.attributes.uv, ix = g.index.array;
    for (let q = 0; q < ix.length; q += 3) for (let e = 0; e < 3; e++) {
      const a = ix[q + e], b = ix[q + ((e + 1) % 3)], xa = p.getX(a), xb = p.getX(b);
      if (Math.abs(xa) < 1e-9) take(p.getZ(a), t.getX(a), t.getY(a));
      if (xa * xb < 0) { const f = xa / (xa - xb); take(lerp(p.getZ(a), p.getZ(b), f), lerp(t.getX(a), t.getX(b), f), lerp(t.getY(a), t.getY(b), f)); }
    }
  }
  return best ? best.uv : [0.5, 0.5];
}

// ---------- Texture ----------
const cache = new Map();
function textures(size, opts) {
  const key = JSON.stringify([size, opts]);
  if (!cache.has(key)) {
    const color = canvasTexture(size, (ctx, n) => paint(ctx, n, opts));
    const height = canvasTexture(size, (ctx, n) => heights(ctx, n, opts));
    const orm = canvasTexture(size, (ctx, n) => shine(ctx, n, opts));
    orm.texture.colorSpace = THREE.NoColorSpace;
    const normalCanvas = normals(soften(height.canvas, 0.5), 4);
    const normal = new THREE.CanvasTexture(normalCanvas);
    normal.anisotropy = 4;
    cache.set(key, { map: color.texture, canvas: color.canvas, normal, normalCanvas, orm: orm.texture, ormCanvas: orm.canvas });
  }
  return cache.get(key);
}
const shade = (hex, f) => "#" + [1, 3, 5].map((i) => clamp(Math.round(parseInt(hex.slice(i, i + 2), 16) * f), 0, 255).toString(16).padStart(2, "0")).join("");
const mix = (hex, to, t) => "#" + [1, 3, 5].map((i) => Math.round(lerp(parseInt(hex.slice(i, i + 2), 16), parseInt(to.slice(i, i + 2), 16), t)).toString(16).padStart(2, "0")).join("");

function paint(ctx, n, { bag, print, inside, lay, fade, creases }) {
  const rect = ([u0, v0, u1, v1], c) => { ctx.fillStyle = c; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  const ground = fade ? mix(bag, "#c8d4e4", 0.45) : bag;   // the spec, Wear: sun fades the print toward pale and bluish, the ground first
  rect([0, 0, 1, 1], ground);
  // The film's inside: silver (or white), with soft streaks
  const [i0, j0, i1, j1] = SPOT.inside;
  rect(SPOT.inside, inside);
  ctx.fillStyle = shade(inside, 0.86);
  for (let k = 0; k < 9; k++) ctx.fillRect((i0 + ((i1 - i0) * (k + 0.3)) / 9) * n, j0 * n, 0.012 * n, (j1 - j0) * n);
  // The mouth's floor, dark, and the spot for broken edges: the far wall's silver, then dark, with a pale torn edge
  const [cu, cv, cr] = SPOT.floor, gr = ctx.createRadialGradient(cu * n, cv * n, 0, cu * n, cv * n, (cr + 0.004) * n);
  gr.addColorStop(0, "#130f0b"); gr.addColorStop(0.7, "#241a12"); gr.addColorStop(1, shade(inside, 0.5));
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(cu * n, cv * n, (cr + 0.004) * n, 0, 7); ctx.fill();
  rect(SPOT.broken, "#121212"); rect(SPOT.brokenSilver, shade(inside, 0.92));
  ctx.fillStyle = mix(inside, "#ffffff", 0.4); ctx.fillRect(SPOT.brokenSilver[0] * n, SPOT.brokenSilver[1] * n, 0.015 * n, (SPOT.brokenSilver[3] - SPOT.brokenSilver[1]) * n);
  lay.halves.forEach(([u0, v0, u1, v1], h) => {
    const U = (f) => lerp(u0, u1, f), Vv = (f) => lerp(v0, v1, f), sg = lay.sigma;
    // the seals: the same ground, a shade darker, their tips scuffed toward silver (the spec, Wear)
    for (const [a, b] of [[0, sg], [1 - sg, 1]]) rect([U(0), Vv(a), U(1), Vv(b)], shade(ground, 0.88));
    for (const tipV of [0, 1 - 0.012]) rect([U(0), Vv(tipV), U(1), Vv(tipV + 0.012)], mix(ground, inside, 0.45));
    if (h === 0) {
      // the food picture (the spec): from 0.15 to 0.45 of the height and 0.2 to 0.8 of the width. guess 13: a heap of chips.
      let seed = 9; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let k = 0; k < 11; k++) {
        const x = U(0.24 + 0.52 * rnd()) * n, y = Vv(0.18 + 0.24 * rnd()) * n, rx = (u1 - u0) * n * (0.07 + 0.05 * rnd()), ry = rx * (0.55 + 0.3 * rnd());
        ctx.fillStyle = "#9b6224"; ctx.beginPath(); ctx.ellipse(x, y, rx + 1.5, ry + 1.5, rnd() * 3, 0, 7); ctx.fill();
        ctx.fillStyle = fade ? "#e2cf9a" : "#e7b448"; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rnd() * 3, 0, 7); ctx.fill();
      }
      // the brand mark (the spec): one ink, from 0.5 to 0.85 of the height and 0.1 to 0.9 of the width. guess 13: a made-up
      // "CHIPS" with a swoosh, as large as the band allows. It is laid out on the flat bag, top seal up.
      const px0 = U(0.1), px1 = U(0.9), py0 = Vv(0.5), py1 = Vv(0.85), wid = (px1 - px0) * n, hgt = (py1 - py0) * n;
      const ink = fade ? mix(print, "#dfe6ee", 0.35) : print;
      ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2, hgt * 0.07);
      ctx.beginPath(); ctx.ellipse(((px0 + px1) / 2) * n, ((py0 + py1) / 2) * n, wid / 2 - ctx.lineWidth, hgt / 2 - ctx.lineWidth, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = ink;
      const fs = Math.min(hgt * 0.5, wid / 3.4);
      ctx.font = `900 ${fs.toFixed(1)}px sans-serif`;
      upright(ctx, "CHIPS", ((px0 + px1) / 2) * n, ((py0 + py1) / 2) * n + fs * 0.08);
    }
    // the crease lines from Wear (the spec), on a flattened bag: a few straight folds, or a net when crumpled and smoothed out
    if (creases) {
      ctx.strokeStyle = mix(ground, "#ffffff", 0.55); ctx.lineWidth = 1;
      const lines = creases === "few" ? [[0, 0.38, 1, 0.38], [0, 0.7, 1, 0.7], [0.35, 0, 0.35, 1]] : [];
      if (creases === "net") { let seed = 21; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); for (let k = 0; k < 26; k++) { const a = [rnd(), rnd()], t = rnd() * Math.PI, l = 0.15 + 0.3 * rnd(); lines.push([a[0], a[1], a[0] + Math.cos(t) * l, a[1] + Math.sin(t) * l]); } }
      for (const [a, b, c, d] of lines) { ctx.beginPath(); ctx.moveTo(U(clamp(a, 0, 1)) * n, Vv(clamp(b, 0, 1)) * n); ctx.lineTo(U(clamp(c, 0, 1)) * n, Vv(clamp(d, 0, 1)) * n); ctx.stroke(); }
    }
  });
}

// Heights for the normal map: the crimped seals' fine ridges (the recipe), the back seal's fin folded flat down the middle of the
// back (the spec, "in the normal map"), and a few soft creases (the puffed bag has almost none). guess 14: ridges every 1.5 mm,
// running from the body to the tip.
function heights(ctx, n, { lay, insideWord }) {
  ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, n, n);
  lay.halves.forEach(([u0, v0, u1, v1], h) => {
    const U = (f) => lerp(u0, u1, f), Vv = (f) => lerp(v0, v1, f), sg = lay.sigma, px = (u1 - u0) * n;
    const step = Math.max(2, Math.round(px / 80));
    for (const [a, b] of [[0, sg], [1 - sg, 1]]) for (let x = U(0) * n; x < U(1) * n; x += step) { ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.fillRect(x, Vv(a) * n, Math.max(1, step / 2), (Vv(b) - Vv(a)) * n); }
    if (h === 1) {   // the back seal, about 10 mm wide of the flat width (the spec): raised, its edge sharp
      const half = 0.5 * (10 / 120) * 0.5;
      ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.fillRect(U(0.5 - half) * n, Vv(sg) * n, (U(0.5 + half) - U(0.5 - half)) * n * 2, (Vv(1 - sg) - Vv(sg)) * n);
      ctx.fillStyle = "rgba(0,0,0,0.5)"; ctx.fillRect(U(0.5 - half) * n - 1, Vv(sg) * n, 1.5, (Vv(1 - sg) - Vv(sg)) * n);
    }
    let seed = 13; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    ctx.lineWidth = 1;
    for (let k = 0; k < 10; k++) { const a = U(rnd()) * n, b = Vv(sg + rnd() * (1 - 2 * sg)) * n, t = rnd() * Math.PI, l = px * (0.05 + 0.1 * rnd()); ctx.strokeStyle = rnd() > 0.5 ? "rgba(255,255,255,0.35)" : "rgba(0,0,0,0.35)"; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a + Math.cos(t) * l, b + Math.sin(t) * l); ctx.stroke(); }
  });
  // the inside's crinkles, finer
  const [i0, j0, i1, j1] = SPOT.inside;
  let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 60; k++) { const a = lerp(i0, i1, rnd()) * n, b = lerp(j0, j1, rnd()) * n, t = rnd() * Math.PI, l = n * 0.02; ctx.strokeStyle = rnd() > 0.5 ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.4)"; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a + Math.cos(t) * l, b + Math.sin(t) * l); ctx.stroke(); }
}

// How rough (green) and how metal (blue) each spot is. guess 11: glossy film 0.22 rough, matte 0.62; the print isn't metal, but a
// silver ground color is; a silver inside is metal at 0.3 rough, a white one plain film; the floor and broken spot dull.
function shine(ctx, n, { finish, bagWord, insideWord, lay }) {
  const rough = finish === "matte" ? 0.62 : 0.22;
  const col = (r, m) => `rgb(255, ${Math.round(r * 255)}, ${Math.round(m * 255)})`;
  ctx.fillStyle = col(rough, bagWord === "silver" ? 0.8 : 0); ctx.fillRect(0, 0, n, n);
  const silver = insideWord !== "white";
  const rect = ([u0, v0, u1, v1], c) => { ctx.fillStyle = c; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  rect(SPOT.inside, silver ? col(0.3, 1) : col(0.55, 0));
  rect(SPOT.broken, col(0.9, 0)); rect(SPOT.brokenSilver, silver ? col(0.35, 1) : col(0.6, 0));
  const [cu, cv, cr] = SPOT.floor;
  ctx.fillStyle = col(0.9, 0); ctx.beginPath(); ctx.arc(cu * n, cv * n, (cr + 0.004) * n, 0, 7); ctx.fill();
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
// Sealed: the filled length tip to tip, the filled width across the waist at the middle (x = 0), the filled height, and each
// seal's width (the flat width) and depth along x (the seal height). Opened: the outline's length, width and height, and how far
// apart the lips' tips stand. Empty: the wad's box, the body only.
export function measure(model) {
  const { group } = model, out = {};
  const span = (P, k) => (Math.max(...P.map((p) => p[k])) - Math.min(...P.map((p) => p[k]))) * 1000;
  const of = (name) => points(group, (o) => o.name === name);
  if (model.state === "empty") {
    const body = of("body");
    out["wad length (0.45 of the flat length)"] = { value: span(body, "x"), part: "body" };
    out["wad width (0.55 of the flat width)"] = { value: span(body, "z"), part: "body" };
    out["wad height (0.4 of the flat width)"] = { value: Math.max(...body.map((p) => p.y)) * 1000, part: "body" };
    out["whole length, the seal out (not in the spec)"] = { value: +span(points(group), "x").toFixed(1) };
    return out;
  }
  const all = points(group);
  if (model.state === "opened") {
    out["opened length (1.15 of the filled length, at most the flat length)"] = { value: span(all, "x"), part: "body" };
    out["opened width (1.15 of the filled width, at most the flat width)"] = { value: span(all, "z"), part: "body" };
    out["opened height (half the filled height)"] = { value: Math.max(...all.map((p) => p.y)) * 1000, part: "body" };
    const lips = of("top seal");
    out["lips apart at the middle (half the filled height)"] = { value: span(lips, "y"), part: "top seal" };
    out["seal height (bottom seal)"] = { value: span(of("bottom seal"), "x"), part: "bottom seal" };
  } else {
    out["filled length"] = { value: span(all, "x"), part: "body" };
    out["filled width"] = { value: span(of("body").filter((p) => Math.abs(p.x) < 1e-6), "z"), part: "body" };
    out["filled height"] = { value: Math.max(...all.map((p) => p.y)) * 1000, part: "body" };
    const top = of("top seal");
    out["flat width"] = { value: span(top, "z"), part: "top seal" };
    out["seal height"] = { value: span(top, "x"), part: "top seal" };
    out["seal height (bottom seal)"] = { value: span(of("bottom seal"), "x"), part: "bottom seal" };
  }
  for (const [k, v] of Object.entries(model.info || {})) out[k] = { value: v };
  return out;
}

// Sizes that can't fit together, for the range tests: the soft lump recipe's rules for a puffed pouch sealed at both ends.
export function fits(spec, given) {
  const { sizes: s } = resolve(spec.facts, null, given);
  const problems = [];
  const W = s["flat width"], FL = s["flat length"], sh = s["seal height"], Lf = s["filled length"], Wf = s["filled width"], Hf = s["filled height"];
  // the recipe: a bag sealed at both ends needs a flat length of only about 1.3 of its flat width
  if (FL < 1.3 * W - 0.5) problems.push(`the flat length (${FL.toFixed(0)}) is under 1.3 of the flat width (${(1.3 * W).toFixed(0)})`);
  // the recipe: a puffed bag fits round its middle, its girth of twice the flat width covering the lens of its filled width and height
  const { R } = lensOf(Wf, Hf), lensGirth = 4 * R * Math.asin(Math.min(1, Wf / 2 / R));
  if (lensGirth > 2 * W + 0.5) problems.push(`the lens round the middle (${lensGirth.toFixed(0)} mm) needs more than twice the flat width (${(2 * W).toFixed(0)})`);
  // ... and along its length, the film between its seals covering the arc over its body (as built: the top's middle line)
  const Lb = Lf - 2 * sh;
  if (Lb <= 0) problems.push("the seals leave no body");
  else {
    const arc = arcLen((t) => [(t * Lb) / 2, (Hf / 2) * (1 + pTop(t))], -1, 1), film = FL - 2 * sh;
    if (arc > film + 0.5) problems.push(`the arc over the body (${arc.toFixed(1)} mm) needs more film than lies between the seals (${film.toFixed(1)})`);
  }
  return problems;
}

// guess 20: the crimped seals are the bag's own film and must-haves, not closures, so they count with the bag (no userData.closure).
// Named parts (builder notes): the body; the top and bottom seals (fixed details, each a modeled fin, the top one the opened bag's
// lips and the empty bag's fin); the mouth, a piece a state makes, named for what it is; the flaps and the lips' insides are the
// film they belong to. The back seal, brand mark and food picture are printed and leave markers.
const PART_OF = (name, o) => (o.userData.marker ? name : ({ body: "body", flap: "body", "top seal": "top seal", "lips inside": "top seal", "bottom seal": "bottom seal", mouth: "mouth" })[name] ?? name);

export function build(spec, options = {}) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
