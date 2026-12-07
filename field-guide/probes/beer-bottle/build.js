// Probe: beer bottle, fifth round. Builds every variant and state, the four closures, and all five damages from spec.json,
// and measures them back. Built only from the spec, the shared lists, the map's rules, the recipe page, and the bottle cap's
// spec, which this spec names for its crown cap. Each "guess N" is explained in report.md.
import { THREE, mm, resolve, spin, along, finish, points, canvasTexture, upright, nameParts, point, detailAt, smoother, curveAt } from "../tools/probe.js";

export const damages = ["snapped", "shattered", "chipped", "cracked", "shot"];   // every damage the block lists
export const brokenSpot = [0.8, 0.04, 0.86, 0.1];   // the layout's spot for broken edges, which the map lets damage use
export const showcase = ["longneck 12 oz", "stubby", "bomber 22 oz", "forty 40 oz", "belgian 750 ml"];   // single views of all five

// Triangle steps, in the shared lists' order. The 8 outer rings are named in the spec and the label rings hold label edges, so
// rule 2 drops none of them. Rule 1 and rule 3 would only touch the closures (cap, cork, wax), which take no steps of their own
// (shared lists, agreed 2026-12-06). The foot is already one bevel, between two named rings, so rule 5 can't take it to a hard edge. The labels'
// plain backs count as inside (agreed 2026-12-06), but each has only its two edge rings, so rule 4 has none of theirs to drop.
// Small objects take 10 to 16 sides and are built at 12 (shared lists, agreed 2026-12-06), so rule 6 takes the bottle to 10 and,
// going up, to 16 in one step. 16 passes the top on every bottle, so the tool skips it and still tries the smaller steps after it.
export const AS_BUILT_SIDES = 12;   // the shared lists: small objects are built at 12
export const ladder = {
  down: [
    { rule: 4, what: "the inside drops its shoulder middle ring, running straight from the body's top to the neck's base", set: { innerMid: false } },
    { rule: 6, what: "the bottle drops from 12 sides to 10, the small class's lowest", set: { sides: 10 } },
  ],
  up: [
    { rule: 6, what: "the bottle goes from 12 sides to 16, the small class's top", set: { sides: 16 } },
    { rule: 5, what: "the foot's round gets a ring at its middle", set: { roundFoot: true } },
    { rule: 2, what: "the shoulder's curve gets a ring each side of its middle", set: { smoothShoulder: true } },
  ],
};

// The crown cap is the bottle cap's own spec (the bottle's spec names it), read from that probe's spec.json.
const capSpec = await fetch(new URL("../bottle-cap/spec.json", import.meta.url)).then((r) => r.json()).catch(() => null);

const MID_UP = 0.5;  // guess 2: the shoulder's middle ring sits halfway up the shoulder
const BULGE = { "rounded": 0.8, "long and sloped": 0.55 };   // guess 2: how far out that ring sits, from neck base (0) to body (1)
// The spec: drips one side wide. guess 21: four drips (3 to 6), each on the side after the column given, a side apart,
// at a share of the drip length; the longest just right of the front.
const DRIPS = [[0, 0.6], [3, 0.8], [6, 1], [9, 0.45]];
const inset = ([u0, v0, u1, v1], by = 0.01) => [u0 + by, v0 + by, u1 - by, v1 - by];   // the small plain spots keep paint round their faces, so no gap bleeds in

// The profiles' rings, in mm. The spec lists them: foot's edge, body's bottom, body's top, shoulder's middle,
// neck's base, neck's top, lip's underside, lip's top.
// `curve` places the shoulder's middle ring by the recipe's step 2, for outline editing: out from a straight cone (0) to the
// body's radius (1), up from the body's top (0) to the neck's base (1). Left out, it sits where guess 2 puts it. A drag stops at
// about 0.8 out, or at guess 2's place when that is further out (the recipe, agreed 2026-12-06).
function profile(s, shoulder, curve) {
  const R = s["body diameter"] / 2, H = s.height, w = s["glass wall"], FOOT = s["foot radius"];   // the spec: the foot reaches this far up and in
  const bodyTop = s["body height"], neckBaseY = bodyTop + s["shoulder length"], lipY = H - s["finish height"];
  const rBase = s["neck base width"] / 2, rTop = s["neck top width"] / 2, rFin = s["finish diameter"] / 2;
  const mid = curveAt([R, bodyTop], [rBase, neckBaseY], curve, [rBase + (R - rBase) * BULGE[shoulder], bodyTop + s["shoulder length"] * MID_UP]);
  const [rMid, midY] = mid.at;   // stays between its neighbors' heights
  const wall = [[R - FOOT, 0], [R, FOOT], [R, bodyTop], [rMid, midY], [rBase, neckBaseY], [rTop, lipY]];   // guess 1: the foot's curve is one slanted band, smooth shaded
  const lip = [[rTop, lipY], [rFin, lipY], [rFin, H]];   // the spec: the lip's underside is a flat ledge out from the neck's top
  // guess 4: the inside is the same rings one wall in, measured sideways. The base is one wall thick, with the same round. The bore runs straight up through the lip.
  const inner = [[rTop - w, H], [rTop - w, lipY], [rBase - w, neckBaseY], [rMid - w, midY], [R - w, bodyTop], [R - w, w + FOOT], [R - w - FOOT, w]];
  return { R, H, w, FOOT, rBase, rTop, rFin, bodyTop, neckBaseY, midY, rMid, lipY, wall, lip, inner, curve: mid.curve };
}

// The radius of a profile at height y, on whichever segment crosses it.
function radiusAt(prof, y) {
  for (let i = 0; i < prof.length - 1; i++) {
    const [r0, y0] = prof[i], [r1, y1] = prof[i + 1];
    if ((y - y0) * (y - y1) <= 0 && y0 !== y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0);
  }
  return prof.at(-1)[0];
}

// A band from a fixed detail or switch phrase: "from 0.17 to 0.83 of the body height" gives [0.17, 0.83].
const bandOf = (phrase) => { const m = /from ([\d.]+) to ([\d.]+) of/.exec(phrase || ""); return m ? [+m[1], +m[2]] : null; };

