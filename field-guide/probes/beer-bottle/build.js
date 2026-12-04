// Probe: beer bottle, second round. Builds every variant, state and one damage from spec.json, and measures them back.
// Built only from the spec, the shared lists and the map's rules. Each "guess N" is explained in report.md.
import { THREE, mm, resolve, spin, along, finish, points, canvasTexture, upright } from "../tools/probe.js";

export const damages = ["snapped"];   // the one damage this probe builds: the spec says how it breaks
export const showcase = ["longneck 12 oz", "stubby", "bomber 22 oz", "forty 40 oz"];   // single views of all four

const FOOT = 4;      // guess 1: the rounded foot is 4 mm up and 4 mm in
const MID_UP = 0.5;  // guess 2: the shoulder's middle ring sits halfway up the shoulder
const BULGE = { "rounded": 0.8, "long and sloped": 0.55 };   // guess 2: how far out that ring sits, from neck base (0) to body (1)
const PROUD = 0.3;   // guess 5: how far the labels sit off the glass
const inset = ([u0, v0, u1, v1], by = 0.01) => [u0 + by, v0 + by, u1 - by, v1 - by];   // the small plain spots keep paint round their faces, so no gap bleeds in

// Sizes for a variant. The range test hands a ratio size its share (like 0.65), not millimetres, so shares are worked out here.
function sized(facts, variant, picks = {}) {
  const defs = resolve(facts, variant).defs, shares = {}, plain = {};
  for (const [k, v] of Object.entries(picks)) if (k !== "shoulder") (defs[k]?.ratio != null ? shares : plain)[k] = v;
  const r = resolve(facts, variant, plain);
  for (const [k, v] of Object.entries(shares)) r.sizes[k] = v * r.sizes[r.defs[k].of];
  return r;
}

// The profiles' rings, in mm. The spec lists them: foot's edge, body's bottom, body's top, shoulder's middle,
// neck's base, neck's top, lip's underside, lip's top.
function profile(s, shoulder) {
  const R = s["body diameter"] / 2, H = s.height, w = s["glass wall"];
  const bodyTop = s["body height"], neckBaseY = bodyTop + s["shoulder length"], lipY = H - s["finish height"];
  const rBase = s["neck base width"] / 2, rTop = s["neck top width"] / 2, rFin = s["finish diameter"] / 2;
  const midY = bodyTop + s["shoulder length"] * MID_UP, rMid = rBase + (R - rBase) * BULGE[shoulder];
  const wall = [[R - FOOT, 0], [R, FOOT], [R, bodyTop], [rMid, midY], [rBase, neckBaseY], [rTop, lipY]];   // guess 1: the foot is one slanted band, smooth shaded
  const lip = [[rTop, lipY], [rFin, lipY], [rFin, H]];   // guess 3: the lip's underside is a flat ledge, level with the neck's top
  // guess 4: the inside is the same rings one wall in, measured sideways. The base is one wall thick, with the same round. The bore runs straight up through the lip.
  const inner = [[rTop - w, H], [rTop - w, lipY], [rBase - w, neckBaseY], [rMid - w, midY], [R - w, bodyTop], [R - w, w + FOOT], [R - w - FOOT, w]];
  return { R, H, w, rBase, rTop, rFin, bodyTop, neckBaseY, midY, lipY, wall, lip, inner };
}

// guess 9: the texture layout. Body label on the top half; neck label, glass, lip, top and inside below it;
// base discs, cap, the broken-edge spot and the labels' plain back along the bottom. A small gap between parts.
const LAYOUT = {
  label: [0, 0.5, 1, 1], neckLabel: [0, 0.42, 1, 0.49], wall: [0, 0.27, 1, 0.41], lip: [0, 0.23, 1, 0.26], top: [0, 0.205, 1, 0.22],
  inner: [0, 0.15, 1, 0.19], base: [0.07, 0.07, 0.065], innerBase: [0.21, 0.07, 0.065], capSide: [0.3, 0.01, 0.6, 0.13], capTop: [0.72, 0.07, 0.055],
  broken: [0.8, 0.04, 0.86, 0.1], back: [0.9, 0.01, 0.99, 0.13],
};

