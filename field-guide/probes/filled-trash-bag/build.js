// Probe: filled trash bag. Builds every variant, state, damage and pick from spec.json, and measures them back.
// Built from the spec, the shared lists, map parts 3 and 6, the soft lump recipe and the template. Each "guess N" is explained
// in report.md; step guesses are marked "step guess".
import { THREE, mm, resolve, finish, points, canvasTexture, nameParts, detailAt, marker, optionsOf } from "../tools/probe.js";

export const damages = ["torn", "flattened", "melted"];

// Triangle steps, in the shared lists' order. Rule 1 has nothing to take: the closure is a must-have, and the twist tie is printed
// already. Rule 3: the neck and the drawstring's band are thin tubes at 6 sides already. Rules 4 and 5: no insides or rounded
// edges (the lump is round all over; the open mouth is printed). Going up, rule 6 has nothing to give: the lump is built at the
// class's top count, 16 (guess 1).
export const ladder = {
  down: [
    { rule: 2, what: "the lump drops two of its 8 rings that only smooth its curve: halfway up the side and just under the folds", set: { fewerRings: true } },
    { rule: 6, what: "the lump goes from 16 sides round to the class's lowest count, 12; the neck keeps its 6", set: { sides: 12 } },
  ],
  up: [
    { rule: 2, what: "the curve from the widest ring up to the folds gets a ring each side of its middle", set: { upper: true } },
    { rule: 2, what: "the curve from the ground up to the widest ring gets a ring each side of its middle", set: { lower: true } },
  ],
};
// step guess: the rings that only smooth are halfway up the side (3) and just under the folds (5). The ground patch's edge, the
// curl above it, the widest ring (where the corner presses out), the ring between and the gather's two rings stay.
const SMOOTHING = [3, 5];

// guess 3: the first lump. The recipe gives the widest point a quarter of the way up, the ground patch, about half as many rings
// as sides (8 for 16), the folds starting at about a third of the width and the neck at a quarter. The rest is guessed.
// Each ring: [height as a share of filled height, width as a share of filled width and depth, gather depth]
const TEARDROP = [
  [0, 0.67, 0],        // the ground patch's edge: pressed flat over two thirds of the footprint, across each way (recipe)
  [0.06, 0.92, 0],
  [0.25, 1, 0],        // the widest ring, a quarter of the way up (recipe)
  [0.48, 0.93, 0],
  [0.68, 0.72, 0],
  [0.84, 0.48, 0.04],
  [0.94, 0.33, 0.12],  // where the folds start, about a third of the width (recipe)
  [1, 0.25, 0.08],     // where the neck starts, about a quarter of the width (recipe)
];
const OPEN_TOP = [1, 0.36, 0];   // guess 15: open, the top isn't gathered: it widens into the mouth

// The recipe's lump moves (step 3). w is width and depth, h the height, neck the neck's length.
const LUMP = {
  "full and round": { w: 1, h: 1, neck: 1 },
  "press out": { w: 1, h: 1, neck: 1, bulges: true },
  slump: { w: 1.15, h: 0.6, neck: 1, sag: true },             // guess 8: which way it sags
  overstuff: { w: 0.95, h: 1.15, neck: 0.5, full: 0.8, gather: 0.5, tight: true },   // guess 9: how much rounder
};

// guess 7: press out, within the recipe's three to six. [angle from the front toward +X, height share, push, half-width in degrees, half-height share]
const BULGES = [[40, 0.42, 0.17, 45, 0.2], [-65, 0.27, 0.13, 40, 0.17], [150, 0.57, 0.16, 55, 0.22], [-20, 0.62, -0.15, 40, 0.2], [100, 0.22, -0.1, 40, 0.16]];

// guess 13: the tint words as colors
const FILM = { black: "#1d1f23", white: "#c9cbc6", gray: "#6f7276", "dark green": "#26382a" };
const TIE = { red: "#b8291f", white: "#e4e4de", yellow: "#d8b324", green: "#3d8a3c" };
// Each zone's color word: a color the browser sends in the picks by zone name, else the variant's own tints (template, agreed
// 2026-12-06), else the object's; each list's first word is its default.
function tintsOf(facts, variant, picks) {
  const own = facts.variants?.[variant]?.tints || {}, out = {};
  for (const zone of new Set([...Object.keys(facts.tints || {}), ...Object.keys(own)])) out[zone] = picks[zone] ?? String(own[zone] ?? facts.tints[zone]).split(/\s+or\s+|,\s*/)[0].trim();
  return out;
}

// guess 16: the texture layout. The recipe: front and back halves side by side, each with the flat bag's proportions, neck end
// up, taking most of the sheet; the bottom, the knot and the ties share the rest. The spots below are the probe's.
const UV = {
  bottom: [0.13, 0.13, 0.115], mouth: [0.38, 0.13, 0.115],
  knot: [0.52, 0.015, 0.65, 0.25], string: [0.67, 0.015, 0.8, 0.25], broken: [0.82, 0.015, 0.985, 0.25],
};
export const brokenSpot = UV.broken;