// guess 9: the texture layout. Body label on the top part; foil, wax and their pieces below it; neck label, glass, lip, top
// and inside below them; base discs, cap, cork, the broken-edge spot and the labels' plain back along the bottom.
const LAYOUT = {
  label: [0, 0.56, 1, 1], foilNeck: [0, 0.5, 0.45, 0.555], foilCap: [0.45, 0.5, 0.6, 0.555], wax: [0.6, 0.5, 0.85, 0.555],
  neckLabel: [0, 0.42, 1, 0.49], wall: [0, 0.27, 1, 0.41], lip: [0, 0.23, 1, 0.26], top: [0, 0.205, 1, 0.22],
  inner: [0, 0.15, 1, 0.19], base: [0.07, 0.07, 0.065], innerBase: [0.21, 0.07, 0.065], capSide: [0.3, 0.01, 0.6, 0.065],
  corkSide: [0.3, 0.07, 0.6, 0.13], capTop: [0.72, 0.07, 0.055], broken: brokenSpot, back: [0.9, 0.01, 0.99, 0.13],
};

// The cap that fits a finish: the bottle cap's variant with the smallest inside diameter that goes over it, crimped.
function capFor(finishD) {
  if (!capSpec) return null;
  const fits = Object.keys(capSpec.facts.variants).map((v) => ({ v, s: resolve(capSpec.facts, v).sizes })).filter((c) => c.s["inside diameter"] >= finishD);
  fits.sort((a, b) => a.s["inside diameter"] - b.s["inside diameter"]);
  if (!fits.length) return null;
  const sheet = +(/about ([\d.]+) mm/.exec(capSpec.facts.shape["fixed details"].find((d) => d.startsWith("inner face")) || "")?.[1] ?? 0.2);
  const flutes = +(/(\d+) flutes/.exec(capSpec.facts.shape["fixed details"].find((d) => d.startsWith("fluted skirt")) || "")?.[1] ?? 21);
  return { variant: fits[0].v, ...fits[0].s, sheet, flutes };
}

// The crown cap's outside on the bottle: skirt's edge, skirt's top, top's edge, centre (its spec's 3 rings). The cap's spec, on a
// bottle: the height is its anchor, and the skirt's edge tucks in under the lip to the finish diameter.
// The cap's inside rests on the lip's top, so its outside top is one sheet above it.
function capProfile(cap, H, finishD) {
  const topY = H + cap.sheet, edgeY = topY - cap.height, rs = cap["shoulder radius"];
  return { topY, edgeY, side: [[finishD / 2, edgeY], [cap["skirt top diameter"] / 2, topY - rs], [cap["skirt top diameter"] / 2 - rs, topY]] };
}

// Tints, written like picks (format 7): the first is the default; a pick given replaces it.
const TINT = { brown: "#7a4a1c", green: "#2f6b34", clear: "#c9d6cf", white: "#efe9dc", gold: "#c9a23a", red: "#a3201b", "plain metal": "#b9bcbf" };
function tintsOf(facts, picks) {
  const out = {};
  for (const [zone, opts] of Object.entries(facts.tints || {})) { const word = picks[zone] ?? String(opts).split(/\s+or\s+|,\s*/)[0].trim(); out[zone] = TINT[word] ?? "#888888"; }
  return out;
}