export function build(spec, { variant, state = "sealed", damage = null, sizes: picks = {} }) {
  const facts = spec.facts;
  const r = sized(facts, variant, picks), s = r.sizes;
  const named = [];
  const cls = spec.classes[variant]?.class ?? "small";
  const sides = spec.shared.classTable[cls].sides[0];   // one side count from foot to top (shared lists)
  const shoulder = picks.shoulder ?? r.picks.shoulder;
  if (!shoulder) named.push(`${variant}: no shoulder pick in its block`);
  const p = profile(s, shoulder ?? "rounded"), w = p.w, L = LAYOUT;
  const M = (pts) => pts.map(([rad, y]) => [mm(rad), mm(y)]);
  const snapped = damage === "snapped";

  const glass = [];
  const add = (name, prof, uv, opts, smooth) => { const g = spin(M(prof), sides, uv, opts); g.name = name; g.userData.smooth = smooth; glass.push(g); return g; };
  add("base", [[0, 0], p.wall[0]], { polar: L.base });
  // Snapped keeps the wall up to the shoulder's middle ring (index 3), and the inside down from that ring.
  const outFr = along(p.wall), inFr = along(p.inner);
  const CUT = 3, inCut = p.inner.findIndex(([, y]) => y === p.midY);
  const wallG = add("wall", snapped ? p.wall.slice(0, CUT + 1) : p.wall, { rect: L.wall }, { fractions: snapped ? outFr.slice(0, CUT + 1) : outFr }, "outside");
  if (!snapped) {
    add("lip", p.lip, { rect: L.lip }, undefined, undefined);
    add("top", [p.lip.at(-1), p.inner[0]], { rect: L.top });
  }
  const innerG = add("inside", snapped ? p.inner.slice(inCut) : p.inner, { rect: L.inner }, { fractions: snapped ? inFr.slice(inCut) : inFr }, "inside");
  add("inside base", [p.inner.at(-1), [0, p.inner.at(-1)[1]]], { polar: L.innerBase });
  if (snapped) {
    // The spec: breaks round the shoulder's middle; points rise and fall on alternate sides by up to a third of the shoulder's length.
    // guess 11: every point goes the full third, one corner up and the next down, and slides along the shoulder's surface.
    const reach = s["shoulder length"] / 3;
    const edge = add("break", [p.wall[CUT], p.inner[inCut]], { rect: inset(L.broken) });
    const jag = (g, ring, prof, fr, k, rect) => {   // k: the middle ring's place in prof
      const pos = g.attributes.position, uv = g.attributes.uv;
      for (let j = 0; j <= sides; j++) {
        const i = ring * (sides + 1) + j, y = p.midY + (j % 2 ? reach : -reach), a = (j / sides - 0.5) * Math.PI * 2;
        const other = prof.findIndex((q, n) => Math.abs(n - k) === 1 && Math.sign(q[1] - p.midY) === Math.sign(y - p.midY));
        const t = (y - prof[k][1]) / (prof[other][1] - prof[k][1]), rad = prof[k][0] + (prof[other][0] - prof[k][0]) * t;
        pos.setXYZ(i, mm(rad * Math.sin(a)), mm(y), mm(rad * Math.cos(a)));
        if (rect) uv.setY(i, rect[1] + (rect[3] - rect[1]) * (fr[k] + (fr[other] - fr[k]) * t));
      }
    };
    jag(wallG, CUT, p.wall, outFr, CUT, L.wall);
    jag(innerG, 0, p.inner, inFr, inCut, L.inner);
    jag(edge, 0, p.wall, outFr, CUT);
    jag(edge, 1, p.inner, inFr, inCut);
  }
  finish(glass);

  // The labels. The spec: the body label is a band round the middle two thirds of the body; the neck label round the middle half of the neck.
  const opaque = [];
  const label = (name, a, b, rect) => {
    const front = spin(M([a, b]), sides, { rect }); front.name = name; opaque.push(front);
    const back = spin(M([b, a]), sides, { rect: inset(L.back) }); back.name = `${name} back`; opaque.push(back);   // guess 6: a plain back is its own faces, turned inward
  };
  if (r.fixed.includes("body label")) label("label", [p.R + PROUD, p.bodyTop / 6], [p.R + PROUD, p.bodyTop * 5 / 6], L.label);
  // guess 7: the neck label switch is on unless something turns it off. guess 12: snapped takes it away with the neck.
  if (r.switches.includes("neck label") && !snapped) {
    const at = (t) => [p.rBase + (p.rTop - p.rBase) * t + PROUD, p.neckBaseY + (p.lipY - p.neckBaseY) * t];
    label("neck label", at(0.25), at(0.75), L.neckLabel);
  }
  // guess 8: the cap. The spec points to the bottle cap's own spec, which a probe may not read.
  // Here: 1 mm proud of the finish all round, its skirt from the lip's underside to 1 mm over the top.
  if (state === "sealed" && !snapped) {
    const rc = p.rFin + 1;
    const top = spin(M([[rc, p.H + 1], [0, p.H + 1]]), sides, { polar: L.capTop }); top.name = "cap top";
    const side = spin(M([[rc, p.lipY], [rc, p.H + 1]]), sides, { rect: L.capSide }); side.name = "cap";
    opaque.push(side, top);
  }
  finish(opaque);

  // Two materials, as the shared lists say: glass on top of one opaque material for the labels and cap. One texture.
  const texSize = spec.shared.classTable[cls].texture;
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, p.bodyTop * 2 / 3));
  const glassMat = new THREE.MeshPhysicalMaterial({ name: "glass", map: texture, transmission: 1, thickness: mm(w), roughness: 0.08, ior: 1.5, metalness: 0 });   // guess 10
  const paperMat = new THREE.MeshStandardMaterial({ name: "label and cap", map: texture, roughness: 0.7, metalness: 0.2 });   // guess 10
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
function paint(ctx, n, labelMM) {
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