// The two halves, from the flat sizes: [u0, v0, u1, v1] each, and the share of each half's height where the body ends and the neck
// begins, by the film's length up the front of the first lump.
function layout(s) {
  const aspect = s["flat length"] / s["flat width"];
  let w = 0.47, h = w * aspect;
  if (h > 0.7) { h = 0.7; w = h / aspect; }
  const top = 0.99, bottom = top - h;
  const D = s["filled depth"], H = s["filled height"], N = s.neck;
  let arc = 0;
  for (let i = 1; i < TEARDROP.length; i++) arc += Math.hypot((TEARDROP[i][1] - TEARDROP[i - 1][1]) * D / 2, (TEARDROP[i][0] - TEARDROP[i - 1][0]) * H);
  return { halves: [[0.02, bottom, 0.02 + w, top], [0.51, bottom, 0.51 + w, top]], split: arc / (arc + N) };
}

function buildModel(spec, { variant, state = "tied", damage = null, sizes: given = {}, picks: chosen = {}, switches: flipped = {}, lump: ownLump, closure: ownClosure, corner: ownCorner, film: ownFilm, string: ownString, mouth = "#030303", dip = 0.26, step = 0, skip = [] }) {
  const detail = damage ? {} : detailAt(ladder, step, skip);   // a damaged bag is built as it is
  const facts = spec.facts, own = facts.variants?.[variant] || {};
  const { sizes: s, material, picks: words, switches } = resolve(facts, variant, given, { picks: chosen, switches: flipped });
  // A pick's default is its first option (template); a variant's `without` takes an option away, like the contractor bag's drawstring.
  const not = new Set((own.without || []).map(String));
  const allowed = (name) => optionsOf(facts, name).filter((o) => !not.has(o));
  const pick = (name, probeOwn) => [words[name], probeOwn].find((o) => o && allowed(name).includes(o)) ?? allowed(name)[0];
  const lump = pick("lump", ownLump), closure = pick("closure", ownClosure);
  // A switch starts off (template); the spec puts the corner with press out only
  const corner = lump === "press out" && switches.includes("corner pressing out") && (flipped["corner pressing out"] ?? ownCorner) === true;
  const named = [];   // nothing here asks a variant's name
  const zones = tintsOf(facts, variant, words);
  const film = ownFilm ?? FILM[zones.film] ?? FILM.black, string = ownString ?? TIE[zones.tie] ?? TIE.red;
  const open = state !== "tied";

  const L = LUMP[lump];
  const cls = spec.classes[variant]?.class ?? "medium";
  const full = spec.shared.classTable[cls].sides.at(-1), sides = detail.sides ?? full;   // guess 1: 16 of the class's 12 to 16
  const NS = 6;   // the neck takes 6 sides, like thin tubes (recipe step 4)

  const W = mm(s["filled width"] * L.w), D = mm(s["filled depth"] * L.w), H = mm(s["filled height"] * L.h), N = mm(s.neck * L.neck);
  const hw = W / 2, hd = D / 2;
  const rp = mm(s["flat width"]) * 0.04;   // the pinch, about 0.08 of the flat width across (recipe)
  const { halves, split } = layout(s);

  const angle = (j) => (j / sides - 0.5) * Math.PI * 2;   // j = sides / 2 faces +Z, sides / 4 faces -X
  const ring = (y, rx, rz, gather = 0) => Array.from({ length: sides + 1 }, (_, j) => {
    const a = angle(j % sides), k = 1 + gather * Math.cos((sides / 2) * a);
    return new THREE.Vector3(rx * k * Math.sin(a), y, rz * k * Math.cos(a));
  });

  // ---------- The lump ----------
  // The rings as built, each with its place in the teardrop (`at`), so the texture keeps the place it had.
  let drop = TEARDROP.map((r, i) => [...(open && i === TEARDROP.length - 1 ? OPEN_TOP : r), i]);
  if (detail.fewerRings) drop = drop.filter((r) => !SMOOTHING.includes(r[3]));
  if (detail.upper) drop = between(drop, [[3, 4], [4, 5]]);
  if (detail.lower) drop = between(drop, [[0, 1], [1, 2]]);
  const profile = drop.map(([t, f, g]) => [t, t === 0 || t === 1 ? f : Math.pow(f, L.full ?? 1), g * (L.gather ?? 1)]), at = drop.map((r) => r[3]);
  const rings = profile.map(([t, f, g]) => ring(t * H, f * hw, f * hd, g));

  if (L.bulges) {
    rings.forEach((r, i) => r.forEach((p, j) => {
      const t = profile[i][0], deg = THREE.MathUtils.radToDeg(angle(j % sides));
      let k = 1;
      for (const [a0, t0, push, ra, rt] of BULGES) {
        const da = Math.abs(((deg - a0 + 540) % 360) - 180), d = Math.max(da / ra, Math.abs(t - t0) / rt);
        if (d < 1) k += push * Math.min(1, (1 - d) * 2.2);   // flat-topped, like a box face
      }
      p.x *= k; p.z *= k;
    }));
    fitBox(rings, W, D);   // press out keeps the first lump's sizes (recipe)
  }
  if (corner) {   // the spec: one sharp point on the right side (+X) at the widest point, passing the filled width by the corner reach,
    // measured from the first lump's side, not from press out's dented surface: so the whole bag is the filled width plus the reach
    const i = at.indexOf(2), j = Math.round(sides * 0.75), out = mm(s["corner reach"]);
    const pull = (ii, jj, k) => { const p = rings[ii][jj], r = Math.hypot(p.x, p.z); p.x += (p.x / r) * out * k; p.z += (p.z / r) * out * k; };
    pull(i - 1, j, 0.2); pull(i + 1, j, 0.2); pull(i, j - 1, 0.15); pull(i, j + 1, 0.15);
    const minX = Math.min(...rings.flat().map((p) => p.x));
    rings[i][j].set(minX + W + out, rings[i][j].y, 0);
    if (j === 0 || j === sides) rings[i][j === 0 ? sides : 0].copy(rings[i][j]);
  }

  // guess 20: torn. The spec: low on the front right, a flap hanging by one end, the dark inside behind. Its size is guessed:
  // from the curl above the ground to halfway up, two faces of the girth wide.
  const tear = damage === "torn" ? { r0: 1, r1: 3, j0: Math.round(sides * (0.5 + 22.5 / 360)) } : null;
  if (tear) {
    const { j0 } = tear, rag = (i, j, jTo, k, dy) => { rings[i][j].lerp(rings[i][jTo], k); rings[i][j].y += H * dy; };
    rag(2, j0, j0 + 1, 0.4, 0.02); rag(2, j0 + 2, j0 + 1, 0.15, -0.03);
  }

  // ---------- The moves that bend the whole bag ----------
  // A move takes a point and its height share, and moves it. The neck follows the body's top.
  let bend = null, neckTilt = 0, tiltAxis = "z", neckShrink = 1;
  if (L.sag) { bend = (p, t) => { const k = Math.max(0, (t - 0.4) / 0.6); p.x += W * 0.22 * k * k; p.y -= H * 0.12 * k * k * (0.5 + p.x / W); }; neckTilt = 60; }   // guess 8: the top half folds over to the right
  if (damage === "flattened") {   // shared lists: to about a fifth of the height, about 1.3 times as wide. The spec: the neck lies out toward the front
    bend = (p, t) => { const a = Math.atan2(p.x, p.z), wob = 1 + 0.09 * Math.sin(3 * a + 2) + 0.05 * Math.sin(5 * a); p.x *= 1.3 * wob; p.z = p.z * 1.25 * wob + D * 0.5 * t * t; p.y *= 0.32 - 0.14 * t * t; };
    neckTilt = 92; tiltAxis = "x";
  }
  if (damage === "melted") {   // shared lists: under half the height, an uneven skirt. The spec: the neck and closure shrunk, standing (guess 22)
    bend = (p, t) => {
      const a = Math.atan2(p.x, p.z), wob = Math.sin(3 * a + 1) * 0.6 + Math.sin(5 * a) * 0.4;
      const spread = 1 + (t < 0.2 ? 0.38 : 0.16 * (1 - t)) * (1 + 0.45 * wob);
      p.x *= spread; p.z *= spread;
      p.y *= 0.45 * (1 + 0.28 * wob * Math.sin(Math.PI * t)) - 0.08 * t * Math.max(0, Math.sin(a * 2));
    };
    neckShrink = 0.65;
  }
  const topY0 = profile.at(-1)[0] * H;   // the neck is built on the unbent top, then carried with it
  if (bend) rings.forEach((r, i) => r.forEach((p) => bend(p, profile[i][0])));
  if (L.sag && !damage) { fitBox(rings, W, D); const top = Math.max(...rings.flat().map((p) => p.y)); rings.flat().forEach((p) => (p.y *= H / top)); }   // slump keeps the recipe's sizes

  // ---------- UVs and meshes for the lump ----------
  const vAt = fractions(TEARDROP.map(([t, f]) => new THREE.Vector2(f * mm(s["filled depth"]) / 2, t * mm(s["filled height"]))));
  const vOf = (i) => { const a = at[i], k = Math.floor(a); return k === a ? vAt[a] : vAt[k] + (vAt[k + 1] - vAt[k]) * (a - k); };
  const halfUV = (h, f, v) => [halves[h][0] + (halves[h][2] - halves[h][0]) * f, halves[h][1] + (halves[h][3] - halves[h][1]) * v];
  const cut = tear ? (i, j) => i >= tear.r0 && i < tear.r1 && j >= tear.j0 && j < tear.j0 + 2 : null;
  const body = halfLofts(rings, sides, (h, i, f) => halfUV(h, f, vOf(i) * split), cut, "lump");

  // step guess: with fewer sides, a round spot is drawn a little smaller, inside the polygon of the full count, so the fewer
  // corners use no texel it didn't
  const inPoly = sides < full ? Math.cos(Math.PI / full) : 1;
  const polar = ([cu, cv, rad], j, k) => [cu + Math.sin(angle(j % sides)) * rad * k * inPoly, cv + Math.cos(angle(j % sides)) * rad * k * inPoly];
  const ground = rings[0];
  body.push(loft([ground.map(() => new THREE.Vector3(0, 0, 0)), ground.map((p) => p.clone())], (i, j) => polar(UV.bottom, j, i)));
  // guess 25: the body's top is closed by a low cap, on a line of the sheet where body meets neck, and the 6-sided neck stands on it
  const topRing = rings.at(-1), hub = new THREE.Vector3(0, topY0 - (open ? H * 0.02 : 0), 0);
  if (bend) bend(hub, 1);
  if (L.sag && !damage) hub.copy(topRing.slice(0, sides).reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(sides));
  body.push(...halfLofts([topRing.map((p) => p.clone()), topRing.map(() => hub.clone())], sides, (h, i, f) => halfUV(h, f, split), null, "cap"));

  const extra = [];   // pieces that aren't the lump, by part name
  if (tear) {
    const { r0, r1, j0 } = tear, grid = [];
    for (let i = r0; i <= r1; i++) grid.push([0, 1, 2].map((c) => { const p = rings[i][j0 + c].clone(); if (i > r0 && i < r1 && c === 1) { p.x *= 0.55; p.z *= 0.55; } return p; }));
    const [u0, v0, u1, v1] = UV.broken;
    body.push(loft(grid, (i, c) => [u0 + (u1 - u0) * (0.1 + 0.4 * c), v0 + (v1 - v0) * (i / (r1 - r0))]));
    // A flap of the split film, peeled out and hanging by one end: it keeps the film's own spot on the sheet.
    const A = rings[r0 + 1][j0].clone(), B = rings[r1][j0].clone(), tip = rings[r0 + 1][j0 + 1].clone().multiply(new THREE.Vector3(1.22, 0.7, 1.22));
    const f = (j) => (j - sides / 4) / (sides / 2), fu = [halfUV(0, f(j0), vOf(r0 + 1) * split), halfUV(0, f(j0), vOf(r1) * split), halfUV(0, f(j0 + 1), vOf(r0 + 1) * split)];
    body.push(tri(A, tip, B, [fu[0], fu[2], fu[1]]), tri(A, B, tip, [[u0 + 0.01, v0 + 0.01], [u0 + 0.01, v1 - 0.01], [u1 - 0.02, v0 + 0.05]]));
  }

  // ---------- The neck and its closure ----------
  const neck = [], marks = [];
  const nAng = (j) => -Math.PI / 2 + (j / NS) * Math.PI * 2;   // j = 0 faces -X, so the halves split on vertices
  const hex = (y, rx, rz, gather = 0, lift = null) => Array.from({ length: NS + 1 }, (_, j) => {
    const a = nAng(j % NS), k = 1 + gather * (j % 2 ? 1 : -1);
    return new THREE.Vector3(rx * k * Math.sin(a), lift ? lift(j % NS) : y, rz * k * Math.cos(a));
  });
  const nv = (y) => split + (1 - split) * THREE.MathUtils.clamp((y - topY0) / N, 0, 1);
  const neckHalves = (list, smooth) => halfLofts(list, NS, (h, i, f) => halfUV(h, f, nv(list[i][0].y)), null, smooth);
  const topR = profile.at(-1)[1];
  let pinchY = null;

  if (!open) {
    // guess 5: the neck is a short cone from the body's top to the pinch, with one ring between. Tied, the pinch sits two thirds
    // up, below a frill a third of the neck long (recipe); knotted, halfway, below the knot and its ears.
    pinchY = topY0 + N * (closure === "knotted" ? 0.5 : 2 / 3);
    const root = hex(topY0 - H * 0.01, topR * hw, topR * hd), mid = hex(topY0 + (pinchY - topY0) * 0.45, Math.max(rp * 1.35, topR * hw * 0.6), Math.max(rp * 1.2, topR * hd * 0.6), 0.12), pinch = hex(pinchY, rp, rp, 0.08);
    neck.push(...neckHalves([root, mid, pinch], "neck"));
    if (closure === "knotted") {   // guess 11: a six-sided knot over the pinch, and two short ears reaching the top of the neck
      const knot = [[0.9, 0.5], [1.7, 0.58], [1.45, 0.7], [0.02, 0.78]].map(([r, h]) => hex(topY0 + N * h, rp * r, rp * r));
      const [u0, v0, u1, v1] = UV.knot, geos = [];
      geos.push(loft(knot, (i, j) => [u0 + (u1 - u0) * (j / NS), v0 + (v1 - v0) * 0.6 * (i / 3)]));
      for (const side of [-1, 1]) {
        const y = topY0 + N * 0.72;
        const a = new THREE.Vector3(side * rp * 0.1, y, rp * 0.85), b = new THREE.Vector3(side * rp * 0.1, y, -rp * 0.85), c = new THREE.Vector3(side * rp * 1.5, y, 0);
        const tip = new THREE.Vector3(side * rp * 2.6, topY0 + N * (side > 0 ? 1 : 0.94), side * rp * 0.4);
        const m3 = new THREE.Vector3().add(a).add(b).add(c).add(tip).multiplyScalar(0.25);
        for (const [p, q, r] of [[a, b, tip], [b, c, tip], [c, a, tip]]) geos.push(outward(p, q, r, m3, [[u0, v0 + (v1 - v0) * 0.65], [u0 + (u1 - u0) * 0.5, v0 + (v1 - v0) * 0.65], [u0 + (u1 - u0) * 0.25, v1]]));
      }
      extra.push({ name: "knotted", geos });
    } else {   // a band round the pinch with a short frill of loose ends above it (recipe). guess 12: the frill's shape
      const waist = hex(pinchY + N * 0.12, rp * 1.5, rp * 1.35, 0.15), hem = hex(0, rp * 2.2, rp * 1.9, 0.2, (j) => topY0 + N * (j % 2 ? 0.88 : 1));
      neck.push(...neckHalves([pinch, waist, hem], "frill"));
      neck.push(...neckHalves([hem, waist, pinch].map((r) => r.map((p) => new THREE.Vector3(p.x * 0.94, p.y, p.z * 0.94))), "frill inside"));
      if (closure === "drawstring tied in a bow") extra.push({ name: "drawstring tied in a bow", geos: bow(rp, pinchY, N, nAng, NS) });
      else marks.push(["twist tie", new THREE.Vector3(0, pinchY, rp), "neck"]);   // guess 12: the twist tie is thinner than 6 mm, so printed (shared lists); guess 27: it leaves a marker
    }
  } else {
    // guess 15: open. The recipe: the neck loose and folded down round a shallow, wide mouth, opened toward the camera, with a
    // dark inside printed on it. The probe's: the film rises a quarter of the neck, folds down outside, and the floor sits `dip`
    // of the neck below the rim's top. Wide, so it takes the body's sides, not the neck's 6.
    // The recipe: `neck` still measures the film above the neck's start. Folded down, about a quarter of it stands above the start
    // and the rest hangs outside as the rim. guess 29: the rim hangs straight down outside the body's gather, the rest of the
    // film's length below the fold, a little wider than the body there; it isn't tipped with the mouth, so it clears the body.
    const r0 = OPEN_TOP[1], up = 0.28, fall = 1 - up;
    const base = ring(topY0, r0 * hw, r0 * hd), rimTop = ring(topY0 + N * up, 0.43 * hw, 0.43 * hd, 0.04);
    const lipY = topY0 + N * up - N * fall, widthAt = (y) => {   // the body's width share at a height, gather included
      const t = y / H; let k = profile.findIndex((r) => r[0] >= t); if (k <= 0) k = 1;
      const [ta, fa, ga] = profile[k - 1], [tb, fb, gb] = profile[k], f = THREE.MathUtils.clamp((t - ta) / (tb - ta || 1), 0, 1);
      return (fa + (fb - fa) * f) * (1 + ga + (gb - ga) * f);
    };
    const lipW = Math.max(0.47, widthAt(lipY) * 1.08), lip = ring(lipY, lipW * hw, lipW * hd, 0.06);
    const floor = ring(topY0 + N * (up - dip), 0.3 * hw, 0.3 * hd), centre = floor.map(() => new THREE.Vector3(0, topY0 + N * (up - 0.04 - dip), 0));
    const lean = new THREE.Matrix4().makeRotationX(THREE.MathUtils.degToRad(14)), from = new THREE.Vector3(0, topY0, 0);   // tipped toward the front
    for (const r of [rimTop, floor, centre]) r.forEach((p) => p.sub(from).applyMatrix4(lean).add(from));
    const nvOpen = [split, split + (1 - split) * up, 1];   // the film up to the fold, then down to its end
    neck.push(...halfLofts([base, rimTop], sides, (h, i, f) => halfUV(h, f, nvOpen[i]), null, "rim"));
    neck.push(...halfLofts([lip, rimTop], sides, (h, i, f) => halfUV(h, f, nvOpen[2 - i]), null, "fold"));
    // The inside and its printed floor are the neck's too; their mesh keeps its own working name, so the extra shots can find it
    extra.push({ name: "mouth", geos: [loft([rimTop.map((p) => new THREE.Vector3(p.x * 0.97, p.y, p.z * 0.97)), floor], (i, j) => polar(UV.mouth, j, 1 - 0.3 * i)), loft([floor.map((p) => p.clone()), centre], (i, j) => polar(UV.mouth, j, 0.7 * (1 - i)))] });
  }

  if (bend || neckShrink !== 1) {   // carry the neck with the bent top, and tilt it
    const to = new THREE.Vector3();
    topRing.slice(0, sides).forEach((p) => to.add(p)); to.divideScalar(sides);
    const from = new THREE.Vector3(0, topY0, 0), deg = THREE.MathUtils.degToRad(neckTilt);
    const turn = tiltAxis === "x" ? new THREE.Matrix4().makeRotationX(deg) : new THREE.Matrix4().makeRotationZ(-deg);
    const carry = (v) => {
      v.sub(from);
      const k = THREE.MathUtils.clamp(v.y / (N * 0.4), 0, 1);   // the root of the neck stays on the body
      const ownV = v.clone().multiplyScalar(neckShrink).applyMatrix4(turn);
      const root = new THREE.Vector3(v.x * (to.y < topY0 ? 1.15 : 1), v.y * 0.3, v.z * (to.y < topY0 ? 1.15 : 1));
      v.copy(root.lerp(ownV, k)).add(to);
      v.y = Math.max(0.002, v.y);
      return v;
    };
    for (const g of [...neck, ...extra.flatMap((e) => e.geos)]) {
      const p = g.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) { carry(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); }
    }
    marks.forEach((m) => carry(m[1]));
  }

  // ---------- Texture and material ----------
  const parts = [{ name: "body", geos: body }, { name: "neck", geos: neck }, ...extra];
  finish(parts.flatMap((p) => p.geos));
  const texSize = spec.shared.classTable[cls].texture;
  const tex = textures(texSize, { film, string, mouth, halves, split, tie: !open && closure === "twist tie" ? (pinchY - topY0) / N : null, tight: !!L.tight, pressed: !!L.bulges, melted: damage === "melted" });
  const mat = new THREE.MeshStandardMaterial({ map: tex.map, normalMap: tex.normal, roughness: L.tight ? 0.27 : 0.4, metalness: 0, name: material });   // guess 17

  const group = new THREE.Group();
  group.name = "filled trash bag";
  for (const p of parts) group.add(Object.assign(new THREE.Mesh(merge(p.geos), mat), { name: p.name }));
  // The shared lists (agreed 2026-12-06): a bag's tie or knot counts its triangles apart, like a closure, up to 100
  for (const name of ["drawstring tied in a bow", "knotted"]) { const m = group.getObjectByName(name); if (m) m.userData.closure = true; }
  // The pivot: the middle of the ground patch, since a slumped or torn bag overhangs its feet (map part 3), on the ground
  const c = ground.slice(0, sides).reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(sides), minY = new THREE.Box3().setFromObject(group).min.y;
  group.children.forEach((m) => m.geometry.translate(-c.x, -minY, -c.z));
  for (const [name, p, on] of marks) group.add(marker(name, [p.x - c.x, p.y - minY, p.z - c.z], on));

  // The sizes this model should have. Other lumps take the recipe's moves; slump tips the neck and open folds it down, so the
  // neck isn't measured on them. The corner may pass the filled width by the corner reach (spec).
  const sizes = { ...s, "filled height": s["filled height"] * L.h, "filled width": s["filled width"] * L.w + (corner ? s["corner reach"] : 0), "filled depth": s["filled depth"] * L.w, neck: s.neck * L.neck };
  if (open || L.sag) delete sizes.neck;
  return { group, canvas: tex.canvas, normalCanvas: tex.normalCanvas, texSize, named, sides, material, sizes, state, lump, closure, corner, frontUV: halfUV(0, 0.5, split * 0.37), frontMesh: "body" };
}