function buildModel(spec, { variant, state = "sealed", damage = null, sizes: picks = {}, picks: chosen = {}, switches: flipped = {}, curves = {}, step = 0, skip = [] }) {
  const facts = spec.facts;
  const detail = damage ? {} : detailAt(ladder, step, skip);   // damaged builds stay as built
  const r = resolve(facts, variant, picks, { picks: chosen, switches: flipped }), s = r.sizes;
  const named = [];
  const cls = spec.classes[variant]?.class ?? "small";
  // One side count from foot to top (shared lists), 10 to 16 for a small object. A closure follows its object's side count, so
  // their edges meet (shared lists, agreed 2026-12-06, and the cap's spec): the cap, the foil over it and the wax take the
  // bottle's. The cork is the exception the spec allows: it sits in the bore and takes a tiny object's 8 (guess 32).
  const [loSides, hiSides] = [spec.shared.classTable[cls].sides[0], spec.shared.classTable[cls].sides.at(-1)];
  const sides = Math.min(Math.max(detail.sides ?? AS_BUILT_SIDES, loSides), hiSides), closureSides = sides;
  const shoulder = r.picks.shoulder;
  if (!shoulder) named.push(`${variant}: no shoulder pick in its block`);
  const p = profile(s, shoulder ?? "rounded", curves["shoulder middle"]), w = p.w, L = LAYOUT;
  const M = (pts) => pts.map(([rad, y]) => [mm(rad), mm(y)]);
  const snapped = damage === "snapped", shattered = damage === "shattered", chipped = damage === "chipped";
  const broken = snapped || shattered;   // the two that take a piece away

  // The closure: the spec's pick, crown cap by default. Broken, it goes with the neck. guess 16: a chipped lip shows it opened.
  const closure = r.picks.closure ?? "crown cap";
  const how = broken ? "gone" : chipped || state === "opened" ? "opened" : "sealed";
  const foil = closure === "foil wrap" && how !== "gone", wax = closure === "wax dip" && how !== "gone";
  const fixed = (name) => facts.shape["fixed details"].find((d) => d.startsWith(name));
  // The labels: the spec gives each band. A foil wrap is the neck's dress, so it comes without the neck label.
  const bodyBand = r.fixed.includes("body label") ? bandOf(fixed("body label")).map((t) => p.bodyTop * t) : null;   // the spec: shattered keeps the label's bottom, up to the break
  const neckPhrase = (facts.switches || []).find((x) => x.startsWith("neck label"));
  const neckBand = r.switches.includes("neck label") && !broken && !foil ? bandOf(neckPhrase).map((t) => p.neckBaseY + (p.lipY - p.neckBaseY) * t) : null;   // guess 7: on unless turned off
  // Foil and wax reach down from the top, never past the neck's base (the spec's ranges keep them under the lip; the last
  // clamp only guards). The spec: a wax dip with the neck label stops at the label's top edge.
  const foilY = foil ? Math.min(Math.max(p.H - s["foil reach"], p.neckBaseY), p.lipY - 1) : null;
  const waxY = wax ? Math.min(Math.max(p.H - s["wax reach"], p.neckBaseY, neckBand ? neckBand[1] : -Infinity), p.lipY - 1) : null;
  const t = s["wax thickness"];

  // ---- Glass ----
  const glass = [], opaque = [];
  const add = (list, name, prof, uv, opts, smooth, n = sides) => { const g = spin(M(prof), n, uv, opts); g.name = name; g.userData.smooth = smooth; list.push(g); return g; };
  // A flat disc's print is laid out for the 12-sided model. At another side count its corners would reach other texels, so its
  // print shrinks to fit inside the 12-sided outline: the texture layout never changes for a step (shared lists).
  const disc = ([cu, cv, rad]) => ({ polar: [cu, cv, sides === AS_BUILT_SIDES ? rad : rad * Math.cos(Math.PI / AS_BUILT_SIDES)] });
  add(glass, "base", [[0, 0], p.wall[0]], disc(L.base));
  // The outer wall, with a ring put in at every edge: the labels' (the shared lists: their top and bottom edges are rings added
  // for the label), the foil's and wax's, and a break's. Rings on straight stretches keep every point's place on the texture.
  // Snapped: the spec breaks it round the shoulder's middle. Shattered: guess 13: the base is the body up to a quarter of its height.
  const cutY = snapped ? p.midY : shattered ? p.bodyTop / 4 : null;
  // Triangle steps add rings to the wall: the foot's middle, and a ring each side of the shoulder's middle.
  let stepWall = p.wall;
  // step guess: the foot is a quarter round of the foot radius, so its middle ring sits at 45 degrees on it
  if (detail.roundFoot) { const k = p.FOOT * (1 - Math.SQRT1_2); stepWall = [stepWall[0], [p.R - k, k], ...stepWall.slice(1)]; }
  if (detail.smoothShoulder) { const i = stepWall.findIndex(([, y]) => y === p.bodyTop); stepWall = [...stepWall.slice(0, i), ...smoother(stepWall[i], stepWall[i + 1], stepWall[i + 2]), ...stepWall.slice(i + 3)]; }
  let wallP = p.wall, wallP0;
  for (const pass of [0, 1]) {
    let w = pass ? stepWall : p.wall;
    for (const y of [...(bodyBand || []), ...(neckBand || []), foilY, how === "sealed" ? waxY : null, cutY]) if (y != null) w = withRing(w, y);
    if (pass) wallP = w; else wallP0 = w;
  }
  const outFr = fractionsLike(wallP, wallP0);   // rings the model as built has keep their places on the texture
  let top = wallP.length - 1;   // the wall's last ring: the lip's underside, a break, or the wax's edge when sealed
  if (cutY != null) top = wallP.findIndex(([, y]) => y === cutY);
  if (wax && how === "sealed") top = wallP.findIndex(([, y]) => y === waxY);   // the spec: the wax is the neck's own faces pushed out
  // Each band of the wall takes one skin. The shared lists: a label on glass is the glass's own faces, and foil follows that rule.
  const skinOf = (y0, y1) => { const y = (y0 + y1) / 2;
    if (bodyBand && y > bodyBand[0] && y < bodyBand[1]) return "label";
    if (neckBand && y > neckBand[0] && y < neckBand[1]) return "neck label";
    if (foil && y > foilY) return "foil";
    return "glass"; };
  const skinUV = { glass: L.wall, label: L.label, "neck label": L.neckLabel, foil: L.foilNeck };
  // Where a ring falls on its skin's spot: glass by its place along the whole wall; a label or the foil by its height in its band
  // (they lie on straight stretches, so height and length agree), so a break through one keeps the layout.
  const bandOfSkin = { label: bodyBand, "neck label": neckBand, foil: foil ? [foilY, p.lipY] : null };
  const frOf = (skin, i) => skin === "glass" ? outFr[i] : (wallP[i][1] - bandOfSkin[skin][0]) / (bandOfSkin[skin][1] - bandOfSkin[skin][0]);
  const vAt = (skin) => (k, o, t) => { const [, v0, , v1] = skinUV[skin], f = frOf(skin, k) + (frOf(skin, o) - frOf(skin, k)) * t; return v0 + (v1 - v0) * f; };
  const pieces = [];
  for (let i = 0; i < top; i++) {
    const skin = skinOf(wallP[i][1], wallP[i + 1][1]);
    if (pieces.length && pieces.at(-1).skin === skin) pieces.at(-1).to = i + 1; else pieces.push({ skin, from: i, to: i + 1 });
  }
  let breakPiece = null;
  for (const pc of pieces) {
    const prof = wallP.slice(pc.from, pc.to + 1);
    // Glass keeps the whole wall's places on the texture; a label or foil fills its own spot from bottom to top.
    const fr = Array.from({ length: pc.to - pc.from + 1 }, (_, i) => frOf(pc.skin, pc.from + i));
    const g = add(pc.skin === "glass" ? glass : opaque, pc.skin === "glass" ? "wall" : pc.skin, prof, { rect: skinUV[pc.skin] }, { fractions: fr }, "outside");
    // guess 6: a label's plain back is its own faces again, turned inward, on a plain spot. guess 23: foil wraps all the way round, so it has no back (the shared lists: faces it hides are left out).
    const back = pc.skin === "label" || pc.skin === "neck label" ? add(opaque, `${pc.skin} back`, [...prof].reverse(), { rect: inset(L.back) }) : null;
    if (pc.to === top && cutY != null) breakPiece = { g, ring: pc.to - pc.from, skin: pc.skin, back };
  }
  let lipG = null, topG = null;
  // The shared lists: faces wholly hidden by a closure are left out. A crown cap, with or without foil, hides the lip's side, the
  // top and the bore inside the lip. The lip's underside, the ledge, still shows under the cap's skirt.
  const capped = how === "sealed" && (closure === "crown cap" || foil) && !!capFor(s["finish diameter"]);
  if (!broken && !(wax && how === "sealed")) {
    lipG = add(glass, "lip", capped ? p.lip.slice(0, 2) : p.lip, { rect: L.lip }, { fractions: capped ? along(p.lip).slice(0, 2) : undefined });
    if (!capped) topG = add(glass, "top", [p.lip.at(-1), p.inner[0]], { rect: L.top });
  }
  // The inside, by the same rule: under the wax, the foil (it wraps all round) and a cap; and the bore the cork fills (the spec).
  const coverY = how === "sealed" && (wax || foil) ? (wax ? waxY : foilY) : capped || (closure === "cork" && how === "sealed") ? p.lipY : null;
  // step guess: the inside's fewest rings keep every ring where the outline turns and the foot's round (dropping it would push the
  // inside's corner through the outside's foot); only the shoulder's middle ring goes.
  const stepInner = detail.innerMid === false ? p.inner.filter((q) => q[1] !== p.midY) : p.inner;
  let innerP = stepInner, innerP0 = p.inner;
  for (const y of [cutY, coverY]) if (y != null) { innerP = withRing(innerP, y); innerP0 = withRing(innerP0, y); }
  const inFr = fractionsLike(innerP, innerP0);
  const ki = cutY != null ? innerP.findIndex(([, y]) => y === cutY) : coverY != null ? innerP.findIndex(([, y]) => y === coverY) : 0;
  const innerG = add(glass, "inside", innerP.slice(ki), { rect: L.inner }, { fractions: inFr.slice(ki) }, "inside");
  add(glass, "inside base", [p.inner.at(-1), [0, p.inner.at(-1)[1]]], disc(L.innerBase));
  if (broken) {
    // The spec, for snapped: points alternate above and below the ring, each between a sixth and a third of the shoulder's length
    // from it, no two the same. guess 13: shattered follows the same rule, on the base's height in place of the shoulder's length.
    const span = snapped ? s["shoulder length"] : p.bodyTop / 4;
    const off = Array.from({ length: sides }, (_, j) => (j % 2 ? 1 : -1) * span * (1 / 6 + (1 / 6) * spread(j, sides)));
    const edge = add(glass, "break", [wallP[top], innerP[ki]], { rect: inset(L.broken) });   // the break's face, on the broken-edge spot
    const innerV = (k, o, t) => L.inner[1] + (L.inner[3] - L.inner[1]) * (inFr[k] + (inFr[o] - inFr[k]) * t);
    jag(breakPiece.g, breakPiece.ring, wallP, top, off, sides, vAt(breakPiece.skin));
    if (breakPiece.back) jag(breakPiece.back, 0, wallP, top, off, sides, null);
    jag(innerG, 0, innerP, ki, off, sides, innerV);
    jag(edge, 0, wallP, top, off, sides, null);
    jag(edge, 1, innerP, ki, off, sides, null);
  }
  if (chipped) {
    // The shared lists: a lip knocked off, up to a third of its ring, with a flat break across the glass.
    // guess 14: a quarter of the lip (3 of 12 sides), on the front, where the hero angle sees it, broken down to the lip's underside.
    const arc = Math.max(1, Math.round(sides / 4)), from = sides / 2 - arc / 2, to = sides / 2 + arc / 2;   // u = 0.5 faces +Z
    const inArc = (j) => j >= from && j <= to;
    const set = (g, ring, rad, y) => { const pos = g.attributes.position; for (let j = 0; j <= sides; j++) if (inArc(j)) { const i = ring * (sides + 1) + j, a = (j / sides - 0.5) * Math.PI * 2; pos.setXYZ(i, mm(rad * Math.sin(a)), mm(y), mm(rad * Math.cos(a))); } };
    set(lipG, 1, p.rTop, p.lipY); set(lipG, 2, p.rTop, p.lipY);      // the lip's outside folds away to the neck
    set(topG, 0, p.rTop, p.lipY); set(topG, 1, p.rTop - w, p.lipY);  // the top becomes the flat break across the glass, at the lip's underside
    set(innerG, 0, p.rTop - w, p.lipY);                               // and the bore stops there
  }
  finish(glass);

  // ---- The closure ----
  const cap = capFor(s["finish diameter"]);
  if (!cap && how === "sealed" && (closure === "crown cap" || foil)) named.push(`no bottle cap variant fits a ${s["finish diameter"]} mm finish`);
  // The cap's spec: on a bottle it takes the bottle's side count, so its corners meet the lip's.
  if (cap && how === "sealed" && closure === "crown cap") {
    const c = capProfile(cap, p.H, s["finish diameter"]);
    add(opaque, "cap", c.side, { rect: L.capSide }, undefined, undefined, closureSides);
    add(opaque, "cap", [c.side.at(-1), [0, c.topY]], disc(L.capTop), undefined, undefined, closureSides);
  }
  if (cap && how === "sealed" && foil) {
    // The spec: over the top the foil is the cap's faces, and it covers the lip. guess 24: from the neck's top it runs flat out
    // under the cap's skirt edge, then over the cap.
    const c = capProfile(cap, p.H, s["finish diameter"]);
    add(opaque, "foil cap", [[p.rTop, p.lipY], ...c.side, [0, c.topY]], { rect: L.foilCap }, undefined, undefined, closureSides);
  }
  if (closure === "cork" && how === "sealed") {
    // The spec: in the bore to the cork depth, its top flat on the lip and rounded over, widest a little under halfway up, the cage
    // printed on it. guess 25: widest at 0.45 of the way up, rounding over through 0.85 of its width at 0.9 of the way up.
    // guess 32: a closure counts as a tiny object, so the cork takes a tiny object's 8 sides (the cap is tied to the bottle's; the
    // cork isn't), and keeps its rounded top in 72 triangles. At 12 it would take 108, over a closure's 100.
    const bore = p.rTop - w, proud = s["cork proud"], tr = s["cork top width"] / 2, H = p.H;
    const tinySides = spec.shared.classTable.tiny.sides.at(-1);
    add(opaque, "cork", [[bore, H - s["cork depth"]], [bore, H], [tr * 0.92, H], [tr, H + proud * 0.45], [tr * 0.85, H + proud * 0.9], [0, H + proud]], { rect: L.corkSide }, undefined, undefined, tinySides);
  }
  let waxG = null;
  if (wax) {
    // The spec: the neck's own faces pushed out by the wax thickness, down to the wax reach, with drips in the outline.
    const rN = (y) => radiusAt(p.wall, y), cs = closureSides;   // a closure follows the bottle's side count
    // guess 30: to stay under a closure's 100 triangles the wax runs from the neck straight out to the lip's underside, with no
    // ring at the neck's top; the lip still shows as a ring (84 triangles).
    if (how === "sealed") waxG = add(opaque, "wax", [[rN(waxY), waxY], [rN(waxY) + t, waxY], [p.rFin + t, p.lipY - t], [p.rFin + t, p.H + t], [0, p.H + t]], { rect: L.wax }, undefined, undefined, cs);
    else {
      // The spec: cracked off 1 to 4 mm under the lip's underside, with a jagged top edge in the outline, the glass kept under it.
      const topW = p.lipY;
      waxG = add(opaque, "wax", [[rN(waxY), waxY], [rN(waxY) + t, waxY], [p.rTop + t, topW], [p.rTop, topW]], { rect: L.wax }, undefined, undefined, cs);
      const pos = waxG.attributes.position;
      for (let j = 0; j <= cs; j++) {
        const y = topW - (1 + 3 * spread(j % cs, cs) * (j % 2 ? 1 : 0.5)), a = (j / cs - 0.5) * Math.PI * 2;
        [[2, t], [3, 0]].forEach(([ring, out]) => { const rad = rN(y) + out; pos.setXYZ(ring * (cs + 1) + j, mm(rad * Math.sin(a)), mm(y), mm(rad * Math.cos(a))); });
      }
    }
    // The drips: the wax's bottom edge pulled down the neck at a few sides, never past the neck's base or the neck label's top.
    const floor = Math.max(p.neckBaseY, neckBand ? neckBand[1] : -Infinity), pos = waxG.attributes.position;
    for (const [j0, share] of DRIPS) for (const j of [j0, j0 + 1]) {   // both corners of one side
      const y = Math.max(waxY - s["drip length"] * share, floor), a = (j / cs - 0.5) * Math.PI * 2;
      for (const jj of j % cs === 0 ? [0, cs] : [j]) [[0, 0], [1, t]].forEach(([ring, out]) => { const rad = rN(y) + out; pos.setXYZ(ring * (cs + 1) + jj, mm(rad * Math.sin(a)), mm(y), mm(rad * Math.cos(a))); });
    }
  }
  finish(opaque);

  // Two materials, as the shared lists say: glass on top of one opaque material for the labels and closures. One texture.
  const texSize = spec.shared.classTable[cls].texture;
  const tint = tintsOf(facts, r.picks);
  if (capSpec) tint.cap = tintsOf(capSpec.facts, {}).cap;   // the cap's own spec gives its tint
  const share = bandOf(fixed("body label")) || [0, 1];
  const art = { p, outFr: along(p.wall), damage, tint, cap, how, closure, sides, labelMM: p.bodyTop * (share[1] - share[0]) };
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, art));
  // The shared lists put cracks in the texture and normal map; the spec puts the foil's creases in the normal map.
  const normal = damage === "cracked" || damage === "shot" || foil ? canvasTexture(texSize, (ctx, n) => grooves(ctx, n, art)) : null;
  if (normal) normal.texture.colorSpace = THREE.NoColorSpace;
  const nm = normal ? { normalMap: normal.texture } : {};
  const glassMat = new THREE.MeshPhysicalMaterial({ name: "glass", map: texture, ...nm, transmission: 1, thickness: mm(w), roughness: 0.08, ior: 1.5, metalness: 0 });   // guess 10
  const paperMat = new THREE.MeshStandardMaterial({ name: "labels and closure", map: texture, ...nm, roughness: 0.6, metalness: 0.15 });   // guess 10
  const group = new THREE.Group();
  group.name = "beer bottle";
  // The spec's eight rings, for outline editing (map part 6): each at its front point.
  const ring = (id, mesh, [rad, y], extra) => point(id, mesh, "ring", [0, mm(y), mm(rad)], extra);
  group.userData.points = [
    ring("foot edge", "glass", [p.R - p.FOOT, 0]), ring("body bottom", "glass", [p.R, p.FOOT]), ring("body top", "glass", [p.R, p.bodyTop]),
    ring("shoulder middle", "glass", [p.rMid, p.midY], { curve: p.curve }),
    ring("neck base", "glass", [p.rBase, p.neckBaseY]), ring("neck top", "glass", [p.rTop, p.lipY]),
    ring("lip underside", "lip", [p.rFin, p.lipY]), ring("lip top", "lip", [p.rFin, p.H]),
  ];
  const mesh = (name, geos, mat) => { if (!geos.length) return; const m = new THREE.Mesh(merge(geos), mat); m.name = name; group.add(m); };
  mesh("glass", glass.filter((g) => !g.name.startsWith("inside") && g.name !== "lip" && g.name !== "top"), glassMat);
  mesh("lip", glass.filter((g) => g.name === "lip" || g.name === "top"), glassMat);   // the crown finish, its own named part
  mesh("glass inside", glass.filter((g) => g.name.startsWith("inside")), glassMat);
  for (const name of ["label", "label back", "neck label", "neck label back", "foil", "foil cap", "cap", "cork", "wax"]) mesh(name, opaque.filter((o) => o.name === name), paperMat);
  // The shared lists: a closure counts its triangles apart. guess 31: the foil on the neck is the bottle's own faces, so it counts
  // with the bottle; the foil over the cap, the cap, the cork and the wax count as the closure.
  for (const name of ["foil cap", "cap", "cork", "wax"]) { const m = group.getObjectByName(name); if (m) m.userData.closure = true; }

  // The sizes the model should have: a closure's sizes only with that closure, foil and wax as far as the neck lets them reach.
  const want = { ...s };
  if (!(closure === "cork" && how === "sealed")) { delete want["cork proud"]; delete want["cork top width"]; delete want["cork depth"]; }
  if (foil) want["foil reach"] = p.H - foilY; else delete want["foil reach"];
  if (wax) { want["wax reach"] = p.H - waxY; want["drip length"] = Math.min(s["drip length"], waxY - Math.max(p.neckBaseY, neckBand ? neckBand[1] : -Infinity)); }
  else for (const k of ["wax reach", "wax thickness", "drip length"]) delete want[k];
  return { group, canvas, texSize, named, sides, closureSides, shoulderRings: detail.smoothShoulder ? 3 : 1, corkSides: spec.shared.classTable.tiny.sides.at(-1), capSheet: cap?.sheet, material: r.material, sizes: want, frontUV: [0.5, 0.78], frontMesh: "label", shoulder, closure };
}

