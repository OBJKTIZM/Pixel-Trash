// Probe: drink can, third round, with a quick check on draft 1.1. Builds every variant, state and one damage from spec.json, and measures them back.
// Built only from the spec, the shared lists, the map's rules (parts 3 and 6) and the spun profile recipe page. Each "guess N"
// is explained in report.md. A variant's differences are read from resolve() and its `without`: its sizes, parts, states and picks.
// Never from its name, except where `named` says so.
import { THREE, mm, resolve, spin, flat, finish, points, box, canvasTexture, upright, nameParts, point, curveAt, detailAt, smoother, marker } from "../tools/probe.js";

export const damages = ["crushed from the side"];   // the one damage this probe builds
export const showcase = ["early stay tab", "pull ring", "flat top"];

// The shared lists: small objects take 10 to 16 sides and are built at 12; the steps move from there.
export const AS_BUILT_SIDES = 12;

// Triangle steps, in the shared lists' order. The tab or ring is a must-have, so rule 1 keeps it; the opening, tear strip and
// punched holes are already printed. The 7 rings are named in the spec, so rule 2 keeps them all; only the dome's inside ring goes.
// Rule 3: the pull ring is already at 6 sides. Rule 6: the can goes to the class's lowest count, 10.
// Going up runs backwards (agreed 2026-12-06): the class's top count in one step, small round parts back to 12, then a ring each
// side of a curve's middle.
export const ladder = {
  down: [
    { rule: 2, what: "the bottom's dome drops its middle ring, which only smooths it (guess 5)", set: { domeRing: false } },
    { rule: 6, what: "the can drops from 12 sides to 10, the small class's lowest", set: { sides: 10 } },
  ],
  up: [
    { rule: 6, what: "the can goes from 12 sides to 16, the small class's top", set: { sides: 16 } },
    // step guess: the pull ring is a small round part, so going up takes it from 6 sides to 12
    { rule: 3, what: "the pull ring goes from 6 sides to 12", set: { ringSides: 12 } },
    { rule: 2, what: "the shoulder's curve gets a ring each side of its middle", set: { smoothShoulder: true } },
    { rule: 2, what: "the foot's curve gets a ring each side of its middle", set: { smoothFoot: true } },
  ],
};

// Texture layout, in UV. guess 15: the gap between parts is 6 px or more at 512, and the broken-edge spot is 30 px square.
const UV = {
  label: [0, 0.52, 1, 1],
  shoulder: [0, 0.405, 1, 0.505],
  rimOuter: [0, 0.365, 1, 0.385],
  rimTop: [0, 0.345, 1, 0.365],
  rimInner: [0, 0.325, 1, 0.345],
  foot: [0, 0.285, 1, 0.305],           // aluminum: the foot
  seam: [0, 0.285, 1, 0.305],           // steel: the bottom seam's underside, in the same place
  recess: [0, 0.265, 1, 0.285],         // steel: the wall inside the bottom seam
  lid: [0.125, 0.125, 0.115],           // centre u, v and radius
  bottom: [0.375, 0.125, 0.115],
  tab: [0.51, 0.015, 0.73, 0.235],
  broken: [0.77, 0.015, 0.83, 0.075],
};
export const brokenSpot = UV.broken;

// The sizes a variant's `without` drops (format 6): read from its block, not its name.
const withoutOf = (spec, variant) => new Set((spec.facts.variants?.[variant]?.without || []).map((w) => String(w).split(",")[0].trim()));