// ---------- Shapes ----------

// Joins rows of points. Faces out when rows go up and points run with the angle.
function loft(rows, uv, skip = null) {
  const n = rows[0].length, pos = [], uvs = [], idx = [];
  rows.forEach((r, i) => r.forEach((p, j) => { pos.push(p.x, p.y, p.z); uvs.push(...uv(i, j)); }));
  const same = (a, b) => rows[(a / n) | 0][a % n].distanceTo(rows[(b / n) | 0][b % n]) < 1e-9;
  const add = (a, b, c) => { if (!same(a, b) && !same(b, c) && !same(a, c)) idx.push(a, b, c); };
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - 1; j++) {
    if (skip?.(i, j)) continue;
    const a = i * n + j, b = a + 1, c = a + n, d = c + 1;
    add(a, b, c); add(b, d, c);
  }
  return geometry(pos, uvs, idx);
}

// A closed loft split into its front half (-X round the front to +X) and back half, each on its own half of the sheet.
// `uv(half, row, f)` gives a point's place, f running 0 to 1 across the half. `skip(row, j)` leaves faces out by their ring index.
function halfLofts(rings, n, uv, skip, smooth) {
  const q = n / 4, cols = [[], []];
  for (let k = 0; k <= 2 * q; k++) { cols[0].push(q + k); cols[1].push((3 * q + k) % n); }
  if (!Number.isInteger(q)) {   // an odd quarter, like the neck's 6 sides: split on vertices 0 (-X) and n/2 (+X)
    cols[0] = Array.from({ length: n / 2 + 1 }, (_, k) => k); cols[1] = Array.from({ length: n / 2 + 1 }, (_, k) => (n / 2 + k) % n);
  }
  return cols.map((c, h) => {
    const g = loft(rings.map((r) => c.map((j) => r[j])), (i, k) => uv(h, i, k / (c.length - 1)), skip ? (i, k) => skip(i, c[k]) : null);
    g.userData.smooth = smooth;
    return g;
  });
}

