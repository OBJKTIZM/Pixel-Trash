// Probe: beer bottle. Builds every variant, state and one damage from spec.json, and measures them back.
// Built only from the spec, the shared lists and the map's rules. Each "guess N" is explained in report.md.
import { THREE, mm, resolve, spin, along, finish, points, canvasTexture, upright } from "../tools/probe.js";

export const damages = ["snapped"];   // the one damage this probe builds: it removes the most and needs a new edge

const LIP = 6, UNDER = 1, CHAMFER = 4;   // guess 5: the crown finish's lip is 6 mm tall, with a 1 mm step under it. guess 3: the foot's round, 4 mm

// The outside profile's rings, in mm, and where each sits. guess 2: 8 rings, foot edge to lip top.
function profile(s, shoulderPick) {
  const R = s["body diameter"] / 2, H = s.height, bodyTop = s["body height"], sh = s["shoulder length"];   // guess 8: body height from the base to the shoulder's start
  const rFin = s["finish diameter"] / 2;
  const rNeckBase = rFin * 1.25, rNeckTop = rFin - 1.5;                                                   // guess 4: neck 32.5 mm wide at its base, 23 at the top
  const neckBaseY = bodyTop + sh, neckTopY = H - LIP - UNDER;   // guess 6: the neck is what's left once the finish is taken off the top
  const mid = shoulderPick === "rounded"                                                                   // guess 7: the two shoulders
    ? [rNeckBase + (R - rNeckBase) * 0.8, bodyTop + sh * 0.45]
    : [rNeckBase + (R - rNeckBase) * 0.55, bodyTop + sh * 0.45];
  return {
    R, H, rFin, rNeckTop, bodyTop, neckBaseY, neckTopY,
    wall: [[R - CHAMFER, 0], [R, CHAMFER], [R, bodyTop], mid, [rNeckBase, neckBaseY], [rNeckTop, neckTopY]],
    lip: [[rNeckTop, neckTopY], [rFin, H - LIP], [rFin, H]],
  };
}

const SHOULDER = { "forty 40 oz": "long and sloped", "bomber 22 oz": "long and sloped", stubby: "rounded" };   // from the prose's Goes together