// Everything the facts say about one model, worked out once. Lengths here are in mm.
function plan(spec, { variant, state, sizes, given = {} }) {
  const r = resolve(spec.facts, variant, sizes, given);
  const without = withoutOf(spec, variant);
  const s = Object.fromEntries(Object.entries(r.sizes).filter(([k]) => !without.has(k)));
  const named = [];
  const stayTab = r.fixed.includes("stay tab");
  const pullRing = r.loose.includes("pull ring");
  const tearStrip = r.fixed.includes("tear strip");
  const opening = r.fixed.includes("opening");
  const punched = r.fixed.includes("punched holes");
  const opened = state === "opened";
  // The lid design pick: the variant's own, or the first option (the template: picks list their default first).
  const lidDesign = stayTab ? r.picks["lid design"] ?? String(spec.facts.picks["lid design"]).split(/,\s*(?:or\s+)?|\s+or\s+/)[0] : null;

  const R = s["body diameter"] / 2, rn = s["neck top diameter"] / 2, rimW = s["rim width"], rimH = s["rim height"], H = s.height;
  const neckTopY = H - rimH, bodyTop = neckTopY - (s["neck height"] ?? 0);   // neck height runs from the body's top to the neck's top
  const rf = s["foot diameter"] / 2, rise = s["foot rise"], dome = s["dome depth"];
  const seamed = rise === 0 && rf >= R;                                        // the steel bottom, read from the sizes
  const lidR = rn, lidY = H - s["lid below rim"];
  return { r, s, named, stayTab, pullRing, tearStrip, opening, punched, opened, lidDesign, R, rn, rimW, rimH, H, neckTopY, bodyTop, rf, rise, dome, seamed, lidR, lidY };
}

// ---------- Shapes printed on or lying on the lid. x to the right, z toward the front, in mm ----------

const sixSided = (w, l, cz, end = 0.25) => [[-w / 2, cz - l / 2 + l * end], [0, cz - l / 2], [w / 2, cz - l / 2 + l * end], [w / 2, cz + l / 2 - l * end], [0, cz + l / 2], [-w / 2, cz + l / 2 - l * end]];
const oval = (w, l, cz) => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [(w / 2) * Math.sin(a), cz + (l / 2) * Math.cos(a)]; });
// guess 9: the teardrop's narrow end points at the rivet
const teardrop = (w, l, cz) => [[0, -0.5], [0.22, -0.34], [0.42, -0.08], [0.5, 0.15], [0.4, 0.37], [0.18, 0.48], [0, 0.5], [-0.18, 0.48], [-0.4, 0.37], [-0.5, 0.15], [-0.42, -0.08], [-0.22, -0.34]].map(([x, z]) => [x * w, cz + z * l]);
// guess 18: the wide pear-shaped mouth is rounder than the teardrop, its narrow end blunt, its wide end square to the rim
const pear = (w, l, cz) => [[0, -0.5], [0.24, -0.44], [0.34, -0.22], [0.42, 0.02], [0.5, 0.24], [0.46, 0.42], [0.26, 0.5], [0, 0.5], [-0.26, 0.5], [-0.46, 0.42], [-0.5, 0.24], [-0.42, 0.02], [-0.34, -0.22], [-0.24, -0.44]].map(([x, z]) => [x * w, cz + z * l]);
// guess 11: the tear strip's outline, a narrow nose at its near end widening to the opening's width. The spec: it is the opening's
// score, from the rivet to the opening's far end, and opened the hole it leaves is the opening, so it runs the opening's length.
const tearShape = (w, l, z0) => [[0, 0], [0.14, 0.12], [0.2, 0.35], [0.42, 0.55], [0.5, 0.72], [0.38, 0.9], [0.16, 0.98], [0, 1], [-0.16, 0.98], [-0.38, 0.9], [-0.5, 0.72], [-0.42, 0.55], [-0.2, 0.35], [-0.14, 0.12]].map(([x, z]) => [x * w, z0 + z * l]);
// guess 13: a triangle pointing in, its base's two ends on the lid's edge, its tip toward the middle. Width across, length in.
const triangle = (w, l, lidR, f) => { const zb = Math.sqrt(Math.max(lidR ** 2 - (w / 2) ** 2, 0)); return [[-w / 2, f * zb], [0, f * (zb - l)], [w / 2, f * zb]]; };
const NEAR_RIM = 2;   // the spec: the opening's far end is 2 mm inside the lid's edge

