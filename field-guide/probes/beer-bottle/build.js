// Probe: beer bottle, third round. Builds every variant, state and all five damages from spec.json, and measures them back.
// Built only from the spec, the shared lists and the map's rules. Each "guess N" is explained in report.md.
import { THREE, mm, resolve, spin, along, finish, points, canvasTexture, upright } from "../tools/probe.js";

export const damages = ["snapped", "shattered", "chipped", "cracked", "shot"];   // every damage the block lists
export const brokenSpot = [0.8, 0.04, 0.86, 0.1];   // the layout's spot for broken edges, which the map lets damage use
export const showcase = ["longneck 12 oz", "stubby", "bomber 22 oz", "forty 40 oz"];   // single views of all four

const MID_UP = 0.5;  // guess 2: the shoulder's middle ring sits halfway up the shoulder
const BULGE = { "rounded": 0.8, "long and sloped": 0.55 };   // guess 2: how far out that ring sits, from neck base (0) to body (1)
const PROUD = 0.3;   // guess 5: how far the labels sit off the glass
const inset = ([u0, v0, u1, v1], by = 0.01) => [u0 + by, v0 + by, u1 - by, v1 - by];   // the small plain spots keep paint round their faces, so no gap bleeds in

// Sizes for a variant, in mm (the range tests and the browser's sliders give mm, shares too), with any picks and switches given.
function sized(facts, variant, picks = {}, given = {}) {
  return resolve(facts, variant, picks, given);
}

// The profiles' rings, in mm. The spec lists them: foot's edge, body's bottom, body's top, shoulder's middle,
// neck's base, neck's top, lip's underside, lip's top.
function profile(s, shoulder) {
  const R = s["body diameter"] / 2, H = s.height, w = s["glass wall"], FOOT = s["foot radius"];   // the spec: the foot reaches this far up and in
  const bodyTop = s["body height"], neckBaseY = bodyTop + s["shoulder length"], lipY = H - s["finish height"];
  const rBase = s["neck base width"] / 2, rTop = s["neck top width"] / 2, rFin = s["finish diameter"] / 2;
  const midY = bodyTop + s["shoulder length"] * MID_UP, rMid = rBase + (R - rBase) * BULGE[shoulder];
  const wall = [[R - FOOT, 0], [R, FOOT], [R, bodyTop], [rMid, midY], [rBase, neckBaseY], [rTop, lipY]];   // guess 1: the foot's curve is one slanted band, smooth shaded
  const lip = [[rTop, lipY], [rFin, lipY], [rFin, H]];   // guess 3: the lip's underside is a flat ledge, level with the neck's top
  // guess 4: the inside is the same rings one wall in, measured sideways. The base is one wall thick, with the same round. The bore runs straight up through the lip.
  const inner = [[rTop - w, H], [rTop - w, lipY], [rBase - w, neckBaseY], [rMid - w, midY], [R - w, bodyTop], [R - w, w + FOOT], [R - w - FOOT, w]];
  return { R, H, w, FOOT, rBase, rTop, rFin, bodyTop, neckBaseY, midY, lipY, wall, lip, inner };
}

// guess 9: the texture layout. Body label on the top half; neck label, glass, lip, top and inside below it;
// base discs, cap, the broken-edge spot and the labels' plain back along the bottom. A small gap between parts.
const LAYOUT = {
  label: [0, 0.5, 1, 1], neckLabel: [0, 0.42, 1, 0.49], wall: [0, 0.27, 1, 0.41], lip: [0, 0.23, 1, 0.26], top: [0, 0.205, 1, 0.22],
  inner: [0, 0.15, 1, 0.19], base: [0.07, 0.07, 0.065], innerBase: [0.21, 0.07, 0.065], capSide: [0.3, 0.01, 0.6, 0.13], capTop: [0.72, 0.07, 0.055],
  broken: brokenSpot, back: [0.9, 0.01, 0.99, 0.13],
};