function geometry(pos, uvs, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}

const tri = (a, b, c, uv) => geometry([a, b, c].flatMap((p) => p.toArray()), uv.flat(), [0, 1, 2]);

function outward(a, b, c, middle, uv) {
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
  return n.dot(new THREE.Vector3().subVectors(a, middle)) >= 0 ? tri(a, b, c, uv) : tri(a, c, b, [uv[0], uv[2], uv[1]]);
}

// guess 12: the drawstring: a 14 mm band round the pinch with the neck's 6 sides, two flat loops and two tails at the front, in a 12 mm strap
function bow(rp, y, N, nAng, NS) {
  const [u0, v0, u1, v1] = UV.string, geos = [];
  const band = [[1.12, -7], [1.4, 0], [1.12, 7]].map(([k, dy]) => Array.from({ length: NS + 1 }, (_, j) => {
    const a = nAng(j % NS), r = rp * k;
    return new THREE.Vector3(r * Math.sin(a), y + mm(dy), r * Math.cos(a));
  }));
  geos.push(loft(band, (i, j) => [u0 + (u1 - u0) * (j / NS), v0 + (v1 - v0) * 0.25 * (i / 2)]));
  const sheet = (inner, outer) => {   // two rows of points, drawn from both sides
    const uv = (i, j) => [u0 + (u1 - u0) * (j / (inner.length - 1)), v0 + (v1 - v0) * (0.4 + 0.5 * i)];
    geos.push(loft([inner, outer], uv), loft([outer.map((p) => p.clone()), inner.map((p) => p.clone())], (i, j) => uv(1 - i, j)));
  };
  const z = rp * 1.55, strap = mm(12), len = Math.max(rp * 2.6, mm(45));
  for (const side of [-1, 1]) {
    const cx = side * (rp * 0.4 + len / 2), cy = y + N * 0.06, a = len / 2, b = Math.min(N * 0.22, len * 0.36);
    const loop = (ra, rb) => Array.from({ length: 7 }, (_, j) => { const t = (j / 6) * Math.PI * 2; return new THREE.Vector3(cx + Math.cos(t) * ra * side, cy + Math.sin(t) * rb + Math.cos(t) * rb * 0.35, z + rp * 0.5 * (1 + Math.cos(t))); });
    sheet(loop(a - strap, b - strap * 0.8), loop(a, b));
    const tail = (dx) => [new THREE.Vector3(side * rp * 0.25 + dx, y, z), new THREE.Vector3(side * rp * 1.2 + dx, y - N * 0.25, z + rp), new THREE.Vector3(side * rp * 1.8 + dx, y - N * 0.48, z + rp * 1.7)];
    sheet(tail(-strap / 2), tail(strap / 2));
  }
  return geos;
}