export function build(spec, { variant, state = "sealed", damage = null, picks = {} }) {
  const facts = spec.facts;
  const { sizes: s, material } = resolve(facts, variant, picks);
  const named = [];
  const cls = spec.classes[variant]?.class ?? "small";
  const sides = spec.shared.classTable[cls].sides[0];   // guess 18: 12 sides on every ring, the neck too: one spun profile can't change its sides
  let shoulderPick = SHOULDER[variant];
  if (shoulderPick) named.push(`${variant}: its shoulder pick is set in the prose, not the block`);
  else { shoulderPick = "rounded"; named.push(`${variant}: no shoulder pick given; took rounded`); }   // guess 7
  const p = profile(s, shoulderPick), w = s["glass wall"];
  const M = (pts) => pts.map(([r, y]) => [mm(r), mm(y)]);

  // The inside: the same rings, a wall's width in. guess 9: the base is as thick as the wall; the bore is the neck top less the wall.
  const inner = [[p.rNeckTop - w, p.H], [p.rNeckTop - w, p.neckTopY], ...p.wall.slice(1, 5).reverse().map(([r, y]) => [r - w, y]), [p.R - w - CHAMFER * 0.5, w + CHAMFER * 0.5]];
  inner[inner.length - 2][1] = Math.max(inner[inner.length - 2][1], w + CHAMFER);   // keep the inner wall above the inner base

  // guess 13: the texture. Label on the top half; glass, lip and inside below it; base, cap at the bottom. A 4 px gap between parts.
  const L = {
    label: [0, 0.5, 1, 1], neckLabel: [0, 0.42, 1, 0.49], wall: [0, 0.27, 1, 0.41], lip: [0, 0.23, 1, 0.26], top: [0, 0.205, 1, 0.225],
    inner: [0, 0.15, 1, 0.2], base: [0.07, 0.07, 0.065], innerBase: [0.21, 0.07, 0.065], capSide: [0.3, 0.01, 0.6, 0.13], capTop: [0.72, 0.07, 0.06],
  };

  // Snapped: guess 15. The break runs round the shoulder's middle ring, jagged 3 mm up and down on every other side.
  const snapped = damage === "snapped";
  const cut = 3;   // rings of the wall kept when snapped: foot edge, body bottom, body top, shoulder middle
  const wallProfile = snapped ? p.wall.slice(0, cut + 1) : p.wall;
  const wallFr = along(p.wall).slice(0, wallProfile.length);
  const innerFull = inner, innerFr = along(innerFull);
  const innerFrom = snapped ? innerFull.findIndex(([r, y]) => Math.abs(y - p.wall[cut][1]) < 1e-9) : 0;
  const innerProfile = innerFull.slice(innerFrom);

  const glass = [];
  const add = (name, prof, uv, opts, smooth) => { const g = spin(M(prof), sides, uv, opts); g.name = name; g.userData.smooth = smooth; glass.push(g); return g; };
  add("base", [[0, 0], [p.R - CHAMFER, 0]], { polar: L.base });
  const wallG = add("wall", wallProfile, { rect: L.wall }, { fractions: wallFr }, "outside");
  if (!snapped) {
    add("lip", p.lip, { rect: L.lip }, undefined, "lip");
    add("top", [[p.rFin, p.H], [p.rNeckTop - w, p.H]], { rect: L.top });
  }
  const innerG = add("inside", innerProfile, { rect: L.inner }, { fractions: innerFr.slice(innerFrom) }, "inside");
  add("inside base", [[innerProfile.at(-1)[0], innerProfile.at(-1)[1]], [0, innerProfile.at(-1)[1]]], { polar: L.innerBase });
  if (snapped) {
    const [rO, y] = p.wall[cut], rI = innerProfile[0][0];
    const edge = add("break", [[rO, y], [rI, y]], { rect: [L.wall[0], L.wall[1] + 0.02, L.wall[2], L.wall[1] + 0.04] });   // guess 15: the break's faces sit on the glass strip
    const jag = (g, ring) => { const pos = g.attributes.position; for (let j = 0; j <= sides; j++) { const i = ring * (sides + 1) + j; pos.setY(i, pos.getY(i) + mm(j % 2 ? 3 : -3)); } };
    jag(wallG, wallProfile.length - 1); jag(innerG, 0); jag(edge, 0); jag(edge, 1);
  }
  finish(glass);

  // guess 11: labels are paper sleeves 0.3 mm proud of the glass. The body label covers the middle 60% of the body; the neck label the middle 40% of the neck.
  const opaque = [];
  const bodyLab = [[p.R + 0.3, p.bodyTop * 0.2], [p.R + 0.3, p.bodyTop * 0.8]];
  const sleeve = spin(M(bodyLab), sides, { rect: L.label }); sleeve.name = "label"; opaque.push(sleeve);
  const neckAt = (t) => { const [r0, y0] = p.wall[4], [r1, y1] = p.wall[5]; return [r0 + (r1 - r0) * t + 0.3, y0 + (y1 - y0) * t]; };
  if (!snapped) { const g = spin(M([neckAt(0.3), neckAt(0.7)]), sides, { rect: L.neckLabel }); g.name = "neck label"; opaque.push(g); }
  // guess 12: sealed has a cap on. Its sizes aren't given: 2 mm wider than the finish, from 1 mm under the lip to 1 mm above it. Side and top only.
  if (state === "sealed" && !snapped) {
    const rc = p.rFin + 1, y0 = p.H - LIP - 1, y1 = p.H + 1;
    const cap = spin(M([[rc, y0], [rc, y1], [0, y1]]), sides, { rect: [L.capSide[0], L.capSide[1], L.capSide[2], L.capSide[3]] });
    cap.name = "cap"; opaque.push(cap);
  }
  finish(opaque);

  // guess 10: two materials. Glass gets its own; the labels and cap share one opaque material. Both use the one texture.
  const texSize = spec.shared.classTable[cls].texture;
  const { texture, canvas } = canvasTexture(texSize, (ctx, n) => paint(ctx, n, L, (p.bodyTop * 0.6)));
  const glassMat = new THREE.MeshPhysicalMaterial({ name: "glass", map: texture, transmission: 1, thickness: mm(w), roughness: 0.08, ior: 1.5, metalness: 0, side: THREE.FrontSide });
  const paperMat = new THREE.MeshStandardMaterial({ name: "label and cap", map: texture, roughness: 0.7, metalness: 0.2, side: THREE.DoubleSide });   // guess 11: labels seen from both sides, through the glass
  const group = new THREE.Group();
  group.name = "beer bottle";
  const mesh = (name, geos, mat) => { const m = new THREE.Mesh(merge(geos), mat); m.name = name; group.add(m); return m; };
  mesh("glass", glass.filter((g) => !g.name.startsWith("inside")), glassMat);
  mesh("glass inside", glass.filter((g) => g.name.startsWith("inside")), glassMat);
  for (const g of opaque) mesh(g.name, [g], paperMat);
  return { group, canvas, texSize, named, sides, material, sizes: s, frontUV: [0.5, 0.75], frontMesh: "label", ring: p, shoulderPick };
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

// guess 14: tints and art are placeholders. Brown glass, a cream label with 25 mm letters, a gold cap.
function paint(ctx, n, L, labelMM) {
  const tint = { glass: "#7a4a1c", "label background": "#efe6cf", "neck label": "#b2342b" };
  const rect = ([u0, v0, u1, v1], color) => { ctx.fillStyle = color; ctx.fillRect(u0 * n, v0 * n, (u1 - u0) * n, (v1 - v0) * n); };
  const disc = ([cu, cv, r], color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cu * n, cv * n, r * n, 0, 7); ctx.fill(); };
  for (const k of ["wall", "lip", "top", "inner"]) rect(L[k], tint.glass);
  disc(L.base, tint.glass); disc(L.innerBase, tint.glass);
  rect(L.label, tint["label background"]);
  ctx.fillStyle = "#3a2a1a";
  ctx.font = `700 ${Math.round(25 * ((n / 2) / labelMM) * 1.35)}px serif`;
  upright(ctx, "PROBE", n * 0.5, n * 0.75);
  rect(L.neckLabel, tint["neck label"]);
  rect(L.capSide, "#c9a23a"); disc(L.capTop, "#d6b24a");
}