export function build(spec, { variant, state = "sealed", damage = null, sizes: picks = {}, picks: chosen = {}, switches: flipped = {} }) {
  const facts = spec.facts;
  const r = sized(facts, variant, picks, { picks: chosen, switches: flipped }), s = r.sizes;
  const named = [];
  const cls = spec.classes[variant]?.class ?? "small";
  const sides = spec.shared.classTable[cls].sides[0];   // one side count from foot to top (shared lists)
  const shoulder = r.picks.shoulder;
  if (!shoulder) named.push(`${variant}: no shoulder pick in its block`);
  const p = profile(s, shoulder ?? "rounded"), w = p.w, L = LAYOUT;
  const M = (pts) => pts.map(([rad, y]) => [mm(rad), mm(y)]);
  const snapped = damage === "snapped", shattered = damage === "shattered", chipped = damage === "chipped";
  const broken = snapped || shattered;   // the two that take a piece away

  const glass = [];
  const add = (name, prof, uv, opts, smooth) => { const g = spin(M(prof), sides, uv, opts); g.name = name; g.userData.smooth = smooth; glass.push(g); return g; };
  add("base", [[0, 0], p.wall[0]], { polar: L.base });
  // A break keeps the wall up to a ring, and the inside down from it. The ring is put in where the profile has none,
  // on a straight stretch, so every point keeps its place on the whole bottle's texture.
  // Snapped: the spec breaks it round the shoulder's middle. Shattered: guess 13: the base is the body up to a quarter of its height.
  const cutY = snapped ? p.midY : p.bodyTop / 4;
  const wallP = broken ? withRing(p.wall, cutY) : p.wall, innerP = broken ? withRing(p.inner, cutY) : p.inner;
  const outFr = along(wallP), inFr = along(innerP);
  const k = wallP.findIndex(([, y]) => y === cutY), ki = innerP.findIndex(([, y]) => y === cutY);
  const wallG = add("wall", broken ? wallP.slice(0, k + 1) : wallP, { rect: L.wall }, { fractions: broken ? outFr.slice(0, k + 1) : outFr }, "outside");
  let lipG = null, topG = null;
  if (!broken) {
    lipG = add("lip", p.lip, { rect: L.lip }, undefined, undefined);
    topG = add("top", [p.lip.at(-1), p.inner[0]], { rect: L.top });
  }
  const innerG = add("inside", broken ? innerP.slice(ki) : innerP, { rect: L.inner }, { fractions: broken ? inFr.slice(ki) : inFr }, "inside");
  add("inside base", [p.inner.at(-1), [0, p.inner.at(-1)[1]]], { polar: L.innerBase });
  if (broken) {
    // The spec, for snapped: points alternate above and below the ring, each between a sixth and a third of the shoulder's length
    // from it, no two the same. guess 13: shattered follows the same rule, on the base's height in place of the shoulder's length.
    const span = snapped ? s["shoulder length"] : p.bodyTop / 4;
    const off = Array.from({ length: sides }, (_, j) => (j % 2 ? 1 : -1) * span * (1 / 6 + (1 / 6) * spread(j, sides)));
    const edge = add("break", [wallP[k], innerP[ki]], { rect: inset(L.broken) });   // the break's face, on the broken-edge spot
    jag(wallG, k, wallP, outFr, k, L.wall, off, sides);
    jag(innerG, 0, innerP, inFr, ki, L.inner, off, sides);
    jag(edge, 0, wallP, outFr, k, null, off, sides);
    jag(edge, 1, innerP, inFr, ki, null, off, sides);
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

  // The labels. The spec: the body label is a band round the middle two thirds of the body; the neck label round the middle half of the neck.
  const opaque = [];
  const label = (name, a, b, rect) => {
    const front = spin(M([a, b]), sides, { rect }); front.name = name; opaque.push(front);
    const back = spin(M([b, a]), sides, { rect: inset(L.back) }); back.name = `${name} back`; opaque.push(back);   // guess 6: a plain back is its own faces, turned inward
  };
  // guess 15: shattered's break runs through the body label's bottom edge, so the label goes with the shards
  if (r.fixed.includes("body label") && !shattered) label("label", [p.R + PROUD, p.bodyTop / 6], [p.R + PROUD, p.bodyTop * 5 / 6], L.label);
  // guess 7: the neck label switch is on unless something turns it off. The spec: snapped takes it away with the neck; so does shattered.
  if (r.switches.includes("neck label") && !broken) {
    const at = (t) => [p.rBase + (p.rTop - p.rBase) * t + PROUD, p.neckBaseY + (p.lipY - p.neckBaseY) * t];
    label("neck label", at(0.25), at(0.75), L.neckLabel);
  }
  // guess 8: the cap. The spec points to the bottle cap's own spec, which a probe may not read.
  // Here: 1 mm proud of the finish all round, its skirt from the lip's underside to 1 mm over the top.
  if (state === "sealed" && !broken && !chipped) {   // guess 16: a chipped lip has lost its cap
    const rc = p.rFin + 1;
    const top = spin(M([[rc, p.H + 1], [0, p.H + 1]]), sides, { polar: L.capTop }); top.name = "cap top";
    const side = spin(M([[rc, p.lipY], [rc, p.H + 1]]), sides, { rect: L.capSide }); side.name = "cap";
    opaque.push(side, top);
  }
  finish(opaque);

  // Two materials, as the shared lists say: glass on top of one opaque material for the labels and cap. One texture.
  const texSize = spec.shared.classTable[cls].texture;
  const art = { p, labelMM: p.bodyTop * 2 / 3, outFr: along(p.wall), damage };
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, art));
  // Cracked and shot: the shared lists put cracks in the texture and normal map. The normal map is only made for them.
  const normal = damage === "cracked" || damage === "shot" ? canvasTexture(texSize, (ctx, n) => grooves(ctx, n, art)) : null;
  if (normal) normal.texture.colorSpace = THREE.NoColorSpace;
  const nm = normal ? { normalMap: normal.texture } : {};
  const glassMat = new THREE.MeshPhysicalMaterial({ name: "glass", map: texture, ...nm, transmission: 1, thickness: mm(w), roughness: 0.08, ior: 1.5, metalness: 0 });   // guess 10
  const paperMat = new THREE.MeshStandardMaterial({ name: "label and cap", map: texture, ...nm, roughness: 0.7, metalness: 0.2 });   // guess 10
  const group = new THREE.Group();
  group.name = "beer bottle";
  const mesh = (name, geos, mat) => { const m = new THREE.Mesh(merge(geos), mat); m.name = name; group.add(m); };
  mesh("glass", glass.filter((g) => !g.name.startsWith("inside")), glassMat);
  mesh("glass inside", glass.filter((g) => g.name.startsWith("inside")), glassMat);
  for (const name of ["label", "label back", "neck label", "neck label back"]) { const g = opaque.filter((o) => o.name === name); if (g.length) mesh(name, g, paperMat); }
  const capG = opaque.filter((o) => o.name.startsWith("cap"));
  if (capG.length) mesh("cap", capG, paperMat);
  return { group, canvas, texSize, named, sides, material: r.material, sizes: s, frontUV: [0.5, 0.75], frontMesh: "label", shoulder };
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