// Going up: a ring between each named pair of teardrop rings, on the curve through their neighbours (Catmull-Rom), at the
// place halfway between theirs. No new ring passes the widest ring or the top, so no size grows.
function between(list, pairs) {
  const out = [];
  list.forEach((r, i) => {
    out.push(r);
    const nx = list[i + 1];
    if (!nx || !pairs.some(([a, b]) => r[3] === a && nx[3] === b)) return;
    const p0 = list[i - 1] ?? r, p3 = list[i + 2] ?? nx;
    out.push([...[0, 1, 2].map((k) => (-p0[k] + 9 * r[k] + 9 * nx[k] - p3[k]) / 16), (r[3] + nx[3]) / 2]);
  });
  return out;
}

// Scales rings so the whole lump is exactly W wide and D deep.
function fitBox(rings, W, D) {
  const all = rings.flat();
  const ex = (k) => Math.max(...all.map((p) => p[k])) - Math.min(...all.map((p) => p[k]));
  const kx = W / ex("x"), kz = D / ex("z");
  all.forEach((p) => { p.x *= kx; p.z *= kz; });
}

function fractions(line) {
  const len = [0];
  for (let i = 1; i < line.length; i++) len.push(len[i - 1] + line[i].distanceTo(line[i - 1]));
  return len.map((l) => l / len.at(-1));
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

// ---------- Texture ----------

const cache = new Map();
function textures(size, opts) {
  const key = JSON.stringify([size, opts]);
  if (!cache.has(key)) {
    const color = canvasTexture(size, (ctx, n) => paint(ctx, n, opts));
    const height = canvasTexture(size, (ctx, n) => folds(ctx, n, opts));
    const normalCanvas = normals(soften(height.canvas, size / 220), 7);
    const normal = new THREE.CanvasTexture(normalCanvas);
    normal.anisotropy = 4;
    cache.set(key, { map: color.texture, canvas: color.canvas, normal, normalCanvas });
  }
  return cache.get(key);
}

function paint(ctx, n, { film, string, mouth, halves, split, tie, melted }) {
  const rect = ([u0, v0, u1, v1], c) => { ctx.fillStyle = c; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  rect([0, 0, 1, 1], film);
  const [cu, cv, cr] = UV.mouth, g = ctx.createRadialGradient(cu * n, cv * n, 0, cu * n, cv * n, (cr + 0.004) * n);
  g.addColorStop(0, mouth); g.addColorStop(0.68, mouth); g.addColorStop(1, "#141518");   // the floor, then the inside wall
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cu * n, cv * n, (cr + 0.004) * n, 0, 7); ctx.fill();
  rect(UV.string, string);
  rect(UV.broken, "#050505");
  ctx.fillStyle = "#6a6e76"; ctx.fillRect(UV.broken[0] * n, UV.broken[1] * n, 0.025 * n, (UV.broken[3] - UV.broken[1]) * n);   // a thin pale strip for the torn edge
  for (const [u0, v0, u1, v1] of halves) {
    const vAt = (k) => v0 + (v1 - v0) * (split + (1 - split) * k);
    if (tie != null) rect([u0, vAt(tie) - 0.008, u1, vAt(tie) + 0.008], string);   // guess 12: the twist tie, printed round the pinch, about 16 mm
    if (melted) for (let i = 0; i < 4; i++) {   // guess 22: a few holes with beaded edges (shared lists), on the lower body
      const x = (u0 + (u1 - u0) * (0.15 + 0.23 * i)) * n, y = (v0 + (v1 - v0) * split * (0.15 + 0.12 * ((i * 7) % 4))) * n, r = n * (0.012 + 0.006 * (i % 2));
      ctx.fillStyle = "#4a4d52"; ctx.beginPath(); ctx.ellipse(x, y, r * 1.5, r * 1.2, i, 0, 7); ctx.fill();
      ctx.fillStyle = "#020202"; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.8, i, 0, 7); ctx.fill();
    }
  }
}