function lidPrint(p) {
  const { s, lidR, stayTab, pullRing, tearStrip, punched, opened, lidDesign } = p;
  const holes = [], scores = [];   // the spec: a sealed opening is a score line, an opened one pushed in
  if (punched) {
    if (opened) {
      const w = s["punched hole width"], l = s["punched hole length"];
      holes.push({ kind: "punched hole", poly: triangle(w, l, lidR, 1) }, { kind: "punched hole", poly: triangle(w, l, lidR, -1) });
    }
  } else if (pullRing && tearStrip) {   // sealed, the tear strip is scored; opened, it is torn out and the opening is a hole
    const l = s["opening length"];
    (opened ? holes : scores).push({ kind: opened ? "opening" : "tear strip", poly: tearShape(s["opening width"], l, lidR - NEAR_RIM - l) });
  } else if (stayTab) {   // the spec: the opening runs from just in front of the rivet to 2 mm inside the lid's edge
    const shape = lidDesign === "small oval opening" ? oval : lidDesign === "wide pear-shaped mouth" ? pear : teardrop;
    const l = s["opening length"], cz = lidR - NEAR_RIM - l / 2;
    (opened ? holes : scores).push({ kind: "opening", poly: shape(s["opening width"], l, cz) });
  }
  return { holes, scores };
}

// ---------- Building ----------