// A spread between 0 and 1 for each point of a break, no two the same: the points' order is shuffled by a fixed step.
const spread = (j, n) => ((j * 5) % n) / (n - 1);

// Moves one ring of a spun geometry up or down along its profile by off[j] mm, so the break is jagged.
// k is the ring's place in prof; each point slides along the segment toward the ring above or below.
function jag(g, ring, prof, fr, k, rect, off, sides) {
  const pos = g.attributes.position, uv = g.attributes.uv, y0 = prof[k][1];
  for (let j = 0; j <= sides; j++) {
    const i = ring * (sides + 1) + j, y = y0 + off[j % sides], a = (j / sides - 0.5) * Math.PI * 2;
    const other = prof.findIndex((q, n) => Math.abs(n - k) === 1 && Math.sign(q[1] - y0) === Math.sign(y - y0));
    const t = (y - y0) / (prof[other][1] - y0), rad = prof[k][0] + (prof[other][0] - prof[k][0]) * t;
    pos.setXYZ(i, mm(rad * Math.sin(a)), mm(y), mm(rad * Math.cos(a)));
    if (rect) uv.setY(i, rect[1] + (rect[3] - rect[1]) * (fr[k] + (fr[other] - fr[k]) * t));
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

// guess 10: tints and art are placeholders. Brown glass, a pale broken edge, a cream label with 25 mm letters,
// plain paper on the labels' backs, a red neck label and a gold cap.
function paint(ctx, n, { labelMM, damage, p, outFr }) {
  const L = LAYOUT;
  const tint = { glass: "#7a4a1c", broken: "#c9a574", "label background": "#efe6cf", back: "#d9d3c2", "neck label": "#b2342b", cap: "#c9a23a" };
  const rect = ([u0, v0, u1, v1], color) => { ctx.fillStyle = color; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  const disc = ([cu, cv, rad], color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cu * n, cv * n, rad * n, 0, 7); ctx.fill(); };
  for (const k of ["wall", "lip", "top", "inner"]) rect(L[k], tint.glass);
  disc(L.base, tint.glass); disc(L.innerBase, tint.glass);
  rect(L.label, tint["label background"]);
  ctx.fillStyle = "#3a2a1a";
  ctx.font = `700 ${Math.round(25 * ((n / 2) / labelMM) * 1.35)}px serif`;
  upright(ctx, "PROBE", n * 0.5, n * 0.75);
  rect(L.neckLabel, tint["neck label"]);
  rect(L.capSide, tint.cap); disc(L.capTop, "#d6b24a");
  rect(L.broken, tint.broken);
  rect(L.back, tint.back);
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
    if (asNormal) { ctx.fillStyle = "rgb(128,128,255)"; }
    else {
      ctx.fillStyle = "rgba(235,225,200,0.9)"; ctx.beginPath(); ctx.ellipse(cu * n, cv * n, ru * 1.35 * n, rv * 1.35 * n, 0, 0, 7); ctx.fill();   // the chipped rim
      ctx.fillStyle = "#0d0906"; ctx.beginPath(); ctx.ellipse(cu * n, cv * n, ru * n, rv * n, 0, 0, 7); ctx.fill();
    }
  }
}

// The normal map for cracks and holes: flat, with grooves where the marks are.
function grooves(ctx, n, art) {
  ctx.fillStyle = "rgb(128,128,255)"; ctx.fillRect(0, 0, n, n);
  for (const mark of marks(art)) draw(ctx, n, mark, true);
}

// Measures the sizes the spec names, from the mesh alone.
export function measure(model) {
  const { group, sides } = model;
  const out = {}, flat = (d) => d * Math.cos(Math.PI / sides);
  const O = points(group, (o) => o.name === "glass"), I = points(group, (o) => o.name === "glass inside");
  const same = (a, b) => Math.abs(a - b) < 1e-6;
  const radii = (list, y) => list.filter((q) => same(q.y, y) && q.r > 1e-6).map((q) => q.r);
  const dia = (name, rad) => (out[name] = { corners: rad * 2000, flats: flat(rad * 2000) });
  // The heights that hold rings, from the top down: lip top, lip underside and neck top, neck base, shoulder middle, body top, ...
  const ys = [...new Set(O.filter((q) => q.r > 1e-6).map((q) => Math.round(q.y * 1e7)))].sort((a, b) => b - a).map((y) => y / 1e7);
  const rMax = Math.max(...O.map((q) => q.r)), H = Math.max(...O.map((q) => q.y));
  const bodyTop = Math.max(...O.filter((q) => same(q.r, rMax)).map((q) => q.y));
  dia("body diameter", rMax);
  out.height = { value: H * 1000, part: "glass, without the cap" };
  out["body height"] = { value: bodyTop * 1000, part: "base to the shoulder's start" };
  out["shoulder length"] = { value: (ys[2] - bodyTop) * 1000, part: "up to the neck's base ring" };
  dia("neck base width", Math.max(...radii(O, ys[2])));
  dia("neck top width", Math.min(...radii(O, ys[1])));
  dia("finish diameter", Math.max(...radii(O, ys[0])));
  out["finish height"] = { value: (H - ys[1]) * 1000, part: "lip's underside to the top" };
  out["foot radius"] = { value: rMax * 1000 - Math.max(...radii(O, 0)) * 1000, part: "how far the foot reaches in under the base" };
  out["glass wall"] = { value: (Math.max(...radii(O, bodyTop)) - Math.max(...radii(I, bodyTop))) * 1000, part: "at the corners, top of the body" };
  const band = (name) => { const q = points(group, (o) => o.name === name).map((v) => v.y); return q.length ? { value: (Math.max(...q) - Math.min(...q)) * 1000, part: "not a spec size" } : null; };
  if (band("label")) out["body label height"] = band("label");
  if (band("neck label")) out["neck label height"] = band("neck label");
  if (group.getObjectByName("cap")) out["height with cap"] = { value: Math.max(...points(group).map((q) => q.y)) * 1000, part: "not a spec size" };
  return out;
}

// Sizes that can't fit together. Used by the range test, with both shoulders.
export function fits(spec, picks) {
  const { sizes: s } = sized(spec.facts, null, picks), problems = [];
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
  return problems;
}