// guess 18: the folds, as heights for the normal map: long folds down from the neck, creases on the sides, wrinkles above the ground
function folds(ctx, n, { tight, pressed, halves, split }) {
  ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, n, n);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const stroke = (pts, width, up, [x0, y0, x1, y1]) => {
    ctx.save(); ctx.beginPath(); ctx.rect(x0 * n, y0 * n, (x1 - x0) * n, (y1 - y0) * n); ctx.clip();
    for (let k = 4; k >= 1; k--) {
      ctx.strokeStyle = up ? "rgba(255,255,255,0.17)" : "rgba(0,0,0,0.17)";
      ctx.lineWidth = (width * k) / 4; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); pts.forEach(([u, v], i) => (i ? ctx.lineTo(u * n, v * n) : ctx.moveTo(u * n, v * n))); ctx.stroke();
    }
    ctx.restore();
  };
  for (const [u0, v0, u1, v1] of halves) {
    const w = u1 - u0, top = v0 + (v1 - v0) * split, h = top - v0, clip = [u0, v0, u1, top];
    const long = tight ? 5 : 10;
    for (let i = 0; i < long; i++) {
      const u = u0 + w * (i + 0.2 + rnd() * 0.6) / long, len = h * (0.18 + rnd() * (tight ? 0.18 : 0.38)), lean = (u - (u0 + w / 2)) * 0.5 + (rnd() - 0.5) * 0.04;
      stroke([[u, top], [u + lean * 0.35, top - len * 0.5], [u + lean, top - len]], n * (0.012 + rnd() * 0.012), i % 2 === 0, clip);
    }
    for (let i = 0; i < (tight ? 4 : 17); i++) {
      const u = u0 + w * rnd(), v = v0 + h * (0.15 + rnd() * 0.55), du = (rnd() - 0.5) * 0.12 * w * 2, dv = (rnd() - 0.5) * h * 0.25;
      stroke([[u, v], [u + du * 0.5 + 0.008, v + dv * 0.5], [u + du, v + dv]], n * (0.006 + rnd() * 0.012), rnd() > 0.5, clip);
    }
    for (let i = 0; i < (tight ? 5 : 15); i++) {
      const u = u0 + w * rnd(), v = v0 + h * rnd() * 0.14, du = (0.02 + rnd() * 0.05) * w * 2;
      stroke([[u, v], [u + du, v + (rnd() - 0.5) * h * 0.04]], n * 0.007, rnd() > 0.5, clip);
    }
    if (pressed) for (const [a0, t0] of BULGES) {   // sharp creases round each thing pushing through, on the half that holds it
      const front = Math.abs(a0) <= 90, mine = (u0 < 0.5) === front;
      if (!mine) continue;
      const f = front ? (a0 + 90) / 180 : ((a0 + 360) % 360 - 90) / 180, u = u0 + w * f, v = v0 + h * t0 * 0.85;
      for (let k = 0; k < 6; k++) { const a = (k / 6) * 6.28 + rnd(); stroke([[u + Math.cos(a) * 0.05 * w * 2, v + Math.sin(a) * h * 0.1], [u + Math.cos(a) * 0.11 * w * 2, v + Math.sin(a) * h * 0.22]], n * 0.012, k % 2 === 0, clip); }
    }
    for (let i = 0; i < 8; i++) { const u = u0 + w * (i + 0.5) / 8; stroke([[u, top], [u + (rnd() - 0.5) * 0.02, v1]], n * 0.016, i % 2 === 0, [u0, top, u1, v1]); }   // the neck's gathers
  }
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
    const dx = (at(x + 2, y) - at(x - 2, y)) * strength, dy = (at(x, y - 2) - at(x, y + 2)) * strength;   // canvas rows run down, v runs up
    const l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