function buildModel(spec, { variant, state = "sealed", damage = null, sizes = {}, picks = {}, switches = {}, curves = {}, step = 0, skip = [], tints = {} }) {
  const detail = damage ? {} : detailAt(ladder, step, skip);   // damaged models stay as built
  const p = plan(spec, { variant, state, sizes, given: { picks, switches } });
  const { r, s, stayTab, pullRing, opened } = p;
  const cls = spec.classes[variant]?.class ?? "small";
  const [loSides, hiSides] = [spec.shared.classTable[cls].sides[0], spec.shared.classTable[cls].sides.at(-1)];
  const sides = Math.min(Math.max(detail.sides ?? AS_BUILT_SIDES, loSides), hiSides);
  // step guess: a flat disc's UVs shrink inside the 12-sided one at any other count, so no step uses a texel the model as built doesn't
  const k = sides === AS_BUILT_SIDES ? 1 : Math.cos(Math.PI / AS_BUILT_SIDES);
  const [R, rn, rimW, rimH, H, neckTopY, bodyTop, rf, rise, dome, lidR, lidY] = [p.R, p.rn, p.rimW, p.rimH, p.H, p.neckTopY, p.bodyTop, p.rf, p.rise, p.dome, p.lidR, p.lidY].map(mm);
  const extra = damage ? 4 : 0;                                                // guess 14: damage adds 4 body rings to bend
  const polar = ([u, v, rad]) => ({ polar: [u, v, rad * k] });
  const sections = [];   // { mesh, profile, uv, smooth }
  const add = (mesh, profile, uv, smooth) => sections.push({ mesh, profile, uv, smooth });

  // The bottom
  if (p.seamed) {
    // The spec: the seam stands out past the body by the rim width and is the rim height tall; the foot diameter is the body's, so
    // its inner edge is the body wall. The bottom is set up inside it by the dome depth. guess 6: its outer shape mirrors the rim's
    // (guess 2): a flat ring underneath, then one face back up to the body wall at the rim height.
    add("bottom", [[0, dome], [R, dome]], polar(UV.bottom));
    add("bottom", [[R, dome], [R, 0]], { rect: UV.recess });
    add("bottom", [[R, 0], [R + rimW, 0]], { rect: UV.seam });
    add("bottom", [[R + rimW, 0], [R, rimH]], { rect: UV.seam });
  } else {          // guess 5: one ring between the dome's middle and the foot's edge
    add("bottom", detail.domeRing === false ? [[0, dome], [rf, 0]] : [[0, dome], [rf * 0.55, dome * 0.7], [rf, 0]], polar(UV.bottom));
  }

  // The seven rings: foot edge, top of foot curve, body bottom, body top, shoulder curve, neck top, rim top.
  // Rings that fall on top of each other (no foot, no neck) are left out, so no triangle has zero area.
  // A curve's middle ring sits halfway up and three quarters of the way out from its narrow end, unless a drag moves it, up to
  // about 0.8 out (the recipe's step 2).
  const footLo = [rf, 0], footHi = [R, rise], shLo = [R, bodyTop], shHi = [rn, neckTopY];
  const foot = curveAt(footLo, footHi, curves["foot curve"], [rf + (R - rf) * 0.75, rise * 0.5]);
  const sh = curveAt(shLo, shHi, curves["shoulder curve"], [rn + (R - rn) * 0.75, bodyTop + (neckTopY - bodyTop) * 0.5]);
  if (!p.seamed) add("foot", detail.smoothFoot ? smoother(footLo, foot.at, footHi) : [footLo, foot.at, footHi], { rect: UV.foot }, "wall");
  const body = [[R, rise]];
  for (let i = 1; i <= extra; i++) body.push([R, rise + ((bodyTop - rise) * i) / (extra + 1)]);
  body.push([R, bodyTop]);
  add("body", body, { rect: UV.label }, "wall");
  const neck = p.neckTopY - p.bodyTop > 1e-6;
  if (neck) add("shoulder", detail.smoothShoulder ? smoother(shLo, sh.at, shHi) : [shLo, sh.at, shHi], { rect: UV.shoulder }, "wall");
  add("rim", [[rn, neckTopY], [rn + rimW, H]], { rect: UV.rimOuter });         // guess 2: the rim flares out in one face
  add("rim", [[rn + rimW, H], [rn, H]], { rect: UV.rimTop });                  // the spec: from above, a flat ring
  add("rim", [[rn, H], [rn, lidY]], { rect: UV.rimInner });
  add("lid", [[lidR, lidY], [0, lidY]], polar(UV.lid));

  const geos = sections.map((sec) => { const g = spin(sec.profile, sides, sec.uv); g.userData.smooth = sec.smooth; g.userData.mesh = sec.mesh; return g; });

  // Parts on the lid
  const extraParts = [];
  if (stayTab) {   // guess 7: six-sided, centred on the rivet, a flat face 0.8 mm above the lid. guess 10: opened, it lies fully flat
    const outline = sixSided(s["tab width"], s["tab length"], 0).map(([x, z]) => [mm(x), mm(z)]);
    extraParts.push(["tab", flat(outline, lidY + mm(0.8), UV.tab)]);
  }
  if (pullRing && !opened) {   // the spec: flat over the back half, its front edge just over the rivet. guess 12: 0.8 mm above the lid, 6 sides
    const ro = mm(s["ring diameter"] / 2), ri = mm(s["ring hole"] / 2), y = lidY + mm(0.8);
    const ring = spin([[ro, y], [ri, y]], detail.ringSides ?? 6, { rect: UV.tab });
    ring.translate(0, 0, -(ro + ri) / 2);
    extraParts.push(["pull ring", ring]);
  }

  // guess 14: crushed from the side squeezes the body's middle to 40% across X and bulges it 20% along Z, the shared lists' ends.
  // The rim and the foot's edge stay stiff.
  if (damage === "crushed from the side") {
    for (const g of geos) {
      const a = g.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const w = Math.sin(Math.PI * THREE.MathUtils.clamp((a.getY(i) - rise) / (bodyTop - rise), 0, 1));
        a.setX(i, a.getX(i) * (1 - 0.6 * w)); a.setZ(i, a.getZ(i) * (1 + 0.2 * w));
      }
    }
  }

  finish(geos);
  finish(extraParts.map(([, g]) => g));

  const print = lidPrint(p);
  const texSize = spec.shared.classTable[cls].texture;
  const tint = tintsOf(spec.facts, variant, { ...picks, ...tints });
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, p, print, k, tint));
  // guess 17: one material for every part. Aluminum and steel are drawn the same: looks are not written yet.
  const mat = new THREE.MeshStandardMaterial({ map: texture, metalness: 0.55, roughness: 0.38, name: r.material });
  const group = new THREE.Group();
  group.name = "drink can";
  // The spec's seven rings, for outline editing (map part 6), each at its front point. Rings that fall together are left out.
  const ring = (id, mesh, [rad, y], more) => point(id, mesh, "ring", [0, y, rad], more);
  group.userData.points = [
    ...(p.seamed ? [] : [ring("foot edge", "foot", footLo), ring("foot curve", "foot", foot.at, { curve: foot.curve })]),
    ring("body bottom", "body", footHi), ring("body top", "body", shLo),
    ...(neck ? [ring("shoulder curve", "shoulder", sh.at, { curve: sh.curve }), ring("neck top", "shoulder", shHi)] : []),
    ring("rim top", "rim", [rn + rimW, H]),
  ];
  for (const name of [...new Set(geos.map((g) => g.userData.mesh))]) group.add(Object.assign(new THREE.Mesh(mergeAll(geos.filter((g) => g.userData.mesh === name)), mat), { name }));
  for (const [name, g] of extraParts) group.add(Object.assign(new THREE.Mesh(g, mat), { name }));
  // guess 20: a printed fixed detail (the opening, the tear strip, the punched holes) leaves a marker over the lid, like a piece a
  // triangle step moves into the texture, so a click on the model still finds it
  const middle = (poly) => [poly.reduce((t, q) => t + q[0], 0) / poly.length, poly.reduce((t, q) => t + q[1], 0) / poly.length];
  for (const o of [...print.scores, ...print.holes]) {
    const [x, z] = middle(o.poly);
    group.add(marker(o.kind === "punched hole" ? `punched holes ${z > 0 ? "front" : "back"}` : o.kind, [mm(x), lidY, mm(z)], "lid"));
  }

  // The sizes this model should have: resolve's less the variant's `without`, and less the ones a state takes away.
  const want = { ...s };
  const drop = (...names) => names.forEach((n) => delete want[n]);
  if (pullRing && opened) drop("ring diameter", "ring hole");                  // the pull ring: "gone when opened"
  if (p.punched && !opened) drop("punched hole width", "punched hole length");  // the punched holes: "only when opened"

  return { group, canvas, texSize, named: p.named, sides, material: r.material, sizes: want, frontUV: [0.5, (UV.label[1] + UV.label[3]) / 2], print, plan: p, tint };
}