// A profile with a ring at height y, put in on whichever segment crosses it (none if one is already there).
function withRing(prof, y) {
  if (prof.some(([, q]) => q === y)) return prof;
  for (let i = 0; i < prof.length - 1; i++) {
    const [r0, y0] = prof[i], [r1, y1] = prof[i + 1];
    if ((y0 - y) * (y1 - y) < 0) { const t = (y - y0) / (y1 - y0); return [...prof.slice(0, i + 1), [r0 + (r1 - r0) * t, y], ...prof.slice(i + 1)]; }
  }
  return prof;
}

// Each ring's place along a profile (0 to 1), taken from the model as built (`prof0`) so a triangle step keeps the texture layout:
// a ring the model as built has keeps its place; a ring a step adds sits between its neighbors, by length.
function fractionsLike(prof, prof0) {
  const fr0 = along(prof0), key = ([r, y]) => `${r},${y}`, at = new Map(prof0.map((q, i) => [key(q), fr0[i]]));
  const known = prof.map((q) => at.get(key(q))), seg = (k) => Math.hypot(prof[k + 1][0] - prof[k][0], prof[k + 1][1] - prof[k][1]);
  return known.map((f, i) => {
    if (f != null) return f;
    let a = i - 1, b = i + 1;
    while (known[a] == null) a--;
    while (known[b] == null) b++;
    let total = 0, upto = 0;
    for (let k = a; k < b; k++) { total += seg(k); if (k < i) upto += seg(k); }
    return known[a] + (known[b] - known[a]) * (upto / total);
  });
}