// ---------- Measuring ----------

// The filled sizes are the body mesh's box; the neck is everything above the body's top (recipe step 4: tip, knot and bow included)
export function measure(model) {
  const body = points(model.group, (o) => o.name === "body"), all = points(model.group);
  const span = (list, k) => (Math.max(...list.map((p) => p[k])) - Math.min(...list.map((p) => p[k]))) * 1000;
  const bodyTop = Math.max(...body.map((p) => p.y));
  const out = {
    "filled height": { value: bodyTop * 1000, part: "body" },
    "filled width": { value: span(body, "x"), part: "body" },
    "filled depth": { value: span(body, "z"), part: "body" },
    neck: { value: (Math.max(...all.map((p) => p.y)) - bodyTop) * 1000, part: "neck" },
  };
  const rx = out["filled width"].value / 2, rz = out["filled depth"].value / 2, n = model.sides;
  let girth = 0;   // round the widest ring, along the polygon's edges
  for (let j = 0; j < n; j++) { const a = (j / n) * 6.283185307, b = ((j + 1) / n) * 6.283185307; girth += Math.hypot(rx * (Math.sin(b) - Math.sin(a)), rz * (Math.cos(b) - Math.cos(a))); }
  out["girth at the widest ring"] = { value: girth, part: `${girth.toFixed(0)} mm` };
  return out;
}