function mergeAll(geos) {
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

// The tints (the template): each zone's color is the one chosen in the browser (sent by zone name, in the tints or the picks), else
// the variant's own first color, else the object's first. "others" only says more colors are open. guess 16: what each color word
// looks like, and the label art, are placeholders; the tab's plain metal is drawn a shade lighter so it reads on the lid.
const TINT = { red: "#a8262d", "plain metal": "#b9bcbf", black: "#232427", gold: "#c9a23a" };
const firstWord = (list) => String(list ?? "").split(/,\s*(?:or\s+)?|\s+or\s+/).map((w) => w.trim()).filter((w) => w && w !== "others")[0];
function tintsOf(facts, variant, chosen = {}) {
  const own = facts.variants?.[variant]?.tints || {}, out = {};
  for (const [zone, list] of Object.entries(facts.tints || {})) {
    const word = chosen[zone] ?? firstWord(own[zone]) ?? firstWord(list);
    out[zone] = String(word).startsWith("#") ? word : zone === "tab" && word === "plain metal" ? "#d4d6d8" : TINT[word] ?? "#888888";
  }
  return out;
}

// Brand letters 25 mm tall (the map's rule for reading at 2 m).
function paint(ctx, n, p, print, k, tint) {
  const bare = TINT["plain metal"];
  const rect = ([u0, v0, u1, v1], color, bleed = 0.006) => { ctx.fillStyle = color; ctx.fillRect(u0 * n, (v0 - bleed) * n, (u1 - u0) * n, (v1 - v0 + 2 * bleed) * n); };
  const disc = ([u, v, rad], color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(u * n, v * n, (rad + 0.006) * n, 0, 7); ctx.fill(); };
  ctx.fillStyle = bare; ctx.fillRect(0, 0, n, n);
  // The shoulder and neck take the label background's tint; the label sits above them in the texture.
  rect([0, UV.shoulder[1], 1, 1], tint["label background"]);
  rect([0, UV.rimInner[1], 1, UV.rimOuter[3]], tint.lid);                       // the rim takes the lid's tint
  rect([0, UV.recess[1], 1, UV.foot[3]], bare);                                 // the foot (or the bottom seam) is bare metal
  disc(UV.lid, tint.lid);
  ctx.strokeStyle = "#8d9094"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(UV.lid[0] * n, UV.lid[1] * n, UV.lid[2] * k * n * 0.96, 0, 7); ctx.stroke();   // the lid's edge, so a plain lid reads apart from its rim
  disc(UV.bottom, bare);
  rect(UV.tab, tint.tab);
  rect(UV.broken, "#e4e6e8");                                                   // the spot for broken edges

  const [, v0, , v1] = UV.label, tall = v1 - v0, labelMM = p.bodyTop - p.rise;
  ctx.fillStyle = "#f2efe6"; ctx.fillRect(0, n * (v0 + tall * 0.2), n, n * 0.012); ctx.fillRect(0, n * (v0 + tall * 0.84), n, n * 0.012);
  const pxPerMM = (tall * n) / labelMM;
  ctx.font = `600 ${Math.round(25 * pxPerMM * 1.35)}px sans-serif`;             // cap height about 0.74 of the font size
  upright(ctx, "PROBE", n * 0.5, n * (v0 + tall * 0.52));

  // Lid prints. Lid mm to texture pixels, the same mapping spin's polar UV gives the lid.
  const [cu, cv, rad0] = UV.lid, rad = rad0 * k;
  const shape = (poly) => { ctx.beginPath(); poly.forEach(([x, z], i) => { const u = (cu + rad * (x / p.lidR)) * n, v = (cv + rad * (z / p.lidR)) * n; i ? ctx.lineTo(u, v) : ctx.moveTo(u, v); }); ctx.closePath(); };
  for (const o of print.scores) { ctx.strokeStyle = "#45484c"; ctx.lineWidth = 2; shape(o.poly); ctx.stroke(); }
  for (const o of print.holes) { ctx.fillStyle = "#141210"; shape(o.poly); ctx.fill(); }
  // The rivet, a dot at the middle of the tab's own texture area
  if (p.stayTab) { ctx.fillStyle = "#6d7074"; ctx.beginPath(); ctx.arc(((UV.tab[0] + UV.tab[2]) / 2) * n, ((UV.tab[1] + UV.tab[3]) / 2) * n, 0.014 * n, 0, 7); ctx.fill(); }
  if (p.pullRing) { ctx.fillStyle = "#6d7074"; ctx.beginPath(); ctx.arc(cu * n, cv * n, 3, 0, 7); ctx.fill(); }
}

// ---------- Measuring ----------

// Measures the sizes the spec names, from the mesh alone. Diameters both at the corners and across the flats.
// Openings and punched holes are printed, so they are measured from the printed shapes.
export function measure(model) {
  const { group, sides, print } = model;
  const of = (name) => points(group, (o) => o.name === name);
  const all = points(group);
  const ys = (P) => P.map((q) => q.y), maxR = (P) => Math.max(...P.map((q) => q.r));
  const flatOf = (d) => d * Math.cos(Math.PI / sides);
  const out = {};
  const dia = (name, r) => (out[name] = { corners: r * 2000, flats: flatOf(r * 2000) });
  const val = (name, metres, part) => (out[name] = { value: metres * 1000, part });

  const body = of("body"), rim = of("rim"), bottom = of("bottom"), shoulder = of("shoulder");
  const H = Math.max(...ys(all));
  val("height", H - Math.min(...ys(all)));
  dia("body diameter", maxR(body));
  // The neck's top is the top ring of whatever sits under the rim: the shoulder and neck, or the body when there is no neck.
  const under = shoulder.length ? shoulder : body;
  const neckTopY = Math.max(...ys(under));
  const neckR = maxR(under.filter((q) => Math.abs(q.y - neckTopY) < 1e-6));
  dia("neck top diameter", neckR);
  val("neck height", neckTopY - Math.max(...ys(body)));
  val("rim width", maxR(rim) - neckR, "rim, at the corners");
  val("rim height", H - neckTopY, "rim");
  val("lid below rim", H - Math.max(...ys(of("lid"))));
  // The foot's edge; on steel, the bottom seam's inner edge, where the body wall meets the base (the spec: the body's diameter)
  const bodyBase = body.filter((q) => q.y < 1e-6);
  dia("foot diameter", maxR(bodyBase.length ? bodyBase : all.filter((q) => q.y < 1e-6)));
  val("foot rise", Math.min(...ys(body)));
  val("dome depth", Math.max(...ys(bottom.filter((q) => q.r < 1e-6))));

  const extent = (P, k) => Math.max(...P.map((q) => q[k])) - Math.min(...P.map((q) => q[k]));
  const tab = of("tab");
  if (tab.length) { val("tab length", extent(tab, "z"), "tab"); val("tab width", extent(tab, "x"), "tab"); }
  const ring = of("pull ring");
  if (ring.length) {
    const n = ring.length / 2 - 1;   // the ring's own side count: two rings of (sides + 1) points
    const b = box(group.getObjectByName("pull ring")), c = b.getCenter(new THREE.Vector3());
    const rs = ring.map((q) => Math.hypot(q.x - c.x, q.z - c.z));
    dia("ring diameter", Math.max(...rs)); out["ring diameter"].flats = Math.max(...rs) * 2000 * Math.cos(Math.PI / n);
    dia("ring hole", Math.min(...rs)); out["ring hole"].flats = Math.min(...rs) * 2000 * Math.cos(Math.PI / n);
  }
  const printed = (kinds, prefix) => {
    const o = [...print.holes, ...print.scores].find((q) => kinds.includes(q.kind));
    if (!o) return;
    const xs = o.poly.map((q) => q[0]), zs = o.poly.map((q) => q[1]);
    out[`${prefix} width`] = { value: Math.max(...xs) - Math.min(...xs), part: "printed" };
    out[`${prefix} length`] = { value: Math.max(...zs) - Math.min(...zs), part: "printed" };
  };
  printed(["opening", "tear strip"], "opening");
  printed(["punched hole"], "punched hole");
  return out;
}

// ---------- Range test ----------

// Checks one corner of the ranges for parts that can't fit together.
export function fits(spec, sizes) {
  const p = plan(spec, { variant: null, state: "sealed", sizes });
  const { s, R, rn, rimW, rise, bodyTop, lidR, lidY, dome } = p;
  const problems = [];
  if (bodyTop <= rise) problems.push("no straight body left between the foot and the neck");
  if (rn > R + 1e-9) problems.push("the neck top is wider than the body");
  if (rn + rimW > R + 1e-9) problems.push("the rim stands out past the body, so the body is not the widest point");
  if ((s["neck height"] ?? 0) === 0 && rn < R - 1e-9) problems.push("no neck height to narrow in: the can steps in on a flat ledge");
  if (lidY <= dome) problems.push("the lid sits below the domed bottom");
  const inLid = (poly) => poly.every(([x, z]) => Math.hypot(x, z) <= lidR + 1e-6);
  const tabNose = s["tab length"] / 2;
  if (!inLid(sixSided(s["tab width"], s["tab length"], 0))) problems.push("the tab doesn't fit on the lid");
  const print = lidPrint(p).scores.find((o) => o.kind === "opening");
  if (print && !inLid(print.poly)) problems.push("the opening doesn't fit on the lid");
  const start = lidR - NEAR_RIM - s["opening length"];
  if (start > tabNose) problems.push("the opening starts past the tab's nose, so the nose doesn't cover it");
  if (start < 0) problems.push("the opening runs back past the rivet");
  return problems;
}

// Named parts (map part 3): the spun shape is the body, the lid is its own fixed detail, the tab is the stay tab. Printed fixed
// details keep their phrase's words: the opening, the tear strip, the punched holes (front first, then back).
const PART_OF = (n) => {
  if (n.startsWith("punched holes")) return ["punched holes", n];
  return { lid: "lid", tab: "stay tab", "pull ring": "pull ring", opening: "opening", "tear strip": "tear strip" }[n] ?? "body";
};

export function build(spec, options) {
  const model = buildModel(spec, options);
  nameParts(model.group, PART_OF);
  return model;
}