// A spread between 0 and 1 for each point of a break, no two the same: the points' order is shuffled by a fixed step.
const spread = (j, n) => ((j * 5) % n) / (n - 1);

// Moves one ring of a spun geometry up or down along its profile by off[j] mm, so the break is jagged.
// k is the ring's place in prof; each point slides along the segment toward the ring above or below. vAt(k, other, t) gives its new v.
function jag(g, ring, prof, k, off, sides, vAt) {
  const pos = g.attributes.position, uv = g.attributes.uv, y0 = prof[k][1];
  for (let j = 0; j <= sides; j++) {
    const i = ring * (sides + 1) + j, y = y0 + off[j % sides], a = (j / sides - 0.5) * Math.PI * 2;
    const other = prof.findIndex((q, n) => Math.abs(n - k) === 1 && Math.sign(q[1] - y0) === Math.sign(y - y0));
    const t = (y - y0) / (prof[other][1] - y0), rad = prof[k][0] + (prof[other][0] - prof[k][0]) * t;
    pos.setXYZ(i, mm(rad * Math.sin(a)), mm(y), mm(rad * Math.cos(a)));
    if (vAt) uv.setY(i, vAt(k, other, t));
  }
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

// The tints come from the spec (format 7). guess 10: the art and the colors for each tint word are placeholders:
// a label with 25 mm letters, plain paper on the labels' backs, a pale broken edge, a printed ring on the cap.
function paint(ctx, n, { damage, p, outFr, tint, cap, how, labelMM }) {
  const L = LAYOUT;
  const rect = ([u0, v0, u1, v1], color) => { ctx.fillStyle = color; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  const disc = ([cu, cv, rad], color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cu * n, cv * n, rad * n, 0, 7); ctx.fill(); };
  const line = (pts, width, color) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); pts.forEach(([u, v], i) => (i ? ctx.lineTo(u * n, v * n) : ctx.moveTo(u * n, v * n))); ctx.stroke(); };
  for (const k of ["wall", "lip", "top", "inner"]) rect(L[k], tint.glass);
  disc(L.base, tint.glass); disc(L.innerBase, tint.glass);
  rect(L.label, tint["label background"]);
  ctx.fillStyle = "#3a2a1a";
  ctx.font = `700 ${Math.round(25 * ((L.label[3] - L.label[1]) * n / labelMM) * 1.35)}px serif`;
  upright(ctx, "PROBE", n * 0.5, n * (L.label[1] + L.label[3]) / 2);
  rect(L.neckLabel, tint["neck label"]);
  ctx.strokeStyle = "#3a2a1a"; ctx.lineWidth = 2; ctx.strokeRect(0, L.neckLabel[1] * n + 3, n, (L.neckLabel[3] - L.neckLabel[1]) * n - 6);   // a printed border, so the white neck label reads apart from the body label
  // The cap: its spec's look. The flutes shaded light and dark in the color texture, a printed ring on its top.
  rect(L.capSide, tint.cap ?? "#b9bcbf");
  const fl = cap?.flutes ?? 21;
  for (let k = 0; k < fl; k++) { const u0 = L.capSide[0] + (L.capSide[2] - L.capSide[0]) * k / fl, du = (L.capSide[2] - L.capSide[0]) / fl;
    rect([u0, L.capSide[1], u0 + du / 2, L.capSide[3]], "rgba(255,255,255,0.18)"); rect([u0 + du / 2, L.capSide[1], u0 + du, L.capSide[3]], "rgba(0,0,0,0.18)"); }
  disc(L.capTop, tint.cap ?? "#b9bcbf");
  ctx.strokeStyle = "#a3201b"; ctx.lineWidth = n * 0.008; ctx.beginPath(); ctx.arc(L.capTop[0] * n, L.capTop[1] * n, L.capTop[2] * n * 0.62, 0, 7); ctx.stroke();
  // Foil: gold, a little darker in its creases. Opened, the spec: torn off above the lip, a ragged top edge in the texture.
  // guess 27: the torn edge wanders from the lip's underside to a quarter of the way down the foil; above it, the glass's color.
  rect(L.foilNeck, tint.foil); rect(L.foilCap, tint.foil);
  if (how === "opened") {
    const [u0, v0, u1, v1] = L.foilNeck, zig = Array.from({ length: 25 }, (_, i) => [u0 + (u1 - u0) * i / 24, v1 - (v1 - v0) * (0.03 + 0.22 * (((i * 7) % 5) / 4))]);
    ctx.fillStyle = tint.glass; ctx.beginPath(); ctx.moveTo(u0 * n, v1 * n); zig.forEach(([u, v]) => ctx.lineTo(u * n, v * n)); ctx.lineTo(u1 * n, v1 * n); ctx.fill();
  }
  rect(L.wax, tint.wax);
  // Cork, with the wire cage printed on it: four legs up the side and a plate on top. The spec leaves out the twist under the lip.
  rect(L.corkSide, "#b98a56");
  for (let k = 0; k < 40; k++) { const u = L.corkSide[0] + (L.corkSide[2] - L.corkSide[0]) * ((k * 37) % 40) / 40, v = L.corkSide[1] + (L.corkSide[3] - L.corkSide[1]) * ((k * 13) % 40) / 40; rect([u, v, u + 0.003, v + 0.002], "#8a6238"); }
  const cv = (f) => L.corkSide[1] + (L.corkSide[3] - L.corkSide[1]) * f;
  for (let k = 0; k < 4; k++) { const u = L.corkSide[0] + (L.corkSide[2] - L.corkSide[0]) * (k + 0.5) / 4; line([[u, cv(0.3)], [u, cv(0.93)]], 2.5, "#8d9196"); }
  rect([L.corkSide[0], cv(0.93), L.corkSide[2], L.corkSide[3]], "#c4c7ca");   // the top plate, on the cork's crown
  rect(L.broken, "#c9a574");
  rect(L.back, "#d9d3c2");
  for (const mark of marks({ p, outFr, labelMM, damage })) draw(ctx, n, mark, false);
}