// Checks one corner of the ranges for sizes that can't fit together.
export function fits(spec, given) {
  const { sizes: s } = resolve(spec.facts, null, given);
  const problems = [];
  const film = s["filled depth"] / 2 + s["filled height"] + s.neck;   // the least film from the middle of the bottom to the top of the neck
  if (film > s["flat length"] + 0.5) problems.push(`not enough film: under the bottom, up the side and the neck take at least ${film.toFixed(0)} mm of a ${s["flat length"].toFixed(0)} mm flat length`);
  if (s["filled height"] < s["filled depth"]) problems.push(`not a standing bag: ${s["filled height"].toFixed(0)} mm tall and ${s["filled width"].toFixed(0)} × ${s["filled depth"].toFixed(0)} mm round`);
  if (s.neck < s["flat width"] * 0.08 * 1.5) problems.push(`the pinch (${(s["flat width"] * 0.08).toFixed(0)} mm across, recipe) is nearly as wide as the neck is tall (${s.neck.toFixed(0)} mm)`);
  return problems;
}

// Named parts (map part 3): the body; the neck, a must-have piece of the main shape that a size names; a pick's piece takes the
// chosen option's words ("knotted", "drawstring tied in a bow"). The twist tie is printed and leaves a marker.
const PART_OF = (n) => ({ body: "body", neck: "neck", mouth: "neck", knotted: "knotted", "drawstring tied in a bow": "drawstring tied in a bow" })[n] ?? n;

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