// Measures the sizes the spec names, from the mesh alone.
export function measure(model) {
  const { group, sides, ring } = model;
  const out = {}, flat = (d) => d * Math.cos(Math.PI / sides);
  const O = points(group, (o) => o.name === "glass"), I = points(group, (o) => o.name === "glass inside");
  const H = Math.max(...O.map((q) => q.y)), rMax = Math.max(...O.map((q) => q.r));
  const dia = (name, r) => (out[name] = { corners: r * 2000, flats: flat(r * 2000) });
  dia("body diameter", rMax);
  out.height = { value: H * 1000, part: "glass, without the cap" };
  out["body height"] = { value: Math.max(...O.filter((q) => q.r > rMax - 1e-6).map((q) => q.y)) * 1000 };
  // The shoulder ends at the ring where the neck starts: the 4th ring down from the top in this probe's profile.
  const ys = [...new Set(O.filter((q) => q.r > 1e-6).map((q) => Math.round(q.y * 1e6)))].sort((a, b) => b - a);
  out["shoulder length"] = { value: (ys[3] / 1e6 - out["body height"].value / 1000) * 1000, part: "4th ring from the top" };
  dia("finish diameter", Math.max(...O.filter((q) => q.y > H - 1e-6).map((q) => q.r)));
  const topY = out["body height"].value / 1000;   // the wall is measured where the body ends, a ring both sides have
  const at = (list) => Math.max(...list.filter((q) => Math.abs(q.y - topY) < 1e-6).map((q) => q.r));
  out["glass wall"] = { value: (at(O) - at(I)) * 1000, part: "at the corners, top of the body" };
  const cap = group.getObjectByName("cap");
  if (cap) out["height with cap"] = { value: Math.max(...points(group).map((q) => q.y)) * 1000, part: "not a spec size" };
  return out;
}

// Sizes that can't fit together. Used by the range test.
export function fits(spec, picks) {
  const { sizes: s } = resolve(spec.facts, null, picks);
  const p = profile(s, "rounded"), problems = [];
  const neck = p.neckTopY - p.neckBaseY;
  if (neck <= 0) problems.push(`no neck: body ${s["body height"]} + shoulder ${s["shoulder length"]} + finish ${LIP + UNDER} is more than the height ${s.height}`);
  else if (neck < 10) problems.push(`a neck only ${neck.toFixed(0)} mm long`);
  if (p.R <= s["finish diameter"] / 2 * 1.25) problems.push(`the body (${s["body diameter"]} mm) is no wider than the neck`);
  if (p.rNeckTop - s["glass wall"] < 3) problems.push(`the bore is ${(2 * (p.rNeckTop - s["glass wall"])).toFixed(0)} mm`);
  return problems;
}