// Where cracks and holes go, in texture space. guess 17: cracked has two cracks, one down the neck from the lip and one up the
// shoulder from where the label stops, both on the front. guess 18: shot has a hole through the label's front and a larger one
// out the back of the shoulder, each with six short cracks round it, about 9 mm across (printed, as small openings are).
function marks({ p, outFr, labelMM, damage }) {
  const L = LAYOUT, wallV = (f) => L.wall[1] + (L.wall[3] - L.wall[1]) * f;
  const total = p.wall.reduce((sum, q, i) => (i ? sum + Math.hypot(q[0] - p.wall[i - 1][0], q[1] - p.wall[i - 1][1]) : 0), 0);
  const vPerMM = (L.wall[3] - L.wall[1]) / total, uPerMM = (rad) => 1 / (2 * Math.PI * rad);
  const out = [];
  if (damage === "cracked") {
    out.push({ kind: "crack", from: [0.5, wallV(outFr[5])], to: [0.47, wallV((outFr[4] + outFr[3]) / 2)], wob: 0.012 });
    out.push({ kind: "crack", from: [0.53, wallV(outFr[2])], to: [0.55, wallV((outFr[2] + outFr[3]) / 2)], wob: 0.01 });
  }
  if (damage === "shot") {
    const lv = L.label[1] + (L.label[3] - L.label[1]) * 0.35, lpmV = (L.label[3] - L.label[1]) / labelMM;
    out.push({ kind: "hole", at: [0.5, lv], r: [4.5 * uPerMM(p.R), 4.5 * lpmV] });
    const sv = wallV((outFr[2] + outFr[3]) / 2);
    out.push({ kind: "hole", at: [0.02, sv], r: [6 * uPerMM(p.R), 6 * vPerMM] }, { kind: "hole", at: [1.02, sv], r: [6 * uPerMM(p.R), 6 * vPerMM] });   // across the seam
  }
  return out;
}

// Draws one mark, as color (pale cracks, a dark hole with a chipped rim) or as a normal map groove.
function draw(ctx, n, m, asNormal) {
  const line = (pts, width, color) => { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); pts.forEach(([u, v], i) => (i ? ctx.lineTo(u * n, v * n) : ctx.moveTo(u * n, v * n))); ctx.stroke(); };
  const zig = (a, b, wob) => Array.from({ length: 7 }, (_, i) => { const t = i / 6, side = i % 2 ? 1 : -1; return [a[0] + (b[0] - a[0]) * t + (i && i < 6 ? side * wob : 0), a[1] + (b[1] - a[1]) * t]; });
  if (m.kind === "crack") {
    const pts = zig(m.from, m.to, m.wob);
    if (asNormal) { line(pts.map(([u, v]) => [u - 1 / n, v]), 2, "rgb(90,128,240)"); line(pts.map(([u, v]) => [u + 1 / n, v]), 2, "rgb(166,128,240)"); }
    else line(pts, 1.5, "rgba(235,225,200,0.9)");
  }
  if (m.kind === "hole") {
    const [cu, cv] = m.at, [ru, rv] = m.r;
    for (let k = 0; k < 6; k++) {   // six cracks round it, of different lengths
      const a = (k / 6) * Math.PI * 2 + 0.4, len = 1.8 + ((k * 7) % 5) * 0.35;
      const end = [cu + Math.cos(a) * ru * len, cv + Math.sin(a) * rv * len];
      const pts = zig([cu + Math.cos(a) * ru, cv + Math.sin(a) * rv], end, 0.004);
      if (asNormal) line(pts, 2, "rgb(100,150,235)"); else line(pts, 1.2, "rgba(235,225,200,0.85)");
    }
    if (!asNormal) {
      ctx.fillStyle = "rgba(235,225,200,0.9)"; ctx.beginPath(); ctx.ellipse(cu * n, cv * n, ru * 1.35 * n, rv * 1.35 * n, 0, 0, 7); ctx.fill();   // the chipped rim
      ctx.fillStyle = "#0d0906"; ctx.beginPath(); ctx.ellipse(cu * n, cv * n, ru * n, rv * n, 0, 0, 7); ctx.fill();
    }
  }
}

// The normal map: flat, with grooves where the cracks and holes are, and the foil's creases.
// guess 28: the foil has a dozen short creases, mostly running down the neck, and a few over the cap.
function grooves(ctx, n, art) {
  ctx.fillStyle = "rgb(128,128,255)"; ctx.fillRect(0, 0, n, n);
  for (const mark of marks(art)) draw(ctx, n, mark, true);
  for (const [rect, count] of [[LAYOUT.foilNeck, 12], [LAYOUT.foilCap, 5]]) {
    const [u0, v0, u1, v1] = rect;
    for (let k = 0; k < count; k++) {
      const u = u0 + (u1 - u0) * ((k * 7) % count + 0.5) / count, va = v0 + (v1 - v0) * (0.1 + 0.3 * ((k * 3) % 4) / 4), vb = va + (v1 - v0) * (0.35 + 0.1 * (k % 3));
      const lean = (u1 - u0) * 0.02 * ((k % 3) - 1);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgb(96,128,240)"; ctx.beginPath(); ctx.moveTo(u * n - 1, va * n); ctx.lineTo((u + lean) * n - 1, vb * n); ctx.stroke();
      ctx.strokeStyle = "rgb(160,128,240)"; ctx.beginPath(); ctx.moveTo(u * n + 1, va * n); ctx.lineTo((u + lean) * n + 1, vb * n); ctx.stroke();
    }
  }
}

// Measures the sizes the spec names, from the mesh alone. The bottle's own outer faces are the glass, the labels and the foil
// on the neck; under a sealed wax dip they stop at the wax, and the wax gives the rest, less its thickness.
export function measure(model) {
  const { group, sides } = model;
  const out = {}, flat = (d) => d * Math.cos(Math.PI / sides), E = 1e-6;
  const pts = (...names) => points(group, (o) => names.includes(o.name));
  const ringsOf = (list) => {   // every height that holds points, with its widest and narrowest radius and how many points
    const m = new Map();
    for (const q of list) if (q.r > E) { const y = Math.round(q.y * 1e7) / 1e7; m.set(y, [...(m.get(y) || []), q.r]); }
    return [...m].map(([y, rs]) => ({ y, max: Math.max(...rs), min: Math.min(...rs), n: rs.length })).sort((a, b) => a.y - b.y);
  };
  const dia = (name, rad, part) => (out[name] = { corners: rad * 2000, flats: flat(rad * 2000), ...(part ? { part } : {}) });
  const own = pts("glass", "lip", "label", "neck label", "foil"), I = pts("glass inside"), W = pts("wax");
  let rings = ringsOf(own);
  const ownTop = Math.max(...own.map((q) => q.y));
  let H, ledge, finishR;
  const wr = ringsOf(W), waxBottom = wr.find((x) => x.n > 6);   // the wax's edge: the lowest ring with more points than one drip's (at most 6)
  if (W.length) {
    const tw = waxBottom.max - waxBottom.min;
    out["wax thickness"] = { value: tw * 1000, part: "the wax's step at its edge" };
    out["drip length"] = { value: (waxBottom.y - wr[0].y) * 1000, part: "the wax's edge to the longest drip" };
    if (wr.at(-1).y > ownTop + E) {   // sealed: the glass stops under the wax
      H = wr.at(-1).y - tw;
      // The wax runs from the neck straight out to the lip's underside, so the neck's top is hidden: not measured here.
      const l = wr.find((x) => x.y > waxBottom.y + E);
      ledge = { y: l.y + tw, min: null };
      finishR = Math.max(...W.map((q) => q.r)) - tw;
    }
  }
  const capTop = Math.max(...pts("cap", "foil cap").map((q) => q.y));
  if (H == null && capTop > ownTop) {   // under a cap the glass stops at the lip's underside; the cap's inside rests on the lip's top
    H = capTop - model.capSheet / 1000;
    ledge = rings.at(-1);
    finishR = ledge.max;
  }
  if (H == null) {
    H = ownTop;
    ledge = rings.filter((x) => x.y < H - E && x.max - x.min > E).at(-1);
    finishR = rings.at(-1).max;
  }
  if (W.length) out["wax reach"] = { value: (H - waxBottom.y) * 1000, part: "the top to the wax's edge" };
  const rMax = Math.max(...rings.filter((x) => x.y < ledge.y).map((x) => x.max));
  const bodyTop = Math.max(...rings.filter((x) => Math.abs(x.max - rMax) < E).map((x) => x.y));
  // The neck's base: the second ring above the body's top where the outline bends (the shoulder's middle is the first).
  // Rings put in for labels, foil or wax lie on straight stretches, so they don't bend it.
  const prof = [...rings.filter((x) => x.y >= bodyTop - E && x.y < ledge.y - E).map((x) => [x.max, x.y]), ...(ledge.min != null ? [[ledge.min, ledge.y]] : [])];
  const bends = [];
  for (let i = 1; i < prof.length - 1; i++) {
    const a = [prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]], b = [prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1]];
    if (Math.abs(a[0] * b[1] - a[1] * b[0]) / (Math.hypot(...a) * Math.hypot(...b)) > 0.005) bends.push(prof[i]);
  }
  const neckBase = bends[model.shoulderRings ?? 1] ?? prof.at(ledge.min != null ? -2 : -1);   // a smoother shoulder (a triangle step) has three rings in its curve
  dia("body diameter", rMax);
  out.height = { value: H * 1000, part: W.length && wr.at(-1).y > ownTop + E ? "the wax's top, less its thickness" : capTop > ownTop ? "the cap's top, less one sheet" : "glass, without the closure" };
  out["body height"] = { value: bodyTop * 1000, part: "base to the shoulder's start" };
  out["shoulder length"] = { value: (neckBase[1] - bodyTop) * 1000, part: "up to the neck's base ring" };
  dia("neck base width", neckBase[0]);
  if (ledge.min != null) dia("neck top width", ledge.min);
  dia("finish diameter", finishR);
  out["finish height"] = { value: (H - ledge.y) * 1000, part: "lip's underside to the top" };
  out["foot radius"] = { value: (rMax - rings[0].max) * 1000, part: "how far the foot reaches in under the base" };
  out["glass wall"] = { value: (rMax - Math.max(...I.filter((q) => Math.abs(q.y - bodyTop) < E).map((q) => q.r))) * 1000, part: "at the corners, top of the body" };
  const band = (...names) => { const q = pts(...names).map((v) => v.y); return q.length ? { value: (Math.max(...q) - Math.min(...q)) * 1000, part: "not a spec size" } : null; };
  if (band("label")) out["body label height"] = band("label");
  if (band("neck label")) out["neck label height"] = band("neck label");
  const F = pts("foil");
  if (F.length) out["foil reach"] = { value: (H - Math.min(...F.map((q) => q.y))) * 1000, part: "the top to the foil's edge" };
  const C = pts("cork");
  if (C.length) { out["cork depth"] = { value: (H - Math.min(...C.map((q) => q.y))) * 1000, part: "the lip's top to the cork's bottom" }; out["cork proud"] = { value: (Math.max(...C.map((q) => q.y)) - H) * 1000, part: "the cork's top above the lip" }; const cr = Math.max(...C.map((q) => q.r)); out["cork top width"] = { corners: cr * 2000, flats: cr * 2000 * Math.cos(Math.PI / model.corkSides), part: "the cork's widest" }; }
  const all = points(group);
  if (group.getObjectByName("cap") || group.getObjectByName("foil cap") || C.length || W.length) out["height with the closure"] = { value: Math.max(...all.map((q) => q.y)) * 1000, part: "not a spec size" };
  return out;
}

// Sizes that can't fit together. Used by the range test, with both shoulders, and for each closure's own sizes.
export function fits(spec, picks) {
  const { sizes: s } = resolve(spec.facts, null, picks), problems = [];
  for (const shoulder of Object.keys(BULGE)) {
    const p = profile(s, shoulder), neck = p.lipY - p.neckBaseY;
    if (neck <= 0) problems.push(`no neck: body ${p.bodyTop.toFixed(0)} + shoulder ${s["shoulder length"].toFixed(0)} + finish ${s["finish height"]} is more than the height ${s.height}`);
    else if (neck < 10) problems.push(`a neck only ${neck.toFixed(0)} mm long`);
    if (p.R <= p.rBase) problems.push(`the body (${s["body diameter"]} mm) is no wider than the neck's base`);
    if (p.rBase <= p.rTop) problems.push("the neck doesn't taper");
    if (p.rFin <= p.rTop) problems.push("the lip doesn't stand out from the neck");
    if (p.rTop - p.w < 3) problems.push(`the bore is ${(2 * (p.rTop - p.w)).toFixed(0)} mm`);
    if (problems.length) break;
  }
  const cap = capFor(s["finish diameter"]);
  if (!cap) problems.push(`with a crown cap: no cap fits a ${s["finish diameter"]} mm finish`);
  else if (cap.height + cap.sheet < s["finish height"] - 0.5) problems.push(`with a crown cap: the cap's ${cap.height} mm skirt stops ${(s["finish height"] - cap.height - cap.sheet).toFixed(1)} mm above the lip's underside`);
  if (s["foil reach"] <= s["finish height"]) problems.push("with a foil wrap: the foil doesn't reach the neck");
  if (s["wax reach"] <= s["finish height"] + s["wax thickness"]) problems.push("with a wax dip: the wax doesn't reach below the lip");
  return problems;
}

// Named parts: the main shape is the body; the lip is the crown finish; each label's front and plain back are one label;
// the closures by their words: the crown cap (the closure pick's word), the cork, the foil wrap (on the neck and over the cap)
// and the wax dip.
const PART_OF = (n) => ({ glass: "body", "glass inside": "body", lip: "crown finish", label: "body label", "label back": "body label",
  "neck label": "neck label", "neck label back": "neck label", cap: "crown cap", cork: "cork", foil: "foil wrap", "foil cap": "foil wrap", wax: "wax dip" })[n];

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
